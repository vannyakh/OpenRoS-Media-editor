// One command for a film: node tools/film/render.mjs <film> <command> [options]. Run it without arguments for help.
// It starts the file server and a hidden browser, and closes both. Films hold the publisher's artwork: keep them on this computer.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const HELP = `node tools/film/render.mjs <film> <command> [options]      film: a file in tools/film/films, without .js

  shots                     list the shots with their frames and seconds
  sheet                     one picture with small frames to look at (three for each shot)
  film                      draw the frames
  sound                     write sound.wav from the cues (after sheet or film)
  cut                       join frames and sound into the videos and covers
  check                     test the finished videos
  all                       film, sound, cut, check

  --tall | --wide           one format only (default: both)
  --shots a,b               only these shots, with 12 frames around them for the cuts
  --at 1431,fight:0.5       sheet: these frames, or places inside a shot
  --draft                   film: fast, without motion blur
  --cover 1522              cut: frame for the cover (default: the middle of the last shot)
  --to <folder>             cut: where the videos go (default: out/<film>)
`;
const here = import.meta.dirname, [film, command, ...rest] = process.argv.slice(2), opt = {};
for (let i = 0; i < rest.length; i++) { const k = rest[i].replace(/^--/, ""); opt[k] = ["shots", "at", "cover", "to"].includes(k) ? rest[++i] : true; }
const COMMANDS = ["shots", "sheet", "film", "sound", "cut", "check", "all"];
if (!COMMANDS.includes(command) || !/^[\w-]+$/.test(film)) { console.log(HELP); process.exit(film ? 1 : 0); }
if (!fs.existsSync(path.join(here, "films", film + ".js"))) stop(`No film tools/film/films/${film}.js`);
const work = path.resolve(here, "../../out", film), to = path.resolve(opt.to ?? work), formats = opt.tall ? ["tall"] : opt.wide ? ["wide"] : ["wide", "tall"], NAME = { wide: "16x9", tall: "9x16" };
fs.mkdirSync(work, { recursive: true }); fs.mkdirSync(to, { recursive: true });
function stop(text) { console.error(text); process.exit(1); }
const run = (name, args, quiet) => { const r = spawnSync(name, args, { encoding: "utf8", stdio: quiet ? "pipe" : "inherit", maxBuffer: 1 << 28 }); if (r.error) stop(`${name}: ${r.error.message}`); if (r.status) stop(`${name} failed\n${r.stderr ?? ""}`); return (r.stdout ?? "") + (r.stderr ?? ""); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- the page, in a browser of its own ----------
async function withPages(work_) {
  const answers = async (site) => (await fetch(site + "/src/big-map/world.js").catch(() => null))?.ok, tasks = [];
  const end = () => { for (const t of tasks.splice(0)) t.kill(); };
  process.on("exit", end); for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(1));
  let SITE = "http://127.0.0.1:18173"; // the website lends its map renderer; without it a private copy runs until the film is done
  if (!(await answers(SITE))) {
    SITE = "http://127.0.0.1:18193"; const web = path.resolve(here, "../../../RoS_Admin/apps/web");
    tasks.push(spawn(process.execPath, [path.join(path.dirname(createRequire(path.join(web, "package.json")).resolve("vite/package.json")), "bin/vite.js"), "--host", "127.0.0.1", "--port", "18193", "--strictPort"], { cwd: web, stdio: "ignore" }));
    for (let i = 0; i < 100 && !(await answers(SITE)); i++) await wait(300);
    if (!(await answers(SITE))) stop("The website in RoS_Admin/apps/web did not start. Try pnpm install there.");
  }
  if (await fetch("http://127.0.0.1:18192/").catch(() => null)) stop("Port 18192 is in use: another film is being made. Wait for it, two at once are slow.");
  const exe = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(fs.existsSync);
  if (!exe) stop("Chrome or Edge is needed.");
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ros-film-")), server = spawn(process.execPath, [path.join(here, "server.mjs"), work], { stdio: "ignore" });
  const browser = spawn(exe, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu", "--disable-background-timer-throttling", "about:blank"], { stdio: "ignore" });
  tasks.push(server, browser);
  try {
    const note = path.join(profile, "DevToolsActivePort"); let port;
    for (let i = 0; i < 100 && !port; i++) { await wait(200); if (fs.existsSync(note)) port = fs.readFileSync(note, "utf8").split("\n")[0]; }
    if (!port) throw new Error("The browser did not start.");
    for (const format of formats) { // a new tab for each format: an old engine copy fills the graphics memory
      const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(SITE + "/favicon.png")}`, { method: "PUT" })).json(), ws = new WebSocket(tab.webSocketDebuggerUrl), open = new Map(); let id = 0;
      await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error("No connection to the browser")); });
      ws.onmessage = (m) => { const d = JSON.parse(m.data), o = open.get(d.id); if (o) { open.delete(d.id); o(d); } };
      const js = async (code) => { const d = await new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true } })); }); if (d.error || d.result.exceptionDetails) throw new Error(d.error?.message ?? d.result.exceptionDetails.exception?.description ?? "Page error"); return d.result.result.value; };
      for (let i = 0; i < 50 && (await js("return location.origin")) !== SITE; i++) await wait(200);
      const card = await js(`const g=new OffscreenCanvas(1,1).getContext("webgl2"), x=g&&g.getExtension("WEBGL_debug_renderer_info"); return g?g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER):"none"`);
      if (/swiftshader|none|basic render/i.test(card)) throw new Error(`No graphics card in the hidden browser (${card}).`);
      await js(`window.m = await import("http://127.0.0.1:18192/page.js?${format}&film=${film}")`);
      const list = await js("return m.shots.map(({ id, first, frames, music }) => ({ id, first, frames, music }))");
      await work_({ format, js, list, total: list.at(-1).first + list.at(-1).frames });
      ws.close(); await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`);
    }
  } finally { end(); await wait(800); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 }); }
}
const ranges = (list, total) => { // chosen shots with a margin, joined where they touch
  if (!opt.shots) return [[0, total]];
  const out = [];
  for (const id of opt.shots.split(",")) { const s = list.find((q) => q.id === id) ?? stop(`No shot "${id}". Shots: ${list.map((q) => q.id).join(", ")}`), a = Math.max(0, s.first - 12), b = Math.min(total, s.first + s.frames + 12); out.push([a, b]); }
  out.sort((a, b) => a[0] - b[0]); return out.reduce((l, r) => { const e = l.at(-1); if (e && r[0] <= e[1]) e[1] = Math.max(e[1], r[1]); else l.push(r); return l; }, []);
};

const steps = {
  async shots() { formats.length = 1; await withPages(async ({ list, total }) => { for (const s of list) console.log(`${s.id.padEnd(12)} frames ${String(s.first).padStart(5)}-${String(s.first + s.frames - 1).padEnd(5)} ${(s.first / 30).toFixed(1).padStart(6)} s  ${(s.frames / 30).toFixed(1)} s long  ${s.music ?? ""}`); console.log(`${total} frames, ${(total / 30).toFixed(1)} s`); }); },
  async sheet() {
    await withPages(async ({ format, js, list, total }) => {
      const pick = opt.at ? opt.at.split(",").map((x) => { const [a, b] = x.split(":"); return b === undefined ? +a : [a, +b]; }) : list.filter((s) => !opt.shots || opt.shots.split(",").includes(s.id)).flatMap((s) => [0.2, 0.5, 0.85].map((k) => [s.id, k]));
      const cols = format === "tall" ? 6 : pick.length > 12 ? 6 : 3, scale = format === "tall" ? 0.38 : cols === 3 ? 0.4 : 0.25, said = await js(`return m.sheetOf(${JSON.stringify(pick)}, { cols: ${cols}, scale: ${scale}, name: "sheet-${format}" })`);
      if (said !== "ok") throw new Error([said].flat().join("\n"));
      await js("await m.saveCues()"); console.log(path.join(work, `sheet-${format}.jpg`), `(${total} frames in the film)`);
    });
  },
  async film() {
    await withPages(async ({ format, js, list, total }) => {
      const parts = ranges(list, total), n = parts.reduce((s, [a, b]) => s + b - a, 0), start = Date.now(); let before = 0, said = Date.now();
      console.log(`${format}: ${n} frames`);
      for (const [from, end] of parts) {
        await js(`m.state.done = ${from}; m.film({ from: ${from}, to: ${end}, steps: ${opt.draft ? 1 : 6} });`);
        for (;;) {
          await wait(1000); const s = await js("return { done: m.state.done, error: m.state.error }");
          if (s.error) throw new Error(s.error); if (s.done === "all") break;
          if (Date.now() - said > 30000) { said = Date.now(); const did = before + s.done - from, each = (Date.now() - start) / Math.max(1, did); console.log(`${format}: ${did} of ${n}, about ${Math.ceil(each * (n - did) / 60000)} min left`); }
        }
        before += end - from;
      }
      console.log(`${format}: done in ${Math.round((Date.now() - start) / 1000)} s`);
    });
  },
  async sound() {
    if (!fs.existsSync(path.join(work, "cues.json"))) stop("Run sheet or film first: they write cues.json.");
    run("python", [path.join(here, film === "every-map" ? "sound.py" : "score.py"), work]);
  },
  async cut() {
    const { shots, total } = JSON.parse(fs.readFileSync(path.join(work, "cues.json"), "utf8")), last = shots.at(-1), cover = String(opt.cover ?? last.first + Math.floor(last.frames / 2)).padStart(5, "0");
    if (!fs.existsSync(path.join(work, "sound.wav"))) stop("Run sound first.");
    for (const f of formats) { const lost = Array.from({ length: total }, (_, i) => `${f}${String(i).padStart(5, "0")}.jpg`).filter((n) => !fs.existsSync(path.join(work, n))); if (lost.length) stop(`${lost.length} frames are missing for ${f}, the first is ${lost[0]}. Run film.`); }
    await Promise.all(formats.map((f) => new Promise((ok) => {
      const out = path.join(to, `RoS-${film}-${NAME[f]}.mp4`);
      spawn("ffmpeg", ["-v", "error", "-y", "-framerate", "30", "-i", path.join(work, f + "%05d.jpg"), "-i", path.join(work, "sound.wav"), "-frames:v", String(total), "-af", "treble=g=2:f=5000,volume=-1.5dB,alimiter=limit=0.87:level=disabled", "-ar", "48000", "-c:a", "aac", "-b:a", "256k",
        "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-threads", "6", "-crf", "18", "-maxrate", "20M", "-bufsize", "40M", "-movflags", "+faststart", "-t", String(total / 30), out], { stdio: "inherit" })
        .on("exit", (code) => { if (code) stop("ffmpeg failed for " + f); run("ffmpeg", ["-v", "error", "-y", "-i", path.join(work, f + cover + ".jpg"), "-q:v", "3", out.replace(".mp4", "-cover.jpg")]); console.log(out); ok(); });
    })));
  },
  async check() {
    const { total } = JSON.parse(fs.readFileSync(path.join(work, "cues.json"), "utf8")); let bad = 0;
    for (const f of formats) {
      const file = path.join(to, `RoS-${film}-${NAME[f]}.mp4`), info = JSON.parse(run("ffprobe", ["-v", "error", "-count_packets", "-show_streams", "-of", "json", file], true)).streams, v = info.find((s) => s.codec_type === "video"), a = info.find((s) => s.codec_type === "audio");
      const errors = run("ffmpeg", ["-v", "error", "-i", file, "-f", "null", "-"], true).trim(), loud = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], true), lufs = +loud.match(/I:\s+(-?[\d.]+) LUFS/)[1], peak = +loud.match(/Peak:\s+(-?[\d.]+) dBFS/)[1], [w, h] = f === "wide" ? [1920, 1080] : [1080, 1920];
      const wrong = [v.width !== w || v.height !== h ? `size ${v.width}x${v.height}` : "", +v.nb_read_packets !== total ? `${v.nb_read_packets} frames, not ${total}` : "", !a ? "no sound" : "", errors ? "does not play: " + errors.slice(0, 200) : "", lufs < -17 || lufs > -11 ? `loudness ${lufs}, aim for -14` : "", peak > -1 ? `sound peak ${peak} dB is too high` : ""].filter(Boolean);
      bad += wrong.length; console.log(`${NAME[f]}: ${v.width}x${v.height}, ${(total / 30).toFixed(1)} s, ${(fs.statSync(file).size / 1e6).toFixed(0)} MB, ${lufs} LUFS, peak ${peak} dB: ${wrong.length ? "WRONG: " + wrong.join("; ") : "good"}`);
    }
    if (bad) process.exitCode = 1;
  },
  async all() { await steps.film(); await steps.sound(); await steps.cut(); await steps.check(); },
};
try { await steps[command](); } catch (e) { stop(String(e.message ?? e)); }
