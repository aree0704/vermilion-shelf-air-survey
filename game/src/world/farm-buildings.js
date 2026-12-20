// The farms of the plains and their machines, each built once at real size and drawn as instances:
// a white farmhouse with a slate roof, a red barn, a grain silo, round hay bales, and the wind
// turbine in two parts (the tower with its nacelle, and the three-bladed rotor that spins).
import { addBox, addCylinder, addCone, addQuad, addTriangle } from '../render/mesh-builder.js';

const WINDOW = [0.16, 0.2, 0.26];

/** A two-storey farmhouse 10 m wide. */
export function addFarmhouse(data) {
  const wall = [0.95, 0.93, 0.86], roof = [0.34, 0.36, 0.42];
  addBox(data, [0, 3.2, 0], [10, 6.4, 7], wall);
  addQuad(data, [-5.4, 6.4, 3.9], [5.4, 6.4, 3.9], [5.4, 9.6, 0], [-5.4, 9.6, 0], roof);
  addQuad(data, [5.4, 6.4, -3.9], [-5.4, 6.4, -3.9], [-5.4, 9.6, 0], [5.4, 9.6, 0], roof.map((c) => c * 0.8));
  addTriangle(data, [5, 6.4, 3.5], [5, 6.4, -3.5], [5, 9.4, 0], wall);
  addTriangle(data, [-5, 6.4, -3.5], [-5, 6.4, 3.5], [-5, 9.4, 0], wall);
  addBox(data, [-3.6, 9.4, 0], [1, 2.4, 1], [0.6, 0.36, 0.28]);
  for (const x of [-3, 0, 3]) for (const y of [1.8, 4.6]) addBox(data, [x, y, 3.52], [1.2, 1.3, 0.1], WINDOW);
  addBox(data, [0, 1.2, 3.55], [1.2, 2.4, 0.1], [0.24, 0.4, 0.3]);
}

/** A red barn 16 m long with a steep roof and white doors. */
export function addBarn(data) {
  const red = [0.72, 0.18, 0.14], roof = [0.3, 0.3, 0.32], white = [0.94, 0.92, 0.86];
  addBox(data, [0, 3.5, 0], [10, 7, 16], red);
  addQuad(data, [-5.6, 7, 8.4], [-5.6, 7, -8.4], [0, 11.5, -8.4], [0, 11.5, 8.4], roof);
  addQuad(data, [5.6, 7, -8.4], [5.6, 7, 8.4], [0, 11.5, 8.4], [0, 11.5, -8.4], roof.map((c) => c * 0.8));
  addTriangle(data, [-5, 7, 8], [5, 7, 8], [0, 11.2, 8], red);
  addTriangle(data, [5, 7, -8], [-5, 7, -8], [0, 11.2, -8], red);
  addBox(data, [0, 2.6, 8.03], [4.4, 5.2, 0.1], white);
  addBox(data, [0, 2.6, 8.06], [4, 4.8, 0.1], red.map((c) => c * 0.8));
}

/** A grain silo 16 m tall. */
export function addSilo(data) {
  addCylinder(data, [0, 0, 0], 2.6, 0, 14, 10, [0.78, 0.8, 0.82]);
  addCone(data, [0, 0, 0], 2.8, 14, 16.4, 10, [0.6, 0.62, 0.66]);
}

/** A round hay bale 1.6 m across, lying on its side. */
export function addHayBale(data) {
  const hay = [0.86, 0.76, 0.42];
  const sides = 8;
  for (let i = 0; i < sides; i += 1) {
    const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
    const p = (a, x) => [x, 0.8 + Math.sin(a) * 0.8, Math.cos(a) * 0.8];
    addQuad(data, p(a0, -0.7), p(a1, -0.7), p(a1, 0.7), p(a0, 0.7), hay);
    addTriangle(data, [0.7, 0.8, 0], p(a0, 0.7), p(a1, 0.7), hay.map((c) => c * 0.9));
    addTriangle(data, [-0.7, 0.8, 0], p(a1, -0.7), p(a0, -0.7), hay.map((c) => c * 0.9));
  }
}

/** The turbine tower (64 m to the hub) with its nacelle, facing -z. */
export function addTurbineTower(data) {
  const white = [0.94, 0.95, 0.96];
  const sections = 4;
  for (let k = 0; k < sections; k += 1) {
    const y0 = (k / sections) * 62, y1 = ((k + 1) / sections) * 62;
    const r0 = 2.1 - k * 0.32, r1 = 2.1 - (k + 1) * 0.32;
    for (let i = 0; i < 8; i += 1) {
      const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2;
      addQuad(data, [Math.cos(a0) * r0, y0, Math.sin(a0) * r0], [Math.cos(a0) * r1, y1, Math.sin(a0) * r1], [Math.cos(a1) * r1, y1, Math.sin(a1) * r1], [Math.cos(a1) * r0, y0, Math.sin(a1) * r0], white);
    }
  }
  addBox(data, [0, 64, 1.4], [3, 3.2, 8], white);
  addBox(data, [0, 0.4, 0], [6, 0.8, 6], [0.6, 0.6, 0.6]);
}

/** The rotor: hub and three 27 m blades in the local x-y plane, spun about z by the shader. */
export function addTurbineRotor(data) {
  const white = [0.96, 0.96, 0.97];
  for (let b = 0; b < 3; b += 1) {
    const a = (b / 3) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (r, w, z) => [c * r - s * w, s * r + c * w, z];
    addQuad(data, at(1.2, -1.1, 0.2), at(27, -0.3, 0.1), at(27, 0.25, 0), at(1.2, 0.9, 0), white);
    addQuad(data, at(1.2, 0.9, 0), at(27, 0.25, 0), at(27, -0.3, 0.1), at(1.2, -1.1, 0.2), white.map((v) => v * 0.86));
    // A red tip band, as on the real thing.
    addQuad(data, at(24, -0.4, 0.12), at(27, -0.3, 0.12), at(27, 0.25, 0.02), at(24, 0.35, 0.02), [0.85, 0.2, 0.16]);
  }
  // The spinner: a short cone pointing into the wind (-z).
  for (let i = 0; i < 6; i += 1) {
    const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2;
    addTriangle(data, [Math.cos(a1) * 1.2, Math.sin(a1) * 1.2, -0.4], [Math.cos(a0) * 1.2, Math.sin(a0) * 1.2, -0.4], [0, 0, -2.4], white);
  }
  addBox(data, [0, 0, 0.2], [2.4, 2.4, 1.2], white);
}
