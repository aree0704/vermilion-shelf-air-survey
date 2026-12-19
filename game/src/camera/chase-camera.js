// The chase camera: sits behind and above the aircraft, a little to the side, and follows with a
// soft spring so turns read without the camera ever snapping or fighting the pilot. It leans with
// a fraction of the bank and never drops below the terrain.
import { add, scale, normalize, cross, lerp, clamp } from '../core/math3d.js';

export function createChaseCamera() {
  return { eye: null, up: [0, 1, 0], look: null, fov: 0.95 };
}

/**
 * Update the camera toward its place behind `plane`. `heightAt(x, z)` keeps it above ground.
 * `snap` places it immediately (used on reset and in screenshot scenes).
 */
export function updateChaseCamera(camera, plane, heightAt, dt, snap, framing) {
  const f = framing || {};
  const distance = f.distance || 17;
  const height = f.height || 4.6;
  const side = f.side || 0;
  // Follow the flight path more than the nose, so a stall or slip shows as an angle.
  const speed = Math.hypot(plane.velocity[0], plane.velocity[1], plane.velocity[2]);
  const path = speed > 8 ? normalize(plane.velocity) : plane.forward;
  const heading = normalize([lerp(plane.forward[0], path[0], 0.5), lerp(plane.forward[1], path[1], 0.5) * 0.6, lerp(plane.forward[2], path[2], 0.5)]);
  const flatRight = normalize(cross(heading, [0, 1, 0]));
  let desired = add(add(plane.position, scale(heading, -distance)), [0, height, 0]);
  desired = add(desired, scale(flatRight, side));
  const ground = heightAt(desired[0], desired[2]) + 3;
  if (desired[1] < ground) desired[1] = ground;
  if (!camera.eye || snap) camera.eye = desired;
  else {
    const k = 1 - Math.exp(-dt * 4.5);
    camera.eye = [lerp(camera.eye[0], desired[0], k), lerp(camera.eye[1], desired[1], k), lerp(camera.eye[2], desired[2], k)];
    if (camera.eye[1] < ground) camera.eye[1] = ground;
  }
  const target = add(add(plane.position, scale(plane.forward, f.lookAhead || 14)), [0, f.lookUp || 1.4, 0]);
  camera.target = target;
  // Lean with a third of the bank so the horizon tilts a little in turns.
  const lean = clamp(Math.atan2(-plane.right[1], plane.up[1]), -1.2, 1.2) * 0.33;
  const forwardDir = normalize([target[0] - camera.eye[0], target[1] - camera.eye[1], target[2] - camera.eye[2]]);
  const right = normalize(cross(forwardDir, [0, 1, 0]));
  const up = cross(right, forwardDir);
  camera.up = normalize(add(scale(up, Math.cos(lean)), scale(right, Math.sin(lean))));
  camera.fov = f.fov || 0.95;
  return camera;
}
