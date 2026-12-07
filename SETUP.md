# Setup

Tested on macOS (Apple Silicon). Linux works for everything except `tools/words.py` (it uses Apple's MLX Whisper).
Windows: use WSL2.

## 1. Install the system tools
| Tool | Version | macOS (Homebrew) |
|---|---|---|
| Python | 3.11+ | `brew install python@3.11` |
| Cairo (for pycairo) | any | `brew install cairo pkg-config` |
| ffmpeg | 6+ | `brew install ffmpeg` |
| Node.js | 20+ | `brew install node` |
| Claude Code | latest | see https://claude.com/claude-code |

Linux (Debian/Ubuntu): `sudo apt install python3.11-venv libcairo2-dev pkg-config ffmpeg nodejs npm`

## 2. Python environment
```bash
cd auto-claude-animation-skill
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## 3. 3D studio
```bash
cd studio3d
npm ci          # installs the exact pinned versions from package-lock.json (do not upgrade, see kb/10)
cd ..
tools/r3d.sh studio      # opens Remotion Studio in the browser. Pick a composition to preview it.
```
Quick render test (a few frames of an example video):
```bash
tools/r3d.sh stills BridgeShort out/test/x_ 100,700 0.5
```
The 3D compositions are silent; the voiceover is added in the finish step (`tools/finish3d.sh`).

## 4. Optional: the 3D Claude skill
The 3D pipeline was built on the free MIT skill **claude-animated-shorts**:
```bash
git clone https://github.com/mromidev/claude-animated-shorts ~/.claude/skills/cartoon-3d-short
```
`kb/10_pipeline_3d.md` in this repo overrides it where they differ.

## 5. Make a video
```bash
claude        # start Claude Code inside this folder
```
Then say **"new video"** (2D), **"new 3D video"** or **"English video"**, paste the HANDOFF block from your script, and give the
path to your voiceover MP3. Claude follows `CLAUDE.md` → `kb/` step by step and asks for your approval at each gate.

## 6. YouTube upload (optional)
1. In the [Google Cloud console](https://console.cloud.google.com), create a project and enable **YouTube Data API v3**.
2. OAuth consent screen: External, **Testing** mode, and add your Google account as a test user.
3. Credentials → Create OAuth client ID → **Desktop app** → download the JSON to `channel/hindi/secrets/client_secret.json`.
4. Edit `channel/hindi/channel.json` (name, handle). Sign in: `python tools/yt_upload.py auth`. It prints your channel id.
   Put that id into `channel_id`.
5. Dry run: `python tools/yt_upload.py upload projects/<slug>`, then real upload with `--yes`. Details: `kb/07_youtube_upload.md`.

Same for a second (English) channel with `--channel english`.

## 7. Instagram Reels (optional)
Needs an Instagram Creator/Business account and a Meta app token: see `kb/11_channels.md` → Instagram, then
`python tools/ig_upload.py token <TOKEN>` and `python tools/ig_upload.py check`.

## Secrets
Everything in `channel/*/secrets/` is git-ignored. Never commit tokens or `client_secret.json`.
