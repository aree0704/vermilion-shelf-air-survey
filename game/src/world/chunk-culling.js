// Which square ground chunks a frame needs: inside the view frustum (when the view carries one),
// otherwise not wholly behind the camera, and never beyond a reach. `view` is
// { eye, forward, planes } with forward a level unit [x, z] and planes from render/frustum.js.
import { boxVisible } from '../render/frustum.js';

/**
 * True if the chunk with corner (x0, z0), side `size` and height range minY..maxY may be seen
 * from `view` within `reach` metres.
 */
export function chunkVisible(view, x0, z0, size, reach, minY = -100, maxY = 1500) {
  const cx = x0 + size / 2, cz = z0 + size / 2;
  const dx = cx - view.eye[0], dz = cz - view.eye[2];
  const radius = size * 0.71;
  if (reach !== undefined && Math.hypot(dx, dz) - radius > reach) return false;
  if (view.planes) return boxVisible(view.planes, [x0, minY, z0], [x0 + size, maxY, z0 + size]);
  if (!view.forward) return true;
  return dx * view.forward[0] + dz * view.forward[1] > -radius - 40;
}

/** Ground distance from the eye to the nearest point of a chunk. */
export function chunkDistance(view, x0, z0, size) {
  const dx = Math.max(x0 - view.eye[0], 0, view.eye[0] - (x0 + size));
  const dz = Math.max(z0 - view.eye[2], 0, view.eye[2] - (z0 + size));
  return Math.hypot(dx, dz);
}
