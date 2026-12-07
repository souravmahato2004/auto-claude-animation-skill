"""Sticky-note short: original music bed + synthesized SFX (skill templates/audio dsp/sfx_gen/instruments), voice untouched.
Run (venv): python projects/2026-12-05_vasa-ship-en/code/sound.py  ->  audio/mix.wav (-14 LUFS, voice on top)
"""
import os, sys, json
import numpy as np
sys.path.insert(0, os.path.expanduser('~/.claude/skills/cartoon-3d-short/templates/audio'))
from dsp import SR, ns, tt, rng, lp, hp, bp, dbg, place, st, pan, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st, fades
import sfx_gen as G
import instruments as I

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOTAL = 3330 / 60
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

def paper(rr, dur=0.25):
    n = ns(dur); tb = np.arange(n) / SR
    return bp(rr.standard_normal(n), 1500, 6000) * np.minimum(1, tb / 0.01) * np.exp(-tb * 12)
def pop_(f=900): return sweep(0.08, f, f * 1.8) * 0.6
# 1-2: paper slides off ("bad"), sad horn; notes pop on the wall
put(G.whoosh(0.5, r), 0.0, dbg(-16)); put(paper(r, 0.6), 1.55, dbg(-12)); put(sweep(0.5, 600, 200), 1.9, dbg(-20))
for k in range(24): put(pop_(700 + 40 * (k % 9)), 2.36 + 0.08 * k, dbg(-22), 0.6 * (r.random() - 0.5))
put(I.glock(I.m2f(84), 0.5, r), 3.3, dbg(-14)); put(I.glock(I.m2f(88), 0.5, r), 4.68, dbg(-14))
# 3: lab bubbling, "super-strong" brass hit
seg(lambda d: (lp(r.standard_normal(ns(d)), 400) * 0.3), 5.6, 12.0, dbg(-28))
for k in range(18): put(tone(500 + 300 * r.random(), 0.05, dec=40), 6.0 + 0.32 * k, dbg(-28))
put(I.brass(I.m2f(55), 0.4, 0.6, r, kind='tuba'), 11.12, dbg(-14)); put(G.push_thump(r), 11.12, dbg(-16))
# 4: stick (thup) / peel (rip) x3
for t0 in (15.28, 17.13, 17.98): put(G.push_thump(r), t0, dbg(-18)); put(click(r) * 2, t0, dbg(-16))
for t0 in (15.94, 17.53, 18.4): put(paper(r, 0.35), t0, dbg(-12)); put(sweep(0.25, 800, 1800), t0, dbg(-24))
# 5: shrug chimes, calendar flips
put(I.pluck(I.m2f(72), 0.5, r, dur=0.3), 19.5, dbg(-16)); put(I.pluck(I.m2f(69), 0.5, r, dur=0.3), 19.7, dbg(-16))
for k in range(6): put(paper(r, 0.15), 22.34 + 0.19 * k, dbg(-14))
# 6: church: organ pad, bookmarks fall
seg(lambda d: I.pad([I.m2f(m) for m in (53, 57, 60, 65)], d, 0.4, r, warm=900), 23.4, 29.0, dbg(-16))
for k in range(3): put(paper(r, 0.4), 27.22 + 0.18 * k, dbg(-14)); put(tone(1200 - 200 * k, 0.12, dec=20), 27.3 + 0.18 * k, dbg(-24))
# 7: glue squelch, stays, peel clean + sparkle
put(sweep(0.2, 300, 120), 29.8, dbg(-14)); put(G.push_thump(r), 31.9, dbg(-18)); put(click(r) * 2, 32.72, dbg(-16))
put(paper(r, 0.4), 33.58, dbg(-12))
for k, m in enumerate([84, 88, 91]): put(I.glock(I.m2f(m), 0.4, r), 34.12 + 0.07 * k, dbg(-16))
# 8: question
put(I.glock(I.m2f(81), 0.5, r), 35.06, dbg(-14)); put(tone(160, 0.3, dec=6, kind='square'), 35.96, dbg(-24)); put(I.triangle(0.4, r), 37.6, dbg(-16))
# 9: bubbles pop in, the sheet presses and lifts
for k in range(9): put(pop_(500 + 60 * k), 40.12 + 0.05 * k, dbg(-18))
put(G.whoosh(0.5, r), 41.0, dbg(-16)); put(I.vibes(I.m2f(79), 0.4, r, dur=0.8), 42.12, dbg(-16)); put(sweep(0.4, 400, 1200), 42.56, dbg(-20))
# 10: ball pit rustle, climb out
seg(lambda d: hp(r.standard_normal(ns(d)), 2500) * 0.15, 43.0, 46.5, dbg(-22))
for k in range(4): put(I.pluck(I.m2f(72 + 4 * k), 0.5, r, dur=0.25), 45.96 + 0.1 * k, dbg(-14))
# 11: flop horn, pads thrown, hooked
put(I.brass(I.m2f(46), 0.4, 0.6, r, kind='tuba', fall=-4), 48.38, dbg(-14))
for k in range(3): put(G.whoosh(0.4, r), 50.48 + 0.25 * k, dbg(-16), -0.4 + 0.4 * k); put(click(r) * 2, 50.9 + 0.25 * k, dbg(-16))
for k, m in enumerate([76, 79, 84]): put(I.glock(I.m2f(m), 0.4, r), 52.14 + 0.08 * k, dbg(-14))
# 12: the wall fills, final sparkle
for k in range(24): put(pop_(700 + 40 * (k % 9)), 53.0 + 0.05 * k, dbg(-22), 0.6 * (r.random() - 0.5))
for k, m in enumerate([72, 76, 79, 84, 88]): put(I.glock(I.m2f(m), 0.5, r), 54.28 + 0.08 * k, dbg(-12))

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
section(0.0, 5.6, ['F', 'C', 'Dm', 'Bb'], 'jaunty', dbg(-12))
section(5.6, 19.3, ['F', 'C', 'Dm', 'Bb'], 'jaunty', dbg(-11))
section(19.3, 23.4, ['Dm', 'Bb', 'Gm', 'Am'], 'tense', dbg(-12))
section(29.0, 38.2, ['Dm', 'Bb', 'C', 'F'], 'jaunty', dbg(-12))
section(38.2, 47.0, ['F', 'C', 'Dm', 'Bb'], 'night', dbg(-11))
section(47.0, TOTAL, ['F', 'C', 'Bb', 'F'], 'jaunty', dbg(-11))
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
