// The mission panel, top left: which mission of how many, its name, place and time of day, the
// objective, the big progress counter with a dot per gate or crate, and the whole roster as a row
// of numbered chips (current one lit, finished ones green). Every line is fitted to the panel.
import { COLORS, FONT_VALUE, panel, text, roundRect } from './hud-style.js';

export const MISSION_PANEL = { width: 340 };

/** Draw `value` shrunk (down to 10 px) so it fits `maxWidth`. */
function fitted(ctx, value, x, y, size, color, maxWidth, align, family) {
  let s = size;
  const fam = family || 'sans-serif';
  ctx.font = `bold ${s}px ${fam}`;
  while (s > 10 && ctx.measureText(value).width > maxWidth) {
    s -= 1;
    ctx.font = `bold ${s}px ${fam}`;
  }
  text(ctx, value, x, y, s, color, align, family);
}

/** Height of the panel for a roster of `count` missions (0 = no roster). */
export function missionPanelHeight(count) {
  return count ? 196 + Math.ceil(count / 6) * 30 + 8 : 186;
}

export function drawMissionPanel(ctx, mission, missionNumber, missionCount, hud, atmosphereLabel, roster, x, y, streak) {
  const w = MISSION_PANEL.width;
  const inner = w - 32;
  const h = missionPanelHeight(roster.length);
  panel(ctx, x, y, w, h, { accent: COLORS.accent });
  fitted(ctx, `MISSION ${missionNumber} / ${missionCount} · ${mission.goal}`, x + 16, y + 24, 15, COLORS.dim, inner);
  fitted(ctx, mission.name, x + 16, y + 56, 30, COLORS.text, inner);
  fitted(ctx, `${mission.place} · ${atmosphereLabel}`, x + 16, y + 79, 14, COLORS.accent, inner);
  fitted(ctx, mission.objective.toUpperCase(), x + 16, y + 102, 15, COLORS.text, inner);
  ctx.font = `bold 30px ${FONT_VALUE}`;
  const counterWidth = Math.min(ctx.measureText(hud.counter).width, inner - 60);
  fitted(ctx, hud.counter, x + 16, y + 140, 30, COLORS.accent, inner - 60, 'left', FONT_VALUE);
  if (hud.progress && hud.progress.length) {
    const dotX = x + 30 + counterWidth;
    const spacing = Math.min(16, (x + w - 20 - dotX) / Math.max(1, hud.progress.length - 1));
    hud.progress.forEach((state, index) => {
      ctx.beginPath();
      ctx.arc(dotX + index * spacing, y + 130, 6, 0, Math.PI * 2);
      ctx.fillStyle = state === 'pass' ? COLORS.good : state === 'miss' ? COLORS.bad : 'rgba(255,255,255,0.18)';
      ctx.fill();
    });
  }
  fitted(ctx, hud.objectiveLine, x + 16, y + 166, 14, COLORS.text, inner, 'left', FONT_VALUE);
  if (!roster.length) return;
  ctx.fillStyle = COLORS.edge;
  ctx.fillRect(x + 14, y + 178, w - 28, 1);
  text(ctx, `ROSTER · ${roster.filter((r) => r.completed).length} / ${roster.length} DONE`, x + 16, y + 196, 12, COLORS.dim);
  // Ring courses: the run of gates cleared in a row and the points so far, lit while it lasts.
  if (streak) {
    ctx.font = `bold 13px ${FONT_VALUE}`;
    const tw = ctx.measureText(streak.text).width + 14;
    roundRect(ctx, x + w - 16 - tw, y + 183, tw, 18, 4);
    ctx.fillStyle = streak.lit ? 'rgba(110, 210, 120, 0.3)' : 'rgba(255,255,255,0.08)';
    ctx.fill();
    text(ctx, streak.text, x + w - 23, y + 197, 13, streak.lit ? COLORS.good : COLORS.dim, 'right', FONT_VALUE);
  }
  // The roster: one numbered chip per mission, six to a row.
  const chipW = (inner - 5 * 6) / 6;
  roster.forEach((entry, index) => {
    const cx = x + 16 + (index % 6) * (chipW + 6);
    const cy = y + 204 + Math.floor(index / 6) * 30;
    const current = index === missionNumber - 1;
    roundRect(ctx, cx, cy, chipW, 24, 4);
    ctx.fillStyle = current ? COLORS.accent : entry.completed ? 'rgba(110, 210, 120, 0.32)' : 'rgba(255,255,255,0.08)';
    ctx.fill();
    if (current || entry.completed) {
      ctx.strokeStyle = current ? COLORS.text : COLORS.good;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    text(ctx, `${index + 1}${entry.completed && !current ? ' ✓' : ''}`, cx + chipW / 2, cy + 17, 13, current ? '#1b1410' : entry.completed ? COLORS.good : COLORS.dim, 'center', FONT_VALUE);
  });
}
