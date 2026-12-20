// Builds flat-shaded triangle meshes (position, normal, colour per vertex) on the CPU and uploads
// them as one interleaved buffer in a vertex array. Every model in the game, from the terrain to
// the propeller, is made with these few primitives.
import { cross, mat4Multiply, normalize, sub, transformPoint } from '../core/math3d.js';

/**
 * Mesh data to fill. With `triangles` given, the vertices go straight into a typed array of that
 * size (terrain chunks built while flying, without growing a large array and leaving garbage).
 */
export function createMeshData(triangles) {
  if (triangles) return { values: new Float32Array(triangles * 27), count: 0, transform: null, fixed: true };
  return { values: [], count: 0, transform: null };
}

function place(data, p) {
  return data.transform ? transformPoint(data.transform, p) : p;
}

function writeVertex(data, p, n, c) {
  const v = data.values;
  if (data.fixed) {
    let o = data.count * 9;
    v[o++] = p[0]; v[o++] = p[1]; v[o++] = p[2];
    v[o++] = n[0]; v[o++] = n[1]; v[o++] = n[2];
    v[o++] = c[0]; v[o++] = c[1]; v[o] = c[2];
  } else v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2]);
  data.count += 1;
}

/** One triangle, counter-clockwise seen from outside, with a face normal and one colour. */
export function addTriangle(data, a, b, c, color) {
  const pa = place(data, a), pb = place(data, b), pc = place(data, c);
  const n = normalize(cross(sub(pb, pa), sub(pc, pa)));
  writeVertex(data, pa, n, color);
  writeVertex(data, pb, n, color);
  writeVertex(data, pc, n, color);
}

/** Triangle with a per-vertex colour (used by terrain to blend strata). */
export function addTriangleColors(data, a, b, c, ca, cb, cc) {
  const n = normalize(cross(sub(b, a), sub(c, a)));
  writeVertex(data, a, n, ca);
  writeVertex(data, b, n, cb);
  writeVertex(data, c, n, cc);
}

export function addQuad(data, a, b, c, d, color) {
  addTriangle(data, a, b, c, color);
  addTriangle(data, a, c, d, color);
}

/** A double-sided quad, for decals and thin plates whose facing does not matter. */
export function addPanel(data, a, b, c, d, color) {
  addQuad(data, a, b, c, d, color);
  addQuad(data, d, c, b, a, color);
}

/** Axis-aligned box centred at `c` with full sizes `s`. */
export function addBox(data, c, s, color) {
  const x0 = c[0] - s[0] / 2, x1 = c[0] + s[0] / 2;
  const y0 = c[1] - s[1] / 2, y1 = c[1] + s[1] / 2;
  const z0 = c[2] - s[2] / 2, z1 = c[2] + s[2] / 2;
  addQuad(data, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color);
  addQuad(data, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color);
  addQuad(data, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color);
  addQuad(data, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color);
  addQuad(data, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color);
  addQuad(data, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color);
}

/**
 * A lofted tube along -z through cross-sections, each { z, w, h, y } (half width, half height,
 * centre height), drawn as `sides`-gon rings. `colorAt(ringIndex, sideIndex)` colours each panel.
 */
export function addLoft(data, sections, sides, colorAt, capEnds) {
  const rings = sections.map((s) => {
    const ring = [];
    for (let i = 0; i < sides; i += 1) {
      const angle = (i / sides) * Math.PI * 2 + Math.PI / sides;
      ring.push([Math.cos(angle) * s.w, s.y + Math.sin(angle) * s.h, s.z]);
    }
    return ring;
  });
  for (let r = 0; r < rings.length - 1; r += 1) {
    for (let i = 0; i < sides; i += 1) {
      const j = (i + 1) % sides;
      const a = rings[r][i], b = rings[r][j], c = rings[r + 1][j], d = rings[r + 1][i];
      if (sections[r].z < sections[r + 1].z) addQuad(data, a, b, c, d, colorAt(r, i));
      else addQuad(data, a, d, c, b, colorAt(r, i));
    }
  }
  if (capEnds) {
    const first = rings[0], last = rings[rings.length - 1];
    const fc = [0, sections[0].y, sections[0].z];
    const lc = [0, sections[sections.length - 1].y, sections[sections.length - 1].z];
    for (let i = 0; i < sides; i += 1) {
      const j = (i + 1) % sides;
      addTriangle(data, fc, first[j], first[i], colorAt(0, i));
      addTriangle(data, lc, last[i], last[j], colorAt(rings.length - 2, i));
    }
  }
}

/** Cylinder along local +y from y0 to y1 with radius r. */
export function addCylinder(data, center, radius, y0, y1, sides, color) {
  for (let i = 0; i < sides; i += 1) {
    const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
    const p0 = [center[0] + Math.cos(a0) * radius, 0, center[2] + Math.sin(a0) * radius];
    const p1 = [center[0] + Math.cos(a1) * radius, 0, center[2] + Math.sin(a1) * radius];
    addQuad(data, [p0[0], y0, p0[2]], [p0[0], y1, p0[2]], [p1[0], y1, p1[2]], [p1[0], y0, p1[2]], color);
    addTriangle(data, [center[0], y1, center[2]], [p1[0], y1, p1[2]], [p0[0], y1, p0[2]], color);
  }
}

/** Cone along +y from base radius at y0 to a point at y1. */
export function addCone(data, center, radius, y0, y1, sides, color) {
  for (let i = 0; i < sides; i += 1) {
    const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
    const p0 = [center[0] + Math.cos(a0) * radius, y0, center[2] + Math.sin(a0) * radius];
    const p1 = [center[0] + Math.cos(a1) * radius, y0, center[2] + Math.sin(a1) * radius];
    addTriangle(data, p0, [center[0], y1, center[2]], p1, color);
    addTriangle(data, [center[0], y0, center[2]], p0, p1, color);
  }
}

/** A thin slab between four corner points (top face) with thickness t downward. */
export function addSlab(data, a, b, c, d, t, color, edgeColor, bottomColor) {
  const down = (p) => [p[0], p[1] - t, p[2]];
  addQuad(data, a, b, c, d, color);
  addQuad(data, down(d), down(c), down(b), down(a), bottomColor || color);
  const e = edgeColor || color;
  addQuad(data, down(a), down(b), b, a, e);
  addQuad(data, down(b), down(c), c, b, e);
  addQuad(data, down(c), down(d), d, c, e);
  addQuad(data, down(d), down(a), a, d, e);
}

/** Run `build` with every point placed through `matrix` (nested transforms multiply). */
export function withTransform(data, matrix, build) {
  const previous = data.transform;
  data.transform = previous ? mat4Multiply(previous, matrix) : matrix;
  build();
  data.transform = previous;
}

/** Upload mesh data to a vertex array object: { vao, count }. */
export function uploadMesh(gl, data) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data.fixed ? data.values.subarray(0, data.count * 9) : new Float32Array(data.values), gl.STATIC_DRAW);
  const stride = 9 * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
  gl.bindVertexArray(null);
  return { vao, buffer, count: data.count };
}
