# Vermilion Shelf Air Survey: terraced desert canyons, 12 missions, 3 airframes, 20 feats, fuel and damage, scored landings, chase and cockpit views

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/aree0704/vermilion-shelf-air-survey/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/aree0704/vermilion-shelf-air-survey/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

You fly for the Shelf Survey Co. over the Vermilion Shelf. It's a procedural desert of stepped red
mesas and buttes cut by a winding river gorge. Twelve missions run from dawn to moonlit night and
through a dust storm and a gusty crosswind. They cover gate courses, supply drops, a low-level run,
a fuel-limited ferry, a short-field medevac, a beacon survey, a night landing, an engine-out glide,
circuit work, water bombing, mail drops and formation flying. You pick one of three airframes for
each sortie, and twenty named feats track what you have pulled off.

The world is painted in zones. The river is teal, with wave streaks and a foam line, and sand bars
sit in its bends. A green strip of cottonwoods runs along the banks, with sage scrub on the valley
floor. The cliffs carry level red and cream strata, and the terrace tops are pale and dry, dotted
with sagebrush, junipers and cacti. Boulders lie at the cliff feet, and huts, fences, trucks and
tents stand around the strips and camps. Terrain near the camera is drawn at 20 m facets, and the
distance fades into a pale haze.

The game uses raw WebGL2 and the Web Audio API only. Every line was written for this game: no
engine, no library, no downloaded assets, no network requests.

## Run it

```
node serve.ts            # serves game/ on http://localhost:8080
```

Open the page in a desktop browser and press Enter. To hand the entry in, run
`MAKEFUN_OUTPUT_DIR=out node main.ts`. This copies `game/` and `screenshots/` and writes `dossier.json`
after checking that the screenshot set matches `shots.json`.

## Controls

| Key | Action |
| --- | --- |
| W / S (or arrows) | pitch down / up (keys ease in, a tap is a nudge) |
| A / D (or arrows) | roll left / right |
| Q / E | rudder (nose-wheel steering on the ground) |
| Shift / Ctrl (or X / Z, mouse wheel) | throttle up / down |
| F / V | flaps down / up (0, 1, 2) |
| G | gear up / down |
| B (hold) | wheel brakes |
| Space | release a crate, water load or mail bag |
| Mission board: W / S, A / D | choose the mission, choose the airframe |
| C | chase view / cockpit view |
| P or Esc | pause (R restarts, Esc goes to the board) |
| M | sound on / off |
| Mouse | hold the left button and move to fly with the mouse as a yoke; hold the right button to look around the cockpit |

## Missions

1. **Rim Survey** (ring course, golden hour): eight gates down the gorge, some between the walls and some at rim height.
2. **Supply Drop** (cargo drop, afternoon): three crates for Butte Camp. Release below 90 kt and above 130 ft, and lead the wind.
3. **Gorge Run** (low-level run, dusk): six gates southbound below the rim line, with a worn engine and half tanks.
4. **Long Ferry** (ferry and landing): take off from Vermilion Field on 52 L, fly 7 km to Saltpan Strip and land there. The landing is scored.
5. **Kettle Medevac** (short-field landing, dusk): a 560 m gravel strip on a mesa top, with a 45 % damaged engine and a crosswind.
6. **Dust Survey** (beacon survey, dust storm): overfly five beacons low, in any order, through heavy gusts and short visibility.
7. **Night Mail** (night landing): join a right-hand downwind in the dark and land on Vermilion between its edge lights.
8. **Dead Stick** (engine-out glide): the engine is dead 2,100 ft above the field. Hold best glide and make any strip.
9. **Crosswind Circuit** (pattern work, gusty morning): fly the crosswind, downwind and base gates at their heights, then land in a 17 kt crosswind.
10. **Brush Fire** (water bombing, golden hour): scoop water from the river and put out three fires on the north gorge terraces.
11. **Canyon Mail** (mail drops, dawn): throw mail bags onto four camps on the rim terraces, low and slow.
12. **Lead and Wing** (formation): hold the wing slot behind a Condor lead around a four-leg route for 150 s.

## Airframes

| Airframe | Role | Stall (clean / flaps) | Cruise | Fuel | Character |
| --- | --- | --- | --- | --- | --- |
| Heron U-7 | high-wing utility | 54 / 50 kt | 101 kt | 180 L | steady, retractable gear |
| Kestrel T-2 | low-wing trainer | 49 / 45 kt | 93 kt | 120 L | light, quick roll, fixed gear |
| Condor B-9 | light twin | 61 / 56 kt | 121 kt | 300 L | heavy, fast, slow roll, two engines |

## Feats

Twenty named feats, shown on the board and the debrief with progress bars. Examples: three greased
landings, a landing on the centre line, a clean gorge run, a bullseye drop, a dead-stick
landing, all three fires out, all mail delivered, 150 s on the wing, and type-rated on all three
airframes.

## What the flying asks of you

- **Flight model.** Thrust fades with airspeed. Lift follows the wing's lift curve to a stall at about
  15° angle of attack, which is lower with flaps. Drag grows with lift, flaps and gear. The plane
  holds trim hands-off, but a dive speeds it past trim and the nose comes back up, so the throttle
  controls climb and descent. Control authority grows with airspeed. Wind and gusts move the air
  the wing flies in.
- **Fuel.** Fuel burns with throttle. Below 18 % you get LOW FUEL. In the last litres the engine
  coughs, then stops, and the sortie becomes a glide.
- **Damage.** There are three systems: engine, airframe and gear. Pulling past 4.4 g bends the
  airframe, and past 6.5 g it fails. A worn engine run above 92 % throttle wears out. Hard
  landings and rough ground break the gear.
- **Landings.** These are judged at touchdown on sink rate, bank, pitch, surface and gear. A good
  one is graded on touchdown rate, centre line, touchdown zone and wings level, and a PAPI and the
  glideslope callouts guide the approach. A bad one is a crash with its cause in plain words
  (gear collapsed at 900 fpm, wingtip strike, belly landing, ditched in the river, flew into terrain)
  and advice for next time.

## Source layout

Everything is under `game/src/`, with one job per file:

- `flight/` (aircraft state, flight model, stall, fuel, damage, ground contact, landing score, crash report, autopilot)
- `missions/` (one file per mission plus the shared gate rules and the catalog)
- `session/` (the sortie loop, status callouts, saved progress)
- `world/` (heightmap, ground zones, strata colours, chunked terrain mesh, chunk culling, river, canyon path, airfields, runway mesh, PAPI, rings, drop zone, crates, beacons, spires, junipers, riverside trees, desert plants, boulders, strip props, prop scatter, buildings, atmospheres)
- `aircraft/` (fuselage, wings, tail, propeller, landing gear, livery, shadow, one model file per airframe, assembler)
- `render/` and `camera/` (GL setup, shaders, mesh builder, renderer, scene draws, chase and cockpit cameras)
- `hud/` (readouts, attitude indicator, heading tape, systems panel, mission panel, callouts, minimap, target marker, dial gauges, cockpit panel, layout)
- `screens/` (title, mission board, pause, debrief)
- `audio/` (context, engine, wind, warnings)
- `input/` (keyboard and mouse)
- `shots/` (screenshot scenes)

## Screenshots

`?shot=<name>&seed=<n>` stages a scene by playing the real rules forward a fixed number of steps
with the autopilot flying. That makes every frame reproducible. `node tools/shoot.mjs` retakes the
set listed in `shots.json` using headless Chromium driven over the DevTools protocol, with Node's
standard library only.

`tools/` also holds the headless checks:

- `flight-check.mjs` (stability, stall, dive recovery)
- `landing-check.mjs` (autopilot landings on every strip)
- `session-check.mjs` (a full ferry sortie and every mission in every airframe)
- `mission-check.mjs` (scripted pilots fly the six newer missions to the end in all three airframes)
- `terrain-probe.mjs` (height profiles used to place strips, fires and camps)
- `all-checks.mjs` (runs the landing, session and mission checks in one go)
- `play-crash.json` and `play-airframes.json` (scripted browser play-tests: take off, climb and crash, and switching airframes on the board)
- `play-basic.json` (a scripted keyboard play-test, run with `node tools/shoot.mjs --play tools/play-basic.json`)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
