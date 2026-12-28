// The film "Every map": what happens in each shot. A bar is 40 frames, a beat 10 (180 a minute). page.js draws it, sound.py scores it.
export function build(c) {
  const { TALL, FPS, floor, clamp, mix, smooth, out3, back, hash, lookAt, hand, drone, title, MID, add, from, orbit, still, burst, shoot, dust, rush, beams, lane, heading, harborWay, winterWay, powerWay, stationWay, TRACK, trackWay, onTrack, bridge, smoke, NAMES, RUN, CYAN, ICE, RED, side, mapCard } = c;
  const BAR = 40;

  const shots = [
    // ---- the whole map as a hologram, then real
    { id: "holo", bars: 3, map: null, beat: false, cut: "none", at: ({ f, k }) => {
      const a = 0.75 + f * 0.0062, cam = orbit(MID, mix(39000, 27000, smooth(k)), a, mix(15000, 21000, smooth(k)), { fov: 0.88, tall: 1.75 }), r = 33000 * smooth((f - 52) / 58), open = smooth((f - 60) / 40);
      return { cam, fx: { scan: { at: MID, radius: r, holo: 1, grid: 1280, sky: open, on: 1 }, lens: { dark: smooth(f / 14), flash: 0.5 * clamp(1 - Math.abs(f - 53) / 4), split: 0.012 * clamp(1 - f / 40), glitch: f < 9 ? 0.7 : 0 } },
        text: [title("EVERY|MAP", cam, { dist: 6000, t: f - 10, left: 54 - f, style: "holo", enter: "swarm", y: 0.05, wide: TALL ? 0.8 : 0.6 }), title("EVERY|SKIN", cam, { dist: 6000, t: f - 62, left: 117 - f, style: "chrome", enter: "spin", y: 0.05, wide: TALL ? 0.8 : 0.62 })] };
    } },
    // ---- out of the plane
    { id: "drop", bars: 2.5, map: 0, cut: "zoom", at: ({ f, k, t }) => {
      const yaw = 0.95, base = [-15500, 4300, -500], fly = from(base, yaw, f * 30), jump = (i) => { const u = Math.max(0, f - i * 0.7) / FPS; return from(from(base, yaw, 250 + f * 27), yaw, -i * 16 + 16, (i - 1.5) * 30 * (TALL ? 0.7 : 1), -60 - 330 * u - 40 * u * u + Math.sin(f * 0.11 + i * 2) * 5 - (i % 2) * 14); };
      const lead = jump(1), close = smooth((f - 10) / 26), eye = mix(from(fly, yaw, -1150, 420, 330), from(lead, yaw, mix(105, -62, smooth((f - 34) / 66)), mix(-40, 58, smooth((f - 30) / 60)), mix(44, 14, k)), close), look = mix(fly, add(mix(jump(1), jump(2), 0.5), [0, 3, 0]), smooth((f - 4) / 22));
      const cam = hand({ ...lookAt(eye, look, { fov: mix(0.85, 1.12, close), roll: Math.sin(k * 5) * 0.18, near: 3 }) }, t, 2);
      return { cam, cast: [{ model: "plane", at: fly, yaw, roll: Math.sin(f * 0.04) * 0.08, shadow: false }, ...["samurai", "trooper", "ghoul", "santa"].map((m, i) => ({ model: m, clip: "dive", time: t + i * 0.23, at: jump(i), yaw: yaw + 0.2 * Math.sin(f * 0.06 + i), shadow: false, unarmed: true, rim: [0.25, 0.5, 0.8] }))],
        sparks: close > 0.4 ? Array.from({ length: 46 }, (_, i) => { const p = [0, 2].map((q) => cam.eye[q] + (hash(i * 3 + q) - 0.5) * 320), y = cam.eye[1] - 160 + (hash(i + 7) * 320 + f * 26) % 320; return [[p[0], y, p[1]], [p[0], y + 34, p[1]], 0.28, [0.85, 0.95, 1], 0.55 * close]; }) : [],
        fx: { focus: 90, bokeh: 0.12 * close }, text: [title("DROP IN", cam, { dist: 220, t: f - 48, left: 97 - f, style: "white", enter: "slam", y: TALL ? 0.36 : -0.42, wide: TALL ? 0.82 : 0.5, front: false, x: TALL ? 0 : 0.18 })] };
    } },
    // ---- map 1
    { id: "harbor", bars: 2.5, map: 0, cut: "zoom", at: ({ f, k, t }) => { const cam = drone(harborWay(), k, t); return { cam, text: [title("GHILLIE|ISLAND", cam, { dist: 130, t: f - 6, left: 66 - f, style: "chrome", enter: "spin", wide: TALL ? 0.86 : 0.66, turn: mix(0.3, -0.3, k), y: 0.08 })], fx: { scan: { at: cam.eye.map((v) => v), radius: 60 + f * 130, on: 1 - smooth(f / 40), holo: 1 - smooth((f - 22) / 14), grid: 160, sky: 1 } } }; } },
    { id: "bridge", bars: 2, map: 0, cut: "spin", at: ({ f, k, t }) => {
      const s = f * 24.5 + 80, a = bridge(s, -20 + 14 * Math.sin(k * 5)), b = bridge(s - 95 + 60 * smooth(k * 1.4), 24), yaw = a.yaw, e = smooth(k), eye = from(a.at, yaw, mix(-150, 118, e), mix(-34, 34, smooth(k * 1.3)), mix(30, 13, e) + 48 * Math.sin(Math.PI * e)), cam = hand({ ...lookAt(eye, from(a.at, yaw, mix(60, -20, e), 4, 14), { fov: 1.08, near: 2, tall: 1.3 }), roll: mix(-0.1, 0.14, e) }, t, 3.2);
      return { cam, cast: [{ model: "racer", at: a.at, yaw: yaw + 0.08 * Math.cos(k * 5), time: t * 5 }, { model: "blue", at: add(b.at, [0, 1, 0]), yaw: yaw - 0.03, time: t * 5 }], sparks: [...smoke(a, f, 1), ...smoke(b, f, 8), ...rush(cam, t, 40)],
        fx: { focus: 130, bokeh: 0.22, lens: { zoom: 0.05 } }, text: [title("DRIVE", cam, { dist: 260, t: f - 18, left: 76 - f, style: "gold", enter: "slam", front: TALL, y: TALL ? 0.4 : 0.42, wide: TALL ? 0.7 : 0.4 })] };
    } },
    { id: "town", bars: 2, map: 0, cut: "flash", at: ({ f, k, t }) => {
      const yaw = heading("town"), s = 185 + (f / FPS) * RUN, mid = lane("town", s), eye = from(mid, yaw, mix(74, 52, k), mix(-34, 40, smooth(k)), mix(7, 14, k)), cam = hand(lookAt(eye, add(mid, [0, 14, 0]), { fov: 0.95, near: 1.2, roll: mix(0.07, -0.05, k) }), t, 2.2);
      return { cam, cast: [["samurai", 0, 0], ["cyber", -20, -17], ["skull", -17, 19], ["guard", -44, 4]].map(([m, d, r], i) => ({ model: m, clip: "run", time: t + i * 0.17, at: lane("town", s + d, r), yaw, rim: [0.3, 0.45, 0.6] })), sparks: dust(eye, t, 50, [1, 0.85, 0.6], 150, 0.3, 0.45), fx: { focus: 60, bokeh: 0.4 },
        text: [title("SQUAD UP", cam, { dist: 160, t: f - 8, left: 74 - f, style: "white", enter: "drop", front: false, y: TALL ? 0.42 : 0.3, wide: TALL ? 0.86 : 0.7 })] };
    } },
    { id: "power", bars: 1.5, map: 0, cut: "zoom", at: ({ f, k, t }) => ({ cam: drone(powerWay(), k, t, { roll: [0, 1.45, 1.5, 0.2, 0] }), fx: { lens: { warm: 0.3 } } }) },
    { id: "beasts", bars: 2, map: 0, cut: "glitch", at: ({ f, k, t }) => {
      const yaw = heading("factory"), s = 60 + f * 1.7, rex = lane("factory", s, 0), tank = lane("factory", s - 95, 52), step = f % 14, eye = from(rex, yaw, mix(120, 78, k), mix(52, -30, smooth(k)), mix(9, 20, k)), shake = Math.exp(-step / 3) * 0.018;
      const cam = lookAt(eye, add(rex, [0, 27, 0]), { fov: 1.02, near: 1.5, roll: shake * Math.sin(f * 3) }); cam.pitch += shake * Math.cos(f * 4);
      return { cam, cast: [{ model: "rex", clip: "xuanfu_move_front", time: t * 1.1, at: rex, yaw, glow: RED, rim: [0.6, 0.2, 0.12], scale: 1.25 }, { model: "tank", clip: "xuanfu_move_front", time: t, at: tank, yaw }], sparks: [...burst(from(rex, yaw, 90, -70, 6), f - 24, { n: 90, seed: 3, size: 1.3 }), ...burst(from(rex, yaw, -40, 95, 6), f - 48, { n: 90, seed: 5, size: 1.5 }), ...dust(eye, t, 50, [1, 0.6, 0.3], 160, 0.35, 0.8, -14)],
        fx: { glow: [1, 0.42, 0.12], wave: { at: f < 48 ? from(rex, yaw, 90, -70, 0) : from(rex, yaw, -40, 95, 0), radius: ((f < 48 ? f - 24 : f - 48) + 1) * 9, on: f < 24 ? 0 : Math.exp(-(f < 48 ? f - 24 : f - 48) / 7) }, focus: 90, bokeh: 0.25, lens: { warm: 0.5, flash: 0.3 * (Math.exp(-Math.abs(f - 24)) + Math.exp(-Math.abs(f - 48))) } },
        text: [title("GO LOUD", cam, { dist: 140, t: f - 25, left: 75 - f, style: "hot", enter: "slam", front: false, y: TALL ? 0.5 : 0.52, wide: TALL ? 0.8 : 0.6 })] };
    } },
    { id: "station", bars: 1, map: 0, cut: "zoom", at: ({ k, t }) => ({ cam: drone(stationWay(), k, t, { fov: 1.25 }) }) },
    { id: "lab", bars: 1.5, map: 0, cut: "wipe", at: ({ f, k, t }) => { const at = [5915, 980, -12666], cam = hand(orbit(at, mix(1500, 900, smooth(k)), 1.9 + k * 1.25, mix(-120, 420, smooth(k)), { fov: 1, roll: 0.1 * Math.sin(k * 3) }), t); return { cam, fx: { scan: { at, radius: f * 42, on: 1 - smooth((f - 34) / 16), holo: 0, grid: 160, sky: 1 } } }; } },
    // ---- map 2: winter falls over the pyramid
    { id: "winter", bars: 2.5, map: 1, cut: "zoom", at: ({ f, k, t }) => {
      const at = [-10093, 60, -20654], cold = smooth((f - 24) / 9), cam = hand(orbit(at, mix(2700, 1700, smooth(k)), 0.4 + k * 1.35, mix(260, 900, smooth(k)), { fov: 0.95, tall: 1.6 }), t, 0.6);
      return { cam, winter: cold, sparks: cold > 0 ? dust(cam.eye, t, 260, [0.9, 0.96, 1], 420, 0.9, 0.9 * cold, 60) : [], fx: { glow: ICE, wave: { at, radius: 40 + Math.max(0, f - 22) * 95, on: f < 22 ? 0 : 1.6 * Math.exp(-(f - 22) / 16) }, lens: { cold, flash: 0.75 * clamp(1 - Math.abs(f - 25) / 5) } },
        text: [title("WINTER|ISLAND", cam, { dist: 700, t: f - 27, left: 97 - f, style: "ice", enter: "drop", y: TALL ? 0.45 : 0.42, wide: TALL ? 0.8 : 0.62, turn: mix(-0.25, 0.25, k) })] };
    } },
    { id: "santa", bars: 2, map: 1, cut: "leak", at: ({ f, k, t }) => {
      const yaw = heading("harbor") + Math.PI, mid = lane("harbor", 190), cam = hand(orbit(add(mid, [0, 13, 0]), mix(68, 50, k), yaw + mix(-0.7, 0.75, smooth(k)), mix(-6, 3, k), { fov: 0.9, near: 1.2, tall: 1.35 }), t);
      return { cam, winter: 1, cast: [{ model: "santa", clip: "dance", time: t + 1, at: lane("harbor", 190), yaw, unarmed: true, rim: [0.6, 0.35, 0.3], frost: 0 }, { model: "deer", clip: "idle", time: t, at: lane("harbor", 202, 25), yaw: yaw + 0.5, frost: 0 }, { model: "deer", clip: "idle", time: t + 0.8, at: lane("harbor", 204, -27), yaw: yaw - 0.5, frost: 0 }],
        sparks: [...dust(cam.eye, t, 240, [0.95, 0.98, 1], 200, 0.42, 1.1, 24), ...Array.from({ length: 40 }, (_, i) => { const p = add(mid, [(hash(i) - 0.5) * 190, 24 + hash(i + 9) * 46, (hash(i + 4) - 0.5) * 190]); return [p, p, 1.2, [[1, 0.25, 0.2], [1, 0.75, 0.25], [0.3, 1, 0.5]][i % 3], 0.8 + 0.7 * Math.sin(t * 6 + i)]; })], fx: { focus: 58, bokeh: 0.5, lens: { cold: 0.5, warm: 0.25 } } };
    } },
    { id: "snowfly", bars: 1, map: 1, cut: "zoom", at: ({ k, t }) => { const cam = drone(winterWay(), k, t, { fov: 1.2 }); return { cam, winter: 1, sparks: rush(cam, t, 90, [0.95, 0.98, 1], 16, 0.8), fx: { lens: { cold: 0.9 } } }; } },
    // ---- map 3: the race track
    { id: "race", bars: 2.5, world: "race", map: 2, cut: "glitch", at: ({ f, k, t }) => {
      const at = [-430, -1000, -180], cam = hand(orbit(at, mix(2700, 1500, smooth(k)), 3.5 - k * 1.1, mix(1500, 560, smooth(k)), { fov: 0.95, tall: 1.6 }), t, 0.6), run = [0, 1, 2, 3].map((i) => onTrack(300 + f * 19 - i * 120, i % 2 ? 40 : -40));
      return { cam, cast: run.map((p, i) => ({ model: ["racer", "tiger", "neon", "blue"][i], at: p.at, yaw: p.yaw, time: t * 5 })), fx: { glow: [1, 0.5, 0.12], scan: { at, radius: f * 62, holo: 1, on: 1 - smooth((f - 44) / 14), grid: 160, sky: smooth(f / 30) } }, text: [title("RACE|TRACK", cam, { dist: 700, t: f - 14, left: 97 - f, style: "gold", enter: "swarm", y: TALL ? 0.34 : 0.3, wide: TALL ? 0.8 : 0.6, turn: mix(0.35, -0.2, k) })] };
    } },
    { id: "chase", bars: 2, world: "race", map: 2, cut: "spin", at: ({ f, k, t }) => {
      const s = 520 + f * 24, lead = onTrack(s, 12), b = onTrack(s - 62 + 34 * smooth(k), -44), d = onTrack(s + 118 - 40 * k, 52), low = onTrack(s - mix(118, 88, k), mix(24, -18, smooth(k))), cam = hand({ ...lookAt(add(low.at, [0, mix(24, 13, k), 0]), add(onTrack(s + 40, 8).at, [0, 12, 0]), { fov: 1.15, near: 1.6, tall: 1.3 }), roll: clamp(low.bend * 0.7, -0.35, 0.35) }, t, 3.5);
      return { cam, cast: [["racer", lead], ["tiger", b], ["neon", d]].map(([m, p]) => ({ model: m, at: p.at, yaw: p.yaw, roll: p.roll, time: t * 5 })), sparks: [...smoke(lead, f, 2, 24), ...smoke(b, f, 6), ...smoke(d, f, 9), ...rush(cam, t, 60, [1, 0.85, 0.6])], fx: { focus: 105, bokeh: 0.15, lens: { zoom: 0.07, warm: 0.3 } } };
    } },
    { id: "finish", bars: 1.5, world: "race", map: 2, cut: "flash", at: ({ f, k, t }) => {
      const s = trackWay().length - 1250, post = onTrack(s + 700, -70), run = [0, 1, 2, 3].map((i) => onTrack(s + f * 23 - i * 88, [16, -34, 46, -8][i])), eye = add(post.at, [0, 7, 0]), aim = onTrack(s + 40 + f * 22, 6).at, cam = hand(lookAt(eye, add(aim, [0, 12, 0]), { fov: mix(0.55, 1.05, smooth(k * 1.2)), near: 1.5, roll: mix(0.12, -0.12, k), tall: 1.35 }), t, 2.5);
      return { cam, cast: run.map((p, i) => ({ model: ["racer", "hover", "tiger", "neon"][i], at: p.at, yaw: p.yaw, time: t * 5 })), sparks: run.flatMap((p, i) => smoke(p, f, i * 7, 12)), fx: { focus: Math.hypot(...aim.map((v, i) => v - eye[i])), bokeh: 0.45, lens: { warm: 0.4 } }, text: [title("FULL SPEED", cam, { dist: 300, t: f - 6, left: 57 - f, style: "white", enter: "slam", front: true, y: TALL ? 0.42 : 0.44, wide: TALL ? 0.82 : 0.55 })] };
    } },
    // ---- map 4: the beach
    { id: "beach", bars: 2.5, map: 3, cut: "leak", at: ({ f, k, t }) => {
      const cam = hand({ ...lookAt([mix(-26, 26, smooth(k)), 14, mix(70, 92, k)], [mix(-6, 6, k), 17, 190], { fov: TALL ? 0.42 : 0.52, near: 1, tall: 1.6 }) }, t, 0.7);
      return { empty: [0.33, 0.66, 0.95], cam, cast: [{ model: "beach", at: [0, 0, 0], shadow: false, flat: true }, ...[["ranger", 0, 150], ["cyber", -23, 160], ["trooper", 23, 160], ["ghoul", -46, 172], ["santa", 46, 172]].map(([m, x, z], i) => ({ model: m, clip: "dance", time: t + i * 0.4, at: [TALL && Math.abs(x) > 30 ? x * 0.8 : x * (TALL ? 0.72 : 1), 0, z], yaw: Math.PI - x * 0.006, unarmed: true, rim: [0.7, 0.5, 0.3], key: 0.6 }))],
        fx: { lens: { warm: 0.5, dark: 0.84 } }, text: [title("THE|BEACH", cam, { dist: 260, t: f - 8, left: 97 - f, style: "gold", enter: "drop", front: false, y: TALL ? 0.6 : 0.6, wide: TALL ? 0.62 : 0.44 })], sparks: Array.from({ length: 60 }, (_, i) => { const y = 95 - ((hash(i) * 95 + f * 0.7) % 95), p = [(hash(i + 3) - 0.5) * 150 + Math.sin(t * 2 + i) * 3, y, 120 + hash(i + 8) * 70]; return [p, add(p, [0.6 * Math.sin(t * 5 + i), 0.9, 0]), 0.35, [[1, 0.3, 0.3], [1, 0.8, 0.2], [0.3, 0.8, 1], [0.6, 1, 0.4]][i % 4], 1.1]; }) };
    } },
    // ---- skins: one run, a new skin on every beat
    { id: "skins", bars: 2, map: null, name: "SKINS", cut: "glitch", at: ({ f, k, t }) => {
      const i = Math.min(7, Math.floor(f / 10)), u = f - i * 10, [m, name, glow] = NAMES[i], yaw = heading("station"), s = 60 + (f / FPS) * RUN, p = lane("station", s), a = mix(0.95, -0.75, k), cam = hand({ ...lookAt(from(p, yaw, Math.cos(a) * 50, Math.sin(a) * 50, 9), add(p, [0, 14, 0]), { fov: 0.86, near: 1, tall: 1.4 }) }, t, 1.2), show = smooth(u / 5);
      const old = i && u < 6 ? [{ model: NAMES[i - 1][0], clip: "run", time: t, at: p, yaw, holo: 1, glow, reveal: 1 - show, shadow: false }] : [];
      const facing = lookAt(cam.eye, add(p, [0, 14, 0]));
      return { cam, cast: [{ model: m, clip: "run", time: t, at: p, yaw, reveal: 0.05 + show, holo: 1 - smooth((u - 1) / 3), glow, rim: glow.map((v) => v * 0.5) }, ...old], sparks: [...burst(add(p, [0, 12, 0]), u, { n: 46, seed: i, size: 0.36, colour: glow, life: 12 }), ...beams(p, u, glow), ...rush(cam, t, 26, glow, 40, 0.4)], fx: { glow, wave: { at: p, radius: 4 + u * 13, on: 0.4 * Math.exp(-u / 3) }, focus: 50, bokeh: 0.55 },
        text: [{ ...title(name, { ...facing, fov: cam.fov, tall: 1.4 }, { dist: 86, t: u + 3, left: 99, style: "white", front: false, enter: "slam", stagger: 0.2, y: TALL ? 0.4 : 0.12, wide: TALL ? 0.8 : 0.76, tall: 0.5, sweep: u * 0.2 - 0.3 }), paint: { face: [0.86, 0.88, 0.9], side: glow.map((v) => v * 0.7), glow: glow.map((v) => v * 0.5) } }] };
    } },
    { id: "arms", bars: 1.5, map: null, name: "WEAPONS", cut: "zoom", at: ({ f, k, t }) => {
      const i = Math.min(5, Math.floor(f / 10)), u = f - i * 10, id = ["dragon", "ice", "sniper", "m14", "jade", "m4"][i], glow = [[1, 0.3, 0.1], ICE, [1, 0.5, 0.15], [1, 0.25, 0.2], [0.3, 1, 0.5], CYAN][i], at = [7026, 1500, -12510], len = c.models["gun_" + id].hi[2] - c.models["gun_" + id].lo[2], cam = lookAt([at[0], at[1] + 0.5, at[2] - 30], at, { fov: 0.5, near: 1, tall: 1.2, roll: 0.1 * Math.sin(f * 0.2) }), spin = Math.PI / 2 + (i % 2 ? -1 : 1) * mix(1.5, -0.25, out3(u / 9)), scale = 20 / len * (0.85 + 0.15 * back(u / 5)) * (TALL ? 0.62 : 1), mid = (c.models["gun_" + id].hi[2] + c.models["gun_" + id].lo[2]) / 2 * scale;
      return { cam, cast: [{ model: "gun_" + id, clip: "still", at: from(at, spin, -mid, 0, 0), yaw: spin, roll: 0, scale, shadow: false, holo: 1 - smooth(u / 4), glow, rim: glow.map((v) => v * 0.6), frost: 0, key: 0.8 }], sparks: [...burst(at, u, { n: 50, seed: i + 20, size: 0.24, colour: glow, life: 12 }), ...rush(cam, t, 30, glow, 40, 0.5)], fx: { glow, focus: 30, bokeh: 0.8, lens: { tone: glow.map((v) => 0.6 + v * 0.6) } }, text: [title("LOAD UP", cam, { dist: 60, t: f - 1, left: 57 - f, style: "white", front: false, enter: "slam", y: TALL ? 0.45 : 0.42, wide: TALL ? 0.8 : 0.62 })] };
    } },
    // ---- the fight: four quick close-ups
    { id: "fight", bars: 2, map: null, name: "FIGHT", cut: "flash", at: ({ f, k, t }) => {
      const i = Math.min(3, Math.floor(f / 20)), u = f - i * 20, [m, n, s, r, colour] = [["samurai", "town", 200, 0, [1, 0.5, 0.15]], ["cyber", "quarter", 200, 0, ICE], ["skull", "factory", 220, 0, RED], ["trooper", "harbor", 200, 0, CYAN]][i], yaw = heading(n), p = lane(n, s, r), a = { model: m, clip: "fire", time: t, at: p, yaw, rim: colour.map((v) => v * 0.6) }, sw = [0.5, -0.6, 0.35, -0.45][i], q = sw + (i % 2 ? 1 : -1) * mix(-0.12, 0.2, u / 20);
      const cam = hand({ ...lookAt(from(p, yaw, Math.cos(q) * mix(46, 34, out3(u / 20)), Math.sin(q) * mix(46, 34, out3(u / 20)), i % 2 ? 11 : 20), from(p, yaw, TALL ? 7 : 3, 0, 17), { fov: 0.8, near: 1, roll: (i % 2 ? 1 : -1) * 0.1, tall: 1.3 }) }, t, 3), boom = from(p, yaw, -110, i % 2 ? 50 : -60, 8);
      return { cam, winter: i === 3 ? 1 : 0, cast: [a, { ...a, model: ["ghoul", "guard", "samurai", "ghoul"][i], at: lane(n, s - 34, i % 2 ? 24 : -24), time: t + 0.05 }], sparks: [...shoot(a, f, 1), ...burst(boom, u - 4, { n: 110, seed: i + 40, size: 1.5, colour: [1, 0.5, 0.14] }), ...dust(cam.eye, t, 60, [1, 0.6, 0.3], 130, 0.28, 0.9, -12)], fx: { glow: [1, 0.5, 0.18], focus: 38, bokeh: 0.6, wave: { at: boom, radius: Math.max(1, u - 4) * 13, on: u < 4 ? 0 : 1.1 * Math.exp(-(u - 4) / 6) }, lens: { warm: 0.35, flash: 0.5 * clamp(1 - u / 3) + 0.3 * Math.exp(-Math.abs(u - 4)), split: 0.02 * clamp(1 - u / 5) } },
        text: [title(["FIGHT", "LOOT", "BUILD YOUR LEGEND", "SURVIVE"][i === 2 ? 0 : i].replace("LOOT", "AIM"), cam, { dist: 95, t: i === 2 ? 0 : u - 1, left: 21 - u, style: "white", front: false, enter: "slam", stagger: 0.25, wide: TALL ? 0.78 : 0.82, y: TALL ? 0.35 : 0.1, tall: 0.5 }), title("MOVE", cam, { dist: 95, t: i === 2 ? u - 1 : 0, left: 21 - u, style: "white", front: false, enter: "slam", stagger: 0.25, wide: TALL ? 0.78 : 0.7, y: TALL ? 0.35 : 0.1, tall: 0.5 })] };
    } },
    // ---- the squad, then up until the whole map fits
    { id: "rise", bars: 3.5, map: 0, full: true, beat: false, cut: "flash", at: ({ f, k, t }) => {
      const yaw = heading("town"), mid = lane("town", 290), go = smooth((f - 34) / 100), h = 20 * Math.pow(52000 / 20, Math.pow(clamp((f - 30) / 104), 0.9)), up = f > 30, turn = yaw + 0.25 - f * 0.004;
      const near = lookAt(from(mid, yaw, mix(66, 52, f / 34), mix(-12, 6, f / 34), 9), add(mid, [0, 15, 0]), { fov: 0.95, near: 1.2 }), e = smooth((f - 26) / 22), over = [mix(mid[0], MID[0], go ** 2), mid[1] + h, mix(mid[2], MID[2], go ** 2)], eye = up ? mix(add(near.eye, [0, h - 20, 0]), over, smooth((f - 34) / 60)) : near.eye;
      const cam = { eye, yaw: mix(near.yaw, near.yaw + 1.9, smooth((f - 26) / 114)), pitch: mix(near.pitch, -1.5, e), roll: 0, fov: mix(0.95, TALL ? 0.92 : 0.98, e), tall: 1.62 };
      return { cam, cast: f < 80 ? [["samurai", 0, 0], ["cyber", -13, -21], ["skull", -13, 21], ["guard", -28, -42], ["ghoul", -28, 42], ["ranger", -40, 0], ["trooper", -44, -24], ["santa", -44, 24]].map(([m, d, r], i) => ({ model: m, clip: "dance", time: t + i * 0.3, at: lane("town", 290 + d, r * (TALL ? 0.6 : 1)), yaw, unarmed: true, rim: [0.35, 0.5, 0.7] })) : [], sparks: f < 60 ? dust(cam.eye, t, 50, [1, 0.8, 0.5], 150, 0.3, 0.6) : [], fx: { focus: 60, bokeh: 0.3 * (1 - e), lens: { zoom: 0.12 * smooth((f - 34) / 12) * (1 - smooth((f - 80) / 30)) } } };
    } },
    { id: "logo", bars: 3, map: null, beat: false, cut: "glitch", at: ({ f, k, t }) => {
      const back2 = smooth(f / 26), cam = { eye: [MID[0], 51800, MID[2]], yaw: heading("town") + Math.PI + 1.9 + f * 0.0016, pitch: -1.5, roll: 0, fov: TALL ? 0.92 : 0.98, tall: 1.62 };
      return { cam, fx: { scan: { at: MID, radius: 34000 * (1 - back2) + 1, holo: 1, grid: 1280, sky: 1 - back2, on: 1 }, lens: { dark: 1 - smooth((f - 106) / 13) } }, text: [title("OPEN RoS", cam, { dist: 9000, t: f - 16, left: 999, style: "chrome", enter: "spin", y: TALL ? 0.1 : 0.12, wide: TALL ? 0.86 : 0.7, turn: 0.22 * Math.cos(f * 0.03), sweep: ((f - 34) % 62) * 0.06 - 0.6 }), title("PLAY EVERY MAP", cam, { dist: 9000, t: f - 40, left: 999, style: "gold", enter: "slam", y: TALL ? -0.12 : -0.36, wide: TALL ? 0.7 : 0.42, stagger: 0.5 })], sparks: [] };
    } },
  ];

  return { bar: BAR, shots, overlay: mapCard([["GHILLIE ISLAND", "island"], ["WINTER ISLAND", "island"], ["RACE TRACK", "race"], ["THE BEACH", null]]), cues: (list) => { // for the sound
    const of = (id) => list.find((s) => s.id === id).first, at = (id, ...f) => f.map((v) => of(id) + v);
    return { slam: [...at("drop", 49), ...at("bridge", 19), ...at("town", 9), ...at("beasts", 26), ...at("finish", 7), ...at("arms", 2), ...at("fight", 1, 21, 41, 61), ...at("logo", 41)], spin: [...at("holo", 62), ...at("harbor", 6), ...at("logo", 16)], swarm: [...at("holo", 10), ...at("race", 14)], drop: [...at("winter", 27), ...at("beach", 8)], boom: [...at("beasts", 24, 48), ...at("fight", 4, 24, 44, 64)], scan: [...at("holo", 53), ...at("harbor", 1), ...at("lab", 1), ...at("race", 1)], freeze: at("winter", 24), change: Array.from({ length: 8 }, (_, i) => of("skins") + i * 10), gun: Array.from({ length: 6 }, (_, i) => of("arms") + i * 10), fire: at("fight", 0), steps: Array.from({ length: 6 }, (_, i) => of("beasts") + i * 14), cars: [["bridge", 80], ["chase", 80], ["finish", 60]].map(([id, n]) => [of(id), n]), wind: [["drop", 100], ["harbor", 100], ["power", 60], ["station", 40], ["snowfly", 40]].map(([id, n]) => [of(id), n]), rise: at("rise", 34), logo: at("logo", 16) };
  } };
}
