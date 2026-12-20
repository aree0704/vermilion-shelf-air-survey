// Scatters the Saltwind Coast: the harbour town's rows of cottages facing the bay, fishing boats
// moored off the quay and sailing boats out at sea, the breakwater, stone pines on the hills and the
// headland, marram grass on the dunes, gorse on the heath and grey rocks under the cliffs. Plus the
// one-off pieces: the lighthouse (with its glowing lamp), the pier, the quay wall and strip life.
import { addBox, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { createRandom } from '../core/random.js';
import { zoneAt, groundNormalY } from './terrain-zones.js';
import { TERRAIN_SIZE } from './terrain-heightmap.js';
import { coastX, shoreDistance, seaward, headlandShare, nearMissionSpot, HARBOUR, LIGHTHOUSE, PIER } from './coast-shape.js';
import { addCottage, addFishingBoat, addSailboat, addLighthouse, addLighthouseLamp, addPier } from './coast-buildings.js';
import { addPine, addMarram, addSeaRock } from './coast-plants.js';
import { addStripProps } from './strip-props.js';
import { keepClear } from './ground-props.js';
import { buildPropKinds } from './prop-library.js';
import { createPropField } from './prop-field.js';

const WHITE = [0.96, 0.95, 0.9];
const SPAN = TERRAIN_SIZE * 0.96;

const COAST_KINDS = {
  pine: { height: 10, build: (d, r) => addPine(d, r) },
  marram: { height: 1.2, reach: 1600, build: (d, r) => addMarram(d, r) },
  'sea-rock': { height: 1, build: (d, r) => addSeaRock(d, r) },
  'cottage-red': { height: 9.4, thin: false, build: (d) => addCottage(d, WHITE, [0.74, 0.26, 0.18]) },
  'cottage-blue': { height: 9.4, thin: false, build: (d) => addCottage(d, [0.9, 0.92, 0.94], [0.2, 0.34, 0.56]) },
  'cottage-ochre': { height: 9.4, thin: false, build: (d) => addCottage(d, [0.92, 0.8, 0.56], [0.36, 0.34, 0.36]) },
  'fishing-boat': { height: 6, thin: false, build: (d) => addFishingBoat(d, [0.84, 0.2, 0.16], [0.95, 0.95, 0.92]) },
  'fishing-boat-blue': { height: 6, thin: false, build: (d) => addFishingBoat(d, [0.16, 0.36, 0.66], [0.95, 0.85, 0.3]) },
  sailboat: { height: 11, thin: false, build: (d) => addSailboat(d, [0.97, 0.97, 0.95]) },
  'sailboat-red': { height: 11, thin: false, build: (d) => addSailboat(d, [0.9, 0.34, 0.22]) },
};

const nearSpot = nearMissionSpot;

export function buildCoastProps(gl, heightmap, seed) {
  const random = createRandom(seed * 37 + 11);
  const field = createPropField(buildPropKinds(gl, ['shrub', ...Object.keys(COAST_KINDS)], COAST_KINDS), random);
  const at = (x, z) => heightmap.heightAt(x, z);
  const yawFacingSea = (z) => {
    const [sx, sz] = seaward(z);
    return Math.atan2(sx, sz);
  };

  // The town: rows of cottages parallel to the shore around the bay, fronts to the sea.
  const cottages = ['cottage-red', 'cottage-blue', 'cottage-ochre', 'cottage-red'];
  for (let row = 0; row < 8; row += 1) {
    for (let s = -420; s <= 420; s += 13 + random() * 5) {
      const z = HARBOUR.z + s;
      const [sx, sz] = seaward(z);
      const inland = 46 + row * 30 + (random() - 0.5) * 6;
      const x = coastX(z) - sx * inland, zz = z - sz * inland;
      if (Math.hypot(x - HARBOUR.x, zz - HARBOUR.z) > HARBOUR.radius * (1 - row * 0.04)) continue;
      if (random() < 0.16 || keepClear(x, zz) || nearSpot(x, zz, 40) || groundNormalY(heightmap, x, zz) < 0.9) continue;
      field.place(cottages[Math.floor(random() * cottages.length)], x, at(x, zz) - 0.2, zz, 0.9 + random() * 0.25, yawFacingSea(z) + (random() - 0.5) * 0.12, 0.92 + random() * 0.12);
    }
  }
  // Farm cottages on the hills.
  for (let tries = 0, n = 0; tries < 6000 && n < 140; tries += 1) {
    const x = (random() - 0.5) * SPAN, z = (random() - 0.5) * SPAN;
    const zone = zoneAt(heightmap, x, z);
    if ((zone !== 'floor' && zone !== 'rim') || keepClear(x, z) || nearSpot(x, z, 60) || groundNormalY(heightmap, x, z) < 0.95) continue;
    field.place(cottages[n % 3], x, at(x, z) - 0.2, z, 0.95 + random() * 0.2, random() * 6.28, 0.95);
    n += 1;
  }

  // Boats: fishing boats moored off the quay, sailing boats out on the water.
  for (let tries = 0, n = 0; tries < 3000 && n < 22; tries += 1) {
    const z = HARBOUR.z + (random() - 0.5) * 760;
    const [sx, sz] = seaward(z);
    const out = 30 + random() * 170;
    const x = coastX(z) + sx * out, zz = z + sz * out;
    if (heightmap.waterLevel - at(x, zz) < 1.5) continue;
    field.place(random() < 0.5 ? 'fishing-boat' : 'fishing-boat-blue', x, heightmap.waterLevel - 0.3, zz, 1, yawFacingSea(z) + (random() - 0.5) * 0.7);
    n += 1;
  }
  for (let tries = 0, n = 0; tries < 3000 && n < 16; tries += 1) {
    const z = (random() - 0.5) * SPAN;
    const [sx, sz] = seaward(z);
    const out = 300 + random() * 2600;
    const x = coastX(z) + sx * out, zz = z + sz * out;
    if (heightmap.waterLevel - at(x, zz) < 4 || nearSpot(x, zz, 200)) continue;
    field.place(random() < 0.6 ? 'sailboat' : 'sailboat-red', x, heightmap.waterLevel - 0.25, zz, 1.1, random() * 6.28);
    n += 1;
  }

  // The breakwater: a curved arm of rocks from the north side of the bay out round the moorings.
  for (let k = 0; k < 120; k += 1) {
    const t = k / 119;
    const z0 = HARBOUR.z - 330;
    const [sx, sz] = seaward(z0);
    const out = t * 260, curl = Math.sin(t * 1.4) * 170;
    const x = coastX(z0) + sx * out + sz * curl + (random() - 0.5) * 6, z = z0 + sz * out - sx * curl + (random() - 0.5) * 6;
    field.place('sea-rock', x, heightmap.waterLevel - 0.6, z, 3 + random() * 3, random() * 6.28, 0.9 + random() * 0.2);
  }

  // Plants and rocks by zone.
  for (let tries = 0; tries < 90000; tries += 1) {
    const x = (random() - 0.5) * SPAN, z = (random() - 0.5) * SPAN;
    const d = shoreDistance(x, z);
    if (d < -40 || keepClear(x, z) || nearSpot(x, z, 30)) continue;
    const head = headlandShare(z);
    if (d < 12) {
      // Rocks at the foot of the cliffs and on rocky stretches of shore.
      if (head > 0.2 || random() < 0.04) {
        const pile = 1 + Math.floor(random() * 4);
        for (let c = 0; c < pile; c += 1) field.place('sea-rock', x + (random() - 0.5) * 10, at(x, z) - 0.3, z + (random() - 0.5) * 10, 1.2 + random() * 3.2, random() * 6.28, 0.85 + random() * 0.3);
      }
      continue;
    }
    if (Math.hypot(x - HARBOUR.x, z - HARBOUR.z) < HARBOUR.radius * 0.8) continue;
    const zone = zoneAt(heightmap, x, z);
    if (zone === 'cliff' || zone === 'wet') continue;
    if (zone === 'riparian' || (zone === 'sand' && d > 90)) {
      const clump = 2 + Math.floor(random() * 5);
      for (let c = 0; c < clump; c += 1) {
        const cx = x + (random() - 0.5) * 8, cz = z + (random() - 0.5) * 8;
        field.place('marram', cx, at(cx, cz), cz, 0.9 + random() * 0.8, random() * 6.28, 0.85 + random() * 0.3);
      }
    } else if (zone === 'floor' || zone === 'rim') {
      const pick = random();
      if (pick < 0.34 + head * 0.3) {
        const clump = 1 + Math.floor(random() * 4);
        for (let c = 0; c < clump; c += 1) {
          const cx = x + (random() - 0.5) * 26, cz = z + (random() - 0.5) * 26;
          field.place('pine', cx, at(cx, cz) - 0.2, cz, 0.8 + random() * 0.6, random() * 6.28, 0.85 + random() * 0.3, 0.9 + random() * 0.25);
        }
      } else if (pick < 0.6) field.place('shrub', x, at(x, z), z, 2 + random() * 2.5, random() * 6.28, 0.9 + random() * 0.2);
    }
  }

  // One-off pieces.
  const fixed = createMeshData();
  addStripProps(fixed, heightmap);
  addLighthouse(fixed, LIGHTHOUSE.x, at(LIGHTHOUSE.x, LIGHTHOUSE.z) - 0.4, LIGHTHOUSE.z);
  const [px, pz] = seaward(PIER.z);
  addPier(fixed, PIER.x + px * -20, PIER.z + pz * -20, px, pz, PIER.length + 20, heightmap.waterLevel + 2.6);
  // The quay: a stone wall along the town's shore.
  for (let z = HARBOUR.z - 300; z <= HARBOUR.z + 300; z += 12) {
    const [sx, sz] = seaward(z);
    const x = coastX(z) - sx * 6, zz = z - sz * 6;
    addBox(fixed, [x, heightmap.waterLevel + 0.6, zz], [4, 3.6, 12.6], [0.62, 0.6, 0.56]);
  }
  const lamp = createMeshData();
  addLighthouseLamp(lamp, LIGHTHOUSE.x, at(LIGHTHOUSE.x, LIGHTHOUSE.z) - 0.4, LIGHTHOUSE.z);
  const fixedMesh = uploadMesh(gl, fixed);
  const lampMesh = uploadMesh(gl, lamp);
  const built = field.finish(gl);
  return {
    draws: (view) => [{ mesh: fixedMesh }, { mesh: lampMesh, emissive: 1 }, ...built.draws(view)],
    placed: built.placed,
    instances: built.instances,
  };
}
