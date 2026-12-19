// The mission board: all twelve missions as cards (goal, time of day, best result), the selected
// one's briefing and weather, the three airframes to choose from with their stall, cruise and fuel
// figures, the twenty feats with progress, the pilot's score and the keys.
import { COLORS, FONT_VALUE, panel, text, keyCap, roundRect } from '../hud/hud-style.js';
import { getAtmosphere } from '../world/atmosphere.js';
import { airframeFigures } from '../flight/airframe-catalog.js';
import { FEATS } from '../session/feats.js';

function fitText(ctx, value, x, y, size, color, maxWidth, align, family) {
  let s = size;
  ctx.font = `bold ${s}px ${family || 'sans-serif'}`;
  while (s > 9 && ctx.measureText(value).width > maxWidth) {
    s -= 1;
    ctx.font = `bold ${s}px ${family || 'sans-serif'}`;
  }
  text(ctx, value, x, y, s, color, align, family);
}

function drawMissionCard(ctx, mission, index, x, y, w, h, selected, record) {
  panel(ctx, x, y, w, h, { accent: selected ? COLORS.accent : null, edgeColor: selected ? COLORS.accent : COLORS.edge, edgeWidth: selected ? 2.5 : 1.2, fill: selected ? 'rgba(66, 36, 18, 0.92)' : COLORS.panel, radius: 6 });
  text(ctx, String(index + 1), x + 24, y + h / 2 + 11, 30, selected ? COLORS.accent : COLORS.dim, 'center', FONT_VALUE);
  fitText(ctx, mission.name, x + 48, y + 26, 19, COLORS.text, w - 150);
  fitText(ctx, `${mission.goal} · ${getAtmosphere(mission.atmosphere).label}`, x + 48, y + 48, 12, COLORS.accent, w - 60);
  const status = record ? (record.completed ? `${record.best}` : record.last) : 'NEW';
  const statusColor = record ? (record.completed ? COLORS.good : COLORS.bad) : COLORS.info;
  roundRect(ctx, x + w - 92, y + 9, 82, 24, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fill();
  fitText(ctx, status + (record && record.grade && record.completed ? ` ${record.grade}` : ''), x + w - 51, y + 27, 14, statusColor, 76, 'center', FONT_VALUE);
}

function drawAirframeCard(ctx, airframe, x, y, w, h, selected) {
  const f = airframeFigures(airframe);
  panel(ctx, x, y, w, h, { edgeColor: selected ? COLORS.accent : COLORS.edge, edgeWidth: selected ? 2.5 : 1.2, fill: selected ? 'rgba(66, 36, 18, 0.92)' : COLORS.panel, radius: 6 });
  text(ctx, airframe.name, x + 12, y + 24, 17, selected ? COLORS.accent : COLORS.text);
  text(ctx, airframe.role, x + 12, y + 42, 11, COLORS.dim);
  const rows = [['STALL', `${f.stallClean} KT`], ['CRUISE', `${f.cruise} KT`], ['FUEL', `${f.fuel} L`], ['RANGE', `${f.endurance} MIN`]];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 12, y + 64 + i * 17, 12, COLORS.dim);
    text(ctx, value, x + w - 12, y + 64 + i * 17, 13, COLORS.text, 'right', FONT_VALUE);
  });
  if (selected) {
    // A tab on the card's top edge, clear of the name and role lines.
    roundRect(ctx, x + w - 74, y - 9, 64, 18, 5);
    ctx.fillStyle = COLORS.good;
    ctx.fill();
    text(ctx, '✓ CHOSEN', x + w - 42, y + 4, 11, '#10200f', 'center');
  }
}

/**
 * `view`: { missions, selected, progress, airframes, airframe (index), feats (store) }.
 */
export function drawMissionBoard(ctx, view) {
  const { missions, selected, progress, airframes, feats } = view;
  const W = 1280, H = 720;
  ctx.fillStyle = 'rgba(22, 12, 7, 0.66)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'MISSION BOARD', 40, 56, 36, COLORS.text);
  text(ctx, `SHELF SURVEY CO. · ${missions.length} MISSIONS · ${airframes.length} AIRFRAMES · ${FEATS.length} FEATS`, 40, 84, 17, COLORS.accent);
  const total = missions.reduce((sum, m) => sum + ((progress.get(m.id) || {}).best || 0), 0);
  const done = missions.filter((m) => (progress.get(m.id) || {}).completed).length;
  text(ctx, `PILOT SCORE ${total}`, W - 40, 56, 30, COLORS.text, 'right', FONT_VALUE);
  text(ctx, `${done} / ${missions.length} FLOWN · FEATS ${feats.earnedCount()} / ${FEATS.length}`, W - 40, 84, 17, COLORS.good, 'right');

  // Twelve mission cards in two columns.
  const cardW = 312, cardH = 58, gap = 6;
  const rows = Math.ceil(missions.length / 2);
  missions.forEach((mission, index) => {
    const col = index < rows ? 0 : 1;
    const row = index % rows;
    drawMissionCard(ctx, mission, index, 40 + col * (cardW + 10), 100 + row * (cardH + gap), cardW, cardH, index === selected, progress.get(mission.id));
  });

  // Briefing for the selected mission.
  const mission = missions[selected];
  const atmosphere = getAtmosphere(mission.atmosphere);
  const bx = 694, bw = 546;
  panel(ctx, bx, 100, bw, 226, { accent: COLORS.accent, radius: 6 });
  text(ctx, `BRIEFING · MISSION ${selected + 1} / ${missions.length}`, bx + 20, 124, 14, COLORS.accent);
  fitText(ctx, mission.name, bx + 20, 156, 28, COLORS.text, bw - 40);
  text(ctx, `${mission.place} · ${atmosphere.label}`, bx + 20, 178, 14, COLORS.dim);
  mission.briefing.forEach((line, i) => fitText(ctx, line, bx + 20, 204 + i * 21, 15, COLORS.text, bw - 40));
  const wind = Math.round(Math.hypot(atmosphere.wind[0], atmosphere.wind[2]) * 1.94);
  const gusts = atmosphere.turbulence >= 0.4 ? 'STRONG' : atmosphere.turbulence > 0.15 ? 'LIGHT' : 'CALM';
  text(ctx, `GOAL ${mission.goal}`, bx + 20, 310, 14, COLORS.accent);
  text(ctx, `WIND ${wind} KT · GUSTS ${gusts}`, bx + bw - 20, 310, 14, COLORS.text, 'right', FONT_VALUE);

  // Airframe choice.
  panel(ctx, bx, 334, bw, 172, { radius: 6 });
  text(ctx, `AIRFRAME · ${airframes.length} TYPES`, bx + 20, 356, 14, COLORS.accent);
  text(ctx, 'A / D TO CHANGE', bx + bw - 20, 356, 13, COLORS.dim, 'right');
  const aw = (bw - 40 - 16) / 3;
  airframes.forEach((airframe, i) => drawAirframeCard(ctx, airframe, bx + 20 + i * (aw + 8), 366, aw, 132, i === view.airframe));

  // Feats grid.
  const fy = 514;
  panel(ctx, 40, fy, 1200, 140, { radius: 6 });
  text(ctx, `FEATS ${feats.earnedCount()} / ${FEATS.length}`, 60, fy + 24, 17, COLORS.accent);
  text(ctx, 'EARNED ACROSS ALL SORTIES', 1220, fy + 24, 12, COLORS.dim, 'right');
  const colW = 232;
  FEATS.forEach((feat, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 60 + col * colW, y = fy + 50 + row * 24;
    const p = feats.progress(feat);
    text(ctx, p.earned ? '★' : '☆', x, y, 15, p.earned ? COLORS.good : COLORS.dim);
    fitText(ctx, feat.name, x + 20, y, 14, p.earned ? COLORS.text : COLORS.dim, colW - 64);
    if (feat.goal) text(ctx, `${p.value}/${p.goal}`, x + colW - 14, y, 12, p.earned ? COLORS.good : COLORS.info, 'right', FONT_VALUE);
  });

  panel(ctx, 40, H - 56, 1200, 38, { radius: 6, edge: false });
  let x = 56;
  x += keyCap(ctx, x, H - 48, 'W S', 'MISSION');
  x += keyCap(ctx, x, H - 48, 'A D', 'AIRFRAME');
  x += keyCap(ctx, x, H - 48, 'ENTER', 'FLY');
  x += keyCap(ctx, x, H - 48, 'ESC', 'TITLE');
  keyCap(ctx, x, H - 48, 'C', 'CHASE / COCKPIT IN FLIGHT');
}
