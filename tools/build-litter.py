"""Makes the picture of everything that lies flat on the street: covers and drains, stains, skid marks, leaves and trash.
   python3 tools/build-litter.py <folder>      needs `pip install bpy`
Writes surf-litter.webp, sixteen squares: color in the upper half, how solid it is in the lower half."""
import os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blend import *

OUT = sys.argv[1]; C = 256; R = random.Random(12); N = np.random.default_rng(3)
def low(n, c, **k): return material(n, c, **{'wear': .3, 'foot': -1, 'grime': .6, **k})


iron = low('iron', 0x4a4643, rough=.6, metal=.5, wear=.6, under=0x6d4a34, grime=.9); hole = low('hole', 0x0b0b0c, wear=0, grime=0); paper = low('paper', 0xcfc9ba, wear=0); kraft = low('kraft', 0x9a7850, wear=.1); red = low('red', 0x9c2f26, wear=.2, under=0xc9c4b8); teal = low('teal', 0x2f5f66, wear=.2, under=0xc9c4b8); tin = low('tin', 0x9b9e9e, metal=.8, rough=.35); butt = low('butt', 0xc08a4a, wear=0); dry = [low('dry%d' % i, c, wear=0, grime=.2) for i, c in enumerate((0x7a5a34, 0x8f7443, 0x5f4a2c, 0x6d6a38))]; cement = low('cement', 0x8d877c, wear=.2)
def _page(d, w, h):
    d.rectangle((0, 0, w, h), fill='#c9c4b5'); d.rectangle((w * .05, h * .05, w * .95, h * .16), fill='#2c2a27')
    for c in range(4):
        for i in range(22): d.rectangle((w * (.06 + c * .23), h * (.22 + i * .034), w * (.06 + c * .23 + .19 - .05 * (i % 5 == 4)), h * (.232 + i * .034)), fill='#7d7a71')
    d.rectangle((w * .29, h * .22, w * .71, h * .5), fill='#75726a')
page = low('page', 0xc9c4b5, wear=0, image=label('page', 220, 280, _page))


def rag(T, m, w, h, x, z, a, lift=.03, uv=False):
    """a crumpled sheet"""
    bm = bmesh.new(); L = bm.loops.layers.uv.new('img'); n = 9; q = [R.random() * 9 for _ in range(4)]; V = [[bm.verts.new(((i / n - .5) * w, .004 + lift * abs(math.sin(i * 1.1 + q[0]) * math.cos(j * .9 + q[1]) + .5 * math.sin(i * 2.3 + j * 1.7 + q[2])), (j / n - .5) * h)) for j in range(n + 1)] for i in range(n + 1)]
    for i in range(n):
        for j in range(n):
            f = bm.faces.new((V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]))
            for l, (u, v) in zip(f.loops, ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))): l[L].uv = (u / n, 1 - v / n)
    T.put(bm, m, (x, 0, z), (0, a, 0))
def cup(T, x, z, a, m): T.turn([(.03, -.055), (.042, .055), (.044, .058), (.038, .058), (.028, -.045)], m, x, .042, z, 14, (math.pi / 2, a, 0), cap=False); T.turn([(.0295, -.0555), (0, -.0555)], paper, x, .042, z, 14, (math.pi / 2, a, 0), cap=False)
def can(T, x, z, a, m): T.turn([(.026, -.06), (.033, -.052), (.033, .052), (.026, .06), (0, .057)], m, x, .033, z, 14, (math.pi / 2, a, 0), cap=False); T.turn([(.026, -.06), (0, -.057)], tin, x, .033, z, 14, (math.pi / 2, a, 0), cap=False)


def manhole(T):
    T.turn([(.47, 0), (.47, .012), (.4, .014), (.395, .002)], iron, seg=40, cap=False); T.turn([(.39, .008), (0, .008)], iron, seg=40, cap=False)
    for i in range(-7, 8):
        for j in range(-7, 8):
            x, z = i * .048, j * .048
            if math.hypot(x, z) < .34: T.box(.03 if (i + j) % 2 else .01, .008, .01 if (i + j) % 2 else .03, iron, x, .008, z, bevel=.002)
    [T.turn([(.022, .017), (0, .017)], hole, s * .27, 0, 0, 10, cap=False) for s in (-1, 1)]
def drain(T): T.box(1.0, .02, .5, iron, 0, 0, 0, bevel=.004); T.box(.92, .004, .42, hole, 0, .018, 0, bevel=0); [T.box(.03, .012, .42, iron, -.44 + i * .063, .02, 0, bevel=.003) for i in range(15)]; [T.box(.92, .012, .025, iron, 0, .019, z, bevel=.003) for z in (-.13, 0, .13)]; [T.leaf((R.uniform(-.4, .4), .035, R.uniform(-.2, .2)), R.random() * 6, 1.5, .09, .02, R.choice(dry), .1) for _ in range(14)]
def trashA(T): cup(T, -.3, .2, .6, red); can(T, .35, -.3, 2, teal); rag(T, paper, .16, .1, .1, .38, .4); rag(T, paper, .1, .22, -.42, -.36, 1.2, .015); rag(T, kraft, .24, .3, .28, .22, 2.2, .06); [T.tube([(x, .006, z), (x + math.cos(a) * .035, .006, z + math.sin(a) * .035)], .0045, butt, 5) for x, z, a in ((R.uniform(-.7, .7), R.uniform(-.7, .7), R.random() * 6) for _ in range(12))]; can(T, -.05, -.12, .3, tin)
def trashB(T): rag(T, page, .4, .52, -.15, -.12, .5, .035); rag(T, page, .36, .5, .34, .3, 1.9, .06); T.box(.24, .06, .24, paper, -.5, 0, .48, (0, .4, 0), .02); T.box(.24, .012, .24, paper, -.42, .03, .3, (.5, .4, 0), .004); cup(T, .42, -.42, 1.8, paper); [T.tube([(-.4 + i * .02, .055, .4), (-.33 + i * .02, .06, .55)], .004, red, 4) for i in range(2)]
def leavesA(T): [T.leaf((q * math.cos(a), .005 + R.random() * .012, q * math.sin(a)), R.random() * 6.3, 1.45 + R.uniform(-.1, .12), R.uniform(.07, .14), R.uniform(.018, .034), R.choice(dry), R.uniform(-.2, .3)) for q, a in ((abs(R.gauss(0, .42)), R.random() * 6.3) for _ in range(150))]
def frond(T):
    P = [(-.85 + i * .17, .03 + .02 * math.sin(i), .05 * math.sin(i * .5)) for i in range(11)]; T.tube(P, [.028 - i * .0022 for i in range(11)], dry[1], 6)
    for i in range(46):
        x = -.6 + i * .031; L = .5 * math.sin(math.pi * min(1, .15 + i / 50)) ** .7
        for s in (-1, 1): T.leaf((x, .02, .05 * math.sin((x + .85) / .17 * .5)), math.pi / 2 - s * (1.0 - i * .009) + R.uniform(-.14, .14), 1.42 + R.uniform(-.1, .12), L * R.uniform(.7, 1.1), .012, R.choice(dry[:3]), .15)
def marks(T): T.turn([(.13, .01), (0, .01)], iron, .0, 0, -.2, 24, cap=False); T.box(.05, .008, .05, hole, 0, .008, -.2, bevel=0); [T.box(w, .003, h, spray, x, 0, z, (0, a, 0), 0) for x, z, w, h, a in ((.0, .22, .035, .5, 0), (-.07, .02, .035, .18, -.7), (.07, .02, .035, .18, .7), (.3, .3, .2, .035, 0), (.3, .42, .2, .035, 0), (.22, .36, .035, .15, 0))]
spray = low('spray', 0x3a7aa8, wear=.9, under=0x3a3a3a, grime=.4)
def cardb(T): T.box(.9, .008, .62, kraft, 0, 0, 0, (0, .3, 0), .002); T.box(.5, .012, .36, kraft, .2, .008, .25, (0, -.5, .03), .002); rag(T, kraft, .3, .3, -.4, -.35, .2, .08)
def shards(T):
    for _ in range(120): q = abs(R.gauss(0, .3)); a = R.random() * 6.3; bm = bmesh.new(); r = R.uniform(.004, .02); bm.faces.new([bm.verts.new((math.cos(b) * r * R.uniform(.5, 1.3), .004 + R.random() * .006, -math.sin(b) * r)) for b in (0, 2.1 + R.random(), 4.2)]); T.put(bm, bottle, (q * math.cos(a), 0, q * math.sin(a)), smooth=False)
    T.turn([(.03, -.03), (.033, .06), (.02, .1), (.012, .13), (.012, .18), (.015, .185)], bottle, -.12, .033, .1, 12, (math.pi / 2, 1.1, 0), cap=False)
bottle = low('bottle', 0x37502e, rough=.1, wear=0, grime=.2)


# ---------- stains and marks, drawn with noise ----------
def blur(a, r): f = np.fft.rfft2(a); y = np.fft.fftfreq(C)[:, None]; x = np.fft.rfftfreq(C)[None]; return np.fft.irfft2(f * np.exp(-2 * (np.pi * r) ** 2 * (x * x + y * y)), a.shape)
def noise(r): a = blur(N.standard_normal((C, C)), r); return a / a.std()
def st(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
Y, X = np.mgrid[-1:1:C * 1j, -1:1:C * 1j]; D = np.hypot(X, Y)
def flat(rgb, a): return np.dstack([np.broadcast_to(np.array(rgb, float) / 255, (C, C, 3)), np.clip(a, 0, 1)])
def oil(): f = D + noise(16) * .09 + noise(5) * .03; a = st(f, .62, .2) * .62 + st(f, .3, .08) * .25; return flat((18, 17, 17), a * (.8 + .2 * st(noise(2), -1, 1)))
def drips():
    a = np.zeros((C, C))
    for _ in range(46): x, y, r = N.normal(0, .12), N.uniform(-.85, .85), abs(N.normal(.02, .035)) + .008; a = np.maximum(a, st(np.hypot(X - x, (Y - y) * .85) + noise(4) * .006, r * 1.25, r * .7) * N.uniform(.35, .75))
    return flat((20, 19, 18), a)
def skid():
    a = np.zeros((C, C))
    for o in (-.52, .52): c = o + .1 * (Y + .3) ** 2; b = st(np.abs(X - c), .13, .1); a += b * (.55 + .3 * st(np.abs(np.sin((X - c) * 52)), .2, .7)) * st(Y, -.97, -.3) * st(Y, .97, .8)
    return flat((16, 16, 17), a * (.62 + .22 * st(noise(3), -.8, .8)))
def stain(): f = D + noise(22) * .13; a = st(f, .8, .35) * .3 + st(np.abs(f - .62), .07, 0) * .2; return flat((52, 45, 36), a * (.7 + .3 * st(noise(3), -1, 1)))
def gum():
    a = np.zeros((C, C)); c = np.zeros((C, C, 3)) + .13
    for _ in range(34): x, y = N.uniform(-.93, .93, 2); r = N.uniform(.014, .036); q = st(np.hypot(X - x, Y - y) + noise(5) * .004, r, r * .7); a = np.maximum(a, q * .75); c = np.where(q[..., None] > .1, N.uniform(.09, .34), c)
    return np.dstack([c, a])
def sand(): f = np.hypot(X * .9, Y * 1.1) + noise(26) * .16; a = st(f, .95, .15) * (.35 + .65 * st(noise(2.2) + noise(9) * .8, -.5, 1.6)); return flat((186, 164, 126), a * .85)
def weeds():
    a = np.zeros((C, C)); y = np.cumsum(N.normal(0, .02, C)) * .8; y -= y.mean(); a = st(np.abs(Y - y[None] - .1 * np.sin(X * 3)), .02, .004) * .85
    for s in (.35, -.4): z = np.cumsum(N.normal(0, .03, C)); a = np.maximum(a, st(np.abs(X - s - z[:, None] * .6), .015, .003) * st(np.sign(s) * Y, 0, .1) * .7)
    return flat((22, 20, 18), a)


ART = [manhole, drain, oil, drips, trashA, trashB, leavesA, frond, skid, stain, gum, marks, weeds, cardb, sand, shards]; WIDE = {'manhole': 1.0, 'drain': 1.1, 'trashA': 1.6, 'trashB': 1.6, 'leavesA': 2.0, 'frond': 2.0, 'marks': 1.2, 'cardb': 1.4, 'shards': 1.5}
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); scene.collection.objects.link(cam); scene.camera = cam; cam.data.type = 'ORTHO'; cam.location = (0, 0, 9); scene.cycles.samples = 24; scene.cycles.use_denoising = False; scene.render.film_transparent = True; scene.view_settings.view_transform = 'Standard'; scene.render.image_settings.color_mode = 'RGBA'; scene.render.resolution_x = scene.render.resolution_y = C * 2
[M['tree'].links.new(M['col'], M['em'].inputs[0]) for M in MATS.values()]; sheet_ = np.zeros((C * 4, C * 4, 4))
for k, f in enumerate(ART):
    if f.__name__ in WIDE:
        T = Thing(f.__name__); f(T); me = bpy.data.meshes.new('x'); T.bm.normal_update(); T.bm.to_mesh(me); T.bm.free(); me.transform(FLIP); [me.materials.append(m) for m in T.mats]; me.set_sharp_from_angle(angle=.7); o = bpy.data.objects.new('x', me); scene.collection.objects.link(o); cam.data.ortho_scale = WIDE[f.__name__]; p = os.path.join(OUT, '_l.png'); scene.render.filepath = p; bpy.ops.render.render(write_still=True); a = np.asarray(Image.open(p).convert('RGBA').resize((C, C), Image.LANCZOS), float) / 255; os.remove(p); bpy.data.objects.remove(o)
        m = a[..., 3]; dark = np.clip(blur(np.pad(m, 0), 3) * .5 + np.roll(blur(m, 2), (3, 3), (0, 1)) * .3, 0, .6) * (1 - m); q = m + dark; a = np.dstack([a[..., :3] * (m / np.maximum(q, 1e-3))[..., None] + .04 * (dark / np.maximum(q, 1e-3))[..., None], q])
    else: a = f()
    edge = st(np.minimum(1 - np.abs(X), 1 - np.abs(Y)), .012, .04); a[..., 3] *= edge; r, c = divmod(k, 4); fill = (a[..., :3] * a[..., 3:]).sum((0, 1)) / max(a[..., 3].sum(), 1e-3); a[..., :3] = np.where(a[..., 3:] > .02, a[..., :3], fill); sheet_[r * C:(r + 1) * C, c * C:(c + 1) * C] = a
Image.fromarray((np.clip(np.concatenate([sheet_[..., :3], np.repeat(sheet_[..., 3:], 3, 2)]), 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, 'surf-litter.webp'), quality=82, method=6); print('done')
