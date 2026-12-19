// Mission 11, CANYON MAIL: four survey camps down the gorge are waiting for their mail. Fly the
// gorge north from its mouth and throw a canvas bag (SPACE) onto each camp's white-cross marker. No
// parachutes: release under 150 ft or the bag bursts, and lead the marker by the throw.
import { canyonCenterX, canyonDirection } from '../world/canyon-path.js';
import { MAIL_RADIUS } from '../world/mail-marker.js';
import { releaseLoad, stepLoad, predictImpact, groundDistance } from './ballistic-drop.js';
import { mat4Translation } from '../core/math3d.js';
import { playCue } from '../audio/warning-sounds.js';
import { UNITS } from '../core/config.js';

// Camps on the flat terrace steps of the rims (offsets from the gorge centre line, in metres).
const MARKERS = [
  { name: 'NORTH WALL', z: 2800, side: -725 },
  { name: 'FERN LEDGE', z: 1200, side: -800 },
  { name: 'RED STEPS', z: -200, side: 750 },
  { name: 'SOUTH BEND', z: -1800, side: -800 },
];
const MAX_THROW_HEIGHT = 46;
const BAG_DRAG = 0.06;

function bagPoints(distance) {
  if (distance <= MAIL_RADIUS.bull) return 100;
  if (distance <= MAIL_RADIUS.good) return 60;
  if (distance <= MAIL_RADIUS.fair) return 30;
  return 0;
}

export const canyonMail = {
  id: 'canyon-mail',
  name: 'CANYON MAIL',
  place: 'VERMILION GORGE CAMPS',
  atmosphere: 'dawn',
  goal: 'LOW MAIL DROPS',
  short: 'MAIL',
  objective: 'Throw 4 mail bags onto the camp markers',
  targetLabel: 'MARKER',
  briefing: [
    'Four gorge camps, four mail bags, no parachutes.',
    'Come in low (under 150 ft) and slow, lead the white',
    'cross and press SPACE. Bull 100, inner 60, outer 30.',
    'Three bags on their markers to complete the run.',
  ],
  start(world) {
    const z = 3700;
    const x = canyonCenterX(z);
    const [dx, dz] = canyonDirection(z);
    // Over the gorge mouth, above the rim line (the camps sit on the rim terraces, 430-500 m).
    return { x, y: Math.max(world.heightmap.surfaceAt(x, z) + 200, 560), z, heading: Math.atan2(dx, -dz), speed: 46, gearDown: false, throttle: 0.6, fuel: 120, cargo: 4 };
  },
  setup(world) {
    const markers = MARKERS.map((m, index) => {
      const x = canyonCenterX(m.z) + m.side;
      return { ...m, index, x, y: world.heightmap.heightAt(x, m.z), delivered: false, points: 0, distance: null };
    });
    return { markers, bags: [], thrown: 0, points: 0, tick: 0, impact: null };
  },
  drop(state, ctx) {
    const plane = ctx.plane;
    if (plane.cargo <= 0) {
      ctx.message('NO MAIL LEFT ON BOARD', 'bad');
      return;
    }
    plane.cargo -= 1;
    state.thrown += 1;
    const bag = releaseLoad(plane.position, plane.velocity, BAG_DRAG);
    bag.burst = plane.heightAboveGround > MAX_THROW_HEIGHT;
    state.bags.push(bag);
    playCue('drop');
    ctx.message(bag.burst ? 'THROWN TOO HIGH: THE BAG WILL BURST' : `BAG ${state.thrown} AWAY`, bag.burst ? 'bad' : 'info');
  },
  update(state, ctx) {
    const plane = ctx.plane;
    const heightmap = ctx.world.heightmap;
    state.tick += 1;
    if (state.tick % 6 === 0) state.impact = plane.cargo > 0 ? predictImpact(plane, heightmap, BAG_DRAG) : null;
    for (const bag of state.bags) {
      if (!stepLoad(bag, heightmap, ctx.dt)) continue;
      const hit = state.markers
        .filter((m) => !m.delivered)
        .map((m) => ({ m, distance: groundDistance(bag.position, m.x, m.z) }))
        .sort((a, b) => a.distance - b.distance)[0];
      const points = hit && !bag.burst ? bagPoints(hit.distance) : 0;
      if (points > 0) {
        hit.m.delivered = true;
        hit.m.points = points;
        hit.m.distance = hit.distance;
        state.points += points;
        ctx.message(`MAIL AT ${hit.m.name} · ${Math.round(hit.distance)} M · +${points}`, 'good');
        playCue('gate');
      } else ctx.message(bag.burst ? 'BAG BURST ON IMPACT' : hit ? `BAG MISSED ${hit.m.name} BY ${Math.round(hit.distance)} M` : 'BAG LOST', 'bad');
    }
    const delivered = state.markers.filter((m) => m.delivered).length;
    const inFlight = state.bags.some((bag) => !bag.landed);
    if (delivered === 4) ctx.finish('success', 'ALL FOUR CAMPS HAVE THEIR MAIL');
    else if (plane.cargo <= 0 && !inFlight) {
      if (delivered >= 3) ctx.finish('success', `${delivered} OF 4 CAMPS SERVED`);
      else ctx.finish('failed', `ONLY ${delivered} OF 4 BAGS ON TARGET: 3 NEEDED`);
    }
    // At the time limit three camps served is still a pass (the rule is 3 of 4).
    if (ctx.elapsed > 480) {
      if (delivered >= 3) ctx.finish('success', `TIME UP · ${delivered} OF 4 CAMPS SERVED`);
      else ctx.finish('failed', `OUT OF TIME · ${delivered} OF 4 BAGS ON TARGET`);
    }
  },
  hud(state, plane) {
    const next = state.markers.find((m) => !m.delivered);
    const delivered = state.markers.filter((m) => m.delivered).length;
    const callouts = [];
    let line = 'ALL MAIL DELIVERED';
    if (next) {
      const d = Math.hypot(next.x - plane.position[0], next.z - plane.position[2]);
      line = `${next.name} ${Math.round(d)} M · ${plane.cargo} BAGS ON BOARD`;
      if (d < 800 && plane.cargo > 0) {
        if (plane.heightAboveGround > MAX_THROW_HEIGHT) callouts.push({ text: `TOO HIGH TO THROW (MAX ${Math.round(MAX_THROW_HEIGHT * UNITS.feet)} FT)`, tone: 'warn' });
        else if (state.impact) {
          const miss = groundDistance(state.impact, next.x, next.z);
          callouts.push(miss <= MAIL_RADIUS.good ? { text: 'ON THE CROSS: THROW NOW', tone: 'good' } : { text: `THROW LANDS ${Math.round(miss)} M OFF`, tone: 'warn' });
        }
      }
    }
    return {
      counter: `CAMP ${Math.min(4, delivered + 1)} / 4`,
      objectiveLine: line,
      target: next ? [next.x, next.y + 18, next.z] : null,
      callouts,
      progress: state.markers.map((m) => (m.delivered ? 'pass' : null)),
    };
  },
  draws(state, assets) {
    const draws = state.markers.map((m) => ({ mesh: assets.mailMarker(m.x, m.z) }));
    for (const bag of state.bags) {
      if (bag.landed && bag.age > 6) continue;
      draws.push({ mesh: assets.mailBag, model: mat4Translation(bag.position[0], bag.position[1] + 0.75, bag.position[2]) });
    }
    return draws;
  },
  score(state, plane, elapsed) {
    const lines = state.markers.map((m) => [m.name, m.delivered ? `${Math.round(m.distance)} M  ${m.points} PTS` : 'NO MAIL']);
    const bonus = Math.max(0, Math.round((300 - elapsed) * 2));
    lines.push(['TIME BONUS', `${bonus} PTS`]);
    return { points: state.points * 3 + bonus, lines };
  },
};
