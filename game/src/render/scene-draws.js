// Collects everything the renderer draws for one frame: the shelf, strips and scenery, the
// mission's own objects, the aircraft with its shadow, and the PAPI lamps for the nearest strip.
import { aircraftDraws } from '../aircraft/aircraft-mesh.js';
import { shadowDraw } from '../aircraft/aircraft-shadow.js';
import { papiDraws } from '../world/papi-lights.js';
import { windsockDraws } from '../world/airfield-buildings.js';
import { AIRFIELDS } from '../world/airfields.js';
import { frustumPlanes } from './frustum.js';
import { viewProjection } from './renderer.js';

/** Level unit direction the camera looks along (null when there is no target). */
function viewForward(eye, target) {
  if (!target) return null;
  const dx = target[0] - eye[0], dz = target[2] - eye[2];
  const len = Math.hypot(dx, dz);
  return len > 0.01 ? [dx / len, dz / len] : null;
}

export function worldDraws(world, atmosphere, eye, target, camera, aspect, buildBudget) {
  const view = { eye, forward: viewForward(eye, target), planes: camera && aspect ? frustumPlanes(viewProjection(camera, aspect)) : null, buildBudget };
  return [
    ...world.terrain.draws(view),
    ...world.props.draws(view),
    { mesh: world.skirt, strata: world.terrain.palette },
    { mesh: world.runway },
    { mesh: world.runwayLights, emissive: 0.85 },
    { mesh: world.buildings },
    ...(world.spires ? [{ mesh: world.spires }] : []),
    ...windsockDraws(world.windsock, atmosphere.wind),
    { mesh: world.water, water: true, waves: world.waves, specular: 0.9, tint: world.waterColor },
  ];
}

/** Draws for a frame. `options`: { cockpit, time, eye, mission draws, hidePlane }. */
export function frameDraws(world, atmosphere, plane, options) {
  const draws = worldDraws(world, atmosphere, options.eye, options.target, options.camera, options.aspect, options.buildBudget);
  for (const field of AIRFIELDS) {
    const d = Math.hypot(field.x - options.eye[0], field.z - options.eye[2]);
    if (d < 6000) draws.push(...papiDraws(world.papi, field, options.eye));
  }
  if (options.extra) draws.push(...options.extra);
  const planes = [plane, ...(options.others || [])].filter(Boolean);
  planes.forEach((each, index) => {
    if (index === 0 && options.cockpit) return;
    const type = world.fleet[each.airframe ? each.airframe.id : 'heron'] || world.fleet.heron;
    draws.push(...aircraftDraws(type.meshes, each, { propAngle: each.propAngle, rpm: each.rpm, time: options.time }));
    const shadow = shadowDraw(type.shadow, each, world.heightmap);
    if (shadow) draws.push(shadow);
  });
  return draws;
}
