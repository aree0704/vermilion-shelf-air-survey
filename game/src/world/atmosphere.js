// Times of day and weather over the Vermilion Shelf: sun direction and colour, sky gradient,
// fog, fill light and cloud cover. Each mission names one of these presets.
import { normalize } from '../core/math3d.js';

function rgb(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

export const ATMOSPHERES = {
  afternoon: {
    label: 'LATE AFTERNOON',
    sunDir: normalize([-0.55, 0.52, -0.35]),
    sunColor: rgb(0xffe2b8),
    zenith: rgb(0x3f86c4),
    horizon: rgb(0xcfe0e4),
    fogColor: rgb(0xd9d2c0),
    skyFill: rgb(0x6c8aa8),
    groundFill: rgb(0x8a5a3c),
    cloudLit: rgb(0xfff6ea),
    cloudShade: rgb(0xb7b4bb),
    cloudCover: 0.42,
    fogDensity: 0.00011,
    wind: [3, 0, 1],
    turbulence: 0.2,
  },
  golden: {
    label: 'GOLDEN HOUR',
    sunDir: normalize([-0.75, 0.22, 0.25]),
    sunColor: rgb(0xffc27a),
    zenith: rgb(0x4a78b0),
    horizon: rgb(0xf2cf9c),
    fogColor: rgb(0xe8c49a),
    skyFill: rgb(0x5f6f92),
    groundFill: rgb(0x7a4630),
    cloudLit: rgb(0xffe0b8),
    cloudShade: rgb(0xb08a8a),
    cloudCover: 0.35,
    fogDensity: 0.00012,
    wind: [2, 0, -2],
    turbulence: 0.15,
  },
  dusk: {
    label: 'DUSK',
    sunDir: normalize([0.8, 0.07, 0.3]),
    sunColor: rgb(0xff8a50),
    zenith: rgb(0x2a3566),
    horizon: rgb(0xe48a6a),
    fogColor: rgb(0x9c6f78),
    skyFill: rgb(0x4a4a78),
    groundFill: rgb(0x4a2a2a),
    cloudLit: rgb(0xffa070),
    cloudShade: rgb(0x5a4060),
    cloudCover: 0.48,
    fogDensity: 0.00016,
    wind: [-6, 0, 2],
    turbulence: 0.45,
  },
  dust: {
    label: 'DUST STORM',
    sunDir: normalize([-0.3, 0.6, 0.4]),
    sunColor: rgb(0xd9a46a),
    zenith: rgb(0x8a7460),
    horizon: rgb(0xc99a6c),
    fogColor: rgb(0xb98a5e),
    skyFill: rgb(0x8a6e58),
    groundFill: rgb(0x5a3a28),
    cloudLit: rgb(0xd8b48c),
    cloudShade: rgb(0x8a6a50),
    cloudCover: 0.7,
    fogDensity: 0.00045,
    wind: [9, 0, -4],
    turbulence: 1.0,
  },
  dawn: {
    label: 'DAWN',
    sunDir: normalize([0.7, 0.12, -0.5]),
    sunColor: rgb(0xffb890),
    zenith: rgb(0x34507e),
    horizon: rgb(0xf0b4a0),
    fogColor: rgb(0xc8a4a8),
    skyFill: rgb(0x58688e),
    groundFill: rgb(0x5a3a3a),
    cloudLit: rgb(0xffd0c0),
    cloudShade: rgb(0x8a7a9a),
    cloudCover: 0.3,
    fogDensity: 0.00013,
    wind: [1, 0, 3],
    turbulence: 0.1,
  },
};

export function getAtmosphere(name) {
  return ATMOSPHERES[name] || ATMOSPHERES.afternoon;
}
