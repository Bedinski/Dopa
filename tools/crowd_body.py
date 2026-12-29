"""Puts the MakeHuman body of tools/build-cast.py into the pose of the rig in assets/people.glb: arms out, palms down, feet together.
   Everything here is in metres, feet at 0, facing +z, left hand on +x."""
import json, struct, sys, os, importlib.util
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('build', HERE + '/build-cast.py'); B = importlib.util.module_from_spec(sp); sys.modules['build'] = B; sp.loader.exec_module(B)

# the joints of the rig, in the order the skin uses them
def rig(path):
    b = open(path, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + jl]); S = J['skins'][0]; a = J['accessors'][S['inverseBindMatrices']]; v = J['bufferViews'][a['bufferView']]
    m = np.frombuffer(b, '<f4', a['count'] * 16, 28 + jl + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, 4, 4).transpose(0, 2, 1); return [J['nodes'][j]['name'].replace('.', '') for j in S['joints']], np.linalg.inv(m)[:, :3, 3] * 100
BONES, BIND = rig(HERE + '/../assets/people.glb'); BI = {n: i for i, n in enumerate(BONES)}
# longer arms than the rig came with: this is where the joints go now. Legs stay, because the feet of its clips are nailed to the ground
SHO, ELB, WRI = np.array([.19, 1.43, -.01]), np.array([.437, 1.43, -.02]), np.array([.682, 1.43, .01])
HIPY = .95
unit = lambda v: v / max(np.linalg.norm(v), 1e-9)
def minrot(a, b):
    a, b = unit(a), unit(b); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-8 else B.rot(c / s, np.arctan2(s, a @ b))
def ease(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

class Pose:
    """one body shape: v is the base mesh as MakeHuman has it (decimetres). fold(p, w) takes any point with MakeHuman weights along"""
    def __init__(self, v, sex):
        J = {k: (a / 10, b / 10) for k, (a, b) in B.joints(v).items()}; fl = v[:B.BODY, 1].min() / 10; lift = np.array([0, -fl, 0]); J = {k: (a + lift, b + lift) for k, (a, b) in J.items()}; self.lift = lift; self.J = J
        s = self.s = {'male': 1.004, 'female': 1.085}[sex]; hip, neck, zn = J['upperleg01.L'][0][1], J['neck01'][0][1], J['neck01'][0][2]; self.neck = {'male': 1.51, 'female': 1.487}[sex]
        ys, yt = [0, hip * .5, hip, neck], [HIPY - hip * s, HIPY - hip * s * .5, HIPY, self.neck]
        def G(p): y = p[:, 1]; q = np.interp(y, ys, yt); q = np.where(y > neck, self.neck + (y - neck) * s, q); q = np.where(y < 0, HIPY - hip * s + y * s, q); return np.stack([p[:, 0] * s, q, p[:, 2] * s + np.interp(y, [hip, neck], [-.03, -.012 - zn * s])], 1)
        g1 = lambda p: G(p[None])[0]; F = {}; self.G = G; self.at = {}
        aff = lambda h, H, R, k=1., ax=None: (h, H, R @ ((np.eye(3) + (k - 1) * np.outer(ax, ax)) if ax is not None else np.eye(3)) * s)
        for S, m in (('L', 1), ('R', -1)):
            X = np.array([m, 1, 1]); hd = lambda b: J[f'{b}.{S}'][0]
            # arms
            c0, sh, el, wr = hd('clavicle'), hd('upperarm01'), hd('lowerarm01'), hd('wrist'); cT = g1(c0); sT = g1(sh); sT = np.array([m * (abs(sT[0]) * .5 + SHO[0] * .5), SHO[1] - (.012 if sex == 'female' else 0), SHO[2]]); eT, wT = ELB * X, WRI * X
            d = unit(sh - c0); R = minrot(d, sT - cT); F[f'clavicle.{S}'] = F[f'shoulder01.{S}'] = aff(c0, cT, R, np.linalg.norm(sT - cT) / np.linalg.norm(sh - c0) / s, d)
            d = unit(el - sh); Ru = minrot(d, eT - sT); F[f'upperarm01.{S}'] = F[f'upperarm02.{S}'] = aff(sh, sT, Ru, np.linalg.norm(eT - sT) / np.linalg.norm(el - sh) / s, d)
            d = unit(wr - el); Rl = minrot(Ru @ d, wT - eT) @ Ru; k = np.linalg.norm(wT - eT) / np.linalg.norm(wr - el) / s
            h1 = unit(hd('finger3-1') - wr); h2 = hd('finger2-1') - hd('finger5-1'); h2 = unit(h2 - h1 * (h2 @ h1)); src = np.stack([h1, h2, np.cross(h1, h2)], 1); t1, t2 = np.array([m, 0, 0.]), np.array([0, 0, 1.]); Rh = np.stack([t1, t2, np.cross(t1, t2)], 1) @ src.T
            Q = Rh @ Rl.T; a = np.arctan2((Q[2, 1] - Q[1, 2]) * m, Q[1, 1] + Q[2, 2]); ax = np.array([m, 0, 0.])
            for b, f in (('lowerarm01', .25), ('lowerarm02', .75)): F[f'{b}.{S}'] = aff(el, eT, B.rot(ax, a * f) @ Rl, k, d)
            F[f'wrist.{S}'] = aff(wr, wT, Rh); hand = lambda p: wT + Rh @ (p - wr) * s
            for i in (1, 2, 3, 4): F[f'metacarpal{i}.{S}'] = F[f'wrist.{S}']
            for f in (1, 2, 3, 4, 5):
                H = hand(hd(f'finger{f}-1')); Rp = Rh
                for q in (1, 2, 3):
                    h, t = J[f'finger{f}-{q}.{S}']; want = [np.array([.66, -.25, .7]), np.array([.8, -.2, .56]), np.array([.86, -.2, .46])][q - 1] if f == 1 else np.array([1, -.05 * q, (3 - f) * .05]); Rf = minrot(Rp @ (t - h), want * X) @ Rp; F[f'finger{f}-{q}.{S}'] = aff(h, H, Rf); self.at[f'{f}-{q}{S}'] = H; H = H + Rf @ (t - h) * s; Rp = Rf
            # legs
            hp, kn, an = hd('upperleg01'), hd('lowerleg01'), hd('foot'); hT = g1(hp); kT = np.array([m * .118, .53, .018]); toe = hd('toe2-1') - an; foot = np.array([m * .12, (an[1]) * s, -.012])
            d = unit(kn - hp); F[f'upperleg01.{S}'] = F[f'upperleg02.{S}'] = aff(hp, hT, minrot(d, kT - hT), np.linalg.norm(kT - hT) / np.linalg.norm(kn - hp) / s, d)
            d = unit(an - kn); F[f'lowerleg01.{S}'] = F[f'lowerleg02.{S}'] = aff(kn, kT, minrot(d, foot - kT), np.linalg.norm(foot - kT) / np.linalg.norm(an - kn) / s, d)
            yaw = np.arctan2(toe[0], toe[2]) - m * .1; Rf = B.rot([0, 1, 0], -yaw)
            for b in B.BN:
                if b.endswith('.' + S) and (b.startswith('toe') or b.startswith('foot')): F[b] = aff(an, foot, Rf)
            self.at['foot' + S] = foot; self.at['knee' + S] = kT; self.at['sho' + S] = sT
        self.F = F; self.head = g1(J['head'][0]); self.eye = {S: g1(J[f'eye.{S}'][0]) for S in 'LR'}
    def fold(self, p, w):
        """p: points in metres as MakeHuman stands (feet at 0), w: their MakeHuman weights"""
        lim = np.array([b in self.F for b in B.BN]); o = self.G(p) * w[:, ~lim].sum(1, keepdims=True)
        for i, b in enumerate(B.BN):
            if b in self.F and (w[:, i] > 1e-5).any(): h, H, R = self.F[b]; o += (H + (p - h) @ R.T) * w[:, i:i + 1]
        return o

MW = B.W.copy()
def to_rig(p):
    """MakeHuman weights of the base mesh, handed over to the bones of the rig. The spine is split by height, so it bends in one long curve"""
    R = np.zeros((B.NV, len(BONES))); col = {}
    for b in B.BN:
        n, S = (b[:-2], b[-1]) if b[-2:] in ('.L', '.R') else (b, '')
        if n in ('clavicle', 'shoulder01'): col[b] = 'Shoulder' + S
        elif n.startswith('upperarm'): col[b] = 'UpperArm' + S
        elif n.startswith('lowerarm'): col[b] = 'LowerArm' + S
        elif n.startswith('wrist') or n.startswith('metacarpal'): col[b] = 'Wrist' + S
        elif n.startswith('finger'): f, q = int(n[6]), int(n[8]); col[b] = (f'Thumb{q}' if f == 1 else ['', '', 'Index', 'Middle', 'Ring', 'Pinky'][f] + str(q + 1)) + S
        elif n.startswith('upperleg'): col[b] = 'UpperLeg' + S
        elif n.startswith('lowerleg'): col[b] = 'LowerLeg' + S
        elif n.startswith('foot') or n.startswith('toe'): col[b] = 'Foot' + S
        elif n in ('neck01', 'neck02', 'neck03'): col[b] = 'Neck'
        elif n in ('root', 'pelvis', 'breast') or n.startswith('spine'): col[b] = None
        else: col[b] = 'Head'
    y = p[:, 1]; cuts = [('Hips', .9), ('Abdomen', 1.0), ('Torso', 1.17), ('Chest', 1.37)]; left = np.ones(len(p)); part = {}
    for i in range(3, 0, -1): t = ease(cuts[i][1] - .06, cuts[i][1] + .06, y); part[cuts[i][0]] = left * t; left = left * (1 - t)
    part['Hips'] = left
    for i, b in enumerate(B.BN):
        if col[b]: R[:, BI[col[b]]] += MW[:, i]
        else:
            for n, k in part.items(): R[:, BI[n]] += MW[:, i] * k
    return R / np.maximum(R.sum(1, keepdims=True), 1e-9)

# who the clothes are cut for
ETH = {'male': {'caucasian': .55, 'african': .25, 'asian': .2}, 'female': {'caucasian': .55, 'african': .25, 'asian': .2}}
D = lambda *a: dict(zip(a[::2], a[1::2]))
SHAPES = {
  'male': {
    'avg': dict(build=D('averagemuscle-averageweight', 1)), 'slim': dict(build=D('minmuscle-averageweight', .5, 'averagemuscle-minweight', .5)), 'fit': dict(build=D('maxmuscle-averageweight', .6, 'averagemuscle-averageweight', .4), face=D('torso/torso-vshape-incr', .3)),
    'heavy': dict(age=.4, build=D('averagemuscle-maxweight', 1.1), face=D('stomach/stomach-pregnant-incr', .55, 'stomach/stomach-tone-decr', .8, 'torso/torso-scale-depth-incr', .35, 'torso/torso-scale-horiz-incr', .35, 'hip/hip-scale-horiz-incr', .4, 'neck/neck-double-incr', .5)), 'big': dict(build=D('maxmuscle-averageweight', 1.05), face=D('torso/torso-muscle-pectoral-incr', .8, 'torso/torso-vshape-incr', .6, 'neck/neck-scale-horiz-incr', .6))},
  'female': {
    'avg': dict(build=D('averagemuscle-averageweight', 1)), 'slim': dict(build=D('averagemuscle-minweight', .55, 'averagemuscle-averageweight', .45)), 'curvy': dict(build=D('averagemuscle-maxweight', .35, 'averagemuscle-averageweight', .65)), 'heavy': dict(age=.4, build=D('averagemuscle-maxweight', 1.1), face=D('stomach/stomach-pregnant-incr', .3, 'stomach/stomach-tone-decr', .8, 'torso/torso-scale-horiz-incr', .3, 'hip/hip-scale-horiz-incr', .5, 'buttocks/buttocks-volume-incr', .4))}}
class Body:
    def __init__(self, sex, c):
        self.sex = sex; self.v = B.shape(dict(dict(sex=sex, eth=ETH[sex]), **c)); self.P = Pose(self.v, sex); self.m = self.v / 10 + self.P.lift; self.p = self.P.fold(self.m, MW)
def fit(f, body):
    """a MakeHuman garment, on this body, in the pose of the rig"""
    m, a, r, w, p = B.fit(f, body.v); wm = np.einsum('vk,vkj->vj', np.clip(w, 0, None), MW[r]); wm /= np.maximum(wm.sum(1, keepdims=True), 1e-9); return a, r, np.clip(w, 0, None), body.P.fold(p / 10 + body.P.lift, wm)
