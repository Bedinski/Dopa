"""What the bodies and the moves of the Microsoft Rocketbox library have in common: its two skeletons, and the game's bones on top of them.

Every bone of the game is stored as a turn away from one pose: upright, arms straight out, palms down, legs straight, toes ahead.
The library's bones run along the limb with their x and bend round their z, which is all it takes to find that turn."""
import os
import numpy as np

C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # the library has z up and looks at -y
X, Y, Z = np.eye(3)
# the bones that move, in the order they are stored, then the fingers. Hips is a spare one on top of Body
BODY = ['Body', 'Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Head', 'ShoulderL', 'UpperArmL', 'LowerArmL', 'WristL', 'ShoulderR', 'UpperArmR', 'LowerArmR', 'WristR', 'UpperLegL', 'LowerLegL', 'UpperLegR', 'LowerLegR', 'FootL', 'FootR', 'ToeL', 'ToeR']
UPON = [-1, 0, 1, 2, 3, 4, 5, 4, 7, 8, 9, 4, 11, 12, 13, 0, 15, 0, 17, 16, 18, 19, 20]
FINGERS = [f + s for s in 'LR' for f in ('Thumb1', 'Thumb2', 'Index1', 'Index2', 'Ring1', 'Ring2')]
BONES = BODY + FINGERS
PARENT = UPON + [p for k, w in ((0, 10), (6, 14)) for p in (w, 23 + k, w, 25 + k, w, 27 + k)]
SRC = {'Body': 'Pelvis', 'Abdomen': 'Spine', 'Torso': 'Spine1', 'Chest': 'Spine2', 'Neck': 'Neck', 'Head': 'Head'}
for s in 'LR': SRC.update({k + s: f'{s} {v}' for k, v in {'Shoulder': 'Clavicle', 'UpperArm': 'UpperArm', 'LowerArm': 'Forearm', 'Wrist': 'Hand', 'UpperLeg': 'Thigh', 'LowerLeg': 'Calf', 'Foot': 'Foot', 'Toe': 'Toe0', 'Thumb1': 'Finger0', 'Thumb2': 'Finger01', 'Index1': 'Finger1', 'Index2': 'Finger11', 'Ring1': 'Finger3', 'Ring2': 'Finger31'}.items()})


def unit(m):
    """the turn in a matrix, without its size"""
    u, _, w = np.linalg.svd(m[..., :3, :3]); return u @ w


def frame_t(n):
    """how a bone of the library lies in the pose everything is counted from. None: just as it does at rest"""
    s = 1 if n.endswith('L') else -1; k = n[:-1]
    if k in ('UpperArm', 'LowerArm'): x, z = X * s, Y * s
    elif k in ('UpperLeg', 'LowerLeg', 'Foot'): x, z = -Y, -X
    elif k == 'Toe': x, z = Z, -X
    elif k[:4] in ('Wris', 'Thum', 'Inde', 'Ring'): x, z = X * s, -Z * s
    else: return None
    return np.stack([x, np.cross(z, x), z], 1)


_r = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rocketbox.npz'))
REST = {s: {k: _r[f'{s}|{v}'] for k, v in SRC.items()} for s in 'mf'}


def basis(sex, n):
    """what to undo to turn a bone of the library into a bone of the game"""
    t = frame_t(n); return (t if t is not None else REST[sex][n][:, :3]).T


def skeleton(sex):
    """every bone where it is on a body as it comes out of the library: its turn and its place; and how far each is from the one it hangs on"""
    R = {k: m[:, :3] @ basis(sex, k) for k, m in REST[sex].items()}; P = {k: m[:, 3] for k, m in REST[sex].items()}; R['Hips'], P['Hips'] = R['Body'], P['Body']
    return R, P, {n: (P[n] if PARENT[i] < 0 else R[BONES[PARENT[i]]].T @ (P[n] - P[BONES[PARENT[i]]])) for i, n in enumerate(BONES)}
