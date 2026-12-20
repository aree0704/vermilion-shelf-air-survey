// The chart, top right: a small shaded map of the shelf (built once from the heightmap), the
// gorge, every strip and camp, the mission's gates or target, and the aircraft as an arrow.
import { COLORS, panel, text } from './hud-style.js';
import { AIRFIELDS, runwayWorld } from '../world/airfields.js';
import { CAMPS } from '../world/camps.js';
import { TERRAIN_SIZE } from '../world/terrain-heightmap.js';

const MAP_PIXELS = 128;

/** Pre-render the terrain into a small canvas: elevation tint with hill shading. */
export function buildMinimapImage(heightmap) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = MAP_PIXELS;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(MAP_PIXELS, MAP_PIXELS);
  const half = TERRAIN_SIZE / 2;
  const step = TERRAIN_SIZE / MAP_PIXELS;
  for (let j = 0; j < MAP_PIXELS; j += 1) {
    for (let i = 0; i < MAP_PIXELS; i += 1) {
      const x = -half + (i + 0.5) * step, z = -half + (j + 0.5) * step;
      const h = heightmap.heightAt(x, z);
      const shade = Math.max(0.55, Math.min(1.3, 1 + (heightmap.heightAt(x - step, z - step) - h) * 0.012));
      let r, g, b;
      const above = h - heightmap.waterLevel;
      if (above <= 1) [r, g, b] = heightmap.look === 'coast' ? [50, 120, 170] : [70, 150, 150];
      else if (heightmap.look === 'coast') {
        // Beach, then green hills turning to heath with height.
        const t = Math.min(1, above / 160);
        [r, g, b] = above < 4 ? [230, 214, 170] : [90 + t * 50, 150 - t * 20, 70 + t * 10];
      } else if (heightmap.look === 'grass') {
        // Farmland: a patchwork of green and gold.
        const gold = ((Math.floor(x / 300) * 7 + Math.floor(z / 200) * 3) & 3) === 0;
        [r, g, b] = gold ? [200, 176, 90] : [110 + above * 0.2, 160, 80];
      } else {
        const t = Math.min(1, (h - 40) / 600);
        r = 150 + t * 80; g = 80 + t * 90; b = 50 + t * 70;
      }
      const o = (j * MAP_PIXELS + i) * 4;
      image.data[o] = Math.min(255, r * shade);
      image.data[o + 1] = Math.min(255, g * shade);
      image.data[o + 2] = Math.min(255, b * shade);
      image.data[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function drawMinimap(ctx, image, plane, hud, rings, x, y, size) {
  panel(ctx, x - 6, y - 6, size + 12, size + 34);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(image, x, y, size, size);
  const toMap = (wx, wz) => [x + (wx / TERRAIN_SIZE + 0.5) * size, y + (wz / TERRAIN_SIZE + 0.5) * size];
  ctx.lineWidth = 3;
  for (const field of AIRFIELDS) {
    const [ax, az] = runwayWorld(field, -field.length / 2, 0);
    const [bx, bz] = runwayWorld(field, field.length / 2, 0);
    const a = toMap(ax, az), b = toMap(bx, bz);
    ctx.strokeStyle = hud && hud.approachField === field ? COLORS.good : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  for (const camp of CAMPS) {
    const [cx, cz] = toMap(camp.x, camp.z);
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cz, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (rings) {
    rings.forEach((ring, index) => {
      const [rx, rz] = toMap(ring.x, ring.z);
      ctx.fillStyle = ring.result === 'pass' ? COLORS.good : ring.result === 'miss' ? COLORS.bad : index === rings.findIndex((r) => !r.result) ? COLORS.accent : '#ffe0c0';
      ctx.beginPath();
      ctx.arc(rx, rz, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  if (hud && hud.target) {
    const [tx, tz] = toMap(hud.target[0], hud.target[2]);
    ctx.strokeStyle = COLORS.good;
    ctx.lineWidth = 2;
    ctx.strokeRect(tx - 5, tz - 5, 10, 10);
  }
  const [px, pz] = toMap(plane.position[0], plane.position[2]);
  const heading = Math.atan2(plane.forward[0], -plane.forward[2]);
  ctx.translate(px, pz);
  ctx.rotate(heading);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 6);
  ctx.lineTo(0, 3);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // The region's name, shrunk if needed to stay clear of the north mark.
  const label = image.label || 'VERMILION GORGE';
  let labelSize = 14;
  ctx.font = `bold ${labelSize}px sans-serif`;
  while (labelSize > 10 && ctx.measureText(label).width > size - 30) {
    labelSize -= 1;
    ctx.font = `bold ${labelSize}px sans-serif`;
  }
  text(ctx, label, x, y + size + 20, labelSize, COLORS.dim);
  text(ctx, 'N↑', x + size, y + size + 20, 14, COLORS.accent, 'right');
}
