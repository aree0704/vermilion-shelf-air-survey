// Best results per mission, kept in localStorage between visits (or in memory when storage is
// unavailable or the page is staging a screenshot): points, grade or result, and the date flown.

const KEY = 'vermilion-shelf-progress-v1';

export function createProgressStore(persistent) {
  let records = {};
  if (persistent) {
    try {
      records = JSON.parse(localStorage.getItem(KEY) || '{}');
    } catch {
      records = {};
    }
  }
  function save() {
    if (!persistent) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(records));
    } catch {
      // Storage full or blocked: progress lives for this visit only.
    }
  }
  return {
    get(id) {
      return records[id] || null;
    },
    /** Record an outcome; keeps the best points and remembers whether it was ever completed. */
    record(id, outcome) {
      const old = records[id] || { best: 0, completed: false, attempts: 0 };
      const next = {
        best: Math.max(old.best, outcome.result === 'success' ? outcome.points : 0),
        completed: old.completed || outcome.result === 'success',
        attempts: old.attempts + 1,
        last: outcome.result === 'success' ? 'DONE' : outcome.crash ? 'CRASHED' : 'FAILED',
        grade: outcome.landing ? outcome.landing.grade : old.grade,
      };
      records[id] = next;
      save();
      return next;
    },
    /** Replace everything (used by screenshot scenes to show a pilot partway through). */
    preset(all) {
      records = { ...all };
    },
    total() {
      return Object.values(records).reduce((sum, r) => sum + (r.best || 0), 0);
    },
  };
}
