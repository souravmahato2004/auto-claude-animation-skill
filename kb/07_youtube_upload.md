# YouTube upload procedure (when the owner says "upload …")

Uploading is public-facing. The owner's own words in chat are the go-ahead **for that one video**. Before the final
Publish/Schedule click, I must know: **which file, visibility (public / unlisted / private / scheduled time), made-for-kids yes/no**.
If any of these weren't said, ask once, in one message.

## 0. OWNER RULE: part-wise videos (3 Dec 2026)
If a video is Bhaag/Part N: the **thumbnail shows "BHAAG N"** (`tools/thumb.py projects/<slug> --t <sec> --title "<SERIES>" --part N`)
and the **description says "Bhaag N"** (e.g. first line "Sati Ka Shraap – Bhaag 3 🔥"). `tools/yt_upload.py` refuses part videos without both.
**Length (owner, 3 Dec 2026): a part-wise Short is MAX 1 minute (60 s, end hold included).** The uploader refuses new part
uploads over 60 s. The MP3 can't be cut, so check the length when the MP3 arrives (Step 0), not at upload time.

## 1. Prepare (before opening YouTube)
- File: the owner's CapCut export if given (with music/SFX/watermark), otherwise `final/<slug>_labels.mp4`.
  Check: vertical 1080×1920, ≤ 3 min (Shorts limit), plays, has audio.
- Write `projects/<slug>/notes/youtube.md`:
  - **Title** (≤ 100 chars; aim ≤ 70): Hindi + one Hinglish keyword + curiosity, e.g. `नेपाल को मिला सती का श्राप 😱 | Sati Ka Shraap Bhaag 1 #shorts`
  - **Description**: 2-line hook, 3–4 line teaser (no spoilers of the twist), series line ("Bhaag 2 jald…"), 3–5 hashtags incl. `#shorts`.
  - **Tags**: 15 (Hindi, Hinglish, English), story names, places, "hindi kahani", "mythology story", "animated story".
  - **Pinned comment**: NONE by default (owner 6 Dec 2026: "upload without pinned comment"); `comment: no`. **Playlist**: the series name.
  - Made for kids: ask the owner once and store the answer here (`kb/09_project_log.md` → Channel settings). Mythology cartoons for a
    general Hindi audience are usually "No, not made for kids"; content aimed at children must be "Yes" (legal requirement, COPPA).
  - Altered/synthetic content disclosure: not required for clearly animated, non-realistic content. Mention it to the owner if a video ever looks realistic.

## 2. Upload with the browser (the Chrome profile signed in to your channel)
1. Open a new tab → https://studio.youtube.com → check the signed-in channel is the one in `channel/<name>/channel.json`; if not, stop and tell the owner.
2. Create → Upload videos → attach the file with the file-upload tool (absolute path).
3. Details: title, description, thumbnail (Shorts use a frame; skip), playlist, audience (made-for-kids answer), Show more → tags, language Hindi, category "Film & Animation" (or "Entertainment").
4. Video elements: skip. Checks: wait for the copyright check to finish; report any claim to the owner and stop.
5. Visibility: as the owner said. **Stop and confirm** before clicking Publish/Schedule if anything differs from what the owner said.
6. After publishing: copy the video link → add it to `notes/youtube.md` + `kb/09_project_log.md`, post the pinned comment if the owner wants.
7. Close the tabs I opened.

## 3. Never
- Never upload anything the owner didn't name. Never change channel settings, monetization or other videos.
- Never re-upload reference reels or other creators' videos.
- Never enter passwords; if YouTube asks for sign-in or verification, the owner does it.

## API upload (DEFAULT since 3 Dec 2026): `tools/yt_upload.py`
Full-quality original file, no browser. (The Chrome file tool can't send files over ~10 MB, and compressing loses quality: owner said no.)
1. Fill `notes/youtube.md` incl. the `## Upload` block (file, privacy public/unlisted/private/schedule, publish_at "YYYY-MM-DD HH:MM" IST, playlist, comment yes/no).
2. Dry run: `python tools/yt_upload.py upload projects/<slug>`. Check the printout, especially privacy + time.
3. Real: same command + `--yes`, only after the owner's go for THAT video (title + visibility/time + kids known). It refuses a
   wrong channel, re-uploads (`--force` to override), missing privacy (API default is PUBLIC!), non-vertical, >3 min, no audio.
4. It writes the link into `notes/youtube.md` → Result and appends a line to `kb/09_project_log.md`. Check: `... status projects/<slug>`.
- Login: `channel/hindi/secrets/` (client_secret.json + token.json, never print or share). `python tools/yt_upload.py auth` = owner signs in.
- Google facts (checked 3 Dec 2026, developers.google.com revision history): since 2 Nov 2026 unverified API projects are NO LONGER locked to
  private; videos.insert has its own bucket, 100 uploads/day. Your OAuth app (your own Google Cloud project) can stay in **Testing** with your account as the only test user, because
  "In production" needs a home page + privacy policy URL. So the login expires every 7 days: when the tool says "Not signed in", run
  `auth` in the background, open the printed AUTH_URL in your browser, and the OWNER clicks Continue/Allow (never Claude).
- API can't pin a comment (post it with `comment: yes`, owner pins in Studio) and can't set "altered content" beyond containsSyntheticMedia=false.
- `tools/upload_prep.sh` (HEVC <10 MB copy) exists only as a fallback for the browser route; don't use unless the owner asks.
