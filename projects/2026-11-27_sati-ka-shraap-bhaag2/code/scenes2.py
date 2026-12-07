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
        return (1.0, 540, 1150, 0, 0)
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
    keys = [(69.1, 1.15, 540, 1150), (72.4, 1.05, 540, 1150), (75.1, 1.0, 540, 1250), (78.8, .95, 540, 1250), (END, .95, 540, 1250)]
    return camkeys(t, keys) + (0, 0)

SCENES = [sc1, sc2, sc3, sc4, sc5, sc6, sc7, sc8, sc9, sc10]
