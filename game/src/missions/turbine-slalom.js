// TURBINE SLALOM (Goldmeadow Plains): the wind-farm inspection run. Weave down the row of nine
// turbines on the western ridge, passing each tower on alternate sides through its gate, under the
// rotor tips (400 ft above the ground). The blades are turning: fly through a rotor disc or into a
// tower and the run ends there. Tight reversals at low height test the turn: bank, back pressure,
// power, and roll out on the next gate.
import { TURBINES, TURBINE_ROW } from '../world/grassland-shape.js';
import { ringDraws } from '../world/target-ring.js';
import { checkNextRing, distanceToNextRing, gateGuidance, ringPoints, ringsPassed } from './ring-gates.js';
import { crash } from '../flight/ground-contact.js';
import { playCue } from '../audio/warning-sounds.js';
import { UNITS } from '../core/config.js';

const OFFSET = 62;
const GATE_HEIGHT = 40;
const CEILING = 122;

/** Square to the row (pointing to the gates on side +1), as [dx, dz]. */
function across() {
  return [Math.cos(TURBINE_ROW.heading), Math.sin(TURBINE_ROW.heading)];
}

function slalomRings(heightmap) {
  const [ax, az] = across();
  return TURBINES.map((t, k) => {
    const side = k % 2 === 0 ? 1 : -1;
    const x = t.x + ax * OFFSET * side, z = t.z + az * OFFSET * side;
    return { x, y: heightmap.heightAt(x, z) + GATE_HEIGHT, z, heading: TURBINE_ROW.heading, side, result: null, miss: 0 };
  });
}

export const turbineSlalom = {
  id: 'turbine-slalom',
  name: 'TURBINE SLALOM',
  region: 'grassland',
  place: 'WESTERN RIDGE WIND FARM',
  atmosphere: 'harvest',
  goal: 'LOW SLALOM',
  short: 'SLALOM',
  objective: 'Weave the 9 turbine gates under 400 ft',
  targetLabel: 'GATE',
  briefing: [
    'Inspection run down the wind farm: nine towers.',
    'Pass each one on alternate sides through its gate,',
    'under the rotor tips (400 ft). The blades are turning:',
    'cross the row between towers, never through a disc.',
  ],
  start(world) {
    // 1.2 km short of the first turbine, lined up on the row.
    const t = TURBINES[0];
    const back = 1200;
    const x = t.x - Math.sin(TURBINE_ROW.heading) * back, z = t.z + Math.cos(TURBINE_ROW.heading) * back;
    return { x, y: world.heightmap.heightAt(x, z) + 90, z, heading: TURBINE_ROW.heading, speed: 44, gearDown: false, throttle: 0.62, fuel: 60 };
  },
  setup(world) {
    const ground = TURBINES.map((t) => world.heightmap.heightAt(t.x, t.z));
    return { rings: slalomRings(world.heightmap), next: 0, points: 0, ground, high: 0, warned: false };
  },
  update(state, ctx) {
    const plane = ctx.plane;
    const result = checkNextRing(state, ctx.previous, plane.position);
    if (result) {
      const ring = state.rings[state.next - 1];
      if (result === 'pass') {
        const points = ringPoints(ring);
        state.points += points;
        ctx.message(`TURBINE ${state.next} PASSED ON THE ${ring.side > 0 ? 'RIGHT' : 'LEFT'} +${points}`, 'good');
        playCue('gate');
      } else {
        ctx.message(`GATE ${state.next} MISSED BY ${Math.round(ring.miss - 24)} M`, 'bad');
        playCue('miss');
      }
    }
    // The towers and the turning rotors are solid.
    const [ax, az] = across();
    TURBINES.forEach((t, k) => {
      const dx = plane.position[0] - t.x, dz = plane.position[2] - t.z;
      const height = plane.position[1] - state.ground[k];
      if (Math.hypot(dx, dz) < 4.5 && height < TURBINE_ROW.hub + 2) crash(plane, 'HIT A TURBINE TOWER', `Flew into tower ${k + 1}. Pass each tower ${OFFSET} m out, through its gate.`);
      const offDisc = dx * ax + dz * az;
      const inPlane = Math.hypot(dx - offDisc * ax, dz - offDisc * az, height - TURBINE_ROW.hub);
      if (Math.abs(offDisc) < 5 && inPlane < TURBINE_ROW.rotor + 1) crash(plane, 'STRUCK A TURBINE BLADE', `Flew through the rotor of turbine ${k + 1}. Cross the row midway between towers.`);
    });
    // Over the rotor tips inside the farm: points drain, and a long climb voids the run.
    const inFarm = state.next > 0 && state.next < state.rings.length;
    if (inFarm && plane.heightAboveGround > CEILING) {
      state.high += ctx.dt;
      if (!state.warned) {
        ctx.message('ABOVE THE ROTOR TIPS: GET DOWN', 'warn');
        state.warned = true;
      }
      if (state.high > 8) ctx.finish('failed', 'FLEW ABOVE THE WIND FARM: RUN VOID');
    } else state.warned = false;
    if (state.next >= state.rings.length) {
      const passed = ringsPassed(state);
      if (passed >= 7) ctx.finish('success', `SLALOM ${passed} / 9 GATES`);
      else ctx.finish('failed', `ONLY ${passed} OF 9 GATES: 7 NEEDED`);
    }
    if (ctx.elapsed > 360) ctx.finish('failed', 'OUT OF TIME');
  },
  hud(state, plane) {
    const ring = state.rings[state.next];
    const callouts = [];
    if (plane.heightAboveGround > CEILING && state.next > 0) callouts.push({ text: `ABOVE ${Math.round(CEILING * UNITS.feet)} FT: DESCEND`, tone: 'bad' });
    else if (ring) callouts.push(gateGuidance(state, plane, 'GATE'));
    return {
      counter: `GATE ${Math.min(state.next + 1, 9)} / 9`,
      objectiveLine: ring ? `TURBINE ${state.next + 1} ON YOUR ${ring.side > 0 ? 'LEFT' : 'RIGHT'} ·${Math.round(distanceToNextRing(state, plane.position))} M` : 'SLALOM COMPLETE',
      target: ring ? [ring.x, ring.y, ring.z] : null,
      callouts,
      progress: state.rings.map((r) => r.result),
    };
  },
  draws(state, assets, time, eye) {
    return ringDraws(assets.ring, state.rings, state.next, time, eye);
  },
  score(state, plane, elapsed) {
    const passed = ringsPassed(state);
    const bonus = passed >= 7 ? Math.max(0, Math.round((150 - elapsed) * 3)) : 0;
    return {
      points: state.points + bonus - Math.round(state.high * 20),
      lines: [['GATES', `${passed} / 9  ${state.points} PTS`], ['ABOVE THE TIPS', `${state.high.toFixed(1)} S`], ['TIME BONUS', `${bonus} PTS`]],
    };
  },
};
