"""Word-level timestamps for a voiceover (Hindi or English) with Whisper on Apple Silicon (mlx-whisper).

Usage (venv active):
    python tools/words.py projects/<slug>/audio/vo.mp3 projects/<slug>/timing/words.json [hi|en]

Output: [{"word": "...", "start": s, "end": s, "p": prob}, ...] plus words.txt (human-readable).
Model: mlx-community/whisper-large-v3-turbo (downloaded once to ~/.cache/huggingface, ~1.6 GB).
Whisper's spelling of Hindi may differ from the script (Devanagari vs Roman); use the TIMES, and the
script's words, via tools/align.py output, matching by order. Hand-fix trigger words if needed.
"""
import json, os, sys
import mlx_whisper

vo, out = sys.argv[1], sys.argv[2]
lang = sys.argv[3] if len(sys.argv) > 3 else 'hi'
r = mlx_whisper.transcribe(vo, path_or_hf_repo='mlx-community/whisper-large-v3-turbo', language=lang,
                           word_timestamps=True, condition_on_previous_text=False)
words = [dict(word=w['word'].strip(), start=round(w['start'], 2), end=round(w['end'], 2), p=round(w.get('probability', 0), 2))
         for seg in r['segments'] for w in seg.get('words', [])]
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
json.dump(words, open(out, 'w'), ensure_ascii=False, indent=1)
with open(os.path.splitext(out)[0] + '.txt', 'w', encoding='utf-8') as fh:
    for seg in r['segments']:
        fh.write(f"[{seg['start']:6.2f}-{seg['end']:6.2f}] {seg['text'].strip()}\n")
print(len(words), 'words ->', out)
for seg in r['segments'][:40]:
    print(f"[{seg['start']:6.2f}-{seg['end']:6.2f}] {seg['text'].strip()}")
