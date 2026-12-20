// The open sea off the Saltwind Coast. The map is cut into 320 m tiles: open-water tiles are one
// quad, tiles that hold any shore are split into 20 m cells whose vertex colour carries what the
// water shader needs (red = how shallow it is, for the foam line and the surf; green/blue = the
// direction the swell runs, onshore, for the wave streaks). Dry cells are left out, and a large
// plane carries the sea on past the map edge.
import { addQuad, addTriangleColors, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { TERRAIN_SIZE } from './terrain-heightmap.js';
import { seaward } from './coast-shape.js';

const TILE = 320;
const CELL = 20;
const FOAM_DEPTH = 3.2;

export function buildSeaMesh(gl, heightmap) {
  const data = createMeshData();
  const y = heightmap.waterLevel;
  const half = TERRAIN_SIZE / 2;
  const vertex = (x, z) => {
    const depth = y - heightmap.heightAt(x, z);
    const [sx, sz] = seaward(z);
    return { p: [x, y, z], c: [Math.min(1, Math.max(0, 1 - depth / FOAM_DEPTH)), -sx * 0.5 + 0.5, -sz * 0.5 + 0.5], depth };
  };
  for (let z0 = -half; z0 < half; z0 += TILE) {
    for (let x0 = -half; x0 < half; x0 += TILE) {
      const corners = [vertex(x0, z0), vertex(x0 + TILE, z0), vertex(x0 + TILE, z0 + TILE), vertex(x0, z0 + TILE)];
      let deep = corners.every((v) => v.depth > 14);
      let dry = corners.every((v) => v.depth < -6);
      // Sample inside too: a tile can hold a beach between deep or dry corners.
      for (let k = 1; k < 4 && (deep || dry); k += 1) {
        for (let m = 1; m < 4; m += 1) {
          const d = y - heightmap.heightAt(x0 + (TILE * k) / 4, z0 + (TILE * m) / 4);
          if (d <= 14) deep = false;
          if (d >= -6) dry = false;
        }
      }
      if (dry) continue;
      if (deep) {
        const [a, b, c, d] = corners;
        addTriangleColors(data, a.p, d.p, c.p, a.c, d.c, c.c);
        addTriangleColors(data, a.p, c.p, b.p, a.c, c.c, b.c);
        continue;
      }
      const n = TILE / CELL;
      const grid = [];
      for (let j = 0; j <= n; j += 1) {
        const row = [];
        for (let i = 0; i <= n; i += 1) row.push(vertex(x0 + i * CELL, z0 + j * CELL));
        grid.push(row);
      }
      for (let j = 0; j < n; j += 1) {
        for (let i = 0; i < n; i += 1) {
          const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i + 1], d = grid[j + 1][i];
          if (a.depth < -2 && b.depth < -2 && c.depth < -2 && d.depth < -2) continue;
          addTriangleColors(data, a.p, d.p, c.p, a.c, d.c, c.c);
          addTriangleColors(data, a.p, c.p, b.p, a.c, c.c, b.c);
        }
      }
    }
  }
  // Beyond the map: one plane just under the tiles.
  const r = 20480;
  addQuad(data, [-r, y - 0.3, r], [r, y - 0.3, r], [r, y - 0.3, -r], [-r, y - 0.3, -r], [0, 0.5, 0.5]);
  return uploadMesh(gl, data);
}
