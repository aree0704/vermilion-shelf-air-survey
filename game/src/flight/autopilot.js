// A simple autopilot that flies the real flight model through the same stick and throttle a pilot
// uses: steer to a point, hold an altitude and a speed; or fly a runway approach down the 3.5
// degree glide path, flare, and brake to a stop on the centre line. It flies the screenshot scenes
// and the title-screen flyby, so every staged frame is a frame the rules really produce.
import { clamp, wrapAngle, directionOfHeading } from '../core/math3d.js';
import { bankAngle, noseHeading } from './aircraft-state.js';
import { runwayLocal, runwayWorld } from '../world/airfields.js';
import { GEAR_HEIGHT } from '../aircraft/landing-gear.js';
import { GLIDE_PATH } from '../world/papi-lights.js';
import { enginePowerFactor } from './damage.js';

function steer(plane, tx, tz, maxBank) {
  const desired = Math.atan2(tx - plane.position[0], -(tz - plane.position[2]));
  // Steer by the ground track, not the nose, so a crosswind's drift is corrected too.
  const groundSpeed = Math.hypot(plane.velocity[0], plane.velocity[2]);
  const track = groundSpeed > 10 ? Math.atan2(plane.velocity[0], -plane.velocity[2]) : noseHeading(plane);
  const error = wrapAngle(desired - track);
  const wantBank = clamp(error * 1.6, -maxBank, maxBank);
  return clamp((wantBank - bankAngle(plane)) * 2.4 - plane.rates[1] * 0.4, -1, 1);
}

function holdVerticalSpeed(plane, wantVs) {
  return clamp((wantVs - plane.verticalSpeed) * 0.09 - plane.rates[0] * 0.25, -1, 1);
}

/** Cruise to (x, z) at `altitude` metres and `speed` m/s (optional `maxSink` m/s, default 7). */
export function cruiseControls(plane, goal) {
  const wantVs = clamp((goal.altitude - plane.position[1]) * 0.14, -(goal.maxSink || 7), 6);
  const base = plane.airframe ? plane.airframe.cruiseThrottle : 0.55;
  plane.throttle = clamp(plane.throttle + clamp(base + (goal.speed - plane.airspeed) * 0.09 - plane.throttle, -0.02, 0.02), 0.05, 1);
  return { pitch: holdVerticalSpeed(plane, wantVs), roll: steer(plane, goal.x, goal.z, goal.maxBank || 0.5), yaw: 0 };
}

/** Where the approach wants the aircraft: glide-path height and distance to the aim point. */
export function approachGuide(field, x, z) {
  const local = runwayLocal(field, x, z);
  const aimAlong = -field.length / 2 + Math.min(260, field.length * 0.4);
  const distance = aimAlong - local.along;
  const height = field.elevation + GEAR_HEIGHT + Math.max(0, distance) * Math.tan(GLIDE_PATH);
  return { local, distance, height };
}

/** Fly the approach to `field` and land; configures gear and flaps on the way down. */
export function approachControls(plane, field, heightAboveGround) {
  const guide = approachGuide(field, plane.position[0], plane.position[2]);
  if (plane.onGround) {
    plane.throttle = 0;
    plane.brakes = true;
    const along = guide.local.along + 60;
    const [tx, tz] = runwayWorld(field, along, 0);
    const desired = Math.atan2(tx - plane.position[0], -(tz - plane.position[2]));
    return { pitch: 0, roll: 0, yaw: clamp(wrapAngle(desired - noseHeading(plane)) * 3, -1, 1), brakes: true };
  }
  if (guide.distance < 3000) plane.gearDown = true;
  if (guide.distance < 2400) plane.flaps = Math.max(plane.flaps, 1);
  if (guide.distance < 1500) plane.flaps = 2;
  const lead = Math.max(250, Math.min(900, guide.distance * 0.35));
  const [tx, tz] = runwayWorld(field, guide.local.along + lead, 0);
  const roll = steer(plane, tx, tz, guide.distance < 400 ? 0.12 : 0.4);
  const agl = heightAboveGround;
  let wantVs;
  const speed = plane.airframe ? plane.airframe.approachSpeed : 32;
  if (agl < 12) {
    // The flare: trade the glide's sink for a gentle settle, power coming off.
    wantVs = -0.35 - agl * 0.08;
    plane.throttle = Math.max(0, plane.throttle - 0.012);
    const flare = clamp((wantVs - plane.verticalSpeed) * 0.3 - plane.rates[0] * 0.2, -1, 1);
    return { pitch: flare, roll: clamp(-bankAngle(plane) * 3 + roll * 0.3, -1, 1), yaw: 0 };
  }
  // The path is fixed over the ground, so the sink it needs follows ground speed (headwind = less).
  const slopeVs = -Math.hypot(plane.velocity[0], plane.velocity[2]) * Math.tan(GLIDE_PATH);
  wantVs = clamp(slopeVs + (guide.height - plane.position[1]) * 0.12, -7, 3);
  // A hurt engine gives less for the same lever: open the throttle further to match.
  const base = (plane.airframe ? plane.airframe.approachThrottle : 0.38) / Math.max(0.4, enginePowerFactor(plane));
  plane.throttle = clamp(plane.throttle + clamp(base + (speed - plane.airspeed) * 0.1 - plane.throttle, -0.02, 0.02), 0, 0.92);
  return { pitch: holdVerticalSpeed(plane, wantVs), roll, yaw: 0 };
}

/** A point `distance` metres out on the extended centre line of `field`, at glide-path height. */
export function finalApproachPoint(field, distance) {
  const [x, z] = runwayWorld(field, -field.length / 2 + Math.min(260, field.length * 0.4) - distance, 0);
  return { x, z, y: field.elevation + GEAR_HEIGHT + distance * Math.tan(GLIDE_PATH), heading: field.heading, forward: directionOfHeading(field.heading) };
}
