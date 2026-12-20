// KESTREL T-2 model: a low-wing tandem trainer. Slim lofted fuselage, a long bubble canopy with a
// glint, a tapered low wing with strong dihedral, a swept fin with a marked rudder, and fixed
// main gear in teardrop spats. One propeller on the nose. Nose points to -z.
import { addBox, addLoft, addPanel, addSlab, addCylinder, withTransform } from '../render/mesh-builder.js';
import { mat4Multiply, mat4RotationZ, mat4Translation } from '../core/math3d.js';
import { addStrut } from './wings.js';
import { addCabinShell, addPilot, addRegistration, NAV_GREEN, NAV_RED, NAV_WHITE } from './airframe-details.js';

const BODY = [
  { z: -3.72, w: 0.42, h: 0.42, y: 0.05 },
  { z: -3.42, w: 0.6, h: 0.58, y: 0.06 },
  { z: -2.0, w: 0.64, h: 0.66, y: 0.1 },
  { z: -0.3, w: 0.6, h: 0.64, y: 0.14 },
  { z: 1.7, w: 0.42, h: 0.48, y: 0.22 },
  { z: 3.7, w: 0.17, h: 0.22, y: 0.32 },
  { z: 4.3, w: 0.06, h: 0.1, y: 0.34 },
];

const CANOPY = [
  { z: -1.75, w: 0.08, h: 0.06, y: 0.66 },
  { z: -1.35, w: 0.44, h: 0.38, y: 0.7 },
  { z: 0.5, w: 0.46, h: 0.42, y: 0.72 },
  { z: 1.25, w: 0.18, h: 0.18, y: 0.66 },
];

const WING = { span: 10.0, rootChord: 1.8, tipChord: 1.1, rootY: -0.3, dihedral: 0.5, leadingZ: -1.45 };

function wingPoint(side, t, f) {
  const half = WING.span / 2;
  const chord = WING.rootChord + (WING.tipChord - WING.rootChord) * t;
  return [side * (0.45 + t * (half - 0.45)), WING.rootY + t * WING.dihedral, WING.leadingZ + t * 0.3 + chord * f];
}

function slab(data, side, a, b, c, d, t, color, edge) {
  if (side > 0) addSlab(data, d, c, b, a, t, color, edge, edge);
  else addSlab(data, a, b, c, d, t, color, edge, edge);
}

function addKestrelBody(data, paint) {
  // Light top, dark belly: sides 0-2 are the upper half, 4-6 the lower, 3 and 7 the flanks.
  addLoft(data, BODY, 8, (ring, side) => {
    if (side >= 4 && side <= 6) return paint.belly;
    if (ring === 0) return paint.accent;
    return paint.body;
  }, true);
  // Student in front, instructor behind, in the dark tub under the bubble canopy (the canopy glass
  // itself is drawn see-through from addKestrelGlass).
  addCabinShell(data, [0, 0.6, -0.25], [0.56, 0.6, 2.0]);
  addPilot(data, [0, 0.66, -0.8]);
  addPilot(data, [0, 0.7, 0.3],{ shirt: [0.22, 0.42, 0.62], cap: [0.9, 0.16, 0.12] });
  // Canopy frame hoops and the sun glint on the glass.
  addBox(data, [0, 1.12, -0.45], [0.86, 0.05, 0.06], paint.trim);
  addPanel(data, [-0.2, 1.11, -1.2], [0.06, 1.12, -1.2], [0.08, 1.13, -0.7], [-0.18, 1.12, -0.7], paint.glint);
  // Flank stripe from the cowling back to the tail.
  for (const side of [-1, 1]) {
    const x = side * 0.62, xt = side * 0.24;
    addPanel(data, [x, 0.02, -3.3], [x, 0.02, 1.6], [x * 0.98, 0.18, 1.6], [x, 0.18, -3.3], paint.trim);
    addPanel(data, [x * 0.68, 0.12, 1.6], [xt, 0.27, 3.6], [xt, 0.36, 3.6], [x * 0.68, 0.28, 1.6], paint.trim);
  }
  addBox(data, [0.42, -0.36, -2.9], [0.09, 0.09, 0.45], paint.metal);
}

function addKestrelWing(data, paint) {
  const t = 0.22;
  addSlab(data, [-0.45, WING.rootY, WING.leadingZ + WING.rootChord], [0.45, WING.rootY, WING.leadingZ + WING.rootChord], [0.45, WING.rootY, WING.leadingZ], [-0.45, WING.rootY, WING.leadingZ], t, paint.wing, paint.belly);
  for (const side of [-1, 1]) {
    for (const [t0, t1, color] of [[0, 0.84, paint.wing], [0.84, 1, paint.accent]]) {
      slab(data, side, wingPoint(side, t0, 0), wingPoint(side, t1, 0), wingPoint(side, t1, 0.74), wingPoint(side, t0, 0.74), t, color, paint.belly);
    }
    for (const [t0, t1, color] of [[0, 0.48, paint.belly], [0.5, 0.84, paint.trim], [0.84, 1, paint.accent]]) {
      slab(data, side, wingPoint(side, t0, 0.75), wingPoint(side, t1, 0.75), wingPoint(side, t1, 1), wingPoint(side, t0, 1), t * 0.55, color, paint.belly);
    }
    // Wing-walk band near the root and a landing light in the leading edge.
    slab(data, side, wingPoint(side, 0.02, 0.05), wingPoint(side, 0.1, 0.05), wingPoint(side, 0.1, 0.7), wingPoint(side, 0.02, 0.7), t + 0.01, paint.trim, paint.trim);
    addBox(data, wingPoint(side, 0.45, 0.02), [0.2, 0.06, 0.04], [1, 0.95, 0.75]);
  }
}

function addKestrelTail(data, paint) {
  for (const side of [-1, 1]) {
    const x0 = side * 0.14, x1 = side * 1.85;
    const y = 0.36;
    const fixed = [[x0, y, 3.3], [x1, y, 3.65], [x1, y, 3.95], [x0, y, 4.0]];
    const elevator = [[x0, y, 4.0], [x1, y, 3.95], [x1 * 0.95, y, 4.35], [x0, y, 4.42]];
    for (const [q, color] of [[fixed, paint.wing], [elevator, paint.trim]]) {
      if (side > 0) addSlab(data, q[3], q[2], q[1], q[0], 0.09, color, paint.belly);
      else addSlab(data, q[0], q[1], q[2], q[3], 0.09, color, paint.belly);
    }
  }
  const fin = [[0, 0.5, 2.6], [0, 0.45, 3.9], [0, 1.75, 4.25], [0, 1.75, 3.65]];
  const rudder = [[0, 0.45, 3.9], [0, 0.4, 4.55], [0, 1.7, 4.5], [0, 1.75, 4.25]];
  const band = [[0, 1.2, 3.83], [0, 1.2, 4.48], [0, 1.44, 4.48], [0, 1.44, 3.92]];
  for (const offset of [-0.05, 0.05]) {
    const s = (q) => q.map((p) => [p[0] + offset, p[1], p[2]]);
    const f = s(fin), r = s(rudder), b = s(band.map((p) => [offset * 0.3, p[1], p[2]]));
    addPanel(data, f[0], f[1], f[2], f[3], paint.body);
    addPanel(data, r[0], r[1], r[2], r[3], paint.accent);
    addPanel(data, b[0], b[1], b[2], b[3], paint.trim);
  }
}

function addSpattedWheel(data, x, y, z, r, paint) {
  withTransform(data, mat4Multiply(mat4Translation(x, y, z), mat4RotationZ(Math.PI / 2)), () => {
    addCylinder(data, [0, 0, 0], r, -0.08, 0.08, 10, paint.tyre);
  });
  // The teardrop spat around the wheel (built on the leg's own x, placed by the caller).
  addLoft(data, [
    { z: z - 0.62, w: 0.04, h: 0.06, y: y + 0.05 },
    { z: z - 0.3, w: 0.15, h: 0.24, y: y + 0.08 },
    { z: z + 0.2, w: 0.14, h: 0.22, y: y + 0.08 },
    { z: z + 0.55, w: 0.03, h: 0.05, y: y + 0.12 },
  ], 6, () => paint.body, true);
}

function addKestrelGlass(data, paint) {
  addLoft(data, CANOPY, 8, () => paint.glass, true);
}

function addKestrelGear(data, paint) {
  // Fixed gear: nose leg and two spatted mains on sprung legs from the wing.
  addStrut(data, [0, -0.4, -2.95], [0, -1.2, -3.0], 0.05, paint.metal);
  withTransform(data, mat4Multiply(mat4Translation(0, -1.24, -3.0), mat4RotationZ(Math.PI / 2)), () => {
    addCylinder(data, [0, 0, 0], 0.26, -0.07, 0.07, 10, paint.tyre);
  });
  for (const side of [-1, 1]) {
    addStrut(data, [side * 1.2, -0.3, -0.55], [side * 1.55, -1.1, -0.5], 0.06, paint.metal);
    withTransform(data, mat4Translation(side * 1.58, 0, 0), () => addSpattedWheel(data, 0, -1.2, -0.5, 0.3, paint));
  }
}

export const KESTREL_MODEL = {
  id: 'kestrel',
  body(data, paint) {
    addKestrelBody(data, paint);
    addKestrelWing(data, paint);
    addKestrelTail(data, paint);
    addRegistration(data, this.registration, (u, v) => wingPoint(1, 0.14 + u * 0.68, 0.1 + v * 0.56), paint.trim);
    // Tailplane braces: thin struts from the rear fuselage up under each half of the tailplane.
    for (const side of [-1, 1]) addStrut(data, [side * 0.12, 0.08, 3.2], [side * 1.1, 0.27, 3.75], 0.03, paint.metal);
  },
  registration: 'VS-KTR',
  glass: addKestrelGlass,
  lights: [
    { at: [-5.04, 0.21, -0.95], color: NAV_RED },
    { at: [5.04, 0.21, -0.95], color: NAV_GREEN },
    { at: [0, 0.45, 4.6], color: NAV_WHITE },
    { at: [0, 1.83, 4.3], color: NAV_RED },
  ],
  gear: addKestrelGear,
  foldingGear: false,
  hubs: [[0, 0.05, -3.75]],
  propScale: 0.92,
  shadow: [[-5.0, 5.0, -1.4, 0.3], [-0.6, 0.6, -3.8, 4.3], [-1.85, 1.85, 3.3, 4.4]],
  span: 10.0,
};
