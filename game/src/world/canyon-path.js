// The Vermilion Canyon: a river gorge winding north-south through the shelf. Its centre line is
// fixed (not seeded) so missions can be laid out along it; the seed only changes the rock.

export const CANYON = {
  floorHalfWidth: 150,
  wallHalfWidth: 640,
  riverLevel: 34,
};

/** World x of the canyon's centre line at world z. */
export function canyonCenterX(z) {
  return Math.sin(z / 1650 + 0.6) * 820 + Math.sin(z / 610 + 2.1) * 210;
}

/** Unit direction of the canyon (pointing north, -z) at world z, as [dx, dz]. */
export function canyonDirection(z) {
  const dz = -20;
  const dx = canyonCenterX(z + dz) - canyonCenterX(z);
  const len = Math.hypot(dx, dz);
  return [dx / len, dz / len];
}

/** Horizontal distance from (x, z) to the centre line, measured across the canyon. */
export function distanceFromCanyon(x, z) {
  return Math.abs(x - canyonCenterX(z));
}
