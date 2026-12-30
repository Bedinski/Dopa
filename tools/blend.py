"""What the Blender scripts share: worn paint, lettering, and a few ways to build a shape.
Everything is written in the game's own axes: x to the right, y up, z towards the front of the thing."""
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont

TAU = math.tau; HERE = os.path.dirname(os.path.abspath(__file__))
FLIP = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # the game's axes to Blender's
scene = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = 24

# ---------- paint: every material is a colour with dirt in the corners, worn edges and runs down the sides ----------
MATS = {}


def srgb(h): c = [(h >> s & 255) / 255 for s in (16, 8, 0)]; return tuple(x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def material(name, color, rough=.6, metal=0, wear=.5, under=0x6a4a38, under_metal=0, grime=.7, grain=0, spots=0, image=None, tile=None, bump=0, foot=.5, part=.3, every=0):
    """`tile` is a picture laid over the wall and how many metres it covers, `bump` how rough it feels, `foot` how high the splashes reach, `part` what the game may do with it: 0 tint, .3 leave, .6 light up, 1 see through"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; N.clear()
    def node(kind, **k):
        n = N.new(kind)
        for a, b in k.items(): setattr(n, a, b)
        return n
    def math_(op, a, b=None, c=None, clamp=False):
        n = node('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    def step(x, lo, hi):
        n = node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L.new(x, n.inputs[0]); n.inputs[1].default_value = lo; n.inputs[2].default_value = hi; return n.outputs[0]
    def mix(f, a, b, how='MIX'):
        n = node('ShaderNodeMix', data_type='RGBA', blend_type=how); n.clamp_factor = True
        for s, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, (int, float, tuple)): n.inputs[s].default_value = v
            else: L.new(v, n.inputs[s])
        return n.outputs[2]
    geo = node('ShaderNodeNewGeometry')
    def noise(scale, stretch=(1, 1, 1), detail=5, rough_=.6):
        p = node('ShaderNodeMapping'); p.inputs['Scale'].default_value = stretch; L.new(geo.outputs['Position'], p.inputs[0]); n = node('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough_; L.new(p.outputs[0], n.inputs['Vector']); return n.outputs[0]
    sep = node('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sep.inputs[0]); nrm = node('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], nrm.inputs[0])
    ao = node('ShaderNodeAmbientOcclusion', samples=12); ao.inputs['Distance'].default_value = .5; shade = ao.outputs[1]
    near = node('ShaderNodeAmbientOcclusion', samples=8); near.inputs['Distance'].default_value = .07; tight = near.outputs[1]
    bev = node('ShaderNodeBevel', samples=6); bev.inputs['Radius'].default_value = .014; dot = node('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L.new(bev.outputs[0], dot.inputs[0]); L.new(geo.outputs['Normal'], dot.inputs[1])
    big, fine = noise(2.3), noise(26); base = srgb(color)
    if image:
        uv = node('ShaderNodeUVMap', uv_map='img'); tex = node('ShaderNodeTexImage', image=image); L.new(uv.outputs[0], tex.inputs[0]); base = mix(tex.outputs[1], base, tex.outputs[0])
    if tile:
        p = node('ShaderNodeCombineXYZ'); L.new(math_('DIVIDE', math_('ADD', sep.outputs[0], 0), tile[1]), p.inputs[0]); L.new(math_('DIVIDE', sep.outputs[2], tile[1]), p.inputs[1]); skin = node('ShaderNodeTexImage', image=tile[0]); L.new(p.outputs[0], skin.inputs[0]); base = mix(1., base, skin.outputs[0], 'MULTIPLY')
    col = mix(1., base, mix(step(big, .3, .7), (.8, .8, .8, 1), (1.12, 1.1, 1.06, 1)), 'MULTIPLY'); r = math_('ADD', rough, math_('MULTIPLY', math_('SUBTRACT', fine, .5), .25)); me = metal
    if grain:  # wood: long fibres along the board
        g = noise(9, (.35, 7, 7) if grain == 1 else (7, 7, .35), 8, .7); col = mix(step(g, .35, .68), mix(1., col, (.42, .38, .34, 1), 'MULTIPLY'), col); col = mix(math_('MULTIPLY', step(noise(1.7), .45, .7), .5), col, srgb(0x8f8a80))
    if wear:
        edge = math_('MULTIPLY', step(dot.outputs[1], .985, .8), step(fine, .5 - wear * .16, .6 - wear * .16)); chip = step(math_('ADD', noise(7, detail=9, rough_=.75), math_('MULTIPLY', edge, .25)), (.665 - wear * .075), (.68 - wear * .075)); worn = math_('MULTIPLY', math_('MAXIMUM', edge, chip), min(1, wear * 1.6), clamp=True)
        rusty = mix(step(fine, .35, .65), srgb(under), tuple(x * 1.7 for x in srgb(under)[:3]) + (1,)); col = mix(worn, col, rusty); r = math_('ADD', r, math_('MULTIPLY', worn, .2)); me = math_('ADD', metal, math_('MULTIPLY', worn, under_metal - metal))
    if spots: col = mix(math_('MULTIPLY', step(noise(11, detail=2), .62, .68), spots), col, srgb(0xd8d4c8))
    if grime:
        run = math_('MULTIPLY', step(noise(6, (4, 4, .22), 4), .5, .72), step(math_('ABSOLUTE', nrm.outputs[2]), .6, .2)); corner = step(math_('ADD', tight, math_('MULTIPLY', math_('SUBTRACT', fine, .5), .5)), .85, .3); up = math_('FLOORED_MODULO', sep.outputs[2], every) if every else sep.outputs[2]; splash = math_('MULTIPLY', step(math_('ADD', up, math_('MULTIPLY', big, .3)), foot, .08 if foot > .1 else foot - .1), .75)
        dirt = math_('MULTIPLY', math_('MAXIMUM', math_('MAXIMUM', math_('MULTIPLY', run, .5), corner), splash), grime, clamp=True); col = mix(dirt, col, srgb(0x2e2821)); dust = math_('MULTIPLY', math_('MULTIPLY', step(nrm.outputs[2], .7, 1), step(big, .4, .75)), grime * .4); col = mix(dust, col, srgb(0x9a8f7e)); r = math_('ADD', r, math_('MULTIPLY', math_('MAXIMUM', dirt, dust), .3)); me = math_('MULTIPLY', me, math_('SUBTRACT', 1, math_('MULTIPLY', dirt, .8)))
    lit = math_('ADD', math_('MULTIPLY', step(shade, .1, .95), .62), .38); col = mix(1., col, lit, 'MULTIPLY'); out = node('ShaderNodeOutputMaterial'); em = node('ShaderNodeEmission'); L.new(em.outputs[0], out.inputs[0])
    pack = node('ShaderNodeCombineColor'); L.new(shade, pack.inputs[0])
    for i, v in ((1, math_('ADD', r, 0, clamp=True)), (2, me)):
        if isinstance(v, (int, float)): pack.inputs[i].default_value = v
        else: L.new(v, pack.inputs[i])
    face = geo.outputs['Normal']
    if bump or tile:
        b = node('ShaderNodeBump'); b.inputs['Distance'].default_value = .02; b.inputs['Strength'].default_value = bump or .5; h = math_('ADD', fine, math_('MULTIPLY', noise(90, detail=3), .5))
        if tile: g = node('ShaderNodeRGBToBW'); L.new(skin.outputs[0], g.inputs[0]); h = g.outputs[0]
        L.new(h, b.inputs['Height']); L.new(bev.outputs[0], b.inputs['Normal']); face = b.outputs[0]
    else: face = bev.outputs[0]
    turn = node('ShaderNodeSeparateXYZ'); L.new(face, turn.inputs[0]); relief = node('ShaderNodeCombineColor'); [L.new(math_('MULTIPLY_ADD', turn.outputs[i], k, .5), relief.inputs[j]) for i, k, j in ((0, .5, 0), (2, .5, 1), (1, -.5, 2))]
    mask = node('ShaderNodeCombineColor'); mask.inputs[0].default_value = part
    for i, v in ((1, pack.inputs[1]), (2, pack.inputs[2])):
        if v.is_linked: L.new(v.links[0].from_socket, mask.inputs[i])
        else: mask.inputs[i].default_value = v.default_value
    MATS[name] = dict(m=m, em=em, col=col, pack=pack.outputs[0], relief=relief.outputs[0], mask=mask.outputs[0], tree=t); return m


FONT = os.path.join(HERE, '..', 'assets', 'fonts')
def label(name, w, h, draw):
    """a picture with see-through background, drawn with PIL"""
    im = Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0)); draw(ImageDraw.Draw(im), w * 2, h * 2); im = im.resize((w, h), Image.LANCZOS); b = bpy.data.images.new(name, w, h, alpha=True); b.pixels = (np.asarray(im, np.float32)[::-1] / 255).ravel().tolist(); b.pack(); return b


def font(px):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, px)
    return ImageFont.load_default(px)


def script(px):
    for f in ('/usr/share/fonts/truetype/freefont/FreeSansBoldOblique.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, px)
    return font(px)


def words(d, w, h, text, c, px, y=.5): f = font(int(px * h)); d.text((w / 2, h * y), text, font=f, fill=c, anchor='mm')


# ---------- shapes ----------
class Thing:
    def __init__(self, name): self.name = name; self.o = (0, 0, 0); self.bm = bmesh.new(); self.img = self.bm.loops.layers.uv.new('img'); self.mats = []
    def slot(self, m):
        if m not in self.mats: self.mats.append(m)
        return self.mats.index(m)
    def put(self, bm, m, at=(0, 0, 0), rot=(0, 0, 0), smooth=True):
        M = Matrix.Translation(Vector(at) + Vector(self.o)) @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[2], 4, 'Z'); s = self.slot(m); src = bm.loops.layers.uv.get('img'); vs = {v: self.bm.verts.new(M @ v.co) for v in bm.verts}
        for f in bm.faces:
            try: g = self.bm.faces.new([vs[v] for v in f.verts])
            except ValueError: continue
            g.material_index = s; g.smooth = smooth
            if src:
                for a, b in zip(g.loops, f.loops): a[self.img].uv = b[src].uv
        bm.free(); return self
    def box(self, w, h, d, m, x=0, y=0, z=0, rot=(0, 0, 0), bevel=.012, seg=1, bottom=True):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, h, d, 1)))
        if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(w, h, d) * .45), segments=seg, affect='EDGES', profile=.7)
        if not bottom: bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.y < -.9], context='FACES')
        return self.put(bm, m, (x, y + h / 2, z), rot)
    def turn(self, profile, m, x=0, y=0, z=0, seg=16, rot=(0, 0, 0), cap=True, arc=TAU):
        """a profile of (radius, height) turned round the upright axis"""
        bm = bmesh.new(); n = seg if arc >= TAU else seg + 1; R = [[bm.verts.new((math.sin(arc * i / seg) * r, h, math.cos(arc * i / seg) * r)) for i in range(n)] for r, h in profile]
        for a, b in zip(R, R[1:]):
            for i in range(seg): j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
        if cap and profile[-1][0] > .001: bm.faces.new(R[-1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0005); return self.put(bm, m, (x, y, z), rot)
    def tube(self, pts, r, m, seg=8, cap=True, flat=1):
        """a round bar along some points; `r` is one radius or one for every point"""
        bm = bmesh.new(); P = [Vector(p) for p in pts]; rr = r if isinstance(r, (list, tuple)) else [r] * len(P); up = None; R = []
        for i, p in enumerate(P):
            d = ((P[min(i + 1, len(P) - 1)] - p).normalized() + (p - P[max(i - 1, 0)]).normalized()).normalized(); up = (up - d * up.dot(d)).normalized() if up else (Vector((0, 0, 1)) if abs(d.y) > .9 else Vector((0, 1, 0))).cross(d).normalized(); s = d.cross(up); R.append([bm.verts.new(p + up * math.cos(TAU * k / seg) * rr[i] + s * math.sin(TAU * k / seg) * rr[i] * flat) for k in range(seg)])
        for a, b in zip(R, R[1:]):
            for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
        if cap: bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])
        return self.put(bm, m)
    def cut(self, outline, depth, m, x=0, y=0, z=0, rot=(0, 0, 0), bevel=.012, seg=1):
        """an outline of (x, y) with a thickness along z"""
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((a, b, -depth / 2)) for a, b in outline]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, depth)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .7], offset=bevel, segments=seg, affect='EDGES', profile=.7)
        return self.put(bm, m, (x, y, z), rot)
    def wall(self, m, x0, y0, x1, y1, holes, depth, z=0, jamb=None):
        """a flat wall with openings in it, each (x0, y0, x1, y1), and the sides of the openings"""
        def quad(a, b, c, d, k): bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in (a, b, c, d)]); self.put(bm, k, smooth=False)
        X = sorted({x0, x1, *(h[0] for h in holes), *(h[2] for h in holes)}); Y = sorted({y0, y1, *(h[1] for h in holes), *(h[3] for h in holes)})
        for a, b in zip(X, X[1:]):
            for c, d in zip(Y, Y[1:]):
                if not any(h[0] <= a and b <= h[2] and h[1] <= c and d <= h[3] for h in holes): quad((a, c, z), (b, c, z), (b, d, z), (a, d, z), m)
        for a, c, b, d in holes: j = jamb or m; quad((a, c, z - depth), (a, c, z), (a, d, z), (a, d, z - depth), j); quad((b, c, z), (b, c, z - depth), (b, d, z - depth), (b, d, z), j); quad((a, d, z), (b, d, z), (b, d, z - depth), (a, d, z - depth), j); quad((a, c, z - depth), (b, c, z - depth), (b, c, z), (a, c, z), j)
        return self
    def card(self, w, h, m, x=0, y=0, z=0, rot=(0, 0, 0), both=False):
        """a flat picture facing the front"""
        for k in ((1, -1) if both else (1,)):
            bm = bmesh.new(); uv = bm.loops.layers.uv.new('img'); f = bm.faces.new([bm.verts.new((k * a * w / 2, b * h / 2, k * .002 if both else 0)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            for l, q in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = q
            self.put(bm, m, (x, y, z), rot, False)
        return self
    def leaf(self, at, a, tilt, l, w, m, bend=.5, n=4):
        """a stiff blade that bends over"""
        bm = bmesh.new(); s = Vector((math.cos(a), 0, -math.sin(a))); o = Vector((math.sin(a), 0, math.cos(a))); p = Vector(at); q = tilt; R = []
        for i in range(n + 1): t = i / n; k = w * (1 - t ** 2.2) * (.55 + 1.6 * t * (1 - t)) + .001; R.append([bm.verts.new(p + s * k * e + Vector((0, abs(e) * k * .35, 0))) for e in (-1, 0, 1)]); q += bend / n; p = p + (o * math.sin(q) + Vector((0, math.cos(q), 0))) * (l / n)
        for a_, b in zip(R, R[1:]):
            for i in (0, 1): bm.faces.new((a_[i], a_[i + 1], b[i + 1], b[i]))
        return self.put(bm, m)
