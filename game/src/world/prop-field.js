// A field of instanced props over the map. Scatter code calls place(kind, ...) for every copy; the
// field groups the copies per terrain chunk and per kind, so a frame costs one draw call per kind
// per visible chunk. Chunks outside the view frustum are skipped, and far chunks draw only a share
// of their small props (the copies are stored in random order, so the share thins evenly).
import { createInstancedChunk, INSTANCE_FLOATS } from '../render/instanced-mesh.js';
import { chunkVisible, chunkDistance } from './chunk-culling.js';
import { TERRAIN_SIZE } from './terrain-heightmap.js';
import { CHUNK_SIZE } from './terrain-mesh.js';

const HALF = TERRAIN_SIZE / 2;
const FULL_DETAIL = 700;
const REACH = 4200;

/**
 * `kinds`: { id: { mesh (base mesh), thin (bool), height (m, for the chunk box) } }.
 * `random` shuffles copies so distance thinning drops them evenly.
 */
export function createPropField(kinds, random) {
  const chunks = new Map();
  const placed = {};

  function place(kind, x, y, z, scale, yaw = 0, tint = 1, stretch = 1, spin = 0) {
    const ci = Math.floor((x + HALF) / CHUNK_SIZE), cj = Math.floor((z + HALF) / CHUNK_SIZE);
    const key = `${ci},${cj}`;
    let chunk = chunks.get(key);
    if (!chunk) chunks.set(key, (chunk = { ci, cj, kinds: new Map(), minY: Infinity, maxY: -Infinity }));
    if (!chunk.kinds.has(kind)) chunk.kinds.set(kind, []);
    chunk.kinds.get(kind).push([x, y, z, scale, yaw, tint, stretch, spin]);
    chunk.minY = Math.min(chunk.minY, y);
    chunk.maxY = Math.max(chunk.maxY, y + (kinds[kind].height || 20) * scale);
    placed[kind] = (placed[kind] || 0) + 1;
  }

  /** Upload everything; returns { draws(view), placed, instances }. */
  function finish(gl) {
    let instances = 0;
    const built = [...chunks.values()].map((chunk) => {
      const groups = [];
      for (const [kind, list] of chunk.kinds) {
        for (let i = list.length - 1; i > 0; i -= 1) {
          const j = Math.floor(random() * (i + 1));
          [list[i], list[j]] = [list[j], list[i]];
        }
        const data = new Float32Array(list.length * INSTANCE_FLOATS);
        list.forEach((v, i) => data.set(v, i * INSTANCE_FLOATS));
        groups.push({ kind, thin: kinds[kind].thin !== false, mesh: createInstancedChunk(gl, kinds[kind].mesh, data) });
        instances += list.length;
      }
      return { x0: -HALF + chunk.ci * CHUNK_SIZE, z0: -HALF + chunk.cj * CHUNK_SIZE, minY: chunk.minY, maxY: chunk.maxY, groups };
    });

    function draws(view) {
      const items = [];
      for (const chunk of built) {
        if (!chunkVisible(view, chunk.x0, chunk.z0, CHUNK_SIZE, REACH, chunk.minY - 5, chunk.maxY + 5)) continue;
        const d = chunkDistance(view, chunk.x0, chunk.z0, CHUNK_SIZE);
        const share = d < FULL_DETAIL ? 1 : Math.max(0.12, 1 - (d - FULL_DETAIL) / (REACH - FULL_DETAIL));
        for (const group of chunk.groups) {
          if (d > (kinds[group.kind].reach || REACH)) continue;
          const count = group.thin ? Math.ceil(group.mesh.total * share) : group.mesh.total;
          items.push({ mesh: group.mesh, instanced: true, instanceCount: count });
        }
      }
      return items;
    }
    return { draws, placed, instances };
  }

  return { place, finish, placed };
}
