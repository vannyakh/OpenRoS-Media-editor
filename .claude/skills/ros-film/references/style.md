# The style

A sci-fi drone trailer: fast, bright, always moving, cut on the beat. The camera is the main character; words are solid objects standing in the world.

## Rhythm
- 30 fps, 180 BPM: a beat is 10 frames, a bar is 40 (`BAR`). Every shot is a whole or half number of bars, so every cut lands on the music.
- Most shots 1-2.5 bars (1.3-3.3 s). Openings and endings 3-3.5. Fast part: a new picture every beat (skins, guns) or every 2 beats (fight).
- Contrast: after two or three fast shots give one wide, calm one. After the loudest part, rise and hold for the logo.

## Shape of a film
| Part | Share | What |
|---|---|---|
| Hook | 0-7 % | The whole map as a hologram that turns real, first 3D word within a second |
| Drop | 5 % | Dive, plane, or a fast fall to the ground |
| Places | 40-50 % | One idea for each place. Drone, people, car, drone: never the same kind twice in a row |
| Turn | 10 % | Something changes: winter, a monster, silence |
| Fast part | 15 % | Skins, guns, fight on the beat |
| Rise and logo | 12-15 % | Pull up until the whole map fits, then the logo and one line |

A teaser keeps hook, two places, fast part, logo.

## Camera (mix them, change with each shot)
- **FPV drone**: `drone(way, k, t)`; low, through gaps, `ramp` slow in the middle and fast at both ends ([1.6, 1, 0.8, 1.8]). fov about 1.15.
- **Orbit**: `orbit(at, radius, angle, height)`; big buildings, dancers. Move 0.8-1.3 radians in a shot and close in at the same time.
- **Run-along**: camera ahead of people, 50-75 units away, low (7-14 high), sliding from one side to the other.
- **Chase**: starts behind a car, ends in front of it, rolls a little.
- **Trackside**: still camera, narrow fov, cars rush past.
- Always `hand(cam, t, 1-3)` for a living camera: 0.6 for far, 3 for fights. Roll up to 0.1, more only in a drone bank.
- Ease with `smooth(k)`; linear moves look like a computer.
- `focus` = distance to the subject, `bokeh` 0.3-0.6 with people, 0 for landscapes.

## Cuts (`cut` says how the shot begins)
| Cut | Use for |
|---|---|
| `zoom` | Forward energy: drone to drone, into a place |
| `flash` | A hit: people, start of the fight |
| `spin` | Into a car or a banked flight |
| `glitch` | Sci-fi change: monsters, skins, logo |
| `wipe` | A scan, a lab, information |
| `leak` | Warm and soft: beach, party, sunset |
| `none` | First shot only |

Do not use the same one twice in a row. The engine adds a small push on each beat; `beat: false` for calm shots.

## 3D words
- 1-3 short words, capitals, one title in a shot. The word lands 6-10 frames after the cut and leaves before the next.
- `enter`: `slam` (hits, fights), `spin` (places, logo), `drop` (letters fall in turn), `swarm` (hologram).
- `style`: `chrome` places, `gold` prizes and beach, `white` with red sides for action, `ice` winter, `hot` fire, `holo` scans. `paint` changes one colour, for example a skin's own.
- Let people stand in front of the word: `front: false`, with `dist` further away than the person. It is what makes the letters feel real. In front of everything: `front: true` (default).
- `THE|BEACH`: `|` makes two lines upright, a space in wide.
- Sizes: `wide` 0.6-0.8 of the picture wide, 0.78-0.86 upright.

## Colour and light
- Each skin, gun or place has one glow colour, used for its rim, sparks, beam and letters.
- `lens: { warm, cold }` 0.25-0.9 sets the mood; night does not exist here, use `dark` and holograms.
- Every shot has something in the air: `dust` near people, `rush` lines at speed, snow in winter.
- Muzzle flash small (`shoot` is tuned). `flash` over 0.5 only on a cut.

## Sound
Each shot names a mood; `cues` place the effects on the picture's own frames. A sound belongs to everything that hits, lands or turns.
- Moods: `intro` pads and heartbeat, `build` toms and rising snare, `drive` drum and bass, `heavy` half speed for monsters, `winter` bells, `race` straight and driving, `sunny` major chords, `hits` one hit for each beat, `rest` pads only, `logo` big chord and bells.
- Keep one mood over neighbouring shots; change it with the place. Before `drive`, `heavy`, `race`, `hits` and `logo` the score adds a riser and a short silence by itself.
- Cues: `slam`, `spin`, `swarm`, `drop` (words, at the frame the word starts), `boom`, `scan`, `braam`, `freeze`, `change` (new skin), `gun`, `steps`; with a length: `fire`, `cars`, `wind`, as `[[frame, length]]`.
- Cuts get their whoosh by themselves.

## Upright (9:16)
Filmed on its own, never cropped. `tall` in a camera widens the view (1.3 people, 1.45 default, 1.6 landscapes). Words higher (`y` 0.35-0.45), so faces stay free. The map card stays clear of the platforms' buttons. Use `TALL ? a : b` for anything that needs another place.
