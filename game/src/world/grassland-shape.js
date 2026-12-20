// The Goldmeadow Plains: rolling green and gold farmland cut into a grid of fields, a slow river
// meandering north-south in a shallow valley, and a row of wind turbines along the western ridge.
// The river line, the field grid and the turbine row are fixed so missions can use them.
import { clamp, lerp, smoothstep } from '../core/math3d.js';
import { fbm, ridged, valueNoise, hash2 } from '../core/random.js';

export const RIVER_LEVEL = 60;
export const FIELD = { width: 300, depth: 200 };

/** World x of the river's centre line at world z. */
export function riverX(z) {
  return 900 + 800 * Math.sin(z / 2400 + 1.1) + 260 * Math.sin(z / 760);
}

/** Unit direction of the river (pointing north, -z) at world z, as [dx, dz]. */
export function riverDirection(z) {
  const dx = riverX(z - 20) - riverX(z);
  const len = Math.hypot(dx, -20);
  return [dx / len, -20 / len];
}

/** The wind turbines: a straight row along the western ridge, south-east to north-west. */
export const TURBINE_ROW = { x: -1300, z: 1800, heading: -0.62, spacing: 440, count: 9, hub: 64, rotor: 27 };
export const TURBINES = Array.from({ length: TURBINE_ROW.count }, (_, k) => {
  const t = k * TURBINE_ROW.spacing;
  return { index: k, x: TURBINE_ROW.x + Math.sin(TURBINE_ROW.heading) * t, z: TURBINE_ROW.z - Math.cos(TURBINE_ROW.heading) * t };
});

/**
 * The three fields Meadowbrook's farmers want dusted, each with two spray rows running east-west
 * 90 m apart and 260 m long. Farm buildings and trees keep off them.
 */
export const DUST_FIELDS = [
  { name: 'MILL FIELD', cx: 3150, cz: 2100 },
  { name: 'LONG WHEAT', cx: 4050, cz: 300 },
  { name: 'HIGH BARLEY', cx: 4650, cz: -300 },
];
export const DUST_ROW = { length: 260, spacing: 90 };

/** True inside a dusting field (with a margin) where nothing tall may stand. */
export function inDustField(x, z, margin = 0) {
  return DUST_FIELDS.some((f) => Math.abs(x - f.cx) < FIELD.width / 2 + margin && Math.abs(z - f.cz) < FIELD.depth / 2 + margin);
}

/** The field a point lies in: grid indices, the field's centre and its crop. */
export function fieldAt(x, z) {
  const i = Math.floor(x / FIELD.width), j = Math.floor(z / FIELD.depth);
  const pick = hash2(i, j, 4242);
  const crops = ['wheat', 'pasture', 'barley', 'plough', 'hay', 'pasture', 'wheat', 'rape', 'pasture', 'meadow'];
  return { i, j, cx: (i + 0.5) * FIELD.width, cz: (j + 0.5) * FIELD.depth, crop: crops[Math.floor(pick * crops.length) % crops.length], pick };
}

/** Height of the plains at (x, z), defined everywhere. */
export function grassHeight(x, z, seed) {
  let h = 78 + fbm(x / 2800, z / 2800, seed, 4) * 175 + ridged(x / 1100, z / 1100, seed + 17, 2) * 22;
  h += valueNoise(x / 300, z / 300, seed + 19) * 5;
  // The western ridge carries the turbine row.
  const along = (x - TURBINE_ROW.x) * Math.cos(TURBINE_ROW.heading) + (z - TURBINE_ROW.z) * Math.sin(TURBINE_ROW.heading);
  h += 38 * Math.exp(-(along * along) / (420 * 420));
  // The river valley: a broad shallow trough, a flat meadow floor and the channel.
  const a = Math.abs(x - riverX(z) - (valueNoise(z / 500, 2.1, seed + 23) - 0.5) * 30);
  const valley = RIVER_LEVEL + 3 + smoothstep(60, 900, a) * 40;
  h = lerp(Math.min(h, valley), h, smoothstep(250, 1100, a));
  if (a < 70) {
    const channel = RIVER_LEVEL - 4 + smoothstep(18, 38, a) * 5.4 + smoothstep(38, 70, a) * 1.6;
    h = Math.min(h, lerp(channel, h, smoothstep(55, 70, a)));
  }
  return clamp(h, RIVER_LEVEL - 4, 400);
}
