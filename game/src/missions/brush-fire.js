// Mission 4, BRUSH FIRE: lightning has lit three brush fires on the terraces of the north gorge. The
// plane carries one tank of water: drop it low over a fire (SPACE), then refill by skimming the
// river below 30 ft for three seconds. A full tank is heavy: climbs are slow, stalls come early.
import { canyonCenterX, canyonDirection } from '../world/canyon-path.js';
import { releaseLoad, stepLoad, predictImpact, groundDistance } from './ballistic-drop.js';
import { mat4Translation, mat4Multiply, mat4Scale, mat4RotationY } from '../core/math3d.js';
import { getAtmosphere } from '../world/atmosphere.js';
import { GEAR_HEIGHT } from '../aircraft/landing-gear.js';
import { playCue } from '../audio/warning-sounds.js';
import { UNITS } from '../core/config.js';

// Fires on the flat low terraces of the northern gorge: [z, offset from the gorge centre line].
const FIRE_SPOTS = [[-2600, 540], [-3000, 700], [-3400, -400]];
const DOUSE_RADIUS = 45;
const MAX_DROP_HEIGHT = 90;
const SCOOP_HEIGHT = 9;
const SCOOP_SECONDS = 3;
const WATER_DRAG = 0.25;
const TANK_CARGO = 6;

function firePoints(distance) {
  if (distance <= 15) return 100;
  if (distance <= 30) return 70;
  return 40;
}

export const brushFire = {
  id: 'brush-fire',
  name: 'BRUSH FIRE',
  region: 'canyon',
  place: 'NORTH GORGE TERRACES',
  atmosphere: 'golden',
  goal: 'WATER BOMBING',
  short: 'FIRE',
  objective: 'Put out 3 fires: drop, scoop, repeat',
  targetLabel: 'FIRE',
  briefing: [
    'Three brush fires are burning in the north gorge.',
    'Drop the tank (SPACE) under 300 ft over a fire, then',
    'skim the river under 30 ft for 3 s to refill. A full',
    'tank is heavy: lower the nose, keep the speed up.',
  ],
  start(world) {
    // Over the gorge 1.4 km south of the fires, above the low northern rims, tank full.
    const z = -1200;
    const x = canyonCenterX(z);
    const [dx, dz] = canyonDirection(z);
    void world;
    return { x, y: 330, z, heading: Math.atan2(dx, -dz), speed: 46, gearDown: false, throttle: 0.7, fuel: 170, cargo: TANK_CARGO };
  },
  setup(world) {
    const fires = FIRE_SPOTS.map(([z, offset], index) => {
      const x = canyonCenterX(z) + offset;
      return { index, x, z, y: world.heightmap.heightAt(x, z), burning: true, points: 0 };
    });
    return { fires, tank: 1, loads: [], drops: 0, points: 0, scooping: false };
  },
  drop(state, ctx) {
    const plane = ctx.plane;
    if (state.tank < 0.95) {
      ctx.message('TANK EMPTY: SCOOP AT THE RIVER', 'bad');
      return;
    }
    state.tank = 0;
    plane.cargo = 0;
    state.drops += 1;
    const load = releaseLoad(plane.position, plane.velocity, WATER_DRAG);
    load.thin = plane.heightAboveGround > MAX_DROP_HEIGHT;
    state.loads.push(load);
    playCue('drop');
    ctx.message(load.thin ? 'DROP TOO HIGH: THE WATER MISTS AWAY' : `WATER AWAY · DROP ${state.drops}`, load.thin ? 'bad' : 'info');
  },
  update(state, ctx) {
    const plane = ctx.plane;
    const heightmap = ctx.world.heightmap;
    // Where the water would land if dropped now (the HUD's aim cue), refreshed ten times a second.
    state.tick = (state.tick || 0) + 1;
    if (state.tick % 6 === 0) state.impact = state.tank >= 0.95 ? predictImpact(plane, heightmap, WATER_DRAG) : null;
    // Scooping: low over open water, flying, tank not yet full.
    const overWater = heightmap.heightAt(plane.position[0], plane.position[2]) < heightmap.waterLevel - 1;
    const aboveWater = plane.position[1] - GEAR_HEIGHT - heightmap.waterLevel;
    state.scooping = overWater && aboveWater < SCOOP_HEIGHT && !plane.onGround && plane.airspeed > 22 && state.tank < 1;
    if (state.scooping) {
      const before = state.tank;
      state.tank = Math.min(1, state.tank + ctx.dt / SCOOP_SECONDS);
      plane.cargo = TANK_CARGO * state.tank;
      if (before < 0.02) ctx.message('SCOOPING: HOLD IT LOW AND LEVEL', 'info');
      if (state.tank >= 1) {
        ctx.message('TANK FULL: CLIMB OUT', 'good');
        playCue('gate');
      }
    }
    for (const load of state.loads) {
      if (!stepLoad(load, heightmap, ctx.dt)) continue;
      if (load.thin) continue;
      const hit = state.fires
        .filter((fire) => fire.burning)
        .map((fire) => ({ fire, distance: groundDistance(load.position, fire.x, fire.z) }))
        .sort((a, b) => a.distance - b.distance)[0];
      if (hit && hit.distance <= DOUSE_RADIUS) {
        hit.fire.burning = false;
        hit.fire.points = firePoints(hit.distance);
        state.points += hit.fire.points;
        ctx.message(`FIRE ${hit.fire.index + 1} OUT · ${Math.round(hit.distance)} M · +${hit.fire.points}`, 'good');
        playCue('gate');
      } else ctx.message(hit ? `MISSED BY ${Math.round(hit.distance)} M` : 'WATER WASTED', 'bad');
    }
    state.loads = state.loads.filter((load) => !load.landed || load.age < 4);
    const out = state.fires.filter((fire) => !fire.burning).length;
    if (out === state.fires.length) ctx.finish('success', `ALL FIRES OUT IN ${state.drops} DROPS`);
    if (ctx.elapsed > 720) ctx.finish('failed', `TIME UP: ${out} OF 3 FIRES OUT`);
  },
  hud(state, plane) {
    const burning = state.fires.filter((fire) => fire.burning);
    const nearest = burning
      .map((fire) => ({ fire, d: Math.hypot(fire.x - plane.position[0], fire.z - plane.position[2]) }))
      .sort((a, b) => a.d - b.d)[0];
    const full = state.tank >= 0.95;
    const callouts = [];
    let target = null;
    let line;
    if (full && nearest) {
      target = [nearest.fire.x, nearest.fire.y + 25, nearest.fire.z];
      line = `TANK FULL · FIRE ${nearest.fire.index + 1} ${Math.round(nearest.d)} M`;
      if (nearest.d < 900) {
        if (plane.heightAboveGround > MAX_DROP_HEIGHT) callouts.push({ text: `TOO HIGH TO DROP (MAX ${Math.round(MAX_DROP_HEIGHT * UNITS.feet)} FT)`, tone: 'warn' });
        else if (state.impact) {
          const miss = groundDistance(state.impact, nearest.fire.x, nearest.fire.z);
          callouts.push(miss <= 25 ? { text: 'ON TARGET: DROP NOW', tone: 'good' } : { text: `IMPACT ${Math.round(miss)} M OFF`, tone: 'warn' });
        }
      }
    } else {
      const z = Math.max(-4000, Math.min(4200, plane.position[2] - 500));
      target = [canyonCenterX(z), 40, z];
      line = state.scooping ? `SCOOPING ${Math.round(state.tank * 100)} %` : `TANK ${Math.round(state.tank * 100)} % · SCOOP AT THE RIVER`;
      if (state.scooping) callouts.push({ text: `SCOOPING ${Math.round(state.tank * 100)} %`, tone: 'good' });
    }
    return {
      counter: `FIRE ${Math.min(3, state.fires.length - burning.length + 1)} / 3`,
      objectiveLine: line,
      target,
      callouts,
      progress: state.fires.map((fire) => (fire.burning ? null : 'pass')),
    };
  },
  draws(state, assets, time) {
    const draws = [];
    const fx = assets.fire;
    const wind = getAtmosphere(brushFire.atmosphere).wind;
    const downwind = mat4RotationY(Math.atan2(-wind[2], wind[0]));
    for (const fire of state.fires) {
      const at = mat4Translation(fire.x, fire.y, fire.z);
      // The scorched ground stays whether the fire burns or not.
      draws.push({ mesh: fx.scorch, model: at });
      if (fire.burning) {
        // Each flame layer breathes at its own beat, so the colours flicker against each other.
        fx.flames.forEach((layer, k) => {
          const beat = time * layer.beat + fire.index * 1.7 + k;
          const tall = 1 + Math.sin(beat) * 0.12 + Math.sin(beat * 2.3) * 0.06;
          const sway = mat4RotationY(Math.sin(beat * 0.37) * 0.12);
          draws.push({ mesh: layer.mesh, model: mat4Multiply(at, mat4Multiply(sway, mat4Scale(1, tall, 1))), emissive: 1 });
        });
        // Embers rising through the column and starting again, drifting downwind as they climb.
        const turned = mat4Multiply(at, downwind);
        for (const phase of [0, 0.5]) {
          const rise = ((time * 0.11 + phase + fire.index * 0.3) % 1) * 70;
          draws.push({ mesh: fx.embers, model: mat4Multiply(turned, mat4Translation(rise * 0.5, rise, 0)), emissive: 1 });
        }
        draws.push({ mesh: fx.smokeCore, model: turned, transparent: true, alpha: 0.72 });
        draws.push({ mesh: fx.smokeVeil, model: turned, transparent: true, alpha: 0.32 });
      } else draws.push({ mesh: fx.steam, model: at, transparent: true, alpha: 0.4 });
    }
    for (const load of state.loads) {
      if (load.landed) continue;
      draws.push({ mesh: assets.fire.water, model: mat4Translation(load.position[0], load.position[1], load.position[2]), transparent: true, alpha: 0.7, emissive: 0.3 });
    }
    return draws;
  },
  score(state, plane, elapsed) {
    const lines = state.fires.map((fire) => [`FIRE ${fire.index + 1}`, fire.burning ? 'STILL BURNING' : `OUT  ${fire.points} PTS`]);
    lines.push(['DROPS USED', `${state.drops}`]);
    const bonus = Math.max(0, Math.round((600 - elapsed) * 2));
    lines.push(['TIME BONUS', `${bonus} PTS`]);
    return { points: state.points * 3 + bonus, lines };
  },
};
