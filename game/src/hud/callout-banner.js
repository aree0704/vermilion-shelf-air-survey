// Callouts and the event ticker. The most urgent status callout shows large under the compass
// (STALL WARNING, LOW FUEL, ON GLIDESLOPE...); the rest stack smaller beneath it; recent events
// (GATE 3 CLEARED +92, GEAR DOWN) scroll in a ticker above the key strip and fade.
import { COLORS, TONE_COLOR, outlinedText, panel, roundRect, font } from './hud-style.js';

export function drawCallouts(ctx, callouts, cx, y) {
  const shown = callouts.slice(0, 3);
  shown.forEach((callout, index) => {
    const size = index === 0 ? 30 : 20;
    ctx.font = font(size);
    const w = ctx.measureText(callout.text).width + 34;
    const h = size + 16;
    const top = y + (index === 0 ? 0 : 50 + (index - 1) * 36);
    const color = TONE_COLOR[callout.tone] || COLORS.text;
    ctx.save();
    roundRect(ctx, cx - w / 2, top, w, h, 6);
    ctx.fillStyle = 'rgba(26, 16, 10, 0.72)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    outlinedText(ctx, callout.text, cx, top + h / 2 + size * 0.36, size, color, 'center');
  });
}

export function drawTicker(ctx, messages, now, cx, bottom) {
  const recent = messages.filter((m) => now - m.time < 6).slice(-3);
  recent.forEach((m, index) => {
    const age = now - m.time;
    const alpha = Math.max(0, Math.min(1, (6 - age) / 1.5));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = font(18);
    const w = ctx.measureText(m.text).width + 26;
    const y = bottom - (recent.length - index) * 32;
    panel(ctx, cx - w / 2, y, w, 27, { radius: 5, edge: false });
    outlinedText(ctx, m.text, cx, y + 20, 18, TONE_COLOR[m.tone] || COLORS.text, 'center');
    ctx.restore();
  });
}
