# English channel animation style v2 (owner-approved 5 Dec 2026, Vasa v2: "fine and keep this consistent")
Every English video keeps THIS level. Base code: `studio3d/src/videos/vasa/` (copy it, keep the systems, swap the story).
Owner, 5 Dec 2026: "no need to verify those, just keep the style as we discussed and schedule them": for English videos
Claude runs the whole pipeline, schedules, and reports. (ElevenLabs credit rule still applies: owner ok on voice + credits.)

## Look (unchanged base)
- Flat 2D bean-head characters (Pen cards) lit by a painted 3D world, ink outlines, saturated sky, warm key + blue shadows,
  day → golden → deep night-blue for the "You see," explanation, gliding single camera per shot, DOF, crossfades, white flash after the hook.
- One-word captions (labels version), white Arial Black + black stroke at ~64 % height. 60 fps, 1080x1920, -14 LUFS.

## v2 detail bar (what made it "attractive")
1. **Hero object = detailed model, never a simple box/lathe.** Layered canvas textures (planks + grain + nails, painted
   friezes, gold trim), raised mouldings (wales/bands), sculpted ornaments from primitives (lion figurehead, crest, lanterns),
   secondary structure (rigging, ladders, platforms), small deck/props detail. Example: `buildShip()` in vasa/world.ts.
2. **Free CC0 kits for props**: Kenney (pirate-kit, etc.) in `assets3d/kenney/`, copied to `studio3d/public/<video>/kenney/`,
   loaded in `loadKit` with a `p_` prefix and placed with `prop()`.
3. **Living surfaces**: cloth that breathes/waves (sails, flags: vertex animation from `userData.base`), moving wave patch
   following the camera (`poseWaves`), foam ribbon at waterline, wake trail. Nothing big stays perfectly still.
4. **3D-style particle FX** (cast.ts): `burst()` = ballistic droplet cards + expanding foam ring + mist; streams for pouring;
   muzzle `flashFx` + smoke puffs; never a single flat splash card for a key moment.
5. **Ambient life** in every outdoor shot: gulls/birds (`gulls()`), crowd that reacts, small motion in the background.
6. **Acted reactions**: shocked/happy expressions on trigger words, thought bubbles, props that carry the joke.
7. **Thumbnail** = THUMB-mode hero still: the dramatic moment of the story + one shocked character close-up in the lower
   third, in focus (focus on the character, mild background blur), 2-4 word gold title (tools/thumb.py), checked at 405x720.
   No part pill unless a series. Set via API (channel phone-verified 5 Dec 2026).

## Workflow
Script (Claude picks topic, no repeats) → owner ok on voice/credits → VO → words.py en → build from the vasa template →
stills check by Claude → render labels + clean → sound.py (original music + SFX) → thumbnail → upload with
`privacy: schedule` + `publish_at` (IST) → delete temp files (stills, .remotion-tmp, render/video_*.mp4, thumb drafts).
