// HERON U-7, the Shelf Survey Co. high-wing utility plane: the all-rounder. Big flaps and a
// forgiving wing, a 180 L tank, retractable tricycle gear. The numbers the flight model, stall,
// fuel and autopilot read when this airframe is chosen.
import { AIRFRAME, FUEL } from '../core/config.js';

export const HERON = {
  ...AIRFRAME,
  id: 'heron',
  name: 'HERON U-7',
  role: 'HIGH-WING UTILITY',
  model: 'heron',
  livery: 'survey',
  blurb: 'Steady, big flaps, carries the most cargo.',
  fixedGear: false,
  fuel: { ...FUEL },
  // What the autopilot and the board use: approach speed and the throttle that holds it.
  approachSpeed: 32,
  approachThrottle: 0.38,
  cruiseThrottle: 0.55,
  cruiseSpeed: 52,
  traits: { handling: 3, speed: 3, range: 3, toughness: 3 },
};
