// The propeller and spinner, built around the local origin so the renderer can spin it about z,
// and a faint disc drawn when the engine turns fast.
import { addLoft, addPanel, addTriangle } from '../render/mesh-builder.js';

export const PROP_HUB = [0, 0.04, -4.3];

export function addSpinner(data, paint) {
  addLoft(data, [
    { z: -0.75, w: 0.02, h: 0.02, y: 0 },
    { z: -0.45, w: 0.22, h: 0.22, y: 0 },
    { z: 0.02, w: 0.4, h: 0.4, y: 0 },
  ], 8, () => paint.accent, true);
}

export function addBlades(data, paint) {
  for (const sign of [-1, 1]) {
    const tip = sign * 1.08;
    const root = sign * 0.2;
    addPanel(data, [-0.09, root, -0.2], [0.09, root, -0.18], [0.07, tip, -0.22], [-0.06, tip, -0.24], paint.prop);
    // Painted tips.
    addPanel(data, [-0.065, tip * 0.88, -0.235], [0.075, tip * 0.88, -0.215], [0.07, tip, -0.22], [-0.06, tip, -0.24], paint.accent);
  }
}

export function addPropDisc(data) {
  const segments = 24;
  const color = [0.85, 0.85, 0.85];
  for (let i = 0; i < segments; i += 1) {
    const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2;
    const p0 = [Math.cos(a0) * 1.08, Math.sin(a0) * 1.08, -0.22];
    const p1 = [Math.cos(a1) * 1.08, Math.sin(a1) * 1.08, -0.22];
    addTriangle(data, [0, 0, -0.22], p1, p0, color);
    addTriangle(data, [0, 0, -0.22], p0, p1, color);
  }
}
