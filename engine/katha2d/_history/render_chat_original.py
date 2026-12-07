import sys, subprocess
from engine import *
part, nparts = int(sys.argv[1]), int(sys.argv[2])
N = int(round(END*FPS)); a, b = N*part//nparts, N*(part+1)//nparts
def enc(name):
    return subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgra','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',name], stdin=subprocess.PIPE)
pc, pl = enc(f'parts/clean_{part}.mp4'), enc(f'parts/labels_{part}.mp4')
for f in range(a, b):
    c, l = frame(f/FPS)
    pc.stdin.write(bytes(c.get_data())); pl.stdin.write(bytes(l.get_data()))
    if (f - a) % 150 == 0: print(part, f, flush=True)
pc.stdin.close(); pl.stdin.close(); pc.wait(); pl.wait(); print('done', part)
