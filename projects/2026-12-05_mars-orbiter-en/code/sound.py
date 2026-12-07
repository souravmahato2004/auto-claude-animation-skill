"""Mars short: original music bed + synthesized SFX (skill templates/audio dsp/sfx_gen/instruments), voice untouched.
Run (venv): python projects/2026-12-05_vasa-ship-en/code/sound.py  ->  audio/mix.wav (-14 LUFS, voice on top)
"""
import os, sys, json
import numpy as np
sys.path.insert(0, os.path.expanduser('~/.claude/skills/cartoon-3d-short/templates/audio'))
from dsp import SR, ns, tt, rng, lp, hp, bp, dbg, place, st, pan, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st, fades
import sfx_gen as G
import instruments as I

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOTAL = 2894 / 60  # new VO length + hold (old timeline was 3566 frames)
N = ns(TOTAL)

# ---------------- voice (gain only) ----------------
os.system(f'ffmpeg -y -loglevel error -i "{P}/audio/vo.mp3" -ar {SR} -ac 2 "{P}/audio/vo48.wav"')
v, _ = read_wav(f'{P}/audio/vo48.wav') if isinstance(read_wav(f'{P}/audio/vo48.wav'), tuple) else (read_wav(f'{P}/audio/vo48.wav'), None)
v = np.asarray(v, dtype=np.float64)
if v.ndim == 1: v = np.stack([v, v])
if v.shape[0] != 2: v = v.T
voice = np.zeros((2, N)); voice[:, :min(N, v.shape[1])] = v[:, :N]
words = json.load(open(f'{P}/timing/words.json'))

# re-timed to the trimmed VO (5 Dec 2026): every SFX/music time below is written in the OLD timeline and mapped by W()
WP = json.load(open(f'{P}/timing/warp.json'))['pts']
def W(t, side=0):
    """old time -> new time. None if that old moment was cut; side=+1/-1 snaps to the next/previous kept moment."""
    for (n0, o0), (n1, o1) in zip(WP, WP[1:]):
        if n1 > n0 and o0 <= t <= o1: return n0 + (n1 - n0) * (t - o0) / max(o1 - o0, 1e-9)
    if side > 0: return min([n0 for (n0, o0), (n1, o1) in zip(WP, WP[1:]) if n1 > n0 and o0 > t], default=TOTAL)
    if side < 0: return max([n1 for (n0, o0), (n1, o1) in zip(WP, WP[1:]) if n1 > n0 and o1 < t], default=0.0)
    return None

# ---------------- SFX ----------------
fx = np.zeros((2, N))
r = rng(23)
def _put(x, t, g=1.0, p=0.0):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = pan(x, p)
    place(fx, x, t, g)
def put(x, t, g=1.0, p=0.0):
    t = W(t)
    if t is not None: _put(x, t, g, p)
def seg(gen, t0, t1, g, p=0.0):
    t0, t1 = W(t0, 1), W(min(t1, 999), -1)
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

# 1: space — whoosh in, fizz on "loses", two dings on "units", swirl on "mix-up"
put(G.whoosh(1.4, r, peak=0.5, f_lo=200, f_hi=1200), 0.0, dbg(-12))
put(sweep(0.6, 1400, 300), 2.26, dbg(-18)); put(hiss(0.5, r, 4000), 2.26, dbg(-16))
put(I.glock(I.m2f(79), 0.6, r), 2.98, dbg(-12), -0.4); put(I.glock(I.m2f(72), 0.6, r), 3.1, dbg(-12), 0.4)
put(G.whoosh(0.6, r), 3.28, dbg(-14))
# 2-3: the pad — breeze, gulls, crowd, then the launch roar
put(I.cymbal(0.5, r), 3.8, dbg(-16))
seg(lambda d: G.breeze(d, r, level=0.8), 3.8, 8.3, dbg(-18)); seg(lambda d: G.bird_chirps(d, r, density=0.3), 3.8, 8.3, dbg(-24))
seg(lambda d: G.babble(d, r, 160, 1.0), 3.9, 8.3, dbg(-22))
put(rumble(2.4, r), 6.5, dbg(-4)); seg(lambda d: roar(d, r), 6.45, 8.4, dbg(-8))
put(G.hurrah(r, 150, 1.0), 7.1, dbg(-14), -0.3); put(G.hurrah(r, 190, 1.0, kid=True), 7.25, dbg(-16), 0.3); put(G.applause(1.2, r, people=20), 7.3, dbg(-18))
# 4: control rooms — typing, beeps
for k in range(14): put(click(r), 9.34 + 0.07 * k + 0.02 * r.standard_normal(), dbg(-18), -0.4)
put(I.glock(I.m2f(84), 0.4, r), 9.74, dbg(-16), -0.4); put(I.glock(I.m2f(88), 0.4, r), 11.06, dbg(-16), 0.4)
for t0 in (8.6, 10.0, 10.9): put(tone(1320, 0.12, dec=20), t0, dbg(-24))
# 5: thruster puffs
for t0 in (12.96, 13.38, 13.72): put(hiss(0.35, r, 1800), t0, dbg(-12), 0.3)
put(I.triangle(0.4, r), 14.14, dbg(-18))
# 6-7: pounds (heavy thunk) vs newtons (light pop), the balance
for k in range(10): put(click(r), 15.0 + 0.08 * k, dbg(-20), -0.3)
put(G.push_thump(r), 16.3, dbg(-6)); put(I.timpani(55, 0.6, r), 16.3, dbg(-14))
put(G.whoosh(0.4, r), 17.6, dbg(-16)); put(I.glock(I.m2f(91), 0.6, r), 18.74, dbg(-12))
put(G.creak(0.6, r, rate0=80, rate1=120), 19.42, dbg(-14))
for k in range(4): put(I.pluck(I.m2f(76 + 2 * k), 0.6, r, dur=0.3), 19.92 + 0.11 * k, dbg(-14))
put(I.pluck(I.m2f(86), 0.5, r, dur=0.3), 20.6, dbg(-14))
# 8: the push — hiss, big arrow whoosh, small arrow "plink"
put(hiss(0.4, r, 1800), 21.46, dbg(-11)); put(G.whoosh(0.5, r, peak=0.3), 21.72, dbg(-12)); put(I.musicbox(I.m2f(96), 0.5, r), 21.98, dbg(-14))
put(I.brass(I.m2f(43), 0.5, 0.6, r, kind='tuba'), 22.96, dbg(-14))
# 9: nine months ticking, errors pinging
for k in range(int((25.9 - 23.62) / 0.25)): put(click(r), 23.62 + 0.25 * k, dbg(-16))
for k in range(8): put(tone(1800 - 60 * k, 0.15, dec=18), 24.7 + 0.13 * k, dbg(-22))
# 10: the navigator worries; nobody stops
put(I.glock(I.m2f(81), 0.5, r), 26.8, dbg(-14)); seg(lambda d: G.babble(d, r, 150, 1.0), 28.1, 29.2, dbg(-20))
# 11: signal beeps until it goes behind Mars, then silence + a low hit
for k in range(int((31.9 - 29.3) / 0.4)): put(tone(1250, 0.1, dec=25), 29.3 + 0.4 * k, dbg(-18), 0.3)
put(I.timpani(41, 0.9, r), 32.98, dbg(-8)); put(sweep(1.2, 600, 120), 33.0, dbg(-22))
# 12: altitudes — up-sweep for 226, down-sweep for 57
put(sweep(0.6, 300, 900), 35.06, dbg(-20)); put(sweep(0.8, 900, 200), 37.0, dbg(-18)); put(tone(220, 0.6, dec=3, kind='square'), 37.62, dbg(-24))
# 13: burn + fling
seg(lambda d: roar(d, r), 38.8, 40.3, dbg(-12)); put(G.whoosh(0.9, r, peak=0.3, f_lo=500, f_hi=3000), 40.24, dbg(-10)); put(I.triangle(0.4, r), 41.68, dbg(-16))
# 14: money bag + coins, poof
put(G.push_thump(r), 43.88, dbg(-12))
for k in range(10): put(G.clink(r, dur=0.15), 44.48 + 0.05 * k + 0.02 * r.standard_normal(), dbg(-16), -0.5 + 0.1 * k)
put(G.whoosh(0.4, r), 46.0, dbg(-14))
# 15-16: the kitchen at night
seg(lambda d: G.crickets(d, r), 46.5, 53.4, dbg(-26))
for k in range(2): put(G.clink(r, f0=2600), 50.8 + 0.12 * k, dbg(-12), -0.3)
for k in range(2): put(G.clink(r, f0=1300), 51.26 + 0.12 * k, dbg(-12), 0.3)
put(I.brass(I.m2f(45), 0.35, 0.6, r, kind='tuba', fall=-3), 52.98, dbg(-14), -0.3); put(I.brass(I.m2f(43), 0.5, 0.6, r, kind='tuba', fall=-5), 53.3, dbg(-14), -0.3)
for k, m in enumerate([72, 76, 79, 84]): put(I.glock(I.m2f(m), 0.6, r), 53.0 + 0.07 * k, dbg(-12), 0.3)
# 17: checks, bubbles, the clash
for k in range(2): put(I.glock(I.m2f(84 + 3 * k), 0.5, r), 54.8 + 0.12 * k, dbg(-14))
put(tone(700, 0.08, dec=30), 55.56, dbg(-18), -0.4); put(tone(900, 0.08, dec=30), 55.86, dbg(-18), 0.4); put(tone(110, 0.35, dec=6, kind='square'), 56.2, dbg(-20))
# 18: the dust storm + sparkles drifting in
seg(lambda d: G.breeze(d, r, level=1.6, gust=0.5), 56.6, TOTAL, dbg(-14))
for k, m in enumerate([88, 84, 81, 79, 76, 72, 69, 67, 64]): put(I.glock(I.m2f(m), 0.4, r), 56.96 + 0.18 * k, dbg(-18), -0.4 + 0.1 * k)

# ---------------- music (original, D minor, 100 bpm, space-y plucks + pads) ----------------
mus = np.zeros((2, N)); B = 0.6
def mput(x, t, g=1.0, p=0.0):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = pan(x, p)
    place(mus, x, t, g)
D = 50
chords = {'Dm': [0, 3, 7], 'C': [-2, 2, 5], 'Bb': [-4, 0, 5], 'F': [3, 7, 10], 'Am': [7, 10, 14], 'Gm': [5, 8, 12]}
tune = [12, 15, 14, 12, 10, 12, 7, 10, 12, 15, 17, 15, 14, 12, 10, 7]
def section(t0, t1, *rest): _section(W(t0, 1), W(t1, -1), *rest)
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
section(0.0, 3.8, ['Dm', 'Bb', 'C', 'Dm'], 'tense', dbg(-11))
section(3.8, 23.4, ['Dm', 'F', 'C', 'Bb'], 'jaunty', dbg(-11))
section(23.4, 42.3, ['Dm', 'Bb', 'Gm', 'Am'], 'tense', dbg(-11))
section(42.3, 46.4, ['Dm', 'Bb', 'Dm', 'C'], 'tense', dbg(-12))
section(46.4, 56.6, ['F', 'C', 'Dm', 'Bb'], 'night', dbg(-11))
section(56.6, TOTAL, ['Dm', 'Bb', 'F', 'Dm'], 'night', dbg(-11))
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
