// Fixed numbers of the game: the simulation step, the aircraft's performance and the limits that
// decide a landing, a stall or a crash. Units are metres, seconds, kilograms and radians.

export const STEP = 1 / 60;

export const AIRFRAME = {
  emptyMass: 1080,
  wingArea: 16.2,
  liftSlope: 5.0,
  liftAtZero: 0.25,
  stallAlpha: 0.27,
  flapLift: [0, 0.22, 0.42],
  flapDrag: [0, 0.018, 0.045],
  flapStallShift: [0, 0.015, 0.03],
  dragBase: 0.031,
  dragInduced: 0.05,
  gearDrag: 0.014,
  staticThrust: 3900,
  thrustFadeSpeed: 125,
  maxPitchRate: 0.95,
  maxRollRate: 1.15,
  maxYawRate: 0.4,
  gearTravelSeconds: 3.5,
};

export const FUEL = {
  capacity: 180,
  kgPerLitre: 0.72,
  idleBurn: 0.05,
  fullBurn: 0.42,
  lowFraction: 0.18,
};

export const LIMITS = {
  overstressG: 4.4,
  structuralG: 6.5,
  crashSink: 4.6,
  hardSink: 2.4,
  maxTouchdownBank: 0.26,
  maxNoseDown: -0.08,
  tailStrikePitch: 0.24,
  stoppedSpeed: 2.5,
  wingtipBankOnGround: 0.3,
};

export const UNITS = {
  feet: 3.28084,
  knots: 1.94384,
  fpm: 196.85,
};
