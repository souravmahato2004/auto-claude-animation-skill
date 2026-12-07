# katha2d engine (pycairo), rebuilt from the Sati Ka Shraap chat, final v3

- `chars.py`: puppet character system: `Pose` (lean, bob, head, armA/armB (shoulder, elbow), eyes, mouth, gaze, blink, sob, legs, t),
  `Spec` (skin, robe, trim, sleeve, sash, shawl, hair, female, width, belly, moustache, beard, headgear, prop, jewel), `human()`,
  eye moods (normal happy sad angry shocked shut dizzy crying glow sly), mouths (neutral smile frown smirk grin open o wail grit shout),
  headgear `Turban`, `Topi`, `Crown`; props `Sceptre`, `Scroll`, `Diya`; `necklace()`; animal `yak()`.
  Sati characters: `bhim`, `raja`, `patni`, `darbari1`, `darbari2`.
- `engine.py`: scenes `sc1..sc13` (each draws in world coords and returns camera `(zoom, cx, cy, shake_x, shake_y)`),
  helpers (sky gradients, stars, moon, sun, mountains with snow/rim, clouds, embers, rain, flash, shockwave, rays, lightning,
  silhouette, diya, pagoda, newar_house, old_city kingdom, modern_city, crowd, birds, crow, coins, parchment unroll, blot),
  `Overlay` labels/titles/counter, PCHIP `camkeys`, Gaussian `smooth_cam`, crossfade at pause centres (`bound`), `frame(t)` → (clean, labels).
- `sheet.py`: character sheet (4 poses each). `preview.py t1,t2,... out.png`: contact sheet.
- Rendering: `python tools/render.py projects/<slug> 8` then `tools/finish.sh projects/<slug>`.

New story = copy these files to `projects/<slug>/code/`, keep the helpers/camera/transition system, replace the characters
(after approval they're locked) and the scene functions + `S`/pauses from `timing/timing.json`.
`_history/` = the chat's original timing scripts and the Sati lines.
