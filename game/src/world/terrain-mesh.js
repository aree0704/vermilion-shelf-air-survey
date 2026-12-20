// Turns the heightmap into flat-shaded triangles coloured by zone, in square chunks with two levels
// of detail: chunks near the eye use every 20 m grid point (the same triangles the wheels touch),
// the rest every other point. Each chunk hangs a short skirt from its edges so the seams between
// fine and coarse chunks never open. Plus a coarse far skirt so the shelf runs on to the horizon.
import { addTriangle, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { CELL, TERRAIN_CELLS, TERRAIN_SIZE, rawHeight } from './terrain-heightmap.js';
import { getStrataPalette, groundShade, packShade } from './terrain-strata.js';
import { chunkVisible, chunkDistance } from './chunk-culling.js';

const HALF = TERRAIN_SIZE / 2;
export const CHUNK_CELLS = 32;
const CHUNKS = TERRAIN_CELLS / CHUNK_CELLS;
export const CHUNK_SIZE = CHUNK_CELLS * CELL;
const FINE_RADIUS = 1150;
const FINE_CACHE = 64;
const SKIRT_DEPTH = 24;

function faceColor(palette, a, b, c, water, seed) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
  return packShade(groundShade(palette, cx, cy, cz, Math.abs(ny / len), water, seed));
}

/** One chunk's triangles at grid step `step` (1 = fine, 2 = coarse), skirt included. */
function buildChunk(gl, heightmap, palette, ci, cj, step) {
  const cells = CHUNK_CELLS / step;
  const data = createMeshData(cells * cells * 2 + cells * 16);
  const { heights, n, waterLevel, seed } = heightmap;
  const point = (i, j) => [-HALF + i * CELL, heights[j * n + i], -HALF + j * CELL];
  const i0 = ci * CHUNK_CELLS, j0 = cj * CHUNK_CELLS;
  for (let j = j0; j < j0 + CHUNK_CELLS; j += step) {
    for (let i = i0; i < i0 + CHUNK_CELLS; i += step) {
      const a = point(i, j), b = point(i + step, j), c = point(i, j + step), d = point(i + step, j + step);
      addTriangle(data, a, c, b, faceColor(palette, a, c, b, waterLevel, seed));
      addTriangle(data, b, c, d, faceColor(palette, b, c, d, waterLevel, seed));
    }
  }
  // Skirts: a strip hanging down from each edge, in the colour of the rock bands.
  const edge = (i, j) => point(i, j);
  const down = (p) => [p[0], p[1] - SKIRT_DEPTH, p[2]];
  const skirt = (p, q) => {
    const color = faceColor(palette, p, q, down(p), waterLevel, seed);
    addTriangle(data, p, q, down(q), color);
    addTriangle(data, p, down(q), down(p), color);
    addTriangle(data, q, p, down(p), color);
    addTriangle(data, q, down(p), down(q), color);
  };
  const i1 = i0 + CHUNK_CELLS, j1 = j0 + CHUNK_CELLS;
  for (let k = 0; k < CHUNK_CELLS; k += step) {
    skirt(edge(i0 + k, j0), edge(i0 + k + step, j0));
    skirt(edge(i0 + k, j1), edge(i0 + k + step, j1));
    skirt(edge(i0, j0 + k), edge(i0, j0 + k + step));
    skirt(edge(i1, j0 + k), edge(i1, j0 + k + step));
  }
  return uploadMesh(gl, data);
}

/** Lowest and highest ground in a chunk (skirt included), for the frustum test. */
export function chunkHeightRange(heightmap, ci, cj) {
  const { heights, n } = heightmap;
  let min = Infinity, max = -Infinity;
  for (let j = cj * CHUNK_CELLS; j <= (cj + 1) * CHUNK_CELLS; j += 1) {
    for (let i = ci * CHUNK_CELLS; i <= (ci + 1) * CHUNK_CELLS; i += 1) {
      const h = heights[j * n + i];
      if (h < min) min = h;
      if (h > max) max = h;
    }
  }
  return [min - SKIRT_DEPTH, max];
}

function deleteMesh(gl, mesh) {
  gl.deleteBuffer(mesh.buffer);
  gl.deleteVertexArray(mesh.vao);
}

/**
 * The shelf terrain: coarse chunks built now, fine chunks built when the eye comes near and kept
 * in a small cache. `draws(eye)` returns the draw items for a frame.
 */
export function buildTerrainMesh(gl, heightmap) {
  const palette = getStrataPalette(heightmap.look);
  const coarse = [];
  const bounds = [];
  for (let cj = 0; cj < CHUNKS; cj += 1) {
    for (let ci = 0; ci < CHUNKS; ci += 1) {
      coarse.push(buildChunk(gl, heightmap, palette, ci, cj, 2));
      bounds.push(chunkHeightRange(heightmap, ci, cj));
    }
  }
  const fine = new Map();
  const stats = { builds: 0, buildMsMax: 0, buildMsTotal: 0 };
  let frame = 0;

  function fineChunk(ci, cj) {
    const key = cj * CHUNKS + ci;
    let entry = fine.get(key);
    if (!entry) {
      const started = performance.now();
      entry = { mesh: buildChunk(gl, heightmap, palette, ci, cj, 1), used: frame };
      const ms = performance.now() - started;
      stats.builds += 1;
      stats.buildMsMax = Math.max(stats.buildMsMax, ms);
      stats.buildMsTotal += ms;
      fine.set(key, entry);
      if (fine.size > FINE_CACHE) {
        let oldest = null;
        for (const [k, e] of fine) if (!oldest || e.used < oldest[1].used) oldest = [k, e];
        deleteMesh(gl, oldest[1].mesh);
        fine.delete(oldest[0]);
      }
    }
    entry.used = frame;
    return entry.mesh;
  }

  /**
   * Draw items for a frame: chunks in the view frustum, fine ones near the eye. Missing fine
   * chunks are built nearest first, at most `view.buildBudget` per frame (default one), so flying
   * never stalls on a burst of builds; until then the coarse chunk stands in.
   */
  function draws(view) {
    frame += 1;
    const eye = view.eye;
    const items = [];
    const wanted = [];
    const low = eye[1] - heightmap.heightAt(eye[0], eye[2]) < 1500;
    for (let cj = 0; cj < CHUNKS; cj += 1) {
      for (let ci = 0; ci < CHUNKS; ci += 1) {
        const x0 = -HALF + ci * CHUNK_SIZE, z0 = -HALF + cj * CHUNK_SIZE;
        const key = cj * CHUNKS + ci;
        const [minY, maxY] = bounds[key];
        if (!chunkVisible(view, x0, z0, CHUNK_SIZE, undefined, minY, maxY)) continue;
        const distance = chunkDistance(view, x0, z0, CHUNK_SIZE);
        const near = low && distance < FINE_RADIUS;
        const entry = near ? fine.get(key) : null;
        if (entry) entry.used = frame;
        else if (near) wanted.push({ ci, cj, distance });
        items.push({ mesh: entry ? entry.mesh : coarse[key], strata: palette, key });
      }
    }
    wanted.sort((a, b) => a.distance - b.distance);
    const budget = view.buildBudget === undefined ? 1 : view.buildBudget;
    for (const want of wanted.slice(0, budget)) {
      const mesh = fineChunk(want.ci, want.cj);
      const item = items.find((it) => it.key === want.cj * CHUNKS + want.ci);
      if (item) item.mesh = mesh;
    }
    return items;
  }

  return { draws, coarse, fine, palette, stats, bounds };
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
