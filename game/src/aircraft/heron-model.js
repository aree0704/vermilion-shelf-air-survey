// HERON U-7 model: the high-wing utility plane assembled from its part files (fuselage with a
// pilot in the cabin, strutted high wing, tail, retractable tricycle gear) with one propeller on
// the nose, its registration on the right wing and navigation lights on the tips and the tail.
import { addFuselage, addCabinGlass } from './fuselage.js';
import { addWings, wingPoint } from './wings.js';
import { addTail } from './tail.js';
import { addLandingGear } from './landing-gear.js';
import { PROP_HUB } from './propeller.js';
import { addRegistration, NAV_GREEN, NAV_RED, NAV_WHITE } from './airframe-details.js';

export const HERON_MODEL = {
  id: 'heron',
  registration: 'VS-HRN',
  body(data, paint) {
    addFuselage(data, paint);
    addWings(data, paint);
    addTail(data, paint);
    // Letters on the right wing's upper skin, read from behind (tops towards the nose).
    addRegistration(data, this.registration, (u, v) => wingPoint(1, 0.1 + u * 0.72, 0.08 + v * 0.58), paint.body);
  },
  glass: addCabinGlass,
  gear: addLandingGear,
  foldingGear: true,
  hubs: [PROP_HUB],
  propScale: 1,
  lights: [
    { at: [-5.68, 1.38, -1.25], color: NAV_RED },
    { at: [5.68, 1.38, -1.25], color: NAV_GREEN },
    { at: [0, 0.5, 5.18], color: NAV_WHITE },
    { at: [0, 2.43, 4.75], color: NAV_RED },
  ],
  // Shadow silhouette as [x0, x1, z0, z1] rectangles: wing, fuselage, tailplane.
  shadow: [[-5.6, 5.6, -1.6, 0.3], [-0.7, 0.7, -4.3, 5.0], [-2.1, 2.1, 3.8, 4.9]],
  span: 11.2,
};
