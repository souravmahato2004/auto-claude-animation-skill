"""Katha reel engine: Nepal – Sati ka Shraap (Bhaag 2, the curse). Code-drawn, frame-accurate to VO. Shared helpers copied from Bhaag 1."""
import cairo, math, random
from chars import *

W, H, FPS = 1080, 1920, 60
END = 80.3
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
    pauses = [(9.70, 10.40), (17.4, 17.8), (22.2, 22.6), (31.94, 32.74), (37.66, 37.95), (43.6, 44.0), (52.6, 53.0), (60.36, 61.10), (68.95, 69.25)]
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
# SCENES — Sati Ka Shraap, Bhaag 2 (the curse). Each: draw(ctx, t, ov) in world coords -> camera (z, cx, cy, sx, sy)
# Trigger times = Whisper word starts (timing/words.json).
# =====================================================================

def sky(ctx, top, bot, t, st=1.):
    fill_bg(ctx, hx(top), hx(bot)); stars(ctx, t, st)

def flames(ctx, x, base, w, h, t, a=1., n=9):
    if a <= 0: return
    glow(ctx, x, base - h*.4, w*1.4, hx('FF6A1A'), .55*a)
    for i in range(n):
        hh = h*(.65 + .35*math.sin(t*9 + i*1.7)); xx = x + (i - (n - 1)/2)*w/n
        ctx.move_to(xx - w/n, base); ctx.curve_to(xx - w/n*.8, base - hh*.6, xx + w/n*.2, base - hh*.7, xx, base - hh)
        ctx.curve_to(xx + w/n*.5, base - hh*.6, xx + w/n, base - hh*.3, xx + w/n, base); ctx.close_path()
        ctx.set_source_rgba(1, .45 + .3*(i % 2), .1, .85*a); ctx.fill()

def tint(ctx, col, a):
    if a <= 0: return
    ctx.set_source_rgba(*col[:3], a); ctx.rectangle(-900, -900, W + 1800, H + 1800); ctx.fill()

def qmark(ctx, x, y, s, a):
    if a <= 0: return
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    ctx.select_font_face('Poppins', 0, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(420); e = ctx.text_extents('?')
    ctx.move_to(-e.width/2 - e.x_bearing, -e.y_bearing - e.height/2); ctx.text_path('?')
    ctx.set_source_rgba(.18, .07, .03, a); ctx.set_line_width(24); ctx.stroke_preserve()
    ctx.set_source_rgba(1, .8, .3, a); ctx.fill(); ctx.restore()

def clock(ctx, x, y, r, t, spin):
    ell(ctx, x, y, r, r); fs(ctx, hx('F3EBD2'), 7)
    for i in range(12):
        a = i/12*6.2832; ctx.move_to(x + math.cos(a)*r*.8, y + math.sin(a)*r*.8); ctx.line_to(x + math.cos(a)*r*.92, y + math.sin(a)*r*.92)
        ctx.set_source_rgb(*OUT); ctx.set_line_width(6); ctx.stroke()
    for L, sp, lw in ((r*.75, 6.0, 7), (r*.5, .5, 10)):
        a = -math.pi/2 + spin*sp
        ctx.move_to(x, y); ctx.line_to(x + math.cos(a)*L, y + math.sin(a)*L); ctx.set_line_width(lw); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.stroke()
    ell(ctx, x, y, 14, 14); ctx.set_source_rgb(*OUT); ctx.fill()

# 1 · 0–10.05  hook: "Kehte hain, lagbhag 400 saal pehle ... ek aurat ne ... shraap diya tha, jiska zikr aaj bhi hota hai."
def sc1(ctx, t, ov):
    sky(ctx, '141B3D', '2A0F24', t)
    red = k(t, 6.72, .4)
    moon(ctx, 760, 560, 130, col=mixc(hx('F3EBD2'), hx('E0503A'), .35 + .55*red), halo=hx('FF6A4A'))
    mountains(ctx, 1260, 420, hx('1E2147'), 21, rim=(1, .7, .4, .8*red))
    mountains(ctx, 1420, 260, hx('15173A'), 22)
    ctx.rectangle(-900, 1560, W + 1800, 1500); ctx.set_source_rgba(*hx('0E0F26')); ctx.fill()
    up = k(t, 6.3, .6)
    silhouette(ctx, hx('07060E'), lambda: patni(ctx, Pose(t=t, head=4, armA=mixt((8, 6), (162, 5), up), armB=(20, 10)), 470, 1580, 1.05))
    diya(ctx, 690, 1590, 1.1, t, flame=1 + .8*red)
    if red > 0: shock(ctx, t, 6.72, 470, 1250, 1100, d=1.1, col=(1, .5, .4))
    flash(ctx, t, 6.72, .45, col=(1, .6, .5), peak=.6)
    ov.title('SATI KA SHRAAP', t, .2, y=330, size=96, sub='BHAAG 2')
    if 1.74 <= t < 6.5: ov.counter = (min(400, int(400*k(t, 1.74, .9))), 760, pop(t, 1.74)*(1 - k(t, 6.2, .3)))
    ov.label('400 SAAL PEHLE', 540, 1660, t, 2.2, 6.4)
    ov.label('SHRAAP', 470, 1660, t, 6.72)
    ov.label('AAJ BHI', 760, 820, t, 8.64)
    return (lerp(1.0, 1.16, eio(t/10.0)), 560, 1250, *shake(t, 6.72, .5, 18))

# 2 · 10.05–17.6  flashback: "Pichhle bhaag mein ... darbar ki saazish ... Kaji Bhim Malla ko maut ki saza de di gayi."
def sc2(ctx, t, ov):
    hall(ctx)
    throne(ctx, 540, 1450, .8)
    whisper = k(t, 13.0, .5)
    darbari1(ctx, Pose(t=t, eyes='sly', mouth='smirk', lean=-6*whisper, armA=(20, 60), armB=(8, 6), gaze=.6), 300, 1700, 1.15)
    darbari2(ctx, Pose(t=t, eyes='sly', mouth='smirk', lean=6*whisper, armA=(8, 6), armB=(20, 60), gaze=-.6), 780, 1700, 1.15, flip=True)
    if t > 13.64:
        for i in range(3):   # whisper dots
            u = clamp((t - 13.64 - i*.15)*3)
            if u <= 0.01: continue
            ell(ctx, 470 + i*45, 1180 - i*10, 10*u, 10*u); ctx.set_source_rgba(1, 1, 1, .85*u); ctx.fill()
    b = k(t, 15.28, .4)
    if b > 0:
        ctx.push_group(); bhim(ctx, Pose(t=t, eyes='sad' if t > 16.1 else 'normal', mouth='frown', head=-6*k(t, 16.1, .4)), 540, 1760, 1.25)
        g = ctx.pop_group(); ctx.set_source(g); ctx.paint_with_alpha(b)
    blown = k(t, 16.1, .7)
    diya(ctx, 540, 1840, 1.0, t, flame=1 - blown, blown=blown)
    tint(ctx, hx('5A3A6E'), .28)   # flashback tint (sepia-violet)
    flash(ctx, t, 16.1, .5, col=(.8, .05, .1), peak=.75)
    ov.label('PICHHLA BHAAG', 540, 760, t, 10.4, 12.9)
    ov.label('SAAZISH', 540, 1060, t, 13.64)
    ov.label('BHIM MALLA', 540, 1900, t, 15.28)
    keys = [(10.0, 1.0, 540, 1450), (13.4, 1.12, 540, 1450), (15.6, 1.3, 540, 1450), (17.6, 1.42, 540, 1450)]
    return (*camkeys(t, keys), *shake(t, 16.1, .5, 16))

# 3 · 17.6–22.4  "Jab unki patni ko unki maut ki khabar mili, toh unki duniya hi ujad gayi."
def sc3(ctx, t, ov):
    sky(ctx, '2B1838', '4A2B4A', t, .6)
    for i in range(5): newar_house(ctx, -120 + i*270, 1500, 240, 300 + (i % 2)*80, hx('9A4A30'))
    ctx.rectangle(-900, 1500, W + 1800, 1500); ctx.set_source_rgba(*hx('3A2316')); ctx.fill()
    news = k(t, 19.74, .25); cry = k(t, 21.0, .5)
    eyes = 'crying' if cry > .5 else ('shocked' if news > .5 else 'normal')
    mouth = 'wail' if cry > .5 else ('o' if news > .5 else 'neutral')
    arms = mixt((8, 6), (-15, -150), cry)
    patni(ctx, Pose(t=t, eyes=eyes, mouth=mouth, sob=cry, head=8*cry, armA=mixt(arms, (40, 30), news*(1 - cry)), armB=arms, blink=0 if news > 0 else blink(t)), 540, 1760, 1.3)
    if t < 20.2:   # crow flies in with the scroll
        u = clamp((t - 18.2)/1.6); crow(ctx, lerp(1150, 780, eio(u)), lerp(820, 1020, eio(u)), 1.1, t, scroll=True, flip=True)
    if news > 0: shock(ctx, t, 19.74, 540, 1150, 700, d=.7)
    ov.label('PATNI', 540, 1860, t, 18.48)
    ov.label('MAUT KI KHABAR', 540, 760, t, 19.74, 21.0)
    ov.label('DUNIYA UJAD GAYI', 540, 760, t, 21.22)
    keys = [(17.6, 1.0, 540, 1300), (19.6, 1.15, 540, 1300), (21.0, 1.75, 540, 1300), (22.4, 1.9, 540, 1300)]
    return camkeys(t, keys) + (0, 0)

# 4 · 22.4–32.34  "Us samay Sati naam ki ek kroor pratha ... vidhwa ko apne pati ki jalti hui chita par jaan deni padti thi."  (symbolic only)
def sc4(ctx, t, ov):
    sky(ctx, '4A0E1E', '14040A', t, .3)
    mountains(ctx, 1350, 300, hx('2A0812'), 41)
    ctx.rectangle(-900, 1500, W + 1800, 1500); ctx.set_source_rgba(*hx('1E0610')); ctx.fill()
    for i in range(7): diya(ctx, 180 + i*120, 1620, .7, t + i, flame=k(t, 23.0 + i*.12, .3))
    fire = k(t, 29.36, .6)
    flames(ctx, 540, 1500, 520, 520, t, fire)
    embers(ctx, t, n=60, a=fire)
    # distant white-sari widow silhouette, standing apart from the fire (never in it)
    w = k(t, 27.5, .5)
    if w > 0 and t < 29.5:
        silhouette(ctx, (.92, .9, .88, .85*w*(1 - k(t, 28.9, .5))), lambda: patni(ctx, Pose(t=t, head=10, armA=(8, 6), armB=(8, 6)), 220, 1520, .7))
    ov.title('SATI PRATHA', t, 23.54, y=420, size=104)
    ov.label('KROOR', 540, 620, t, 24.98)
    ov.label('VIDHWA', 220, 1080, t, 27.5)
    ov.label('CHITA', 540, 900, t, 30.08)
    return (lerp(1.0, 1.12, eio((t - 22.4)/9.9)), 540, 1250, 0, 0)

# 5 · 32.34–37.8  "Aitihasik varnano ke anusaar Bhim Malla ki patni bhi isi pratha ka shikaar hui."
def sc5(ctx, t, ov):
    sky(ctx, '141B3D', '2B1838', t, .7); embers(ctx, t, n=30, a=.6)
    open_u = (t - 32.6)/1.1; fade = 1 - k(t, 35.2, .6)
    if fade > 0:
        ctx.push_group(); parchment(ctx, 540, 900, 700, 900, t, open_u=open_u); g = ctx.pop_group(); ctx.set_source(g); ctx.paint_with_alpha(fade)
    walk_u = k(t, 35.2, 2.2)
    glow(ctx, 540, 1250, 520, hx('FF8A2A'), .45*k(t, 35.2, .6))
    silhouette(ctx, hx('07060E'), lambda: patni(ctx, Pose(t=t, head=6, armA=(10, 8), armB=(10, 8), bob=0), lerp(300, 520, walk_u), 1640, 1.0))
    out = k(t, 37.3, .5)
    diya(ctx, 760, 1660, 1.0, t, flame=1 - out, blown=out)
    ov.label('AITIHASIK VARNAN', 540, 1420, t, 32.74, 35.2)
    ov.label('SHIKAAR', 540, 1800, t, 37.3)
    return (lerp(1.0, 1.1, eio((t - 32.3)/5.5)), 540, 1250, 0, 0)

# 6 · 37.8–43.8  "Lekin apni maut se pehle unhone apne pati ke saath hue anyaay par ek shraap diya."
def sc6(ctx, t, ov):
    cu = k(t, 43.18, .3)
    fill_bg(ctx, mixc(hx('4A0E1E'), hx('8E1C2A'), cu), hx('14040A'))
    for i, (cx, cy) in enumerate(((140, 420), (720, 300), (950, 560), (400, 650))): cloud(ctx, cx + math.sin(t*.4 + i)*40, cy, 1.6, (.12, .03, .07, .9))
    mountains(ctx, 1450, 380, hx('2A0812'), 61, snow=True)
    ctx.rectangle(-900, 1650, W + 1800, 1300); ctx.set_source_rgba(*hx('1E0610')); ctx.fill()
    stand = k(t, 40.7, .6); rz = k(t, 42.9, .3)
    p = Pose(t=t, eyes=('sad' if stand < .5 else 'angry') if t < 43.1 else 'glow', mouth=('frown' if stand < .5 else 'grit') if t < 43.1 else 'shout',
             head=8*(1 - stand) - 4*rz, armA=mixt((8, 6), (162, 5), rz), armB=mixt((8, 6), (25, 10), rz), blink=0)
    if cu > 0:
        rays(ctx, 540, 1100, t, cu, col=(1, .9, .9)); shock(ctx, t, 43.18, 540, 1100, 1300)
    patni(ctx, p, 540, 1780, 1.3)
    lightning(ctx, 200, -100, 330, 900, 5, clamp(1 - (t - 43.2)/.35) if t > 43.2 else 0)
    lightning(ctx, 950, -100, 800, 800, 6, clamp(1 - (t - 43.4)/.35) if t > 43.4 else 0)
    flash(ctx, t, 43.18, .5)
    ov.label('ANYAAY', 540, 1860, t, 42.06)
    keys = [(37.8, 1.0, 540, 1160), (40.6, 1.35, 540, 1160), (42.8, 1.9, 540, 1160), (43.8, 1.75, 540, 1160)]
    return (*camkeys(t, keys), *shake(t, 43.18, .6, 28))

# 7 · 43.8–52.8  "Lok-katha ke anusaar us shraap ka arth tha ki jo bhi is desh ka bhala karna chahega, uska khud kabhi bhala nahi hoga."
def sc7(ctx, t, ov):
    curse = k(t, 51.26, .6)
    fill_bg(ctx, mixc(hx('C89B3C'), hx('4A0E1E'), curse), mixc(hx('6B4226'), hx('14040A'), curse))
    rays(ctx, 540, 1150, t, (1 - curse)*k(t, 48.9, .6), col=(1, .95, .7))
    for i in range(6): pagoda(ctx, 60 + i*190, 1520, 150, 2 + i % 2)
    ctx.rectangle(-900, 1520, W + 1800, 1400); ctx.set_source_rgba(*mixc(hx('6B4226'), hx('1E0610'), curse)); ctx.fill()
    good = k(t, 48.9, .5)
    glow(ctx, 540, 1350, 380, mixc(hx('FFD36A'), hx('E0303A'), curse), .6*good)
    happy = good*(1 - curse)
    bhim(ctx, Pose(t=t, eyes='happy' if happy > .5 else ('sad' if curse > .5 else 'normal'), mouth='smile' if happy > .5 else ('frown' if curse > .5 else 'neutral'),
                   armA=mixt((8, 6), (120, 20), happy), armB=mixt((8, 6), (120, 20), happy), head=-8*curse), 540, 1760, 1.2)
    if 48.9 < t < 51.3: coins(ctx, t, 49.34, n=30)
    if curse > 0:   # red crack through the glow
        r = random.Random(7); ctx.set_source_rgba(1, .2, .2, curse); ctx.set_line_width(7)
        x, y = 540, 900; ctx.move_to(x, y)
        for s in range(8): x += r.uniform(-60, 60); y += 70*curse; ctx.line_to(x, y)
        ctx.stroke()
    flash(ctx, t, 51.26, .4, col=(.8, .05, .1), peak=.5)
    ov.label('LOK-KATHA', 540, 640, t, 44.0, 46.3)
    ov.label('SHRAAP KA ARTH', 540, 640, t, 46.46, 48.8)
    ov.label('DESH KA BHALA', 540, 640, t, 49.34, 51.2)
    ov.label('KHUD KA BHALA NAHI', 540, 640, t, 51.84)
    return (lerp(1.0, 1.15, eio((t - 43.8)/9.0)), 540, 1300, *shake(t, 51.26, .4, 14))

# 8 · 52.8–60.73  "Ek aisa shraap jo sirf raja ke liye nahi, balki desh ka bhala chahne wale har insaan se jud gaya."
def sc8(ctx, t, ov):
    sky(ctx, '4A0E1E', '14040A', t, .4)
    mountains(ctx, 1300, 320, hx('2A0812'), 81, snow=True)
    ctx.rectangle(-900, 1450, W + 1800, 1500); ctx.set_source_rgba(*hx('2A0A14')); ctx.fill()
    ra = k(t, 55.54, .4)
    if ra > 0:
        glow(ctx, 540, 1200, 300, hx('E0303A'), .5*ra)
        throne(ctx, 540, 1400, .55)
        raja(ctx, Pose(t=t, eyes='shocked' if t > 56.2 else 'normal', mouth='o' if t > 56.2 else 'neutral', armA=(10, 8), armB=(30, 40)), 540, 1440, .75)
    people = k(t, 58.9, .5)
    crowd(ctx, t, 1700, n=14, seed=5)
    if people > 0:   # red threads from the sky to every person
        r = random.Random(3)
        for i in range(14):
            x = 40 + i*75 + r.uniform(-20, 20); u = clamp(people*1.6 - i/14)
            if u <= 0: continue
            ctx.move_to(540, 700); ctx.curve_to(540, 900, x, 1200, lerp(540, x, u), lerp(700, 1600, u))
            ctx.set_source_rgba(1, .25, .25, .8*u); ctx.set_line_width(4); ctx.stroke()
    ell(ctx, 540, 700, 30 + 20*people, 30 + 20*people); ctx.set_source_rgba(1, .3, .3, .9*k(t, 52.9, .5)); ctx.fill()
    glow(ctx, 540, 700, 160, hx('E0303A'), .7*k(t, 52.9, .5))
    ov.label('RAJA', 540, 1500, t, 55.54, 58.6)
    ov.label('HAR INSAAN', 540, 1820, t, 58.9)
    keys = [(52.8, 1.25, 540, 1300), (56.8, 1.25, 540, 1300), (58.8, 1.0, 540, 1300), (60.73, .98, 540, 1300)]
    return camkeys(t, keys) + (0, 0)

# 9 · 60.73–69.1  "Samay beeta aur jab Raja ... ko Bhim Malla ki begunahi ka pata chala, tab tak bahut der ho chuki thi."
def sc9(ctx, t, ov):
    if t < 63.0:   # time passes
        ctx.set_source_rgb(.05, .04, .08); ctx.paint()
        clock(ctx, 540, 1150, 260, t, eio((t - 61.1)/1.8)*6.2832*2)
        ov.label('SAMAY BEETA', 540, 1520, t, 61.1)
        tint(ctx, (0, 0, 0), 1 - k(t, 60.8, .4))
        return (1.0, 540, 1300, 0, 0)
    hall(ctx)
    throne(ctx, 540, 1450, .8)
    know = k(t, 66.34, .3); late = k(t, 67.74, .5)
    eyes = 'crying' if late > .5 else ('shocked' if know > .5 else 'normal')
    raja(ctx, Pose(t=t, eyes=eyes, mouth='wail' if late > .5 else ('o' if know > .5 else 'neutral'), sob=late, head=10*late,
                   armA=mixt((30, 40), (-15, -150), late), armB=mixt((10, 8), (-15, -150), late)), 540, 1720, 1.15)
    sc_open = (t - 65.4)/.9; fade = 1 - k(t, 67.6, .4)
    if t > 65.3 and fade > 0:
        ctx.push_group(); parchment(ctx, 540, 820, 420, 520, t, open_u=sc_open)
        ctx.select_font_face('Poppins', 0, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(64); e = ctx.text_extents('BEGUNAH')
        ctx.move_to(540 - e.width/2, 960); ctx.set_source_rgba(.45, .1, .1, clamp(sc_open)); ctx.show_text('BEGUNAH')
        g = ctx.pop_group(); ctx.set_source(g); ctx.paint_with_alpha(fade)
    tint(ctx, (0, 0, 0), 1 - k(t, 63.0, .4))
    flash(ctx, t, 66.34, .35, peak=.5)
    ov.label('RAJA', 540, 1820, t, 63.2, 65.3)
    ov.label('BAHUT DER', 540, 1820, t, 68.2)
    keys = [(63.0, 1.0, 540, 1300), (66.2, 1.2, 540, 1300), (67.8, 1.65, 540, 1300), (69.1, 1.75, 540, 1300)]
    return (*camkeys(t, keys), *shake(t, 66.34, .4, 12))

# 10 · 69.1–END  "Lekin sawaal yeh hai… aakhir ek aurat ke antim shabdon ki kahani chaar sadiyon baad bhi Nepal mein zinda kaise hai?"
def sc10(ctx, t, ov):
    sky(ctx, '141B3D', '2B1838', t)
    city = k(t, 75.14, .8)
    if city > 0: modern_city(ctx, t, city)
    ghost = k(t, 72.44, .8)
    if ghost > 0:
        glow(ctx, 540, 900, 380, hx('FF6A4A'), .35*ghost)
        ctx.push_group(); patni(ctx, Pose(t=t, eyes='glow', mouth='neutral', armA=(162, 5), armB=(25, 10)), 540, 1150, .85)
        g = ctx.pop_group(); ctx.set_source(g); ctx.paint_with_alpha(.55*ghost)
    q = k(t, 70.2, .4)*(1 - k(t, 72.3, .5))
    qmark(ctx, 540, 900, .9 + .1*math.sin(t*3), q)
    lamps = k(t, 76.94, 1.0)
    if lamps > 0:
        r = random.Random(12)
        for i in range(24):
            u = clamp(lamps*1.4 - i/24); x = r.uniform(-100, W + 100); y = r.uniform(1560, 1700)
            if u > 0: glow(ctx, x, y, 40*u, hx('FFB347'), .9); ell(ctx, x, y, 5, 5); ctx.set_source_rgba(1, .9, .6, u); ctx.fill()
    ov.label('SAWAAL', 540, 1250, t, 70.2, 72.2)
    ov.label('ANTIM SHABD', 540, 1350, t, 73.5, 75.0)
    ov.label('4 SADIYAN BAAD', 540, 1350, t, 75.14, 77.7)
    ov.label('ZINDA KAISE?', 540, 1350, t, 77.82)
    ov.title('BHAAG 2', t, 78.85, y=380, size=110, sub='Jawab Bhaag 3 mein…')
    keys = [(69.1, 1.15, 540, 1150), (72.4, 1.05, 540, 1150), (75.1, 1.0, 540, 1150), (78.8, .95, 540, 1150), (END, .95, 540, 1150)]
    return camkeys(t, keys) + (0, 0)

SCENES = [sc1, sc2, sc3, sc4, sc5, sc6, sc7, sc8, sc9, sc10]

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
