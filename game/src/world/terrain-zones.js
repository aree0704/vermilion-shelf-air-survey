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

// The other regions keep the same zone names with their own heights: on the coast the sand zone
// is the beach, riparian is the dune grass and floor the green hills; on the plains the water's
// edge is a thin muddy bank and everything above the meadow strip is farmland.
const ZONE_SETS = {
  mesa: ZONE_LIMITS,
  coast: { wet: 0.5, sand: 3.6, riparian: 8, floor: 46, cliffSlope: 0.72, flatSlope: 0.84 },
  grass: { wet: 0.6, sand: 1.4, riparian: 5, floor: 30, cliffSlope: 0.7, flatSlope: 0.82 },
};

export function zoneLimits(look) {
  return ZONE_SETS[look] || ZONE_LIMITS;
}

/** Zone of ground at height `h` with face-normal height `ny` (1 = flat) over water level `water`. */
export function zoneOf(h, ny, water, limits = ZONE_LIMITS) {
  const above = h - water;
  if (above < limits.wet) return 'wet';
  if (ny < limits.cliffSlope) return 'cliff';
  if (above < limits.sand) return 'sand';
  if (above < limits.riparian) return 'riparian';
  if (above < limits.floor) return 'floor';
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
  return zoneOf(heightmap.heightAt(x, z), groundNormalY(heightmap, x, z), heightmap.waterLevel, heightmap.zones);
}
