// Where the aircraft meets the ground. In the air it watches the wheels, nose, tail and wingtips
// against the terrain and water; a wheels-first touchdown is judged (sink rate, bank, pitch,
// surface, gear) into a landing, a hard landing or a crash with its cause. On the ground it rolls
// the aircraft along with tyre grip, rolling friction, brakes and nose-wheel steering.
import { LIMITS, UNITS } from '../core/config.js';
import { add, clamp, dot, normalize, rotateAround, scale, cross, length } from '../core/math3d.js';
import { GEAR_HEIGHT } from '../aircraft/landing-gear.js';
import { AIRFIELDS, runwayLocal } from '../world/airfields.js';
import { bankAngle, pitchAngle } from './aircraft-state.js';
import { addDamage } from './damage.js';

/** The airstrip under (x, z), with runway-local coordinates, or null. */
export function runwayUnder(x, z) {
  for (const field of AIRFIELDS) {
    const local = runwayLocal(field, x, z);
    if (Math.abs(local.across) <= field.width / 2 + 2 && Math.abs(local.along) <= field.length / 2 + 15) return { field, ...local };
  }
  return null;
}

function slopeAt(heightmap, x, z) {
  const e = 6;
  const dx = heightmap.heightAt(x + e, z) - heightmap.heightAt(x - e, z);
  const dz = heightmap.heightAt(x, z + e) - heightmap.heightAt(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}

/** End the flight in a crash with its cause (also used for collisions with structures). */
export function crash(plane, cause, detail) {
  plane.crashed = true;
  plane.crash = {
    cause,
    detail,
    speed: plane.airspeed,
    sink: -plane.velocity[1],
    bank: bankAngle(plane),
    pitch: pitchAngle(plane),
    gear: plane.gearPosition > 0.9,
    fuel: plane.fuel,
    position: plane.position.slice(),
    time: plane.time,
  };
  plane.velocity = [0, 0, 0];
  plane.rpm = 0;
  return ['crash'];
}

/** Judge a wheels-first contact: returns events and sets plane.lastTouchdown or plane.crash. */
function touchdown(plane, heightmap, ground) {
  const sink = -plane.velocity[1];
  const fpm = sink * UNITS.fpm;
  const bank = bankAngle(plane);
  const pitch = pitchAngle(plane);
  const [x, , z] = plane.position;
  const runway = runwayUnder(x, z);
  const water = ground < heightmap.waterLevel + 0.3;
  const slope = slopeAt(heightmap, x, z);
  const record = {
    fpm, sink, bank, pitch, speed: plane.airspeed, time: plane.time,
    field: runway ? runway.field : null, along: runway ? runway.along : 0, across: runway ? runway.across : 0,
    surface: water ? 'water' : runway ? runway.field.surface : 'terrain',
    groundSpeed: Math.hypot(plane.velocity[0], plane.velocity[2]),
    crab: Math.abs(Math.atan2(dot(plane.velocity, plane.right), Math.max(dot(plane.velocity, plane.forward), 0.1))),
  };
  plane.touchdowns.push(record);
  plane.lastTouchdown = record;
  if (water) {
    const sea = heightmap.look === 'coast';
    return crash(plane, sea ? 'DITCHED IN THE SEA' : 'DITCHED IN THE RIVER', `Touched the water at ${Math.round(plane.airspeed * UNITS.knots)} kt. ${sea ? 'A landplane cannot alight on the sea.' : 'The river is no runway.'}`);
  }
  if (plane.gearPosition < 0.9) return crash(plane, 'BELLY LANDING: GEAR UP', `The gear was ${plane.gearPosition < 0.1 ? 'up' : 'still in transit'} at touchdown. Press G and wait for GEAR DOWN.`);
  if (sink > LIMITS.crashSink) return crash(plane, 'GEAR COLLAPSED', `Hit the ground at ${Math.round(fpm)} fpm (limit ${Math.round(LIMITS.crashSink * UNITS.fpm)}). Flare earlier and hold power.`);
  if (Math.abs(bank) > LIMITS.maxTouchdownBank) return crash(plane, 'WINGTIP STRIKE', `Touched down banked ${Math.round(Math.abs(bank) * 57.3)} deg ${bank > 0 ? 'right' : 'left'}. Level the wings before the flare.`);
  if (pitch < LIMITS.maxNoseDown) return crash(plane, 'PROPELLER STRIKE', `Landed nose wheel first, ${Math.round(-pitch * 57.3)} deg nose down. Raise the nose in the flare.`);
  if (!runway && slope > 0.22) return crash(plane, 'LANDED ON BROKEN ROCK', `Put down off the strip on a ${Math.round(slope * 100)} % slope. Find a runway or a flat terrace.`);
  const events = ['touchdown'];
  if (sink > LIMITS.hardSink) {
    addDamage(plane, 'gear', (sink - LIMITS.hardSink) * 38);
    events.push('hard-landing');
  }
  if (!runway) {
    addDamage(plane, 'gear', 12 + slope * 120);
    events.push('rough-field');
  }
  if (record.crab > 0.2) {
    addDamage(plane, 'gear', record.crab * 60);
    events.push('side-load');
  }
  if (plane.damage.gear >= 100) return crash(plane, 'GEAR COLLAPSED', `The damaged gear gave way on touchdown at ${Math.round(fpm)} fpm.`);
  plane.onGround = true;
  plane.velocity[1] = 0;
  return events;
}

/** Points of the airframe that can hit terrain, with the crash they make. */
function airframePoints(plane) {
  return [
    { p: add(plane.position, scale(plane.forward, 4.6)), cause: 'FLEW INTO TERRAIN', detail: 'The nose hit rising ground. Climb earlier, or turn away before the wall.' },
    { p: add(add(plane.position, scale(plane.right, 5.6)), scale(plane.up, 1.3)), cause: 'WINGTIP CLIPPED THE ROCK', detail: 'The right wingtip struck the terrain. Keep the wings clear of the canyon walls.' },
    { p: add(add(plane.position, scale(plane.right, -5.6)), scale(plane.up, 1.3)), cause: 'WINGTIP CLIPPED THE ROCK', detail: 'The left wingtip struck the terrain. Keep the wings clear of the canyon walls.' },
    { p: add(add(plane.position, scale(plane.forward, -5)), scale(plane.up, 0.3)), cause: 'TAIL STRUCK THE GROUND', detail: 'The tail hit first. Do not over-rotate in the flare.' },
    { p: add(plane.position, scale(plane.up, 2.2)), cause: 'INVERTED IMPACT', detail: 'Hit the ground upside down. Roll wings level before pulling out.' },
  ];
}

function rollOnGround(plane, heightmap, controls, dt) {
  const events = [];
  const [x, , z] = plane.position;
  const ground = heightmap.heightAt(x, z);
  if (ground < heightmap.waterLevel + 0.3) return crash(plane, heightmap.look === 'coast' ? 'RAN INTO THE SEA' : 'RAN INTO THE RIVER', 'Rolled off the end of the ground into the water.');
  // Level the wings and keep the nose between flat and the tail-strike angle.
  const flatForward = normalize([plane.forward[0], 0, plane.forward[2]]);
  let pitch = pitchAngle(plane);
  pitch = clamp(pitch, 0, LIMITS.tailStrikePitch);
  plane.forward = normalize([flatForward[0] * Math.cos(pitch), Math.sin(pitch), flatForward[2] * Math.cos(pitch)]);
  plane.right = normalize(cross(plane.forward, [0, 1, 0]));
  plane.up = cross(plane.right, plane.forward);
  // Nose-wheel steering.
  const groundSpeed = Math.hypot(plane.velocity[0], plane.velocity[2]);
  const steer = controls.yaw * 0.5 * Math.min(1, groundSpeed / 6);
  if (steer !== 0) {
    plane.forward = rotateAround(plane.forward, [0, 1, 0], -steer * dt);
    plane.right = rotateAround(plane.right, [0, 1, 0], -steer * dt);
    plane.up = rotateAround(plane.up, [0, 1, 0], -steer * dt);
  }
  // Tyres: kill the sideways slide, apply rolling friction and brakes along the track.
  const track = normalize([plane.forward[0], 0, plane.forward[2]]);
  const side = [track[2] * -1, 0, track[0]];
  let vAlong = plane.velocity[0] * track[0] + plane.velocity[2] * track[2];
  let vSide = plane.velocity[0] * side[0] + plane.velocity[2] * side[2];
  vSide *= Math.exp(-dt * 9);
  const runway = runwayUnder(x, z);
  const rough = !runway;
  const decel = 9.81 * ((rough ? 0.08 : 0.022) + (plane.brakes ? 0.42 * (1 - plane.damage.gear / 200) : 0));
  vAlong = Math.sign(vAlong) * Math.max(0, Math.abs(vAlong) - decel * dt);
  plane.velocity[0] = track[0] * vAlong + side[0] * vSide;
  plane.velocity[2] = track[2] * vAlong + side[2] * vSide;
  plane.position[1] = ground + GEAR_HEIGHT;
  if (plane.velocity[1] < 0) plane.velocity[1] = 0;
  if (rough && Math.abs(vAlong) > 8) {
    const slope = slopeAt(heightmap, x, z);
    addDamage(plane, 'gear', slope * 40 * dt + 2 * dt);
    if (slope > 0.3) return crash(plane, 'RAN OFF INTO THE ROCKS', `Left the strip at ${Math.round(Math.abs(vAlong) * UNITS.knots)} kt and hit broken ground.`);
    if (plane.damage.gear >= 100) return crash(plane, 'GEAR COLLAPSED', 'The gear broke rolling over rough ground.');
  }
  // Lift-off once the wing carries the weight.
  if (plane.velocity[1] > 0.4 && plane.airspeed > 20) {
    plane.onGround = false;
    events.push('liftoff');
  }
  if (Math.abs(vAlong) < LIMITS.stoppedSpeed && plane.throttle < 0.35 && !plane.stopped && plane.touchdowns.length > 0) {
    plane.stopped = true;
    events.push('stopped');
  }
  return events;
}

/** Resolve contact after a flight step; returns a list of event names. */
export function resolveGround(plane, heightmap, controls, dt) {
  if (plane.crashed) return [];
  if (plane.onGround) return rollOnGround(plane, heightmap, controls, dt);
  const [x, , z] = plane.position;
  const ground = heightmap.heightAt(x, z);
  const surface = Math.max(ground, heightmap.waterLevel);
  plane.heightAboveGround = plane.position[1] - surface - GEAR_HEIGHT * plane.gearPosition;
  // Wheels (or belly) first?
  const wheels = add(plane.position, scale(plane.up, -(plane.gearPosition > 0.5 ? GEAR_HEIGHT : 0.75)));
  if (wheels[1] <= surface && plane.up[1] > 0.6 && plane.velocity[1] < 3) {
    plane.position[1] += surface - wheels[1];
    return touchdown(plane, heightmap, ground);
  }
  for (const point of airframePoints(plane)) {
    const h = Math.max(heightmap.heightAt(point.p[0], point.p[2]), heightmap.waterLevel);
    if (point.p[1] <= h) {
      if (point.cause === 'TAIL STRUCK THE GROUND' && plane.velocity[1] > -2.5) {
        addDamage(plane, 'airframe', 25);
        plane.position[1] += h - point.p[1] + 0.05;
        return ['tail-strike'];
      }
      const descent = Math.round(-plane.velocity[1] * UNITS.fpm);
      return crash(plane, point.cause, point.detail + (descent > 0 ? ` Descending ${descent} fpm at ${Math.round(plane.airspeed * UNITS.knots)} kt.` : ''));
    }
  }
  void length;
  return [];
}
