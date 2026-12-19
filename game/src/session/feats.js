// The feats: twenty named achievements earned across sorties, from a first greased landing to
// completing every mission in the roster. Each feat reads the finished sortie (its outcome, the
// mission's state, the aircraft and the touchdown) and the pilot's running tallies.
import { MISSIONS } from '../missions/mission-catalog.js';
import { AIRFRAMES } from '../flight/airframe-catalog.js';

const done = (f, id) => f.success && f.mission === id;
const touchdownFpm = (f) => (f.touchdown ? f.touchdown.fpm : Infinity);

export const FEATS = [
  { id: 'first-sortie', name: 'FIRST SORTIE', text: 'Complete any mission', test: (f) => f.success },
  { id: 'greaser', name: 'GREASER', text: 'Touch down under 200 fpm', test: (f) => f.landed && touchdownFpm(f) < 200 },
  { id: 'three-greasers', name: 'THREE GREASERS', text: 'Three landings under 200 fpm', goal: 3, tally: 'greasers' },
  { id: 'on-the-line', name: 'ON THE LINE', text: 'Touch down within 1 m of the centre line', test: (f) => f.landed && Math.abs(f.touchdown.across) <= 1 },
  { id: 'top-marks', name: 'TOP MARKS', text: 'Score an A landing', test: (f) => f.landing && f.landing.grade === 'A' },
  { id: 'ring-master', name: 'RING MASTER', text: 'All 8 gates of the Rim Survey', test: (f) => done(f, 'rim-survey') && f.state.rings.every((r) => r.result === 'pass') },
  { id: 'gorge-rat', name: 'GORGE RAT', text: 'Gorge Run without crossing the rim line', test: (f) => done(f, 'gorge-run') && f.state.aboveTime === 0 },
  { id: 'bullseye', name: 'BULLSEYE', text: 'A crate in the inner ring', test: (f) => f.mission === 'supply-drop' && f.state.scored.some((s) => s.points >= 100) },
  { id: 'full-delivery', name: 'FULL DELIVERY', text: 'All three crates on target', test: (f) => done(f, 'supply-drop') && f.state.scored.every((s) => s.points > 0) },
  { id: 'fuel-miser', name: 'FUEL MISER', text: 'Ferry to Saltpan with a quarter tank left', test: (f) => done(f, 'long-ferry') && f.fuelFraction >= 0.14 },
  { id: 'mercy-flight', name: 'MERCY FLIGHT', text: 'Complete the Kettle Medevac', test: (f) => done(f, 'kettle-medevac') },
  { id: 'storm-chaser', name: 'STORM CHASER', text: 'Fix all five beacons in the dust', test: (f) => done(f, 'dust-survey') },
  { id: 'night-owl', name: 'NIGHT OWL', text: 'Land the night mail', test: (f) => done(f, 'night-mail') },
  { id: 'dead-stick-hero', name: 'DEAD-STICK HERO', text: 'Land with the engine dead', test: (f) => done(f, 'dead-stick') },
  { id: 'pattern-perfect', name: 'PATTERN PERFECT', text: 'All 4 circuit gates and a landing', test: (f) => done(f, 'crosswind-circuit') && f.state.rings.every((r) => r.result === 'pass') },
  { id: 'fire-boss', name: 'FIRE BOSS', text: 'Put out all three brush fires', test: (f) => done(f, 'brush-fire') },
  { id: 'postmaster', name: 'POSTMASTER', text: 'All four mail bags on their markers', test: (f) => done(f, 'canyon-mail') && f.state.markers.every((m) => m.delivered) },
  { id: 'tight-wing', name: 'TIGHT WING', text: 'Hold the slot 150 s on the lead', test: (f) => done(f, 'lead-and-wing') },
  { id: 'type-rated', name: 'TYPE RATED', text: `Complete a mission in all ${AIRFRAMES.length} airframes`, goal: AIRFRAMES.length, tally: 'types' },
  { id: 'survey-chief', name: 'SURVEY CHIEF', text: `Complete all ${MISSIONS.length} missions`, goal: MISSIONS.length, tally: 'missions' },
];

/** The facts of a finished sortie that the feat tests read. */
export function sortieFacts(session) {
  const outcome = session.outcome;
  const plane = session.plane;
  const touchdown = plane.lastTouchdown;
  const landed = !!(touchdown && touchdown.field && !plane.crashed && touchdown.kind !== 'crash');
  return {
    mission: session.mission.id,
    airframe: session.airframe ? session.airframe.id : 'heron',
    success: outcome.result === 'success',
    state: session.state,
    landing: outcome.landing,
    touchdown,
    landed,
    fuelFraction: plane.fuel / (plane.airframe ? plane.airframe.fuel.capacity : 180),
  };
}

/** Progress of one feat against the pilot's record: { value, goal, earned }. */
export function featProgress(feat, record) {
  const earned = !!record.earned[feat.id];
  if (!feat.goal) return { value: earned ? 1 : 0, goal: 1, earned };
  const tally = record[feat.tally];
  const value = Array.isArray(tally) ? tally.length : tally || 0;
  return { value: Math.min(value, feat.goal), goal: feat.goal, earned };
}
