// Starter film, 13 seconds: hologram, drone, squad, skins, fight, logo. Copy it to ros-map-viewer/tools/film/films/<name>.js and change the shots.
export function build(c) {
  const { TALL, FPS, clamp, mix, smooth, out3, lookAt, hand, drone, title, MID, add, from, burst, shoot, dust, rush, beams, lane, heading, harborWay, NAMES, RUN, ICE, orbit, mapCard } = c;
  const BAR = 40; // frames in a bar; a beat is 10

  const shots = [
    // Hook: the whole map as a hologram that turns real from the middle
    { id: "holo", bars: 2, map: null, beat: false, cut: "none", music: "intro", cues: { swarm: [6], scan: [34] }, at: ({ f, k }) => {
      const cam = orbit(MID, mix(38000, 28000, smooth(k)), 0.75 + f * 0.0062, mix(15000, 20000, smooth(k)), { fov: 0.88, tall: 1.75 });
      return { cam, fx: { scan: { at: MID, radius: 33000 * smooth((f - 32) / 46), holo: 1, grid: 1280, sky: smooth((f - 40) / 34), on: 1 }, lens: { dark: smooth(f / 12) } },
        text: [title("ONE|ISLAND", cam, { dist: 6000, t: f - 6, left: 76 - f, style: "holo", enter: "swarm", y: 0.05, wide: TALL ? 0.8 : 0.6 })] };
    } },
    // Place: a drone flight with the name of the place turning in front of it
    { id: "harbor", bars: 2, map: 0, cut: "zoom", music: "drive", cues: { spin: [6], wind: [[0, 80]] }, at: ({ f, k, t }) => {
      const cam = drone(harborWay(), k, t);
      return { cam, text: [title("HARBOR", cam, { dist: 130, t: f - 6, left: 60 - f, style: "chrome", enter: "spin", turn: mix(0.3, -0.3, k), y: 0.08, wide: TALL ? 0.74 : 0.62 })], sparks: rush(cam, t, 30) };
    } },
    // People: the camera runs ahead of the squad, the word stands behind them
    { id: "squad", bars: 1.5, map: 0, cut: "flash", music: "drive", cues: { drop: [6] }, at: ({ f, k, t }) => {
      const yaw = heading("town"), s = 185 + (f / FPS) * RUN, mid = lane("town", s), eye = from(mid, yaw, mix(74, 54, k), mix(-34, 30, smooth(k)), mix(7, 14, k)), cam = hand(lookAt(eye, add(mid, [0, 14, 0]), { fov: 0.95, near: 1.2 }), t, 2.2);
      return { cam, cast: [["samurai", 0, 0], ["cyber", -20, -17], ["skull", -17, 19], ["guard", -44, 4]].map(([model, d, r], i) => ({ model, clip: "run", time: t + i * 0.17, at: lane("town", s + d, r), yaw, rim: [0.3, 0.45, 0.6] })),
        sparks: dust(eye, t, 50, [1, 0.85, 0.6], 150, 0.3, 0.45), fx: { focus: 60, bokeh: 0.4 }, text: [title("SQUAD UP", cam, { dist: 160, t: f - 6, left: 58 - f, style: "white", enter: "drop", front: false, y: TALL ? 0.42 : 0.3, wide: TALL ? 0.82 : 0.7 })] };
    } },
    // Fast part: a new skin on every beat
    { id: "skins", bars: 1, map: null, name: "SKINS", cut: "glitch", music: "hits", cues: { change: [0, 10, 20, 30] }, at: ({ f, k, t }) => {
      const i = Math.min(3, Math.floor(f / 10)), u = f - i * 10, [model, name, glow] = NAMES[[4, 1, 5, 6][i]], yaw = heading("station"), p = lane("station", 60 + (f / FPS) * RUN), a = mix(0.8, -0.6, k);
      const cam = hand(lookAt(from(p, yaw, Math.cos(a) * 50, Math.sin(a) * 50, 9), add(p, [0, 14, 0]), { fov: 0.86, near: 1, tall: 1.4 }), t, 1.2);
      return { cam, cast: [{ model, clip: "run", time: t, at: p, yaw, reveal: 0.05 + smooth(u / 5), holo: 1 - smooth((u - 1) / 3), glow, rim: glow.map((v) => v * 0.5) }], sparks: [...burst(add(p, [0, 12, 0]), u, { n: 46, seed: i, size: 0.36, colour: glow, life: 12 }), ...beams(p, u, glow)], fx: { glow, focus: 50, bokeh: 0.55 },
        text: [{ ...title(name, cam, { dist: 86, t: u + 3, left: 99, style: "white", front: false, enter: "slam", stagger: 0.2, y: TALL ? 0.4 : 0.12, wide: TALL ? 0.78 : 0.76, tall: 0.5 }), paint: { face: [0.86, 0.88, 0.9], side: glow.map((v) => v * 0.7), glow: glow.map((v) => v * 0.5) } }] };
    } },
    // Fight: gunfire, an explosion behind, a shaking camera
    { id: "fight", bars: 1, map: null, name: "FIGHT", cut: "flash", music: "hits", cues: { slam: [1], boom: [4], fire: [[0, 40]] }, at: ({ f, k, t }) => {
      const yaw = heading("quarter"), p = lane("quarter", 200), hero = { model: "cyber", clip: "fire", time: t, at: p, yaw, rim: ICE.map((v) => v * 0.6) }, q = -0.6 + mix(-0.1, 0.25, k), r = mix(46, 34, out3(k)), boom = from(p, yaw, -110, 50, 8);
      const cam = hand(lookAt(from(p, yaw, Math.cos(q) * r, Math.sin(q) * r, 11), from(p, yaw, TALL ? 7 : 3, 0, 17), { fov: 0.8, near: 1, roll: -0.08, tall: 1.3 }), t, 3);
      return { cam, cast: [hero, { ...hero, model: "guard", at: lane("quarter", 166, 24), time: t + 0.05 }], sparks: [...shoot(hero, f), ...burst(boom, f - 4, { n: 110, seed: 41, size: 1.5, colour: [1, 0.5, 0.14] })],
        fx: { glow: [1, 0.5, 0.18], focus: 38, bokeh: 0.6, wave: { at: boom, radius: Math.max(1, f - 4) * 13, on: f < 4 ? 0 : 1.1 * Math.exp(-(f - 4) / 6) }, lens: { warm: 0.35 } }, text: [title("SURVIVE", cam, { dist: 95, t: f - 1, left: 41 - f, style: "white", front: false, enter: "slam", stagger: 0.25, wide: TALL ? 0.78 : 0.82, y: TALL ? 0.35 : 0.1, tall: 0.5 })] };
    } },
    // Logo: from above, back to the hologram, then black
    { id: "logo", bars: 2.5, map: null, beat: false, cut: "glitch", music: "logo", cues: { spin: [4], slam: [28] }, at: ({ f }) => {
      const cam = { eye: [MID[0], 51800, MID[2]], yaw: 1.9 + f * 0.0016, pitch: -1.5, roll: 0, fov: TALL ? 0.92 : 0.98, tall: 1.62 }, away = smooth(f / 26);
      return { cam, fx: { scan: { at: MID, radius: 34000 * (1 - away) + 1, holo: 1, grid: 1280, sky: 1 - away, on: 1 }, lens: { dark: 1 - smooth((f - 86) / 13) } },
        text: [title("OPEN RoS", cam, { dist: 9000, t: f - 4, left: 999, style: "chrome", enter: "spin", y: 0.12, wide: TALL ? 0.86 : 0.7, turn: 0.2 * Math.cos(f * 0.03) }), title("COMING SOON", cam, { dist: 9000, t: f - 27, left: 999, style: "gold", enter: "slam", y: TALL ? -0.12 : -0.36, wide: TALL ? 0.66 : 0.4, stagger: 0.5 })] };
    } },
  ];
  return { bar: BAR, shots, overlay: mapCard([["GHILLIE ISLAND", "island"]]) };
}
