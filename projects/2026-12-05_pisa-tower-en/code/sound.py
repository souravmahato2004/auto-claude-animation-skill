"""Pisa short: original music bed + synthesized SFX (skill templates/audio dsp/sfx_gen/instruments), voice untouched.
Run (venv): python projects/2026-12-05_vasa-ship-en/code/sound.py  ->  audio/mix.wav (-14 LUFS, voice on top)
"""
import os, sys, json
import numpy as np
sys.path.insert(0, os.path.expanduser('~/.claude/skills/cartoon-3d-short/templates/audio'))
from dsp import SR, ns, tt, rng, lp, hp, bp, dbg, place, st, pan, integrated, true_peak, read_wav, write_wav, make_ir, convolve_st, fades
import sfx_gen as G
import instruments as I

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOTAL = 2822 / 60  # new VO length + hold (old timeline was 2675 frames)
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
r = rng(11)
def _put(x, t, g=1.0, p=0.0):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = pan(x, p)
    place(fx, x, t, g)
def put(x, t, g=1.0, p=0.0):
    t = W(t)
    if t is not None: _put(x, t, g, p)
def seg(gen, t0, t1, g, p=0.0):
    t0, t1 = W(t0, 1), W(min(t1, 999), -1)
    if t1 - t0 > 0.15: _put(fades(gen(t1 - t0), 0.4, 0.6), t0, g, p)
def rumble(dur, rr, f=45):
    n = ns(dur); t = np.arange(n) / SR
    env = np.minimum(1, t / 0.15) * np.exp(-t * 1.6)
    return (lp(rr.standard_normal(n), 120) * 3 + 0.6 * np.sin(2 * np.pi * f * t) * np.sin(2 * np.pi * 3.1 * t)) * env
def drill(dur, rr):
    n = ns(dur); t = np.arange(n) / SR
    return (bp(rr.standard_normal(n), 300, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t)) + 0.3 * np.sign(np.sin(2 * np.pi * 95 * t))) * 0.5
def click(rr):
    n = ns(0.08); t = np.arange(n) / SR
    return hp(rr.standard_normal(n), 2500) * np.exp(-t * 90)

seg(lambda d: G.bird_chirps(d, r, density=0.5), 0.0, 33.6, dbg(-22))
seg(lambda d: G.breeze(d, r, level=0.5), 0.0, 33.6, dbg(-22))
for k in range(6): put(G.hammer_hit(r, big=0.7), 0.1 + 0.32 * k, dbg(-16), 0.4)
put(G.creak(1.4, r, rate0=40, rate1=70), 0.8, dbg(-6)); put(G.timber_tear(r, 0.7), 1.0, dbg(-12)); put(G.whoa(r), 1.0, dbg(-12), 0.3)
put(G.whoosh(0.5, r), 2.4, dbg(-10))
seg(lambda d: G.babble(d, r, 140, 1.0), 2.6, 5.6, dbg(-22))
put(G.creak(0.9, r, rate0=60, rate1=90), 3.8, dbg(-12)); put(G.push_thump(r), 4.45, dbg(-8))
put(G.creak(1.3, r, rate0=35, rate1=55), 5.2, dbg(-7)); put(G.oof(r), 5.5, dbg(-14), 0.3)
put(I.glock(I.m2f(76), 0.5, r), 6.7, dbg(-16)); put(I.glock(I.m2f(79), 0.5, r), 7.3, dbg(-16))
put(I.timpani(55, 0.7, r), 8.46, dbg(-10)); put(rumble(1.0, r), 8.9, dbg(-10))
for k in range(4): put(I.timpani(49, 0.8, r), 9.3 + 0.25 * k, dbg(-10))
put(G.whoosh(0.8, r, f_lo=200, f_hi=900), 9.6, dbg(-12)); put(I.cymbal(0.5, r), 10.24, dbg(-16))
put(I.musicbox(I.m2f(84), 0.5, r), 11.05, dbg(-14)); put(G.whoosh(1.2, r, peak=0.6), 11.1, dbg(-16))
for k in range(5): put(G.stroll_step(r), 11.7 + 0.3 * k, dbg(-16))
put(G.creak(0.6, r), 13.1, dbg(-16))
for k in range(4): put(G.hammer_hit(r), 14.0 + 0.45 * k, dbg(-12)); put(G.push_thump(r), 14.2 + 0.45 * k, dbg(-12))
put(G.whoosh(0.4, r), 17.8, dbg(-12)); put(I.glock(I.m2f(88), 0.6, r), 17.86, dbg(-12))
seg(lambda d: G.babble(d, r, 170, 1.0), 18.2, 21.0, dbg(-22))
put(G.push_thump(r), 20.4, dbg(-8)); put(G.clink(r), 20.5, dbg(-12)); put(G.clink(r), 20.7, dbg(-12))
for k in range(6): put(G.push_thump(r), 21.4 + 0.13 * k, dbg(-10)); put(G.clink(r, dur=0.2), 21.42 + 0.13 * k, dbg(-16))
seg(lambda d: drill(d, r), 23.0, 24.7, dbg(-18), -0.4)
put(G.creak(1.6, r, rate0=30, rate1=45), 24.8, dbg(-9)); put(I.glock(I.m2f(81), 0.5, r), 26.3, dbg(-14))
for q in (28.42, 29.43, 30.28, 30.82): put(rumble(1.3, r), q, dbg(-4)); put(G.rattle(0.8, r, density=40), q + 0.05, dbg(-14))
put(G.hurrah(r, 150, 1.0), 30.0, dbg(-16))
put(I.triangle(0.4, r), 31.42, dbg(-16))
seg(lambda d: G.crickets(d, r), 33.6, 35.8, dbg(-24)); seg(lambda d: G.crickets(d, r), 39.1, 41.6, dbg(-24))
put(rumble(1.6, r, 38), 34.8, dbg(-12))
for k in range(8): put(G.push_thump(r), 37.1 + 0.33 * k, dbg(-18))
seg(lambda d: G.rattle(d, r, density=60), 37.3, 39.0, dbg(-14), 0.5)
put(rumble(1.6, r, 38), 39.6, dbg(-12)); put(I.glock(I.m2f(84), 0.4, r), 41.05, dbg(-14))
seg(lambda d: G.babble(d, r, 160, 1.0), 41.6, TOTAL, dbg(-22))
for t0 in (41.74, 43.14, 44.08): put(click(r), t0, dbg(-12), 0.4)

# ---------------- music (original, F major, 104 bpm, Italian-ish mandolin plucks) ----------------
mus = np.zeros((2, N)); B = 60 / 104
def mput(x, t, g=1.0, p=0.0):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1: x = pan(x, p)
    place(mus, x, t, g)
D = 53  # F3
chords = {'F': [0, 4, 7], 'C': [-5, -1, 2], 'Bb': [5, 9, 12], 'Dm': [-3, 0, 4], 'Gm': [2, 5, 9], 'Am': [4, 7, 11]}
tune = [12, 16, 19, 16, 14, 12, 11, 12, 16, 14, 12, 9, 7, 9, 11, 12]
def section(t0, t1, *rest): _section(W(t0, 1), W(t1, -1), *rest)
def _section(t0, t1, prog, kind, gain):
    t = t0; i = 0
    while t < t1 - 0.05:
        c = chords[prog[(i // 4) % len(prog)]]
        if i % 4 == 0: mput(I.pad([I.m2f(D + n) for n in c], min(4 * B, t1 - t), 0.4 if kind != 'night' else 0.3, r, warm=700 if kind == 'night' else 1100), t, gain * 0.6)
        if kind in ('jaunty', 'proud'):
            mput(I.pluck(I.m2f(D - 12 + c[0] + (7 if i % 2 else 0)), 0.6, r), t, gain * 0.9, -0.3)
            for s in (0, B / 4): mput(I.pluck(I.m2f(D + 12 + tune[i % 16]), 0.45, r, bright=0.7, dur=0.25), t + s, gain * 0.55, 0.3)
            if kind == 'proud' and i % 2 == 0: mput(I.snare(0.25, r), t + B, gain * 0.5)
        elif kind == 'tense':
            mput(I.pluck(I.m2f(D - 12 + c[0]), 0.7, r, bright=0.2), t, gain, -0.2)
            if i % 4 == 2: mput(I.timpani(I.m2f(D - 12), 0.4, r), t, gain * 0.6)
        elif kind == 'night':
            if i % 2 == 0: mput(I.vibes(I.m2f(D + 12 + tune[(i // 2) % 16]), 0.45, r), t, gain * 0.8, 0.2)
        t += B; i += 1
section(0.0, 2.5, ['Dm', 'Bb', 'C', 'Dm'], 'tense', dbg(-10))
section(2.6, 9.2, ['F', 'C', 'Bb', 'C'], 'jaunty', dbg(-11))
section(9.2, 11.5, ['Dm', 'Gm', 'Dm', 'C'], 'tense', dbg(-11))
section(11.5, 18.2, ['F', 'Bb', 'C', 'F'], 'jaunty', dbg(-11))
section(18.2, 27.0, ['F', 'Dm', 'Bb', 'C'], 'jaunty', dbg(-12))
section(27.0, 33.6, ['Dm', 'Bb', 'Dm', 'C'], 'tense', dbg(-11))
section(33.6, 41.6, ['F', 'Am', 'Bb', 'C'], 'night', dbg(-11))
section(41.6, TOTAL, ['F', 'C', 'Bb', 'F'], 'proud', dbg(-10))
mput(I.cymbal(0.5, r), W(2.5, 1), dbg(-14))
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
