// Prints terrain heights across the gorge and the strips' positions for a seed, so mission
// targets (fires, mail markers, formation turn points) can be placed on real ground.
import { createHeightmap } from '../game/src/world/terrain-heightmap.js';
import { canyonCenterX, CANYON } from '../game/src/world/canyon-path.js';
import { AIRFIELDS } from '../game/src/world/airfields.js';

const heightmap = createHeightmap(Number(process.argv[2] || 7), 'mesa');
console.log('water', heightmap.waterLevel, 'canyon', JSON.stringify(CANYON));
const offsets = [-500, -350, -250, -150, 0, 150, 250, 350, 500];
console.log('offsets from the gorge centre:', offsets.join(' '));
for (const z of [3200, 2400, 1600, 800, 0, -800, -1600, -2400, -3200]) {
  const cx = canyonCenterX(z);
  const row = offsets.map((dx) => Math.round(heightmap.heightAt(cx + dx, z)));
  console.log(`z ${z} centre x ${Math.round(cx)}: ${row.join(' ')}`);
}
for (const field of AIRFIELDS) console.log(field.id, Math.round(field.x), Math.round(field.z), field.heading, field.length, Math.round(field.elevation));
// Flattest spots beside the gorge (for mail markers): for each z and side, the offset from the
// gorge centre whose ground varies least within 45 m.
function roughness(x, z) {
  const c = heightmap.heightAt(x, z);
  let worst = 0;
  for (let a = 0; a < 8; a += 1) worst = Math.max(worst, Math.abs(heightmap.heightAt(x + Math.cos(a * 0.785) * 45, z + Math.sin(a * 0.785) * 45) - c));
  return worst;
}
const nearOnly = process.argv.includes('--low-steps');
const north = process.argv.includes('--north');
const zs = north ? [-2200, -2600, -3000, -3400, -3800] : nearOnly ? [2400, 2000, 1600, 1200, 800, 400] : [3000, 2800, 1400, 1200, -200, -400, -1800, -2000];
for (const z of zs) {
  for (const side of [-1, 1]) {
    let best = null;
    for (let off = nearOnly ? 200 : 300; off <= (nearOnly ? 520 : north ? 800 : 950); off += 20) {
      const x = canyonCenterX(z) + side * off;
      const r = roughness(x, z);
      if (!best || r < best.r) best = { off: side * off, r, h: heightmap.heightAt(x, z) };
    }
    console.log(`flat z ${z} side ${side}: offset ${best.off} roughness ${best.r.toFixed(1)} m height ${Math.round(best.h)}`);
  }
}
// A coarse grid around Vermilion Field (x 1200..4800, z 1000..5000), heights in metres.
console.log('around Vermilion, rows z, columns x 1200..4800 step 400');
for (let z = 1000; z <= 5000; z += 400) {
  const row = [];
  for (let x = 1200; x <= 4800; x += 400) row.push(String(Math.round(heightmap.heightAt(x, z))).padStart(4));
  console.log(`z ${String(z).padStart(5)}: ${row.join('')}`);
}
