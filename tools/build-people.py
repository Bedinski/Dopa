"""The people of the game: cuts the avatars of the Microsoft Rocketbox library down to what a phone can draw by the dozen.

The library is MIT licensed, Copyright (c) 2020 Microsoft: https://github.com/microsoft/Microsoft-Rocketbox
Only its adults are used. Everybody is split into a body and a head, so that they can be mixed (all men share one skeleton, so do all women):

  PYTHONPATH=<path with bpy> python3 tools/build-people.py <path to microsoft-rocketbox> [id ...]

makes assets/people/<id>.bin: two meshes of the body, two of the head with its hair, and four small pictures.
With `close` before the ids it makes assets/cast/<id>.bin: the same person for conversations, with everything the library has and a face that moves.
A picture's alpha says where cloth may take another colour (body) or where a strand of hair ends (hair).
"""
import bpy, bmesh, glob, io, json, os, re, struct, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, f'{HERE}/tools')
from rocketbox import BONES, C, FINGERS, REST, SRC, unit, frame_t  # noqa: E402

KIND = {'Male_Adult': 'm', 'Female_Adult': 'f', 'Female_Party': 'fp', 'Business_Male': 'bm', 'Business_Female': 'bf', 'Police_Male': 'pm', 'Police_Female': 'pf', 'Security_Male': 'gm', 'Security_Female': 'gf', 'Sports_Male': 'sm', 'Sports_Female': 'sf',
        'Military_Male': 'am', 'Construction_Male': 'cm', 'Delivery_Male': 'dm', 'Medical_Male': 'dr', 'Medical_Female': 'nf', 'Wood_Male': 'wm', 'Chef_Female': 'kf'}
idof = lambda n: KIND[n[:-3]] + str(int(n[-2:]))
NEAR, FAR = (3000, 2100), (620, 330)  # triangles of body and head
HANDS = 0.36  # this part of them belongs to the hands
FINGER = {'Finger0': 'Thumb1', 'Finger01': 'Thumb2', 'Finger02': 'Thumb2', 'Finger1': 'Index1', 'Finger11': 'Index2', 'Finger12': 'Index2', **{f'Finger{a}': 'Ring1' for a in '234'}, **{f'Finger{a}{b}': 'Ring2' for a in '234' for b in '12'}}
BACK = {v: k for k, v in SRC.items()}


def bone_of(name):
    """which of the game's bones a bone of the library belongs to. Everything in a face is the head"""
    n = name.replace('Bip01 ', '')
    if n in BACK: return BONES.index(BACK[n])
    m = re.match(r'([LR]) (Finger\d+)$', n)
    return BONES.index(FINGER[m[2]] + m[1]) if m else BONES.index('Head')


def pic(path, size):
    return np.asarray(Image.open(path).resize((size, size), Image.LANCZOS)).astype(float) / 255


def cover(uvs, size):
    """where a picture is used at all"""
    im = Image.new('L', (size, size)); d = ImageDraw.Draw(im)
    for t in uvs: d.polygon([(u * size, (1 - v) * size) for u, v in t], fill=255, outline=255)
    return np.asarray(im) > 0


def spill(a, m):
    """run the colours at the edge of the used parts out into the rest, or the seams go dark from afar"""
    a = a * m[..., None]; w = m.astype(float); L = [(a, w)]
    while L[-1][1].shape[0] > 1:
        a, w = L[-1]; q = lambda x: (x[::2, ::2] + x[1::2, ::2] + x[::2, 1::2] + x[1::2, 1::2]) / 4
        L.append((q(a), q(w)))
    o = L[-1][0] / np.maximum(L[-1][1], 1e-9)[..., None]
    for a, w in L[-2::-1]: o = np.repeat(np.repeat(o, 2, 0), 2, 1); f = np.minimum(1, w)[..., None]; o = np.where(f > 0, a / np.maximum(w, 1e-9)[..., None], o) * f + o * (1 - f)
    return o


def webp(a, q, alpha=None):
    a = np.clip(a * 255 + 0.5, 0, 255).astype('u1')
    if alpha is not None: a = np.dstack([a, np.clip(alpha * 255 + 0.5, 0, 255).astype('u1')])
    b = io.BytesIO(); Image.fromarray(a).save(b, 'webp', quality=q, method=6, exact=True); return b.getvalue()


# what a face can do, made of the library's own expressions: {name of ours: {theirs: how much}}
FACE = {
    'blink': {'AK_09': 1, 'AK_10': 1}, 'squint': {'AK_19': 1, 'AK_20': 1, 'AK_07': 0.5, 'AK_08': 0.5}, 'wide': {'AK_21': 1, 'AK_22': 1}, 'browUp': {'AK_03': 0.8, 'AK_04': 1, 'AK_05': 1}, 'browDown': {'AK_01': 1, 'AK_02': 1}, 'worry': {'AK_03': 1.1, 'AK_01': 0.25, 'AK_02': 0.25}, 'cock': {'AK_04': 1.2},
    'open': {'AK_25': 1}, 'smile': {'AK_44': 1, 'AK_45': 1, 'AK_07': 0.35, 'AK_08': 0.35}, 'smirk': {'AK_44': 1, 'AK_28': 0.6, 'AK_07': 0.3}, 'frown': {'AK_30': 1, 'AK_31': 1, 'AK_43': 0.3}, 'snarl': {'AK_50': 1, 'AK_51': 1, 'AK_48': 0.6, 'AK_49': 0.6}, 'press': {'AK_36': 1, 'AK_37': 1},
    'aa': {'AA_VI_10': 1}, 'ee': {'AA_VI_12': 1}, 'eh': {'AA_VI_11': 1}, 'oh': {'AA_VI_13': 1}, 'oo': {'AA_VI_14': 1}, 'mm': {'AA_VI_01': 1}, 'ff': {'AA_VI_02': 1}, 'ss': {'AA_VI_07': 1}, 'ch': {'AA_VI_06': 1}, 'll': {'AA_VI_08': 1},
    'lookL': {'AU_61': 1}, 'lookR': {'AU_62': 1}, 'lookU': {'AU_63': 1}, 'lookD': {'AU_64': 1}, 'kiss': {'AK_38': 1},
}


def half(a): return (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4


class Who:
    """one avatar as numpy arrays: corners, their place in the picture, what they hang on"""
    def __init__(s, path, fine=False):
        s.dir = path; s.fine = fine; s.name = os.path.basename(path); s.id = idof(s.name); bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f'{path}/Export/{s.name}{"_facial" * fine}.fbx')
        s.ob = [o for o in bpy.data.objects if o.type == 'MESH' and 'hipoly' in o.name][0]; me = s.ob.data; s.moves = {}
        if fine:  # every expression as how far it moves each corner
            K = me.shape_keys.key_blocks; W = np.array(s.ob.matrix_world)[:3, :3]; g = lambda k: np.array([v.co for v in k.data]); base = g(K['Basis']); by = {re.match(r'[A-Z]+_(VI_)?\d+', k.name)[0]: k for k in K if re.match(r'[A-Z]+_(VI_)?\d+$|[A-Z]+_(VI_)?\d+_[A-Za-z]', k.name) and not re.match(r'AU_\d+_[LR]_', k.name)}
            for n, q in FACE.items(): s.moves[n] = sum(w * (g(by[k]) - base) for k, w in q.items()) @ W.T @ C.T
            s.eyes = {g.index for g in s.ob.vertex_groups if g.name in ('Bip01 LEye', 'Bip01 REye')}; s.ob.shape_key_clear(); me = s.ob.data
        s.sex = 'f' if '_Female' in '_' + s.name else 'm'; s.mats = [m.name.split('_')[-1].split('.')[0].replace('equpiment', 'equipment') for m in me.materials]; pre = me.materials[0].name.split('_')[0]
        s.tex = {(k, c): sorted(glob.glob(f'{path}/Textures/{pre}_{k}_{c}*.tga'))[:1] for k in s.mats for c in ('color', 'normal', 'specular')}; s.tex = {k: v[0] for k, v in s.tex.items() if v}
        # what they carry has pictures of its own: hats go next to the hair, two things on the belt next to the clothes
        s.hat = [k for k in s.mats if k in ('helmet', 'hat')][:1]; s.kit = [k for k in s.mats if k in ('equipment', 'tools', 'stetoskop', 'pistol')][:2]
        # a bare chest is part of the head in these files: give it to the body, so that any head fits
        s.chest = SPEC['fix'].get(s.id, {}).get('chest', 0); s.kit += ['head'] if s.chest else []; s.up = np.array(s.ob.matrix_world)

    def at(s, k, u, v, body=False):
        """where a corner lands in the picture its part has in the game"""
        if not body and (k in s.hat or k in ('head', 'opacity')): return ((0 if k == 'head' else 1 if k == 'opacity' else 2) + u) / (2 + len(s.hat)), v
        w = 1.5 if s.kit else 1; return (u / w, v) if k == 'body' else ((1 + u / 2) / w, (s.kit.index(k) + v) / 2)

    def cut(s, part, tris):
        """the faces of one part, thinned out to about so many triangles"""
        me = s.ob.data.copy(); ob = bpy.data.objects.new('cut', me); bpy.context.scene.collection.objects.link(ob); ob.matrix_world = s.ob.matrix_world
        for g in s.ob.vertex_groups: ob.vertex_groups.new(name=g.name)
        b = bmesh.new(); b.from_mesh(me); uv = b.loops.layers.uv.active; dl = b.verts.layers.deform.active; heads = {g.index for g in s.ob.vertex_groups if bone_of(g.name) in (BONES.index('Head'), BONES.index('Neck'))}; trunk = {g.index for g in s.ob.vertex_groups if bone_of(g.name) in [BONES.index(n) for n in ('Chest', 'Torso', 'Abdomen', 'ShoulderL', 'ShoulderR', 'UpperArmL', 'UpperArmR')]}
        def mine(f):
            k = s.mats[f.material_index]
            if k in ('opacity', 'head') and sum(w for v in f.verts for g, w in v[dl].items() if g in (heads if k == 'opacity' else heads | trunk)) < (0.6 if k == 'opacity' else 1.5): return False  # skin down to the collar belongs to a head, a watch does not
            if k == 'head' and s.chest and (q := C @ (s.up[:3, :3] @ np.array(f.calc_center_median()) + s.up[:3, 3]))[1] - abs(q[0]) * 0.4 - max(0, REST[s.sex]['Neck'][2, 3] - q[2]) * 0.5 < s.chest: return part == 'body'
            if (k in ('head', 'opacity') or k in s.hat) != (part == 'head') or not (k in ('head', 'body', 'opacity') or k in s.hat + s.kit): return False
            if part == 'head' and not s.fine and s.mats[f.material_index] == 'head':  # nobody sees the inside of a mouth from up there
                u = sum(l[uv].uv.x for l in f.loops) / len(f.loops); v = sum(l[uv].uv.y for l in f.loops) / len(f.loops)
                if u < 0.215 and v < 0.355: return False
            return True
        b.verts.ensure_lookup_table(); no = b.verts.layers.int.new('no')
        for i, v in enumerate(b.verts): v[no] = i
        bmesh.ops.delete(b, geom=[f for f in b.faces if not mine(f)], context='FACES'); bmesh.ops.triangulate(b, faces=b.faces); n = len(b.faces); s.no = np.array([v[no] for v in b.verts]); s.eye = {v[no] for v in b.verts if s.fine and sum(w for g, w in v[dl].items() if g in s.eyes) > 0.5}; b.to_mesh(me); b.free()
        # fingers go last, or there are only thorns left of them; and the front of a face before the back of a head
        if tris and n > tris:
            keep = {g.index for g in s.ob.vertex_groups if (k := bone_of(g.name)) is not None and (k == BONES.index('WristL') or k == BONES.index('WristR') or BONES[k] in FINGERS)}; vg = ob.vertex_groups.new(name='keep')
            face = {v for f in me.polygons if s.mats[f.material_index] == 'head' for v in f.vertices} if part == 'head' and 'opacity' in s.mats else set()  # and skin before hair
            for v in me.vertices:
                q = sum(g.weight for g in v.groups if g.group in keep) if part == 'body' else v.index in face
                if q > 0.3: vg.add([v.index], min(1, q), 'REPLACE')
            h = sum(all(any(g.group == vg.index for g in me.vertices[v].groups) for v in f.vertices) for f in me.polygons); to = min(h, int(tris * (HANDS if part == 'body' else 0.72)))
            for inv, r in ((False, (n - h + to) / n), (True, tris / (n - h + to))):
                if r < 1 and (h or inv): m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = r; m.use_collapse_triangulate = True; m.vertex_group = 'keep' if h else ''; m.invert_vertex_group = inv
        dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); m = ev.to_mesh(); m.calc_loop_triangles(); L = np.array([t.loops for t in m.loop_triangles]); mt = np.array([t.material_index for t in m.loop_triangles]); vi = np.array([l.vertex_index for l in m.loops]); W = np.array(ob.matrix_world)
        P = np.array([v.co for v in m.vertices]) @ W[:3, :3].T + W[:3, 3]; P = P @ C.T; UV = np.array([d.uv for d in m.uv_layers.active.data]); G = np.zeros((len(P), len(BONES))); names = [bone_of(g.name) for g in s.ob.vertex_groups]
        for v in m.vertices:
            for g in v.groups:
                if g.group < len(names): G[v.index, names[g.group]] += g.weight
        ev.to_mesh_clear(); bpy.data.objects.remove(ob); return P, UV[L], vi[L], mt, G


def regions(P, UV, T, G, size):
    """what every patch of the body's picture shows: 1 shirt or jacket, 2 trousers or skirt, 3 shoes, 4 hands"""
    par = list(range(len(T)))
    def root(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    seen = {}
    for i, (t, u) in enumerate(zip(T, UV)):
        for a, b in ((0, 1), (1, 2), (2, 0)):
            k = tuple(sorted(((t[a], *np.round(u[a], 4)), (t[b], *np.round(u[b], 4))))); j = seen.setdefault(k, i); par[root(i)] = root(j)
    R = np.array([root(i) for i in range(len(T))]); im = Image.new('L', (size, size)); d = ImageDraw.Draw(im); idx = lambda *n: [BONES.index(x) for x in n]
    leg, foot, hand = idx('UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR'), idx('FootL', 'FootR', 'ToeL', 'ToeR'), [i for i, n in enumerate(BONES) if n[:4] in ('Wris', 'Thum', 'Inde', 'Ring')]; out = np.zeros(len(T), int)
    for r in set(R):
        q = R == r; v = np.unique(T[q]); w = G[v].mean(0); y = P[v][:, 1]; k = 4 if w[hand].sum() > 0.55 else 3 if w[foot].sum() > 0.4 and y.max() < 0.62 else 2 if w[leg].sum() > 0.45 else 1
        out[q] = k
        for t in UV[q]: d.polygon([(a * size, (1 - b) * size) for a, b in t], fill=int(k), outline=int(k))
    return np.asarray(im), out


def lab(a):
    a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4); X = a @ np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]).T / np.array([0.9505, 1, 1.089]); f = np.where(X > 0.008856, np.cbrt(X), 7.787 * X + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


SPEC = json.load(open(f'{HERE}/tools/people.json'))


def pack(s, P, UV, T, G, mt, kind, rmap=None, src=None):
    """points of a mesh with everything the game wants to know about them"""
    key = {}; V = []; I = np.empty(T.shape, int); op = s.mats.index('opacity') if 'opacity' in s.mats else -1; own = s.mats.index('body')
    n = np.zeros_like(P); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); pk = {tuple(np.round(p, 4)): i for i, p in reversed(list(enumerate(P)))}; w = np.array([pk[tuple(np.round(p, 4))] for p in P])
    solid = mt != op
    for c in range(3): np.add.at(n, w[T[solid][:, c]], f[solid])
    n = n[w]; mid = np.array([0, REST['f' if s.sex == 'f' else 'm']['Head'][1, 3] + 0.09, REST[s.sex]['Head'][2, 3] + 0.01])
    for i, t in enumerate(T):
        for c in range(3):
            hair = not solid[i]; k = (t[c], *np.round(UV[i, c], 4), mt[i])
            if k not in key:
                key[k] = len(V); u, v = UV[i, c]; N = n[t[c]]
                if hair: N = P[t[c]] - mid if kind == 'head' else f[i]
                N = N / (np.linalg.norm(N) or 1); g = np.argsort(-G[t[c]])[:4]; x = G[t[c]][g]; x = x / x.sum(); q = np.round(x * 255).astype(int); q[0] += 255 - q.sum(); z = rmap.shape[0] if rmap is not None else 0
                if kind == 'body': ch = 0 if s.mats[mt[i]] == 'head' else 5 if mt[i] != own else [0, 3, 4, 5, 0][rmap[min(z - 1, max(0, int((1 - v) * z))), min(z - 1, max(0, int(u * z)))]]
                else: ch = 1 if hair else 2
                uv = s.at(s.mats[mt[i]], min(1, max(0, u)), min(1, max(0, 1 - v)), kind == 'body')
                V.append((*P[t[c]], *N, *uv, *g, *q, ch))
                if src is not None: src.append(t[c])
            I[i, c] = key[k]
    return np.array(V, float), I


def skirt(V, I, base):
    """a head goes a little way down into whatever collar it is put on"""
    e = {}
    pos = {}; w = [pos.setdefault(tuple(np.round(v[:3], 4)), i) for i, v in enumerate(V)]
    for t in I:
        for a, b in ((0, 1), (1, 2), (2, 0)): k = (w[t[a]], w[t[b]]); e[k] = (t[a], t[b])
    rim = [v for k, v in e.items() if (k[1], k[0]) not in e and V[v[0]][16] == 2 and V[v[0]][1] < base and V[v[1]][1] < base]
    if not rim: return V, I
    m = np.mean([V[a][:3] for a, _ in rim], 0); new = {}; V = list(V); I = list(I)
    def low(i):
        if i not in new: q = V[i].copy(); q[0] = m[0] + (q[0] - m[0]) * 0.76; q[2] = m[2] + (q[2] - m[2]) * 0.76; q[1] -= 0.035; q[16] = 6; new[i] = len(V); V.append(q)
        return new[i]
    for a, b in rim: I.append([b, a, low(a)]); I.append([b, low(a), low(b)])
    return np.array(V), np.array(I)


def collar(P, T):
    """how low the neck hole of a body goes"""
    pos = {}; w = np.array([pos.setdefault(tuple(np.round(p, 4)), i) for i, p in enumerate(P)]); e = {}
    for t in w[T]:
        for a, b in ((0, 1), (1, 2), (2, 0)): k = (min(t[a], t[b]), max(t[a], t[b])); e[k] = e.get(k, 0) + 1
    r = [i for k, n in e.items() if n == 1 for i in k if P[i][1] > 1.2 and abs(P[i][0]) < 0.14]; return round(float(min(P[i][1] for i in r)), 3) if r else 1.45


def paint(s, full, Z, B, q):
    """the pictures of somebody: the clothes at Z / 2 pixels, the face at B / 2. Also what the body's picture shows, and what the game wants to know about the colours"""
    H = {}; sp = SPEC['fix'].get(s.id, {}); P, UV, T, mt, G = full['body']; solid = mt == s.mats.index('body'); rmap, _ = regions(P, UV[solid], T[solid], G, Z)
    # where the body shows skin: as brown or pink as its hands, in the places skin may be
    col = pic(s.tex['body', 'color'], Z); use = cover(UV[solid], Z); L = lab(col); hands = (rmap == 4) & use; sk = np.median(col[hands], 0) if hands.any() else np.array([0.7, 0.5, 0.4]); ref = lab(sk); far = np.hypot(L[..., 1] - ref[1], L[..., 2] - ref[2]) + np.abs(L[..., 0] - ref[0]) * 0.22
    if sp.get('gloves'): sk = np.array(sp['gloves'], float) / 255
    skin = np.clip((sp.get('near', 15) + 9 * (rmap == 2) - far) / 5, 0, 1); bare = sp.get('bare', '')  # t: arms or neck show, b: legs do
    cloth = np.where(rmap == 1, 1 - skin * ('t' in bare), np.where(rmap == 2, 1 - skin * ('b' in bare), 0.0)) * use
    for _ in range(2): p = np.pad(cloth, 1, 'edge'); cloth = sum(p[1 + a:Z + 1 + a, 1 + b:Z + 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9
    H['mean'] = {}
    # legs in these pictures are redder than arms: bring all bare skin close to the hands
    for r, k in ((1, 't'), (2, 'b')):
        w = (rmap == r) & (skin > 0.8) & use
        if k in bare and w.sum() > 2000: g = (sk ** 2.2 / np.maximum(np.median(col[w] ** 2.2, 0), 1e-3)) ** (0.8 / 2.2); w = (skin * (rmap == r))[..., None]; col = np.clip(col * (1 + (g - 1) * w), 0, 1)
    for k, r in (('top', 1), ('pants', 2)):
        w = (rmap == r) & (cloth > 0.9)
        if w.sum() > 400: m = np.median(col[w] ** 2.2, 0); H['mean'][k] = [round(float(x), 4) for x in m]
    # the skin the neck runs into: the top of the chest, as it looks now
    if s.chest > 0:
        C = P[T[solid]].mean(1); f = (C[:, 2] > 0) & (np.abs(C[:, 0]) < 0.08); f &= C[:, 1] > collar(P, T) - 0.09; w = cover(UV[solid][f], Z) & (skin > 0.8) if f.any() else np.zeros((Z, Z), bool)
        H['ch'] = [round(float(x), 4) for x in (np.median(col[w] ** 2.2, 0) if w.sum() > 150 else sk ** 2.2)]
    # the pictures: colour with the cloth in its alpha, and turned surfaces with how shiny they are in the blue
    def both(k, z, use):  # the colours of one picture, and its turned surface with the shine
        f = lambda c, d: col if (k, c, z) == ('body', 'color', Z) else pic(s.tex[k, c], z)[..., :3] if (k, c) in s.tex else np.broadcast_to(np.array(d, float), (z, z, 3))
        return half(spill(f('color', [0.3] * 3), use)), half(spill(np.dstack([f('normal', [0.5, 0.5, 1])[..., :2], f('specular', [0.1] * 3).mean(-1)]), use))
    c, n = both('body', Z, use); a = half(cloth); K = Z // 2
    if s.kit:
        E = [both(k, K, cover(UV[mt == s.mats.index(k)], K)) for k in s.kit]
        if s.chest:  # that patch comes out of the picture of the head: give it the color of the shoulders
            j = s.kit.index('head'); e = E[j][0]; fr = mt == s.mats.index('head'); fr &= P[T].mean(1)[:, 2] > 0.02; w = half(cover(UV[fr], K).astype(float)) > 0.9; f = np.abs(np.log(np.maximum(e ** 2.2, 1e-4) / np.maximum(np.median(e[w] ** 2.2, 0), 1e-4))).max(-1) < 0.6; g = (np.array(H['ch']) / np.median(e[w & f] ** 2.2, 0)) ** (1 / 2.2); E[j] = (np.clip(e * np.clip(g, 0.7, 1.4), 0, 1), E[j][1])
        E += [E[0]] * (2 - len(E)); c = np.hstack([c, np.vstack([E[0][0], E[1][0]])]); n = np.hstack([n, np.vstack([E[0][1], E[1][1]])]); a = np.hstack([a, np.zeros((K, K // 2))])
    I = {'pic': webp(c, q[0], a), 'nor': webp(half(n) if q[4] else n, q[1])}
    h = full['head']; hs = h[3] == s.mats.index('head'); c, n = both('head', B, cover(h[1][hs], B)); al = np.zeros(c.shape[:2]); oc = np.broadcast_to(np.array([0.2, 0.15, 0.1]), c.shape); flat = np.broadcast_to(np.array([0.5, 0.5, 0.3]), c.shape); one = np.ones_like(al)
    if ('opacity', 'color') in s.tex: o = pic(s.tex['opacity', 'color'], B); al = o[..., 3]; oc = half(spill(o[..., :3], al > 0.35)); al = np.clip(half(al) * (1.15 if q[4] else 1.35), 0, 1)
    c = [c, oc]; n = [n, flat]; al = [one, al]
    for k in s.hat: e = both(k, B, cover(h[1][h[3] == s.mats.index(k)], B)); c.append(e[0]); n.append(e[1]); al.append(one)
    I['face'] = webp(np.hstack(c), q[2], np.hstack(al)); n = np.hstack(n); I['fnor'] = webp(n, q[3]); H['hand'] = [round(float(x), 4) for x in sk ** 2.2]; return H, I, rmap


def mesh(V, I, put):
    """a mesh the way the game reads it"""
    lo, hi = V[:, :3].min(0), V[:, :3].max(0); sc = float((hi - lo).max()); q = np.round((V[:, :3] - lo) / sc * 65535).astype('<u2'); uvq = np.round(np.clip(V[:, 6:8], 0, 1) * 65535).astype('<u2')
    return {'v': len(V), 't': len(I), 'lo': [round(float(x), 5) for x in lo], 'sc': round(sc, 6), 'p': put(q.tobytes())[0], 'n': put(np.round(np.c_[V[:, 3:6], np.zeros(len(V))] * 127).astype('i1').tobytes())[0], 'u': put(uvq.tobytes())[0], 'b': put(V[:, 8:12].astype('u1').tobytes())[0], 'w': put(V[:, 12:16].astype('u1').tobytes())[0], 'c': put(V[:, 16].astype('u1').tobytes())[0], 'i': put(np.array(I).astype('<u2').tobytes())[0]}


def write(H, out, where):
    j = json.dumps(H, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); os.makedirs(f'{HERE}/assets/{where}', exist_ok=True); b = struct.pack('<I', len(j)) + j + bytes(out); open(f'{HERE}/assets/{where}/{H["id"]}.bin', 'wb').write(b); return len(b) // 1024


def drawer():
    out = bytearray()
    def put(b):
        while len(out) % 4: out.append(0)
        o = len(out); out.extend(b); return [o, len(b)]
    return out, put


def throat(p, UV, C):
    """the color of the front of the neck, just above where the head ends"""
    f = (p[:, 2] > -0.03) & (np.abs(p[:, 0]) < 0.07); k = f & (p[:, 1] < p[f][:, 1].min() + 0.06); n = len(C); u = np.clip((UV[k] * n).astype(int), 0, n - 1); c = C[u[:, 1], u[:, 0]][:, :3] ** 2.2; m = c[c.sum(1) > c.sum(1).max() * 0.35]; return [round(float(x), 4) for x in np.median(m, 0)]


def build(path):
    s = Who(path); out, put = drawer(); full = {k: s.cut(k, 0) for k in ('body', 'head')}; h, I, rmap = paint(s, full, 1024, 512, (80, 74, 84, 74, 0)); H = {'id': s.id, 's': s.sex, **h, **{k: put(v) for k, v in I.items()}}
    # skin of the neck, where a head meets a body
    P, _, T, _, _ = full['body']; hP, hUV, hT, hm, _ = full['head']; hs = hm == s.mats.index('head'); hc = pic(s.tex['head', 'color'], 256); low = np.array([hP[t][:, 1].mean() for t in hT]); nk = cover(hUV[hs & (low < np.quantile(low, 0.02) + 0.05)], 256); H['skin'] = [round(float(x), 4) for x in np.median(hc[nk] ** 2.2, 0)]; H['nk'] = throat(hP[hT[hs]].reshape(-1, 3), hUV[hs].reshape(-1, 2), hc)
    H['neck'] = [round(float(hP[np.unique(hT[hs])][:, 1].min()), 3), collar(P, T)]; H['open'] = int(s.chest > 0); H['tall'] = round(float(hP[:, 1].max()), 3)
    for part, k in (('body', 0), ('head', 1)):
        for lod, N in (('near', NEAR[k]), ('far', FAR[k])):
            p, uv, t, m, g = s.cut(part, N); V, I = pack(s, p, uv, t, g, m, part, rmap if part == 'body' else None)
            if part == 'head': V, I = skirt(V, I, REST[s.sex]['Head'][1, 3])
            H[part[0] + lod[0]] = mesh(V, I, put)
    kb = write(H, out, 'people'); print(s.id, s.name, kb, 'KB', 'body', H['bn']['v'], H['bn']['t'], H['bf']['t'], 'head', H['hn']['v'], H['hn']['t'], H['hf']['t'], 'pics', [H[k][1] // 1024 for k in ('pic', 'nor', 'face', 'fnor')], 'neck', H['neck'], 'skin', H['skin'], 'hand', H['hand'], H['mean'], flush=True)


def close(path):
    """the same person for a conversation"""
    s = Who(path, True); out, put = drawer(); full = {}; no = {}
    for k in ('body', 'head'): full[k] = s.cut(k, 0); no[k] = s.no
    h, I, rmap = paint(s, full, 2048, 2048, (80, 74, 86, 76, 1)); H = {'id': s.id, 's': s.sex, 'open': int(s.chest > 0), **h, **{k: put(v) for k, v in I.items()}}
    for part in ('body', 'head'):
        p, uv, t, m, g = full[part]; eye = np.isin(no[part], list(s.eye)); src = []; V, I = pack(s, p, uv, t, g, m, part, rmap if part == 'body' else None, src)
        if part == 'head': V[eye[np.array(src)], 16] = 7; V, I = skirt(V, I, REST[s.sex]['Head'][1, 3])
        H[part[0] + 'n'] = mesh(V, I, put)
        if part == 'head':
            n = no['head'][np.array(src)]; H['moves'] = {}  # which points an expression moves, and how far, in 127ths of the furthest one
            for k, d in s.moves.items():
                d = d[n]; l = np.abs(d).max(); w = np.where(np.linalg.norm(d, axis=1) > max(0.00012, l * 0.012))[0]
                H['moves'][k] = [round(float(l), 6), len(w), put(w.astype('<u2').tobytes())[0], put(np.round(d[w] / l * 127).astype('i1').tobytes())[0]]
    e = full['head'][0][list(np.where(np.isin(no['head'], list(s.eye)))[0])]; H['eye'] = [round(float(x), 4) for x in (np.abs(e[:, 0]).mean(), e[:, 1].mean(), e[:, 2].max())]
    kb = write(H, out, 'cast'); print(s.id, s.name, kb, 'KB', 'body', H['bn']['v'], H['bn']['t'], 'head', H['hn']['v'], H['hn']['t'], 'pics', [H[k][1] // 1024 for k in ('pic', 'nor', 'face', 'fnor')], 'moves', sum(m[1] for m in H['moves'].values()) * 5 // 1024, 'KB', H['eye'], flush=True)


if __name__ == '__main__':
    A = sorted(glob.glob(f'{sys.argv[1]}/Assets/Avatars/[AP]*/*/Export')); A = [os.path.dirname(a) for a in A]; fine = sys.argv[2:3] == ['close']; want = sys.argv[2 + fine:]
    for a in A:
        n = os.path.basename(a)
        if n[:-3] not in KIND or 'Child' in n: continue
        if (idof(n) in want) if want else (idof(n) in SPEC['use']): (close if fine else build)(a)
