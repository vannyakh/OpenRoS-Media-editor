---
name: ros-film
description: Makes cinematic Rules of Survival / Open RoS videos in the house style, from the real game maps - drone and FPV flights, skins, guns and cars, 3D letters, sci-fi hologram effects, fast beat cuts, whoosh/impact sound and music - exported as 16:9 and 9:16 MP4. Use it whenever the user asks for a trailer, teaser, promo, TVC, reel, short, TikTok, "render video", "footage", "map review video", "skin showcase", "scent"/scene video, or wants to change, recut, fix or re-export an existing RoS film, its titles, sound, transitions or effects, even if they do not say "skill" or "trailer".
---

# RoS film

A film is **one script file**: a list of shots. Everything else (map renderer, skins, 3D letters, light effects, lens, cuts, soundtrack, export) already exists in `ros-map-viewer/tools/film/`. Do not write a new engine and do not drive a browser by hand: one command does it.

All paths below start at the project root, the `RoS` folder.

## Two rules that come first

1. **The films hold the publisher's artwork.** Frames and videos stay on this computer: never commit, upload, or serve them through the tunnel. Posting them is the user's decision; tell them once that a platform may remove them.
2. **Look before you say it is done.** The first version of "Every map" went to the user with every gun turned 90 degrees, because only small sheets had been looked at. Look at hands, guns, wheels and words at full size.

## Steps

```
cd ros-map-viewer
cp ../.claude/skills/ros-film/assets/template.js tools/film/films/<name>.js     # then write the shots
node tools/film/render.mjs <name> shots                                         # frame numbers, 7 s
node tools/film/render.mjs <name> sheet                                         # small pictures of every shot, about 15 s a format
node tools/film/render.mjs <name> all --to <folder>                             # film, sound, videos, checks
```

1. **Plan.** Turn the request into a shot list before writing: what each shot shows, bars, cut, mood, words. Default to 15-20 s for a teaser and 45-60 s for a full trailer. Choose sensibly and go; ask only when the subject itself is unclear.
2. **Write** `tools/film/films/<name>.js` from the template. Read `references/style.md` for the look and the numbers behind it, and `references/toolkit.md` for every helper, place, skin and car. `films/every-map.js` is the full reference film: copy shots from it.
3. **Sheet, fix, repeat.** `sheet` is cheap, so use it many times; `--at fight:0.5,1431` picks exact moments, `--shots a,b` only some shots. Check both formats, because upright pictures crop differently.
4. **Close-ups.** Before filming, open the frames with people, guns or words at full size and go through the checklist below.
5. **Film.** Between 0.3 and 0.8 s a frame, by how busy the graphics card is: a 15 s film takes 2-6 minutes a format, 60 s takes 8-24. Run it in the background when it is over 2 minutes. `--draft` is quick, without motion blur, for judging movement and timing.
6. **Fix parts, not everything.** After a change, `film --shots fight` redraws only that shot, plus 12 frames around it for the cuts. Then run `sound`, `cut` and `check` again. If shots changed length, film it all again: every later frame has moved.
7. **Report** with links to the videos, what is in them, what was left out, and that you cannot hear the sound: only its loudness was measured, so the user should listen once.

`check` must say "good" for each video: size, frame count, clean playback, loudness near -14 LUFS, peaks under -1 dB.

## Checklist for the close-ups

- Guns: both hands on them, barrel forward, flash at the muzzle and small. A flash that fills the picture strobes and hides the character.
- People: feet on the ground, facing the way they run, not inside a wall or fence.
- Words: every letter inside the frame in **both** formats once it has landed, nothing important covering it, spelled right.
- Upright format: subject whole, map card clear of it, barrel not cut off.
- Cameras: not under the ground, not through a building, horizon tilted on purpose only.
- Flashes: no more than three full-screen flashes in any second (it can trigger seizures).
- Claims in the titles match what is shown ("EVERY SKIN" with eight skins is not true; "8 SKINS" is).

## When something is wrong

| What you see | Why, and what to do |
|---|---|
| "Port 18192 is in use" | Another film is running. Wait: two at once share one graphics card. |
| "Graphics card" error | The hidden browser got no GPU. Close heavy 3D programs, try again. |
| Part of an effect never shows | A position is probably NaN. Print it with a small test before trusting it. |
| Word sinks into the ground | `front: true`, or a smaller `dist`. |
| Word cut off upright | Lower `wide` for TALL (0.78 is safe with a rolled camera), or split lines with `\|`. |
| Very slow filming | Something else uses the graphics card. Normal is 0.3 to 0.8 s a frame. |
| New skin or gun wanted | `references/toolkit.md`, "More cast". |
