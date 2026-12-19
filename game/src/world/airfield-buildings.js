// What stands beside each strip: a hangar with a rounded roof and open door, a fuel tank, a
// control hut, and a striped windsock that swings with the wind.
import { addBox, addCylinder, addCone, addQuad, createMeshData, uploadMesh, withTransform } from '../render/mesh-builder.js';
import { mat4Multiply, mat4RotationZ, mat4Translation } from '../core/math3d.js';
import { AIRFIELDS, runwayWorld } from './airfields.js';

function addHangar(data, x, y, z, heading) {
  const roofColor = [0.62, 0.64, 0.66];
  const wall = [0.82, 0.78, 0.7];
  withTransform(data, mat4Multiply(mat4Translation(x, y, z), rotationY(heading)), () => {
    addBox(data, [0, 4, 0], [26, 8, 22], wall);
    // Barrel roof from flat panels.
    const steps = 6;
    for (let i = 0; i < steps; i += 1) {
      const a0 = (i / steps) * Math.PI, a1 = ((i + 1) / steps) * Math.PI;
      const p = (a, zz) => [Math.cos(a) * 13.5, 8 + Math.sin(a) * 5, zz];
      addQuad(data, p(a0, 11.2), p(a0, -11.2), p(a1, -11.2), p(a1, 11.2), roofColor);
    }
    addBox(data, [0, 3.6, -11.1], [18, 7.2, 0.4], [0.12, 0.11, 0.1]);
    addBox(data, [0, 9.2, -11.4], [8, 1.6, 0.3], [0.95, 0.42, 0.1]);
  });
}

function rotationY(heading) {
  const c = Math.cos(-heading), s = Math.sin(-heading);
  const m = new Float32Array(16);
  m[0] = c; m[2] = -s; m[5] = 1; m[8] = s; m[10] = c; m[15] = 1;
  return m;
}

export function buildAirfieldBuildingMesh(gl) {
  const data = createMeshData();
  for (const field of AIRFIELDS) {
    const y = field.elevation;
    const [hx, hz] = runwayWorld(field, -field.length * 0.15, field.width / 2 + 70);
    addHangar(data, hx, y, hz, field.heading + Math.PI / 2);
    const [tx, tz] = runwayWorld(field, field.length * 0.05, field.width / 2 + 55);
    addCylinder(data, [tx, 0, tz], 4.5, y, y + 6, 10, [0.9, 0.9, 0.86]);
    addBox(data, [tx, y + 6.2, tz], [1.2, 0.5, 1.2], [0.95, 0.42, 0.1]);
    const [cx, cz] = runwayWorld(field, -field.length * 0.3, field.width / 2 + 45);
    addBox(data, [cx, y + 2.5, cz], [6, 5, 6], [0.86, 0.72, 0.52]);
    addBox(data, [cx, y + 6, cz], [4, 2, 4], [0.25, 0.4, 0.5]);
  }
  return uploadMesh(gl, data);
}

export function buildWindsockMesh(gl) {
  const data = createMeshData();
  addCylinder(data, [0, 0, 0], 0.15, 0, 7, 5, [0.9, 0.9, 0.9]);
  withTransform(data, mat4Multiply(mat4Translation(0, 6.6, 0), mat4RotationZ(-Math.PI / 2)), () => {
    for (let i = 0; i < 4; i += 1) {
      const color = i % 2 === 0 ? [1, 0.42, 0.1] : [0.97, 0.95, 0.9];
      addCone(data, [0, 0, 0], 0.7 - i * 0.12, i * 1.1, (i + 1) * 1.1 + 0.6, 6, color);
    }
  });
  return uploadMesh(gl, data);
}

/** Windsock draws for every field, swung to point downwind. */
export function windsockDraws(mesh, wind) {
  const draws = [];
  const angle = Math.atan2(wind[2], wind[0]);
  for (const field of AIRFIELDS) {
    const [x, z] = runwayWorld(field, -field.length / 2 + 120, -(field.width / 2 + 25));
    const m = mat4Multiply(mat4Translation(x, field.elevation, z), rotationY(-angle + Math.PI / 2));
    draws.push({ mesh, model: m });
  }
  return draws;
}
