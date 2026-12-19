// Rock fall at the cliff feet: angular boulders in the colours of the strata above them.
import { addTriangle } from '../render/mesh-builder.js';
import { addBlob, vary } from './prop-shapes.js';

const ROCK = [[0.66, 0.34, 0.22], [0.82, 0.66, 0.5], [0.56, 0.3, 0.2]];

export function addBoulder(data, x, y, z, size, random) {
  const color = vary(ROCK[Math.floor(random() * ROCK.length)], random, 0.1);
  addBlob(data, addTriangle, x, y + size * 0.25, z, size * (0.6 + random() * 0.4), size * 0.5, size * (0.6 + random() * 0.4), 5, color, random);
}
