// What grows and lies along the coast: wind-bent stone pines on the headland and hills, tufts of
// marram grass on the dunes, and grey sea rocks at the foot of the cliffs and along the breakwater.
import { addCone, addCylinder, addTriangle } from '../render/mesh-builder.js';
import { addBlob, vary } from './prop-shapes.js';

/** A stone pine about 10 m tall at scale 1: bare trunk, flat dark crown leaning downwind. */
export function addPine(data, random) {
  addCylinder(data, [0, 0, 0], 0.35, 0, 6.5, 5, [0.38, 0.26, 0.18]);
  const green = vary([0.2, 0.36, 0.2], random);
  addBlob(data, addTriangle, 0.6, 7.4, 0, 3.6, 1.6, 3.2, 7, green, random, green.map((c) => c * 1.15));
  addCone(data, [-0.4, 0, 0.3], 2.2, 6.2, 9.6, 6, green.map((c) => c * 0.9));
}

/** A tuft of marram grass about 1 m tall at scale 1. */
export function addMarram(data, random) {
  const straw = vary([0.72, 0.72, 0.42], random);
  for (let k = 0; k < 7; k += 1) {
    const a = (k / 7) * Math.PI * 2 + random() * 0.5;
    const lean = 0.25 + random() * 0.3;
    const base = [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12];
    const side = [-Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09];
    const tip = [Math.cos(a) * lean, 0.8 + random() * 0.4, Math.sin(a) * lean];
    addTriangle(data, [base[0] - side[0], 0, base[2] - side[2]], [base[0] + side[0], 0, base[2] + side[2]], tip, straw);
    addTriangle(data, [base[0] + side[0], 0, base[2] + side[2]], [base[0] - side[0], 0, base[2] - side[2]], tip, straw.map((c) => c * 0.85));
  }
}

/** A grey sea rock about 1 m across at scale 1. */
export function addSeaRock(data, random) {
  const grey = vary([0.5, 0.5, 0.5], random, 0.1);
  addBlob(data, addTriangle, 0, 0.3, 0, 0.6, 0.5, 0.5, 6, grey.map((c) => c * 0.85), random, grey);
}
