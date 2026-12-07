# Himalaya Mein Samundar – Bhaag 1 (series of 5)
- Slug / folder: projects/2026-12-04_himalaya-samundar-bhaag1 (Bhaag 2–5 get their own folders when their VO arrives)
- Mode: B (true science) with a fictional everyman (Tenzin + yak Bholu). Fictional characters, real geology: say so in the description.
- Format: 3D (kb/10), part-wise → each Bhaag max 60 s, BHAAG N on thumbnail + "Bhaag N" in description.
- Status: intake (script from ChatGPT, chat "Suggest Nepal Topics")
- Owner asks (4 Dec 2026): Nepal, curious kind, ~5 parts, every part ends on a curious cliffhanger, Claude picks the topic.
- Topic pick: ChatGPT Phase 1 #3 "Nepal ke pahadon mein samundar ke jeev" (picked by Claude: only topic that carries 5 parts).

## Series arc (ChatGPT Phase 2, checked by Claude)
1. Pahad par samundar ka patthar: Tenzin finds an ammonite fossil ~4,000 m, Mustang → "samundar yahan aaya kaise?" (analogy: hoofprint in mud)
2. Bharat ka safar: India a separate landmass, Tethys sea, drift ~15–20 cm/yr (est.) → "takkar ne kya kiya?" (snail)
3. Takkar: collision ~5–6 crore yrs ago (debated 34–65 Ma), seabed folds/uplifts → "Everest ki choti par?" (carpet folds)
4. Everest summit: Ordovician marine limestone (~46–47 crore yrs), crinoid/trilobite/ostracod fragments → "takkar aaj bhi ruki nahi" (shell on rising platform)
5. Aaj bhi: convergence ~4–5 cm/yr; 25 Apr 2015 Mw 7.8, Everest ~3 cm SW (horizontal) → payoff: sea in a herder's hand (heavy box/friction)

## Facts + sources (from ChatGPT fact sheet; Claude spot-checked)
- Jurassic ammonites, Muktinath area (paper 1983, "On some Jurassic ammonites from Muktinath"); Muktinath ~3,800 m (Nepal Tourism Board). Jurassic ≈ 201–143 Ma.
- Ammonite = extinct marine cephalopod (squid/nautilus relative), NOT a snail. Script must say "ghonge jaisa khol".
- India drift: Kumar et al. 2007 Nature ~18–20 cm/yr; MIT ~15 cm/yr; 2024 Nature peak ~18 cm/yr. Speed varied → say "kareeb 15 se 20 cm".
- Collision: commonly 50–55 Ma; published range 34–65 Ma → "kareeb 5–6 crore saal pehle".
- Everest 8,848.86 m (Nepal–China, 8 Dec 2020). Summit = Qomolangma Fm, Ordovician limestone (Sakai et al. 2005; IUGS).
- 2015 Gorkha quake Mw 7.8, 25 Apr 2015; Everest ~3 cm SW (survey/GPS data reported by USGS/Chinese survey). Not a height gain.
- Don't use the 2024 river-capture uplift theory (disputed 2026).

## Fact flags / doubts
- Tenzin, Bholu and the find are fictional → description must say "story characters fictional, science real" (hard rule 7).
- Avoid "Shaligram"/religious angle (owner-safe choice; Kali Gandaki ammonites are sacred to many).

## Script status (4 Dec)
- ChatGPT Phase 3 scripts (~150 words each) trimmed by Claude to 140–143 words (old Anvi VO pace ≈ 2.6 words/s → ~54–55 s).
- Bhaag 5 last line: "करोड़ साल" → "करोड़ों साल" (fossil is Jurassic, ~15–20 crore yrs).
- Final lines: projects/2026-12-04_himalaya-samundar-bhaagN/script/lines.txt

## HANDOFF
- Series HANDOFF (Tenzin, Bholu, geologist in Bhaag 4, props, 69 shots, thumbnails): notes/handoff_series.md
- Note: HANDOFF line meanings match the trimmed lines.txt.

## Approvals
- [x] script/HANDOFF (4 Dec)
- [x] VO made by Claude in ElevenLabs (4 Dec, free plan): Anvi, Eleven v4, s50/sim75, Auto-tag ON (owner asked).
  Takes: audio/take_A_gen1.mp3 (60.0 s, clear pauses between lines, −25.7 LUFS) = **vo.mp3**; audio/take_B_gen2.mp3 (58.9 s, few pauses).
  Untagged first try was 63.9 s. Owner: a little over 1 min is acceptable. Both takes checked with Whisper: all 14 lines spoken.
- [x] shot table (14 shots, one per line): studio3d/src/videos/himalaya/story.ts SHOTS + timing/shots.json
- [~] character sheet / preview: owner said "show me the first complete video" -> gates skipped; Claude self-checked preview stills
  (render/stills/a_..g_) and fixed: floating terrain (peak tails lifted the valley 35 m), mountains too close/huge, walk framing,
  boulder in shade, last-shot focus, yak card cutting the wall.
- [x] rendered 4 Dec: final/himalaya-samundar-bhaag1_clean.mp4 (2K 60 fps, 61.03 s, -14.6 LUFS, QA clean; only planned pops f1596 snap zoom, f1997 shock). No captions (3D default) so no separate labels file.
- [ ] owner approval of Bhaag 1 -> then Bhaag 2-5 VOs + videos

## 3D build (4 Dec)
- Code: studio3d/src/videos/himalaya/ (composition HimalayaShort1, 60 fps, 3662 f = VO 60.03 s + 1 s hold), copied look stack from bridge.
- New: creatures.ts (Bholu yak side-view walk/graze/chew, ammonite, fossil decal, mud+hoofprint wet->dry, kelp, bubbles, light rays),
  world.ts (procedural Himalaya: ochre strata foothills, snow peaks 3 km away on the -z side; Mustang flat-roof houses with dark
  parapets + firewood; pasture rocks/grass; layered boulder with embedded spiral; ancient sea at x=5000 with teal fog),
  toon.ts additions (beanie hat, "fossil"/"fossilUp"/"stick" props).
- Characters: Tenzin = maroon jacket, mustard beanie, brown skin; Bholu = black yak, white forehead patch, brass bell, half-lid bored eyes.
  Villagers (Ama, kid) in the village shot only. No prayer flags / religious symbols (family-safe + no religion angle).
- Render: tools/r3d.sh render HimalayaShort1 ../projects/<slug>/render/video.mp4 --scale 1.3333333333333333 (2K 1440x2560).
- Audio: audio/vo_norm.m4a = vo.mp3 two-pass loudnorm (-14.6 LUFS, TP -1.4) + 1 s silence pad at the end (no other sound).
