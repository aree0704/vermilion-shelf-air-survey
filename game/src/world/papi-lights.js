// The PAPI: four lamps beside each touchdown zone that show white above the 3.5 degree glide path
// and red below it, so on short final the pilot reads the approach angle at a glance.
import { addBox, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { mat4Multiply, mat4Translation } from '../core/math3d.js';
import { runwayMatrix } from './runway-mesh.js';

export const GLIDE_PATH = 3.5 * (Math.PI / 180);
const LAMP_ANGLES = [-0.5, -0.17, 0.17, 0.5].map((d) => GLIDE_PATH + d * (Math.PI / 180));

export function buildPapiMesh(gl) {
  const data = createMeshData();
  addBox(data, [0, 0.9, 0], [2.2, 1.4, 1.2], [1, 1, 1]);
  return uploadMesh(gl, data);
}

/** Draws for the PAPI lamps of `field` seen from `eye`. */
export function papiDraws(mesh, field, eye) {
  const base = runwayMatrix(field);
  const along = -field.length / 2 + 220;
  const draws = [];
  const forward = [Math.sin(field.heading), 0, -Math.cos(field.heading)];
  const right = [-forward[2], 0, forward[0]];
  for (let i = 0; i < 4; i += 1) {
    const across = -(field.width / 2 + 14 + i * 5);
    const lamp = [field.x + forward[0] * along + right[0] * across, field.elevation + 1, field.z + forward[2] * along + right[2] * across];
    const dx = eye[0] - lamp[0], dz = eye[2] - lamp[2];
    const angle = Math.atan2(eye[1] - lamp[1], Math.hypot(dx, dz));
    const white = angle > LAMP_ANGLES[3 - i];
    draws.push({ mesh, model: mat4Multiply(base, mat4Translation(across, 0, -along)), tint: white ? [1, 1, 1] : [1, 0.15, 0.1], emissive: 1 });
  }
  return draws;
}
