// The built coast: whitewashed cottages with coloured roofs, fishing boats and sailing boats (each
// built once at real size, then drawn as instances), and the one-off pieces of the harbour: the
// red-and-white lighthouse with its lamp, the timber pier on its piles and the stone quay.
import { addBox, addCylinder, addCone, addQuad, addTriangle, withTransform } from '../render/mesh-builder.js';
import { placeAt } from './prop-shapes.js';

const WINDOW = [0.16, 0.2, 0.26];
const DOOR = [0.34, 0.2, 0.14];

/** A cottage 7 m wide, 6 m deep, with a pitched roof, door, windows and a chimney. */
export function addCottage(data, wall, roof) {
  addBox(data, [0, 2.4, 0], [7, 4.8, 6], wall);
  addQuad(data, [-3.8, 4.8, 3.4], [3.8, 4.8, 3.4], [3.8, 7.4, 0], [-3.8, 7.4, 0], roof);
  addQuad(data, [3.8, 4.8, -3.4], [-3.8, 4.8, -3.4], [-3.8, 7.4, 0], [3.8, 7.4, 0], roof.map((c) => c * 0.82));
  addTriangle(data, [3.5, 4.8, 3], [3.5, 4.8, -3], [3.5, 7.2, 0], wall);
  addTriangle(data, [-3.5, 4.8, -3], [-3.5, 4.8, 3], [-3.5, 7.2, 0], wall);
  addBox(data, [2.2, 7.4, -1.2], [0.8, 2, 0.8], wall.map((c) => c * 0.9));
  addBox(data, [0, 1.1, 3.02], [1.1, 2.2, 0.1], DOOR);
  for (const x of [-2.2, 2.2]) {
    addBox(data, [x, 3.1, 3.02], [1.1, 1.1, 0.1], WINDOW);
    addBox(data, [x, 3.1, -3.02], [1.1, 1.1, 0.1], WINDOW);
  }
}

/** A 9 m fishing boat with a wheelhouse and a short mast, bow toward -z. */
export function addFishingBoat(data, hull, trim) {
  addBox(data, [0, 0.5, 0.6], [2.8, 1.4, 6.6], hull);
  // Bow: a wedge closing to a stem.
  const b = [[-1.4, -0.2, -2.7], [1.4, -0.2, -2.7], [1.4, 1.2, -2.7], [-1.4, 1.2, -2.7]];
  const stemTop = [0, 1.5, -5.2], stemFoot = [0, -0.2, -4.6];
  addQuad(data, b[1], stemFoot, stemTop, b[2], hull);
  addQuad(data, stemFoot, b[0], b[3], stemTop, hull);
  addTriangle(data, b[3], b[2], stemTop, trim);
  addBox(data, [0, 1.22, 0.6], [2.9, 0.12, 6.7], trim);
  addBox(data, [0, 2.3, 1.4], [2, 2, 2.2], [0.94, 0.94, 0.9]);
  addBox(data, [0, 2.7, 0.28], [1.7, 0.7, 0.06], WINDOW);
  addBox(data, [0, 3.6, -1.2], [0.16, 5, 0.16], [0.5, 0.42, 0.34]);
}

/** A sailing boat: white hull, mast and two sails, bow toward -z. */
export function addSailboat(data, sail) {
  const white = [0.95, 0.95, 0.93];
  addBox(data, [0, 0.4, 0.4], [2.4, 1.1, 6], white);
  addTriangle(data, [1.2, -0.15, -2.6], [0, -0.15, -4.8], [0, 0.95, -4.8], white);
  addTriangle(data, [-1.2, 0.95, -2.6], [0, 0.95, -4.8], [0, -0.15, -4.8], white);
  addTriangle(data, [-1.2, 0.95, -2.6], [1.2, 0.95, -2.6], [0, 0.95, -4.8], white);
  addTriangle(data, [1.2, -0.15, -2.6], [1.2, 0.95, -2.6], [0, 0.95, -4.8], white);
  addTriangle(data, [-1.2, -0.15, -2.6], [0, -0.15, -4.8], [-1.2, 0.95, -2.6], white);
  addBox(data, [0, 1.0, 0.4], [2.45, 0.12, 6.05], [0.2, 0.34, 0.6]);
  addBox(data, [0, 6, -0.6], [0.16, 11, 0.16], [0.82, 0.82, 0.8]);
  // Mainsail aft of the mast and a jib forward, both sides drawn.
  const main = [[0, 1.6, -0.5], [0, 11, -0.6], [0, 1.6, 3.2]];
  addTriangle(data, main[0], main[1], main[2], sail);
  addTriangle(data, main[0], main[2], main[1], sail.map((c) => c * 0.9));
  const jib = [[0, 1.4, -0.7], [0, 9.5, -0.7], [0, 1.4, -4.4]];
  addTriangle(data, jib[0], jib[2], jib[1], [0.96, 0.96, 0.94]);
  addTriangle(data, jib[0], jib[1], jib[2], [0.86, 0.86, 0.84]);
}

/** The lighthouse at (x, y, z): banded tower, gallery, lantern room and the keeper's cottage. */
export function addLighthouse(data, x, y, z) {
  const red = [0.84, 0.16, 0.12], white = [0.96, 0.95, 0.92];
  for (let k = 0; k < 6; k += 1) {
    const r = 4.2 - k * 0.42;
    addCylinder(data, [x, 0, z], r, y + k * 4.5, y + (k + 1) * 4.5, 10, k % 2 ? red : white);
  }
  addCylinder(data, [x, 0, z], 2.9, y + 27, y + 27.6, 10, [0.2, 0.2, 0.22]);
  addCylinder(data, [x, 0, z], 1.6, y + 27.6, y + 31, 8, [0.9, 0.84, 0.5]);
  addCone(data, [x, 0, z], 2, y + 31, y + 33.5, 8, red);
  withTransform(data, placeAt(x + 12, y, z + 4, 0.3), () => addCottage(data, white, [0.3, 0.32, 0.36]));
}

/** The lamp of the lighthouse, drawn glowing (its own mesh, drawn emissive). */
export function addLighthouseLamp(data, x, y, z) {
  addCylinder(data, [x, 0, z], 1.4, y + 28, y + 30.6, 8, [1, 0.92, 0.55]);
}

/** A timber pier from (x0, z0) running `length` m along unit direction (dx, dz), deck 3.4 m up. */
export function addPier(data, x0, z0, dx, dz, length, deckY) {
  const wood = [0.5, 0.38, 0.26], pile = [0.3, 0.24, 0.18];
  const heading = Math.atan2(dx, -dz);
  withTransform(data, placeAt(x0, 0, z0, heading), () => {
    addBox(data, [0, deckY, -length / 2], [4.4, 0.5, length], wood);
    for (let s = 0; s <= length; s += 12) {
      for (const side of [-2, 2]) addBox(data, [side, deckY / 2 - 3, -s], [0.5, deckY + 6, 0.5], pile);
      addBox(data, [-2.3, deckY + 0.7, -s], [0.18, 1.2, 0.18], pile);
      addBox(data, [2.3, deckY + 0.7, -s], [0.18, 1.2, 0.18], pile);
    }
    addBox(data, [-2.3, deckY + 1.2, -length / 2], [0.12, 0.14, length], wood);
    addBox(data, [2.3, deckY + 1.2, -length / 2], [0.12, 0.14, length], wood);
    // A hut at the end of the pier.
    addBox(data, [0, deckY + 1.6, -length + 3], [3.2, 2.8, 3.2], [0.9, 0.86, 0.78]);
  });
}
