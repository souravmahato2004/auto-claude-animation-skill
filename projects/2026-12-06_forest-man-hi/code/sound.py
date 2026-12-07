"""Forest Man (Hindi) short: original music bed + synthesized SFX (skill templates/audio dsp/sfx_gen/instruments), voice untouched.
Run (venv): python projects/2026-12-05_vasa-ship-en/code/sound.py  ->  audio/mix.wav (-14 LUFS, voice on top)
"""
import os, sys, json
import numpy as np
sys.path.insert(0, os.path.expanduser('~/.claude/skills/cartoon-3d-short/templates/audio'))
from dsp import SR, ns, tt, rng, lp, hp, bp, dbg, place, st, pan, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st, fades
import sfx_gen as G
import instruments as I

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOTAL = 3060 / 60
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

def thud(rr): return rumble(0.25, rr, 60)
def steps(t0, t1, rate, g, p=0.0):
    t = t0
    while t < t1: put(lp(r.standard_normal(ns(0.05)), 900) * np.exp(-np.arange(ns(0.05)) / SR * 60), t, g, p); t += rate * (0.85 + 0.3 * r.random())
def engine(dur, rr):
    n = ns(dur); tb = np.arange(n) / SR
    return lp(np.sign(np.sin(2 * np.pi * 38 * tb + 0.4 * np.sin(2 * np.pi * 3 * tb))) * 0.4 + rr.standard_normal(n) * 0.3, 500)
def water(dur, rr):
    n = ns(dur); t = np.arange(n) / SR
    return bp(rr.standard_normal(n), 300, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * t)) * np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.6)
# 1: breeze, forest whoosh-pop on "jangal"
seg(lambda d: G.breeze(d, r, level=0.7), 0.0, 3.9, dbg(-24)); put(G.whoosh(0.8, r, peak=0.3, f_lo=300, f_hi=2500), 2.5, dbg(-12)); put(I.glock(I.m2f(84), 0.5, r), 2.64, dbg(-14))
# 2: river + oars
seg(lambda d: water(d, r), 3.9, 12.6, dbg(-20))
for k in range(9): put(lp(r.standard_normal(ns(0.3)), 700) * np.exp(-np.arange(ns(0.3)) / SR * 9), 4.5 + 0.8 * k, dbg(-20))
# 3: heat: dry wind, low drone
seg(lambda d: G.breeze(d, r, level=1.0), 12.6, 18.1, dbg(-22)); put(sweep(1.0, 200, 120) * 0.4, 17.56, dbg(-22))
# 4: saplings pop, water pour
for k in range(20): put(I.pluck(I.m2f(72 + (k % 5) * 2), 0.3, r, dur=0.15), 19.86 + 0.045 * k, dbg(-24))
seg(lambda d: hp(r.standard_normal(ns(d)), 1800) * 0.3, 22.86, 24.0, dbg(-20))
# 5: laughing (bouncy plucks), river
seg(lambda d: water(d, r), 24.2, 27.5, dbg(-24))
for k in range(6): put(I.pluck(I.m2f(67 + (k % 3) * 3), 0.4, r, dur=0.2), 24.96 + 0.18 * k, dbg(-18))
# 6: growth: rising sweep + glocks on numbers
put(sweep(4.4, 150, 900) * 0.35, 28.0, dbg(-22)); put(I.glock(I.m2f(79), 0.5, r), 29.68, dbg(-14)); put(I.glock(I.m2f(83), 0.5, r), 30.6, dbg(-14)); put(I.glock(I.m2f(86), 0.5, r), 32.22, dbg(-12))
# 7: forest birds, drops, seed tap
seg(lambda d: G.crickets(d, r), 33.0, 38.1, dbg(-30))
for k in range(5): put(G.clink(r, f0=2600 + 400 * r.random(), dur=0.08), 36.7 + 0.25 * k, dbg(-24))
put(click(r) * 2, 37.95, dbg(-16)); put(I.glock(I.m2f(88), 0.4, r), 38.0, dbg(-18))
# 8: wide forest swell
put(I.cymbal(1.5, r), 38.24, dbg(-22))
# 9: animals: elephant trumpet-ish brass, deer pluck, rhino thud, tiger growl
put(I.brass(I.m2f(55), 0.5, 0.6, r, kind='tuba', fall=4), 43.22, dbg(-12)); put(I.pluck(I.m2f(81), 0.5, r, dur=0.2), 43.9, dbg(-14))
put(thud(r), 44.46, dbg(-8)); put(rumble(0.7, r, 70) * 0.8, 45.28, dbg(-12))
# 10: warm ending
seg(lambda d: G.breeze(d, r, level=0.5), 46.5, TOTAL, dbg(-26))
for k, m in enumerate([74, 78, 81, 86]): put(I.glock(I.m2f(m), 0.5, r), 49.6 + 0.1 * k, dbg(-16))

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
section(0.0, 3.9, ['Dm', 'Bb', 'C', 'Dm'], 'tense', dbg(-13))
section(3.9, 18.1, ['Dm', 'Bb', 'F', 'C'], 'night', dbg(-12))
section(18.1, 33.0, ['F', 'C', 'Dm', 'Bb'], 'jaunty', dbg(-12))
section(33.0, 46.5, ['F', 'C', 'Dm', 'Bb'], 'jaunty', dbg(-11))
section(46.5, TOTAL, ['F', 'C', 'Bb', 'F'], 'night', dbg(-11))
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
