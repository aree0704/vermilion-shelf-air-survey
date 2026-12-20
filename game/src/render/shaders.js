// GLSL sources: a lit flat-shaded surface shader with sun, sky-fill light, aerial fog and an
// optional water ripple; and a full-screen sky shader with a sun disc, haze and a cloud deck.

export const LIT_VERTEX = `#version 300 es
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aColor;
uniform mat4 uViewProj;
uniform mat4 uModel;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vColor;
void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vWorld = world.xyz;
  vNormal = mat3(uModel) * aNormal;
  vColor = aColor;
  gl_Position = uViewProj * world;
}`;

// Instanced props: one base mesh drawn many times. Per instance: position and scale (aInstA), and
// yaw, colour tint, vertical stretch and spin rate (aInstB). Spin turns the mesh about its own z
// axis first (turbine rotors), then the prop is scaled, turned to its yaw and moved into place.
export const INSTANCED_VERTEX = `#version 300 es
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aColor;
layout(location=3) in vec4 aInstA;
layout(location=4) in vec4 aInstB;
uniform mat4 uViewProj;
uniform float uTime;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vColor;
void main() {
  vec3 p = aPosition;
  vec3 n = aNormal;
  if (aInstB.w != 0.0) {
    float a = uTime * aInstB.w + aInstA.x * 0.013;
    float c = cos(a), s = sin(a);
    p = vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
    n = vec3(c * n.x - s * n.y, s * n.x + c * n.y, n.z);
  }
  p *= vec3(aInstA.w, aInstA.w * aInstB.z, aInstA.w);
  float cy = cos(aInstB.x), sy = sin(aInstB.x);
  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);
  n = vec3(cy * n.x + sy * n.z, n.y, -sy * n.x + cy * n.z);
  vWorld = p + aInstA.xyz;
  vNormal = n;
  vColor = aColor * aInstB.y;
  gl_Position = uViewProj * vec4(vWorld, 1.0);
}`;

export const LIT_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vColor;
uniform vec3 uCamera;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyFill;
uniform vec3 uGroundFill;
uniform vec3 uFogColor;
uniform vec3 uHorizon;
uniform float uStrataOn;
uniform vec3 uStrataColors[8];
uniform float uStrataCount;
uniform float uBandHeight;
uniform float uFogDensity;
uniform float uFogHeight;
uniform vec3 uTint;
uniform float uEmissive;
uniform float uSpecular;
uniform float uWater;
uniform float uWaves;
uniform float uTime;
uniform float uAlpha;
out vec4 outColor;

float bandNoise(vec2 p) {
  return sin(p.x * 0.11 + uTime * 0.9) * 0.5 + sin(p.y * 0.07 - uTime * 0.6) * 0.5 + sin((p.x + p.y) * 0.19 + uTime * 1.3) * 0.25;
}

void main() {
  vec3 n = normalize(vNormal);
  if (uWater > 0.5) {
    float e = 1.5;
    float h = bandNoise(vWorld.xz);
    float hx = bandNoise(vWorld.xz + vec2(e, 0.0));
    float hz = bandNoise(vWorld.xz + vec2(0.0, e));
    n = normalize(vec3(-(hx - h) * 0.35, 1.0, -(hz - h) * 0.35));
  }
  vec3 toCam = uCamera - vWorld;
  float dist = length(toCam);
  vec3 view = toCam / max(dist, 0.001);
  float sunLight = max(dot(n, uSunDir), 0.0);
  float hemi = n.y * 0.5 + 0.5;
  vec3 base = vColor * uTint;
  if (uStrataOn > 0.5) {
    // Terrain: unpack the cliff share from red and paint level strata by world height, with a
    // slow wobble and a thin darker seam at the foot of each layer.
    float q = floor(vColor.r / 4.0);
    vec3 flatColor = vec3(vColor.r - 4.0 * q, vColor.g, vColor.b);
    float cliff = q / 8.0;
    float wob = sin(vWorld.x / 310.0) * sin(vWorld.z / 270.0) * uBandHeight * 0.6 + sin((vWorld.x + vWorld.z) / 97.0) * 1.2;
    float raw = (vWorld.y + wob) / uBandHeight;
    float layer = raw + 0.45 * sin(raw * 1.7) + 0.25 * sin(raw * 0.61);
    float pick = fract(sin(floor(layer) * 12.9898 + 4.1) * 43758.5453);
    int index = int(min(pick * uStrataCount, uStrataCount - 1.0));
    vec3 rock = uStrataColors[index] * (0.9 + 0.1 * smoothstep(0.0, 0.14, fract(layer)));
    base = mix(flatColor, rock, cliff) * uTint;
  }
  float foam = 0.0;
  if (uWater > 0.5) {
    // Water colour comes from the tint; the vertex colour carries shore (r) and flow (gb).
    base = uTint;
    vec2 flow = normalize(vColor.gb * 2.0 - 1.0 + vec2(0.0001));
    vec2 side = vec2(-flow.y, flow.x);
    float s = dot(vWorld.xz, flow);
    float t = dot(vWorld.xz, side);
    float near = 1.0 - smoothstep(600.0, 2600.0, dist);
    float lane = sin(t * 0.21 + sin(s * 0.013) * 2.4) * 0.5 + 0.5;
    float pulse = sin(s * 0.045 - uTime * 2.2 + t * 0.07) * 0.5 + 0.5;
    float streak = smoothstep(0.86, 0.97, lane) * smoothstep(0.35, 0.9, pulse);
    base = mix(base, vec3(0.62, 0.86, 0.84), streak * 0.55 * near);
    base *= 0.92 + 0.1 * vColor.r;
    float edge = vColor.r + 0.1 * sin(s * 0.21 + uTime * 1.7);
    foam = smoothstep(0.62, 0.9, edge);
    if (uWaves > 0.0) {
      // Open sea: a surf line rolling in over the shallows, and whitecaps that come and go.
      float surf = smoothstep(0.3, 0.45, vColor.r) * smoothstep(0.62, 0.48, vColor.r);
      surf *= smoothstep(0.55, 0.95, sin(s * 0.06 - uTime * 1.4 + sin(t * 0.01) * 3.0) * 0.5 + 0.5);
      vec2 cellPos = vWorld.xz / 26.0;
      vec2 cell = floor(cellPos);
      float r = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
      vec2 f = fract(cellPos) - 0.5;
      float life = fract(r * 7.0 + uTime * 0.12);
      float cap = step(0.9, r) * smoothstep(0.2, 0.04, length(f * vec2(1.0, 2.4))) * smoothstep(0.0, 0.25, life) * smoothstep(1.0, 0.55, life);
      float open = 1.0 - smoothstep(0.1, 0.3, vColor.r);
      foam = max(foam, max(surf * 0.85, cap * open * (1.0 - smoothstep(1200.0, 3600.0, dist))) * uWaves);
      base *= mix(1.04, 0.9, open);
    }
  }
  vec3 light = uSunColor * sunLight + mix(uGroundFill, uSkyFill, hemi);
  // Shade side: a cool, soft tint where the sun does not reach (cliff faces turned away).
  light *= mix(vec3(0.84, 0.9, 1.08), vec3(1.0), smoothstep(0.0, 0.35, sunLight));
  vec3 color = base * light;
  color = mix(color, vec3(0.97, 0.98, 0.95) * (uSunColor * 0.6 + uSkyFill * 0.7), foam * 0.9);
  if (uSpecular > 0.0) {
    vec3 halfway = normalize(uSunDir + view);
    float spec = pow(max(dot(n, halfway), 0.0), 60.0) * uSpecular;
    float fresnel = pow(1.0 - max(dot(n, view), 0.0), 4.0);
    color += uSunColor * spec + uSkyFill * fresnel * uSpecular * 0.8;
  }
  color = mix(color, base, uEmissive);
  float heightFade = exp(-max(vWorld.y - uFogHeight, 0.0) * 0.0009);
  float fog = 1.0 - exp(-dist * uFogDensity * (0.55 + 0.45 * heightFade));
  float sunward = pow(max(dot(-view, uSunDir), 0.0), 6.0);
  // Aerial perspective: far ground loses saturation and lightens towards the horizon sky.
  float aerial = smoothstep(900.0, 14000.0, dist) * (1.0 - uEmissive);
  float luma = dot(color, vec3(0.299, 0.587, 0.114));
  color = mix(color, vec3(luma), aerial * 0.55);
  vec3 hazeColor = mix(uFogColor, uHorizon, 0.6);
  color = mix(color, hazeColor, aerial * 0.42);
  vec3 fogColor = mix(hazeColor, uSunColor * 0.9 + uFogColor * 0.4, sunward * 0.45);
  color = mix(color, fogColor, clamp(fog, 0.0, 1.0) * (1.0 - uEmissive * 0.6));
  outColor = vec4(color, uAlpha);
}`;

export const SKY_VERTEX = `#version 300 es
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vClip;
void main() {
  vClip = corners[gl_VertexID];
  gl_Position = vec4(vClip, 0.9999, 1.0);
}`;

export const SKY_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vClip;
uniform mat4 uInvViewProj;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uFogColor;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform float uCloudCover;
uniform float uTime;
uniform vec3 uCamera;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float clouds(vec2 p) {
  float v = noise(p) * 0.55 + noise(p * 2.1 + 3.1) * 0.28 + noise(p * 4.3 + 7.7) * 0.17;
  return smoothstep(1.0 - uCloudCover, 1.05 - uCloudCover * 0.5, v);
}

void main() {
  vec4 farPoint = uInvViewProj * vec4(vClip, 1.0, 1.0);
  vec4 nearPoint = uInvViewProj * vec4(vClip, -1.0, 1.0);
  vec3 dir = normalize(farPoint.xyz / farPoint.w - nearPoint.xyz / nearPoint.w);
  float up = dir.y;
  float horizonBlend = pow(1.0 - max(up, 0.0), 3.5);
  vec3 color = mix(uZenith, uHorizon, horizonBlend);
  float sunDot = max(dot(dir, uSunDir), 0.0);
  color += uSunColor * (pow(sunDot, 8.0) * 0.35 + pow(sunDot, 64.0) * 0.5);
  color = mix(color, uSunColor * 1.6 + vec3(0.2), smoothstep(0.9993, 0.9997, sunDot));
  if (up > -0.02) {
    float upc = max(up, 0.0);
    vec3 glow = uSunColor * pow(sunDot, 10.0) * 0.4;
    // Layer 1, highest: thin cirrus streaks drawn out along the wind.
    float tc = 6500.0 / max(upc, 0.03);
    vec2 cuv = (uCamera.xz + dir.xz * tc) / 9000.0 + vec2(uTime * 0.002, 0.0);
    float streak = noise(vec2(cuv.x * 1.2, cuv.y * 7.0)) * 0.7 + noise(vec2(cuv.x * 3.0 + 4.0, cuv.y * 15.0)) * 0.3;
    float cirrus = smoothstep(0.55, 0.85, streak) * smoothstep(0.02, 0.25, upc) * (0.25 + uCloudCover * 0.5);
    color = mix(color, uCloudLit + glow, cirrus * 0.55);
    // Layer 2: the broad mid deck.
    float t = (1600.0 - uCamera.y * 0.2) / max(upc, 0.02);
    vec2 uv = (uCamera.xz + dir.xz * t) / 2600.0 + vec2(uTime * 0.004, 0.0);
    float c = clouds(uv);
    float shade = clouds(uv + uSunDir.xz * 0.05);
    vec3 cloudColor = mix(uCloudLit, uCloudShade, clamp(shade * 0.9, 0.0, 1.0)) + glow;
    float fade = smoothstep(0.0, 0.18, upc);
    color = mix(color, cloudColor, c * fade * 0.92);
    // Layer 3: low puffy cumulus with dark bases, nearer and moving faster.
    float tl = max(900.0 - uCamera.y * 0.3, 300.0) / max(upc, 0.02);
    vec2 luv = (uCamera.xz + dir.xz * tl) / 1300.0 + vec2(uTime * 0.007, 3.7);
    float puff = clouds(luv * 1.3 + 9.0);
    float base = clouds(luv * 1.3 + 9.0 - uSunDir.xz * 0.08);
    vec3 puffColor = mix(uCloudLit * 1.04, uCloudShade * 0.85, clamp(base * 1.1 - puff * 0.3, 0.0, 1.0)) + glow;
    color = mix(color, puffColor, puff * smoothstep(0.03, 0.2, upc) * 0.85);
    // Layer 4: banks of cumulus towers standing on the horizon all round, the far bank pale with
    // haze, the near one taller with lit tops and shaded feet.
    float az = atan(dir.z, dir.x);
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      float towers = noise(vec2(az * (4.0 + fk * 2.0) + fk * 11.0, fk * 3.0)) * 0.7 + noise(vec2(az * (10.0 + fk * 4.0), 5.0 + fk)) * 0.3;
      float height = sqrt(max(towers - (0.6 - uCloudCover * 0.35), 0.0)) * (0.05 + fk * 0.035);
      // Billowed edges: the outline swells and dips in small round lobes.
      height *= 0.8 + 0.2 * noise(vec2(az * 60.0, up * 90.0 + fk * 7.0));
      if (height > 0.0 && up < height) {
        float v = clamp(up / height, 0.0, 1.0);
        vec3 bank = mix(uCloudShade, uCloudLit * 1.03, smoothstep(0.0, 0.9, v)) + glow;
        bank = mix(bank, uHorizon, 0.55 - fk * 0.3);
        float edge = smoothstep(0.0, 0.25, (height - up) / height);
        color = mix(color, bank, edge * (0.75 + fk * 0.2));
      }
    }
    if (up < 0.0) color = mix(color, uFogColor, clamp(-up * 30.0, 0.0, 1.0));
  } else {
    color = mix(uHorizon, uFogColor, clamp(-up * 6.0, 0.0, 1.0));
  }
  outColor = vec4(color, 1.0);
}`;
