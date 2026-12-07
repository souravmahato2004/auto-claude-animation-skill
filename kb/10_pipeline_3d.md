# 3D pipeline: our own stories, "2D characters in a colourful 3D world" (Hindi)

Base: the free skill `cartoon-3d-short` (installed at `~/.claude/skills/cartoon-3d-short/`, MIT, by mromidev) +
our project `studio3d/` (Remotion 4.0.547 + three.js). Read the skill's `SKILL.md` for the look values and gotchas;
**this file overrides it** where they differ (Hindi, Mac, our folders, our rules).

## Overrides of the skill for this studio
| Skill says | We do |
|---|---|
| English only | **Hindi narration** (Devanagari VO from ElevenLabs), Hindi script formula below |
| Windows paths, `C:/…/chrome.exe`, D: drive temp | Mac: Remotion's own headless shell, `--gl=angle` (GPU/Metal), temp in `studio3d/.remotion-tmp` via `tools/r3d.sh` |
| Any speech-to-text for words.json | `python tools/words.py <vo.mp3> <words.json> hi` (mlx-whisper large-v3-turbo, Hindi, ~10 s per minute of audio) |
| `~/bridge-short/` for script/voice/sound | `projects/<date>_<slug>/` (same folder layout as 2D: audio, script, timing, notes, final) |
| No captions | Same default; Hindi captions only on request (needs a HarfBuzz text path) |
| Story about Western history | Our own stories: Indian history/science/folk, MODE B (true, fact-checked) or MODE C (original with a real-physics explanation) |

## Version pins (do not upgrade without testing)
React 18.3.1, three 0.170.0, @react-three/fiber 8.18.0, @react-three/postprocessing 2.19.1, postprocessing 6.36.7.
Reason: @react-three/postprocessing v3 (fiber 9 / React 19) creates its composer one tick late, so Remotion stills and frames render
as an empty sky colour. Found and fixed 27 Nov 2026.

## Hindi 3D script formula (adapted from the 20-short style bible)
1. **Hook = a paradox stated as fact, line 1, no intro.** "1600 saal se Delhi mein ek loha khada hai… aur aaj tak usme jung nahi lagi."
2. **Setting** in 1–2 lines: year, place, a named everyman (present tense: "Saal 402. Ek lohaar…").
3. **Escalation** 3–5 beats, each bigger; 1–2 deadpan jokes from real facts ("Kismat se… / Badkismati se…").
4. **Mystery beat:** one question ("Par aisa kaise?").
5. **Pivot: "Dekhiye…" / "Asal mein…"** → the real mechanism through an everyday analogy (chai ki patili, jhoola, matka).
6. **Payoff/twist** in the last line; the video ends on the last word. (For a series: a cliffhanger line.)
- Pace for Hindi: ~2.6–3 words/s, steady, almost no long pauses; 55–75 s.
- Every line must be drawable; props carry the jokes; every fact is sourced in `notes/project.md`.

## Steps
0. **Intake:** project folder from `projects/_template/`; story + HANDOFF (`CHATGPT_PROMPT_3D.md` or Claude writes it); fact sheet with sources.
1. **Voice:** ElevenLabs VO → `audio/vo.mp3` → `python tools/words.py … hi` → hand-check trigger words → `timing/words.json`.
   **Part-wise video: max 60 s total (owner, 3 Dec 2026)**; MP3 over ~58 s → tell the owner first (never cut/speed it).
2. **Copy the template:** `cp -R studio3d/src/videos/bridge studio3d/src/videos/<name>`; register `<Name>Short` in `studio3d/src/Root.tsx`;
   set `FPS`/`TOTAL` (frames = VO length + 1 s) in `story.ts`.
3. **Shot plan** in `story.ts`: `SHOTS` (frames, light day/golden), `XFADE` at place changes, `FLASH_AT` after the hook, `CAMS` per shot
   (smootherstep glides 18–40 f, creeping push-in on holds, kicks on impacts, 4–5° rolls), `DOF`, `FOREGROUND`. Reactions land 0–3 frames **before** the word.
   Show the owner the shot table (WAIT for OK).
4. **World** (`build.ts`, `paint.ts`, `world.ts`, `lights.ts`): rebuild the town as an Indian setting. Kenney CC0 kits are in `assets3d/kenney/`
   (329 nature + 167 town models: trees, rocks, crops, bridges, tents, campfires, walls, roofs, stairs, fountains, watermills, stalls);
   copy the needed `.glb` files to `studio3d/public/<name>/kenney/` (+ `Textures/colormap.png` for town models) and recolour them by
   material name (sandstone, lime-wash white, terracotta, indigo doors). Painted textures in code.
5. **Characters** (`toon.ts`, `cast.ts`): bean-head cards, plum ink, 3.5 head-heights, stick limbs, 14 faces; add Indian clothes
   (dhoti, kurta, pagdi, sari, ghunghat), props (lota, matka, diya, hammer, bullock cart). Character sheet stills → owner OK → LOCKED.
6. **Stills check:** `tools/r3d.sh stills <Comp> out/<name>/x_ 100,400,… 0.5` → side-by-side with `~/.claude/skills/cartoon-3d-short/references/frames/`
   (`python studio3d/scripts/sbs_sheet.py …`) → fix (camera inside walls, props blocking faces, teal leaves, flat lighting) → owner OK on preview.
7. **Look-match loop** (optional, for a big quality jump): one agent per area (colour, ink, light, textures, characters, depth, motion), each with
   its own sandbox copy and owned files; merge file by file; verifier scores. Only with the owner's OK (it costs a lot of tokens).
8. **Sound:** the skill's `templates/audio/*.py` synthesise SFX + an original score from an event table; mix music +3 dB, SFX −6 dB, voice
   unchanged, −14 LUFS. Or a voice-only render and the owner adds music in CapCut (default for us, like 2D).
9. **Render:** `tools/r3d.sh render <Comp> projects/<slug>/render/video.mp4 --scale 1.3333333333333333` (2K 1440×2560; a shorter 1.3333 fails: height must be an integer) or without scale (1080×1920);
   mux the VO: `ffmpeg -i video.mp4 -i audio/vo_norm.m4a -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac final/<slug>.mp4`
   (Remotion writes a silent track, so map explicitly). QA: `python studio3d/scripts/short_qa.py final.mp4 out/<name>/qa shots.json`.
10. **Clean:** `tools/r3d.sh clean` after the project.

## Measured speed on this Mac (M5)
Stills at 0.5 scale: ~1 s each after a ~30 s bundle. Video: 150 frames at 1080×1920 in 9 s (~17 fps), so a 70 s short takes ~2 min (2K ~2× longer).
