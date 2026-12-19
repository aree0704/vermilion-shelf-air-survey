// Marks the mission's next target in the 3D view: corner brackets and the distance when it is on
// screen, an arrow on the screen edge pointing to it when it is not. The marker is drawn after the
// fixed HUD and is kept clear of it: labels pick a free side, and a target hidden behind a panel
// gets an arrow just outside that panel instead of vanishing.
import { COLORS, outlinedText, font } from './hud-style.js';

/** Project a world point with a view-projection matrix to pixels; null if behind the eye. */
export function projectToScreen(viewProj, point, width, height) {
  const m = viewProj;
  const x = m[0] * point[0] + m[4] * point[1] + m[8] * point[2] + m[12];
  const y = m[1] * point[0] + m[5] * point[1] + m[9] * point[2] + m[13];
  const w = m[3] * point[0] + m[7] * point[1] + m[11] * point[2] + m[15];
  if (w <= 0.1) return { behind: true, x: (x / Math.abs(w || 1)), y: (y / Math.abs(w || 1)) };
  return { behind: false, x: (x / w * 0.5 + 0.5) * width, y: (1 - (y / w * 0.5 + 0.5)) * height };
}

function overlaps(a, b) {
  return a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
}

function clear(rect, blocked, width, height) {
  if (rect[0] < 4 || rect[1] < 4 || rect[0] + rect[2] > width - 4 || rect[1] + rect[3] > height - 4) return false;
  return !blocked.some((b) => overlaps(rect, b));
}

/** Walk a point toward the screen centre until a box of size w x h around it is clear. */
function slideClear(x, y, w, h, blocked, width, height) {
  const cx = width / 2, cy = height / 2 + 40;
  for (let t = 0; t <= 1; t += 0.04) {
    const px = x + (cx - x) * t, py = y + (cy - y) * t;
    if (clear([px - w / 2, py - h / 2, w, h], blocked, width, height)) return [px, py];
  }
  return [cx, cy];
}

function arrow(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = COLORS.good;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -12);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

/**
 * `project(point)` maps a world point to HUD design pixels ({ x, y, behind }). `blocked` lists the
 * fixed HUD rectangles [x, y, w, h] the marker must stay clear of.
 */
export function drawTargetMarker(ctx, project, target, eye, width, height, label, blocked) {
  if (!target || !project) return;
  const rects = blocked || [];
  const p = project(target);
  const distance = Math.hypot(target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]);
  const words = `${label || 'TARGET'} ${distance > 1000 ? (distance / 1000).toFixed(1) + ' KM' : Math.round(distance) + ' M'}`;
  ctx.font = font(15);
  const lw = ctx.measureText(words).width + 8, lh = 20;
  const s = Math.max(14, Math.min(34, 9000 / Math.max(distance, 1)));
  const box = [p.x - s, p.y - s, s * 2, s * 2];
  if (!p.behind && clear(box, rects, width, height)) {
    ctx.strokeStyle = COLORS.good;
    ctx.lineWidth = 2.5;
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(p.x + dx * s, p.y + dy * (s - 8));
      ctx.lineTo(p.x + dx * s, p.y + dy * s);
      ctx.lineTo(p.x + dx * (s - 8), p.y + dy * s);
      ctx.stroke();
    }
    // Label on the first free side: above, below, right, left.
    const slots = [
      [p.x, p.y - s - 8, [p.x - lw / 2, p.y - s - 8 - lh + 4, lw, lh], 'center'],
      [p.x, p.y + s + 20, [p.x - lw / 2, p.y + s + 4, lw, lh], 'center'],
      [p.x + s + 8, p.y + 6, [p.x + s + 4, p.y - lh / 2, lw, lh], 'left'],
      [p.x - s - 8, p.y + 6, [p.x - s - 4 - lw, p.y - lh / 2, lw, lh], 'right'],
    ];
    const slot = slots.find((sl) => clear(sl[2], rects, width, height)) || slots[0];
    outlinedText(ctx, words, slot[0], slot[1], 15, COLORS.good, slot[3]);
    return;
  }
  // Off screen or behind a panel: an arrow pointing to it, kept on a clear spot.
  let dx = p.x - width / 2, dy = p.y - height / 2;
  if (p.behind) { dx = -dx; dy = Math.abs(dy) + 1; }
  const angle = Math.atan2(dy, dx);
  const onScreen = !p.behind && p.x > 0 && p.x < width && p.y > 0 && p.y < height;
  let ex = onScreen ? p.x : width / 2 + Math.cos(angle) * (width / 2 - 90);
  let ey = onScreen ? p.y : height / 2 + Math.sin(angle) * (height / 2 - 120);
  const boxW = Math.max(lw, 44), boxH = 62;
  [ex, ey] = slideClear(ex, ey + 14, boxW, boxH, rects, width, height);
  ey -= 14;
  const pointAngle = onScreen ? Math.atan2(p.y - ey, p.x - ex) : angle;
  arrow(ctx, ex, ey, pointAngle);
  outlinedText(ctx, words, ex, ey + 32, 14, COLORS.good, 'center');
}
