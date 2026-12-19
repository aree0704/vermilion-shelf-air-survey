// Turns a crash (or a forced end of a sortie) into the words the debrief shows: what happened,
// the numbers at the moment it happened, and one line on how to fly it next time.
import { UNITS } from '../core/config.js';

const ADVICE = {
  'GEAR COLLAPSED': 'Fly the approach at 60-65 kt, flaps 2, and flare a few feet up to arrest the sink.',
  'BELLY LANDING: GEAR UP': 'Lower the gear (G) on the downwind leg and check GEAR DOWN on the panel.',
  'WINGTIP STRIKE': 'Correct drift with rudder, keep the wings level in the last 50 ft.',
  'PROPELLER STRIKE': 'Keep the nose slightly up at touchdown: main wheels first.',
  'DITCHED IN THE RIVER': 'The river is no runway. Watch the altitude in the gorge.',
  'FLEW INTO TERRAIN': 'Watch the radar altitude near the rim, and add power before pulling up.',
  'WINGTIP CLIPPED THE ROCK': 'Hold the middle of the gorge and use smaller bank angles.',
  'STRUCTURAL FAILURE': 'Do not pull past 4.4 g. Ease the stick back in hard turns.',
  'ENGINE FAILURE': 'Hot running at full throttle wears a damaged engine. Nurse the power.',
  'OUT OF FUEL': 'Fly the cruise at 55-65 % throttle; full power drinks the tanks.',
  'INVERTED IMPACT': 'Roll wings level first, then pull.',
  'TAIL STRUCK THE GROUND': 'Do not over-rotate in the flare.',
  'LANDED ON BROKEN ROCK': 'Land on a strip: they are marked on the map.',
  'RAN OFF INTO THE ROCKS': 'Brake (B) and steer with rudder (Q/E) to stay on the strip.',
  'RAN INTO THE RIVER': 'Brake earlier on short strips.',
};

/** Build the debrief lines for a crash record from ground-contact or the mission runner. */
export function buildCrashReport(crash) {
  const lines = [];
  if (crash.detail) lines.push(crash.detail);
  const numbers = [];
  if (crash.speed !== undefined) numbers.push(`${Math.round(crash.speed * UNITS.knots)} KT`);
  if (crash.sink !== undefined) numbers.push(`${Math.round(crash.sink * UNITS.fpm)} FPM DOWN`);
  if (crash.bank !== undefined) numbers.push(`BANK ${Math.round(Math.abs(crash.bank) * 57.3)}°`);
  if (crash.gear !== undefined) numbers.push(crash.gear ? 'GEAR DOWN' : 'GEAR UP');
  if (crash.fuel !== undefined) numbers.push(`FUEL ${Math.round(crash.fuel)} L`);
  return {
    title: crash.cause,
    lines,
    numbers: numbers.join('  ·  '),
    advice: ADVICE[crash.cause] || 'Fly it again: R restarts the sortie.',
  };
}

/** A crash record for causes that are not contact with the ground (fuel, structure, engine). */
export function systemCrash(plane, cause, detail) {
  return {
    cause,
    detail,
    speed: plane.airspeed,
    sink: -plane.velocity[1],
    bank: 0,
    gear: plane.gearPosition > 0.9,
    fuel: plane.fuel,
    position: plane.position.slice(),
    time: plane.time,
  };
}
