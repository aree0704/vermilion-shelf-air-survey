// Fuel: the engine burns more the harder it is pushed; the tanks run low, the engine coughs, and
// then it quits and the sortie becomes a glide. Also the endurance estimate the gauge shows.
// Tank size and burn rates belong to the airframe: the trainer sips, the twin drinks.
import { FUEL } from '../core/config.js';

/** The fuel numbers of the plane's airframe (capacity, idleBurn, fullBurn, lowFraction). */
export function fuelSpec(plane) {
  return (plane && plane.airframe && plane.airframe.fuel) || FUEL;
}

/** Litres per second at a throttle setting. */
export function burnRate(throttle, spec = FUEL) {
  return spec.idleBurn + (spec.fullBurn - spec.idleBurn) * Math.pow(throttle, 1.4);
}

/** Burn fuel for `dt` seconds; returns events: 'low-fuel' once, 'fuel-out' once. */
export function burnFuel(plane, dt) {
  const events = [];
  if (!plane.engineRunning || plane.fuel <= 0) return events;
  const spec = fuelSpec(plane);
  const before = plane.fuel;
  plane.fuel = Math.max(0, plane.fuel - burnRate(plane.throttle, spec) * dt);
  const low = spec.capacity * spec.lowFraction;
  if (before > low && plane.fuel <= low) events.push('low-fuel');
  if (plane.fuel <= 0) {
    plane.engineRunning = false;
    events.push('fuel-out');
  }
  return events;
}

/** True while the fuel is under the low-fuel line. */
export function isFuelLow(plane) {
  const spec = fuelSpec(plane);
  return plane.fuel <= spec.capacity * spec.lowFraction;
}

/** Fraction of the tank left, 0..1. */
export function fuelFraction(plane) {
  return plane.fuel / fuelSpec(plane).capacity;
}

/** Seconds of flight left at the present throttle. */
export function enduranceSeconds(plane) {
  return plane.fuel / burnRate(Math.max(plane.throttle, 0.05), fuelSpec(plane));
}

/** Engine power factor from fuel: the engine coughs in the last few litres. */
export function fuelPowerFactor(plane, time) {
  if (plane.fuel <= 0) return 0;
  if (plane.fuel > 3) return 1;
  return Math.sin(time * 9) > -0.2 ? 1 : 0.15;
}
