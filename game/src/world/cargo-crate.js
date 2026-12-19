// Supply crates: the mesh (a strapped box under a striped canopy) and their fall after release,
// carried forward by the aircraft's speed, slowed by the canopy and drifted by the wind.
import { addBox, addLoft, createMeshData, uploadMesh, withTransform } from '../render/mesh-builder.js';
import { mat4RotationX, mat4Translation, mat4Multiply } from '../core/math3d.js';

export function buildCrateMesh(gl) {
  const data = createMeshData();
  addBox(data, [0, 0, 0], [1.6, 1.2, 1.6], [0.62, 0.45, 0.25]);
  addBox(data, [0, 0, 0], [1.66, 1.26, 0.22], [0.2, 0.2, 0.22]);
  addBox(data, [0, 0, 0], [0.22, 1.26, 1.66], [0.2, 0.2, 0.22]);
  return uploadMesh(gl, data);
}

export function buildCanopyMesh(gl) {
  const data = createMeshData();
  withTransform(data, mat4Multiply(mat4Translation(0, 7, 0), mat4RotationX(-Math.PI / 2)), () => {
    addLoft(data, [
      { z: -1.6, w: 0.1, h: 0.1, y: 0 },
      { z: -1.1, w: 2.6, h: 2.6, y: 0 },
      { z: 0, w: 3.6, h: 3.6, y: 0 },
    ], 10, (ring, side) => (side % 2 === 0 ? [1, 0.45, 0.1] : [0.96, 0.94, 0.88]), false);
  });
  return uploadMesh(gl, data);
}

/** A crate leaving the aircraft at `position` with the aircraft's `velocity`. */
export function releaseCrate(position, velocity) {
  return { position: [position[0], position[1] - 1.6, position[2]], velocity: velocity.slice(), age: 0, landed: false, canopy: 0 };
}

/** Advance a falling crate; returns true on the step it reaches the ground. */
export function stepCrate(crate, wind, heightmap, dt) {
  if (crate.landed) return false;
  crate.age += dt;
  crate.canopy = Math.min(1, Math.max(0, (crate.age - 0.8) / 1.2));
  const drag = 0.06 + crate.canopy * 0.9;
  for (let i = 0; i < 3; i += 1) {
    const rel = crate.velocity[i] - (i === 1 ? 0 : wind[i]);
    crate.velocity[i] -= rel * Math.abs(rel) * drag * 0.02 * dt;
  }
  crate.velocity[1] -= 9.81 * dt;
  for (let i = 0; i < 3; i += 1) crate.position[i] += crate.velocity[i] * dt;
  const ground = Math.max(heightmap.heightAt(crate.position[0], crate.position[2]), heightmap.waterLevel) + 0.6;
  if (crate.position[1] <= ground) {
    crate.position[1] = ground;
    crate.landed = true;
    return true;
  }
  return false;
}
