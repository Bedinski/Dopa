"""Bakes the ground, dirt and wall textures from CC0 scans (Poly Haven, ambientCG) into assets/surf-*.webp.
   python3 -I tools/build-surf.py <folder with PolyHaven/ and ambientCG/> assets [preview folder] [ez-tree's assets folder] [bark_brown_02 picture]
The two leaf sprays come from ez-tree (MIT); without the last two arguments leaves and bark are left as they are.
Colour maps are sRGB. Detail maps are packed: red and green the slope of the surface, blue how bright it is there.
The dirt map: red stains, green cracks, blue fine grain."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
PREV = sys.argv[3] if len(sys.argv) > 3 else None
rng = np.random.default_rng(7)


def scan(path, size=None, mode='RGB'):
    im = Image.open(os.path.join(SRC, path)).convert(mode)
    if size: im = im.resize((size, size), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


def blur(a, r):
    """a wide blur that wraps around the edges, so the result still tiles"""
    f = np.fft.rfft2(a); n, m = a.shape; y = np.fft.fftfreq(n)[:, None]; x = np.fft.rfftfreq(m)[None]
    return np.fft.irfft2(f * np.exp(-2 * (np.pi * r) ** 2 * (x * x + y * y)), a.shape).astype(np.float32)


def noise(n, r, s=0):
    a = blur(np.random.default_rng(s).standard_normal((n, n)).astype(np.float32), r); return (a - a.mean()) / a.std()


def luma(a): return a @ np.array([.299, .587, .114], np.float32)
def flat(l, r): return l - blur(l, r)
def unit(a, k=3.0): return a / (a.std() * k + 1e-6)
def step(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)


def slope(h, k):
    dx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; l = np.sqrt(dx * dx + dy * dy + 1); return dx / l, dy / l


def save(name, a, q):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); p = os.path.join(OUT, f'surf-{name}.webp'); im.save(p, 'WEBP', quality=q, method=6); print(name, im.size, os.path.getsize(p) // 1024, 'KB')
    if PREV: im.save(os.path.join(PREV, f'surf-{name}.png'))


def pack(h, l, k): dx, dy = slope(h, k); return np.stack([dx * .5 + .5, dy * .5 + .5, l], -1)


def wrapdraw(n, fn, ss=2):
    """draw something nine times so that it runs over the edges and comes back in on the other side"""
    im = Image.new('L', (n * ss, n * ss), 0); d = ImageDraw.Draw(im)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1): fn(d, ox * n * ss, oy * n * ss, ss)
    return np.asarray(im.resize((n, n), Image.LANCZOS), np.float32) / 255


def stones(n, seed):
    """pebbles in concrete, stitched from the insides of paving stones so that no joint shows"""
    a = unit(flat(luma(scan('PolyHaven/concrete_pavement_02/concrete_pavement_02_diff_1k.jpg')), 5)); g = np.random.default_rng(seed); s, b = 128, 16; o = np.zeros((n, n), np.float32); W = np.zeros((n, n), np.float32); t = np.clip((np.minimum(np.arange(s), s - 1 - np.arange(s)) + 1) / b, 0, 1); w = np.outer(t, t).astype(np.float32); p = 1024 / 6
    for y in range(0, n, s - b):
        for x in range(0, n, s - b):
            i, j = g.integers(0, 6, 2); v, u = int(i * p + 14 + g.integers(0, 24)) % 1024, int(j * p + 14 + g.integers(0, 24)) % 1024; yy, xx = (np.arange(s) + y) % n, (np.arange(s) + x) % n; q = np.take(np.take(a, (np.arange(s) + v) % 1024, 0), (np.arange(s) + u) % 1024, 1); o[np.ix_(yy, xx)] += np.rot90(q, g.integers(0, 4)) * w; W[np.ix_(yy, xx)] += w
    return o / np.maximum(W, 1e-3)


def road(n=512):
    """2.4 metres of asphalt: stones, binder, and hollows where the stones came out"""
    l = unit(flat(luma(scan('PolyHaven/clean_asphalt/clean_asphalt_diff_1k.jpg'))[:n, :n], 14))
    w = np.minimum(np.minimum.outer(np.arange(n), np.arange(n)), np.minimum.outer(np.arange(n)[::-1], np.arange(n)[::-1])) / 40.; w = np.clip(w, 0, 1); mix = lambda a: a * w + np.roll(a, (n // 2, n // 2), (0, 1)) * (1 - w)
    l, s = mix(l), stones(n, 5); g = noise(n, .8, 3); pits = step(noise(n, 1.6, 4), 1.7, 2.4); h = s * .8 + l * .5 + g * .12 - pits * 1.3; v = .5 + l * .16 + s * .24 + g * .03 - pits * .22 + noise(n, 30, 5) * .02
    save('road', pack(h, v, 1.1), 84)


def pave(n=1024, k=4):
    """six metres of poured sidewalk: sixteen slabs, each a little different"""
    A = scan('PolyHaven/plaster_grey_04/plaster_grey_04_diff_1k.jpg'); B = np.tile(scan('ambientCG/Concrete034/Concrete034_1K-JPG_Color.jpg', 1024), (2, 2, 1)); la, lb = unit(flat(luma(A), 60)), unit(flat(luma(B), 60))
    m = n // k; L = np.zeros((n, n), np.float32); T = np.zeros((n, n), np.float32); warm = np.zeros((n, n), np.float32); yy, xx = np.mgrid[0:m, 0:m].astype(np.float32); e = np.minimum(np.minimum(xx, yy), np.minimum(m - 1 - xx, m - 1 - yy)); wob = noise(n, 5, 11)
    for j in range(k):
        for i in range(k):
            y, x = rng.integers(0, 1024 - m, 2); q, p = rng.integers(0, 1024 - m, 2); r = rng.integers(0, 4); a = np.rot90(la[y:y + m, x:x + m], r); b = np.rot90(lb[q:q + m, p:p + m], r); t = rng.normal(0, .028); sl = np.s_[j * m:(j + 1) * m, i * m:(i + 1) * m]
            tilt = (xx / m - .5) * rng.normal(0, .02) + (yy / m - .5) * rng.normal(0, .02); L[sl] = t + tilt + a * .075 + b * .05; T[sl] = e; warm[sl] = rng.normal(0, .012)
    joint = step(T + wob * .7, 3.4, 1.6); lip = step(T + wob * .9, 9, 2) * (1 - joint); chip = step(noise(n, 3.2, 12), 1.9, 2.5) * step(T, 16, 3); grain = stones(n, 9) * .04 + noise(n, .7, 13) * .012; big = noise(n, 70, 14) * .018
    v = .665 + L + grain + big - lip * .055 - joint * .33 - chip * .16; c = np.stack([v * (1.012 + warm), v * 1.0, v * (.962 - warm)], -1)
    h = L * 6 + grain * 14 - joint * 7 - lip * 1.4 - chip * 3; save('pave', c, 80); save('paven', pack(h, np.clip(.86 - joint * .5 + grain, 0, 1), .55), 80)


def grime(n=1024):
    """eleven metres of what happens to a street: spills, gum, drips, cracks"""
    r = np.random.default_rng(21); st = np.zeros((n, n), np.float32)
    def spots(num, lo, hi):
        L = [(r.random() * n, r.random() * n, lo + (hi - lo) * r.random() ** 2.4) for _ in range(num)]
        return wrapdraw(n, lambda d, ox, oy, s: [d.ellipse([(x - q) * s + ox, (y - q * .86) * s + oy, (x + q) * s + ox, (y + q * .86) * s + oy], fill=255) for x, y, q in L])
    gum = spots(150, 1.6, 3.6); drops = spots(420, .5, 1.6) * .6
    a = noise(n, 16, 31) + noise(n, 5, 32) * .35 + noise(n, 1.6, 33) * .16; pools = step(a, 1.25, 2.3); rim = np.clip(step(a, 1.02, 1.25) - step(a, 1.32, 1.7), 0, 1) * .4
    b = noise(n, 46, 34) + noise(n, 9, 35) * .3 + noise(n, 2, 36) * .14; dirt = step(b, .1, 2.2) * .55; veil = step(noise(n, 24, 37) + noise(n, 3, 38) * .25, .7, 2.4) * .3
    st = 1 - (1 - gum * .62) * (1 - drops * .5) * (1 - pools * .7) * (1 - rim) * (1 - dirt) * (1 - veil)
    def crack(x, y, ang, ln, w, out, depth=0):
        base = ang
        for _ in range(int(ln)):
            nx, ny = x + np.cos(ang) * 3.4, y + np.sin(ang) * 3.4; out.append((x, y, nx, ny, w)); x, y = nx, ny; ang = base + (ang - base) * .9 + r.normal(0, .4); w = max(.45, w * .995)
            if depth < 2 and r.random() < .03: crack(x, y, ang + r.choice([-1, 1]) * r.uniform(.5, 1.2), ln * .35, w * .7, out, depth + 1)
    C = []; [crack(r.random() * n, r.random() * n, r.random() * 6.28, r.uniform(30, 130), r.uniform(.8, 1.7), C) for _ in range(11)]
    cr = wrapdraw(n, lambda d, ox, oy, s: [d.line([x * s + ox, y * s + oy, u * s + ox, v * s + oy], fill=255, width=max(1, round(w * s))) for x, y, u, v, w in C], 3); cr = np.clip(cr + blur(cr, 2.4) * .35, 0, 1) * (.72 + .28 * step(noise(n, 4, 39), -1.4, .2))
    fine = .5 + unit(flat(luma(scan('ambientCG/Concrete034/Concrete034_1K-JPG_Color.jpg', n)), 40)) * .3 + unit(flat(luma(scan('PolyHaven/plaster_grey_04/plaster_grey_04_diff_1k.jpg', n)), 40)) * .3
    save('grime', np.stack([st, cr, fine], -1), 82)


def grass(n=1024):
    a = scan('PolyHaven/leafy_grass/leafy_grass_diff_1k.jpg', n); b = scan('PolyHaven/forrest_ground_01/forrest_ground_01_diff_1k.jpg', n) if os.path.exists(os.path.join(SRC, 'PolyHaven/forrest_ground_01/forrest_ground_01_diff_1k.jpg')) else a
    l = unit(flat(luma(a), 40)) * .6 + unit(flat(luma(b), 40)) * .5; green = np.clip((a[..., 1] - a[..., 0]) * 5 + .55, 0, 1); green = np.clip(green * .5 + .45 + noise(n, 40, 51) * .06, 0, 1)[..., None]; v = (.5 + l * .42)[..., None]
    c = v * (np.array([.56, .66, .27]) * green + np.array([.70, .60, .36]) * (1 - green)) * 1.12; save('grass', c, 74)


def sand(n=1024):
    a = scan('PolyHaven/coast_sand_01/coast_sand_01_diff_1k.jpg', n); l = unit(flat(luma(a), 50)); x = np.arange(n) / n * 2 * np.pi; rip = np.sin(np.arange(n)[:, None] / n * 2 * np.pi * 22 + noise(n, 40, 61) * 1.6 + np.sin(x)[None] * .8) * step(noise(n, 80, 62), -.6, 1.2)
    h = np.clip(l, -1.2, 1.2) * .7 + rip * .35 + noise(n, 7, 63) * .28; v = .82 + np.clip(l, -.8, .5) * .1 + rip * .022 + noise(n, 7, 63) * .02
    save('sand', np.stack([v * 1.0, v * .885, v * .69], -1), 74); save('sandn', pack(h, np.full_like(v, .95), .5)[::2, ::2], 80)


def wood(n=1024):
    """five metres of boardwalk: sixteen boards across"""
    a = scan('ambientCG/PaintedWood009C/PaintedWood009C_1K-JPG_Color.jpg', n); m = n // 16; o = np.zeros_like(a); e = np.minimum(np.arange(m), m - 1 - np.arange(m))[:, None, None]
    for j in range(16):
        y = rng.integers(0, n - m); s = np.roll(a[y:y + m], rng.integers(0, n), 1); t = 1 + rng.normal(0, .09); cut = rng.integers(0, n); s = s * t * np.array([1.0, .93, .84]) * .92; s[:, cut:cut + 3] *= .3
        for q in (cut - 9, cut + 12): s[12:15, q % n:q % n + 3] *= .35; s[-15:-12, q % n:q % n + 3] *= .35
        o[j * m:(j + 1) * m] = s * (.28 + .72 * step(e.astype(np.float32), 0, 3.5))
    save('wood', o, 74)


def roof(n=512):
    """twelve metres of bitumen: sheets, seams, patches, years of rain"""
    l = unit(flat(luma(scan('ambientCG/Concrete028/Concrete028_1K-JPG_Color.jpg', n)), 60)); p = unit(flat(luma(scan('PolyHaven/rocky_trail/rocky_trail_diff_1k.jpg', n)), 5)); v = .66 + l * .1 + p * .09 + noise(n, 40, 71) * .03; seam = np.arange(n) % (n // 8); t = np.repeat(rng.normal(0, .035, 8), n // 8)[:, None]; v = v + t - step(np.minimum(seam, n // 8 - 1 - seam).astype(np.float32), 2.2, .2)[:, None] * .2
    save('roof', np.stack([v * 1.0, v * .975, v * .94], -1), 74)


def brick(n=512):
    """two metres and a bit of brick wall in grey, to be tinted by the house"""
    a = scan('ambientCG/Bricks051/Bricks051_1K-JPG_Color.jpg', n); red = np.clip((a[..., 0] - a[..., 2]) * 3.2, 0, 1); l = unit(flat(luma(a), 60)); v = .58 + red * .2 + l * .13 + unit(flat(a[..., 0], 3)) * .05; save('brick', np.stack([v, v * .985, v * .965], -1), 72)


def leaf(n=512):
    """two photographed sprays side by side, an oak's and an ash's, stalks down. Colour on top, the cut-out below it"""
    C, A = [], []
    for k in ('oak', 'ash'):
        im = Image.open(os.path.join(TREES, 'leaves', k + '_color.png')).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox()); s = (n - 24) / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        o = Image.new('RGBA', (n, n)); o.paste(im, ((n - im.width) // 2, n - 8 - im.height)); q = np.asarray(o, np.float32) / 255; a = q[..., 3:]; c = q[..., :3] * a; w = a.copy(); fill = np.zeros_like(c); have = np.zeros_like(a)
        for r in (0, 2, 5, 12, 30, 80): b = np.stack([blur(c[..., i], r) for i in range(3)], -1) if r else c; v = blur(w[..., 0], r)[..., None] if r else w; m = np.clip(v * 40, 0, 1) * (1 - have); fill += b / np.maximum(v, 1e-4) * m; have += m
        l = fill.mean(-1, keepdims=True); C.append((l + (fill - l) * .72) * np.array([.95, .9, .9])); A.append(np.repeat(np.clip(a * 1.5, 0, 1), 3, -1))
    save('leaf', np.concatenate([np.concatenate(C, 1), np.concatenate(A, 1)], 0), 80)


def bark(n=256):
    """bark in grey: one turn of the trunk across, a metre and a bit up"""
    a = np.asarray(Image.open(BARK).convert('RGB').resize((n, n * 2), Image.LANCZOS), np.float32) / 255; l = a.mean(-1); l = (l - l.mean()) / l.std(); v = np.clip(.68 + l * .16, .15, 1); save('bark', np.stack([v, v * .975, v * .94], -1), 74)


TREES, BARK = (sys.argv + [''] * 6)[4:6]
for f in (road, pave, grime, grass, sand, wood, roof, brick) + ((leaf, bark) if TREES and BARK else ()): f()
