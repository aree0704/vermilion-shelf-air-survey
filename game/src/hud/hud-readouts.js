// The three big labelled readouts: SPD on the left, ALT on the right, HDG under the compass. Large
// enough to read on a shrunk screenshot, coloured when a limit is near (stall speed, terrain).
import { COLORS, FONT_VALUE, panel, text, formatThousands } from './hud-style.js';
import { UNITS, AIRFRAME } from '../core/config.js';
import { stallSpeed } from '../flight/stall.js';
import { totalMass } from '../flight/aircraft-state.js';

function bigBox(ctx, x, y, w, label, value, unit, color, lines) {
  const h = 96 + lines.length * 22;
  panel(ctx, x, y, w, h, { accent: color });
  text(ctx, label, x + 16, y + 26, 20, COLORS.dim);
  text(ctx, unit, x + w - 12, y + 26, 18, COLORS.dim, 'right');
  text(ctx, value, x + w - 12, y + 78, 52, color, 'right', FONT_VALUE);
  lines.forEach((line, index) => text(ctx, line.text, x + 16, y + 104 + index * 22, 16, line.color || COLORS.text, 'left', FONT_VALUE));
}

export function drawSpeedReadout(ctx, plane, x, y) {
  const knots = plane.airspeed * UNITS.knots;
  const af = plane.airframe || AIRFRAME;
  const stall = stallSpeed(totalMass(plane, af.emptyMass), plane.flaps, 1.15, af) * UNITS.knots;
  const color = plane.stalled || knots < stall + 3 ? COLORS.bad : knots < stall + 10 ? COLORS.warn : COLORS.text;
  const gs = Math.hypot(plane.velocity[0], plane.velocity[2]) * UNITS.knots;
  bigBox(ctx, x, y, 176, 'SPD', String(Math.round(knots)), 'KT', color, [
    { text: `STALL ${Math.round(stall)}`, color: knots < stall + 10 ? COLORS.warn : COLORS.dim },
    { text: `GS ${Math.round(gs)}  G ${plane.gForce.toFixed(1)}`, color: COLORS.dim },
  ]);
}

export function drawAltitudeReadout(ctx, plane, x, y) {
  const feet = plane.position[1] * UNITS.feet;
  const agl = Math.max(0, plane.heightAboveGround) * UNITS.feet;
  const vs = plane.verticalSpeed * UNITS.fpm;
  const color = !plane.onGround && agl < 150 ? COLORS.warn : COLORS.text;
  bigBox(ctx, x, y, 196, 'ALT', formatThousands(feet), 'FT', color, [
    { text: `AGL ${formatThousands(agl)}`, color: agl < 150 && !plane.onGround ? COLORS.warn : COLORS.dim },
    { text: `VS ${vs >= 0 ? '+' : ''}${formatThousands(Math.round(vs / 10) * 10)}`, color: vs < -1000 ? COLORS.warn : COLORS.dim },
  ]);
}

export function drawHeadingReadout(ctx, heading, cx, y) {
  const degrees = Math.round(((heading * 180) / Math.PI + 360) % 360);
  const w = 196;
  panel(ctx, cx - w / 2, y, w, 54, { accent: COLORS.accent });
  text(ctx, 'HDG', cx - w / 2 + 16, y + 35, 20, COLORS.dim);
  text(ctx, String(degrees).padStart(3, '0') + '°', cx + w / 2 - 12, y + 42, 38, COLORS.text, 'right', FONT_VALUE);
}
