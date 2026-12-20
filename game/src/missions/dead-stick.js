// DEAD STICK (Goldmeadow Plains): the engine has seized over the farmland. No power, no second
// try: hold best-glide speed, choose a strip you can reach (Meadowbrook is the long grass one),
// plan the circuit with height to spare and land. Any strip counts, and a flat field is better
// than a hedge; the landing is scored.
import { getAirfield, runwayWorld } from '../world/airfields.js';
import { watchLanding, approachHud, landingLines } from './field-landing.js';
import { UNITS } from '../core/config.js';

const BEST_GLIDE = 34;

export const deadStick = {
  id: 'dead-stick',
  name: 'DEAD STICK',
  region: 'grassland',
  place: 'MEADOWBROOK STRIP',
  atmosphere: 'harvest',
  goal: 'ENGINE-OUT GLIDE',
  short: 'GLIDE',
  objective: 'Glide to a strip with the engine dead',
  targetField: 'meadowbrook',
  targetLabel: 'MEADOWBROOK',
  briefing: [
    'The engine seized at 2,100 ft. There is no power.',
    `Hold best glide (${Math.round(BEST_GLIDE * UNITS.knots)} kt), flaps up, gear up until`,
    'the strip is made. Meadowbrook is 4 km south-west;',
    'any strip counts. Too high is as bad as too low.',
  ],
  start() {
    // 3.7 km north-east of Meadowbrook over the fields, 2,100 ft above the strip, heading
    // south-west: the strip is reachable, but the approach must be planned to land northbound.
    const field = getAirfield('meadowbrook');
    const [x, z] = runwayWorld(field, 2800, 1500);
    return { x, y: field.elevation + 650, z, heading: Math.PI + 0.35, speed: 36, gearDown: false, throttle: 0, fuel: 40, damage: { engine: 100 } };
  },
  setup() {
    return { field: getAirfield('meadowbrook'), landing: null, airborne: true, engineKilled: false };
  },
  update(state, ctx) {
    const plane = ctx.plane;
    if (!state.engineKilled) {
      plane.engineRunning = false;
      plane.throttle = 0;
      state.engineKilled = true;
      ctx.message('ENGINE SEIZED: BEST GLIDE NOW', 'bad');
    }
    plane.throttle = 0;
    watchLanding(state, ctx, 'meadowbrook', (landing, field) => ctx.finish('success', `DEAD-STICK LANDING AT ${field.name.split(' ')[0]} · ${landing.grade}`), true);
    if (ctx.elapsed > 420) ctx.finish('failed', 'OUT OF TIME');
  },
  hud(state, plane) {
    const a = approachHud(state.field, plane);
    const glideKt = Math.round(BEST_GLIDE * UNITS.knots);
    const speedKt = plane.airspeed * UNITS.knots;
    const reachable = a.distance / Math.max(1, plane.position[1] - state.field.elevation) < 9;
    const callouts = [];
    if (!plane.onGround) {
      if (speedKt < glideKt - 6) callouts.push({ text: `SLOW: NOSE DOWN TO ${glideKt} KT`, tone: 'warn' });
      else if (speedKt > glideKt + 10) callouts.push({ text: `FAST: TRADE SPEED FOR GLIDE ${glideKt} KT`, tone: 'warn' });
      else callouts.push({ text: reachable ? 'BEST GLIDE · FIELD IN REACH' : 'BEST GLIDE · FIELD BEYOND REACH', tone: reachable ? 'good' : 'bad' });
    }
    return {
      counter: state.landing ? 'ROLLOUT' : `GLIDE ${(a.distance / Math.max(1, plane.position[1] - state.field.elevation)).toFixed(1)} : 1`,
      objectiveLine: `${a.label} · ${(a.distance / 1000).toFixed(1)} KM · ${Math.round((plane.position[1] - state.field.elevation) * UNITS.feet)} FT ABOVE`,
      target: a.threshold,
      approachField: state.field,
      approach: a.guide,
      callouts,
      progress: [reachable ? 'pass' : null, state.landing ? 'pass' : null],
    };
  },
  draws() {
    return [];
  },
  score(state) {
    const lines = landingLines(state.landing, 'ANY STRIP');
    return { points: state.landing ? state.landing.points * 8 : 0, lines, landing: state.landing };
  },
};
