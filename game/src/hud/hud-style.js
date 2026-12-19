// The look of every 2D overlay: one warm palette and one pair of typefaces, plus the drawing
// helpers every HUD part shares (panels, labels, big values, bars, lamps, key caps).

export const COLORS = {
  panel: 'rgba(26, 16, 10, 0.74)',
  panelSolid: '#1d130c',
  edge: 'rgba(255, 200, 140, 0.35)',
  text: '#f7ead4',
  dim: '#c7b296',
  accent: '#ff8a2a',
  good: '#7cf08f',
  warn: '#ffc23a',
  bad: '#ff4d3a',
  info: '#8fe0f0',
  sky: '#3d8fd0',
  ground: '#9a5a32',
};

export const TONE_COLOR = { good: COLORS.good, warn: COLORS.warn, bad: COLORS.bad, info: COLORS.info };

export const FONT_LABEL = '"DejaVu Sans Condensed", "Arial Narrow", "Helvetica Neue", sans-serif';
export const FONT_VALUE = '"DejaVu Sans Mono", "Menlo", "Consolas", monospace';

export function font(size, family, weight) {
  return `${weight || 'bold'} ${Math.round(size)}px ${family || FONT_LABEL}`;
}

export function panel(ctx, x, y, w, h, options) {
  const o = options || {};
  ctx.save();
  ctx.fillStyle = o.fill || COLORS.panel;
  roundRect(ctx, x, y, w, h, o.radius === undefined ? 8 : o.radius);
  ctx.fill();
  if (o.edge !== false) {
    ctx.strokeStyle = o.edgeColor || COLORS.edge;
    ctx.lineWidth = o.edgeWidth || 1.5;
    ctx.stroke();
  }
  if (o.accent) {
    ctx.fillStyle = o.accent;
    ctx.fillRect(x, y + 6, 4, h - 12);
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function text(ctx, value, x, y, size, color, align, family, weight) {
  ctx.font = font(size, family, weight);
  ctx.fillStyle = color || COLORS.text;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

/** Text with a dark outline so it reads over bright sky or sand. */
export function outlinedText(ctx, value, x, y, size, color, align, family) {
  ctx.font = font(size, family);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size * 0.16);
  ctx.strokeStyle = 'rgba(20, 10, 5, 0.85)';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color || COLORS.text;
  ctx.fillText(value, x, y);
}

/** Horizontal bar with a label on the left and a value on the right. */
export function bar(ctx, x, y, w, h, fraction, color, label, value) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * w, h);
  ctx.strokeStyle = 'rgba(255, 230, 200, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (label) text(ctx, label, x, y - 5, 13, COLORS.dim);
  if (value) text(ctx, value, x + w, y - 5, 14, COLORS.text, 'right', FONT_VALUE);
}

/** A status lamp: a lit rounded box with a word in it. */
export function lamp(ctx, x, y, w, h, word, on, color) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 4);
  ctx.fillStyle = on ? color : 'rgba(60, 45, 35, 0.8)';
  ctx.fill();
  if (on) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fill();
  }
  ctx.restore();
  text(ctx, word, x + w / 2, y + h / 2 + 5, 14, on ? '#1b120b' : '#8a7560', 'center');
}

/** A keyboard key cap with its action word beside it; returns the width used. */
export function keyCap(ctx, x, y, key, action) {
  ctx.font = font(13, FONT_VALUE);
  const kw = Math.max(22, ctx.measureText(key).width + 12);
  ctx.save();
  roundRect(ctx, x, y, kw, 22, 4);
  ctx.fillStyle = '#f2e3c8';
  ctx.fill();
  ctx.fillStyle = '#b09878';
  ctx.fillRect(x + 2, y + 19, kw - 4, 3);
  ctx.restore();
  text(ctx, key, x + kw / 2, y + 16, 13, '#22160c', 'center', FONT_VALUE);
  ctx.font = font(13);
  const aw = ctx.measureText(action).width;
  text(ctx, action, x + kw + 5, y + 16, 13, COLORS.text);
  return kw + aw + 16;
}

export function formatThousands(value) {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  return sign + String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
