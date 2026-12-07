# Auto Claude Animation Skill

Make **animated story Shorts / Reels as code** with [Claude Code](https://claude.com/claude-code). It does not use AI video generators.
Two styles, both vertical 1080×1920 at 60 fps:

- **2D "Katha" style**: flat Indian story-cartoon puppets drawn with Python + Cairo (`engine/katha2d/`).
- **3D style**: flat cartoon characters in a colourful 3D world, rendered with three.js inside Remotion (`studio3d/`).

You write (or ask Claude to write) a script, make a voiceover MP3 (e.g. ElevenLabs), and Claude builds the animation scene by
scene, timing every action to the spoken words, then renders, checks loudness and gives you the final MP4s.

> **First time?** Follow [`SETUP.md`](SETUP.md). It installs everything and checks that it works.

## How it works
1. **Script**: paste `CHATGPT_PROMPT.md` (Hindi 2D), `CHATGPT_PROMPT_3D.md` (Hindi 3D) or `CHATGPT_PROMPT_EN.md` (English)
   into ChatGPT, or just tell Claude "write the script yourself". You get a **HANDOFF** block.
2. **Voice**: make the voiceover MP3 from the script lines (`kb/08_elevenlabs_voice.md`).
3. **Claude**: open this folder in Claude Code and say *"new video"* (2D) or *"new 3D video"* / *"English video"*,
   then paste the HANDOFF block and the MP3 path. `CLAUDE.md` tells Claude the whole procedure.
   You approve each step: timing → character sheet → scene plan → preview. Then it renders.
4. **Fixes**: say *"fix: scene 6 feels empty, add clouds"*. Only that part changes.
5. **Upload (optional)**: `tools/yt_upload.py` (YouTube API) and `tools/ig_upload.py` (Instagram Reels) once you add your own keys.

## Folder map
| Path | What |
|---|---|
| `CLAUDE.md` | Claude's operating manual (loaded automatically in every session) |
| `CHATGPT_PROMPT*.md` | Story/script prompts (Hindi 2D, Hindi 3D, English) and the HANDOFF format |
| `kb/` | Knowledge base: pipelines (2D, 3D, English), style guides, voice, upload, channel styles, project log |
| `engine/katha2d/` | 2D engine: puppet characters (`chars.py`), scenes (`engine.py`), character sheet, preview |
| `studio3d/` | 3D studio (Remotion 4 + three.js); every video lives in `studio3d/src/videos/<name>/` |
| `assets3d/kenney/` | Free CC0 3D model kits by [Kenney](https://kenney.nl) (license inside each kit) |
| `tools/` | Timing (`align.py`), Whisper word timestamps (`words.py`), 2D render, finish/QA, thumbnails, uploaders |
| `projects/` | One folder per video (script, timing, code, notes). Copy `projects/_template/` for a new one. Example projects show real code. |
| `channel/` | Channel config templates (`channel.json`). Put your keys in `channel/<name>/secrets/`. That folder is git-ignored. |

Example projects include their code, script and timing, but **not** their audio or rendered video. To re-render one,
add your own voiceover MP3 at `projects/<slug>/audio/` (Claude can re-time to it).

## Rules the pipeline follows
- The voiceover is never cut or stretched. The script lines are exactly what is spoken; one line = one scene.
- Actions land on their trigger word. Violence is shown symbolically. Legend is never presented as verified history.
- No AI images or video, no copyrighted characters or logos.

## License
Code and docs: MIT (see `LICENSE`). 3D models in `assets3d/kenney/`: CC0 by Kenney.
