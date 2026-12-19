// Colours of the ground: banded rock strata on the risers and cliffs, scrub and sand on the flat
// terrace tops, green along the river and pale shingle at the water's edge. One palette per look.
import { valueNoise } from '../core/random.js';

function rgb(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

const PALETTES = {
  mesa: {
    strata: [0xb4512c, 0xd08a4c, 0xe5bf8a, 0x8c3a28, 0xc8683e, 0xdca06a, 0x9e4630].map(rgb),
    tops: [0xc9a46c, 0xa8a26a, 0xd8b680].map(rgb),
    scrub: rgb(0x7f8a52),
    valley: rgb(0x6c8a46),
    shore: rgb(0xd9c9a0),
    basin: rgb(0xc89a68),
    bandHeight: 26,
  },
  fjord: {
    strata: [0x5e6468, 0x6f7472, 0x4f5558, 0x7a7c74].map(rgb),
    tops: [0x3f6a3a, 0x4d7a40, 0x35583a].map(rgb),
    scrub: rgb(0x2f5030),
    valley: rgb(0x557a3e),
    shore: rgb(0xa9a28a),
    basin: rgb(0x4a6a44),
    bandHeight: 40,
  },
  cinder: {
    strata: [0x2b2624, 0x3a3230, 0x4a3a34, 0x221e1e, 0x5a4034].map(rgb),
    tops: [0x4a5a32, 0x3a3a30, 0x56603a].map(rgb),
    scrub: rgb(0x46603a),
    valley: rgb(0x58743c),
    shore: rgb(0x1e1c1c),
    basin: rgb(0x3a3430),
    bandHeight: 18,
  },
};

export function getStrataPalette(look) {
  return PALETTES[look] || PALETTES.mesa;
}

/**
 * Colour of a ground triangle whose centroid is at (x, h, z), with face-normal height `ny`
 * (1 = flat), above water level `water`.
 */
export function groundColor(palette, x, h, z, ny, water, seed) {
  const grain = 0.9 + valueNoise(x / 37, z / 37, seed + 11) * 0.2;
  if (h < water + 3) return scaleColor(palette.shore, grain);
  if (ny > 0.9) {
    if (h < water + 40) return scaleColor(palette.valley, grain);
    const pick = valueNoise(x / 420, z / 420, seed + 21);
    const top = palette.tops[Math.floor(pick * palette.tops.length) % palette.tops.length];
    const scrub = valueNoise(x / 90, z / 90, seed + 23) > 0.66;
    return scaleColor(scrub ? palette.scrub : top, grain);
  }
  const wobble = (valueNoise(x / 600, z / 600, seed + 31) - 0.5) * palette.bandHeight * 1.6;
  const band = Math.floor((h + wobble) / palette.bandHeight);
  const index = ((band % palette.strata.length) + palette.strata.length) % palette.strata.length;
  const shade = ny > 0.6 ? 1.04 : 0.94;
  return scaleColor(palette.strata[index], grain * shade);
}

function scaleColor(c, s) {
  return [c[0] * s, c[1] * s, c[2] * s];
}
