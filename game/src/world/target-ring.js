// Survey gates: big signal-orange rings standing in the air, the next one lit and pulsing, the ones
// ahead dimmer, the ones flown through turned green. Also the test of whether a flight segment
// passed through a ring.
import { createMeshData, addQuad, uploadMesh } from '../render/mesh-builder.js';
import { directionOfHeading, mat4FromBasis, mat4Multiply, mat4Scale, dot, sub } from '../core/math3d.js';

export const RING_RADIUS = 24;

export function buildRingMesh(gl) {
  const data = createMeshData();
  const segments = 28, sides = 6, tube = 1.9;
  const point = (s, t) => {
    const a = (s / segments) * Math.PI * 2, b = (t / sides) * Math.PI * 2;
    const r = RING_RADIUS + Math.cos(b) * tube;
    return [Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * tube];
  };
  for (let s = 0; s < segments; s += 1) {
    const stripe = s % 4 < 2 ? [1, 0.45, 0.08] : [1, 0.93, 0.85];
    for (let t = 0; t < sides; t += 1) addQuad(data, point(s, t), point(s + 1, t), point(s + 1, t + 1), point(s, t + 1), stripe);
  }
  return uploadMesh(gl, data);
}

/** Model matrix for a ring at { x, y, z, heading } (faces along the heading). */
export function ringMatrix(ring) {
  const forward = directionOfHeading(ring.heading);
  const right = [-forward[2], 0, forward[0]];
  return mat4FromBasis(right, [0, 1, 0], forward, [ring.x, ring.y, ring.z]);
}

/** Draw items for a ring list with the index of the next ring to fly. */
export function ringDraws(mesh, rings, nextIndex, time, eye) {
  const draws = [];
  rings.forEach((ring, index) => {
    const model = ringMatrix(ring);
    // A gate just flown through would wrap the chase camera: hide passed gates close to the eye.
    const near = eye && Math.hypot(ring.x - eye[0], ring.y - eye[1], ring.z - eye[2]) < 300;
    if (index < nextIndex && near) return;
    if (index < nextIndex) draws.push({ mesh, model: mat4Multiply(model, mat4Scale(0.6, 0.6, 0.6)), tint: [0.3, 1, 0.45], emissive: 0.5 });
    else if (index === nextIndex) {
      const pulse = 1 + Math.sin(time * 4) * 0.04;
      draws.push({ mesh, model: mat4Multiply(model, mat4Scale(pulse, pulse, pulse)), emissive: 0.75 });
    } else if (index < nextIndex + 4) draws.push({ mesh, model, tint: [0.85, 0.8, 0.75], emissive: 0.25 });
  });
  return draws;
}

/** Did the segment from `a` to `b` cross the ring's plane inside its radius? Returns miss distance. */
export function ringCrossing(ring, a, b) {
  const normal = directionOfHeading(ring.heading);
  const center = [ring.x, ring.y, ring.z];
  const da = dot(sub(a, center), normal);
  const db = dot(sub(b, center), normal);
  if (da > 0 || db < 0) return null;
  const t = da / (da - db);
  const hit = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  return Math.hypot(hit[0] - center[0], hit[1] - center[1], hit[2] - center[2]);
}
