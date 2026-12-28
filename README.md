# Open RoS Media Editor

A skill for Claude Code, and the film engine behind it, that makes game trailers from the real 3D maps: drone and FPV flights, running squads, car chases, solid 3D letters, hologram effects, cuts on the beat, and a soundtrack made from code. Every film comes out in 16:9 and 9:16.

One script describes a film. One command renders it.

```
node tools/film/render.mjs my-teaser all --to ./videos
```

## What is here

| Folder | What it holds |
|---|---|
| `.claude/skills/ros-film/` | The skill: steps, style guide, toolkit reference, starter film |
| `ros-map-viewer/tools/film/` | The engine (`page.js`), shared cameras and effects (`kit.js`), music and sounds (`score.py`, `soundkit.py`), the command (`render.mjs`) |
| `ros-map-viewer/tools/film/films/` | Two finished film scripts: `starter.js` (13 s) and `every-map.js` (59 s) |
| `sync.mjs` | Copies newer versions from the working folder into this repository |

## What is not here

**No game files, and no tool that unpacks them.** The maps, skins, guns and cars belong to their publisher. The engine reads them from a private `ros-map-viewer/data-film/` folder and from the map pack of the Open RoS website, which are not part of this repository. Without them the code can be read and reused, but it cannot render.

Videos made with it show the publisher's artwork. Check your rights before you post one.

## Install

Copy both folders into your `RoS` project folder, so that it looks like this:

```
RoS/
  .claude/skills/ros-film/
  ros-map-viewer/tools/film/       with your own data-film/ in ros-map-viewer/
  RoS_Admin/                       the website; its map renderer draws the world
```

You need Node 22 or newer, Python 3 with `numpy`, `ffmpeg`, Chrome or Edge, and a graphics card. The browser paths in `render.mjs` are for Windows.

## Use

Start Claude Code in the `RoS` folder and ask, for example:

- "Make a 15 second teaser of Winter Island with Santa and the deer"
- "Skin showcase for TikTok, five skins, one on each beat"
- "Change the last title of every-map to COMING SOON"

Or by hand, from `ros-map-viewer`:

```
cp ../.claude/skills/ros-film/assets/template.js tools/film/films/my-teaser.js
node tools/film/render.mjs my-teaser sheet      # small pictures of every shot
node tools/film/render.mjs my-teaser all        # frames, sound, videos, checks
```

Run `node tools/film/render.mjs` without arguments to see every command.

---

A fan-made community project. Not affiliated with or endorsed by NetEase.
