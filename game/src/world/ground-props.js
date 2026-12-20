// Scatters the canyon's props from the seed, each kind only in its own zone (see
// terrain-zones.js): cottonwoods and shrubs on the green river strip, sagebrush and cacti on the
// dry flats, junipers on the terrace tops, boulders where the ground meets a cliff, thicker brush
// around the strips. Every copy is an instance in a prop field (one draw per kind per chunk); the
// huts, fences, trucks and tents at the strips and camps are one small static mesh.
import { createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { createRandom } from '../core/random.js';
import { canyonCenterX } from './canyon-path.js';
import { runwayLocal, AIRFIELDS } from './airfields.js';
import { CAMPS } from './camps.js';
import { zoneAt } from './terrain-zones.js';
import { TERRAIN_SIZE } from './terrain-heightmap.js';
import { addStripProps } from './strip-props.js';
import { buildScrubMesh } from './scrub-trees.js';
import { buildPropKinds } from './prop-library.js';
import { createPropField } from './prop-field.js';

const STRIP_BRUSH = 2600;
const SPAN = TERRAIN_SIZE * 0.96;
export const PROP_COUNTS = { cottonwood: 1800, shrub: 2200, sagebrush: 4200, cactus: 520, boulder: 1500 };

/** True where nothing should stand: on and around strips, and on camp pads. */
export function keepClear(x, z) {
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
  const field = createPropField(buildPropKinds(gl, ['cottonwood', 'shrub', 'sagebrush', 'cactus', 'boulder', 'juniper']), random);
  const at = (x, z) => heightmap.heightAt(x, z);
  const put = (kind, x, z, size) => field.place(kind, x, at(x, z), z, size, random() * Math.PI * 2, 0.86 + random() * 0.26, 0.85 + random() * 0.3);
  const count = (kind) => field.placed[kind] || 0;

  // The river strip: walk along the gorge and try points on either bank.
  for (let tries = 0; tries < 40000 && (count('cottonwood') < PROP_COUNTS.cottonwood || count('shrub') < PROP_COUNTS.shrub); tries += 1) {
    const z = (random() - 0.5) * SPAN;
    const x = canyonCenterX(z) + (random() < 0.5 ? -1 : 1) * (40 + random() * 200);
    if (keepClear(x, z)) continue;
    const zone = zoneAt(heightmap, x, z);
    if (zone !== 'riparian' && zone !== 'floor') continue;
    if (zone === 'riparian' && count('cottonwood') < PROP_COUNTS.cottonwood && random() < 0.6) {
      const clump = 1 + Math.floor(random() * 3);
      for (let c = 0; c < clump; c += 1) {
        const cx = x + (random() - 0.5) * 16, cz = z + (random() - 0.5) * 16;
        if (zoneAt(heightmap, cx, cz) === 'riparian') put('cottonwood', cx, cz, 9 + random() * 7);
      }
    } else if (count('shrub') < PROP_COUNTS.shrub) put('shrub', x, z, 2 + random() * 2.5);
  }

  // The dry flats and the cliff feet, anywhere on the map.
  for (let tries = 0; tries < 60000; tries += 1) {
    if (count('sagebrush') >= PROP_COUNTS.sagebrush && count('cactus') >= PROP_COUNTS.cactus && count('boulder') >= PROP_COUNTS.boulder) break;
    const x = (random() - 0.5) * SPAN, z = (random() - 0.5) * SPAN;
    if (keepClear(x, z)) continue;
    const zone = zoneAt(heightmap, x, z);
    if (zone === 'cliff' || zone === 'wet') continue;
    if (count('boulder') < PROP_COUNTS.boulder && nearCliffFoot(heightmap, x, z, 26, 10)) {
      const pile = 1 + Math.floor(random() * 4);
      for (let c = 0; c < pile; c += 1) put('boulder', x + (random() - 0.5) * 14, z + (random() - 0.5) * 14, 1.5 + random() * 3.5);
      continue;
    }
    if (zone !== 'rim' && zone !== 'floor') continue;
    if (count('cactus') < PROP_COUNTS.cactus && zone === 'rim' && random() < 0.11) put('cactus', x, z, 4 + random() * 4);
    else if (count('sagebrush') < PROP_COUNTS.sagebrush) {
      const clump = 1 + Math.floor(random() * 4);
      for (let c = 0; c < clump; c += 1) put('sagebrush', x + (random() - 0.5) * 20, z + (random() - 0.5) * 20, 1.4 + random() * 1.6);
    }
  }

  // Thicker brush around each strip, where the cockpit view on final looks across the ground.
  for (const strip of AIRFIELDS) {
    for (let k = 0; k < STRIP_BRUSH; k += 1) {
      const a = random() * Math.PI * 2, r = 60 + Math.pow(random(), 0.7) * 1500;
      const x = strip.x + Math.cos(a) * r, z = strip.z + Math.sin(a) * r;
      if (keepClear(x, z)) continue;
      const zone = zoneAt(heightmap, x, z);
      if (zone !== 'rim' && zone !== 'floor') continue;
      const pick = random();
      if (pick < 0.75) put('sagebrush', x, z, 1.6 + random() * 1.8);
      else if (pick < 0.93) put('shrub', x, z, 2.5 + random() * 2.5);
      else put('cactus', x, z, 4 + random() * 4);
    }
  }
  buildScrubMesh(heightmap, seed, (x, y, z, size) => field.place('juniper', x, y, z, size, random() * 6.3, 0.85 + random() * 0.3, 0.85 + random() * 0.3));

  const fixed = createMeshData();
  addStripProps(fixed, heightmap);
  const stripMesh = uploadMesh(gl, fixed);
  const built = field.finish(gl);
  return {
    draws: (view) => [{ mesh: stripMesh }, ...built.draws(view)],
    placed: built.placed,
    instances: built.instances,
  };
}
