// Copies the skill and the film code from the working RoS folder (one level up) into this repository: node sync.mjs
// Only the files listed here are taken. Game data, archive readers, frames and videos stay private and are never copied.
import fs from "node:fs";
import path from "node:path";

const here = import.meta.dirname, from = path.resolve(process.argv[2] ?? path.join(here, ".."));
const SKILL = ".claude/skills/ros-film", FILM = "ros-map-viewer/tools/film";
const FILES = [
  ...["SKILL.md", "references/style.md", "references/toolkit.md", "assets/template.js"].map((f) => `${SKILL}/${f}`),
  ...["render.mjs", "server.mjs", "page.js", "kit.js", "score.py", "sound.py", "soundkit.py", "films/every-map.js", "films/starter.js"].map((f) => `${FILM}/${f}`),
];
for (const f of FILES) {
  const text = fs.readFileSync(path.join(from, f), "utf8");
  if (text.includes("\0")) throw new Error(`${f} is not a text file`);
  fs.mkdirSync(path.dirname(path.join(here, f)), { recursive: true });
  fs.writeFileSync(path.join(here, f), text);
}
console.log(`${FILES.length} files copied from ${path.basename(from)}`);
