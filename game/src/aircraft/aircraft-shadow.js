// The aircraft's shadow on the ground: a flat dark silhouette of the type (wing, fuselage,
// tailplane, nacelles) laid on the terrain under the aircraft, fading with height. It is the best
// cue for judging height in the flare.
import { addQuad, createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { mat4FromBasis, normalize, cross } from '../core/math3d.js';
import { GEAR_HEIGHT } from './landing-gear.js';

/** Shadow mesh from a model's [x0, x1, z0, z1] silhouette rectangles. */
export function buildShadowMesh(gl, rectangles) {
  const data = createMeshData();
  const c = [0.05, 0.03, 0.02];
  for (const [x0, x1, z0, z1] of rectangles) addQuad(data, [x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], c);
  return uploadMesh(gl, data);
}

/** A shadow draw under `plane`, or null when it is too high for a shadow to read. */
export function shadowDraw(mesh, plane, heightmap) {
  const ground = Math.max(heightmap.heightAt(plane.position[0], plane.position[2]), heightmap.waterLevel);
  const height = plane.position[1] - GEAR_HEIGHT - ground;
  if (height > 220) return null;
  const forward = normalize([plane.forward[0], 0, plane.forward[2]]);
  const right = normalize(cross(forward, [0, 1, 0]));
  const model = mat4FromBasis(right, [0, 1, 0], forward, [plane.position[0], ground + 0.45, plane.position[2]]);
  return { mesh, model, transparent: true, alpha: 0.42 * (1 - height / 220), emissive: 1 };
}
