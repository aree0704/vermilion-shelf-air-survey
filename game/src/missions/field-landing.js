// Shared rules for missions that end with a landing on a named strip: score the touchdown on that
// strip, finish when the aircraft stops (on that strip = success), and the approach HUD line
// with the distance to the threshold, the runway number and the glide-path guide.
import { getAirfield, runwayWorld } from '../world/airfields.js';
import { scoreLanding } from '../flight/landing-score.js';
import { approachGuide } from '../flight/autopilot.js';
import { runwayUnder } from '../flight/ground-contact.js';

/** Runway number painted on the threshold, from the strip heading. */
export function runwayNumber(field) {
  return String(Math.round(((field.heading * 57.2958 + 360) % 360) / 10) || 36).padStart(2, '0');
}

/**
 * Watch touchdowns and the stop for a landing on `fieldId` (or any strip when `anyField`).
 * Calls `onDone(landing, field)` once when stopped on a correct strip; fails the sortie otherwise.
 * Returns true while still in progress.
 */
export function watchLanding(state, ctx, fieldId, onDone, anyField) {
  const plane = ctx.plane;
  if (ctx.events.includes('touchdown')) {
    const record = plane.lastTouchdown;
    if (record.field && (anyField || record.field.id === fieldId)) {
      state.landing = scoreLanding(record);
      state.landedAt = record.field;
      ctx.message(`TOUCHDOWN ${Math.round(record.fpm)} FPM · GRADE ${state.landing.grade}`, state.landing.points >= 50 ? 'good' : 'warn');
    } else ctx.message('TOUCHDOWN OFF THE STRIP', 'warn');
  }
  if (ctx.events.includes('stopped') && (state.landing || !plane.engineRunning || state.airborne)) {
    const under = runwayUnder(plane.position[0], plane.position[2]);
    if (under && (anyField || under.field.id === fieldId) && state.landing) onDone(state.landing, under.field);
    else ctx.finish('failed', under ? `STOPPED AT ${under.field.name}` : 'STOPPED OFF THE STRIP');
    return false;
  }
  return true;
}

/** HUD pieces for an approach to `field`: threshold point, distance and the glide guide. */
export function approachHud(field, plane) {
  const guide = approachGuide(field, plane.position[0], plane.position[2]);
  const [tx, tz] = runwayWorld(field, -field.length / 2, 0);
  const distance = Math.hypot(tx - plane.position[0], tz - plane.position[2]);
  return { guide, distance, threshold: [tx, field.elevation + 30, tz], label: `${field.name.split(' ')[0]} RWY ${runwayNumber(field)}` };
}

/** Score lines for a landing card, or a single line when there was none. */
export function landingLines(landing, where) {
  return landing ? landing.items.map((item) => [item.label, `${item.value}  ${item.points}/${item.max}`]) : [['LANDING', `NONE AT ${where}`]];
}

export { getAirfield };
