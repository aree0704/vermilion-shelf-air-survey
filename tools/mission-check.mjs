// Headless mission check for the second roster: each new mission flown start to finish by its
// scripted pilot through the real session, in each airframe. Prints the outcome, the reason, the
// time and the points, and the messages the pilot would have seen.
import { createHeightmap } from '../game/src/world/terrain-heightmap.js';
import { createFlightSession, stepSession } from '../game/src/session/flight-session.js';
import { missionById } from '../game/src/missions/mission-catalog.js';
import { AIRFRAMES } from '../game/src/flight/airframe-catalog.js';
import { STEP } from '../game/src/core/config.js';
import { circuitPilot, glidePilot, crosswindPilot, fireBomberPilot, mailPilot, wingmanPilot } from '../game/src/shots/mission-pilots.js';

// Usage: node tools/mission-check.mjs [seed] [mission-id] [--trace]
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const TRACE = process.argv.includes('--trace');
const heightmap = createHeightmap(Number(args[0] || 7), 'mesa');
const only = args[1];
const PILOTS = {
  'night-mail': (s) => circuitPilot(s, s.state.field),
  'dead-stick': (s) => glidePilot(s, s.state.field, 34),
  'crosswind-circuit': crosswindPilot,
  'brush-fire': fireBomberPilot,
  'canyon-mail': mailPilot,
  'lead-and-wing': wingmanPilot,
};

let failures = 0;
for (const airframe of AIRFRAMES) {
  for (const [id, pilot] of Object.entries(PILOTS)) {
    if (only && id !== only) continue;
    const s = createFlightSession(missionById(id), { heightmap }, airframe);
    for (let i = 0; i < 60 * 800 && !s.outcome; i += 1) {
      stepSession(s, pilot(s), STEP);
      if (TRACE && i % 300 === 0) {
        const p = s.plane.position;
        console.log(`    t=${Math.round(s.elapsed)} x=${Math.round(p[0])} z=${Math.round(p[2])} alt=${Math.round(p[1])} agl=${Math.round(s.plane.heightAboveGround)} spd=${Math.round(s.plane.airspeed)} ground=${Math.round(heightmap.surfaceAt(p[0], p[2]))} phase=${(s.bomber || s.circuit || {}).phase || ''} tank=${s.state.tank === undefined ? '' : s.state.tank.toFixed(2)}`);
      }
    }
    const o = s.outcome;
    const finite = s.plane.position.every(Number.isFinite);
    if (!o || o.result !== 'success' || !finite) failures += 1;
    console.log(`${airframe.id.padEnd(8)}${id.padEnd(18)} ${o ? o.result.toUpperCase() : 'UNFINISHED'}: ${o ? o.reason : ''}  t=${Math.round(s.elapsed)}s pts=${o ? o.points : 0}`);
    if (process.env.VERBOSE || (o && o.result !== 'success')) console.log('   ', s.messages.map((m) => m.text).join(' | '));
  }
}
console.log(failures ? `${failures} not completed by the scripted pilot` : 'all completed');
