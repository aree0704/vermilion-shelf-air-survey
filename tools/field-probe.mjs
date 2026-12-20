// Finds flat fields on the Goldmeadow Plains for the crop-dusting rows: for every field of the grid
// within a radius of a point, the height range along its two spray rows. Prints the flattest.
// Usage: node tools/field-probe.mjs [seed] [x] [z] [radius]
import { regionHeightmap } from '../game/src/world/regions.js';
import { FIELD, DUST_ROW, riverX } from '../game/src/world/grassland-shape.js';

const [seed, cx, cz, radius] = [7, 2600, 1400, 2200].map((d, i) => Number(process.argv[2 + i] || d));
const heightmap = regionHeightmap(seed, 'grassland');
const found = [];
for (let i = Math.floor((cx - radius) / FIELD.width); i <= Math.floor((cx + radius) / FIELD.width); i += 1) {
  for (let j = Math.floor((cz - radius) / FIELD.depth); j <= Math.floor((cz + radius) / FIELD.depth); j += 1) {
    const fx = (i + 0.5) * FIELD.width, fz = (j + 0.5) * FIELD.depth;
    if (Math.abs(fx - riverX(fz)) < 400) continue;
    let lo = Infinity, hi = -Infinity;
    for (const side of [-1, 1]) {
      for (let x = fx - DUST_ROW.length / 2 - 300; x <= fx + DUST_ROW.length / 2 + 300; x += 20) {
        const h = heightmap.heightAt(x, fz + (side * DUST_ROW.spacing) / 2);
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      }
    }
    found.push({ cx: fx, cz: fz, range: hi - lo, distance: Math.hypot(fx - cx, fz - cz) });
  }
}
found.sort((a, b) => a.range - b.range);
for (const f of found.slice(0, 15)) console.log(`field cx ${f.cx} cz ${f.cz}: rows vary ${f.range.toFixed(1)} m, ${Math.round(f.distance)} m from (${cx}, ${cz})`);
