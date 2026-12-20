// Ground colours of the Saltwind Coast by zone: pale beach sand, straw-green dune grass behind it,
// bright green hill pasture inland, and on the headland a darker heath of grass, heather and
// gorse. The harbour town's ground turns to stone and terracotta around the bay.
import { valueNoise } from '../core/random.js';
import { HARBOUR } from './coast-shape.js';

function rgb(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

const SAND = rgb(0xf2e2b6);
const SAND_DARK = rgb(0xe0c994);
const DUNE = rgb(0xb8c27a);
const PASTURE = rgb(0x6fae44);
const PASTURE_DEEP = rgb(0x4f9838);
const HEATH = rgb(0x5f8a3a);
const HEATHER = rgb(0x8a6a6a);
const GORSE = rgb(0xc8b440);
const STONE = rgb(0xb4aa9a);

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function fade(v, a, b) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Colour of flat coast ground in `zone` at (x, h, z), before the facet grain. */
export function coastFlatColor(zone, x, h, z, seed) {
  if (zone === 'sand') return mix(SAND, SAND_DARK, valueNoise(x / 60, z / 60, seed + 71) * 0.6);
  if (zone === 'riparian') return mix(SAND, DUNE, 0.55 + valueNoise(x / 40, z / 40, seed + 73) * 0.45);
  const town = Math.hypot(x - HARBOUR.x, z - HARBOUR.z);
  const patch = valueNoise(x / 220, z / 220, seed + 75);
  let color;
  if (zone === 'floor') {
    // Hill pasture in big soft patches, fading into dune grass at its lower edge.
    color = mix(PASTURE_DEEP, PASTURE, patch);
    color = mix(DUNE, color, fade(h, 8, 16));
  } else {
    // Heath on the high ground: grass with heather and gorse patches.
    color = mix(HEATH, PASTURE, patch * 0.6);
    color = mix(color, HEATHER, fade(valueNoise(x / 150, z / 150, seed + 77), 0.62, 0.8) * 0.6);
    color = mix(color, GORSE, fade(valueNoise(x / 90, z / 90, seed + 79), 0.7, 0.86) * 0.7);
  }
  if (town < HARBOUR.radius) color = mix(color, STONE, fade(HARBOUR.radius - town, 40, 220) * 0.65);
  return color;
}
