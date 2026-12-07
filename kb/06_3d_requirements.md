# 3D setup: status DONE (27 Nov 2026)

| Item | Where | Status |
|---|---|---|
| Free skill `mromidev/claude-animated-shorts` (MIT, commit e3b817b, 1 Nov 2026) | `~/.claude/skills/cartoon-3d-short/` (37 MB: SKILL.md, templates, 7 measured reports, 38 reference frames, 20 contact sheets) | installed; code reviewed: only local ffmpeg calls, no network |
| Remotion 4.0.547 + @remotion/three, bundler, renderer, cli | `studio3d/` (`package.json` pins versions) | installed, renders |
| three 0.170, @react-three/fiber 8.18, @react-three/postprocessing 2.19.1, postprocessing 6.36.7, React 18.3.1 | `studio3d/node_modules` (1.1 GB) | pinned (v3 composer bug, see kb/10) |
| Remotion headless Chrome shell (140 MB) | Remotion cache | auto-downloaded on first render |
| Kenney Nature Kit (329 models) + Fantasy Town Kit 2.0 (167 models), CC0 | `assets3d/kenney/` (zips + unpacked) | downloaded; 26 template models + colormap in `studio3d/public/bridge/kenney/` |
| mlx-whisper + `whisper-large-v3-turbo` (1.5 GB) | `.venv`, `~/.cache/huggingface` | installed; Hindi word times tested on the Sati VO |
| scipy (audio synth/mix templates) | `.venv` | installed |
| `tools/r3d.sh` | stills / render / clip / studio / clean, temp kept in `studio3d/.remotion-tmp` | tested |
| `tools/words.py` | Hindi/English word timestamps | tested |

Proof renders: `studio3d/out/test/v2_strip.jpg` (5 template stills, full look) and `studio3d/out/test/clip_0-150.mp4` (5 s, 1080×1920, 9 s to render).

## Not installed (only if needed later)
- Blender (rigged/realistic 3D, the author's paid "realistic 3D" workflow), `yt-dlp` (studying reference channels frame by frame).
- Remotion licence: free for individuals and small teams; check remotion.dev/license if the channel becomes a company with more than 3 people.

## What I need from you for each 3D video
1. A story: pick from `CHATGPT_PROMPT_3D.md` starter ideas or run that prompt in ChatGPT; or say "3D story likh <topic>".
2. The ElevenLabs MP3 (one steady narrator, Hindi, ~2.6–3 words/s, no long pauses).
3. OKs: shot plan → character sheet → preview stills.
Everything else (world, characters, camera, render, QA) I do in `studio3d/`.
