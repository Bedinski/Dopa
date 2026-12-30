"""Bakes smoke, fire, spray, muzzle flashes and the marks they leave on the ground into assets/fx-*.webp. Nothing is
downloaded: the smoke and the fire come out of a small 3D fluid (Fluid), drops and stains out of a few thousand thrown particles.
   python3 -I tools/build-fx.py assets [scratch folder] [quality, 1 is what ships] [names of single books to redo]
Needs numpy and Pillow and about a quarter of an hour. Finished books stay in the scratch folder, so one can be redone by itself.
Two sets come out, `air` for what flies and `mark` for what stays on the ground, each as four grey pictures (one per channel)
and once more at half size (-s) for phones. src/flip.js reads them; the order of BOOKS and MARKS below is the order there.
Channels: smoke  = light from the right minus left, light from above minus below, light all round, density
          fire   = heat, light from above minus below, light all round, density
          liquid = slope right, slope up, thickness, coverage"""
import sys, os, time, heapq
import numpy as np
from PIL import Image

TILT, F = .86, 256  # how steeply the game looks down, and the size of one picture


class Fluid:
    """nx by ny by nz cells of gas, y is up. The floor is solid, the sides wrap around"""
    def __init__(s, nx, ny, nz):
        nx, ny, nz = (int(v) // 2 * 2 for v in (nx, ny, nz)); s.n = (nx, ny, nz); s.u = np.zeros((3, nx, ny, nz), np.float32); s.q = np.zeros((2, nx, ny, nz), np.float32); s.K = nx / 128
        kx, ky, kz = (np.sin(2 * np.pi * v).astype(np.float32) for v in (np.fft.fftfreq(nx)[:, None, None], np.fft.fftfreq(ny * 2)[None, :, None], np.fft.rfftfreq(nz)[None, None])); s.k = [kx, ky, kz]; s.k2 = kx * kx + ky * ky + kz * kz; s.k2[s.k2 < 1e-6] = 1e9
        s.p = np.meshgrid(*(np.arange(v, dtype=np.float32) for v in s.n), indexing='ij'); s.g = [a.ravel() for a in s.p]

    def project(s, div=None):
        """push the gas around until it neither piles up nor leaves holes, except where `div` says that it expands"""
        nx, ny, nz = s.n; two = lambda a, odd: np.concatenate([a, -a[:, ::-1] if odd else a[:, ::-1]], 1); ax = (0, 1, 2); W = [np.fft.rfftn(two(s.u[i], i == 1), axes=ax) for i in range(3)]; d = 1j * (s.k[0] * W[0] + s.k[1] * W[1] + s.k[2] * W[2])
        if div is not None: d = d - np.fft.rfftn(two(div, False), axes=ax)
        p = -d / s.k2
        for i in range(3): s.u[i] = np.fft.irfftn(W[i] - 1j * s.k[i] * p, (nx, ny * 2, nz), axes=ax)[:, :ny]

    def look(s, dt):
        nx, ny, nz = s.n; x = (s.g[0] - dt * s.u[0].ravel()) % nx; y = np.clip(s.g[1] - dt * s.u[1].ravel(), 0, ny - 1.001); z = (s.g[2] - dt * s.u[2].ravel()) % nz
        i, j, k = x.astype(np.int32), y.astype(np.int32), z.astype(np.int32); a, b, c = x - i, y - j, z - k; i %= nx; k %= nz; i1 = (i + 1) % nx; k1 = (k + 1) % nz; A = ny * nz
        return [(ii * A + jj * nz + kk, wx * wy * wz) for ii, wx in ((i, 1 - a), (i1, a)) for jj, wy in ((j, 1 - b), (j + 1, b)) for kk, wz in ((k, 1 - c), (k1, c))]

    def move(s, f, L):
        """carry every field in f along with the wind"""
        G = f.reshape(f.shape[0], -1); r = np.zeros_like(G)
        for o, w in L:
            for q in range(len(G)): r[q] += G[q][o] * w
        return r.reshape(f.shape)

    def sharp(s, f, dt, L):
        """there and back again, to see what got blurred on the way and put it back"""
        a = s.move(f, L); c = a + (f - s.move(a, s.look(-dt))) * .5; G = f.reshape(f.shape[0], -1); lo = np.full_like(G, 1e9); hi = -lo
        for o, _ in L:
            for q in range(len(G)): v = G[q][o]; np.minimum(lo[q], v, out=lo[q]); np.maximum(hi[q], v, out=hi[q])
        return np.clip(c, lo.reshape(f.shape), hi.reshape(f.shape))

    def swirl(s, eps):
        """small whirls get lost on a coarse grid: find them and spin them up again"""
        d = lambda a, i: (np.roll(a, -1, i) - np.roll(a, 1, i)) * .5; u = s.u
        w = np.stack([d(u[2], 1) - d(u[1], 2), d(u[0], 2) - d(u[2], 0), d(u[1], 0) - d(u[0], 1)]); m = np.sqrt((w ** 2).sum(0)); g = np.stack([d(m, 0), d(m, 1), d(m, 2)]); g /= np.sqrt((g ** 2).sum(0)) + 1e-5
        s.u += eps * np.stack([g[1] * w[2] - g[2] * w[1], g[2] * w[0] - g[0] * w[2], g[0] * w[1] - g[1] * w[0]])

    def step(s, div=None, eps=.22):
        s.swirl(eps); s.project(div); L = s.look(1); u = s.move(s.u, L); s.q = s.sharp(s.q, 1, L); s.u = u

    def noise(s, cells, seed, oct=1):
        """smooth random numbers that wrap around, about -1 to 1. `cells` is how big the lumps are"""
        r = np.random.default_rng(seed); o = 0; a = 1; k2 = np.fft.fftfreq(s.n[0])[:, None, None] ** 2 + np.fft.fftfreq(s.n[1])[None, :, None] ** 2 + np.fft.rfftfreq(s.n[2])[None, None] ** 2
        for _ in range(oct): n = np.fft.irfftn(np.fft.rfftn(r.standard_normal(s.n), axes=(0, 1, 2)) * np.exp(-2 * (np.pi * cells * .4) ** 2 * k2), s.n, axes=(0, 1, 2)); o = o + a * n / n.std() * .5; a *= .55; cells /= 2
        return o.astype(np.float32)

    def curl(s, cells, seed, oct=1):
        """a random wind that swirls but does not pile up"""
        d = lambda a, i: (np.roll(a, -1, i) - np.roll(a, 1, i)) * .5; p = [s.noise(cells, seed + i * 7, oct) for i in range(3)]; w = np.stack([d(p[2], 1) - d(p[1], 2), d(p[0], 2) - d(p[2], 0), d(p[1], 0) - d(p[0], 1)]); return w / w.std()


def sample(v, x, y, z):
    """v at places between the cells, nothing outside"""
    nx, ny, nz = v.shape; ok = (x >= 0) & (x < nx - 1) & (y >= 0) & (y < ny - 1) & (z >= 0) & (z < nz - 1); r = np.zeros(x.shape, np.float32); x, y, z = x[ok], y[ok], z[ok]; i, j, k = x.astype(np.int32), y.astype(np.int32), z.astype(np.int32); a, b, c = x - i, y - j, z - k; A, B = ny * nz, nz; o = i * A + j * B + k; V = v.ravel()
    r[ok] = ((V[o] * (1 - c) + V[o + 1] * c) * (1 - b) + (V[o + B] * (1 - c) + V[o + B + 1] * c) * b) * (1 - a) + ((V[o + A] * (1 - c) + V[o + A + 1] * c) * (1 - b) + (V[o + A + B] * (1 - c) + V[o + A + B + 1] * c) * b) * a; return r


def shoot(vols, c, half, thick, soft=.34, tilt=TILT, hot=1.3):
    """a photograph of the gas from the game's own angle, with the light that reaches you from every side. c: the cell in the middle of the picture,
    half: how many cells there are from there to the edge, thick: how fast it gets opaque. Gives heat, sideways, upward, all round, density"""
    n = int(F * .7); X = (np.arange(F, dtype=np.float32) + .5) / F * 2 - 1; Z = (np.arange(n, dtype=np.float32) + .5) / n * 2 - 1; d, r, x = np.meshgrid(Z, -X, X, indexing='ij'); s, k = np.sin(tilt), np.cos(tilt)
    P = c[0] + x * half, c[1] + r * half * k - d * half * s, c[2] - r * half * s - d * half * k; den, heat = [sample(v, *P) for v in vols]
    t = np.maximum(den, 0) * thick / n; W = np.exp(t - np.cumsum(t, 0)) * (1 - np.exp(-t)); al = W.sum(0); e = al + 1e-3
    def I(ax, rev): return (np.flip(np.cumsum(np.flip(t, ax), ax), ax) if rev else np.cumsum(t, ax)) - t * .5
    L = {k: (W * np.exp(-soft * I(ax, rev))).sum(0) / e for k, ax, rev in (('front', 0, 0), ('back', 0, 1), ('top', 1, 0), ('low', 1, 1), ('left', 2, 0), ('right', 2, 1))}; m = sum(L.values()) / 6
    return (W * np.clip(heat, 0, hot)).sum(0), (L['right'] - L['left']) * .5, (L['top'] - L['low']) * .5, m + .3 * (L['front'] - L['back']), al


def blur(a, r):
    """a wide blur of a flat picture"""
    p = int(r * 3) + 1; b = np.pad(a, p, mode='edge'); n, m = b.shape; y = np.fft.fftfreq(n)[:, None]; x = np.fft.rfftfreq(m)[None]; return np.fft.irfft2(np.fft.rfft2(b) * np.exp(-2 * (np.pi * r) ** 2 * (x * x + y * y)), b.shape)[p:-p, p:-p].astype(np.float32)


def spread(v, a):
    """carry colors out over the edge into the empty part, so that nothing dark bleeds in when the picture is made smaller"""
    w = np.clip(a, 0, 1) ** 1.5; o = v * w; h = w.copy()
    for r in (2, 6, 16, 40): o += blur(v * w, r) * .02; h += blur(w, r) * .02
    return o / np.maximum(h, 1e-5)


def smooth(lo, hi, x): t = np.clip((x - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
def edge(): X = np.abs((np.arange(F) + .5) / F * 2 - 1); w = smooth(1, .9, X); return np.minimum.outer(w, w)
def fire(p): h, _, y, m, a = p; a = a * edge(); return np.stack([h / 1.3 * edge(), spread(y, a) + .5, spread(m, a), a])
def smoke(p): _, x, y, m, a = p; a = a * edge(); return np.stack([spread(x, a) + .5, spread(y, a) + .5, spread(m, a), a])


def boom(Q, n=30, seed=11):
    """a fireball that grows, curls over, burns out from the outside in and leaves black smoke"""
    f = Fluid(144 * Q, 152 * Q, 144 * Q); nx = f.n[0]; X, Y, Z = f.p[0] / nx - .5, f.p[1] / nx, f.p[2] / nx - .5; K = f.K; r0 = .088; lump = f.noise(nx * .09, seed, 3); R = np.sqrt(X * X + (Y - .035) ** 2 + Z * Z); core = 1 / (1 + np.exp(np.clip((R - r0 * (1 + .5 * lump)) * nx / 1.1, -40, 40)))
    f.q[0] = core * np.clip(1.1 + .3 * lump, .6, 1.5); f.q[1] = core; fast = np.clip(1 + .55 * f.noise(nx * .13, seed + 9, 2), .25, 2.2); f.u = (np.stack([X, Y, Z]) / (R + .02) * fast * np.exp(-(R / .2) ** 2) * np.minimum(R / r0, 1.4) * 5 * K).astype(np.float32); f.project()
    wind = [f.curl(nx * .085, seed + 40 + i, 3) for i in range(4)]; patch = f.noise(nx * .07, seed + 77, 3); st = 0; out = []
    for i in range(n):
        if i: out.append(fire(shoot([f.q[1], f.q[0]], (nx * .53, nx * .25, nx * .5), nx * .375, 40 * (1 - .72 * smooth(n * .66, n * 1.05, i)))))
        for _ in range(2 if i < 5 else 2 if i < 12 else 3 if i < 22 else 5):
            T, S = f.q; ex = .62 * np.exp(-(st / 6.5) ** 2); f.u[1] += (T * .13 + S * .006) * K; f.u += (.10 * np.exp(-st / 30) + .014) * wind[(st // 7) % 4] * np.clip(T * 1.5 + S * .35, 0, 1) * K; f.u *= .97 if st < 12 else .985
            f.step(np.clip(T - .25, 0, 1) * ex if ex > .01 else None); T = f.q[0]; T -= (.004 + .05 * np.clip(T, 0, 1.4) ** 2) * np.clip(1 + .8 * patch, .3, 2.4) * (.35 if st < 6 else 1); np.clip(T, 0, 2, T); f.q[1] -= .0012 + .004 * smooth(30, 80, st) * np.clip(1 - .7 * patch, .2, 2); np.clip(f.q[1], 0, 2, f.q[1]); st += 1
    return out


def billow(Q, n=28, seed=4, thin=1., gust=1.):
    """one puff of smoke, from a tight ball to rags. The picture follows it, so it can be thrown any way you like"""
    f = Fluid(128 * Q, 128 * Q, 128 * Q); nx = f.n[0]; K = f.K; X, Y, Z = f.p[0] / nx - .5, f.p[1] / nx - .36, f.p[2] / nx - .5; lump = f.noise(nx * .11, seed, 4); R = np.sqrt(X * X + Y * Y + Z * Z); S = 1 / (1 + np.exp(np.clip((R - .115 * (1 + .75 * lump)) * nx / 1.6, -40, 40))); f.q[1] = S; f.q[0] = S * np.clip(1 + .5 * lump, .3, 1.6)
    f.u = (np.stack([X, Y, Z]) / (R + .02) * np.exp(-(R / .2) ** 2) * np.minimum(R / .1, 1.3) * 1.6 * K).astype(np.float32); f.u += f.curl(nx * .1, seed + 3, 3) * .55 * K * np.exp(-(R / .2) ** 2); f.project(); wind = [f.curl(nx * .12, seed + 20 + i, 3) for i in range(5)]; rag = f.noise(nx * .09, seed + 60, 4); st = 0; out = []; c = None; h = 0
    for i in range(n):
        w = f.q[1]; g = [float((w * p).sum() / w.sum()) for p in f.p]; c = g if c is None else [a + (b - a) * .7 for a, b in zip(c, g)]; k = i / (n - 1); d = np.sqrt(sum((p - a) ** 2 for p, a in zip(f.p, c))); m = np.cumsum(np.bincount(d.ravel().astype(int), w.ravel())); r = np.searchsorted(m, m[-1] * .992) * 1.13; h = max(h, r) if h == 0 else h + (max(r, h) - h) * .5; out.append(smoke(shoot([f.q[1], f.q[1]], c, h, h / nx * 46 * thin * (1 - .5 * k))))
        for _ in range(3 if i < 8 else 4):
            T, S = f.q; ex = .13 * np.exp(-(st / 16) ** 2); f.u[1] += (T * .035) * K; f.u += .020 * gust * wind[(st // 9) % 5] * np.clip(S * 2, 0, 1) * K; f.u *= .985; f.step(S * ex if ex > .003 else None, .2); f.q[0] *= .975; f.q[1] -= .0045 * np.clip(1 + 1.1 * rag, .1, 2.6) * smooth(10, 60, st); np.clip(f.q, 0, 2, f.q); st += 1
    return out


def flame(Q, n=20, seed=8):
    """fire on the ground, going round and round without a seam"""
    f = Fluid(88 * Q, 144 * Q, 88 * Q); nx = f.n[0]; K = nx / 88; X, Y, Z = f.p[0] / nx - .5, f.p[1] / nx, f.p[2] / nx - .5; R = np.sqrt(X * X + Z * Z); N = [f.noise(nx * .11, seed + i, 3) for i in range(6)]; wind = [f.curl(nx * .11, seed + 30 + i, 3) for i in range(5)]; out = []; tail = 8
    for st in range(60 + (n + tail) * 3):
        k = st / 11.; a, b = int(k) % 6, (int(k) + 1) % 6; lum = N[a] * (1 - k % 1) + N[b] * (k % 1); src = smooth(.27, .12, R * (1 - .3 * lum)) * smooth(.085, .02, Y) * np.clip(.75 + .9 * lum, 0, 1.6); f.q[0] = np.maximum(f.q[0], src * 1.15); f.q[1] = np.maximum(f.q[1], src * .9); T, S = f.q
        f.u[1] += T * .125 * K; f.u += .05 * wind[(st // 8) % 5] * np.clip(T * 2, 0, 1) * K; f.u *= .985; pull = np.stack([-X, X * 0, -Z]) * (smooth(.2, .02, Y) * .25 * K); f.u += pull; f.step(np.clip(T - .5, 0, 1) * .05, .25)
        T = f.q[0]; T -= .008 + .034 * T; np.clip(T, 0, 2, T); f.q[1] -= .012 + .012 * (T < .3); np.clip(f.q[1], 0, 2, f.q[1]); f.q *= smooth(1.6, 1.4, Y)
        if st >= 60 and st % 3 == 0: out.append(fire(shoot([f.q[1], f.q[0]], (nx * .5, nx * .50, nx * .5), nx * .74, 13)))
    for i in range(tail): w = (i + 1) / (tail + 1); out[i] = out[i] * w + out[n + i] * (1 - w)
    return out[:n]


def splat(x, y, r, v, ss=2, reach=1.):
    """thousands of round drops drawn at once: how thick the liquid is at every point. x, y from -1 to 1"""
    n = F * ss; o = np.zeros((n, n), np.float32); X, Y, R = (x + 1) * .5 * n, (1 - y) * .5 * n, np.maximum(r * .5 * n, .55); L = np.argsort(R)
    for a, b, c, w in zip(X[L], Y[L], R[L], np.broadcast_to(v, x.shape)[L]):
        q = int(c * reach + 2); i0, i1, j0, j1 = max(0, int(b) - q), min(n, int(b) + q + 1), max(0, int(a) - q), min(n, int(a) + q + 1)
        if i0 >= i1 or j0 >= j1: continue
        d2 = ((np.arange(i0, i1) + .5 - b)[:, None] ** 2 + (np.arange(j0, j1) + .5 - a)[None] ** 2) / (c * c); o[i0:i1, j0:j1] = np.maximum(o[i0:i1, j0:j1], np.sqrt(np.clip(1 - d2, 0, 1)) * c * w)
    return o


def small(a, k): return a.reshape(a.shape[0] // k, k, a.shape[1] // k, k).mean((1, 3))


def liquid(h, bump=1., mist=None, ss=2):
    """heights to slopes, thickness and coverage"""
    s = blur(h, .7 * ss); dx = (np.roll(s, 1, 1) - np.roll(s, -1, 1)) * .5 * bump; dy = (np.roll(s, -1, 0) - np.roll(s, 1, 0)) * .5 * bump; l = np.sqrt(dx * dx + dy * dy + 1); a = small(smooth(.1, .9, h), ss); t = small(1 - np.exp(-s / (5. * ss)), ss); X, Y = small(dx / l, ss), small(dy / l, ss)
    if mist is not None: a = 1 - (1 - a) * (1 - mist)
    a = a * edge(); return np.stack([spread(X, a) * .5 + .5, spread(Y, a) * .5 + .5, t, a])


def flash(seed, arms, ball):
    """burning powder leaving a barrel, seen from the side, the muzzle near the left edge. arms: angle, length and width of each tongue"""
    r = np.random.default_rng(seed); x, y = GX + .80, GY; R = np.hypot(x, y) + 1e-4; A = np.arctan2(y, x); n1, n2 = grain(11, seed, 3), grain(6, seed + 1, 3); at = lambda n, k, m: n[(A * k).astype(int) % F, (R * m).astype(int) % F]; ray = blur(at(n1, 60, 34) + .6 * at(n2, 90, 80), 1.2); h = np.zeros((F, F), np.float32)
    for a, l, w in arms: a += r.normal(0, .07); l *= r.uniform(.85, 1.12); u = (x * np.cos(a) + y * np.sin(a)) / l; v = (-x * np.sin(a) + y * np.cos(a)) / l; c = np.clip(u, 0, 1); b = w * c ** .55 * (1 - c) ** .75 * 1.7 * np.clip(1 + .8 * ray, .15, 2.2) + 1e-3; h = np.maximum(h, smooth(1.05, .1, np.abs(v) / b) * smooth(0, .03, u) * smooth(1.02, .25, u) * np.clip(1.15 - .35 * c + .3 * ray, 0, 1.2))
    h = np.maximum(h, smooth(1.25, .15, R / ball * (1 - .38 * ray)) * 1.1); a = np.clip(blur(h, 1.2) * 1.05, 0, 1) * edge(); o = np.full((F, F), .5, np.float32); return np.stack([np.clip(blur(h, .8), 0, 1) * edge(), o, o, a * .6])


def muzzle(Q): return [flash(3, ((0, .85, .20), (1.1, .34, .3), (-1.1, .34, .3)), .17), flash(8, ((0, .95, .17), (.8, .42, .25), (-.85, .38, .25)), .15), flash(5, ((0, 1.5, .11), (.62, .62, .16), (-.62, .62, .16), (1.5, .4, .2), (-1.5, .4, .2)), .16), flash(9, ((0, 1.62, .10), (.5, .75, .13), (-.55, .68, .14), (1.35, .5, .16), (-1.3, .46, .16)), .15), flash(12, ((0, 1.35, .24), (.35, 1.2, .16), (-.35, 1.2, .16), (.8, .7, .2), (-.8, .7, .2)), .27), flash(17, ((0, 1.5, .2), (.28, 1.35, .15), (-.3, 1.25, .16), (.75, .8, .18), (-.7, .8, .18)), .25)]


def spurt(Q, n=12, seed=2, round_=False):
    """liquid torn apart in the air: sheets that become threads that become drops. Thrown to the right, or in every direction"""
    r = np.random.default_rng(seed); J = 70 if not round_ else 110; clump = r.integers(0, 9 if not round_ else 13, J); ca = r.normal(0, .3, 13) if not round_ else r.random(13) * 2 * np.pi; cs = r.uniform(.4, 1.05, 13); ang = ca[clump] + r.normal(0, .10 if not round_ else .16, J) + np.where(r.random(J) < .2, r.normal(0, .5, J), 0); fast = cs[clump] * r.uniform(.45, 1.05, J) * np.exp(-(ang / .8) ** 2 if not round_ else 0); fat = r.uniform(.25, 1.15, J) ** 1.8 * 1.5; bend = r.normal(0, .6, J); D = 26; out = []
    u = np.sort(r.random((J, D)), 1); beads = u + .16 * np.sin(u * r.uniform(12, 34, J)[:, None] + r.random((J, 1)) * 6.28); wig = np.cumsum(r.normal(0, .5, (J, D)), 1); own = r.uniform(.15, 1.9, (J, D))
    fog = [blur(r.standard_normal((F, F)).astype(np.float32), 4 * 2 ** i) for i in range(3)]; fog = sum(v / v.std() * (.6, .8, 1)[i] for i, v in enumerate(fog)) * .5; Yg, Xg = np.mgrid[1:-1:F * 1j, -1:1:F * 1j]
    for i in range(n):
        k = (i + .8) / n; go = 1 - (1 - k) ** 2.2; s = u + (np.clip(beads, 0, 1) - u) * smooth(.25, .75, k); d = fast[:, None] * go * (.12 + .88 * s) * (1.75 if not round_ else .92); a = ang[:, None] + bend[:, None] * (s - .3) * .5 + wig * .025 * k; x = np.cos(a) * d - (.88 if not round_ else 0); y = np.sin(a) * d * (.8 if not round_ else 1) - .22 * k * k
        rad = .024 * fat[:, None] * (1.25 - .75 * s) * (1 - .55 * k) * (1 + (own - 1) * smooth(.2, .7, k)) * (1 if not round_ else 1.1); h = splat(x.ravel(), y.ravel(), np.maximum(rad, .003).ravel(), 1.)
        c = (Xg + .88 - go * .75) / (.25 + .7 * go) if not round_ else Xg / (.2 + .6 * go); e = Yg / ((.10 + .55 * go) * (1 + .3 * Xg) if not round_ else .2 + .6 * go); m = np.exp(-(c * c + e * e) * 1.6) * np.clip(.5 + fog * .6, 0, 1.2) * .62 * (1 - k) ** 1.1; out.append(liquid(h, 1.6, np.clip(m, 0, .9)))
    return out


def crown(Q, n=6, seed=5):
    """a rain drop or a wave hitting the ground: a ring of water that stands up and falls over, from the game's angle"""
    r = np.random.default_rng(seed); J = 240; a = np.sort(r.random(J)) * 2 * np.pi; v = 1 + .22 * np.interp(a, np.sort(r.random(26)) * 6.28, r.normal(0, 1, 26), period=6.28) + r.normal(0, .03, J); out = []
    for i in range(n):
        k = (i + .7) / n; X, Y, R = [], [], []
        for t in np.linspace(0, 1, 8): q = k * (.5 + .5 * t); d = (.12 + .75 * q) * v; h = np.maximum(0, 1.7 * q * v * t - 2.0 * q * q); X.append(np.cos(a) * d * .8); Y.append(np.sin(a) * d * .8 * np.sin(TILT) * -1 + h * np.cos(TILT) - .25); R.append(np.full(J, .034) * (1.25 - .95 * k) * r.uniform(.4, 1.3, J))
        out.append(liquid(splat(*(np.concatenate(q) for q in (X, Y, R)), 1.), 1.4))
    return out


def dots(Q):
    """small things drawn by rule: a soft ball of light, a streak with its head on the right, a thin ring, a ripple, a drop of liquid"""
    y, x = np.mgrid[1:-1:F * 1j, -1:1:F * 1j]; r = np.sqrt(x * x + y * y); o = np.ones_like(r) * .5; ball = np.clip(1 - r, 0, 1); g = ball ** 2.4; core = np.exp(-(y / (.10 + .12 * smooth(-1, 1, x))) ** 2) * smooth(-1, .75, x) ** 1.6 * smooth(.98, .8, x)
    ring = np.exp(-((r - .8) / .05) ** 2) + np.exp(-((r - .7) / .16) ** 2) * .35 * (r < .8); rip = np.exp(-((r - .82) / .055) ** 2) + .5 * np.exp(-((r - .55) / .05) ** 2); sl = np.gradient(rip); dx, dy = -sl[1] * 26, sl[0] * 26; b = r / .8; up = np.sqrt(np.clip(1 - b * b, 0, 1)); q = np.minimum(1, 1 / np.maximum(b, 1e-3)) * .47
    return [np.stack(p) for p in ([g, o, ball, ball ** 1.3], [core, o, core, core], [ring, o, ring, ring * edge()], [np.clip(.5 + dx * .5, 0, 1), np.clip(.5 + dy * .5, 0, 1), rip * .5, np.clip(rip, 0, 1) * edge()], [.5 + x / .8 * q, .5 + y / .8 * q, up, smooth(1.03, .93, b)])]


BOOKS = (('boom', boom), ('billow', billow), ('wisp', lambda Q: billow(Q, 18, 23, .30, 2.2)), ('flame', flame), ('muzzle', muzzle), ('spurt', spurt), ('burst', lambda Q: spurt(Q, 10, 6, True)), ('crown', crown), ('dots', dots))


def grain(r, seed, oct=3):
    """flat noise, about -1 to 1. r: how big the lumps are, in points"""
    g = np.random.default_rng(seed); o = 0; a = 1
    for i in range(oct): v = np.fft.irfft2(np.fft.rfft2(g.standard_normal((F, F))) * np.exp(-2 * (np.pi * r) ** 2 * (np.fft.fftfreq(F)[:, None] ** 2 + np.fft.rfftfreq(F)[None] ** 2)), (F, F)); o = o + v / v.std() * a * .5; a *= .55; r /= 2.2
    return o.astype(np.float32)


GY, GX = np.mgrid[1 - 1 / F:-1 + 1 / F:F * 1j, -1 + 1 / F:1 - 1 / F:F * 1j].astype(np.float32); GR = np.hypot(GX, GY); GA = np.arctan2(GY, GX)
def slopes(h, k): s = blur(h, .8); return np.clip(.5 + (np.roll(s, 1, 1) - np.roll(s, -1, 1)) * k, 0, 1), np.clip(.5 + (np.roll(s, -1, 0) - np.roll(s, 1, 0)) * k, 0, 1)
def wet(t, a=None): x, y = slopes(np.minimum(t, .35), 5); return np.stack([x, y, np.clip(t, 0, 1), np.ones_like(t) if a is None else np.clip(a, 0, 1)])


def pool(seed):
    """blood finding its way over rough ground. Brightness is when it gets there: the middle first, the last fingers at the very end"""
    slow = np.exp(np.clip(-(grain(22, seed, 4) * 1.15 + grain(3, seed + 5, 2) * .35), -2.2, 2.2)); T = np.full((F, F), 1e9); c = F // 2; T[c, c] = 0; H = [(0., c, c)]; end = 1e9
    while H:
        t, i, j = heapq.heappop(H)
        if t > T[i, j] or t > end: continue
        if (i - c) ** 2 + (j - c) ** 2 > (F * .47) ** 2: end = min(end, t); continue
        for di, dj, l in ((0, 1, 1), (1, 0, 1), (0, -1, 1), (-1, 0, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414), (1, 2, 2.236), (2, 1, 2.236), (-1, 2, 2.236), (-2, 1, 2.236), (1, -2, 2.236), (2, -1, 2.236), (-1, -2, 2.236), (-2, -1, 2.236)):
            a, b = i + di, j + dj
            if 0 <= a < F and 0 <= b < F: u = t + slow[a, b] * l; (u < T[a, b]) and (T.__setitem__((a, b), u), heapq.heappush(H, (u, a, b)))
    v = np.clip(1 - T / end, 0, 1).astype(np.float32); v = blur(v, 1.1); r = np.random.default_rng(seed); n = 26; a = r.random(n) * 6.28; d = r.uniform(.55, .93, n); h = small(splat(np.cos(a) * d, np.sin(a) * d, r.uniform(.006, .03, n) ** 1, 1.), 2) / 8; return wet(np.maximum(v, np.clip(h, 0, .5)))


def drop(x, y, a, r, long, X, Y, R, V):
    """one drop that came in at an angle: fat behind, drawn out to a thread in front, with a crumb that jumped ahead"""
    n = max(3, int(long * 4)); s = np.linspace(0, 1, n); X.append(x + np.cos(a) * s * r * long * 2); Y.append(y + np.sin(a) * s * r * long * 2); R.append(r * (1 - s) ** .7 + r * .10); V.append(np.full(n, 1.))
    if long > 2: X.append([x + np.cos(a) * r * long * 2.6]); Y.append([y + np.sin(a) * r * long * 2.6]); R.append([r * .22]); V.append([1.])


def stain(L, k=7.): h = small(splat(*(np.concatenate(q) for q in L)), 2); return h / k


def spatter(seed, n=240, wide=.33, mess=1.):
    """what a shot leaves behind whoever it went through: thrown to the right, in drops that get longer the further they flew"""
    r = np.random.default_rng(seed); L = [], [], [], []; fing = r.normal(0, wide, 9)
    for i in range(n): a = (r.choice(fing) + r.normal(0, .05) if r.random() < .6 else r.normal(0, wide * 1.3)); d = r.beta(1.25, 2.1) * 1.75; q = r.uniform(.003, .013) * (1 + 2.4 * r.random() ** 7) * (1.35 - .5 * d); drop(np.cos(a) * d - .86, np.sin(a) * d * (.6 + .4 * d), a + r.normal(0, .06), q, 1 + r.random() * 1.4 + d * 2.1, *L)
    for i in range(int(16 * mess)): a = r.normal(0, .9); d = r.random() ** 1.6 * .34; drop(np.cos(a) * d - .74, np.sin(a) * d * .8, a, r.uniform(.02, .075), r.uniform(1, 1.8), *L)
    t = stain(L, 10); g = grain(5, seed + 3, 3); return wet(np.clip(t * (1 + .3 * g) * edge(), 0, 1), np.clip(.92 + .3 * g, .5, 1))


def drips(seed, n=26, big=.09):
    """drops that fell straight down: round, with a crown of little spines"""
    r = np.random.default_rng(seed); L = [], [], [], []
    for i in range(n):
        x, y = r.normal(0, .36, 2); q = big * (.12 + .88 * r.random() ** 3); x, y = np.clip(x, -.86, .86), np.clip(y, -.86, .86); drop(x, y, 0, q, .3, *L)
        for a in r.random(int(2 + q * 60)) * 6.28: d = q * r.uniform(.8, 1.05); drop(x + np.cos(a) * d, y + np.sin(a) * d, a, q * r.uniform(.05, .24), r.uniform(1, 3.4) * r.random(), *L)
    w = 1 + .5 * grain(7, seed + 2, 3); return wet(np.clip(np.minimum(stain(L, 7), .8) * w * edge(), 0, 1))


def haze(seed):
    """the finest spray, seen as a stain with a grain"""
    r = np.random.default_rng(seed); n = 1500; a = r.random(n) * 6.28; d = np.abs(r.normal(0, .38, n)); t = small(splat(np.cos(a) * d, np.sin(a) * d, r.uniform(.002, .010, n) * (1 + 1.6 * (r.random(n) < .03)), 1.), 2) / 4; return wet(np.clip(t * edge(), 0, 1), np.clip(.55 + .4 * grain(4, seed), .2, .9))


def smear(seed, wide):
    """somebody was dragged through here, from the bottom up"""
    u = GX / wide + .12 * grain(46, seed + 2, 1) + .008 * grain(9, seed + 3, 1); r = np.random.default_rng(seed); n = 90; at = np.linspace(-1.3, 1.3, n); k = lambda s: np.interp(u, at, np.convolve(r.normal(0, 1, n), np.ones(s) / s ** .5, 'same')); lo, hi = -.62 + .22 * k(3), .60 + .24 * k(3); hair = .75 * k(1) + .5 * k(2) + .5 * k(5); body = smooth(1.08, .5, np.abs(u) + .12 * k(4)) * smooth(lo - .22, lo + .12, GY) * smooth(hi + .3, hi - .3, GY) * smooth(1, .86, np.abs(GY)); g = grain(5, seed + 4, 3); t = body * np.clip(.34 + .26 * hair + .22 * g + .25 * grain(24, seed + 6), 0, 1); return wet(np.clip(t * 1.2, 0, 1), np.clip(.25 + 1.1 * t + .15 * g, .05, 1))


def boot():
    """the sole of a shoe, with whatever stuck to it. The toe points up"""
    y = GY * 1.02; mid = .035 * np.sin(y * 2.2 + .4); half = np.where(y > -.12, .37 * np.sqrt(np.clip(1 - ((y - .32) / .64) ** 2, 0, 1)), 0); heel = np.where(y < -.2, .27 * np.clip(1 - np.abs((y + .62) / .36) ** 3, 0, 1) ** .4, 0); w = np.maximum(np.maximum(half, heel), np.where(np.abs(y + .2) < .12, .2, 0)); s = smooth(.035, -.01, np.abs(GX - mid) - w) * (w > .01); lug = smooth(-.15, .25, np.sin(y * 42 + np.abs(GX - mid) * 16)) * smooth(.012, .035, np.abs(GX - mid)); lug = np.maximum(lug, smooth(.05, .02, np.abs(np.abs(GX - mid) - w + .03))); wear = np.clip(.75 + .55 * grain(20, 91, 3), .12, 1); return wet(s * lug * wear * .75, .35 + .6 * wear)


def tread():
    """a tire print. It repeats along the way up"""
    x = np.abs(GX); lane = smooth(.98, .9, x); rib = smooth(.02, .055, np.abs(x - .32)) * smooth(.02, .055, np.abs(x - .02)) * smooth(.02, .05, np.abs(x - .68)); cut = smooth(-.75, -.3, np.sin(GY * np.pi * 10 + x * 7 * np.where(GX > 0, 1, -1) + np.floor(x * 3) * 1.7)); n = np.tile(grain(9, 17, 4)[:F], 1); f = (GY + 1) / 2; n = n * (1 - f) + np.roll(n, F // 2, 0) * f; t = lane * rib * cut * np.clip(.7 + .45 * n, .1, 1); return wet(t * .7, .3 + .65 * np.clip(.7 + .4 * n, 0, 1))


def runs(seed):
    """blood on a wall: a burst, and what ran down from it"""
    r = np.random.default_rng(seed); L = [], [], [], []
    for i in range(150): a = r.random() * 6.28; d = abs(r.normal(0, .34)); q = r.uniform(.003, .012) * (1 + 3 * r.random() ** 6); drop(np.cos(a) * d, np.sin(a) * d * .8 + .35, a, q, 1 + d * 4 * r.random(), *L)
    for i in range(11): a = r.random() * 6.28; d = r.random() * .2; drop(np.cos(a) * d, np.sin(a) * d + .35, a, r.uniform(.03, .09), 1.2, *L)
    for i in range(12):
        x = r.normal(0, .2); y0 = .35 + r.normal(0, .1); ln = r.uniform(.2, 1.15) * np.exp(-(x / .4) ** 2); n = int(ln * 90) + 4; s = np.linspace(0, 1, n); q = r.uniform(.006, .014); L[0].append(x + np.cumsum(r.normal(0, .0022, n))); L[1].append(np.maximum(y0 - s * ln, -.93)); L[2].append(q * (.75 + .25 * np.sin(s * 9 + i)) * (1 + 1.1 * (s > .97))); L[3].append(np.full(n, 1.))
    return wet(np.clip(stain(L, 10) * edge(), 0, 1))


def scorch(seed):
    """soot thrown out in rays, burnt clean in the middle, with flecks around it"""
    r = np.random.default_rng(seed); a = GA + .25 * grain(30, seed, 2); ray = sum(np.sin(a * k + r.random() * 6.28) * w for k, w in ((3, .5), (5, .5), (9, .6), (14, .55), (23, .5), (37, .35))) * .33; R = GR * (1 + .10 * grain(34, seed + 1, 3)); n = grain(7, seed + 2, 4); reach = .50 + .24 * ray; body = smooth(reach + .30, reach - .22, R); A = np.clip(body * (.80 + .28 * n) + .35 * smooth(.95, .5, R) * np.clip(.3 + n, 0, 1), 0, 1); fl = small(splat(*(lambda b, d: (np.cos(b) * d, np.sin(b) * d))(r.random(160) * 6.28, r.uniform(.3, .92, 160)), r.uniform(.003, .012, 160), 1.), 2) / 5; A = np.maximum(A, np.clip(fl, 0, .9)) * smooth(1, .88, GR); B = np.clip(.10 + .30 * smooth(.30, .02, R + n * .06) + .08 * n, 0, 1); x, y = slopes(n * .1 * body, 5); return np.stack([x, y, B, A])


def hole(seed):
    """where a bullet took a bite out of concrete: pale inside, dark at the bottom, hairlines running off"""
    r = np.random.default_rng(seed); jag = .09 + .11 * np.interp(GA, np.sort(r.random(11)) * 6.28 - 3.14, r.normal(0, 1, 11).clip(-1.3, 1.6), period=6.28); R = GR + grain(9, seed, 3) * .035; rim = .30 + jag; inn = smooth(rim + .015, rim - .02, R); deep = smooth(.17, .05, R); h = -inn * (.4 + .6 * smooth(rim, .05, R)) + grain(4, seed + 1) * .05 * inn; crack = np.zeros((F, F), np.float32)
    for i in range(6):
        b = r.random() * 6.28; w = b + np.cumsum(r.normal(0, .09, 40)); d = np.linspace(.22, r.uniform(.5, .92), 40); crack = np.maximum(crack, small(splat(np.cos(w) * d, np.sin(w) * d, np.linspace(.010, .004, 40), 1.), 2) / 3)
    crack = np.clip(crack, 0, 1); dust = smooth(.95, .3, R) * np.clip(.35 + .3 * grain(12, seed + 4), 0, 1) * .45; B = np.where(inn > crack, .78 - .74 * deep + .08 * grain(3, seed + 6), np.where(crack > .1, .1, .9)); x, y = slopes(h, 1.6); return np.stack([x, y, np.clip(B, 0, 1), np.clip(np.maximum(np.maximum(inn, crack * .85), dust), 0, 1) * smooth(1, .9, GR)])


def punch(seed):
    """a hole in a car door: black, a lip of bent bare metal, chipped paint"""
    r = np.random.default_rng(seed); R = GR + grain(10, seed, 2) * .025; jag = .055 * np.interp(GA, np.sort(r.random(15)) * 6.28 - 3.14, r.normal(0, 1, 15).clip(-1.5, 1.5), period=6.28); bare = smooth(.40 + jag, .37 + jag, R); dark = smooth(.21, .17, R); h = np.exp(-((R - .25) / .07) ** 2) - smooth(.6, .2, R) * .4; x, y = slopes(h, 1.3); return np.stack([x, y, np.clip(.72 - .72 * dark + .1 * grain(3, seed + 2), 0, 1), bare])


def star(seed):
    """a hole in glass with its cracks"""
    r = np.random.default_rng(seed); X, Y, R = [], [], []; A = np.sort(r.random(13) * 6.28)
    for a in A: n = 60; d = np.linspace(.05, r.uniform(.45, .97), n); w = a + np.cumsum(r.normal(0, .012, n)); X.append(np.cos(w) * d); Y.append(np.sin(w) * d); R.append(np.linspace(.011, .004, n))
    for q in (.17, .33, .54):
        for i in range(13):
            if r.random() < .72: a, b = A[i], A[(i + 1) % 13] + (6.28 if i == 12 else 0); s = np.linspace(a, b, 24); d = q * r.uniform(.9, 1.1); X.append(np.cos(s) * d); Y.append(np.sin(s) * d); R.append(np.full(24, .008))
    c = np.clip(small(splat(np.concatenate(X), np.concatenate(Y), np.concatenate(R), 1.), 2) / 2.5, 0, 1); c = np.maximum(c, smooth(.2, .08, GR) * .8); dark = smooth(.06, .04, GR); x, y = slopes(c, 1); return np.stack([x, y, np.clip(.95 - dark, 0, 1), np.clip(c, 0, 1)])


MARKS = (('pool', 3, lambda i: pool(31 + i * 7)), ('spat', 5, lambda i: spatter(41 + i, (150, 240, 340, 200, 420)[i], (.2, .3, .42, .16, .55)[i], (.6, 1, 1.6, .5, 2)[i])), ('drip', 2, lambda i: drips(61 + i, (22, 9)[i], (.09, .2)[i])), ('haze', 1, lambda i: haze(66)), ('smear', 2, lambda i: smear(71 + i, (.55, .8)[i])),
         ('boot', 1, lambda i: boot()), ('tread', 1, lambda i: tread()), ('runs', 2, lambda i: runs(81 + i)), ('scorch', 2, lambda i: scorch(91 + i)), ('hole', 2, lambda i: hole(95 + i)), ('punch', 1, lambda i: punch(98)), ('star', 1, lambda i: star(99)))


def sheet(name, L, cols, q):
    """all pictures of a set, one file per channel, and again at half size"""
    rows = (len(L) + cols - 1) // cols; S = np.zeros((4, rows * F, cols * F), np.float32)
    for i, p in enumerate(L): S[:, i // cols * F:i // cols * F + F, i % cols * F:i % cols * F + F] = p
    tot = [0, 0]
    for c in range(4):
        for half in (0, 1):
            a = small(S[c], 2) if half else S[c]; im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'L'); f = os.path.join(OUT, f'fx-{name}{c}{"-s" if half else ""}.webp'); im.save(f, 'WEBP', quality=q[c], method=6); tot[half] += os.path.getsize(f)
    print(name, len(L), 'pictures', S.shape[1:], tot[0] // 1024, 'KB, half size', tot[1] // 1024, 'KB')


if __name__ == '__main__':
    OUT = sys.argv[1]; TMP = sys.argv[2] if len(sys.argv) > 2 else '/tmp/dopa-fx'; Q = float(sys.argv[3]) if len(sys.argv) > 3 else 1.; only = sys.argv[4:]; os.makedirs(TMP, exist_ok=True); air = []
    for k, f in BOOKS:
        p = os.path.join(TMP, k + '.npy'); t = time.time()
        if k in only or not os.path.exists(p): np.save(p, np.array(f(Q), np.float16)); print(k, round(time.time() - t), 'seconds', flush=True)
        if OUT != '-': air += list(np.load(p).astype(np.float32))
    p = os.path.join(TMP, 'marks.npy'); (os.path.exists(p) and 'marks' not in only) or np.save(p, np.array([f(i) for _, n, f in MARKS for i in range(n)], np.float16))
    if OUT != '-': sheet('air', air, 16, (74, 70, 70, 80)); sheet('mark', list(np.load(p).astype(np.float32)), 8, (72, 72, 82, 78)); print([(k, len(np.load(os.path.join(TMP, k + '.npy')))) for k, _ in BOOKS], [(k, n) for k, n, _ in MARKS])
