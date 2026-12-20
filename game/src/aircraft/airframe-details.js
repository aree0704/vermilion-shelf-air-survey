// Small parts that make each airframe read as a real, crewed machine at chase distance: a pilot in
// a headset behind see-through glass in front of a dark cabin interior, registration letters
// painted on the wing, and the navigation lights (red on the left tip, green on the right, white
// on the tail, a red beacon on the fin) that the renderer draws self-lit with a soft halo.
import { addBox, addQuad, addTriangle } from '../render/mesh-builder.js';

const SKIN = [0.93, 0.72, 0.55];
const SHIRT = [0.86, 0.36, 0.16];
const HEADSET = [0.12, 0.13, 0.15];
const CAP = [0.97, 0.97, 0.94];
const CABIN = [0.13, 0.12, 0.12];
const SEAT = [0.24, 0.2, 0.18];

/**
 * A box seen from inside: every face wound inward, so through the glass the far walls and the
 * floor show dark while the near walls never hide what sits in the cabin.
 */
export function addCabinShell(data, c, s) {
  const x0 = c[0] - s[0] / 2, x1 = c[0] + s[0] / 2;
  const y0 = c[1] - s[1] / 2, y1 = c[1] + s[1] / 2;
  const z0 = c[2] - s[2] / 2, z1 = c[2] + s[2] / 2;
  addQuad(data, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], CABIN);
  addQuad(data, [x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], CABIN);
  addQuad(data, [x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1], CABIN);
  addQuad(data, [x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0], CABIN);
  addQuad(data, [x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1], CABIN);
  addQuad(data, [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0], CABIN);
}

/**
 * A seated pilot whose shoulders sit at `at` = [x, y, z]: seat back, torso, arms forward to the
 * yoke, head with a cap and the dark ear cups of a headset. Nose of the aircraft is -z.
 */
export function addPilot(data, at, options = {}) {
  const [x, y, z] = at;
  const shirt = options.shirt || SHIRT;
  addBox(data, [x, y - 0.1, z + 0.2], [0.44, 0.62, 0.08], SEAT);
  addBox(data, [x, y - 0.14, z], [0.4, 0.34, 0.24], shirt);
  for (const side of [-1, 1]) addBox(data, [x + side * 0.17, y - 0.18, z - 0.2], [0.09, 0.09, 0.34], shirt);
  addBox(data, [x, y + 0.06, z], [0.1, 0.08, 0.1], SKIN);
  addBox(data, [x, y + 0.2, z - 0.01], [0.21, 0.23, 0.22], SKIN);
  addBox(data, [x, y + 0.32, z + 0.01], [0.23, 0.07, 0.24], options.cap || CAP);
  addBox(data, [x, y + 0.31, z - 0.12], [0.2, 0.025, 0.1], options.cap || CAP);
  for (const side of [-1, 1]) addBox(data, [x + side * 0.12, y + 0.19, z + 0.01], [0.06, 0.11, 0.11], HEADSET);
  addBox(data, [x, y + 0.36, z + 0.01], [0.26, 0.03, 0.04], HEADSET);
}

// Block letters on a 3 x 5 grid, row by row from the top; '#' is paint.
const GLYPHS = {
  A: ['###', '#.#', '###', '#.#', '#.#'], C: ['###', '#..', '#..', '#..', '###'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'], K: ['#.#', '##.', '#..', '##.', '#.#'],
  N: ['###', '#.#', '#.#', '#.#', '#.#'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['###', '#..', '###', '..#', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  V: ['#.#', '#.#', '#.#', '.#.', '.#.'], W: ['#.#', '#.#', '#.#', '###', '#.#'],
  '-': ['...', '...', '###', '...', '...'], 0: ['###', '#.#', '#.#', '#.#', '###'],
  1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'],
  4: ['#.#', '#.#', '###', '..#', '..#'], 7: ['###', '..#', '.#.', '.#.', '.#.'],
  9: ['###', '#.#', '###', '..#', '###'],
};

/**
 * Paints `text` onto a surface given as `surface(u, v)` -> point, where u runs 0..1 along the line
 * of letters and v 0..1 from the letters' top to their foot. Each lit cell is a thin plate raised
 * `lift` above the surface so it never fights the skin underneath.
 */
export function addRegistration(data, text, surface, color, lift = 0.014) {
  const cellsAcross = text.length * 4 - 1;
  const raise = (p) => [p[0], p[1] + lift, p[2]];
  [...text].forEach((ch, index) => {
    const glyph = GLYPHS[ch];
    if (!glyph) return;
    glyph.forEach((row, r) => {
      [...row].forEach((cell, c) => {
        if (cell !== '#') return;
        const u0 = (index * 4 + c) / cellsAcross, u1 = (index * 4 + c + 1) / cellsAcross;
        const v0 = r / 5, v1 = (r + 1) / 5;
        addQuad(data, raise(surface(u0, v1)), raise(surface(u1, v1)), raise(surface(u1, v0)), raise(surface(u0, v0)), color);
      });
    });
  });
}

export const NAV_RED = [1, 0.12, 0.08];
export const NAV_GREEN = [0.2, 1, 0.35];
export const NAV_WHITE = [1, 0.98, 0.9];

/** The lights themselves: small lamps at each `{ at, color }`, drawn self-lit. */
export function addNavLamps(data, lights) {
  for (const light of lights) addBox(data, light.at, [0.18, 0.14, 0.26], light.color);
}

/** The halo around each lamp: a small octahedron drawn see-through and self-lit, round enough at a distance. */
export function addNavHalos(data, lights) {
  const r = 0.34;
  for (const light of lights) {
    const [x, y, z] = light.at;
    const top = [x, y + r, z], bottom = [x, y - r, z];
    const ring = [[x + r, y, z], [x, y, z - r], [x - r, y, z], [x, y, z + r]];
    for (let i = 0; i < 4; i += 1) {
      const a = ring[i], b = ring[(i + 1) % 4];
      addTriangle(data, a, b, top, light.color);
      addTriangle(data, b, a, bottom, light.color);
    }
  }
}
