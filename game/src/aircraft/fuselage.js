// The fuselage: a lofted eight-sided body from cowling to tail cone, with a cheat line along the
// sides, a sloped windshield, cabin side windows and an exhaust stack. Nose points to -z.
import { addBox, addLoft, addPanel, addQuad } from '../render/mesh-builder.js';

export const FUSELAGE_SECTIONS = [
  { z: -4.25, w: 0.5, h: 0.48, y: 0.02 },
  { z: -3.95, w: 0.7, h: 0.64, y: 0.05 },
  { z: -2.7, w: 0.78, h: 0.74, y: 0.1 },
  { z: -1.7, w: 0.8, h: 0.92, y: 0.27 },
  { z: 0.7, w: 0.78, h: 0.9, y: 0.27 },
  { z: 2.3, w: 0.54, h: 0.62, y: 0.31 },
  { z: 4.3, w: 0.24, h: 0.3, y: 0.44 },
  { z: 5.1, w: 0.1, h: 0.16, y: 0.48 },
];

export function addFuselage(data, paint) {
  // Sides 0-2 are the upper half (light), 3 and 7 the flanks, 4-6 the belly (dark): a clear light
  // over dark split that shows the attitude even when the plane is a few pixels long.
  addLoft(data, FUSELAGE_SECTIONS, 8, (ring, side) => {
    if (side >= 4 && side <= 6) return paint.belly;
    if (ring === 0) return paint.accent;
    return paint.body;
  }, true);
  // Windshield: a sloped glass panel from the cowling top to the cabin roof, with a sun glint.
  addQuad(data, [-0.6, 1.08, -1.66], [0.6, 1.08, -1.66], [0.52, 0.66, -2.62], [-0.52, 0.66, -2.62], paint.glass);
  addPanel(data, [-0.42, 1.06, -1.74], [-0.18, 1.07, -1.72], [-0.08, 0.76, -2.45], [-0.3, 0.75, -2.48], paint.glint);
  // Cabin side windows, standing just proud of the skin, split by a door post.
  for (const side of [-1, 1]) {
    const x = side * 0.72;
    addPanel(data, [x, 0.42, -1.5], [x, 0.42, 0.55], [x, 0.94, 0.45], [x, 0.94, -1.45], paint.glass);
    addBox(data, [x, 0.68, -0.47], [0.04, 0.54, 0.07], paint.body);
    // The trim stripe along the flank under the windows and tapering back to the tail.
    const xs = side * 0.715;
    const xt = side * 0.3;
    addPanel(data, [xs, 0.14, -2.6], [xs, 0.14, 2.0], [xs, 0.3, 2.0], [xs, 0.3, -2.6], paint.trim);
    addPanel(data, [xs * 0.92, 0.18, 2.0], [xt, 0.36, 4.25], [xt, 0.46, 4.25], [xs * 0.92, 0.34, 2.0], paint.trim);
  }
  // Exhaust stack and a belly antenna: small parts that make it read as a real machine.
  addBox(data, [0.5, -0.38, -3.1], [0.1, 0.1, 0.5], paint.metal);
  addBox(data, [0, -0.66, 1.4], [0.04, 0.3, 0.12], paint.metal);
  addBox(data, [0, 1.18, 1.6], [0.03, 0.34, 0.08], paint.metal);
}
