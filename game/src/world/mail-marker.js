// Canyon mail: the drop markers laid out on the terraces beside the gorge (a white cross on an
// orange square with a pennant mast) and the canvas mail bag that falls to them.
import { addBox, addCylinder, addQuad, createMeshData, uploadMesh } from '../render/mesh-builder.js';

export const MAIL_RADIUS = { bull: 10, good: 25, fair: 45 };

/** One marker mesh at world (x, z), draped on the terrain. */
export function buildMailMarkerMesh(gl, x, z, heightmap) {
  const data = createMeshData();
  const g = (px, pz) => heightmap.heightAt(px, pz) + 0.7;
  const square = (half, color, lift) => {
    const p = (dx, dz) => [x + dx, g(x + dx, z + dz) + lift, z + dz];
    addQuad(data, p(-half, half), p(half, half), p(half, -half), p(-half, -half), color);
  };
  square(MAIL_RADIUS.fair, [0.96, 0.92, 0.84], 0);
  square(MAIL_RADIUS.good, [1, 0.46, 0.1], 0.15);
  // The white cross in the middle.
  const bar = (hx, hz) => {
    const p = (dx, dz) => [x + dx, g(x + dx, z + dz) + 0.3, z + dz];
    addQuad(data, p(-hx, hz), p(hx, hz), p(hx, -hz), p(-hx, -hz), [1, 1, 1]);
  };
  bar(MAIL_RADIUS.bull * 1.6, 2.4);
  bar(2.4, MAIL_RADIUS.bull * 1.6);
  const mx = x + MAIL_RADIUS.fair + 6, my = heightmap.heightAt(mx, z);
  addCylinder(data, [mx, 0, z], 0.35, my, my + 15, 6, [0.92, 0.92, 0.92]);
  addBox(data, [mx + 2.2, my + 13.6, z], [4.2, 2.2, 0.2], [0.1, 0.45, 0.62]);
  return uploadMesh(gl, data);
}

export function buildMailBagMesh(gl) {
  const data = createMeshData();
  addBox(data, [0, 0, 0], [1.1, 1.5, 1.1], [0.76, 0.68, 0.5]);
  addBox(data, [0, 0.85, 0], [0.5, 0.3, 0.5], [0.35, 0.25, 0.16]);
  addBox(data, [0, 0, 0], [1.16, 0.24, 1.16], [0.1, 0.45, 0.62]);
  return uploadMesh(gl, data);
}
