"""Grows two leafy twigs and one palm frond in Blender and takes their pictures for the trees.
   python3 tools/build-leaves.py <folder>      needs `pip install bpy`
Writes surf-leaf.webp and surf-palm.webp: color in the upper half, what is see-through in the lower half."""
import bpy, math, os, random, sys
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

OUT = sys.argv[1]; S = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 20; S.render.film_transparent = True; S.view_settings.view_transform = 'Standard'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.type = 'ORTHO'; cam.location = (0, 0, 10)


def lin(h): return tuple(((h >> s & 255) / 255) ** 2.2 for s in (16, 8, 0)) + (1,)


def material(name, stops, rib=.0):
    """color from the corner tint (0 young, 1 old), darker where other leaves crowd it and lighter towards the sky"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; N.clear(); a = N.new('ShaderNodeVertexColor'); a.layer_name = 'c'; s = N.new('ShaderNodeSeparateColor'); L.new(a.outputs[0], s.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = lin(stops[0]); r.color_ramp.elements[1].color = lin(stops[-1])
    for i, c in enumerate(stops[1:-1]): e = r.color_ramp.elements.new((i + 1) / (len(stops) - 1)); e.color = lin(c)
    L.new(s.outputs[0], r.inputs[0]); ao = N.new('ShaderNodeAmbientOcclusion'); ao.samples = 6; ao.inputs['Distance'].default_value = .5; g = N.new('ShaderNodeNewGeometry'); d = N.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = Vector((.35, .5, .8)).normalized(); L.new(g.outputs['Normal'], d.inputs[0])
    def M(op, x, y):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((x, y)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    k = M('MULTIPLY', M('ADD', M('MULTIPLY', M('POWER', ao.outputs[1], 1.5), .8), .2), M('ADD', M('MULTIPLY', M('ABSOLUTE', d.outputs['Value'], 0), .6), .42)); k = M('MULTIPLY', k, M('ADD', .8, M('MULTIPLY', s.outputs[1], .45))); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L.new(r.outputs[0], x.inputs[6]); L.new(k, x.inputs[7]); e = N.new('ShaderNodeEmission'); L.new(x.outputs[2], e.inputs[0]); o = N.new('ShaderNodeOutputMaterial'); L.new(e.outputs[0], o.inputs[0]); return m


class Mesh:
    def __init__(self): self.v = []; self.f = []; self.c = []
    def blade(self, at, d, n, l, w, tint, droop=.25, fold=.25, shape=None, seg=6):
        """one leaf from `at` along `d`, its face towards `n`"""
        d = Vector(d).normalized(); n = Vector(n); n = (n - d * n.dot(d)).normalized(); s = d.cross(n); p = Vector(at); o = len(self.v); shape = shape or (lambda t: math.sin(math.pi * t ** .8) ** .8)
        for i in range(seg + 1):
            t = i / seg; k = w * shape(t) + .0004
            for e in (-1, 0, 1): self.v.append(p + s * k * e + n * abs(e) * k * fold); self.c.append((min(1, tint + (.22 * t if e else .1 * t)), .75 if e else 1.3, 0, 1))
            q = d - n * droop * t; p = p + q.normalized() * l / seg
        for i in range(seg):
            for e in (0, 1): a = o + i * 3 + e; self.f.append((a, a + 1, a + 4, a + 3))
    def stick(self, pts, r, tint=.9):
        o = len(self.v); n = len(pts)
        for i, p in enumerate(pts):
            d = (Vector(pts[min(i + 1, n - 1)]) - Vector(pts[max(i - 1, 0)])).normalized(); s = d.cross(Vector((0, 0, 1))).normalized(); u = s.cross(d); k = r * (1 - .75 * i / (n - 1))
            for a in range(5): self.v.append(Vector(p) + (s * math.cos(a * 1.2566) + u * math.sin(a * 1.2566)) * k); self.c.append((tint, .6, 0, 1))
        for i in range(n - 1):
            for a in range(5): b = (a + 1) % 5; self.f.append((o + i * 5 + a, o + i * 5 + b, o + i * 5 + 5 + b, o + i * 5 + 5 + a))
    def done(self, name, mat):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in self.v], [], self.f); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [x for c in self.c for x in c]); me.materials.append(mat); me.shade_smooth(); o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o


def shot(obs, w, h, scale, at=(0, 0)):
    for o in bpy.data.objects:
        if o.type == 'MESH': o.hide_render = o not in obs
    S.render.resolution_x = w * 2; S.render.resolution_y = h * 2; cam.data.ortho_scale = scale; cam.location = (at[0], at[1], 10); f = os.path.join(OUT, '_leaf.png'); S.render.filepath = f; bpy.ops.render.render(write_still=True); a = np.asarray(Image.open(f).convert('RGBA').resize((w, h), Image.LANCZOS), np.float32) / 255; os.remove(f); return a


def bleed(a):
    """carry the color of the leaves out past their edge, so that no light seam shows when the picture shrinks"""
    c, m = a[..., :3] * a[..., 3:], a[..., 3:].copy(); full = c.sum((0, 1)) / m.sum(); out = np.where(m > .6, c / np.maximum(m, 1e-3), 0); have = (m > .6).astype(np.float32); C, H = out * have, have
    for r in (1, 2, 4, 8, 16, 32): S_ = sum(np.roll(C, q, (0, 1)) for q in ((r, 0), (-r, 0), (0, r), (0, -r), (r, r), (-r, -r), (r, -r), (-r, r))); W = sum(np.roll(H, q, (0, 1)) for q in ((r, 0), (-r, 0), (0, r), (0, -r), (r, r), (-r, -r), (r, -r), (-r, r))); new = S_ / np.maximum(W, 1e-4); f = (H < .5) & (W > .01); C = np.where(f, new, C); H = np.where(f, 1, H)
    return np.where(H > .5, C, full)


def save(name, top, q=86):
    c = bleed(top); m = np.repeat(np.clip(top[..., 3:] * 1.1, 0, 1), 3, 2); Image.fromarray((np.clip(np.concatenate([c, m]), 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, name), quality=q, method=6)


# ---------- two twigs, thick with leaves: a fig and an oak ----------
def twig(seed, l, w, n, mat, oak):
    R = random.Random(seed); M = Mesh(); arms = []
    for i in range(9): a = (i - 4) * .33 + R.uniform(-.1, .1); L = 1.62 * math.cos(a * .62) * R.uniform(.88, 1.05); z = R.uniform(-.25, .25); P = [(math.sin(a * t) * L * t * .95, -.92 + math.cos(a * t * .8) * L * t, z * t) for t in (k / 7 for k in range(8))]; M.stick(P, .016); arms.append(P)
    for i in range(n):
        P = arms[i % 9]; t = R.uniform(.18, 1) ** .8 * 6.98; k = int(t); p = Vector(P[k]).lerp(Vector(P[k + 1]), t - k); d = (Vector(P[k + 1]) - Vector(P[k])).normalized(); side = 1 if i // 9 % 2 else -1; a = side * R.uniform(.3, 1.35); f = Vector((d.x * math.cos(a) - d.y * math.sin(a), d.x * math.sin(a) + d.y * math.cos(a), R.uniform(-.35, .45))); face = Vector((R.uniform(-.7, .7), R.uniform(-.5, .8), 1)); s = l * R.uniform(.7, 1.15); p.z += R.uniform(-.12, .14)
        M.blade(p, f, face, s, w * R.uniform(.8, 1.15), min(.98, max(.02, R.gauss(.42, .2))), R.uniform(.1, .7), .3, (lambda t: math.sin(math.pi * t ** .75) ** .8 * (1 + .22 * math.sin(t * 19))) if oak else None, 12 if oak else 7)
    return M.done('twig%d' % seed, mat)


fig = material('fig', [0x7f9a45, 0x55783a, 0x3c5c2e, 0x35502c, 0x5a6b34]); oak = material('oak', [0x8d9a4e, 0x647a3c, 0x4b6231, 0x46562f, 0x7a7340])
a = shot([twig(1, .27, .066, 330, fig, False)], 512, 512, 2.36); b = shot([twig(2, .22, .052, 420, oak, True)], 512, 512, 2.36); save('surf-leaf.webp', np.concatenate([a, b], 1), 82)

# ---------- a frond, seen from above: u runs along the stem ----------
palm = material('palm', [0x8b9c4a, 0x5f7f3c, 0x456a35, 0x4d6a34, 0x9a8a52]); R = random.Random(5); M = Mesh(); M.stick([(-2 + 4 * k / 12, .02 * math.sin(k), .05) for k in range(12)], .035, .1)
for i in range(96):
    t = (i + .5) / 96; x = -1.86 + 3.82 * t
    for s in (-1, 1):
        L = (.34 + .62 * math.sin(math.pi * min(1, t * 1.12 + .1)) ** .7) * (1 - max(0, t - .82) * 2.6) * R.uniform(.86, 1.06); a = 1.12 - .62 * t + R.uniform(-.1, .1); up = R.uniform(.06, .3)
        if R.random() < .03: continue
        M.blade((x, s * .012, .04), (math.cos(a), s * math.sin(a), up), (R.uniform(-.5, .5), R.uniform(-.4, .4), 1), L, .017 * R.uniform(.8, 1.2), min(.95, max(.03, R.gauss(.4, .14) + .25 * (R.random() < .08))), R.uniform(.05, .4), .5, lambda t: (1 - t) ** .55 * min(1, t * 9 + .4), 6)
save('surf-palm.webp', shot([M.done('frond', palm)], 1024, 512, 4.0), 84)
