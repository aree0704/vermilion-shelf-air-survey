// The title screen over a live flyby: the game's name and setting, what is in it (missions,
// systems, views), and how to start.
import { COLORS, FONT_VALUE, outlinedText, panel, text, keyCap } from '../hud/hud-style.js';

export const GAME_TITLE = 'VERMILION SHELF AIR SURVEY';

/** `counts`: { missions, airframes, feats }, the true numbers shown under the name. */
export function drawTitleScreen(ctx, counts, time) {
  const W = 1280, H = 720;
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(20, 10, 5, 0.55)');
  shade.addColorStop(0.45, 'rgba(20, 10, 5, 0.05)');
  shade.addColorStop(1, 'rgba(20, 10, 5, 0.6)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  outlinedText(ctx, 'VERMILION SHELF', W / 2, 120, 76, COLORS.text, 'center');
  outlinedText(ctx, 'AIR SURVEY', W / 2, 172, 40, COLORS.accent, 'center');
  outlinedText(ctx, 'BUSH FLYING OVER DESERT CANYON, SEA COAST AND GRASSLAND', W / 2, 212, 20, COLORS.text, 'center');
  const facts = [`${counts.missions} MISSIONS`,`${counts.airframes} AIRFRAMES`, `${counts.feats} FEATS`, 'FUEL AND DAMAGE', 'SCORED LANDINGS', 'CHASE + COCKPIT'];
  let x = W / 2 - 3 * 196 + 6;
  for (const fact of facts) {
    panel(ctx, x, 236, 184, 36, { radius: 6 });
    text(ctx, fact, x + 92, 260, 16, COLORS.text, 'center');
    x += 196;
  }
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS ENTER TO OPEN THE MISSION BOARD', W / 2, H - 92, 26, COLORS.accent, 'center');
  ctx.restore();
  panel(ctx, W / 2 - 300, H - 66, 600, 36, { radius: 6, edge: false });
  let cx = W / 2 - 280;
  cx += keyCap(ctx, cx, H - 59, 'ENTER', 'START');
  cx += keyCap(ctx, cx, H - 59, 'M', 'SOUND ON/OFF');
  cx += keyCap(ctx, cx, H - 59, 'MOUSE', 'HOLD LEFT TO FLY');
  text(ctx, 'SHELF SURVEY CO.', W - 20, H - 14, 13, COLORS.dim, 'right', FONT_VALUE);
}
