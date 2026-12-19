// Juniper and cottonwood scrub: dark rounded cones on the terrace tops and a green line of trees
// along the river banks, placed from the seed on flat ground only.
import { addCone, addCylinder } from '../render/mesh-builder.js';
import { createRandom } from '../core/random.js';
import { canyonCenterX } from './canyon-path.js';
import { runwayUnder } from '../flight/ground-contact.js';

function addJuniper(data, x, y, z, size, random) {
  const green = [0.24 + random() * 0.08, 0.34 + random() * 0.08, 0.18];
  addCylinder(data, [x, 0, z], size * 0.12, y - 0.5, y + size * 0.4, 4, [0.35, 0.24, 0.16]);
  addCone(data, [x, 0, z], size * 0.55, y + size * 0.3, y + size * 1.5, 5, green);
}

/** Scatter junipers; `dataAt(x, z)` gives the mesh data (the prop chunk) a tree at (x, z) goes in. */
export function buildScrubMesh(heightmap, seed, dataAt) {
  const random = createRandom(seed * 13 + 5);
  let placed = 0;
  for (let tries = 0; tries < 30000 && placed < 2800; tries += 1) {
    const riverside = random() < 0.15;
    let x, z;
    if (riverside) {
      z = (random() - 0.5) * 9600;
      x = canyonCenterX(z) + (random() < 0.5 ? -1 : 1) * (80 + random() * 120);
    } else {
      x = (random() - 0.5) * 9600;
      z = (random() - 0.5) * 9600;
    }
    if (runwayUnder(x, z)) continue;
    const y = heightmap.heightAt(x, z);
    if (y < heightmap.waterLevel + 2) continue;
    const e = 6;
    const slope = Math.abs(heightmap.heightAt(x + e, z) - heightmap.heightAt(x - e, z)) + Math.abs(heightmap.heightAt(x, z + e) - heightmap.heightAt(x, z - e));
    if (slope > 3) continue;
    const clump = riverside ? 3 : 1 + Math.floor(random() * 3);
    for (let c = 0; c < clump; c += 1) {
      const cx = x + (random() - 0.5) * 18, cz = z + (random() - 0.5) * 18;
      addJuniper(dataAt(cx, cz), cx, heightmap.heightAt(cx, cz), cz, (riverside ? 7 : 4) + random() * 4, random);
      placed += 1;
    }
  }
  return placed;
}
