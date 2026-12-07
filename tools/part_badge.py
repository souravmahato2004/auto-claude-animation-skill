#!/usr/bin/env python3
"""Burn a small "BHAAG N" badge (Your Channel pill style) into a part video for its whole length, top-left (clear of the Shorts UI),
so the part number shows even where YouTube shows a video frame instead of the custom thumbnail (Shorts feed / shelf).
Video re-encoded at high quality (x264 crf 14, slow); the audio stream is copied untouched.
  python tools/part_badge.py projects/<slug> <in.mp4> <out.mp4> --part N
"""
import sys, os, argparse, subprocess, importlib.util, json
import cairo
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('brand', os.path.join(ROOT, 'channel/hindi/branding/make_brand.py'))
B = importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
ap = argparse.ArgumentParser(); ap.add_argument('project'); ap.add_argument('inp'); ap.add_argument('out'); ap.add_argument('--part', type=int, required=True); ap.add_argument('--label', default='BHAAG', help='BHAAG (Hindi) or PART (English channel)')
a = ap.parse_args()
pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', a.inp], capture_output=True, text=True).stdout)['streams'][0]
W, H = pr['width'], pr['height']; s = W / 1080
sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); ctx = cairo.Context(sf)
B.pill(ctx, f'{a.label} {a.part}', 0, 0, 1, pad=.8)  # measure
sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); ctx = cairo.Context(sf)
size = 40 * s
w = B.pill(ctx, f'{a.label} {a.part}', -1000, -1000, size, pad=.8)  # off-canvas: width only
sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); ctx = cairo.Context(sf)
B.pill(ctx, f'{a.label} {a.part}', 48 * s + w / 2, 175 * s, size, pad=.8)
png = os.path.join(a.project, 'render', f'badge_bhaag{a.part}.png'); sf.write_to_png(png)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.inp, '-i', png, '-filter_complex', '[0:v][1:v]overlay=0:0:format=auto,format=yuv420p',
                '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-c:a', 'copy', '-movflags', '+faststart', a.out], check=True)
print(a.out, round(os.path.getsize(a.out) / 1048576, 1), 'MB')
