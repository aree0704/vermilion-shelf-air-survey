// Shared rules for loads dropped without a parachute (water from the fire tank, canvas mail bags):
// release with the aircraft's velocity, fall under gravity with a little drag, land on the ground,
// and the impact point the HUD predicts so the pilot can lead the target.

const GRAVITY = 9.81;

/** A load leaving the aircraft. `drag` is the slowing per second (0.05 bag, 0.25 water). */
export function releaseLoad(position, velocity, drag) {
  return { position: [position[0], position[1] - 1.5, position[2]], velocity: velocity.slice(), drag, landed: false, age: 0 };
}

/** One fall step; returns true on the step it lands. */
export function stepLoad(load, heightmap, dt) {
  if (load.landed) return false;
  load.age += dt;
  const k = Math.max(0, 1 - load.drag * dt);
  load.velocity[0] *= k;
  load.velocity[2] *= k;
  load.velocity[1] = load.velocity[1] * k - GRAVITY * dt;
  for (let i = 0; i < 3; i += 1) load.position[i] += load.velocity[i] * dt;
  const ground = heightmap.surfaceAt(load.position[0], load.position[2]);
  if (load.position[1] <= ground) {
    load.position[1] = ground;
    load.landed = true;
    return true;
  }
  return false;
}

/** Where a load released now would land: [x, y, z], by running the fall ahead in 0.1 s steps. */
export function predictImpact(plane, heightmap, drag) {
  const load = releaseLoad(plane.position, plane.velocity, drag);
  for (let i = 0; i < 300 && !load.landed; i += 1) stepLoad(load, heightmap, 0.1);
  return load.position;
}

/** Horizontal distance between two points. */
export function groundDistance(a, x, z) {
  return Math.hypot(a[0] - x, a[2] - z);
}
