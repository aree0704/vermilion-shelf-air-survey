// The debrief after every sortie: the verdict in large words, the reason, the crash report (cause,
// the numbers at impact, advice) or the landing card (touchdown rate, centre line, zone, grade),
// the mission's score lines, and the whole roster with best scores.
import { COLORS, FONT_VALUE, panel, text, keyCap, outlinedText } from '../hud/hud-style.js';
import { drawLandingDiagram } from '../hud/landing-diagram.js';

export function drawDebrief(ctx, session, missions, progress, missionNumber) {
  const W = 1280, H = 720;
  const outcome = session.outcome;
  ctx.fillStyle = 'rgba(22, 12, 7, 0.38)';
  ctx.fillRect(0, 0, W, H);
  const success = outcome.result === 'success';
  const verdict = success ? 'MISSION COMPLETE' : outcome.crash ? 'CRASH' : 'MISSION FAILED';
  const color = success ? COLORS.good : COLORS.bad;
  text(ctx, `DEBRIEF · MISSION ${missionNumber} / ${missions.length} · ${session.mission.name}`, 40, 52, 20, COLORS.dim);
  outlinedText(ctx, verdict, 40, 112, 60, color, 'left');
  outlinedText(ctx, outcome.reason, 40, 150, 24, COLORS.text, 'left');
  // Left card: crash report or landing card or score lines.
  panel(ctx, 40, 176, 640, 404, { accent: color });
  let y = 214;
  if (outcome.crash) {
    text(ctx, 'WHAT HAPPENED', 64, y, 18, COLORS.bad);
    y += 34;
    text(ctx, outcome.crash.title, 64, y, 28, COLORS.text);
    y += 32;
    for (const line of wrap(ctx, outcome.crash.lines.join(' '), 590, 17)) {
      text(ctx, line, 64, y, 17, COLORS.text);
      y += 24;
    }
    y += 6;
    text(ctx, outcome.crash.numbers, 64, y, 16, COLORS.warn, 'left', FONT_VALUE);
    y += 34;
    text(ctx, 'NEXT TIME', 64, y, 16, COLORS.dim);
    y += 24;
    for (const line of wrap(ctx, outcome.crash.advice, 590, 17)) {
      text(ctx, line, 64, y, 17, COLORS.info);
      y += 24;
    }
    y += 10;
  }
  if (outcome.landing) {
    text(ctx, 'LANDING CARD', 64, y, 18, COLORS.accent);
    text(ctx, `GRADE ${outcome.landing.grade}`, 656, y + 8, 44, outcome.landing.points >= 65 ? COLORS.good : COLORS.warn, 'right', FONT_VALUE);
    y += 12;
  } else if (!outcome.crash) {
    text(ctx, 'SORTIE SCORE', 64, y, 18, COLORS.accent);
  }
  y += 30;
  const touchdown = session.plane.lastTouchdown;
  const diagram = outcome.landing && touchdown && touchdown.field;
  for (const [label, value] of outcome.lines.slice(0, outcome.crash ? 3 : diagram ? 5 : 7)) {
    text(ctx, label, 64, y, 17, COLORS.dim);
    text(ctx, value, 656, y, 17, COLORS.text, 'right', FONT_VALUE);
    y += 28;
    if (y > 560) break;
  }
  if (diagram) drawLandingDiagram(ctx, touchdown, session.rollout, 64, Math.max(y, 392), 592, 126);
  text(ctx, 'POINTS', 64, 566, 22, COLORS.text);
  text(ctx, String(outcome.points), 656, 568, 34, color, 'right', FONT_VALUE);
  // Right: flight summary and roster.
  const plane = session.plane;
  panel(ctx, 704, 176, 536, 176);
  text(ctx, 'FLIGHT LOG', 728, 210, 18, COLORS.accent);
  const rows = [
    ['FLIGHT TIME', `${Math.floor(outcome.elapsed / 60)}:${String(Math.floor(outcome.elapsed % 60)).padStart(2, '0')}`],
    ['DISTANCE', `${(plane.distanceFlown / 1852).toFixed(1)} NM`],
    ['PEAK LOAD', `${plane.peakG.toFixed(1)} G`],
    ['FUEL LEFT', `${Math.round(plane.fuel)} L`],
  ];
  rows.forEach(([label, value], index) => {
    text(ctx, label, 728, 242 + index * 26, 16, COLORS.dim);
    text(ctx, value, 1216, 242 + index * 26, 16, COLORS.text, 'right', FONT_VALUE);
  });
  panel(ctx, 704, 364, 536, 216);
  text(ctx, 'MISSIONS', 728, 396, 18, COLORS.accent);
  missions.forEach((mission, index) => {
    const record = progress.get(mission.id);
    const ry = 426 + index * 27;
    const current = index === missionNumber - 1;
    text(ctx, current ? '▶' : record && record.completed ? '✓' : '·', 730, ry, 16, current ? COLORS.accent : record && record.completed ? COLORS.good : COLORS.dim);
    text(ctx, `${index + 1}  ${mission.name}`, 752, ry, 17, current ? COLORS.text : COLORS.dim);
    const status = record ? (record.completed ? `${record.best}${record.grade ? '  ' + record.grade : ''}` : record.last) : '—';
    text(ctx, status, 1216, ry, 16, record && record.completed ? COLORS.good : record ? COLORS.bad : COLORS.dim, 'right', FONT_VALUE);
  });
  panel(ctx, 40, H - 58, 1200, 38, { radius: 6, edge: false });
  let x = 56;
  x += keyCap(ctx, x, H - 50, 'R', 'FLY AGAIN');
  x += keyCap(ctx, x, H - 50, 'N', 'NEXT MISSION');
  keyCap(ctx, x, H - 50, 'ENTER', 'MISSION BOARD');
}

function wrap(ctx, words, width, size) {
  ctx.font = `bold ${size}px sans-serif`;
  const lines = [];
  let line = '';
  for (const word of words.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
