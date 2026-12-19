// WebGL2 context creation, shader program compilation and uniform lookup.

export function createGL(canvas, preserveDrawingBuffer) {
  const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is not available in this browser');
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  return gl;
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error('shader compile failed: ' + log);
  }
  return shader;
}

/** Link a program and return it with a cached uniform-location lookup `u(name)`. */
export function createProgram(gl, vertexSource, fragmentSource) {
  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.bindAttribLocation(program, 0, 'aPosition');
  gl.bindAttribLocation(program, 1, 'aNormal');
  gl.bindAttribLocation(program, 2, 'aColor');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('program link failed: ' + gl.getProgramInfoLog(program));
  const cache = new Map();
  return {
    program,
    u(name) {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
      return cache.get(name);
    },
  };
}

/** Match the drawing buffer to the canvas's CSS size; returns true when it changed. */
export function resizeCanvas(canvas, maxPixels) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  let width = Math.max(1, Math.round(canvas.clientWidth * ratio));
  let height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  if (width * height > maxPixels) {
    const shrink = Math.sqrt(maxPixels / (width * height));
    width = Math.round(width * shrink);
    height = Math.round(height * shrink);
  }
  if (canvas.width === width && canvas.height === height) return false;
  canvas.width = width;
  canvas.height = height;
  return true;
}
