// The flight model: one fixed step of forces and rotation. Thrust fades with airspeed, lift
// follows the wing's lift curve (so slow + steep stalls), drag grows with lift, flaps and gear,
// and wind and gusts move the air the wing flies in. The stick commands rotation rates whose
// authority grows with airspeed; the nose weathervanes into the relative wind around an auto-trim
// angle, so hands-off the plane holds level flight and every input answers at every speed.
import { AIRFRAME } from '../core/config.js';
import { clamp, cross, dot, length, normalize, rotateAround, scale } from '../core/math3d.js';
import { valueNoise } from '../core/random.js';
import { liftCoefficient, stallAngle, updateStallState } from './stall.js';
import { bankAngle, totalMass } from './aircraft-state.js';
import { controlFactor, enginePowerFactor } from './damage.js';
import { fuelPowerFactor } from './fuel.js';

const GRAVITY = 9.81;

/** Air density falling off with height. */
export function airDensity(height) {
  return 1.225 * Math.exp(-height / 9500);
}

/** Wind plus turbulence at a place and time, from the atmosphere preset. */
export function windAt(atmosphere, position, time) {
  const base = atmosphere.wind || [0, 0, 0];
  const strength = (atmosphere.turbulence || 0) * 4.5;
  if (strength <= 0) return base;
  const t = time * 0.9;
  const gx = (valueNoise(position[0] / 140 + t, position[2] / 140, 91) - 0.5) * 2;
  const gy = (valueNoise(position[0] / 110, position[2] / 110 + t, 92) - 0.5) * 2;
  const gz = (valueNoise(position[0] / 140 - t, position[2] / 140, 93) - 0.5) * 2;
  return [base[0] + gx * strength, base[1] + gy * strength * 0.6, base[2] + gz * strength];
}

function rotateBasis(plane, axis, angle) {
  if (angle === 0) return;
  plane.forward = rotateAround(plane.forward, axis, angle);
  plane.up = rotateAround(plane.up, axis, angle);
  plane.right = rotateAround(plane.right, axis, angle);
}

function orthonormalize(plane) {
  plane.forward = normalize(plane.forward);
  plane.right = normalize(cross(plane.forward, plane.up));
  plane.up = cross(plane.right, plane.forward);
}

/** The angle of attack at which the wing makes `loadFactor` g at this airspeed. */
export function trimAlpha(mass, airspeed, density, flaps, loadFactor, af = AIRFRAME) {
  const q = 0.5 * density * Math.max(airspeed, 1) * Math.max(airspeed, 1);
  const needed = (mass * GRAVITY * loadFactor) / (q * af.wingArea);
  const base = af.liftAtZero + af.flapLift[flaps];
  return clamp((needed - base) / af.liftSlope, -0.06, stallAngle(flaps, af) - 0.085);
}

/**
 * Advance `plane` by `dt` seconds. `controls` = { pitch, roll, yaw } each -1..1 (pitch +1 pulls
 * the nose up, roll +1 banks right, yaw +1 yaws right); `world` = { atmosphere, time }.
 */
export function stepFlight(plane, controls, world, dt) {
  if (plane.crashed) return;
  plane.time += dt;
  // The airframe flown: each type has its own wing, power, drag and handling numbers.
  const af = plane.airframe || AIRFRAME;

  // Gear travels between up and down (fixed gear never moves).
  const gearTarget = plane.gearDown || af.fixedGear ? 1 : 0;
  const travel = dt / af.gearTravelSeconds;
  plane.gearPosition = clamp(plane.gearPosition + clamp(gearTarget - plane.gearPosition, -travel, travel), 0, 1);

  // Engine: throttle through fuel and engine health to power, rpm lags behind.
  const power = plane.engineRunning ? plane.throttle * fuelPowerFactor(plane, plane.time) * enginePowerFactor(plane) : 0;
  const rpmTarget = plane.engineRunning && plane.damage.engine < 100 ? 0.18 + 0.82 * power : Math.min(0.25, plane.airspeed / 120);
  plane.rpm += (rpmTarget - plane.rpm) * Math.min(1, dt * 2.5);
  plane.propAngle = (plane.propAngle + plane.rpm * 55 * dt) % (Math.PI * 2);

  // Air the wing meets.
  const wind = windAt(world.atmosphere, plane.position, plane.time);
  const air = [plane.velocity[0] - wind[0], plane.velocity[1] - wind[1], plane.velocity[2] - wind[2]];
  const airspeed = length(air);
  plane.airspeed = airspeed;
  const density = airDensity(plane.position[1]);
  const mass = totalMass(plane, af.emptyMass);
  const along = dot(air, plane.forward);
  plane.alpha = airspeed > 1 ? Math.atan2(-dot(air, plane.up), Math.max(along, 0.1)) : 0;
  plane.sideslip = airspeed > 1 ? Math.atan2(dot(air, plane.right), Math.max(along, 0.1)) : 0;
  const flaps = plane.flaps;
  updateStallState(plane, flaps);

  // Forces.
  const q = 0.5 * density * airspeed * airspeed;
  const force = [0, -mass * GRAVITY, 0];
  let aeroUp = 0;
  if (airspeed > 0.5) {
    const airDir = scale(air, 1 / airspeed);
    const cl = liftCoefficient(plane.alpha, flaps, af);
    const upAlong = dot(plane.up, airDir);
    const liftDir = normalize([plane.up[0] - airDir[0] * upAlong, plane.up[1] - airDir[1] * upAlong, plane.up[2] - airDir[2] * upAlong]);
    const lift = q * af.wingArea * cl;
    const cd = af.dragBase + af.dragInduced * cl * cl + af.flapDrag[flaps] + af.gearDrag * plane.gearPosition + plane.damage.airframe * 0.0002 + (plane.stalled ? 0.06 : 0);
    const drag = q * af.wingArea * cd;
    const side = -q * af.wingArea * 0.9 * plane.sideslip;
    for (let i = 0; i < 3; i += 1) force[i] += liftDir[i] * lift - airDir[i] * drag + plane.right[i] * side;
    aeroUp = dot(liftDir, plane.up) * lift;
  }
  const thrust = af.staticThrust * power * Math.max(0.15, 1 - airspeed / af.thrustFadeSpeed);
  for (let i = 0; i < 3; i += 1) force[i] += plane.forward[i] * thrust;
  plane.gForce = aeroUp / (mass * GRAVITY);
  plane.peakG = Math.max(plane.peakG, plane.gForce);

  for (let i = 0; i < 3; i += 1) {
    plane.velocity[i] += (force[i] / mass) * dt;
    plane.position[i] += plane.velocity[i] * dt;
  }
  plane.verticalSpeed = plane.velocity[1];
  plane.distanceFlown += length(plane.velocity) * dt;

  // Rotation: commanded rates, eased in, with authority from airspeed.
  const authority = clamp((airspeed - 6) / 28, 0.12, 1.15) * controlFactor(plane);
  const bank = bankAngle(plane);
  let rollCommand = controls.roll * af.maxRollRate * authority;
  if (Math.abs(controls.roll) < 0.05 && Math.abs(bank) < 1.1 && !plane.onGround) rollCommand -= bank * 0.1 * authority;
  if (plane.stalled) rollCommand += Math.sin(plane.time * 1.7) * 0.7;
  const commands = [
    controls.pitch * af.maxPitchRate * authority - (plane.stalled ? 0.45 : 0),
    rollCommand,
    controls.yaw * af.maxYawRate * authority,
  ];
  for (let i = 0; i < 3; i += 1) plane.rates[i] += (commands[i] - plane.rates[i]) * Math.min(1, dt * 5);
  rotateBasis(plane, plane.right, plane.rates[0] * dt);
  rotateBasis(plane, plane.forward, plane.rates[1] * dt);
  rotateBasis(plane, plane.up, -plane.rates[2] * dt);

  // Weathervane: the nose settles toward the relative wind, offset up by the trim angle.
  // The trim speed lags the airspeed, so a dive (faster than trimmed) pulls the nose back up
  // and a climb bleeding speed lowers it: the speed stability of a real trimmed aircraft.
  plane.trimSpeed = plane.trimSpeed === undefined ? airspeed : plane.trimSpeed + (airspeed - plane.trimSpeed) * Math.min(1, dt / 12);
  if (airspeed > 2 && !plane.onGround) {
    const loadFactor = Math.min(1 / Math.max(Math.cos(bank), 0.4), 1.5);
    const trim = plane.onGround ? 0 : trimAlpha(mass, Math.max(plane.trimSpeed, 20), density, flaps, loadFactor, af);
    const airDir = scale(air, 1 / airspeed);
    const target = normalize([airDir[0] + plane.up[0] * Math.tan(trim), airDir[1] + plane.up[1] * Math.tan(trim), airDir[2] + plane.up[2] * Math.tan(trim)]);
    const axis = cross(plane.forward, target);
    const s = length(axis);
    if (s > 1e-6) {
      const stability = (plane.stalled ? 1.2 : 3.4) * clamp(airspeed / 30, 0, 1.2);
      rotateBasis(plane, scale(axis, 1 / s), Math.asin(Math.min(1, s)) * stability * dt);
    }
  }

  // Buffet near and in the stall.
  if (plane.buffet > 0 && !plane.onGround) {
    const shake = plane.buffet * 0.012;
    rotateBasis(plane, plane.right, Math.sin(plane.time * 37) * shake);
    rotateBasis(plane, plane.forward, Math.sin(plane.time * 29) * shake);
  }
  orthonormalize(plane);
}
