"""Katha puppet characters — LOCKED once approved. Flat 2D, dark soft outlines.
Local coords: origin at feet centre, y down (cairo). Adult height ~560 units."""
import cairo, math
from dataclasses import dataclass, field

OUT = (0.16, 0.10, 0.08)
LW = 5.0
def hx(h, a=1.0):
    h = h.lstrip('#'); return (int(h[0:2],16)/255, int(h[2:4],16)/255, int(h[4:6],16)/255, a)
GOLD, GOLD_D, RED_GEM, WHITE = hx('E8B53A'), hx('B9841F'), hx('C8202E'), hx('FFFFFF')
TEAR = hx('9FD8FF')

def fs(ctx, fill, lw=LW, stroke=True):
    ctx.set_source_rgba(*fill)
    if stroke:
        ctx.fill_preserve(); ctx.set_source_rgb(*OUT); ctx.set_line_width(lw)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND); ctx.stroke()
    else: ctx.fill()

def ell(ctx, x, y, rx, ry):
    ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry); ctx.arc(0, 0, 1, 0, 2*math.pi); ctx.restore()

def rrect(ctx, x, y, w, h, r):
    r = min(r, w/2, h/2)
    ctx.new_sub_path()
    ctx.arc(x+w-r, y+r, r, -math.pi/2, 0); ctx.arc(x+w-r, y+h-r, r, 0, math.pi/2)
    ctx.arc(x+r, y+h-r, r, math.pi/2, math.pi); ctx.arc(x+r, y+r, r, math.pi, 1.5*math.pi); ctx.close_path()

def capsule(ctx, length, w, fill):
    """vertical capsule hanging down from pivot (0,0)"""
    rrect(ctx, -w/2, -w/2, w, length + w, w/2); fs(ctx, fill)

@dataclass
class Pose:
    lean: float = 0          # deg, whole body about feet
    bob: float = 0           # px vertical
    head: float = 0          # deg tilt
    armA: tuple = (8, 6)     # screen-left arm (shoulder, elbow) deg, + = outward/up
    armB: tuple = (8, 6)     # screen-right arm
    eyes: str = 'normal'     # normal happy sad angry shocked shut dizzy crying glow sly
    mouth: str = 'neutral'   # neutral smile grin frown open o grit wail
    gaze: float = 0          # -1..1 iris shift
    blink: float = 0         # 0..1
    t: float = 0             # time for tears/flicker
    sob: float = 0           # 0..1 shoulder shake amount
    legs: float = 0          # walking phase (yak)

# ---------------- face ----------------
def draw_eyes(ctx, p: Pose, ex, ey, r, iris_col):
    mood = p.eyes
    for side in (-1, 1):
        x = ex * side
        ctx.save(); ctx.translate(x, ey)
        if mood == 'glow':
            g = cairo.RadialGradient(0, 0, 0, 0, 0, r*3.2)
            g.add_color_stop_rgba(0, 1, 1, 1, .95); g.add_color_stop_rgba(.35, 1, .97, .85, .55); g.add_color_stop_rgba(1, 1, .9, .7, 0)
            ctx.set_source(g); ctx.arc(0, 0, r*3.2, 0, 2*math.pi); ctx.fill()
            ell(ctx, 0, 0, r*1.05, r*.8); fs(ctx, WHITE, 3)
        elif mood in ('happy',):
            ctx.set_source_rgb(*OUT); ctx.set_line_width(5); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.arc(0, r*.35, r*.85, math.pi*1.1, math.pi*1.9); ctx.stroke()
        elif mood == 'shut' or p.blink > .85:
            ctx.set_source_rgb(*OUT); ctx.set_line_width(5); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.arc(0, -r*.2, r*.85, math.pi*.15, math.pi*.85); ctx.stroke()
        elif mood == 'dizzy':
            ell(ctx, 0, 0, r, r); fs(ctx, WHITE, 3)
            ctx.set_source_rgb(*OUT); ctx.set_line_width(3)
            for k in range(26):
                a = k*.55 + p.t*6; rr = r*.08 + k*r*.032
                (ctx.move_to if k == 0 else ctx.line_to)(math.cos(a)*rr*side, math.sin(a)*rr)
            ctx.stroke()
        else:
            ry = r*(1.18 if mood == 'shocked' else 1.0)
            ell(ctx, 0, 0, r, ry); fs(ctx, WHITE, 3.5)
            ir = r*(.5 if mood == 'shocked' else .66)
            gx = p.gaze*r*.35 + (.3*r*side*-1 if mood == 'sly' else 0) * 0
            gx = p.gaze*r*.38 + (r*.32 if mood == 'sly' else 0)
            ctx.save(); ell(ctx, 0, 0, r, ry); ctx.clip()
            ell(ctx, gx, r*.08, ir, ir); ctx.set_source_rgba(*iris_col); ctx.fill()
            ell(ctx, gx, r*.08, ir*.5, ir*.5); ctx.set_source_rgb(.08, .05, .04); ctx.fill()
            ell(ctx, gx-ir*.35, r*.08-ir*.4, ir*.28, ir*.28); ctx.set_source_rgb(1, 1, 1); ctx.fill()
            # lids
            lid = {'sad': .35, 'crying': .45, 'angry': .38, 'sly': .5}.get(mood, 0) + p.blink*.9
            if lid > 0:
                ctx.set_source_rgba(*SKIN_STACK[-1])
                if mood in ('angry', 'sly'):   # inner-down slanted lid
                    ctx.move_to(-r*1.2, -ry*1.2); ctx.line_to(r*1.2, -ry*1.2)
                    yi, yo = -ry + 2*ry*lid*1.25, -ry + 2*ry*lid*.55
                    ctx.line_to(r*1.2, yo if side > 0 else yi); ctx.line_to(-r*1.2, yi if side > 0 else yo)
                elif mood in ('sad', 'crying'):
                    yi, yo = -ry + 2*ry*lid*.55, -ry + 2*ry*lid*1.25
                    ctx.move_to(-r*1.2, -ry*1.2); ctx.line_to(r*1.2, -ry*1.2)
                    ctx.line_to(r*1.2, yo if side > 0 else yi); ctx.line_to(-r*1.2, yi if side > 0 else yo)
                else:
                    ctx.rectangle(-r*1.2, -ry*1.2, r*2.4, ry*.2 + 2*ry*lid)
                ctx.fill()
            ctx.restore()
            ell(ctx, 0, 0, r, ry); ctx.set_source_rgb(*OUT); ctx.set_line_width(3.5); ctx.stroke()
        ctx.restore()
    # brows
    ctx.set_source_rgb(*OUT); ctx.set_line_width(6); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    tilt = {'angry': 22, 'sad': -18, 'crying': -22, 'shocked': -4, 'sly': 12, 'glow': 26}.get(mood, 4)
    lift = {'shocked': -12, 'happy': -6}.get(mood, 0)
    for side in (-1, 1):
        ctx.save(); ctx.translate(ex*side, ey - r*1.55 + lift); ctx.rotate(math.radians(tilt)*side)
        ctx.move_to(-r*.85, 0); ctx.curve_to(-r*.3, -r*.25, r*.3, -r*.25, r*.85, 0); ctx.stroke(); ctx.restore()
    if mood == 'crying' or (mood == 'sad' and p.sob > 0):
        draw_tears(ctx, ex, ey, r, p.t)

def draw_tears(ctx, ex, ey, r, t):
    for side in (-1, 1):
        x = ex*side + r*.2*side
        ctx.set_source_rgba(*TEAR[:3], .9); ctx.set_line_width(7); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        w = math.sin(t*9 + side)*3
        ctx.move_to(x, ey + r*.7); ctx.curve_to(x + w, ey + r*1.8, x - w, ey + r*2.6, x + w*.5, ey + r*3.4); ctx.stroke()
        for k in range(3):   # falling drops
            ph = (t*1.4 + k/3 + (side > 0)*.17) % 1
            dy = ey + r*3.4 + ph*r*6; a = 1 - ph
            ctx.save(); ctx.translate(x + side*ph*r*.6, dy); ctx.set_source_rgba(*TEAR[:3], a)
            ctx.move_to(0, -9); ctx.curve_to(6, 0, 6, 6, 0, 7); ctx.curve_to(-6, 6, -6, 0, 0, -9); ctx.fill(); ctx.restore()

def draw_mouth(ctx, kind, y, w, t=0):
    ctx.set_source_rgb(*OUT); ctx.set_line_width(4.5); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    if kind == 'neutral':
        ctx.move_to(-w*.35, y); ctx.line_to(w*.35, y); ctx.stroke()
    elif kind == 'smile':
        ctx.arc(0, y - w*.35, w*.5, math.pi*.2, math.pi*.8); ctx.stroke()
    elif kind == 'frown':
        ctx.arc(0, y + w*.4, w*.45, math.pi*1.2, math.pi*1.8); ctx.stroke()
    elif kind == 'smirk':
        ctx.move_to(-w*.35, y + 2); ctx.curve_to(0, y + 6, w*.25, y + 2, w*.45, y - 8); ctx.stroke()
    elif kind in ('grin', 'open', 'o', 'wail', 'grit', 'shout'):
        ctx.save()
        if kind == 'grin':
            ctx.move_to(-w*.5, y - 4); ctx.curve_to(-w*.3, y + w*.55, w*.3, y + w*.55, w*.5, y - 4); ctx.close_path()
        elif kind == 'o': ell(ctx, 0, y + 4, w*.2, w*.26)
        elif kind == 'open': ell(ctx, 0, y + 4, w*.32, w*.22 + math.sin(t*14)*2)
        elif kind == 'wail':
            ctx.move_to(-w*.4, y + w*.3); ctx.curve_to(-w*.3, y - w*.15, w*.3, y - w*.15, w*.4, y + w*.3); ctx.close_path()
        elif kind == 'shout': ell(ctx, 0, y + 6, w*.38, w*.3)
        elif kind == 'grit': rrect(ctx, -w*.42, y - 8, w*.84, 18, 6)
        ctx.set_source_rgba(*hx('5A1A1A')); ctx.fill_preserve()
        if kind == 'grit':
            ctx.set_source_rgb(1, 1, 1); ctx.fill_preserve()
        ctx.set_source_rgb(*OUT); ctx.set_line_width(4); ctx.stroke(); ctx.restore()
        if kind == 'grin':
            ctx.save(); ctx.move_to(-w*.45, y - 2); ctx.line_to(w*.45, y - 2); ctx.line_to(w*.3, y + 8); ctx.line_to(-w*.3, y + 8); ctx.close_path()
            ctx.set_source_rgb(1, 1, 1); ctx.fill(); ctx.restore()

SKIN_STACK = [hx('C28A62')]

# ---------------- generic human puppet ----------------
@dataclass
class Spec:
    skin: tuple; robe: tuple; robe_trim: tuple; sleeve: tuple
    sash: tuple = None; shawl: tuple = None; hair: tuple = hx('1E1512')
    iris: tuple = hx('5A3420'); female: bool = False; width: float = 1.0
    belly: float = 0; head_r: float = 64; moustache: str = None; beard: str = None
    headgear: object = None; prop: object = None; jewel: object = None; feet: tuple = hx('3A2418')

def arm(ctx, spec, ang, sign, x, y, sob_dy, prop=None, t=0):
    sh, el = ang
    ctx.save(); ctx.translate(x, y + sob_dy); ctx.rotate(math.radians(sh)*sign)
    capsule(ctx, 105, 36, spec.sleeve)
    ctx.translate(0, 105); ctx.rotate(math.radians(el)*sign)
    capsule(ctx, 92, 30, spec.skin)
    if spec.female:   # bangles
        for k in (60, 70):
            rrect(ctx, -17, k, 34, 7, 3); fs(ctx, GOLD, 2.5)
    ctx.translate(0, 98)
    if prop: prop(ctx, sign, t)
    ell(ctx, 0, 0, 19, 19); fs(ctx, spec.skin)
    ctx.restore()

def human(ctx, spec: Spec, p: Pose, x, y, s=1.0, flip=False):
    SKIN_STACK.append(spec.skin)
    W = spec.width
    ctx.save(); ctx.translate(x, y); ctx.scale(-s if flip else s, s)
    ctx.rotate(math.radians(p.lean)); ctx.translate(0, p.bob)
    sob = math.sin(p.t*22)*5*p.sob
    breathe = math.sin(p.t*2.2)*2.5
    # feet
    for sx in (-1, 1):
        ell(ctx, sx*30*W, -6, 30, 13); fs(ctx, spec.feet)
    # skirt / lower robe
    hw, ww = 92*W + (10 if spec.female else 0), 62*W
    ctx.move_to(-ww, -235); ctx.line_to(ww, -235)
    ctx.curve_to(ww + 10, -120, hw, -60, hw, -16); ctx.curve_to(hw*.3, -8, -hw*.3, -8, -hw, -16)
    ctx.curve_to(-hw, -60, -ww - 10, -120, -ww, -235); ctx.close_path(); fs(ctx, spec.robe)
    # hem trim
    ctx.save(); ctx.move_to(-hw, -16); ctx.curve_to(-hw*.3, -8, hw*.3, -8, hw, -16)
    ctx.set_source_rgba(*spec.robe_trim); ctx.set_line_width(14); ctx.stroke(); ctx.restore()
    if spec.female:   # sari pleats
        ctx.set_source_rgba(0, 0, 0, .18); ctx.set_line_width(4)
        for k in (-22, 0, 22):
            ctx.move_to(k*.6, -225); ctx.line_to(k*1.5, -24); ctx.stroke()
    # back arm (B) behind torso? keep both front for clarity: draw torso then arms
    top = -400 + breathe*.4 + sob*.3
    sw = 80*W
    bx = 40*spec.belly
    ctx.move_to(-sw, top + 18); ctx.curve_to(-sw, top - 4, sw, top - 4, sw, top + 18)
    ctx.curve_to(sw + bx, -330, ww + 4 + bx, -270, ww + 4, -230); ctx.line_to(-ww - 4, -230)
    ctx.curve_to(-ww - 4 - bx, -270, -sw - bx, -330, -sw, top + 18); ctx.close_path(); fs(ctx, spec.robe)
    # collar
    ctx.save(); ctx.arc(0, top + 6, 30, 0.15*math.pi, .85*math.pi); ctx.set_source_rgba(*spec.robe_trim); ctx.set_line_width(9); ctx.stroke(); ctx.restore()
    if spec.shawl:   # diagonal drape shoulder->hip
        ctx.move_to(-sw + 8, top + 14); ctx.line_to(-sw + 50, top + 4); ctx.line_to(ww + 4, -250); ctx.line_to(ww - 8, -212); ctx.close_path(); fs(ctx, spec.shawl, 4)
    if spec.sash:
        rrect(ctx, -ww - 6, -252, (ww + 6)*2, 30, 10); fs(ctx, spec.sash, 4)
        ctx.move_to(-10, -228); ctx.line_to(-22, -150); ctx.line_to(4, -150); ctx.line_to(8, -228); ctx.close_path(); fs(ctx, spec.sash, 4)
        rrect(ctx, -ww - 6, -232, (ww + 6)*2, 5, 2); ctx.set_source_rgba(*GOLD); ctx.fill()
    if spec.jewel: spec.jewel(ctx, top, p)
    # arms
    arm(ctx, spec, p.armA, 1, -sw + 12, top + 26, sob, spec.prop if spec.prop and spec.prop.hand == 'A' else None, p.t)
    arm(ctx, spec, p.armB, -1, sw - 12, top + 26, sob, spec.prop if spec.prop and spec.prop.hand == 'B' else None, p.t)
    # neck + head
    rrect(ctx, -18, top - 30, 36, 40, 10); fs(ctx, spec.skin)
    hr = spec.head_r
    ctx.save(); ctx.translate(0, top - 18 + sob*.5); ctx.rotate(math.radians(p.head)); ctx.translate(0, -hr*1.05)
    if spec.female:   # hair back + bun
        ell(ctx, 0, -hr*.15, hr*1.08, hr*1.12); fs(ctx, spec.hair)
        ell(ctx, 0, -hr*1.15, hr*.5, hr*.4); fs(ctx, spec.hair)
        for k in range(-3, 4):
            ell(ctx, k*hr*.13, -hr*.86, 6, 6); fs(ctx, WHITE, 2)
    # ears + earrings
    for sx in (-1, 1):
        ell(ctx, sx*hr*.95, hr*.05, hr*.17, hr*.24); fs(ctx, spec.skin, 4)
        ell(ctx, sx*hr*.98, hr*.38, 8, 8); fs(ctx, GOLD, 2.5)
    ell(ctx, 0, 0, hr*.92, hr*1.04); fs(ctx, spec.skin)
    if spec.female:   # hair front fringe w/ parting + sindoor
        ctx.move_to(-hr*.93, 0); ctx.curve_to(-hr*.9, -hr*1.15, hr*.9, -hr*1.15, hr*.93, 0)
        ctx.curve_to(hr*.7, -hr*.62, hr*.15, -hr*.75, 0, -hr*.78); ctx.curve_to(-hr*.15, -hr*.75, -hr*.7, -hr*.62, -hr*.93, 0)
        ctx.close_path(); fs(ctx, spec.hair, 4)
        ctx.move_to(0, -hr*1.0); ctx.line_to(0, -hr*.8); ctx.set_source_rgba(*hx('D0102A')); ctx.set_line_width(5); ctx.stroke()
    elif not spec.headgear or spec.headgear.show_hair:
        ctx.move_to(-hr*.93, -hr*.1); ctx.curve_to(-hr*.9, -hr*1.1, hr*.9, -hr*1.1, hr*.93, -hr*.1)
        ctx.curve_to(hr*.6, -hr*.6, -hr*.6, -hr*.6, -hr*.93, -hr*.1); ctx.close_path(); fs(ctx, spec.hair, 4)
    ey, er, ex = -hr*.0, hr*.25, hr*.39
    # bindi / tilak
    if spec.female:
        ell(ctx, 0, -hr*.42, 7, 7); ctx.set_source_rgba(*hx('D0102A')); ctx.fill()
    draw_eyes(ctx, p, ex, ey, er, spec.iris)
    # nose
    ctx.set_source_rgb(*OUT); ctx.set_line_width(4); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(0, hr*.12); ctx.curve_to(-8, hr*.32, -4, hr*.38, 6, hr*.36); ctx.stroke()
    if spec.female:   # nose ring
        ctx.arc(-7, hr*.36, 9, -.3, 3.6); ctx.set_source_rgba(*GOLD); ctx.set_line_width(3.5); ctx.stroke()
    # blush
    for sx in (-1, 1):
        ell(ctx, sx*hr*.55, hr*.38, hr*.15, hr*.08); ctx.set_source_rgba(.85, .35, .3, .22); ctx.fill()
    my = hr*.6
    if spec.beard:
        ctx.move_to(-hr*.75, hr*.25); ctx.curve_to(-hr*.7, hr*1.15, -hr*.2, hr*1.45 if spec.beard == 'long' else hr*1.15, 0, hr*(1.5 if spec.beard == 'long' else 1.2))
        ctx.curve_to(hr*.2, hr*1.45 if spec.beard == 'long' else hr*1.15, hr*.7, hr*1.15, hr*.75, hr*.25)
        ctx.curve_to(hr*.5, hr*.75, -hr*.5, hr*.75, -hr*.75, hr*.25); ctx.close_path(); fs(ctx, spec.hair, 4)
        if spec.beard == 'goatee': pass
    draw_mouth(ctx, p.mouth, my, hr*.6, p.t)
    if spec.moustache:
        for sx in (-1, 1):
            ctx.save(); ctx.scale(sx, 1)
            ctx.move_to(2, my - 14); ctx.curve_to(18, my - 24, 36, my - 18, 44 if spec.moustache == 'curl' else 38, my - (2 if spec.moustache == 'curl' else 8))
            if spec.moustache == 'curl': ctx.curve_to(50, my - 14, 46, my - 22, 40, my - 18)
            ctx.curve_to(28, my - 12, 14, my - 10, 2, my - 8); ctx.close_path(); fs(ctx, spec.hair, 3); ctx.restore()
    if spec.headgear: spec.headgear(ctx, hr, p)
    ctx.restore()
    ctx.restore()
    SKIN_STACK.pop()

# ---------------- headgear / props ----------------
class Turban:
    show_hair = False
    def __init__(s, cloth, gem=RED_GEM, plume=True): s.cloth, s.gem, s.plume = cloth, gem, plume
    def __call__(s, ctx, hr, p):
        ctx.move_to(-hr*1.0, -hr*.25); ctx.curve_to(-hr*1.2, -hr*1.25, hr*1.2, -hr*1.25, hr*1.0, -hr*.25)
        ctx.curve_to(hr*.6, -hr*.45, -hr*.6, -hr*.45, -hr*1.0, -hr*.25); ctx.close_path(); fs(ctx, s.cloth)
        ctx.set_source_rgba(0, 0, 0, .15); ctx.set_line_width(4)
        for k in (.55, .8):
            ctx.move_to(-hr*.95, -hr*k + hr*.1); ctx.curve_to(-hr*.4, -hr*(k + .25), hr*.4, -hr*(k + .25), hr*.95, -hr*k + hr*.1); ctx.stroke()
        if s.plume:
            ctx.save(); ctx.translate(hr*.1, -hr*.95); ctx.rotate(math.sin(p.t*2)*.06 + .25)
            ctx.move_to(0, 0); ctx.curve_to(18, -40, 10, -80, 4, -96); ctx.curve_to(-8, -70, -12, -30, 0, 0); fs(ctx, hx('F3EEDC'), 3); ctx.restore()
        ell(ctx, hr*.08, -hr*.78, 16, 19); fs(ctx, GOLD, 3.5); ell(ctx, hr*.08, -hr*.78, 8, 10); fs(ctx, s.gem, 2.5)

class Topi:
    show_hair = True
    def __init__(s, col): s.col = col
    def __call__(s, ctx, hr, p):
        ctx.move_to(-hr*.82, -hr*.55); ctx.line_to(-hr*.6, -hr*1.22); ctx.line_to(hr*.75, -hr*1.12); ctx.line_to(hr*.82, -hr*.55)
        ctx.curve_to(hr*.3, -hr*.65, -hr*.3, -hr*.65, -hr*.82, -hr*.55); ctx.close_path(); fs(ctx, s.col)
        ctx.move_to(-hr*.7, -hr*.7); ctx.line_to(hr*.75, -hr*.68); ctx.set_source_rgba(*GOLD); ctx.set_line_width(5); ctx.stroke()

class Crown:
    show_hair = True
    def __call__(s, ctx, hr, p):
        b = -hr*.55
        ctx.move_to(-hr*.85, b); ctx.line_to(-hr*.75, b - hr*.55); ctx.line_to(-hr*.5, b - hr*.75); ctx.line_to(-hr*.35, b - hr*1.35)
        ctx.line_to(0, b - hr*1.95); ctx.line_to(hr*.35, b - hr*1.35); ctx.line_to(hr*.5, b - hr*.75); ctx.line_to(hr*.75, b - hr*.55); ctx.line_to(hr*.85, b)
        ctx.curve_to(hr*.3, b - hr*.1, -hr*.3, b - hr*.1, -hr*.85, b); ctx.close_path(); fs(ctx, GOLD)
        for yy in (.28, .75, 1.35):
            ctx.move_to(-hr*.8 + yy*hr*.3, b - hr*yy*.95); ctx.line_to(hr*.8 - yy*hr*.3, b - hr*yy*.95)
            ctx.set_source_rgba(*GOLD_D); ctx.set_line_width(4); ctx.stroke()
        ctx.move_to(0, b - hr*1.95); ctx.line_to(0, b - hr*2.25); ctx.set_source_rgb(*OUT); ctx.set_line_width(4); ctx.stroke()
        ell(ctx, 0, b - hr*2.3, 8, 8); fs(ctx, GOLD, 3)
        ell(ctx, 0, b - hr*.5, 17, 21); fs(ctx, RED_GEM, 3.5)
        for sx in (-1, 1): ell(ctx, sx*hr*.5, b - hr*.3, 7, 7); fs(ctx, hx('2E8B57'), 2.5)
        # side fins
        for sx in (-1, 1):
            ctx.move_to(sx*hr*.82, b - hr*.1); ctx.curve_to(sx*hr*1.25, b - hr*.2, sx*hr*1.3, b - hr*.7, sx*hr*1.1, b - hr*.95)
            ctx.curve_to(sx*hr*1.05, b - hr*.6, sx*hr*.95, b - hr*.45, sx*hr*.78, b - hr*.5); ctx.close_path(); fs(ctx, GOLD, 4)

class Sceptre:
    hand = 'B'
    def __call__(s, ctx, sign, t):
        ctx.save(); ctx.rotate(math.radians(-8))
        rrect(ctx, -6, -150, 12, 230, 5); fs(ctx, GOLD, 3.5)
        ell(ctx, 0, -160, 18, 18); fs(ctx, GOLD, 3.5); ell(ctx, 0, -160, 8, 8); fs(ctx, RED_GEM, 2)
        ctx.restore()

class Scroll:
    hand = 'B'
    def __call__(s, ctx, sign, t):
        rrect(ctx, -12, -60, 24, 90, 8); fs(ctx, hx('F1E2B8'), 3.5)
        for yy in (-62, 30): ell(ctx, 0, yy, 16, 7); fs(ctx, hx('9A6A3A'), 3)

class Diya:
    hand = 'A'
    def __call__(s, ctx, sign, t):
        ctx.save(); ctx.translate(0, -22)
        ctx.move_to(-28, 0); ctx.curve_to(-22, 22, 22, 22, 28, 0); ctx.close_path(); fs(ctx, hx('B5522B'), 3.5)
        f = 1 + math.sin(t*17)*.1 + math.sin(t*29)*.06
        g = cairo.RadialGradient(0, -22, 0, 0, -22, 60); g.add_color_stop_rgba(0, 1, .85, .4, .55); g.add_color_stop_rgba(1, 1, .6, .2, 0)
        ctx.set_source(g); ctx.arc(0, -22, 60, 0, 6.3); ctx.fill()
        ctx.save(); ctx.translate(0, -2); ctx.scale(1, f)
        ctx.move_to(0, -40); ctx.curve_to(12, -20, 10, -4, 0, 0); ctx.curve_to(-10, -4, -12, -20, 0, -40)
        ctx.set_source_rgba(*hx('FFB02E')); ctx.fill(); ctx.restore()
        ctx.restore()

def necklace(beads=7, col=GOLD, pend=RED_GEM):
    def j(ctx, top, p):
        for k in range(beads):
            a = math.pi*(.18 + .64*k/(beads - 1))
            ell(ctx, math.cos(a)*44, top + 4 + math.sin(a)*40, 7, 7); fs(ctx, col, 2.5)
        ell(ctx, 0, top + 52, 11, 13); fs(ctx, pend, 3)
    return j

# ---------------- characters ----------------
BHIM = Spec(skin=hx('B97C55'), robe=hx('EFE3C8'), robe_trim=hx('C9A44A'), sleeve=hx('EFE3C8'),
            sash=hx('7A1F2B'), shawl=hx('2F6F73'), moustache='curl', head_r=62,
            headgear=Turban(hx('F1E6CC')), jewel=necklace(7), prop=None)
RAJA = Spec(skin=hx('C69068'), robe=hx('8E1C2A'), robe_trim=GOLD, sleeve=hx('8E1C2A'),
            sash=hx('E8B53A'), moustache='curl', beard='short', width=1.12, head_r=64,
            headgear=Crown(), jewel=necklace(9, GOLD, hx('2E8B57')), prop=Sceptre())
PATNI = Spec(skin=hx('C98D66'), robe=hx('B3202E'), robe_trim=GOLD, sleeve=hx('B3202E'),
             shawl=hx('D63A3F'), female=True, width=.92, head_r=60, iris=hx('3E2416'),
             jewel=necklace(9, GOLD, GOLD), prop=None)
DARBARI1 = Spec(skin=hx('B98060'), robe=hx('3E6B3A'), robe_trim=hx('C9A44A'), sleeve=hx('3E6B3A'),
                sash=hx('C9A44A'), moustache='plain', width=1.3, belly=1.15, head_r=62,
                headgear=Topi(hx('1E2A1E')), iris=hx('4A3A1A'))
DARBARI2 = Spec(skin=hx('AD7553'), robe=hx('5B3A6E'), robe_trim=hx('C9A44A'), sleeve=hx('5B3A6E'),
                sash=hx('2A1A33'), moustache='plain', beard='goatee_long' and 'long', width=.85, head_r=58,
                headgear=Topi(hx('2A1A33')), iris=hx('4A3A1A'))

def bhim(ctx, p, x, y, s=1, flip=False): human(ctx, BHIM, p, x, y, s, flip)
def raja(ctx, p, x, y, s=1, flip=False): human(ctx, RAJA, p, x, y, s, flip)
def patni(ctx, p, x, y, s=1, flip=False, diya=False):
    PATNI.prop = Diya() if diya else None; human(ctx, PATNI, p, x, y, s, flip)
def darbari1(ctx, p, x, y, s=1, flip=False): human(ctx, DARBARI1, p, x, y, s, flip)
def darbari2(ctx, p, x, y, s=1, flip=False): human(ctx, DARBARI2, p, x, y, s, flip)

# ---------------- yak (Tibet trade) ----------------
YAK, YAK_D, HORN = hx('3B2A22'), hx('2A1D17'), hx('EFE6CF')
def yak(ctx, p, x, y, s=1, flip=False, bags=True):
    SKIN_STACK.append(YAK)
    ctx.save(); ctx.translate(x, y); ctx.scale(-s if flip else s, s); ctx.translate(0, p.bob)
    # legs (4) swing with walk phase
    for i, lx in enumerate((-120, -70, 70, 120)):
        ph = math.sin(p.legs + (i % 2)*math.pi)*16
        ctx.save(); ctx.translate(lx, -110); ctx.rotate(math.radians(ph))
        rrect(ctx, -16, 0, 32, 110, 12); fs(ctx, YAK_D); ell(ctx, 0, 108, 19, 10); fs(ctx, hx('1A1210'), 3); ctx.restore()
    # tail
    ctx.save(); ctx.translate(-175, -210); ctx.rotate(math.sin(p.t*3)*.3 + .4)
    ctx.move_to(0, 0); ctx.curve_to(-20, 40, -10, 90, 8, 110); ctx.curve_to(20, 80, 15, 30, 0, 0); fs(ctx, HORN, 4); ctx.restore()
    # body w/ shaggy skirt
    ell(ctx, 0, -200, 185, 105); fs(ctx, YAK)
    ctx.move_to(-175, -170)
    for k in range(15):
        xx = -175 + k*25; ctx.line_to(xx + 12, -95 + (k % 2)*10); ctx.line_to(xx + 25, -150)
    ctx.line_to(175, -170); ctx.close_path(); fs(ctx, YAK, 4)
    if bags:
        rrect(ctx, -110, -300, 200, 46, 10); fs(ctx, hx('B3202E'), 4)
        for k in range(5): ell(ctx, -90 + k*45, -277, 7, 7); fs(ctx, GOLD, 2)
        for bx in (-75, 35):
            rrect(ctx, bx, -260, 75, 95, 14); fs(ctx, hx('C89B3C'), 4)
            ctx.move_to(bx + 8, -230); ctx.line_to(bx + 67, -230); ctx.set_source_rgba(*hx('7A4A22')); ctx.set_line_width(5); ctx.stroke()
    # head
    ctx.save(); ctx.translate(185, -215); ctx.rotate(math.radians(p.head))
    for sx in (-1, 1):  # horns
        ctx.save(); ctx.translate(sx*42, -50)
        ctx.move_to(0, 8); ctx.curve_to(sx*55, 0, sx*70, -40, sx*50, -75); ctx.curve_to(sx*45, -45, sx*30, -20, 0, -10); ctx.close_path(); fs(ctx, HORN, 4); ctx.restore()
    ell(ctx, 0, 0, 72, 78); fs(ctx, YAK)
    ell(ctx, 0, 38, 46, 34); fs(ctx, hx('5A4136'), 4)
    for sx in (-1, 1): ell(ctx, sx*16, 40, 6, 8); ctx.set_source_rgb(*OUT); ctx.fill()
    # fringe
    ctx.move_to(-60, -40)
    for k in range(7): ctx.line_to(-60 + k*20 + 10, -10 + (k % 2)*8); ctx.line_to(-60 + (k + 1)*20, -38)
    ctx.curve_to(40, -80, -40, -80, -60, -40); ctx.close_path(); fs(ctx, YAK_D, 3.5)
    q = Pose(**{**p.__dict__}); draw_eyes(ctx, q, 26, -2, 14, hx('3A2418'))
    draw_mouth(ctx, {'neutral': 'neutral', 'smile': 'smile', 'grin': 'smile'}.get(p.mouth, p.mouth), 62, 40, p.t)
    ctx.restore()
    ctx.restore(); SKIN_STACK.pop()
