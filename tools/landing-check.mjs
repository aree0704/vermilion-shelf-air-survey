// Headless landing test: the autopilot flies a 3 km final into each strip on seed 7 and the
// ground-contact rules judge the touchdown. Prints the touchdown, the landing score and the stop.
import { createAircraft } from '../game/src/flight/aircraft-state.js';
import { stepFlight } from '../game/src/flight/flight-model.js';
import { resolveGround } from '../game/src/flight/ground-contact.js';
import { approachControls, finalApproachPoint } from '../game/src/flight/autopilot.js';
import { scoreLanding } from '../game/src/flight/landing-score.js';
import { createHeightmap } from '../game/src/world/terrain-heightmap.js';
import { AIRFIELDS } from '../game/src/world/airfields.js';
import { STEP, UNITS } from '../game/src/core/config.js';
import { AIRFRAMES, airframeFigures } from '../game/src/flight/airframe-catalog.js';

for (const airframe of AIRFRAMES) console.log(airframe.name, JSON.stringify(airframeFigures(airframe)));

const heightmap = createHeightmap(Number(process.argv[2] || 7), 'mesa');
const world = { atmosphere: { wind: [2, 0, 1], turbulence: 0.15 } };
let bad = 0;
for (const airframe of AIRFRAMES) for (const field of AIRFIELDS) {
  if (field === AIRFIELDS[0]) console.log(`== ${airframe.name} (${airframe.role})`);
  const p = finalApproachPoint(field, 3000);
  const plane = createAircraft({ x: p.x, y: p.y + 40, z: p.z, heading: field.heading, speed: airframe.approachSpeed + 10, gearDown: false, throttle: 0.5 }, airframe);
  let events = [];
  let log = '';
  for (let i = 0; i < 60 * 200 && !plane.crashed && !plane.stopped; i += 1) {
    const controls = approachControls(plane, field, plane.heightAboveGround);
    stepFlight(plane, controls, world, STEP);
    events = resolveGround(plane, heightmap, controls, STEP);
    if (events.includes('touchdown')) {
      const s = scoreLanding(plane.lastTouchdown);
      log += `  touchdown ${Math.round(plane.lastTouchdown.fpm)} fpm, across ${plane.lastTouchdown.across.toFixed(1)} m, along ${Math.round(plane.lastTouchdown.along + field.length / 2)} m from threshold -> ${s.grade} (${s.points})\n`;
    }
    if (!Number.isFinite(plane.position[1])) { bad += 1; break; }
  }
  console.log(`${field.name} elev ${Math.round(field.elevation)} m: ${plane.crashed ? 'CRASH ' + plane.crash.cause + ' - ' + plane.crash.detail : plane.stopped ? 'stopped' : 'still moving'} at t=${plane.time.toFixed(1)}s speed ${Math.round(plane.airspeed * UNITS.knots)}kt`);
  process.stdout.write(log);
  if (plane.crashed) bad += 1;
}
process.exit(bad ? 1 : 0);
