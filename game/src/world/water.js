// The river surface. Along the gorge it is a strip mesh whose vertex colour carries what the
// water shader needs: red = how close the bed is to the surface (1 at the waterline, where the
// foam line goes), green/blue = the flow direction, for the wave streaks. A large plane a little
// lower carries the water on past the map edge.
import { addQuad, addTriangleColors, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { canyonCenterX, canyonDirection } from './canyon-path.js';
import { TERRAIN_SIZE } from './terrain-heightmap.js';

const WATER_COLORS = {
  mesa: [0.16, 0.56, 0.58],
  fjord: [0.16, 0.3, 0.38],
  cinder: [0.12, 0.42, 0.45],
  coast: [0.1, 0.46, 0.62],
  grass: [0.2, 0.46, 0.5],
};
const FOAM_DEPTH = 1.8;

export function waterColor(look) {
  return WATER_COLORS[look] || WATER_COLORS.mesa;
}

/** The canyon river's path; the plains river passes its own (same shape: centre x and direction). */
export const CANYON_RIVER = { centerX: canyonCenterX, direction: canyonDirection, half: 176 };

export function buildWaterMesh(gl, heightmap, path = CANYON_RIVER) {
  const data = createMeshData();
  const y = heightmap.waterLevel;
  const half = TERRAIN_SIZE / 2;
  const step = 16;
  const across = [];
  for (let a = -path.half; a <= path.half; a += 8) across.push(a);
  const row = (z) => {
    const cx = path.centerX(z);
    const [fx, fz] = path.direction(z);
    return across.map((a) => {
      const x = cx + a;
      const depth = y - heightmap.heightAt(x, z);
      const shore = Math.min(1, Math.max(0, 1 - depth / FOAM_DEPTH));
      return { p: [x, y, z], c: [shore, fx * 0.5 + 0.5, fz * 0.5 + 0.5], dry: depth < -3 };
    });
  };
  let prev = row(half);
  for (let z = half - step; z >= -half - step; z -= step) {
    const next = row(z);
    for (let k = 0; k < across.length - 1; k += 1) {
      const a = prev[k], b = prev[k + 1], c = next[k + 1], d = next[k];
      if (a.dry && b.dry && c.dry && d.dry) continue;
      addTriangleColors(data, a.p, b.p, c.p, a.c, b.c, c.c);
      addTriangleColors(data, a.p, c.p, d.p, a.c, c.c, d.c);
    }
    prev = next;
  }
  // Beyond the map: one plane just under the strip.
  const r = 20480;
  addQuad(data, [-r, y - 0.6, r], [r, y - 0.6, r], [r, y - 0.6, -r], [-r, y - 0.6, -r], [0, 0.5, 0]);
  return uploadMesh(gl, data);
}
