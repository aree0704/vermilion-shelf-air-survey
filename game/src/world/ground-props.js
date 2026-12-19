// Scatters thousands of small props over the shelf from the seed, each kind only in its own zone
// (see terrain-zones.js): cottonwoods and shrubs on the green river strip, sagebrush and cacti on
// the dry flats, boulders where the ground meets a cliff, and huts, fences, trucks and tents at
// the strips and camps. All of it is baked into one static mesh.
import { createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { createRandom } from '../core/random.js';
import { canyonCenterX } from './canyon-path.js';
import { runwayLocal, AIRFIELDS } from './airfields.js';
import { CAMPS } from './camps.js';
import { zoneAt } from './terrain-zones.js';
import { TERRAIN_SIZE } from './terrain-heightmap.js';
import { addCottonwood, addShrub } from './riverside-trees.js';
import { addSagebrush, addCactus } from './desert-plants.js';
import { addBoulder } from './boulders.js';
import { addStripProps } from './strip-props.js';
import { buildScrubMesh } from './scrub-trees.js';
import { chunkVisible } from './chunk-culling.js';
import { CHUNK_SIZE } from './terrain-mesh.js';

const PROP_REACH = 3200;
const STRIP_BRUSH = 2600;

const SPAN = TERRAIN_SIZE * 0.96;
export const PROP_COUNTS = { cottonwood: 1800, shrub: 2200, sagebrush: 4200, cactus: 520, boulder: 1500 };

/** True where nothing should stand: on and around strips, and on camp pads. */
function keepClear(x, z) {
  for (const field of AIRFIELDS) {
    const local = runwayLocal(field, x, z);
    if (Math.abs(local.across) < field.width / 2 + 30 && Math.abs(local.along) < field.length / 2 + 220) return true;
  }
  return CAMPS.some((camp) => Math.hypot(x - camp.x, z - camp.z) < camp.radius * 0.7);
}

/** True when ground within `reach` metres of (x, z) stands `rise` metres higher: a cliff foot. */
function nearCliffFoot(heightmap, x, z, reach, rise) {
  const h = heightmap.heightAt(x, z);
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * Math.PI * 2;
    if (heightmap.heightAt(x + Math.cos(a) * reach, z + Math.sin(a) * reach) > h + rise) return true;
  }
  return false;
}

export function buildGroundProps(gl, heightmap, seed) {
  const random = createRandom(seed * 31 + 17);
  // Props are kept per terrain chunk so a frame draws only the chunks near and ahead of the eye.
  const chunks = new Map();
  const dataAt = (x, z) => {
    const ci = Math.floor((x + TERRAIN_SIZE / 2) / CHUNK_SIZE), cj = Math.floor((z + TERRAIN_SIZE / 2) / CHUNK_SIZE);
    const key = `${ci},${cj}`;
    if (!chunks.has(key)) chunks.set(key, { ci, cj, data: createMeshData() });
    return chunks.get(key).data;
  };
  const placed = { cottonwood: 0, shrub: 0, sagebrush: 0, cactus: 0, boulder: 0 };
  const at = (x, z) => heightmap.heightAt(x, z);

  // The river strip: walk along the gorge and try points on either bank.
  for (let tries = 0; tries < 40000 && (placed.cottonwood < PROP_COUNTS.cottonwood || placed.shrub < PROP_COUNTS.shrub); tries += 1) {
    const z = (random() - 0.5) * SPAN;
    const x = canyonCenterX(z) + (random() < 0.5 ? -1 : 1) * (40 + random() * 200);
    if (keepClear(x, z)) continue;
    const zone = zoneAt(heightmap, x, z);
    if (zone !== 'riparian' && zone !== 'floor') continue;
    if (zone === 'riparian' && placed.cottonwood < PROP_COUNTS.cottonwood && random() < 0.6) {
      const clump = 1 + Math.floor(random() * 3);
      for (let c = 0; c < clump; c += 1) {
        const cx = x + (random() - 0.5) * 16, cz = z + (random() - 0.5) * 16;
        if (zoneAt(heightmap, cx, cz) !== 'riparian') continue;
        addCottonwood(dataAt(cx, cz), cx, at(cx, cz), cz, 9 + random() * 7, random);
        placed.cottonwood += 1;
      }
    } else if (placed.shrub < PROP_COUNTS.shrub) {
      addShrub(dataAt(x, z), x, at(x, z), z, 2 + random() * 2.5, random);
      placed.shrub += 1;
    }
  }

  // The dry flats and the cliff feet, anywhere on the map.
  for (let tries = 0; tries < 60000; tries += 1) {
    if (placed.sagebrush >= PROP_COUNTS.sagebrush && placed.cactus >= PROP_COUNTS.cactus && placed.boulder >= PROP_COUNTS.boulder) break;
    const x = (random() - 0.5) * SPAN, z = (random() - 0.5) * SPAN;
    if (keepClear(x, z)) continue;
    const zone = zoneAt(heightmap, x, z);
    if (zone === 'cliff' || zone === 'wet') continue;
    const y = at(x, z);
    if (placed.boulder < PROP_COUNTS.boulder && nearCliffFoot(heightmap, x, z, 26, 10)) {
      const pile = 1 + Math.floor(random() * 4);
      for (let c = 0; c < pile; c += 1) {
        const bx = x + (random() - 0.5) * 14, bz = z + (random() - 0.5) * 14;
        addBoulder(dataAt(bx, bz), bx, at(bx, bz), bz, 1.5 + random() * 3.5, random);
        placed.boulder += 1;
      }
      continue;
    }
    if (zone !== 'rim' && zone !== 'floor') continue;
    if (placed.cactus < PROP_COUNTS.cactus && zone === 'rim' && random() < 0.11) {
      addCactus(dataAt(x, z), x, y, z, 4 + random() * 4, random);
      placed.cactus += 1;
    } else if (placed.sagebrush < PROP_COUNTS.sagebrush) {
      const clump = 1 + Math.floor(random() * 4);
      for (let c = 0; c < clump; c += 1) {
        const sx = x + (random() - 0.5) * 20, sz = z + (random() - 0.5) * 20;
        addSagebrush(dataAt(sx, sz), sx, at(sx, sz), sz, 1.4 + random() * 1.6, random);
        placed.sagebrush += 1;
      }
    }
  }

  // Thicker brush around each strip, where the cockpit view on final looks across the ground.
  for (const field of AIRFIELDS) {
    for (let k = 0; k < STRIP_BRUSH; k += 1) {
      const a = random() * Math.PI * 2, r = 60 + Math.pow(random(), 0.7) * 1500;
      const x = field.x + Math.cos(a) * r, z = field.z + Math.sin(a) * r;
      if (keepClear(x, z)) continue;
      const zone = zoneAt(heightmap, x, z);
      if (zone !== 'rim' && zone !== 'floor') continue;
      const pick = random();
      if (pick < 0.75) addSagebrush(dataAt(x, z), x, at(x, z), z, 1.6 + random() * 1.8, random);
      else if (pick < 0.93) addShrub(dataAt(x, z), x, at(x, z), z, 2.5 + random() * 2.5, random);
      else addCactus(dataAt(x, z), x, at(x, z), z, 4 + random() * 4, random);
      placed.sagebrush += 1;
    }
  }
  buildScrubMesh(heightmap, seed, dataAt);
  const fixed = createMeshData();
  addStripProps(fixed, heightmap);
  const stripMesh = uploadMesh(gl, fixed);
  let triangles = fixed.count / 3;
  const meshes = [...chunks.values()].map((chunk) => {
    triangles += chunk.data.count / 3;
    return { x0: -TERRAIN_SIZE / 2 + chunk.ci * CHUNK_SIZE, z0: -TERRAIN_SIZE / 2 + chunk.cj * CHUNK_SIZE, mesh: uploadMesh(gl, chunk.data) };
  });

  /** Draw items for a frame: the strip props always, scattered chunks within reach and ahead. */
  function draws(view) {
    const items = [{ mesh: stripMesh }];
    for (const chunk of meshes) if (chunkVisible(view, chunk.x0, chunk.z0, CHUNK_SIZE, PROP_REACH)) items.push({ mesh: chunk.mesh });
    return items;
  }
  return { draws, placed, triangles };
}
