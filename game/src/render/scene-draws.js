// Collects everything the renderer draws for one frame: the shelf, strips and scenery, the
// mission's own objects, the aircraft with its shadow, and the PAPI lamps for the nearest strip.
import { aircraftDraws } from '../aircraft/aircraft-mesh.js';
import { shadowDraw } from '../aircraft/aircraft-shadow.js';
import { papiDraws } from '../world/papi-lights.js';
import { windsockDraws } from '../world/airfield-buildings.js';
import { AIRFIELDS } from '../world/airfields.js';

export function worldDraws(world, atmosphere) {
  return [
    { mesh: world.terrain },
    { mesh: world.skirt },
    { mesh: world.runway },
    { mesh: world.runwayLights, emissive: 0.85 },
    { mesh: world.buildings },
    { mesh: world.spires },
    { mesh: world.scrub },
    ...windsockDraws(world.windsock, atmosphere.wind),
    { mesh: world.water, water: true, specular: 0.9 },
  ];
}

/** Draws for a frame. `options`: { cockpit, time, eye, mission draws, hidePlane }. */
export function frameDraws(world, atmosphere, plane, options) {
  const draws = worldDraws(world, atmosphere);
  for (const field of AIRFIELDS) {
    const d = Math.hypot(field.x - options.eye[0], field.z - options.eye[2]);
    if (d < 6000) draws.push(...papiDraws(world.papi, field, options.eye));
  }
  if (options.extra) draws.push(...options.extra);
  if (plane && !options.cockpit) {
    draws.push(...aircraftDraws(world.aircraft, plane, { propAngle: plane.propAngle, rpm: plane.rpm }));
  }
  if (plane) {
    const shadow = shadowDraw(world.shadow, plane, world.heightmap);
    if (shadow && !options.cockpit) draws.push(shadow);
  }
  return draws;
}
