// Mission 5, KETTLE MEDEVAC: a hurt surveyor waits on Kettle Mesa. Fly in at dusk with an engine
// that lost power in the dust (45 % damaged), a crosswind across the mesa and short fuel, and put
// the plane down on a 560 m gravel strip with cliffs at both ends. Run the engine hard and it
// fails; land long and you go off the edge.
import { getAirfield, runwayWorld } from '../world/airfields.js';
import { scoreLanding } from '../flight/landing-score.js';
import { approachGuide, finalApproachPoint } from '../flight/autopilot.js';
import { runwayUnder } from '../flight/ground-contact.js';

export const kettleMedevac = {
  id: 'kettle-medevac',
  name: 'KETTLE MEDEVAC',
  region: 'canyon',
  place: 'KETTLE MESA STRIP',
  atmosphere: 'dusk',
  goal: 'SHORT-FIELD LANDING',
  short: 'SHORT FIELD',
  objective: 'Land on the short mesa strip',
  targetField: 'kettle',
  targetLabel: 'KETTLE',
  briefing: [
    'A surveyor is hurt on Kettle Mesa. Daylight is going.',
    'The engine is 45 % damaged: above 92 % throttle it wears',
    'faster. The strip is 560 m of gravel between cliffs and the',
    'wind crosses it. Gear down, flaps 2, land in the first third.',
  ],
  start() {
    const field = getAirfield('kettle');
    const p = finalApproachPoint(field, 2600);
    return { x: p.x - p.forward[2] * 600, y: p.y + 90, z: p.z + p.forward[0] * 600, heading: field.heading - 0.3, speed: 46, gearDown: false, throttle: 0.6, fuel: 30, damage: { engine: 45 } };
  },
  setup() {
    return { field: getAirfield('kettle'), landing: null };
  },
  update(state, ctx) {
    const plane = ctx.plane;
    if (ctx.events.includes('touchdown')) {
      const record = plane.lastTouchdown;
      if (record.field && record.field.id === 'kettle') {
        state.landing = scoreLanding(record);
        ctx.message(`TOUCHDOWN ${Math.round(record.fpm)} FPM · GRADE ${state.landing.grade}`, state.landing.points >= 50 ? 'good' : 'warn');
      } else ctx.message('TOUCHDOWN AWAY FROM KETTLE', 'warn');
    }
    if (ctx.events.includes('stopped')) {
      const under = runwayUnder(plane.position[0], plane.position[2]);
      if (under && under.field.id === 'kettle' && state.landing) ctx.finish('success', `PATIENT ON BOARD · LANDING ${state.landing.grade}`);
      else ctx.finish('failed', 'STOPPED SHORT OF THE PATIENT');
    }
    if (ctx.elapsed > 420) ctx.finish('failed', 'NIGHT FELL: NO LANDING POSSIBLE');
  },
  hud(state, plane) {
    const field = state.field;
    const [tx, tz] = runwayWorld(field, -field.length / 2, 0);
    const d = Math.hypot(tx - plane.position[0], tz - plane.position[2]);
    const remaining = field.length / 2 - approachGuide(field, plane.position[0], plane.position[2]).local.along;
    const callouts = [];
    if (plane.onGround && remaining < 200) callouts.push({ text: `${Math.round(remaining)} M OF STRIP LEFT · BRAKE`, tone: 'bad' });
    return {
      counter: plane.onGround ? 'ROLLOUT' : d < 2500 ? 'FINAL' : 'INBOUND',
      objectiveLine: `KETTLE THRESHOLD ${(d / 1000).toFixed(1)} KM · 560 M STRIP`,
      target: [tx, field.elevation + 30, tz],
      approachField: field,
      callouts,
      progress: [d < 2500 ? 'pass' : null, state.landing ? 'pass' : null],
    };
  },
  draws() {
    return [];
  },
  score(state, plane, elapsed) {
    const landing = state.landing;
    const lines = landing ? landing.items.map((item) => [item.label, `${item.value}  ${item.points}/${item.max}`]) : [['LANDING', 'NONE AT KETTLE']];
    lines.push(['ENGINE', `${Math.round(plane.damage.engine)} % DAMAGED`]);
    const quick = Math.max(0, Math.round((240 - elapsed) * 2));
    return { points: (landing ? landing.points * 6 : 0) + quick, lines, landing };
  },
};
