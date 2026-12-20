// Builds one region for a seed: heightmap, terrain and skirt, river or sea, strips with their
// lights and buildings, the region's props (spires and scrub in the canyon, the harbour town on the
// coast, farms and turbines on the plains), plus the shared meshes missions draw (rings, crates,
// canopies, drop zones).
import { activateRegion, regionHeightmap } from './regions.js';
import { buildTerrainMesh, buildSkirtMesh } from './terrain-mesh.js';
import { buildWaterMesh, waterColor } from './water.js';
import { buildSeaMesh } from './sea-water.js';
import { riverX, riverDirection } from './grassland-shape.js';
import { buildGroundProps } from './ground-props.js';
import { buildCoastProps } from './coast-props.js';
import { buildGrasslandProps } from './grassland-props.js';
import { buildRunwayMeshes } from './runway-mesh.js';
import { buildPapiMesh } from './papi-lights.js';
import { buildAirfieldBuildingMesh, buildWindsockMesh } from './airfield-buildings.js';
import { buildSpireMesh } from './rock-spires.js';
import { buildRingMesh } from './target-ring.js';
import { buildCrateMesh, buildCanopyMesh } from './cargo-crate.js';
import { buildDropZoneMesh } from './drop-zone.js';
import { getCamp } from './camps.js';
import { buildBeaconMesh } from './survey-beacon.js';
import { buildFireMeshes } from './brush-fire.js';
import { buildMailBagMesh, buildMailMarkerMesh } from './mail-marker.js';
import { buildDinghyMesh, buildDyeMesh, buildRaftMesh } from './rescue-boat.js';
import { buildRowFlagMesh, buildRowStripeMesh, buildSprayMesh } from './dusting-markers.js';
import { buildAircraftMeshes } from '../aircraft/aircraft-mesh.js';
import { buildShadowMesh } from '../aircraft/aircraft-shadow.js';
import { AIRFRAMES } from '../flight/airframe-catalog.js';

const PROP_BUILDERS = { canyon: buildGroundProps, coast: buildCoastProps, grassland: buildGrasslandProps };

function buildWater(gl, heightmap, region) {
  if (region.id === 'coast') return buildSeaMesh(gl, heightmap);
  if (region.id === 'grassland') return buildWaterMesh(gl, heightmap, { centerX: riverX, direction: riverDirection, half: 88 });
  return buildWaterMesh(gl, heightmap);
}

/**
 * Build `options.region` (canyon, coast or grassland) for a seed. `options.livery` paints every
 * airframe one scheme (the flat shape check).
 */
export function buildWorld(gl, seed, options = {}) {
  const region = activateRegion(options.region || 'canyon');
  const heightmap = regionHeightmap(seed, region.id);
  const runways = buildRunwayMeshes(gl);
  const spires = heightmap.shape.spires ? buildSpireMesh(gl, heightmap, seed) : { mesh: null, spires: [] };
  const props = PROP_BUILDERS[region.id](gl, heightmap, seed);
  const dropZones = new Map();
  const world = {
    seed,
    region,
    heightmap,
    terrain: buildTerrainMesh(gl, heightmap),
    skirt: buildSkirtMesh(gl, heightmap),
    water: buildWater(gl, heightmap, region),
    waves: region.id === 'coast' ? 1 : 0,
    runway: runways.surface,
    runwayLights: runways.lights,
    papi: buildPapiMesh(gl),
    buildings: buildAirfieldBuildingMesh(gl),
    windsock: buildWindsockMesh(gl),
    spires: spires.mesh,
    spireList: spires.spires,
    props,
    propCounts: props.placed,
    waterColor: waterColor(heightmap.look),
    // One mesh set and shadow per airframe type, in its own livery.
    fleet: Object.fromEntries(AIRFRAMES.map((airframe) => {
      const meshes = buildAircraftMeshes(gl, airframe.model, options.livery || airframe.livery);
      return [airframe.id, { meshes, shadow: buildShadowMesh(gl, meshes.model.shadow) }];
    })),
    assets: {
      ring: buildRingMesh(gl),
      crate: buildCrateMesh(gl),
      beacon: buildBeaconMesh(gl),
      canopy: buildCanopyMesh(gl),
      dropZone(id) {
        if (!dropZones.has(id)) dropZones.set(id, buildDropZoneMesh(gl, getCamp(id), heightmap));
        return dropZones.get(id);
      },
      fire: buildFireMeshes(gl),
      dinghy: buildDinghyMesh(gl),
      dye: buildDyeMesh(gl),
      raft: buildRaftMesh(gl),
      rowFlag: buildRowFlagMesh(gl),
      spray: buildSprayMesh(gl),
      /** The guide stripe of a spray row, built once and kept. */
      rowStripe(x0, x1, z) {
        const key = `row:${Math.round(x0)}:${Math.round(z)}`;
        if (!dropZones.has(key)) dropZones.set(key, buildRowStripeMesh(gl, heightmap, x0, x1, z));
        return dropZones.get(key);
      },
      mailBag: buildMailBagMesh(gl),
      /** A mail drop marker at (x, z), built once and kept. */
      mailMarker(x, z) {
        const key = `mail:${Math.round(x)}:${Math.round(z)}`;
        if (!dropZones.has(key)) dropZones.set(key, buildMailMarkerMesh(gl, x, z, heightmap));
        return dropZones.get(key);
      },
    },
  };
  return world;
}
