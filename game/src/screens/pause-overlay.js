// The pause overlay: the sim is frozen behind it; resume, restart the sortie or go to the board.
import { COLORS, outlinedText, panel, keyCap } from '../hud/hud-style.js';

export function drawPauseOverlay(ctx, mission) {
  const W = 1280, H = 720;
  ctx.fillStyle = 'rgba(20, 10, 5, 0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 260, H / 2 - 120, 520, 220, { accent: COLORS.accent });
  outlinedText(ctx, 'PAUSED', W / 2, H / 2 - 50, 52, COLORS.text, 'center');
  outlinedText(ctx, mission.name, W / 2, H / 2 - 10, 22, COLORS.accent, 'center');
  let x = W / 2 - 230;
  x += keyCap(ctx, x, H / 2 + 40, 'P', 'RESUME');
  x += keyCap(ctx, x, H / 2 + 40, 'R', 'RESTART');
  x += keyCap(ctx, x, H / 2 + 40, 'ESC', 'BOARD');
  keyCap(ctx, x, H / 2 + 40, 'M', 'SOUND');
}
