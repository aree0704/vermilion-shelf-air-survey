// Shared rules for missions flown through gates: lay rings along the gorge, detect passes and
// misses as the aircraft crosses each ring's plane, and score how close to the centre it flew.
import { canyonCenterX, canyonDirection } from '../world/canyon-path.js';
import { RING_RADIUS, ringCrossing } from '../world/target-ring.js';

/** Rings at the given z positions along the canyon, each `heights[i]` metres above the ground. */
export function ringsAlongCanyon(heightmap, zs, heights, southbound) {
  return zs.map((z, index) => {
    const x = canyonCenterX(z);
    const [dx, dz] = canyonDirection(z);
    let heading = Math.atan2(dx, -dz);
    if (southbound) heading += Math.PI;
    return { x, y: heightmap.surfaceAt(x, z) + heights[index], z, heading, result: null, miss: 0 };
  });
}

/**
 * Check the segment flown this step against the next ring. Returns 'pass', 'miss' or null and
 * advances `state.next`. A crossing farther than 400 m from the ring is ignored.
 */
export function checkNextRing(state, from, to) {
  const ring = state.rings[state.next];
  if (!ring) return null;
  const miss = ringCrossing(ring, from, to);
  if (miss === null || miss > 400) return null;
  ring.miss = miss;
  ring.result = miss <= RING_RADIUS ? 'pass' : 'miss';
  state.next += 1;
  return ring.result;
}

/** Points for one ring: 100 at dead centre, 55 at the rim, 0 for a miss. */
export function ringPoints(ring) {
  if (ring.result !== 'pass') return 0;
  return Math.round(100 - (ring.miss / RING_RADIUS) * 45);
}

export function ringsPassed(state) {
  return state.rings.filter((ring) => ring.result === 'pass').length;
}

/** A guidance callout for the next gate: climb, descend, turn or on line. */
export function gateGuidance(state, plane, word) {
  const ring = state.rings[state.next];
  if (!ring) return null;
  const n = state.next + 1;
  const dy = ring.y - plane.position[1];
  const bearing = Math.atan2(ring.x - plane.position[0], -(ring.z - plane.position[2]));
  const track = Math.atan2(plane.velocity[0], -plane.velocity[2]);
  const turn = ((bearing - track + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (Math.abs(turn) > 0.5) return { text: `TURN ${turn > 0 ? 'RIGHT' : 'LEFT'} FOR ${word} ${n}`, tone: 'warn' };
  if (dy > 25) return { text: `CLIMB FOR ${word} ${n} · +${Math.round(dy * 3.28)} FT`, tone: 'warn' };
  if (dy < -25) return { text: `DESCEND FOR ${word} ${n} · ${Math.round(dy * 3.28)} FT`, tone: 'warn' };
  return { text: `ON LINE FOR ${word} ${n}`, tone: 'good' };
}

/** Distance in metres from a position to the next ring, or 0 when none is left. */
export function distanceToNextRing(state, position) {
  const ring = state.rings[state.next];
  if (!ring) return 0;
  return Math.hypot(ring.x - position[0], ring.y - position[1], ring.z - position[2]);
}
