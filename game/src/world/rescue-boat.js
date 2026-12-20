// Sea rescue pieces: the swamped orange dinghy with its two survivors, the green dye patch spread
// on the water around it, and the yellow life raft that opens where a dropped canister lands.
import { addBox, addCylinder, addCone, addQuad, createMeshData, uploadMesh } from '../render/mesh-builder.js';

export function buildDinghyMesh(gl) {
  const data = createMeshData();
  const orange = [1, 0.45, 0.08];
  // Two inflated tubes joined at bow and stern, a grey floor between them.
  addBox(data, [-1.05, 0.25, 0], [0.6, 0.6, 4.6], orange);
  addBox(data, [1.05, 0.25, 0], [0.6, 0.6, 4.6], orange);
  addBox(data, [0, 0.25, -2.3], [2.7, 0.6, 0.6], orange);
  addBox(data, [0, 0.25, 2.3], [2.7, 0.6, 0.6], orange);
  addBox(data, [0, 0.05, 0], [1.6, 0.1, 4], [0.36, 0.38, 0.4]);
  // Survivors in yellow jackets, one with an arm up.
  for (const [x, z] of [[-0.35, -0.6], [0.4, 0.8]]) {
    addBox(data, [x, 0.75, z], [0.55, 0.9, 0.4], [1, 0.86, 0.1]);
    addBox(data, [x, 1.35, z], [0.32, 0.32, 0.32], [0.86, 0.66, 0.5]);
  }
  addBox(data, [-0.7, 1.55, -0.6], [0.14, 0.9, 0.14], [1, 0.86, 0.1]);
  return uploadMesh(gl, data);
}

/** The dye patch: soft rings of fluorescent green on the water, 34 m across. */
export function buildDyeMesh(gl) {
  const data = createMeshData();
  const ring = (r0, r1, y, color) => {
    const sides = 18;
    for (let i = 0; i < sides; i += 1) {
      const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
      const p = (r, a) => [Math.cos(a) * r, y, Math.sin(a) * r];
      addQuad(data, p(r0, a0), p(r0, a1), p(r1, a1), p(r1, a0), color);
    }
  };
  ring(8, 17, 0.1, [0.42, 0.86, 0.5]);
  ring(2.5, 8, 0.14, [0.58, 0.96, 0.46]);
  return uploadMesh(gl, data);
}

export function buildRaftMesh(gl) {
  const data = createMeshData();
  const yellow = [1, 0.8, 0.1];
  addCylinder(data, [0, 0, 0], 1.6, 0, 0.5, 10, yellow);
  addCone(data, [0, 0, 0], 1.5, 0.5, 2.2, 10, [1, 0.46, 0.08]);
  return uploadMesh(gl, data);
}
