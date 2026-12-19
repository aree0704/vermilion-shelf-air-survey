// Mission 6, DUST SURVEY: a dust storm is rolling over the eastern terraces and the survey needs
// its last five beacon fixes before it buries them. Overfly each beacon low (inside 90 m and under
// 600 ft above it) in any order you choose. Visibility is short, gusts are violent and pulling
// hard in the bumps overstresses the airframe. Plan the route; mind the fuel.
import { getCamp } from '../world/camps.js';
import { beaconDraws } from '../world/survey-beacon.js';
import { playCue } from '../audio/warning-sounds.js';

const BEACON_SPOTS = [[1500, -900], [2900, -1700], [3600, 400], [2300, 1000], [800, -2900]];
const CAPTURE_RADIUS = 90;
const CAPTURE_HEIGHT = 180;

export const dustSurvey = {
  id: 'dust-survey',
  name: 'DUST SURVEY',
  place: 'EASTERN TERRACES',
  atmosphere: 'dust',
  goal: 'BEACON SURVEY',
  short: 'BEACONS',
  objective: 'Overfly 5 beacons in any order',
  targetLabel: 'BEACON',
  briefing: [
    'A dust storm is burying the eastern survey beacons.',
    'Overfly all five, low (under 600 ft above each), in any',
    'order. Visibility is short and the gusts are strong:',
    'small corrections, no hard pulls, watch the airframe.',
  ],
  start(world) {
    const camp = getCamp('spring-camp');
    return { x: camp.x - 600, y: world.heightmap.surfaceAt(camp.x - 600, camp.z + 900) + 160, z: camp.z + 900, heading: 0.9, speed: 52, gearDown: false, throttle: 0.62, fuel: 60, damage: { airframe: 10 } };
  },
  setup(world) {
    const beacons = BEACON_SPOTS.map(([x, z], index) => ({ index, x, z, ground: world.heightmap.surfaceAt(x, z), captured: false, at: 0 }));
    return { beacons, captured: 0 };
  },
  update(state, ctx) {
    const plane = ctx.plane;
    for (const beacon of state.beacons) {
      if (beacon.captured) continue;
      const d = Math.hypot(beacon.x - plane.position[0], beacon.z - plane.position[2]);
      if (d < CAPTURE_RADIUS && plane.position[1] - beacon.ground < CAPTURE_HEIGHT) {
        beacon.captured = true;
        beacon.at = ctx.elapsed;
        state.captured += 1;
        ctx.message(`BEACON ${beacon.index + 1} FIXED · ${state.captured} / 5`, 'good');
        playCue('gate');
      }
    }
    if (state.captured >= 5) ctx.finish('success', 'ALL FIVE BEACONS FIXED');
    if (ctx.elapsed > 540) ctx.finish('failed', `STORM CLOSED IN: ${state.captured} OF 5 FIXED`);
  },
  /** The nearest beacon still wanted. */
  nearest(state, plane) {
    let best = null;
    for (const beacon of state.beacons) {
      if (beacon.captured) continue;
      const d = Math.hypot(beacon.x - plane.position[0], beacon.z - plane.position[2]);
      if (!best || d < best.d) best = { beacon, d };
    }
    return best;
  },
  hud(state, plane) {
    const near = this.nearest(state, plane);
    const callouts = [];
    if (near && near.d < 600) {
      const high = plane.position[1] - near.beacon.ground - CAPTURE_HEIGHT;
      callouts.push(high > 0 ? { text: `TOO HIGH FOR BEACON ${near.beacon.index + 1} · -${Math.round(high * 3.28)} FT`, tone: 'warn' } : { text: `BEACON ${near.beacon.index + 1} IN RANGE`, tone: 'good' });
    }
    return {
      counter: `BEACON ${Math.min(state.captured + 1, 5)} / 5`,
      objectiveLine: near ? `NEAREST #${near.beacon.index + 1} ${Math.round(near.d)} M · ANY ORDER` : 'SURVEY COMPLETE',
      target: near ? [near.beacon.x, near.beacon.ground + 50, near.beacon.z] : null,
      callouts,
      progress: state.beacons.map((b) => (b.captured ? 'pass' : null)),
    };
  },
  draws(state, assets, time) {
    return beaconDraws(assets.beacon, state.beacons, time);
  },
  score(state, plane, elapsed) {
    const lines = state.beacons.map((b) => [`BEACON ${b.index + 1}`, b.captured ? `FIXED AT ${Math.floor(b.at / 60)}:${String(Math.floor(b.at % 60)).padStart(2, '0')}` : 'MISSED']);
    lines.push(['AIRFRAME', `${Math.round(plane.damage.airframe)} % DAMAGED`]);
    const timeBonus = state.captured >= 5 ? Math.max(0, Math.round((360 - elapsed) * 2)) : 0;
    return { points: state.captured * 150 + timeBonus + Math.round((100 - plane.damage.airframe) * 2), lines };
  },
};
