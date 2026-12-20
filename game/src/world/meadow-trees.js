// Trees and hedges of the plains: broad oaks standing alone or in copses, slim poplars along the
// river, and hedgerow segments that line the edges of the fields.
import { addBox, addCylinder, addTriangle } from '../render/mesh-builder.js';
import { addBlob, vary } from './prop-shapes.js';

/** A broad oak about 1.3 units tall at scale 1 (scaled to 9-16 m when placed). */
export function addOak(data, random) {
  addCylinder(data, [0, 0, 0], 0.07, 0, 0.55, 5, [0.36, 0.26, 0.18]);
  const green = vary([0.27, 0.48, 0.2], random);
  addBlob(data, addTriangle, 0, 0.8, 0, 0.55, 0.42, 0.55, 7, green, random, green.map((c) => c * 1.18));
  addBlob(data, addTriangle, 0.25, 0.95, 0.15, 0.32, 0.3, 0.32, 6, green.map((c) => c * 1.06), random, green.map((c) => c * 1.25));
}

/** A slim poplar about 1.5 units tall at scale 1. */
export function addPoplar(data, random) {
  addCylinder(data, [0, 0, 0], 0.04, 0, 0.3, 4, [0.4, 0.3, 0.2]);
  const green = vary([0.32, 0.52, 0.24], random);
  addBlob(data, addTriangle, 0, 0.85, 0, 0.18, 0.66, 0.18, 6, green, random, green.map((c) => c * 1.2));
}

/** A hedgerow 60 m long (along local x), about 2.6 m high, with a lumpy top. */
export function addHedge(data, random) {
  const green = [0.22, 0.4, 0.18];
  addBox(data, [0, 1.1, 0], [60, 2.2, 2.4], green);
  for (let k = 0; k < 6; k += 1) {
    const x = -27 + k * 10.8 + (random() - 0.5) * 4;
    addBox(data, [x, 2.4, 0], [6 + random() * 4, 0.8 + random() * 0.6, 2.2], vary(green, random, 0.12));
  }
}
