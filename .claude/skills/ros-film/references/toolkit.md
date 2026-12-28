# Toolkit

Everything here arrives in `build(c)`. Sources: `tools/film/page.js` (engine), `tools/film/kit.js` (helpers), `tools/film/films/every-map.js` (example of each).

Contents: Shots · Cameras · Cast · Effects · Words · Places · People, guns, cars · Map card · More cast

## Shots
```js
{ id: "harbor", bars: 2, map: 0, cut: "zoom", music: "drive", cues: { spin: [6], wind: [[0, 80]] },
  at: ({ f, k, t, frames, first }) => ({ cam, cast, sparks, text, fx, winter, empty }) }
```
`f` frame in the shot (with fractions for motion blur), `k` 0 to 1, `t` seconds in the film. `at` must depend only on these: no `Math.random`, use `hash(n)`. Also: `world: "race"` for the race track, `beat: false`, `water: true` real reflections (slow), `shutter` blur 0-1, `name` for the card, `full: true` fades the card as the camera leaves.
Return: `winter` 0-1 snow, `empty: [r, g, b]` no map, only a sky colour (the beach).

Units: a person is about 25 high. y is up, the sea is about -1022. Yaw 0 looks along +z, in radians.

## Cameras
`{ eye, yaw, pitch, roll, fov, near, tall }`. Use `near: 1`-`1.5` close to people.
- `lookAt(eye, target, { fov, roll, near, tall })`, `orbit(at, radius, yaw, height, rest)`
- `drone(way, k, t, { look, gaze, roll, fov })`: `look` a point, `gaze` a list 0-1 of how much to look at it
- `path(world, [[x, y, z], [x, height, z, "g"]], ramp)`: "g" is height over the ground. Wrap it: `const way = still(() => path(...))`, call `way()`
- `hand(cam, t, amount)`, `from(at, yaw, ahead, right, up)` a point relative to a person or car
- Ready flights: `harborWay winterWay powerWay stationWay trackWay`

## Cast
`{ model, clip, time, at, yaw, pitch, roll, scale }` and looks: `rim: [r,g,b]`, `glow`, `holo` 0-1 hologram, `reveal` 0-1 builds from the feet up, `unarmed: true` hides the gun, `frost: 0` no snow on it, `key` more light, `shadow: false` (needed in the air).
Give each person another `time` offset, or they move like one.

## Effects
Sparks, joined with `...`: `burst(at, frame, { n, seed, size, colour, life })` explosion or unveiling, `shoot(actor, f, seed)` flash and tracer of an actor with clip "fire", `dust(eye, t, n, colour, box, size, power, fall)`, `rush(cam, t, n, colour, len, power)` speed lines, `beams(at, frame, colour)`, `smoke(car, f, seed)`.
`fx`: `focus`, `bokeh`, `glow` (tone of scan and wave), `scan: { at, radius, holo, grid, sky, on }` hologram outside the radius turning real, `wave: { at, radius, on }` shockwave, `lens: { split, glitch, flash, punch, zoom, dark, cold, warm, leak, tilt, bars, sat, tone }`.

## Words
`title("DROP IN", cam, { dist, x, y, wide, tall, turn, style, enter, t: f - 8, left: 80 - f, front, stagger, sweep, paint })`. `t` frames since it came, `left` frames until it goes: write both, or it never moves. With `front: false` place it by `dist` behind the people.

## Places
`lane(name, ahead, right)` is a clear strip of ground with a `heading(name)`: `town` fields and fence, `harbor` containers, `factory` yard, `station` asphalt and tanks, `quarter` grass and wall. People run along it at `RUN` units a second: `lane("town", 60 + f / FPS * RUN)`.
`bridge(s, off)` the Red Bridge road, s 0-2300. `onTrack(s, off)` the race track (needs `world: "race"`). Both give `{ at, yaw }` for a car.
`MID` middle of the island. Whole map: eye at height 52000 over MID, pitch -1.5.
Points to look at: Power Plant [-8795, -290, 10830], Research Lab [5915, 980, -12666], Pyramid [-10093, 60, -20654], East Station [8835, -470, 7400], Harbor [-23925, -500, 4704], Red Bridge [-19936, -760, 2610], Start Island [11600, -650, -1900]. More drone ways: `ros-map-viewer/tools/trailer/shots.json`.
The beach: `empty: [0.33, 0.66, 0.95]`, cast `{ model: "beach", at: [0,0,0], shadow: false }`, people around z 150-172.
For a new place, make a sheet from above first, then go down.

## People, guns, cars
| Skin | Clips besides `run` and `dance` |
|---|---|
| samurai, trooper | aim, fire, dive |
| ghoul | fire, dive, fall |
| santa | dab, dive |
| skull | aim, fire |
| cyber | aim, fire, fall |
| guard | fire, fall |
| ranger | aim, dab |
| titan (big robot, no gun) | only walk and dance |

`NAMES` lists `[model, "TITLE", glow colour]` for the eight people. A clip that a skin does not have silently plays its first one, so check this table.
Guns alone: `gun_dragon gun_m4 gun_ice gun_m14 gun_jade gun_sniper`, clip `still`.
Cars, clip `roll`, time about `t * 5`: `racer blue neon tiger`. Others: `hover plane` (`still`), `moto` (`idle`), `rex tank` (`idle`, `xuanfu_move_front`), `deer` (`idle`, `drive_front`).

## Map card
`overlay: mapCard([["GHILLIE ISLAND", "island"], ["RACE TRACK", "race"], ["THE BEACH", null]], "YOUR LOADOUT")`. A shot with `map: 0` shows the first with a small live map; `map: null, name: "SKINS"` shows only a name; without `map` there is no card. A shot called `logo` never has one.

## More cast
`tools/film/actors.mjs` lists skins (`SKINS`), guns (`GUNS`) and cars by their names in the game; `data-film/names.txt` has every file name. Add a line, run `node tools/film/actors.mjs` (7 s), then look at a close-up of the new one from the front and the side. Guns are built along z and turned into the hand by `GRIP`. The game archives are read only. `actors.mjs` and the game data are private and not in the public GitHub copy (`OpenRoS-Media-editor`); after changing the skill or the engine, run `node sync.mjs` there, and push only when the user asks.
