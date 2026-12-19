// The mission board: every mission as a card with its goal, place, time of day and best result,
// the selected one's full briefing and conditions on the right, and the pilot's total score.
import { COLORS, FONT_VALUE, panel, text, keyCap, roundRect } from '../hud/hud-style.js';
import { getAtmosphere } from '../world/atmosphere.js';

export function drawMissionBoard(ctx, missions, selected, progress) {
  const W = 1280, H = 720;
  ctx.fillStyle = 'rgba(22, 12, 7, 0.62)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'MISSION BOARD', 40, 62, 40, COLORS.text);
  text(ctx, 'SHELF SURVEY CO. · VERMILION FIELD OPERATIONS', 40, 90, 17, COLORS.accent);
  const total = missions.reduce((sum, m) => sum + ((progress.get(m.id) || {}).best || 0), 0);
  const done = missions.filter((m) => (progress.get(m.id) || {}).completed).length;
  text(ctx, `PILOT SCORE ${total}`, W - 40, 62, 32, COLORS.text, 'right', FONT_VALUE);
  text(ctx, `${done} / ${missions.length} MISSIONS FLOWN`, W - 40, 90, 17, COLORS.good, 'right');
  const cardH = Math.min(92, (H - 190) / missions.length - 8);
  missions.forEach((mission, index) => {
    const y = 112 + index * (cardH + 8);
    const record = progress.get(mission.id);
    const isSelected = index === selected;
    panel(ctx, 40, y, 640, cardH, { accent: isSelected ? COLORS.accent : null, edgeColor: isSelected ? COLORS.accent : COLORS.edge, edgeWidth: isSelected ? 2.5 : 1.5, fill: isSelected ? 'rgba(60, 34, 18, 0.88)' : COLORS.panel });
    text(ctx, String(index + 1), 66, y + cardH / 2 + 14, 40, isSelected ? COLORS.accent : COLORS.dim, 'center', FONT_VALUE);
    text(ctx, mission.name, 100, y + 32, 26, COLORS.text);
    text(ctx, `${mission.goal} · ${mission.place}`, 100, y + 56, 15, COLORS.accent);
    text(ctx, `${getAtmosphere(mission.atmosphere).label} · ${mission.objective.toUpperCase()}`, 100, y + 78, 13, COLORS.dim);
    const status = record ? (record.completed ? `BEST ${record.best}` : record.last) : 'NEW';
    const statusColor = record ? (record.completed ? COLORS.good : COLORS.bad) : COLORS.info;
    roundRect(ctx, 548, y + 18, 116, 30, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fill();
    text(ctx, status, 606, y + 39, 16, statusColor, 'center', FONT_VALUE);
    if (record && record.grade) text(ctx, `LANDING ${record.grade}`, 606, y + 70, 13, COLORS.text, 'center');
  });
  // Briefing.
  const mission = missions[selected];
  const atmosphere = getAtmosphere(mission.atmosphere);
  panel(ctx, 704, 112, 536, 470, { accent: COLORS.accent });
  text(ctx, 'BRIEFING', 728, 146, 18, COLORS.accent);
  text(ctx, mission.name, 728, 186, 34, COLORS.text);
  text(ctx, mission.place, 728, 212, 16, COLORS.dim);
  mission.briefing.forEach((line, index) => text(ctx, line, 728, 256 + index * 26, 18, COLORS.text));
  const rows = [
    ['GOAL', mission.goal],
    ['TIME / WEATHER', atmosphere.label],
    ['WIND', `${Math.round(Math.hypot(atmosphere.wind[0], atmosphere.wind[2]) * 1.94)} KT  GUSTS ${atmosphere.turbulence >= 0.4 ? 'STRONG' : atmosphere.turbulence > 0.15 ? 'LIGHT' : 'CALM'}`],
  ];
  rows.forEach(([label, value], index) => {
    const ry = 390 + index * 34;
    text(ctx, label, 728, ry, 15, COLORS.dim);
    text(ctx, value, 1216, ry, 17, COLORS.text, 'right', FONT_VALUE);
  });
  const record = progress.get(mission.id);
  text(ctx, record ? `ATTEMPTS ${record.attempts} · BEST ${record.best}` : 'NOT YET FLOWN', 728, 520, 16, record && record.completed ? COLORS.good : COLORS.dim);
  text(ctx, 'ENTER TO FLY', 1216, 560, 24, COLORS.accent, 'right');
  panel(ctx, 40, H - 58, 1200, 38, { radius: 6, edge: false });
  let x = 56;
  x += keyCap(ctx, x, H - 50, 'W S', 'CHOOSE');
  x += keyCap(ctx, x, H - 50, '1-' + missions.length, 'PICK');
  x += keyCap(ctx, x, H - 50, 'ENTER', 'FLY');
  x += keyCap(ctx, x, H - 50, 'ESC', 'TITLE');
  keyCap(ctx, x, H - 50, 'C', 'CHASE / COCKPIT IN FLIGHT');
}
