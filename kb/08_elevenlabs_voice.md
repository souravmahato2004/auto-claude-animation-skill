# ElevenLabs voiceover guide (for animation-friendly audio)

## Your current settings (from your file names)
`ElevenLabs_<timestamp>_Anvi - Smooth Seductive Romantic_pvc_s50_sim75_v4.mp3`
→ voice **Anvi – Smooth Seductive Romantic** (professional voice clone), **stability 50**, **similarity 75**, model **v4**.
Worked well for Sati Ka Shraap (80.6 s, clean pauses, −26 LUFS raw → normalised to −14.8).

## Rules that make the animation precise
1. Paste the **Devanagari** script (better Hindi pronunciation); keep the line breaks: one script line per paragraph.
2. Leave a **½–1 s pause between lines**: a line break, plus "..." if it isn't enough. The aligner splits lines on pauses.
   (Inside a line, short breaths are fine.)
3. Don't change a word after recording. If you edit the text in ElevenLabs, send Claude the edited text.
4. Auto Tag / audio tags are OK (`[whispers]`, `[sighs]`, `[dramatic pause]`); Claude ignores anything in [brackets].
5. Generate 2 takes, keep the most dramatic one. Download MP3 (44.1 kHz, 128 kbps or higher).
6. Do NOT add music in ElevenLabs. Music and SFX go in CapCut after the render.
7. Voice choice: one narrator per series (consistency). For child-narrator stories search "kid"; for horror a deep male/old voice.

## What to send Claude
- The MP3 (drop it in the chat or put it in `projects/<slug>/audio/vo.mp3`).
- The exact lines (the HANDOFF block from ChatGPT).
