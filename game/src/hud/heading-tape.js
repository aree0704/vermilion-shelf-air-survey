// The compass tape across the top: ticks every 5 degrees, cardinal letters, and a bug marking the
// bearing to the mission's next target so the pilot can turn onto it.
import { COLORS, FONT_VALUE, panel, text } from './hud-style.js';

export function drawHeadingTape(ctx, heading, targetBearing, cx, y, width) {
  const h = 40;
  panel(ctx, cx - width / 2, y, width, h, { radius: 6 });
  const degrees = (heading * 180) / Math.PI;
  const pxPerDeg = width / 110;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - width / 2 + 2, y, width - 4, h);
  ctx.clip();
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 1.5;
  const start = Math.floor((degrees - 60) / 5) * 5;
  for (let d = start; d <= degrees + 60; d += 5) {
    const x = cx + (d - degrees) * pxPerDeg;
    const major = ((d % 30) + 30) % 30 === 0;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h - (major ? 14 : 7));
    ctx.stroke();
    if (major) {
      const norm = ((d % 360) + 360) % 360;
      const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[norm] || String(norm / 10).padStart(2, '0');
      text(ctx, label, x, y + 20, label.length === 1 ? 19 : 15, label.length === 1 ? COLORS.accent : COLORS.text, 'center', FONT_VALUE);
    }
  }
  if (targetBearing !== null && targetBearing !== undefined) {
    let diff = ((targetBearing * 180) / Math.PI - degrees + 540) % 360 - 180;
    diff = Math.max(-54, Math.min(54, diff));
    const x = cx + diff * pxPerDeg;
    ctx.fillStyle = COLORS.good;
    ctx.beginPath();
    ctx.moveTo(x, y + h - 2);
    ctx.lineTo(x - 8, y + h - 14);
    ctx.lineTo(x + 8, y + h - 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.moveTo(cx, y + h + 2);
  ctx.lineTo(cx - 8, y + h + 12);
  ctx.lineTo(cx + 8, y + h + 12);
  ctx.closePath();
  ctx.fill();
}
