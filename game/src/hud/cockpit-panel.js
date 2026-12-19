// The cockpit view's instrument panel: windshield posts and glare shield, the six flight
// instruments (airspeed, attitude, altimeter, turn, heading, vertical speed), engine rpm and fuel
// dials, the annunciator lamps, and the throttle, flap and gear levers. Lit like a real panel at
// any time of day.
import { COLORS, FONT_VALUE, lamp, text, roundRect } from './hud-style.js';
import { drawDial, drawHeadingDial } from './dial-gauges.js';
import { drawAttitudeIndicator } from './attitude-indicator.js';
import { drawGlideslopeIndicator, approachDeviation } from './glideslope-indicator.js';
import { UNITS } from '../core/config.js';
import { isFuelLow, fuelSpec } from '../flight/fuel.js';
import { noseHeading } from '../flight/aircraft-state.js';

function drawFrame(ctx, w, h, top) {
  ctx.save();
  ctx.fillStyle = '#17110c';
  // Windshield posts, roof bar and the compass on its bracket.
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w * 0.07, 0); ctx.lineTo(w * 0.15, top); ctx.lineTo(0, top);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, 0); ctx.lineTo(w * 0.93, 0); ctx.lineTo(w * 0.85, top); ctx.lineTo(w, top);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.035);
  ctx.fillRect(w * 0.5 - 3, 0, 6, h * 0.1);
  ctx.restore();
}

function drawPanelBody(ctx, w, h, top) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, top, 0, h);
  grad.addColorStop(0, '#3a3029');
  grad.addColorStop(1, '#1d1712');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, top + 24);
  ctx.quadraticCurveTo(w / 2, top - 26, w, top + 24);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  // Glare-shield lip.
  ctx.strokeStyle = '#0d0a08';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, top + 24);
  ctx.quadraticCurveTo(w / 2, top - 26, w, top + 24);
  ctx.stroke();
  // Screws and a placard for that built feel.
  ctx.fillStyle = '#7a6a5a';
  for (const [sx, sy] of [[18, top + 40], [w - 18, top + 40], [18, h - 14], [w - 18, h - 14]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLever(ctx, x, y, h, fraction, label, color) {
  ctx.fillStyle = '#0c0907';
  roundRect(ctx, x - 6, y, 12, h, 5);
  ctx.fill();
  const ky = y + h - fraction * h;
  ctx.fillStyle = color;
  roundRect(ctx, x - 16, ky - 9, 32, 18, 5);
  ctx.fill();
  text(ctx, label, x, y + h + 18, 12, COLORS.dim, 'center');
}

export function drawCockpitPanel(ctx, plane, w, h, bearing, approachField) {
  const top = h * 0.6;
  drawFrame(ctx, w, h, top);
  drawPanelBody(ctx, w, h, top);
  const r = Math.min(58, (h - top) * 0.25);
  const row1 = top + r + 26;
  const row2 = row1 + r * 2 + 14;
  const left = w * 0.5 - r * 3.4;
  const gap = r * 2.35;
  const knots = plane.airspeed * UNITS.knots;
  drawDial(ctx, left, row1, r, {
    min: 0, max: 180, value: knots, majors: 6, minors: 3, label: 'AIRSPEED', readout: `${Math.round(knots)} KT`,
    arcs: [{ from: 40, to: 85, color: '#e8e8e8' }, { from: 50, to: 125, color: '#3fb85a' }, { from: 125, to: 150, color: '#e8c23a' }, { from: 150, to: 180, color: '#d8402e' }],
    numbers: (v) => String(Math.round(v)),
  });
  ctx.save();
  drawAttitudeIndicator(ctx, plane, left + gap, row1, r);
  ctx.restore();
  const feet = plane.position[1] * UNITS.feet;
  drawDial(ctx, left + gap * 2, row1, r, {
    min: 0, max: 1000, value: feet % 1000, majors: 10, minors: 5, startAngle: -Math.PI / 2, sweep: Math.PI * 2, label: 'ALT', readout: `${Math.round(feet)}`,
    numbers: (v) => String(Math.round(v / 100)),
    needles: [{ value: feet % 1000, length: 0.82, width: 3 }, { value: (feet % 10000) / 10, length: 0.5, width: 5, color: '#ffdca8' }],
  });
  const vs = plane.verticalSpeed * UNITS.fpm;
  drawDial(ctx, left, row2, r, {
    min: -2000, max: 2000, value: vs, majors: 4, minors: 4, startAngle: Math.PI * 0.5 + Math.PI * 0.5, sweep: Math.PI * 1.6, label: 'VERT SPD', readout: `${vs >= 0 ? '+' : ''}${Math.round(vs / 10) * 10}`,
    numbers: (v) => String(Math.abs(v / 1000)),
  });
  drawHeadingDial(ctx, left + gap, row2, r, noseHeading(plane), bearing);
  drawDial(ctx, left + gap * 2, row2, r, {
    min: 0, max: 2800, value: plane.rpm * 2700, majors: 4, minors: 7, label: 'RPM x100', readout: `${Math.round(plane.rpm * 2700)}`,
    arcs: [{ from: 2100, to: 2600, color: '#3fb85a' }, { from: 2600, to: 2800, color: '#d8402e' }],
    numbers: (v) => String(Math.round(v / 100)),
  });
  // Fuel gauge beside the six-pack.
  const fx = left + gap * 3;
  drawDial(ctx, fx, row1, r * 0.8, {
    min: 0, max: fuelSpec(plane).capacity, value: plane.fuel, majors: 4, label: 'FUEL L', readout: `${Math.round(plane.fuel)}`,
    startAngle: Math.PI * 0.85, sweep: Math.PI * 1.3,
    arcs: [{ from: 0, to: fuelSpec(plane).capacity * fuelSpec(plane).lowFraction, color: '#d8402e' }],
    numbers: (v) => String(Math.round(v)),
  });
  // Annunciators.
  const ax = fx - r * 0.8, ay = row2 - r * 0.85;
  const gearTransit = plane.gearPosition > 0.02 && plane.gearPosition < 0.98;
  lamp(ctx, ax, ay, 98, 24, gearTransit ? 'GEAR ···' : plane.gearPosition >= 0.98 ? 'GEAR DOWN' : 'GEAR UP', true, gearTransit ? COLORS.warn : plane.gearPosition >= 0.98 ? COLORS.good : '#8a7a68');
  lamp(ctx, ax, ay + 30, 98, 24, 'STALL', plane.stall > 0.25, COLORS.bad);
  lamp(ctx, ax, ay + 60, 98, 24, 'LOW FUEL', isFuelLow(plane), COLORS.warn);
  lamp(ctx, ax, ay + 90, 98, 24, `FLAPS ${plane.flaps}`, plane.flaps > 0, COLORS.info);
  // Second column: the approach state the chase view shows as banners, folded into lamps.
  const dev = approachField && !plane.onGround ? approachDeviation(approachField, plane) : null;
  const bx = ax + 106;
  const slopeOk = dev && Math.abs(dev.glide) < 0.6;
  lamp(ctx, bx, ay, 98, 24, !dev ? 'SLOPE' : slopeOk ? 'ON SLOPE' : dev.glide > 0 ? 'SLOPE HIGH' : 'SLOPE LOW', !!dev, slopeOk ? COLORS.good : COLORS.warn);
  const lineOk = dev && Math.abs(dev.loc) < 0.6;
  lamp(ctx, bx, ay + 30, 98, 24, !dev || lineOk ? 'ON LINE' : dev.loc > 0 ? 'LINE ◀' : 'LINE ▶', !!dev, lineOk ? COLORS.good : COLORS.warn);
  const engineBad = !plane.engineRunning || plane.damage.engine > 50;
  lamp(ctx, bx, ay + 60, 98, 24, plane.engineRunning ? 'ENGINE HOT' : 'ENGINE OFF', engineBad, COLORS.bad);
  lamp(ctx, bx, ay + 90, 98, 24, 'BRAKES', !!plane.brakes, COLORS.warn);
  // Levers on the left: throttle, flaps.
  const lx = left - r * 2.1;
  drawLever(ctx, lx, top + 50, h - top - 100, plane.throttle, `THR ${Math.round(plane.throttle * 100)}`, '#1b1b1b');
  drawLever(ctx, lx - 46, top + 50, h - top - 100, plane.flaps / 2, `FLAP ${plane.flaps}`, '#e8e2d6');
  text(ctx, 'VERMILION SHELF SURVEY CO · CALL SIGN SHELF 7', w * 0.5, h - 10, 12, '#8a7864', 'center', FONT_VALUE);
  // Approach deviation last, over the neighbouring dials' bezels.
  drawGlideslopeIndicator(ctx, approachField, plane, left + gap, row1, r, row1 - r - 22);
}
