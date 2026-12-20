# Vermilion Shelf Air Survey: 3 regions (desert canyon, sea coast, grassland), 13 missions, 3 airframes, 21 feats, fuel and damage, scored landings, chase and cockpit views

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/aree0704/vermilion-shelf-air-survey/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/aree0704/vermilion-shelf-air-survey/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

You fly for the Shelf Survey Co. across three procedural regions, each with its own terrain,
colours, props and sky. Thirteen missions are spread over them, from dawn to moonlit night and
through a sea squall and a gusty sea breeze. You pick one of three airframes for each sortie, and
twenty-one named feats track what you have pulled off.

- **Vermilion Gorge** (desert canyon, 4 missions): stepped red mesas and buttes cut by a winding
  river gorge, with camps on the terraces.
- **Saltwind Coast** (sea coast, 5 missions): open sea with wave streaks, whitecaps and a surf line,
  a sandy beach and dunes, a green headland with a lighthouse, a harbour town with a pier, a
  breakwater, fishing boats and sailboats, and two airstrips by the shore.
- **Goldmeadow Plains** (grassland, 4 missions): rolling green and gold plains in a grid of crop
  fields with hedgerows, farmhouses, barns, silos and hay bales, oak copses, a slow river lined
  with poplars, a wind farm on the western ridge, and two grass strips.

In the canyon the world is painted in zones. The river is teal, with wave streaks and a foam line, and sand bars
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
| Space | drop a water load, life raft or mail bag; spray on / off when crop dusting |
| Mission board: W / S, A / D | choose the mission, choose the airframe |
| C | chase view / cockpit view |
| P or Esc | pause (R restarts, Esc goes to the board) |
| M | sound on / off |
| Mouse | hold the left button and move to fly with the mouse as a yoke; hold the right button to look around the cockpit |

## Missions

Vermilion Gorge (desert canyon):

1. **Rim Survey** (ring course, golden hour): eight gates down the gorge, some between the walls and some at rim height.
2. **Gorge Run** (low-level run, dusk): six gates southbound below the rim line, with a worn engine and half tanks.
3. **Kettle Medevac** (short-field landing, dusk): a 560 m gravel strip on a mesa top, with a 45 % damaged engine and a crosswind.
4. **Brush Fire** (water bombing, golden hour): scoop water from the river and put out three fires on the north gorge terraces.

Saltwind Coast (sea coast):

5. **Night Mail** (night landing): join a right-hand downwind over the dark sea and land on Port Aven between its edge lights.
6. **Crosswind Circuit** (pattern work, sea breeze): fly the crosswind, downwind and base gates at their heights, then land at Port Aven in a 17 kt crosswind off the sea.
7. **Sea Rescue** (search and raft drop, squall): find a drifting dinghy by its dye patch, confirm the survivors with a low slow pass, then drop two life rafts close upwind of it.
8. **Lighthouse Mail** (low mail drops, dawn): throw mail bags onto the dune cottages, the harbour quay, a headland farm and the lighthouse, low and slow.
9. **Lead and Wing** (formation, sea breeze): hold the wing slot behind a Condor lead around a four-leg route over the harbour and headland for 150 s.

Goldmeadow Plains (grassland):

10. **Crop Dusting** (low spray rows, summer noon): spray six marked field rows with SPACE, below 60 ft and inside the lane, before the hopper runs dry.
11. **Turbine Slalom** (low slalom, harvest evening): weave through nine gates on alternate sides of the wind-farm towers, below the rotor tips, without touching a blade.
12. **Dead Stick** (engine-out glide): the engine is dead 2,100 ft above the plains. Hold best glide and make Meadowbrook or any strip.
13. **Long Ferry** (ferry and landing): take off from Meadowbrook on short fuel, fly across the plains to Harrow Farm Strip and land there. The landing is scored.

## Airframes

| Airframe | Role | Stall (clean / flaps) | Cruise | Fuel | Character |
| --- | --- | --- | --- | --- | --- |
| Heron U-7 | high-wing utility | 54 / 50 kt | 101 kt | 180 L | steady, retractable gear |
| Kestrel T-2 | low-wing trainer | 49 / 45 kt | 93 kt | 120 L | light, quick roll, fixed gear |
| Condor B-9 | light twin | 61 / 56 kt | 121 kt | 300 L | heavy, fast, slow roll, two engines |

## Feats

Twenty-one named feats, shown on the board and the debrief with progress bars. Examples: three
greased landings, a landing on the centre line, a clean gorge run, a bullseye raft drop, a
dead-stick landing, all three fires out, every lighthouse mail stop, all six rows dusted, a clean
turbine slalom, 150 s on the wing, and type-rated on all three airframes.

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
  (gear collapsed at 900 fpm, wingtip strike, belly landing, ditched in the river or the sea, flew into terrain, hit a turbine blade)
  and advice for next time.

## On screen

- **Radio.** Each mission has a named speaker: June at the survey office, Chief Ramos of the fire
  crew, Coxswain Brann of the lifeboat, Maeve the lighthouse keeper, Nell in the Port Aven tower,
  Farmer Hollis, Tess at the wind farm and others. They call at the start, answer each piece of
  good news, warn of low fuel, clear you to land with a wind check on short final, and give the
  result. Each call is one line under the callout banner, clear of the instruments.
- **Airframes.** Each type carries its crew behind see-through glass, its registration on the
  right wing (VS-HRN, VS-KTR, VS-CDR), struts and braces, wheels, and self-lit navigation lights
  (red left, green right, white tail, red beacon).
- **Gates.** The next gate has a bright self-lit rim and a soft glow that breathes with it.
- **Sky.** Cirrus streaks, a mid deck, low cumulus and banks of cloud on the horizon.
- **Brush Fire.** Flame sheets in red, orange and yellow flicker against each other. Embers rise,
  a tall dark smoke column leans with the wind, and the scorched ground stays after the fire is out.

## Source layout

Everything is under `game/src/`, with one job per file:

- `flight/` (aircraft state, flight model, stall, fuel, damage, ground contact, landing score, crash report, autopilot)
- `missions/` (one file per mission plus the shared gate rules and the catalog)
- `session/` (the sortie loop, status callouts, radio script, feats, saved progress)
- `world/` (heightmap, ground zones, strata colours, chunked terrain mesh, chunk culling, river, canyon path, airfields, runway mesh, PAPI, rings, drop zone, crates, beacons, spires, junipers, riverside trees, desert plants, boulders, strip props, prop scatter, buildings, atmospheres; the regions, the coast's shape, sea, harbour buildings, plants and props; the grassland's shape, field colours, farm buildings, meadow trees, turbines and props; the brush fire, rescue boat and dusting markers)
- `aircraft/` (fuselage, wings, tail, propeller, landing gear, livery, shadow, crew, lettering and nav lights, one model file per airframe, assembler)
- `render/` and `camera/` (GL setup, shaders, mesh builder, renderer, scene draws, chase and cockpit cameras)
- `hud/` (readouts, attitude indicator, heading tape, systems panel, mission panel, callouts, minimap, target marker, radio line, dial gauges, cockpit panel, layout)
- `screens/` (title, mission board, pause, debrief)
- `audio/` (context, engine, wind, warnings)
- `input/` (keyboard and mouse)
- `shots/` (screenshot scenes)

## Screenshots

`?shot=<name>&seed=<n>` stages a scene by playing the real rules forward a fixed number of steps
with the autopilot flying. That makes every frame reproducible. `node tools/shoot.mjs` retakes the
set listed in `shots.json` using headless Chromium driven over the DevTools protocol, with Node's
standard library only.

The four frames handed in:

1. `1-rim-survey-vermilion-gorge-chase.jpg`: the Heron down the Vermilion Gorge in golden light,
   gate 3 glowing ahead, the survey office on the radio.
2. `2-crosswind-circuit-saltwind-coast-chase.jpg`: the Kestrel banking toward the base gate over
   Port Aven, with the sea, beach and harbour town below and the tower clearing it to land.
3. `3-harrow-final-cockpit.jpg`: cockpit view on short final to Harrow Farm Strip, panel lit.
4. `4-mission-board-three-regions.jpg`: the board with all 13 missions under their three regions.

`tools/` also holds the headless checks:

- `flight-check.mjs` (stability, stall, dive recovery)
- `landing-check.mjs` (autopilot landings on every strip)
- `session-check.mjs` (a full ferry sortie and every mission in every airframe)
- `mission-check.mjs` (scripted pilots fly the coast, grassland and water-bombing missions to the end in all three airframes)
- `field-probe.mjs` (finds level farm fields for the crop-dusting rows)
- `play-perf.json` (a scripted flight whose probe reports frame times, draw calls and instances)
- `terrain-probe.mjs` (height profiles used to place strips, fires and camps)
- `all-checks.mjs` (runs the landing, session and mission checks in one go)
- `play-crash.json` and `play-airframes.json` (scripted browser play-tests: take off, climb and crash, and switching airframes on the board)
- `play-basic.json` (a scripted keyboard play-test, run with `node tools/shoot.mjs --play tools/play-basic.json`)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
