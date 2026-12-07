#!/usr/bin/env python3
"""One-word captions for the English labels version: timing/words.json + script/script.txt -> captions.ts
  python tools/captions.py projects/<slug> studio3d/src/videos/<name>/captions.ts
Uses the script's spelling when the word counts match (Whisper may write 'meters', '45'); each word shows from its
start (3 frames early) to the next word's start (max 0.7 s)."""
import sys, json, re
proj, out = sys.argv[1], sys.argv[2]
w = json.load(open(f'{proj}/timing/words.json'))
toks = open(f'{proj}/script/script.txt').read().split()
use = toks if len(toks) == len(w) else [x['word'] for x in w]
if len(toks) != len(w): print(f'WARNING: script {len(toks)} words vs audio {len(w)}: using Whisper spellings', file=sys.stderr)
rows = []
for i, x in enumerate(w):
    a = max(0.0, x['start'] - 0.05); nxt = w[i + 1]['start'] - 0.05 if i + 1 < len(w) else x['end'] + 0.3
    b = min(nxt, max(x['end'], a + 0.12) + 0.7)
    rows.append(f'  [{json.dumps(use[i])}, {a:.2f}, {b:.2f}],')
open(out, 'w').write('// one-word captions (labels version), from timing/words.json with the script\'s spellings. [word, start s, end s]\n'
                     'export const CAPTIONS: [string, number, number][] = [\n' + '\n'.join(rows) + '\n];\n')
print(len(rows), 'captions ->', out)
