// Procedural height of the shelf from a seed: broad plateaus cut into flat terraces with steep
// risers (the stepped mesas), a winding gorge carved down to the river, and flat pads under every
// airstrip. Heights are baked into a grid; sampling interpolates exactly on the mesh triangles so
// the wheels touch what the eye sees.
import { clamp, smoothstep, lerp } from '../core/math3d.js';
import { fbm, ridged, valueNoise } from '../core/random.js';
import { CANYON, canyonCenterX } from './canyon-path.js';
import { AIRFIELDS, runwayLocal } from './airfields.js';
import { CAMPS } from './camps.js';

export const TERRAIN_SIZE = 10240;
export const TERRAIN_CELLS = 256;
export const CELL = TERRAIN_SIZE / TERRAIN_CELLS;
const HALF = TERRAIN_SIZE / 2;

/** Shape parameters of each look: how stepped the rock is and where the water sits. */
export const LOOKS = {
  mesa: { terraceStep: 62, terraceSharp: 0.72, waterLevel: CANYON.riverLevel, relief: 560, spires: true },
  fjord: { terraceStep: 0, terraceSharp: 0, waterLevel: 150, relief: 640, spires: false },
  cinder: { terraceStep: 40, terraceSharp: 0.35, waterLevel: 110, relief: 520, spires: true },
};

function terrace(h, step, sharp) {
  if (step <= 0) return h;
  const t = h / step;
  const base = Math.floor(t);
  const f = t - base;
  return (base + smoothstep(sharp, 1, f)) * step;
}

/** Raw height before airstrip pads, defined everywhere (also far outside the map). */
export function rawHeight(x, z, seed, look) {
  const shape = LOOKS[look] || LOOKS.mesa;
  const broad = fbm(x / 3100, z / 3100, seed, 4);
  const detail = ridged(x / 900, z / 900, seed + 101, 3);
  let h = 140 + broad * shape.relief + detail * 90 - 60;
  // Isolated buttes rise off the plateau.
  const butte = valueNoise(x / 700, z / 700, seed + 7);
  if (butte > 0.72) h += (butte - 0.72) * 900;
  h = terrace(h, shape.terraceStep, shape.terraceSharp);
  // The gorge: stepped walls down to the river floor.
  const across = Math.abs(x - canyonCenterX(z));
  const wobble = (valueNoise(x / 260, z / 260, seed + 3) - 0.5) * 120;
  const wallT = clamp((across + wobble - CANYON.floorHalfWidth) / (CANYON.wallHalfWidth - CANYON.floorHalfWidth), 0, 1);
  const floor = CANYON.riverLevel - 14 + smoothstep(0, 0.12, wallT) * 22;
  const wall = terrace(lerp(floor, h, Math.pow(wallT, 0.8)), shape.terraceStep * 0.8, shape.terraceSharp);
  h = wallT >= 1 ? h : Math.min(h, wall);
  // The far edges fall away into a lower basin, so the shelf reads as a shelf.
  const edge = Math.max(Math.abs(x), Math.abs(z));
  h -= smoothstep(HALF * 0.85, HALF * 1.6, edge) * 260;
  return h;
}

/** Airstrip pads: blend the raw height to each runway's elevation inside and around it. */
function padHeight(x, z, raw, pads) {
  let h = raw;
  for (const pad of pads) {
    const local = runwayLocal(pad.field, x, z);
    const outAlong = Math.max(0, Math.abs(local.along) - (pad.field.length / 2 + 120));
    const outAcross = Math.max(0, Math.abs(local.across) - (pad.field.width / 2 + 70));
    const out = Math.hypot(outAlong, outAcross);
    if (out < 260) h = lerp(pad.elevation, h, smoothstep(0, 260, out));
    // Approach corridors off both ends: rock is held below a 2.6 degree slope for 3 km so
    // every strip can be flown into on a normal glide path, whatever the seed.
    const beyond = Math.abs(local.along) - pad.field.length / 2;
    if (beyond > 0 && beyond < 3200) {
      const halfWidth = 90 + beyond * 0.12;
      const side = Math.abs(local.across);
      if (side < halfWidth + 220) {
        const cap = pad.elevation - 6 + beyond * 0.045;
        const blend = smoothstep(halfWidth + 220, halfWidth, side) * smoothstep(3200, 2600, beyond);
        if (h > cap) h = lerp(h, cap, blend);
      }
    }
  }
  return h;
}

/** Camp pads: round levelled clearings that blend back into the rock. */
function campHeight(x, z, raw, camps) {
  let h = raw;
  for (const camp of camps) {
    const d = Math.hypot(x - camp.x, z - camp.z);
    if (d < camp.radius + 200) h = lerp(camp.elevation, h, smoothstep(camp.radius, camp.radius + 200, d));
  }
  return h;
}

export function createHeightmap(seed, look) {
  const pads = AIRFIELDS.map((field) => ({ field, elevation: Math.max(rawHeight(field.x, field.z, seed, look), (LOOKS[look] || LOOKS.mesa).waterLevel + 25) }));
  for (const pad of pads) pad.field.elevation = pad.elevation;
  for (const camp of CAMPS) camp.elevation = Math.max(rawHeight(camp.x, camp.z, seed, look), (LOOKS[look] || LOOKS.mesa).waterLevel + 40);
  const n = TERRAIN_CELLS + 1;
  const heights = new Float32Array(n * n);
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const x = -HALF + i * CELL;
      const z = -HALF + j * CELL;
      heights[j * n + i] = padHeight(x, z, campHeight(x, z, rawHeight(x, z, seed, look), CAMPS), pads);
    }
  }
  const shape = LOOKS[look] || LOOKS.mesa;

  /** Height of the ground at (x, z), on the same triangles the mesh draws. */
  function heightAt(x, z) {
    const gx = (x + HALF) / CELL;
    const gz = (z + HALF) / CELL;
    if (gx < 0 || gz < 0 || gx >= TERRAIN_CELLS || gz >= TERRAIN_CELLS) return rawHeight(x, z, seed, look);
    const i = Math.floor(gx), j = Math.floor(gz);
    const fx = gx - i, fz = gz - j;
    const a = heights[j * n + i], b = heights[j * n + i + 1];
    const c = heights[(j + 1) * n + i], d = heights[(j + 1) * n + i + 1];
    if (fx + fz < 1) return a + (b - a) * fx + (c - a) * fz;
    return d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }

  /** Ground or water surface, whichever is higher. */
  function surfaceAt(x, z) {
    return Math.max(heightAt(x, z), shape.waterLevel);
  }

  return { seed, look, heights, n, heightAt, surfaceAt, waterLevel: shape.waterLevel, shape, pads };
}
