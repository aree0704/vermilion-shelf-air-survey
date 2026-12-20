// View-frustum culling: the six planes of a view-projection matrix, and a test whether an
// axis-aligned box can be seen at all (used to skip terrain and prop chunks off screen).

/** Planes [a, b, c, d] (inside where a x + b y + c z + d >= 0) of a column-major matrix. */
export function frustumPlanes(m) {
  const row = (r) => [m[r], m[4 + r], m[8 + r], m[12 + r]];
  const r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3);
  const plane = (s, r) => [r3[0] + s * r[0], r3[1] + s * r[1], r3[2] + s * r[2], r3[3] + s * r[3]];
  return [plane(1, r0), plane(-1, r0), plane(1, r1), plane(-1, r1), plane(1, r2), plane(-1, r2)];
}

/** False only when the box (min, max corners) lies wholly outside one plane. */
export function boxVisible(planes, min, max) {
  for (const [a, b, c, d] of planes) {
    const x = a > 0 ? max[0] : min[0];
    const y = b > 0 ? max[1] : min[1];
    const z = c > 0 ? max[2] : min[2];
    if (a * x + b * y + c * z + d < 0) return false;
  }
  return true;
}
