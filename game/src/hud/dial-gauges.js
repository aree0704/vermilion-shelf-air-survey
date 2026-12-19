// Round panel gauges in the classic style: black face, white ticks and numerals, a needle, a
// coloured arc where the instrument has one (airspeed bands, rpm red line), and a label.
import { COLORS, FONT_VALUE, text } from './hud-style.js';

/**
 * Draw a gauge. `spec`: { min, max, value, startAngle, sweep, majors, minors, label, unit,
 * arcs: [{ from, to, color }], numbers: fn(value) -> string, readout }.
 */
export function drawDial(ctx, cx, cy, r, spec) {
  ctx.save();
  // Bezel and face.
  const bezel = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.2, cx, cy, r * 1.12);
  bezel.addColorStop(0, '#5a5048');
  bezel.addColorStop(1, '#16110d');
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.1, 0, Math.PI * 2);
  ctx.fillStyle = bezel;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0e0d0c';
  ctx.fill();
  const start = spec.startAngle === undefined ? Math.PI * 0.75 : spec.startAngle;
  const sweep = spec.sweep === undefined ? Math.PI * 1.5 : spec.sweep;
  const angleOf = (v) => start + ((v - spec.min) / (spec.max - spec.min)) * sweep;
  for (const arc of spec.arcs || []) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.86, angleOf(arc.from), angleOf(arc.to));
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = r * 0.09;
    ctx.stroke();
  }
  ctx.strokeStyle = '#f2ede4';
  const majors = spec.majors || 10;
  for (let i = 0; i <= majors; i += 1) {
    const v = spec.min + ((spec.max - spec.min) * i) / majors;
    const a = angleOf(v);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
    ctx.lineTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95);
    ctx.stroke();
    if (spec.numbers && (sweep < Math.PI * 1.99 || i < majors)) {
      text(ctx, spec.numbers(v), cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6 + r * 0.08, r * 0.2, '#f2ede4', 'center', FONT_VALUE);
    }
    if (spec.minors && i < majors) {
      for (let k = 1; k < spec.minors; k += 1) {
        const am = angleOf(v + ((spec.max - spec.min) / majors) * (k / spec.minors));
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(am) * r * 0.86, cy + Math.sin(am) * r * 0.86);
        ctx.lineTo(cx + Math.cos(am) * r * 0.95, cy + Math.sin(am) * r * 0.95);
        ctx.stroke();
      }
    }
  }
  if (spec.label) text(ctx, spec.label, cx, cy - r * 0.28, r * 0.17, COLORS.dim, 'center');
  if (spec.readout) text(ctx, spec.readout, cx, cy + r * 0.5, r * 0.2, COLORS.accent, 'center', FONT_VALUE);
  const needles = spec.needles || [{ value: spec.value, length: 0.82, width: 3.5 }];
  for (const needle of needles) {
    const v = Math.max(spec.min, Math.min(spec.max, needle.value));
    const a = spec.wrap ? start + ((needle.value - spec.min) / (spec.max - spec.min)) * sweep : angleOf(v);
    ctx.strokeStyle = needle.color || '#ffffff';
    ctx.lineWidth = needle.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(a) * r * 0.12, cy - Math.sin(a) * r * 0.12);
    ctx.lineTo(cx + Math.cos(a) * r * needle.length, cy + Math.sin(a) * r * needle.length);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.07, 0, Math.PI * 2);
  ctx.fillStyle = '#2a2622';
  ctx.fill();
  // Glass glint.
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 1.05, Math.PI * 1.55);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = r * 0.12;
  ctx.stroke();
  ctx.restore();
}

/** Heading indicator: a compass card that turns under a fixed lubber line. */
export function drawHeadingDial(ctx, cx, cy, r, headingRadians, bugRadians) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.1, 0, Math.PI * 2);
  ctx.fillStyle = '#211b16';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0e0d0c';
  ctx.fill();
  ctx.translate(cx, cy);
  ctx.rotate(-headingRadians);
  ctx.strokeStyle = '#f2ede4';
  for (let d = 0; d < 360; d += 10) {
    const a = (d * Math.PI) / 180 - Math.PI / 2;
    const major = d % 30 === 0;
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * (major ? 0.78 : 0.86), Math.sin(a) * r * (major ? 0.78 : 0.86));
    ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
    ctx.stroke();
    if (major) {
      const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[d] || String(d / 10);
      ctx.save();
      ctx.translate(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
      ctx.rotate(a + Math.PI / 2);
      text(ctx, label, 0, r * 0.07, r * 0.2, label.length === 1 && isNaN(Number(label)) ? COLORS.accent : '#f2ede4', 'center', FONT_VALUE);
      ctx.restore();
    }
  }
  if (bugRadians !== null && bugRadians !== undefined) {
    const a = bugRadians - Math.PI / 2;
    ctx.fillStyle = COLORS.good;
    ctx.fillRect(Math.cos(a) * r * 0.9 - 5, Math.sin(a) * r * 0.9 - 5, 10, 10);
  }
  ctx.restore();
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.95);
  ctx.lineTo(cx, cy - r * 0.62);
  ctx.stroke();
  ctx.fillStyle = COLORS.accent;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.25);
  ctx.lineTo(cx - r * 0.2, cy + r * 0.25);
  ctx.lineTo(cx + r * 0.2, cy + r * 0.25);
  ctx.closePath();
  ctx.fill();
}
