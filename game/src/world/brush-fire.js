// A brush fire on the terraces: a scorched patch, a ring of flame tongues and a leaning smoke
// column, plus the white steam puff left when a water drop puts it out, and the falling water
// load itself. Meshes are built at the origin and placed by the mission.
import { addCone, addQuad, addBox, createMeshData, uploadMesh } from '../render/mesh-builder.js';

export function buildFireMeshes(gl) {
  // Scorched ground and flames.
  const flames = createMeshData();
  const segments = 14;
  for (let s = 0; s < segments; s += 1) {
    const a0 = (s / segments) * Math.PI * 2, a1 = ((s + 1) / segments) * Math.PI * 2;
    // Centre, then the later angle, then the earlier: the wedge faces up.
    addQuad(flames, [0, 0.5, 0], [Math.cos(a1) * 34, 0.5, Math.sin(a1) * 34], [Math.cos(a0) * 34, 0.5, Math.sin(a0) * 34], [0, 0.5, 0], [0.12, 0.08, 0.06]);
  }
  for (let i = 0; i < 11; i += 1) {
    const a = i * 2.39996, r = 6 + (i % 4) * 6.5;
    const h = 9 + ((i * 7) % 5) * 3;
    const color = i % 3 === 0 ? [1, 0.86, 0.3] : i % 3 === 1 ? [1, 0.5, 0.08] : [0.95, 0.28, 0.06];
    addCone(flames, [Math.cos(a) * r, 0, Math.sin(a) * r], 2.6 + (i % 3), 0, h, 5, color);
  }
  // Smoke: stacked cones widening and leaning downwind (+x), drawn see-through.
  const smoke = createMeshData();
  for (let i = 0; i < 6; i += 1) {
    const y = 8 + i * 26, r = 12 + i * 7;
    const shade = 0.34 + i * 0.05;
    addCone(smoke, [i * 9, 0, 0], r, y, y + 34, 7, [shade, shade * 0.95, shade * 0.9]);
  }
  // Steam puff over a fire that is out.
  const steam = createMeshData();
  for (let i = 0; i < 4; i += 1) addCone(steam, [i * 4, 0, 0], 10 + i * 3, i * 12, i * 12 + 18, 7, [0.92, 0.93, 0.95]);
  // A falling water load: a loose cluster of pale blue blocks.
  const water = createMeshData();
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.1;
    addBox(water, [Math.cos(a) * (1 + i * 0.4), -i * 0.9, Math.sin(a) * (1 + i * 0.4)], [2.2, 1.6, 2.2], [0.78, 0.9, 1]);
  }
  return { flames: uploadMesh(gl, flames), smoke: uploadMesh(gl, smoke), steam: uploadMesh(gl, steam), water: uploadMesh(gl, water) };
}
