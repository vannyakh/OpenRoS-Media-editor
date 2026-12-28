"""Instruments and effects made from scratch with numpy, for the folder with cues.json that the script was started with."""
import json, sys, wave
from pathlib import Path
import numpy as np

SR = 48000
folder = Path(sys.argv[1])
film = json.loads((folder / "cues.json").read_text(encoding="utf8"))
FPS, cues = film["fps"], film["cues"]
beat = film["bar"] / 4 / FPS  # a third of a second: 180 BPM
N = int(film["total"] / FPS * SR)
rng = np.random.default_rng(11)
music, fx, space = (np.zeros((2, N)) for _ in range(3))
kicks = []
S = {s["id"]: s["first"] / FPS for s in film["shots"]}
L = {s["id"]: s["frames"] / FPS for s in film["shots"]}
sec = lambda f: f / FPS

T = lambda s: np.arange(int(s * SR)) / SR
noise = lambda s: rng.uniform(-1, 1, int(s * SR))
db = lambda v: 10 ** (v / 20)

def band(x, lo=0, hi=SR / 2, soft=0.25):
    """Filter with soft edges."""
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f); l = np.log2(np.maximum(f, 1))
    if lo > 0: g *= 1 / (1 + np.exp(-(l - np.log2(lo)) / soft * 2))
    if hi < SR / 2: g *= 1 / (1 + np.exp((l - np.log2(hi)) / soft * 2))
    return np.fft.irfft(F * g, len(x))

def sweep(x, start, end, width=0.7, steps=24):
    """Noise whose colour moves from one pitch to another."""
    out, n = np.zeros_like(x), len(x); hop = n / steps
    for i in range(steps + 1):
        f = start * (end / start) ** (i / steps)
        w = np.clip(1 - np.abs(np.arange(n) - i * hop) / hop, 0, 1)
        a, b = max(0, int((i - 1) * hop)), min(n, int((i + 1) * hop) + 1)
        if b - a > 8: out[a:b] += band(x[a:b], f * 2 ** -width, f * 2 ** width) * w[a:b]
    return out

def saw(f, s, voices=1, spread=0.0):
    t = T(s); f = np.broadcast_to(f, t.shape); out = np.zeros_like(t)
    for v in range(voices):
        d = 2 ** (spread * (v - (voices - 1) / 2) / 12)
        p = (rng.random() + np.cumsum(f * d) / SR) % 1; dt = f * d / SR
        y = 2 * p - 1  # polyBLEP keeps the high notes clean
        lo, hi = p < dt, p > 1 - dt
        y[lo] -= (2 * p[lo] / dt[lo] - (p[lo] / dt[lo]) ** 2 - 1)
        q = (p[hi] - 1) / dt[hi]; y[hi] -= q * q + 2 * q + 1
        out += y
    return out / voices ** 0.6

def put(bus, x, at, gain=1.0, pan=0.0, send=0.0):
    a = int(at * SR)
    if a < 0: x, a = x[..., -a:], 0
    x = np.atleast_2d(x)[:, : max(0, N - a)]
    if not x.shape[1]: return
    lr = np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]]) * 1.414
    y = x * gain * lr
    bus[:, a : a + x.shape[1]] += y
    if send: space[:, a : a + x.shape[1]] += y * send

env = lambda s, a, d: np.minimum(T(s) / a, 1) * np.exp(-np.maximum(T(s) - a, 0) / d)
note = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- effects ----------
def impact(at, size=1.0):
    s = 2.6; t = T(s)
    boom = np.sin(2 * np.pi * np.cumsum(34 + 90 * np.exp(-t * 16)) / SR) * np.exp(-t * 1.9)
    crack = band(noise(s), 900, 9000) * np.exp(-t * 26) + band(noise(s), 120, 1400) * np.exp(-t * 7) * 0.7
    put(fx, np.tanh((boom * 1.5 + crack * 0.75) * 1.5), at, 0.62 * size, send=0.45)

def whoosh(at, length=0.62, pan=1, gain=0.5):  # loudest right on the cut
    n = noise(length); k = np.linspace(0, 1, len(n)); peak = 0.62
    shape = np.where(k < peak, (k / peak) ** 2.6, (1 - (k - peak) / (1 - peak)) ** 1.8)
    x = sweep(n, 240, 3800) * shape * 2.6
    move = np.linspace(-pan, pan, len(x)); a = at - length * peak
    put(fx, np.stack([x * np.cos((move + 1) * np.pi / 4), x * np.sin((move + 1) * np.pi / 4)]), a, gain, send=0.25)

def riser(end, length, gain=0.4):
    k = np.linspace(0, 1, int(length * SR))
    x = sweep(noise(length), 300, 9000, steps=40) * 1.2 + saw(110 * 2 ** (k * 2), length, 5, 0.3) * 0.35
    put(fx, x[: len(k)] * k ** 2.4, end - length, gain, send=0.3)

def braam(at, m=33, s=2.4, gain=0.5):
    t = T(s); x = saw(note(m) * (1 - 0.012 * np.exp(-t * 5)), s, 7, 0.22) + saw(note(m - 12), s, 3, 0.1) + 0.5 * saw(note(m + 7), s, 5, 0.2)
    x = band(np.tanh(x * 2.4), 30, 900) * 0.75 + band(np.tanh(x * 3), 300, 3200) * np.exp(-t * 3.2) * 0.6
    put(fx, x * np.minimum(t / 0.018, 1) * np.exp(-t * 1.25), at, gain, send=0.5)

def glitch(at, length=0.26, gain=0.24):
    x, step, i = np.zeros(int(length * SR)), int(0.021 * SR), 0
    while i < len(x):
        n = min(step * rng.integers(1, 3), len(x) - i); t = np.arange(n) / SR
        kind = rng.integers(4)
        x[i : i + n] = [np.sign(np.sin(2 * np.pi * rng.uniform(300, 3600) * t)) * 0.5, rng.uniform(-1, 1, n), np.zeros(n), np.sin(2 * np.pi * rng.uniform(900, 6000) * t)][kind]
        i += n
    put(fx, np.round(x * 7) / 7, at, gain, rng.uniform(-0.5, 0.5), 0.2)

def tick(at, gain=0.13): put(fx, np.sin(2 * np.pi * rng.uniform(2300, 3300) * T(0.03)) * np.exp(-T(0.03) * 170) + band(noise(0.03), 3000) * np.exp(-T(0.03) * 260), at, gain, rng.uniform(-0.35, 0.35), 0.25)

def lock(at):  # the drone found its target
    for i, f in enumerate((1760, 2349)): put(fx, np.sin(2 * np.pi * f * T(0.07)) * np.exp(-T(0.07) * 38), at + i * 0.075, 0.1, 0.4, 0.3)

def metal(at, f0=520, gain=0.1):  # letters turning and locking
    t = T(0.9); put(fx, sum(np.sin(2 * np.pi * f0 * r * t) * np.exp(-t * (5 + 2 * k)) for k, r in enumerate((1, 1.51, 2.27, 3.13, 4.4))), at, gain, rng.uniform(-0.4, 0.4), 0.5)
def explosion(at, size=1.0):
    s = 2.2; t = T(s); x = band(noise(s), 30, 260) * np.exp(-t * 3) * 3 + band(noise(s), 200, 3000) * np.exp(-t * 6) * 1.3 + band(noise(s), 2000, 9000) * np.exp(-t * 16)
    put(fx, np.tanh(x * 2.2), at, 0.42 * size, rng.uniform(-0.5, 0.5), 0.4)
def scan(at, s=1.7):
    t = T(s); k = t / s; x = np.sin(2 * np.pi * np.cumsum(180 + 2300 * k ** 1.6) / SR) * 0.4 + sweep(noise(s), 300, 6000)[: len(t)] * 1.4
    put(fx, x * np.sin(np.pi * np.minimum(k * 1.3, 1)) * (0.75 + 0.25 * np.sign(np.sin(2 * np.pi * 24 * t))), at, 0.15, 0, 0.5)
def shot(at, gain=0.3, pan=0.0):
    t = T(0.3); put(fx, np.tanh((band(noise(0.3), 120, 1200) * np.exp(-t * 22) * 3 + band(noise(0.3), 1500, 9000) * np.exp(-t * 50) * 1.6) * 2), at, gain, pan, 0.25)
def pad(at, s, chord, gain, bright):
    x = np.stack([band(sum(saw(note(m) * d, s, 5, 0.25) for m in chord), 120, bright) for d in (0.998, 1.002)])
    put(music, x * np.minimum(1, np.minimum(T(s) / 0.35, (s - T(s)) / 0.3)), at, gain, send=0.4)
def kick(at, gain=0.9):
    t = T(0.42); x = np.sin(2 * np.pi * np.cumsum(46 + 190 * np.exp(-t * 34)) / SR) * np.exp(-t * 7.5) + band(noise(0.42), 2000, 8000) * np.exp(-t * 190) * 0.5
    put(music, np.tanh(x * 1.7), at, gain * 0.62); kicks.append(at)
def snare(at, gain=0.6):
    t = T(0.45); x = band(noise(0.45), 700, 9500) * np.exp(-t * 13) + np.sin(2 * np.pi * (185 + 70 * np.exp(-t * 40)) * t) * np.exp(-t * 17) * 0.8
    put(music, np.tanh(x * 1.6), at, gain * 0.55, send=0.28)
def hat(at, gain=0.2, open_=False): put(music, band(noise(0.25), 7500) * np.exp(-T(0.25) * (14 if open_ else 55)), at, gain * 0.5, rng.uniform(-0.3, 0.3))
def tom(at, f, gain=0.6): t = T(0.7); put(music, np.tanh((np.sin(2 * np.pi * np.cumsum(f * (1 + 0.7 * np.exp(-t * 22))) / SR) + band(noise(0.7), 200, 2500) * np.exp(-t * 40) * 0.5) * np.exp(-t * 6) * 1.6), at, gain * 0.5, rng.uniform(-0.5, 0.5), 0.35)
def bell(at, m, gain=0.09, d=4): t = T(1.4); put(music, (np.sin(2 * np.pi * note(m) * t) + 0.5 * np.sin(2 * np.pi * note(m) * 2.76 * t) * np.exp(-t * 5) + 0.25 * np.sin(2 * np.pi * note(m) * 5.4 * t) * np.exp(-t * 9)) * np.exp(-t * d), at, gain, rng.uniform(-0.5, 0.5), 0.7)
def bass(at, s, m, gain=0.3, wob=0):  # growl
    t = T(s); x = np.tanh((saw(note(m), s, 3, 0.2) + saw(note(m) * 1.004, s, 2, 0.1)) * 1.8); lo = band(x, 30, 260); hi = band(x, 260, 2400) * ((0.5 + 0.5 * np.sin(2 * np.pi * wob * t - 1.5)) if wob else np.exp(-t * 5))
    put(music, (lo + hi * 0.9 + np.sin(2 * np.pi * note(m) * t) * 0.7) * np.minimum(1, np.minimum(t / 0.004, (s - t) / 0.012)), at, gain)
def stab(at, chord, gain=0.1, s=0.3, bright=3600): put(music, band(sum(saw(note(m), s, 5, 0.25) for m in chord), 180, bright) * env(s, 0.003, 0.1), at, gain, 0, 0.35)
def breaks(at, beats, fill=True):  # drum and bass
    for q in range(int(beats)):
        k = q % 4; t0 = at + q * beat
        if k == 0: kick(t0, 1.0)
        if k == 2: kick(t0 + beat / 2, 0.9)
        if k in (1, 3): snare(t0, 0.85)
        if q % 8 == 6: kick(t0, 0.6)
        for j in range(4):
            hat(t0 + j * beat / 4, 0.3 if j == 2 else 0.14, j == 2 and k == 3)
            if j in (1, 3) and rng.random() < 0.3: snare(t0 + j * beat / 4, 0.16)
    if fill:
        for j in range(4): snare(at + (beats - 1) * beat + j * beat / 4, 0.3 + j * 0.12)
Dm, Bb, F, C = (62, 65, 69), (58, 62, 65), (60, 65, 69), (60, 64, 67)
roots = [38, 34, 41, 36]
beats = lambda name: round(L[name] / beat)
def groove(at, n, lead=True, offset=0):
    for q in range(0, n, 4):
        c = (q // 4 + offset) % 4; r = roots[c]; chord = (Dm, Bb, F, C)[c]; m = min(4, n - q); t0 = at + q * beat
        pad(t0, m * beat + 0.04, chord, 0.045, 2200)
        for d, ln, w in ((0, 1.4, 6), (1.5, 0.45, 0), (2, 0.9, 9), (3, 0.45, 0), (3.5, 0.45, 12)):
            if d < m: bass(t0 + d * beat, ln * beat, r if d != 3.5 else r + 12, 0.27, w)
        if lead:
            for j, k in enumerate((0, 0.75, 1.5, 2.25, 3, 3.5)):
                if k < m: stab(t0 + k * beat, [x + 12 for x in chord], 0.05 + 0.015 * (j == 0), 0.22)
def room(x, s=2.6):
    t = T(s); out = np.zeros_like(x); size = 1 << int(np.ceil(np.log2(x.shape[1] + len(t))))
    for c in range(2):
        r = band(rng.normal(0, 1, len(t)), 220, 6500) * np.exp(-t * 2.7) * np.minimum(t / 0.012, 1); r /= np.sqrt((r ** 2).sum())
        out[c] = np.fft.irfft(np.fft.rfft(x[c], size) * np.fft.rfft(r, size), size)[: x.shape[1]]
    return out

def finish(gaps=()):
    """Mixes, saves sound.wav and lists how loud each shot is. gaps: (second, length), a breath before a drop."""
    duck, d = np.ones(N), 1 - 0.6 * np.exp(-T(0.26) * 15)
    wet = room(space)
    for k in kicks:
        a = int(k * SR); n = min(len(d), N - a)
        if n > 0: duck[a : a + n] = np.minimum(duck[a : a + n], d[:n])
    gap = np.ones(N)
    for t0, w in gaps: gap[int((t0 - w) * SR) : int(t0 * SR)] = 0.04  # a breath before each drop
    mix = (music * (0.5 + 0.5 * duck) * 0.95 + fx * 0.85 + wet * 0.4 * duck) * gap
    mix = np.stack([band(c, 28, 19000) for c in mix]); mix = np.tanh(mix * 0.95); mix *= db(-1.2) / np.abs(mix).max()
    n = int(1.0 * SR); mix[:, -n:] *= np.linspace(1, 0, n) ** 1.5
    with wave.open(str(folder / "sound.wav"), "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix.T * 32767).astype("<i2").tobytes())
    for s in film["shots"]:
        a = int(sec(s["first"]) * SR); x = mix[:, a : a + int(sec(s["frames"]) * SR)]; print(f'{s["id"]:9}', round(20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9), 1), "dB")
