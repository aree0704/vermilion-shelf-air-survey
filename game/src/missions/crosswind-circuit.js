// CROSSWIND CIRCUIT (Saltwind Coast): pattern work at Port Aven Field in a gusty 17 kt sea breeze
// blowing straight off the water across the runway. Fly the right-hand circuit over the hills
// through four gates (crosswind, downwind, end of downwind, base) at the right heights, then land
// on the centre line while the wind tries to push you off it.
import { getAirfield, runwayWorld } from '../world/airfields.js';
import { ringDraws } from '../world/target-ring.js';
import { checkNextRing, distanceToNextRing, gateGuidance, ringPoints, ringsPassed } from './ring-gates.js';
import { watchLanding, approachHud, landingLines } from './field-landing.js';
import { playCue } from '../audio/warning-sounds.js';

// Gate points in runway coordinates: along (+ toward the far end), across (+ right), height (m).
const START = [700, 0];
// A right-hand circuit, inland over the hills (the left side is the beach and the sea).
const GATES = [
  { name: 'CROSSWIND', along: 1300, across: 500, height: 190 },
  { name: 'DOWNWIND', along: 300, across: 1150, height: 300 },
  { name: 'END DOWNWIND', along: -1000, across: 1150, height: 260 },
  { name: 'BASE', along: -1550, across: 350, height: 185 },
];

function circuitRings(field) {
  let [px, pz] = runwayWorld(field, START[0], START[1]);
  return GATES.map((gate) => {
    const [x, z] = runwayWorld(field, gate.along, gate.across);
    const heading = Math.atan2(x - px, -(z - pz));
    px = x;
    pz = z;
    return { x, y: field.elevation + gate.height, z, heading, name: gate.name, result: null, miss: 0 };
  });
}

export const crosswindCircuit = {
  id: 'crosswind-circuit',
  name: 'CROSSWIND CIRCUIT',
  region: 'coast',
  place: 'PORT AVEN FIELD',
  atmosphere: 'crosswind',
  goal: 'PATTERN + LANDING',
  short: 'CIRCUIT',
  objective: 'Fly the 4 circuit gates, then land',
  targetField: 'port-aven',
  targetLabel: 'GATE',
  briefing: [
    'Check ride: a right-hand circuit in a 17 kt sea breeze.',
    'Climb out, then fly the crosswind, downwind and base',
    'gates at their heights. Crab into the wind on final,',
    'kick straight and land on the centre line.',
  ],
  start() {
    const field = getAirfield('port-aven');
    const [x, z] = runwayWorld(field, START[0], START[1]);
    return { x, y: field.elevation + 110, z, heading: field.heading, speed: 42, gearDown: false, flaps: 1, throttle: 0.85, fuel: 70 };
  },
  setup() {
    const field = getAirfield('port-aven');
    return { field, rings: circuitRings(field), next: 0, points: 0, landing: null, airborne: true };
  },
  update(state, ctx) {
    const result = checkNextRing(state, ctx.previous, ctx.plane.position);
    if (result) {
      const ring = state.rings[state.next - 1];
      if (result === 'pass') {
        const points = ringPoints(ring);
        state.points += points;
        ctx.message(`${ring.name} GATE +${points}`, 'good');
        playCue('gate');
      } else {
        ctx.message(`${ring.name} GATE MISSED`, 'bad');
        playCue('miss');
      }
    }
    watchLanding(state, ctx, 'port-aven', (landing) => {
      const passed = ringsPassed(state);
      if (passed >= 3) ctx.finish('success', `CIRCUIT ${passed} / 4 · LANDING ${landing.grade}`);
      else ctx.finish('failed', `LANDED, BUT ONLY ${passed} OF 4 GATES`);
    });
    if (ctx.elapsed > 480) ctx.finish('failed', 'OUT OF TIME');
  },
  hud(state, plane) {
    const ring = state.rings[state.next];
    const a = approachHud(state.field, plane);
    if (ring) {
      return {
        counter: `GATE ${state.next + 1} / 4`,
        objectiveLine: `${ring.name} ${Math.round(distanceToNextRing(state, plane.position))} M · ${Math.round((ring.y - state.field.elevation) * 3.28084)} FT AGL`,
        target: [ring.x, ring.y, ring.z],
        callouts: [gateGuidance(state, plane, 'GATE')],
        progress: [...state.rings.map((r) => r.result), null],
      };
    }
    return {
      counter: state.landing ? 'ROLLOUT' : 'FINAL',
      objectiveLine: `${a.label} · ${(a.distance / 1000).toFixed(1)} KM · CROSSWIND 17 KT`,
      target: a.threshold,
      approachField: state.field,
      approach: a.guide,
      progress: [...state.rings.map((r) => r.result), state.landing ? 'pass' : null],
    };
  },
  draws(state, assets, time, eye) {
    return ringDraws(assets.ring, state.rings, state.next, time, eye);
  },
  score(state) {
    const lines = [['CIRCUIT GATES', `${ringsPassed(state)} / 4  ${state.points} PTS`], ...landingLines(state.landing, 'PORT AVEN')];
    return { points: state.points + (state.landing ? state.landing.points * 5 : 0), lines, landing: state.landing };
  },
};
