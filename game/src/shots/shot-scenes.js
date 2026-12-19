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
import { getAirfield } from '../world/airfields.js';
import { cross, normalize } from '../core/math3d.js';
import { createAircraft } from '../flight/aircraft-state.js';
import { HERON } from '../flight/airframe-heron.js';
import { KESTREL } from '../flight/airframe-kestrel.js';
import { CONDOR } from '../flight/airframe-condor.js';

const PILOT_RECORD = {
  'rim-survey': { best: 912, completed: true, attempts: 4, last: 'DONE' },
  'supply-drop': { best: 540, completed: true, attempts: 3, last: 'DONE' },
  'gorge-run': { best: 0, completed: false, attempts: 2, last: 'CRASHED' },
};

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

/** Stage `name` in `world`; returns { screen, session, cockpit, records, framing }. */
export function stageShot(name, world) {
  if (name === 'fleet') {
    // The three airframes parked in the sky side by side for the shape and livery check.
    const session = createFlightSession(missionById('rim-survey'), world, HERON);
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
    const session = createFlightSession(missionById('long-ferry'), world);
    const field = getAirfield('saltpan');
    session.state.airborne = true;
    session.plane.fuel = 30;
    session.elapsed = 162;
    placeOnFinal(session.plane, field, 2300, 33);
    flyApproach(session, field, 60 * 52);
    return { screen: 'flight', session, cockpit: true, records: PILOT_RECORD };
  }
  if (name === 'gorge') {
    const session = createFlightSession(missionById('gorge-run'), world);
    flyGates(session, 60 * 140, (s) => s.state.next >= 3 && s.plane.damage.engine > 55, 70);
    return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 15, height: 3.8, side: 4, lookAhead: 18 } };
  }
  if (name === 'debrief') {
    const session = createFlightSession(missionById('long-ferry'), world);
    const field = getAirfield('saltpan');
    session.state.airborne = true;
    session.plane.fuel = 31;
    session.elapsed = 150;
    placeOnFinal(session.plane, field, 1800, 33);
    flyApproach(session, field, 60 * 120, (s) => !!s.outcome);
    for (let i = 0; i < 60 && session.outcome; i += 1) stepSession(session, { pitch: 0, roll: 0, yaw: 0 }, STEP);
    return { screen: session.outcome ? 'debrief' : 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 16, height: 5, side: 6 } };
  }
  // cover
  const session = createFlightSession(missionById('rim-survey'), world);
  flyGates(session, 60 * 120, (s) => {
    if (s.state.next < 3) return false;
    const ring = s.state.rings[s.state.next];
    return Math.hypot(ring.x - s.plane.position[0], ring.z - s.plane.position[2]) < 300;
  }, 56);
  return { screen: 'flight', session, cockpit: false, records: PILOT_RECORD, framing: { distance: 14, height: 3.6, side: 3.5, lookAhead: 20 } };
}
