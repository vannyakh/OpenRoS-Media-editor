// Gives the film page its files and saves the frames; render.mjs starts it. Everything here holds the publisher's artwork: keep it on this computer.
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const here = import.meta.dirname, out = resolve(process.argv[2]), data = resolve(here, "../../data-film");
const earcut = resolve(here, "../../../RoS_Admin/node_modules/.pnpm/three@0.187.0/node_modules/three/src/extras/lib/earcut.js");
const site = /^http:\/\/(127\.0\.0\.1|localhost):(18173|18193)$/;
await mkdir(out, { recursive: true });

createServer(async (req, res) => {
  const origin = req.headers.origin ?? "";
  if (!site.test(origin)) return res.writeHead(403).end();
  res.setHeader("access-control-allow-origin", origin);
  const name = decodeURIComponent(new URL(req.url, "http://local").pathname.slice(1));
  if (req.method === "GET") {
    const from = name === "earcut.js" ? earcut : /^(page|kit|films\/[\w-]+)\.js$/.test(name) ? resolve(here, name) : /^(race|cast)\/([\w-]+\/)*[\w-]+\.(png|bin|json)$/.test(name) ? resolve(data, name) : null;
    try {
      const body = await readFile(from);
      res.writeHead(200, { "content-type": name.endsWith("js") ? "text/javascript" : name.endsWith("json") ? "application/json" : name.endsWith("png") ? "image/png" : "application/octet-stream", "cache-control": "no-store" });
      return res.end(body);
    } catch { return res.writeHead(404).end(); }
  }
  if (req.method !== "POST" || !/^[a-z-]+\d*\.(jpg|json)$/.test(name)) return res.writeHead(404).end();
  const parts = [];
  for await (const part of req) parts.push(part);
  await writeFile(resolve(out, name), Buffer.concat(parts));
  res.end();
}).listen(18192, "127.0.0.1", () => console.log("Ready on http://127.0.0.1:18192"));
