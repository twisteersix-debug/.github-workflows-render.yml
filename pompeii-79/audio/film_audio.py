# Soundtrack film Pompeii 79 M (16:9): original score + synthesized SFX + voice-over Indonesia,
# semua ditempel ke konstanta gambar src/videos/pompeii-79/story.ts (cerminkan di bawah;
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

FPS, TOTAL = 30, 2859
DUR = TOTAL / FPS
N = ns(DUR)
F = I.m2f
R0 = rng(79)
def R():
    return rng(int(R0.integers(1 << 30)))

# ---------------- picture constants (story.ts / cast.ts) ----------------
SHOT_A = {1: 0, 2: 148, 3: 227, 4: 410, 5: 593, 6: 760, 7: 951, 8: 1150, 9: 1412, 10: 1600, 11: 1828, 12: 2000, 13: 2167, 14: 2350, 15: 2521, 16: 2700}
FLASH = 219 / FPS
ERUPT_T0 = 31.7
COLLAPSE_T = 51.0
SURGE_T0, SURGE_HIT = 61.0, 67.2
QUAKE = [24.6, 25.4, 29.5]
PLINY_T, ELDER_T, RUIN_T = 75.24, 80.3, 88.12
CUTS = [148, 227, 410, 593, 680, 760, 951, 1050, 1150, 1260, 1412, 1500, 1600, 1700, 1828, 1910, 2000, 2167, 2260, 2350, 2440, 2521, 2610, 2700, 2790]

cues = []
def cue(t, what):
    cues.append((t, what))

# =====================================================================================================================
# MUSIC: tema orisinal A minor (100 bpm) — pagi yang tenang di Pompeii, lalu gelisah, letusan,
# hujan batu, awan panas (turun kromatik), keheningan sebelum Plinius, dan penutup hangat.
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
Q = 0.6
# theme: (beat offset in quarters, length in quarters, midi) — A minor
THEME = [(0, 1, 69), (1, 1, 72), (2, 2, 76),
         (4, 1, 77), (5, .5, 76), (5.5, .5, 74), (6, 1, 72), (7, 1, 71),
         (8, 1, 69), (9, 1, 72), (10, 1, 76), (11, 1, 81),
         (12, 2, 79), (14, 2, 76),
         (16, 1, 77), (17, 1, 76), (18, 1, 74), (19, 1, 77),
         (20, 1, 76), (21, 1, 72), (22, 2, 69),
         (24, 1, 71), (25, 1, 74), (26, .5, 72), (26.5, .5, 71), (27, 1, 69),
         (28, 4, 69)]
CHORDS = ["Am", "F", "C", "G", "Am", "F", "C", "G"]  # one per bar
CH = {"Am": [45, 52, 57, 60], "F": [41, 53, 57, 60], "C": [48, 55, 60, 64], "G": [43, 55, 59, 62],
      "Em": [40, 52, 55, 59], "Dm": [50, 57, 62, 65], "E": [40, 56, 59, 64]}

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

# 1 hook (0 - 7.3): tema pembuka, crash pada kilat
theme(0.15, range(1, 4), vel=0.78, glock=False)
B.add("perc", I.cymbal(0.7, R(), 2.8), FLASH, 0.0)
cue(0.15, "music: tema Pompeii (A minor, 100 bpm), bars 1-3; crash pada flash 7.3")
# 2 latar (7.56 - 19.64): tema hangat, pizzicato ringan pasar
theme(7.6, range(4, 7), vel=0.72, glock=True)
for k in range(10):
    B.add("pizz", I.pluck(F([69, 72, 76, 72][k % 4]), 0.4, R(), dur=0.5, bright=0.4), 9.0 + k * 0.9, -0.2 if k % 2 else 0.2)
cue(7.6, "music: tema hangat pasar; pizzicato ringan")
# 3 peringatan (19.76 - 31.26): pizzicato gelisah, timpani pada tiap guncangan gempa
t = 19.9
while t < 31.2:
    i = int(round((t - 19.9) / 0.3))
    m = [45, 52, 57, 52, 48, 52][i % 6] + (12 if i % 12 >= 6 else 0)
    v = 0.4 + 0.3 * min(1, max(0, (t - 24) / 7))
    B.add("pizz", I.pluck(F(m), v, R(), dur=0.6, bright=0.45), t, -0.25 if i % 2 else 0.25)
    t += 0.3
for k, tq in enumerate(QUAKE):
    B.add("perc", I.timpani(F(36 + k * 2), 0.6 + 0.1 * k, R(), dur=1.8), tq, 0.0)
B.add("pad", I.pad([F(45), F(52), F(57)], 31.2 - 24.0, 0.32, R(), att=2.0, rel=0.08, trem=TR(7.0)), 24.0)
cue(19.9, "music: pizzicato gelisah; timpani gempa 24.6 / 25.4 / 29.5")
# 4 letusan (31.7 - 46.78): dentuman, tremolo pad, stab kuningan
B.add("pad", I.pad([F(41), F(48), F(53), F(57)], 4.5, 0.5, R(), att=0.25, rel=0.4, trem=TR(9.0)), 31.7)
B.add("lead", I.brass(F(69), 0.5, 0.8, R(), kind="stab"), 32.6, 0.0)
B.add("lead", I.brass(F(64), 0.5, 0.8, R(), kind="stab"), 33.4, 0.0)
B.add("pad", I.pad([F(45), F(52), F(57), F(60)], 3.0, 0.45, R(), att=0.3, rel=0.4, trem=TR(8.0)), 40.2)
cue(31.7, "music: tremolo letusan; stab 32.6 / 33.4")
# 5 hujan batu (47.08 - 60.36): ketukan cepat + timpani pada atap runtuh 51.0
t = 47.2
while t < 60.2:
    B.add("perc", I.snare(0.3, R(), dur=0.08), t, 0.2 if int(t * 3) % 2 else -0.2)
    t += 0.22
B.add("perc", I.timpani(F(38), 0.9, R(), dur=2.0), COLLAPSE_T, 0.0)
B.add("perc", I.cymbal(0.4, R(), 0.8), COLLAPSE_T, 0.0)
cue(47.2, "music: ketukan hujan batu; timpani atap runtuh 51.0")
# 6 awan panas (60.92 - 72.22): turun kromatik di kuningan rendah + roll timpani
for k, m in enumerate([57, 56, 55, 54, 53, 52, 51, 50]):
    B.add("low", I.brass(F(m), 0.8, 0.7, R(), kind="tuba"), 61.0 + k * 0.85, -0.1)
    B.add("horns", I.brass(F(m + 12), 0.8, 0.4, R(), kind="horn"), 61.0 + k * 0.85, 0.2)
for (tt_, v) in I.snare_roll(66.0, 68.5, 0.2, 0.7, R(), rate=22.0):
    B.add("perc", I.timpani(F(38), v * 0.5, R(), dur=0.5), tt_, 0.0)
B.add("perc", I.cymbal(0.65, R(), 2.4), 68.5, 0.0)
B.add("low", I.brass(F(38), 1.6, 0.7, R(), kind="tuba", fall=-2.0), 68.5, 0.0)
cue(61.0, "music: turun kromatik awan panas; crash 68.5")
# 7 saksi (72.22 - 84.04): music-box tenang untuk Plinius menulis + panggilan lembut saat kapal berlayar
PLINY_Q = 0.3
pliny_tune = [69, 72, 76, 79, 76, 72, 74, 71, 69, 72, 76, 81, 79, 76, 74, 72]
for k in range(32):
    tk = 72.6 + k * PLINY_Q
    if tk > 83.8:
        break
    m = pliny_tune[k % 16]
    B.add("box", I.musicbox(F(m + 12), 0.5, R(), dur=1.0), tk, 0.15)
    if k % 4 == 0:
        B.add("pizz", I.pluck(F([45, 52, 57][(k // 4) % 3]), 0.4, R(), dur=0.5, bright=0.35), tk, -0.15)
B.add("lead", I.brass(F(69), 0.25, 0.65, R(), kind="horn"), ELDER_T, 0.1)
B.add("lead", I.brass(F(76), 0.6, 0.7, R(), kind="horn"), ELDER_T + 0.3, 0.1)
cue(72.6, "music: music-box Plinius; panggilan kapal 80.3")
# 8 penutup (84.54 - 95.2): tema reprise hangat + kadens akhir
B.add("pad", I.pad([F(45), F(52), F(57), F(60)], 2.6, 0.45, R(), att=0.8, rel=0.5), 84.6)
for k, m in enumerate([69, 72, 76, 81, 76, 72]):
    B.add("glock", I.glock(F(m + 12), 0.45, R()), 84.8 + k * 0.38, 0.25)
theme(87.6, range(1, 4), vel=0.76, glock=True)
for m in CH["Am"]:
    B.add("horns", I.brass(F(m), 1.8, 0.6, R(), kind="horn"), 94.55, 0.0)
B.add("low", I.brass(F(33), 1.8, 0.7, R(), kind="tuba"), 94.5, 0.0)
for (tt_, v) in I.snare_roll(93.8, 94.5, 0.2, 0.6, R(), rate=24.0):
    B.add("perc", I.timpani(F(33), v * 0.5, R(), dur=0.4), tt_, 0.0)
B.add("perc", I.cymbal(0.6, R(), 2.0), 94.5, 0.0)
cue(87.6, "music: finale tema; kadens akhir 94.5")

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
    """dentuman dalam (letusan): thump + burst + rumble panjang."""
    t = np.arange(ns(d)) / SR
    thump = np.sin(2 * np.pi * np.cumsum(28 + 55 * np.exp(-t / 0.08)) / SR) * np.exp(-t / 0.4)
    burst = lp(r.standard_normal(len(t)), 800, 2) * np.exp(-t / 0.2) * 0.8
    crack = hp(r.standard_normal(len(t)), 2000) * np.exp(-t / 0.015) * 0.5
    rumble = lp(r.standard_normal(len(t)), 120, 2) * np.exp(-t / 1.4) * 1.0
    return fades(thump * 1.3 + burst + crack + rumble, 0.0005, 0.3)

def rumble(r, dur=2.0, f_lo=90):
    """gemuruh tanah (gempa): noise low-pass dengan attack lambat."""
    t = np.arange(ns(dur)) / SR
    y = lp(r.standard_normal(len(t)), f_lo, 2)
    env = np.minimum(1.0, t / 0.3) * np.exp(-t / (dur * 0.55))
    return fades(y * env * 1.2, 0.05, 0.3)

def thock(r, f=180.0, d=0.25):
    t = np.arange(ns(d)) / SR
    y = np.sin(2 * np.pi * f * t * (1 + 0.3 * np.exp(-t / 0.01))) * np.exp(-t / 0.05) + bp(r.standard_normal(len(t)), 300, 2500, 1) * np.exp(-t / 0.008) * 0.5
    return fades(y, 0.0003, 0.03)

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
# ambience: pagi di pasar (murmur + burung), angin, air teluk di Misenum
sfx("amb", env_cut(X.breeze(31.0, R(), level=0.7, gust=0.1), 0.4, 0.8), 0.0, 0.0, 0.5)
sfx("amb", env_cut(X.bird_chirps(18.0, R()), 0.4, 0.8), 1.0, 0.3, 0.4)
sfx("crowd", env_cut(crowd(19.5, R(), voices=12, level=0.5), 0.5, 0.8), 0.0)
sfx("amb", env_cut(X.water_bed(12.0, R(), close=0.4, slosh_rate=0.5), 0.5, 0.8), 72.2, 0.0, 0.55)
sfx("amb", env_cut(X.breeze(12.0, R(), level=0.7, gust=0.1), 0.5, 0.8), 72.2, 0.0, 0.45)
sfx("amb", env_cut(X.bird_chirps(10.0, R()), 0.5, 0.8), 84.6, -0.2, 0.35)
sfx("amb", env_cut(X.breeze(10.5, R(), level=0.6, gust=0.08), 0.5, 0.8), 84.6, 0.0, 0.4)
# whoosh pada potongan besar
for f in CUTS:
    sfx("whoosh", X.whoosh(0.5, R(), peak=0.6, tail=0.2), f / FPS - 0.35, 0.0, 0.45)
sfx("whoosh", X.whoosh(1.2, R(), peak=0.45), FLASH - 0.6, 0.0, 0.8)
cue(FLASH, "flash: whoosh + crash")
# gempa: gemuruh + derit kayu pada tiap guncangan
for tq in QUAKE:
    sfx("quake", rumble(R(), dur=1.8, f_lo=90), tq - 0.2, 0.0, 0.9)
    sfx("wood", X.creak(1.2, R(), rate0=70, rate1=130), tq, -0.2, 0.6)
gasp(25.0, R(), n=6, g=0.6)
cue(24.6, "gempa: rumble + creak x3")
# letusan: dentuman besar + angin membesar
sfx("boom", boom(R(), d=3.2), ERUPT_T0, 0.0, 1.0)
sfx("wind", X.breeze(4.0, R(), level=2.0, gust=0.5, bright=1400), ERUPT_T0 - 0.3, 0.0, 0.9)
sfx("wind", X.whoosh(2.0, R(), peak=0.5, f_lo=150, f_hi=1200, width=1.0), ERUPT_T0 + 0.2, 0.0, 0.8)
gasp(35.9, R(), n=12, g=0.9)
cue(ERUPT_T0, "letusan: boom + angin; gasp 35.9")
# hujan batu: ketukan batu apung + atap runtuh
rr = R()
for k in range(46):
    tk = 47.2 + rr.uniform(0, 12.8)
    sfx("stone", thock(R(), 300 + rr.uniform(0, 300), 0.12), tk, rr.uniform(-0.7, 0.7), rr.uniform(0.25, 0.5))
sfx("wood", X.timber_tear(R(), dur=1.4), COLLAPSE_T, 0.0, 0.8)
sfx("wood", X.creak(1.6, R(), rate0=60, rate1=110, scale=1.3), COLLAPSE_T + 0.3, 0.0, 0.7)
gasp(50.3, R(), n=8, g=0.7)
cue(47.2, "hujan batu: 46 ketukan; atap runtuh 51.0")
# warga melarikan diri: langkah cepat + murmur panik
rr = R()
for k in range(30):
    sfx("feet", X.boot(rr, hard=0.8), 53.5 + rr.uniform(0, 6.5), rr.uniform(-0.7, 0.7), 0.35)
sfx("crowd", env_cut(crowd(6.5, R(), voices=12, level=0.7), 0.3, 0.6), 53.5)
# awan panas: whoosh besar + angin membesar, lalu hening
sfx("wind", X.breeze(5.0, R(), level=2.6, gust=0.6, bright=1200), SURGE_T0 - 0.5, 0.0, 1.0)
sfx("wind", X.whoosh(3.0, R(), peak=0.6, f_lo=120, f_hi=1000, width=1.2), SURGE_HIT - 0.8, 0.0, 1.0)
sfx("boom", boom(R(), d=2.4), SURGE_HIT, 0.0, 0.8)
gasp(64.3, R(), n=12, g=0.9)
cue(SURGE_T0, "awan panas: angin + whoosh; boom saat tiba 67.2")
# Misenum: ombak + dayung kapal berlayar
sfx("water", env_cut(X.water_bed(4.0, R(), close=0.8, slosh_rate=1.2), 0.3, 0.6), 80.0, 0.0, 0.6)
sfx("water", X.splash_big(R()), 80.3, 0.0, 0.4)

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

def limiter(x, ceil_db=-1.2, look=0.003, rel=0.08):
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
# hening sejenak saat potong ke Misenum (72.3 - 73.8): hanya VO + ombak yang terdengar
gate = np.ones(N); a, b = ns(72.3), ns(73.8); gate[a:b] = 0; gate[ns(72.0):a] = np.linspace(1, 0, a - ns(72.0))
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
    f.write("# Pompeii 79 M - sound cues\n\n")
    for t_, w in sorted(cues):
        f.write(f"- {t_:6.2f} s  {w}\n")
    f.write("\n## Loudness\n\n" + json.dumps(rep, indent=1) + "\n")
print(json.dumps(rep))
