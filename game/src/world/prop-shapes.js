// Small low-poly building blocks shared by the scattered props: a faceted blob (tree crowns,
// shrubs, boulders) and a Y-axis rotation for placing things along a heading.

/**
 * A faceted blob centred at (cx, cy, cz) with radii rx, ry, rz: a ring of `sides` points around the
 * middle joined to a top and a bottom point, each point jittered by `random` for a natural shape.
 */
export function addBlob(data, addTriangle, cx, cy, cz, rx, ry, rz, sides, color, random, topColor) {
  const jitter = () => 0.8 + random() * 0.4;
  const top = [cx + (random() - 0.5) * rx * 0.3, cy + ry * jitter(), cz + (random() - 0.5) * rz * 0.3];
  const bottom = [cx, cy - ry * 0.7, cz];
  const ring = [];
  for (let i = 0; i < sides; i += 1) {
    const a = (i / sides) * Math.PI * 2 + random() * 0.4;
    const k = jitter();
    ring.push([cx + Math.cos(a) * rx * k, cy + (random() - 0.5) * ry * 0.3, cz - Math.sin(a) * rz * k]);
  }
  for (let i = 0; i < sides; i += 1) {
    const p = ring[i], q = ring[(i + 1) % sides];
    addTriangle(data, top, p, q, topColor || color);
    addTriangle(data, bottom, q, p, color);
  }
}

/** Shade a colour by `k` with a little random variation per channel. */
export function vary(color, random, amount = 0.08) {
  const k = 1 + (random() - 0.5) * amount * 2;
  return [color[0] * k * (1 + (random() - 0.5) * amount), color[1] * k, color[2] * k * (1 + (random() - 0.5) * amount)];
}

/** A 4x4 matrix turning about +Y to `heading` (0 = north, clockwise) and moving to (x, y, z). */
export function placeAt(x, y, z, heading) {
  const c = Math.cos(-heading), s = Math.sin(-heading);
  const m = new Float32Array(16);
  m[0] = c; m[2] = -s; m[5] = 1; m[8] = s; m[10] = c; m[15] = 1;
  m[12] = x; m[13] = y; m[14] = z;
  return m;
}
