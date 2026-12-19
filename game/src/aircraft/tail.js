// The empennage: a swept fin with rudder and an orange cap, and a tailplane with elevators.
import { addSlab, addPanel } from '../render/mesh-builder.js';

export function addTail(data, paint) {
  // Horizontal tailplane, both halves, with the elevator as a darker trailing strip.
  for (const side of [-1, 1]) {
    const x0 = side * 0.18, x1 = side * 2.15, x2 = side * 2.05;
    const y = 0.5;
    const fixed = [[x0, y, 3.75], [x1, y, 4.05], [x2, y, 4.5], [x0, y, 4.55]];
    const elevator = [[x0, y, 4.55], [x2, y, 4.5], [x2 * 0.97, y, 4.95], [x0, y, 5.02]];
    for (const [quad, color] of [[fixed, paint.wing], [elevator, paint.trim]]) {
      if (side > 0) addSlab(data, quad[3], quad[2], quad[1], quad[0], 0.08, color, paint.body);
      else addSlab(data, quad[0], quad[1], quad[2], quad[3], 0.08, color, paint.body);
    }
  }
  // Vertical fin and rudder as thin double-sided plates with a little thickness offset.
  const fin = [[0, 0.62, 3.0], [0, 0.62, 4.5], [0, 2.15, 4.75], [0, 2.15, 4.25]];
  const rudder = [[0, 0.62, 4.5], [0, 0.6, 5.15], [0, 2.1, 5.05], [0, 2.15, 4.75]];
  const cap = [[0, 2.15, 4.25], [0, 2.15, 4.75], [0, 2.36, 4.95], [0, 2.36, 4.55]];
  // Tail markings: an orange band and a teal band across fin and rudder.
  const band1 = [[0, 1.45, 3.62], [0, 1.45, 5.1], [0, 1.68, 5.08], [0, 1.68, 3.84]];
  const band2 = [[0, 1.78, 3.93], [0, 1.78, 5.07], [0, 1.9, 5.06], [0, 1.9, 4.04]];
  for (const offset of [-0.045, 0.045]) {
    const shift = (q, k = 1) => q.map((p) => [p[0] + offset * k, p[1], p[2]]);
    const f = shift(fin), r = shift(rudder), c = shift(cap), b1 = shift(band1, 1.3), b2 = shift(band2, 1.3);
    addPanel(data, f[0], f[1], f[2], f[3], paint.body);
    addPanel(data, r[0], r[1], r[2], r[3], paint.trim);
    addPanel(data, c[0], c[1], c[2], c[3], paint.accent);
    addPanel(data, b1[0], b1[1], b1[2], b1[3], paint.accent);
    addPanel(data, b2[0], b2[1], b2[2], b2[3], paint.trim);
  }
  // Dorsal fillet from the cabin roof into the fin.
  addPanel(data, [0, 0.9, 1.6], [0, 0.62, 3.0], [0, 1.2, 4.25], [0, 0.98, 2.4], paint.body);
}
