// The screenshot scenes behind ?shot=<name>&seed=<n>. Each one starts a real sortie and plays the
// real rules forward a fixed number of steps, flown by the autopilot through the same controls a
// pilot uses, so every frame is reproducible and is what the game really does:
//   cover   - RIM SURVEY in the gorge, gates 1-3 flown, gate 4 ahead, chase view
//   final   - LONG FERRY on short final to Saltpan, low on fuel, cockpit view
//   gorge   - GORGE RUN at dusk at full power: engine overheating, fuel running low
//   debrief - LONG FERRY flown to a stop on Saltpan, the debrief and the roster
import { STEP } from '../core/config.js';
import { createFlightSession, stepSession } from '../session/flight-session.js';
import { missionById } from '../missions/mission-catalog.js';
import { cruiseControls, approachControls, finalApproachPoint } from '../flight/autopilot.js';
import { getAirfield, runwayThreshold } from '../world/airfields.js';
import { cross, normalize } from '../core/math3d.js';
import { createAircraft } from '../flight/aircraft-state.js';
import { HERON } from '../flight/airframe-heron.js';
import { KESTREL } from '../flight/airframe-kestrel.js';
import { CONDOR } from '../flight/airframe-condor.js';
import { rescuePilot, mailPilot, dusterPilot, slalomPilot, fireBomberPilot } from './mission-pilots.js';
import { distanceToNextRing } from '../missions/ring-gates.js';

// A pilot partway through the roster, for the board, HUD roster and debrief frames.
const PILOT_RECORD = {
  'rim-survey': { best: 912, completed: true, attempts: 4, last: 'DONE' },
  'sea-rescue': { best: 922, completed: true, attempts: 3, last: 'DONE' },
  'gorge-run': { best: 0, completed: false, attempts: 2, last: 'CRASHED' },
  'long-ferry': { best: 655, completed: true, attempts: 2, last: 'DONE', grade: 'B' },
  'kettle-medevac': { best: 498, completed: true, attempts: 3, last: 'DONE', grade: 'B' },
  'night-mail': { best: 630, completed: true, attempts: 1, last: 'DONE', grade: 'A' },
  'dead-stick': { best: 0, completed: false, attempts: 2, last: 'CRASHED' },
  'crosswind-circuit': { best: 694, completed: true, attempts: 2, last: 'DONE', grade: 'B' },
  'lead-and-wing': { best: 2751, completed: true, attempts: 1, last: 'DONE' },
  'turbine-slalom': { best: 886, completed: true, attempts: 2, last: 'DONE' },
};
const PILOT_FEATS = {
  earned: { 'first-sortie': true, greaser: true, 'on-the-line': true, 'top-marks': true, bullseye: true, 'mercy-flight': true, 'night-owl': true, 'pattern-perfect': true, 'tight-wing': true, windmill: true },
  greasers: 2,
  types: ['heron', 'kestrel'],
  missions: ['rim-survey', 'sea-rescue', 'long-ferry', 'kettle-medevac', 'night-mail', 'crosswind-circuit', 'lead-and-wing', 'turbine-slalom'],
};

/** A sortie of mission `id` in its own region's world. */
function sortie(worldFor, id, airframe) {
  const mission = missionById(id);
  return createFlightSession(mission, worldFor(mission.region), airframe);
}

/** Fly a scripted pilot until `stopWhen` (or `steps` run out). */
function flyPilot(session, pilot, steps, stopWhen) {
  for (let i = 0; i < steps && !session.outcome; i += 1) {
    if (stopWhen(session)) break;
    stepSession(session, pilot(session), STEP);
  }
}

function flyGates(session, steps, stopWhen, speed) {
  for (let i = 0; i < steps; i += 1) {
    const ring = session.state.rings[session.state.next];
    if (!ring || stopWhen(session)) break;
    const controls = cruiseControls(session.plane, { x: ring.x, z: ring.z, altitude: ring.y, speed, maxBank: 0.6 });
    stepSession(session, controls, STEP);
    if (session.outcome) break;
  }
}

function placeOnFinal(plane, field, distance, speed) {
  const p = finalApproachPoint(field, distance);
  plane.position = [p.x, p.y, p.z];
  plane.forward = normalize([p.forward[0], -0.03, p.forward[2]]);
  plane.right = normalize(cross(plane.forward, [0, 1, 0]));
  plane.up = cross(plane.right, plane.forward);
  plane.velocity = [p.forward[0] * speed, -speed * 0.06, p.forward[2] * speed];
  plane.onGround = false;
  plane.gearDown = true;
  plane.gearPosition = 1;
  plane.flaps = 2;
  plane.throttle = 0.38;
}

function flyApproach(session, field, steps, stopWhen) {
  for (let i = 0; i < steps; i += 1) {
    if (stopWhen && stopWhen(session)) break;
    const controls = approachControls(session.plane, field, session.plane.heightAboveGround);
    stepSession(session, controls, STEP);
    if (session.outcome) break;
  }
}

/**
 * Stage `name`, building the world of the region it needs with `worldFor(region)`; returns
 * { screen, session, cockpit, records, framing }.
 */
export function stageShot(name, worldFor) {
  if (name === 'board') {
    // The mission board over the gorge flyby: 13 missions in 3 regions, 3 airframes, feats.
    const session = sortie(worldFor, 'brush-fire', KESTREL);
    return { screen: 'board', session, cockpit: false, records: PILOT_RECORD, feats: PILOT_FEATS, selected: 3 };
  }
  if (name === 'rescue') {
    // SEA RESCUE: survivors confirmed, the run-in for the raft drop low over the water.
    const session = sortie(worldFor, 'sea-rescue', HERON);
    flyPilot(session, rescuePilot, 60 * 300, (s) => s.state.sighted && Math.hypot(s.state.boat.x - s.plane.position[0], s.state.boat.z - s.plane.position[2]) < 260 && s.plane.heightAboveGround < 30);
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 17, height: 4, side: 4, lookAhead: 20, lookUp: 0 } };
  }
  if (name === 'harbour') {
    // LIGHTHOUSE MAIL: the run-in to the harbour quay over the bay, bags on board.
    const session = sortie(worldFor, 'lighthouse-mail', KESTREL);
    flyPilot(session, mailPilot, 60 * 300, (s) => {
      const quay = s.state.markers[1];
      return s.state.markers[0].delivered && Math.hypot(quay.x - s.plane.position[0], quay.z - s.plane.position[2]) < 420 && !s.mailer?.outbound;
    });
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 17, height: 4.4, side: 4, lookAhead: 22, lookUp: 2 } };
  }
  if (name === 'dusting') {
    // CROP DUSTING: spraying down a row over the fields, hedges and farms around.
    const session = sortie(worldFor, 'crop-dusting', HERON);
    flyPilot(session, dusterPilot, 60 * 400, (s) => s.state.done >= 1 && s.state.spraying && s.state.puffs.length > 10);
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 17, height: 4.4, side: 5, lookAhead: 20, lookUp: 0 } };
  }
  if (name === 'slalom') {
    // TURBINE SLALOM: weaving the wind farm, the next gate beside a turning rotor.
    const session = sortie(worldFor, 'turbine-slalom', KESTREL);
    flyPilot(session, slalomPilot, 60 * 200, (s) => s.state.next >= 3 && distanceToNextRing(s.state, s.plane.position) < 200);
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 18, height: 4.4, side: 4, lookAhead: 30, lookUp: 6 } };
  }
  if (name === 'fire') {
    // BRUSH FIRE: one fire out, the bomber running in low on the next with a full tank, flames,
    // embers and the leaning smoke column ahead.
    const session = sortie(worldFor, 'brush-fire', HERON);
    flyPilot(session, fireBomberPilot, 60 * 600, (s) => {
      if (s.state.tank < 0.95 || s.state.fires.every((f) => f.burning)) return false;
      const p = s.plane.position, f = s.plane.forward;
      return s.state.fires.some((fire) => {
        if (!fire.burning) return false;
        const dx = fire.x - p[0], dz = fire.z - p[2], d = Math.hypot(dx, dz);
        return d > 200 && d < 320 && (dx * f[0] + dz * f[2]) / d > 0.93;
      });
    });
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 19, height: 5.2, side: 4, lookAhead: 30, lookUp: 6 } };
  }
  if (name === 'fleet') {
    // The three airframes parked in the sky side by side for the shape and livery check.
    const session = sortie(worldFor, 'rim-survey', HERON);
    const base = [800, 1500, 2600];
    const park = (plane, dx, dy, dz) => {
      plane.position = [base[0] + dx, base[1] + dy, base[2] + dz];
      plane.forward = normalize([0.35, 0.0, -1]);
      plane.right = normalize(cross(plane.forward, [0, 1, 0]));
      plane.up = cross(plane.right, plane.forward);
      plane.gearDown = true;
      plane.gearPosition = 1;
      plane.velocity = [0, 0, 0];
      plane.rpm = 0;
      return plane;
    };
    park(session.plane, 0, 0, 0);
    const others = [
      park(createAircraft({ x: 0, y: 0, z: 0, heading: 0 }, KESTREL), -11.5, -2, -3),
      park(createAircraft({ x: 0, y: 0, z: 0, heading: 0 }, CONDOR), 13, -0.5, 5),
    ];
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, others, hideHud: true, framing: { distance: 24, height: 5, side: -2, lookAhead: 2, lookUp: -1 } };
  }
  if (name === 'final') {
    const session = sortie(worldFor, 'long-ferry');
    const field = getAirfield('harrow');
    session.state.airborne = true;
    session.plane.fuel = 30;
    session.elapsed = 162;
    placeOnFinal(session.plane, field, 2300, 33);
    // Short final: stop 110 m before the threshold so the runway fills the windscreen.
    const [tx, tz] = runwayThreshold(field);
    flyApproach(session, field, 60 * 90, (s) => Math.hypot(s.plane.position[0] - tx, s.plane.position[2] - tz) < 110);
    return { screen: 'flight', session, cockpit: true, records: PILOT_RECORD };
  }
  if (name === 'turn') {
    // CROSSWIND CIRCUIT in the yellow Kestrel on a bright morning: three gates flown, rolling
    // right toward the BASE gate a few hundred metres ahead, the sun on the wings.
    const session = sortie(worldFor, 'crosswind-circuit', KESTREL);
    const state = session.state;
    state.rings.forEach((ring, index) => { if (index < 3) ring.result = 'pass'; });
    state.next = 3;
    state.points = 3 * 150;
    session.elapsed = 214;
    const ring = state.rings[3];
    const plane = session.plane;
    const approach = ring.heading + Math.PI;
    const back = [Math.sin(approach), -Math.cos(approach)];
    const start = [ring.x + back[0] * 190 + back[1] * 40, ring.z + back[1] * 190 - back[0] * 40];
    const heading = ring.heading - 0.55;
    plane.position = [start[0], ring.y + 14, start[1]];
    plane.forward = normalize([Math.sin(heading), 0, -Math.cos(heading)]);
    plane.right = normalize(cross(plane.forward, [0, 1, 0]));
    plane.up = cross(plane.right, plane.forward);
    plane.velocity = plane.forward.map((v) => v * 43);
    plane.gearDown = true;
    plane.flaps = 1;
    plane.throttle = 0.6;
    plane.fuel = 46;
    for (let i = 0; i < 60 * 6; i += 1) {
      const controls = cruiseControls(plane, { x: ring.x, z: ring.z, altitude: ring.y, speed: 42, maxBank: 0.6 });
      stepSession(session, controls, STEP);
      if (i > 40 && Math.abs(plane.right[1]) > 0.42) break;
    }
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 18, height: 4, side: 5, lookAhead: 34, lookUp: 0 } };
  }
  if (name === 'crash') {
    // GORGE RUN flown hands-off into the canyon wall: the frame right after ground contact.
    const session = sortie(worldFor, 'gorge-run');
    for (let i = 0; i < 60 * 120 && !session.plane.crashed; i += 1) stepSession(session, { pitch: 0, roll: 0.15, yaw: 0 }, STEP);
    for (let i = 0; i < 20; i += 1) stepSession(session, { pitch: 0, roll: 0, yaw: 0 }, STEP);
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD };
  }
  if (name === 'gorge') {
    const session = sortie(worldFor, 'gorge-run');
    flyGates(session, 60 * 140, (s) => s.state.next >= 3 && s.plane.damage.engine > 55, 70);
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 15, height: 3.8, side: 4, lookAhead: 18 } };
  }
  if (name === 'debrief') {
    const session = sortie(worldFor, 'long-ferry');
    const field = getAirfield('harrow');
    session.state.airborne = true;
    session.plane.fuel = 31;
    session.elapsed = 150;
    placeOnFinal(session.plane, field, 1800, 33);
    flyApproach(session, field, 60 * 120, (s) => !!s.outcome);
    for (let i = 0; i < 60 && session.outcome; i += 1) stepSession(session, { pitch: 0, roll: 0, yaw: 0 }, STEP);
    return { screen: session.outcome ? 'debrief' : 'flight', session, cockpit: false, records: PILOT_RECORD, feats: PILOT_FEATS, framing: { distance: 16, height: 5, side: 6 } };
  }
  if (name === 'cover') {
    // The cover: RIM SURVEY down the Vermilion Gorge in golden daylight, the cerulean Heron a third
    // of the frame wide, gate 2 just flown (the survey office still on the radio), gate 3 near and
    // glowing with gate 4 beyond it.
    const session = sortie(worldFor, 'rim-survey', HERON);
    flyGates(session, 60 * 120, (s) => s.state.next >= 2 && distanceToNextRing(s.state, s.plane.position) < 200, 62);
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 15, height: 6.2, side: 2, lookAhead: 30, lookUp: -1.2 } };
  }
  // canyon: RIM SURVEY down the Vermilion Gorge, the next gate ahead.
  const session = sortie(worldFor, 'rim-survey');
  flyGates(session, 60 * 120, (s) => {
    if (s.state.next < 3) return false;
    const ring = s.state.rings[s.state.next];
    return Math.hypot(ring.x - s.plane.position[0], ring.z - s.plane.position[2]) < 150;
  }, 56);
  return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 21, height: 4.4, side: 4, lookAhead: 24, lookUp: 6 } };
}
