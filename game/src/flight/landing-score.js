// Scores a landing on four things a check pilot would look at: touchdown rate, distance off the
// centre line, where on the runway the wheels met it, and wings level. Returns a grade and the
// line items the debrief prints.
import { UNITS } from '../core/config.js';

const RATE_BANDS = [[120, 40, 'BUTTER'], [240, 33, 'SMOOTH'], [360, 24, 'FIRM'], [480, 12, 'HARD'], [Infinity, 0, 'VERY HARD']];
const CENTRE_BANDS = [[1.5, 30, 'ON THE LINE'], [4, 22, 'CLOSE'], [8, 12, 'WIDE'], [Infinity, 4, 'EDGE']];

function band(table, value) {
  for (const row of table) if (value < row[0]) return row;
  return table[table.length - 1];
}

export function gradeFor(points) {
  if (points >= 92) return 'A+';
  if (points >= 80) return 'A';
  if (points >= 65) return 'B';
  if (points >= 50) return 'C';
  if (points >= 35) return 'D';
  return 'F';
}

/** Score a touchdown record from ground-contact (null field = off-airport, scored low). */
export function scoreLanding(record) {
  const rate = band(RATE_BANDS, record.fpm);
  const items = [{ label: 'TOUCHDOWN RATE', value: `${Math.round(record.fpm)} FPM ${rate[2]}`, points: rate[1], max: 40 }];
  if (!record.field) {
    items.push({ label: 'RUNWAY', value: 'OFF AIRPORT', points: 0, max: 50 });
  } else {
    const off = Math.abs(record.across);
    const centre = band(CENTRE_BANDS, off);
    items.push({ label: 'CENTRELINE', value: `${off.toFixed(1)} M ${record.across >= 0 ? 'R' : 'L'} ${centre[2]}`, points: centre[1], max: 30 });
    const fromThreshold = record.along + record.field.length / 2;
    const zoneMiss = fromThreshold < 60 ? 60 - fromThreshold : fromThreshold > 320 ? fromThreshold - 320 : 0;
    const zonePoints = Math.max(0, Math.round(20 - zoneMiss / 15));
    items.push({ label: 'TOUCHDOWN ZONE', value: `${Math.round(fromThreshold)} M FROM THRESHOLD`, points: zonePoints, max: 20 });
  }
  const bankDeg = Math.abs(record.bank) * 57.3;
  items.push({ label: 'WINGS LEVEL', value: `${bankDeg.toFixed(1)} DEG`, points: bankDeg < 3 ? 10 : bankDeg < 7 ? 5 : 0, max: 10 });
  const points = items.reduce((sum, item) => sum + item.points, 0);
  return { points, grade: gradeFor(points), items, speedKnots: Math.round(record.speed * UNITS.knots) };
}
