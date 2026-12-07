"""Microwave short: original music bed + synthesized SFX (skill templates/audio dsp/sfx_gen/instruments), voice untouched.
Run (venv): python projects/2026-12-05_vasa-ship-en/code/sound.py  ->  audio/mix.wav (-14 LUFS, voice on top)
"""
import os, sys, json
import numpy as np
sys.path.insert(0, os.path.expanduser('~/.claude/skills/cartoon-3d-short/templates/audio'))
from dsp import SR, ns, tt, rng, lp, hp, bp, dbg, place, st, pan, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st, fades
import sfx_gen as G
import instruments as I

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOTAL = 2916 / 60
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
r = rng(23)
def _put(x, t, g=1.0, p=0.0):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = pan(x, p)
    place(fx, x, t, g)
def put(x, t, g=1.0, p=0.0): _put(x, t, g, p)
def seg(gen, t0, t1, g, p=0.0):
    t1 = min(t1, TOTAL)
    if t1 - t0 > 0.15: _put(fades(gen(t1 - t0), 0.3, 0.5), t0, g, p)
def tone(f, dur, rr=None, att=0.005, dec=8.0, kind='sine'):
    n = ns(dur); t = np.arange(n) / SR
    w = np.sin(2 * np.pi * f * t) if kind == 'sine' else np.sign(np.sin(2 * np.pi * f * t)) * 0.5
    return w * np.minimum(1, t / att) * np.exp(-t * dec)
def hiss(dur, rr, f=2500):
    n = ns(dur); t = np.arange(n) / SR
    return hp(rr.standard_normal(n), f) * np.minimum(1, t / 0.01) * np.exp(-t * 5)
def roar(dur, rr):
    n = ns(dur); t = np.arange(n) / SR
    env = np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.6)
    return (lp(rr.standard_normal(n), 300) * 2.5 + bp(rr.standard_normal(n), 300, 1500) * 0.6) * env
def rumble(dur, rr, f=40):
    n = ns(dur); t = np.arange(n) / SR
    return (lp(rr.standard_normal(n), 110) * 3 + 0.5 * np.sin(2 * np.pi * f * t)) * np.minimum(1, t / 0.1) * np.exp(-t * 1.2)
def click(rr):
    n = ns(0.03); t = np.arange(n) / SR
    return hp(rr.standard_normal(n), 3000) * np.exp(-t * 200)
def sweep(dur, f0, f1):
    n = ns(dur); t = np.arange(n) / SR; f = f0 * (f1 / f0) ** (t / dur)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.08)

# 1: chocolate melts (soft sizzle), 2: kitchen microwave hum + ding + globe sparkle
put(G.whoosh(0.9, r, peak=0.4, f_lo=300, f_hi=1500), 0.0, dbg(-14))
put(hiss(0.8, r, 3000), 0.86, dbg(-20)); put(sweep(0.5, 900, 300), 2.1, dbg(-22))
seg(lambda d: rumble(d, r, 60) * 0.3 + tone(120, d, dec=0.01) * 0.2, 2.9, 4.6, dbg(-18))
put(I.glock(I.m2f(88), 1.2, r), 4.04, dbg(-10)); put(I.glock(I.m2f(88), 1.2, r), 4.24, dbg(-14))
for k, m in enumerate([84, 88, 91]): put(I.glock(I.m2f(m), 0.5, r), 4.68 + 0.08 * k, dbg(-18))
# 3: lab, magnetron buzz from "testing" to the end of the lab shots
put(G.whoosh(0.5, r), 6.2, dbg(-16))
n = ns(23.0); tb = np.arange(n) / SR
buzz = (np.sign(np.sin(2 * np.pi * 120 * tb)) * 0.15 + np.sin(2 * np.pi * 240 * tb) * 0.2) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * tb))
put(fades(lp(buzz, 900), 0.4, 0.6), 8.6, dbg(-30))
put(I.triangle(0.4, r), 8.98, dbg(-18)); put(sweep(0.5, 500, 1500), 10.78, dbg(-22)); put(I.glock(I.m2f(84), 0.5, r), 10.9, dbg(-16))
# 4: "sticky" boing; 5: "melted" drip, "room" cool tone, "hot" buzzer
put(sweep(0.35, 300, 700), 14.88, dbg(-16)); put(I.pluck(I.m2f(79), 0.5, r, dur=0.3), 15.0, dbg(-16))
for k in range(3): put(tone(900 - 200 * k, 0.12, dec=25), 17.4 + 0.2 * k, dbg(-20))
put(I.vibes(I.m2f(72), 0.4, r, dur=0.8), 18.36, dbg(-18)); put(tone(160, 0.3, dec=6, kind='square'), 18.9, dbg(-24))
# 6: popcorn pops
for k in range(30): put(click(r) * 3, 21.85 + 0.035 * k + 0.03 * r.standard_normal(), dbg(-14 - 4 * r.random()), 0.6 * (r.random() - 0.5))
put(G.push_thump(r), 21.9, dbg(-16))
# 7: egg wobble, splat, "face" squelch
for k in range(6): put(tone(600 + 80 * (k % 2), 0.08, dec=30), 24.96 + 0.1 * k, dbg(-22))
put(G.push_thump(r), 25.62, dbg(-8)); put(hiss(0.4, r, 1200), 25.62, dbg(-12)); put(sweep(0.25, 500, 150), 26.88, dbg(-14))
# 8: wave whoosh, question chime, fire whoosh + X buzz
put(G.whoosh(0.7, r, peak=0.4, f_lo=400, f_hi=2500), 28.4, dbg(-14)); put(I.glock(I.m2f(81), 0.5, r), 27.96, dbg(-16))
put(roar(0.6, r), 30.4, dbg(-18)); put(tone(110, 0.3, dec=6, kind='square'), 30.6, dbg(-22))
# 9: microwave beam hum, molecule jitter
seg(lambda d: sweep(d, 200, 600) * 0.4, 31.6, 35.6, dbg(-22))
for k in range(36): put(click(r), 33.74 + 0.05 * k, dbg(-24), 0.6 * (r.random() - 0.5))
put(I.triangle(0.4, r), 35.34, dbg(-16))
# 10: hand rubbing swish, warm chime
for k in range(14): put(hp(r.standard_normal(ns(0.1)), 1500) * np.hanning(ns(0.1)), 35.9 + 0.1 * k, dbg(-20), 0.2 * (-1) ** k)
put(I.vibes(I.m2f(77), 0.4, r, dur=1.0), 37.42, dbg(-14))
for k in range(5): put(I.glock(I.m2f(84 + 2 * k), 0.3, r), 38.76 + 0.08 * k, dbg(-20))
# 11: big oven thunk + measuring sweep + piano thud
put(sweep(0.8, 200, 800), 41.62, dbg(-20)); put(G.push_thump(r), 43.38, dbg(-6)); put(I.timpani(45, 0.8, r), 43.38, dbg(-12))
# 12: pop on "counter", ding, sparkle on "snack"
put(G.whoosh(0.5, r), 44.0, dbg(-16)); put(I.pluck(I.m2f(84), 0.5, r, dur=0.3), 45.1, dbg(-14))
put(I.glock(I.m2f(88), 1.2, r), 45.92, dbg(-10))
for k, m in enumerate([76, 79, 84, 88, 91]): put(I.glock(I.m2f(m), 0.5, r), 47.16 + 0.07 * k, dbg(-14))

# ---------------- music (original, F major-ish, 100 bpm, light lab plucks) ----------------
mus = np.zeros((2, N)); B = 0.6
def mput(x, t, g=1.0, p=0.0):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = pan(x, p)
    place(mus, x, t, g)
D = 50
chords = {'Dm': [0, 3, 7], 'C': [-2, 2, 5], 'Bb': [-4, 0, 5], 'F': [3, 7, 10], 'Am': [7, 10, 14], 'Gm': [5, 8, 12]}
tune = [12, 15, 14, 12, 10, 12, 7, 10, 12, 15, 17, 15, 14, 12, 10, 7]
def section(*a): _section(*a)
def _section(t0, t1, prog, kind, gain):
    t = t0; i = 0
    while t < t1 - 0.05:
        c = chords[prog[(i // 4) % len(prog)]]
        if i % 4 == 0: mput(I.pad([I.m2f(D + n) for n in c], min(4 * B, t1 - t), 0.4 if kind != 'night' else 0.3, r, warm=800 if kind in ('night', 'tense') else 1200), t, gain * 0.7)
        if kind == 'jaunty':
            mput(I.pluck(I.m2f(D - 12 + c[0] + (7 if i % 2 else 0)), 0.6, r), t, gain * 0.9, -0.3)
            mput(I.vibes(I.m2f(D + 12 + tune[i % 16]), 0.4, r, dur=0.8), t + (B / 2 if i % 3 == 2 else 0), gain * 0.6, 0.3)
            if i % 2 == 1: mput(I.brush(0.3, r), t, gain * 0.5)
        elif kind == 'tense':
            mput(I.pluck(I.m2f(D - 12 + c[0]), 0.7, r, bright=0.2), t, gain, -0.2)
            if i % 4 == 2: mput(I.timpani(I.m2f(D - 12), 0.4, r), t, gain * 0.6)
        elif kind == 'night':
            if i % 2 == 0: mput(I.musicbox(I.m2f(D + 12 + tune[(i // 2) % 16]), 0.4, r), t, gain * 0.8, 0.2)
        t += B; i += 1
section(0.0, 6.2, ['F', 'C', 'Dm', 'Bb'], 'jaunty', dbg(-12))
section(6.2, 23.4, ['Dm', 'F', 'C', 'Bb'], 'jaunty', dbg(-11))
section(23.4, 31.2, ['Dm', 'Bb', 'Gm', 'Am'], 'tense', dbg(-11))
section(31.2, 40.2, ['F', 'C', 'Dm', 'Bb'], 'night', dbg(-11))
section(40.2, TOTAL, ['F', 'C', 'Bb', 'F'], 'jaunty', dbg(-11))
mus = convolve_st(mus, make_ir(1.6, 3))[:, :N]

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
