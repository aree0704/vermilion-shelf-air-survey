// NIGHT MAIL (Saltwind Coast): the last mail run of the day comes home after dark. Fly in over the
// hills under a low moon, the sea a black sheet to the west, and land on Port Aven Field by its
// edge lights and PAPI alone. Overshoot the turn to final and you are over the water with nothing
// to see. The landing is scored.
import { getAirfield, runwayWorld } from '../world/airfields.js';
import { watchLanding, approachHud, landingLines } from './field-landing.js';

export const nightMail = {
  id: 'night-mail',
  name: 'NIGHT MAIL',
  region: 'coast',
  place: 'PORT AVEN FIELD',
  atmosphere: 'night',
  goal: 'NIGHT LANDING',
  short: 'NIGHT',
  objective: 'Land at Port Aven by the runway lights',
  targetField: 'port-aven',
  targetLabel: 'PORT AVEN',
  briefing: [
    'The mail plane is late and the sun is down.',
    'Find Port Aven by its edge lights, line up on the PAPI',
    '(two white, two red = on the path) and land. The sea',
    'is black beyond the beach: trust the altimeter.',
  ],
  start() {
    // Joining a right-hand downwind over the hills inland: abeam the field, 1.3 km east of it,
    // flying south at 1,000 ft above the strip.
    const field = getAirfield('port-aven');
    const [x, z] = runwayWorld(field, 500, 1300);
    return { x, y: field.elevation + 300, z, heading: field.heading + Math.PI, speed: 48, gearDown: false, throttle: 0.5, fuel: 55 };
  },
  setup() {
    return { field: getAirfield('port-aven'), landing: null, airborne: true };
  },
  update(state, ctx) {
    watchLanding(state, ctx, 'port-aven', (landing) => ctx.finish('success', `MAIL HOME · NIGHT LANDING ${landing.grade}`));
    if (ctx.elapsed > 480) ctx.finish('failed', 'OUT OF TIME');
  },
  hud(state, plane) {
    const a = approachHud(state.field, plane);
    const onFinal = Math.abs(a.guide.local.across) < 300 && a.guide.local.along < -state.field.length / 2 + 200;
    const leg = a.guide.local.along > -state.field.length / 2 ? 'DOWNWIND' : 'BASE';
    return {
      counter: state.landing ? 'ROLLOUT' : onFinal ? 'FINAL' : leg,
      objectiveLine: `${a.label} · ${(a.distance / 1000).toFixed(1)} KM · LIGHTS ON`,
      target: a.threshold,
      approachField: state.field,
      approach: a.guide,
      progress: [onFinal || state.landing ? 'pass' : null, state.landing ? 'pass' : null],
    };
  },
  draws() {
    return [];
  },
  score(state, plane) {
    const lines = landingLines(state.landing, 'PORT AVEN');
    lines.push(['FUEL LEFT', `${Math.round(plane.fuel)} L`]);
    return { points: (state.landing ? state.landing.points * 6 : 0) + Math.round(plane.fuel * 3), lines, landing: state.landing };
  },
};
