// One sortie: the aircraft, the mission's state and the clock. Each fixed step runs the flight
// model, ground contact, fuel and damage, turns what happened into messages, asks the mission what
// it makes of it, and ends the sortie with a result, a score and (if it came to that) a crash
// report.
import { createAircraft } from '../flight/aircraft-state.js';
import { stepFlight } from '../flight/flight-model.js';
import { resolveGround } from '../flight/ground-contact.js';
import { burnFuel } from '../flight/fuel.js';
import { addDamage, checkOverstress } from '../flight/damage.js';
import { buildCrashReport, systemCrash } from '../flight/crash-report.js';
import { playCue } from '../audio/warning-sounds.js';
import { UNITS } from '../core/config.js';
import { getAtmosphere } from '../world/atmosphere.js';
import { AIRFIELDS, runwayLocal, runwayThreshold } from '../world/airfields.js';
import { HERON } from '../flight/airframe-heron.js';
import { radioStart, radioProgress, radioLowFuel, radioResult, radioClearedToLand, radioWindCheck } from './radio-script.js';

export function createFlightSession(mission, builtWorld, airframe) {
  // The sortie's world: the built shelf plus this mission's weather (wind and gusts).
  const world = { ...builtWorld, atmosphere: getAtmosphere(mission.atmosphere) };
  const type = airframe || HERON;
  const plane = createAircraft(mission.start(world, type), type);
  const session = {
    mission,
    airframe: type,
    plane,
    state: mission.setup(world),
    world,
    elapsed: 0,
    outcome: null,
    messages: [],
    lastEvents: [],
    finishedAt: null,
    rollout: [],
    rolloutAt: 0,
    radio: null,
  };
  radioStart(session);
  return session;
}

function message(session, text, tone) {
  const last = session.messages[session.messages.length - 1];
  if (last && last.text === text && session.elapsed - last.time < 8) {
    last.time = session.elapsed;
    return;
  }
  // Good news from the mission gets an answer on the radio from the mission's speaker.
  if (tone === 'good' && !session.outcome) radioProgress(session);
  session.messages.push({ text, tone: tone || 'info', time: session.elapsed });
  if (session.messages.length > 6) session.messages.shift();
}

function finish(session, result, reason, crash) {
  if (session.outcome) return;
  const scored = session.mission.score(session.state, session.plane, session.elapsed);
  session.outcome = {
    result,
    reason,
    crash: crash ? buildCrashReport(crash) : null,
    points: result === 'success' ? scored.points : Math.round(scored.points * 0.25),
    lines: scored.lines,
    landing: scored.landing || null,
    elapsed: session.elapsed,
  };
  session.finishedAt = session.elapsed;
  radioResult(session, result === 'success');
  playCue(result === 'success' ? 'success' : crash ? 'crash' : 'miss');
}

/** Handle a one-shot pilot action: 'gear', 'flaps-down', 'flaps-up', 'drop'. */
export function sessionAction(session, action) {
  const plane = session.plane;
  if (session.outcome || plane.crashed) return;
  if (action === 'gear') {
    if (plane.airframe && plane.airframe.fixedGear) {
      message(session, 'FIXED GEAR: ALWAYS DOWN', 'info');
      return;
    }
    if (plane.onGround && plane.gearDown) {
      message(session, 'GEAR LOCKED ON THE GROUND', 'warn');
      return;
    }
    plane.gearDown = !plane.gearDown;
    message(session, plane.gearDown ? 'GEAR DOWN' : 'GEAR UP', 'info');
    playCue('gear');
  }
  if (action === 'flaps-down' && plane.flaps < 2) {
    plane.flaps += 1;
    message(session, `FLAPS ${plane.flaps}`, 'info');
  }
  if (action === 'flaps-up' && plane.flaps > 0) {
    plane.flaps -= 1;
    message(session, `FLAPS ${plane.flaps}`, 'info');
  }
  if (action === 'drop' && session.mission.drop) session.mission.drop(session.state, contextFor(session, []));
}

function contextFor(session, events, previous, dt) {
  return {
    plane: session.plane,
    world: session.world,
    events,
    previous: previous || session.plane.position,
    dt: dt || 0,
    elapsed: session.elapsed,
    message: (text, tone) => message(session, text, tone),
    finish: (result, reason) => finish(session, result, reason),
  };
}

/**
 * Low with the gear down and within 1.5 km of a strip's threshold: the speaker clears the pilot to
 * land, once per approach (it can come again after climbing away above 250 m).
 */
function checkFinalCall(session) {
  const plane = session.plane;
  if (plane.heightAboveGround > 250) session.finalCalled = 0;
  if (session.finalCalled === 2 || plane.onGround || !plane.gearDown || plane.heightAboveGround > 160) return;
  for (const field of AIRFIELDS) {
    const [tx, tz] = runwayThreshold(field);
    const d = Math.hypot(tx - plane.position[0], tz - plane.position[2]);
    if (!session.finalCalled && d < 1500) {
      session.finalCalled = 1;
      radioClearedToLand(session, field);
      return;
    }
    // Short final: a last wind check.
    if (session.finalCalled === 1 && d < 400) {
      session.finalCalled = 2;
      radioWindCheck(session, session.world.atmosphere.wind);
      return;
    }
  }
}

/** Advance the sortie one fixed step with stick `controls` ({ pitch, roll, yaw, brakes }). */
export function stepSession(session, controls, dt) {
  const plane = session.plane;
  if (session.outcome) {
    session.elapsed += dt;
    return [];
  }
  session.elapsed += dt;
  const previous = plane.position.slice();
  plane.brakes = !!controls.brakes;
  stepFlight(plane, controls, session.world, dt);
  const events = resolveGround(plane, session.world.heightmap, controls, dt);
  events.push(...burnFuel(plane, dt));
  if (!plane.onGround) events.push(...checkOverstress(plane, dt));
  // A worn engine run hot at full power wears faster: nurse it or lose it.
  if (plane.engineRunning && plane.damage.engine > 15 && plane.throttle > 0.92) {
    if (addDamage(plane, 'engine', 1.4 * dt)) events.push('engine-failure');
    else if (Math.floor((session.elapsed - dt) / 4) !== Math.floor(session.elapsed / 4)) events.push('engine-hot');
  }
  if (plane.damage.engine >= 100 && plane.engineRunning) {
    plane.engineRunning = false;
    events.push('engine-failure');
  }
  for (const event of events) {
    if (event === 'low-fuel') { message(session, 'LOW FUEL', 'warn'); radioLowFuel(session); playCue('low-fuel'); }
    if (event === 'fuel-out') message(session, 'FUEL EXHAUSTED: ENGINE STOPPED', 'bad');
    if (event === 'engine-hot') message(session, 'ENGINE HOT: REDUCE POWER', 'warn');
    if (event === 'engine-failure') message(session, 'ENGINE FAILURE: GLIDE TO A LANDING', 'bad');
    if (event === 'hard-landing') message(session, `HARD LANDING ${Math.round(plane.lastTouchdown.fpm)} FPM: GEAR DAMAGED`, 'warn');
    if (event === 'rough-field') message(session, 'ROUGH GROUND: GEAR DAMAGED', 'warn');
    if (event === 'tail-strike') message(session, 'TAIL STRIKE', 'bad');
    if (event === 'touchdown' && !events.includes('hard-landing')) message(session, `TOUCHDOWN ${Math.round(plane.lastTouchdown.fpm)} FPM`, 'good');
  }
  if (events.includes('structural-failure') && !plane.crashed) {
    plane.crashed = true;
    plane.crash = systemCrash(plane, 'STRUCTURAL FAILURE', `The wing failed at ${plane.gForce.toFixed(1)} g after ${Math.round(plane.damage.airframe)} % airframe damage.`);
    events.push('crash');
  }
  session.lastEvents = events;
  // The rollout track in runway coordinates, for the debrief's landing diagram.
  const td = plane.lastTouchdown;
  if (plane.onGround && td && td.field && (session.rollout.length === 0 || session.elapsed - session.rolloutAt > 0.2)) {
    session.rollout.push(runwayLocal(td.field, plane.position[0], plane.position[2]));
    session.rolloutAt = session.elapsed;
  }
  if (plane.crashed) {
    finish(session, 'failed', plane.crash.cause, plane.crash);
    return events;
  }
  session.mission.update(session.state, contextFor(session, events, previous, dt));
  checkFinalCall(session);
  if (!session.outcome && !plane.engineRunning && plane.onGround && plane.stopped) {
    finish(session, 'failed', plane.fuel <= 0 ? 'OUT OF FUEL ON THE GROUND' : 'ENGINE DEAD ON THE GROUND');
  }
  void UNITS;
  return events;
}
