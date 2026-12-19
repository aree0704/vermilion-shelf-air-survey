// Plants of the dry flats: grey-green sagebrush mounds everywhere on the rim, and branching
// columnar cacti standing alone.
import { addTriangle, addCylinder, addCone } from '../render/mesh-builder.js';
import { addBlob, vary } from './prop-shapes.js';

const SAGE = [0.58, 0.62, 0.44];
const SAGE_TOP = [0.7, 0.72, 0.52];
const CACTUS = [0.3, 0.5, 0.26];

export function addSagebrush(data, x, y, z, size, random) {
  addBlob(data, addTriangle, x, y + size * 0.2, z, size * 0.6, size * 0.35, size * 0.6, 4, vary(SAGE, random), random, vary(SAGE_TOP, random));
}

export function addCactus(data, x, y, z, height, random) {
  const r = height * 0.07;
  const color = vary(CACTUS, random, 0.06);
  addCylinder(data, [x, 0, z], r, y - 0.3, y + height, 5, color);
  addCone(data, [x, 0, z], r, y + height, y + height + r * 1.2, 5, color);
  // One or two arms: out sideways, then up.
  const arms = 1 + Math.floor(random() * 2);
  for (let i = 0; i < arms; i += 1) {
    const a = random() * Math.PI * 2;
    const dx = Math.cos(a), dz = Math.sin(a);
    const h0 = y + height * (0.35 + random() * 0.25);
    const ax = x + dx * height * 0.22, az = z + dz * height * 0.22;
    addCylinder(data, [x + dx * height * 0.11, 0, z + dz * height * 0.11], r * 0.75, h0 - r * 0.6, h0 + r * 0.6, 4, color);
    addCylinder(data, [ax, 0, az], r * 0.75, h0 - r * 0.6, h0 + height * 0.35, 4, color);
  }
}
