import cairo, math
from chars import *

CW, CH = 420, 620
rows = [
 ('BHIM MALLA', bhim, '#141B3D', [
   Pose(), Pose(armB=(150, 20), armA=(25, 10), mouth='smile', head=-4),   # proud wave / addressing
   Pose(eyes='happy', mouth='grin', armA=(40, 40), armB=(40, 40)),
   Pose(eyes='crying', mouth='wail', sob=1, head=12, armA=(-15, -150), armB=(-15, -150), t=.3)]),
 ('RAJA PRATAP MALLA', raja, '#4A0E1E', [
   Pose(), Pose(eyes='angry', mouth='shout', armA=(95, 0), head=-5),          # pointing order
   Pose(eyes='happy', mouth='smile', armA=(30, 30)),
   Pose(eyes='crying', mouth='wail', sob=1, head=12, armA=(-15, -150), t=.5)]),
 ('PATNI', patni, '#4A2B4A', [
   Pose(), Pose(eyes='glow', mouth='shout', armA=(160, 5), armB=(20, 10), head=-4),  # curse
   Pose(eyes='happy', mouth='smile', armA=(50, 80), armB=(50, 80)),
   Pose(eyes='crying', mouth='wail', sob=1, armA=(-15, -150), armB=(-15, -150), head=12, t=.7)]),
 ('DARBARI 1', darbari1, '#4A2B4A', [
   Pose(), Pose(eyes='sly', mouth='smirk', armA=(110, 60), armB=(15, 30), head=8),   # whisper
   Pose(eyes='happy', mouth='grin', armA=(30, 60), armB=(30, 60)),
   Pose(eyes='crying', mouth='wail', sob=1, head=12, armA=(-15, -150), armB=(-15, -150), t=.2)]),
 ('DARBARI 2', darbari2, '#4A2B4A', [
   Pose(), Pose(eyes='sly', mouth='smirk', armB=(120, 70), armA=(15, 20), head=-8, gaze=1),
   Pose(eyes='happy', mouth='grin', armA=(30, 60), armB=(30, 60)),
   Pose(eyes='crying', mouth='wail', sob=1, head=12, armA=(-15, -150), armB=(-15, -150), t=.9)]),
]
cols = ['STANDING', 'MAIN ACTION', 'HAPPY', 'CRYING']
H = 90 + CH*(len(rows) + 1)
W = CW*4
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); ctx = cairo.Context(surf)
ctx.set_source_rgb(.09, .07, .1); ctx.paint()
ctx.select_font_face('Poppins', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)

def cell_bg(x, y, top):
    g = cairo.LinearGradient(0, y, 0, y + CH); g.add_color_stop_rgba(0, *hx(top)[:3], 1); g.add_color_stop_rgba(1, *[c*.45 for c in hx(top)[:3]], 1)
    rrect(ctx, x + 6, y + 6, CW - 12, CH - 12, 18); ctx.set_source(g); ctx.fill()
    ell(ctx, x + CW/2, y + CH - 60, 150, 16); ctx.set_source_rgba(0, 0, 0, .25); ctx.fill()

def label(text, x, y, size=22):
    ctx.set_font_size(size); e = ctx.text_extents(text)
    rrect(ctx, x - e.width/2 - 16, y - size - 6, e.width + 32, size + 18, (size + 18)/2)
    ctx.set_source_rgba(*hx('3A2316')); ctx.fill_preserve(); ctx.set_source_rgba(*GOLD); ctx.set_line_width(3); ctx.stroke()
    ctx.set_source_rgba(*hx('F6E9CC')); ctx.move_to(x - e.width/2 - e.x_bearing, y); ctx.show_text(text)

ctx.set_font_size(26)
for c, n in enumerate(cols):
    ctx.set_source_rgba(*GOLD); e = ctx.text_extents(n); ctx.move_to(c*CW + CW/2 - e.width/2, 60); ctx.show_text(n)
for r, (name, fn, bg, poses) in enumerate(rows):
    y0 = 90 + r*CH
    for c, p in enumerate(poses):
        x0 = c*CW; cell_bg(x0, y0, bg)
        fn(ctx, p, x0 + CW/2, y0 + CH - 60, .74)
        label(name, x0 + CW/2, y0 + 46)
# yak row
y0 = 90 + len(rows)*CH
yposes = [Pose(), Pose(legs=1.2, bob=-6, head=-6), Pose(eyes='happy', mouth='smile'), Pose(eyes='crying', mouth='frown', t=.4)]
for c, p in enumerate(yposes):
    x0 = c*CW; cell_bg(x0, y0, '#C89B3C')
    yak(ctx, p, x0 + CW/2 - 30, y0 + CH - 90, .68)
    label('YAK (TIBET)', x0 + CW/2, y0 + 46)
surf.write_to_png('character_sheet.png')
print(W, H)
