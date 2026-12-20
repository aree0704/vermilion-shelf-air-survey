// Ground colours of the Goldmeadow Plains: each field of the grid has its own crop (gold wheat,
// pale barley and hay, yellow rape, brown plough, green pasture and meadow) with its own shade;
// a lush green meadow strip and a muddy bank along the river, and dark green copses here and there.
import { valueNoise } from '../core/random.js';
import { fieldAt, riverX } from './grassland-shape.js';

function rgb(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

export const CROP_COLORS = {
  wheat: rgb(0xc8a448),
  barley: rgb(0xb8b070),
  hay: rgb(0xc4bc84),
  rape: rgb(0xccbe3c),
  plough: rgb(0x96684a),
  pasture: rgb(0x6aa83c),
  meadow: rgb(0x88bc4c),
};
const BANK = rgb(0x8a7a5a);
const LUSH = rgb(0x4e9a36);
const COPSE = rgb(0x3d7a2e);

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** True where a copse of trees stands instead of a crop. */
export function copseAt(x, z, seed) {
  return valueNoise(x / 380, z / 380, seed + 81) > 0.76;
}

/** Colour of flat plains ground in `zone` at (x, h, z), before the facet grain. */
export function fieldFlatColor(zone, x, h, z, seed) {
  if (zone === 'sand') return BANK;
  if (zone === 'riparian') return mix(LUSH, CROP_COLORS.meadow, valueNoise(x / 80, z / 80, seed + 83) * 0.5);
  if (copseAt(x, z, seed)) return COPSE;
  // Next to the river the valley floor stays meadow.
  if (Math.abs(x - riverX(z)) < 160) return mix(CROP_COLORS.meadow, LUSH, valueNoise(x / 90, z / 90, seed + 85) * 0.5);
  const field = fieldAt(x, z);
  const base = CROP_COLORS[field.crop] || CROP_COLORS.pasture;
  // Each field its own shade, and faint stripes of the drill rows across it.
  const shade = 0.9 + field.pick * 0.18;
  const rows = 1 + Math.sin(x * 0.35) * 0.025;
  return [base[0] * shade * rows, base[1] * shade * rows, base[2] * shade * rows];
}
