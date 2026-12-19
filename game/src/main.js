// Entry point (preview build): renders the aircraft shape check and the art-direction looks.
import { createGL } from './render/gl-context.js';
import { createRenderer } from './render/renderer.js';
import { buildAircraftMeshes, aircraftDraws } from './aircraft/aircraft-mesh.js';
import { createHeightmap } from './world/terrain-heightmap.js';
import { buildTerrainMesh, buildSkirtMesh } from './world/terrain-mesh.js';
import { buildWaterMesh } from './world/water.js';
import { getAtmosphere } from './world/atmosphere.js';
import { canyonCenterX } from './world/canyon-path.js';
import { normalize, cross, sub, add, scale } from './core/math3d.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || 'look';
const look = params.get('look') || 'mesa';
const canvas = document.getElementById('scene');
canvas.width = 1280;
canvas.height = 720;
const gl = createGL(canvas, true);
const renderer = createRenderer(gl);

function planeAt(position, forward) {
  const f = normalize(forward);
  const right = normalize(cross(f, [0, 1, 0]));
  const up = cross(right, f);
  return { position, forward: f, right, up, gearPosition: 1 };
}

if (shot === 'shape') {
  const meshes = buildAircraftMeshes(gl, 'flat');
  const env = { ...getAtmosphere('afternoon'), zenith: [0.92, 0.92, 0.9], horizon: [0.92, 0.92, 0.9], fogColor: [0.92, 0.92, 0.9], cloudCover: 0, fogDensity: 0 };
  const plane = planeAt([0, 0, 0], [0.3, -0.05, -1]);
  const eye = [-9, 4.5, 14];
  renderer.render(aircraftDraws(meshes, plane, { propAngle: 0.5, rpm: 0 }), { eye, target: [0, 0.3, 0], up: [0, 1, 0], fov: 0.75 }, env, 1280, 720, 0);
} else {
  const heightmap = createHeightmap(7, look);
  const terrain = buildTerrainMesh(gl, heightmap);
  const skirt = buildSkirtMesh(gl, heightmap);
  const water = buildWaterMesh(gl, heightmap);
  const meshes = buildAircraftMeshes(gl, 'survey');
  const env = getAtmosphere(look === 'mesa' ? 'golden' : look === 'fjord' ? 'dawn' : 'dusk');
  const z = 800;
  const x = canyonCenterX(z);
  const ground = heightmap.surfaceAt(x, z);
  const forward = normalize([canyonCenterX(z - 200) - x, 0, -200]);
  const position = [x, ground + 160, z];
  const plane = planeAt(position, forward);
  const eye = add(add(position, scale(forward, -22)), [0, 6, 0]);
  const draws = [
    { mesh: terrain }, { mesh: skirt },
    { mesh: water, water: true, specular: 0.8 },
    ...aircraftDraws(meshes, plane, { propAngle: 0.3, rpm: 0.9 }),
  ];
  renderer.render(draws, { eye, target: add(position, scale(forward, 30)), up: [0, 1, 0], fov: 1.0 }, env, 1280, 720, 0);
  void sub;
}
requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
