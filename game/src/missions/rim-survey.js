// Mission 1, RIM SURVEY: fly the eight survey gates down Vermilion Gorge at golden hour. Some sit
// low between the walls, some up at rim height, so the pilot must manage energy: dive for the low
// gates without overspeeding, climb for the high ones without stalling. Clean centre passes and a
// quick time score best.
import { canyonCenterX, canyonDirection } from '../world/canyon-path.js';
import { checkNextRing, distanceToNextRing, gateGuidance, ringPoints, ringsAlongCanyon, ringsPassed } from './ring-gates.js';
import { ringDraws } from '../world/target-ring.js';
import { playCue } from '../audio/warning-sounds.js';

const GATE_Z = [3500, 2750, 2000, 1250, 500, -250, -1000, -1750];
const GATE_HEIGHT = [70, 120, 60, 170, 85, 230, 110, 70];
const TIME_PAR = 150;

export const rimSurvey = {
  id: 'rim-survey',
  name: 'RIM SURVEY',
  region: 'canyon',
  place: 'VERMILION GORGE',
  atmosphere: 'golden',
  goal: 'RING COURSE',
  short: 'RINGS',
  objective: 'Fly all 8 survey gates down the gorge',
  briefing: [
    'The survey crew needs a photo line down the gorge.',
    'Fly through the 8 orange gates in order. Low gates sit',
    'between the walls, high ones at the rim: trade height for',
    'speed and watch the stall horn on the climbs.',
  ],
  start(world) {
    const z = 4400;
    const x = canyonCenterX(z);
    const [dx, dz] = canyonDirection(z);
    return { x, y: world.heightmap.surfaceAt(x, z) + 80, z, heading: Math.atan2(dx, -dz), speed: 52, gearDown: false, throttle: 0.62, fuel: 120 };
  },
  setup(world) {
    return { rings: ringsAlongCanyon(world.heightmap, GATE_Z, GATE_HEIGHT, false), next: 0, points: 0 };
  },
  update(state, ctx) {
    const result = checkNextRing(state, ctx.previous, ctx.plane.position);
    if (result === 'pass') {
      const points = ringPoints(state.rings[state.next - 1]);
      state.points += points;
      ctx.message(`GATE ${state.next} CLEARED +${points}`, 'good');
      playCue('gate');
    } else if (result === 'miss') {
      ctx.message(`GATE ${state.next} MISSED BY ${Math.round(state.rings[state.next - 1].miss - 24)} M`, 'bad');
      playCue('miss');
    }
    if (state.next >= state.rings.length) {
      const passed = ringsPassed(state);
      if (passed >= 6) ctx.finish('success', `${passed} OF 8 GATES CLEARED`);
      else ctx.finish('failed', `ONLY ${passed} OF 8 GATES: 6 NEEDED`);
    }
    if (ctx.elapsed > 420) ctx.finish('failed', 'OUT OF TIME: THE LIGHT IS GONE');
  },
  hud(state, plane) {
    const ring = state.rings[state.next];
    return {
      counter: `RING ${Math.min(state.next + 1, 8)} / 8`,
      objectiveLine: ring ? `NEXT GATE ${Math.round(distanceToNextRing(state, plane.position))} M · ${Math.round(ring.y * 3.28084)} FT` : 'COURSE COMPLETE',
      target: ring ? [ring.x, ring.y, ring.z] : null,
      callouts: ring ? [gateGuidance(state, plane, 'GATE')] : [],
      progress: state.rings.map((r) => r.result),
    };
  },
  draws(state, assets, time, eye) {
    return ringDraws(assets.ring, state.rings, state.next, time, eye);
  },
  score(state, plane, elapsed) {
    const timeBonus = Math.max(0, Math.round((TIME_PAR - elapsed) * 3));
    const passed = ringsPassed(state);
    return {
      points: state.points + (passed >= 6 ? timeBonus : 0),
      lines: [
        ['GATES CLEARED', `${passed} / 8`],
        ['GATE ACCURACY', `${state.points} PTS`],
        ['TIME', `${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')} (PAR 2:30)`],
        ['TIME BONUS', `${passed >= 6 ? timeBonus : 0} PTS`],
      ],
    };
  },
};
