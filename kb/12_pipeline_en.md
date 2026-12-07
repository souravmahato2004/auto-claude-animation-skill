# English channel pipeline (Your English Channel): all phases

Genre + style = the reference channel studied in the Mr omi tutorial (https://youtu.be/OtbLL6OBNE4),
measured in `~/.claude/skills/cartoon-3d-short/references/` (STYLE_BIBLE.md, 20 contact sheets, 38 frames). Re-studied 5 Dec 2026.
Never name the reference channel publicly. Build = `kb/10_pipeline_3d.md` (3D, 60 fps), with the English rules below.
**Detail bar = `kb/13_style_en_v2.md` (owner-approved Vasa v2 style; keep it on every English video).**

## What the reference does (re-check list)
- One standalone "unbelievable but TRUE" story per short, 31-78 s (median ~60), people learn the real reason at the end.
- **Speech starts on frame 1-4.** No intro, logo, title card, music lead-in or silent first shot.
- **Hook = sentence 1, starts straight on the subject/action** ("They buried a man alive with a bell tied to his finger.",
  "Seventy-four soldiers knock down an iron bridge just by walking across it."). Never open on a date, "In 1628", "Did you know",
  "Imagine" setup or a question; the date goes in line 2 (setting).
- Setting (present tense, named everyman, numbers) → escalation 3-6 beats (mocking lines, 1-2 deadpan jokes from real facts)
  → one mystery beat → **"You see,"** → mechanism via ONE everyday analogy → ironic last line; the video ends on the last word.
- ~3.0 words/s (2.9-3.1, the Vasa pace; owner 5 Dec: Pisa/Mars v2 at 3.9 felt a little fast), natural pauses, one steady male narrator, -14 LUFS.
- **One-word captions**: white bold sans, thin black outline, lower-middle (~62-72 % of the height), hard swap on every word.
  → our `_labels.mp4` = these captions; `_clean.mp4` = no text.
- Picture: flat 2D characters lit by the 3D world, ink outlines on 3D, saturated colour, warm key + blue/violet shadows,
  lighting follows the story (day setup → deep night-blue for the explanation), camera glides (almost no hard cuts),
  effects as flat sprites (splash, speed lines, sparkles, smoke puffs), every sentence illustrated literally, props carry the joke.

## Phases (one owner check at the end, except credits)
0. **Topic check:** not in kb/09, projects/, either YouTube channel, or the reference sheets (skip what the reference covered).
1. **Topics + pick:** Claude picks (owner: "Claude picks the topic"), MODE B true by default.
2. **Fact sheet** with sources → `script/facts.md`; flag doubtful facts to the owner before rendering (hard rule 7).
3. **Script** → `script/script.txt` (one line = one shot), 135-150 words (~45-50 s at the Vasa pace, owner 5 Dec: ~45 s, never speed up the voice), formula above. Self-check: hook's first word is the
   subject/action, "You see," present, last line ironic, words ≤ 150.
4. **Voice (ASK FIRST, credits):** show the owner voice + settings + characters + expected length and wait for "ok".
   Test ONE line (~100 chars) first, measure words/s (target 2.9-3.1 = Vasa pace; WikiBrad on Eleven v4, Speed 1.0; never above 1.0),
   then the full script. One English narrator for the whole channel (keep once chosen). Auto-tag on (tags never change words).
   Keep 2 takes, pick the better, `audio/vo.mp3`.
5. **Timing:** `python tools/words.py audio/vo.mp3 timing/words.json en` → trigger words per line.
6. **3D build** (`kb/10`): copy a template into `studio3d/src/videos/<name>/`, world + characters + SHOTS/CAMS/DOF per line,
   effects sprites, thumbnail mode (THUMB) hook.
7. **Stills check** (0.5 scale, one per shot) side by side with the reference frames; fix before rendering.
8. **Captions** (labels version): one word at a time from words.json, reference look.
9. **Sound:** skill `templates/audio/` SFX + original score; voice untouched; -14 LUFS.
10. **Render + QA:** 1080x1920 (or 2K), 60 fps; `<slug>_labels.mp4` + `<slug>_clean.mp4`; check stills of the final.
11. **Thumbnail:** designed hero still + 2-4 word English title (kb/11), PART pill only for a series.
12. **Upload:** `channel: english`, Private with all metadata (title < 60 chars, 2-3 line description with the fact
    source, 3 hashtags, not for kids) → owner watches → "publish".
