// KESTREL T-2, a low-wing tandem trainer: light, quick on the ailerons, slow to stall, sips fuel
// from a small tank. Fixed spatted gear (G does nothing), little drag, and a lighter airframe
// that takes less punishment before it bends.
import { AIRFRAME } from '../core/config.js';

export const KESTREL = {
  ...AIRFRAME,
  id: 'kestrel',
  name: 'KESTREL T-2',
  role: 'LOW-WING TRAINER',
  model: 'kestrel',
  livery: 'trainer',
  blurb: 'Light and nimble, lowest stall, small tank.',
  fixedGear: true,
  emptyMass: 790,
  wingArea: 14.2,
  liftAtZero: 0.3,
  stallAlpha: 0.265,
  dragBase: 0.027,
  gearDrag: 0.004,
  staticThrust: 3050,
  thrustFadeSpeed: 122,
  maxPitchRate: 1.1,
  maxRollRate: 1.6,
  maxYawRate: 0.5,
  gearTravelSeconds: 0.1,
  fuel: { capacity: 120, kgPerLitre: 0.72, idleBurn: 0.035, fullBurn: 0.3, lowFraction: 0.18 },
  approachSpeed: 29,
  approachThrottle: 0.34,
  cruiseThrottle: 0.5,
  cruiseSpeed: 48,
  overstressG: 3.9,
  traits: { handling: 5, speed: 2, range: 2, toughness: 2 },
};
