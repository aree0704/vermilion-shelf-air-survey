// Scatters the Goldmeadow Plains: hedgerows along the edges of the field grid, farmsteads (house,
// barn, silo and hay bales in the next field), oaks in copses and along the hedges, poplars by the
// river, and the wind turbines with their spinning rotors on the western ridge.
import { createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { createRandom, hash2 } from '../core/random.js';
import { zoneAt, groundNormalY } from './terrain-zones.js';
import { TERRAIN_SIZE } from './terrain-heightmap.js';
import { FIELD, TURBINES, TURBINE_ROW, riverX, fieldAt, inDustField } from './grassland-shape.js';
import { copseAt } from './field-colors.js';
import { addFarmhouse, addBarn, addSilo, addHayBale, addTurbineTower, addTurbineRotor } from './farm-buildings.js';
import { addOak, addPoplar, addHedge } from './meadow-trees.js';
import { addStripProps } from './strip-props.js';
import { keepClear } from './ground-props.js';
import { buildPropKinds } from './prop-library.js';
import { createPropField } from './prop-field.js';

const HALF = TERRAIN_SIZE / 2;
const SPAN = TERRAIN_SIZE * 0.96;

const GRASS_KINDS = {
  oak: { height: 1.3, build: (d, r) => addOak(d, r) },
  poplar: { height: 1.6, build: (d, r) => addPoplar(d, r) },
  hedge: { height: 3.2, reach: 2600, build: (d, r) => addHedge(d, r) },
  farmhouse: { height: 11, thin: false, build: (d) => addFarmhouse(d) },
  barn: { height: 11.5, thin: false, build: (d) => addBarn(d) },
  silo: { height: 16.4, thin: false, build: (d) => addSilo(d) },
  'hay-bale': { height: 1.6, reach: 1800, build: (d) => addHayBale(d) },
  'turbine-tower': { height: 66, thin: false, build: (d) => addTurbineTower(d) },
  'turbine-rotor': { height: 27, thin: false, build: (d) => addTurbineRotor(d) },
};

/** The yaw that turns a turbine's rotor to face square across its row. */
export function turbineYaw() {
  return Math.atan2(-Math.cos(TURBINE_ROW.heading), -Math.sin(TURBINE_ROW.heading));
}

/** Near a turbine, or inside a dusting field: no farm buildings or trees there. */
function nearTurbine(x, z, r) {
  return TURBINES.some((t) => Math.hypot(x - t.x, z - t.z) < r) || inDustField(x, z, 40);
}

export function buildGrasslandProps(gl, heightmap, seed) {
  const random = createRandom(seed * 41 + 3);
  const field = createPropField(buildPropKinds(gl, Object.keys(GRASS_KINDS), GRASS_KINDS), random);
  const at = (x, z) => heightmap.heightAt(x, z);
  const byRiver = (x, z) => Math.abs(x - riverX(z)) < 190;

  // Hedgerows: 60 m segments along the field edges, with gaps for gates.
  const segment = (x, z, yaw) => {
    if (byRiver(x, z) || keepClear(x, z) || copseAt(x, z, seed) || nearTurbine(x, z, 40)) return;
    const half = 30;
    const ex = yaw === 0 ? half : 0, ez = yaw === 0 ? 0 : half;
    const y = Math.min(at(x, z), at(x - ex, z - ez), at(x + ex, z + ez)) - 0.4;
    field.place('hedge', x, y, z, 1, yaw, 0.85 + random() * 0.25);
    if (random() < 0.22) {
      const t = (random() - 0.5) * 50;
      const ox = x + (yaw === 0 ? t : 0), oz = z + (yaw === 0 ? 0 : t);
      field.place('oak', ox, at(ox, oz) - 0.3, oz, 9 + random() * 6, random() * 6.28, 0.85 + random() * 0.3);
    }
  };
  for (let i = Math.floor(-HALF / FIELD.width); i * FIELD.width < HALF; i += 1) {
    for (let j = Math.floor(-HALF / FIELD.depth); j * FIELD.depth < HALF; j += 1) {
      const x0 = i * FIELD.width, z0 = j * FIELD.depth;
      if (hash2(i, j, 77) < 0.62) for (const s of [35, 100, 165]) segment(x0, z0 + s, -Math.PI / 2);
      if (hash2(i, j, 79) < 0.62) for (const s of [35, 95, 150, 205, 265]) segment(x0 + s, z0, 0);
    }
  }

  // Farmsteads at field corners: house, barn, sometimes a silo, hay bales in the next field.
  for (let tries = 0, farms = 0; tries < 4000 && farms < 56; tries += 1) {
    const i = Math.floor((random() - 0.5) * (SPAN / FIELD.width)), j = Math.floor((random() - 0.5) * (SPAN / FIELD.depth));
    const x = i * FIELD.width + 40, z = j * FIELD.depth + 36;
    if (byRiver(x, z) || keepClear(x, z) || nearTurbine(x, z, 200) || groundNormalY(heightmap, x, z, 20) < 0.97) continue;
    const yaw = (hash2(i, j, 81) < 0.5 ? 0 : Math.PI / 2) + (random() - 0.5) * 0.1;
    field.place('farmhouse', x, at(x, z) - 0.3, z, 1, yaw);
    field.place('barn', x + 34, at(x + 34, z + 4) - 0.3, z + 4, 1, yaw + Math.PI / 2);
    if (random() < 0.6) field.place('silo', x + 34, at(x + 34, z + 26), z + 26, 0.9 + random() * 0.3);
    const crop = fieldAt(x + 150, z + 100).crop;
    if (crop === 'hay' || crop === 'wheat' || crop === 'barley') {
      for (let b = 0; b < 10; b += 1) {
        const bx = x + 70 + random() * 200, bz = z + 20 + random() * 130;
        field.place('hay-bale', bx, at(bx, bz), bz, 1, random() * 6.28, 0.9 + random() * 0.2);
      }
    }
    farms += 1;
  }

  // Oaks in the copses, poplars along the river.
  for (let tries = 0, n = 0; tries < 60000 && n < 3200; tries += 1) {
    const x = (random() - 0.5) * SPAN, z = (random() - 0.5) * SPAN;
    if (!copseAt(x, z, seed) || keepClear(x, z) || nearTurbine(x, z, 50)) continue;
    field.place('oak', x, at(x, z) - 0.3, z, 8 + random() * 8, random() * 6.28, 0.82 + random() * 0.3);
    n += 1;
  }
  for (let tries = 0, n = 0; tries < 20000 && n < 900; tries += 1) {
    const z = (random() - 0.5) * SPAN;
    const x = riverX(z) + (random() < 0.5 ? -1 : 1) * (70 + random() * 70);
    const zone = zoneAt(heightmap, x, z);
    if (zone === 'wet' || zone === 'cliff' || keepClear(x, z)) continue;
    field.place(random() < 0.65 ? 'poplar' : 'oak', x, at(x, z) - 0.3, z, 10 + random() * 8, random() * 6.28, 0.85 + random() * 0.3);
    n += 1;
  }

  // The turbines: tower at the foot, rotor on the hub in front of the nacelle, spinning.
  const yaw = turbineYaw();
  for (const turbine of TURBINES) {
    const y = at(turbine.x, turbine.z) - 0.5;
    turbine.ground = y;
    field.place('turbine-tower', turbine.x, y, turbine.z, 1, yaw);
    const hubX = turbine.x + Math.sin(yaw) * -3.4, hubZ = turbine.z + Math.cos(yaw) * -3.4;
    field.place('turbine-rotor', hubX, y + TURBINE_ROW.hub, hubZ, 1, yaw, 1, 1, 0.9 + (turbine.index % 3) * 0.08);
  }

  const fixed = createMeshData();
  addStripProps(fixed, heightmap);
  const fixedMesh = uploadMesh(gl, fixed);
  const built = field.finish(gl);
  return {
    draws: (view) => [{ mesh: fixedMesh }, ...built.draws(view)],
    placed: built.placed,
    instances: built.instances,
  };
}
