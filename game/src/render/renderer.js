// Draws one frame of the 3D scene: the sky, then every opaque draw (terrain, runways, rings,
// aircraft), the water, and last the transparent draws (prop disc, ring glow, shadow).
import { createProgram } from './gl-context.js';
import { LIT_FRAGMENT, LIT_VERTEX, SKY_FRAGMENT, SKY_VERTEX } from './shaders.js';
import { mat4Identity, mat4Invert, mat4LookAt, mat4Multiply, mat4Perspective } from '../core/math3d.js';

const WHITE = [1, 1, 1];

export function createRenderer(gl) {
  const lit = createProgram(gl, LIT_VERTEX, LIT_FRAGMENT);
  const sky = createProgram(gl, SKY_VERTEX, SKY_FRAGMENT);
  const emptyVao = gl.createVertexArray();
  const identity = mat4Identity();

  function setEnvironment(program, env, camera, time) {
    gl.uniform3fv(program.u('uCamera'), camera.eye);
    gl.uniform3fv(program.u('uSunDir'), env.sunDir);
    gl.uniform3fv(program.u('uSunColor'), env.sunColor);
    gl.uniform1f(program.u('uTime'), time);
  }

  let strataUploaded = null;
  function drawItem(item) {
    gl.uniform1f(lit.u('uStrataOn'), item.strata ? 1 : 0);
    if (item.strata && item.strata !== strataUploaded) {
      // Terrain: the rock band colours and their height, for the level strata on the cliffs.
      const colors = new Float32Array(24);
      item.strata.strata.slice(0, 8).forEach((c, i) => colors.set(c, i * 3));
      gl.uniform3fv(lit.u('uStrataColors'), colors);
      gl.uniform1f(lit.u('uStrataCount'), Math.min(8, item.strata.strata.length));
      gl.uniform1f(lit.u('uBandHeight'), item.strata.bandHeight);
      strataUploaded = item.strata;
    }
    gl.uniformMatrix4fv(lit.u('uModel'), false, item.model || identity);
    gl.uniform3fv(lit.u('uTint'), item.tint || WHITE);
    gl.uniform1f(lit.u('uEmissive'), item.emissive || 0);
    gl.uniform1f(lit.u('uSpecular'), item.specular || 0);
    gl.uniform1f(lit.u('uWater'), item.water ? 1 : 0);
    gl.uniform1f(lit.u('uAlpha'), item.alpha === undefined ? 1 : item.alpha);
    gl.bindVertexArray(item.mesh.vao);
    gl.drawArrays(gl.TRIANGLES, 0, item.mesh.count);
  }

  /**
   * Render `draws` seen from `camera` ({ eye, target, up, fov }) under atmosphere `env` into a
   * viewport of `width` x `height`. Draws are { mesh, model, tint, emissive, specular, water,
   * alpha, transparent }.
   */
  function render(draws, camera, env, width, height, time) {
    gl.viewport(0, 0, width, height);
    gl.clearColor(env.horizon[0], env.horizon[1], env.horizon[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const projection = mat4Perspective(camera.fov, width / height, camera.near || 0.5, camera.far || 42000);
    const view = mat4LookAt(camera.eye, camera.target, camera.up);
    const viewProj = mat4Multiply(projection, view);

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

    gl.useProgram(lit.program);
    strataUploaded = null;
    gl.uniformMatrix4fv(lit.u('uViewProj'), false, viewProj);
    setEnvironment(lit, env, camera, time);
    gl.uniform3fv(lit.u('uSkyFill'), env.skyFill);
    gl.uniform3fv(lit.u('uGroundFill'), env.groundFill);
    gl.uniform3fv(lit.u('uFogColor'), env.fogColor);
    gl.uniform3fv(lit.u('uHorizon'), env.horizon);
    gl.uniform1f(lit.u('uFogDensity'), env.fogDensity);
    gl.uniform1f(lit.u('uFogHeight'), env.fogHeight === undefined ? 200 : env.fogHeight);

    gl.disable(gl.BLEND);
    for (const item of draws) if (!item.transparent && !item.overlay) drawItem(item);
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

  return { render };
}
