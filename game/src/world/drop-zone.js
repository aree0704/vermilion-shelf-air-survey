// A supply-drop target on the ground: concentric white and orange rings with a smoke-coloured
// bullseye and a marker mast, laid on the terrain around a survey camp.
import { addBox, addQuad, addCylinder, createMeshData, uploadMesh } from '../render/mesh-builder.js';

export const DROP_RINGS = [12, 30, 55];

export function buildDropZoneMesh(gl, zone, heightmap) {
  const data = createMeshData();
  const segments = 40;
  const colors = [[1, 0.5, 0.12], [0.97, 0.95, 0.9], [1, 0.5, 0.12]];
  const ground = (x, z) => heightmap.heightAt(x, z) + 0.6;
  let inner = 0;
  DROP_RINGS.forEach((outer, ringIndex) => {
    const width = ringIndex === 0 ? outer : 4.5;
    const r0 = ringIndex === 0 ? 0 : outer - width;
    for (let s = 0; s < segments; s += 1) {
      const a0 = (s / segments) * Math.PI * 2, a1 = ((s + 1) / segments) * Math.PI * 2;
      const p = (r, a) => {
        const x = zone.x + Math.cos(a) * r, z = zone.z + Math.sin(a) * r;
        return [x, ground(x, z), z];
      };
      addQuad(data, p(r0, a0), p(r0, a1), p(outer, a1), p(outer, a0), colors[ringIndex]);
    }
    inner = outer;
  });
  void inner;
  // Marker mast with a flag.
  const mx = zone.x + DROP_RINGS[2] + 8, mz = zone.z;
  const my = heightmap.heightAt(mx, mz);
  addCylinder(data, [mx, 0, mz], 0.35, my, my + 16, 6, [0.9, 0.9, 0.9]);
  addBox(data, [mx + 2.4, my + 14.5, mz], [4.6, 2.4, 0.2], [1, 0.4, 0.08]);
  // Camp tents.
  for (let i = 0; i < 3; i += 1) {
    const tx = zone.x - DROP_RINGS[2] - 18 - i * 9, tz = zone.z + 10 - i * 7;
    const ty = heightmap.heightAt(tx, tz);
    addBox(data, [tx, ty + 1.3, tz], [6, 2.6, 4.5], [0.86, 0.8, 0.62]);
    addBox(data, [tx, ty + 2.9, tz], [6.2, 0.6, 2.6], [0.6, 0.42, 0.25]);
  }
  return uploadMesh(gl, data);
}
