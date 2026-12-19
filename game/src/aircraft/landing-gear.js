// Retractable tricycle gear: a nose leg under the cowling and two main legs on stub sponsons,
// each with a tyre and hub. Built hanging down; the renderer folds it up when retracted.
import { addBox, addCylinder, withTransform } from '../render/mesh-builder.js';
import { mat4Multiply, mat4RotationZ, mat4Translation } from '../core/math3d.js';
import { addStrut } from './wings.js';

/** Height of the wheel bottoms below the aircraft origin when the gear is down. */
export const GEAR_HEIGHT = 1.5;

function addWheel(data, center, radius, width, paint) {
  withTransform(data, mat4Multiply(mat4Translation(center[0], center[1], center[2]), mat4RotationZ(Math.PI / 2)), () => {
    addCylinder(data, [0, 0, 0], radius, -width / 2, width / 2, 10, paint.tyre);
    addCylinder(data, [0, 0, 0], radius * 0.45, -width / 2 - 0.02, width / 2 + 0.02, 8, paint.metal);
  });
}

export function addLandingGear(data, paint) {
  // Nose leg.
  addStrut(data, [0, -0.45, -3.3], [0, -1.2, -3.35], 0.05, paint.metal);
  addWheel(data, [0, -1.22, -3.35], 0.28, 0.16, paint);
  addBox(data, [0, -1.0, -3.35], [0.24, 0.05, 0.5], paint.body);
  // Main legs on sponsons.
  for (const side of [-1, 1]) {
    addBox(data, [side * 0.75, -0.42, 0.1], [0.5, 0.18, 0.9], paint.belly);
    addStrut(data, [side * 0.95, -0.48, 0.1], [side * 1.3, -1.14, 0.12], 0.06, paint.metal);
    addWheel(data, [side * 1.35, -1.17, 0.12], 0.33, 0.2, paint);
    addBox(data, [side * 1.35, -0.86, 0.12], [0.26, 0.06, 0.8], paint.body);
  }
}
