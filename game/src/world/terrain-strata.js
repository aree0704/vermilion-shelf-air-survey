// Colours of the ground, zoned by height above the river and slope (see terrain-zones.js) and kept
// in one painted palette: wet sand and pale sand banks at the water, a green riparian strip, sage
// scrub on the valley floor, horizontal red and cream strata on the cliffs, and a pale dry rim on
// the terrace tops. Inside a zone facets vary in lightness and a little in hue; zone edges blend.
import { valueNoise } from '../core/random.js';
import { zoneOf, zoneLimits, ZONE_LIMITS } from './terrain-zones.js';
import { coastFlatColor } from './coast-colors.js';
import { fieldFlatColor } from './field-colors.js';

function rgb(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

const PALETTES = {
  mesa: {
    // Alternating red and cream layers, as on terraced sandstone.
    strata: [0xb2452a, 0xe9cf9c, 0xc2603a, 0x9a3a26, 0xf1dcb0, 0xcf7d4c, 0xa84a2e, 0xdcb382].map(rgb),
    rimMoist: rgb(0xb98e5e),
    rimDry: rgb(0xd8ad78),
    floor: rgb(0x9aa060),
    riparian: rgb(0x4f8a34),
    riparianDeep: rgb(0x3c7430),
    sand: rgb(0xf0e0b4),
    wet: rgb(0xb8ab88),
    bandHeight: 15,
  },
  fjord: {
    strata: [0x5e6468, 0x6f7472, 0x4f5558, 0x7a7c74].map(rgb),
    rimMoist: rgb(0x35583a),
    rimDry: rgb(0x58804a),
    floor: rgb(0x4a6a44),
    riparian: rgb(0x557a3e),
    riparianDeep: rgb(0x3f6a3a),
    sand: rgb(0xa9a28a),
    wet: rgb(0x6e6a5c),
    bandHeight: 40,
  },
  cinder: {
    strata: [0x2b2624, 0x3a3230, 0x4a3a34, 0x221e1e, 0x5a4034].map(rgb),
    rimMoist: rgb(0x3a3a30),
    rimDry: rgb(0x56603a),
    floor: rgb(0x46603a),
    riparian: rgb(0x58743c),
    riparianDeep: rgb(0x46603a),
    sand: rgb(0x3a3430),
    wet: rgb(0x1e1c1c),
    bandHeight: 18,
  },
};

// The coast and the plains: their cliffs (sea cliffs, river banks) keep the strata, their flat
// ground is painted by the region's own colour file.
PALETTES.coast = {
  strata: [0x9c968a, 0xd8ccb0, 0x86807a, 0xb8a888, 0xe6dcc4, 0x7a746e].map(rgb),
  wet: rgb(0xc8b48a),
  bandHeight: 7,
  zones: zoneLimits('coast'),
  paint: coastFlatColor,
};
PALETTES.grass = {
  strata: [0x7a6a4a, 0x8a7a52, 0x6a5a40, 0x968a60].map(rgb),
  wet: rgb(0x6e6448),
  bandHeight: 4,
  zones: zoneLimits('grass'),
  paint: fieldFlatColor,
};

export function getStrataPalette(look) {
  return PALETTES[look] || PALETTES.mesa;
}

/**
 * Colour of a ground triangle whose centroid is at (x, h, z), with face-normal height `ny`
 * (1 = flat), above water level `water`.
 */
export function groundColor(palette, x, h, z, ny, water, seed) {
  const shade = groundShade(palette, x, h, z, ny, water, seed);
  return [shade[0], shade[1], shade[2]];
}

/**
 * Like groundColor, plus a fourth value: how much of the face is cliff (0..1). The terrain shader
 * paints that share as horizontal strata from the world height, so the layers stay level across
 * the triangles instead of following them.
 */
export function groundShade(palette, x, h, z, ny, water, seed) {
  const grain = 0.9 + valueNoise(x / 23, z / 23, seed + 11) * 0.18;
  const limits = palette.zones || ZONE_LIMITS;
  const zone = zoneOf(h, ny, water, limits);
  if (zone === 'wet') return [...scaleColor(palette.wet, grain), 0];
  if (zone === 'cliff') return [...strataColor(palette, x, h, z, ny, grain, seed), 1];
  const flat = palette.paint ? scaleColor(palette.paint(zone, x, h - water, z, seed), grain) : flatColor(palette, zone, x, h, z, water, grain, seed);
  // Gentle slopes between flat ground and the cliffs fade into the rock bands.
  if (ny < limits.flatSlope) {
    const t = (ny - limits.cliffSlope) / (limits.flatSlope - limits.cliffSlope);
    return [...flat, 1 - t];
  }
  return [...flat, 0];
}

/** Pack a groundShade into a vertex colour: the cliff share rides on red in steps of 4. */
export function packShade(shade) {
  const q = Math.round(Math.min(1, Math.max(0, shade[3])) * 8);
  return [Math.min(shade[0], 3.9) + 4 * q, shade[1], shade[2]];
}

function flatColor(palette, zone, x, h, z, water, grain, seed) {
  const above = h - water;
  const tint = valueNoise(x / 140, z / 140, seed + 25);
  if (zone === 'sand') return scaleColor(palette.sand, grain);
  if (zone === 'riparian') {
    const green = mixColor(palette.riparianDeep, palette.riparian, tint);
    // The top of the strip fades into the sage floor.
    return scaleColor(mixColor(green, palette.floor, smoothFade(above, ZONE_LIMITS.riparian - 5, ZONE_LIMITS.riparian)), grain);
  }
  if (zone === 'floor') {
    const sage = mixColor(palette.floor, palette.riparian, Math.max(0, tint - 0.6) * 0.8);
    return scaleColor(mixColor(sage, palette.rimMoist, smoothFade(above, ZONE_LIMITS.floor - 14, ZONE_LIMITS.floor)), grain);
  }
  // Rim: one pale family whose hue drifts slowly with height and moisture.
  const height = Math.min(1, Math.max(0, (above - 60) / 420));
  const moisture = valueNoise(x / 1600, z / 1600, seed + 21) - 0.5;
  const dryness = Math.min(1, Math.max(0, 0.35 + height * 0.6 - moisture * 0.6));
  const scrub = Math.max(0, valueNoise(x / 70, z / 70, seed + 23) - 0.6) * 0.25;
  // Patches of sage scrub and bare caprock break up the open ground.
  const sage = smoothFade(valueNoise(x / 260, z / 260, seed + 27), 0.5, 0.74) * 0.6;
  const caprock = smoothFade(valueNoise(x / 180, z / 180, seed + 29), 0.62, 0.82) * 0.22;
  const rimColor = mixColor(mixColor(palette.rimMoist, palette.rimDry, dryness), palette.floor, sage);
  return scaleColor(rimColor, grain * (1 - scrub) * (1 - caprock));
}

function smoothFade(v, a, b) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Horizontal strata: the band index follows height with only a slow, small wobble. */
export function strataColor(palette, x, h, z, ny, grain, seed) {
  const wobble = (valueNoise(x / 900, z / 900, seed + 31) - 0.5) * palette.bandHeight * 0.9;
  const band = Math.floor((h + wobble) / palette.bandHeight);
  const index = ((band % palette.strata.length) + palette.strata.length) % palette.strata.length;
  const shade = ny > 0.6 ? 1.03 : 0.95;
  return scaleColor(palette.strata[index], (0.94 + (grain - 0.9) * 0.6) * shade);
}

function scaleColor(c, s) {
  return [c[0] * s, c[1] * s, c[2] * s];
}

function mixColor(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
