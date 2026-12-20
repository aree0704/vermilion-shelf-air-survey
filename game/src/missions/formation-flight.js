// LEAD AND WING (Saltwind Coast): the company's Condor twin is flying a photo lap of the coast
// (over the harbour, out to sea, round the lighthouse and back over the headland) and needs a
// wingman in the frame. Hold the slot (behind the lead, a little to the side, level with it) for
// 150 seconds of the lap. Power and bank discipline decide it: overshoot and you lose it.
import { createAircraft } from '../flight/aircraft-state.js';
import { stepFlight } from '../flight/flight-model.js';
import { cruiseControls } from '../flight/autopilot.js';
import { CONDOR } from '../flight/airframe-condor.js';
import { dot, sub } from '../core/math3d.js';
import { UNITS } from '../core/config.js';

const ROUTE = [[900, 2400], [-1900, 600], [-3500, -2400], [300, -2800]];
const LEAD_SPEED = 46;
const SLOT_NEEDED = 150;
const SLOT = { near: 25, far: 120, height: 30 };

function routeAltitude(heightmap, x, z) {
  return Math.max(330, heightmap.surfaceAt(x, z) + 230);
}

/** Where the wingman sits relative to the lead: behind (+), to the side, above, and distance. */
export function slotGeometry(lead, plane) {
  const r = sub(plane.position, lead.position);
  return { behind: -dot(r, lead.forward), side: dot(r, lead.right), above: r[1], distance: Math.hypot(r[0], r[1], r[2]) };
}

function inSlot(g) {
  return g.behind > 0 && g.distance >= SLOT.near && g.distance <= SLOT.far && Math.abs(g.above) <= SLOT.height;
}

export const formationFlight = {
  id: 'lead-and-wing',
  name: 'LEAD AND WING',
  region: 'coast',
  place: 'HARBOUR AND HEADLAND',
  atmosphere: 'seabreeze',
  goal: 'FORMATION FLYING',
  short: 'FORMATION',
  objective: 'Hold the slot on the lead for 150 s',
  targetLabel: 'LEAD',
  briefing: [
    'The Condor is flying a coast photo lap: hold its wing.',
    'Stay 80-400 ft behind it, a little to the side and',
    'level. Small throttle changes, gentle bank: chase too',
    'hard and you overshoot. 150 s in the slot to pass.',
  ],
  start(world) {
    const [x, z] = ROUTE[3];
    const [tx, tz] = ROUTE[0];
    const heading = Math.atan2(tx - x, -(tz - z));
    const back = [-Math.sin(heading) * 260, Math.cos(heading) * 260];
    return { x: x + back[0] + Math.cos(heading) * 40, y: routeAltitude(world.heightmap, x, z) - 10, z: z + back[1] + Math.sin(heading) * 40, heading, speed: LEAD_SPEED, gearDown: false, throttle: 0.55, fuel: 90 };
  },
  setup(world) {
    const [x, z] = ROUTE[3];
    const [tx, tz] = ROUTE[0];
    const lead = createAircraft({ x, y: routeAltitude(world.heightmap, x, z), z, heading: Math.atan2(tx - x, -(tz - z)), speed: LEAD_SPEED, gearDown: false, throttle: 0.55 }, CONDOR);
    return { lead, others: [lead], leg: 0, lap: false, slotTime: 0, points: 0, lostFor: 0, inSlot: false, geometry: null };
  },
  update(state, ctx) {
    const lead = state.lead;
    const [wx, wz] = ROUTE[state.leg];
    const goal = { x: wx, z: wz, altitude: routeAltitude(ctx.world.heightmap, lead.position[0] + lead.forward[0] * 600, lead.position[2] + lead.forward[2] * 600), speed: LEAD_SPEED, maxBank: 0.35 };
    stepFlight(lead, cruiseControls(lead, goal), ctx.world, ctx.dt);
    if (Math.hypot(wx - lead.position[0], wz - lead.position[2]) < 260) {
      state.leg = (state.leg + 1) % ROUTE.length;
      if (state.leg === 0) state.lap = true;
      if (state.leg === 3 && !state.lap) ctx.message('LEAD: LAST LEG, STAY WITH ME', 'info');
    }
    const g = slotGeometry(lead, ctx.plane);
    state.geometry = g;
    const was = state.inSlot;
    state.inSlot = inSlot(g);
    if (state.inSlot) {
      state.slotTime += ctx.dt;
      // Closer to the ideal spot (60 m back, 30 m out) earns more.
      const quality = Math.max(0, 1 - Math.abs(g.distance - 65) / 80);
      state.points += ctx.dt * (4 + quality * 6);
      if (!was) ctx.message('IN THE SLOT', 'good');
    } else if (was) ctx.message(g.distance < SLOT.near ? 'TOO CLOSE: BREAK AWAY' : 'OUT OF THE SLOT', 'warn');
    state.lostFor = g.distance > 900 ? state.lostFor + ctx.dt : 0;
    if (state.slotTime >= SLOT_NEEDED) ctx.finish('success', `HELD THE SLOT ${Math.round(state.slotTime)} S`);
    else if (state.lostFor > 12) ctx.finish('failed', 'LOST THE LEAD');
    else if (state.lap && state.leg >= 1) ctx.finish('failed', `LAP OVER: ${Math.round(state.slotTime)} OF ${SLOT_NEEDED} S IN THE SLOT`);
    if (ctx.plane.crashed) state.others = [lead];
  },
  hud(state, plane) {
    const lead = state.lead;
    const g = state.geometry || slotGeometry(lead, plane);
    const callouts = [];
    if (state.inSlot) callouts.push({ text: `IN THE SLOT · ${Math.round(g.distance * UNITS.feet)} FT`, tone: 'good' });
    else if (g.behind < 0) callouts.push({ text: 'AHEAD OF THE LEAD: POWER BACK', tone: 'bad' });
    else if (g.distance > SLOT.far) callouts.push({ text: `CLOSE UP: ${Math.round(g.distance)} M BACK`, tone: 'warn' });
    else if (Math.abs(g.above) > SLOT.height) callouts.push({ text: g.above > 0 ? 'HIGH ON THE LEAD: DESCEND' : 'LOW ON THE LEAD: CLIMB', tone: 'warn' });
    else callouts.push({ text: 'TOO CLOSE: OPEN OUT', tone: 'bad' });
    const quarters = [0.25, 0.5, 0.75, 1].map((f) => (state.slotTime >= SLOT_NEEDED * f ? 'pass' : null));
    return {
      counter: `SLOT ${Math.round(state.slotTime)} / ${SLOT_NEEDED} S`,
      objectiveLine: `LEAD ${Math.round(g.distance)} M · LEG ${state.leg + 1} / 4 · ${Math.round(lead.airspeed * UNITS.knots)} KT`,
      target: [lead.position[0], lead.position[1] + 4, lead.position[2]],
      callouts,
      progress: quarters,
    };
  },
  draws() {
    return [];
  },
  score(state) {
    return {
      points: Math.round(state.points * 2),
      lines: [
        ['TIME IN SLOT', `${Math.round(state.slotTime)} S OF ${SLOT_NEEDED}`],
        ['SLOT QUALITY', `${Math.round(state.points)} PTS`],
        ['LAP', state.lap ? 'COMPLETE' : `LEG ${state.leg + 1} / 4`],
      ],
    };
  },
};
