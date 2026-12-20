// SEA RESCUE (Saltwind Coast): a fishing dinghy has swamped off Port Aven and is drifting out on
// the squall. Find it and confirm the survivors with a low, slow pass (under 200 ft over the water,
// under 75 kt, within 140 m), then drop a life-raft canister (SPACE) close to the boat: no
// parachute, release under 100 ft, lead the drop. Two canisters, rain and gusts, and a sea that
// forgives nothing: too low and slow in a gust and you join them in the water.
import { getAirfield } from '../world/airfields.js';
import { DINGHY_START } from '../world/coast-shape.js';
import { DROP_RINGS } from '../world/drop-zone.js';
import { releaseLoad, stepLoad, predictImpact, groundDistance } from './ballistic-drop.js';
import { mat4Translation, mat4Multiply, mat4RotationY } from '../core/math3d.js';
import { playCue } from '../audio/warning-sounds.js';
import { UNITS } from '../core/config.js';

const SIGHT = { radius: 140, height: 61, speed: 38.6 };
const MAX_DROP_HEIGHT = 30;
const RAFT_DRAG = 0.07;

function raftPoints(distance) {
  if (distance <= DROP_RINGS[0]) return 100;
  if (distance <= DROP_RINGS[1]) return 60;
  if (distance <= DROP_RINGS[2]) return 30;
  return 0;
}

export const seaRescue = {
  id: 'sea-rescue',
  name: 'SEA RESCUE',
  region: 'coast',
  place: 'OFF PORT AVEN',
  atmosphere: 'squall',
  goal: 'SEARCH AND RAFT DROP',
  short: 'RESCUE',
  targetLabel: 'DINGHY',
  objective: 'Find the dinghy, low slow pass, drop a raft',
  briefing: [
    'A swamped dinghy is drifting out past Port Aven.',
    'Confirm the survivors with a pass under 200 ft and',
    '75 kt, then drop a raft (SPACE) under 100 ft and lead',
    'it onto the dye patch. Two canisters. Mind the gusts.',
  ],
  start() {
    // Just off Port Aven's runway, climbing out west over the beach toward the search area.
    const field = getAirfield('port-aven');
    return { x: field.x - 250, y: field.elevation + 140, z: field.z + 120, heading: -Math.PI / 2 - 0.1, speed: 46, gearDown: false, throttle: 0.6, fuel: 90, cargo: 2 };
  },
  setup() {
    return { boat: { x: DINGHY_START.x, z: DINGHY_START.z, heading: 0.6 }, sighted: false, sightedAt: 0, rafts: [], dropped: 0, scored: [], points: 0, tick: 0, impact: null };
  },
  /** SPACE: drop a raft canister, once the survivors are confirmed. */
  drop(state, ctx) {
    const plane = ctx.plane;
    if (!state.sighted) {
      ctx.message('CONFIRM THE SURVIVORS FIRST: LOW SLOW PASS', 'warn');
      return;
    }
    if (plane.cargo <= 0) {
      ctx.message('NO RAFTS LEFT', 'bad');
      return;
    }
    plane.cargo -= 1;
    state.dropped += 1;
    const raft = releaseLoad(plane.position, plane.velocity, RAFT_DRAG);
    raft.burst = plane.heightAboveGround > MAX_DROP_HEIGHT;
    state.rafts.push(raft);
    playCue('drop');
    ctx.message(raft.burst ? 'DROPPED TOO HIGH: THE CANISTER WILL BURST' : `RAFT ${state.dropped} AWAY`, raft.burst ? 'bad' : 'info');
  },
  update(state, ctx) {
    const plane = ctx.plane;
    const boat = state.boat;
    // The dinghy drifts downwind, slowly.
    const wind = ctx.world.atmosphere.wind;
    boat.x += wind[0] * 0.05 * ctx.dt;
    boat.z += wind[2] * 0.05 * ctx.dt;
    const d = Math.hypot(boat.x - plane.position[0], boat.z - plane.position[2]);
    if (!state.sighted && d < SIGHT.radius && plane.position[1] < SIGHT.height && plane.airspeed < SIGHT.speed) {
      state.sighted = true;
      state.sightedAt = ctx.elapsed;
      ctx.message('SURVIVORS SIGHTED: TWO ABOARD, WAVING', 'good');
      playCue('gate');
    }
    state.tick += 1;
    if (state.tick % 6 === 0) state.impact = state.sighted && plane.cargo > 0 ? predictImpact(plane, ctx.world.heightmap, RAFT_DRAG) : null;
    for (const raft of state.rafts) {
      if (!stepLoad(raft, ctx.world.heightmap, ctx.dt)) continue;
      const distance = groundDistance(raft.position, boat.x, boat.z);
      const points = raft.burst ? 0 : raftPoints(distance);
      raft.distance = distance;
      state.scored.push({ distance, points });
      state.points += points;
      ctx.message(points > 0 ? `RAFT ALONGSIDE ${Math.round(distance)} M · +${points}` : raft.burst ? 'CANISTER BURST ON THE WATER' : `RAFT ${Math.round(distance)} M AWAY: TOO FAR TO SWIM`, points > 0 ? 'good' : 'bad');
      if (points > 0) playCue('gate');
    }
    const inFlight = state.rafts.some((raft) => !raft.landed);
    if (state.points > 0 && !inFlight) ctx.finish('success', `RAFT ALONGSIDE · LIFEBOAT ON ITS WAY`);
    else if (state.dropped >= 2 && !inFlight) ctx.finish('failed', 'BOTH RAFTS MISSED THE DINGHY');
    if (ctx.elapsed > 420) ctx.finish('failed', state.sighted ? 'LIGHT FAILING: NO RAFT REACHED THEM' : 'SEARCH CALLED OFF: DINGHY NOT FOUND');
  },
  hud(state, plane) {
    const boat = state.boat;
    const d = Math.hypot(plane.position[0] - boat.x, plane.position[2] - boat.z);
    const callouts = [];
    if (!state.sighted && d < 700) {
      if (plane.position[1] > SIGHT.height) callouts.push({ text: `DESCEND: PASS UNDER ${Math.round(SIGHT.height * UNITS.feet)} FT`, tone: 'warn' });
      else if (plane.airspeed > SIGHT.speed) callouts.push({ text: `SLOW TO ${Math.round(SIGHT.speed * UNITS.knots)} KT FOR THE PASS`, tone: 'warn' });
      else callouts.push({ text: 'LOW AND SLOW: PASS OVER THE BOAT', tone: 'good' });
    } else if (state.sighted && plane.cargo > 0 && d < 900) {
      if (plane.heightAboveGround > MAX_DROP_HEIGHT) callouts.push({ text: `TOO HIGH TO DROP (MAX ${Math.round(MAX_DROP_HEIGHT * UNITS.feet)} FT)`, tone: 'warn' });
      else if (state.impact) {
        const miss = groundDistance(state.impact, boat.x, boat.z);
        callouts.push(miss <= DROP_RINGS[1] ? { text: 'ON THE DYE PATCH: DROP NOW', tone: 'good' } : { text: `RAFT LANDS ${Math.round(miss)} M OFF`, tone: 'warn' });
      }
    }
    return {
      counter: state.sighted ? `RAFT ${Math.min(state.dropped + 1, 2)} / 2` : 'SEARCH',
      objectiveLine: `DINGHY ${Math.round(d)} M · ${state.sighted ? 'DROP UNDER 100 FT' : 'PASS UNDER 200 FT, 75 KT'}`,
      target: [boat.x, 10, boat.z],
      callouts,
      progress: [state.sighted ? 'pass' : null, ...[0, 1].map((i) => (state.scored[i] ? (state.scored[i].points > 0 ? 'pass' : 'miss') : null))],
    };
  },
  draws(state, assets, time) {
    const boat = state.boat;
    const bob = Math.sin(time * 1.7) * 0.15;
    const draws = [
      { mesh: assets.dye, model: mat4Translation(boat.x, 0, boat.z) },
      { mesh: assets.dinghy, model: mat4Multiply(mat4Translation(boat.x, 0.1 + bob, boat.z), mat4RotationY(boat.heading)) },
    ];
    for (const raft of state.rafts) {
      if (raft.landed && raft.burst) continue;
      if (raft.landed) draws.push({ mesh: assets.raft, model: mat4Translation(raft.position[0], 0.05, raft.position[2]) });
      else draws.push({ mesh: assets.mailBag, model: mat4Translation(raft.position[0], raft.position[1] + 0.75, raft.position[2]), tint: [1.3, 1.1, 0.3] });
    }
    return draws;
  },
  score(state, plane, elapsed) {
    const lines = [['SURVIVORS', state.sighted ? `SIGHTED AT ${Math.floor(state.sightedAt / 60)}:${String(Math.floor(state.sightedAt % 60)).padStart(2, '0')}` : 'NOT FOUND']];
    state.scored.forEach((s, i) => lines.push([`RAFT ${i + 1}`, `${Math.round(s.distance)} M  ${s.points} PTS`]));
    while (lines.length < 3) lines.push([`RAFT ${lines.length}`, 'NOT DROPPED']);
    const bonus = state.points > 0 ? Math.max(0, Math.round((300 - elapsed) * 2)) : 0;
    lines.push(['TIME BONUS', `${bonus} PTS`]);
    return { points: (state.sighted ? 200 : 0) + state.points * 4 + bonus, lines };
  },
};
