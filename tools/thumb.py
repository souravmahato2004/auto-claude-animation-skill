#!/usr/bin/env python3
"""Shorts thumbnail (1080x1920 JPG) from a frame of the final video, with the series title and, for part-wise
videos, a big "BHAAG N" badge (owner rule, 3 Dec 2026: part videos must show the part number on the thumbnail).

  python tools/thumb.py projects/<slug> --t 3.5 --title "SATI KA SHRAAP" --part 1
  -> projects/<slug>/final/<slug>_thumb.jpg   (then add `thumbnail: final/<slug>_thumb.jpg` to notes/youtube.md ## Upload)
Text is Roman/Hinglish (no Devanagari shaping on this Mac). Uses the Your Channel gold-text style.
"""
import sys, os, argparse, subprocess, importlib.util
import cairo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('brand', os.path.join(ROOT, 'channel/hindi/branding/make_brand.py'))
B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project'); ap.add_argument('--t', type=float, default=3.0, help='frame time in seconds')
    ap.add_argument('--title', required=True); ap.add_argument('--part', type=int)
    ap.add_argument('--video', help='default: final/<slug>_labels.mp4 (falls back to _clean)')
    ap.add_argument('--img', help='a designed hero still (e.g. a thumbnail-mode render, see kb/11) instead of a video frame')
    ap.add_argument('--ring', help='"x,y,r" red attention ring (1080x1920 px) around the key object')
    ap.add_argument('--label', default='BHAAG', help='part word: BHAAG (Hindi channel) or PART (English channel)')
    ap.add_argument('--ig', action='store_true', help='Instagram cover: title + pill inside the 3:4 grid crop (y 240-1680) -> final/<slug>_igcover.jpg')
    ap.add_argument('--nopop', action='store_true', help='--img is already colour-popped (e.g. render/thumb_frame.png)')
    ap.add_argument('--dy', type=int, default=0, help='move the picture down N px (top gap filled with a mirror of the top strip), to free the title area')
    ap.add_argument('--py', type=int, help='part pill centre y (default 1620, IG 1520)')
    a = ap.parse_args()
    proj = os.path.abspath(a.project); slug = os.path.basename(proj)
    frame = f'{proj}/render/thumb_frame.png'; os.makedirs(os.path.dirname(frame), exist_ok=True)
    pop = 'eq=saturation=1.18:contrast=1.06,unsharp=5:5:0.6'  # thumbnail colour pop: a bit more saturation, contrast, crispness
    if a.img:
        if a.ig: frame = f'{proj}/render/igcover_frame.png'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.img, '-frames:v', '1', '-vf', 'scale=1080:1920' + ('' if a.nopop else f',{pop}'), frame], check=True)
    else:
        vid = a.video or next((p for p in (f'{proj}/final/{slug}_clean.mp4', f'{proj}/final/{slug}_labels.mp4') if os.path.exists(p)), None)
        if not vid: sys.exit('no final video found')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a.t), '-i', vid, '-frames:v', '1', '-vf', f'scale=1080:1920,{pop}', frame], check=True)
    W, H = 1080, 1920
    sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); ctx = cairo.Context(sf)
    img = cairo.ImageSurface.create_from_png(frame)
    ctx.set_source_surface(img, 0, a.dy); ctx.paint()
    if a.dy > 0:   # mirror the top strip into the gap
        ctx.save(); ctx.rectangle(0, 0, W, a.dy); ctx.clip(); ctx.translate(0, a.dy); ctx.scale(1, -1)
        ctx.set_source_surface(img, 0, 0); ctx.paint(); ctx.restore()
    # darken top + bottom so text reads on any frame
    for y0, y1, up in (((0, 760, True), (H - 660, H, False)) if a.ig else ((0, 620, True), (H - 520, H, False))):
        g = cairo.LinearGradient(0, y0, 0, y1)
        g.add_color_stop_rgba(0, 0, 0, 0, .75 if up else 0); g.add_color_stop_rgba(1, 0, 0, 0, 0 if up else .8)
        ctx.set_source(g); ctx.rectangle(0, y0, W, y1 - y0); ctx.fill()
    # soft vignette pulls the eye to the centre (the hero)
    v = cairo.RadialGradient(W/2, H*.52, H*.28, W/2, H*.52, H*.72)
    v.add_color_stop_rgba(0, 0, 0, 0, 0); v.add_color_stop_rgba(1, 0, 0, 0, .45)
    ctx.set_source(v); ctx.paint()
    if a.ring:  # red attention ring with a white keyline
        x, y, r = map(float, a.ring.split(','))
        for col, lw in (((1, 1, 1), 22), ((.9, .1, .12), 13)):
            ctx.set_source_rgb(*col); ctx.set_line_width(lw); ctx.arc(x, y, r, 0, 6.2832); ctx.stroke()
    # short story title on top (owner, 4 Dec: short + crisp like "SATI KA SHRAAP"), the part number lower centre
    ty, py = (420, 1520) if a.ig else (290, H - 300)
    py = a.py or py   # IG profile grid shows only the centre 3:4 (y 240-1680)
    B.gold_text(ctx, a.title.upper(), W/2, ty, 190 if len(a.title) <= 16 else 150, 980, outline=24)
    if a.part:
        B.glow(ctx, W/2, py, 420, B.hx('FFB347'), .35)
        B.pill(ctx, f'{a.label} {a.part}', W/2, py, 96, pad=.8)
    out = f'{proj}/final/{slug}_{"igcover" if a.ig else "thumb"}.jpg'
    png = out[:-4] + '.png'; sf.write_to_png(png)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', png, '-q:v', '2', out], check=True); os.remove(png)
    print(out, round(os.path.getsize(out)/1048576, 2), 'MB')

if __name__ == '__main__':
    main()
