// CONDOR B-9 model: a low-wing light twin. Long cabin fuselage with a pointed nose and a row of
// cabin windows, a broad wing carrying two engine nacelles with their own propellers, a T-tail
// with a marked fin, and retractable gear folding into the nose and the nacelles. Nose to -z.
import { addBox, addLoft, addPanel, addQuad, addSlab, addCylinder, withTransform } from '../render/mesh-builder.js';
import { mat4Multiply, mat4RotationZ, mat4Translation } from '../core/math3d.js';
import { addStrut } from './wings.js';
import { addCabinShell, addPilot, addRegistration, NAV_GREEN, NAV_RED, NAV_WHITE } from './airframe-details.js';

const BODY = [
  { z: -4.7, w: 0.22, h: 0.22, y: 0.0 },
  { z: -4.3, w: 0.52, h: 0.48, y: 0.06 },
  { z: -3.1, w: 0.74, h: 0.72, y: 0.14 },
  { z: -1.9, w: 0.82, h: 0.88, y: 0.24 },
  { z: 1.6, w: 0.82, h: 0.88, y: 0.24 },
  { z: 3.3, w: 0.56, h: 0.64, y: 0.32 },
  { z: 5.5, w: 0.2, h: 0.26, y: 0.5 },
  { z: 6.1, w: 0.08, h: 0.12, y: 0.55 },
];

const WING = { span: 13.0, rootChord: 2.15, tipChord: 1.2, rootY: -0.28, dihedral: 0.42, leadingZ: -1.3 };
export const NACELLE_X = 2.45;
const NACELLE_Y = -0.12;

function wingPoint(side, t, f) {
  const half = WING.span / 2;
  const chord = WING.rootChord + (WING.tipChord - WING.rootChord) * t;
  return [side * (0.6 + t * (half - 0.6)), WING.rootY + t * WING.dihedral, WING.leadingZ + t * 0.35 + chord * f];
}

function slab(data, side, a, b, c, d, t, color, edge) {
  if (side > 0) addSlab(data, d, c, b, a, t, color, edge, edge);
  else addSlab(data, a, b, c, d, t, color, edge, edge);
}

function addCondorBody(data, paint) {
  addLoft(data, BODY, 8, (ring, side) => {
    if (side >= 4 && side <= 6) return paint.belly;
    return paint.body;
  }, true);
  // Windshield glint (the glass is in addCondorGlass), then the crew of two in the dark cabin.
  addPanel(data, [-0.42, 0.995, -2.05], [-0.2, 1.015, -2.0], [-0.08, 0.755, -2.75], [-0.28, 0.735, -2.8], paint.glint);
  addCabinShell(data, [0, 0.45, -0.3], [1.0, 0.8, 3.8]);
  addPilot(data, [-0.32, 0.58, -1.45]);
  addPilot(data, [0.32, 0.58, -1.45], { shirt: [0.92, 0.92, 0.9], cap: [0.62, 0.1, 0.14] });
  for (const side of [-1, 1]) {
    const x = side * 0.8;
    addPanel(data, [x, 0.12, -4.1], [x, 0.12, 3.0], [x, 0.3, 3.0], [x, 0.3, -4.1], paint.trim);
    addPanel(data, [x * 0.7, 0.2, 3.0], [side * 0.22, 0.48, 5.4], [side * 0.22, 0.58, 5.4], [x * 0.7, 0.38, 3.0], paint.trim);
  }
  addBox(data, [0, 1.16, 0.6], [0.03, 0.34, 0.08], paint.metal);
}

function addCondorWing(data, paint) {
  const t = 0.24;
  addSlab(data, [-0.6, WING.rootY, WING.leadingZ + WING.rootChord], [0.6, WING.rootY, WING.leadingZ + WING.rootChord], [0.6, WING.rootY, WING.leadingZ], [-0.6, WING.rootY, WING.leadingZ], t, paint.wing, paint.belly);
  for (const side of [-1, 1]) {
    for (const [t0, t1, color] of [[0, 0.88, paint.wing], [0.88, 1, paint.accent]]) {
      slab(data, side, wingPoint(side, t0, 0), wingPoint(side, t1, 0), wingPoint(side, t1, 0.74), wingPoint(side, t0, 0.74), t, color, paint.belly);
    }
    for (const [t0, t1, color] of [[0, 0.55, paint.belly], [0.58, 0.88, paint.trim], [0.88, 1, paint.accent]]) {
      slab(data, side, wingPoint(side, t0, 0.75), wingPoint(side, t1, 0.75), wingPoint(side, t1, 1), wingPoint(side, t0, 1), t * 0.55, color, paint.belly);
    }
    // Engine nacelle: lofted cowling ahead of the wing, tapering behind it.
    withTransform(data, mat4Translation(side * NACELLE_X, 0, 0), () => {
      addLoft(data, [
        { z: -2.45, w: 0.36, h: 0.36, y: NACELLE_Y },
        { z: -2.1, w: 0.46, h: 0.46, y: NACELLE_Y },
        { z: -0.6, w: 0.48, h: 0.52, y: NACELLE_Y + 0.02 },
        { z: 0.9, w: 0.38, h: 0.4, y: NACELLE_Y + 0.04 },
        { z: 1.9, w: 0.1, h: 0.12, y: NACELLE_Y + 0.08 },
      ], 8, (ring, s) => (ring === 0 ? paint.accent : s >= 4 && s <= 6 ? paint.belly : paint.body), true);
      addBox(data, [0.34, NACELLE_Y - 0.34, 0.2], [0.08, 0.08, 0.6], paint.metal);
    });
    addBox(data, wingPoint(side, 0.62, 0.02), [0.22, 0.06, 0.04], [1, 0.95, 0.75]);
  }
}

function addCondorTail(data, paint) {
  // Swept fin up to a T-tail tailplane on top.
  const fin = [[0, 0.62, 3.9], [0, 0.55, 5.6], [0, 2.55, 6.05], [0, 2.55, 5.15]];
  const rudder = [[0, 0.55, 5.6], [0, 0.55, 6.25], [0, 2.5, 6.4], [0, 2.55, 6.05]];
  const band1 = [[0, 1.45, 4.95], [0, 1.45, 5.85], [0, 1.7, 5.93], [0, 1.7, 5.05]];
  const band2 = [[0, 1.82, 5.1], [0, 1.82, 5.96], [0, 1.95, 6.0], [0, 1.95, 5.15]];
  for (const offset of [-0.055, 0.055]) {
    const s = (q, k = 1) => q.map((p) => [p[0] + offset * k, p[1], p[2]]);
    const f = s(fin), r = s(rudder), b1 = s(band1, 1.25), b2 = s(band2, 1.25);
    addPanel(data, f[0], f[1], f[2], f[3], paint.body);
    addPanel(data, r[0], r[1], r[2], r[3], paint.trim);
    addPanel(data, b1[0], b1[1], b1[2], b1[3], paint.accent);
    addPanel(data, b2[0], b2[1], b2[2], b2[3], paint.trim);
  }
  for (const side of [-1, 1]) {
    const x0 = side * 0.08, x1 = side * 2.25;
    const y = 2.6;
    const fixed = [[x0, y, 5.2], [x1, y, 5.6], [x1, y, 5.95], [x0, y, 6.0]];
    const elevator = [[x0, y, 6.0], [x1, y, 5.95], [x1 * 0.96, y, 6.35], [x0, y, 6.45]];
    for (const [q, color] of [[fixed, paint.wing], [elevator, paint.trim]]) {
      if (side > 0) addSlab(data, q[3], q[2], q[1], q[0], 0.1, color, paint.belly);
      else addSlab(data, q[0], q[1], q[2], q[3], 0.1, color, paint.belly);
    }
  }
}

function addWheel(data, x, y, z, r, w, paint) {
  withTransform(data, mat4Multiply(mat4Translation(x, y, z), mat4RotationZ(Math.PI / 2)), () => {
    addCylinder(data, [0, 0, 0], r, -w / 2, w / 2, 10, paint.tyre);
    addCylinder(data, [0, 0, 0], r * 0.45, -w / 2 - 0.02, w / 2 + 0.02, 8, paint.metal);
  });
}

function addCondorGlass(data, paint) {
  addPanel(data, [-0.66, 1.06, -1.85], [0.66, 1.06, -1.85], [0.56, 0.62, -3.0], [-0.56, 0.62, -3.0], paint.glass);
  for (const side of [-1, 1]) {
    const x = side * 0.8;
    for (let i = 0; i < 4; i += 1) {
      const z0 = -1.6 + i * 0.82;
      addPanel(data, [x, 0.42, z0], [x, 0.42, z0 + 0.56], [x, 0.82, z0 + 0.52], [x, 0.82, z0 + 0.04], paint.glass);
    }
  }
}

function addCondorGear(data, paint) {
  addStrut(data, [0, -0.45, -3.6], [0, -1.2, -3.65], 0.06, paint.metal);
  addWheel(data, 0, -1.22, -3.65, 0.28, 0.16, paint);
  for (const side of [-1, 1]) {
    const x = side * NACELLE_X;
    addStrut(data, [x, -0.55, -0.4], [x, -1.12, -0.35], 0.07, paint.metal);
    // Drag brace raked back from the leg to the nacelle.
    addStrut(data, [x, -0.95, -0.37], [x, -0.5, 0.25], 0.04, paint.metal);
    addWheel(data, x - side * 0.12, -1.16, -0.35, 0.34, 0.16, paint);
    addWheel(data, x + side * 0.12, -1.16, -0.35, 0.34, 0.16, paint);
    addBox(data, [x, -0.62, -0.35], [0.22, 0.06, 0.6], paint.belly);
  }
}

export const CONDOR_MODEL = {
  id: 'condor',
  body(data, paint) {
    addCondorBody(data, paint);
    addCondorWing(data, paint);
    addCondorTail(data, paint);
    // Registration on the right wing outboard of the engine.
    addRegistration(data, this.registration, (u, v) => wingPoint(1, 0.42 + u * 0.44, 0.1 + v * 0.55), paint.trim);
  },
  registration: 'VS-CDR',
  glass: addCondorGlass,
  lights: [
    { at: [-6.54, 0.14, -0.6], color: NAV_RED },
    { at: [6.54, 0.14, -0.6], color: NAV_GREEN },
    { at: [0, 0.55, 6.15], color: NAV_WHITE },
    { at: [0, 2.72, 5.7], color: NAV_RED },
  ],
  gear: addCondorGear,
  foldingGear: true,
  hubs: [[-NACELLE_X, NACELLE_Y, -2.5], [NACELLE_X, NACELLE_Y, -2.5]],
  propScale: 0.86,
  shadow: [[-6.5, 6.5, -1.3, 0.8], [-0.8, 0.8, -4.7, 6.1], [-2.25, 2.25, 5.2, 6.4], [-2.9, -2.0, -2.5, 1.9], [2.0, 2.9, -2.5, 1.9]],
  span: 13.0,
};
