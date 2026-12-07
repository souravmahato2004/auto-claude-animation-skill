"""Step 1 (TIMING): match each script line to the voiceover using silence detection.

Usage (from project root, venv active):
    python tools/align.py projects/<slug>/audio/vo.mp3 projects/<slug>/script/lines.txt projects/<slug>/timing

Writes  timing/timing.json  (per line: start, end, inner speech regions, estimated word times)
and     timing/timing_table.md  (the table to show the user).

Method (same as the approved Sati Ka Shraap chat): RMS energy at 10 ms hops -> silent gaps >= 0.12 s
-> dynamic programming picks the gaps that best split the audio into N lines whose lengths are
proportional to their character counts (longer pauses preferred) -> word times spread inside the
speech regions of each line by word length. Word times are estimates (about +-0.3 s).
If tools/words.json exists from a speech-to-text run, prefer it for trigger words.
"""
import json, os, subprocess, sys, functools
import numpy as np

vo, lines_path, out = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
SR = 16000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', vo, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                     capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
hop, win = 160, 320
rms = np.array([np.sqrt(np.mean(a[i:i + win] ** 2) + 1e-12) for i in range(0, len(a) - win, hop)])
db = 20 * np.log10(rms)
thr = max(-38.0, np.percentile(db, 90) - 17)          # adaptive: ~17 dB under loud speech
sil = db < thr
dur = len(a) / SR
gaps, i = [], 0
while i < len(sil):
    if sil[i]:
        j = i
        while j < len(sil) and sil[j]: j += 1
        if (j - i) * 0.01 >= 0.12: gaps.append((i * 0.01, j * 0.01))
        i = j
    else: i += 1
speech_idx = np.where(~sil)[0]
start = round(max(0.0, speech_idx[0] * 0.01 - 0.03), 2)
end = round(min(dur, speech_idx[-1] * 0.01 + 0.05), 2)

import re
# one spoken line per row; ElevenLabs audio tags like [whispers] and leading "1." numbering are not spoken
L = [re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', '', re.sub(r'^\s*\d+[.)]\s*', '', l))).strip()
     for l in open(lines_path, encoding='utf-8')]
L = [l for l in L if l]
n = len(L)
c = np.array([len(l.replace(' ', '')) for l in L], float)
rate = (end - start) / c.sum()
cands = [(s, e) for s, e in gaps if s > start + 0.5 and e < end - 0.5]
pts = [(start, start)] + cands
def cost(t0, t1, k):
    d = t1 - t0; return ((d - c[k] * rate) / (c[k] * rate)) ** 2

@functools.lru_cache(None)
def f(k, j):
    t0 = pts[j][1]
    if k == n - 1: return (cost(t0, end, k), ())
    best = (1e9, ())
    for jj in range(j + 1, len(pts)):
        s, e = pts[jj]
        r = f(k + 1, jj); tot = cost(t0, s, k) - 0.6 * (e - s) + r[0]
        if tot < best[0]: best = (tot, (jj,) + r[1])
    return best

sys.setrecursionlimit(10000)
_, path = f(0, 0)
bounds = [pts[j] for j in path]
st = [start] + [b[1] for b in bounds]; en = [b[0] for b in bounds] + [end]
pauses = [(round(b[0], 2), round(b[1], 2)) for b in bounds]

T = []
for k, line in enumerate(L):
    s, e = st[k], en[k]
    inner = [(x, y) for x, y in gaps if x > s + .1 and y < e - .1]
    regs, cur = [], s
    for x, y in inner: regs.append((cur, x)); cur = y
    regs.append((cur, e))
    ws = line.split(); wl = np.array([len(w) + 1 for w in ws], float)
    speech = sum(y - x for x, y in regs)
    cum = np.concatenate([[0], np.cumsum(wl)[:-1]]) / wl.sum() * speech
    def real(x):
        for p, q in regs:
            if x <= q - p: return p + x
            x -= q - p
        return e
    T.append(dict(i=k + 1, start=round(s, 2), end=round(e, 2), text=line,
                  regions=[(round(x, 2), round(y, 2)) for x, y in regs],
                  words=[[w, round(float(real(x)), 2)] for w, x in zip(ws, cum)]))

json.dump(dict(audio=vo, duration=round(dur, 2), speech_start=start, speech_end=end,
               pauses_between_lines=pauses, lines=T), open(os.path.join(out, 'timing.json'), 'w'),
          ensure_ascii=False, indent=1)
with open(os.path.join(out, 'timing_table.md'), 'w', encoding='utf-8') as fh:
    fh.write(f"Audio {dur:.2f}s, speech {start:.2f}-{end:.2f}s, {n} lines\n\n| # | Time | Line | Words (est. s) |\n|---|---|---|---|\n")
    for x in T:
        wtxt = ' '.join(f"{w}@{t}" for w, t in x['words'])
        fh.write(f"| {x['i']} | {x['start']:.2f}-{x['end']:.2f} | {x['text']} | {wtxt} |\n")
for x in T:
    print(f"{x['i']:2d} {x['start']:6.2f}-{x['end']:6.2f} ({x['end'] - x['start']:4.1f}s) {x['text'][:70]}")
if start > 1.0: print(f"NOTE: no speech detected in the first {start:.1f}s; use it for the hook visual or check the audio.")
