"""Step 5 (RENDER): render a project's engine to video parts in parallel.

Usage (venv active, from project root):
    python tools/render.py projects/<slug> [workers]

Needs projects/<slug>/code/engine.py exposing W, H, FPS, END and frame(t) -> (clean_surface, labels_surface).
Writes render/parts/{clean,labels}_<k>.mp4 and render/END, then run tools/finish.sh projects/<slug>.
On an M5 (10 cores) 6-8 workers is a good default.
"""
import os, sys, subprocess, time

proj = os.path.abspath(sys.argv[1]); workers = int(sys.argv[2]) if len(sys.argv) > 2 else 6
code, parts = os.path.join(proj, 'code'), os.path.join(proj, 'render', 'parts')

if os.environ.get('KATHA_WORKER'):
    part, n = map(int, os.environ['KATHA_WORKER'].split('/'))
    sys.path.insert(0, code); os.chdir(code)
    from engine import W, H, FPS, END, frame
    N = int(round(END * FPS)); a, b = N * part // n, N * (part + 1) // n
    def enc(name):
        return subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                                 '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', name], stdin=subprocess.PIPE)
    pc, pl = enc(os.path.join(parts, f'clean_{part:02d}.mp4')), enc(os.path.join(parts, f'labels_{part:02d}.mp4'))
    for f in range(a, b):
        c, l = frame(f / FPS)
        pc.stdin.write(bytes(c.get_data())); pl.stdin.write(bytes(l.get_data()))
    pc.stdin.close(); pl.stdin.close(); pc.wait(); pl.wait()
    sys.exit(0)

os.makedirs(parts, exist_ok=True)
for fn in os.listdir(parts):           # only our own part files are replaced
    if fn.startswith(('clean_', 'labels_')) and fn.endswith('.mp4'): os.remove(os.path.join(parts, fn))
sys.path.insert(0, code); os.chdir(code)
from engine import END
open(os.path.join(proj, 'render', 'END'), 'w').write(str(END))
t0 = time.time()
procs = [subprocess.Popen([sys.executable, os.path.abspath(__file__), proj], env={**os.environ, 'KATHA_WORKER': f'{k}/{workers}'}) for k in range(workers)]
codes = [p.wait() for p in procs]
print('render exit codes', codes, f'{time.time() - t0:.0f}s')
sys.exit(max(codes))
