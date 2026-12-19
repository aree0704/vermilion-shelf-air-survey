// Ground zones by height above the river and by slope, shared by the terrain colours and the
// scatter of props so a cottonwood only stands where the ground is painted green:
//   wet      the waterline: darker wet sand under a foam line
//   sand     pale sand banks and bars just above the water
//   riparian the green strip along the river
//   floor    sage scrub on the rest of the valley floor
//   cliff    steep risers and walls, banded red and cream strata
//   rim      the flat terrace tops and plains above, pale and dry
export const ZONE_LIMITS = {
  wet: 0.9,
  sand: 3.4,
  riparian: 16,
  floor: 64,
  cliffSlope: 0.8,
  flatSlope: 0.9,
};

/** Zone of ground at height `h` with face-normal height `ny` (1 = flat) over water level `water`. */
export function zoneOf(h, ny, water) {
  const above = h - water;
  if (above < ZONE_LIMITS.wet) return 'wet';
  if (ny < ZONE_LIMITS.cliffSlope) return 'cliff';
  if (above < ZONE_LIMITS.sand) return 'sand';
  if (above < ZONE_LIMITS.riparian) return 'riparian';
  if (above < ZONE_LIMITS.floor) return 'floor';
  return 'rim';
}

/** Face-normal height of the ground at (x, z) from the heightmap, sampled `e` metres apart. */
export function groundNormalY(heightmap, x, z, e = 6) {
  const dx = (heightmap.heightAt(x + e, z) - heightmap.heightAt(x - e, z)) / (2 * e);
  const dz = (heightmap.heightAt(x, z + e) - heightmap.heightAt(x, z - e)) / (2 * e);
  return 1 / Math.hypot(dx, 1, dz);
}

/** Zone of the ground under (x, z). */
export function zoneAt(heightmap, x, z) {
  return zoneOf(heightmap.heightAt(x, z), groundNormalY(heightmap, x, z), heightmap.waterLevel);
}
