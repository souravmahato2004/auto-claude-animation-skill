"""Vasa short: original music bed + synthesized SFX (skill templates/audio dsp/sfx_gen/instruments), voice untouched.
Run (venv): python projects/2026-12-05_vasa-ship-en/code/sound.py  ->  audio/mix.wav (-14 LUFS, voice on top)
"""
import os, sys, json
import numpy as np
sys.path.insert(0, os.path.expanduser('~/.claude/skills/cartoon-3d-short/templates/audio'))
from dsp import SR, ns, tt, rng, lp, hp, bp, dbg, place, st, pan, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st, fades
import sfx_gen as G
import instruments as I

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOTAL = 5030 / 60
N = ns(TOTAL)

# ---------------- voice (gain only) ----------------
os.system(f'ffmpeg -y -loglevel error -i "{P}/audio/vo.mp3" -ar {SR} -ac 2 "{P}/audio/vo48.wav"')
v, _ = read_wav(f'{P}/audio/vo48.wav') if isinstance(read_wav(f'{P}/audio/vo48.wav'), tuple) else (read_wav(f'{P}/audio/vo48.wav'), None)
v = np.asarray(v, dtype=np.float64)
if v.ndim == 1: v = np.stack([v, v])
if v.shape[0] != 2: v = v.T
voice = np.zeros((2, N)); voice[:, :min(N, v.shape[1])] = v[:, :N]
words = json.load(open(f'{P}/timing/words.json'))

# ---------------- SFX ----------------
fx = np.zeros((2, N))
r = rng(7)
def put(x, t, g=1.0, p=0.0):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = pan(x, p)
    place(fx, x, t, g)
def boom(rr):  # cannon: low thump + noise burst + tail
    n = ns(1.4); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * (55 * t + 30 * (1 - np.exp(-t * 18)) / 18)) * np.exp(-t * 5)
    nz = lp(rr.standard_normal(n), 900) * np.exp(-t * 9)
    return 0.8 * body + 0.5 * nz
def seg(gen, t0, t1, g, p=0.0):
    put(fades(gen(t1 - t0), 0.4, 0.6), t0, g, p)

seg(lambda d: G.water_bed(d, r, close=0.6), 0.0, 47.3, dbg(-14))          # harbour water
seg(lambda d: G.breeze(d, r, level=0.6), 0.0, 47.3, dbg(-20))
put(G.wood_crack(r), 3.12, dbg(-6)); put(G.creak(1.2, r), 3.2, dbg(-8))
put(G.splash_big(r), 3.95, dbg(-4)); seg(lambda d: G.bubbles(d, r, 30), 4.2, 5.2, dbg(-10))
put(G.whoosh(0.5, r), 5.0, dbg(-10))
seg(lambda d: G.babble(d, r, 150, 1.0), 5.3, 12.0, dbg(-16))
for k in range(5): put(G.hurrah(r, 140 + 25 * k, 1.0, kid=k == 4), 11.0 + 0.08 * k, dbg(-12), -0.6 + 0.3 * k)
for k in range(6): put(G.push_thump(r), 13.32 + 0.07 * k, dbg(-12), -0.5 + 0.2 * k)
put(G.creak(0.8, r, rate0=50, rate1=70), 13.62, dbg(-12))
put(G.hurrah(r, 120, 0.9), 15.1, dbg(-14))
for k in range(int((23.78 - 19.1) / 0.11)): put(G.stroll_step(r, scuff=0.3), 19.1 + k * 0.11 + 0.02 * r.standard_normal(), dbg(-16), 0.6 * np.sin(k / 4))
for t0 in (21.6, 22.6, 23.4): put(G.creak(0.9, r), t0, dbg(-9))
put(G.push_thump(r), 23.78, dbg(-10))
put(G.flag_flutter(2.4, r), 30.5, dbg(-12)); put(G.whoosh(1.0, r, peak=0.4), 30.55, dbg(-12))
for k in range(11): put(boom(r), 31.32 + 0.06 * k, dbg(-7 - k * 0.4), -0.7 + 0.13 * k)
put(G.creak(1.4, r), 32.3, dbg(-12))
put(G.breeze(1.6, r, level=1.6, gust=0.5), 33.7, dbg(-8)); put(G.creak(1.0, r), 34.2, dbg(-9))
put(G.breeze(1.6, r, level=2.0, gust=0.6), 37.15, dbg(-7)); put(G.creak(1.2, r), 37.3, dbg(-8))
for k in range(10): put(G.splash_big(r), 38.4 + 0.33 * k, dbg(-18), -0.6 + 0.12 * k)
put(G.wood_crack(r), 41.2, dbg(-9)); put(G.splash_big(r), 41.6, dbg(-3)); seg(lambda d: G.bubbles(d, r, 40), 41.8, 43.2, dbg(-9))
put(I.glock(I.m2f(84), 0.6, r), 44.2, dbg(-12))
for k in range(8): put(G.stroll_step(r), 45.7 + 0.42 * k, dbg(-16))
put(G.whoosh(0.8, r), 47.2, dbg(-12)); put(G.breeze(1.2, r, level=1.4), 49.7, dbg(-10))
for t0 in (51.72, 52.0, 53.68, 53.94): put(I.timpani(55, 0.8, r), t0, dbg(-9))
put(G.push_thump(r), 58.0, dbg(-8))
for k in range(6): put(G.push_thump(r), 58.75 + 0.09 * k + 0.03 * k * k, dbg(-6 - k), 0.2)
put(G.creak(1.2, r), 63.6, dbg(-8)); put(G.splash_big(r), 64.3, dbg(-6))
seg(lambda d: lp(G.water_bed(d, r, close=1.0), 600), 64.4, 75.2, dbg(-10))
seg(lambda d: G.bubbles(d, r, 8), 64.4, 75.2, dbg(-16))
put(G.creak(2.0, r, rate0=40, rate1=60), 68.6, dbg(-8)); put(G.whoosh(1.6, r, f_lo=150, f_hi=700), 68.7, dbg(-8))
put(I.glock(I.m2f(79), 0.5, r), 73.9, dbg(-14)); put(I.glock(I.m2f(86), 0.5, r), 74.05, dbg(-14))
seg(lambda d: G.babble(d, r, 170, 1.0), 75.3, TOTAL, dbg(-20))
put(G.applause(3.0, r, people=30), 81.6, dbg(-16))

# ---------------- music (original, D dorian, 100 bpm) ----------------
mus = np.zeros((2, N)); B = 0.6
def mput(x, t, g=1.0, p=0.0):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = pan(x, p)
    place(mus, x, t, g)
D = 50  # D3
chords = {'Dm': [0, 3, 7], 'C': [-2, 2, 5], 'Bb': [-4, 0, 5], 'F': [3, 7, 10], 'Am': [7, 10, 14], 'G': [5, 9, 12]}
tune = [12, 10, 12, 15, 14, 12, 10, 7, 9, 10, 12, 10, 7, 5, 7, 7]
def section(t0, t1, prog, kind, gain):
    t = t0; i = 0
    while t < t1 - 0.05:
        c = chords[prog[(i // 4) % len(prog)]]
        if i % 4 == 0: mput(I.pad([I.m2f(D + n) for n in c], min(4 * B, t1 - t), 0.4 if kind != 'night' else 0.3, r, warm=700 if kind == 'deep' else 1100), t, gain * 0.7)
        if kind in ('jaunty', 'proud'):
            mput(I.pluck(I.m2f(D - 12 + c[0] + (7 if i % 2 else 0)), 0.6, r), t, gain * 0.9, -0.3)
            mput(I.pluck(I.m2f(D + 12 + tune[i % 16]), 0.55, r, bright=0.6), t + (B / 2 if i % 3 == 2 else 0), gain * 0.7, 0.3)
            if kind == 'proud' and i % 2 == 0: mput(I.snare(0.25, r), t + B, gain * 0.5)
        elif kind == 'night':
            if i % 2 == 0: mput(I.vibes(I.m2f(D + 12 + tune[(i // 2) % 16]), 0.45, r), t, gain * 0.8, 0.2)
        elif kind == 'tense':
            mput(I.pluck(I.m2f(D - 12 + c[0]), 0.7, r, bright=0.2), t, gain, -0.2)
            if i % 4 == 2: mput(I.timpani(I.m2f(D - 12), 0.4, r), t, gain * 0.6)
        elif kind == 'deep':
            if i % 4 == 0: mput(I.musicbox(I.m2f(D + 24 + tune[(i // 4) % 16]), 0.35, r), t, gain * 0.6)
        t += B; i += 1
section(0.0, 5.2, ['Dm', 'Bb', 'C', 'Dm'], 'proud', dbg(-10))
section(5.4, 21.2, ['Dm', 'C', 'Bb', 'C'], 'jaunty', dbg(-11))
section(21.2, 33.1, ['Dm', 'Am', 'Bb', 'C'], 'jaunty', dbg(-12))
section(33.1, 47.3, ['Dm', 'Bb', 'Dm', 'C'], 'tense', dbg(-11))
section(47.4, 64.4, ['Dm', 'F', 'C', 'G'], 'night', dbg(-11))
section(64.4, 75.1, ['Dm', 'Am', 'Bb', 'F'], 'deep', dbg(-10))
section(75.1, TOTAL, ['F', 'C', 'Dm', 'Bb'], 'proud', dbg(-10))
mput(I.cymbal(0.5, r), 5.2, dbg(-14))
mus = convolve_st(mus, make_ir(1.4, 3))[:, :N]

# ---------------- mix ----------------
# duck the bed under speech (-4 dB), keep the voice untouched
duck = np.ones(N)
for w in words:
    a, b = ns(max(0, w['start'] - 0.08)), ns(min(TOTAL, w['end'] + 0.15)); duck[a:b] = dbg(-4)
from scipy.ndimage import uniform_filter1d
duck = uniform_filter1d(duck, ns(0.12))
def at_lufs(x, target):
    cur = integrated(x); return x * dbg(target - cur), cur
vI = integrated(voice)
mus2, _ = at_lufs(mus * duck, vI - 12.0)
fx2, _ = at_lufs(fx * duck, vI - 10.0)
mix = voice + mus2 + fx2
from scipy.ndimage import maximum_filter1d
def limit(x, ceil=dbg(-1.5), look=0.004, rel=0.08):
    env = maximum_filter1d(np.abs(x).max(axis=0), ns(look) * 2 + 1)
    gr = np.minimum(1.0, ceil / np.maximum(env, 1e-9))
    a = np.exp(-1 / (rel * SR)); out = gr.copy()
    for i in range(1, len(out)): out[i] = min(gr[i], a * out[i - 1] + (1 - a) * gr[i])  # instant attack, slow release
    out = np.minimum.accumulate(out[::-1])[::-1] * 0 + out
    return x * out
g = 0.0
for _ in range(4):
    d = -14.0 - integrated(mix); g += d; mix = limit(mix * dbg(d))
tp = true_peak(mix)
if tp > -1.0: mix *= dbg(-1.0 - tp)
write_wav(f'{P}/audio/mix.wav', mix.T if mix.shape[0] == 2 and False else mix)
print('voice gain dB', round(g, 2), 'mix LUFS', round(integrated(mix), 2), 'TP', round(true_peak(mix), 2))
