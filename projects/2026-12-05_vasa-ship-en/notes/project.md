# Vasa (English channel, MODE B true) — 2026-12-05
Pipeline: kb/12_pipeline_en.md. Script: script/script.txt (18 lines). Facts: script/facts.md.
Status: script v2 (hook starts on the subject). VO: first 2 takes (Brad, v4, s50/sim75) were 96 s = too slow, NOT used
(audio/take1-2.mp3, old hook). Old account credits spent; new ElevenLabs account (10k credits) — ask owner before any Generate.
Next: 1-line pace test (owner ok) → full VO → words.py en → 3D build (harbour, Vasa ship, deck test, sinking, cross-section,
book-stack analogy, seabed + divers, museum) → captions labels version → sound → render → thumbnail "THE SHIP THAT SANK".
- 5 Dec: pace test (WikiBrad - Fast & Informative, line 1) BLOCKED by ElevenLabs "Unusual activity detected: free tier usage
  disabled from this IP" (several free accounts on one connection). 0 credits used. Needs a paid plan (Starter ₹88 first month)
  or an MP3 from the owner. Claude must not try VPN/new accounts to get around it.
- 5 Dec (after recharge): pace test WikiBrad line 1 = ~5 s (3.4-3.7 w/s). Full VO generated once (2 takes, both 83 s;
  ~1,300 credits/take; 28.8k left). audio/vo.mp3 = take 1 (83.41 s, 240 words, 2.9 w/s incl. pauses) — slower than the
  reference (3.7); next time try ElevenLabs Speed 1.1-1.15.
- Build: studio3d/src/videos/vasa (comp VasaShort, 5030 f @60). Sets: harbour + procedural Vasa (gun ports open, sails,
  roll/sink), deck test, admiral + thought bubble, section slice (night), book stack, seabed + divers, museum.
  Captions = captions.ts (one word, inputProps {captions:true}). Sound = code/sound.py (original music + SFX, -14 LUFS).
- Renders: final/vasa_clean.mp4, final/vasa_labels.mp4. Next: owner review -> thumbnail -> upload Private (needs
  English-channel uploader auth).

## v2 graphics upgrade (5 Dec 2026)
Owner: "ship looks very simple, water splashes too; improve graphics + attractive thumbnail" (no resolution change).
Same story/shots/timing/VO/mix. Ship: lion-mask lids, planked hull + wales + friezes, gilded stern + quarter galleries + lanterns,
lion figurehead, shrouds/ratlines/stays/tops, seamed breathing sails, waving flags, deck props (Kenney Pirate Kit CC0).
Water: moving wave patch, hull foam ribbon, wake. FX: droplet bursts + foam rings + mist, gun-port streams, muzzle flashes, gulls.
Thumbnail: final/2026-12-05_vasa-ship-en_thumb.jpg (THUMB cam [-2,1.45,8] look [-18,4.2,-34] fov 54, admiral shock at x -2.6 z 5.6, frame 2478).
Final: vasa_labels.mp4 + vasa_clean.mp4, 83.8 s, 60 fps, -14.0 LUFS, peak -1.0. Temp files deleted.
