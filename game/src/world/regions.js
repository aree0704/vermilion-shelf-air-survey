// The three regions a mission can be flown in, each with its own terrain look, strips, camps and
// default sky: the Vermilion Gorge (terraced desert canyon), the Saltwind Coast (sea, beach,
// headland and harbour town) and the Goldmeadow Plains (fields, hedgerows, river and turbines).
// The strips and camps of the active region are swapped into the shared AIRFIELDS and CAMPS lists,
// which the heightmap, ground contact, minimap and scenery read.
import { AIRFIELDS } from './airfields.js';
import { CAMPS } from './camps.js';
import { coastX } from './coast-shape.js';
import { createHeightmap } from './terrain-heightmap.js';

const CANYON_FIELDS = AIRFIELDS.slice();
const CANYON_CAMPS = CAMPS.slice();

export const REGIONS = {
  canyon: {
    id: 'canyon',
    name: 'VERMILION GORGE',
    label: 'CANYON',
    look: 'mesa',
    color: '#ea7a3c',
    flyby: 'golden',
    airfields: CANYON_FIELDS,
    camps: CANYON_CAMPS,
  },
  coast: {
    id: 'coast',
    name: 'SALTWIND COAST',
    label: 'COAST',
    look: 'coast',
    color: '#3fb0e0',
    flyby: 'seabreeze',
    airfields: [
      { id: 'port-aven', name: 'PORT AVEN FIELD', x: coastX(-100) + 560, z: -100, heading: -0.37, length: 1000, width: 30, surface: 'asphalt', lights: true },
      { id: 'cape-wren', name: 'CAPE WREN STRIP', x: -1950, z: -2300, heading: Math.PI / 2, length: 620, width: 22, surface: 'grass', lights: true },
    ],
    camps: [],
  },
  grassland: {
    id: 'grassland',
    name: 'GOLDMEADOW PLAINS',
    label: 'GRASSLAND',
    look: 'grass',
    color: '#a6c84a',
    flyby: 'summer',
    airfields: [
      { id: 'meadowbrook', name: 'MEADOWBROOK STRIP', x: 2600, z: 2600, heading: 0, length: 900, width: 26, surface: 'grass', lights: true },
      { id: 'harrow', name: 'HARROW FARM STRIP', x: -2500, z: -3300, heading: 0.5, length: 650, width: 22, surface: 'grass', lights: true },
    ],
    camps: [],
  },
};

export const REGION_ORDER = ['canyon', 'coast', 'grassland'];

let active = 'canyon';

export function getRegion(id) {
  return REGIONS[id] || REGIONS.canyon;
}

/** Make `id` the active region: its strips and camps become AIRFIELDS and CAMPS. */
export function activateRegion(id) {
  const region = getRegion(id);
  if (active !== region.id || AIRFIELDS[0] !== region.airfields[0]) {
    AIRFIELDS.splice(0, AIRFIELDS.length, ...region.airfields);
    CAMPS.splice(0, CAMPS.length, ...region.camps);
    active = region.id;
  }
  return region;
}

export function activeRegion() {
  return REGIONS[active];
}

const heightmaps = new Map();

/** The heightmap of a region for a seed (activating the region), built once and kept. */
export function regionHeightmap(seed, id) {
  const region = activateRegion(id);
  const key = `${seed}:${region.id}`;
  if (!heightmaps.has(key)) heightmaps.set(key, createHeightmap(seed, region.look));
  return heightmaps.get(key);
}
