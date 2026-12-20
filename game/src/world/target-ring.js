// Survey gates: big signal-orange rings standing in the air, the next one lit and pulsing, the ones
// ahead dimmer, the ones flown through turned green. Also the test of whether a flight segment
// passed through a ring.
import { createMeshData, addPanel, addQuad, uploadMesh } from '../render/mesh-builder.js';
import { directionOfHeading, mat4FromBasis, mat4Multiply, mat4Scale, dot, sub } from '../core/math3d.js';

export const RING_RADIUS = 24;

const SEGMENTS = 40;

function addTorus(data, radius, tube, sides, colorAt) {
  const point = (s, t) => {
    const a = (s / SEGMENTS) * Math.PI * 2, b = (t / sides) * Math.PI * 2;
    const r = radius + Math.cos(b) * tube;
    return [Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * tube];
  };
  for (let s = 0; s < SEGMENTS; s += 1) {
    const color = colorAt(s);
    for (let t = 0; t < sides; t += 1) addQuad(data, point(s, t), point(s + 1, t), point(s + 1, t + 1), point(s, t + 1), color);
  }
}

/** A flat band between two radii facing both ways along the ring's axis (the glow layers). */
function addAnnulus(data, inner, outer, color) {
  for (let s = 0; s < SEGMENTS; s += 1) {
    const a0 = (s / SEGMENTS) * Math.PI * 2, a1 = ((s + 1) / SEGMENTS) * Math.PI * 2;
    const p = (r, a) => [Math.cos(a) * r, Math.sin(a) * r, 0];
    addPanel(data, p(inner, a0), p(outer, a0), p(outer, a1), p(inner, a1), color);
  }
}

/**
 * The gate in three meshes: the striped tube, a bright rim of light along its inner and outer
 * edges (drawn self-lit), and a soft glow of see-through bands that fade outward from the tube.
 */
export function buildRingMesh(gl) {
  const tube = createMeshData();
  addTorus(tube, RING_RADIUS, 1.9, 6, (s) => (s % 4 < 2 ? [1, 0.45, 0.08] : [1, 0.93, 0.85]));
  const rim = createMeshData();
  addTorus(rim, RING_RADIUS - 1.75, 0.55, 5, () => [1, 0.97, 0.7]);
  addTorus(rim, RING_RADIUS + 1.75, 0.4, 5, () => [1, 0.85, 0.45]);
  const glows = [3.4, 6.2, 9.5].map((w) => {
    const glow = createMeshData();
    addAnnulus(glow, RING_RADIUS - w, RING_RADIUS + w, [1, 0.8, 0.4]);
    return uploadMesh(gl, glow);
  });
  return { tube: uploadMesh(gl, tube), rim: uploadMesh(gl, rim), glows };
}

/** Model matrix for a ring at { x, y, z, heading } (faces along the heading). */
export function ringMatrix(ring) {
  const forward = directionOfHeading(ring.heading);
  const right = [-forward[2], 0, forward[0]];
  return mat4FromBasis(right, [0, 1, 0], forward, [ring.x, ring.y, ring.z]);
}

/** Draw items for a ring list with the index of the next ring to fly. */
export function ringDraws(meshes, rings, nextIndex, time, eye) {
  const draws = [];
  rings.forEach((ring, index) => {
    const model = ringMatrix(ring);
    // A gate just flown through would wrap the chase camera: hide passed gates close to the eye.
    const near = eye && Math.hypot(ring.x - eye[0], ring.y - eye[1], ring.z - eye[2]) < 300;
    if (index < nextIndex && near) return;
    if (index < nextIndex) draws.push({ mesh: meshes.tube, model: mat4Multiply(model, mat4Scale(0.6, 0.6, 0.6)), tint: [0.3, 1, 0.45], emissive: 0.5 });
    else if (index === nextIndex) {
      // The gate to fly: pulsing, its rim fully self-lit and a soft glow breathing around it.
      const beat = Math.sin(time * 4);
      const pulsed = mat4Multiply(model, mat4Scale(1 + beat * 0.04, 1 + beat * 0.04, 1));
      draws.push({ mesh: meshes.tube, model: pulsed, emissive: 0.75 });
      draws.push({ mesh: meshes.rim, model: pulsed, emissive: 1 });
      meshes.glows.forEach((glow) => draws.push({ mesh: glow, model: pulsed, emissive: 1, alpha: 0.11 + beat * 0.025, transparent: true }));
    } else if (index < nextIndex + 4) {
      draws.push({ mesh: meshes.tube, model, tint: [0.85, 0.8, 0.75], emissive: 0.25 });
      draws.push({ mesh: meshes.rim, model, tint: [0.9, 0.85, 0.75], emissive: 0.6 });
    }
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
