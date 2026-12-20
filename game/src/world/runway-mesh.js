// Paints every airstrip: the surface slab, threshold piano keys, centre-line dashes, aiming-point
// blocks, edge stripes and edge-light posts, built in runway-local space and placed by heading.
import { addBox, addQuad, createMeshData, uploadMesh, withTransform } from '../render/mesh-builder.js';
import { directionOfHeading, mat4FromBasis } from '../core/math3d.js';
import { AIRFIELDS } from './airfields.js';

const SURFACE = {
  asphalt: [0.23, 0.23, 0.25],
  gravel: [0.55, 0.47, 0.38],
  grass: [0.36, 0.56, 0.26],
  salt: [0.86, 0.83, 0.77],
};
const PAINT = [0.96, 0.95, 0.9];
const DARK_PAINT = [0.2, 0.18, 0.18];

/** Model matrix mapping runway-local (x = across, y = up, -z = along) to the world. */
export function runwayMatrix(field) {
  const forward = directionOfHeading(field.heading);
  const right = [-forward[2], 0, forward[0]];
  return mat4FromBasis(right, [0, 1, 0], forward, [field.x, field.elevation, field.z]);
}

function flat(data, x0, x1, along0, along1, y, color) {
  addQuad(data, [x0, y, -along0], [x1, y, -along0], [x1, y, -along1], [x0, y, -along1], color);
}

function addRunway(data, field) {
  const half = field.length / 2;
  const w = field.width / 2;
  const paint = field.surface === 'salt' ? DARK_PAINT : PAINT;
  // Shoulders and surface.
  flat(data, -w - 4, w + 4, -half - 30, half + 30, 0.12, field.surface === 'asphalt' ? [0.5, 0.44, 0.36] : SURFACE[field.surface].map((c) => c * 0.88));
  flat(data, -w, w, -half, half, 0.2, SURFACE[field.surface]);
  for (const end of [-1, 1]) {
    // Threshold piano keys across the end.
    const keyAlong = end * (half - 12);
    const keys = 8;
    for (let k = 0; k < keys; k += 1) {
      const x0 = -w + 2 + (k * (2 * w - 4)) / keys;
      flat(data, x0, x0 + (2 * w - 4) / keys - 1.4, keyAlong - 14, keyAlong + 14, 0.26, paint);
    }
    // Aiming-point blocks 150 m in.
    const aim = end * (half - 160);
    for (const side of [-1, 1]) flat(data, side * w * 0.3 - 2.5, side * w * 0.3 + 2.5, aim - 20, aim + 20, 0.26, paint);
    // Touchdown-zone pairs.
    for (const step of [230, 300]) {
      const at = end * (half - step);
      for (const side of [-1, 1]) flat(data, side * w * 0.45 - 1.5, side * w * 0.45 + 1.5, at - 9, at + 9, 0.26, paint);
    }
  }
  // Centre-line dashes and edge stripes.
  for (let a = -half + 50; a < half - 50; a += 40) flat(data, -0.6, 0.6, a, a + 22, 0.26, paint);
  for (const side of [-1, 1]) flat(data, side * (w - 1.2) - 0.5, side * (w - 1.2) + 0.5, -half, half, 0.26, paint);
}

function addLights(data, field) {
  const half = field.length / 2;
  const w = field.width / 2 + 2.5;
  for (let a = -half; a <= half + 0.1; a += 60) {
    for (const side of [-1, 1]) addBox(data, [side * w, 0.6, -a], [0.5, 1.0, 0.5], [1, 0.92, 0.62]);
  }
  for (const end of [-1, 1]) {
    const color = end < 0 ? [0.3, 1, 0.45] : [1, 0.3, 0.25];
    for (let x = -w; x <= w + 0.1; x += (2 * w) / 6) addBox(data, [x, 0.6, end * (half + 3)], [0.6, 1.0, 0.6], color);
  }
}

export function buildRunwayMeshes(gl) {
  const surface = createMeshData();
  const lights = createMeshData();
  for (const field of AIRFIELDS) {
    const matrix = runwayMatrix(field);
    withTransform(surface, matrix, () => addRunway(surface, field));
    if (field.lights) withTransform(lights, matrix, () => addLights(lights, field));
  }
  return { surface: uploadMesh(gl, surface), lights: uploadMesh(gl, lights) };
}
