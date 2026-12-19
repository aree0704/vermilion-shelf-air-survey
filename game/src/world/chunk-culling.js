// Which square ground chunks a frame needs: none wholly behind the camera, none beyond a reach.
// `view` is { eye, forward } with forward a level unit [x, z] (or null to keep every chunk).

/** True if the chunk with corner (x0, z0) and side `size` may be seen from `view` within `reach`. */
export function chunkVisible(view, x0, z0, size, reach) {
  const cx = x0 + size / 2, cz = z0 + size / 2;
  const dx = cx - view.eye[0], dz = cz - view.eye[2];
  const radius = size * 0.71;
  if (reach !== undefined && Math.hypot(dx, dz) - radius > reach) return false;
  if (!view.forward) return true;
  return dx * view.forward[0] + dz * view.forward[1] > -radius - 40;
}
