// Turns the heightmap into flat-shaded triangles coloured by strata, plus a coarse far skirt so
// the shelf runs on to the horizon instead of ending at the map edge.
import { addTriangle, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { CELL, TERRAIN_CELLS, TERRAIN_SIZE, rawHeight } from './terrain-heightmap.js';
import { getStrataPalette, groundColor } from './terrain-strata.js';

const HALF = TERRAIN_SIZE / 2;

function faceColor(palette, a, b, c, water, seed) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
  return groundColor(palette, cx, cy, cz, Math.abs(ny / len), water, seed);
}

export function buildTerrainMesh(gl, heightmap) {
  const palette = getStrataPalette(heightmap.look);
  const data = createMeshData();
  const { heights, n, waterLevel, seed } = heightmap;
  const point = (i, j) => [-HALF + i * CELL, heights[j * n + i], -HALF + j * CELL];
  for (let j = 0; j < TERRAIN_CELLS; j += 1) {
    for (let i = 0; i < TERRAIN_CELLS; i += 1) {
      const a = point(i, j), b = point(i + 1, j), c = point(i, j + 1), d = point(i + 1, j + 1);
      addTriangle(data, a, c, b, faceColor(palette, a, c, b, waterLevel, seed));
      addTriangle(data, b, c, d, faceColor(palette, b, c, d, waterLevel, seed));
    }
  }
  return uploadMesh(gl, data);
}

/** A coarse ring of terrain from the map edge out to 40 km; cells under the map sink out of sight. */
export function buildSkirtMesh(gl, heightmap) {
  const palette = getStrataPalette(heightmap.look);
  const data = createMeshData();
  const cells = 48;
  const extent = 40960;
  const size = extent / cells;
  const { seed, look, waterLevel } = heightmap;
  const heightOf = (x, z) => {
    const inside = Math.abs(x) < HALF - 1 && Math.abs(z) < HALF - 1;
    return inside ? -400 : rawHeight(x, z, seed, look) - 2;
  };
  const point = (i, j) => {
    const x = -extent / 2 + i * size;
    const z = -extent / 2 + j * size;
    return [x, heightOf(x, z), z];
  };
  for (let j = 0; j < cells; j += 1) {
    for (let i = 0; i < cells; i += 1) {
      const a = point(i, j), b = point(i + 1, j), c = point(i, j + 1), d = point(i + 1, j + 1);
      if (a[1] < -300 && b[1] < -300 && c[1] < -300 && d[1] < -300) continue;
      addTriangle(data, a, c, b, faceColor(palette, a, c, b, waterLevel, seed));
      addTriangle(data, b, c, d, faceColor(palette, b, c, d, waterLevel, seed));
    }
  }
  return uploadMesh(gl, data);
}
