// Hoodoos: stacked rock pillars in banded colours with a pale cap stone, scattered over the
// terraces and along the gorge rim. They give the eye scale and speed close to the ground.
import { addCylinder, addBox, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { createRandom } from '../core/random.js';
import { canyonCenterX, CANYON } from './canyon-path.js';
import { runwayUnder } from '../flight/ground-contact.js';

const BANDS = [[0.7, 0.32, 0.18], [0.82, 0.52, 0.3], [0.6, 0.26, 0.17], [0.88, 0.68, 0.46]];

export function addSpire(data, x, y, z, height, radius, random) {
  let level = y - 4;
  let r = radius;
  let band = Math.floor(random() * BANDS.length);
  while (level < y + height) {
    const step = 5 + random() * 7;
    addCylinder(data, [x + (random() - 0.5) * 1.2, 0, z + (random() - 0.5) * 1.2], r, level, level + step, 6, BANDS[band % BANDS.length]);
    level += step;
    band += 1;
    r *= 0.86 + random() * 0.1;
  }
  addBox(data, [x, level + 1.2, z], [r * 2.6, 2.4, r * 2.4], [0.9, 0.78, 0.6]);
}

/** Scatter spires from the seed; returns the list too, so missions can thread between them. */
export function buildSpireMesh(gl, heightmap, seed) {
  const random = createRandom(seed * 7 + 3);
  const data = createMeshData();
  const spires = [];
  let tries = 0;
  while (spires.length < 140 && tries < 3000) {
    tries += 1;
    const x = (random() - 0.5) * 9000;
    const z = (random() - 0.5) * 9000;
    const across = Math.abs(x - canyonCenterX(z));
    if (across < CANYON.floorHalfWidth + 30) continue;
    if (runwayUnder(x, z) || nearRunway(x, z)) continue;
    const y = heightmap.heightAt(x, z);
    if (y < heightmap.waterLevel + 4) continue;
    const height = 22 + random() * 55;
    const radius = 5 + random() * 6;
    addSpire(data, x, y, z, height, radius, random);
    spires.push({ x, z, y, height, radius });
  }
  return { mesh: uploadMesh(gl, data), spires };
}

function nearRunway(x, z) {
  for (let dx = -300; dx <= 300; dx += 150) for (let dz = -300; dz <= 300; dz += 150) if (runwayUnder(x + dx, z + dz)) return true;
  return false;
}
