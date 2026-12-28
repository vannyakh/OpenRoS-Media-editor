"""The soundtrack of "Every map", placed on the cues that page.js saved. Usage: python sound.py <folder with cues.json>. New films use score.py."""
from soundkit import *

# ---------- effects on the cues ----------
for i, s in enumerate(film["shots"]):
    if not i: continue
    at = sec(s["first"]); whoosh(at, 0.7 if s["frames"] > 50 else 0.45, 1 if i % 2 else -1, 0.42)
    if s["cut"] == "glitch": glitch(at - 0.06, 0.3, 0.26)
    if s["cut"] in ("flash", "leak"): impact(at, 0.5)
for f in cues["slam"]: impact(sec(f) + 0.03, 0.62); glitch(sec(f), 0.12, 0.1)
for f in cues["spin"]:
    for j in range(8): metal(sec(f) + j * 0.028 + 0.2, 380 + j * 70, 0.035)
    whoosh(sec(f) + 0.3, 0.6, -1, 0.3)
for f in cues["swarm"]:
    for j in range(16): tick(sec(f) + rng.uniform(0, 0.45), 0.12)
    whoosh(sec(f) + 0.35, 0.8, 1, 0.3)
for f in cues["drop"]:
    for j in range(10): impact(sec(f) + 0.23 + j * 0.0233, 0.13)
for f in cues["boom"]: explosion(sec(f))
for f in cues["scan"]: scan(sec(f))
for f in cues["freeze"]:
    t = T(2.4); put(fx, sum(np.sin(2 * np.pi * q * t) * np.exp(-t * d) for q, d in ((3136, 3), (4186, 4), (5274, 5), (6271, 6))), sec(f), 0.06, 0.2, 0.9); impact(sec(f), 1.1)
    for j in range(22): put(fx, np.sin(2 * np.pi * note(rng.choice([93, 96, 98, 100, 103, 105])) * T(0.5)) * np.exp(-T(0.5) * 9), sec(f) + 0.05 + j * 0.05, 0.045, rng.uniform(-0.8, 0.8), 0.8)
for j, f in enumerate(cues["change"]):  # a new skin on every beat
    s = 0.34; t = T(s); put(fx, np.sin(2 * np.pi * np.cumsum(400 + 2600 * np.exp(-t * 16)) / SR) * np.exp(-t * 12) + band(noise(s), 2500) * np.exp(-t * 20) * 0.8, sec(f), 0.2, 0.5 * (-1) ** j, 0.35); impact(sec(f), 0.35)
for f in cues["gun"]:  # bolt and magazine
    for d, q in ((0.0, 1500), (0.07, 900), (0.16, 2100)): put(fx, (band(noise(0.09), q, q * 5) * 2 + np.sin(2 * np.pi * q * 1.3 * T(0.09)) * 0.6) * np.exp(-T(0.09) * 60), sec(f) + d, 0.42, rng.uniform(-0.3, 0.3), 0.2)
for f in cues["fire"]:
    for j in range(2, 80, 3):
        if j % 20 > 1: shot(sec(f + j), 0.17, [0.3, -0.3, 0.2, -0.2][j // 20])
for f in cues["steps"]:
    t = T(0.6); put(fx, np.tanh(np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t * 20)) / SR) * np.exp(-t * 7) * 2 + band(noise(0.6), 300, 2500) * np.exp(-t * 18) * 0.7), sec(f), 0.4, 0, 0.35)
t = T(1.5); roar = np.tanh((saw(95 + 60 * np.sin(np.pi * t / 1.5) + 9 * np.sin(2 * np.pi * 27 * t), 1.5, 4, 0.5) + band(noise(1.5), 200, 1800) * 1.2) * 1.6) * np.sin(np.pi * t / 1.5) ** 0.7
put(fx, band(roar, 80, 2600), S["beasts"] + 0.35, 0.2, 0.1, 0.5)
for f, n in cues["cars"]:  # engines: gear changes, louder in the middle
    s = sec(n); t = T(s); gear = (t * 1.5) % 1; pitch = 95 + 75 * gear ** 0.8 + 22 * (t / s); buzz = sum(saw(pitch * m, s) * g for m, g in ((1, 1), (2.01, 0.7), (3.02, 0.45), (0.5, 0.8)))
    x = band(np.tanh(buzz), 70, 3400) + band(noise(s), 500, 3000) * 0.4; side = np.sin(np.linspace(-1.3, 1.3, len(x))) * 0.7
    x *= np.minimum(1, np.minimum(t / 0.1, (s - t) / 0.12)); put(fx, np.stack([x * np.cos((side + 1) * np.pi / 4), x * np.sin((side + 1) * np.pi / 4)]), sec(f), 0.13, send=0.1)
for f, n in cues["wind"]:
    s = sec(n); t = T(s); x = band(noise(s), 250, 2600) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.9 * t)) * np.minimum(1, np.minimum(t / 0.2, (s - t) / 0.15)); put(fx, x, sec(f), 0.17)
riser(S["harbor"] - 0.05, 3.0, 0.42); riser(sec(cues["freeze"][0]), 0.8, 0.3); riser(S["race"], 1.2, 0.3); riser(S["skins"], 0.9, 0.3); riser(S["fight"], 1.6, 0.4); riser(sec(cues["logo"][0]), 4.2, 0.5)
for name, m in (("holo", 38), ("harbor", 38), ("beasts", 34), ("race", 38), ("fight", 38), ("logo", 38)): braam(S[name] + (sec(16) if name == "logo" else 0.02), m, 2.4, 0.34)
impact(S["harbor"], 1.2); impact(sec(cues["logo"][0]), 1.3); impact(S["fight"], 1.0)

# ---------- music: D minor, one idea for each map ----------


for i in range(3): pad(i * 4 * beat, 4 * beat + 0.3, (Dm, Bb, Dm)[i], 0.05 + 0.015 * i, 600 + 700 * i)
for i in range(6): kick(i * 2 * beat, 0.45); kick(i * 2 * beat + beat * 0.6, 0.3)
for j in range(24): bell(j * beat / 2, [74, 77, 81, 86][j % 4] , 0.018 + j * 0.0012, 8)
pad(S["drop"], L["drop"], Bb, 0.085, 2600)
for j in range(20): tom(S["drop"] + j * beat / 2, 60 + (j % 4) * 8 + j, 0.25 + j * 0.03)
for j in range(16): snare(S["drop"] + 8 * beat + j * beat / 8, 0.1 + j * 0.035)

at, n = S["harbor"], sum(beats(x) for x in ("harbor", "bridge", "town", "power"))
groove(at, n); breaks(at, n)
at, n = S["beasts"], beats("beasts")  # half speed and heavy
for q in range(n):
    if q % 4 == 0: kick(at + q * beat, 1.1); bass(at + q * beat, beat * 2.6, 26 + 12, 0.36, 4.5 if q % 8 else 9)
    if q % 4 == 2: snare(at + q * beat, 1.0)
    hat(at + q * beat + beat / 2, 0.25)
at, n = S["station"], beats("station") + beats("lab"); groove(at, n, True, 1); breaks(at, n)

at, end = S["winter"], S["race"]  # winter: bells
freeze = sec(cues["freeze"][0]); pad(at, freeze - at, C, 0.08, 1500)
for i, t0 in enumerate(np.arange(freeze, end - 0.3, 4 * beat)): pad(t0, min(4 * beat + 0.2, end - t0), (Bb, F, C, Dm, Bb)[i % 5], 0.075, 1700)
tune = [81, 77, 74, 77, 81, 84, 81, 77, 79, 76, 72, 76, 79, 81, 77, 74]
for j, t0 in enumerate(np.arange(freeze + beat, end - 0.4, beat / 2)): bell(t0, tune[j % 16] + 12 * (j % 8 == 0), 0.075)
for q, t0 in enumerate(np.arange(S["santa"], end - 0.05, beat)):
    hat(t0, 0.35, True); hat(t0 + beat / 2, 0.22)  # sleigh bells
    if q % 4 == 0: kick(t0, 0.8)
    if q % 4 == 2: snare(t0, 0.5)

at, n = S["race"], sum(beats(x) for x in ("race", "chase", "finish"))  # race: straight and driving
for q in range(n):
    t0 = at + q * beat; c = (q // 8) % 4; r = roots[c]; chord = (Dm, Bb, F, C)[c]
    if q % 2 == 0: kick(t0, 1.0)
    if q % 4 == 2: snare(t0, 0.85)
    for j in range(4): bass(t0 + j * beat / 4, beat / 4 * 0.85, r + (12 if j == 2 else 0), 0.2); hat(t0 + j * beat / 4, 0.32 if j == 2 else 0.12, j == 2)
    x = saw(note(chord[q % 3] + 12), beat / 2, 3, 0.15); put(music, band(x, 300, 3800) * env(beat / 2, 0.004, 0.09), t0 + (beat / 2 if q % 3 else 0), 0.1, 0.5 * (-1) ** q, 0.4)
    if q % 8 == 0: pad(t0, 8 * beat, chord, 0.045, 2400)

at, n = S["beach"], beats("beach")  # beach: F major, sunny
for q in range(n):
    t0 = at + q * beat; c = (q // 4) % 3; chord = ((65, 69, 72), (60, 64, 67), (58, 62, 65))[c]
    if q % 2 == 0: kick(t0, 0.85)
    if q % 2 == 1: snare(t0, 0.4)
    hat(t0 + beat / 2, 0.3, True)
    if q % 4 in (0, 1, 3): stab(t0 + (beat / 2 if q % 4 == 1 else 0), [m + 12 for m in chord], 0.09, 0.35, 2600)
    if q % 4 == 0: bass(t0, beat * 1.6, chord[0] - 24, 0.24)
    bell(t0 + beat / 2 * (q % 2), chord[(q * 2) % 3] + 24, 0.06, 7)

for j, t0 in enumerate(np.arange(S["skins"], S["fight"] - 0.02, beat)):  # skins and weapons: a hit for each
    c = (j // 4) % 4; kick(t0, 1.0); stab(t0, [m + 12 for m in (Dm, Bb, F, C)[c]] + [(Dm, Bb, F, C)[c][0] + 24], 0.11, 0.34); bass(t0, beat * 0.8, roots[c], 0.3, 12 if j % 2 else 0)
    snare(t0 + beat / 2, 0.45); hat(t0 + beat / 4, 0.2); hat(t0 + 3 * beat / 4, 0.2)
at = S["fight"]; groove(at, beats("fight")); breaks(at, beats("fight"))
at, top = S["rise"], sec(cues["logo"][0])
for i, t0 in enumerate(np.arange(at, top - 0.1, 4 * beat)): pad(t0, min(4 * beat + 0.1, top - t0), (Dm, Bb, F, C)[i % 4], 0.07 + i * 0.01, 1500 + i * 900)
for j, t0 in enumerate(np.arange(at + 4 * beat, top - 0.12, beat / 2)): tom(t0, 58 + (j % 4) * 9 + j, 0.25 + j * 0.018)
for j, t0 in enumerate(np.arange(top - 4 * beat, top - 0.12, beat / 4)): snare(t0, 0.15 + j * 0.035)
pad(top, N / SR - top, (38, 50, 57, 62, 65, 69), 0.09, 2600)
for j, m in enumerate((74, 77, 81, 86, 89)): bell(top + j * beat, m, 0.1, 2.2)

# ---------- mix ----------
finish(((S["harbor"], 0.12), (S["fight"], 0.07), (sec(cues["logo"][0]), 0.1)))
