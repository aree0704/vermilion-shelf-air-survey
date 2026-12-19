// The systems panel, bottom right: throttle and rpm, fuel with minutes left, flaps and gear lamps,
// brakes, and a damage bar for each of engine, airframe and gear, so the state that turns a sortie
// into decisions is always in view.
import { COLORS, FONT_VALUE, bar, lamp, panel, text } from './hud-style.js';
import { FUEL } from '../core/config.js';
import { enduranceSeconds, isFuelLow } from '../flight/fuel.js';
import { systemStatus } from '../flight/damage.js';

function damageColor(value) {
  return value >= 60 ? COLORS.bad : value >= 25 ? COLORS.warn : COLORS.good;
}

export function drawSystemsPanel(ctx, plane, x, y) {
  const w = 262, h = 236;
  panel(ctx, x, y, w, h);
  text(ctx, 'SYSTEMS', x + 14, y + 24, 17, COLORS.accent);
  text(ctx, plane.engineRunning ? 'ENGINE RUN' : 'ENGINE OFF', x + w - 14, y + 24, 14, plane.engineRunning ? COLORS.good : COLORS.bad, 'right');
  // Throttle and fuel.
  const throttle = Math.round(plane.throttle * 100);
  bar(ctx, x + 14, y + 50, w - 28, 12, plane.throttle, plane.throttle > 0.92 ? COLORS.warn : COLORS.accent, 'THROTTLE', `${throttle} %  RPM ${Math.round(plane.rpm * 2700)}`);
  const fuelFraction = plane.fuel / FUEL.capacity;
  const minutes = enduranceSeconds(plane) / 60;
  bar(ctx, x + 14, y + 88, w - 28, 12, fuelFraction, isFuelLow(plane) ? COLORS.bad : COLORS.info, 'FUEL', `${Math.round(plane.fuel)} L  ${minutes.toFixed(1)} MIN`);
  // Lamps.
  const gearTransit = plane.gearPosition > 0.02 && plane.gearPosition < 0.98;
  const gearWord = gearTransit ? 'GEAR ···' : plane.gearPosition >= 0.98 ? 'GEAR DN' : 'GEAR UP';
  lamp(ctx, x + 14, y + 112, 76, 24, gearWord, true, gearTransit ? COLORS.warn : plane.gearPosition >= 0.98 ? COLORS.good : '#9a8a78');
  lamp(ctx, x + 94, y + 112, 74, 24, `FLAPS ${plane.flaps}`, plane.flaps > 0, COLORS.info);
  lamp(ctx, x + 172, y + 112, 76, 24, 'BRAKES', plane.brakes, COLORS.warn);
  // Damage.
  text(ctx, 'DAMAGE', x + 14, y + 158, 15, COLORS.dim);
  const rows = [['ENGINE', plane.damage.engine], ['AIRFRAME', plane.damage.airframe], ['GEAR', plane.damage.gear]];
  rows.forEach(([name, value], index) => {
    const ry = y + 168 + index * 21;
    text(ctx, name, x + 14, ry + 12, 13, COLORS.text);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + 92, ry + 2, 96, 11);
    ctx.fillStyle = damageColor(value);
    ctx.fillRect(x + 92, ry + 2, Math.max(3, (value / 100) * 96), 11);
    text(ctx, value > 0 ? `${Math.round(value)}%` : systemStatus(value), x + w - 14, ry + 12, 13, damageColor(value), 'right', FONT_VALUE);
  });
}
