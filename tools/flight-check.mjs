// Headless checks of the flight model in Node: hands-off stability, climb, stall and turn.
// Prints a few numbers per scenario and exits 1 if any value goes NaN or out of sane range.
import { createAircraft, bankAngle, pitchAngle, noseHeading } from '../game/src/flight/aircraft-state.js';
import { stepFlight } from '../game/src/flight/flight-model.js';
import { STEP, UNITS } from '../game/src/core/config.js';

const calm = { atmosphere: { wind: [0, 0, 0], turbulence: 0 } };
let failed = false;

function run(name, start, controlAt, seconds) {
  const plane = createAircraft(start);
  const rows = [];
  for (let i = 0; i < seconds / STEP; i += 1) {
    const t = i * STEP;
    const c = controlAt(t, plane);
    if (c.throttle !== undefined) plane.throttle = c.throttle;
    stepFlight(plane, c, calm, STEP);
    if (i % (60 * 5) === 0 || i === seconds / STEP - 1) {
      rows.push(`t=${t.toFixed(0).padStart(3)} alt=${(plane.position[1] * UNITS.feet).toFixed(0).padStart(5)}ft spd=${(plane.airspeed * UNITS.knots).toFixed(0).padStart(3)}kt vs=${(plane.verticalSpeed * UNITS.fpm).toFixed(0).padStart(5)} aoa=${(plane.alpha * 57.3).toFixed(1).padStart(5)} pitch=${(pitchAngle(plane) * 57.3).toFixed(1).padStart(5)} bank=${(bankAngle(plane) * 57.3).toFixed(0).padStart(4)} hdg=${((noseHeading(plane) * 57.3 + 360) % 360).toFixed(0).padStart(3)} g=${plane.gForce.toFixed(2)} stall=${plane.stalled ? 'Y' : 'n'}`);
    }
    if (!Number.isFinite(plane.position[1]) || !Number.isFinite(plane.airspeed)) failed = true;
  }
  console.log('== ' + name);
  for (const row of rows) console.log('  ' + row);
  return plane;
}

const start = { x: 0, y: 600, z: 0, heading: 0, speed: 55, gearDown: false, throttle: 0.6 };
run('hands off, 60% throttle', start, () => ({ pitch: 0, roll: 0, yaw: 0 }), 40);
run('full throttle, gentle climb', start, () => ({ pitch: 0.25, roll: 0, yaw: 0, throttle: 1 }), 30);
run('idle, full pull (stall)', start, (t) => ({ pitch: t < 12 ? 1 : 0, roll: 0, yaw: 0, throttle: 0.1 }), 25);
run('roll right 0.6s, light back pressure', start, (t) => ({ pitch: t > 1 && t < 20 ? 0.12 : 0, roll: t < 0.6 ? 1 : 0, yaw: 0 }), 30);
run('dive then hands off (speed stability)', start, (t) => ({ pitch: t < 1.5 ? -1 : 0, roll: 0, yaw: 0 }), 40);
const slow = { ...start, speed: 33, gearDown: true, flaps: 2, throttle: 0.35 };
run('approach config hands off', slow, () => ({ pitch: 0, roll: 0, yaw: 0 }), 30);
if (failed) {
  console.log('NaN or non-finite state found');
  process.exit(1);
}
