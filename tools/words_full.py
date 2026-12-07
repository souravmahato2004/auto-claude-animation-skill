"""Whisper word timestamps that never drop the tail: runs tools/words.py, then re-transcribes any untranscribed tail
(Whisper turbo sometimes stops ~10 s early) and merges. Usage: python tools/words_full.py vo.mp3 words.json"""
import sys, json, subprocess, os, tempfile
vo, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vo], capture_output=True, text=True).stdout)
subprocess.run([sys.executable, os.path.join(here, 'words.py'), vo, out], check=True, capture_output=True)
w = json.load(open(out))
for _ in range(3):
    last = w[-1]['end'] if w else 0.0
    if dur - last < 1.5: break
    t0 = max(0.0, last - 0.05)
    with tempfile.TemporaryDirectory() as td:
        wav, js = os.path.join(td, 't.wav'), os.path.join(td, 't.json')
        subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t0:.2f}', '-i', vo, wav, '-y'], check=True)
        subprocess.run([sys.executable, os.path.join(here, 'words.py'), wav, js], check=True, capture_output=True)
        t = json.load(open(js))
    if not t: break
    for x in t: x['start'] = round(x['start'] + t0, 2); x['end'] = round(x['end'] + t0, 2)
    w += t
json.dump(w, open(out, 'w'), ensure_ascii=False, indent=1)
print(f'{len(w)} words, last end {w[-1]["end"]:.2f} / {dur:.2f} s')
print(' '.join(x['word'] for x in w))
