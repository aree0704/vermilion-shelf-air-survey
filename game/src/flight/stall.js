// The wing's lift curve and the stall: lift rises with angle of attack up to the critical angle
// (lower with flaps out), then breaks away. Also the warning margin the horn and HUD use, and
// the buffet shake felt approaching the break.
import { AIRFRAME } from '../core/config.js';
import { clamp } from '../core/math3d.js';

/** Critical angle of attack for a flap setting (0, 1, 2). */
export function stallAngle(flaps, af = AIRFRAME) {
  return af.stallAlpha - af.flapStallShift[flaps];
}

/** Lift coefficient at angle of attack `alpha` (radians) with `flaps` set, for airframe `af`. */
export function liftCoefficient(alpha, flaps, af = AIRFRAME) {
  const critical = stallAngle(flaps, af);
  const base = af.liftAtZero + af.flapLift[flaps];
  if (alpha < -0.25) return base + af.liftSlope * -0.25;
  if (alpha <= critical) return base + af.liftSlope * alpha;
  const peak = base + af.liftSlope * critical;
  // Past the break the lift collapses to about 55 % of peak and stays there.
  const past = alpha - critical;
  return peak * (0.55 + 0.45 * Math.exp(-past * 18));
}

/** 0 well below the stall, rising to 1 at the critical angle (drives horn, HUD and buffet). */
export function stallWarning(alpha, flaps, af = AIRFRAME) {
  const critical = stallAngle(flaps, af);
  return clamp((alpha - (critical - 0.07)) / 0.07, 0, 1);
}

/** True once the wing has stalled; it unstalls only after the nose drops below the angle again. */
export function updateStallState(plane, flaps) {
  const af = plane.airframe || AIRFRAME;
  const critical = stallAngle(flaps, af);
  if (!plane.stalled && plane.alpha > critical && plane.airspeed > 5) plane.stalled = true;
  else if (plane.stalled && plane.alpha < critical - 0.04) plane.stalled = false;
  plane.stall = stallWarning(plane.alpha, flaps, af);
  plane.buffet = plane.stalled ? 1 : plane.stall * 0.6;
  return plane.stalled;
}

/** Stall speed in m/s for a mass, flap setting and air density, in level flight. */
export function stallSpeed(mass, flaps, density, af = AIRFRAME) {
  const clMax = af.liftAtZero + af.flapLift[flaps] + af.liftSlope * stallAngle(flaps, af);
  return Math.sqrt((2 * mass * 9.81) / (density * af.wingArea * clMax));
}
