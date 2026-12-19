// Builds the whole shelf for a seed once: heightmap, terrain and skirt, river, strips with their
// lights and buildings, spires and scrub, plus the shared meshes missions draw (rings, crates,
// canopies, drop zones).
import { createHeightmap } from './terrain-heightmap.js';
import { buildTerrainMesh, buildSkirtMesh } from './terrain-mesh.js';
import { buildWaterMesh, waterColor } from './water.js';
import { buildGroundProps } from './ground-props.js';
import { buildRunwayMeshes } from './runway-mesh.js';
import { buildPapiMesh } from './papi-lights.js';
import { buildAirfieldBuildingMesh, buildWindsockMesh } from './airfield-buildings.js';
import { buildSpireMesh } from './rock-spires.js';
import { buildScrubMesh } from './scrub-trees.js';
import { buildRingMesh } from './target-ring.js';
import { buildCrateMesh, buildCanopyMesh } from './cargo-crate.js';
import { buildDropZoneMesh } from './drop-zone.js';
import { getCamp } from './camps.js';
import { buildBeaconMesh } from './survey-beacon.js';
import { buildFireMeshes } from './brush-fire.js';
import { buildMailBagMesh, buildMailMarkerMesh } from './mail-marker.js';
import { buildAircraftMeshes } from '../aircraft/aircraft-mesh.js';
import { buildShadowMesh } from '../aircraft/aircraft-shadow.js';
import { AIRFRAMES } from '../flight/airframe-catalog.js';

/** `options.livery` paints every airframe one scheme (the flat shape check). */
export function buildWorld(gl, seed, options = {}) {
  const heightmap = createHeightmap(seed, 'mesa');
  const runways = buildRunwayMeshes(gl);
  const spires = buildSpireMesh(gl, heightmap, seed);
  const props = buildGroundProps(gl, heightmap, seed);
  const dropZones = new Map();
  const world = {
    seed,
    heightmap,
    terrain: buildTerrainMesh(gl, heightmap),
    skirt: buildSkirtMesh(gl, heightmap),
    water: buildWaterMesh(gl, heightmap),
    runway: runways.surface,
    runwayLights: runways.lights,
    papi: buildPapiMesh(gl),
    buildings: buildAirfieldBuildingMesh(gl),
    windsock: buildWindsockMesh(gl),
    spires: spires.mesh,
    spireList: spires.spires,
    scrub: buildScrubMesh(gl, heightmap, seed),
    props: props.mesh,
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
