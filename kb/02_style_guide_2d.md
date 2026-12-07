# 2D Katha style guide + lessons learned

## Format
- 1080×1920 vertical, **60 fps** (owner moved from 30 → 60 after juddery zooms), H.264 CRF ≤18, AAC 48 kHz 192k.
- Loudness: −14 LUFS integrated target (two-pass loudnorm, linear). PDF prompt says −14, docx says −16; we use −14.
- Two deliverables: `_labels` (pills + gold titles + counters) and `_clean` (no text at all).
- End with a 1.5 s hold on the final frame (embers keep moving, nothing frozen).

## Look (flat 2D Indian story-cartoon)
- Flat colours, soft dark outlines (#29190F-ish, ~5 px), simple bold shapes, big expressive eyes with white highlights.
- Gods and kings: gold crowns, jewellery, halos. Women: sari, sindoor, bindi, bun with flowers, nose ring, bangles.
- Anti-aliased drawing with **pycairo** (installed). Characters are puppets: body, head, eyes, brows, mouth, arms (shoulder + elbow), legs, props, each with a pivot.
- Mood palettes (smooth vertical gradient skies):
  | Mood | Colour | Scenery |
  |---|---|---|
  | Night / mystery / hook | indigo `#141B3D` | moon, stars, mountain silhouettes, bare tree |
  | Plotting / omen | dusk purple `#4A2B4A` | crows, cracked earth, hills |
  | Danger / order / death / curse | maroon `#4A0E1E` | almost empty, low figures, glowing eyes |
  | Good times / court / prosperity | warm gold `#C89B3C`, earth `#6B4226` | temples, rays |
  | Heat / sun / action | hot orange `#FF8A2A` | sun with glow |
- Effects: god rays, glow, sparkles, embers, smoke, flames, rain for sadness, shockwave rings, white flash on divine/impact moments, lightning, coin rain.
- Labels: small rounded pill, dark brown `#3A2316`, gold border `#E8B53A`, cream text `#F6E9CC`, Roman Hinglish, names/key words only
  (KAJI BHIM MALLA, TIBET, MRITYUDAND). 3–4 big gold gradient titles per reel (hook, twist, "BHAAG 1" + "Aage kya hua…?").
- Numbers: big gold counter counting up (0→400).
- Never leave a scene frozen: slow camera move + at least one moving thing (blink, breathing bob, wind, particles).

## Camera rules (from owner's fix rounds; these are hard rules)
1. **One slow continuous move per scene** (push in OR pull out OR pan). No stop-start keyframes inside a scene.
2. If a scene needs several keys, use **PCHIP (monotone cubic) in log-zoom** (`camkeys()` in engine.py), never linear segments with ease at each key.
3. Then smooth the camera with the Gaussian time filter (`smooth_cam`, ±0.4 s window).
4. **Fixed vertical anchor (cy) per scene**: zooming must not make the picture bob up/down. Owner complaint: "video is moving up and down while zoom".
5. Shake only on impact words (decaying, 0.35–0.7 s). No hand-held float.
6. Crossfade (0.5 s, eased) centred on the middle of the pause between lines, and **the scene switch happens at that same moment**.
   Owner complaint: "scene reappears for a millisecond" was caused by the fade ending before the scene switch.
7. Check: `max camera jerk` loop (see engine notes) and zero vertical drift per scene, before rendering.

## Content rules (from owner's feedback)
- "Kingdom" means a kingdom: city wall, many houses (Newari brick houses with carved windows), palace wings, tall multi-tier temple, flanking temples, a skyline of temples/stupas, people in the square. Never 3 houses.
- Journeys need nature: snow peaks, waterfall, green hills, pine forest, river, prayer flags, wildflowers, clouds, birds, with parallax layers.
- Reactions must be acted: when a lie is told to a king, he is first **shocked** (wide eyes, O-mouth, jolt back, shock lines), then **angry** (narrow eyes, gritted teeth, red glow pulse, anger mark, shouting).
- A scroll unrolls from the centre (rods spin). It does not page-flip.
- A drop of blood/ink: falls, hits, then **floods the whole screen** and fades out into the next scene.
- Execution/death: symbolic only (pointing silhouette, red flash, diya blown out, plume falling).

## Script/voice rules that help the animation
- 8–15 lines for ~45–60 s; 13 lines fit 80 s. One picture per line, one event per line.
- ½–1 s pause between lines (the aligner needs them); "..." for dramatic pauses.
- First line = hook (most dramatic question/statement). Last line = cliffhanger for the next part.
- Character briefs must say the species/person clearly ("VULTURE", "old Brahmin woman"), plus colours, outfit, props and personality.

## Text rendering note
- cairo's simple text API cannot shape Devanagari (matras and conjuncts break). Keep on-screen text in Roman Hinglish
  unless we add Pango/HarfBuzz text (`brew install pango` + PyGObject, or Pillow with libraqm). Ask before switching.
- The "Poppins" font isn't installed on this Mac; cairo falls back to a system sans. Optional: install Poppins/Baloo 2 for nicer titles.
