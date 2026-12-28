"""The soundtrack for any film: each shot names a mood (music: "drive") and its sound moments (cues: { slam: [8] }).
Usage: python score.py <folder with cues.json>. "Every map" has a score of its own in sound.py.

Moods: intro, build, drive, heavy, winter, race, sunny, hits, rest, logo. Shots next to each other with the same mood play as one piece."""
from soundkit import *

CHORDS = (Dm, Bb, F, C)
shots = film["shots"]
at_ = lambda s: sec(s["first"])
get = lambda k: cues.get(k, [])

# ---------- effects ----------
for i, s in enumerate(shots):
    if not i or s["cut"] == "none": continue
    whoosh(at_(s), 0.7 if s["frames"] > 50 else 0.45, 1 if i % 2 else -1, 0.42)
    if s["cut"] == "glitch": glitch(at_(s) - 0.06, 0.3, 0.26)
    if s["cut"] in ("flash", "leak"): impact(at_(s), 0.5)
for f in get("slam"): impact(sec(f) + 0.03, 0.62); glitch(sec(f), 0.12, 0.1)
for f in get("spin"):
    for j in range(8): metal(sec(f) + j * 0.028 + 0.2, 380 + j * 70, 0.035)
    whoosh(sec(f) + 0.3, 0.6, -1, 0.3)
for f in get("swarm"):
    for j in range(16): tick(sec(f) + rng.uniform(0, 0.45), 0.12)
    whoosh(sec(f) + 0.35, 0.8, 1, 0.3)
for f in get("drop"):
    for j in range(10): impact(sec(f) + 0.23 + j * 0.0233, 0.13)
for f in get("boom"): explosion(sec(f))
for f in get("scan"): scan(sec(f))
for f in get("braam"): braam(sec(f), 38, 2.4, 0.34)
for f in get("freeze"):
    t = T(2.4); put(fx, sum(np.sin(2 * np.pi * q * t) * np.exp(-t * d) for q, d in ((3136, 3), (4186, 4), (5274, 5), (6271, 6))), sec(f), 0.06, 0.2, 0.9); impact(sec(f), 1.1)
for j, f in enumerate(get("change")):
    t = T(0.34); put(fx, np.sin(2 * np.pi * np.cumsum(400 + 2600 * np.exp(-t * 16)) / SR) * np.exp(-t * 12) + band(noise(0.34), 2500) * np.exp(-t * 20) * 0.8, sec(f), 0.2, 0.5 * (-1) ** j, 0.35); impact(sec(f), 0.35)
for f in get("gun"):
    for d, q in ((0.0, 1500), (0.07, 900), (0.16, 2100)): put(fx, (band(noise(0.09), q, q * 5) * 2 + np.sin(2 * np.pi * q * 1.3 * T(0.09)) * 0.6) * np.exp(-T(0.09) * 60), sec(f) + d, 0.42, rng.uniform(-0.3, 0.3), 0.2)
for f, n in get("fire"):  # shoot() flashes when (frame + seed) % 3 == 0, seed 1
    for j in range(2, n, 3): shot(sec(f + j), 0.17, rng.uniform(-0.3, 0.3))
for f in get("steps"):
    t = T(0.6); put(fx, np.tanh(np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t * 20)) / SR) * np.exp(-t * 7) * 2 + band(noise(0.6), 300, 2500) * np.exp(-t * 18) * 0.7), sec(f), 0.4, 0, 0.35)
for f, n in get("cars"):
    s = sec(n); t = T(s); gear = (t * 1.5) % 1; pitch = 95 + 75 * gear ** 0.8 + 22 * (t / s); buzz = sum(saw(pitch * m, s) * g for m, g in ((1, 1), (2.01, 0.7), (3.02, 0.45), (0.5, 0.8)))
    x = band(np.tanh(buzz), 70, 3400) + band(noise(s), 500, 3000) * 0.4; put(fx, x * np.minimum(1, np.minimum(t / 0.1, (s - t) / 0.12)), sec(f), 0.13, send=0.1)
for f, n in get("wind"):
    s = sec(n); t = T(s); put(fx, band(noise(s), 250, 2600) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.9 * t)) * np.minimum(1, np.minimum(t / 0.2, (s - t) / 0.15)), sec(f), 0.17)

# ---------- music ----------
def drums(at, n, on=(0,), snares=(2,), kit=1.0):
    for q in range(n):
        if q % 4 in on: kick(at + q * beat, kit)
        if q % 4 in snares: snare(at + q * beat, 0.8 * kit)
        hat(at + q * beat + beat / 2, 0.28)

def intro(at, n):
    for q in range(0, n, 4): pad(at + q * beat, min(4, n - q) * beat + 0.2, CHORDS[(q // 4) % 2], 0.05 + 0.012 * min(q // 4, 4), 600 + 500 * min(q // 4, 4))
    for q in range(0, n, 2): kick(at + q * beat, 0.45); kick(at + q * beat + beat * 0.6, 0.3)
    for j in range(n * 2): bell(at + j * beat / 2, [74, 77, 81, 86][j % 4], 0.018 + 0.03 * j / (n * 2), 8)

def build(at, n):
    for q in range(0, n, 4): pad(at + q * beat, min(4, n - q) * beat + 0.1, CHORDS[(q // 4) % 4], 0.07 + q * 0.002, 1500 + q * 180)
    for j in range(n * 2): tom(at + j * beat / 2, 58 + (j % 4) * 9 + j * 20 / n, 0.22 + 0.35 * j / (n * 2))
    for j in range(16): snare(at + (n - 4) * beat + j * beat / 4, 0.12 + j * 0.035)

def drive(at, n): groove(at, n); breaks(at, n)

def heavy(at, n):
    for q in range(n):
        t0 = at + q * beat
        if q % 4 == 0: kick(t0, 1.1); bass(t0, beat * 2.6, 38, 0.36, 4.5 if q % 8 else 9)
        if q % 4 == 2: snare(t0, 1.0)
        hat(t0 + beat / 2, 0.25)

TUNE = [81, 77, 74, 77, 81, 84, 81, 77, 79, 76, 72, 76, 79, 81, 77, 74]
def winter(at, n):
    for q in range(0, n, 4): pad(at + q * beat, min(4, n - q) * beat + 0.1, (Bb, F, C, Dm)[(q // 4) % 4], 0.075, 1700)
    for j in range(n * 2): bell(at + j * beat / 2, TUNE[j % 16] + 12 * (j % 8 == 0), 0.075)
    for q in range(n):
        hat(at + q * beat, 0.35, True); hat(at + (q + 0.5) * beat, 0.22)
        if q % 4 == 0: kick(at + q * beat, 0.8)
        if q % 4 == 2: snare(at + q * beat, 0.5)

def race(at, n):
    for q in range(n):
        t0 = at + q * beat; c = (q // 8) % 4; r = roots[c]; chord = CHORDS[c]
        if q % 2 == 0: kick(t0, 1.0)
        if q % 4 == 2: snare(t0, 0.85)
        for j in range(4): bass(t0 + j * beat / 4, beat / 4 * 0.85, r + (12 if j == 2 else 0), 0.2); hat(t0 + j * beat / 4, 0.32 if j == 2 else 0.12, j == 2)
        put(music, band(saw(note(chord[q % 3] + 12), beat / 2, 3, 0.15), 300, 3800) * env(beat / 2, 0.004, 0.09), t0 + (beat / 2 if q % 3 else 0), 0.1, 0.5 * (-1) ** q, 0.4)
        if q % 8 == 0: pad(t0, min(8, n - q) * beat, chord, 0.045, 2400)

def sunny(at, n):
    for q in range(n):
        t0 = at + q * beat; chord = ((65, 69, 72), (60, 64, 67), (58, 62, 65))[(q // 4) % 3]
        if q % 2 == 0: kick(t0, 0.85)
        else: snare(t0, 0.4)
        hat(t0 + beat / 2, 0.3, True); stab(t0 + (beat / 2 if q % 4 == 1 else 0), [m + 12 for m in chord], 0.08, 0.35, 2600)
        if q % 4 == 0: bass(t0, beat * 1.6, chord[0] - 24, 0.24)
        bell(t0 + beat / 2 * (q % 2), chord[(q * 2) % 3] + 24, 0.06, 7)

def hits(at, n):
    for j in range(n):
        t0 = at + j * beat; c = (j // 4) % 4; kick(t0, 1.0); stab(t0, [m + 12 for m in CHORDS[c]] + [CHORDS[c][0] + 24], 0.11, 0.34); bass(t0, beat * 0.8, roots[c], 0.3, 12 if j % 2 else 0)
        snare(t0 + beat / 2, 0.45); hat(t0 + beat / 4, 0.2); hat(t0 + 3 * beat / 4, 0.2)

def rest(at, n):
    for q in range(0, n, 4): pad(at + q * beat, min(4, n - q) * beat + 0.2, CHORDS[(q // 4) % 4], 0.07, 1500)

def logo(at, n):
    impact(at, 1.3); braam(at, 38, 2.4, 0.34); pad(at, n * beat, (38, 50, 57, 62, 65, 69), 0.09, 2600)
    for j, m in enumerate((74, 77, 81, 86, 89)): bell(at + j * beat, m, 0.1, 2.2)

MOODS = dict(intro=intro, build=build, drive=drive, heavy=heavy, winter=winter, race=race, sunny=sunny, hits=hits, rest=rest, logo=logo)
sections = []
for s in shots:
    mood = s.get("music") or (sections[-1][0] if sections else "intro")
    if mood not in MOODS: sys.exit(f'Shot {s["id"]}: no mood "{mood}". Use one of: {", ".join(MOODS)}')
    if sections and sections[-1][0] == mood: sections[-1][2] += s["frames"]
    else: sections.append([mood, s["first"], s["frames"]])
gaps, LOUD = [], ("drive", "heavy", "race", "hits", "logo")
for i, (mood, first, frames) in enumerate(sections):
    at = sec(first); MOODS[mood](at, max(1, round(sec(frames) / beat)))
    if i and mood in LOUD:  # tension, a breath, then the drop
        riser(at - 0.05, min(3.0, max(0.8, sec(sections[i - 1][2]) * 0.8)), 0.36); gaps.append((at, 0.09))
        if mood != "logo": impact(at, 1.0); braam(at + 0.02, 34 if mood == "heavy" else 38, 2.4, 0.3)
finish(gaps)
