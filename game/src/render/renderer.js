// Draws one frame of the 3D scene: the sky, then every opaque draw (terrain, runways, rings,
// aircraft, water), then the instanced props in one block, and last the transparent draws (prop
// disc, ring glow, shadow) and the cockpit overlay. Counts draws and triangles for the probe.
import { createProgram } from './gl-context.js';
import { INSTANCED_VERTEX, LIT_FRAGMENT, LIT_VERTEX, SKY_FRAGMENT, SKY_VERTEX } from './shaders.js';
import { mat4Identity, mat4Invert, mat4LookAt, mat4Multiply, mat4Perspective } from '../core/math3d.js';

const WHITE = [1, 1, 1];

/** The view-projection matrix a camera gives on a viewport of the given aspect. */
export function viewProjection(camera, aspect) {
  const projection = mat4Perspective(camera.fov, aspect, camera.near || 0.5, camera.far || 42000);
  return mat4Multiply(projection, mat4LookAt(camera.eye, camera.target, camera.up));
}

export function createRenderer(gl) {
  const lit = createProgram(gl, LIT_VERTEX, LIT_FRAGMENT);
  const instanced = createProgram(gl, INSTANCED_VERTEX, LIT_FRAGMENT);
  const sky = createProgram(gl, SKY_VERTEX, SKY_FRAGMENT);
  const emptyVao = gl.createVertexArray();
  const identity = mat4Identity();
  const stats = { draws: 0, instances: 0, triangles: 0 };
  let frame = null;
  let current = null;
  let strataUploaded = null;

  function setEnvironment(program, env, camera, time) {
    gl.uniform3fv(program.u('uCamera'), camera.eye);
    gl.uniform3fv(program.u('uSunDir'), env.sunDir);
    gl.uniform3fv(program.u('uSunColor'), env.sunColor);
    gl.uniform1f(program.u('uTime'), time);
  }

  /** Switch to a lit program, giving it this frame's camera, light and fog the first time. */
  function use(program) {
    if (current === program) return;
    gl.useProgram(program.program);
    current = program;
    if (program.frameSet === frame.id) return;
    program.frameSet = frame.id;
    const { env, camera, time, viewProj } = frame;
    gl.uniformMatrix4fv(program.u('uViewProj'), false, viewProj);
    setEnvironment(program, env, camera, time);
    gl.uniform3fv(program.u('uSkyFill'), env.skyFill);
    gl.uniform3fv(program.u('uGroundFill'), env.groundFill);
    gl.uniform3fv(program.u('uFogColor'), env.fogColor);
    gl.uniform3fv(program.u('uHorizon'), env.horizon);
    gl.uniform1f(program.u('uFogDensity'), env.fogDensity);
    gl.uniform1f(program.u('uFogHeight'), env.fogHeight === undefined ? 200 : env.fogHeight);
    if (program === lit) strataUploaded = null;
  }

  function drawItem(item) {
    const program = item.instanced ? instanced : lit;
    use(program);
    gl.uniform1f(program.u('uStrataOn'), item.strata ? 1 : 0);
    if (item.strata && item.strata !== strataUploaded && program === lit) {
      // Terrain: the rock band colours and their height, for the level strata on the cliffs.
      const colors = new Float32Array(24);
      item.strata.strata.slice(0, 8).forEach((c, i) => colors.set(c, i * 3));
      gl.uniform3fv(lit.u('uStrataColors'), colors);
      gl.uniform1f(lit.u('uStrataCount'), Math.min(8, item.strata.strata.length));
      gl.uniform1f(lit.u('uBandHeight'), item.strata.bandHeight);
      strataUploaded = item.strata;
    }
    if (program === lit) gl.uniformMatrix4fv(lit.u('uModel'), false, item.model || identity);
    gl.uniform3fv(program.u('uTint'), item.tint || WHITE);
    gl.uniform1f(program.u('uEmissive'), item.emissive || 0);
    gl.uniform1f(program.u('uSpecular'), item.specular || 0);
    gl.uniform1f(program.u('uWater'), item.water ? 1 : 0);
    gl.uniform1f(program.u('uWaves'), item.waves || 0);
    gl.uniform1f(program.u('uAlpha'), item.alpha === undefined ? 1 : item.alpha);
    gl.bindVertexArray(item.mesh.vao);
    if (item.instanced) {
      gl.drawArraysInstanced(gl.TRIANGLES, 0, item.mesh.count, item.instanceCount);
      stats.instances += item.instanceCount;
      stats.triangles += (item.mesh.count / 3) * item.instanceCount;
    } else {
      gl.drawArrays(gl.TRIANGLES, 0, item.mesh.count);
      stats.triangles += item.mesh.count / 3;
    }
    stats.draws += 1;
  }

  /**
   * Render `draws` seen from `camera` ({ eye, target, up, fov }) under atmosphere `env` into a
   * viewport of `width` x `height`. Draws are { mesh, model, tint, emissive, specular, water,
   * alpha, transparent, overlay, instanced + instanceCount }.
   */
  function render(draws, camera, env, width, height, time) {
    stats.draws = 0;
    stats.instances = 0;
    stats.triangles = 0;
    gl.viewport(0, 0, width, height);
    gl.clearColor(env.horizon[0], env.horizon[1], env.horizon[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const viewProj = viewProjection(camera, width / height);
    frame = { id: (frame ? frame.id : 0) + 1, env, camera, time, viewProj };
    current = null;

    // Sky first, depth writes off, at the far plane.
    gl.useProgram(sky.program);
    gl.depthMask(false);
    gl.disable(gl.DEPTH_TEST);
    gl.uniformMatrix4fv(sky.u('uInvViewProj'), false, mat4Invert(viewProj));
    setEnvironment(sky, env, camera, time);
    gl.uniform3fv(sky.u('uZenith'), env.zenith);
    gl.uniform3fv(sky.u('uHorizon'), env.horizon);
    gl.uniform3fv(sky.u('uFogColor'), env.fogColor);
    gl.uniform3fv(sky.u('uCloudLit'), env.cloudLit);
    gl.uniform3fv(sky.u('uCloudShade'), env.cloudShade);
    gl.uniform1f(sky.u('uCloudCover'), env.cloudCover);
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);

    gl.disable(gl.BLEND);
    for (const item of draws) if (!item.transparent && !item.overlay && !item.instanced) drawItem(item);
    for (const item of draws) if (item.instanced && item.instanceCount > 0) drawItem(item);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const item of draws) if (item.transparent) drawItem(item);
    gl.depthMask(true);
    // Overlays (the cockpit's own nose and frame) draw last over a cleared depth buffer.
    const overlays = draws.filter((item) => item.overlay);
    if (overlays.length > 0) {
      gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      for (const item of overlays) drawItem(item);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    return viewProj;
  }

  return { render, stats };
}
