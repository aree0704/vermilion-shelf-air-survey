// The attitude indicator: a round sky-over-earth ball that pitches and rolls behind a fixed
// aircraft symbol, with pitch ladder, bank scale and pointer, and a slip ball beneath. Drawn the
// same way on the chase HUD and in the cockpit panel.
import { COLORS, FONT_VALUE, text } from './hud-style.js';
import { bankAngle, pitchAngle } from '../flight/aircraft-state.js';

export function drawAttitudeIndicator(ctx, plane, cx, cy, radius) {
  const bank = bankAngle(plane);
  const pitch = pitchAngle(plane);
  const pxPerDeg = radius / 30;
  ctx.save();
  // Bezel.
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
  ctx.fillStyle = '#20160f';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 160, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  // Ball: rotate by bank, shift by pitch.
  ctx.translate(cx, cy);
  ctx.rotate(-bank);
  const shift = pitch * (180 / Math.PI) * pxPerDeg;
  ctx.fillStyle = '#3f8ed6';
  ctx.fillRect(-radius * 2, -radius * 3 + shift, radius * 4, radius * 3);
  ctx.fillStyle = '#9b5b31';
  ctx.fillRect(-radius * 2, shift, radius * 4, radius * 3);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-radius * 2, shift);
  ctx.lineTo(radius * 2, shift);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  for (let deg = -30; deg <= 30; deg += 5) {
    if (deg === 0) continue;
    const y = shift - deg * pxPerDeg;
    const half = deg % 10 === 0 ? radius * 0.32 : radius * 0.16;
    ctx.beginPath();
    ctx.moveTo(-half, y);
    ctx.lineTo(half, y);
    ctx.stroke();
    if (deg % 10 === 0) text(ctx, String(Math.abs(deg)), half + 4, y + 4, Math.max(9, radius * 0.13), '#ffffff', 'left', FONT_VALUE);
  }
  ctx.restore();
  // Bank scale (fixed) and pointer (rolls).
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  for (const deg of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
    const a = (deg * Math.PI) / 180 - Math.PI / 2;
    const inner = radius - (deg % 30 === 0 ? 12 : 7);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }
  ctx.rotate(-bank);
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.moveTo(0, -radius + 13);
  ctx.lineTo(-7, -radius + 25);
  ctx.lineTo(7, -radius + 25);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Fixed aircraft symbol.
  ctx.save();
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.55, cy);
  ctx.lineTo(cx - radius * 0.18, cy);
  ctx.lineTo(cx - radius * 0.08, cy + radius * 0.1);
  ctx.moveTo(cx + radius * 0.55, cy);
  ctx.lineTo(cx + radius * 0.18, cy);
  ctx.lineTo(cx + radius * 0.08, cy + radius * 0.1);
  ctx.stroke();
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Slip ball.
  const slip = Math.max(-1, Math.min(1, plane.sideslip * 6));
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(cx - radius * 0.5, cy + radius + 12, radius, 12);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + slip * radius * 0.42, cy + radius + 18, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
