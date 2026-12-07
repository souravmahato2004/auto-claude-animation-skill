# AI YouTube Content Studio: operating manual for Claude

Channel goal: **Hindi / Hinglish animated story Shorts and Reels** (mythology, history-legends, folk-horror,
original village stories), made **as code** (no AI video generators): flat 2D Indian story-cartoon style
("Katha" style), 1080×1920, voiceover from ElevenLabs, script from ChatGPT (or from Claude).
**Upload channel = "Your Channel" (3 Dec 2026): real stories + original stories, made in 3D (`kb/10_pipeline_3d.md`) by default; see `kb/09` Channel settings.**
**Two channels since 4 Dec 2026: Hindi "Your Channel" (India) + an English channel (worldwide). Styles differ: `kb/11_channels.md`. Thumbnails = designed hero stills (kb/11).**
Owner works in Hinglish; reply in simple English or Hinglish, short and clear.

Read these before any video work:
- `kb/01_pipeline_2d.md`: the exact step-by-step procedure (THE procedure, follow it)
- `kb/02_style_guide_2d.md`: look, palette, camera, labels, and every fix the owner has asked for
- `kb/09_project_log.md`: what was made before and the owner's feedback
- `CHATGPT_PROMPT.md`: the prompt the owner pastes into ChatGPT; its HANDOFF block is the input format

## Commands the owner will say → what to do
| Owner says | Do |
|---|---|
| "new video", "naya video", hands over a HANDOFF block / script + MP3 | Run `kb/01_pipeline_2d.md` from Step 0. Make `projects/<date>_<slug>/` from `projects/_template/`. |
| "write the script yourself" / "tu hi script likh" | Do Phases 1–4 of `CHATGPT_PROMPT.md` yourself (topic list → research → script → HANDOFF), then wait for the voiceover MP3. |
| "ok", "approve", "approved" | Pass the current approval gate (timing → character sheet → scene plan → preview → render). |
| "approved, give me the final" | Skip remaining gates; still check preview stills yourself before the full render (say that you did). |
| "fix …" | Change ONLY what was named, re-render, re-run QA, deliver. Log the feedback in `kb/09_project_log.md` and, if it is a general rule, in `kb/02_style_guide_2d.md`. |
| "upload <project> …" | Follow `kb/07_youtube_upload.md`. Uploading is public-facing: confirm title + visibility + made-for-kids before the final Publish/Schedule click unless the owner already stated all three. |
| "English video", "English channel" | Follow `kb/12_pipeline_en.md` + style bar `kb/13_style_en_v2.md` (all phases; reference-channel style, one-word captions in labels version), prompt `CHATGPT_PROMPT_EN.md`, upload with `channel: english` (kb/11). |
| "3D video", "3D story", "like the bridge video" | Follow `kb/10_pipeline_3d.md` (it overrides the `cartoon-3d-short` skill: Hindi, Mac, our folders). Setup is DONE (`kb/06`). Project code lives in `studio3d/src/videos/<name>/`, files in `projects/<slug>/`. Story prompt: `CHATGPT_PROMPT_3D.md`. |

## Hard rules (never break)
1. The voiceover MP3 is sacred: never cut, stretch, speed, re-record or add to it. It is the only audio in our render.
2. Script lines given = exactly what is spoken. One line = one scene. Nothing on screen contradicts the script.
3. Characters are puppet draw-functions; after the owner approves the character sheet they are LOCKED (never redrawn differently).
4. Every action lands on its trigger word (0–3 frames early is fine, never late).
5. No AI-generated images or video, no watermark, no copyrighted characters/logos, no real channel's style copied 1:1.
6. Violence/death shown symbolically (diya blown out, red flash, silhouette); keep it family-safe.
7. Don't present legend/fiction as verified history or scripture; flag doubtful facts to the owner before rendering.
8. Approval gates: timing table (show, continue) → character sheet (WAIT) → scene plan (WAIT) → preview contact sheet (WAIT) → render.
9. Deliver two files: `<slug>_labels.mp4` (labels + titles) and `<slug>_clean.mp4` (no text). 60 fps default (owner's choice after v3), −14 LUFS target.
10. Save as you go: every project keeps `script/`, `timing/`, `code/`, `notes/project.md` up to date so work can resume in a new session.

## Environment (see SETUP.md; built on an Apple Silicon Mac)
- Python venv: `source .venv/bin/activate` (numpy, pillow, pycairo installed). ffmpeg 9.1 via Homebrew.
- Tools: `tools/align.py` (line timing), `tools/words.py` (Whisper Hindi word timestamps, mlx large-v3-turbo), `tools/render.py` (2D parallel render, ~8 workers), `tools/finish.sh` (loudness + mux + QA scan), `tools/r3d.sh` (3D stills/render/clip/studio/clean).
- 3D: `studio3d/` (Remotion 4.0.547, three 0.170, fiber 8, postprocessing 2.19.1, React 18; versions are pinned on purpose, see kb/10), CC0 models in `assets3d/kenney/`, skill at `~/.claude/skills/cartoon-3d-short/`.
- Engine template: `engine/katha2d/` (chars.py puppets, engine.py scenes, sheet.py, preview.py). Copy into each project's `code/`, then write new characters/scenes for that story.
- Browser (optional): a Chrome profile signed in to your YouTube channel, for browser uploads (`kb/07`).
