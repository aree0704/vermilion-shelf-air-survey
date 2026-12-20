// Assembles an aircraft type from its model file into GPU meshes, and turns a plane's state
// (attitude, gear, engine speed) into the list of draws the renderer makes each frame. Three
// types: the Heron utility, the Kestrel trainer and the Condor twin (two propellers).
import { createMeshData, uploadMesh } from '../render/mesh-builder.js';
import { mat4FromBasis, mat4Multiply, mat4RotationX, mat4RotationZ, mat4Translation, mat4Scale } from '../core/math3d.js';
import { addBlades, addPropDisc, addSpinner } from './propeller.js';
import { HERON_MODEL } from './heron-model.js';
import { KESTREL_MODEL } from './kestrel-model.js';
import { CONDOR_MODEL } from './condor-model.js';
import { LIVERIES } from './livery.js';
import { addNavHalos, addNavLamps } from './airframe-details.js';

export const AIRCRAFT_MODELS = { heron: HERON_MODEL, kestrel: KESTREL_MODEL, condor: CONDOR_MODEL };

export function buildAircraftMeshes(gl, modelName, liveryName) {
  const model = AIRCRAFT_MODELS[modelName] || HERON_MODEL;
  const paint = LIVERIES[liveryName] || LIVERIES.survey;
  const build = (fn) => {
    const data = createMeshData();
    fn(data, paint);
    return uploadMesh(gl, data);
  };
  return {
    model,
    body: build((data) => model.body(data, paint)),
    gear: build((data) => model.gear(data, paint)),
    glass: model.glass ? build((data) => model.glass(data, paint)) : null,
    lamps: model.lights ? build((data) => addNavLamps(data, model.lights)) : null,
    halos: model.lights ? build((data) => addNavHalos(data, model.lights)) : null,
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
 * `rpm` 0..1 fades the blur disc in. Twins spin their two propellers in opposite senses.
 */
export function aircraftDraws(meshes, plane, options) {
  const model = aircraftMatrix(plane);
  const draws = [{ mesh: meshes.body, model, tint: options.tint }];
  const gear = meshes.model.foldingGear ? plane.gearPosition : 1;
  if (gear > 0.02) {
    // Retracting folds the legs up into the belly: shrink in height and lift.
    const fold = mat4Multiply(mat4Translation(0, (1 - gear) * 0.9, 0), mat4Scale(1, 0.15 + gear * 0.85, 1));
    draws.push({ mesh: meshes.gear, model: mat4Multiply(model, fold), tint: options.tint });
  }
  const s = meshes.model.propScale;
  meshes.model.hubs.forEach((at, index) => {
    const hub = mat4Multiply(mat4Multiply(model, mat4Translation(at[0], at[1], at[2])), mat4Scale(s, s, s));
    const spin = mat4RotationZ(index % 2 ? -options.propAngle : options.propAngle);
    draws.push({ mesh: meshes.spinner, model: mat4Multiply(hub, spin), tint: options.tint });
    draws.push({ mesh: meshes.blades, model: mat4Multiply(hub, spin), tint: options.tint });
    if (options.rpm > 0.35) draws.push({ mesh: meshes.disc, model: hub, alpha: Math.min(0.28, (options.rpm - 0.35) * 0.6), emissive: 0.4, transparent: true });
  });
  // See-through glass over the crew, self-lit navigation lamps, and their soft halos, which
  // pulse gently with time.
  if (meshes.glass) draws.push({ mesh: meshes.glass, model, alpha: 0.42, specular: 1, transparent: true });
  if (meshes.lamps) {
    draws.push({ mesh: meshes.lamps, model, emissive: 1 });
    const pulse = options.time === undefined ? 1 : 0.6 + 0.4 * Math.abs(Math.sin(options.time * 3.1));
    draws.push({ mesh: meshes.halos, model, emissive: 1, alpha: 0.2 * pulse, transparent: true });
  }
  return draws;
}

/** Tilt helper for static displays (title screen, shape check). */
export function displayMatrix(yaw, pitch, position) {
  return mat4Multiply(mat4Translation(position[0], position[1], position[2]), mat4Multiply(mat4RotationX(pitch), mat4RotationZ(yaw)));
}
