// LONG FERRY (Goldmeadow Plains): take off from Meadowbrook's grass strip with too little fuel for
// comfort and ferry the plane to Harrow Farm Strip, 8 km north-west across the river, and land it
// there. Full power drinks the tanks; the cruise must be flown lean. The landing is scored:
// touchdown rate, centre line, zone.
import { getAirfield, runwayWorld } from '../world/airfields.js';
import { GEAR_HEIGHT } from '../aircraft/landing-gear.js';
import { scoreLanding } from '../flight/landing-score.js';
import { approachGuide } from '../flight/autopilot.js';
import { runwayUnder } from '../flight/ground-contact.js';

export const longFerry = {
  id: 'long-ferry',
  name: 'LONG FERRY',
  region: 'grassland',
  place: 'HARROW FARM STRIP',
  atmosphere: 'summer',
  goal: 'FERRY AND LANDING',
  short: 'FERRY',
  objective: 'Fly to Harrow Farm Strip and land',
  targetField: 'harrow',
  targetLabel: 'HARROW',
  briefing: [
    'Deliver the plane to Harrow Farm, 8 km north-west.',
    'Tanks hold 52 L: climb at full power, then cruise at',
    '55-65 % throttle. Join the approach from the south,',
    'gear down, flaps 2, follow the glideslope and land.',
  ],
  start() {
    const field = getAirfield('meadowbrook');
    const [x, z] = runwayWorld(field, -field.length / 2 + 40, 0);
    return { x, y: field.elevation + GEAR_HEIGHT, z, heading: field.heading, speed: 0, onGround: true, gearDown: true, flaps: 1, throttle: 0, fuel: 52 };
  },
  setup() {
    return { field: getAirfield('harrow'), airborne: false, landing: null };
  },
  update(state, ctx) {
    const plane = ctx.plane;
    if (ctx.events.includes('liftoff')) {
      state.airborne = true;
      ctx.message('AIRBORNE: GEAR UP, CLIMB TO 2,500 FT', 'info');
    }
    if (ctx.events.includes('touchdown') && state.airborne) {
      const record = plane.lastTouchdown;
      if (record.field && record.field.id === 'harrow') {
        state.landing = scoreLanding(record);
        ctx.message(`TOUCHDOWN ${Math.round(record.fpm)} FPM · GRADE ${state.landing.grade}`, state.landing.points >= 50 ? 'good' : 'warn');
      } else ctx.message('TOUCHDOWN AWAY FROM HARROW', 'warn');
    }
    if (ctx.events.includes('stopped') && state.airborne) {
      const under = runwayUnder(plane.position[0], plane.position[2]);
      if (under && under.field.id === 'harrow' && state.landing) ctx.finish('success', `DELIVERED TO HARROW · LANDING ${state.landing.grade}`);
      else ctx.finish('failed', under ? `LANDED AT ${under.field.name}, NOT HARROW` : 'STOPPED OFF AIRPORT');
    }
    if (ctx.elapsed > 600) ctx.finish('failed', 'OUT OF TIME');
  },
  hud(state, plane) {
    const field = state.field;
    const guide = approachGuide(field, plane.position[0], plane.position[2]);
    const [tx, tz] = runwayWorld(field, -field.length / 2, 0);
    const d = Math.hypot(tx - plane.position[0], tz - plane.position[2]);
    return {
      counter: state.airborne ? 'LEG 2 / 2' : 'LEG 1 / 2',
      objectiveLine: `HARROW THRESHOLD ${(d / 1000).toFixed(1)} KM · RWY ${String(Math.round(((field.heading * 57.3 + 360) % 360) / 10)).padStart(2, '0')}`,
      target: [tx, field.elevation + 30, tz],
      approachField: field,
      approach: guide,
      progress: [state.airborne ? 'pass' : null, state.landing ? 'pass' : null],
    };
  },
  draws() {
    return [];
  },
  score(state, plane) {
    const landing = state.landing;
    const lines = landing ? landing.items.map((item) => [item.label, `${item.value}  ${item.points}/${item.max}`]) : [['LANDING', 'NONE AT HARROW']];
    lines.push(['FUEL LEFT', `${Math.round(plane.fuel)} L`]);
    return { points: (landing ? landing.points * 5 : 0) + Math.round(plane.fuel * 4), lines, landing };
  },
};
