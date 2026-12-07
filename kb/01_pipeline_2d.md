# 2D Katha reel pipeline: the exact procedure

Source of truth: the "Katha Animation Master Prompt" (a third-party PDF prompt, not included), the
"2D Animated Mythological Story Reel" docx prompt, and what actually worked in the
**Sati Ka Shraap – Bhaag 1** project (claude.ai chat, 26 Nov 2026, 3 rounds of owner fixes).
Where the master prompt and the owner's later fixes disagree, **the owner's fixes win** (e.g. 60 fps, not 30).

```
ChatGPT (CHATGPT_PROMPT.md) ──► HANDOFF block (lines + action map + characters + metadata)
ElevenLabs (kb/08)           ──► vo.mp3
Claude here                  ──► timing ► character sheet ► scene plan ► preview ► render ► QA ► 2 MP4s
Owner                        ──► CapCut polish (music, SFX, watermark) ► "upload" ► Claude uploads (kb/07)
```

## Step 0: intake (no approval needed)
1. Make the project: `cp -R projects/_template projects/YYYY-MM-DD_<slug>`; `<slug>` is short English/Hinglish, e.g. `sati-ka-shraap-bhaag1`.
2. Put the voiceover in `audio/vo.mp3` (keep the original file name in `notes/project.md`).
   **Part-wise video (Bhaag N): max 60 s total (owner, 3 Dec 2026).** Check `ffprobe` length of the MP3 now; over ~58 s → tell the owner
   before any work (ask ChatGPT for a shorter part / new take). Never cut or speed the MP3 to fit.
3. Put the exact spoken lines in `script/lines.txt`, one line per row, exactly as typed into ElevenLabs
   (audio tags like `[whispers]` and leading numbers are ignored by the aligner).
4. Fill `notes/project.md`: HANDOFF block (characters, action map, labels, mood, part number, metadata).
5. Check inputs and say what's missing in ONE message. Typical gaps: no character looks ("VULTURE" vs "bird"),
   no action map (then draft one yourself from the verbs/names/numbers in each line), which reference look.
6. `ffprobe audio/vo.mp3` → duration. Fact-check names/dates for history/legend stories; flag doubts to the owner (do not silently change the script, because the audio is already recorded).

## Step 1: TIMING (show, then continue)
```
source .venv/bin/activate
python tools/align.py projects/<slug>/audio/vo.mp3 projects/<slug>/script/lines.txt projects/<slug>/timing
```
- Output: `timing/timing.json` + `timing/timing_table.md`. Show the table with **trigger word → time** for every action-map item.
- If the first seconds are silent, use them for the hook visual.
- Then get real word times: `python tools/words.py projects/<slug>/audio/vo.mp3 projects/<slug>/timing/words.json hi`
  (Whisper, Devanagari words + times, about 10 s for 80 s of audio). Use these for every trigger word; align.py's inside-line
  estimates were up to 0.5 s off on Sati (the "400" counter). Match Whisper words to script words by order/meaning.
- Scene boundaries = the middle of the pause between lines (`pauses_between_lines`).

## Step 2: CHARACTER SHEET (WAIT for OK)
- `cp engine/katha2d/*.py projects/<slug>/code/`, then rewrite `code/chars.py` characters for this story.
  Reuse the generic puppet system (`human()`, `Spec`, `Pose`, eyes/mouth moods, Turban/Crown/Topi/props, `yak()`)
  and add new ones (animals, gods, ghosts) in the same puppet style: separate parts with pivots.
- Eye moods required: normal, happy, sad, angry, shocked, shut, dizzy, crying (tear streams + falling drops),
  plus `glow` (curse / divine) and `sly`.
- `code/sheet.py`: each character × 4 poses (STANDING, MAIN ACTION, HAPPY, CRYING). Render → check yourself
  (nothing cut off, faces readable) → send the PNG and a short design list.
- After "ok": characters are LOCKED.

## Step 3: SCENE PLAN (WAIT for OK)
Table, one row per line: `# | time | what we see | what moves (on trigger words, with times) | camera | emotion | label`.
Rules (master prompt + owner):
- Visual literally shows the line. Verbs become actions (flies = wings flap + body travels; cries = close-up + tears + sobbing; falls = spin + smoke + impact dust).
- Name said → camera moves to that character + name label pops.
- Emotional line → face close-up (face ≈ half the frame). Action line → wide + shake + flash.
- Something new every 2–3 s (camera move, action, label, particles, cut).
- First 2 s = hook = the most dramatic image + gold title.
- A number in the script → big gold counter on screen.
- Time jump → dip to black. Flashback → circle wipe + sepia-violet tint.
- End: series title "BHAAG N" + cliffhanger sub-label ("Aage kya hua…?"), 1.5 s hold on the last frame.
- Mention extra characters that are not on the sheet (crowds as silhouettes, messenger crow, etc.).

## Step 4: PREVIEW (WAIT for OK, or self-check if the owner said "give me the final")
```
cd projects/<slug>/code && python preview.py 2.9,8.4,15.5,... contact.png
```
One still per scene at its key moment, 7 per row. Check yourself first: characters fully in frame, no label on a
face, labels readable, no empty frames, close-ups centred on the face. Fix, then show.
Also scan the whole timeline for crashes: `python -c "from engine import *; t=0\nwhile t<END: frame(t); t+=0.2"`.

## Step 5: RENDER + DELIVER
```
python tools/render.py projects/<slug> 8      # parallel, writes render/parts + render/END
tools/finish.sh projects/<slug>               # 2-pass loudnorm to -14 LUFS, mux, pop-scan
```
- Output: `final/<slug>_labels.mp4`, `final/<slug>_clean.mp4` (1080×1920, 60 fps, H.264 + AAC 48 kHz).
- QA before delivering: duration = END, frame rate 60, loudness about −14 to −15 LUFS (a quiet VO can sit at −14.8;
  don't clip it), the biggest frame jumps appear only at intended flashes, and you've looked at ~10 frames around transitions.
- Report: what's in each file, anything skipped, timing caveats, and SFX suggestions (thunder, drum hit, whoosh + impact on the curse…).
- Open the final file for the owner (`open final/<slug>_labels.mp4`).

## Step 6: FIX ROUNDS
Change only what's named → re-render → QA → deliver. Write every piece of feedback into `notes/project.md`, and
general lessons into `kb/02_style_guide_2d.md` (so the next video starts better).

## Step 7: POLISH + UPLOAD
Owner adds music/SFX/watermark in CapCut (export 1080×1920 at 60 fps), then says "upload …" → `kb/07_youtube_upload.md`.
Generate metadata (Hindi title, description, tags, hashtags, pinned comment) into `notes/youtube.md` beforehand.

## Speed / cost notes (local Claude Code vs claude.ai)
- Local render on the M5 is about 0.07 s per frame per worker; an 82 s 60 fps reel (4,900 frames × 2 versions) takes ~2–4 min with 8 workers.
- No message or run-time limits like the claude.ai free plan; nothing has to be re-uploaded each time.
