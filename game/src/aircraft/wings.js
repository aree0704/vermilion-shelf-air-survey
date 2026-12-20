// The high wing: two tapered panels with dihedral and real thickness, signal-orange tips, hinged
// flaps and ailerons drawn as darker strips, and the lift struts down to the fuselage.
import { addQuad, addSlab, addBox } from '../render/mesh-builder.js';

export const WING = { span: 11.2, rootChord: 1.9, tipChord: 1.35, rootY: 1.2, dihedral: 0.26, leadingZ: -1.6 };

export function wingPoint(side, t, chordFraction) {
  const halfSpan = WING.span / 2;
  const chord = WING.rootChord + (WING.tipChord - WING.rootChord) * t;
  const lead = WING.leadingZ + t * 0.18;
  return [side * (0.3 + t * (halfSpan - 0.3)), WING.rootY + t * WING.dihedral, lead + chord * chordFraction];
}

export function addWings(data, paint) {
  // A thick wing (and a dark underside edge) so it reads as a solid surface from the chase view.
  const t = 0.22;
  // Centre section over the cabin roof.
  addSlab(data, [-0.3, WING.rootY, WING.leadingZ + WING.rootChord], [0.3, WING.rootY, WING.leadingZ + WING.rootChord], [0.3, WING.rootY, WING.leadingZ], [-0.3, WING.rootY, WING.leadingZ], t, paint.wing, paint.body);
  for (const side of [-1, 1]) {
    // Main panel (leading 72 % of the chord), split so the tip can be painted.
    const panels = [
      [0, 0.86, paint.wing],
      [0.86, 1, paint.accent],
    ];
    for (const [t0, t1, color] of panels) {
      const a = wingPoint(side, t0, 0), b = wingPoint(side, t1, 0);
      const c = wingPoint(side, t1, 0.74), d = wingPoint(side, t0, 0.74);
      addWingSlab(data, side, a, b, c, d, t, color, paint.belly);
    }
    // Flap (inboard) and aileron (outboard) along the trailing edge.
    const surfaces = [
      [0, 0.5, paint.belly],
      [0.52, 0.86, paint.trim],
      [0.86, 1, paint.accent],
    ];
    for (const [t0, t1, color] of surfaces) {
      const a = wingPoint(side, t0, 0.75), b = wingPoint(side, t1, 0.75);
      const c = wingPoint(side, t1, 1), d = wingPoint(side, t0, 1);
      addWingSlab(data, side, a, b, c, d, t * 0.6, color, paint.body);
    }
    // Lift strut: from the lower fuselage to two-fifths of the span.
    const root = [side * 0.62, -0.25, -0.75];
    const tip = wingPoint(side, 0.42, 0.3);
    tip[1] -= t;
    addStrut(data, root, tip, 0.06, paint.metal);
    // Jury strut: a short brace from mid-strut up to the wing, as on real strutted high wings.
    const mid = [root[0] + (tip[0] - root[0]) * 0.55, root[1] + (tip[1] - root[1]) * 0.55, root[2] + (tip[2] - root[2]) * 0.55];
    const above = wingPoint(side, 0.27, 0.3);
    above[1] -= t;
    addStrut(data, mid, above, 0.035, paint.metal);
    // Leading-edge landing light.
    addBox(data, wingPoint(side, 0.3, 0.02), [0.22, 0.06, 0.04], [1, 0.95, 0.75]);
  }
}

/**
 * A wing panel slab from root-lead a, tip-lead b, tip-trail c, root-trail d, ordered so its top
 * face points up on either side of the aircraft.
 */
function addWingSlab(data, side, a, b, c, d, t, color, edge) {
  // The underside takes the dark edge colour: light over dark reads in a bank.
  if (side > 0) addSlab(data, d, c, b, a, t, color, edge, edge);
  else addSlab(data, a, b, c, d, t, color, edge, edge);
}

/** A thin four-sided strut between two points. */
export function addStrut(data, from, to, r, color) {
  const offsets = [[r, 0], [0, r], [-r, 0], [0, -r]];
  for (let i = 0; i < 4; i += 1) {
    const [ax, ay] = offsets[i];
    const [bx, by] = offsets[(i + 1) % 4];
    addQuad(data,
      [from[0] + ax, from[1] + ay, from[2]], [to[0] + ax, to[1] + ay, to[2]],
      [to[0] + bx, to[1] + by, to[2]], [from[0] + bx, from[1] + by, from[2]], color);
    addQuad(data,
      [from[0] + bx, from[1] + by, from[2]], [to[0] + bx, to[1] + by, to[2]],
      [to[0] + ax, to[1] + ay, to[2]], [from[0] + ax, from[1] + ay, from[2]], color);
  }
}
