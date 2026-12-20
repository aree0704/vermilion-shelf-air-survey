// Mission 3, GORGE RUN: at dusk, with a worn engine and half tanks, run the gorge southbound
// below the rim line through six checkpoint gates. Climbing above the rim line counts against
// you: six seconds up there and the run is void. Gusts roll off the walls.
import { canyonCenterX, canyonDirection, CANYON } from '../world/canyon-path.js';
import { checkNextRing, distanceToNextRing, gateGuidance, ringPoints, ringsAlongCanyon, ringsPassed } from './ring-gates.js';
import { ringDraws } from '../world/target-ring.js';
import { playCue } from '../audio/warning-sounds.js';

const GATE_Z = [-3300, -2500, -1700, -900, -100, 700];
const GATE_HEIGHT = [55, 45, 60, 50, 45, 55];
const CEILING = CANYON.riverLevel + 150;
const TIME_ABOVE_LIMIT = 6;

export const gorgeRun = {
  id: 'gorge-run',
  name: 'GORGE RUN',
  region: 'canyon',
  place: 'LOWER VERMILION GORGE',
  atmosphere: 'dusk',
  goal: 'LOW-LEVEL RUN',
  short: 'LOW RUN',
  objective: 'Six gates below the rim line',
  briefing: [
    'Run the lower gorge southbound before dark.',
    `Stay under the rim line (${Math.round(CEILING * 3.28084)} FT): ${TIME_ABOVE_LIMIT} s above it voids`,
    'the run. Engine is worn (20 %) and tanks are half full.',
    'Expect gusts off the walls. Small bank, steady power.',
  ],
  start(world) {
    const z = -4200;
    const x = canyonCenterX(z);
    const [dx, dz] = canyonDirection(z);
    return { x, y: world.heightmap.surfaceAt(x, z) + 60, z, heading: Math.atan2(dx, -dz) + Math.PI, speed: 50, gearDown: false, throttle: 0.6, fuel: 38, damage: { engine: 20 } };
  },
  setup(world) {
    return { rings: ringsAlongCanyon(world.heightmap, GATE_Z, GATE_HEIGHT, true), next: 0, points: 0, aboveTime: 0, ceiling: CEILING };
  },
  update(state, ctx) {
    const plane = ctx.plane;
    if (plane.position[1] > CEILING) {
      state.aboveTime += ctx.dt;
      if (state.aboveTime > TIME_ABOVE_LIMIT) ctx.finish('failed', 'SEEN ABOVE THE RIM LINE: RUN VOID');
    }
    const result = checkNextRing(state, ctx.previous, plane.position);
    if (result === 'pass') {
      const points = ringPoints(state.rings[state.next - 1]);
      state.points += points;
      ctx.message(`CHECKPOINT ${state.next} +${points}`, 'good');
      playCue('gate');
    } else if (result === 'miss') {
      ctx.message(`CHECKPOINT ${state.next} MISSED`, 'bad');
      playCue('miss');
    }
    if (state.next >= state.rings.length) {
      const passed = ringsPassed(state);
      if (passed >= 5) ctx.finish('success', `${passed} OF 6 CHECKPOINTS BELOW THE RIM`);
      else ctx.finish('failed', `ONLY ${passed} OF 6 CHECKPOINTS: 5 NEEDED`);
    }
    if (ctx.elapsed > 300) ctx.finish('failed', 'NIGHT FELL BEFORE THE END OF THE RUN');
  },
  hud(state, plane) {
    const ring = state.rings[state.next];
    const callouts = [];
    const margin = CEILING - plane.position[1];
    if (margin < 0) callouts.push({ text: `ABOVE RIM LINE ${(TIME_ABOVE_LIMIT - state.aboveTime).toFixed(1)} S`, tone: 'bad' });
    else if (margin < 30) callouts.push({ text: 'NEAR RIM LINE', tone: 'warn' });
    else if (ring) callouts.push(gateGuidance(state, plane, 'GATE'));
    return {
      counter: `GATE ${Math.min(state.next + 1, 6)} / 6`,
      objectiveLine: ring ? `NEXT ${Math.round(distanceToNextRing(state, plane.position))} M · CEILING ${Math.round(CEILING * 3.28084)} FT` : 'RUN COMPLETE',
      target: ring ? [ring.x, ring.y, ring.z] : null,
      callouts,
      ceiling: CEILING,
      progress: state.rings.map((r) => r.result),
    };
  },
  draws(state, assets, time, eye) {
    return ringDraws(assets.ring, state.rings, state.next, time, eye);
  },
  score(state, plane, elapsed) {
    const passed = ringsPassed(state);
    const stealth = Math.max(0, Math.round((TIME_ABOVE_LIMIT - state.aboveTime) * 20));
    return {
      points: state.points + stealth + Math.round(plane.fuel * 2),
      lines: [
        ['CHECKPOINTS', `${passed} / 6`],
        ['ACCURACY', `${state.points} PTS`],
        ['TIME ABOVE RIM', `${state.aboveTime.toFixed(1)} S  (+${stealth})`],
        ['FUEL LEFT', `${Math.round(plane.fuel)} L  (+${Math.round(plane.fuel * 2)})`],
        ['RUN TIME', `${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}`],
      ],
    };
  },
};
