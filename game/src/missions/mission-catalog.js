// The mission roster in board order. Every mission is one file with the same shape:
//   id, name, place, atmosphere, goal, objective, briefing[]
//   start(world)  -> aircraft start { x, y, z, heading, speed, gearDown, fuel, damage, ... }
//   setup(world)  -> mission state
//   update(state, ctx)  ctx: { plane, world, events, previous, dt, elapsed, message(), finish() }
//   hud(state, plane)   -> { counter, objectiveLine, target, callouts, progress, approachField }
//   draws(state, assets, time) -> extra scene draws (rings, drop zone, crates)
//   score(state, plane, elapsed) -> { points, lines }
//   drop(state, ctx)    optional, on SPACE
// Each mission also names its `region` (canyon, coast or grassland); the board groups them so.
import { rimSurvey } from './rim-survey.js';
import { gorgeRun } from './gorge-run.js';
import { kettleMedevac } from './kettle-medevac.js';
import { brushFire } from './brush-fire.js';
import { nightMail } from './night-mail.js';
import { crosswindCircuit } from './crosswind-circuit.js';
import { seaRescue } from './sea-rescue.js';
import { lighthouseMail } from './lighthouse-mail.js';
import { formationFlight } from './formation-flight.js';
import { cropDusting } from './crop-dusting.js';
import { turbineSlalom } from './turbine-slalom.js';
import { deadStick } from './dead-stick.js';
import { longFerry } from './long-ferry.js';

export const MISSIONS = [
  rimSurvey, gorgeRun, kettleMedevac, brushFire,
  nightMail, crosswindCircuit, seaRescue, lighthouseMail, formationFlight,
  cropDusting, turbineSlalom, deadStick, longFerry,
];

export function missionById(id) {
  return MISSIONS.find((mission) => mission.id === id) || MISSIONS[0];
}

export function missionIndex(id) {
  return Math.max(0, MISSIONS.findIndex((mission) => mission.id === id));
}
