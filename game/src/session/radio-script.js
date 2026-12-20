// The radio: who talks to the pilot on each mission and what they say. Every mission has a named
// speaker on the ground or in the air, a call at the start, calls that answer each piece of good
// news in turn, a call when the fuel runs low, and one for the result. Lines stay short so the
// HUD can show each on one line.

const SCRIPT = {
  'rim-survey': { speaker: 'JUNE · SURVEY OFFICE', start: 'Eight gates down the gorge. Keep it smooth.', progress: ['Gate logged. Next one is up the wall.', 'Nice line. The camera loves you.', 'Logged. Watch your height on the bend.'], success: 'All eight logged. Bring her home.', fail: 'Survey scrubbed. We will fly it again.' },
  'gorge-run': { speaker: 'OTIS · GORGE WARDEN', start: 'Stay under the rim or the run is void.', progress: ['Clean gate. Ease that worn engine.', 'Still under the rim. Keep going.', 'Good. Walls close in past the bend.'], success: 'Clean run. That engine owes you one.', fail: 'Run void. Climb out and breathe.' },
  'kettle-medevac': { speaker: 'DR. AMARA · KETTLE CAMP', start: 'Patient is ready. The strip is short.', progress: ['We see you. Crosswind from the left.', 'Strip is clear. Full flaps, slow.'], success: 'Patient on board. Thank you, pilot.', fail: 'Abort. We will call the road crew.' },
  'brush-fire': { speaker: 'CHIEF RAMOS · FIRE CREW', start: 'Three fires on the north terraces. Go low.', progress: ['Direct hit! Fire is out. Go scoop.', 'Tank full. Next fire is upwind.', 'That one is out. Last one is spreading.'], success: 'All out. Crew is cheering down here.', fail: 'Pull out. The crew will hold the line.' },
  'night-mail': { speaker: 'NELL · PORT AVEN TOWER', start: 'Runway lights on. Join right downwind.', progress: ['Field in sight? Report final.', 'Cleared to land, wind calm.'], success: 'Welcome down. Mail van is waiting.', fail: 'Go around and try again tomorrow.' },
  'crosswind-circuit': { speaker: 'NELL · PORT AVEN TOWER', start: 'Sea breeze 17 knots across. Fly the gates.', progress: ['Downwind gate made. Report base.', 'On base. Crab into that breeze.', 'Final gate made. Cleared to land.'], success: 'Nicely held in that breeze.', fail: 'Circuit closed. Taxi in, please.' },
  'sea-rescue': { speaker: 'COXSWAIN BRANN · LIFEBOAT', start: 'Dinghy adrift off Port Aven. Look for dye.', progress: ['Survivors confirmed! Rafts upwind of them.', 'Raft in the water. One more.', 'They have it! We are twenty minutes out.'], success: 'Raft alongside. We have them from here.', fail: 'Lost them in the squall. Keep looking.' },
  'lighthouse-mail': { speaker: 'MAEVE · LIGHTHOUSE KEEPER', start: 'Post for the whole coast. Throw low.', progress: ['Got it! Cottages say thank you.', 'Quay has the bag. Farm is next.', 'Farm has theirs. Mine is last!'], success: 'My letters! Fly safe, pilot.', fail: 'No post today, then. Never mind.' },
  'lead-and-wing': { speaker: 'CAPT. IDRIS · CONDOR LEAD', start: 'Join on my right wing. Hold the slot.', progress: ['Good slot. Turning left, follow me.', 'Steady. Next leg over the harbour.'], success: 'Tight formation. Break, break, go.', fail: 'Lost you. Rejoin when you can.' },
  'crop-dusting': { speaker: 'FARMER HOLLIS', start: 'Six rows in the east fields. Low and level.', progress: ['Row done! That is good coverage.', 'Lovely. Next row along the flags.', 'Keep it under sixty feet, lad.'], success: 'Fields done. Tea at the farmhouse.', fail: 'Rows missed. We will try at dusk.' },
  'turbine-slalom': { speaker: 'TESS · WIND FARM CONTROL', start: 'Rotors turning. Weave the gates, stay low.', progress: ['Gate made. Mind the blade tips.', 'Clean. Next tower on the other side.', 'Good weave. Keep under four hundred.'], success: 'Nine gates clean. Show-off.', fail: 'Run void. Clear the wind farm.' },
  'dead-stick': { speaker: 'BEN · MEADOWBROOK RADIO', start: 'Engine out? Best glide, pick a field.', progress: ['Runway is clear for you.', 'Looking good. Do not stretch it.'], success: 'Down and safe. Beers are on me.', fail: 'Fire truck rolling. Stay put.' },
  'long-ferry': { speaker: 'GRETA · HARROW FARM', start: 'Fuel is short. Lean it out and come west.', progress: ['Strip is mown and the sock is up.', 'We hear you. Wind light, runway 03.'], success: 'Plane delivered. Lunch is on.', fail: 'No plane today. Call when you can.' },
};

const DEFAULT = { speaker: 'SHELF SURVEY OPS', start: 'Good luck out there.', progress: ['Copy that.'], success: 'Well flown.', fail: 'Come home safe.' };

function lines(mission) {
  return SCRIPT[mission.id] || DEFAULT;
}

/** Put a call on the radio: { speaker, text, time, tone }. */
function call(session, text, tone) {
  session.radio = { speaker: lines(session.mission).speaker, text, time: session.elapsed, tone: tone || 'info' };
}

/** The opening call as the sortie starts. */
export function radioStart(session) {
  call(session, lines(session.mission).start);
  session.radioProgress = 0;
}

/** Answer a mission's good news with the next progress line. */
export function radioProgress(session) {
  const progress = lines(session.mission).progress;
  call(session, progress[session.radioProgress % progress.length], 'good');
  session.radioProgress += 1;
}

/** Short final at a strip: the runway's number in the clearance (heading 026 is runway 03). */
export function radioClearedToLand(session, field) {
  const number = String(Math.round((((field.heading * 180) / Math.PI + 360) % 360) / 10) || 36).padStart(2, '0');
  const place = field.name.replace(/ (FIELD|STRIP|AIRSTRIP)$/, '');
  const name = place.charAt(0) + place.slice(1).toLowerCase().replace(/ (\w)/g, (m, c) => ` ${c.toUpperCase()}`);
  call(session, `${name} runway ${number} is clear. Cleared to land.`, 'good');
}

/** Wind check on short final: where the wind blows from (heading 0 is north) and its knots. */
export function radioWindCheck(session, wind) {
  const knots = Math.round(Math.hypot(wind[0], wind[2]) * 1.944);
  if (knots < 2) {
    call(session, 'Wind calm. Runway clear, nice and easy.', 'good');
    return;
  }
  const from = Math.round(((((Math.atan2(-wind[0], wind[2]) * 180) / Math.PI) + 360) % 360) / 10) * 10 || 360;
  call(session, `Wind check ${String(from).padStart(3, '0')} at ${knots}. Runway clear.`, 'good');
}

export function radioLowFuel(session) {
  call(session, 'You are low on fuel. Watch it.', 'warn');
}

export function radioResult(session, success) {
  const script = lines(session.mission);
  call(session, success ? script.success : script.fail, success ? 'good' : 'bad');
}

/** Every speaker by mission id (for the README and checks). */
export function radioSpeakers() {
  return Object.fromEntries(Object.entries(SCRIPT).map(([id, s]) => [id, s.speaker]));
}
