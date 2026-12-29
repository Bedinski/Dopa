"""Builds the people on the street from the CC0 MakeHuman data in the ara3d-data npm package: bodies, clothes, hair and hats cut to the rig of assets/people.glb, all on one texture.
   MESHOPT=<path to meshoptimizer's index.js> python3 tools/build-crowd.py <ara3d-data/package/assets> assets/crowd.bin.js
   Needs numpy, Pillow and node. What there is to wear is in tools/crowd.py, the bodies are in tools/crowd_body.py."""
import base64, hashlib, io, json, os, struct, subprocess, sys, tempfile, time
import numpy as np
from PIL import Image, ImageFilter
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
OUT = sys.argv[2]; import crowd_body as C; B = C.B; from crowd_body import ease, BONES, BI
SIZE, TEX = 2048, B.SRC + 'textures/'; T0 = time.time(); say = lambda *a: print(f'{time.time() - T0:6.1f}s', *a, flush=True)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055); lum = lambda c: c[..., :3] @ np.array([.2126, .7152, .0722])
def pic(f, mode='RGB', size=None): im = Image.open(TEX + f).convert(mode); im = im.resize((size, size), Image.LANCZOS) if size and im.width != size else im; return np.asarray(im).astype(np.float32) / 255
def blur(a, r):
    if a.ndim == 3: return np.stack([blur(a[..., i], r) for i in range(a.shape[2])], 2)
    n = max(int(np.ceil(r * 3)), 1); k = np.exp(-.5 * (np.arange(-n, n + 1) / r) ** 2); k /= k.sum(); a = a.astype(np.float32)
    for ax in (0, 1): q = np.pad(a, [(n, n) if i == ax else (0, 0) for i in range(2)], 'edge'); a = sum(np.take(q, range(i, i + a.shape[ax]), ax) * k[i] for i in range(2 * n + 1)).astype(np.float32)
    return a
def cavity(f, size=1024):
    """folds and seams out of a normal map: creases go dark, ridges go light, and what faces up catches a little sky"""
    n = pic(f, size=size) * 2 - 1; x, y = n[..., 0], n[..., 1]; o = np.zeros_like(x)
    for r, k in ((1, .5), (3, .9), (8, 1.1)): bx, by = blur(x, r), blur(y, r); o += k * r * (np.gradient(bx, axis=1) - np.gradient(by, axis=0))
    return o, blur(y, 2)

# ---------- meshes ----------
def comps(n, tv):
    p = np.arange(n); e = np.concatenate([tv[:, [0, 1]], tv[:, [1, 2]]])
    while True:
        q = p.copy(); np.minimum.at(q, e[:, 0], p[e[:, 1]]); np.minimum.at(q, e[:, 1], q[e[:, 0]]); q = q[q]
        if (q == p).all(): return p
        p = q
def normals(p, t):
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); n = np.stack([sum(np.bincount(t[:, c], f[:, d], len(p)) for c in range(3)) for d in range(3)], 1); return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def links(t): e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); return np.unique(e, axis=0, return_counts=True)
class Net:
    """who sits next to whom, for smoothing and for the distance to the hem"""
    def __init__(self, n, t): u, c = links(t); self.n = n; self.i, self.j = np.concatenate([u[:, 0], u[:, 1]]), np.concatenate([u[:, 1], u[:, 0]]); self.deg = np.maximum(np.bincount(self.i, minlength=n), 1); self.edge = np.zeros(n, bool); self.edge[u[c == 1].ravel()] = True
    def mean(self, q): return np.stack([np.bincount(self.i, q[self.j, d], self.n) for d in range(q.shape[1])], 1) / self.deg[:, None]
    def smooth(self, q, it, k=.5, hold=None):
        h = 1 if hold is None else (1 - hold)[:, None]
        for _ in range(it): q = q + (self.mean(q) - q) * k * h
        return q
    def hem(self, p):
        d = np.where(self.edge, 0., 9.); l = np.linalg.norm(p[self.i] - p[self.j], axis=1)
        o = np.argsort(self.i, kind='stable'); i, j, l = self.i[o], self.j[o], l[o]; st = np.r_[0, np.nonzero(np.diff(i))[0] + 1]
        for _ in range(40): d[i[st]] = np.minimum(d[i[st]], np.minimum.reduceat(d[j] + l, st))
        return d

FV = B.BA['faceVerts'].reshape(-1, 4).astype(int); FU = B.BA['faceUVs'].reshape(-1, 4).astype(int); BUV = B.BA['uvs'].reshape(-1, 2).astype(float)
q = (FV < B.BODY).all(1); BT = np.concatenate([FV[q][:, [0, 1, 2]], FV[q][:, [0, 2, 3]]]); BTU = np.concatenate([FU[q][:, [0, 1, 2]], FU[q][:, [0, 2, 3]]])
class Sex: pass
SEX = {}
def sexes(HEADS):
    for s in ('male', 'female'):
        X = SEX[s] = Sex(); X.shapes = {k: C.Body(s, c) for k, c in C.SHAPES[s].items()}; X.avg = X.shapes['avg']; X.W = C.to_rig(X.avg.p); X.heads = {k: C.Body(s, c) for k, c in HEADS.items() if c['sex'] == s}; X.net = Net(B.NV, BT); say(s, len(X.shapes), 'bodies,', len(X.heads), 'heads')
def drape(p, w, top=1.02, low=None):
    """a skirt hangs from the hips and moves with the legs further down, so knees never poke through"""
    t = ease(top, top - .3, p[:, 1]) * .94; s = ease(-.13, .13, p[:, 0]); o = np.zeros((len(p), len(BONES))); k = ease(.56, .4, p[:, 1]) * .8 if low is None else 0
    o[:, BI['Hips']] = 1 - t; o[:, BI['UpperLegL']] = t * s * (1 - k); o[:, BI['UpperLegR']] = t * (1 - s) * (1 - k); o[:, BI['LowerLegL']] = t * s * k; o[:, BI['LowerLegR']] = t * (1 - s) * k; hi = ease(top - .02, top + .04, p[:, 1])[:, None]; return w * hi + o * (1 - hi)
def hull(pts, n=48):
    """the outline a cloth would make round these points, seen from above"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); u = np.stack([np.sin(a), np.cos(a)], 1); c = np.array([0, (pts[:, 1].min() + pts[:, 1].max()) / 2]); h = ((pts - c) @ u.T).max(0); d = (np.roll(h, -1) - np.roll(h, 1)) / (2 * (a[1] - a[0])); v = np.stack([np.cos(a), -np.sin(a)], 1); return c + u * h[:, None] + v * d[:, None], a

class Piece:
    """name, sex, tri (nt,3) into the points, uv (nt,3,2) with v up, ch (nt) channel names, look (which picture), pts: shape name -> points, W: weights for the rig, gone: base points it covers"""
    def __init__(self, name, sex, pts, tri, uv, ch, look, W, n, low=None, gone=(), kind='wear', **k):
        self.name, self.sex, self.kind = name, sex, kind; use, t = np.unique(tri, return_inverse=True); self.tri = t.reshape(-1, 3); self.pts = {a: p[use] for a, p in pts.items()}; self.W = W[use]; self.use = use; self.uv = uv; self.ch = np.asarray(ch) if not isinstance(ch, str) else np.full(len(tri), ch); self.look, self.n, self.low, self.gone, self.k = look, n, low or max(24, int(n * .2)), np.asarray(gone, int), k; self.avg = self.pts['avg'] if 'avg' in self.pts else next(iter(self.pts.values()))
def cut(tri, p, inside):
    """cuts a mesh along the line where inside(p) changes. Returns the triangles, their corners as (3 weights on the old triangle), the old triangle of each, and the new points as (a, b, how far from a to b)"""
    ok = inside(p); s = ok[tri].sum(1); I = np.eye(3); T, C_, O = [tri[s == 3]], [np.repeat(I[None], (s == 3).sum(), 0)], [np.nonzero(s == 3)[0]]; new = {}; mix = np.nonzero((s == 1) | (s == 2))[0]
    if not len(mix): return T[0], C_[0], O[0], np.zeros((0, 2), int), np.zeros(0)
    e = np.unique(np.sort(np.concatenate([tri[mix][:, [0, 1]], tri[mix][:, [1, 2]], tri[mix][:, [2, 0]]]), 1), axis=0); e = e[ok[e[:, 0]] != ok[e[:, 1]]]; e = np.where(ok[e[:, :1]], e, e[:, ::-1]); lo, hi = np.zeros(len(e)), np.ones(len(e))
    for _ in range(9): h = (lo + hi) / 2; q = inside(p[e[:, 0]] * (1 - h[:, None]) + p[e[:, 1]] * h[:, None]); lo, hi = np.where(q, h, lo), np.where(q, hi, h)
    at = {(a, b): i for i, (a, b) in enumerate(e.tolist())}; n = len(p); t, c, o = [], [], []
    for f in mix:
        v = tri[f]; k = int(np.argmax(ok[v] if s[f] == 1 else ~ok[v])); a, b, d = np.roll([0, 1, 2], -k); g = lambda i, j: (n + at[(v[i], v[j])], I[i] * (1 - lo[at[(v[i], v[j])]]) + I[j] * lo[at[(v[i], v[j])]])
        if s[f] == 1: x, y = g(a, b), g(a, d); t.append([v[a], x[0], y[0]]); c.append([I[a], x[1], y[1]]); o.append(f)
        else: x, y = g(b, a), g(d, a); t += [[x[0], v[b], v[d]], [x[0], v[d], y[0]]]; c += [[x[1], I[b], I[d]], [x[1], I[d], y[1]]]; o += [f, f]
    return np.concatenate(T + [np.array(t)]), np.concatenate(C_ + [np.array(c)]), np.concatenate(O + [np.array(o)]), e, lo
def more(P, e, t): return np.concatenate([P, P[e[:, 0]] * (1 - t[:, None]) + P[e[:, 1]] * t[:, None]])
def under(X, pts, tri, reach=.062):
    """which points of the skin lie right under this cloth, a finger's width in from its edges"""
    v = pts[tri]; g = .009; n = np.clip(np.ceil(np.linalg.norm(v - np.roll(v, 1, 1), axis=2).max(1) / (g * .6)).astype(int), 1, 24); box = set(); lo = pts.min(0) - .1; dim = np.ceil((pts.max(0) + .1 - lo) / g).astype(int) + 2; full = np.zeros(dim, bool)
    for k in np.unique(n): i, j = np.meshgrid(np.arange(k + 1), np.arange(k + 1)); q = i + j <= k; w = np.stack([i[q], j[q], k - i[q] - j[q]], 1) / k; s = np.einsum('sc,tcd->tsd', w, v[n == k]).reshape(-1, 3); full[tuple(((s - lo) / g).astype(int).T)] = True
    f = full.copy()
    for a in range(3): full |= np.roll(f, 1, a) | np.roll(f, -1, a)
    p = X.avg.p[:B.BODY]; m = normals(X.avg.p, BT)[:B.BODY]; hit = np.zeros(B.NV, bool)
    for d in np.arange(-.022, reach, .004): c = np.floor((p + m * d - lo) / g).astype(int); ok = ((c >= 0) & (c < dim)).all(1); c = np.clip(c, 0, dim - 1); hit[:B.BODY] |= ok & full[tuple(c.T)]
    for _ in range(4): hit |= X.net.mean(hit[:, None] * 1.)[:, 0] > .55 # a hole of a point or two is no hole
    return np.nonzero(hit & ~np.bincount(X.net.i, (~hit)[X.net.j], B.NV).astype(bool))[0]
def proxy(src, bodies, sex, take=None, move=None):
    """a MakeHuman garment on every body. take(i, stats) -> channel name or None for each loose part of it"""
    e = next(x for c in ('outfits', 'shoes', 'hair', 'hats') for x in B.CAT[c] if x['id'] == src); pts = {}
    for k, b in bodies.items(): a, r, w, p = C.fit(e['file'], b); pts[k] = p
    tv, tu = B.tris(a['faceSizes'], a['faceVerts'], a['faceUVs']); tv, tu = tv.astype(int), tu.astype(int); ok = (tv[:, 0] != tv[:, 1]) & (tv[:, 1] != tv[:, 2]) & (tv[:, 0] != tv[:, 2]); tv, tu = tv[ok], tu[ok]; uv = a['uvs'].reshape(-1, 2).astype(float)[tu]; first = next(iter(pts.values())); c = comps(len(first), tv); ch = np.full(len(tv), '', object)
    for i, k in enumerate(sorted(np.unique(c), key=lambda k: -(c[tv[:, 0]] == k).sum())):
        t = c[tv[:, 0]] == k; P = first[c == k]; s = dict(n=int(t.sum()), lo=P.min(0), hi=P.max(0), mid=P.mean(0)); ch[t] = (take(i, s) if take else 'top') or ''
    W = np.einsum('vk,vkj->vj', w, SEX[sex].W[r]); W /= np.maximum(W.sum(1, keepdims=True), 1e-9); on = ch != ''
    return e, pts, tv[on], uv[on], ch[on], W, a['deleteVerts'].astype(int)
def shell(sex, inside, off, it=6, bodies=None, first=None):
    """cloth cut out of the skin itself: the part of the body where inside(p) holds, lifted off by off(p) metres and smoothed"""
    X = SEX[sex]; p0 = X.avg.p; tri, c, o, e, t = cut(BT, p0, inside); uv = np.einsum('tcv,tvd->tcd', c, BUV[BTU[o]]); p0 = more(p0, e, t); N = len(p0); net = Net(N, tri); pts = {}; used = np.zeros(N, bool); used[tri.ravel()] = True; wide = lambda q: more(q, e, t)
    for k, b in (bodies or X.shapes).items():
        q = wide(b.p); q = first(q) if first else q; s = net.smooth(q.copy(), it, .5, net.edge * 1.); n = wide(normals(X.net.smooth(b.p.copy(), 5), BT)); n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); d = ((s - q) * n).sum(1); o = off(p0) if callable(off) else np.full(N, off); s = s + n * np.maximum(o - d, 0)[:, None]; pts[k] = np.where(used[:, None], net.smooth(s, 2, .4, net.edge * 1.), q)
    inner = used & ~net.edge
    inner &= ~np.bincount(net.i, (~inner)[net.j], N).astype(bool); return pts, tri, uv, wide(X.W), np.nonzero(inner[:B.NV])[0]
def loft(sex, rows, n=28, a0=0, a1=2 * np.pi, bodies=None, up=0):
    """a skirt: rows of (height, how far off the body, how much wider than that). Goes round from a0 to a1, 0 is the front"""
    X = SEX[sex]; pts = {}; W0 = X.W; body = np.arange(B.BODY); arm = sum(W0[:B.BODY, i] for i, b in enumerate(BONES) if any(k in b for k in ('Arm', 'Wrist', 'Shoulder', 'Index', 'Middle', 'Ring', 'Pinky', 'Thumb'))) < .2; closed = a1 - a0 > 6.28; ang = np.linspace(a0, a1, n + 1)
    for k, b in (bodies or X.shapes).items():
        P = []; q = b.p[:B.BODY][arm]
        for y, o, wide in rows:
            s = q[np.abs(q[:, 1] - max(y, .62)) < .025]; h, a = hull(s[:, [0, 2]]); c = h.mean(0); h = c + (h - c) * (1 + wide); r = h - c; r = r / np.linalg.norm(r, axis=1, keepdims=True); h = h + r * o; P.append(np.stack([np.interp(ang, a, h[:, 0], period=2 * np.pi), np.full(n + 1, y) + up * ((ang - a0) / (a1 - a0)) ** 3 * (rows[0][0] - y), np.interp(ang, a, h[:, 1], period=2 * np.pi)], 1))
        P = np.array(P)
        for _ in range(2): P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25
        pts[k] = P.reshape(-1, 3)
    m = len(rows); g = np.arange(m * (n + 1)).reshape(m, n + 1); a, b_, c, d = g[:-1, :-1].ravel(), g[:-1, 1:].ravel(), g[1:, 1:].ravel(), g[1:, :-1].ravel(); tri = np.concatenate([np.stack([a, d, b_], 1), np.stack([b_, d, c], 1)]); u, v = np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(1, 0, m)); UV = np.stack([u.ravel(), v.ravel()], 1)
    if closed: # the two ends are one line of points
        same = np.arange(m * (n + 1)); same[g[:, -1]] = g[:, 0]; uv = UV[tri]; tri = same[tri]
    else: uv = UV[tri]
    p = pts['avg'] if 'avg' in pts else next(iter(pts.values())); near = np.array([np.argmin(((q0 - SEX[sex].avg.p[:B.BODY]) ** 2).sum(1)) for q0 in p]); return pts, tri, uv, W0[near], []
def solid(parts, bodies, bone):
    """boxes and balls: parts(body) -> list of (points, triangles, uv)"""
    pts = {}
    for k, b in bodies.items():
        P, Tt, U, o = [], [], [], 0
        for p, t, u in parts(b): P.append(p); Tt.append(t + o); U.append(u); o += len(p)
        pts[k] = np.concatenate(P)
    W = np.zeros((o, len(BONES))); W[:, BI[bone] if isinstance(bone, str) else 0] = 1
    if callable(bone): W = bone(next(iter(pts.values())))
    return pts, np.concatenate(Tt), np.concatenate(U), W, []
def ball(c, r, n=10, m=7, cut=np.pi, fx=None):
    """a ball, or the cap of one"""
    a, t = np.meshgrid(np.linspace(0, 2 * np.pi, n + 1), np.linspace(0, cut, m)); q = np.stack([np.sin(t) * np.sin(a), np.cos(t), np.sin(t) * np.cos(a)], -1).reshape(-1, 3); q = q * np.asarray(r); q = fx(q) if fx else q; g = np.arange(m * (n + 1)).reshape(m, n + 1); x, y, z, w = g[:-1, :-1].ravel(), g[:-1, 1:].ravel(), g[1:, 1:].ravel(), g[1:, :-1].ravel(); tri = np.concatenate([np.stack([x, w, y], 1), np.stack([y, w, z], 1)]); U = np.stack([a.ravel() / 2 / np.pi, 1 - t.ravel() / cut], 1); return q + np.asarray(c), tri, U[tri]
def box(c, s, R=np.eye(3), n=8, m=5):
    """a box with round edges"""
    k = lambda q: np.sign(q) * np.abs(q) ** .3; q = ball((0, 0, 0), (1, 1, 1), n, m); p = k(q[0]) * np.asarray(s) / 2 / max(np.abs(k(q[0])).max(), 1e-9); return p @ np.asarray(R).T + np.asarray(c), q[1], q[2]
def tube(path, r, n=8, squash=1.):
    path = np.asarray(path, float); r = np.broadcast_to(r, len(path)); d = np.gradient(path, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); up = np.array([0, 0, 1.]) if abs(d[:, 2]).max() < .9 else np.array([1., 0, 0]); s = np.cross(d, up); s /= np.linalg.norm(s, axis=1, keepdims=True); t = np.cross(s, d); a = np.linspace(0, 2 * np.pi, n + 1); P = (path[:, None] + (s[:, None] * np.cos(a)[None, :, None] + t[:, None] * np.sin(a)[None, :, None] * squash) * r[:, None, None]).reshape(-1, 3); m = len(path); g = np.arange(m * (n + 1)).reshape(m, n + 1); x, y, z, w = g[:-1, :-1].ravel(), g[:-1, 1:].ravel(), g[1:, 1:].ravel(), g[1:, :-1].ravel(); tri = np.concatenate([np.stack([x, y, w], 1), np.stack([y, z, w], 1)]); u, v = np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(1, 0, m)); return P, tri, np.stack([u.ravel(), v.ravel()], 1)[tri]

# ---------- one picture for everybody ----------
def rast(w, h, xy, at, deep=None):
    """paints triangles (nt,3,2 in pixels) that carry values (nt,3,k); where they overlap the deeper value wins"""
    k = at.shape[2]; o = np.zeros((h, w, k), np.float32); z = np.full((h, w), -1e9, np.float32); lo = np.floor(xy.min(1)).astype(int); hi = np.ceil(xy.max(1)).astype(int); e1, e2 = xy[:, 1] - xy[:, 0], xy[:, 2] - xy[:, 0]; det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
    for i in np.nonzero(np.abs(det) > 1e-9)[0]:
        x0, y0, x1, y1 = max(lo[i, 0], 0), max(lo[i, 1], 0), min(hi[i, 0], w), min(hi[i, 1], h)
        if x1 <= x0 or y1 <= y0: continue
        X = np.arange(x0, x1) + .5 - xy[i, 0, 0]; Y = (np.arange(y0, y1) + .5 - xy[i, 0, 1])[:, None]; u = (X * e2[i, 1] - Y * e2[i, 0]) / det[i]; v = (Y * e1[i, 0] - X * e1[i, 1]) / det[i]; m = (u >= -.02) & (v >= -.02) & (u + v <= 1.02)
        if not m.any(): continue
        c = 1 - u - v; d = c * deep[i, 0] + u * deep[i, 1] + v * deep[i, 2] if deep is not None else 0; Z = z[y0:y1, x0:x1]; m &= Z < d + 1e-6 if deep is not None else m
        if not m.any(): continue
        val = c[..., None] * at[i, 0] + u[..., None] * at[i, 1] + v[..., None] * at[i, 2]; o[y0:y1, x0:x1][m] = val[m]; Z[m] = (d[m] if deep is not None else 0)
    return o, z > -1e8
def spread(a, m, it=5):
    """carries the colour of the edge outwards, so nothing foreign bleeds in when the picture gets smaller"""
    a, m = a.copy(), m.copy()
    for _ in range(it):
        s = np.zeros_like(a); c = np.zeros(m.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): q = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * q[..., None]; c += q
        n = ~m & (c > 0); a[n] = s[n] / c[n][:, None]; m |= n
    return a
def noise(p, f, seed=0):
    """soft random blobs in space, 0..1"""
    r = np.random.default_rng(seed).random((32, 32, 32)).astype(np.float32); q = p * f + 100; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + r[(i[..., 0] + a) % 32, (i[..., 1] + b) % 32, (i[..., 2] + c) % 32] * (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
    return o
class Pack:
    """keeps free rectangles and always takes the one that fits best"""
    def __init__(self, w, h): self.free = [(0, 0, w, h)]
    def put(self, w, h):
        best = min(((min(f[2] - w, f[3] - h), f[1], f[0], f) for f in self.free if f[2] >= w and f[3] >= h), default=None)
        if not best: return None
        x, y = best[3][:2]; new = []
        for f in self.free:
            if x >= f[0] + f[2] or x + w <= f[0] or y >= f[1] + f[3] or y + h <= f[1]: new.append(f); continue
            if x > f[0]: new.append((f[0], f[1], x - f[0], f[3]))
            if x + w < f[0] + f[2]: new.append((x + w, f[1], f[0] + f[2] - x - w, f[3]))
            if y > f[1]: new.append((f[0], f[1], f[2], y - f[1]))
            if y + h < f[1] + f[3]: new.append((f[0], y + h, f[2], f[1] + f[3] - y - h))
        self.free = [f for i, f in enumerate(new) if not any(j != i and g[0] <= f[0] and g[1] <= f[1] and g[0] + g[2] >= f[0] + f[2] and g[1] + g[3] >= f[1] + f[3] and (g != f or j < i) for j, g in enumerate(new))]; return x, y
class Ctx: pass
PICS = {}
def source(L):
    k = (L.get('src'), L.get('normal'), L.get('alpha'))
    if k not in PICS: PICS[k] = (pic(L['src'], 'RGBA' if L.get('alpha') else 'RGB', 1024) if L.get('src') else None, cavity(L['normal']) if L.get('normal') else None)
    return PICS[k]
def cells(pieces, LOOKS, dens):
    """groups the islands of every look into rectangles: islands that share a spot in the source picture stay together"""
    out = []
    for look in dict.fromkeys(p.look for p in pieces):
        ps = [p for p in pieces if p.look == look]; uv = np.concatenate([p.uv for p in ps]); own = np.concatenate([np.full(len(p.uv), i) for i, p in enumerate(ps)]); xyz = np.concatenate([p.avg[p.tri] for p in ps])
        key = np.round(uv.reshape(-1, 2), 5); _, w = np.unique(key, axis=0, return_inverse=True); isl = comps(w.max() + 1, w.reshape(-1, 3))[w.reshape(-1, 3)[:, 0]]; ids, isl = np.unique(isl, return_inverse=True); n = len(ids); par = np.arange(n); G = 256; grid = {}
        def root(i):
            while par[i] != i: i = par[i]
            return i
        order = np.argsort(isl, kind='stable'); ends = np.r_[0, np.cumsum(np.bincount(isl, minlength=n))]
        for i in range(n):
            q = uv[order[ends[i]:ends[i + 1]]]; c = np.unique(np.floor(np.concatenate([q.reshape(-1, 2), q.mean(1), (q[:, [0, 1, 2]] * .5 + q[:, [1, 2, 0]] * .5).reshape(-1, 2)]) * G).astype(int), axis=0)
            for x, y in c:
                j = grid.setdefault((x, y), i)
                if root(j) != root(i): par[root(i)] = root(j)
        grp = np.array([root(i) for i in range(n)])[isl]; e1, e2 = xyz[:, 1] - xyz[:, 0], xyz[:, 2] - xyz[:, 0]; A3 = np.linalg.norm(np.cross(e1, e2), axis=1) / 2; u1, u2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; A2 = np.abs(u1[:, 0] * u2[:, 1] - u1[:, 1] * u2[:, 0]) / 2
        for g in np.unique(grp):
            t = grp == g; lo, hi = uv[t].min((0, 1)), uv[t].max((0, 1)); k = np.sqrt(A3[t].sum() / max(A2[t].sum(), 1e-9)) * dens * LOOKS[look].get('dens', 1); sz = np.maximum(np.ceil((hi - lo) * k), 4).astype(int); big = LOOKS[look].get('max', 420); sz = np.minimum(sz, big); out.append(dict(look=look, ps=ps, t=t, own=own, lo=lo, hi=hi, w=int(sz[0]), h=int(sz[1])))
    return out
GUT = 3
def atlas(cl, fixed):
    """finds a place for every cell; fixed: (w, h) blocks that go in first"""
    P = Pack(SIZE, SIZE); at = [P.put(w, h) for w, h in fixed]
    for c in sorted(cl, key=lambda c: -max(c['h'], c['w']) * 4096 - min(c['h'], c['w'])):
        q = P.put(c['w'] + 2 * GUT, c['h'] + 2 * GUT)
        if q is None: return None, P
        c['x'], c['y'] = q[0] + GUT, q[1] + GUT
    return at, P
def bake(c, LOOKS, IMG):
    L = LOOKS[c['look']]; w, h, lo, hi = c['w'], c['h'], c['lo'], c['hi']; W, H = w + 2 * GUT, h + 2 * GUT; src, cav = source(L); span = np.maximum(hi - lo, 1e-6); xy, at = [], []; off = 0
    for i, p in enumerate(c['ps']):
        t = c['t'][c['own'] == i]
        if not t.any(): continue
        n = p.__dict__.setdefault('_n', normals(p.avg, p.tri)); net = p.__dict__.get('_net') or p.__dict__.setdefault('_net', Net(len(p.avg), p.tri)); hem = p.__dict__.setdefault('_hem', net.hem(p.avg)) if '_hem' not in p.__dict__ else p._hem
        if '_ns' not in p.__dict__: p._ns = normals(net.smooth(p.avg.copy(), 14), p.tri)
        T = p.tri[t]; q = (p.uv[t] - lo) / span; q[..., 1] = 1 - q[..., 1]; xy.append(q * [w, h] + GUT); at.append(np.concatenate([p.avg[T], n[T], p._ns[T], hem[T][..., None], p.uv[t], np.repeat((p.ch[t] == p.k.get('alt', '-'))[:, None, None], 3, 1).astype(float)], 2))
        p._cell = p.__dict__.get('_cell', np.zeros((len(p.tri), 3, 2))); p._cell[t] = (q * [w, h] + [c['x'], c['y']]) / SIZE
    o, m = rast(W, H, np.concatenate(xy), np.concatenate(at)); o = spread(o, m, GUT + 2); X = Ctx(); X.p, X.n, X.ns, X.hem, X.uv, X.alt = o[..., :3], o[..., 3:6], o[..., 6:9], o[..., 9], o[..., 10:12], o[..., 12]; X.m = m; X.a = np.ones((H, W), np.float32); X.t = np.ones((H, W), np.float32); r = np.ones((H, W, 3), np.float32)
    def grab(a):
        N = a.shape[0]; e = GUT / np.array([w, h]) * span; bx = ((lo[0] - e[0]) * N, (1 - hi[1] - e[1]) * N, (hi[0] + e[0]) * N, (1 - lo[1] + e[1]) * N); s = max((bx[2] - bx[0]) / W, 1); M = int(s * 3) + 2; x0, y0 = max(int(bx[0]) - M, 0), max(int(bx[1]) - M, 0); q = a[y0:max(int(bx[3]) + M, y0 + 2), x0:max(int(bx[2]) + M, x0 + 2)]; bx = (bx[0] - x0, bx[1] - y0, bx[2] - x0, bx[3] - y0); q = blur(q, s * .45) if s > 1.2 else q; f = lambda q: np.asarray(Image.fromarray(np.ascontiguousarray(q).astype(np.float32), 'F').transform((W, H), Image.EXTENT, bx, Image.BILINEAR)); return np.stack([f(q[..., i]) for i in range(q.shape[2])], 2) if a.ndim == 3 else f(q)
    X.grab = grab
    if src is not None:
        s = np.clip(grab(src), 0, 1); X.src = s; X.raw = lin(s[..., :3]); l = lum(X.raw)
        if L.get('alpha'): X.a = np.clip(s[..., 3] * L.get('thick', 1), 0, 1)
        ok = m & (X.a > .5); mode = L.get('mode', 'shade'); med = np.median(X.raw[ok], 0) if ok.any() else np.ones(3); ml = max(float(np.median(l[ok])) if ok.any() else .5, 1e-3); X.l = l / ml
        if mode == 'shade': r = np.repeat((np.maximum(l, 1e-4) / ml)[..., None] ** L.get('con', .8), 3, 2)
        elif mode == 'hue': r = X.raw / np.maximum(med if L.get('med', 1) else L['white'], 1e-3)
        elif mode == 'none': pass
        elif mode == 'raw': r = X.raw; X.t[:] = 0
    X.r = r.astype(np.float32); f = np.ones((H, W), np.float32)
    if cav is not None: k = np.clip(grab(cav[0]) * L.get('cav', 2.2), -.6, .5); f = f * (1 + k) * (1 + grab(cav[1]) * L.get('up', .25))
    d = X.n - X.ns; f = f * np.clip(1 + (d[..., 1] * .75 + d[..., 2] * .25 * np.sign(X.ns[..., 2] + 1e-6)) * L.get('fold', .7), .45, 1.6); f = f * (1 - L.get('edge', .28) * np.exp(-(X.hem / .006) ** 2)); f = f * (1 + (np.random.default_rng(len(c['look']) + w).random((H, W)) - .5) * L.get('grain', .1)); X.f = f
    if L.get('paint'): L['paint'](X)
    r = X.r * X.f[..., None]; raw = X.t[..., None] < .5; tex = srgb(np.clip(np.where(raw, X.r * (X.f[..., None] if not L.get('flat') else 1), r / 2), 0, 1)); al = np.where(X.a > .5, .5 + .5 * X.t, X.a * .5 / .5 * .5) if not L.get('hair') else X.a
    IMG[c['y'] - GUT:c['y'] + h + GUT, c['x'] - GUT:c['x'] + w + GUT] = np.concatenate([tex, al[..., None]], 2)

# ---------- heads ----------
def visible(p, t, res=420, dirs=((0, 0), (.8, 0), (1.6, 0), (2.4, 0), (3.14, 0), (-.8, 0), (-1.6, 0), (-2.4, 0), (0, .9), (1.6, .9), (3.14, .9), (-1.6, .9), (0, -.6), (3.14, -.6))):
    """which triangles anybody could ever see"""
    key = os.environ.get('CACHE') and os.path.join(os.environ['CACHE'], 'v' + hashlib.md5(np.round(p, 4).tobytes() + t.tobytes()).hexdigest() + '.npy')
    if key and os.path.exists(key): return np.load(key)
    c = p[np.unique(t)]; mid = (c.min(0) + c.max(0)) / 2; k = res / np.linalg.norm(c.max(0) - c.min(0)); see = np.zeros(len(t), bool); ids = np.repeat(np.arange(len(t))[:, None, None], 3, 1).astype(float) + 1
    for a, e in dirs:
        q = p - mid; x = q[:, 0] * np.cos(a) - q[:, 2] * np.sin(a); z = q[:, 0] * np.sin(a) + q[:, 2] * np.cos(a); y = q[:, 1] * np.cos(e) - z * np.sin(e); d = z * np.cos(e) + q[:, 1] * np.sin(e); o, m = rast(res, res, np.stack([x * k + res / 2, res / 2 - y * k], 1)[t], ids, d[t]); see[np.unique(np.round(o[..., 0][m]).astype(int)) - 1] = True
    if key: np.save(key, see)
    return see
neck = lambda p: p[..., 1] + .45 * (p[..., 2] + .02) - 1.3 * np.maximum(np.abs(p[..., 0]) - .055, 0) # height along the neck: the slope of the shoulders is not part of it
def under_wear(p): return ((p[..., 1] > .815 + .35 * np.maximum(np.abs(p[..., 0]) - .06, 0)) & (p[..., 1] < .965) & (np.abs(p[..., 0]) < .22)).all(1) # nobody is naked under a skirt
def is_head(p): m = p.mean(1); return (neck(m) > 1.462) & (np.abs(m[:, 0]) < .13)
CELL, SS = 192, 2
def head_piece(sex, n):
    """the head with its eyes. Its picture is the head unrolled round its axis, most of it given to the face; every face has its own"""
    X = SEX[sex]; b = X.avg; p = b.p; sel = is_head(p[BT]); t, tu = BT[sel], BTU[sel]; e = (b.P.eye['L'] + b.P.eye['R']) / 2; a, r, w, _ = C.fit('proxies/eyes_low-poly.pack', b); et, eu = B.tris(a['faceSizes'], a['faceVerts'], a['faceUVs']); et, eu = et.astype(int), eu.astype(int); bodies = dict(X.shapes, **X.heads); ey = {k: C.fit('proxies/eyes_low-poly.pack', q)[3] for k, q in bodies.items()}; euv = a['uvs'].reshape(-1, 2).astype(float); q = ey['avg']; f = normals(q, et)[et].mean(1)[:, 2] > .15; et, eu = et[f], eu[f]
    P = {k: np.concatenate([o.p, ey[k]]) for k, o in bodies.items()}; T = np.concatenate([t, et + B.NV]); SU = np.concatenate([BUV[tu], euv[eu]]); kind = np.r_[np.zeros(len(t)), np.ones(len(et))]; see = visible(P['avg'], T); T, SU, kind = T[see], SU[see], kind[see]; q = P['avg']
    y0, y1 = q[T][..., 1].min() - .004, q[T][..., 1].max() + .004; ax = np.array([0, 0, e[2] - .085])
    def roll(q): d = q - ax; g = np.arctan2(d[..., 0], d[..., 2]); s = np.abs(g) / np.pi; u = np.where(s < .5, 1.5 * s, .75 + .5 * (s - .5)); return g, u * np.sign(g) * .5 + .5, (q[..., 1] - y0) / (y1 - y0), np.hypot(d[..., 0], d[..., 2])
    def unroll(tri): # a triangle that crosses the back of the head has to pick a side
        g, u, v, r = roll(q[tri]); cross = (g.max(1) - g.min(1)) > np.pi; mid = np.where(np.abs(g).max(1) == g.max(1), 1, -1); flip = cross[:, None] & (np.sign(g) != mid[:, None]); u = np.where(flip, np.where(mid[:, None] > 0, 1., 0.), u); return np.stack([u, v], 2), r
    uv, deep = unroll(T); S = CELL * SS; xy = np.stack([uv[..., 0] * S, (1 - uv[..., 1]) * S], 2); o, m = rast(S, S, xy, np.concatenate([np.repeat(kind[:, None, None], 3, 1), SU, q[T]], 2), deep + .004 * kind[:, None]); hair = q[:, 1] - e[1] - np.interp(np.abs(np.arctan2(q[:, 0], q[:, 2] - ax[2])), [0, .7, 1.0, 1.25, 1.6, 1.9, 2.4, np.pi], [.068, .064, .05, .024, .02, -.03, -.058, -.062]); W = np.concatenate([X.W, np.eye(len(BONES))[np.full(len(ey['avg']), BI['Head'])]]); rim = ease(1.52, 1.468, neck(q)); rim[B.NV:] = 0
    pc = Piece('head', sex, P, T, uv, 'skin', 'face', W, n, kind='head'); pc.scalp = (hair[pc.use] > 0).astype(np.uint8); pc.rim = rim[pc.use]; net = Net(len(pc.use), pc.tri); pc.lock = net.edge & (pc.use < B.NV) & (pc.avg[:, 1] < 1.53); pc.roll = roll; pc.map = (o, m); pc.unroll = unroll; pc.q = q; pc.S = S; return pc
def painted(f, fx):
    """the skin with everything on it. CACHE=<folder> keeps the result, painting is the slow part"""
    k = os.environ.get('CACHE') and os.path.join(os.environ['CACHE'], hashlib.md5((f + repr(fx)).encode()).hexdigest() + '.png')
    if k and os.path.exists(k): im = Image.open(k)
    else:
        im = B.paint(Image.open(TEX + f).convert('RGB'), fx, 5).resize((1100, 1100), Image.LANCZOS)
        if k: im.save(k)
    return np.asarray(im).astype(np.float32) / 255
def face(pc, c):
    """one unrolled face: skin with its stubble, brows and eyes, as light and shade on top of whatever colour the skin gets"""
    o, m = pc.map; S = pc.S; f = B.by('skins', c['skin'])['material']['diffuse']
    s = painted(f, c.get('skinfx', {})); ef = B.by('eyes', c.get('eyes', 'brown'))['material']['diffuse']; E = pic(ef, 'RGBA', 256)
    def look(a, u, v): N = a.shape[0]; x, y = np.clip(u * N - .5, 0, N - 1.001), np.clip((1 - v) * N - .5, 0, N - 1.001); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[..., None], (y - j)[..., None]; return (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy
    col = lin(look(s, o[..., 1], o[..., 2])); eye = o[..., 0] > .5; p = o[..., 3:6]; e = (SEX[pc.sex].avg.P.eye['L'] + SEX[pc.sex].avg.P.eye['R']) / 2; cheek = m & ~eye & (p[..., 2] > e[2] - .03) & (np.abs(p[..., 1] - (e[1] - .035)) < .02) & (np.abs(p[..., 0]) > .025); med = np.median(col[cheek], 0); r = col / np.maximum(med, 1e-3); k = ease(1.545, 1.5, p[..., 1])[..., None]; r = r * (1 - k) + k; l = np.maximum(lum(r), 1e-4)[..., None]; r = l * (r / l) ** (.75 if lum(med) > .12 else .2 + .35 * ease(.3, .9, l)); r = r / np.maximum(1, r.max(2, keepdims=True) / 2); t = np.ones(m.shape, np.float32); lo = blur(np.where(m, lum(r), 1.).astype(np.float32), 9 * SS); r = r / (np.maximum(lo, .05)[..., None] ** (.8 * ease(e[1] + .012, e[1] + .04, p[..., 1])[..., None]))
    ec = lin(look(E, o[..., 1], o[..., 2])[..., :3]); r[eye] = np.clip(ec[eye] * [.62, .6, .6], 0, .6); t[eye] = 0
    b = B.by('eyebrows', c.get('brows', 'eyebrow001')); av = SEX[pc.sex].avg
    for fl, tx, dark, lim in ((b['file'], b['material']['diffuse'], [.16, .13, .12], 1.), (B.by('eyelashes', c.get('lashes', 'eyelashes01'))['file'], B.by('eyelashes', c.get('lashes', 'eyelashes01'))['material']['diffuse'], [.1, .08, .08], .8)):
        a, _, _, q = C.fit(fl, av); q = q + np.array([0, 1, 0]) * ((.002 + .003 * ease(.036, .01, np.abs(q[:, 0])))[:, None] if lim == 1. else 0); bt, bu = B.tris(a['faceSizes'], a['faceVerts'], a['faceUVs']); bt = bt.astype(int); g, u, v, d = pc.roll(q[bt]); oo, mm = rast(S, S, np.stack([u * S, (1 - v) * S], 2), a['uvs'].reshape(-1, 2).astype(float)[bu.astype(int)]); al = (look(pic(tx, 'RGBA', 512)[..., 3:], oo[..., 0], oo[..., 1])[..., 0] * mm * lim)[..., None]; r = r * (1 - al) + r * np.array(dark) * al
    z = 1 - .3 * np.exp(-((p[..., 1] - (e[1] - .125)) / .02) ** 2) * (p[..., 2] > e[2] - .1); r = r * z[..., None] # shade under the chin
    raw = t[..., None] < .5; x = srgb(np.clip(np.where(raw, r, r / 2), 0, 1)); x = np.concatenate([x, (.5 + .5 * t)[..., None]], 2); x = spread(x, m, 6); x = x.reshape(CELL, SS, CELL, SS, 4).mean((1, 3)); k = 16; w = (.5 - np.arange(k) / k / 2)[None, :, None]; a_, b_ = x[:, :k].copy(), x[:, ::-1][:, :k].copy(); x[:, :k] = a_ * (1 - w) + b_ * w; x[:, ::-1][:, :k] = b_ * (1 - w) + a_ * w; return x, float(lum(med)), med

# ---------- together ----------
def wedges(p, uvn):
    """points that carry one place, one spot on the picture and one colour channel each"""
    ch = np.array([CH.index(c) if c in CH else 0 for c in p.ch]); k = np.concatenate([p.tri.reshape(-1, 1), np.round(uvn.reshape(-1, 2) * 65535).astype(np.int64), np.repeat(ch, 3)[:, None]], 1); u, i = np.unique(k, axis=0, return_inverse=True); return u[:, 0], u[:, 1:3], u[:, 3], i.reshape(-1, 3)
CH = ['skin', 'hair', 'top', 'top2', 'pants', 'pants2', 'shoe', 'sole', 'acc', 'eye', 'metal', 'hat']
def main():
    import crowd as W; sexes(W.HEADS); only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
    P = W.wardrobe() + W.hairs(); say(len(P), 'things to wear'); names = [p.sex + p.name for p in P]; assert len(set(names)) == len(names), 'two things with one name'
    if only: P = [p for p in P if p.name in only]
    for p in P:
        if len(p.tri) > 2500 and p.kind == 'wear': q = visible(p.avg, p.tri, 360); p.tri, p.uv, p.ch = p.tri[q], p.uv[q], p.ch[q]
    H = {s: head_piece(s, n) for s, n in (('male', 720), ('female', 720))}
    for s in H:
        X = SEX[s]; sel = ~is_head(X.avg.p[BT]); P.append(Piece('skin', s, {k: b.p for k, b in X.shapes.items()}, BT[sel], BUV[BTU[sel]], np.where(under_wear(X.avg.p[BT[sel]]), 'acc', 'skin'), 'skin_' + s[0], X.W, 1750, low=440, kind='skin')); p = P[-1]; p.lock = Net(len(p.use), p.tri).edge & (p.avg[:, 1] > 1.4)
    say('heads unrolled'); IMG = np.ones((SIZE, SIZE, 4), np.float32); IMG[..., :3] = srgb(np.array(.5)); ids = [(s, k) for s in H for k in SEX[s].heads]; d = float(os.environ.get('DENS', 262)); cl = cells(P, W.LOOKS, d)
    while True:
        at, pk = atlas(cl, [(CELL, CELL)] * len(ids))
        if at: break
        d *= .98; cl = cells(P, W.LOOKS, d)
    say('density', round(d), 'pixels a metre,', len(cl), 'cells'); faces = {'male': [], 'female': []}
    for (s, k), (x, y) in zip(ids, at): im, tone, med = face(H[s], W.HEADS[k]); IMG[y:y + CELL, x:x + CELL] = im; faces[s].append(dict(id=k, at=[x, y], tone=round(tone, 4), age=W.HEADS[k].get('age', 0)))
    say('faces painted')
    for c in cl: bake(c, W.LOOKS, IMG)
    say('cloth baked'); P += list(H.values()); jobs, blob = [], bytearray()
    def put(a): o = len(blob); blob.extend(a.tobytes()); blob.extend(b'\0' * (-len(blob) % 4)); return o
    for p in P:
        p._uv = p.uv if p.kind == 'head' else p._cell; uvn = np.stack([p._uv[..., 0], 1 - p._uv[..., 1]], 2) if p.kind == 'head' else p._uv; p.w = wedges(p, np.clip(uvn, 0, 1)); vi, uq, ch, ix = p.w; N = normals(p.avg, p.tri); lock = getattr(p, 'lock', np.zeros(len(p.avg), bool)); e3 = 1.; jobs.append(dict(v=len(vi), t=len(ix), n=p.n, low=p.low, hair=p.kind == 'hair', pos=put(p.avg[vi].astype('<f4')), att=put(np.concatenate([N[vi], uq / 65535 * (1 if p.kind == 'head' else 8)], 1).astype('<f4')), idx=put(ix.astype('<u4')), lock=put(lock[vi].astype(np.uint8))))
    with tempfile.TemporaryDirectory() as td:
        json.dump(jobs, open(td + '/a.json', 'w')); open(td + '/a.bin', 'wb').write(blob); R = json.loads(subprocess.run(['node', HERE + '/crowd-lod.mjs', td + '/a.json', td + '/a.bin', td + '/b.bin'], check=True, capture_output=True, text=True).stdout); L = np.fromfile(td + '/b.bin', '<u4')
    say('simplified'); out = bytearray(); hdr = dict(size=SIZE, cell=CELL, joints={}, shapes={s: list(C.SHAPES[s]) for s in H}, faces=faces, pieces=[]); o = 0
    def add(a): q = len(out); out.extend(a.tobytes()); out.extend(b'\0' * (-len(out) % 4)); return q
    skin = {p.sex: p for p in P if p.kind == 'skin'}
    for p, (nm, nl) in zip(P, R):
        mid, low = L[o:o + nm], L[o + nm:o + nm + nl]; o += nm + nl; vi, uq, ch, _ = p.w; use, ix = np.unique(np.concatenate([mid, low]), return_inverse=True); p.keep = p.use[vi[use]]; V = {k: q[vi[use]] for k, q in p.pts.items()}; a = V.pop('avg'); lo = a.min(0); sc = float((a.max(0) - lo).max()) / 65535; J = dict(n=p.name, s=p.sex[0], k=p.kind, v=len(use), m=int(nm), l=int(nl), lo=[round(float(x), 5) for x in lo], sc=sc)
        q = np.round((a - lo) / sc).astype('<u2'); J['p'] = add(q); base = q * sc + lo; J['uv'] = add(uq[use].astype('<u2')); w = p.W[vi[use]]; top = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, top, 1); ww = ww / ww.sum(1, keepdims=True); wi = np.floor(ww * 255 + .5).astype(int); wi[:, 0] += 255 - wi.sum(1); J['b'] = add(np.where(wi > 0, top, 0).astype(np.uint8)); J['w'] = add(wi.astype(np.uint8)); J['c'] = add(ch[use].astype(np.uint8)); J['i'] = add(ix.astype('<u2')); J['sh'] = list(V)
        D = [q - base for q in V.values()]; mx = max([np.abs(d).max() for d in D] + [1e-4]) / 127; J['ds'] = float(mx); J['d'] = add(np.concatenate([np.round(d / mx).astype(np.int8) for d in D]) if D else np.zeros(0, np.int8))
        if p.kind == 'head': J['rim'] = add(np.round(p.rim[vi[use]] * 255).astype(np.uint8)); J['hl'] = add(p.scalp[vi[use]])
        hdr['pieces'].append(J); p.J = J
    for p in P:
        if p.kind == 'wear' and len(p.gone): h = np.nonzero(np.isin(skin[p.sex].keep, p.gone))[0]; p.J['g'] = [add(h.astype('<u2')), len(h)]
    A = SEX['male'].avg.P.at; B2 = {}
    for S, m in (('L', 1), ('R', -1)):
        x = lambda v: [round(float(v[0]) * m, 4), round(float(v[1]), 4), round(float(v[2]), 4)]; B2['UpperArm' + S], B2['LowerArm' + S], B2['Wrist' + S] = x(C.SHO), x(C.ELB), x(C.WRI)
        for f, nme in ((2, 'Index'), (3, 'Middle'), (4, 'Ring'), (5, 'Pinky')):
            B2[f'{nme}1{S}'] = x(C.WRI + [.03, 0, 0])
            for q in (1, 2, 3): B2[f'{nme}{q + 1}{S}'] = x(A[f'{f}-{q}L'])
        for q in (1, 2, 3): B2[f'Thumb{q}{S}'] = x(A[f'1-{q}L'])
    B2['Neck'] = [0, 1.51, -.02]; B2['Head'] = [0, 1.595, .0]; hdr['joints'] = B2; q8 = np.clip(IMG * 255 + .5, 0, 255).astype(np.uint8); im = Image.fromarray(q8, 'RGBA'); bio = io.BytesIO(); im.save(bio, 'WEBP', quality=int(os.environ.get('Q', 82)), method=6, exact=True, alpha_quality=80); hdr['pic'] = [add(np.frombuffer(bio.getvalue(), np.uint8)), len(bio.getvalue())]
    h = json.dumps(hdr, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); raw = struct.pack('<I', len(h)) + h + bytes(out); open(OUT, 'w').write('export default "' + base64.b64encode(raw).decode() + '";\n')
    if os.environ.get('DUMP'): open(os.environ['DUMP'] + '.bin', 'wb').write(raw); im.save(os.environ['DUMP'] + '.png')
    say('written', len(raw), 'bytes, picture', len(bio.getvalue()), 'triangles', {f"{p['s']}:{p['n']}": (p['m'] // 3, p['l'] // 3) for p in hdr['pieces']})
if __name__ == '__main__': main()
