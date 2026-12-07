"""Your Channel channel art: profile picture (1024x1024) + banner (2560x1440).
Code-drawn in the Katha 2D palette (kb/02_style_guide_2d.md). Run:
  source .venv/bin/activate && python channel/hindi/branding/make_brand.py
"""
import cairo, math, random, os

OUT = os.path.dirname(os.path.abspath(__file__))
FONT = 'Avenir Next'

def hx(h, a=1.0):
    h = h.lstrip('#'); return (int(h[0:2], 16)/255, int(h[2:4], 16)/255, int(h[4:6], 16)/255, a)

INDIGO, DUSK, MAROON, GOLD, CREAM, INK, LBL = (hx(c) for c in
    ('141B3D', '4A2B4A', '4A0E1E', 'E8B53A', 'F6E9CC', '29190F', '3A2316'))

def glow(ctx, x, y, r, col, a=1.):
    g = cairo.RadialGradient(x, y, 0, x, y, r); g.add_color_stop_rgba(0, *col[:3], a); g.add_color_stop_rgba(1, *col[:3], 0)
    ctx.set_source(g); ctx.arc(x, y, r, 0, 6.2832); ctx.fill()

def vgrad(ctx, w, h, stops):
    g = cairo.LinearGradient(0, 0, 0, h)
    for u, c in stops: g.add_color_stop_rgba(u, *c)
    ctx.set_source(g); ctx.rectangle(0, 0, w, h); ctx.fill()

def stars(ctx, w, h, n, seed=7, ymax=.6):
    r = random.Random(seed)
    for _ in range(n):
        x, y, s = r.uniform(0, w), r.uniform(0, h*ymax), r.uniform(1.2, 3.4)
        ctx.set_source_rgba(1, 1, .95, r.uniform(.35, .95)); ctx.arc(x, y, s, 0, 6.2832); ctx.fill()

def moon(ctx, x, y, r):
    glow(ctx, x, y, r*3.0, hx('BFD0FF'), .30)
    ctx.arc(x, y, r, 0, 6.2832); ctx.set_source_rgba(*hx('F3EBD2')); ctx.fill()
    for dx, dy, rr in ((-.3, -.2, .18), (.25, .2, .12), (.1, -.4, .09), (-.05, .35, .1)):
        ctx.arc(x + dx*r, y + dy*r, rr*r, 0, 6.2832); ctx.set_source_rgba(0, 0, 0, .07); ctx.fill()

def ridge(ctx, w, h, base, amp, col, seed, step=(140, 260)):
    r = random.Random(seed); x = -50; ctx.move_to(-50, h + 10)
    while x < w + 300:
        ctx.line_to(x, base - r.uniform(.35, 1)*amp); x += r.uniform(*step)
    ctx.line_to(w + 300, h + 10); ctx.close_path(); ctx.set_source_rgba(*col); ctx.fill()

def shikhara(ctx, x, by, s, col):
    """Nagara temple silhouette: plinth, curved tower, amalaka, kalash + flag."""
    ctx.save(); ctx.translate(x, by); ctx.scale(s, s)
    ctx.rectangle(-150, -40, 300, 40); ctx.rectangle(-120, -120, 240, 80)
    ctx.move_to(-105, -120); ctx.curve_to(-100, -260, -40, -360, -12, -400)
    ctx.line_to(12, -400); ctx.curve_to(40, -360, 100, -260, 105, -120); ctx.close_path()
    ctx.move_to(-150, -120); ctx.curve_to(-145, -190, -110, -220, -95, -235); ctx.line_to(-95, -120); ctx.close_path()
    ctx.move_to(150, -120); ctx.curve_to(145, -190, 110, -220, 95, -235); ctx.line_to(95, -120); ctx.close_path()
    ctx.save(); ctx.translate(0, -410); ctx.scale(1, .45); ctx.arc(0, 0, 34, 0, 6.2832); ctx.restore()
    ctx.move_to(-10, -425); ctx.line_to(10, -425); ctx.line_to(4, -470); ctx.line_to(-4, -470); ctx.close_path()
    ctx.rectangle(-2, -540, 4, 75)
    ctx.set_source_rgba(*col); ctx.fill()
    ctx.move_to(2, -540); ctx.line_to(60, -522); ctx.line_to(2, -504); ctx.close_path(); ctx.set_source_rgba(*hx('D8472A')); ctx.fill()
    ctx.restore()

def hut(ctx, x, by, s, col):
    ctx.save(); ctx.translate(x, by); ctx.scale(s, s)
    ctx.rectangle(-70, -80, 140, 80); ctx.move_to(-95, -78); ctx.line_to(0, -150); ctx.line_to(95, -78); ctx.close_path()
    ctx.set_source_rgba(*col); ctx.fill()
    ctx.rectangle(-18, -52, 36, 52); ctx.set_source_rgba(*hx('FFB02E', .85)); ctx.fill()   # warm lit doorway
    ctx.restore()

def tree(ctx, x, by, s, col, seed=3):
    """Bare banyan-ish tree (folk-horror note)."""
    r = random.Random(seed); ctx.save(); ctx.translate(x, by); ctx.scale(s, s)
    ctx.set_source_rgba(*col); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    def br(x0, y0, ang, L, wd, d):
        if d == 0 or L < 12: return
        x1, y1 = x0 + math.cos(ang)*L, y0 + math.sin(ang)*L
        ctx.set_line_width(wd); ctx.move_to(x0, y0); ctx.line_to(x1, y1); ctx.stroke()
        for da in (-.45, .4):
            br(x1, y1, ang + da + r.uniform(-.15, .15), L*r.uniform(.62, .78), wd*.66, d - 1)
    br(0, 0, -math.pi/2, 170, 30, 7); ctx.restore()

def crow(ctx, x, y, s, col, flap=.4):
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    ctx.move_to(-60, -10*flap); ctx.curve_to(-30, -40*flap - 10, -10, -5, 0, 0)
    ctx.curve_to(10, -5, 30, -40*flap - 10, 60, -10*flap); ctx.curve_to(30, -15, 10, 8, 0, 6)
    ctx.curve_to(-10, 8, -30, -15, -60, -10*flap); ctx.set_source_rgba(*col); ctx.fill(); ctx.restore()

def diya(ctx, x, y, s):
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    glow(ctx, 0, -40, 150, hx('FFB02E'), .6)
    ctx.save(); ctx.translate(0, -18)
    ctx.move_to(0, -62); ctx.curve_to(19, -28, 16, -5, 0, 0); ctx.curve_to(-16, -5, -19, -28, 0, -62)
    ctx.set_source_rgba(*hx('FFB02E')); ctx.fill()
    ctx.move_to(0, -35); ctx.curve_to(8, -18, 7, -5, 0, -2); ctx.curve_to(-7, -5, -8, -18, 0, -35); ctx.set_source_rgba(*hx('FFF2B0')); ctx.fill()
    ctx.restore()
    ctx.move_to(-48, -10); ctx.curve_to(-38, 32, 38, 32, 48, -10); ctx.close_path()
    ctx.set_source_rgba(*hx('B5522B')); ctx.fill_preserve(); ctx.set_source_rgba(*INK); ctx.set_line_width(5); ctx.stroke()
    ctx.restore()

def fit_font(ctx, text, size, maxw, weight=cairo.FONT_WEIGHT_BOLD):
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, weight); ctx.set_font_size(size)
    e = ctx.text_extents(text)
    if e.width > maxw: size *= maxw/e.width; ctx.set_font_size(size); e = ctx.text_extents(text)
    return e

def gold_text(ctx, text, cx, cy, size, maxw, outline=None):
    ctx.new_path()
    e = fit_font(ctx, text, size, maxw); s = ctx.get_font_matrix().xx
    ctx.move_to(cx - e.width/2 - e.x_bearing, cy - e.y_bearing - e.height/2); ctx.text_path(text)
    ctx.set_source_rgba(.18, .07, .03, 1); ctx.set_line_width(outline or s*.16); ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke_preserve()
    g = cairo.LinearGradient(0, cy - e.height/2, 0, cy + e.height/2)
    g.add_color_stop_rgba(0, 1, .95, .62, 1); g.add_color_stop_rgba(.55, .98, .78, .30, 1); g.add_color_stop_rgba(1, .82, .52, .12, 1)
    ctx.set_source(g); ctx.fill()

def pill(ctx, text, cx, cy, size, pad=1.1):
    e = fit_font(ctx, text, size, 10_000, cairo.FONT_WEIGHT_BOLD)
    h = size*1.75; w = e.x_advance + size*pad*2; x, y, r = cx - w/2, cy - h/2, h/2
    ctx.new_sub_path(); ctx.arc(x + w - r, y + r, r, -math.pi/2, math.pi/2); ctx.arc(x + r, y + r, r, math.pi/2, 3*math.pi/2); ctx.close_path()
    ctx.set_source_rgba(*LBL[:3], .95); ctx.fill_preserve(); ctx.set_source_rgba(*GOLD); ctx.set_line_width(size*.14); ctx.stroke()
    ctx.set_source_rgba(*CREAM); ctx.move_to(cx - e.x_advance/2, cy - e.y_bearing - e.height/2); ctx.show_text(text)
    return w

# ---------------------------------------------------------------- profile picture
def profile(path, S=1024):
    sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); ctx = cairo.Context(sf)
    g = cairo.RadialGradient(S/2, S*.42, 40, S/2, S/2, S*.75)
    g.add_color_stop_rgba(0, *hx('3A2A6A')); g.add_color_stop_rgba(.55, *INDIGO); g.add_color_stop_rgba(1, *hx('0B0F24'))
    ctx.set_source(g); ctx.paint()
    stars(ctx, S, S, 70, seed=11, ymax=.55)
    moon(ctx, S*.5, S*.36, S*.25)
    # ground silhouettes inside the circle-safe zone
    ridge(ctx, S, S, S*.80, S*.07, hx('2A1530'), 4, (90, 160))
    shikhara(ctx, S*.30, S*.84, .55, hx('120A18'))
    tree(ctx, S*.78, S*.86, .62, hx('120A18'), seed=5)
    ctx.rectangle(0, S*.83, S, S); ctx.set_source_rgba(*hx('120A18')); ctx.fill()
    crow(ctx, S*.66, S*.22, .55, hx('120A18'), .7); crow(ctx, S*.74, S*.28, .38, hx('120A18'), .2)
    diya(ctx, S*.5, S*.86, .95)
    # wordmark
    gold_text(ctx, 'MS', S*.5, S*.53, S*.30, S*.62, outline=S*.035)
    pill(ctx, 'STORIES', S*.5, S*.70, S*.065, pad=.9)
    # soft gold ring (shows as a frame in YouTube's circle crop)
    ctx.new_path(); ctx.arc(S/2, S/2, S*.485, 0, 6.2832); ctx.set_source_rgba(*GOLD[:3], .9); ctx.set_line_width(S*.018); ctx.stroke()
    sf.write_to_png(path)

# ---------------------------------------------------------------- banner
def banner(path, W=2560, H=1440):
    sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); ctx = cairo.Context(sf)
    vgrad(ctx, W, H, [(0, hx('0E1330')), (.38, INDIGO), (.62, DUSK), (.80, hx('8A2E3A')), (1, hx('D9772F'))])
    stars(ctx, W, H, 260, seed=21, ymax=.55)
    moon(ctx, W*.27, H*.36, 120)
    glow(ctx, W*.5, H*.98, 1100, hx('FF8A2A'), .35)
    ridge(ctx, W, H, H*.80, 170, hx('5A2440'), 1)
    ridge(ctx, W, H, H*.86, 120, hx('3A1630'), 2)
    sil = hx('1A0C16')
    shikhara(ctx, W*.12, H*.93, .95, sil)
    shikhara(ctx, W*.86, H*.93, 1.1, sil)
    for i, (hxp, s) in enumerate(((.22, .9), (.27, .7), (.70, .8), (.75, .95))): hut(ctx, W*hxp, H*.93, s, sil)
    tree(ctx, W*.95, H*.95, 1.0, sil, seed=8); tree(ctx, W*.035, H*.95, .8, sil, seed=2)
    ctx.rectangle(0, H*.92, W, H); ctx.set_source_rgba(*sil); ctx.fill()
    for x, y, s, f in ((.62, .20, .7, .8), (.66, .25, .5, .2), (.70, .18, .42, .5), (.38, .24, .45, .3)):
        crow(ctx, W*x, H*y, s, hx('140A12'), f)
    for x in (.40, .47, .53, .60): diya(ctx, W*x, H*.95, .85)
    # --- text: all inside YouTube's all-device safe area (1546x423 centred: x 507-2053, y 508-931)
    cx = W/2
    glow(ctx, cx, H*.47, 700, hx('FFB347'), .18)
    gold_text(ctx, 'MY STORIES', cx, H*.445, 190, 1380, outline=26)
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    e = fit_font(ctx, 'Hindi 3D Animated Kahaniyan', 60, 1300)
    ctx.move_to(cx - e.x_advance/2, H*.555 - e.y_bearing - e.height/2); ctx.text_path('Hindi 3D Animated Kahaniyan')
    ctx.set_source_rgba(*INK); ctx.set_line_width(10); ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke_preserve()
    ctx.set_source_rgba(*CREAM); ctx.fill()
    tags = ['REAL STORIES', 'ORIGINAL KAHANIYAN', 'SMOOTH 3D']
    size, gap = 34, 28
    widths = []
    for t in tags:
        e = fit_font(ctx, t, size, 10_000); widths.append(e.x_advance + size*1.1*2)
    x = cx - (sum(widths) + gap*(len(tags) - 1))/2
    for t, w in zip(tags, widths):
        pill(ctx, t, x + w/2, H*.625, size); x += w + gap
    sf.write_to_png(path)

if __name__ == '__main__':
    profile(os.path.join(OUT, 'brand_profile.png'))
    banner(os.path.join(OUT, 'brand_banner.png'))
    print('ok ->', OUT)
