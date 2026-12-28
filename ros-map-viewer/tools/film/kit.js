// Everything films share: cameras on people and cars, light effects, places on the maps, and the map card. A film gets it all in build(c).
export function kit(c) {
  const { W, H, TALL, FPS, worlds, land, floor, clamp, smooth, out3, hash, axes, lookAt, path, width, muzzle, SEA, g } = c;
  const MID = [-6900, -200, -5000], CYAN = [0.16, 0.75, 1], ICE = [0.55, 0.85, 1], GOLD = [1, 0.62, 0.16], RED = [1, 0.2, 0.12];
  const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), way = (a) => [Math.sin(a), 0, Math.cos(a)], side = (a) => [Math.cos(a), 0, -Math.sin(a)];
  /** A point relative to a place and heading: ahead, right, up. */
  const from = (at, yaw, f, r = 0, u = 0) => [at[0] + Math.sin(yaw) * f + Math.cos(yaw) * r, at[1] + u, at[2] + Math.cos(yaw) * f - Math.sin(yaw) * r];
  const ground = (w, p, top = 1e6) => [p[0], floor(w, p[0], p[2], top), p[2]];
  const orbit = (at, r, yaw, h, rest) => lookAt([at[0] + Math.sin(yaw) * r, at[1] + h, at[2] + Math.cos(yaw) * r], at, rest);
  const still = (make) => { let p; return () => (p ??= make()); };

  // Light effects
  const burst = (at, f, { n = 60, seed = 1, size = 1, colour = [1, 0.55, 0.15], life = 26 } = {}) => f < 0 || f > life ? [] : [
    ...Array.from({ length: n }, (_, i) => { const h = (k) => hash(seed * 31 + i * 7 + k), a = h(1) * 6.283, e = h(2) * 1.35, v = (60 + h(3) * 190) * size, d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], s = (t) => { t /= FPS; const q = (1 - Math.exp(-2.4 * t)) / 2.4; return [at[0] + d[0] * v * q, at[1] + d[1] * v * q - 60 * t * t, at[2] + d[2] * v * q]; };
      return [s(Math.max(0, f - 1.6)), s(f), (0.35 + h(4) * 0.5) * size, colour, 2.6 * clamp(1 - f / (life * (0.5 + h(5) * 0.5)))]; }),
    [at, at, (22 + f * 3) * size, colour, 2.2 * Math.exp(-f / 3)] ];
  const shoot = (a, f, seed = 1, every = 3) => { const { at, way: d } = muzzle(a), on = Math.floor(f + seed) % every, h = hash(Math.floor((f + seed) / every) + seed * 9), out = []; if (on === 0) out.push([at, add(at, d, 3 + h * 2), 0.45 + h * 0.2, [1, 0.72, 0.3], 1.6], [at, at, 1.5 + h * 0.7, [1, 0.5, 0.15], 0.7]); const p = 14 + on * 130; out.push([add(at, d, p), add(at, d, p + 60), 0.4, [1, 0.75, 0.35], 2.4]); return out; };
  const dust = (eye, t, n = 70, colour = [0.9, 0.95, 1], box = 160, size = 0.4, power = 0.5, fall = 9) => Array.from({ length: n }, (_, i) => { const p = [0, 1, 2].map((k) => { const o = hash(i * 13 + k) * box + (k === 1 ? -fall : 5 * Math.sin(t + i)) * t; return eye[k] + ((o - eye[k]) % box + box) % box - box / 2; }); return [p, p, size * (0.5 + hash(i + 5)), colour, power * (0.4 + 0.6 * hash(i * 3))]; });
  const rush = (cam, t, n = 50, colour = [0.7, 0.9, 1], len = 60, power = 0.5) => { const { forward, right, up } = axes(cam); return Array.from({ length: n }, (_, i) => { const a = hash(i) * 6.283, r = 22 + hash(i + 40) * 42, z = 260 - ((hash(i + 80) * 260 + t * 900) % 260) + 10, p = cam.eye.map((v, k) => v + forward[k] * z + right[k] * Math.cos(a) * r + up[k] * Math.sin(a) * r); return [p, add(p, forward, len), 0.22, colour, power]; }); };
  const beams = (at, f, colour) => [[add(at, [0, -5, 0]), add(at, [0, 60, 0]), 9 * Math.exp(-f / 5) + 0.4, colour, 0.6 * Math.exp(-f / 4)]];

  // Places
  const LANES = { town: [-6414, -3362, 5.56], harbor: [-23796, 4994, 2.05], factory: [2096, 8960, 4.65], station: [9540, 7322, 6.16], quarter: [-14897, 12399, 4.45] };
  const lane = (n, f, r = 0) => { const [x, z, a] = LANES[n], p = from([x, 0, z], a, f, r); return ground("island", p, land("island", x, z) + 40); };
  const heading = (n) => LANES[n][2];

  const harborWay = still(() => path("island", [[-26400, -800, 7450], [-25400, -770, 6450], [-24690, -825, 5741], [-24150, -840, 5260], [-23760, -810, 5060], [-23480, -795, 4850], [-22838, -800, 4527], [-22200, -740, 4200]], [1.6, 1.1, 0.8, 1.2, 1.8]));
  const winterWay = still(() => path("island", [[-22300, -620, 6900], [-23000, -640, 5900], [-23600, -600, 5200], [-24400, -560, 4700]], [1.5, 0.9, 1.4]));
  const powerWay = still(() => path("island", [[-9328, -400, 9694], [-9040, -360, 10200], [-8810, -310, 10580], [-8795.5, -290, 10830], [-8795.5, -240, 11250], [-8850, -90, 12100]], [1.5, 0.8, 0.8, 1.6]));
  const stationWay = still(() => path("island", [[8835, -380, 5900], [8835, -470, 6750], [8835, -475, 7400], [8835, -470, 7950], [8900, -380, 8800]], [1.3, 0.8, 1.6]));
  const TRACK = [[500, 470], [100, 470], [-400, 470], [-900, 475], [-1190, 415], [-1350, 270], [-1360, 60], [-1240, -100], [-1000, -178], [-600, -180], [-100, -180], [180, -190], [390, -270], [488, -420], [480, -610], [370, -760], [180, -833], [-300, -832], [-800, -832], [-1330, -832]];
  const trackWay = still(() => path("race", TRACK.map(([x, z]) => [x, 0, z]), [1, 1]));
  const onTrack = (s, off = 0) => { const p = trackWay(), a = p.along(s), b = p.along(s + 30), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), q = from(a, yaw, 0, off), d = p.along(s + 110), late = Math.atan2(d[0] - b[0], d[2] - b[2]), bend = Math.atan2(Math.sin(late - yaw), Math.cos(late - yaw)); return { at: [q[0], floor("race", q[0], q[2], -960), q[2]], yaw: yaw + bend * 0.35, roll: -bend * 0.12, bend }; };
  const bridge = (s, off = 0) => { const a = [-20712, 0, 1748], b = [-19160, 0, 3473], yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), p = from(a, yaw, s, off); return { at: [p[0], floor("island", p[0], p[2], -820), p[2]], yaw }; };
  const smoke = (car, f, seed, n = 16) => Array.from({ length: n }, (_, i) => { const p = from(car.at, car.yaw, -40 - i * 5, (i % 2 ? 15 : -15) + (hash(i + seed + Math.floor(f)) - 0.5) * 5, 2 + hash(i * 5 + Math.floor(f)) * 5); return [p, from(p, car.yaw, -12), 0.5, [1, 0.6, 0.2], 1.4 * hash(i + Math.floor(f) * 3)]; });

  const NAMES = [["samurai", "SAMURAI", [1, 0.45, 0.12]], ["cyber", "CYBER", [0.15, 0.6, 1]], ["skull", "SKULL", [1, 0.12, 0.1]], ["guard", "GUARD", [1, 0.75, 0.2]], ["ghoul", "PHANTOM", [0.9, 0.7, 0.25]], ["ranger", "RANGER", [1, 0.25, 0.3]], ["trooper", "TROOPER", [0.6, 0.85, 1]], ["santa", "SANTA", [1, 0.2, 0.2]]];
  const RUN = 78;

  // ---------- drawn on top: a map card that shows where the camera is ----------
  const BOX = { island: [-27840, -25280, 40960], race: [-2700, -2450, 4600] };
  const chart = Object.fromEntries(Object.entries(BOX).map(([w, [x0, z0, size]]) => { // height map with light from the side
    const n = 300, im = new ImageData(n, n), h = (i, j) => land(w, x0 + (i / n) * size, z0 + size - (j / n) * size);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = h(i, j), s = clamp(0.5 + (a - h(i + 1, j + 1)) / size * 60, 0.15, 1), wet = a <= SEA + 0.5, o = (j * n + i) * 4; im.data.set(wet ? [0, 0, 0, 0] : [70 + 90 * s, 190 * s + 40, 215 * s + 40, 215], o); }
    const cv = new OffscreenCanvas(n, n); cv.getContext("2d").putImageData(im, 0, 0); if (w === "race") { const q = cv.getContext("2d"); q.strokeStyle = "#ffc94d"; q.lineWidth = 13; q.lineJoin = "round"; q.beginPath(); for (const [x, z] of TRACK) q.lineTo((x - x0) / size * n, (z0 + size - z) / size * n); q.stroke(); }
    return [w, cv];
  }));
  const FONT = '"Barlow Condensed", sans-serif', S = TALL ? 1.15 : 1;
  /** The overlay for a film: MAPS is a list of [name, world or null]; shots say which with map: 0.. or show their own name. */
  const mapCard = (MAPS, small = "YOUR LOADOUT") => ({ shot, shots, f, frame, eye, yaw }) => {
    if (shot.map === undefined || (shot.map === null && !shot.name) || shot.id === "logo") return;
    const early = shots[shot.index - 1], fresh = !early || early.map !== shot.map || early.name !== shot.name, on = (fresh ? out3((f - 2) / 9) : 1) * (shot.full ? 1 - smooth((f - 90) / 20) : 1); if (on <= 0) return;
    const X = TALL ? 60 : 84, Y = TALL ? 1320 : H - 236, slide = (1 - on) * -80; // clear of the platforms' own buttons
    g.save(); g.translate(X + slide, Y); g.globalAlpha = on * (f < 5 && hash(frame) > 0.6 ? 0.35 : 1); g.shadowColor = "rgba(0,14,32,.85)"; g.shadowBlur = 14; g.textBaseline = "alphabetic";
    let left = 0;
    const info = shot.map === null ? null : MAPS[shot.map];
    if (info?.[1]) {
      const q = 132 * S, [x0, z0, size] = BOX[info[1]]; g.drawImage(chart[info[1]], 0, 0, q, q); g.shadowBlur = 0; g.strokeStyle = "#9feaff"; g.lineWidth = 2;
      for (const [x, y, a, b] of [[-6, -6, 1, 1], [q + 6, -6, -1, 1], [-6, q + 6, 1, -1], [q + 6, q + 6, -1, -1]]) { g.beginPath(); g.moveTo(x + 18 * a, y); g.lineTo(x, y); g.lineTo(x, y + 18 * b); g.stroke(); }
      const px = clamp((eye[0] - x0) / size) * q, py = clamp((z0 + size - eye[2]) / size) * q, pulse = (frame % 20) / 20; g.fillStyle = "#ffc94d"; g.save(); g.translate(px, py); g.rotate(yaw); g.beginPath(); g.moveTo(0, -11); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.fill(); g.restore(); g.strokeStyle = `rgba(255,201,77,${1 - pulse})`; g.beginPath(); g.arc(px, py, 8 + pulse * 22, 0, 7); g.stroke(); left = q + 26; g.shadowBlur = 14;
    }
    const name = shot.name ?? info[0], typed = fresh ? name.slice(0, Math.max(0, Math.floor((f - 5) * 1.4))) : name;
    g.fillStyle = "#ffc94d"; g.font = `600 ${27 * S}px ${FONT}`; g.fillText(info ? (MAPS.length > 1 ? `MAP ${shot.map + 1} OF ${MAPS.length}` : "LOCATION") : small, left, 52 * S); g.fillStyle = "#fff"; g.font = `700 ${58 * S}px ${FONT}`; g.fillText(typed, left, 104 * S);
    g.fillStyle = "#ffc94d"; g.fillRect(left, 118 * S, 150 * S * on, 4);
    g.restore();
  };
  return { MID, add, from, ground, orbit, still, burst, shoot, dust, rush, beams, LANES, lane, heading, harborWay, winterWay, powerWay, stationWay, TRACK, trackWay, onTrack, bridge, smoke, NAMES, RUN, BOX, mapCard, CYAN, ICE, GOLD, RED, way, side };
}
