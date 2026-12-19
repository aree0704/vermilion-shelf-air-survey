// The mission panel, top left: which mission of how many, its name, place and time of day, the
// objective, the big progress counter with a dot per gate or crate, and the whole roster with the
// current mission marked and finished ones ticked.
import { COLORS, FONT_VALUE, panel, text } from './hud-style.js';
import { TONE_COLOR } from './hud-style.js';

export function drawMissionPanel(ctx, mission, missionNumber, missionCount, hud, atmosphereLabel, roster, x, y) {
  const w = 340;
  const h = 196 + roster.length * 21;
  panel(ctx, x, y, w, h, { accent: COLORS.accent });
  text(ctx, `MISSION ${missionNumber} / ${missionCount} · ${mission.goal}`, x + 16, y + 24, 15, COLORS.dim);
  text(ctx, mission.name, x + 16, y + 56, 30, COLORS.text);
  text(ctx, `${mission.place} · ${atmosphereLabel}`, x + 16, y + 79, 14, COLORS.accent);
  text(ctx, mission.objective.toUpperCase(), x + 16, y + 102, 15, COLORS.text);
  text(ctx, hud.counter, x + 16, y + 140, 30, COLORS.accent, 'left', FONT_VALUE);
  if (hud.progress) {
    const dotX = x + 30 + ctx.measureText(hud.counter).width;
    const spacing = Math.min(16, (x + w - 20 - dotX) / Math.max(1, hud.progress.length - 1));
    hud.progress.forEach((state, index) => {
      ctx.beginPath();
      ctx.arc(dotX + index * spacing, y + 130, 6, 0, Math.PI * 2);
      ctx.fillStyle = state === 'pass' ? COLORS.good : state === 'miss' ? COLORS.bad : 'rgba(255,255,255,0.18)';
      ctx.fill();
    });
  }
  text(ctx, hud.objectiveLine, x + 16, y + 166, 14, COLORS.text, 'left', FONT_VALUE);
  ctx.fillStyle = COLORS.edge;
  ctx.fillRect(x + 14, y + 178, w - 28, 1);
  roster.forEach((entry, index) => {
    const ry = y + 198 + index * 21;
    const current = index === missionNumber - 1;
    const mark = current ? '▶' : entry.completed ? '✓' : '·';
    text(ctx, mark, x + 18, ry, 15, current ? COLORS.accent : entry.completed ? COLORS.good : COLORS.dim);
    text(ctx, `${index + 1}  ${entry.name}`, x + 38, ry, 15, current ? COLORS.text : COLORS.dim);
    text(ctx, entry.best ? String(entry.best) : entry.goal, x + w - 16, ry, 13, entry.best ? COLORS.good : COLORS.dim, 'right', entry.best ? FONT_VALUE : undefined);
  });
  void TONE_COLOR;
}
