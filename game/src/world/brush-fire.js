// A brush fire on the terraces, built from layers the mission animates: a ragged scorched patch
// that stays after the fire is out; flame sheets in three colour layers (wide red outside, orange,
// a narrow yellow core) set as crossed tongues round a burning front, each layer flickering at its
// own beat; glowing embers that rise and loop; and a tall dark smoke column leaning downwind (built
// leaning along +x and turned to the wind when drawn). Also the white steam puff over a doused fire
// and the falling water load. Meshes are built at the origin and placed by the mission.
import { addBox, addLoft, addTriangle, createMeshData, uploadMesh, withTransform } from '../render/mesh-builder.js';
import { mat4Translation } from '../core/math3d.js';

export const FLAME_LAYERS = [
  { color: [0.92, 0.18, 0.05], width: 1, height: 1, beat: 7.3 },
  { color: [1, 0.5, 0.06], width: 0.72, height: 0.8, beat: 9.1 },
  { color: [1, 0.88, 0.32], width: 0.42, height: 0.55, beat: 12.7 },
];

// Burning tongues round the front: [angle, distance from centre, width, height].
const TONGUES = Array.from({ length: 14 }, (_, i) => [i * 2.39996, 4 + (i % 5) * 5.2, 5 + (i % 3) * 1.6, 14 + ((i * 7) % 5) * 4.2]);

function hash(i) {
  const s = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * One flame sheet standing at (x, z), facing `angle`, `w` wide at the foot and `h` tall: a wavy
 * tongue with a curled tip, double-sided so it reads from every side.
 */
function addFlameSheet(data, x, z, angle, w, h, color, lean) {
  const ax = Math.cos(angle), az = Math.sin(angle);
  const outline = [[-1, 0], [-0.85, 0.22], [-0.55, 0.42], [-0.62, 0.6], [-0.28, 0.78], [0.12 + lean, 1], [0.1, 0.72], [0.48, 0.55], [0.4, 0.36], [0.82, 0.2], [1, 0]];
  const at = ([u, v]) => [x + ax * u * w * 0.5 + lean * v * h * 0.15, v * h, z + az * u * w * 0.5];
  const base = [x, 0, z];
  for (let i = 0; i < outline.length - 1; i += 1) {
    const a = at(outline[i]), b = at(outline[i + 1]);
    addTriangle(data, base, a, b, color);
    addTriangle(data, base, b, a, color);
  }
}

function buildFlameLayer(layer) {
  const data = createMeshData();
  TONGUES.forEach(([angle, r, w, h], i) => {
    const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
    const lean = (hash(i) - 0.5) * 0.5;
    // Two crossed sheets per tongue, each layer turned a little so the colours interleave.
    for (const turn of [0, Math.PI / 2]) addFlameSheet(data, x, z, angle + turn + layer.width * 0.4, w * layer.width * 1.4, h * layer.height, layer.color, lean);
  });
  return data;
}

/** A ragged blackened patch with a brown singed edge and grey ash flecks, just above the ground. */
function buildScorch() {
  const data = createMeshData();
  const n = 22;
  const radius = (i) => 26 + hash(i) * 12;
  for (let i = 0; i < n; i += 1) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const r0 = radius(i), r1 = radius((i + 1) % n);
    const inner0 = [Math.cos(a0) * r0 * 0.72, 0.7, Math.sin(a0) * r0 * 0.72], inner1 = [Math.cos(a1) * r1 * 0.72, 0.7, Math.sin(a1) * r1 * 0.72];
    const outer0 = [Math.cos(a0) * r0, 0.6, Math.sin(a0) * r0], outer1 = [Math.cos(a1) * r1, 0.6, Math.sin(a1) * r1];
    addTriangle(data, [0, 0.75, 0], inner1, inner0, [0.07, 0.05, 0.04]);
    addTriangle(data, inner0, inner1, outer1, [0.22, 0.13, 0.07]);
    addTriangle(data, inner0, outer1, outer0, [0.22, 0.13, 0.07]);
  }
  for (let i = 0; i < 16; i += 1) {
    const a = hash(i + 50) * Math.PI * 2, r = hash(i + 80) * 20;
    addBox(data, [Math.cos(a) * r, 0.8, Math.sin(a) * r], [2 + hash(i) * 2, 0.15, 2 + hash(i + 9) * 2], [0.42, 0.4, 0.38]);
  }
  return data;
}

/** Embers: small hot flecks spread through a 60 m column; the mission lifts and loops them. */
function buildEmbers() {
  const data = createMeshData();
  for (let i = 0; i < 46; i += 1) {
    const a = hash(i + 3) * Math.PI * 2, r = 3 + hash(i + 7) * 22;
    const color = i % 3 ? [1, 0.55, 0.1] : [1, 0.85, 0.35];
    addBox(data, [Math.cos(a) * r + hash(i) * 8, hash(i + 11) * 60, Math.sin(a) * r], [0.6, 0.6, 0.6], color);
  }
  return data;
}

/** A rounded puff: a lofted ball of `r` with its centre at (x, y, z). */
function addPuff(data, x, y, z, r, color) {
  // The loft runs along z through ever wider then narrower rings: an ellipsoid, moved out in x.
  const sections = [-1, -0.7, 0, 0.7, 1].map((k) => ({ z: z + k * r, w: r * Math.sqrt(1 - k * k * 0.92), h: r * Math.sqrt(1 - k * k * 0.92) * 0.9, y }));
  withTransform(data, mat4Translation(x, 0, 0), () => addLoft(data, sections, 8, () => color, true));
}

/**
 * The smoke column: puffs rising 250 m, widening and bending downwind (+x) as they climb. The
 * core is dark and dense, the outer veil paler; both are drawn see-through.
 */
function buildSmoke(outer) {
  const data = createMeshData();
  for (let i = 0; i < 12; i += 1) {
    const k = i / 11;
    const y = 10 + k * 250;
    const r = (outer ? 16 : 10) + k * (outer ? 46 : 30);
    const drift = k * k * 170;
    const shade = outer ? 0.36 + k * 0.22 : 0.12 + k * 0.2;
    const wobble = (hash(i + (outer ? 40 : 0)) - 0.5) * r * 0.5;
    addPuff(data, drift + wobble, y, (hash(i + 21) - 0.5) * r * 0.4, r, [shade, shade * 0.96, shade * 0.92]);
  }
  return data;
}

export function buildFireMeshes(gl) {
  // Steam puff over a fire that is out.
  const steam = createMeshData();
  for (let i = 0; i < 5; i += 1) addPuff(steam, i * 5, 8 + i * 13, 0, 10 + i * 3, [0.92, 0.93, 0.95]);
  // A falling water load: a loose cluster of pale blue blocks.
  const water = createMeshData();
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.1;
    addBox(water, [Math.cos(a) * (1 + i * 0.4), -i * 0.9, Math.sin(a) * (1 + i * 0.4)], [2.2, 1.6, 2.2], [0.78, 0.9, 1]);
  }
  return {
    scorch: uploadMesh(gl, buildScorch()),
    flames: FLAME_LAYERS.map((layer) => ({ mesh: uploadMesh(gl, buildFlameLayer(layer)), beat: layer.beat })),
    embers: uploadMesh(gl, buildEmbers()),
    smokeCore: uploadMesh(gl, buildSmoke(false)),
    smokeVeil: uploadMesh(gl, buildSmoke(true)),
    steam: uploadMesh(gl, steam),
    water: uploadMesh(gl, water),
  };
}
