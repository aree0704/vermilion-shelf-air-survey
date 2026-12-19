// The pilot's feats record, kept in localStorage beside the mission records: which feats are
// earned, and the running tallies (greased landings, airframes flown to success, missions
// completed). Evaluating a finished sortie returns the feats it earned.
import { FEATS, sortieFacts, featProgress } from './feats.js';

const KEY = 'vermilion-shelf-feats-v1';

function emptyRecord() {
  return { earned: {}, greasers: 0, types: [], missions: [] };
}

export function createFeatStore(persistent) {
  let record = emptyRecord();
  if (persistent) {
    try {
      record = { ...emptyRecord(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    } catch {
      record = emptyRecord();
    }
  }
  function save() {
    if (!persistent) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(record));
    } catch {
      // Storage blocked: feats live for this visit only.
    }
  }
  return {
    /** Fold a finished sortie into the tallies and return the feats newly earned by it. */
    evaluate(session) {
      const facts = sortieFacts(session);
      if (facts.landed && facts.touchdown.fpm < 200) record.greasers += 1;
      if (facts.success && !record.types.includes(facts.airframe)) record.types.push(facts.airframe);
      if (facts.success && !record.missions.includes(facts.mission)) record.missions.push(facts.mission);
      const fresh = [];
      for (const feat of FEATS) {
        if (record.earned[feat.id]) continue;
        let earned = false;
        try {
          earned = feat.test ? !!feat.test(facts) : featProgress(feat, record).value >= feat.goal;
        } catch {
          earned = false;
        }
        if (earned) {
          record.earned[feat.id] = true;
          fresh.push(feat);
        }
      }
      save();
      return fresh;
    },
    progress(feat) {
      return featProgress(feat, record);
    },
    earnedCount() {
      return FEATS.filter((feat) => record.earned[feat.id]).length;
    },
    /** Replace the record (screenshot scenes show a pilot partway through the roster). */
    preset(next) {
      record = { ...emptyRecord(), ...next };
    },
  };
}
