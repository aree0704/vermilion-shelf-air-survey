// HERON U-7 model: the high-wing utility plane assembled from its part files (fuselage, strutted
// high wing, tail, retractable tricycle gear) with one propeller on the nose.
import { addFuselage } from './fuselage.js';
import { addWings } from './wings.js';
import { addTail } from './tail.js';
import { addLandingGear } from './landing-gear.js';
import { PROP_HUB } from './propeller.js';

export const HERON_MODEL = {
  id: 'heron',
  body(data, paint) {
    addFuselage(data, paint);
    addWings(data, paint);
    addTail(data, paint);
  },
  gear: addLandingGear,
  foldingGear: true,
  hubs: [PROP_HUB],
  propScale: 1,
  // Shadow silhouette as [x0, x1, z0, z1] rectangles: wing, fuselage, tailplane.
  shadow: [[-5.6, 5.6, -1.6, 0.3], [-0.7, 0.7, -4.3, 5.0], [-2.1, 2.1, 3.8, 4.9]],
  span: 11.2,
};
