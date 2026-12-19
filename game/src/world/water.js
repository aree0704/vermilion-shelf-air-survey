// The river (or sea) surface: one large plane at the look's water level. The terrain hides it
// everywhere the ground is higher, so it shows only in the gorge bottom.
import { addQuad, createMeshData, uploadMesh } from '../render/mesh-builder.js';

const WATER_COLORS = {
  mesa: [0.25, 0.55, 0.55],
  fjord: [0.16, 0.3, 0.38],
  cinder: [0.12, 0.42, 0.45],
};

export function buildWaterMesh(gl, heightmap) {
  const data = createMeshData();
  const y = heightmap.waterLevel;
  const r = 20480;
  const color = WATER_COLORS[heightmap.look] || WATER_COLORS.mesa;
  addQuad(data, [-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r], color);
  return uploadMesh(gl, data);
}
