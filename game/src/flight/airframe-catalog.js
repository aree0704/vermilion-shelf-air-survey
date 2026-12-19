// The three airframes the pilot can choose on the mission board, and the numbers derived from them
// that the board and HUD print: stall speed with and without flaps, cruise speed, fuel endurance.
import { HERON } from './airframe-heron.js';
import { KESTREL } from './airframe-kestrel.js';
import { CONDOR } from './airframe-condor.js';
import { stallSpeed } from './stall.js';
import { burnRate } from './fuel.js';
import { UNITS } from '../core/config.js';

export const AIRFRAMES = [HERON, KESTREL, CONDOR];

export function airframeById(id) {
  return AIRFRAMES.find((airframe) => airframe.id === id) || HERON;
}

export function airframeIndex(id) {
  return Math.max(0, AIRFRAMES.findIndex((airframe) => airframe.id === id));
}

/** Board figures for an airframe: stall clean and with full flaps, cruise, endurance at cruise. */
export function airframeFigures(airframe) {
  const mass = airframe.emptyMass + airframe.fuel.capacity * 0.5 * airframe.fuel.kgPerLitre;
  return {
    stallClean: Math.round(stallSpeed(mass, 0, 1.12, airframe) * UNITS.knots),
    stallFlaps: Math.round(stallSpeed(mass, 2, 1.12, airframe) * UNITS.knots),
    cruise: Math.round(airframe.cruiseSpeed * UNITS.knots),
    fuel: airframe.fuel.capacity,
    burn: Math.round(burnRate(airframe.cruiseThrottle, airframe.fuel) * 3600),
    endurance: Math.round(airframe.fuel.capacity / burnRate(airframe.cruiseThrottle, airframe.fuel) / 60),
  };
}
