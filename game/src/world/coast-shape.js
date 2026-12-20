// The Saltwind Coast: open sea to the west, a sandy beach with dunes along a curving shore, green
// hills inland, a cliffed headland with the lighthouse on its tip and a bay with the harbour town.
// The shoreline is fixed (not seeded) so missions, the town and the strip can be laid out on it.
import { clamp, lerp, smoothstep } from '../core/math3d.js';
import { fbm, ridged, valueNoise } from '../core/random.js';

export const SEA_LEVEL = 0;
export const HEADLAND = { z: -2300, reach: 1700, width: 700 };
export const BAY = { z: 1900, depth: 700, width: 650 };

const gauss = (t) => Math.exp(-t * t);

/** World x of the waterline at world z (sea to the west, land to the east). */
export function coastX(z) {
  return -900 + 520 * Math.sin(z / 2600 + 0.7) + 200 * Math.sin(z / 830)
    - HEADLAND.reach * gauss((z - HEADLAND.z) / HEADLAND.width)
    + BAY.depth * gauss((z - BAY.z) / BAY.width);
}

/** How much of the headland's cliff plateau applies at world z (0..1). */
export function headlandShare(z) {
  return gauss((z - HEADLAND.z) / (HEADLAND.width * 1.05));
}

/** Signed distance to the shore, measured square to it: + inland, - out to sea. */
export function shoreDistance(x, z) {
  const slope = (coastX(z + 20) - coastX(z - 20)) / 40;
  return (x - coastX(z)) / Math.sqrt(1 + slope * slope);
}

/** Unit vector pointing straight out to sea at world z, as [dx, dz]. */
export function seaward(z) {
  const slope = (coastX(z + 20) - coastX(z - 20)) / 40;
  const len = Math.sqrt(1 + slope * slope);
  return [-1 / len, slope / len];
}

/** Fixed places on the coast. */
export const HARBOUR = { x: coastX(BAY.z) + 210, z: BAY.z, radius: 430 };
export const LIGHTHOUSE = { x: coastX(HEADLAND.z) + 70, z: HEADLAND.z };
/** The pier runs from the quay straight out to sea. */
export const PIER = { x: coastX(BAY.z + 120) + 10, z: BAY.z + 120, length: 190 };

/** Mail stops for the lighthouse run, in flying order, and where the dinghy is adrift. */
export const MAIL_STOPS = [
  { name: 'DUNE COTTAGES', x: coastX(-1100) + 170, z: -1100 },
  { name: 'HARBOUR QUAY', x: HARBOUR.x + 20, z: HARBOUR.z - 40 },
  { name: 'CAPE WREN FARM', x: -1450, z: -2010 },
  { name: 'LIGHTHOUSE', x: LIGHTHOUSE.x + 95, z: LIGHTHOUSE.z + 30 },
];
export const DINGHY_START = { x: coastX(-600) - 1700, z: -600 };

/** True near a spot the missions use, where no scenery may stand. */
export function nearMissionSpot(x, z, r) {
  return MAIL_STOPS.some((s) => Math.hypot(x - s.x, z - s.z) < r);
}

/** Height of the coast at (x, z), defined everywhere. */
export function coastHeight(x, z, seed) {
  const d = shoreDistance(x, z);
  const head = headlandShare(z);
  if (d < 0) {
    // The sea floor: a shallow shelf with sand bars off the beach, deeper under the cliffs.
    let h = Math.max(-42, d * 0.05);
    h += (valueNoise(x / 90, z / 160, seed + 61) - 0.5) * 2.2 * smoothstep(-320, -60, d);
    h -= head * smoothstep(0, -80, d) * 12;
    return h - 0.7;
  }
  const beach = Math.min(d, 140) * 0.03;
  const hills = smoothstep(110, 1600, d) * (30 + fbm(x / 2400, z / 2400, seed, 4) * 190 + ridged(x / 800, z / 800, seed + 5, 3) * 26);
  let h = beach + hills - 0.7;
  // Dunes behind the beach.
  h += smoothstep(50, 100, d) * smoothstep(240, 150, d) * valueNoise(x / 42, z / 42, seed + 9) * 3.2;
  // The headland: a plateau standing straight up out of the sea.
  if (head > 0.02) {
    const top = 64 + fbm(x / 900, z / 900, seed + 13, 3) * 34;
    const cliff = top * smoothstep(-6, 40, d) + smoothstep(40, 900, d) * 30;
    h = lerp(h, Math.max(h, cliff), smoothstep(0.12, 0.55, head));
  }
  // The harbour town sits on low, nearly level ground around the bay.
  const town = gauss(Math.hypot(x - HARBOUR.x, z - HARBOUR.z) / HARBOUR.radius);
  if (town > 0.02) h = lerp(h, Math.min(h, 2.6 + clamp(d - 40, 0, 400) * 0.012), smoothstep(0.1, 0.7, town));
  return h;
}
