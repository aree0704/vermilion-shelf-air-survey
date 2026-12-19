// Approach deviation on the attitude indicator, as on a glass panel: a glideslope diamond on a
// vertical dot scale to its right (above or below the 3.5 degree path) and a localizer diamond on a
// horizontal scale beneath it (left or right of the centre line). Shown only on an approach.
import { COLORS } from './hud-style.js';
import { approachGuide } from '../flight/autopilot.js';
import { GLIDE_PATH } from '../world/papi-lights.js';

const DOT_GLIDE = 0.35 * (Math.PI / 180);
const DOT_LOC = 1.2 * (Math.PI / 180);

function diamond(ctx, x, y, size, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size, y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#1b120b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** Deviation in dots (positive = aircraft above / right of the path), or null off the approach. */
export function approachDeviation(field, plane) {
  const guide = approachGuide(field, plane.position[0], plane.position[2]);
  const toAim = guide.distance + 1;
  if (toAim < 30 || toAim > 7000 || Math.abs(guide.local.across) > toAim * 0.4) return null;
  const angle = Math.atan2(plane.position[1] - (guide.height - Math.max(0, guide.distance) * Math.tan(GLIDE_PATH)), toAim);
  const glide = (angle - GLIDE_PATH) / DOT_GLIDE;
  const loc = Math.atan2(guide.local.across, toAim + field.length) / DOT_LOC;
  return { glide: Math.max(-2.5, Math.min(2.5, glide)), loc: Math.max(-2.5, Math.min(2.5, loc)) };
}

/** `locY` places the localizer scale (default: under the ball). */
export function drawGlideslopeIndicator(ctx, field, plane, cx, cy, radius, locY) {
  if (!field || plane.onGround) return;
  const dev = approachDeviation(field, plane);
  if (!dev) return;
  const gx = cx + radius + 18;
  const ly = locY === undefined ? cy + radius + 39 : locY;
  const span = radius * 0.8;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 8, 0.7)';
  ctx.fillRect(gx - 9, cy - span - 10, 18, span * 2 + 20);
  ctx.fillRect(cx - span - 10, ly - 9, span * 2 + 20, 18);
  ctx.fillStyle = '#f2ede4';
  for (let d = -2; d <= 2; d += 1) {
    ctx.beginPath();
    ctx.arc(gx, cy + (d * span) / 2, d === 0 ? 0 : 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + (d * span) / 2, ly, d === 0 ? 0 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(gx - 8, cy - 1, 16, 2);
  ctx.fillRect(cx - 1, ly - 8, 2, 16);
  // Aircraft high: the diamond sits low (fly down to it), as on a real indicator.
  const color = Math.abs(dev.glide) < 0.6 && Math.abs(dev.loc) < 0.6 ? COLORS.good : '#ff5ad0';
  diamond(ctx, gx, cy + (dev.glide * span) / 2, 7, color);
  diamond(ctx, cx - (dev.loc * span) / 2, ly, 7, color);
  ctx.restore();
}
