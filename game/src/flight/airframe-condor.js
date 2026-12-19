// CONDOR B-9, a light twin: two engines on the wing, a long-range 300 L tank, the fastest cruise
// and the strongest airframe, but heavy on the controls, hungry at full power and with the highest
// stall speed, so its approaches must be flown fast and flat.
import { AIRFRAME } from '../core/config.js';

export const CONDOR = {
  ...AIRFRAME,
  id: 'condor',
  name: 'CONDOR B-9',
  role: 'LIGHT TWIN',
  model: 'condor',
  livery: 'twin',
  blurb: 'Fast and tough, long range, lands hot.',
  fixedGear: false,
  emptyMass: 1650,
  wingArea: 20.5,
  liftAtZero: 0.24,
  stallAlpha: 0.26,
  dragBase: 0.029,
  gearDrag: 0.016,
  staticThrust: 6900,
  thrustFadeSpeed: 145,
  maxPitchRate: 0.8,
  maxRollRate: 0.85,
  maxYawRate: 0.32,
  gearTravelSeconds: 4.5,
  fuel: { capacity: 300, kgPerLitre: 0.72, idleBurn: 0.08, fullBurn: 0.72, lowFraction: 0.18 },
  approachSpeed: 37,
  approachThrottle: 0.4,
  cruiseThrottle: 0.55,
  cruiseSpeed: 62,
  overstressG: 5.0,
  traits: { handling: 2, speed: 5, range: 5, toughness: 4 },
};
