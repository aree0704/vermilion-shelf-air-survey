// The state of one aircraft: where it is, which way it points, how fast it goes, and the state
// of its throttle, flaps, gear, fuel, cargo and damage. Created fresh for every sortie.
import { cross, directionOfHeading, normalize, scale } from '../core/math3d.js';
import { FUEL } from '../core/config.js';

/**
 * start: { x, y, z, heading, speed, onGround, gearDown, flaps, throttle, fuel, cargo, damage }
 * (fuel in litres of the Heron's 180 L tank, damage as { engine, airframe, gear } percentages).
 * `airframe` is the chosen type; a mission's fuel load becomes the same fraction of its tank.
 */
export function createAircraft(start, airframe) {
  const tank = airframe ? airframe.fuel.capacity : FUEL.capacity;
  const fuelLoad = start.fuel === undefined ? tank : Math.min(start.fuel, FUEL.capacity) * (tank / FUEL.capacity);
  const forward = directionOfHeading(start.heading);
  const pitch = start.pitch || 0;
  const f = normalize([forward[0] * Math.cos(pitch), Math.sin(pitch), forward[2] * Math.cos(pitch)]);
  const right = normalize(cross(f, [0, 1, 0]));
  const up = cross(right, f);
  const gearDown = start.gearDown !== false || !!(airframe && airframe.fixedGear);
  return {
    airframe: airframe || null,
    position: [start.x, start.y, start.z],
    velocity: scale(directionOfHeading(start.heading), start.speed || 0),
    forward: f,
    up,
    right,
    rates: [0, 0, 0],
    throttle: start.throttle === undefined ? 0.7 : start.throttle,
    flaps: start.flaps || 0,
    gearDown,
    gearPosition: gearDown ? 1 : 0,
    brakes: false,
    fuel: fuelLoad,
    cargo: start.cargo || 0,
    damage: { engine: 0, airframe: 0, gear: 0, ...(start.damage || {}) },
    onGround: !!start.onGround,
    crashed: false,
    stopped: false,
    alpha: 0,
    sideslip: 0,
    stall: 0,
    stalled: false,
    gForce: 1,
    airspeed: start.speed || 0,
    verticalSpeed: 0,
    heightAboveGround: 0,
    rpm: start.throttle === undefined ? 0.7 : start.throttle,
    propAngle: 0,
    engineRunning: true,
    buffet: 0,
    time: 0,
    distanceFlown: 0,
    peakG: 1,
    touchdowns: [],
    lastTouchdown: null,
    crash: null,
  };
}

/** Bank angle in radians (positive = right wing down). */
export function bankAngle(plane) {
  return Math.atan2(-plane.right[1], plane.up[1]);
}

/** Pitch angle of the nose above the horizon in radians. */
export function pitchAngle(plane) {
  return Math.asin(Math.max(-1, Math.min(1, plane.forward[1])));
}

/** Compass heading of the nose in radians (0 = north). */
export function noseHeading(plane) {
  return Math.atan2(plane.forward[0], -plane.forward[2]);
}

/** Total mass including fuel and cargo crates. */
export function totalMass(plane, emptyMass) {
  const kgPerLitre = plane.airframe ? plane.airframe.fuel.kgPerLitre : FUEL.kgPerLitre;
  return emptyMass + plane.fuel * kgPerLitre + plane.cargo * 45;
}
