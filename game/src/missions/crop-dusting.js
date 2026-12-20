// CROP DUSTING (Goldmeadow Plains): three of Meadowbrook's fields need dusting, two spray rows
// each, between the flagman's poles. Line up on a row, get down under 60 ft over the crop, spray
// (SPACE toggles the spray) and hold the line to the far flag. Spray from higher drifts away and
// does not count; spraying outside the rows empties the hopper for nothing. A row counts once 75 %
// of it is covered. Every turn back onto the next row is a low, slow, flapped turn near the hedges.
import { DUST_FIELDS, DUST_ROW } from '../world/grassland-shape.js';
import { getAirfield, runwayWorld } from '../world/airfields.js';
import { sprayDraws } from '../world/dusting-markers.js';
import { mat4Translation } from '../core/math3d.js';
import { playCue } from '../audio/warning-sounds.js';
import { UNITS } from '../core/config.js';

const MAX_HEIGHT = 18;
const LANE = 26;
const SEGMENT = 10;
const DONE_SHARE = 0.75;
const HOPPER_SECONDS = 180;

function buildRows(heightmap) {
  const rows = [];
  DUST_FIELDS.forEach((field, f) => {
    [-1, 1].forEach((side, k) => {
      const z = field.cz + (side * DUST_ROW.spacing) / 2;
      const x0 = field.cx - DUST_ROW.length / 2, x1 = field.cx + DUST_ROW.length / 2;
      const y0 = heightmap.heightAt(x0, z), y1 = heightmap.heightAt(x1, z), flagZ = z + LANE;
      rows.push({ index: rows.length, field: field.name, label: `${field.name} ${k + 1}`, x0, x1, z, y0, y1, flags: [[x0 - 12, heightmap.heightAt(x0 - 12, flagZ), flagZ], [x1 + 12, heightmap.heightAt(x1 + 12, flagZ), flagZ]], covered: new Array(DUST_ROW.length / SEGMENT).fill(false), done: false, fieldIndex: f });
    });
  });
  return rows;
}

function coverage(row) {
  return row.covered.filter(Boolean).length / row.covered.length;
}

export const cropDusting = {
  id: 'crop-dusting',
  name: 'CROP DUSTING',
  region: 'grassland',
  place: 'MEADOWBROOK FIELDS',
  atmosphere: 'summer',
  goal: 'LOW SPRAY ROWS',
  short: 'DUSTING',
  objective: 'Spray 6 field rows under 60 ft',
  targetLabel: 'ROW',
  briefing: [
    'Three fields, two rows each, between the flag poles.',
    'Line up, get under 60 ft over the crop, SPACE to spray',
    'and hold the line to the far flag. Higher spray drifts',
    'away. The hopper is small: spray only on the rows.',
  ],
  start() {
    // Just airborne off Meadowbrook, climbing out south toward the fields.
    const field = getAirfield('meadowbrook');
    const [x, z] = runwayWorld(field, -field.length / 2 - 200, 0);
    return { x, y: field.elevation + 70, z, heading: Math.PI, speed: 42, gearDown: true, flaps: 1, throttle: 0.7, fuel: 170 };
  },
  setup(world) {
    return { rows: buildRows(world.heightmap), spraying: false, hopper: 1, puffs: [], done: 0, wasted: 0, high: 0 };
  },
  /** SPACE toggles the spray. */
  drop(state, ctx) {
    if (!state.spraying && state.hopper <= 0) {
      ctx.message('HOPPER EMPTY', 'bad');
      return;
    }
    state.spraying = !state.spraying;
    ctx.message(state.spraying ? 'SPRAY ON' : 'SPRAY OFF', 'info');
  },
  /** The row the aircraft is over now, if it is lined up in its lane. */
  rowUnder(state, plane) {
    const track = Math.atan2(plane.velocity[0], -plane.velocity[2]);
    const alongX = Math.abs(Math.sin(track)) > 0.82;
    if (!alongX) return null;
    return state.rows.find((row) => Math.abs(plane.position[2] - row.z) < LANE && plane.position[0] >= row.x0 && plane.position[0] <= row.x1) || null;
  },
  update(state, ctx) {
    const plane = ctx.plane;
    if (state.spraying) {
      state.hopper = Math.max(0, state.hopper - ctx.dt / HOPPER_SECONDS);
      if (state.hopper <= 0) {
        state.spraying = false;
        ctx.message('HOPPER EMPTY', 'bad');
      }
      const row = this.rowUnder(state, plane);
      const low = plane.heightAboveGround <= MAX_HEIGHT;
      if (row && low && !row.done) {
        const seg = Math.floor((plane.position[0] - row.x0) / SEGMENT);
        if (seg >= 0 && seg < row.covered.length) row.covered[seg] = true;
        if (coverage(row) >= DONE_SHARE) {
          row.done = true;
          state.done += 1;
          ctx.message(`ROW ${state.done} / 6 DONE · ${row.label}`, 'good');
          playCue('gate');
        }
      } else if (!row) state.wasted += ctx.dt;
      if (row && !low) state.high += ctx.dt;
      // Puffs of spray behind the aircraft.
      if (Math.floor(ctx.elapsed * 12) !== Math.floor((ctx.elapsed - ctx.dt) * 12)) {
        state.puffs.push({ x: plane.position[0] - plane.forward[0] * 6, y: plane.position[1] - 1.2, z: plane.position[2] - plane.forward[2] * 6, age: 0 });
      }
    }
    for (const puff of state.puffs) puff.age += ctx.dt;
    state.puffs = state.puffs.filter((p) => p.age < 1.8);
    if (state.done >= 6) ctx.finish('success', 'ALL SIX ROWS DUSTED');
    else if (state.hopper <= 0 && !state.spraying) {
      if (state.done >= 5) ctx.finish('success', `HOPPER EMPTY · ${state.done} OF 6 ROWS DUSTED`);
      else ctx.finish('failed', `HOPPER EMPTY: ONLY ${state.done} OF 6 ROWS`);
    }
    if (ctx.elapsed > 720) ctx.finish(state.done >= 5 ? 'success' : 'failed', `TIME UP · ${state.done} OF 6 ROWS`);
  },
  hud(state, plane) {
    const next = state.rows.find((row) => !row.done);
    const callouts = [];
    let line = 'ALL ROWS DUSTED';
    if (next) {
      const nearEnd = Math.abs(plane.position[0] - next.x0) < Math.abs(plane.position[0] - next.x1) ? next.x0 : next.x1;
      const d = Math.hypot(nearEnd - plane.position[0], next.z - plane.position[2]);
      line = `${next.label} ${Math.round(d)} M · ${Math.round(coverage(next) * 100)} % · HOPPER ${Math.round(state.hopper * 100)} %`;
      const row = this.rowUnder(state, plane);
      if (row) {
        if (plane.heightAboveGround > MAX_HEIGHT) callouts.push({ text: `TOO HIGH: DOWN UNDER ${Math.round(MAX_HEIGHT * UNITS.feet)} FT`, tone: 'warn' });
        else if (!state.spraying) callouts.push({ text: 'ON THE ROW: SPRAY (SPACE)', tone: 'warn' });
        else callouts.push({ text: `SPRAYING · ${Math.round(coverage(row) * 100)} %`, tone: 'good' });
      } else if (state.spraying) callouts.push({ text: 'OFF THE ROWS: SPRAY OFF', tone: 'bad' });
    }
    return {
      counter: `ROW ${Math.min(state.done + 1, 6)} / 6`,
      objectiveLine: line,
      target: next ? (Math.abs(plane.position[0] - next.x0) < Math.abs(plane.position[0] - next.x1) ? [next.x0, next.y0 + 6, next.z] : [next.x1, next.y1 + 6, next.z]) : null,
      callouts,
      progress: state.rows.map((row) => (row.done ? 'pass' : null)),
    };
  },
  draws(state, assets) {
    const draws = [];
    for (const row of state.rows) {
      draws.push({ mesh: assets.rowStripe(row.x0, row.x1, row.z), tint: row.done ? [0.6, 1, 0.6] : [1, 1, 1] });
      for (const [x, y, z] of row.flags) draws.push({ mesh: assets.rowFlag, model: mat4Translation(x, y, z), tint: row.done ? [0.4, 1, 0.5] : [1, 1, 1] });
    }
    draws.push(...sprayDraws(assets.spray, state.puffs));
    return draws;
  },
  score(state, plane, elapsed) {
    const lines = DUST_FIELDS.map((field, f) => {
      const rows = state.rows.filter((row) => row.fieldIndex === f);
      return [field.name, rows.map((row) => `${Math.round(coverage(row) * 100)} %`).join(' · ')];
    });
    lines.push(['SPRAY WASTED', `${Math.round(state.wasted)} S`], ['HOPPER LEFT', `${Math.round(state.hopper * 100)} %`]);
    const cover = state.rows.reduce((sum, row) => sum + coverage(row), 0);
    return { points: Math.round(cover * 150) + Math.round(state.hopper * 300) + (state.done >= 6 ? Math.max(0, Math.round((400 - elapsed) * 2)) : 0), lines };
  },
};
