// The key strip along the bottom edge: every control as a key cap and a word, so a glance shows
// how the game is flown.
import { keyCap, panel } from './hud-style.js';
import { KEY_HELP } from '../input/keyboard-mouse-input.js';

export function drawControlsStrip(ctx, x, y, width, extra) {
  panel(ctx, x, y, width, 32, { radius: 6, edge: false, fill: 'rgba(20, 12, 8, 0.66)' });
  let cursor = x + 10;
  for (const [key, action] of [...KEY_HELP, ...(extra || [])]) {
    cursor += keyCap(ctx, cursor, y + 5, key, action);
    if (cursor > x + width - 60) break;
  }
}
