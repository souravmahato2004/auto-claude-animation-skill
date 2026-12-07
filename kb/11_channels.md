# Two channels: Hindi (India) and English (worldwide)

Owner, 4 Dec 2026: "two channels, one English for a foreign audience and one for an Indian audience; manage the style for
English and Hindi separately; the English one learns its story style from the reference channel".
Both use the same 3D look and pipeline (`kb/10_pipeline_3d.md`). **Owner 5 Dec 2026: Hindi videos keep the English channel's animation quality** (build from the newest English video folder: microwave / emuwar / sticky). What changes is the language, the story formula, the text and the voice.

| | **Hindi: Your Channel** | **English: Your English Channel (@YourEnglishChannel)** |
|---|---|---|
| Folder | `channel/hindi/` | `channel/english/` |
| Audience | India, Hindi/Hinglish | US/UK/CA/AU first, worldwide |
| Story prompt | `CHATGPT_PROMPT_3D.md` | `CHATGPT_PROMPT_EN.md` |
| Format | series: ~5 parts ("Bhaag N"), each ≤ ~60 s, cliffhanger ending | **standalone** ~45 s shorts (soft; owner 5 Dec), one story = one video (reference style); series only if the owner asks |
| Hook | line 1 uses 4W+1H (kya/kyun/kahan/kab/kaise) | sentence 1 = paradox stated as fact, starts on the subject/action (no date first) |
| Pivot / payoff | "Dekhiye…" / "Asal mein…" + analogy; cliffhanger for parts | "You see," + everyday analogy; ironic last line; ends on the last word |
| Pace | ~2.6–3 words/s | ~3.7 words/s, almost no pauses (reference measured 3.5–4.1) |
| Voice | best fit per story, the same voice in a series (Himalaya: Anvi), Auto-tag on | one steady male English narrator for the whole channel (pick once in ElevenLabs, then keep), Auto-tag on |
| Thumbnail title | short Hinglish, 2–4 words: "SATI KA SHRAAP", "EVEREST KA RAAZ" | short English, 2–4 words: "THE SINGING BRIDGE" |
| Part label | `BHAAG N` (thumb + badge in video + "Bhaag N" in description) | `PART N` only if it is a series (`--label PART`) |
| Title | Devanagari hook + "| <Series> – Bhaag N", under ~60 chars | English curiosity hook, under 60 chars, max 1 emoji |
| Description | 3–6 short lines: hook, "📺 <Series> – Bhaag N (5 mein se)", ⏮️ Bhaag 1 link, ▶️ next part link/time, fiction note, 3–4 hashtags | 2–3 lines: hook, the real fact + source name, fiction note if any, 3 hashtags |
| Made for kids | No | No |

English phases + one-word captions (labels version): `kb/12_pipeline_en.md`.

## Thumbnails (both channels; owner, 4 Dec 2026)
"Make attractive thumbnails, do some editing, creative, like Part 1 (holding the fossil with a sus face and the background).
Part number lower centre, the eye-catcher in the middle, just that; the story on top, short and crisp like 'Sati ka Shraap'."
1. **A designed hero still, not a random video frame.** Render one frame from the 3D scene in *thumbnail mode*: a free camera,
   a character close-up with a strong expression (shock / suspicious / grin), and the key object in hand or right behind them.
   Exaggerating is fine (Bhaag 2: a giant Tenzin on the map while India's plate comes at him with the arrow).
   ```
   PROPS='{"thumb":{"cam":{"pos":[x,y,z],"look":[x,y,z],"fov":44},"cInf":3,"focus":[x,y,z],"hide":true,
     "people":[{"who":"tenzin","x":..,"y":..,"z":..,"expr":"shock","prop":"fossil","headTilt":-5,"scale":1}],
     "yaks":[{"x":..,"z":..,"right":true,"sit":true}]}}' tools/r3d.sh stills <Comp> ../projects/<slug>/render/thumb/hero_ <frame> 1
   ```
   `frame` picks the place and the world state (sea, map, block...); `hide` removes that shot's own characters; `scale`
   makes a giant. Every story's story.ts/cast.ts carries this hook (THUMB, search "thumbnail mode"): copy it into new videos.
2. `python tools/thumb.py projects/<slug> --img projects/<slug>/render/thumb/hero_<frame>.jpg --title "EVEREST KA RAAZ" --part N [--ring x,y,r] [--label PART]`
   adds colour pop, a vignette, the gold title on top (big when ≤ 16 characters), the part pill lower centre and an
   optional red ring around the key object.
3. Keep the middle clear for the hero: the title uses the top ~380 px and the pill y 1540–1700. Check the result at
   phone size (≈ 405×720) before uploading. All parts of a series use the same title, layout and lighting family.

## Uploading
`notes/youtube.md` → `## Upload` gets `channel: english` for English videos (no line = `hindi`).
`python tools/yt_upload.py auth --channel <hindi|english>` signs in once in your browser. Your Google Cloud OAuth app can stay in
**Testing** mode: add your Google account as a **test user** (Cloud console → APIs & Services → OAuth consent screen → Test users).
After sign-in, put the printed channel id into `channel/<name>/channel.json`; the uploader refuses to upload until then.
Setup details: `SETUP.md` → "YouTube upload (optional)".

## Instagram (optional)
- Post Reels with `tools/ig_upload.py` (Instagram API with Instagram Login, resumable upload of the SAME file as YouTube, no re-encode).
  Caption = notes/instagram.md ## Caption, else built from youtube.md (YouTube links → "link in bio", #shorts → #reels).
- Token: a long-lived token from your Meta app dashboard → `python tools/ig_upload.py token <TOKEN>`, stored in
  `channel/hindi/secrets/ig_token.json` (git-ignored). Put your `instagram` username and `instagram_id` in `channel/hindi/channel.json`.
- Uploads above ~15 MB may fail at Meta ("ProcessingFailedError"); covers by `cover_ms:` (video frame).
