// Vermilion Shelf Air Survey: entry point and game loop. Builds the shelf for the seed, then runs
// the screens: title (over a live flyby), mission board, flight (chase or cockpit view, pause),
// and debrief. The simulation runs in fixed steps; ?shot=<name>&seed=<n> stages a screenshot
// scene from the real rules instead of running the loop and sets window.__shotReady.
import { STEP } from './core/config.js';
import { stepFlight } from './flight/flight-model.js';
import { createAircraft } from './flight/aircraft-state.js';
import { cruiseControls } from './flight/autopilot.js';
import { MISSIONS, missionIndex } from './missions/mission-catalog.js';
import { AIRFRAMES, airframeIndex } from './flight/airframe-catalog.js';
import { createFlightSession, stepSession, sessionAction } from './session/flight-session.js';
import { statusCallouts } from './session/status-callouts.js';
import { createProgressStore } from './session/progress-store.js';
import { createFeatStore } from './session/feat-store.js';
import { FEATS } from './session/feats.js';
import { buildWorld } from './world/world-builder.js';
import { activateRegion } from './world/regions.js';
import { getAtmosphere } from './world/atmosphere.js';
import { canyonCenterX, canyonDirection } from './world/canyon-path.js';
import { createGL, resizeCanvas } from './render/gl-context.js';
import { createRenderer } from './render/renderer.js';
import { frameDraws } from './render/scene-draws.js';
import { createChaseCamera, updateChaseCamera } from './camera/chase-camera.js';
import { cockpitCamera } from './camera/cockpit-camera.js';
import { drawFlightHud, DESIGN_WIDTH, DESIGN_HEIGHT } from './hud/hud-layout.js';
import { buildMinimapImage } from './hud/minimap.js';
import { projectToScreen } from './hud/target-marker.js';
import { drawTitleScreen, GAME_TITLE } from './screens/title-screen.js';
import { drawMissionBoard } from './screens/mission-board.js';
import { drawPauseOverlay } from './screens/pause-overlay.js';
import { drawDebrief } from './screens/debrief-screen.js';
import { createInput } from './input/keyboard-mouse-input.js';
import { startAudio, setMuted } from './audio/audio-context.js';
import { createEngineSound, updateEngineSound } from './audio/engine-sound.js';
import { createWindSound, updateWindSound } from './audio/wind-sound.js';
import { createWarningSounds, updateStallHorn } from './audio/warning-sounds.js';
import { stageShot } from './shots/shot-scenes.js';
import { createFrameStats, recordFrame, summarizeFrames } from './core/frame-stats.js';

const frameStats = createFrameStats();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || 7;
const sceneCanvas = document.getElementById('scene');
const hudCanvas = document.getElementById('hud');
const status = document.getElementById('status');
const gl = createGL(sceneCanvas, !!shot);
const renderer = createRenderer(gl);
const hud = hudCanvas.getContext('2d');
// One world per region, built the first time a mission there is flown and kept; switching makes
// that region's strips the active ones.
const worlds = new Map();
function worldFor(regionId) {
  const region = activateRegion(regionId);
  if (!worlds.has(region.id)) {
    const built = buildWorld(gl, seed, { livery: params.get('livery'), region: region.id });
    built.minimap = buildMinimapImage(built.heightmap);
    built.minimap.label = region.name;
    worlds.set(region.id, built);
  }
  return worlds.get(region.id);
}
let world = shot ? null : worldFor('canyon');
const progress = createProgressStore(!shot);
const feats = createFeatStore(!shot);
const input = createInput(window);
const chase = createChaseCamera();

const game = {
  screen: 'title',
  paused: false,
  selected: 0,
  airframe: 0,
  session: null,
  cockpit: false,
  demo: null,
  time: 0,
  muted: false,
  sound: null,
  framing: null,
  others: [],
  hideHud: false,
};
game.demo = world ? createDemo() : null;

// ---- the title and board flyby: a demo plane cruising the gorge on autopilot ----

function createDemo() {
  const z = 3000;
  const x = canyonCenterX(z);
  const [dx, dz] = canyonDirection(z);
  return createAircraft({ x, y: world.heightmap.surfaceAt(x, z) + 150, z, heading: Math.atan2(dx, -dz), speed: 52, gearDown: false, throttle: 0.6 });
}

function stepDemo(plane, dt) {
  const z = plane.position[2] - 600;
  const goal = { x: canyonCenterX(z), z, altitude: world.heightmap.surfaceAt(canyonCenterX(z), z) + 150, speed: 52, maxBank: 0.45 };
  stepFlight(plane, cruiseControls(plane, goal), { atmosphere: getAtmosphere('golden') }, dt);
  if (plane.position[2] < -4200) Object.assign(plane, createDemo());
}

// ---- screens ----

function startMission(index) {
  game.selected = index;
  world = worldFor(MISSIONS[index].region);
  game.session = createFlightSession(MISSIONS[index], world, AIRFRAMES[game.airframe]);
  game.screen = 'flight';
  game.paused = false;
  input.reset();
  updateChaseCamera(chase, game.session.plane, world.heightmap.surfaceAt, STEP, true);
  announce(`${MISSIONS[index].name}: ${MISSIONS[index].objective}`);
}

function announce(words) {
  status.textContent = words;
}

function ensureSound() {
  startAudio();
  if (!game.sound) game.sound = { engine: createEngineSound(), wind: createWindSound(), warnings: createWarningSounds() };
}

function handleKeys() {
  for (const code of input.takePressed()) {
    if (!shot) ensureSound();
    if (code === 'KeyM') {
      game.muted = !game.muted;
      setMuted(game.muted);
    }
    if (game.screen === 'title') {
      if (code === 'Enter' || code === 'Space') game.screen = 'board';
    } else if (game.screen === 'board') {
      if (code === 'KeyW' || code === 'ArrowUp') game.selected = (game.selected + MISSIONS.length - 1) % MISSIONS.length;
      if (code === 'KeyS' || code === 'ArrowDown') game.selected = (game.selected + 1) % MISSIONS.length;
      if (code === 'KeyA' || code === 'ArrowLeft') game.airframe = (game.airframe + AIRFRAMES.length - 1) % AIRFRAMES.length;
      if (code === 'KeyD' || code === 'ArrowRight') game.airframe = (game.airframe + 1) % AIRFRAMES.length;
      const digit = Number(code.replace('Digit', ''));
      if (code.startsWith('Digit') && digit >= 1 && digit <= MISSIONS.length) game.selected = digit - 1;
      if (code === 'Enter' || code === 'Space') startMission(game.selected);
      if (code === 'Escape') game.screen = 'title';
    } else if (game.screen === 'flight') {
      if (code === 'KeyP' || code === 'Escape') {
        if (game.paused && code === 'Escape') game.screen = 'board';
        game.paused = !game.paused;
      } else if (game.paused && code === 'KeyR') startMission(game.selected);
      else if (!game.paused) {
        if (code === 'KeyC') game.cockpit = !game.cockpit;
        if (code === 'KeyG') sessionAction(game.session, 'gear');
        if (code === 'KeyF') sessionAction(game.session, 'flaps-down');
        if (code === 'KeyV') sessionAction(game.session, 'flaps-up');
        if (code === 'Space') sessionAction(game.session, 'drop');
        if (code === 'KeyR' && game.session.outcome) startMission(game.selected);
      }
    } else if (game.screen === 'debrief') {
      if (code === 'KeyR') startMission(game.selected);
      if (code === 'KeyN') startMission((game.selected + 1) % MISSIONS.length);
      if (code === 'Enter' || code === 'Escape') game.screen = 'board';
    }
  }
}

function stepGame(dt) {
  game.time += dt;
  const controls = input.update(dt);
  if (game.screen === 'title' || game.screen === 'board') {
    // The title and board fly the demo plane down the gorge.
    if (world.region.id !== 'canyon') {
      world = worldFor('canyon');
      game.demo = null;
    }
    if (!game.demo) game.demo = createDemo();
    stepDemo(game.demo, dt);
    return;
  }
  if (game.screen !== 'flight' || game.paused) return;
  const session = game.session;
  const plane = session.plane;
  if (!session.outcome) plane.throttle = Math.max(0, Math.min(1, plane.throttle + controls.throttleDelta));
  game.look = controls.look;
  stepSession(session, controls, dt);
  // A crash goes to the debrief quickly (the wreck and the banner first); a finish after a beat.
  const hold = session.outcome && session.outcome.crash ? 1.2 : 2.5;
  if (session.outcome && session.elapsed - session.finishedAt > hold) {
    progress.record(session.mission.id, session.outcome);
    session.newFeats = feats.evaluate(session);
    game.screen = 'debrief';
    announce(`${session.outcome.result === 'success' ? 'Mission complete' : 'Mission failed'}: ${session.outcome.reason}`);
  }
}

// ---- drawing ----

function hudTransform() {
  const w = hudCanvas.width, h = hudCanvas.height;
  const s = Math.min(w / DESIGN_WIDTH, h / DESIGN_HEIGHT);
  return { s, ox: (w - DESIGN_WIDTH * s) / 2, oy: (h - DESIGN_HEIGHT * s) / 2 };
}

function roster() {
  return MISSIONS.map((mission) => {
    const record = progress.get(mission.id) || {};
    return { name: mission.name, goal: mission.short || mission.goal, best: record.best || 0, completed: !!record.completed };
  });
}

function render(frameSeconds) {
  const cameraDt = Math.min(0.25, frameSeconds || 1 / 60);
  resizeCanvas(sceneCanvas, shot ? 1280 * 720 : 1920 * 1080);
  if (hudCanvas.width !== sceneCanvas.width || hudCanvas.height !== sceneCanvas.height) {
    hudCanvas.width = sceneCanvas.width;
    hudCanvas.height = sceneCanvas.height;
  }
  const width = sceneCanvas.width, height = sceneCanvas.height;
  const flying = game.screen === 'flight' || game.screen === 'debrief';
  const plane = flying ? game.session.plane : game.demo;
  const mission = flying ? game.session.mission : MISSIONS[game.selected];
  const atmosphere = getAtmosphere(flying ? mission.atmosphere : 'golden');
  const cockpit = flying && game.cockpit && game.screen === 'flight';
  let camera;
  if (cockpit) camera = cockpitCamera(plane, game.look);
  else {
    const framing = game.framing || (game.screen === 'title' || game.screen === 'board' ? { distance: 20, height: 5, side: 7 } : null);
    camera = updateChaseCamera(chase, plane, world.heightmap.surfaceAt, cameraDt, false, framing);
  }
  const extra = flying ? mission.draws(game.session.state, world.assets, game.session.elapsed, camera.eye) : [];
  // Other aircraft in the scene: a mission's lead plane, or the parked fleet of the shape check.
  const others = flying ? [...game.others, ...(game.session.state.others || [])] : [];
  const draws = frameDraws(world, atmosphere, plane, { cockpit, eye: camera.eye, target: camera.target, camera, aspect: width / height, buildBudget: shot ? Infinity : 1, extra, others, time: game.time });
  const viewProj = renderer.render(draws, camera, atmosphere, width, height, flying ? game.session.elapsed : game.time);

  const t = hudTransform();
  hud.setTransform(1, 0, 0, 1, 0, 0);
  hud.clearRect(0, 0, hudCanvas.width, hudCanvas.height);
  hud.setTransform(t.s, 0, 0, t.s, t.ox, t.oy);
  if (game.screen === 'title') drawTitleScreen(hud, { missions: MISSIONS.length, airframes: AIRFRAMES.length, feats: FEATS.length }, game.time);
  else if (game.screen === 'board') drawMissionBoard(hud, { missions: MISSIONS, selected: game.selected, progress, airframes: AIRFRAMES, airframe: game.airframe, feats });
  else if (game.screen === 'flight' && !game.hideHud) {
    const session = game.session;
    const missionHud = mission.hud(session.state, plane);
    drawFlightHud(hud, {
      session,
      hud: missionHud,
      callouts: statusCallouts(plane, missionHud, world.heightmap),
      roster: roster(),
      missionNumber: missionIndex(mission.id) + 1,
      missionCount: MISSIONS.length,
      atmosphereLabel: atmosphere.label,
      minimap: world.minimap,
      eye: camera.eye,
      cockpit,
      project: (point) => {
        const p = projectToScreen(viewProj, point, width, height);
        return { behind: p.behind, x: (p.x - t.ox) / t.s, y: (p.y - t.oy) / t.s };
      },
    });
    if (game.paused) drawPauseOverlay(hud, mission);
  } else if (game.screen === 'debrief') drawDebrief(hud, game.session, MISSIONS, progress, missionIndex(mission.id) + 1, feats);
}

function updateSound() {
  if (!game.sound) return;
  const active = game.screen === 'flight' && !game.paused && game.session && !game.session.plane.crashed;
  const plane = active ? game.session.plane : game.demo || game.session?.plane;
  if (!plane) return;
  updateEngineSound(game.sound.engine, plane, active);
  updateWindSound(game.sound.wind, plane, active);
  updateStallHorn(game.sound.warnings, plane, active);
}

// ---- test probe: what a scripted play-test reads back ----

window.__probe = () => {
  const s = game.session;
  const p = s ? s.plane : null;
  return {
    screen: game.screen,
    paused: game.paused,
    cockpit: game.cockpit,
    mission: s ? s.mission.id : null,
    region: world ? world.region.id : null,
    airframe: s ? s.airframe.id : AIRFRAMES[game.airframe].id,
    elapsed: s ? Math.round(s.elapsed * 10) / 10 : 0,
    alt: p ? Math.round(p.position[1]) : null,
    speed: p ? Math.round(p.airspeed * 10) / 10 : null,
    throttle: p ? Math.round(p.throttle * 100) / 100 : null,
    gear: p ? p.gearDown : null,
    flaps: p ? p.flaps : null,
    fuel: p ? Math.round(p.fuel * 10) / 10 : null,
    damage: p ? p.damage : null,
    onGround: p ? p.onGround : null,
    crashed: p ? p.crashed : null,
    outcome: s && s.outcome ? { result: s.outcome.result, reason: s.outcome.reason, points: s.outcome.points } : null,
    messages: s ? s.messages.map((m) => m.text) : [],
    finite: p ? p.position.every(Number.isFinite) && Number.isFinite(p.airspeed) : true,
    frame: summarizeFrames(frameStats),
    chunks: { builds: world.terrain.stats.builds, buildMsMax: Math.round(world.terrain.stats.buildMsMax), buildMsTotal: Math.round(world.terrain.stats.buildMsTotal) },
  };
};

// ---- run ----

// The hook first (bush flying over the three regions), then the true counts.
document.title = `${GAME_TITLE.replace('VERMILION SHELF AIR SURVEY', 'Vermilion Shelf Air Survey')}: bush flying over canyon, coast and grassland - ${MISSIONS.length} missions, ${AIRFRAMES.length} airframes, ${FEATS.length} feats, water bombing, sea rescue, crop dusting, scored landings`;

if (shot) {
  const staged = stageShot(shot, worldFor);
  world = worldFor(staged.session.mission.region);
  game.demo = createDemo();
  progress.preset(staged.records);
  game.session = staged.session;
  game.selected = missionIndex(staged.session.mission.id);
  game.cockpit = staged.cockpit;
  game.framing = staged.framing || null;
  game.others = staged.others || [];
  game.airframe = airframeIndex(staged.session.airframe.id);
  game.hideHud = !!staged.hideHud;
  feats.preset(staged.feats || {});
  if (staged.screen === 'debrief') {
    progress.record(staged.session.mission.id, staged.session.outcome);
    staged.session.newFeats = feats.evaluate(staged.session);
  }
  if (staged.selected !== undefined) game.selected = staged.selected;
  game.screen = staged.screen;
  game.time = staged.session.elapsed;
  updateChaseCamera(chase, staged.session.plane, world.heightmap.surfaceAt, STEP, true, game.framing);
  render();
  requestAnimationFrame(() => {
    render();
    window.__shotReady = true;
  });
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    const interval = now - last;
    const frameSeconds = Math.min(0.1, interval / 1000);
    accumulator += frameSeconds;
    last = now;
    const workStart = performance.now();
    handleKeys();
    while (accumulator >= STEP) {
      stepGame(STEP);
      accumulator -= STEP;
    }
    render(frameSeconds);
    updateSound();
    recordFrame(frameStats, interval, performance.now() - workStart, renderer.stats);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
