// The radio line: the latest call from the mission's named speaker, one line on a dark strip with
// a little transmitter icon, the speaker's name in the accent colour and the words in quotes. It
// shows for a few seconds after each call and fades, and sits in the clear band under the callout
// banner so it never covers an instrument.
import { COLORS, TONE_COLOR as TONE_EDGE, panel } from './hud-style.js';

export const RADIO_SECONDS = 10;
export const RADIO_HEIGHT = 30;

function drawTransmitter(ctx, x, y, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const r of [7, 11]) {
    ctx.beginPath();
    ctx.arc(x, y, r, -0.7, 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI - 0.7, Math.PI + 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

/** Is there a call on air at `elapsed`? */
export function radioOnAir(radio, elapsed) {
  return !!radio && elapsed - radio.time >= 0 && elapsed - radio.time < RADIO_SECONDS;
}

/**
 * Draw the call centred on `cx` with its top at `y`, never wider than `maxWidth`. Returns the
 * strip's rectangle [x, y, w, h] (for the target marker to keep clear of), or null when quiet.
 */
export function drawRadioLine(ctx, radio, elapsed, cx, y, maxWidth) {
  if (!radioOnAir(radio, elapsed)) return null;
  const age = elapsed - radio.time;
  const alpha = Math.min(1, (RADIO_SECONDS - age) / 0.6);
  let size = 17;
  const words = `“${radio.text}”`;
  const name = `${radio.speaker}:`;
  const measure = () => {
    ctx.font = `bold ${size - 2}px sans-serif`;
    const a = ctx.measureText(name).width;
    ctx.font = `${size}px sans-serif`;
    return [a, ctx.measureText(words).width];
  };
  let [nameW, wordsW] = measure();
  while (size > 11 && nameW + wordsW + 58 > maxWidth) {
    size -= 1;
    [nameW, wordsW] = measure();
  }
  const w = Math.min(maxWidth, nameW + wordsW + 58);
  const x = cx - w / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, x, y, w, RADIO_HEIGHT, { accent: TONE_EDGE[radio.tone] || COLORS.info, radius: 6 });
  drawTransmitter(ctx, x + 22, y + RADIO_HEIGHT / 2, COLORS.accent);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `bold ${size - 2}px sans-serif`;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(name, x + 40, y + RADIO_HEIGHT / 2 + size * 0.36);
  ctx.font = `${size}px sans-serif`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(words, x + 46 + nameW, y + RADIO_HEIGHT / 2 + size * 0.36);
  ctx.restore();
  return [x, y, w, RADIO_HEIGHT];
}
