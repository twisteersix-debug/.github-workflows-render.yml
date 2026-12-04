# Soundtrack film Hindenburg 1937 (16:9): original score + synthesized SFX + voice-over Indonesia,
# semua ditempel ke konstanta gambar src/videos/hindenburg-1937/story.ts (cerminkan di bawah;
# ubah keduanya bersamaan). Sintesis sendiri (dsp.py / instruments.py / sfx_gen.py).
# Mix: VO tidak diubah gainnya, musik ~8 LU di bawah VO dan ducking -3 dB saat bicara,
# SFX ~14 LU di bawah VO, limiter look-ahead -1.2 dBTP.
# Menulis audio/out/mix.wav (48 kHz stereo 24-bit, tepat TOTAL / 30 dtk), stems dan cues.md.
import os
import json
import numpy as np
from scipy import signal
from dsp import (SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, true_peak, lp, hp, bp, st, read_wav, write_wav,
                 colored, smooth_noise)
import instruments as I
import sfx_gen as X

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)

FPS, TOTAL = 30, 2600
DUR = TOTAL / FPS
N = ns(DUR)
F = I.m2f
R0 = rng(1937)
def R():
    return rng(int(R0.integers(1 << 30)))

# ---------------- picture constants (story.ts / cast.ts) ----------------
SHOT_A = {1: 0, 2: 161, 3: 323, 4: 513, 5: 704, 6: 880, 7: 1030, 8: 1180, 9: 1318, 10: 1465, 11: 1603, 12: 1760, 13: 1912, 14: 2080, 15: 2236, 16: 2420}
LIGHTNING_T = 35.0
FIRE_T0 = 47.2
COLLAPSE_T = 53.42
WRECK_T = 63.74
MORRISON_OH = 67.48
DOCK_T = 43.92
CUTS = [161, 323, 513, 704, 880, 1030, 1180, 1318, 1465, 1603, 1760, 1912, 2080, 2236, 2420]

cues = []
def cue(t, what):
    cues.append((t, what))

# =====================================================================================================================
# MUSIC: tema orisinal D minor (96 bpm) — raksasa yang anggun di langit sore, lalu badai, api,
# siaran radio yang bergetar, dan penutup yang hening.
# =====================================================================================================================
class Band:
    def __init__(self):
        self.tr = {}
    def add(self, name, x, t, p=0.0, g=1.0):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
        place(self.tr[name], pan(x, p) if np.ndim(x) == 1 else x, t, g)

B = Band()
def TR(hz, depth=0.3):
    return lambda t: 1 - depth * (0.5 + 0.5 * np.sin(2 * np.pi * hz * t))
Q = 0.625  # 96 bpm
# theme: (beat offset in quarters, length in quarters, midi) — D minor
THEME = [(0, 1, 74), (1, 1, 77), (2, 2, 81),
         (4, 1, 84), (5, .5, 81), (5.5, .5, 79), (6, 1, 77), (7, 1, 76),
         (8, 1, 74), (9, 1, 77), (10, 1, 81), (11, 1, 86),
         (12, 2, 84), (14, 2, 81),
         (16, 1, 79), (17, 1, 77), (18, 1, 76), (19, 1, 79),
         (20, 1, 77), (21, 1, 74), (22, 2, 72),
         (24, 1, 74), (25, 1, 77), (26, .5, 76), (26.5, .5, 74), (27, 1, 72),
         (28, 4, 74)]
CHORDS = ["Dm", "Bb", "F", "C", "Dm", "Bb", "F", "C"]  # one per bar
CH = {"Dm": [50, 57, 62, 65], "Bb": [46, 53, 58, 62], "F": [41, 53, 57, 60], "C": [48, 55, 60, 64],
      "Gm": [43, 55, 58, 62], "A": [45, 57, 61, 64]}

def theme(t0, bars, vel=0.75, q=Q, lead="horn", band=True, glock=False):
    lo, hi = min(bars), max(bars)
    for (b, d, m) in THEME:
        bar = int(b // 4) + 1
        if bar < lo or bar > hi:
            continue
        t = t0 + (b - (lo - 1) * 4) * q
        B.add("lead", I.brass(F(m), d * q * 0.92, vel, R(), kind=lead), t, 0.05)
        if glock:
            B.add("glock", I.glock(F(m + 12), 0.5, R()), t, 0.3)
    if band:
        for bar in bars:
            c = CH[CHORDS[bar - 1]]
            tb = t0 + (bar - lo) * 4 * q
            for k in range(4):
                if k % 2 == 0:
                    B.add("low", I.brass(F(c[0] - 12 if c[0] > 45 else c[0]), q * 0.8, 0.65, R(), kind="tuba"), tb + k * q, -0.1)
                else:
                    for m in c[1:]:
                        B.add("horns", I.brass(F(m), q * 0.45, 0.42, R(), kind="horn"), tb + k * q, 0.25)
            B.add("perc", I.timpani(F(c[0] - 12 if c[0] > 45 else c[0]), 0.55, R(), dur=1.4), tb, 0.0)
            for k in range(8):
                B.add("perc", I.snare(0.22 + 0.12 * (k % 2 == 0), R(), dur=0.2), tb + k * q / 2, 0.15)

# 1 hook (0 - 10.76): tema pembuka, drone mesin + angin ketinggian
theme(0.15, range(1, 4), vel=0.78, glock=False)
B.add("pad", I.pad([F(38), F(50), F(57)], 10.6, 0.35, R(), att=1.5, rel=0.1), 0.1)
cue(0.15, "music: tema Hindenburg (D minor, 96 bpm), bars 1-3; drone mesin")
# 2 latar (10.76 - 23.46): tema hangat, pizzicato ringan, drone mesin berlanjut
theme(10.8, range(4, 7), vel=0.72, glock=True)
for k in range(10):
    B.add("pizz", I.pluck(F([74, 77, 81, 77][k % 4]), 0.4, R(), dur=0.5, bright=0.4), 11.8 + k * 0.9, -0.2 if k % 2 else 0.2)
B.add("pad", I.pad([F(38), F(50), F(57)], 12.6, 0.3, R(), att=1.5, rel=0.1), 10.8)
cue(10.8, "music: tema hangat; pizzicato ringan; drone mesin")
# 3 lounge (23.46 - 34.32): vibes lembut seperti piano + pluck; denting gelas
for k, m in enumerate([74, 77, 81, 84, 81, 77, 79, 76, 74, 77, 81, 79]):
    B.add("vibes", I.vibes(F(m + 12), 0.45, R(), dur=1.2), 23.8 + k * 0.78, 0.15 if k % 2 else -0.15)
    if k % 3 == 0:
        B.add("pizz", I.pluck(F([50, 57, 62][(k // 3) % 3]), 0.38, R(), dur=0.5, bright=0.35), 23.8 + k * 0.78, -0.15)
B.add("pad", I.pad([F(50), F(57), F(62)], 10.8, 0.28, R(), att=1.2, rel=0.1), 23.5)
cue(23.8, "music: vibes lounge (piano); denting gelas 25.9 / 28.3")
# 4 badai (34.32 - 43.92): pizzicato gelisah, timpani pada kilat, pad tremolo gelap
t = 34.5
while t < 43.8:
    i = int(round((t - 34.5) / 0.3))
    m = [50, 57, 62, 57, 53, 57][i % 6] + (12 if i % 12 >= 6 else 0)
    v = 0.4 + 0.3 * min(1, max(0, (t - 38) / 5))
    B.add("pizz", I.pluck(F(m), v, R(), dur=0.6, bright=0.45), t, -0.25 if i % 2 else 0.25)
    t += 0.3
B.add("perc", I.timpani(F(36), 0.85, R(), dur=2.2), LIGHTNING_T, 0.0)
B.add("perc", I.cymbal(0.55, R(), 1.8), LIGHTNING_T, 0.0)
B.add("pad", I.pad([F(46), F(53), F(58)], 43.8 - 36.0, 0.35, R(), att=1.5, rel=0.08, trem=TR(8.0)), 36.0)
cue(34.5, "music: pizzicato gelisah; timpani + crash kilat 35.0")
# 5 api (43.92 - 53.42): denting tali, lalu tremolo + stab saat api menyala
B.add("pad", I.pad([F(45), F(52), F(57)], 4.5, 0.45, R(), att=0.25, rel=0.4, trem=TR(9.0)), FIRE_T0)
B.add("lead", I.brass(F(74), 0.5, 0.8, R(), kind="stab"), FIRE_T0 + 0.9, 0.0)
B.add("lead", I.brass(F(69), 0.5, 0.8, R(), kind="stab"), FIRE_T0 + 1.7, 0.0)
cue(FIRE_T0, "music: tremolo api; stab 48.1 / 48.9")
# 6 runtuh (53.42 - 63.74): turun kromatik di kuningan rendah + roll timpani + crash
for k, m in enumerate([62, 61, 60, 59, 58, 57, 56, 55]):
    B.add("low", I.brass(F(m), 0.8, 0.7, R(), kind="tuba"), 53.6 + k * 0.85, -0.1)
    B.add("horns", I.brass(F(m + 12), 0.8, 0.4, R(), kind="horn"), 53.6 + k * 0.85, 0.2)
for (tt_, v) in I.snare_roll(59.0, 61.5, 0.2, 0.7, R(), rate=22.0):
    B.add("perc", I.timpani(F(38), v * 0.5, R(), dur=0.5), tt_, 0.0)
B.add("perc", I.cymbal(0.65, R(), 2.4), 61.5, 0.0)
B.add("low", I.brass(F(38), 1.6, 0.7, R(), kind="tuba", fall=-2.0), 61.5, 0.0)
cue(53.6, "music: turun kromatik runtuh; crash 61.5")
# 7 siaran (63.74 - 74.54): music-box muram untuk Morrison + jeda hening saat "Oh, the humanity!"
MORRISON_Q = 0.3
morrison_tune = [74, 77, 81, 79, 77, 74, 72, 74, 77, 81, 86, 84, 81, 79, 77, 74]
for k in range(24):
    tk = 64.0 + k * MORRISON_Q
    if tk > 73.8:
        break
    m = morrison_tune[k % 16]
    B.add("box", I.musicbox(F(m + 12), 0.45, R(), dur=1.0), tk, 0.15)
B.add("pad", I.pad([F(50), F(57), F(62)], 74.5 - 64.0, 0.25, R(), att=2.0, rel=0.1), 64.0)
cue(64.0, "music: music-box Morrison; pad muram")
# 8 penutup (74.54 - 86.67): tema reprise hangat + kadens akhir
B.add("pad", I.pad([F(50), F(57), F(62), F(65)], 2.6, 0.4, R(), att=0.8, rel=0.5), 74.6)
for k, m in enumerate([74, 77, 81, 86, 81, 77]):
    B.add("glock", I.glock(F(m + 12), 0.45, R()), 74.8 + k * 0.38, 0.25)
theme(77.6, range(1, 4), vel=0.76, glock=True)
for m in CH["Dm"]:
    B.add("horns", I.brass(F(m), 1.8, 0.6, R(), kind="horn"), 85.4, 0.0)
B.add("low", I.brass(F(38), 1.8, 0.7, R(), kind="tuba"), 85.3, 0.0)
for (tt_, v) in I.snare_roll(84.6, 85.3, 0.2, 0.6, R(), rate=24.0):
    B.add("perc", I.timpani(F(38), v * 0.5, R(), dur=0.4), tt_, 0.0)
B.add("perc", I.cymbal(0.6, R(), 2.0), 85.3, 0.0)
cue(77.6, "music: finale tema; kadens akhir 85.3")

# =====================================================================================================================
# SFX
# =====================================================================================================================
S = {}
def sfx(name, x, t, p=0.0, g=1.0):
    if name not in S:
        S[name] = np.zeros((2, N))
    place(S[name], pan(x, p) if np.ndim(x) == 1 else x, t, g)

def env_cut(x, fin=0.3, fout=0.6):
    x = np.array(x, float)
    n = x.shape[-1]
    e = np.ones(n)
    a, b = min(n, ns(fin)), min(n, ns(fout))
    e[:a] = np.linspace(0, 1, a)
    e[n - b:] *= np.linspace(1, 0, b)
    return x * e

def boom(r, d=3.0):
    """dentuman dalam (guntur / ledakan): thump + burst + rumble panjang."""
    t = np.arange(ns(d)) / SR
    thump = np.sin(2 * np.pi * np.cumsum(28 + 55 * np.exp(-t / 0.08)) / SR) * np.exp(-t / 0.4)
    burst = lp(r.standard_normal(len(t)), 800, 2) * np.exp(-t / 0.2) * 0.8
    crack = hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.015) * 0.5
    rumble = lp(r.standard_normal(len(t)), 120, 2) * np.exp(-t / 1.4) * 1.0
    return fades(thump * 1.3 + burst + crack + rumble, 0.0005, 0.3)

def rumble(r, dur=2.0, f_lo=90):
    """gemuruh (guntur jauh): noise low-pass dengan attack lambat."""
    t = np.arange(ns(dur)) / SR
    y = lp(r.standard_normal(len(t)), f_lo, 2)
    env = np.minimum(1.0, t / 0.3) * np.exp(-t / (dur * 0.55))
    return fades(y * env * 1.2, 0.05, 0.3)

def crackle(r, dur=1.0, n=12):
    """api membakar: retakan kayu kecil acak."""
    t = np.arange(ns(dur)) / SR
    y = np.zeros(len(t))
    for _ in range(n):
        tk = r.uniform(0, dur - 0.1)
        k = int(tk * SR)
        y[k:k + ns(0.05)] += hp(r.standard_normal(ns(0.05)), 2500) * np.exp(-np.arange(ns(0.05)) / SR / 0.008) * r.uniform(0.3, 0.8)
    return fades(y, 0.005, 0.1)

def radio_static(r, dur=0.4):
    """statik radio 1930-an: desis putih + letupan."""
    t = np.arange(ns(dur)) / SR
    y = hp(r.standard_normal(len(t)), 1200) * 0.5
    for _ in range(4):
        tk = r.uniform(0, dur - 0.05)
        k = int(tk * SR)
        y[k:k + ns(0.02)] += r.standard_normal(ns(0.02)) * 0.8
    return fades(y, 0.005, 0.05)

def crowd(dur, r, voices=14, base=(110, 230), level=1.0):
    out = np.zeros((2, ns(dur)))
    for k in range(voices):
        b = r.uniform(*base)
        x = X.babble(dur, rng(int(r.integers(1 << 30))), b, r.uniform(0.95, 1.15), rate=r.uniform(3.5, 5.0), active=r.uniform(0.5, 0.8))
        out += pan(x, r.uniform(-0.8, 0.8))
    return out * level / np.sqrt(voices)

def gasp(t, r, n=14, g=1.0):
    for k in range(n):
        rr = rng(int(r.integers(1 << 30)))
        sfx("crowd", X.whoa(rr), t + rr.uniform(0, 0.35), rr.uniform(-0.8, 0.8), g * rr.uniform(0.5, 1.0))

r = R()
# ambience: angin ketinggian + murmur kerumunan di lapangan + dengung mesin
sfx("amb", env_cut(X.breeze(23.0, R(), level=0.8, gust=0.15), 0.4, 0.8), 0.0, 0.0, 0.5)
sfx("amb", env_cut(X.breeze(10.5, R(), level=1.1, gust=0.2, bright=1200), 0.4, 0.8), 10.8, 0.0, 0.45)
sfx("crowd", env_cut(crowd(23.0, R(), voices=12, level=0.5), 0.5, 0.8), 0.0)
sfx("amb", env_cut(X.breeze(9.5, R(), level=0.7, gust=0.1), 0.5, 0.8), 74.6, 0.0, 0.4)
sfx("amb", env_cut(X.bird_chirps(10.0, R()), 0.5, 0.8), 76.0, -0.2, 0.3)
# whoosh pada potongan besar
for f in CUTS:
    sfx("whoosh", X.whoosh(0.5, R(), peak=0.6, tail=0.2), f / FPS - 0.35, 0.0, 0.45)
cue(0.0, "ambience: angin + mesin + kerumunan lapangan")
# lounge: denting gelas + murmur pelan
sfx("glass", X.clink(R(), 1900, 0.12, 1.0), 25.9, 0.2, 0.5)
sfx("glass", X.clink(R(), 2400, 0.12, 1.0), 28.3, -0.2, 0.45)
sfx("crowd", env_cut(crowd(10.5, R(), voices=8, level=0.4), 0.5, 0.8), 23.5)
cue(25.9, "lounge: clink gelas 25.9 / 28.3")
# badai: angin membesar + hujan + guntur pada kilat
sfx("wind", X.breeze(9.5, R(), level=2.2, gust=0.5, bright=1400), 34.3, 0.0, 0.9)
sfx("wind", X.breeze(9.5, R(), level=1.6, gust=0.4, bright=2600), 34.3, 0.0, 0.55)
sfx("boom", boom(R(), d=3.2), LIGHTNING_T, 0.0, 1.0)
sfx("quake", rumble(R(), dur=2.5, f_lo=80), LIGHTNING_T + 0.4, 0.0, 0.8)
sfx("boom", boom(R(), d=2.4), 39.0, 0.0, 0.6)
gasp(35.4, R(), n=8, g=0.7)
cue(LIGHTNING_T, "badai: angin + hujan; guntur kilat 35.0; guntur kedua 39.0")
# tali tambat dilempar: whoosh + derit
sfx("whoosh", X.whoosh(1.0, R(), peak=0.5, f_lo=200, f_hi=1500, width=1.0), DOCK_T + 0.4, 0.0, 0.7)
sfx("wood", X.creak(1.4, R(), rate0=70, rate1=130), DOCK_T + 0.6, -0.2, 0.6)
cue(DOCK_T, "tambat: whoosh tali + creak")
# api kecil di ekor: retakan + desis gas, lalu membesar
rr = R()
for k in range(10):
    tk = FIRE_T0 + 0.3 + rr.uniform(0, 5.0)
    sfx("fire", crackle(R(), dur=0.4, n=6), tk, rr.uniform(-0.7, 0.7), rr.uniform(0.3, 0.6))
sfx("wind", X.breeze(6.0, R(), level=2.0, gust=0.5, bright=1100), FIRE_T0 + 1.0, 0.0, 0.8)
gasp(48.0, R(), n=10, g=0.9)
cue(FIRE_T0, "api: crackle + desis; gasp 48.0")
# runtuh: ledakan besar + kayu robek + kerumunan berteriak + langkah lari
sfx("boom", boom(R(), d=3.6), COLLAPSE_T, 0.0, 1.0)
sfx("wood", X.timber_tear(R(), dur=1.6), COLLAPSE_T + 0.2, 0.0, 0.9)
sfx("wood", X.creak(1.8, R(), rate0=60, rate1=110, scale=1.3), COLLAPSE_T + 0.5, 0.0, 0.7)
sfx("wind", X.breeze(8.0, R(), level=2.6, gust=0.6, bright=1200), COLLAPSE_T + 0.5, 0.0, 1.0)
gasp(54.5, R(), n=14, g=1.0)
rr = R()
for k in range(24):
    sfx("feet", X.boot(rr, hard=0.8), 55.0 + rr.uniform(0, 7.0), rr.uniform(-0.7, 0.7), 0.35)
sfx("crowd", env_cut(crowd(7.0, R(), voices=14, level=0.8), 0.3, 0.6), 54.5)
sfx("boom", boom(R(), d=2.6), 61.5, 0.0, 0.7)
cue(COLLAPSE_T, "runtuh: boom + timber tear; teriakan 54.5; langkah lari 55-62")
# siaran Morrison: statik radio berkala + desis
for tk in [64.2, 66.0, 67.2, 69.0, 71.0, 73.0]:
    sfx("radio", radio_static(R(), dur=0.35), tk, 0.1, 0.5)
gasp(MORRISON_OH + 0.4, R(), n=8, g=0.8)
cue(64.2, "siaran: statik radio; gasp 67.9")

# =====================================================================================================================
# MIX
# =====================================================================================================================
def load_voice():
    v, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav"))
    v = v.mean(0)
    if sr != SR:
        g = np.gcd(sr, SR)
        v = signal.resample_poly(v, SR // g, sr // g)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    return st(out)

def limiter(x, ceil_db=-1.5, look=0.003, rel=0.08):  # R: -1.2 → -1.5 (run pertama -1.21 dBTP, margin 0,01 dB terlalu tipis)
    c = dbg(ceil_db)
    peak = np.max(np.abs(x), axis=0)
    lk = ns(look)
    pk = np.maximum.accumulate(np.concatenate([peak[lk:], np.zeros(lk)])[::-1])[::-1] if False else ndimax(peak, lk)
    g = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    a = np.exp(-1.0 / (rel * SR))
    gs = np.empty_like(g)
    cur = 1.0
    for i in range(len(g)):
        cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * a
        gs[i] = cur
    return x * gs

def ndimax(p, w):
    from scipy.ndimage import maximum_filter1d
    return maximum_filter1d(p, size=2 * w + 1, mode="nearest")

words = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))
def duck_curve(depth=-3.0, pre=0.08, post=0.15):
    g = np.zeros(N)
    for w in words:
        a, b = ns(max(0, w["s"] - pre)), ns(min(DUR, w["e"] + post))
        g[a:b] = 1
    k = ns(0.12)
    g = np.convolve(g, np.ones(k) / k, mode="same")
    return dbg(depth * g)

voice = load_voice()
Lv = integrated(voice)
if not np.isfinite(Lv):
    # VO sunyi (tidak terjadi di Pompeii — VO asli ada); pakai -23 LUFS sebagai acuan standar mix skill
    Lv = -23.0
hall = make_ir(1.4, 5, pre=0.016, hf=1.4)
music = sum(B.tr.values())
music = music + 0.22 * convolve_st(music.mean(0), hall)[:, :N]
music = hp(music, 35, 2)
music *= dbg((Lv - 8.0) - integrated(music))
music *= duck_curve(-3.0)[None, :]
# musik merunduk saat Morrison berteriak "Oh, the humanity!" (67.2 - 69.2): hanya VO + statik yang terdengar
gate = np.ones(N); a, b = ns(67.2), ns(69.2); gate[a:b] = 0.3
gate[ns(66.9):a] = np.linspace(1, 0.3, a - ns(66.9)); gate[b:ns(69.5)] = np.linspace(0.3, 1, ns(69.5) - b)
music *= gate[None, :]
sfxbus = sum(S.values())
sfxbus = hp(sfxbus, 28, 2)
sfxbus *= dbg((Lv - 14.0) - integrated(sfxbus))
mix = voice + music + sfxbus
mix = limiter(mix)
fi, fo = ns(0.02), ns(1.2)
mix[:, :fi] *= np.linspace(0, 1, fi); mix[:, -fo:] *= np.linspace(1, 0, fo)
write_wav(os.path.join(OUT, "mix.wav"), mix)
write_wav(os.path.join(OUT, "stem_voice.wav"), voice)
write_wav(os.path.join(OUT, "stem_music.wav"), music)
write_wav(os.path.join(OUT, "stem_sfx.wav"), sfxbus)
rep = {"voice_LUFS": round(Lv, 2), "music_LUFS": round(integrated(music), 2), "sfx_LUFS": round(integrated(sfxbus), 2),
       "mix_LUFS": round(integrated(mix), 2), "mix_dBTP": round(float(true_peak(mix)), 2), "seconds": N / SR}
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# Hindenburg 1937 - sound cues\n\n")
    for t_, w in sorted(cues):
        f.write(f"- {t_:6.2f} s  {w}\n")
    f.write("\n## Loudness\n\n" + json.dumps(rep, indent=1) + "\n")
print(json.dumps(rep))
