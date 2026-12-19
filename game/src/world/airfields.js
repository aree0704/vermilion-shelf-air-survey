// The airstrips of the shelf: where they lie, which way they point and how long they are. The
// heightmap flattens a pad under each one and the runway mesh paints it.
import { directionOfHeading } from '../core/math3d.js';

export const AIRFIELDS = [
  { id: 'vermilion', name: 'VERMILION FIELD', x: 2700, z: 2300, heading: 0, length: 1100, width: 32, surface: 'asphalt', lights: true },
  { id: 'kettle', name: 'KETTLE MESA STRIP', x: -2900, z: -1600, heading: 1.05, length: 560, width: 22, surface: 'gravel', lights: true },
  { id: 'saltpan', name: 'SALTPAN STRIP', x: 3300, z: -4200, heading: 3.6, length: 800, width: 28, surface: 'asphalt', lights: true },
];

export function getAirfield(id) {
  return AIRFIELDS.find((field) => field.id === id) || AIRFIELDS[0];
}

/** Runway-local coordinates of a world point: along (from centre, + toward the far end), across (+ right). */
export function runwayLocal(field, x, z) {
  const forward = directionOfHeading(field.heading);
  const dx = x - field.x;
  const dz = z - field.z;
  const along = dx * forward[0] + dz * forward[2];
  const across = dx * -forward[2] + dz * forward[0];
  return { along, across };
}

/** World point from runway-local coordinates. */
export function runwayWorld(field, along, across) {
  const forward = directionOfHeading(field.heading);
  return [field.x + forward[0] * along - forward[2] * across, field.z + forward[2] * along + forward[0] * across];
}

/** The landing threshold (approach end) of a runway in world x/z. */
export function runwayThreshold(field) {
  return runwayWorld(field, -field.length / 2, 0);
}
