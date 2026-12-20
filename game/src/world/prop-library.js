// The base meshes of every scattered prop kind, built once at unit size at the origin and drawn as
// instances. `height` is the kind's height at scale 1 (for chunk bounds); `thin: false` keeps
// every copy at any distance (buildings, turbines, boats), small plants thin out far away.
import { createMeshData } from '../render/mesh-builder.js';
import { uploadBaseMesh } from '../render/instanced-mesh.js';
import { createRandom } from '../core/random.js';
import { addCottonwood, addShrub } from './riverside-trees.js';
import { addSagebrush, addCactus } from './desert-plants.js';
import { addBoulder } from './boulders.js';
import { addJuniper } from './scrub-trees.js';

/** Builders per kind: (data, random) => void, drawing one copy at the origin at scale 1. */
export const PROP_BUILDERS = {
  cottonwood: { height: 1.2, build: (d, r) => addCottonwood(d, 0, 0, 0, 1, r) },
  shrub: { height: 0.8, build: (d, r) => addShrub(d, 0, 0, 0, 1, r) },
  sagebrush: { height: 0.6, build: (d, r) => addSagebrush(d, 0, 0, 0, 1, r) },
  cactus: { height: 1.4, build: (d, r) => addCactus(d, 0, 0, 0, 1, r) },
  boulder: { height: 0.8, build: (d, r) => addBoulder(d, 0, 0, 0, 1, r) },
  juniper: { height: 1.6, build: (d, r) => addJuniper(d, 0, 0, 0, 1, r) },
};

/** Upload the base meshes for the listed kinds (or all), from a fixed seed. */
export function buildPropKinds(gl, ids, extra = {}) {
  const builders = { ...PROP_BUILDERS, ...extra };
  const kinds = {};
  for (const id of ids || Object.keys(builders)) {
    const spec = builders[id];
    const data = createMeshData();
    spec.build(data, createRandom(id.length * 977 + id.charCodeAt(0)));
    kinds[id] = { mesh: uploadBaseMesh(gl, data), thin: spec.thin !== false, height: spec.height, reach: spec.reach };
  }
  return kinds;
}
