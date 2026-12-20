// Crop dusting pieces: the flagman's poles at each end of a spray row, a pale guide stripe painted
// along the row on the crop, and the puff of spray that trails behind the aircraft.
import { addBox, addCylinder, addQuad, addTriangle, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { mat4Translation, mat4Multiply, mat4Scale } from '../core/math3d.js';

export function buildRowFlagMesh(gl) {
  const data = createMeshData();
  addCylinder(data, [0, 0, 0], 0.18, 0, 7, 5, [0.95, 0.95, 0.92]);
  const flag = [1, 0.4, 0.08];
  addTriangle(data, [0, 7, 0], [0, 5.2, 0], [3, 6.1, 0], flag);
  addTriangle(data, [0, 5.2, 0], [0, 7, 0], [3, 6.1, 0], flag.map((c) => c * 0.85));
  return uploadMesh(gl, data);
}

/** A guide stripe along a row from (x0, z) to (x1, z), draped on the ground. */
export function buildRowStripeMesh(gl, heightmap, x0, x1, z) {
  const data = createMeshData();
  const g = (x, dz) => heightmap.heightAt(x, z + dz) + 0.35;
  for (let x = x0; x < x1; x += 10) {
    const xe = Math.min(x1, x + 10);
    addQuad(data, [x, g(x, 2), z + 2], [xe, g(xe, 2), z + 2], [xe, g(xe, -2), z - 2], [x, g(x, -2), z - 2], [0.96, 0.94, 0.8]);
  }
  return uploadMesh(gl, data);
}

export function buildSprayMesh(gl) {
  const data = createMeshData();
  addBox(data, [0, 0, 0], [1, 1, 1], [0.86, 0.92, 0.84]);
  addBox(data, [0, 0, 0], [1.3, 0.6, 0.6], [0.92, 0.96, 0.9]);
  return uploadMesh(gl, data);
}

/** Draws for the spray puffs: each grows and fades as it settles. */
export function sprayDraws(mesh, puffs) {
  return puffs.map((p) => {
    const s = 1.2 + p.age * 4;
    return { mesh, model: mat4Multiply(mat4Translation(p.x, p.y - p.age * 3, p.z), mat4Scale(s, s * 0.45, s)), transparent: true, alpha: Math.max(0, 0.42 - p.age * 0.22) };
  });
}
