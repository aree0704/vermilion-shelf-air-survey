// Life around the strips and camps: tin-roofed huts, post-and-rail fences along the runway
// sides, parked pickups and a fuel bowser, and canvas tents at the camps.
import { addBox, addQuad, addTriangle, withTransform } from '../render/mesh-builder.js';
import { placeAt } from './prop-shapes.js';
import { AIRFIELDS, runwayWorld } from './airfields.js';
import { CAMPS } from './camps.js';

const TIN = [0.72, 0.74, 0.76];
const WALLS = [[0.86, 0.74, 0.56], [0.78, 0.5, 0.36], [0.9, 0.86, 0.78]];
const POST = [0.42, 0.32, 0.22];
const TRUCKS = [[0.85, 0.2, 0.14], [0.18, 0.4, 0.75], [0.95, 0.82, 0.25], [0.92, 0.92, 0.9]];

export function addHut(data, x, y, z, heading, color) {
  withTransform(data, placeAt(x, y, z, heading), () => {
    addBox(data, [0, 1.5, 0], [6, 3, 4.5], color);
    // Pitched tin roof.
    addQuad(data, [-3.4, 3, 2.6], [3.4, 3, 2.6], [3.4, 4.4, 0], [-3.4, 4.4, 0], TIN);
    addQuad(data, [3.4, 3, -2.6], [-3.4, 3, -2.6], [-3.4, 4.4, 0], [3.4, 4.4, 0], TIN);
    addTriangle(data, [3, 3, 2.25], [3, 3, -2.25], [3, 4.2, 0], color);
    addTriangle(data, [-3, 3, -2.25], [-3, 3, 2.25], [-3, 4.2, 0], color);
    addBox(data, [0, 1.1, 2.27], [1.1, 2.1, 0.1], [0.2, 0.15, 0.12]);
  });
}

export function addPickup(data, x, y, z, heading, color) {
  withTransform(data, placeAt(x, y, z, heading), () => {
    addBox(data, [0, 0.9, 0], [1.9, 0.7, 5], color);
    addBox(data, [0, 1.6, -0.6], [1.8, 0.8, 1.8], color);
    addBox(data, [0, 1.65, -1.52], [1.6, 0.55, 0.05], [0.25, 0.35, 0.42]);
    for (const [wx, wz] of [[-0.95, -1.6], [0.95, -1.6], [-0.95, 1.5], [0.95, 1.5]]) addBox(data, [wx, 0.38, wz], [0.3, 0.76, 0.76], [0.1, 0.1, 0.1]);
  });
}

export function addFuelBowser(data, x, y, z, heading) {
  withTransform(data, placeAt(x, y, z, heading), () => {
    addBox(data, [0, 1.3, -2.6], [2.2, 1.8, 1.8], [0.95, 0.42, 0.1]);
    addBox(data, [0, 1.5, 1], [2.3, 1.9, 5], [0.9, 0.9, 0.88]);
    addBox(data, [0, 0.4, 0], [2, 0.8, 7], [0.15, 0.15, 0.15]);
  });
}

/** A post-and-rail fence from (x0, z0) to (x1, z1), posts every `spacing` metres on the ground. */
export function addFence(data, heightAt, x0, z0, x1, z1, spacing = 8) {
  const length = Math.hypot(x1 - x0, z1 - z0);
  const count = Math.max(1, Math.round(length / spacing));
  let prev = null;
  for (let k = 0; k <= count; k += 1) {
    const t = k / count;
    const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    const y = heightAt(x, z);
    addBox(data, [x, y + 0.7, z], [0.22, 1.4, 0.22], POST);
    if (prev) {
      for (const h of [0.55, 1.2]) {
        addQuad(data, [prev[0], prev[1] + h, prev[2]], [x, y + h, z], [x, y + h + 0.12, z], [prev[0], prev[1] + h + 0.12, prev[2]], POST);
        addQuad(data, [x, y + h, z], [prev[0], prev[1] + h, prev[2]], [prev[0], prev[1] + h + 0.12, prev[2]], [x, y + h + 0.12, z], POST);
      }
    }
    prev = [x, y, z];
  }
}

export function addTent(data, x, y, z, heading) {
  withTransform(data, placeAt(x, y, z, heading), () => {
    const canvas = [0.92, 0.86, 0.7];
    addQuad(data, [1.8, 0, 2], [1.8, 0, -2], [0, 2.2, -2], [0, 2.2, 2], [0.84, 0.76, 0.6]);
    addQuad(data, [-1.8, 0, -2], [-1.8, 0, 2], [0, 2.2, 2], [0, 2.2, -2], canvas);
    addTriangle(data, [-1.8, 0, 2], [1.8, 0, 2], [0, 2.2, 2], [0.7, 0.3, 0.2]);
    addTriangle(data, [1.8, 0, -2], [-1.8, 0, -2], [0, 2.2, -2], canvas);
  });
}

/** Everything around each strip and camp. */
export function addStripProps(data, heightmap) {
  const heightAt = heightmap.heightAt;
  AIRFIELDS.forEach((field, index) => {
    const y = field.elevation;
    const side = field.width / 2;
    const huts = [[-0.42, 62], [-0.36, 70], [0.22, 60]];
    huts.forEach(([along, across], k) => {
      const [x, z] = runwayWorld(field, field.length * along, side + across);
      addHut(data, x, y, z, field.heading + Math.PI / 2, WALLS[(index + k) % WALLS.length]);
    });
    const trucks = [[-0.25, 48, 0.3], [-0.22, 52, 1.2], [0.12, 46, 2.6]];
    trucks.forEach(([along, across, turn], k) => {
      const [x, z] = runwayWorld(field, field.length * along, side + across);
      addPickup(data, x, y, z, field.heading + turn, TRUCKS[(index + k) % TRUCKS.length]);
    });
    const [bx, bz] = runwayWorld(field, field.length * 0.0, side + 40);
    addFuelBowser(data, bx, y, bz, field.heading + 0.2);
    // Fences along both sides, outside the strip and the apron.
    for (const s of [-1, 1]) {
      const off = side + (s > 0 ? 95 : 35);
      const a = runwayWorld(field, -field.length / 2 - 30, s * off);
      const b = runwayWorld(field, field.length / 2 + 30, s * off);
      addFence(data, heightAt, a[0], a[1], b[0], b[1]);
    }
  });
  for (const camp of CAMPS) {
    for (let k = 0; k < 3; k += 1) {
      const a = (k / 3) * Math.PI * 2 + 0.4;
      const x = camp.x + Math.cos(a) * (camp.radius * 0.55), z = camp.z + Math.sin(a) * (camp.radius * 0.55);
      addTent(data, x, heightAt(x, z), z, a);
    }
  }
}
