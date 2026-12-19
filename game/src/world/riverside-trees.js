// Trees and bushes of the river strip: tall cottonwoods with a pale trunk and two or three bright
// green crown blobs, and low dark tamarisk shrubs between them.
import { addTriangle, addCylinder } from '../render/mesh-builder.js';
import { addBlob, vary } from './prop-shapes.js';

const LEAF = [0.36, 0.62, 0.2];
const LEAF_TOP = [0.5, 0.74, 0.26];
const TRUNK = [0.62, 0.55, 0.44];
const SHRUB = [0.3, 0.46, 0.2];

export function addCottonwood(data, x, y, z, size, random) {
  addCylinder(data, [x, 0, z], size * 0.07, y - 0.5, y + size * 0.55, 3, TRUNK);
  const leaf = vary(LEAF, random), top = vary(LEAF_TOP, random);
  const crowns = 1 + Math.floor(random() * 2);
  addBlob(data, addTriangle, x, y + size * 0.72, z, size * 0.42, size * 0.36, size * 0.42, 5, leaf, random, top);
  for (let i = 0; i < crowns; i += 1) {
    const a = random() * Math.PI * 2;
    addBlob(data, addTriangle, x + Math.cos(a) * size * 0.25, y + size * (0.55 + random() * 0.3), z + Math.sin(a) * size * 0.25,
      size * 0.3, size * 0.26, size * 0.3, 5, leaf, random, top);
  }
}

export function addShrub(data, x, y, z, size, random) {
  addBlob(data, addTriangle, x, y + size * 0.3, z, size * 0.6, size * 0.45, size * 0.6, 5, vary(SHRUB, random, 0.12), random);
}
