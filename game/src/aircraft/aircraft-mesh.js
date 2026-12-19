// Assembles the aircraft from its parts into GPU meshes, and turns a plane's state (attitude,
// gear, engine speed) into the list of draws the renderer makes each frame.
import { createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { mat4FromBasis, mat4Multiply, mat4RotationX, mat4RotationZ, mat4Translation, mat4Scale } from '../core/math3d.js';
import { addFuselage } from './fuselage.js';
import { addWings } from './wings.js';
import { addTail } from './tail.js';
import { addBlades, addPropDisc, addSpinner, PROP_HUB } from './propeller.js';
import { addLandingGear } from './landing-gear.js';
import { LIVERIES } from './livery.js';

export function buildAircraftMeshes(gl, liveryName) {
  const paint = LIVERIES[liveryName] || LIVERIES.survey;
  const build = (fn) => {
    const data = createMeshData();
    fn(data, paint);
    return uploadMesh(gl, data);
  };
  return {
    body: build((data) => {
      addFuselage(data, paint);
      addWings(data, paint);
      addTail(data, paint);
    }),
    gear: build(addLandingGear),
    spinner: build(addSpinner),
    blades: build(addBlades),
    disc: build(addPropDisc),
  };
}

/** The aircraft's model matrix from its basis vectors and position. */
export function aircraftMatrix(plane) {
  return mat4FromBasis(plane.right, plane.up, plane.forward, plane.position);
}

/**
 * Draw list for one aircraft. `gear` runs 0 (up) to 1 (down); `propAngle` is the blade angle;
 * `rpm` 0..1 fades the blur disc in.
 */
export function aircraftDraws(meshes, plane, options) {
  const model = aircraftMatrix(plane);
  const draws = [{ mesh: meshes.body, model, tint: options.tint }];
  const gear = plane.gearPosition;
  if (gear > 0.02) {
    // Retracting folds the legs up into the belly: shrink in height and lift.
    const fold = mat4Multiply(mat4Translation(0, (1 - gear) * 0.9, 0), mat4Scale(1, 0.15 + gear * 0.85, 1));
    draws.push({ mesh: meshes.gear, model: mat4Multiply(model, fold), tint: options.tint });
  }
  const hub = mat4Multiply(model, mat4Translation(PROP_HUB[0], PROP_HUB[1], PROP_HUB[2]));
  draws.push({ mesh: meshes.spinner, model: mat4Multiply(hub, mat4RotationZ(options.propAngle)), tint: options.tint });
  draws.push({ mesh: meshes.blades, model: mat4Multiply(hub, mat4RotationZ(options.propAngle)), tint: options.tint });
  if (options.rpm > 0.35) draws.push({ mesh: meshes.disc, model: hub, alpha: Math.min(0.28, (options.rpm - 0.35) * 0.6), emissive: 0.4, transparent: true });
  return draws;
}

/** Tilt helper for static displays (title screen, shape check). */
export function displayMatrix(yaw, pitch, position) {
  return mat4Multiply(mat4Translation(position[0], position[1], position[2]), mat4Multiply(mat4RotationX(pitch), mat4RotationZ(yaw)));
}
