// Damage to the three systems that matter: the engine (less power, then failure), the airframe
// (overstress from pulling too hard, failure at 100 %) and the gear (hard landings). Damage
// carries through a sortie and changes how the aircraft flies.
import { LIMITS } from '../core/config.js';
import { clamp } from '../core/math3d.js';

export const SYSTEMS = ['engine', 'airframe', 'gear'];

/** Add `amount` percent to one system; returns true if it just failed (reached 100). */
export function addDamage(plane, system, amount) {
  const before = plane.damage[system];
  plane.damage[system] = clamp(before + amount, 0, 100);
  return before < 100 && plane.damage[system] >= 100;
}

/** Overstress: loading past the limit bends the airframe; past the structural limit it fails. */
export function checkOverstress(plane, dt) {
  const events = [];
  // Each airframe has its own load limit: the trainer bends first, the twin last.
  const limit = (plane.airframe && plane.airframe.overstressG) || LIMITS.overstressG;
  if (plane.gForce > limit) {
    const failed = addDamage(plane, 'airframe', (plane.gForce - limit) * 30 * dt);
    events.push('overstress');
    if (failed || plane.gForce > LIMITS.structuralG) events.push('structural-failure');
  }
  if (plane.gForce < -2.2) {
    if (addDamage(plane, 'airframe', (-2.2 - plane.gForce) * 30 * dt)) events.push('structural-failure');
    events.push('overstress');
  }
  return events;
}

/** Engine thrust multiplier from engine damage (a hurt engine loses power, then quits). */
export function enginePowerFactor(plane) {
  if (plane.damage.engine >= 100) return 0;
  return 1 - plane.damage.engine / 160;
}

/** Control authority multiplier from airframe damage (bent skins and cables answer slower). */
export function controlFactor(plane) {
  return 1 - plane.damage.airframe / 220;
}

/** Overall condition 0..100 for the HUD summary. */
export function overallCondition(plane) {
  const worst = Math.max(plane.damage.engine, plane.damage.airframe, plane.damage.gear);
  return 100 - worst;
}

/** Plain-words status of a system for the systems panel. */
export function systemStatus(value) {
  if (value >= 100) return 'FAILED';
  if (value >= 60) return 'CRITICAL';
  if (value >= 25) return 'DAMAGED';
  if (value > 0) return 'WORN';
  return 'OK';
}
