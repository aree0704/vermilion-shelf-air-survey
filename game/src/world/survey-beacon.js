// Survey beacons: tall striped masts with a lamp on top and a painted ground cross, set out on the
// terraces for the storm survey. Lit when captured, flashing while still wanted.
import { addBox, addCylinder, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { mat4Translation } from '../core/math3d.js';

export const BEACON_HEIGHT = 46;

export function buildBeaconMesh(gl) {
  const data = createMeshData();
  for (let i = 0; i < 6; i += 1) {
    const color = i % 2 === 0 ? [1, 0.45, 0.1] : [0.97, 0.95, 0.9];
    addCylinder(data, [0, 0, 0], 1.3 - i * 0.1, i * (BEACON_HEIGHT / 6), (i + 1) * (BEACON_HEIGHT / 6), 6, color);
  }
  addBox(data, [0, BEACON_HEIGHT + 2, 0], [4, 4, 4], [1, 0.92, 0.55]);
  addBox(data, [0, 0.4, 0], [40, 0.6, 5], [0.97, 0.95, 0.9]);
  addBox(data, [0, 0.4, 0], [5, 0.6, 40], [0.97, 0.95, 0.9]);
  return uploadMesh(gl, data);
}

/** Draws for beacons: captured ones glow green, wanted ones flash orange. */
export function beaconDraws(mesh, beacons, time) {
  return beacons.map((beacon) => ({
    mesh,
    model: mat4Translation(beacon.x, beacon.ground, beacon.z),
    tint: beacon.captured ? [0.45, 1, 0.5] : [1, 1, 1],
    emissive: beacon.captured ? 0.6 : 0.35 + 0.35 * (Math.sin(time * 5) > 0 ? 1 : 0),
  }));
}
