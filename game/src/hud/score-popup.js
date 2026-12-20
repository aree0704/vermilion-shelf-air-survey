// The gate score popup for ring courses: when a gate is threaded, the points the mission really
// awarded (read from its "+N" message) float up beside the gate, with the run of gates cleared in
// a row ("x3 STREAK"). It is display only: the mission's own score is unchanged. Also the streak
// count the mission panel shows.
import { COLORS, outlinedText } from './hud-style.js';

export const POPUP_SECONDS = 10;

/** Gates threaded in a row up to the last one flown (0 when the last was missed or none flown). */
export function gateStreak(state) {
  if (!state || !state.rings) return 0;
  let count = 0;
  for (let i = state.next - 1; i >= 0 && state.rings[i].result === 'pass'; i -= 1) count += 1;
  return count;
}

/** The latest gate award: { points, time } from the newest good "+N" message, or null. */
export function lastGateAward(session) {
  for (let i = session.messages.length - 1; i >= 0; i -= 1) {
    const m = session.messages[i];
    if (m.tone !== 'good') continue;
    const found = /\+(\d+)/.exec(m.text);
    if (found) return { points: Number(found[1]), time: m.time };
  }
  return null;
}

/**
 * Draw the popup with its left edge at (x, y): the points large in gold, the streak under them.
 * It rises a little and fades in its last second. Only for missions flown through gates.
 */
export function drawScorePopup(ctx, session, x, y) {
  const state = session.state;
  if (!state || !state.rings || session.outcome) return null;
  const award = lastGateAward(session);
  if (!award) return null;
  const age = session.elapsed - award.time;
  if (age < 0 || age > POPUP_SECONDS) return null;
  const streak = gateStreak(state);
  const rise = Math.min(age, 1.5) * 10;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (POPUP_SECONDS - age) / 0.8);
  outlinedText(ctx, `+${award.points}`, x, y - rise, 46, '#ffd34a', 'left');
  if (streak >= 2) outlinedText(ctx, `x${streak} STREAK`, x + 4, y + 30 - rise, 22, COLORS.good, 'left');
  else outlinedText(ctx, 'GATE CLEARED', x + 4, y + 30 - rise, 20, COLORS.good, 'left');
  ctx.restore();
  return [x, y - rise - 44, 230, 84];
}

/** The streak tag for the mission panel: "STREAK x3 · 270 PTS", lit while the run lasts. */
export function streakTag(state) {
  if (!state || !state.rings) return null;
  const streak = gateStreak(state);
  return { text: `STREAK x${streak} · ${state.points || 0} PTS`, lit: streak >= 2 };
}
