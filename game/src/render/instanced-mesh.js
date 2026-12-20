// Instanced meshes: one base mesh (position, normal, colour) shared by every copy, plus a buffer of
// per-instance values read once per copy: [x, y, z, scale] and [yaw, tint, stretchY, spin].
import { uploadMesh } from './mesh-builder.js';

export const INSTANCE_FLOATS = 8;

/** Upload a base mesh; its buffer is bound again by every chunk that draws copies of it. */
export function uploadBaseMesh(gl, data) {
  return uploadMesh(gl, data);
}

/** A vertex array drawing `instances` (Float32Array, 8 per copy) of `base`. */
export function createInstancedChunk(gl, base, instances) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, base.buffer);
  const stride = 9 * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, instances, gl.STATIC_DRAW);
  const istride = INSTANCE_FLOATS * 4;
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, istride, 0);
  gl.vertexAttribDivisor(3, 1);
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 4, gl.FLOAT, false, istride, 16);
  gl.vertexAttribDivisor(4, 1);
  gl.bindVertexArray(null);
  return { vao, buffer, count: base.count, total: instances.length / INSTANCE_FLOATS };
}
