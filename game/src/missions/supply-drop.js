// Mission 2, SUPPLY DROP: three crates for Butte Camp on the high terrace. A crate released too
// fast breaks its canopy lines, released too low the canopy has no time to open, and the wind
// drifts it on the way down: slow to under 90 kt, hold 150-400 ft, lead the target, press SPACE.
import { getCamp } from '../world/camps.js';
import { DROP_RINGS } from '../world/drop-zone.js';
import { releaseCrate, stepCrate } from '../world/cargo-crate.js';
import { windAt } from '../flight/flight-model.js';
import { mat4Translation, mat4Multiply, mat4Scale } from '../core/math3d.js';
import { playCue } from '../audio/warning-sounds.js';
import { UNITS } from '../core/config.js';

const MAX_DROP_SPEED = 46;
const MIN_DROP_HEIGHT = 40;

function crateScore(distance) {
  if (distance <= DROP_RINGS[0]) return 100;
  if (distance <= DROP_RINGS[1]) return 60;
  if (distance <= DROP_RINGS[2]) return 30;
  return 0;
}

export const supplyDrop = {
  id: 'supply-drop',
  name: 'SUPPLY DROP',
  place: 'BUTTE CAMP TERRACE',
  atmosphere: 'afternoon',
  goal: 'CARGO DROP',
  short: 'CARGO',
  targetLabel: 'CAMP',
  objective: 'Drop 3 crates on the camp target',
  briefing: [
    'Butte Camp is out of water and film.',
    'Slow below 90 kt, hold 150-400 ft over the terrace and',
    'press SPACE to release a crate. Too fast snaps the canopy,',
    'too low and it never opens. Mind the wind drift.',
  ],
  start(world) {
    const camp = getCamp('butte-camp');
    void world;
    return { x: camp.x + 2600, y: camp.elevation + 160, z: camp.z + 1400, heading: Math.atan2(-2600, 1400), speed: 50, gearDown: false, throttle: 0.55, fuel: 110, cargo: 3 };
  },
  setup() {
    const camp = getCamp('butte-camp');
    return { camp, crates: [], dropped: 0, scored: [], points: 0 };
  },
  /** SPACE: release a crate if one is left. */
  drop(state, ctx) {
    const plane = ctx.plane;
    if (plane.cargo <= 0) {
      ctx.message('NO CRATES LEFT', 'bad');
      return;
    }
    plane.cargo -= 1;
    state.dropped += 1;
    const crate = releaseCrate(plane.position, plane.velocity);
    crate.broken = plane.airspeed > MAX_DROP_SPEED;
    crate.tooLow = plane.heightAboveGround < MIN_DROP_HEIGHT;
    state.crates.push(crate);
    playCue('drop');
    if (crate.broken) ctx.message(`CRATE ${state.dropped} RELEASED TOO FAST: CANOPY TORN`, 'bad');
    else if (crate.tooLow) ctx.message(`CRATE ${state.dropped} RELEASED TOO LOW`, 'bad');
    else ctx.message(`CRATE ${state.dropped} AWAY`, 'info');
  },
  update(state, ctx) {
    for (const crate of state.crates) {
      if (crate.landed) continue;
      if (crate.broken) crate.age = 0;
      const wind = windAt(ctx.world.atmosphere, crate.position, ctx.elapsed);
      if (stepCrate(crate, crate.broken ? [0, 0, 0] : wind, ctx.world.heightmap, ctx.dt)) {
        const distance = Math.hypot(crate.position[0] - state.camp.x, crate.position[2] - state.camp.z);
        const points = crate.broken || crate.tooLow ? 0 : crateScore(distance);
        crate.distance = distance;
        state.scored.push({ distance, points });
        state.points += points;
        ctx.message(points > 0 ? `CRATE ON TARGET ${Math.round(distance)} M  +${points}` : `CRATE LOST ${Math.round(distance)} M OUT`, points > 0 ? 'good' : 'bad');
        if (points > 0) playCue('gate');
      }
    }
    if (state.scored.length >= 3) {
      if (state.points >= 90) ctx.finish('success', `CAMP SUPPLIED: ${state.points} PTS`);
      else ctx.finish('failed', `ONLY ${state.points} PTS DELIVERED: 90 NEEDED`);
    }
    if (ctx.elapsed > 480) ctx.finish('failed', 'OUT OF TIME');
  },
  hud(state, plane) {
    const d = Math.hypot(plane.position[0] - state.camp.x, plane.position[2] - state.camp.z);
    const callouts = [];
    if (d < 1500 && plane.cargo > 0) {
      if (plane.airspeed > MAX_DROP_SPEED) callouts.push({ text: `TOO FAST TO DROP (MAX ${Math.round(MAX_DROP_SPEED * UNITS.knots)} KT)`, tone: 'warn' });
      else if (plane.heightAboveGround < MIN_DROP_HEIGHT) callouts.push({ text: 'TOO LOW TO DROP', tone: 'warn' });
      else callouts.push({ text: 'DROP WINDOW OPEN: SPACE', tone: 'good' });
    }
    return {
      counter: `CRATE ${Math.min(state.dropped + 1, 3)} / 3`,
      objectiveLine: `BUTTE CAMP ${Math.round(d)} M · ${state.points} PTS`,
      target: [state.camp.x, state.camp.elevation + 20, state.camp.z],
      callouts,
      progress: [0, 1, 2].map((i) => (state.scored[i] ? (state.scored[i].points > 0 ? 'pass' : 'miss') : null)),
    };
  },
  draws(state, assets) {
    const draws = [{ mesh: assets.dropZone('butte-camp') }];
    for (const crate of state.crates) {
      const at = mat4Translation(crate.position[0], crate.position[1], crate.position[2]);
      draws.push({ mesh: assets.crate, model: at });
      if (crate.canopy > 0 && !crate.landed && !crate.broken) draws.push({ mesh: assets.canopy, model: mat4Multiply(at, mat4Scale(crate.canopy, crate.canopy, crate.canopy)) });
    }
    return draws;
  },
  score(state) {
    const lines = state.scored.map((s, i) => [`CRATE ${i + 1}`, `${Math.round(s.distance)} M  ${s.points} PTS`]);
    while (lines.length < 3) lines.push([`CRATE ${lines.length + 1}`, 'NOT DELIVERED']);
    return { points: state.points * 3, lines };
  },
};
