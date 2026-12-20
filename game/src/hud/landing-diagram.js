// The landing as a picture: the strip seen from above, its threshold bars and touchdown zone, the
// point where the wheels met it (with the rate), and the rollout track to where the aircraft
// stopped. Lets the debrief show what happened, not only list it.
import { COLORS, FONT_VALUE, text, roundRect } from './hud-style.js';

/** `record`: touchdown from ground-contact; `track`: [{ along, across }] runway-local samples. */
export function drawLandingDiagram(ctx, record, track, x, y, w, h) {
  const field = record.field;
  if (!field) return;
  const margin = 60;
  const total = field.length + margin * 2;
  const sx = w / total;
  const acrossScale = Math.min(h / (field.width * 2.2), 3.2);
  const cy = y + h / 2;
  const toX = (along) => x + (along + field.length / 2 + margin) * sx;
  const toY = (across) => cy + across * acrossScale;
  // Ground, strip, centre line, threshold bars.
  ctx.save();
  roundRect(ctx, x, y, w, h, 6);
  ctx.fillStyle = 'rgba(120, 90, 50, 0.55)';
  ctx.fill();
  ctx.fillStyle = { gravel: '#8f7a62', grass: '#5a8a3e' }[field.surface] || '#3a3a3e';
  ctx.fillRect(toX(-field.length / 2), toY(-field.width / 2), field.length * sx, field.width * acrossScale);
  ctx.fillStyle = 'rgba(90, 220, 120, 0.28)';
  ctx.fillRect(toX(-field.length / 2 + 60), toY(-field.width / 2), 260 * sx, field.width * acrossScale);
  ctx.strokeStyle = '#f2ede4';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(toX(-field.length / 2 + 20), cy);
  ctx.lineTo(toX(field.length / 2 - 20), cy);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const end of [-1, 1]) {
    const bx = toX(end * (field.length / 2 - 8));
    for (let k = -3; k <= 3; k += 1) ctx.fillRect(bx - 3, cy + k * field.width * acrossScale * 0.12 - 2, 6, 4);
  }
  // Rollout track.
  if (track && track.length > 1) {
    ctx.strokeStyle = COLORS.info;
    ctx.lineWidth = 3;
    ctx.beginPath();
    track.forEach((p, i) => (i === 0 ? ctx.moveTo(toX(p.along), toY(p.across)) : ctx.lineTo(toX(p.along), toY(p.across))));
    ctx.stroke();
    const last = track[track.length - 1];
    ctx.fillStyle = COLORS.info;
    ctx.fillRect(toX(last.along) - 5, toY(last.across) - 5, 10, 10);
    text(ctx, `STOP ${Math.round(last.along - record.along)} M`, toX(last.along), toY(last.across) + (last.across > 0 ? -12 : 26), 13, COLORS.info, 'center', FONT_VALUE);
  }
  // Touchdown point.
  const tdx = toX(record.along), tdy = toY(record.across);
  ctx.beginPath();
  ctx.arc(tdx, tdy, 7, 0, Math.PI * 2);
  ctx.fillStyle = record.fpm < 360 ? COLORS.good : record.fpm < 480 ? COLORS.warn : COLORS.bad;
  ctx.fill();
  ctx.strokeStyle = '#1b120b';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `TOUCHDOWN ${Math.round(record.fpm)} FPM`, tdx, y + 16, 13, COLORS.text, 'center', FONT_VALUE);
  text(ctx, 'APPROACH ▶', x + 8, y + h - 8, 12, COLORS.dim);
  text(ctx, 'TOUCHDOWN ZONE', toX(-field.length / 2 + 190), y + h - 8, 12, COLORS.good, 'center');
  ctx.restore();
}
