"""How people move: cuts takes out of the CMU motion capture library, puts them on the game's skeleton and packs them into assets/moves.bin.

The recordings are the Carnegie Mellon University Graphics Lab Motion Capture Database (http://mocap.cs.cmu.edu), free to copy, change and
redistribute, in the form fitted for dm_control (cmu_2020_dfe3e9e0.h5, 476 MB, https://storage.googleapis.com/dm_control/).

  python3 -I tools/build-moves.py path/to/cmu_2020_dfe3e9e0.h5 [path with h5py and numpy]
"""
import json, os, struct, sys
if len(sys.argv) > 2: sys.path.insert(0, sys.argv[2])
import h5py
import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DT = 0.03
# the recordings leave out the root itself and have a spare body behind the head. The first one sits at the root and turns with it
B = ['root', 'lfemur', 'ltibia', 'lfoot', 'ltoes', 'rhip', 'rfemur', 'rtibia', 'rfoot', 'rtoes', 'lowerback', 'upperback', 'thorax', 'lowerneck', 'upperneck', 'head', 'spare', 'lclavicle', 'lhumerus', 'lradius', 'lwrist', 'lhand', 'lfingers', 'lthumb', 'rclavicle', 'rhumerus', 'rradius', 'rwrist', 'rhand', 'rfingers', 'rthumb']
BI = {n: i for i, n in enumerate(B)}
# the bones that move, in the order they are stored. Everything else (fingers, helpers) stays as it is
BONES = ['Body', 'Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Head', 'ShoulderL', 'UpperArmL', 'LowerArmL', 'WristL', 'ShoulderR', 'UpperArmR', 'LowerArmR', 'WristR', 'UpperLegL', 'LowerLegL', 'UpperLegR', 'LowerLegR', 'FootL', 'FootR']


# ---------------------------------------------------------------- rotations, as arrays of matrices (…,3,3) and quaternions (…,4) x y z w
def mat(q):
    x, y, z, w = np.moveaxis(q / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(q.shape[:-1] + (3, 3))


def quat(m):
    m = np.asarray(m); t = np.empty(m.shape[:-2] + (4, 4)); a = lambda i, j: m[..., i, j]
    t[..., 0, 0] = a(0, 0) - a(1, 1) - a(2, 2); t[..., 1, 1] = a(1, 1) - a(0, 0) - a(2, 2); t[..., 2, 2] = a(2, 2) - a(0, 0) - a(1, 1); t[..., 3, 3] = a(0, 0) + a(1, 1) + a(2, 2)
    t[..., 0, 1] = t[..., 1, 0] = a(0, 1) + a(1, 0); t[..., 0, 2] = t[..., 2, 0] = a(0, 2) + a(2, 0); t[..., 1, 2] = t[..., 2, 1] = a(1, 2) + a(2, 1)
    t[..., 0, 3] = t[..., 3, 0] = a(2, 1) - a(1, 2); t[..., 1, 3] = t[..., 3, 1] = a(0, 2) - a(2, 0); t[..., 2, 3] = t[..., 3, 2] = a(1, 0) - a(0, 1)
    return np.linalg.eigh(t)[1][..., :, 3]


def qmul(a, b):
    ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0)
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)


def smooth(q):
    """no sign flips from one frame to the next"""
    q = q.copy(); s = np.sign(np.sum(q[1:] * q[:-1], -1)); s[s == 0] = 1; q[1:] *= np.cumprod(s, 0)[..., None]; return q


def nlerp(a, b, k):
    b = np.where(np.sum(a * b, -1, keepdims=True) < 0, -b, b); r = a + (b - a) * k; return r / np.linalg.norm(r, axis=-1, keepdims=True)


def rot(axis, a):
    c, s = np.cos(a), np.sin(a); x, y, z = axis; return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s], [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s], [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])


def frame(d, x):
    """axes of a limb: x is the hinge, y runs along it"""
    d, x = np.array(d, float), np.array(x, float); d /= np.linalg.norm(d); x -= d * (x @ d); x /= np.linalg.norm(x); return np.stack([x, d, np.cross(x, d)], 1)


# ---------------------------------------------------------------- the skeleton of the game, in the pose the bodies are cut for
class Rig:
    def __init__(s):
        b = open(f'{HERE}/assets/people.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); raw = b[28 + n:]; N = j['nodes']; sk = j['skins'][0]; name = lambda i: N[i]['name'].replace('.', '')
        a = j['accessors'][sk['inverseBindMatrices']]; v = j['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); inv = np.frombuffer(raw[o:o + a['count'] * 64], '<f4').reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
        c = open(f'{HERE}/assets/crowd.bin', 'rb').read() if os.path.exists(f'{HERE}/assets/crowd.bin') else crowd(); J = json.loads(c[4:4 + struct.unpack('<I', c[:4])[0]])['joints']
        par = {c: i for i, x in enumerate(N) for c in x.get('children', [])}; s.M = {}; s.par = {}
        for i, k in enumerate(sk['joints']):
            m = np.linalg.inv(inv[i]); m[:3, 3] *= 100; nm = name(k); m[:3, 3] = J.get(nm, m[:3, 3]); u, _, w = np.linalg.svd(m[:3, :3]); m[:3, :3] = u @ w; s.M[nm] = m; s.par[nm] = name(par[k]) if par[k] in sk['joints'] else None
        s.R = {k: m[:3, :3] for k, m in s.M.items()}; s.P = {k: m[:3, 3] for k, m in s.M.items()}


def crowd():
    """the packed twin of the file, when only that is there"""
    import base64, re
    t = open(f'{HERE}/assets/crowd.bin.js').read(); return base64.b64decode(re.search(r'["\'`]([A-Za-z0-9+/=]{1000,})["\'`]', t).group(1))


X, Y, Z = np.eye(3)
C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # the library has z up
SRC = {'arm': frame(-Y, X), 'leg': frame(-Y, X)}
# where every bone takes its turn from: body of the recording, limb axes there, limb axes of the game's people as they stand with arms out
MAP = {'Body': ('root', None, None), 'Hips': ('root', None, None), 'Abdomen': ('lowerback', None, None), 'Torso': ('upperback', None, None), 'Chest': ('thorax', None, None), 'Neck': ('upperneck', None, None), 'Head': ('head', None, None), 'ShoulderL': ('lclavicle', None, None), 'ShoulderR': ('rclavicle', None, None),
       'UpperArmL': ('lhumerus', 'arm', frame(X, -Y)), 'LowerArmL': ('lradius', 'arm', frame(X, -Y)), 'WristL': ('lhand', 'arm', frame(X, -Z)), 'UpperArmR': ('rhumerus', 'arm', frame(-X, Y)), 'LowerArmR': ('rradius', 'arm', frame(-X, Y)), 'WristR': ('rhand', 'arm', frame(-X, Z)),
       'UpperLegL': ('lfemur', 'leg', frame(-Y, X)), 'LowerLegL': ('ltibia', 'leg', frame(-Y, X)), 'UpperLegR': ('rfemur', 'leg', frame(-Y, X)), 'LowerLegR': ('rtibia', 'leg', frame(-Y, X)), 'FootL': ('lfoot', 'leg', frame(Z, X)), 'FootR': ('rfoot', 'leg', frame(Z, X))}


class Lib:
    def __init__(s, path): s.f = h5py.File(path, 'r'); s.rig = Rig(); s.k = {}

    def take(s, key):
        """one recording on the game's skeleton: turns of all bones in the world, where the hips and ankles are"""
        if key in s.k: return s.k[key]
        w = s.f['CMU_' + key]['walkers/walker_0']; P = w['body_positions'][:].reshape(31, 3, -1).transpose(2, 0, 1) @ C.T; q = w['body_quaternions'][:].reshape(31, 4, -1).transpose(2, 0, 1); Q = C @ mat(np.concatenate([q[..., 1:], q[..., :1]], -1)); T = len(P); G = s.rig; D = {}
        for b, (o, f, g) in MAP.items(): D[b] = Q[:, BI[o]] if f is None else Q[:, BI[o]] @ SRC[f] @ g.T
        # in this library everybody's right arm hangs 16 degrees too far out and is wrung outwards: put it back, the less the higher it is raised
        c = D['Chest']; u = D['UpperArmR']; dn = np.clip(-np.einsum('tji,tj->ti', c, u @ -X)[:, 1], 0, 1); hz = lambda ax, an: mat(np.concatenate([np.sin(an / 2)[:, None] * ax, np.cos(an / 2)[:, None]], -1)); fix = c @ hz(Z, np.radians(15) * dn) @ np.swapaxes(c, -1, -2); tw = u @ hz(-X, np.radians(-20) * dn) @ np.swapaxes(u, -1, -2)
        for b in ('UpperArmR', 'LowerArmR', 'WristR'): D[b] = fix @ tw @ D[b]
        # half of the turn of the hand happens in the forearm
        for a in 'LR':
            l, h = D['LowerArm' + a], D['Wrist' + a]; ax = X if a == 'L' else -X; r = quat(np.swapaxes(l, -1, -2) @ h); t = r[..., :3] @ ax; tw = np.concatenate([t[..., None] * ax, r[..., 3:]], -1); tw *= np.sign(tw[..., 3:] + 1e-12); an = 2 * np.arctan2(np.sum(tw[..., :3] * ax, -1), tw[..., 3]) * 0.5; hq = np.concatenate([np.sin(an / 2)[..., None] * ax, np.cos(an / 2)[..., None]], -1); D['LowerArm' + a] = l @ mat(hq)
        up = G.P['UpperLegL'][1] - G.P['LowerLegL'][1]; lo = G.P['LowerLegL'][1] - G.P['FootL'][1]; k = (up + lo) / (0.404945 + 0.415693)
        s.k[key] = dict(D=D, root=(P[:, BI['lfemur']] + P[:, BI['rfemur']]) / 2 * k, ank={a: P[:, BI[a.lower() + 'foot']] * k for a in 'LR'}, toe={a: P[:, BI[a.lower() + 'toes']] * k for a in 'LR'}, n=T); return s.k[key]


ANK = {'L': np.array([0.121, 0.085, -0.018]), 'R': np.array([-0.121, 0.085, -0.018])}
SOLE = [np.array([0, -0.085, -0.045]), np.array([0, -0.085, 0.135])]  # heel and ball of the foot, seen from the ankle


def turn_y(a): return rot(Y, a)


class Clip:
    """a piece of a recording: every bone as a turn in the world, the hips where they are"""
    def __init__(s, lib, key, a, b):
        t = lib.take(key); s.rig = lib.rig; s.D = {k: v[a:b].copy() for k, v in t['D'].items()}; s.root = t['root'][a:b].copy(); s.n = b - a

    def spin(s, R):
        for k in s.D: s.D[k] = R @ s.D[k]
        s.root = s.root @ R.T

    def heading(s, i=slice(None)): f = s.D['Body'][i] @ Z; f = f.reshape(-1, 3).mean(0); return np.arctan2(f[0], f[2])

    def ankles(s):
        """where the ankles are, from hips and leg turns: the game's legs, not the recorded ones"""
        P = s.rig.P; o = {}
        hip0 = (P['UpperLegL'] + P['UpperLegR']) / 2
        for a in 'LR': o[a] = s.root + s.D['Body'] @ (P['UpperLeg' + a] - hip0) + s.D['UpperLeg' + a] @ (P['LowerLeg' + a] - P['UpperLeg' + a]) + s.D['LowerLeg' + a] @ (ANK[a] - P['LowerLeg' + a])
        return o

    def joint(s, name):
        """where a joint of the upper body is"""
        G = s.rig; hip0 = (G.P['UpperLegL'] + G.P['UpperLegR']) / 2; path = [name]
        while path[-1] != 'Body': path.append(G.par[path[-1]])
        p = s.root + s.D['Body'] @ (G.P['Body'] - hip0)
        for a, b in zip(path[::-1], path[-2::-1]): p = p + s.D[a] @ (G.P[b] - G.P[a])
        return p

    def reach(s, side, to, out, hand):
        """put a hand somewhere: the elbow bends towards 'out'. hand: turn of the hand in the world"""
        G = s.rig; a = s.joint('UpperArm' + side); l1 = np.linalg.norm(G.P['LowerArm' + side] - G.P['UpperArm' + side]); l2 = np.linalg.norm(G.P['Wrist' + side] - G.P['LowerArm' + side]); d = to - a; r = np.linalg.norm(d, axis=1, keepdims=True); u = d / r; r = np.minimum(r, (l1 + l2) * 0.985)
        x = (l1 * l1 - l2 * l2 + r * r) / (2 * r); h = np.sqrt(np.maximum(l1 * l1 - x * x, 0)); o = np.array(out, float) - u * (u @ np.array(out, float))[:, None]; o /= np.linalg.norm(o, axis=1, keepdims=True); e = a + u * x + o * h; w = a + u * r; F = MAP['UpperArm' + side][2].T
        for i in range(s.n): d1, d2 = e[i] - a[i], w[i] - e[i]; ax = np.cross(d1, d2); s.D['UpperArm' + side][i] = frame(d1, ax) @ F; s.D['LowerArm' + side][i] = frame(d2, ax) @ F
        s.D['Wrist' + side][:] = hand

    def calm(s, k):
        """keep every frame near the most upright moments of the clip: standing at ease in a stance instead of ducking about"""
        t = np.argsort(-s.root[:, 1])[:max(3, s.n // 4)]; s.root += (s.root[t].mean(0) - s.root) * k
        for b in s.D:
            u, _, w = np.linalg.svd(s.D[b][t].mean(0)); m = u @ np.diag([1, 1, np.linalg.det(u @ w)]) @ w; s.D[b] = np.stack([mat(x) for x in nlerp(np.stack([quat(x) for x in s.D[b]]), quat(m), k)])

    def hold(s, how):
        """both hands on a gun. Places are seen from between the shoulders, x to their left, z ahead"""
        for b, g in how.get('yaw', {}).items():
            for n in ([b, 'ShoulderL', 'ShoulderR'] if b == 'Chest' else [b]): s.D[n] = turn_y(np.radians(g)) @ s.D[n]
        c = (s.joint('UpperArmL') + s.joint('UpperArmR')) / 2; c[:] = c.mean(0) + (c - c.mean(0)) * 0.8; b = np.array(how['aim'], float); b /= np.linalg.norm(b); up = np.array(how.get('up', [0, 1, 0]), float); up -= b * (up @ b); up /= np.linalg.norm(up); W = np.stack([-up, b, np.cross(-up, b)], 1)
        s.reach('R', c + np.array(how['R']), how.get('outR', [-0.5, -1, -0.1]), W @ s.rig.R['WristR'].T)
        if 'L' in how: d = np.array(how.get('handL', [-0.55, 0.1, 0.8]), float); n = np.array(how.get('palmL', [-0.7, 0.55, -0.5]), float); s.reach('L', c + np.array(how['L']), how.get('outL', [0.6, -1, -0.1]), frame(d, np.cross(d, n)) @ frame(X, -Z).T)

    def floor(s):
        """for bodies that lie, roll and get up: nothing goes through the ground and something always rests on it"""
        G = s.rig; A = s.ankles(); L = [A[a][:, 1] + (s.D['Foot' + a] @ p)[:, 1] for a in 'LR' for p in SOLE]; hip0 = (G.P['UpperLegL'] + G.P['UpperLegR']) / 2
        L += [s.root[:, 1] - 0.105] + [s.joint(n)[:, 1] - r for n, r in (('Torso', 0.1), ('Chest', 0.11), ('Head', 0.07), ('UpperArmL', 0.06), ('UpperArmR', 0.06), ('LowerArmL', 0.04), ('LowerArmR', 0.04), ('WristL', 0.03), ('WristR', 0.03))]
        L += [(s.root + s.D['Body'] @ (G.P['UpperLeg' + a] - hip0) + s.D['UpperLeg' + a] @ (G.P['LowerLeg' + a] - G.P['UpperLeg' + a]))[:, 1] - 0.055 for a in 'LR']
        l = np.min(L, 0); k = np.ones(3) / 3; s.root[:, 1] -= np.convolve(np.pad(l, 1, 'edge'), k, 'valid')

    def low(s):
        """lowest point under the feet, frame by frame"""
        A = s.ankles(); return np.min([A[a][:, 1] + (s.D['Foot' + a] @ p)[:, 1] for a in 'LR' for p in SOLE], 0)

    def ground(s, air):
        """feet on the ground: always one of them, or (when running and jumping) most of the time"""
        l = s.low()
        if air: s.root[:, 1] -= np.percentile(l, 12); return
        k = np.ones(5) / 5; p = np.concatenate([[l[0]] * 2, l, [l[-1]] * 2]); s.root[:, 1] -= np.convolve(p, k, 'valid')

    def resample(s, n):
        x = np.linspace(0, s.n - 1, n); i = np.minimum(x.astype(int), s.n - 2); f = (x - i)
        s.root = s.root[i] + (s.root[i + 1] - s.root[i]) * f[:, None]
        for k in s.D: q = smooth(quat(s.D[k])); s.D[k] = mat(nlerp(q[i], q[i + 1], f[:, None]))
        s.n = n

    def close(s):
        """last frame meets the first one: what is missing is spread over the whole loop"""
        u = np.linspace(0, 1, s.n); s.root += (s.root[0] - s.root[-1]) * u[:, None]
        for k in s.D: e = quat(s.D[k][-1].T @ s.D[k][0]); e = e * (1 if e[3] >= 0 else -1); s.D[k] = s.D[k] @ mat(nlerp(np.array([0, 0, 0, 1.0]), e, u[:, None]))

    def start(s):
        """a loop of steps begins where the left foot lands"""
        d = stride(s.D, s.ankles())[:-1]; i = int(d.argmax()); o = np.concatenate([np.roll(np.arange(s.n - 1), -i), [i]]); s.root = s.root[o]
        for k in s.D: s.D[k] = s.D[k][o]

    def local(s):
        """turn of every bone as the game wants it, and the place of the bone all others hang from"""
        G = s.rig; W = {k: s.D[k] @ G.R[k] for k in BONES}; W['Root'] = np.broadcast_to(G.R['Root'], (s.n, 3, 3)); hip0 = (G.P['UpperLegL'] + G.P['UpperLegR']) / 2
        pos = (s.root + s.D['Body'] @ (G.P['Body'] - hip0) - G.P['Root']) @ G.R['Root']
        return pos, np.stack([smooth(quat(np.swapaxes(W[G.par[k]], -1, -2) @ W[k])) for k in BONES], 1)


def feat(D, root): return np.concatenate([np.stack([D[k] for k in ('Body', 'Chest', 'Head', 'UpperArmL', 'UpperArmR', 'LowerArmL', 'LowerArmR', 'UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR', 'FootL', 'FootR')], 1).reshape(len(root), -1), root[:, 1:2] * 4], 1)


def upright(D):
    """the same pose whatever way it looks"""
    f = D['Body'] @ Z; a = np.arctan2(f[:, 0], f[:, 2]); c, s = np.cos(-a), np.sin(-a); o = np.zeros_like(c); R = np.stack([c, o, s, o, o + 1, o, -s, o, c], -1).reshape(-1, 3, 3); return {k: R @ v for k, v in D.items()}


def stride(D, ank):
    """how far the left foot is ahead of the right one"""
    f = D['Body'] @ Z; f[:, 1] = 0; return np.convolve(np.pad(np.sum((ank['L'] - ank['R']) * f, 1), 1, 'edge'), np.ones(3) / 3, 'valid')


def steps(lib, key, a, b, n=1, span=(0.75, 2.2), pace=0.4):
    """the cleanest n double steps between two times: the two moments that look most alike with n left and n right steps in between, walking straight"""
    t = lib.take(key); D = upright(t['D']); f = t['D']['Body'] @ Z; d = stride(t['D'], t['ank']); F = feat(D, t['root']); V = np.gradient(F, axis=0) * 3; h = np.unwrap(np.arctan2(f[:, 0], f[:, 2])); r = t['root'][:, [0, 2]]
    a, b = max(a, 1), min(b, t['n'] - 2); up = np.concatenate([[0], np.cumsum((d[1:] > 0) & (d[:-1] <= 0))]); dn = np.concatenate([[0], np.cumsum((d[1:] <= 0) & (d[:-1] > 0))]); best = None
    for p in range(a, b):
        for q in range(p + int(span[0] * n / DT), min(b, p + int(span[1] * n / DT)) + 1):
            if up[q] - up[p] != n or dn[q] - dn[p] != n: continue
            v = np.linalg.norm(r[q] - r[p]) / ((q - p) * DT)
            if v < pace: continue
            e = np.linalg.norm(F[p] - F[q]) + np.linalg.norm(V[p] - V[q]) + abs(h[q] - h[p]) * 6 + np.ptp(h[p:q]) * 0.6
            if best is None or e < best[0]: best = (e, p, q)
    return best


def loop(lib, key, a, b, lo, hi):
    """two moments that look alike, far enough apart"""
    t = lib.take(key); F = feat(upright(t['D']), t['root']); V = np.gradient(F, axis=0) * 4; F = np.concatenate([F, V], 1); a, b = max(a, 1), min(b, t['n'] - 2); best = None; r = t['root'][:, [0, 2]]; f = t['D']['Body'] @ Z; h = np.unwrap(np.arctan2(f[:, 0], f[:, 2]))
    for p in range(a, b - lo, 2):
        q = np.arange(p + lo, min(p + hi, b), 1)
        if not len(q): continue
        e = np.linalg.norm(F[q] - F[p], axis=1) + np.linalg.norm(r[q] - r[p], axis=1) * 8 + abs(h[q] - h[p]) * 5; i = int(e.argmin())
        if best is None or e[i] < best[0]: best = (e[i], p, int(q[i]))
    return best


def cut(lib, name, c):
    """c: rec, from/to in seconds, kind (step, idle, once), fps and small corrections"""
    key = c['rec']; T = lib.take(key)['n']; a, b = [int(round(x / DT)) for x in c.get('at', (0, T * DT))]; b = min(b, T); kind = c['kind']; e = 0
    if kind == 'step': e, a, b = steps(lib, key, a, b, c.get('n', 1), c.get('span', (0.5, 0.95) if c.get('air') else (0.75, 2.2)), c.get('pace', 1.8 if c.get('air') else 0.4))
    if kind == 'idle' and c.get('len'): e, a, b = loop(lib, key, a, b, *[int(x / DT) for x in c['len']])
    k = Clip(lib, key, a, b + 1 if b < T else b); v = 0
    if kind == 'step':
        m = k.root[-1] - k.root[0]; m[1] = 0; v = np.linalg.norm(m) / ((k.n - 1) * DT); way = np.arctan2(m[0], m[2]); k.spin(turn_y(-way)); u = np.linspace(0, 1, k.n); k.root[:, 2] -= u * (k.root[-1, 2] - k.root[0, 2]); k.root[:, [0, 2]] -= k.root[:-1, [0, 2]].mean(0)
    else:
        k.spin(turn_y(-k.heading({'idle': slice(None), 'once': slice(0, 6), 'end': slice(-6, None)}[c.get('face', kind)]))); o = k.root[-1 if c.get('face') == 'end' else slice(0, 6)][..., [0, 2]].reshape(-1, 2).mean(0) if kind == 'once' else k.root[:, [0, 2]].mean(0); k.root[:, [0, 2]] -= o
        if kind == 'idle': k.root[:, [0, 2]] *= c.get('sway', 1)
    if c.get('mirror'): mirror(k)
    sec = (k.n - 1) * DT; fps = c.get('fps', 20 if kind != 'once' else 25); k.resample(max(3, int(round(sec * fps)) + 1))
    if kind != 'once': k.close()
    if c.get('pin'): w = min(k.n | 1, 2 * int(0.3 * (k.n - 1) / sec) + 1) if sec else 1; k.root[:, [0, 2]] -= np.stack([np.convolve(np.pad(k.root[:, i], w // 2, 'edge'), np.ones(w) / w, 'valid') for i in (0, 2)], 1)[:k.n]
    if c.get('calm'): k.calm(c['calm'])
    if c.get('lie'): k.floor()
    else: k.ground(c.get('air'))
    if c.get('hips'): sway(k, c['hips'])
    if c.get('hold'): k.hold(TAKES['holds'][c['hold']])
    if kind != 'once': k.close()
    if kind == 'step': k.start()
    if c.get('turn'): k.spin(turn_y(np.radians(c['turn'])))
    pos, q = k.local(); return dict(pos=pos, q=q, sec=sec, loop=kind != 'once', v=round(float(v) * 1.0, 3), n=k.n, e=round(float(e), 2), rec=key, at=(round(a * DT, 2), round(b * DT, 2)), k=c.get('n', 1) if kind == 'step' else 0)


def sway(k, h):
    """hips that swing with the steps: the side whose foot carries the weight goes up and out, arms closer to the body"""
    A = k.ankles(); d = (A['L'][:, 2] - A['R'][:, 2]); d /= np.abs(d).max(); p = np.arctan2(np.roll(d, -max(1, k.n // 24)) - d, d * 0.3); w = np.sin(np.unwrap(p)); ph = 2 * np.pi * np.arange(k.n) / (k.n - 1); w = np.cos(ph - 2 * np.pi * (int(d[:-1].argmax()) / (k.n - 1)) - np.pi * 0.35)
    for i in range(k.n):
        R = rot(Z, np.radians(h) * w[i]); k.D['Body'][i] = R @ k.D['Body'][i]; k.D['Hips'][i] = R @ k.D['Hips'][i]; k.D['Abdomen'][i] = rot(Z, np.radians(h) * w[i] * 0.4) @ k.D['Abdomen'][i]
    k.root[:, 0] += w * h * 0.0022


def mirror(k):
    """left becomes right"""
    F = np.diag([-1.0, 1, 1]); o = {}
    for n, v in k.D.items(): m = n[:-1] + {'L': 'R', 'R': 'L'}[n[-1]] if n[-1] in 'LR' and n not in ('Body',) else n; o[m] = F @ v @ F
    k.D = o; k.root[:, 0] *= -1


def pack(clips, extra):
    out = bytearray(); H = {'bones': BONES, 'clips': {}, **extra}
    for n, c in clips.items():
        q = c['q'] / np.linalg.norm(c['q'], axis=-1, keepdims=True); i = np.abs(q).argmax(-1); s = np.sign(np.take_along_axis(q, i[..., None], -1)); q = q * s
        o = np.array([[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]])[i]; r = np.round(np.take_along_axis(q, o, -1) / 0.70711 * 16383).astype(int) * 2; r[..., 0] |= i & 1; r[..., 1] |= i >> 1
        p = np.round(c['pos'] * 8000).astype(int); a = np.concatenate([p, r.reshape(len(p), -1)], 1); assert np.abs(a).max() < 32768; H['clips'][n] = {'o': len(out) // 2, 'n': c['n'], 's': round(c['sec'], 3), **({'loop': 1} if c['loop'] else {}), **({'v': c['v'], 'k': c['k']} if c['k'] else {})}; out += a.astype('<i2').tobytes()
    h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); return struct.pack('<I', len(h)) + h + bytes(out)


TAKES = json.load(open(f'{HERE}/tools/moves.json'))
if __name__ == '__main__':
    lib = Lib(sys.argv[1]); O = {}
    for name, c in TAKES['clips'].items():
        try: r = O[name] = cut(lib, name, c)
        except TypeError: print(name, 'no steps found'); continue
        print(f"{name:12} {r['rec']} {r['at'][0]:6}-{r['at'][1]:6} {r['sec']:5.2f}s {r['n']:4} frames  speed {r['v']:5} miss {r['e']}")
    b = pack(O, {'hands': TAKES['hands']}); open(f'{HERE}/assets/moves.bin', 'wb').write(b); print(len(b), 'bytes', sum(c['n'] for c in O.values()), 'frames')
