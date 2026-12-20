// Headless sortie test: runs the LONG FERRY final approach to Harrow through the real flight
// session (the same code the game and the debrief screenshot use) and traces the touchdown and
// rollout; flies the Kettle Medevac by autopilot; then every mission of every region hands-off.
import { createFlightSession, stepSession, sessionAction } from '../game/src/session/flight-session.js';
import { AIRFRAMES } from '../game/src/flight/airframe-catalog.js';
import { missionById, MISSIONS } from '../game/src/missions/mission-catalog.js';
import { approachControls, finalApproachPoint } from '../game/src/flight/autopilot.js';
import { getAirfield, runwayLocal } from '../game/src/world/airfields.js';
import { regionHeightmap } from '../game/src/world/regions.js';
import { cross, normalize } from '../game/src/core/math3d.js';
import { STEP } from '../game/src/core/config.js';

const seed = Number(process.argv[2] || 7);
let heightmap = regionHeightmap(seed, 'grassland');
const session = createFlightSession(missionById('long-ferry'), { heightmap });
const field = getAirfield('harrow');
const plane = session.plane;
const p = finalApproachPoint(field, 1800);
session.state.airborne = true;
plane.position = [p.x, p.y, p.z];
plane.forward = normalize([p.forward[0], -0.03, p.forward[2]]);
plane.right = normalize(cross(plane.forward, [0, 1, 0]));
plane.up = cross(plane.right, plane.forward);
plane.velocity = [p.forward[0] * 33, -2, p.forward[2] * 33];
Object.assign(plane, { onGround: false, gearDown: true, gearPosition: 1, flaps: 2, throttle: 0.38 });
let wasGround = false;
for (let i = 0; i < 60 * 150 && !session.outcome; i += 1) {
  const c = approachControls(plane, field, plane.heightAboveGround);
  const events = stepSession(session, c, STEP);
  const local = runwayLocal(field, plane.position[0], plane.position[2]);
  if (events.length) console.log(`t=${session.elapsed.toFixed(1)} events=${events.join(',')} along=${local.along.toFixed(0)} across=${local.across.toFixed(1)}`);
  if (plane.onGround && (i % 60 === 0 || !wasGround)) console.log(`  ground t=${session.elapsed.toFixed(1)} spd=${plane.airspeed.toFixed(1)} along=${local.along.toFixed(0)} across=${local.across.toFixed(1)} brakes=${plane.brakes} thr=${plane.throttle.toFixed(2)} yaw=${c.yaw.toFixed(2)}`);
  wasGround = plane.onGround;
}
console.log('outcome', session.outcome && session.outcome.result, session.outcome && session.outcome.reason);

// KETTLE MEDEVAC flown from its real start by the autopilot: damaged engine, dusk gusts.
{
  heightmap = regionHeightmap(seed, 'canyon');
  const s = createFlightSession(missionById('kettle-medevac'), { heightmap });
  const kettle = getAirfield('kettle');
  for (let i = 0; i < 60 * 300 && !s.outcome; i += 1) stepSession(s, approachControls(s.plane, kettle, s.plane.heightAboveGround), STEP);
  console.log(`kettle-medevac by autopilot: ${s.outcome ? s.outcome.result + ' - ' + s.outcome.reason : 'unfinished'} at ${s.elapsed.toFixed(0)} s, fuel ${s.plane.fuel.toFixed(1)} L, engine ${Math.round(s.plane.damage.engine)} %`);
  const td = s.plane.lastTouchdown;
  if (td) {
    const local = runwayLocal(kettle, s.plane.position[0], s.plane.position[2]);
    console.log(`  touchdown ${Math.round(td.fpm)} fpm on ${td.field ? td.field.name : 'terrain'}; stopped at along ${local.along.toFixed(0)} across ${local.across.toFixed(1)}`);
  }
}

// Every mission in every airframe, 45 s hands-off: no exception, no NaN, a sensible start, and
// the HUD answers every step (a SPACE drop is tried at 20 s where the mission has one).
let broken = 0;
for (const airframe of AIRFRAMES) for (const mission of MISSIONS) {
  heightmap = regionHeightmap(seed, mission.region);
  const s = createFlightSession(mission, { heightmap }, airframe);
  const start = s.plane.position.slice();
  const startAgl = Math.round(start[1] - heightmap.surfaceAt(start[0], start[2]));
  const hud0 = mission.hud(s.state, s.plane);
  let hudOk = true;
  for (let i = 0; i < 60 * 45 && !s.outcome; i += 1) {
    stepSession(s, { pitch: 0, roll: 0, yaw: 0 }, STEP);
    if (i === 60 * 20) sessionAction(s, 'drop');
    if (i % 30 === 0) {
      const h = mission.hud(s.state, s.plane);
      if (!h.counter || (h.target && !h.target.every(Number.isFinite))) hudOk = false;
    }
  }
  const pl = s.plane;
  const ok = pl.position.every(Number.isFinite) && Number.isFinite(pl.airspeed) && hudOk;
  if (!ok) broken += 1;
  console.log(`${airframe.id.padEnd(8)}${mission.id.padEnd(18)} start AGL ${String(startAgl).padStart(4)}m  now ${s.outcome ? s.outcome.result + ': ' + s.outcome.reason : 'flying'}  fuel ${pl.fuel.toFixed(0)}  ok=${ok}  "${hud0.counter}" | ${hud0.objectiveLine}`);
}
if (broken) process.exit(1);
