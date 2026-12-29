"""Builds the close-up cast from the CC0 MakeHuman data in the ara3d-data npm package.
   python3 tools/build-cast.py <ara3d-data/package/assets> assets/cast [ids...]
   Needs numpy and Pillow. Who they are is in tools/cast.py."""
import base64, gzip, io, json, os, struct, sys
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
TY = {'Uint32Array': '<u4', 'Float32Array': '<f4', 'Uint8Array': 'u1', 'Uint16Array': '<u2'}
def load(f):
    d = gzip.decompress(open(SRC + f, 'rb').read()); n = struct.unpack('<I', d[4:8])[0]; h = json.loads(d[8:8 + n]); o = (8 + n + 3) & ~3
    return h['meta'], {a['name']: np.frombuffer(d, TY[a['type']], a['length'], o + a['offset']) for a in h['arrays']}
CAT = json.load(open(SRC + 'catalog.json')); BM, BA = load('base.pack'); TM, TA = load('targets.pack')
BASE = BA['positions'].reshape(-1, 3).astype(np.float64); NV = len(BASE); BODY = 13380
def target(name):
    off, n, s = TM['targets'][name][:3]; q = slice(off, off + n); d = np.zeros((NV, 3)); ax = []
    for c in 'xyz': ax.append(np.cumsum((TA[c + 'lo'][q].astype(np.int32) | (TA[c + 'hi'][q].astype(np.int32) << 8)).astype(np.int16).astype(int)).astype(np.int16) * s)
    d[np.cumsum(TA['idx'][q].astype(np.int64))] = np.stack(ax, 1); return d
BN = [b['name'] for b in BM['bones']]; PAR = {b['name']: b['parent'] for b in BM['bones']}
ORDER = []
def visit(b):
    if b in ORDER or b is None: return
    if PAR[b] in PAR: visit(PAR[b])
    ORDER.append(b)
for b in BN: visit(b)
W = np.zeros((NV, len(BN)))
for i in range(NV):
    a, b = BA['wOff'][i], BA['wOff'][i + 1]; W[i, BA['wBone'][a:b]] += BA['wVal'][a:b]
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
KEEP = ['root', 'spine03', 'spine01', 'neck01', 'head', 'clavicle.L', 'clavicle.R', 'upperarm01.L', 'upperarm01.R', 'lowerarm01.L', 'lowerarm01.R', 'wrist.L', 'wrist.R', 'eye.L', 'eye.R']
RT = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'eyeL', 'eyeR']
def up(b):
    while b not in KEEP: b = PAR.get(b) or 'root'
    return KEEP.index(b)
COL = np.zeros((len(BN), len(KEEP)))
for i, b in enumerate(BN): COL[i, up(b)] = 1
WK = W @ COL; KP = [-1 if k == 'root' else up(PAR[k]) for k in KEEP]
U = 'expression/units/caucasian/'
MORPH = {'blink': {'eye-left-closure': 1, 'eye-right-closure': 1}, 'squint': {'eye-left-slit': 1, 'eye-right-slit': 1}, 'wide': {'eye-left-opened-up': 1, 'eye-right-opened-up': 1},
  'browUp': {'eyebrows-left-up': 1, 'eyebrows-right-up': 1}, 'browDown': {'eyebrows-left-down': 1, 'eyebrows-right-down': 1}, 'worry': {'eyebrows-left-inner-up': 1, 'eyebrows-right-inner-up': 1}, 'cock': {'eyebrows-left-extern-up': 1, 'eyebrows-left-up': .6},
  'open': {'mouth-open': 1}, 'smile': {'mouth-corner-puller': 1}, 'smirk': {'mouth-part-later': 1}, 'frown': {'mouth-depression': 1}, 'oo': {'mouth-pursing': 1}, 'ee': {'mouth-retraction': 1}, 'snarl': {'nose-left-elevation': 1, 'nose-right-elevation': 1, 'mouth-upward-retraction': .7}}
UNITS = {k: sum(target(U + n) * w for n, w in v.items()) for k, v in MORPH.items()}
def rot(ax, a):
    ax = np.asarray(ax, float); ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def shape(c):
    v = BASE.copy(); g, age = c['sex'], c.get('age', 0) # age 0 young .. 1 old
    for eth, w in c['eth'].items():
        v += target(f'macrodetails/{eth}-{g}-young') * w * (1 - age); 
        if age: v += target(f'macrodetails/{eth}-{g}-old') * w * age
    for a, w in (('young', 1 - age), ('old', age)):
        if not w: continue
        for m, x in c.get('build', {'averagemuscle-averageweight': 1}).items(): v += target(f'macrodetails/universal-{g}-{a}-{m}') * w * x
        v += target(f'macrodetails/proportions/{g}-{a}-averagemuscle-averageweight-idealproportions') * w * .7
    for t, w in c.get('face', {}).items():
        for q in ([t] if t in TM['targets'] else [t.replace('/', '/l-', 1), t.replace('/', '/r-', 1)]): v += target(q) * w
    return v
def joints(v): return {b['name']: (v[BM['joints'][b['head']]].mean(0), v[BM['joints'][b['tail']]].mean(0)) for b in BM['bones']}
def pose(v, c):
    J = joints(v); R = {}
    for s, m in (('L', 1), ('R', -1)):
        a, b = J[f'upperarm01.{s}'][0], J[f'wrist.{s}'][0]; d = b - a; cur = np.arctan2(m * d[0], -d[1]); want = np.radians(c.get('arms', 15)); R[f'upperarm01.{s}'] = rot([0, 0, 1], -m * (cur - want)); R[f'clavicle.{s}'] = rot([0, 0, 1], -m * np.radians(3))
        e = J[f'lowerarm01.{s}'][0]; ax = J[f'wrist.{s}'][0] - e; up_ = e - J[f'upperarm01.{s}'][0]; hinge = np.cross(up_, ax); bend = np.arccos(np.clip(up_ @ ax / np.linalg.norm(up_) / np.linalg.norm(ax), -1, 1)); R[f'lowerarm01.{s}'] = rot(hinge, -bend * .55); R[f'lowerarm02.{s}'] = rot(ax, m * np.radians(c.get('twist', -55)))
        for f in (2, 3, 4, 5):
            k = J[f'finger{f}-1.{s}']; dr = k[1] - k[0]; side = J[f'finger5-1.{s}'][0] - J[f'finger2-1.{s}'][0]
            for q, an in ((1, 16), (2, 24), (3, 16)): R[f'finger{f}-{q}.{s}'] = rot(np.cross(np.cross(dr, side), dr), m * -np.radians(an + f * 2))
    M = {}
    for b in ORDER:
        p = M.get(PAR[b], np.eye(4)); L = np.eye(4)
        if b in R: h = J[b][0]; L[:3, :3] = R[b]; L[:3, 3] = h - R[b] @ h
        M[b] = p @ L
    A = np.stack([M[b] for b in BN]); T = np.einsum('vb,bij->vij', W, A); P = np.einsum('vij,vj->vi', T[:, :3, :3], v) + T[:, :3, 3]
    return P, {k: (M[k][:3, :3] @ J[k][0] + M[k][:3, 3]) for k in KEEP}, T[:, :3, :3]
def fit(f, v):
    m, a = load(f); r = a['refs'].reshape(-1, 3); w = a['weights'].reshape(-1, 3).astype(float); o = a['offsets'].reshape(-1, 3); sc = np.array([abs(v[s[0]][i] - v[s[1]][i]) / s[2] if s else 1. for i, s in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    p = np.einsum('vk,vki->vi', w, v[r]) + o * sc; q = np.repeat(np.arange(len(a['faceSizes'])), a['faceSizes']); return m, a, r, w, p
def tris(fs, fv, fu):
    out = []; o = 0; st = np.concatenate([[0], np.cumsum(fs)[:-1]]).astype(int); a = []
    for k in range(2, int(fs.max())): i = st[fs > k]; a.append(np.stack([i, i + k - 1, i + k], 1))
    i = np.concatenate(a); return fv[i], fu[i]
def part(name, pos, uvs, tv, tu, wk, mor, mat):
    key = tv.astype(np.int64).ravel() * 10**6 + tu.ravel(); u, inv = np.unique(key, return_inverse=True); vi, ui = u // 10**6, u % 10**6
    ix = inv.reshape(-1, 3); ix = ix[(ix[:, 0] != ix[:, 1]) & (ix[:, 1] != ix[:, 2]) & (ix[:, 0] != ix[:, 2])]
    _, weld = np.unique(vi, return_inverse=True)
    return dict(name=name, pos=pos[vi], uv=uvs.reshape(-1, 2)[ui], idx=ix, w=wk[vi], weld=weld, morph={k: d[vi] for k, d in mor.items()}, mat=mat)
def tex(f, size, crop=None, dye=None, alpha=False, q=80, fx=None):
    im = Image.open(SRC + 'textures/' + f).convert('RGBA' if alpha else 'RGB')
    if crop: W0, H0 = im.size; im = im.crop((int(crop[0] * W0), int(crop[1] * H0), int(crop[2] * W0), int(crop[3] * H0)))
    if fx: im = fx(im)
    s = size / max(im.size); im = im.resize((max(8, round(im.width * s)), max(8, round(im.height * s))), Image.LANCZOS)
    if dye:
        A = np.asarray(im).astype(float) / 255; rgb = A[..., :3]; L = rgb @ [.3, .59, .11]; m = L[A[..., 3] > .5].mean() if alpha and (A[..., 3] > .5).any() else L.mean(); c = np.array([int(dye[i:i + 2], 16) for i in (1, 3, 5)]) / 255; k = np.clip(L / max(m, .02), 0, 3)[..., None] ** .8; A = A.copy(); A[..., :3] = np.clip(c * k, 0, 1); im = Image.fromarray((A * 255).astype(np.uint8), im.mode)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=4, exact=False); return b.getvalue()
def by(cat, i): return next(x for x in CAT[cat] if x['id'] == i)
def line(p, a, n=26, out=.05):
    # a lining: cloth spans the small bumps of a body, it does not cling to every one of them. Seams and edges stay where they are.
    tv, _ = tris(a['faceSizes'], a['faceVerts'], a['faceUVs']); e = np.concatenate([tv[:, [0, 1]], tv[:, [1, 2]], tv[:, [2, 0]]]); s = np.sort(e, 1); u, cnt = np.unique(s, axis=0, return_counts=True)
    edge = np.zeros(len(p), bool); edge[u[cnt == 1].ravel()] = True; i, j = np.concatenate([u[:, 0], u[:, 1]]), np.concatenate([u[:, 1], u[:, 0]]); deg = np.maximum(np.bincount(i, minlength=len(p)), 1)[:, None]
    k = np.where(edge, 0., 1.); near = k.copy()
    for _ in range(3): near = np.minimum(near, np.bincount(i, weights=near[j], minlength=len(p)) / deg[:, 0])
    k = (k * near)[:, None]; q = p.astype(float).copy(); lap = lambda q: np.stack([np.bincount(i, weights=q[j, d], minlength=len(p)) for d in range(3)], 1) / deg - q
    for _ in range(n): q += .5 * k * lap(q); q -= .47 * k * lap(q)
    fn = np.cross(q[tv[:, 1]] - q[tv[:, 0]], q[tv[:, 2]] - q[tv[:, 0]]); vn = np.stack([sum(np.bincount(tv[:, c], weights=fn[:, d], minlength=len(p)) for c in range(3)) for d in range(3)], 1); vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9)
    return q + vn * k * out
def build(cid, c):
    v = shape(c); P, J, TR = pose(v, c); hy = P[:BODY, 1].max(); parts = []; dead = np.zeros(NV, bool)
    turn = lambda d: np.einsum('vij,vj->vi', TR, d)
    mor = {k: d for k, d in UNITS.items()}
    items = [('outfit', o) for o in ([c['outfit']] if isinstance(c['outfit'], str) else c['outfit'])] + ([('hair', c['hair'])] if c.get('hair') else []) + ([('hat', c['hat'])] if c.get('hat') else [])
    cut = J['root'][1] - 1.2 + c.get('cut', 0)
    def proxy(kind, f, mat, nm):
        m, a, r, w, p = fit(f, P if kind in ('hat', 'hair', 'eyebrows', 'eyelashes', 'eyes', 'teeth') else v)
        if kind in ('outfit',):
            # clothes are fitted in the rest pose, then follow the body
            Tp = np.einsum('vk,vkij->vij', w, TR[r]); q = np.einsum('vk,vki->vi', w, P[r]); base = np.einsum('vk,vki->vi', w, v[r]); p = q + np.einsum('vij,vj->vi', Tp, p - base)
            if c.get('sex') == 'female': p = line(p, a)
        wk = np.einsum('vk,vkj->vj', np.clip(w, 0, None), WK[r]); wk /= np.maximum(wk.sum(1, keepdims=True), 1e-9)
        md = {k: np.einsum('vk,vki->vi', w, d[r]) for k, d in mor.items()}
        if kind == 'eyes': wk[:] = 0; wk[p[:, 0] > 0, RT.index('eyeL')] = 1; wk[p[:, 0] <= 0, RT.index('eyeR')] = 1; md = {}
        if kind == 'outfit': md = {}
        if kind in ('hair', 'hat'): wk[:] = 0; wk[:, RT.index('head')] = 1; md = {}
        if kind == 'teeth': md = {'open': md['open']}
        tv, tu = tris(a['faceSizes'], a['faceVerts'], a['faceUVs']); ok = (p[tv][:, :, 1] > cut).any(1); parts.append(part(nm or kind, p, a['uvs'], tv[ok], tu[ok], wk, md, mat))
        if len(a['deleteVerts']) and kind != 'hat': dead[a['deleteVerts']] = True
    hd = {}
    for kind, i in items:
        cat = {'outfit': 'outfits', 'hair': 'hair', 'hat': 'hats'}[kind]; e = by(cat, i); mt = e['material']; dye = c.get('dye', {}).get(kind)
        al = mt['alpha'] != 'opaque'; src = c['tex'] if kind == 'outfit' and c.get('tex') else mt.get('dye') if dye and mt.get('dye') and os.path.exists(SRC + 'textures/' + mt['dye']) else mt['diffuse']; proxy(kind, e['file'], dict(kind=kind, tex=tex(src, 512 if kind != 'hat' else 256, dye=dye, alpha=al, q=78, fx=c.get('fx', {}).get(kind)), alpha=al, two=mt['doubleSided'], rough=mt['roughness']), None)
    E = by('eyes', c.get('eyes', 'brown')); proxy('eyes', CAT['eyeMesh'], dict(kind='eyes', tex=tex(E['material']['diffuse'], 256, alpha=True, q=88), alpha=True, two=False, rough=.08), None)
    b = by('eyebrows', c.get('brows', 'eyebrow001')); proxy('eyebrows', b['file'], dict(kind='brows', tex=tex(b['material']['diffuse'], 256, alpha=True, dye=c.get('dye', {}).get('brows')), alpha=True, two=True, rough=.8), 'brows')
    b = by('eyelashes', c.get('lashes', 'eyelashes01')); proxy('eyelashes', b['file'], dict(kind='lashes', tex=tex(b['material']['diffuse'], 256, alpha=True), alpha=True, two=True, rough=.8), 'lashes')
    b = CAT['teeth'][0]; proxy('teeth', b['file'], dict(kind='teeth', tex=tex(b['material']['diffuse'], 128), alpha=False, two=False, rough=.4), None)
    fv = BA['faceVerts'].reshape(-1, 4); fu = BA['faceUVs'].reshape(-1, 4); full = dead.copy()
    for _ in range(3): live = ~dead[fv].all(1); near = np.zeros(NV, bool); near[fv[live].ravel()] = True; dead &= ~near
    tuck = full & ~dead; fn = np.zeros((NV, 3)); e1, e2 = P[fv[:, 1]] - P[fv[:, 0]], P[fv[:, 3]] - P[fv[:, 0]]; cr = np.cross(e1, e2)
    for k in range(4): np.add.at(fn, fv[:, k], cr)
    fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9); P = P - fn * tuck[:, None] * .13
    ok = (fv < BODY).all(1) & ~dead[fv].all(1) & (P[fv][:, :, 1] > cut).any(1); fv, fu = fv[ok], fu[ok]
    tv, tu = tris(np.full(len(fv), 4), fv.ravel(), fu.ravel()); uv = BA['uvs'].reshape(-1, 2); uu = uv[np.unique(tu)]; sk = by('skins', c['skin'])['material']; S = sk['diffuse']
    er = np.nonzero((uv[:, 0] > 0))[0]; hx = P[:BODY][P[:BODY][:, 1] > J['head'][1] + .1]; ex = hx[hx[:, 0] > hx[:, 0].max() * .93]; c['_ear'] = [float(x) / 10 for x in (ex[ex[:, 1].argmin()])]
    lo, hi = np.clip(uu.min(0) - .004, 0, 1), np.clip(uu.max(0) + .004, 0, 1); uv2 = (uv - lo) / (hi - lo)
    fxs = (lambda im: paint(im, c['skinfx'], len(cid))) if c.get('skinfx') else None
    im = tex(S, 1024, crop=(lo[0], 1 - hi[1], hi[0], 1 - lo[1]), q=82, fx=None) if not fxs else tex_im(fxs(Image.open(SRC + 'textures/' + S).convert('RGB')), 1024, (lo[0], 1 - hi[1], hi[0], 1 - lo[1]))
    parts.insert(0, part('skin', P, uv2, tv, tu, WK, mor, dict(kind='skin', tex=im, alpha=False, two=False, rough=.55)))
    return write(cid, c, parts, J, [float(lo[0]), float(1 - hi[1]), float(hi[0]), float(1 - lo[1])])
def tex_im(im, size, crop):
    W0, H0 = im.size; im = im.crop((int(crop[0] * W0), int(crop[1] * H0), int(crop[2] * W0), int(crop[3] * H0))); s = size / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); b = io.BytesIO(); im.save(b, 'WEBP', quality=82, method=4); return b.getvalue()
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def paint(im, fx, seed):
    """stubble, make-up, scars and ink, painted on the shared skin layout (the face lies on its side: X runs down the face, V across it)"""
    im = im.resize((2048, 2048)) if im.size != (2048, 2048) else im; A = np.asarray(im).astype(float) / 255; Y, X = np.mgrid[0:2048, 0:2048].astype(float); V = Y - 1058; a = np.abs(V); rng = np.random.default_rng(seed); n = rng.random((2048, 2048)); face = (X > 1300) & (Y > 360) & (Y < 1760)
    lip = np.hypot((X - 1862) / 27, V / 50); mix = lambda A, c, m: A * (1 - m[..., None]) + np.array(c) * m[..., None]; mul = lambda A, c, m: A * (1 - m[..., None] * (1 - np.array(c)))
    for k, v in fx.items():
        if k in ('stubble', 'beard'):
            line = np.interp(a, [0, 58, 100, 165, 235, 262, 300], [1826, 1832, 1872, 1852, 1800, 1716, 1716]); m = smooth(-10, 12, X - line) * (1 - smooth(1955, 2010, X)) * (1 - smooth(262, 300, a)) * smooth(1.0, 1.25, lip) * (1 - .55 * np.exp(-((X - 1893) / 9) ** 2) * (a < 60) * (a > 18)); m = np.where(face, m, 0)
            if k == 'stubble': A = mul(A, [.62, .6, .62], m * v * (.55 + .45 * n))
            else: g = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(1))).astype(float) / 255; A = mix(A, fx.get('hair', [.09, .06, .05]), np.clip(m * v * (.72 + .9 * (g - .5)), 0, .97))
        if k == 'goatee': m = (1 - smooth(.95, 1.12, np.hypot((X - 1882) / 62, V / 78))) * smooth(1.02, 1.25, lip) * face; A = mix(A, fx.get('hair', [.07, .05, .04]), np.clip(m * v * (.7 + .5 * n), 0, .97))
        if k == 'stache': m = (1 - smooth(.8, 1.1, np.hypot((X - 1828) / 13, V / 60))) * face; A = mix(A, fx.get('hair', [.09, .06, .05]), np.clip(m * v * (.7 + .5 * n), 0, .97))
        if k == 'tone': A = np.clip(A * np.array(v), 0, 1)
        if k == 'lips': m = (1 - smooth(.86, 1.08, lip)) * np.clip((A[..., 0] - A[..., 1]) * 6 - .5, .55, 1); L = A.mean(2, keepdims=True); A = A * (1 - m[..., None] * .8) + np.array(v) * (L / .55) * m[..., None] * .8
        if k == 'shadow':
            for s in (-73, 73): m = 1 - smooth(.35, 1.15, np.hypot((X - 1698) / 36, (V - s * 1.06) / 62)); A = A * (1 - m[..., None] * .7) + A * np.array(v) * 1.3 * m[..., None] * .7; e = 1 - smooth(.7, 1.05, np.hypot((X - 1716) / 13, (V - s) / 40)); A = mul(A, [.3, .27, .3], e * .75)
        if k == 'blush':
            for s in (-1, 1): m = 1 - smooth(.1, 1, np.hypot((X - 1795) / 52, (V - s * 145) / 62)); A = mul(A, [1.04, .82, .82], m * v)
        if k == 'bags':
            for s in (-73, 73): m = 1 - smooth(.3, 1, np.hypot((X - 1742) / 18, (V - s) / 46)); A = mul(A, [.78, .66, .7], m * v)
        if k == 'bruise':
            for x, y, r in v: m = 1 - smooth(.2, 1, np.hypot((X - x) / r, (V - y) / r / 1.2)); A = mul(A, [.66, .42, .55], m * .8)
        if k == 'freckles': g = np.asarray(Image.fromarray(((n > .9985) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))).astype(float) / 255 * 9; m = np.clip(g, 0, 1) * (1 - smooth(.4, 1, np.hypot((X - 1775) / 70, V / 210))); A = mul(A, [.74, .58, .5], m * v)
        if k == 'scar':
            for x0, y0, x1, y1 in v: d = np.array([x1 - x0, y1 - y0]); l = np.hypot(*d); t = np.clip(((X - x0) * d[0] + (V - y0) * d[1]) / l / l, 0, 1); q = np.hypot(X - x0 - t * d[0], V - y0 - t * d[1]); A = mul(A, [.8, .55, .55], np.exp(-(q / 5) ** 2)); A = mix(A, [.93, .74, .68], np.exp(-(q / 1.8) ** 2) * .75)
        if k == 'dirt': g = np.asarray(Image.fromarray((rng.random((40, 40)) * 255).astype(np.uint8)).resize((2048, 2048), Image.BICUBIC)).astype(float) / 255; A = mul(A, [.5, .42, .36], smooth(.5, .85, g) * v)
        if k == 'ink':
            from PIL import ImageDraw, ImageFont
            for t in v:
                S = 420; L = Image.new('L', (S, S), 0); d = ImageDraw.Draw(L); q = t['draw']
                if q.startswith('txt:'): f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-BoldItalic.ttf', 74); d.text((S / 2, S / 2), q[4:], font=f, fill=255, anchor='mm')
                elif q == 'tear': d.ellipse((186, 200, 234, 252), fill=255); d.polygon([(190, 214), (230, 214), (210, 150)], fill=255)
                elif q == 'web':
                    for i in range(12): r = i * np.pi / 6; d.line((210, 210, 210 + 190 * np.cos(r), 210 + 190 * np.sin(r)), fill=255, width=5)
                    for rr in (45, 90, 140, 188):
                        P = [(210 + rr * (1 if i % 2 == 0 else .86) * np.cos(i * np.pi / 12), 210 + rr * (1 if i % 2 == 0 else .86) * np.sin(i * np.pi / 12)) for i in range(25)]; d.line(P, fill=255, width=5)
                elif q == 'dice':
                    d.rounded_rectangle((90, 90, 330, 330), 40, outline=255, width=14)
                    for x, y in ((150, 150), (270, 150), (210, 210), (150, 270), (270, 270)): d.ellipse((x - 20, y - 20, x + 20, y + 20), fill=255)
                elif q == 'star': d.polygon([(210 + (180 if i % 2 == 0 else 75) * np.sin(i * np.pi / 5), 210 - (180 if i % 2 == 0 else 75) * np.cos(i * np.pi / 5)) for i in range(10)], fill=255)
                z = t.get('size', 90); L = L.rotate(t.get('rot', 90), resample=Image.BICUBIC).resize((z, z), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7)); M = np.zeros((2048, 2048)); x, y = int(t['x'] - z / 2), int(1058 + t['v'] - z / 2); M[y:y + z, x:x + z] = np.asarray(L) / 255.; A = mix(A, [.1, .13, .17], M * .72)
    return Image.fromarray((np.clip(A, 0, 1) * 255).astype(np.uint8))
def pattern(f, crop, reps):
    def go(im):
        t = Image.open(SRC + 'textures/' + f).convert('RGB').crop(crop); z = im.size[0] // reps; t = t.resize((z, z), Image.LANCZOS); m = Image.new('RGB', (2 * z, 2 * z)); F = Image.FLIP_LEFT_RIGHT; G = Image.FLIP_TOP_BOTTOM; m.paste(t, (0, 0)); m.paste(t.transpose(F), (z, 0)); m.paste(t.transpose(G), (0, z)); m.paste(t.transpose(F).transpose(G), (z, z)); O = Image.new('RGB', im.size)
        for y in range(0, im.size[1], 2 * z):
            for x in range(0, im.size[0], 2 * z): O.paste(m, (x, y))
        return O
    return go
def camo(cols=('#5a6a3c', '#2e3a24', '#8a7a52', '#1c2018')):
    def go(im):
        B = im.convert('RGB'); H = np.asarray(B.convert('HSV')).astype(float) / 255; L = H[..., 2]; O = np.asarray(B).astype(float) / 255; rng = np.random.default_rng(3); z = im.size[0]; f = lambda n, s: np.asarray(Image.fromarray((np.random.default_rng(s).random((n, n)) * 255).astype(np.uint8)).resize((z, z), Image.BICUBIC)).astype(float) / 255; n1, n2, n3 = f(26, 1), f(30, 2), f(34, 5); C = [np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255 for c in cols]; P = np.zeros_like(O) + C[0]; P[n1 > .6] = C[1]; P[n2 > .66] = C[2]; P[n3 > .72] = C[3]; m = (H[..., 1] < .25) & (L > .03) & (L < .6); k = np.clip(L / max(np.median(L[m]), .02), .5, 1.5)[..., None]; O[m] = (P * k)[m]; q = ~m & (L > .03); O[q] = (np.array([.16, .17, .13]) * (.6 + L[..., None]))[q]; return Image.fromarray((np.clip(O, 0, 1) * 255).astype(np.uint8))
    return go
def recolor(rules):
    """rules: (h0,h1,s0,s1,v0,v1, '#rrggbb', keep) recolours whatever matches, keeping its shading; (.., None, k) just scales it"""
    def go(im):
        al = im.getchannel('A') if im.mode == 'RGBA' else None; B = im.convert('RGB'); H = np.asarray(B.convert('HSV')).astype(float) / 255; A = np.asarray(B).astype(float) / 255; O = A.copy(); used = np.zeros(A.shape[:2])
        for h0, h1, s0, s1, v0, v1, col, *g in rules:
            h = H[..., 0]; m = ((h >= h0) & (h <= h1) if h0 <= h1 else (h >= h0) | (h <= h1)) & (H[..., 1] >= s0) & (H[..., 1] <= s1) & (H[..., 2] >= v0) & (H[..., 2] <= v1) & (used < .5); used[m] = 1; q = (m & (H[..., 2] > .03)); q = q if q.any() else m
            if not m.any(): continue
            c = np.array([int(col[i:i + 2], 16) for i in (1, 3, 5)]) / 255; L = H[..., 2]; r = np.clip(L / max(np.median(L[q]), .02), 0, 1.7) ** (g[0] if g else 1); O[m] = (c * r[..., None])[m]
        R = Image.fromarray((np.clip(O, 0, 1) * 255).astype(np.uint8)); R = R.convert('RGBA') if al else R
        if al: R.putalpha(al)
        return R
    return go
def write(cid, c, parts, J, crop):
    # everything in metres, feet-to-head axis up, quantised to 16 bit
    blob = bytearray(); hdr = dict(id=cid, ear=c['_ear'], props=c.get('props', []), **{k: c[k] for k in ('tips', 'glit') if k in c}, bones=RT, parents=KP, joints=[[round(float(x) / 10, 5) for x in J[k]] for k in KEEP], morphs=list(MORPH), crop=crop, parts=[])
    def put(a):
        while len(blob) % 4: blob.append(0)
        o = len(blob); blob.extend(a.tobytes() if hasattr(a, 'tobytes') else a); return [o, len(blob) - o]
    nv = nt = 0
    for p in parts:
        x = p['pos'] / 10; lo, hi = x.min(0), x.max(0); sp = max((hi - lo).max(), 1e-6); q = np.round((x - lo) / sp * 65535).astype('<u2'); n = len(q); nv += n; nt += len(p['idx'])
        o = np.argsort(-p['w'], 1)[:, :2]; w = np.take_along_axis(p['w'], o, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        u = p['uv']; ulo, uhi = u.min(0), u.max(0); us = np.maximum(uhi - ulo, 1e-6); e = dict(name=p['name'], n=n, lo=[float(t) for t in lo], span=float(sp), uvlo=[float(t) for t in ulo], uvspan=[float(t) for t in us], alpha=p['mat']['alpha'], two=p['mat']['two'], rough=p['mat']['rough'], kind=p['mat']['kind'])
        e['pos'] = put(q); e['uv'] = put(np.round((u - ulo) / us * 65535).astype('<u2')); e['idx'] = put(p['idx'].astype('<u2' if n < 65536 else '<u4')); e['skin'] = put(np.concatenate([o.astype('u1'), np.round(w[:, :1] * 255).astype('u1')], 1)); e['weld'] = put(p['weld'].astype('<u2')); e['tex'] = put(p['mat']['tex']); e['morph'] = {}
        for k, d in p['morph'].items():
            d = d / 10; i = np.nonzero(np.abs(d).max(1) > 2e-4)[0]
            if len(i): m = np.abs(d[i]).max(); e['morph'][k] = [float(m), len(i), put(i.astype('<u2')), put(np.round(d[i] / m * 127).astype('i1'))]
        hdr['parts'].append(e)
    h = json.dumps(hdr, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); raw = b'CAST' + struct.pack('<I', len(h)) + h + bytes(blob); z = gzip.compress(raw, 9); open(f'{OUT}{cid}.bin.js', 'w').write('export default "' + base64.b64encode(raw).decode() + '";\n'); print(cid, 'verts', nv, 'tris', nt, 'raw', len(raw) // 1024, 'KB gz', len(z) // 1024, 'KB tex', sum(len(p['mat']['tex']) for p in parts) // 1024, 'KB')
if __name__ == '__main__':
    sys.modules['build'] = sys.modules['__main__']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from cast import CAST
    for k in sys.argv[3:] or CAST: build(k, CAST[k])
