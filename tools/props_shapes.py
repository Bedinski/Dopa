# The street furniture itself, read by build-props.py. Meters, x to the right, y up, z to the front.
from blend import *

steel = material('steel', 0x8b8f8f, .5, .75, .25, 0x5b4a3e, .3, .7)
dark = material('dark', 0x26292a, .55, .3, .5, 0x77716a, .7, .5)
black = material('black', 0x141516, .75, 0, .1, 0x3a3a3a, 0, .5)
green = material('green', 0x27433a, .5, .2, .55, 0x6b4a36, 0, .7)
red = material('red', 0xa03226, .5, .1, .75, 0x6d4632, 0, .8)
rust = material('rust', 0x7d3a26, .7, .2, 1, 0x4a2c20, 0, .9)
blue = material('blue', 0x24406b, .42, .2, .5, 0x7a6b60, .2, .7)
ochre = material('ochre', 0xa77c2c, .5, .1, .7, 0x6d5644, .1, .8)
cream = material('cream', 0xc9c0ac, .6, 0, .3, 0x8a7c6a, 0, .8)
chrome = material('chrome', 0xb9bcbb, .28, .95, .12, 0x6b655e, .6, .45)
wood = material('wood', 0x7c5a3d, .75, 0, .3, 0x9b8f80, 0, .6, 1)
plank = material('plank', 0x9a7a54, .85, 0, .2, 0x5d4c3b, 0, .7, 1)
post = material('post', 0x8f7350, .85, 0, .2, 0x5d4c3b, 0, .7, 2)
stone = material('stone', 0x9d968a, .9, 0, .4, 0x7b746a, 0, .9, 0, .25)
soil = material('soil', 0x2c211a, 1, 0, 0, grime=0)
rubber = material('rubber', 0x17181a, .85, 0, 0, grime=.5)
bone = material('bone', 0xd8d3c6, .5, 0, .2, 0x9a8f7e, 0, .7)
canvas = material('canvas', 0xcfc7b4, .92, 0, 0, grime=.6)
navy = material('navy', 0x2d3f4d, .92, 0, 0, grime=.6)
wine = material('wine', 0x6f2a28, .92, 0, 0, grime=.6)
orange = material('orange', 0xb8481f, .65, 0, .3, 0x7a4a34, 0, .8)
card = material('card', 0x9c7a55, .95, 0, .1, 0x7a5f44, 0, .7)
bag = material('bag', 0x17191a, .32, 0, 0, grime=.35)
glass = material('glass', 0x2a3336, .12, 0, 0, grime=.4)
leaf = material('leaf', 0x4a6630, .5, 0, 0, grime=0)
leaf2 = material('leaf2', 0x6f7f3c, .5, 0, 0, grime=0)
leaf3 = material('leaf3', 0x7a3f42, .5, 0, 0, grime=0)
galv = material('galv', 0xa3a5a2, .55, .6, .35, 0x7a5a42, .1, .9)
tarmac = material('tarmac', 0x3a3a39, .95, 0, 0, grime=.3)


def sheet(name, w, h, draw, back=0xffffff, rough=.5, wear=.35, grime=.6, metal=0): return material(name, back, rough, metal, wear, 0x6a5a4a, 0, grime, 0, 0, label(name, w, h, draw))


def _mail(d, w, h): words(d, w, h, 'MAIL', '#d9dde2', .52, .36); d.rectangle((w * .1, h * .74, w * .9, h * .8), fill='#b03a30'); d.rectangle((w * .1, h * .84, w * .9, h * .87), fill='#d9dde2')
def _news(d, w, h):
    d.rectangle((0, 0, w, h), fill='#c9c4b6'); words(d, w, h, 'THE DAILY TIDE', '#1c1a18', .13, .11); d.rectangle((w * .06, h * .2, w * .94, h * .22), fill='#1c1a18'); words(d, w, h, 'CITY SINKING', '#1c1a18', .13, .31); d.rectangle((w * .08, h * .42, w * .56, h * .9), fill='#6d6a63')
    for i in range(9): d.rectangle((w * .62, h * (.43 + i * .053), w * (.92 - .1 * (i % 3 == 2)), h * (.445 + i * .053)), fill='#77726a')
def _meter(d, w, h): d.rounded_rectangle((0, 0, w, h), w * .1, fill='#39433c'); words(d, w, h, '0:00', '#b9c8a8', .5)
def _street(d, w, h): d.rounded_rectangle((0, 0, w, h), h * .12, fill='#1f5a3e', outline='#d8dcd4', width=max(2, h // 20)); words(d, w, h, 'OCEAN AV', '#e2e6de', .58)
def _tow(d, w, h): d.rounded_rectangle((0, 0, w, h), w * .08, fill='#d8d5cb', outline='#a5372c', width=max(2, w // 22)); words(d, w, h, 'TOW', '#a5372c', .22, .2); words(d, w, h, 'AWAY', '#a5372c', .22, .42); words(d, w, h, 'ZONE', '#a5372c', .22, .64); words(d, w, h, '8AM-6PM', '#3a3a38', .1, .85)
def _taco(d, w, h): words(d, w, h, 'TACOS', '#e6dcc2', .5, .34); words(d, w, h, 'HOT DOGS  COLD DRINKS', '#d9b36a', .2, .76)
def _menu(d, w, h):
    d.rectangle((0, 0, w, h), fill='#20221f'); words(d, w, h, 'TODAY', '#d8d2c2', .14, .13)
    for i in range(7): d.rectangle((w * .1, h * (.27 + i * .095), w * (.5 + .12 * (i * 7 % 3)), h * (.295 + i * .095)), fill='#a9a596'); d.rectangle((w * .8, h * (.27 + i * .095), w * .9, h * (.295 + i * .095)), fill='#c9a45e')
def _volt(d, w, h): d.polygon([(w * .5, 0), (w, h), (0, h)], fill='#c9a02a'); d.polygon([(w * .5, h * .14), (w * .88, h * .93), (w * .12, h * .93)], fill='#1c1b18'); d.polygon([(w * .5, h * .22), (w * .81, h * .88), (w * .19, h * .88)], fill='#c9a02a'); words(d, w, h, '!', '#1c1b18', .55, .62)
def _tag(d, w, h):
    f = script(int(h * .8)); d.text((w * .5, h * .46), 'Rizo13', font=f, fill='#cfc9bd', anchor='mm'); d.line([(w * .06, h * .9), (w * .5, h * .8), (w * .95, h * .86)], fill='#cfc9bd', width=int(h * .05))
def _bill(d, w, h):
    for i, (c, t) in enumerate((('#c8bfa8', 'LIVE'), ('#a8483a', 'FIGHT'), ('#33525c', 'DJ'), ('#c9a45e', 'LOST'))): x, y = (i % 2) * .5, (i // 2) * .5; d.rectangle((w * (x + .02), h * (y + .02), w * (x + .47), h * (y + .47)), fill=c); d.text((w * (x + .245), h * (y + .14)), t, font=font(int(h * .12)), fill='#17150f' if i % 3 == 0 else '#ece6d8', anchor='mm'); d.rectangle((w * (x + .08), h * (y + .26), w * (x + .41), h * (y + .4)), fill='#17150f55')
mail_l, news_l, meter_l = sheet('mail_l', 160, 110, _mail, 0x24406b), sheet('news_l', 160, 160, _news, wear=.1), sheet('meter_l', 48, 32, _meter, 0x39433c, .2, 0, .2)
street_l, tow_l, taco_l = sheet('street_l', 256, 52, _street, 0x1f5a3e), sheet('tow_l', 84, 112, _tow, 0xd8d5cb), sheet('taco_l', 256, 92, _taco, 0x6f2a28)
menu_l, volt_l, tag_l, bill_l = sheet('menu_l', 128, 192, _menu, 0x20221f, .9, .2, .4), sheet('volt_l', 48, 44, _volt, 0x54605a), sheet('tag_l', 220, 84, _tag, 0x27433a), sheet('bill_l', 160, 160, _bill, 0x54605a, .9, .3, .5)


def bend(a, b, c, n=6): return [tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r for p, q, r in zip(a, b, c)) for t in (i / n for i in range(n + 1))]
def ring(r, y, n=16, x=0, z=0): return [(x + math.sin(i / n * TAU) * r, y, z + math.cos(i / n * TAU) * r) for i in range(n + 1)]


def lamp(T):
    T.box(.42, .05, .42, steel, bevel=.01); [T.turn([(.028, 0), (.028, .05), (.012, .07)], dark, sx * .15, .04, sz * .15, 6) for sx in (-1, 1) for sz in (-1, 1)]
    T.turn([(.17, .05), (.165, .12), (.115, .2), (.105, .9), (.098, .92), (.072, 5.3), (.06, 5.36)], steel, seg=12); T.box(.11, .2, .03, dark, 0, .42, .095, bevel=.008); T.turn([(.112, 0), (.112, .05)], dark, 0, 2.6, 0, 12, cap=False)
    T.tube(bend((0, 5.2, 0), (0, 5.98, .25), (0, 6.02, 1.5), 8), [.062, .06, .057, .054, .05, .047, .044, .042, .04], steel, 8)
    T.cut([(-.36, 0), (.3, 0), (.42, .035), (.4, .09), (.1, .17), (-.3, .13), (-.38, .06)], .27, steel, 0, 5.91, 1.8, (0, -math.pi / 2, 0), .025); T.box(.2, .02, .5, bone, 0, 5.895, 1.84, bevel=0)
    T.box(.9, .19, .012, street_l_back, 0, 3.32, .105, bevel=0); T.card(.88, .18, street_l, 0, 3.415, .115); T.tube([(-.1, 3.42, .09), (.1, 3.42, .09)], .02, dark, 6)
    T.card(.3, .4, tow_l, 0, 2.55, .125); T.box(.3, .4, .008, galv, 0, 2.35, .115, bevel=0)
street_l_back = material('street_back', 0x1f5a3e, .5, .2, .4, 0x8a8d88, .5, .6)


def hydrant(T):
    T.turn([(.17, 0), (.17, .035), (.125, .05), (.12, .36), (.15, .375), (.15, .42), (.125, .43), (.125, .56), (.155, .57), (.155, .6), (.13, .62), (.1, .7), (.05, .745), (.035, .75), (.035, .79)], red, seg=16)
    for s in (-1, 1): T.turn([(.062, 0), (.062, .07), (.078, .075), (.078, .11), (.03, .115), (.03, .145)], red, s * .115, .49, 0, 10, (0, 0, -s * math.pi / 2))
    T.turn([(.08, 0), (.08, .07), (.1, .075), (.1, .115), (.035, .12), (.035, .15)], steel, 0, .46, .11, 12, (math.pi / 2, 0, 0))
    for i in range(8): a = i / 8 * TAU; T.turn([(.014, 0), (.014, .02)], steel, math.sin(a) * .14, .42, math.cos(a) * .14, 6)
    T.tube([(.2, .49, .03), (.21, .4, .09), (.12, .34, .15), (.03, .4, .2)], .008, dark, 5)


def bin_(T):
    T.turn([(.27, .03), (.27, .06)], dark, seg=20); R = [(.29, .07), (.31, .5), (.35, .9)]
    for i in range(26): a = i / 26 * TAU; T.tube([(math.sin(a) * r, y, math.cos(a) * r) for r, y in R], .013, green, 4, flat=2.1)
    T.turn([(.26, .07), (.28, .5), (.315, .88)], black, seg=20, cap=False)
    for r, y in ((.3, .08), (.327, .5), (.362, .9)): T.tube(ring(r, y, 24), .014, green, 6, False)
    T.turn([(.37, .9), (.36, .95), (.27, 1.0), (.2, 1.01), (.19, .99), (.19, .9)], green, seg=24, cap=False); T.turn([(.3, .86), (.24, .9), (.1, .93), (0, .92)], bag, seg=12, cap=False)
    T.box(.09, .15, .08, cream, .05, .9, .02, (.3, .4, .2), .006); T.turn([(.032, 0), (.04, .13)], bone, -.08, .9, -.05, 8, (.3, 0, .35))


def bench(T):
    for x in (-.82, .82):
        T.tube([(x, 0, .24), (x, .42, .2), (x, .44, .1), (x, .43, -.2)], .022, dark, 6, flat=1.6); T.tube([(x, 0, -.3), (x, .43, -.2), (x, .95, -.36)], .022, dark, 6, flat=1.6); T.tube(bend((x, .42, .2), (x, .78, .28), (x, .66, -.26), 6), .017, dark, 6, flat=1.5); T.box(.07, .02, .14, dark, x, 0, .24, bevel=.004); T.box(.07, .02, .14, dark, x, 0, -.3, bevel=.004)
    for i in range(5): T.box(1.92, .036, .078, wood, 0, .455 - abs(i - 2) * .003, -.17 + i * .09, bevel=.008)
    for i in range(4): T.box(1.92, .078, .032, wood, 0, .53 + i * .098, -.235 - i * .031, (-.3, 0, 0), .008)
    [T.turn([(.009, 0), (.007, .006)], steel, x, .488, -.17 + i * .09, 6) for x in (-.82, .82) for i in range(5)]


def mail(T):
    O = [(-.28, 0), (.28, 0), (.28, .72)] + [(math.cos(i / 10 * math.pi) * .28, .72 + math.sin(i / 10 * math.pi) * .29) for i in range(1, 10)] + [(-.28, .72)]; T.cut(O, .56, blue, 0, .26, 0, (0, math.pi / 2, 0), .014)
    for x in (-.25, .25):
        for z in (-.25, .25): T.box(.05, .27, .05, blue, x, 0, z, bevel=.006); T.box(.09, .02, .09, dark, x, 0, z, bevel=.004)
    T.box(.46, .045, .05, blue, 0, 1.02, .2, (-.5, 0, 0), .01); T.box(.42, .13, .02, dark, 0, 1.0, .245, (-.55, 0, 0), .006); T.box(.4, .5, .012, blue, 0, .34, .284, bevel=.005); T.turn([(.022, 0), (.022, .02)], chrome, .12, .62, .29, 8, (math.pi / 2, 0, 0))
    T.card(.4, .26, mail_l, 0, .74, .2945); [T.card(.46, .28, mail_l, s * .2835, .74, 0, (0, s * math.pi / 2, 0)) for s in (-1, 1)]; T.card(.42, .2, tag_l, -.286, .45, .02, (0, -math.pi / 2, 0))


def meter(T):
    T.turn([(.1, 0), (.1, .012), (.045, .03), (.034, .05), (.034, 1.02), (.05, 1.03), (.05, 1.06)], steel, seg=10)
    O = [(-.085, 0), (.085, 0), (.095, .12)] + [(math.cos(i / 8 * math.pi) * .095, .2 + math.sin(i / 8 * math.pi) * .1) for i in range(9)] + [(-.095, .12)]; T.cut(O, .13, dark, 0, 1.06, 0, bevel=.015, seg=2); T.card(.12, .06, meter_l, 0, 1.27, .067); T.box(.05, .05, .012, chrome, .03, 1.13, .066, bevel=.004); T.box(.03, .06, .012, chrome, -.035, 1.125, .066, bevel=.003)


def news(T):
    T.box(.5, .1, .42, dark, 0, 0, 0, bevel=.01); O = [(-.21, 0), (.23, 0), (.23, .62), (.1, .98), (-.21, .98)]; T.cut(O, .54, ochre, 0, .1, 0, (0, -math.pi / 2, 0), .012)
    T.box(.45, .38, .02, dark, 0, .3, .232, bevel=.005); T.card(.38, .32, news_l, 0, .49, .2435); T.box(.38, .24, .016, glass, 0, .78, .175, (-.35, 0, 0), .003); T.tube([(-.12, .3, .245), (-.12, .3, .275), (.12, .3, .275), (.12, .3, .245)], .009, chrome, 6); T.box(.12, .2, .16, dark, .19, 1.06, -.06, bevel=.008); T.card(.36, .15, tag_l, -.2725, .62, 0, (0, -math.pi / 2, 0))


def cone(T): T.box(.4, .035, .4, rubber, bevel=.012); T.turn([(.15, .03), (.145, .05), (.112, .24)], orange, seg=16, cap=False); T.turn([(.113, .24), (.088, .38)], bone, seg=16, cap=False); T.turn([(.087, .38), (.078, .43)], orange, seg=16, cap=False); T.turn([(.079, .43), (.062, .53)], bone, seg=16, cap=False); T.turn([(.061, .53), (.034, .69), (.024, .7), (.02, .62)], orange, seg=16, cap=False)


def shade(T, m, y, r, drop, n=8, x=0, z=0, sag=.07):
    """an umbrella of cloth, sagging between its ribs, with a hem"""
    bm = bmesh.new(); top = bm.verts.new((x, y, z)); W = n * 4; R = [[bm.verts.new((x + math.sin(i / W * TAU) * r * t * (1 - .05 * abs(math.sin(i / W * TAU * n / 2)) * t), y - drop * t ** 1.25 + sag * abs(math.sin(i / W * TAU * n / 2)) * t * .6, z + math.cos(i / W * TAU) * r * t * (1 - .05 * abs(math.sin(i / W * TAU * n / 2)) * t))) for i in range(W)] for t in (.35, .7, 1)]; R.append([bm.verts.new(v.co + Vector((0, -.13, 0))) for v in R[-1]])
    for i in range(W):
        j = (i + 1) % W; bm.faces.new((top, R[0][i], R[0][j]))
        for a, b in zip(R, R[1:]): bm.faces.new((a[i], b[i], b[j], a[j]))
    under = bm.copy(); T.put(bm, m); bmesh.ops.reverse_faces(under, faces=under.faces[:]); bmesh.ops.translate(under, verts=under.verts[:], vec=(0, -.006, 0)); T.put(under, m)
    for i in range(n): a = i / n * TAU; T.tube([(x + math.sin(a) * r * t * .98, y - drop * t ** 1.25 - .02, z + math.cos(a) * r * t * .98) for t in (.05, .35, .7, 1)], .008, steel, 4)


def chair(T, x, a):
    s = 1 if x > 0 else -1; P = lambda dx, y, dz: (x + dx * s, y, dz)
    for z in (-.19, .19): T.tube([P(.2, 0, z), P(.17, .45, z), P(.25, .86, z)], .012, dark, 6); T.tube([P(-.2, 0, z), P(-.17, .45, z), P(.17, .45, z)], .012, dark, 6)
    for i in range(5): T.box(.062, .016, .4, wood, x + (-.15 + i * .075) * s, .455, 0, bevel=.004)
    for i in range(3): T.box(.014, .062, .4, wood, x + (.195 + i * .021) * s, .58 + i * .095, 0, bevel=.004)


def cafe(T):
    T.turn([(.26, 0), (.26, .03), (.05, .06), (.03, .08), (.03, .7)], dark, seg=14, cap=False); T.turn([(.05, .69), (.4, .7), (.41, .715), (.4, .73)], bone, seg=28); T.turn([(.02, .7), (.02, 2.62), (.035, 2.63), (.02, 2.68)], steel, seg=8); shade(T, navy, 2.58, 1.42, .5)
    chair(T, .78, 0); chair(T, -.78, 0); T.turn([(.036, 0), (.042, .1), (.036, .1), (.032, .02)], bone, .16, .73, .12, 10, cap=False); T.turn([(.09, 0), (.12, .012), (.09, .008), (0, .008)], bone, -.15, .73, -.1, 16, cap=False); T.box(.05, .11, .04, dark, .02, .73, -.2, bevel=.008)


def planter(T):
    T.cut([(-.5, 0), (.5, 0), (.56, .5), (.6, .5), (.6, .6), (-.6, .6), (-.6, .5), (-.56, .5)], 1.0, stone, bevel=.014); T.box(1.2, .1, 1.2, stone, 0, .5, 0, bevel=.02); T.box(1.0, .02, 1.0, soil, 0, .6, 0, bevel=0)
    R = random.Random(4)
    for cx, cz, m, n, l in ((-.26, -.24, leaf, 26, .72), (.27, -.2, leaf2, 24, .6), (-.05, .24, leaf, 26, .62), (.34, .33, leaf3, 18, .42), (-.36, .3, leaf3, 16, .4)):
        for i in range(n): k = i / n; T.leaf((cx, .6, cz), i * 2.4 + R.random() * .4, .12 + k * .95, l * (.75 + .35 * R.random()), .038 + .02 * R.random(), m, .35 + k * .9)


def barrel(T):
    P = [(.285, .012), (.297, 0), (.3, .02), (.29, .04)]
    for y in (.3, .6): P += [(.29, y - .035), (.302, y - .012), (.302, y + .012), (.29, y + .035)]
    P += [(.29, .85), (.302, .872), (.297, .888), (.284, .885), (.28, .865), (0, .862)]; T.turn(P, rust, seg=26, cap=False); T.turn([(.035, 0), (.035, .014), (.02, .016)], steel, .16, .864, .05, 8); T.turn([(.022, 0), (.022, .012)], steel, -.17, .864, -.06, 8); T.box(.16, .2, .004, ochre, 0, .36, .2885, bevel=0)


def crate(T):
    for i in range(5):
        y = .03 + i * .194
        for s in (-1, 1): T.box(1.0, .182, .026, plank, 0, y, s * .487, bevel=.006); T.box(.026, .182, .95, plank_z, s * .487, y, 0, bevel=.006)
        T.box(1.0, .026, .19, plank, 0, .97, -.4 + i * .2, bevel=.006)
    for x in (-.45, .45):
        for z in (-.516, .516): T.box(.1, .99, .032, post, x, .005, z, bevel=.006)
        T.box(.1, .03, 1.02, plank_z, x, .996, 0, bevel=.006)
    [T.turn([(.012, 0), (.01, .005)], dark, x, y, .533, 6, (math.pi / 2, 0, 0)) for x in (-.45, .45) for y in (.12, .31, .5, .7, .89)]
plank_z = material('plank_z', 0x937350, .85, 0, .2, 0x5d4c3b, 0, .7, 0)


def dumpster(T):
    O = [(-.6, .1), (.52, .1), (.6, .9), (.6, 1.04), (-.6, 1.3)]; T.cut(O, 2.1, green, 0, .08, 0, (0, -math.pi / 2, 0), .02)
    for x in (-.8, -.27, .27, .8): T.box(.07, .72, .05, green, x, .3, .575, (.09, 0, 0), .008); T.box(.07, .95, .04, green, x, .26, -.615, bevel=.008)
    for s in (-1, 1): T.box(.12, .16, .9, green, s * 1.1, .72, 0, bevel=.02); T.box(.035, .8, .06, green, s * 1.06, .25, .2, bevel=.008); T.box(.035, .8, .06, green, s * 1.06, .25, -.35, bevel=.008)
    T.tube([(-1.08, 1.13, .6), (1.08, 1.13, .6)], .028, green, 6)
    for s in (-1, 1): T.box(1.0, .03, 1.24, black, s * .52, 1.245, .0, (.212, 0, 0), .01); [T.box(.05, .022, 1.2, black, s * .52 + k * .3, 1.27, 0, (.212, 0, 0), .008) for k in (-1, 0, 1)]
    for x in (-.85, .85):
        for z in (-.42, .42): T.turn([(.07, -.025), (.075, -.018), (.075, .018), (.07, .025)], rubber, x, .075, z, 12, (0, 0, math.pi / 2)); T.box(.07, .06, .09, dark, x, .12, z, bevel=.005)
    T.card(1.0, .38, tag_l, -.35, .68, .614, (.09, 0, 0)); T.card(.3, .3, bill_l, .6, .7, .617, (.09, 0, 0))


def signal(T):
    T.box(.4, .05, .4, steel, bevel=.01); T.turn([(.15, .05), (.14, .16), (.095, .24), (.085, 5.5), (.05, 5.56)], steel, seg=12); T.box(.13, .24, .03, dark, 0, .5, .075, bevel=.008); T.tube(bend((0, 5.05, 0), (0, 5.3, .8), (0, 5.36, 2.9), 6), [.062, .058, .054, .05, .047, .044, .04], steel, 8)
    for y, z in ((4.65, 2.5), (3.15, .24)):
        T.box(.33, 1.0, .2, dark, 0, y - .5, z, bevel=.025, seg=2); T.box(.52, 1.18, .02, black, 0, y - .59, z - .04, bevel=.006)
        for k in (-.31, 0, .31):
            T.turn([(.118, 0), (.112, .012), (0, .02)], glass, 0, y + k, z + .1, 14, (math.pi / 2, 0, 0), cap=False)
            bm = bmesh.new(); P = [[bm.verts.new((math.cos(a) * .132, y + k + math.sin(a) * .132, z + .1 + d * (.2 if a > .2 else .14))) for d in (0, 1)] for a in (-.35 + i / 10 * (math.pi + .7) for i in range(11))]
            for a, b in zip(P, P[1:]): bm.faces.new((a[0], b[0], b[1], a[1]))
            two = bm.copy(); bmesh.ops.reverse_faces(two, faces=two.faces[:]); bmesh.ops.scale(two, vec=(.97, 1, 1), verts=two.verts[:]); T.put(bm, black); T.put(two, black)
    T.box(.12, .3, .06, steel, 0, 5.12, 2.5, bevel=.01); T.box(.13, .1, .16, steel, 0, 3.1, .11, bevel=.01); T.box(.11, .2, .07, ochre, 0, 1.05, .1, bevel=.012); T.turn([(.024, 0), (.02, .015)], chrome, 0, 1.13, .135, 10, (math.pi / 2, 0, 0))


def brolly(T): T.turn([(.022, 0), (.022, 2.32), (.03, 2.33), (.01, 2.4)], bone, seg=8); shade(T, canvas, 2.3, 1.55, .5); T.box(.75, .035, 1.75, canvas, 1.3, .0, 0, bevel=.012, seg=2); T.box(.4, .09, .22, canvas, 1.3, .03, -.7, bevel=.035, seg=2)


def stand(T):
    T.box(1.9, .74, .9, wine, 0, .42, 0, bevel=.03, seg=2); T.box(1.96, .035, .96, chrome, 0, 1.16, 0, bevel=.012); T.box(1.9, .06, .92, chrome, 0, .4, 0, bevel=.01); T.box(1.7, .06, .28, chrome, 0, 1.02, .6, bevel=.012); [T.tube([(x, 1.04, .5), (x, .8, .46)], .014, chrome, 6) for x in (-.7, .7)]
    T.card(1.5, .5, taco_l, 0, .74, .4525); [T.card(.72, .3, taco_l, s * .9525, .78, 0, (0, s * math.pi / 2, 0)) for s in (-1, 1)]
    for x, z in ((-.62, -.18), (-.2, -.18), (.22, -.18)): T.box(.36, .05, .5, chrome, x, 1.19, z + .06, bevel=.012); T.turn([(.03, 0), (.012, .02), (.012, .035), (.02, .045)], black, x, 1.24, z + .06, 8)
    T.box(.42, .34, .5, glass, .68, 1.19, -.1, bevel=.01); T.box(.45, .03, .53, chrome, .68, 1.53, -.1, bevel=.008); [T.turn([(.03, 0), (.032, .13), (.012, .165), (.008, .2)], m, x, 1.08, .6, 8) for x, m in ((-.55, red), (-.45, ochre), (-.35, bone))]; T.box(.16, .13, .12, steel, .5, 1.08, .6, bevel=.008); T.box(.12, .03, .09, bone, .5, 1.2, .6, bevel=.004)
    for s in (-1, 1):
        T.turn([(.27, -.03), (.3, -.02), (.3, .02), (.27, .03)], rubber, s * .62, .3, .46, 22, (math.pi / 2, 0, 0), cap=False); T.turn([(.05, -.05), (.05, .05)], chrome, s * .62, .3, .46, 10, (math.pi / 2, 0, 0)); [T.tube([(s * .62, .3, .46), (s * .62 + math.cos(a) * .27, .3 + math.sin(a) * .27, .46)], .008, chrome, 4) for a in (i / 10 * TAU for i in range(10))]
        T.turn([(.27, -.03), (.3, -.02), (.3, .02), (.27, .03)], rubber, s * .62, .3, -.46, 22, (math.pi / 2, 0, 0), cap=False); T.turn([(.05, -.05), (.05, .05)], chrome, s * .62, .3, -.46, 10, (math.pi / 2, 0, 0))
    T.tube([(-.95, .95, -.35), (-1.22, .98, -.35), (-1.22, .98, .35), (-.95, .95, .35)], .017, chrome, 6); T.turn([(.02, 1.19), (.02, 2.68), (.035, 2.7), (.015, 2.76)], steel, .1, 0, -.4, 8); shade(T, wine, 2.66, 1.3, .42, 8, .1, -.4); T.box(.44, .5, .3, bone, -1.0, .0, -.62, bevel=.03, seg=2); T.box(.46, .07, .32, red, -1.0, .5, -.62, bevel=.02)


def cabinet(T):
    T.box(1.0, .08, .55, stone, bevel=.015); T.box(.92, 1.15, .46, galv, 0, .08, 0, bevel=.018); T.box(1.0, .05, .54, galv, 0, 1.22, .01, bevel=.015); [T.box(.43, 1.02, .014, galv, x, .14, .234, bevel=.006) for x in (-.225, .225)]; [T.box(.3, .012, .012, dark, x, .95 + i * .035, .244, bevel=0) for x in (-.225, .225) for i in range(5)]; T.box(.03, .16, .03, dark, .035, .6, .25, bevel=.006); T.card(.13, .12, volt_l, -.28, .83, .2425); T.card(.34, .34, bill_l, .22, .52, .2425); T.card(.7, .27, tag_l, -.05, .3, .2435)


def bags(T):
    R = random.Random(8)
    for x, z, r, h in ((-.38, .05, .34, .5), (.25, .18, .36, .56), (.02, -.3, .33, .46), (.62, -.16, .28, .4)):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
        for v in bm.verts:
            a = math.atan2(v.co.x, v.co.z); q = 1 + .09 * math.sin(a * 5 + x * 9) * (1 - abs(v.co.y)) + .05 * math.sin(a * 11 + v.co.y * 6) + .04 * math.sin(v.co.y * 13 + a * 3); y = v.co.y; k = r * q * (1 if y < .35 else 1 - (y - .35) ** 1.4 * .9); v.co = Vector((v.co.x * k, max(0, (y + .78) * h * .58), v.co.z * k))
            if y > .9: v.co.y += .07
        T.put(bm, bag, (x, 0, z)); T.turn([(.035, 0), (.025, .03), (.06, .1), (.03, .09)], bag, x, h * 1.02, z, 8, (.2, a, .2), cap=False)
    T.turn([(.035, 0), (.037, .12), (.037, .125), (0, .122)], red, -.05, .036, .52, 10, (math.pi / 2, .7, 0), cap=False)


def boxes(T):
    for x, y, z, w, h, d, a in ((-.2, 0, 0, .62, .42, .46, .15), (.42, 0, .1, .46, .34, .4, -.3), (-.14, .42, -.02, .44, .3, .36, -.2)):
        T.box(w, h, d, card, x, y, z, (0, a, 0), .008); T.box(w * .99, .003, .06, bone, x, y + h, z, (0, a, 0), 0)
        for s in (-1, 1): c = math.cos(a); q = math.sin(a); o = d / 2 + .08; T.box(w * .96, .006, .17, card, x + q * o * s, y + h + .03, z + c * o * s, (s * -.5, a, 0), 0)
    T.box(.7, .012, .5, card, .2, .0, .55, (.0, .5, 0), 0)


def pallet(T):
    for y in (0, .1): [T.box(1.15, .022, .1, plank, 0, y + .0, -.45 + i * (.15 if y else .45), bevel=.004) for i in range(7 if y else 3)]
    [T.box(.1, .08, .98, plank_z, x, .021, 0, bevel=.004) for x in (-.52, 0, .52)]


def board(T):
    for s in (-1, 1): T.box(.6, 1.0, .025, wood, 0, .0, s * .22, (-s * .2, 0, 0), .008); T.card(.5, .8, menu_l, 0, .54, s * .236, (-.2, 0, 0) if s > 0 else (-.2, math.pi, 0))
    T.tube([(.29, .42, -.21), (.29, .42, .21)], .005, chrome, 4)


def rack(T):
    for i in range(3): x = -.6 + i * .6; T.tube([(x, 0, -.3), (x, .72, -.3)] + [(x, .72 + math.sin(a) * .12, -math.cos(a) * .3) for a in (math.pi * k / 6 for k in range(1, 6))] + [(x, .72, .3), (x, 0, .3)], .025, galv, 8); [T.box(.1, .012, .1, galv, x, 0, z, bevel=0) for z in (-.3, .3)]


def bollard(T): T.turn([(.11, 0), (.11, .02), (.075, .04), (.07, .78), (.082, .79), (.082, .84), (.07, .86), (.04, .93), (0, .945)], dark, seg=14, cap=False); T.turn([(.0725, .62), (.0722, .7)], bone, seg=14, cap=False)


def rope(T):
    """a brass post for a velvet rope"""
    T.turn([(.17, 0), (.17, .015), (.15, .03), (.05, .06), (.024, .09), (.022, .86), (.034, .88), (.034, .93), (.02, .95), (.035, .985), (.036, 1.01), (.02, 1.045), (0, 1.05)], brass, seg=18, cap=False)
brass = material('brass', 0xa8813c, .25, .95, .08, 0x5d4a2a, .6, .3)


def aircon(T):
    T.box(1.0, .06, .12, galv, 0, 0, -.28, bevel=0); T.box(1.0, .06, .12, galv, 0, 0, .28, bevel=0); T.box(1.0, .8, .82, galv, 0, .06, 0, bevel=.02); T.turn([(.36, 0), (.36, .03), (.33, .04)], dark, 0, .86, 0, 24, cap=False); T.turn([(.33, .005), (0, .005)], black, 0, .86, 0, 24, cap=False)
    for r in (.08, .16, .24, .32): T.tube(ring(r, .9, 20), .006, dark, 4, False)
    [T.tube([(0, .9, 0), (math.sin(a) * .34, .9, math.cos(a) * .34)], .007, dark, 4) for a in (i / 6 * TAU for i in range(6))]; [T.box(.86, .022, .01, dark, 0, .16 + i * .055, .412, (.5, 0, 0), 0) for i in range(12)]; T.tube([(.5, .2, -.2), (.62, .2, -.2), (.62, .03, -.2), (.62, .03, -.9)], .022, black, 6); T.card(.16, .1, volt_l, .38, .8, .4125)


def duct(T): T.turn([(.16, 0), (.16, .5), (.2, .52)], galv, seg=14, cap=False); T.turn([(.2, .52), (.29, .56), (.3, .68), (.24, .78), (.1, .84), (0, .85)], galv, seg=16, cap=False); [T.box(.012, .16, .05, galv, math.sin(a) * .285, .54, math.cos(a) * .285, (0, a, 0), 0) for a in (i / 14 * TAU for i in range(14))]


def drum(T):
    """a big fan housing on a flat roof"""
    T.box(1.6, .3, 1.6, galv, bevel=.02); T.turn([(.7, .3), (.72, .32), (.72, .95), (.68, .97), (.66, .95), (.66, .5)], galv, seg=30, cap=False); T.turn([(.66, .55), (0, .55)], black, seg=30, cap=False); [T.box(.13, .012, .6, dark, math.sin(a) * .33, .66, math.cos(a) * .33, (0, a, .35), 0) for a in (i / 6 * TAU for i in range(6))]; T.turn([(.09, 0), (.08, .1), (0, .11)], steel, 0, .6, 0, 12, cap=False); [T.tube([(-.7, .97, z), (.7, .97, z)], .01, dark, 4) for z in (-.3, 0, .3)]; [T.tube([(x, .975, -.7), (x, .975, .7)], .01, dark, 4) for x in (-.3, 0, .3)]


SHAPES = dict(lamp=lamp, hydrant=hydrant, bin=bin_, bench=bench, mail=mail, meter=meter, news=news, cone=cone, cafe=cafe, planter=planter, barrel=barrel, crate=crate, dumpster=dumpster, signal=signal, brolly=brolly, stand=stand, cabinet=cabinet, bags=bags, boxes=boxes, pallet=pallet, board=board, rack=rack, bollard=bollard, rope=rope, aircon=aircon, duct=duct, drum=drum)
DENSE = dict(lamp=.75, signal=.7, drum=.6, brolly=.55, cafe=.7, planter=.7, dumpster=.8, crate=.8, news=1.4, mail=1.3, meter=1.6, stand=1, bin=.8, hydrant=1.3, aircon=.8, pallet=.7)
