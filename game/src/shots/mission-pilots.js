// Scripted pilots, flying the real flight model through the same stick, throttle and SPACE a
// player uses. The screenshot scenes stage frames with them and the headless mission check proves
// each mission can be completed: circuit, glide, fire, mail, formation, sea rescue, crop dusting
// and the turbine slalom.
import { cruiseControls, approachControls } from '../flight/autopilot.js';
import { canyonCenterX } from '../world/canyon-path.js';
import { sessionAction } from '../session/flight-session.js';
import { groundDistance } from '../missions/ballistic-drop.js';
import { GEAR_HEIGHT } from '../aircraft/landing-gear.js';
import { runwayWorld } from '../world/airfields.js';

/** Land on the mission's field with the approach autopilot (night mail, dead stick, finals). */
export function landingPilot(session) {
  return approachControls(session.plane, session.state.field, session.plane.heightAboveGround);
}

/** The base-leg join point: 1.5 km short of the threshold, 800 m out on the low eastern side. */
function baseJoin(field) {
  return runwayWorld(field, -field.length / 2 - 1500, 800);
}

/**
 * Join a circuit for `field` from anywhere: fly to the base-leg join point, then hand over to the
 * approach autopilot, which turns final and lands.
 */
export function circuitPilot(session, field) {
  const plane = session.plane;
  const s = session.circuit || (session.circuit = { joined: false });
  if (!s.joined) {
    const [jx, jz] = baseJoin(field);
    if (Math.hypot(jx - plane.position[0], jz - plane.position[2]) < 350) s.joined = true;
    else {
      // Hold at least 130 m over the ground 600 m ahead on the way to the join.
      const ahead = session.world.heightmap.surfaceAt(plane.position[0] + plane.forward[0] * 600, plane.position[2] + plane.forward[2] * 600);
      return cruiseControls(plane, { x: jx, z: jz, altitude: Math.max(field.elevation + 150, ahead + 130), speed: plane.airframe ? plane.airframe.approachSpeed + 8 : 40, maxBank: 0.5 });
    }
  }
  return approachControls(plane, field, plane.heightAboveGround);
}

/**
 * Engine-out: glide to the final join point holding best-glide speed by pitch (the vertical
 * speed asked for rises when fast and falls when slow), then fly the approach without power.
 */
export function glidePilot(session, field, bestGlide) {
  const plane = session.plane;
  const s = session.circuit || (session.circuit = { joined: false });
  const [jx, jz] = baseJoin(field);
  if (!s.joined && Math.hypot(jx - plane.position[0], jz - plane.position[2]) < 300) s.joined = true;
  const wantVs = -2.6 + (plane.airspeed - bestGlide) * 0.6;
  const glideTo = (x, z) => cruiseControls(plane, { x, z, altitude: plane.position[1] + wantVs / 0.14, speed: bestGlide, maxBank: 0.45 });
  if (!s.joined) return glideTo(jx, jz);
  // Field made? Keep best glide, clean, toward a point 150 m past the threshold until short
  // final, then gear and flaps down and the approach autopilot's flare.
  const [tx, tz] = runwayWorld(field, -field.length / 2 + 150, 0);
  const d = Math.hypot(tx - plane.position[0], tz - plane.position[2]);
  if (d > 650 && plane.heightAboveGround > 45) {
    plane.flaps = 0;
    if (d < 1600) plane.gearDown = true;
    return glideTo(tx, tz);
  }
  return approachControls(plane, field, plane.heightAboveGround);
}

/** The crosswind circuit: gates in order, then the landing. */
export function crosswindPilot(session) {
  const state = session.state;
  const ring = state.rings[state.next];
  if (ring) return cruiseControls(session.plane, { x: ring.x, z: ring.z, altitude: ring.y, speed: 42, maxBank: 0.55 });
  return circuitPilot(session, state.field);
}

/** `want` raised to keep `clearance` metres over the ground 150, 300 and 500 m ahead (or up to `reach`). */
function clearAltitude(session, want, clearance, reach = 500) {
  const plane = session.plane;
  const heightmap = session.world.heightmap;
  let highest = heightmap.surfaceAt(plane.position[0], plane.position[2]);
  for (const d of [80, 150, 300, 500]) {
    if (d > reach) break;
    highest = Math.max(highest, heightmap.surfaceAt(plane.position[0] + plane.forward[0] * d, plane.position[2] + plane.forward[2] * d));
  }
  return Math.max(want, highest + clearance);
}

/** Brush fire: to the nearest fire with a full tank and drop on the aim cue; else scoop. */
export function fireBomberPilot(session) {
  const plane = session.plane;
  const state = session.state;
  const heightmap = session.world.heightmap;
  const burning = state.fires.filter((fire) => fire.burning);
  const s = session.bomber || (session.bomber = { phase: 'to-fire' });
  const rimAltitude = Math.max(...state.fires.map((f) => f.y)) + 70;
  // The fires lie north (-z) of the scooping stretch: the scoop and the climb-out run north.
  const ahead = (d) => {
    const z = plane.position[2] - d;
    return [canyonCenterX(z), z];
  };
  if (state.tank >= 0.95 && burning.length) {
    // Climb out along the river first, then turn for the fire over the rim.
    if (s.phase === 'scoop' || (s.phase === 'climb' && plane.position[1] < rimAltitude - 20)) {
      s.phase = 'climb';
      const [x, z] = ahead(600);
      return cruiseControls(plane, { x, z, altitude: rimAltitude + 30, speed: 40, maxBank: 0.5 });
    }
    s.phase = 'to-fire';
    const near = burning.map((f) => ({ f, d: Math.hypot(f.x - plane.position[0], f.z - plane.position[2]) })).sort((a, b) => a.d - b.d)[0];
    const fire = near.f;
    if (state.impact && groundDistance(state.impact, fire.x, fire.z) < 18 && plane.heightAboveGround < 85) sessionAction(session, 'drop');
    // Close but not lined up: outbound 1 km, then a straight run-in (circling never lines up).
    const bearing = Math.atan2(fire.x - plane.position[0], -(fire.z - plane.position[2]));
    const track = Math.atan2(plane.velocity[0], -plane.velocity[2]);
    if (!s.outbound && near.d < 450 && Math.cos(bearing - track) < 0.94) {
      s.outbound = [fire.x + (plane.position[0] - fire.x) / near.d * 1000, fire.z + (plane.position[2] - fire.z) / near.d * 1000];
    }
    if (s.outbound) {
      if (Math.hypot(s.outbound[0] - plane.position[0], s.outbound[1] - plane.position[2]) < 200) s.outbound = null;
      else return cruiseControls(plane, { x: s.outbound[0], z: s.outbound[1], altitude: clearAltitude(session, fire.y + 90, 70), speed: 42, maxBank: 0.6 });
    }
    return cruiseControls(plane, { x: fire.x, z: fire.z, altitude: clearAltitude(session, fire.y + 55, 45), speed: 40, maxBank: 0.6 });
  }
  // Empty: a racetrack. South above the rim to the gorge 2.2 km short of the fires, turn north
  // down into it, dive to the river, skim it to fill, and climb out straight onto the fires.
  const low = heightmap.waterLevel + GEAR_HEIGHT + 5;
  const entry = Math.max(...state.fires.map((f) => f.z)) + 3200;
  // The turn back into the gorge is flown above every rim along the way (the walls stand higher
  // to the south), so the turn circle never meets a wall.
  const safe = Math.max(rimAltitude, 520);
  if (s.phase !== 'scoop') {
    if (s.phase !== 'to-river' && s.phase !== 'turn-in') s.phase = 'to-river';
    if (s.phase === 'to-river') {
      if (plane.position[2] > entry - 150) s.phase = 'turn-in';
      return cruiseControls(plane, { x: canyonCenterX(entry), z: entry, altitude: clearAltitude(session, safe, 60), speed: 44, maxBank: 0.55 });
    }
    // Turn in: head north along the gorge; once lined up with the river, start down.
    const [x, z] = ahead(500);
    const track = Math.atan2(plane.velocity[0], -plane.velocity[2]);
    const lined = Math.cos(track) > 0.88 && Math.abs(plane.position[0] - canyonCenterX(plane.position[2])) < 120;
    if (lined) s.phase = 'scoop';
    return cruiseControls(plane, { x, z, altitude: clearAltitude(session, safe, 60), speed: 42, maxBank: 0.6 });
  }
  const [x, z] = ahead(450);
  plane.throttle = Math.min(plane.throttle, plane.position[1] > low + 30 ? 0.25 : 1);
  return cruiseControls(plane, { x, z, altitude: low, speed: 44, maxBank: 0.5, maxSink: 14 });
}

/** Canyon mail: each marker in turn, low and slow, throw on the aim cue. */
export function mailPilot(session) {
  const plane = session.plane;
  const state = session.state;
  const next = state.markers.find((m) => !m.delivered && !m.tried);
  if (!next) return cruiseControls(plane, { x: plane.position[0] + plane.forward[0] * 500, z: plane.position[2] + plane.forward[2] * 500, altitude: plane.position[1] + 60, speed: 45 });
  const d = Math.hypot(next.x - plane.position[0], next.z - plane.position[2]);
  // Throw on the aim cue; a pass that arrives too high simply comes around again.
  if (state.impact && groundDistance(state.impact, next.x, next.z) < 12 && plane.heightAboveGround < 44) {
    sessionAction(session, 'drop');
    next.tried = true;
  }
  // Down to throwing height only when inside 700 m and lined up; otherwise hold clear of the
  // terrace steps. Close in but not lined up: fly an outbound leg 1 km away from the marker,
  // then turn back for a straight run-in (circling it never lines up).
  const m = session.mailer || (session.mailer = { outbound: null });
  const bearing = Math.atan2(next.x - plane.position[0], -(next.z - plane.position[2]));
  const track = Math.atan2(plane.velocity[0], -plane.velocity[2]);
  const lined = Math.cos(bearing - track) > 0.94;
  if (!m.outbound && d < 450 && !lined) {
    const ux = (plane.position[0] - next.x) / Math.max(d, 1), uz = (plane.position[2] - next.z) / Math.max(d, 1);
    m.outbound = [next.x + ux * 1400, next.z + uz * 1400];
  }
  if (m.outbound) {
    if (Math.hypot(m.outbound[0] - plane.position[0], m.outbound[1] - plane.position[2]) < 200) m.outbound = null;
    else return cruiseControls(plane, { x: m.outbound[0], z: m.outbound[1], altitude: clearAltitude(session, next.y + 80, 70), speed: 42, maxBank: 0.6 });
  }
  // On the run-in only the ground up to just past the marker matters (not the hills beyond it).
  const want = d < 1100 && lined ? clearAltitude(session, next.y + 30, 26, d + 120) : clearAltitude(session, next.y + 80, 70);
  return cruiseControls(plane, { x: next.x, z: next.z, altitude: want, speed: 36, maxBank: 0.6, maxSink: 6 });
}

/**
 * A straight run-in over (tx, tz): close in but not lined up, fly an outbound leg 1 km away and
 * turn back (circling a point never lines up). `low` is the height over the target on the run,
 * `high` the height elsewhere.
 */
function runIn(session, key, tx, tz, low, high, speed) {
  const plane = session.plane;
  const ground = session.world.heightmap.surfaceAt(tx, tz);
  const d = Math.hypot(tx - plane.position[0], tz - plane.position[2]);
  const s = session[key] || (session[key] = { outbound: null });
  const bearing = Math.atan2(tx - plane.position[0], -(tz - plane.position[2]));
  const track = Math.atan2(plane.velocity[0], -plane.velocity[2]);
  const lined = Math.cos(bearing - track) > 0.95;
  if (!s.outbound && d < 450 && !lined) s.outbound = [tx + ((plane.position[0] - tx) / Math.max(d, 1)) * 1100, tz + ((plane.position[2] - tz) / Math.max(d, 1)) * 1100];
  if (s.outbound) {
    if (Math.hypot(s.outbound[0] - plane.position[0], s.outbound[1] - plane.position[2]) < 200) s.outbound = null;
    else return cruiseControls(plane, { x: s.outbound[0], z: s.outbound[1], altitude: clearAltitude(session, ground + high, 50), speed, maxBank: 0.6 });
  }
  const want = d < 800 && lined ? clearAltitude(session, ground + low, Math.min(low, 25)) : clearAltitude(session, ground + high, 50);
  return cruiseControls(plane, { x: tx, z: tz, altitude: want, speed, maxBank: 0.6 });
}

/** Sea rescue: a low slow pass over the dinghy, then raft drops on the aim cue. */
export function rescuePilot(session) {
  const plane = session.plane;
  const state = session.state;
  const boat = state.boat;
  if (!state.sighted) return runIn(session, 'rescuer', boat.x, boat.z, 42, 90, 34);
  const falling = state.rafts.some((raft) => !raft.landed);
  if (!falling && plane.cargo > 0 && state.impact && groundDistance(state.impact, boat.x, boat.z) < 9 && plane.heightAboveGround < 28) sessionAction(session, 'drop');
  return runIn(session, 'rescuer', boat.x, boat.z, 20, 80, 34);
}

/**
 * Crop dusting: each row in turn, alternate directions. Out to an entry point 700 m before the
 * row, then follow the row line (aiming 250 m ahead of the aircraft's spot on it), down to 8 m
 * over the crop once lined up, spray on over the row and off past its end.
 */
export function dusterPilot(session) {
  const plane = session.plane;
  const state = session.state;
  const heightmap = session.world.heightmap;
  const s = session.duster || (session.duster = { row: -1, phase: 'entry' });
  const index = state.rows.findIndex((row) => !row.done);
  if (index < 0) return cruiseControls(plane, { x: plane.position[0] + plane.forward[0] * 500, z: plane.position[2] + plane.forward[2] * 500, altitude: plane.position[1] + 40, speed: 42 });
  if (index !== s.row) {
    s.row = index;
    s.phase = 'entry';
    s.dir = index % 2 === 0 ? 1 : -1;
  }
  const row = state.rows[index];
  const start = s.dir > 0 ? row.x0 : row.x1, end = s.dir > 0 ? row.x1 : row.x0;
  const groundAhead = (d) => heightmap.heightAt(plane.position[0] + s.dir * d, row.z);
  if (s.phase === 'entry') {
    const ex = start - s.dir * DUST_ENTRY;
    if (Math.hypot(ex - plane.position[0], row.z - plane.position[2]) < 200) s.phase = 'run';
    else return cruiseControls(plane, { x: ex, z: row.z, altitude: clearAltitude(session, heightmap.heightAt(ex, row.z) + 70, 50), speed: 42, maxBank: 0.6 });
  }
  const along = (plane.position[0] - start) * s.dir;
  if (along > DUST_PAST) {
    // Past the far end with the row not done: go round for it again.
    s.phase = 'entry';
    s.dir = -s.dir;
  }
  const lined = Math.abs(plane.position[2] - row.z) < 28 && Math.sign(plane.velocity[0]) === s.dir && Math.abs(plane.velocity[2]) < Math.abs(plane.velocity[0]) * 0.35;
  const low = lined && along > -650;
  const ground = Math.max(groundAhead(0), groundAhead(80), groundAhead(160), groundAhead(300));
  const onRow = lined && along >= 0 && along <= (end - start) * s.dir;
  if (onRow !== state.spraying && (onRow ? plane.heightAboveGround < 17 : true)) sessionAction(session, 'drop');
  // Follow the row line: aim at a point on it 160 m ahead of the aircraft's own spot.
  return cruiseControls(plane, { x: plane.position[0] + s.dir * 160, z: row.z, altitude: ground + (low ? 7 : 55), speed: low ? 36 : 40, maxBank: 0.6, maxSink: 7 });
}
const DUST_PAST = 300;
const DUST_ENTRY = 1100;

/** Turbine slalom: each gate in turn, at gate height. */
export function slalomPilot(session) {
  const state = session.state;
  const ring = state.rings[state.next];
  if (!ring) return cruiseControls(session.plane, { x: session.plane.position[0] + session.plane.forward[0] * 500, z: session.plane.position[2] + session.plane.forward[2] * 500, altitude: session.plane.position[1], speed: 44 });
  // First a point 60 m short of the gate on its line (so the row is crossed midway between the
  // towers), then straight on through the gate to a point 100 m past it.
  const fx = Math.sin(ring.heading), fz = -Math.cos(ring.heading);
  const plane = session.plane;
  const toGate = (ring.x - plane.position[0]) * fx + (ring.z - plane.position[2]) * fz;
  const lead = toGate > 130 ? -40 : 120;
  return cruiseControls(plane, { x: ring.x + fx * lead, z: ring.z + fz * lead, altitude: ring.y, speed: 42, maxBank: 0.75 });
}

/** Formation: hold a point 65 m behind and 25 m right of the lead, matching its speed. */
export function wingmanPilot(session) {
  const plane = session.plane;
  const lead = session.state.lead;
  const spot = [lead.position[0] - lead.forward[0] * 65 + lead.right[0] * 25, lead.position[2] - lead.forward[2] * 65 + lead.right[2] * 25];
  const ahead = [spot[0] + lead.forward[0] * 140, spot[1] + lead.forward[2] * 140];
  const gap = (spot[0] - plane.position[0]) * lead.forward[0] + (spot[1] - plane.position[2]) * lead.forward[2];
  return cruiseControls(plane, { x: ahead[0], z: ahead[1], altitude: lead.position[1], speed: lead.airspeed + Math.max(-6, Math.min(8, gap * 0.08)), maxBank: 0.6 });
}
