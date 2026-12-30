"""Builds pieces of house front in Blender, four windows wide and four floors high, and takes their picture straight on.
   python3 tools/build-walls.py <folder> [kinds...]      needs `pip install bpy`
Writes three pictures for each kind: wall-*.webp (color), wall-*n.webp (the relief) and wall-*m.webp (red what the game may do with it, green roughness, blue metal)."""
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blend import *

OUT = sys.argv[1]; WANT = sys.argv[2:]; ASSETS = os.path.join(HERE, '..', 'assets')
def paint(name, color, **k): return material(name, color, **{'rough': .7, 'wear': .15, 'grime': .55, 'foot': -1, **k})


def tile(name, meters, lift=1.0, flat=.75):
    """a scanned surface, made even in brightness so that the game can tint it"""
    a = np.asarray(Image.open(os.path.join(ASSETS, name)).convert('RGB'), np.float32) / 255; a = (a / a.mean((0, 1)) - 1) * flat + 1; a = np.clip(a * .62 * lift, 0, 1); h, w = a.shape[:2]; b = bpy.data.images.new(name, w, h); b.colorspace_settings.name = 'Non-Color'; b.pixels = np.concatenate([a[::-1], np.ones((h, w, 1), np.float32)], 2).ravel().tolist(); b.pack(); return b, meters


brick = paint('brick', 0xffffff, tile=tile('surf-brick.webp', 1.05), bump=.9, part=0, rough=.85, grime=.6)
stucco = paint('stucco', 0xd9d5cc, bump=.35, part=0, rough=.85, grime=.75, wear=.12, under=0x9a9184); band = paint('band', 0xe9e6de, bump=.2, part=0, rough=.8, wear=.1, under=0xa89f92, grime=.7)
concrete = paint('concrete', 0xc4c0b6, bump=.4, part=0, rough=.88, grime=.8, wear=.1, under=0x8a8378); ashlar = paint('ashlar', 0xcfc8b8, bump=.55, part=0, rough=.9, grime=.75, wear=.2, under=0xa0978a)
sheetm = paint('sheetm', 0xc9ccca, rough=.5, metal=.35, part=0, wear=.55, under=0x7a4228, grime=.7)
frame = paint('frame', 0xb9b2a2, rough=.5, wear=.35, under=0x8c7a66); dframe = paint('dframe', 0x2a2d2e, rough=.42, metal=.4, wear=.2); alu = paint('alu', 0x9a9d9c, rough=.35, metal=.85, wear=.05); iron = paint('iron', 0x1f2021, rough=.6, metal=.3, wear=.4, under=0x5d3a28)
glass = paint('glass', 0x20282c, rough=.07, wear=0, grime=.25, part=1); blind = paint('blind', 0xb9b2a0, rough=.8, wear=0, part=.6, grime=.3); drape = paint('drape', 0x8f8474, rough=.95, wear=0, part=.6, grime=.3); drape2 = paint('drape2', 0x6a5148, rough=.95, wear=0, part=.6, grime=.3)
box_ = paint('box_', 0xbdbbb0, rough=.55, wear=.3, under=0x7a5a42, grime=.9); black = paint('black', 0x121314, rough=.8, wear=0); timber = paint('timber', 0x8c7350, grain=1, rough=.9, wear=0, grime=.7); ply = paint('ply', 0xa58c66, grain=2, rough=.92, wear=0, grime=.6)
panel = paint('panel', 0x3a464d, rough=.18, metal=.5, wear=0, grime=.4)
G = 4.4  # height of the ground floor
def low(name, color, **k): return paint(name, color, **{'foot': .55, 'every': G, 'grime': .85, **k})
tiles_g, tiles_w, tiles_b = low('tiles_g', 0x2f4a40, rough=.25), low('tiles_w', 0xb9b6aa, rough=.3), low('tiles_b', 0x2b3036, rough=.25); render_ = low('render_', 0xb8ae9c, bump=.35, rough=.85); dark_r = low('dark_r', 0x4b4a47, bump=.3, rough=.8); wood_d = low('wood_d', 0x3d2a1f, grain=2, rough=.5, wear=.25, under=0x8a7560); red_d = low('red_d', 0x6b2620, rough=.5, wear=.45, under=0x8a7a68); green_d = low('green_d', 0x24382f, rough=.5, wear=.4, under=0x7a7060); shutter = low('shutter', 0x8f9290, rough=.45, metal=.6, wear=.5, under=0x6b4430); lbrick = low('lbrick', 0xc08a72, tile=tile('surf-brick.webp', 1.05), bump=.9, rough=.85); lframe = low('lframe', 0x2a2d2e, rough=.42, metal=.4, wear=.25); lalu = low('lalu', 0x9a9d9c, rough=.35, metal=.85, wear=.1); fascia = low('fascia', 0x4d4a46, rough=.7, wear=.2); pglass = low('pglass', 0x20282c, rough=.07, wear=0, grime=.3, part=1)


def pic(name, w, h, draw, back, **k): return paint(name, back, image=label(name, w, h, draw), wear=.1, grime=.45, **k)
def _open(d, w, h): d.rounded_rectangle((w * .03, h * .06, w * .97, h * .94), h * .2, fill='#14161a', outline='#c43a3a', width=int(h * .05)); words(d, w, h, 'OPEN', '#ff6a55', .56, .5)
def _hours(d, w, h):
    d.rectangle((0, 0, w, h), fill='#e2ddcf'); words(d, w, h, 'HOURS', '#8a2b22', .16, .13)
    for i in range(6): d.rectangle((w * .1, h * (.28 + i * .11), w * .5, h * (.31 + i * .11)), fill='#4a4640'); d.rectangle((w * .6, h * (.28 + i * .11), w * .9, h * (.31 + i * .11)), fill='#4a4640')
def _sale(d, w, h): d.rectangle((0, 0, w, h), fill='#a83228'); words(d, w, h, 'SALE', '#efe6d2', .42, .4); words(d, w, h, 'EVERYTHING MUST GO', '#efe6d2', .1, .78)
def _lease(d, w, h): d.rectangle((0, 0, w, h), fill='#d9d6cc'); words(d, w, h, 'FOR LEASE', '#b0372c', .26, .3); words(d, w, h, 'CALL SAL', '#2c2a28', .2, .66)
def _gig(d, w, h): d.rectangle((0, 0, w, h), fill='#26383d'); d.ellipse((w * .15, h * .1, w * .85, h * .58), fill='#c9853a'); words(d, w, h, 'LIVE', '#e8dfc8', .17, .7); words(d, w, h, 'FRI & SAT', '#c9853a', .1, .87)
def _tagA(d, w, h): d.text((w * .5, h * .46), 'KOZER', font=script(int(h * .74)), fill='#3a3f86', stroke_width=int(h * .05), stroke_fill='#c9c7bf', anchor='mm')
def _tagB(d, w, h): d.text((w * .5, h * .5), 'mora', font=script(int(h * .9)), fill='#17181a', anchor='mm')
def _tagC(d, w, h): d.text((w * .5, h * .46), 'BUGGY', font=script(int(h * .72)), fill='#a8452f', stroke_width=int(h * .06), stroke_fill='#1c1c1e', anchor='mm')
def _cash(d, w, h): d.rectangle((0, 0, w, h), fill='#c9a32e'); words(d, w, h, 'CASH', '#1c1a15', .4, .32); words(d, w, h, 'FOR GOLD', '#1c1a15', .26, .73)
def _wash(d, w, h): words(d, w, h, 'WASH  DRY  FOLD', '#d9e0e0', .6, .5)
def _cold(d, w, h): words(d, w, h, 'COLD BEER', '#d8c79a', .62, .5)
open_l = pic('open_l', 160, 72, _open, 0x14161a, part=.6); hours_l = pic('hours_l', 80, 112, _hours, 0xe2ddcf); sale_l = pic('sale_l', 200, 120, _sale, 0xa83228); lease_l = pic('lease_l', 200, 110, _lease, 0xd9d6cc); gig_l = pic('gig_l', 100, 144, _gig, 0x26383d); cash_l = pic('cash_l', 160, 110, _cash, 0xc9a32e)
tagA, tagB, tagC = (low(n, c, image=label(n, 360, 150, f), rough=.5, metal=m, wear=.4) for n, c, f, m in (('tagA', 0x8f9290, _tagA, .4), ('tagB', 0xb8ae9c, _tagB, 0), ('tagC', 0x8f9290, _tagC, .4))); wash_l, cold_l = (pic(n, 400, 60, f, 0x20282c, part=.8) for n, f in (('wash_l', _wash), ('cold_l', _cold)))


# ---------- windows ----------
def pane(T, x0, y0, x1, y1, z, R, dress=True):
    T.wall(glass, x0, y0, x1, y1, [], 0, z); w, h = x1 - x0, y1 - y0; k = R.random()
    if not dress: return
    if k < .28:
        n = int(h * R.uniform(.25, .95) / .05); [T.box(w, .036, .012, blind, (x0 + x1) / 2, y1 - (i + 1) * .05, z + .012, (.5, 0, 0), 0) for i in range(n)]
    elif k < .5:
        m = R.choice((drape, drape2)); c = w * R.uniform(.16, .4)
        for s in (0, 1): [T.turn([(.028, 0), (.028, h)], m, (x0 + (i + .5) * .045) if s == 0 else (x1 - (i + .5) * .045), y0, z + .004, 6, cap=False) for i in range(int(c / .045))]


def sash(T, x0, y0, x1, y1, z, m, R, cols=1, mid=True, b=.055, dress=True):
    pane(T, x0, y0, x1, y1, z - .03, R, dress); w = x1 - x0; h = y1 - y0
    for x in (x0 + b / 2, x1 - b / 2): T.box(b, h, .06, m, x, y0, z, bevel=.006)
    for y in (y0, y1 - b): T.box(w, b, .06, m, (x0 + x1) / 2, y, z, bevel=.006)
    if mid: T.box(w, b * .8, .07, m, (x0 + x1) / 2, (y0 + y1) / 2 - b * .4, z + .01, bevel=.006)
    for i in range(1, cols): T.box(b * .6, h, .05, m, x0 + w * i / cols, y0, z, bevel=.005)


def cooler(T, x, y, z): T.box(.62, .4, .36, box_, x, y, z + .06, bevel=.02); [T.box(.54, .012, .01, black, x, y + .05 + i * .042, z + .242, bevel=0) for i in range(8)]; T.box(.7, .03, .08, box_, x, y - .03, z - .08, bevel=0)
def pipe(T, x, y0, y1, m, r=.035): T.tube([(x, y0, .05), (x, y1, .05)], r, m, 8, False); [T.box(r * 3.2, .03, .06, m, x, y, .02, bevel=.004) for y in (y0 + .5, y1 - .6)]


def brick_(T, i, j, R):
    W, H = 2.7, 3.3; w, h, y = 1.24, 1.78, .8; T.wall(brick, 0, 0, W, H, [(W / 2 - w / 2, y, W / 2 + w / 2, y + h)], .16); x0, x1 = W / 2 - w / 2, W / 2 + w / 2; m = dframe if (i * 3 + j) % 5 == 0 else frame
    T.box(w + .3, .13, .24, band, W / 2, y - .13, -.02, bevel=.015); n = 9; [T.cut([(-.066, 0), (.066, 0), (.076, .24), (-.076, .24)], .1, brick, x0 + (k + .5) * w / n, y + h + .01, .0, (0, 0, -(k - (n - 1) / 2) * .035), .008) for k in range(n)]; sash(T, x0, y, x1, y + h, -.13, m, R, 2)
    if (i + j * 2) % 4 == 1: cooler(T, W / 2, y + .02, .02)
    if (i * 2 + j) % 7 == 3: T.box(w, .22, .22, iron, W / 2, y, .1, bevel=.01); [T.leaf((W / 2 - .5 + k * .1, y + .2, .1), R.random() * 6, R.uniform(.2, .9), .3, .03, leafy, .6) for k in range(11)]
    if j % 4 == 0: T.box(W, .12, .06, band, W / 2, 3.16, .01, bevel=.01, )
    if i == 2: pipe(T, .14, 0, H, iron, .04)
leafy = paint('leafy', 0x4a6630, wear=0, grime=0)


def deco(T, i, j, R):
    W, H = 4.6, 3.3; w, h, y = 3.36, 1.62, .92; T.wall(stucco, 0, 0, W, H, [(W / 2 - w / 2, y, W / 2 + w / 2, y + h)], .14); T.box(w + .5, .1, .62, band, W / 2, y + h + .1, .1, bevel=.02, seg=2); T.box(w + .2, .08, .2, band, W / 2, y - .08, .0, bevel=.015)
    for k in range(3): a = W / 2 - w / 2 + k * w / 3; sash(T, a, y, a + w / 3, y + h, -.11, alu if (i + j) % 3 else frame, R, 1, k != 1, .05)
    for k in range(3): T.box(W, .035, .05, band, W / 2, .2 + k * .11, .0, bevel=.008)
    if (i * 3 + j) % 5 == 2: cooler(T, W / 2 - w / 3, y + .02, .02)
    if i == 1: pipe(T, .1, 0, H, box_, .035)


def office(T, i, j, R):
    W, H = 4.4, 3.3; h, y = 1.9, .84; T.wall(concrete, 0, 0, W, H, [(0, y, W, y + h)], .3); T.box(W, .1, .16, concrete, W / 2, y - .08, .02, bevel=.012); T.box(W, .02, .02, black, W / 2, .28, .0, bevel=0)
    for k in range(3): a = k * W / 3; sash(T, a, y, a + W / 3, y + h, -.24, dframe, R, 1, False, .05)
    for x in (0, W): T.box(.34, H, .34, concrete, x, 0, .02, bevel=.03)


def glass_(T, i, j, R):
    W, H = 4.2, 3.3
    for k in range(3):
        a = k * W / 3; b = a + W / 3; T.box(W / 3, .82, .06, panel, (a + b) / 2, .02, -.06, bevel=.006); pane(T, a, .86, b, H, -.05, R, R.random() < .7); T.box(.07, H, .16, alu, a, 0, .0, bevel=.008); T.box(.07, H, .16, alu, b, 0, .0, bevel=.008)
    for y in (0, .84, 2.72): T.box(W, .055, .11, alu, W / 2, y, -.01, bevel=.006)


def stone(T, i, j, R):
    W, H = 3, 3.3; w, h, y = 1.2, 2.05, .62; x0, x1 = W / 2 - w / 2, W / 2 + w / 2; T.wall(black, 0, 0, W, H, [(x0, y, x1, y + h)], .1, -.04)
    for r in range(6):
        y0 = r * .55
        for k in range(-1, 4):
            a = k * 1.0 + (.5 if r % 2 else 0); b = a + 1.0; parts = [(max(0, a), min(W, b))]
            if y0 < y + h - .01 and y0 + .55 > y + .01: parts = [(p, q) for p, q in ((max(0, a), min(b, x0)), (max(a, x1), min(W, b)))]
            for p, q in parts:
                if q - p > .06: T.box(q - p - .014, .536, .3, ashlar, (p + q) / 2, y0 + .007, -.15 + R.uniform(-.006, .006), bevel=.014)
    T.box(w + .5, .16, .36, ashlar, W / 2, y + h + .02, -.04, bevel=.03, seg=2); T.box(.24, .34, .4, ashlar, W / 2, y + h - .06, -.04, bevel=.03); T.box(w + .4, .12, .34, ashlar, W / 2, y - .12, -.04, bevel=.025); [T.box(.13, h, .26, ashlar, x, y, -.06, bevel=.02) for x in (x0 - .02, x1 + .02)]; sash(T, x0 + .05, y, x1 - .05, y + h, -.16, dframe if i % 3 else frame, R, 2)
    if (i + j) % 2: [T.tube([(x0 + .06 + k * (w - .12) / 10, y + .02, .12), (x0 + .06 + k * (w - .12) / 10, y + .5, .12)], .009, iron, 5) for k in range(11)]; [T.box(w, .022, .022, iron, W / 2, y + q, .12, bevel=0) for q in (.04, .5)]


def metal(T, i, j, R):
    W, H = 5, 3.3; bm = bmesh.new(); n = 80; q = [(-.0 + k / n * W, .026 * math.sin(k / n * W / .25 * TAU)) for k in range(n + 1)]; A = [bm.verts.new((x, 0, z)) for x, z in q]; B_ = [bm.verts.new((x, H, z)) for x, z in q]; [bm.faces.new((A[k], A[k + 1], B_[k + 1], B_[k])) for k in range(n)]; T.put(bm, sheetm); T.box(W, .05, .07, sheetm, W / 2, 0, .02, bevel=.01)
    if (i + j) % 4 == 2: T.box(1.3, 1.1, .1, box_, W / 2, 1.2, .04, bevel=.015); [T.box(1.18, .02, .1, box_, W / 2, 1.3 + k * .095, .08, (.6, 0, 0), 0) for k in range(10)]
    else:
        T.box(3.2, 1.05, .08, dframe, W / 2, 1.6, .02, bevel=.01)
        for k in range(4): a = W / 2 - 1.52 + k * .77; sash(T, a, 1.68, a + .72, 2.57, .07, dframe, R, 2, True, .035, k == 1)
    [T.turn([(.014, 0), (.012, .012)], alu, .25 + k * .5, 3.2, .03, 6, (math.pi / 2, 0, 0)) for k in range(10)]


# ---------- sixteen shop fronts ----------
def door(T, x, m, R, w=1.0, h=2.3, glassy=True, z=-.16):
    T.box(w + .12, .04, .5, dark_r, x, 0, z + .16, bevel=.01)
    if glassy: sash(T, x - w / 2, .04, x + w / 2, h, z, m, R, 1, False, .1, False); T.box(w - .2, .26, .05, m, x, .04, z, bevel=.006)
    else: T.box(w, h - .04, .06, m, x, .04, z, bevel=.01); [T.box(w * .74, .78, .02, m, x, y, z + .035, bevel=.012) for y in (.22, 1.2)]
    T.tube([(x + w * .36, .95, z + .04), (x + w * .36, .95, z + .1), (x + w * .36, 1.35, z + .1), (x + w * .36, 1.35, z + .04)], .014, lalu, 6)


def rolled(T, x0, x1, y0, y1, z=-.1, tag=None):
    n = int((y1 - y0) / .1); bm = bmesh.new(); P = []
    for k in range(n * 4 + 1): P.append((y0 + (y1 - y0) * k / (n * 4), .018 * abs(math.sin(k / 4 * math.pi))))
    for (a, za), (b, zb) in zip(P, P[1:]): bm.faces.new([bm.verts.new(p) for p in ((x0, a, z + za), (x1, a, z + za), (x1, b, z + zb), (x0, b, z + zb))])
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0005); T.put(bm, shutter); T.box(x1 - x0, .09, .07, lframe, (x0 + x1) / 2, y0 - .02, z + .01, bevel=.01); [T.box(.09, y1 - y0, .1, lframe, x, y0, z + .02, bevel=.01) for x in (x0, x1)]
    if tag: T.card(min(2.6, (x1 - x0) * .86), 1.0, tag, (x0 + x1) / 2 + .05, y0 + (y1 - y0) * .42, z + .021)


def front(T, skin, holes, top=3.05): T.wall(skin, 0, 0, G, G, holes, .2); T.box(G, .16, .12, fascia, G / 2, top + .02, .02, bevel=.015); T.box(G, .1, .08, fascia, G / 2, 4.28, .02, bevel=.01); T.box(.2, G, .1, skin, 0, 0, .0, bevel=.012); T.box(.2, G, .1, skin, G, 0, .0, bevel=.012)
def show(T, x0, x1, y0, y1, m, R, n): [sash(T, x0 + (x1 - x0) * k / n, y0, x0 + (x1 - x0) * (k + 1) / n, y1, -.16, m, R, 1, False, .06, False) for k in range(n)]; T.box(x1 - x0 + .06, .06, .2, m, (x0 + x1) / 2, y0 - .05, -.06, bevel=.008)
def vents(T, x, y, w=.7): T.box(w, .42, .05, lalu, x, y, .02, bevel=.008); [T.box(w - .08, .014, .03, lframe, x, y + .05 + k * .045, .05, (.6, 0, 0), 0) for k in range(8)]
def camera(T, x, y): T.box(.07, .07, .1, lalu, x, y, .05, bevel=.01); T.tube([(x, y + .02, .1), (x + .02, y - .03, .22), (x + .06, y - .07, .36)], .032, lalu, 8)


def shop(T, i, j, R):
    k = j * 4 + i; A = lalu if k % 3 else lframe; V = 3.0
    if k == 0: front(T, tiles_g, [(.35, .6, 2.85, V), (3.05, 0, 4.05, V)]); show(T, .35, 2.85, .6, V, A, R, 2); door(T, 3.55, A, R); sash(T, 3.05, 2.32, 4.05, V, -.16, A, R, 1, False, .06, False); T.card(.62, .28, open_l, .85, 2.62, -.1); T.card(.24, .34, hours_l, 3.32, 1.5, -.09)
    elif k == 1: front(T, render_, [(.4, 0, 4.0, V)]); rolled(T, .4, 4.0, .05, V - .28, tag=tagA); T.box(3.7, .32, .34, shutter, 2.2, V - .3, -.02, bevel=.03); T.card(1.2, .5, tagB, 3.4, 3.6, .003)
    elif k == 2: front(T, dark_r, [(.3, .45, 1.45, V), (1.65, 0, 2.75, V), (2.95, .45, 4.1, V)]); show(T, .3, 1.45, .45, V, A, R, 1); show(T, 2.95, 4.1, .45, V, A, R, 1); door(T, 2.2, A, R, 1.1); sash(T, 1.65, 2.32, 2.75, V, -.16, A, R, 1, False, .06, False); T.card(.8, .5, sale_l, .88, 1.5, -.1); camera(T, 2.9, 3.4)
    elif k == 3: front(T, tiles_w, [(.3, .3, 4.1, V)]); show(T, .3, 4.1, .3, V, A, R, 4); T.card(2.9, .42, wash_l, 2.2, 2.5, -.095); vents(T, 3.7, 3.5)
    elif k == 4: front(T, red_d, [(.35, 0, 1.35, V), (1.6, .75, 4.05, V)]); door(T, .85, A, R); sash(T, .35, 2.32, 1.35, V, -.16, A, R, 1, False, .06, False); show(T, 1.6, 4.05, .75, V, A, R, 3); [T.box(.72, .44, .02, red_d, 2.0 + q * .82, .16, .005, bevel=.012) for q in range(3)]; T.card(.42, .6, gig_l, 3.7, 1.5, -.1); T.card(.62, .28, open_l, 2.05, 2.6, -.1)
    elif k == 5: front(T, lbrick, [(.5, .95, 2.5, 2.75), (2.95, 0, 3.95, 2.5)]); show(T, .5, 2.5, .95, 2.75, lframe, R, 2); door(T, 3.45, green_d, R, glassy=False); T.box(.9, .1, .3, fascia, 3.45, 2.6, .08, bevel=.02); [T.tube([(.56 + q * .19, .98, .0), (.56 + q * .19, 2.72, .0)], .01, lframe, 5) for q in range(11)]; [T.box(2.0, .03, .02, lframe, 1.5, y, .0, bevel=0) for y in (1.05, 1.85, 2.65)]; pipe(T, 2.72, 0, G, lalu, .03); T.box(.34, .5, .16, lalu, 2.72, 1.2, .06, bevel=.015)
    elif k == 6: front(T, tiles_b, [(.3, .5, 3.0, V), (3.2, 0, 4.1, V)]); show(T, .3, 3.0, .5, V, A, R, 1); door(T, 3.65, A, R, .9); sash(T, 3.2, 2.32, 4.1, V, -.16, A, R, 1, False, .06, False); T.card(1.9, .3, cold_l, 1.65, 2.7, -.095); T.card(.62, .28, open_l, 2.55, .9, -.1)
    elif k == 7: front(T, dark_r, [(.35, .4, 2.6, V), (2.85, 0, 4.0, V)]); show(T, .35, 2.6, .4, V, A, R, 2); rolled(T, .3, 2.65, 1.75, V, -.05); rolled(T, 2.85, 4.0, .05, V, -.08, tagC); T.box(2.4, .26, .26, shutter, 1.47, V - .16, .0, bevel=.03)
    elif k == 8: front(T, wood_d, [(.45, 1.05, 2.05, 2.7), (2.35, 0, 3.35, 2.6)]); show(T, .45, 2.05, 1.05, 2.7, lframe, R, 2); door(T, 2.85, wood_d, R, glassy=False); [T.box(.62, .6, .025, wood_d, .87 + q * .78, .24, .01, bevel=.015) for q in range(2)]; T.box(.7, 2.2, .03, wood_d, 3.9, .3, .01, bevel=.015); T.card(.5, .23, open_l, 1.25, 2.4, -.1); T.card(.42, .6, gig_l, 3.9, 1.6, .03)
    elif k == 9: front(T, render_, [(.4, .5, 2.9, 2.9), (3.1, 0, 4.0, 2.5)]); [T.box(.61, 2.42, .03, ply, .72 + q * .625, .49, -.03 + .008 * (q % 2), (0, 0, .004 * (q - 1)), .004) for q in range(4)]; T.box(2.6, .12, .03, timber, 1.65, 1.6, .02, (0, 0, .03), .006); T.card(.9, .5, lease_l, 1.6, 2.35, .006); door(T, 3.55, dark_r, R, .9, 2.46, False); T.card(1.5, .62, tagB, 1.5, 1.05, .006)
    elif k == 10: front(T, green_d, [(.35, .65, 1.75, V), (1.95, 0, 2.95, V), (3.15, .65, 4.1, V)]); show(T, .35, 1.75, .65, V, green_d, R, 1); show(T, 3.15, 4.1, .65, V, green_d, R, 1); door(T, 2.45, green_d, R); sash(T, 1.95, 2.32, 2.95, V, -.16, green_d, R, 1, False, .06, False); T.card(.24, .34, hours_l, 2.25, 1.5, -.08); [T.box(w, .4, .02, green_d, x, .14, .005, bevel=.012) for x, w in ((1.05, 1.2), (3.62, .8))]
    elif k == 11: front(T, tiles_w, [(.35, .55, 3.0, V), (3.2, 0, 4.05, V)]); show(T, .35, 3.0, .55, V, lframe, R, 2); door(T, 3.62, lframe, R, .85); sash(T, 3.2, 2.32, 4.05, V, -.16, lframe, R, 1, False, .06, False); T.card(.9, .62, cash_l, 1.0, 1.4, -.1); [T.tube([(.45 + q * .2, .6, -.02), (.45 + q * .2, V - .05, -.02)], .011, lframe, 5) for q in range(13)]; [T.box(2.65, .03, .02, lframe, 1.68, y, -.02, bevel=0) for y in (.75, 1.8, 2.85)]; camera(T, 3.1, 3.4)
    elif k == 12: front(T, lbrick, [(.4, .5, 4.0, V)]); show(T, .4, 4.0, .5, V, lframe, R, 3); T.card(.8, .5, sale_l, 3.3, 1.4, -.1); vents(T, .8, 3.5)
    elif k == 13: front(T, dark_r, [(.4, 0, 4.0, V)]); rolled(T, .4, 4.0, .05, V - .25, tag=tagC); T.box(3.7, .3, .32, shutter, 2.2, V - .27, -.02, bevel=.03); T.box(.3, .42, .14, lalu, 4.2, 1.3, .06, bevel=.012)
    elif k == 14: front(T, render_, [(.4, 0, 1.4, V), (1.7, .5, 4.0, V)]); door(T, .9, A, R); sash(T, .4, 2.32, 1.4, V, -.16, A, R, 1, False, .06, False); show(T, 1.7, 4.0, .5, V, A, R, 2); T.card(.62, .28, open_l, 3.5, 2.6, -.1); T.card(.3, .42, gig_l, 2.0, 1.3, -.1); pipe(T, 1.55, 0, G, box_, .03)
    else: front(T, tiles_g, [(.35, .35, 4.05, V)]); show(T, .35, 2.0, .35, V, A, R, 2); show(T, 3.0, 4.05, .35, V, A, R, 1); door(T, 2.5, A, R); sash(T, 2.0, 2.32, 3.0, V, -.16, A, R, 1, False, .06, False); camera(T, 4.1, 3.4)


KINDS = dict(brick=(brick_, 2.7, 3.3), deco=(deco, 4.6, 3.3), office=(office, 4.4, 3.3), glass=(glass_, 4.2, 3.3), stone=(stone, 3, 3.3), metal=(metal, 5, 3.3), shop=(shop, G, G))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); scene.collection.objects.link(cam); scene.camera = cam; cam.data.type = 'ORTHO'; cam.rotation_euler = (math.pi / 2, 0, 0); scene.cycles.samples = 12; scene.cycles.use_denoising = False; scene.render.filter_size = 1.1; scene.view_settings.view_transform = 'Raw'; scene.render.image_settings.color_depth = '16'; scene.render.film_transparent = False
for kind in WANT or KINDS:
    make, W, H = KINDS[kind]; T = Thing(kind)
    for i in range(-1, 6):
        for j in range(-1, 6): T.o = (i * W, j * H, 0); make(T, i % 4, j % 4, random.Random((i % 4) * 7 + (j % 4) * 31 + len(kind)))
    me = bpy.data.meshes.new(kind); T.bm.normal_update(); T.bm.to_mesh(me); T.bm.free(); me.transform(FLIP); [me.materials.append(m) for m in T.mats]; me.set_sharp_from_angle(angle=.7); o = bpy.data.objects.new(kind, me); scene.collection.objects.link(o)
    n, cell = 1024, 256; scene.render.resolution_x = scene.render.resolution_y = 5 * cell; scene.render.pixel_aspect_x = max(1, W / H); scene.render.pixel_aspect_y = max(1, H / W); cam.data.ortho_scale = 5 * max(W, H); cam.location = (2.5 * W, -20, 2.5 * H); P = {}
    for what in ('col', 'relief', 'mask'):
        for M in MATS.values(): M['tree'].links.new(M[what], M['em'].inputs[0])
        f = os.path.join(OUT, '_w.png'); scene.render.filepath = f; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f, check_existing=False); im.colorspace_settings.name = 'Non-Color'; a = np.asarray(im.pixels[:], np.float32).reshape(5 * cell, 5 * cell, -1)[..., :3]; os.remove(f)
        # the fifth window repeats the first: fade one into the other so that the picture goes on without a seam
        for ax in (0, 1): a = np.moveaxis(a, ax, 0); q = np.clip(np.arange(cell) / (cell * .5), 0, 1); q = (q * q * (3 - 2 * q))[:, None, None]; b = a[:n].copy(); b[:cell] = b[:cell] * q + a[n:n + cell] * (1 - q); a = np.moveaxis(b, 0, ax)
        P[what] = np.clip(a[::-1], 0, 1)
    c = P['col']; c = np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); r = P['relief'] * 2 - 1; r /= np.maximum(np.linalg.norm(r, axis=2, keepdims=True), 1e-4); to = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    to(c).save(os.path.join(OUT, f'wall-{kind}.webp'), quality=80, method=6); to(r * .5 + .5).save(os.path.join(OUT, f'wall-{kind}n.webp'), quality=78, method=6); to(P['mask']).resize((512, 512), Image.BOX).save(os.path.join(OUT, f'wall-{kind}m.webp'), quality=82, method=6); bpy.data.objects.remove(o); print(kind, [os.path.getsize(os.path.join(OUT, f'wall-{kind}{x}.webp')) for x in ('', 'n', 'm')], flush=True)
