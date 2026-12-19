// The mission roster in board order. Every mission is one file with the same shape:
//   id, name, place, atmosphere, goal, objective, briefing[]
//   start(world)  -> aircraft start { x, y, z, heading, speed, gearDown, fuel, damage, ... }
//   setup(world)  -> mission state
//   update(state, ctx)  ctx: { plane, world, events, previous, dt, elapsed, message(), finish() }
//   hud(state, plane)   -> { counter, objectiveLine, target, callouts, progress, approachField }
//   draws(state, assets, time) -> extra scene draws (rings, drop zone, crates)
//   score(state, plane, elapsed) -> { points, lines }
//   drop(state, ctx)    optional, on SPACE
import { rimSurvey } from './rim-survey.js';
import { supplyDrop } from './supply-drop.js';
import { gorgeRun } from './gorge-run.js';
import { longFerry } from './long-ferry.js';
import { kettleMedevac } from './kettle-medevac.js';
import { dustSurvey } from './dust-survey.js';
import { nightMail } from './night-mail.js';
import { deadStick } from './dead-stick.js';
import { crosswindCircuit } from './crosswind-circuit.js';
import { brushFire } from './brush-fire.js';
import { canyonMail } from './canyon-mail.js';
import { formationFlight } from './formation-flight.js';

export const MISSIONS = [
  rimSurvey, supplyDrop, gorgeRun, longFerry, kettleMedevac, dustSurvey,
  nightMail, deadStick, crosswindCircuit, brushFire, canyonMail, formationFlight,
];

export function missionById(id) {
  return MISSIONS.find((mission) => mission.id === id) || MISSIONS[0];
}

export function missionIndex(id) {
  return Math.max(0, MISSIONS.findIndex((mission) => mission.id === id));
}
