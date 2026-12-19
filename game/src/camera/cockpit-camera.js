// The cockpit camera: the pilot's eye in the left seat, looking over the cowling along the nose
// and rolling with the aircraft, with a small head-look offset from the mouse or arrow keys.
import { add, scale, rotateAround } from '../core/math3d.js';

export const PILOT_EYE = [-0.28, 0.82, -1.25];

export function cockpitCamera(plane, look) {
  const eye = add(add(add(plane.position, scale(plane.right, PILOT_EYE[0])), scale(plane.up, PILOT_EYE[1])), scale(plane.forward, -PILOT_EYE[2]));
  // The pilot looks a few degrees down over the cowling, where the runway sits on final.
  let forward = rotateAround(plane.forward, plane.right, -0.1);
  if (look && (look.yaw || look.pitch)) {
    forward = rotateAround(forward, plane.up, -look.yaw);
    forward = rotateAround(forward, plane.right, look.pitch);
  }
  // A little buffet shake reaches the pilot's head.
  const shake = plane.buffet * 0.05 * Math.sin(plane.time * 41);
  const target = add(add(eye, scale(forward, 50)), scale(plane.up, shake * 50));
  return { eye, target, up: plane.up, fov: 1.15, near: 0.2 };
}
