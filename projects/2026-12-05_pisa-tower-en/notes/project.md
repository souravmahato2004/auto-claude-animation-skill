# Leaning Tower of Pisa (English channel, MODE B true) — 2026-12-05
Script: script/script.txt (16 lines, 216 words). VO: WikiBrad, Multilingual v2, speed 1.15 → 44.6 s (fast, ~4.8 w/s).
Build: studio3d/src/videos/pisa (comp PisaShort, 2675 f @60), made from the vasa template (kb/13 style bar).
Sets: piazza (procedural 8-storey tower chain: lean + banana curve + building site, Duomo, Baptistery, walls),
soil cut-away (layers + 3 m foundation), bedroom (mattress glass vs table glass). Sound: code/sound.py.
Schedule: 18:00 IST 5 Dec 2026 (owner).
Uploaded + scheduled: https://youtube.com/shorts/dEsuHTvN9oA (18:00 IST 5 Dec). Final QA: -14.0 LUFS, TP -1.4, 44.58 s, 60 fps.

## v2 re-time (5 Dec 2026 evening): owner "~45 s story, audio normal (not fast/slow), fix + re-upload"
- Script trimmed to 182 words (script/script.txt = v2; old in script/old_v1_script.txt). VO: WikiBrad, Multilingual v2, Speed 1.00, take 1
  (audio/vo.mp3 = take1_v2.mp3; old takes in audio/old_v1/). Timing: timing/words.json (old in timing/old_v1/).
- Scenes NOT rebuilt: tools/warp.py maps new VO time -> old timeline on matched words (timing/warp.json, <video>/warpdata.ts),
  skips the removed lines' shots with a 0.4 s crossfade (<video>/warp.ts). Captions regenerated; sound.py maps old SFX/music times via W().
- Old upload deleted on owner request; v2 uploaded as a new video (see notes/youtube.md).
