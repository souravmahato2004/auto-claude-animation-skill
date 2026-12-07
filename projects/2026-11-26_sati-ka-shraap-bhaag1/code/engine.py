"""Katha reel engine: Nepal – Sati ka Shraap (Bhaag 1). Code-drawn, frame-accurate to VO."""
import cairo, math, random
from chars import *

W, H, FPS = 1080, 1920, 60
END = 81.8
def clamp(x, a=0., b=1.): return max(a, min(b, x))
def ease(u): u = clamp(u); return u*u*(3 - 2*u)
def eio(u): u = clamp(u); return 0.5 - 0.5*math.cos(math.pi*u)
def k(t, t0, d=0.5): return ease((t - t0)/d)
def pop(t, t0, d=.35):
    u = clamp((t - t0)/d)
    if u <= 0: return 0
    return 1 + math.sin(u*math.pi)*.25*(1 - u) if u < 1 else 1
def lerp(a, b, u): return a + (b - a)*u
def mixc(a, b, u): return tuple(lerp(x, y, u) for x, y in zip(a, b))
def mixt(a, b, u): return tuple(lerp(x, y, u) for x, y in zip(a, b))
def blink(t, seed=0):
    ph = (t + seed*1.37) % 3.3
    return clamp(1 - abs(ph - .1)/.1) if ph < .2 else 0

# ---------------- scene boundaries (from VO timing) ----------------
S = [0.0, 5.31, 10.92, 19.72, 26.40, 34.37, 38.71, 42.98, 50.20, 54.66, 64.29, 68.06, 71.44, END]
def bound(i):  # transition centre between scene i and i+1 (0-based) = middle of the pause
    pauses = [(4.62, 5.31), (10.21, 10.92), (19.21, 19.72), (25.75, 26.40), (33.63, 34.37), (38.07, 38.71),
              (42.35, 42.98), (49.66, 50.20), (54.01, 54.66), (63.51, 64.29), (67.21, 68.06), (70.86, 71.44)]
    a, b = pauses[i]; return (a + b)/2

# ---------------- generic drawing ----------------
R = random.Random(7)
STARS = [(R.uniform(-300, W + 300), R.uniform(-300, H*.75), R.uniform(1.5, 4), R.uniform(0, 6)) for _ in range(160)]
EMB = [(R.uniform(0, 1), R.uniform(0, 1), R.uniform(3, 8), R.uniform(.5, 1.5)) for _ in range(70)]
RAIN = [(R.uniform(-200, W + 200), R.uniform(0, 1), R.uniform(.8, 1.3)) for _ in range(220)]

def fill_bg(ctx, top, bot, y0=-600, y1=H + 600):
    g = cairo.LinearGradient(0, y0, 0, y1); g.add_color_stop_rgba(0, *top); g.add_color_stop_rgba(1, *bot)
    ctx.set_source(g); ctx.rectangle(-900, -900, W + 1800, H + 1800); ctx.fill()

def glow(ctx, x, y, r, col, a=1.):
    g = cairo.RadialGradient(x, y, 0, x, y, r); g.add_color_stop_rgba(0, *col[:3], a); g.add_color_stop_rgba(1, *col[:3], 0)
    ctx.set_source(g); ctx.arc(x, y, r, 0, 6.2832); ctx.fill()

def stars(ctx, t, a=1.):
    for x, y, r, ph in STARS:
        tw = .55 + .45*math.sin(t*2.5 + ph)
        ctx.set_source_rgba(1, 1, .95, a*tw); ctx.arc(x, y, r, 0, 6.2832); ctx.fill()

def moon(ctx, x, y, r, col=hx('F3EBD2'), halo=hx('BFD0FF')):
    glow(ctx, x, y, r*3.2, halo, .35); ell(ctx, x, y, r, r); ctx.set_source_rgba(*col); ctx.fill()
    for dx, dy, rr in ((-.3, -.2, .18), (.25, .2, .12), (.1, -.4, .09)):
        ell(ctx, x + dx*r, y + dy*r, rr*r, rr*r); ctx.set_source_rgba(0, 0, 0, .07); ctx.fill()

def sun(ctx, x, y, r, t, rays=True):
    glow(ctx, x, y, r*3.5, hx('FFD36A'), .55)
    if rays:
        ctx.save(); ctx.translate(x, y); ctx.rotate(t*.05)
        for i in range(16):
            ctx.rotate(6.2832/16); ctx.move_to(0, 0); ctx.line_to(r*4, -r*.25); ctx.line_to(r*4, r*.25); ctx.close_path()
            ctx.set_source_rgba(1, .9, .55, .10); ctx.fill()
        ctx.restore()
    ell(ctx, x, y, r, r); ctx.set_source_rgba(*hx('FFE08A')); ctx.fill()

def mountains(ctx, base, amp, col, seed, snow=False, rim=None, xoff=0):
    r = random.Random(seed); pts = []; x = -900 + xoff
    while x < W + 900:
        pts.append((x, base - r.uniform(.35, 1)*amp)); x += r.uniform(140, 260)
    ctx.move_to(-900 + xoff, H + 900); ctx.line_to(*pts[0])
    for i in range(1, len(pts)):
        ctx.line_to(*pts[i])
    ctx.line_to(W + 900, H + 900); ctx.close_path(); ctx.set_source_rgba(*col); ctx.fill()
    if snow:
        for i in range(1, len(pts) - 1):
            px, py = pts[i]
            if py < pts[i - 1][1] and py < pts[i + 1][1]:
                d = 70
                lx = lerp(px, pts[i - 1][0], d/max(1, pts[i - 1][1] - py + 1e-3)*.6)
                ctx.move_to(px, py)
                ax = px + (pts[i - 1][0] - px)*.28; ay = py + (pts[i - 1][1] - py)*.28
                bx = px + (pts[i + 1][0] - px)*.28; by = py + (pts[i + 1][1] - py)*.28
                ctx.line_to(ax, ay); ctx.line_to(lerp(ax, bx, .35), ay - 8); ctx.line_to(lerp(ax, bx, .6), by + 10); ctx.line_to(bx, by); ctx.close_path()
                ctx.set_source_rgba(*hx('F4F1EA')); ctx.fill()
    if rim and rim[3] > 0:
        ctx.move_to(*pts[0])
        for p in pts[1:]: ctx.line_to(*p)
        ctx.set_source_rgba(*rim); ctx.set_line_width(5); ctx.stroke()

def cloud(ctx, x, y, s, col):
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    for dx, dy, r in ((-70, 10, 45), (-20, -15, 60), (45, 0, 50), (90, 15, 35)): ctx.new_sub_path(); ctx.arc(dx, dy, r, 0, 6.2832)
    ctx.rectangle(-110, 10, 230, 40); ctx.set_source_rgba(*col); ctx.fill(); ctx.restore()

def embers(ctx, t, col=hx('FFB347'), n=70, a=1.):
    for i, (u, v, r, sp) in enumerate(EMB[:n]):
        y = H + 100 - ((v*H*1.3 + t*120*sp) % (H*1.3))
        x = u*W + math.sin(t*1.3 + i)*30
        fl = .5 + .5*math.sin(t*6 + i)
        glow(ctx, x, y, r*3, col, .5*a*fl); ctx.set_source_rgba(*col[:3], .9*a); ctx.arc(x, y, r*.6, 0, 6.28); ctx.fill()

def rain(ctx, t, a=1.):
    ctx.set_line_width(3); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for x, v, sp in RAIN:
        y = ((v*(H + 400) + t*1500*sp) % (H + 400)) - 300
        ctx.set_source_rgba(.75, .85, 1, .45*a); ctx.move_to(x, y); ctx.line_to(x - 12, y + 55); ctx.stroke()

def flash(ctx, t, t0, d=.45, col=(1, 1, 1), peak=1.):
    u = (t - t0)/d
    if 0 <= u <= 1:
        ctx.set_source_rgba(*col[:3], peak*(1 - u)**2); ctx.rectangle(-900, -900, W + 1800, H + 1800); ctx.fill()

def shock(ctx, t, t0, x, y, maxr=900, d=.9, col=(1, 1, 1), w=18):
    for j in range(3):
        u = (t - t0 - j*.12)/d
        if 0 < u < 1:
            ctx.set_source_rgba(*col[:3], .8*(1 - u)); ctx.set_line_width(w*(1 - u) + 2)
            ctx.arc(x, y, maxr*ease(u)*1.0 + 10, 0, 6.2832); ctx.stroke()

def rays(ctx, x, y, t, a, col=(1, .95, .75), n=14, L=1800):
    if a <= 0: return
    ctx.save(); ctx.translate(x, y); ctx.rotate(t*.08)
    for i in range(n):
        ctx.rotate(6.2832/n); ctx.move_to(0, 0); ctx.line_to(L, -L*.07); ctx.line_to(L, L*.07); ctx.close_path()
        ctx.set_source_rgba(*col, .13*a); ctx.fill()
    ctx.restore()

def lightning(ctx, x0, y0, x1, y1, seed, a):
    if a <= 0: return
    r = random.Random(seed); pts = [(x0, y0)]
    for i in range(1, 9):
        u = i/9; pts.append((lerp(x0, x1, u) + r.uniform(-50, 50), lerp(y0, y1, u)))
    pts.append((x1, y1))
    for lw, al in ((26, .25), (12, .5), (5, 1)):
        ctx.move_to(*pts[0])
        for p in pts[1:]: ctx.line_to(*p)
        ctx.set_source_rgba(1, 1, 1, a*al); ctx.set_line_width(lw); ctx.set_line_join(cairo.LINE_JOIN_MITER); ctx.stroke()

def silhouette(ctx, col, fn):
    ctx.push_group(); fn(); pat = ctx.pop_group(); ctx.set_source_rgba(*col); ctx.mask(pat)

def diya(ctx, x, y, s, t, flame=1., blown=0.):
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    if flame > 0:
        f = flame*(1 + math.sin(t*17)*.08 + math.sin(t*29)*.05)
        glow(ctx, 0, -40, 140*f, hx('FFB02E'), .55)
        ctx.save(); ctx.translate(0, -18); ctx.scale(f, f)
        ctx.move_to(0, -60); ctx.curve_to(18, -28, 15, -5, 0, 0); ctx.curve_to(-15, -5, -18, -28, 0, -60)
        ctx.set_source_rgba(*hx('FFB02E')); ctx.fill()
        ctx.move_to(0, -34); ctx.curve_to(8, -18, 7, -5, 0, -2); ctx.curve_to(-7, -5, -8, -18, 0, -34); ctx.set_source_rgba(*hx('FFF2B0')); ctx.fill()
        ctx.restore()
    if blown > 0:   # smoke wisps
        for j in range(3):
            u = clamp(blown - j*.15)
            ctx.set_source_rgba(.8, .75, .8, .5*(1 - u)); ctx.set_line_width(8)
            ctx.move_to(0, -20); ctx.curve_to(30*math.sin(j + t), -80*u - 20, -30, -160*u, 20*math.sin(t*2 + j), -260*u - 20); ctx.stroke()
    ctx.move_to(-45, -10); ctx.curve_to(-35, 30, 35, 30, 45, -10); ctx.close_path(); fs(ctx, hx('B5522B'), 4)
    ctx.restore()

def pagoda(ctx, x, by, w, tiers, wall=hx('9A3A24'), roof=hx('3B2418'), trim=GOLD):
    # plinth steps
    for i in range(3):
        sw = w*(1.25 - i*.1); rrect(ctx, x - sw/2, by - 22*(i + 1), sw, 22, 3); fs(ctx, hx('7A5A44'), 3)
    y = by - 66; tw = w
    for i in range(tiers):
        wh = 70 if i == 0 else 48
        rrect(ctx, x - tw*.38, y - wh, tw*.76, wh, 2); fs(ctx, wall, 3)
        if i == 0:
            rrect(ctx, x - 16, y - 50, 32, 50, 14); fs(ctx, hx('2A1710'), 3)
        y -= wh
        rw = tw*.82
        ctx.move_to(x - rw, y + 6); ctx.curve_to(x - rw*.75, y - 4, x - rw*.5, y - 40, x - rw*.3, y - 52)
        ctx.line_to(x + rw*.3, y - 52); ctx.curve_to(x + rw*.5, y - 40, x + rw*.75, y - 4, x + rw, y + 6)
        ctx.curve_to(x + rw*.9, y + 12, x - rw*.9, y + 12, x - rw, y + 6); ctx.close_path(); fs(ctx, roof, 3)
        ctx.move_to(x - rw*.95, y + 7); ctx.line_to(x + rw*.95, y + 7); ctx.set_source_rgba(*trim); ctx.set_line_width(4); ctx.stroke()
        y -= 52; tw *= .7
    # finial
    ctx.move_to(x - 14, y + 4); ctx.curve_to(x - 16, y - 30, x - 4, y - 50, x, y - 70); ctx.curve_to(x + 4, y - 50, x + 16, y - 30, x + 14, y + 4); ctx.close_path(); fs(ctx, GOLD, 3)
    return y - 70

def modern_city(ctx, t, a=1.):
    r = random.Random(3); x = -300
    while x < W + 300:
        bw = r.uniform(80, 170); bh = r.uniform(250, 700)
        ctx.rectangle(x, 1500 - bh, bw, bh + 600); ctx.set_source_rgba(*hx('2A3150')[:3], a); ctx.fill()
        for wy in range(int(1500 - bh + 25), 1490, 40):
            for wx in range(int(x + 14), int(x + bw - 18), 30):
                if r.random() < .55:
                    ctx.rectangle(wx, wy, 14, 20); ctx.set_source_rgba(1, .85, .45, .85*a); ctx.fill()
        x += bw + r.uniform(6, 20)
    # stupa-ish dome to say Kathmandu
    ctx.arc(540, 1330, 120, math.pi, 0); ctx.set_source_rgba(*hx('E9E4DA')[:3], a); ctx.fill()
    ctx.rectangle(500, 1130, 80, 90); ctx.set_source_rgba(*hx('E8B53A')[:3], a); ctx.fill()
    ctx.move_to(510, 1130); ctx.line_to(540, 1010); ctx.line_to(570, 1130); ctx.fill()
    ctx.rectangle(-300, 1490, W + 600, 900); ctx.set_source_rgba(*hx('1B2038')[:3], a); ctx.fill()

def newar_house(ctx, x, by, w, h, wall, roof=hx('3B2418')):
    rrect(ctx, x - w/2, by - h, w, h, 2); fs(ctx, wall, 3)
    for fl in range(max(1, int(h//70))):   # carved windows per floor
        wy = by - h + 22 + fl*70
        for wx in range(int(x - w/2 + 14), int(x + w/2 - 26), 34):
            rrect(ctx, wx, wy, 20, 30, 3); fs(ctx, hx('2A1710'), 2.5)
    ctx.move_to(x - w/2 - 18, by - h + 4); ctx.line_to(x - w/2 + 10, by - h - 34); ctx.line_to(x + w/2 - 10, by - h - 34); ctx.line_to(x + w/2 + 18, by - h + 4)
    ctx.close_path(); fs(ctx, roof, 3)

def crowd(ctx, t, y, n=14, seed=3):
    r = random.Random(seed)
    cols = [hx('B3202E'), hx('2F6F73'), hx('EFE3C8'), hx('C89B3C'), hx('5B3A6E'), hx('3E6B3A')]
    for i in range(n):
        x0 = r.uniform(-250, W + 250); sp = r.uniform(-35, 35); x = (x0 + t*sp + 400) % (W + 800) - 400
        yy = y + r.uniform(-10, 40); s = r.uniform(.8, 1.05); b = abs(math.sin(t*5 + i))*4
        ctx.save(); ctx.translate(x, yy - b); ctx.scale(s, s)
        ctx.move_to(-16, 0); ctx.line_to(-12, -55); ctx.line_to(12, -55); ctx.line_to(16, 0); ctx.close_path(); fs(ctx, cols[i % 6], 3)
        ell(ctx, 0, -70, 14, 15); fs(ctx, hx('B97C55'), 3)
        if i % 3 == 0:  # basket / pot on head
            ell(ctx, 0, -88, 16, 8); fs(ctx, hx('B5522B'), 2.5)
        ctx.restore()

def old_city(ctx, t, flag_u=0., tint=None):
    """Kantipur Durbar: snowy range, far city, city wall, houses, palace complex, square with people"""
    mountains(ctx, 1120, 420, hx('C08A5E'), 11, snow=True)
    mountains(ctx, 1260, 250, hx('9A6440'), 12)
    # far skyline: many small temples & stupas (faded)
    ctx.push_group()
    r = random.Random(21)
    for i in range(12):
        x = -250 + i*140 + r.uniform(-30, 30)
        if i % 4 == 2:
            ctx.arc(x, 1400, 55, math.pi, 0); ctx.set_source_rgba(*hx('E9E4DA')); ctx.fill(); rrect(ctx, x - 14, 1300, 28, 50, 4); ctx.set_source_rgba(*GOLD); ctx.fill()
        else: pagoda(ctx, x, 1420, r.uniform(90, 130), r.randint(2, 3))
    for i in range(16): newar_house(ctx, -260 + i*105, 1430, 90, r.uniform(80, 140), hx('9A4A30'))
    pat = ctx.pop_group(); ctx.set_source(pat); ctx.paint_with_alpha(.55)
    ctx.rectangle(-900, 1425, W + 1800, 30); ctx.set_source_rgba(*hx('9A6440', .5)); ctx.fill()
    # city wall with crenellations + gate
    ctx.rectangle(-900, 1450, W + 1800, 90); ctx.set_source_rgba(*hx('8E4A2E')); ctx.fill()
    for x in range(-900, W + 900, 60): ctx.rectangle(x, 1430, 34, 22); ctx.set_source_rgba(*hx('8E4A2E')); ctx.fill()
    ctx.set_source_rgba(0, 0, 0, .15); ctx.set_line_width(2)
    for yy in (1475, 1505): ctx.move_to(-900, yy); ctx.line_to(W + 900, yy); ctx.stroke()
    # mid row houses between temples
    r = random.Random(33)
    for i in range(14):
        x = -280 + i*120
        if 140 < x < 940 and abs(x - 540) < 230: continue
        newar_house(ctx, x, 1640, 110, r.uniform(150, 230), r.choice([hx('A8452A'), hx('9A3A24'), hx('B5522B')]))
    # palace complex: long wings + flanking temples + tall Taleju-style centre
    for sx in (-1, 1):
        rrect(ctx, 540 + sx*130 - 120, 1440, 240, 200, 2); fs(ctx, hx('8E2F1E'), 3)
        for wx in range(0, 200, 40): rrect(ctx, 540 + sx*130 - 100 + wx, 1475, 24, 36, 3); fs(ctx, hx('2A1710'), 2.5)
        ctx.move_to(540 + sx*130 - 140, 1446); ctx.line_to(540 + sx*130 - 110, 1405); ctx.line_to(540 + sx*130 + 110, 1405); ctx.line_to(540 + sx*130 + 140, 1446); ctx.close_path(); fs(ctx, hx('3B2418'), 3)
    pagoda(ctx, 150, 1650, 230, 3, wall=hx('A8452A'))
    pagoda(ctx, 930, 1650, 230, 3, wall=hx('A8452A'))
    top = pagoda(ctx, 540, 1650, 300, 5, wall=hx('8E2F1E'))
    ctx.move_to(540, top + 60); ctx.line_to(540, top - 140); ctx.set_source_rgb(*OUT); ctx.set_line_width(6); ctx.stroke()
    if flag_u > 0:   # double-pennant royal flag rising
        fy = lerp(top + 20, top - 140, ease(flag_u)); wave = math.sin(t*5)*8
        ctx.move_to(543, fy); ctx.line_to(640 + wave, fy + 45); ctx.line_to(575, fy + 45); ctx.line_to(640 + wave, fy + 100); ctx.line_to(543, fy + 100)
        ctx.close_path(); ctx.set_source_rgba(*hx('C8202E')); ctx.fill_preserve(); ctx.set_source_rgba(*hx('1F3A8A')); ctx.set_line_width(6); ctx.stroke()
        ell(ctx, 575, fy + 28, 9, 9); ctx.set_source_rgb(1, 1, 1); ctx.fill()
    # square: paving + lamp pillars + people
    ctx.rectangle(-900, 1650, W + 1800, 1200); ctx.set_source_rgba(*hx('7A5038')); ctx.fill()
    ctx.set_source_rgba(0, 0, 0, .12); ctx.set_line_width(3)
    for yy in (1700, 1770, 1860): ctx.move_to(-900, yy); ctx.line_to(W + 900, yy); ctx.stroke()
    for x in (330, 750):
        rrect(ctx, x - 10, 1520, 20, 150, 4); fs(ctx, hx('6A5A50'), 3); ell(ctx, x, 1515, 22, 12); fs(ctx, GOLD, 3)
    crowd(ctx, t, 1700)

def birds(ctx, t, x0, y0, n=5, col=(.15, .1, .1), sp=60, s=1.):
    for i in range(n):
        x = x0 + i*70 + t*sp; y = y0 + math.sin(i*1.7)*40 + math.sin(t*2 + i)*10; f = math.sin(t*10 + i)*12
        ctx.set_source_rgb(*col); ctx.set_line_width(4*s); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.move_to(x - 18*s, y - f*s); ctx.curve_to(x - 8*s, y - 8*s, x - 4*s, y - 4*s, x, y); ctx.curve_to(x + 4*s, y - 4*s, x + 8*s, y - 8*s, x + 18*s, y - f*s); ctx.stroke()

def crow(ctx, x, y, s, t, scroll=False, flip=False):
    ctx.save(); ctx.translate(x, y); ctx.scale(-s if flip else s, s)
    f = math.sin(t*16)
    ctx.save(); ctx.translate(-10, -10); ctx.rotate(-.5 + f*.7)   # back wing
    ctx.move_to(0, 0); ctx.curve_to(-40, -60, -110, -70, -140, -40); ctx.curve_to(-90, -20, -50, 0, 0, 10); fs(ctx, hx('1A1A22'), 4); ctx.restore()
    ell(ctx, 0, 0, 70, 34); fs(ctx, hx('202028'))
    ctx.move_to(-60, -5); ctx.line_to(-120, -25); ctx.line_to(-115, 15); ctx.close_path(); fs(ctx, hx('202028'), 4)
    ell(ctx, 60, -18, 32, 30); fs(ctx, hx('202028'))
    ctx.move_to(85, -24); ctx.line_to(130, -12); ctx.line_to(86, -4); ctx.close_path(); fs(ctx, hx('E0A43A'), 3.5)
    ell(ctx, 68, -24, 9, 9); fs(ctx, WHITE, 2.5); ell(ctx, 70, -24, 4.5, 4.5); ctx.set_source_rgb(0, 0, 0); ctx.fill()
    if scroll:
        rrect(ctx, 96, -10, 16, 50, 5); fs(ctx, hx('F1E2B8'), 3)
    ctx.save(); ctx.translate(-5, -10); ctx.rotate(-.3 - f*.8)   # front wing
    ctx.move_to(0, 0); ctx.curve_to(-30, -70, -100, -90, -130, -70); ctx.curve_to(-80, -30, -40, -5, 0, 10); fs(ctx, hx('2A2A34'), 4); ctx.restore()
    ctx.restore()

def coins(ctx, t, t0, n=40):
    if t < t0: return
    r = random.Random(5)
    for i in range(n):
        x = r.uniform(0, W); sp = r.uniform(500, 800); d = r.uniform(0, 1.2)
        y = -100 + (t - t0 - d)*sp
        if y < -100 or y > H + 100: continue
        c = abs(math.cos(t*6 + i)); ell(ctx, x, y, 26*c + 3, 26); fs(ctx, GOLD, 3)
        ell(ctx, x, y, (26*c + 3)*.55, 14); ctx.set_source_rgba(*GOLD_D); ctx.set_line_width(3); ctx.stroke()

def turban_prop(ctx, x, y, s, t):
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    Turban(hx('F1E6CC'))(ctx, 62, Pose(t=t)); ctx.restore()

def plume(ctx, x, y, s, ang):
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(ang)
    ctx.move_to(0, 0); ctx.curve_to(18, -40, 10, -80, 4, -96); ctx.curve_to(-8, -70, -12, -30, 0, 0); fs(ctx, hx('F3EEDC'), 3); ctx.restore()

def walk(t, sp=6., amp=8.):
    ph = t*sp; return dict(bob=-abs(math.sin(ph))*amp, armA=(8 + math.sin(ph)*14, 8), armB=(8 - math.sin(ph)*14, 8))

def hall(ctx, wall=hx('C89B3C'), low=hx('6B4226')):
    fill_bg(ctx, wall, mixc(wall, (0, 0, 0, 1), .35))
    for i in range(-2, 7):   # cusped arches
        x = i*220 + 30
        ctx.move_to(x, 1450); ctx.line_to(x, 900); ctx.curve_to(x, 800, x + 50, 760, x + 80, 720)
        ctx.curve_to(x + 110, 760, x + 160, 800, x + 160, 900); ctx.line_to(x + 160, 1450); ctx.close_path()
        ctx.set_source_rgba(*mixc(wall, (0, 0, 0, 1), .45)); ctx.fill()
        rrect(ctx, x + 175, 700, 30, 760, 6); ctx.set_source_rgba(*mixc(wall, (1, 1, 1, 1), .15)); ctx.fill()
    ctx.rectangle(-900, 1450, W + 1800, 1500); ctx.set_source_rgba(*low); ctx.fill()
    ctx.move_to(340, 1450); ctx.line_to(740, 1450); ctx.line_to(980, 2600); ctx.line_to(100, 2600); ctx.close_path()
    ctx.set_source_rgba(*hx('8E1C2A')); ctx.fill()

def throne(ctx, x, y, s=1.):
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    ctx.move_to(-230, 0); ctx.line_to(-230, -520); ctx.curve_to(-230, -760, 230, -760, 230, -520); ctx.line_to(230, 0); ctx.close_path(); fs(ctx, GOLD, 6)
    ctx.move_to(-180, 0); ctx.line_to(-180, -500); ctx.curve_to(-180, -680, 180, -680, 180, -500); ctx.line_to(180, 0); ctx.close_path(); fs(ctx, hx('8E1C2A'), 5)
    ell(ctx, 0, -640, 30, 34); fs(ctx, RED_GEM, 4)
    ctx.restore()

def parchment(ctx, x, y, w, h, t, open_u=1.):
    u = eio(open_u); hh = max(30, h*u)
    ctx.save(); ctx.rectangle(x - w/2 - 10, y - hh/2, w + 20, hh); ctx.clip()
    rrect(ctx, x - w/2, y - h/2, w, h, 14); fs(ctx, hx('EAD9B0'), 6)
    ctx.set_source_rgba(.35, .22, .12, .5); ctx.set_line_width(4)
    for i in range(7):  # ink lines
        yy = y - h/2 + 340 + i*60; ctx.move_to(x - w/2 + 60, yy); ctx.line_to(x + w/2 - 60 - (i % 3)*60, yy); ctx.stroke()
    ctx.save(); ctx.translate(x, y - h/2 + 190); ctx.scale(.55, .55)
    ctx.set_source_rgba(.35, .22, .12, .7); ctx.push_group(); pagoda(ctx, 0, 180, 280, 3); p = ctx.pop_group(); ctx.mask(p); ctx.restore()
    ctx.restore()
    for sgn in (-1, 1):   # rods with paper roll, spinning stripes while opening
        yy = y + sgn*hh/2
        rrect(ctx, x - w/2 - 8, yy - 30, w + 16, 60, 30); fs(ctx, hx('D9C291'), 5)
        ctx.save(); rrect(ctx, x - w/2 - 8, yy - 30, w + 16, 60, 30); ctx.clip()
        ctx.set_source_rgba(.45, .3, .15, .35); ctx.set_line_width(4)
        off = (hh*.08) % 24
        for j in range(-2, 4): ctx.move_to(x - w/2, yy - 30 + j*24 + off); ctx.line_to(x + w/2, yy - 30 + j*24 + off); ctx.stroke()
        ctx.restore()
        for ex in (x - w/2 - 30, x + w/2 + 30): ell(ctx, ex, yy, 22, 36); fs(ctx, hx('9A6A3A'), 4)

def blot(ctx, x, y, u, t, maxr=220, alpha=.85):
    if u <= 0 or alpha <= 0: return
    r = random.Random(9); ctx.new_path()
    for i in range(24):
        a = i/24*6.2832; rr = maxr*ease(u)*(1 + r.uniform(-.18, .18) + .05*math.sin(t*3 + i))
        (ctx.move_to if i == 0 else ctx.line_to)(x + math.cos(a)*rr, y + math.sin(a)*rr*.8)
    ctx.close_path(); ctx.set_source_rgba(*hx('8E0F1E')[:3], alpha); ctx.fill()

# ---------------- overlay (text) collection ----------------
class Overlay:
    def __init__(s): s.labels = []; s.titles = []; s.counter = None
    def label(s, text, wx, wy, t, t0, t1=99):
        if t >= t0 and t < t1 + .3: s.labels.append((text, wx, wy, pop(t, t0), 1 - k(t, t1, .3)))
    def title(s, text, t, t0, y=330, size=92, sub=None, t1=99):
        if t >= t0 and t < t1 + .3: s.titles.append((text, y, size, pop(t, t0, .45), 1 - k(t, t1, .3), sub))

# ---------------- camera ----------------
def camkeys(t, keys):
    """monotone cubic (PCHIP) per channel, log-zoom -> no stop-go kinks, no overshoot"""
    ts = [k_[0] for k_ in keys]; n = len(keys)
    if t <= ts[0]: return keys[0][1:]
    if t >= ts[-1]: return keys[-1][1:]
    j = max(i for i in range(n - 1) if ts[i] <= t)
    out = []
    for c in range(1, len(keys[0])):
        v = [math.log(k_[c]) if c == 1 else k_[c] for k_ in keys]
        dl = [(v[i + 1] - v[i])/(ts[i + 1] - ts[i]) for i in range(n - 1)]
        def m(i):
            if i == 0: return dl[0]*.0
            if i == n - 1: return dl[-1]*.0
            if dl[i - 1]*dl[i] <= 0: return 0.
            return 2/(1/dl[i - 1] + 1/dl[i])
        h = ts[j + 1] - ts[j]; u = (t - ts[j])/h
        y = ((2*u**3 - 3*u**2 + 1)*v[j] + (u**3 - 2*u**2 + u)*h*m(j) + (-2*u**3 + 3*u**2)*v[j + 1] + (u**3 - u**2)*h*m(j + 1))
        out.append(math.exp(y) if c == 1 else y)
    return tuple(out)

def shake(t, t0, d=.5, amp=22):
    u = (t - t0)/d
    if 0 <= u <= 1: a = amp*(1 - u); return (math.sin(t*90)*a, math.cos(t*77)*a)
    return (0, 0)

# =====================================================================
# SCENES  — each: draw(ctx, t, ov) in world coords, returns camera (z, cx, cy, sx, sy)
# =====================================================================
def sc1(ctx, t, ov):
    fill_bg(ctx, hx('141B3D'), hx('2A0F24'))
    stars(ctx, t)
    moon(ctx, 760, 520, 130, col=mixc(hx('F3EBD2'), hx('E0503A'), .55 + .3*k(t, 2.72, .4)), halo=hx('FF6A4A'))
    lit = k(t, 1.57, .4)
    mountains(ctx, 1250, 420, hx('1E2147'), 21, rim=(1, .75, .4, .9*lit))
    mountains(ctx, 1420, 260, hx('15173A'), 22, rim=(1, .6, .3, .7*lit))
    ctx.rectangle(-900, 1560, W + 1800, 1500); ctx.set_source_rgba(*hx('0E0F26')); ctx.fill()
    # cracks
    u = k(t, 2.72, .6)
    if u > 0:
        r = random.Random(4); ctx.set_source_rgba(1, .45, .25, .9); ctx.set_line_width(5)
        for j in range(7):
            x, y = 540, 1600; a = r.uniform(-.4, .4) + (j - 3)*.45
            ctx.move_to(x, y)
            for s in range(5):
                x += math.sin(a + r.uniform(-.5, .5))*120*u; y += 30*u + r.uniform(0, 25)*u; ctx.line_to(x, y)
            ctx.stroke()
    fl = 1 + 1.2*k(t, 2.26, .25)*(1 - .5*k(t, 3.2, 1))
    silhouette(ctx, hx('07060E'), lambda: patni(ctx, Pose(t=t, head=6, armA=(-15, -150), armB=(-15, -150)), 470, 1580, 1.05))
    diya(ctx, 680, 1590, 1.1, t, flame=fl)
    flash(ctx, t, 2.72); flash(ctx, t, 2.26, .3, col=(1, .7, .3), peak=.35)
    ov.title('SATI KA SHRAAP', t, .25, y=360, size=96)
    z = lerp(1.0, 1.14, eio(t/5.6)); sx, sy = shake(t, 2.72, .6, 26)
    return (z, 560, 1300, sx, sy)

def sc2(ctx, t, ov):
    fill_bg(ctx, hx('141B3D'), hx('2B1838'))
    stars(ctx, t, .7); embers(ctx, t, n=40, a=.8)
    parchment(ctx, 540, 1000, 760, 1180, t, open_u=(t - 5.2)/1.3)
    sp = clamp((t - 8.86)/1.1); fade = 1 - k(t, 9.7, .8)
    blot(ctx, 540, 1150, sp, t, maxr=2300, alpha=.92*fade)
    if 8.5 < t < 8.95:   # falling drop
        u = (t - 8.5)/.45; ctx.save(); ctx.translate(540, lerp(500, 1150, u*u)); ctx.move_to(0, -30); ctx.curve_to(20, 0, 20, 20, 0, 24); ctx.curve_to(-20, 20, -20, 0, 0, -30)
        ctx.set_source_rgba(*hx('8E0F1E')); ctx.fill(); ctx.restore()
    if t > 7.78: ov.counter = (min(400, int(400*k(t, 7.78, .9))), 760, pop(t, 7.78))
    ov.label('400 SAAL PURANI', 540, 1630, t, 8.7)
    return (lerp(1.0, 1.08, eio((t - 5.3)/5.6)), 540, 1000, 0, 0)

def sc3(ctx, t, ov):
    u = k(t, 13.39, .9)
    if u < 1:
        fill_bg(ctx, hx('2B2550'), hx('6B3A5A')); stars(ctx, t, .5); modern_city(ctx, t)
    if u > 0:
        ctx.save(); ctx.new_path(); ctx.arc(540, 1200, 2400*u, 0, 6.2832); ctx.clip()
        fill_bg(ctx, hx('FFB25A'), hx('C89B3C'))
        sun(ctx, 540, lerp(1350, 1050, k(t, 13.4, 4)), 150, t)
        for i, (cx, cy) in enumerate(((150, 560), (820, 420), (500, 700))): cloud(ctx, cx + t*12 - 150, cy, 1.1 + i*.15, hx('FFE7B8', .85))
        birds(ctx, t - 14, -100, 650, 5, sp=80)
        old_city(ctx, t, flag_u=(t - 17.51)/1.0)
        ctx.restore()
        if u < 1:   # ripple ring
            ctx.set_source_rgba(1, .95, .8, .8*(1 - u)); ctx.set_line_width(30*(1 - u) + 4); ctx.arc(540, 1200, 2400*u, 0, 6.2832); ctx.stroke()
    ov.label('KATHMANDU', 540, 1580, t, 11.8, 13.4)
    ov.label('KANTIPUR', 540, 1580, t, 14.01, 17.3)
    ov.label('MALLA RAJVANSH', 540, 1010, t, 17.6)
    z = lerp(1.06, 1.0, eio((t - 10.9)/8.8)); cx = lerp(470, 610, eio((t - 10.9)/8.8))
    return (z, cx, 1150, 0, 0)

def sc4(ctx, t, ov):
    hall(ctx)
    bowu = k(t, 24.43, .6)
    for fn, x, fl, sd in ((darbari1, 150, False, 1), (darbari2, 930, True, 2)):
        fn(ctx, Pose(t=t, lean=(-22 if not fl else -22)*bowu, armA=(10 + 30*bowu, 20 + 80*bowu), armB=(10 + 30*bowu, 20 + 80*bowu), blink=blink(t, sd), mouth='smile' if bowu > .5 else 'neutral'), x, 1700, .95, flip=fl)
    au = k(t, 22.49, .6)
    if au > 0:
        rays(ctx, 540, 1150, t, au, n=18); glow(ctx, 540, 1250, 520, hx('FFE08A'), .6*au)
    enter = k(t, 19.72, 1.1); wv = walk(t) if enter < 1 else {}
    wave = k(t, 20.87, .4)
    p = Pose(t=t, blink=blink(t), mouth='smile', **{kk: v for kk, v in wv.items() if kk == 'bob'})
    p.armA = mixt(wv.get('armA', (12, 8)), (20, 10), wave); p.armB = mixt(wv.get('armB', (12, 8)), (150, 20), wave)
    bhim(ctx, p, lerp(900, 540, enter), 1760, 1.35)
    ov.label('KAJI BHIM MALLA', 540, 1830, t, 20.87)
    z = lerp(1.0, 1.2, eio((t - 19.5)/7.2)); return (z, 540, 1300, 0, 0)

def sc5(ctx, t, ov):
    cut = k(t, 29.85, .4)
    if cut < 1:
        fill_bg(ctx, hx('8FC0EA'), hx('F2E2B0'))
        sun(ctx, 820, 420, 90, t, rays=False)
        for i, (cx, cy) in enumerate(((150, 380), (600, 300), (980, 470))): cloud(ctx, cx - (t - 26)*20, cy, 1.0 + .2*i, hx('FFFFFF', .9))
        birds(ctx, t - 26, -50, 560, 4, sp=70)
        pk = k(t, 26.78, .7); px = -(t - 26.4)
        mountains(ctx, 1150 + 400*(1 - pk), 560, hx('7788B0'), 31, snow=True, xoff=px*20)
        mountains(ctx, 1330 + 300*(1 - pk), 330, hx('5D6E96'), 32, snow=True, xoff=px*35)
        # waterfall from the near peak
        wx = 820 + px*35
        ctx.rectangle(wx, 1100 + 300*(1 - pk), 26, 360); ctx.set_source_rgba(.85, .95, 1, .85*pk); ctx.fill()
        ctx.set_source_rgba(1, 1, 1, .9*pk); ctx.set_line_width(3)
        for j in range(4):
            yy = 1100 + ((t*300 + j*90) % 360); ctx.move_to(wx + 6, yy); ctx.line_to(wx + 6, yy + 30); ctx.stroke()
        # green alpine hills + pine forest (parallax)
        mountains(ctx, 1480, 170, hx('6E9A4E'), 33, xoff=px*55)
        r = random.Random(44)
        for i in range(22):
            x = (-200 + i*80 + px*70) % 1700 - 300; sz = r.uniform(.7, 1.1); y = 1500 + r.uniform(-20, 30)
            ctx.save(); ctx.translate(x, y); ctx.scale(sz, sz)
            rrect(ctx, -6, -10, 12, 30, 3); ctx.set_source_rgba(*hx('5A3A22')); ctx.fill()
            for lv in range(3):
                ctx.move_to(-48 + lv*10, -lv*38); ctx.line_to(0, -60 - lv*38); ctx.line_to(48 - lv*10, -lv*38); ctx.close_path()
                ctx.set_source_rgba(*hx('2F5A34')); ctx.fill()
            ctx.restore()
        # river
        ctx.rectangle(-900, 1560, W + 1800, 50); ctx.set_source_rgba(*hx('5DA9D6')); ctx.fill()
        ctx.set_source_rgba(1, 1, 1, .7); ctx.set_line_width(4); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        for j in range(12):
            xx = ((j*140 + t*160) % 1500) - 200; ctx.move_to(xx, 1575 + (j % 3)*12); ctx.line_to(xx + 50, 1575 + (j % 3)*12); ctx.stroke()
        # meadow + path
        ctx.rectangle(-900, 1610, W + 1800, 1400); ctx.set_source_rgba(*hx('8FB05A')); ctx.fill()
        ctx.rectangle(-900, 1700, W + 1800, 110); ctx.set_source_rgba(*hx('C2A578')); ctx.fill()
        # prayer flags strung across
        fx0 = 60 + px*90; fx1 = fx0 + 900
        for pxx in (fx0, fx1):
            ctx.move_to(pxx, 1700); ctx.line_to(pxx, 1300); ctx.set_source_rgb(*OUT); ctx.set_line_width(6); ctx.stroke()
        fcols = [hx('2A62C8'), hx('FFFFFF'), hx('D0202E'), hx('2E9B4A'), hx('F2C230')]
        for j in range(18):
            u = (j + .5)/18; x = lerp(fx0, fx1, u); y = 1300 + math.sin(u*math.pi)*120
            f = math.sin(t*6 + j)*.25
            ctx.save(); ctx.translate(x, y); ctx.rotate(f*.3)
            ctx.move_to(-20, 0); ctx.line_to(20, 0); ctx.line_to(18 + f*10, 44); ctx.line_to(-18 + f*10, 44); ctx.close_path(); fs(ctx, fcols[j % 5], 2.5)
            ctx.restore()
        ctx.move_to(fx0, 1300)
        for j in range(41): u = j/40; ctx.line_to(lerp(fx0, fx1, u), 1300 + math.sin(u*math.pi)*120)
        ctx.set_source_rgb(*OUT); ctx.set_line_width(3); ctx.stroke()
        # wildflowers foreground
        r = random.Random(55)
        for i in range(40):
            x = (r.uniform(-300, 1500) + px*120) % 1700 - 300; y = r.choice([r.uniform(1630, 1690), r.uniform(1830, 1920)])
            ctx.set_source_rgba(*hx('3E7A34')); ctx.set_line_width(3); ctx.move_to(x, y); ctx.line_to(x, y + 22); ctx.stroke()
            ell(ctx, x, y, 8, 8); ctx.set_source_rgba(*r.choice([hx('F2C230'), hx('FFFFFF'), hx('E05A8A'), hx('9B5BC9')])); ctx.fill()
        tt = t - 26.4; x = 120 + tt*70
        yak(ctx, Pose(t=t, legs=t*6, bob=-abs(math.sin(t*6))*5, blink=blink(t, 3)), x + 330, 1790, .95)
        wv = walk(t); bhim(ctx, Pose(t=t, blink=blink(t), mouth='smile', **wv), x, 1800, 1.0)
        ov.label('TIBET', 540, 560, t, 26.78, 29.6)
    if cut > 0:
        ctx.push_group()
        fill_bg(ctx, hx('FFC870'), hx('C89B3C')); sun(ctx, 540, 900, 140, t)
        old_city(ctx, t, flag_u=1)
        coins(ctx, t, 30.3)
        bhim(ctx, Pose(t=t, eyes='happy', mouth='grin', armA=(45, 30), armB=(45, 30), bob=-abs(math.sin(t*4))*6), 540, 1900, 1.25)
        ctx.pop_group_to_source(); ctx.paint_with_alpha(cut)
    if t < 29.85: return (1.0, lerp(420, 540, eio((t - 26.2)/3.65)), 1300, 0, 0)
    return (lerp(1.0, 1.06, eio((t - 29.85)/4.6)), 540, 1300, 0, 0)

def sc6(ctx, t, ov):
    d = k(t, 37.09, .8)
    fill_bg(ctx, mixc(hx('C89B3C'), hx('4A2B4A'), d), mixc(hx('6B4226'), hx('1E1028'), d))
    if d < 1: rays(ctx, 540, 900, t, 1 - d)
    for i, (cx, cy) in enumerate(((180, 500), (880, 650))): cloud(ctx, cx + (t - 34)*15, cy, 1.3, mixc(hx('FFE7B8', .8), hx('2A1A33', .9), d))
    ctx.rectangle(-900, 1700, W + 1800, 1300); ctx.set_source_rgba(*mixc(hx('6B4226'), hx('241425'), d)); ctx.fill()
    sp = k(t, 35.75, .4)*(1 - d)
    if sp > 0:
        r = random.Random(2)
        for i in range(26):
            a = r.uniform(0, 6.28); rr = r.uniform(250, 480) + math.sin(t*3 + i)*20; x, y = 540 + math.cos(a)*rr, 1150 + math.sin(a)*rr*1.2
            s = (4 + 4*math.sin(t*8 + i))*sp; ctx.set_source_rgba(1, .9, .5, .9*sp)
            ctx.move_to(x, y - s*3); ctx.line_to(x + s, y); ctx.line_to(x, y + s*3); ctx.line_to(x - s, y); ctx.close_path(); ctx.fill()
    m = 'smile' if t < 37.0 else 'neutral'
    bhim(ctx, Pose(t=t, blink=blink(t, 1), mouth=m, eyes='happy' if 35.6 < t < 36.9 else 'normal', armA=(20, 10), armB=(20, 10)), 540, 1880, 1.45)
    if d > 0:   # creeping shadow
        g = cairo.LinearGradient(-400 + 1600*d - 800, 0, -400 + 1600*d, 0)
        g.add_color_stop_rgba(0, .05, .02, .08, .7); g.add_color_stop_rgba(1, .05, .02, .08, 0)
        ctx.set_source(g); ctx.rectangle(-900, -900, W + 1800, H + 1800); ctx.fill()
    lightning(ctx, 900, -100, 760, 700, 3, clamp(1 - (t - 37.09)/.3) if t > 37.09 else 0)
    flash(ctx, t, 37.09, .35, peak=.7)
    sx, sy = shake(t, 37.09, .5, 16)
    return (lerp(1.2, 1.0, eio((t - 34.2)/4.6)), 540, 1250, sx, sy)

def sc7(ctx, t, ov):
    fill_bg(ctx, hx('4A2B4A'), hx('1E1028'))
    ctx.rectangle(-900, 1550, W + 1800, 1500); ctx.set_source_rgba(*hx('2A1830')); ctx.fill()
    # wall shadow of Bhim, growing
    gs = lerp(.9, 1.7, k(t, 41.06, .8))
    silhouette(ctx, (.08, .03, .1, .75), lambda: bhim(ctx, Pose(t=t, armB=(150, 20)), 700, 1560, gs*.8))
    pe = k(t, 38.75, .6); sly = t > 41.3
    darbari1(ctx, Pose(t=t, eyes='sly' if sly else 'normal', mouth='smirk' if sly else 'neutral', head=14*pe, blink=0 if sly else blink(t, 2), gaze=1 if not sly else 0), 300 - 110*pe, 1720, 1.15)
    darbari2(ctx, Pose(t=t, eyes='sly' if sly else 'normal', mouth='smirk' if sly else 'neutral', head=-14*pe, blink=0 if sly else blink(t, 4), gaze=1), 300 + 120*pe, 1700, 1.05, flip=True)
    # pillar in front
    rrect(ctx, 225, 300, 150, 1600, 10); fs(ctx, hx('6A4A30'), 6)
    for yy in (420, 1400): rrect(ctx, 205, yy, 190, 40, 8); fs(ctx, GOLD_D, 4)
    ov.label('DARBAR', 540, 380, t, 38.75)
    u = eio((t - 38.5)/4.6); return (lerp(1.0, 1.4, u), lerp(540, 360, u), 1250, 0, 0)

def sc8(ctx, t, ov):
    fill_bg(ctx, hx('4A0E1E'), hx('1A0610'))
    ctx.rectangle(-900, 1650, W + 1800, 1300); ctx.set_source_rgba(*hx('2A0A14')); ctx.fill()
    throne(ctx, 560, 1700, 1.2)
    sus = k(t, 45.15, .6)
    shock_ph = 45.15 <= t < 45.95; ang = k(t, 45.95, .4)
    if ang > 0:   # red anger pulse behind king
        glow(ctx, 560, 1100, 520, hx('FF2A2A'), (.35 + .15*math.sin(t*7))*ang)
    if shock_ph: rp = Pose(t=t, eyes='shocked', mouth='o', head=-7*k(t, 45.15, .15), armA=(40, 30), armB=(8, 6), lean=4)
    elif ang > 0:
        tr = math.sin(t*40)*1.2*ang
        rp = Pose(t=t, eyes='angry', mouth='grit' if t < 47.7 else 'shout', head=tr, armA=mixt((40, 30), (30, 95), ang), lean=-3*ang)
    else: rp = Pose(t=t, gaze=-.6, blink=blink(t, 5), armA=(18, 10))
    raja(ctx, rp, 560, 1720, 1.25)
    if ang > 0:   # anger vein mark
        ctx.save(); ctx.translate(675, 960); ctx.scale(ang*(1 + .1*math.sin(t*9)), ang*(1 + .1*math.sin(t*9)))
        ctx.set_source_rgba(*hx('E0162B')); ctx.set_line_width(9); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        for a in range(4):
            ctx.save(); ctx.rotate(a*math.pi/2); ctx.move_to(10, -32); ctx.curve_to(10, -12, 12, -10, 32, -10); ctx.stroke(); ctx.restore()
        ctx.restore()
    if shock_ph:   # shock lines
        ctx.set_source_rgba(1, 1, 1, .9); ctx.set_line_width(6); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        for a in (-2.4, -2.0, -1.57, -1.15, -.75):
            ctx.move_to(560 + math.cos(a)*150, 1040 + math.sin(a)*170); ctx.line_to(560 + math.cos(a)*200, 1040 + math.sin(a)*225); ctx.stroke()
    lean = k(t, 43.5, .6)
    darbari2(ctx, Pose(t=t, eyes='sly', mouth='smirk' if t < 44.9 else 'o', lean=-18*lean, armA=(10, 20), armB=(95, 100), head=-10), 220, 1760, 1.05)
    if sus > 0:   # whisper smoke
        for i in range(9):
            u = clamp((t - 45.15 - i*.12)/1.3)
            if 0 < u < 1:
                x = lerp(330, 470, u) + math.sin(u*9)*30; y = lerp(1080, 990, u) - math.sin(u*6)*40
                glow(ctx, x, y, 60, hx('9B5BC9'), .55*(1 - u*.6))
    tb = k(t, 47.8, .4); cr = k(t, 48.9, .5)
    if tb > 0 and cr < 1:
        a = 1 - cr
        for (bx, by, br) in ((640, 880, 14), (680, 820, 22)):
            ell(ctx, bx, by, br*tb, br*tb); ctx.set_source_rgba(1, 1, 1, .9*a); ctx.fill()
        ctx.save(); ctx.translate(760, 560); ctx.scale(tb, tb)
        ell(ctx, 0, 0, 220, 190); ctx.set_source_rgba(1, 1, 1, .92*a); ctx.fill()
        ctx.push_group(); bhim(ctx, Pose(t=t, eyes='happy', mouth='grin'), 0, 150, .5); Crown()(ctx, 31, Pose()) if False else None
        ctx.save(); ctx.translate(0, 150 - .5*(400 + 18 + 62*1.05) - 30); ctx.scale(.5, .5); Crown()(ctx, 62, Pose()); ctx.restore()
        pat = ctx.pop_group(); ctx.set_source(pat); ctx.paint_with_alpha(a)
        if cr > 0:
            ctx.set_source_rgba(.1, .05, .05, a); ctx.set_line_width(5)
            ctx.move_to(-60, -150); ctx.line_to(-10, -40); ctx.line_to(-40, 30); ctx.line_to(20, 170); ctx.stroke()
        ctx.restore()
    ov.label('RAJA PRATAP MALLA', 560, 1840, t, 43.34, 45.4)
    u = eio((t - 42.8)/7.6); sx, sy = shake(t, 45.15, .35, 10)
    return (lerp(1.15, 1.4, u), lerp(400, 570, u), 1080, sx, sy)

def sc9(ctx, t, ov):
    fill_bg(ctx, hx('5A1222'), hx('1A0610'))
    mountains(ctx, 1450, 300, hx('2A0A14'), 41, snow=True)
    ctx.rectangle(-900, 1650, W + 1800, 1300); ctx.set_source_rgba(*hx('200810')); ctx.fill()
    sh = k(t, 53.1, .25)
    raja(ctx, Pose(t=t, eyes='angry', mouth='shout' if sh > .5 else 'frown', armA=mixt((18, 10), (98, 0), sh), lean=-4*sh), 640, 1760, 1.2)
    ds = k(t, 51.3, .6)
    if ds > 0:   # half-face shadow
        ctx.save(); ctx.rectangle(640, 0, 800, H); ctx.clip(); ctx.set_source_rgba(0, 0, 0, .45*ds); ctx.paint(); ctx.restore()
    cu = clamp((t - 53.2)/1.3)
    if cu > 0:
        x = lerp(330, -500, ease(cu)); y = lerp(1000, 650, cu)
        ctx.set_source_rgba(1, 1, 1, .5); ctx.set_line_width(5)
        for j in range(5): ctx.move_to(x + 120, y - 40 + j*22); ctx.line_to(x + 320 + j*30, y - 40 + j*22); ctx.stroke()
        crow(ctx, x, y, 1.0, t, scroll=True, flip=True)
    ov.label('TIBET SE WAPAS!', 540, 520, t, 53.2)
    sx, sy = shake(t, 53.15, .35, 12)
    return (lerp(1.1, 1.0, eio((t - 50.0)/4.8)), 560, 1200, sx, sy)

def sc10(ctx, t, ov):
    red = k(t, 61.11, .8)
    fill_bg(ctx, mixc(hx('FF8A2A'), hx('6A0E1E'), red), mixc(hx('4A2B4A'), hx('1A0610'), red))
    sun(ctx, 820, 1180, 120, t, rays=False)
    mountains(ctx, 1350, 300, mixc(hx('7A3A4A'), hx('3A0A14'), red), 51)
    # palace far right
    ctx.save(); ctx.translate(880, 0)
    silhouette(ctx, mixc(hx('3A1A2A'), hx('B3101E'), red), lambda: (pagoda(ctx, 0, 1560, 280, 4), pagoda(ctx, 200, 1560, 200, 2)))
    ctx.restore()
    if red > 0:
        r = random.Random(8)
        for i in range(14):
            u = clamp((t - 61.15 - r.uniform(0, .5))/2.0)
            if u > 0: crow(ctx, 880 + r.uniform(-150, 150) - u*r.uniform(200, 600), 1150 - u*r.uniform(500, 1000), .4, t + i, flip=True)
    ctx.rectangle(-900, 1650, W + 1800, 1300); ctx.set_source_rgba(*mixc(hx('5A2A2A'), hx('200810'), red)); ctx.fill()
    tt = t - 54.66; x = 80 + tt*45
    look = k(t, 57.78, .5)*(1 - k(t, 60.2, .5))
    yak(ctx, Pose(t=t, legs=t*6, bob=-abs(math.sin(t*6))*5, blink=blink(t, 3)), x - 300, 1740, .85)
    wv = walk(t); bhim(ctx, Pose(t=t, blink=blink(t), mouth='smile', eyes='happy' if look > .5 else 'normal', gaze=1, head=-6*look, **wv), x, 1780, 1.05)
    u = eio((t - 54.5)/9.9)
    return (lerp(1.25, 1.0, u), lerp(300, 560, u), 1300, 0, 0)

def sc11(ctx, t, ov):
    fill_bg(ctx, hx('4A0E1E'), hx('14040A'))
    fade = k(t, 66.2, 1.2)
    silhouette(ctx, hx('0A0206'), lambda: raja(ctx, Pose(t=t, armA=mixt((18, 10), (98, 0), k(t, 64.4, .3))), 330, 1500, 1.25, flip=False))
    if fade < 1:
        ctx.push_group(); bhim(ctx, Pose(t=t, eyes='shut' if t > 65.9 else 'sad', mouth='frown', head=8), 760, 1760, 1.05); ctx.pop_group_to_source(); ctx.paint_with_alpha(1 - fade)
    fl = 1 - k(t, 65.88, .25)
    diya(ctx, 900, 1770, 1.0, t, flame=fl, blown=clamp((t - 65.88)/2))
    pf = clamp((t - 66.0)/1.9)
    if pf > 0: plume(ctx, 790 + math.sin(pf*7)*60, lerp(1100, 1740, pf), 1.05, math.sin(pf*8)*.8)
    flash(ctx, t, 64.72, .35, col=(1, .2, .2), peak=.55); flash(ctx, t, 65.88, .5, col=(1, .1, .1), peak=.8)
    ov.label('MRITYUDAND', 540, 520, t, 65.9)
    sx, sy = shake(t, 64.72, .4, 18); sx2, sy2 = shake(t, 65.88, .5, 22)
    return (lerp(1.0, 1.08, eio((t - 64.3)/3.7)), 560, 1300, sx + sx2, sy + sy2)

def sc12(ctx, t, ov):
    ctx.set_source_rgb(0, 0, 0); ctx.paint()
    b = k(t, 69.67, .3)
    y = lerp(1500, 1150, eio((t - 68)/1.7))
    if b < 1: glow(ctx, 540, y, 60 + 80*k(t, 68.4, .4), hx('FFB347'), .9); ell(ctx, 540, y, 10, 10); ctx.set_source_rgba(1, .85, .5, 1); ctx.fill()
    if b > 0:
        glow(ctx, 540, 1250, 700*b, hx('FF6A1A'), .6)
        for i in range(9):
            h = (300 + 120*math.sin(t*9 + i*1.7))*b; x = 540 + (i - 4)*70
            ctx.move_to(x - 60, 1500); ctx.curve_to(x - 50, 1500 - h*.6, x + 10, 1500 - h*.7, x, 1500 - h); ctx.curve_to(x + 30, 1500 - h*.6, x + 60, 1500 - h*.3, x + 60, 1500); ctx.close_path()
            ctx.set_source_rgba(1, .45 + .3*(i % 2), .1, .85); ctx.fill()
        embers(ctx, t*1.5, n=50, a=b)
    ov.title('ASLI KAHANI…', t, 68.4, y=420, size=96)
    return (lerp(1.0, 1.12, eio((t - 68)/3.4)), 540, 1250, 0, 0)

def sc13(ctx, t, ov):
    cu = k(t, 76.17, .3)
    fill_bg(ctx, mixc(hx('4A0E1E'), hx('8E1C2A'), cu), hx('14040A'))
    for i, (cx, cy) in enumerate(((140, 420), (720, 300), (950, 560), (400, 650))): cloud(ctx, cx + math.sin(t*.4 + i)*40, cy, 1.6, (.12, .03, .07, .9))
    wide = k(t, 77.7, .6)
    mountains(ctx, 1450, 380, hx('2A0812'), 61, snow=True)
    lamps = k(t, 79.33, 1.2)
    if lamps > 0:
        r = random.Random(12)
        for i in range(26):
            u = clamp(lamps*1.4 - i/26); x = r.uniform(-200, W + 200); y = r.uniform(1500, 1640)
            if u > 0: glow(ctx, x, y, 45*u, hx('FFB347'), .9); ell(ctx, x, y, 5, 5); ctx.set_source_rgba(1, .9, .6, u); ctx.fill()
    ctx.rectangle(-900, 1650, W + 1800, 1300); ctx.set_source_rgba(*hx('1E0610')); ctx.fill()
    rain(ctx, t, k(t, 73.36, .6)*(1 - .6*cu))
    stand = k(t, 75.0, .5)
    rz = k(t, 75.9, .3)
    stand_arms = mixt((-15, -150), (15, 10), stand)
    p = Pose(t=t, eyes=('crying' if stand < .5 else 'angry') if t < 76.1 else 'glow', mouth=('wail' if stand < .5 else 'grit') if t < 76.1 else 'shout',
             sob=1 - stand, head=12*(1 - stand) - 4*rz, armA=mixt(stand_arms, (162, 5), rz), armB=mixt(stand_arms, (25, 10), rz), blink=0)
    if cu > 0:
        rays(ctx, 540, 1100, t, cu, col=(1, .9, .9)); shock(ctx, t, 76.17, 540, 1100, 1300); shock(ctx, t, 77.87, 540, 1500, 1600, d=1.4, col=(1, .7, .5))
    patni(ctx, p, 540, 1780, 1.3)
    if stand < .6:
        hx_, hy_ = 540, 1780 - 1.3*(400 - 30)
        turban_prop(ctx, hx_, hy_ + 25, .9*(1 - stand), t)
    lightning(ctx, 200, -100, 330, 900, 5, clamp(1 - (t - 76.2)/.35) if t > 76.2 else 0)
    lightning(ctx, 950, -100, 800, 800, 6, clamp(1 - (t - 76.45)/.35) if t > 76.45 else 0)
    flash(ctx, t, 76.17, .6)
    ov.label('PATNI', 540, 1860, t, 75.0, 76.0)
    ov.title('BHAAG 1', t, 79.5, y=360, size=110, sub='Aage kya hua…?')
    keys = [(71.2, 1.85, 540, 1160), (75.0, 2.0, 540, 1160), (76.0, 1.3, 540, 1160), (77.4, 1.6, 540, 1160), (79.6, 1.0, 540, 1160), (81.8, 1.0, 540, 1160)]
    z, cx, cy = camkeys(t, keys); sx, sy = shake(t, 76.17, .7, 30)
    return (z, cx, cy, sx, sy)

SCENES = [sc1, sc2, sc3, sc4, sc5, sc6, sc7, sc8, sc9, sc10, sc11, sc12, sc13]

# ---------------- overlay drawing (screen space) ----------------
def draw_label(ctx, text, x, y, sc, a):
    if sc <= 0.01 or a <= 0: return
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc)
    ctx.select_font_face('Poppins', 0, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(46); e = ctx.text_extents(text)
    w, h = e.width + 64, 84
    rrect(ctx, -w/2, -h/2, w, h, h/2); ctx.set_source_rgba(*hx('3A2316')[:3], .95*a); ctx.fill_preserve()
    ctx.set_source_rgba(*GOLD[:3], a); ctx.set_line_width(5); ctx.stroke()
    ctx.set_source_rgba(*hx('F6E9CC')[:3], a); ctx.move_to(-e.width/2 - e.x_bearing, -e.y_bearing - e.height/2); ctx.show_text(text)
    ctx.restore()

def gold_text(ctx, text, x, y, size, sc, a):
    if sc <= 0.01 or a <= 0: return
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc)
    ctx.select_font_face('Poppins', 0, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(size); e = ctx.text_extents(text)
    if e.width > 980: ctx.scale(980/e.width, 980/e.width)
    ctx.move_to(-e.width/2 - e.x_bearing, -e.y_bearing - e.height/2); ctx.text_path(text)
    ctx.set_source_rgba(.18, .07, .03, a); ctx.set_line_width(14); ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke_preserve()
    g = cairo.LinearGradient(0, -size/2, 0, size/2); g.add_color_stop_rgba(0, 1, .93, .55, a); g.add_color_stop_rgba(1, .85, .55, .12, a)
    ctx.set_source(g); ctx.fill(); ctx.restore()

FO = cairo.FontOptions(); FO.set_hint_style(cairo.HINT_STYLE_NONE); FO.set_hint_metrics(cairo.HINT_METRICS_OFF); FO.set_antialias(cairo.ANTIALIAS_GRAY)
def draw_overlay(ctx, ov, M):
    ctx.set_font_options(FO)
    for text, wx, wy, sc, a in ov.labels:
        x, y = M.transform_point(wx, wy); x = clamp(x, 200, W - 200); y = clamp(y, 260, H*.78)
        draw_label(ctx, text, x, y, sc, a)
    for text, y, size, sc, a, sub in ov.titles:
        glow(ctx, W/2, y, 420, hx('FFB347'), .25*a*min(sc, 1))
        gold_text(ctx, text, W/2, y, size, sc, a)
        if sub: draw_label(ctx, sub, W/2, y + 120, sc, a)
    if ov.counter:
        n, y, sc = ov.counter
        glow(ctx, W/2, y, 300, hx('FFD36A'), .4); gold_text(ctx, str(n), W/2, y, 260, sc, 1)

# ---------------- frame ----------------
def render_scene(i, t):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); ctx = cairo.Context(surf)
    ov = Overlay(); ctx.save()
    # camera needs to be known before drawing: draw once to get camera (cheap: use recording surface)
    rec = cairo.RecordingSurface(cairo.CONTENT_COLOR_ALPHA, None); rc = cairo.Context(rec)
    z, cx, cy, sx, sy = SCENES[i](rc, t, ov)
    ctx.translate(W/2 + sx, H/2 + sy); ctx.scale(z, z); ctx.translate(-cx, -cy)
    M = ctx.get_matrix()
    ctx.set_source_surface(rec, 0, 0); ctx.paint(); ctx.restore()
    return surf, ov, M

XF = .5
CENT = [bound(b) for b in range(len(SCENES) - 1)]
def which(t):
    for i, c in enumerate(CENT):
        if t < c: return i
    return len(SCENES) - 1

_dummy = cairo.Context(cairo.RecordingSurface(cairo.CONTENT_COLOR_ALPHA, cairo.Rectangle(0, 0, 1, 1)))
def raw_cam(i, t):
    _dummy.save(); r = SCENES[i](_dummy, t, Overlay()); _dummy.restore(); return r
OFFS = [(-0.4 + .1*j, math.exp(-((-0.4 + .1*j)/.2)**2)) for j in range(9)]
def smooth_cam(i, t):
    zs = cs = ys = ws = 0.
    for o, w in OFFS:
        z, cx, cy, _, _ = raw_cam(i, t + o); zs += math.log(z)*w; cs += cx*w; ys += cy*w; ws += w
    return math.exp(zs/ws), cs/ws, ys/ws

def render_scene(i, t):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); ctx = cairo.Context(surf)
    ov = Overlay()
    rec = cairo.RecordingSurface(cairo.CONTENT_COLOR_ALPHA, None); rc = cairo.Context(rec)
    _, _, _, sx, sy = SCENES[i](rc, t, ov)
    z, cx, cy = smooth_cam(i, t)
    ctx.save(); ctx.translate(W/2 + sx, H/2 + sy); ctx.scale(z, z); ctx.translate(-cx, -cy)
    M = ctx.get_matrix()
    ctx.set_source_surface(rec, 0, 0); ctx.paint(); ctx.restore()
    return surf, ov, M

def frame(t):
    i = which(t); blend = None
    for b, c in enumerate(CENT):
        if abs(t - c) < XF/2:
            blend = (b, (t - (c - XF/2))/XF); break
    if blend:
        b, u = blend; e = eio(u)
        A, oa, Ma = render_scene(b, t); B, ob, Mb = render_scene(b + 1, t)
        ctx = cairo.Context(A); ctx.set_source_surface(B); ctx.paint_with_alpha(e)
        clean = A; ovs = [(oa, Ma, 1 - e), (ob, Mb, e)]
    else:
        clean, ov, M = render_scene(i, t); ovs = [(ov, M, 1)]
    lab = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); lc = cairo.Context(lab); lc.set_source_surface(clean); lc.paint()
    for ov, M, a in ovs:
        lc.push_group(); draw_overlay(lc, ov, M); lc.pop_group_to_source(); lc.paint_with_alpha(a)
    return clean, lab
