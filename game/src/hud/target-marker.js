// Marks the mission's next target in the 3D view: corner brackets and the distance when it is on
// screen, an arrow on the screen edge pointing to it when it is not.
import { COLORS, outlinedText } from './hud-style.js';

/** Project a world point with a view-projection matrix to pixels; null if behind the eye. */
export function projectToScreen(viewProj, point, width, height) {
  const m = viewProj;
  const x = m[0] * point[0] + m[4] * point[1] + m[8] * point[2] + m[12];
  const y = m[1] * point[0] + m[5] * point[1] + m[9] * point[2] + m[13];
  const w = m[3] * point[0] + m[7] * point[1] + m[11] * point[2] + m[15];
  if (w <= 0.1) return { behind: true, x: (x / Math.abs(w || 1)), y: (y / Math.abs(w || 1)) };
  return { behind: false, x: (x / w * 0.5 + 0.5) * width, y: (1 - (y / w * 0.5 + 0.5)) * height };
}

/** `project(point)` maps a world point to HUD design pixels ({ x, y, behind }). */
export function drawTargetMarker(ctx, project, target, eye, width, height, label) {
  if (!target || !project) return;
  const p = project(target);
  const distance = Math.hypot(target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]);
  const words = `${label || 'TARGET'} ${distance > 1000 ? (distance / 1000).toFixed(1) + ' KM' : Math.round(distance) + ' M'}`;
  const margin = 60;
  if (!p.behind && p.x > margin && p.x < width - margin && p.y > margin && p.y < height - margin) {
    const s = Math.max(14, Math.min(34, 9000 / Math.max(distance, 1)));
    ctx.strokeStyle = COLORS.good;
    ctx.lineWidth = 2.5;
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(p.x + dx * s, p.y + dy * (s - 8));
      ctx.lineTo(p.x + dx * s, p.y + dy * s);
      ctx.lineTo(p.x + dx * (s - 8), p.y + dy * s);
      ctx.stroke();
    }
    outlinedText(ctx, words, p.x, p.y - s - 8, 15, COLORS.good, 'center');
    return;
  }
  // Off screen: an arrow on the edge.
  let dx = p.x - width / 2, dy = p.y - height / 2;
  if (p.behind) { dx = -dx; dy = Math.abs(dy) + 1; }
  const angle = Math.atan2(dy, dx);
  const ex = width / 2 + Math.cos(angle) * (width / 2 - 90);
  const ey = height / 2 + Math.sin(angle) * (height / 2 - 120);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(angle);
  ctx.fillStyle = COLORS.good;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -12);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  outlinedText(ctx, words, ex, ey + 30, 14, COLORS.good, 'center');
}
