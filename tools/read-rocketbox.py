"""Reads the recorded movement of the Microsoft Rocketbox library, one small file for each clip, for tools/build-moves.py.

The library is MIT licensed, Copyright (c) 2020 Microsoft: https://github.com/microsoft/Microsoft-Rocketbox

  PYTHONPATH=<path with bpy> python3 tools/read-rocketbox.py <path to microsoft-rocketbox> <folder for the clips> [part] [of how many]

Every clip becomes the turn of every bone the game uses, away from the pose everything is counted from (see tools/rocketbox.py), and
where the bone is. All of them take about an hour on one core, so start several with part 0, 1, 2... Clips that are there are left alone.
"""
import bpy, glob, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rocketbox import C, SRC, basis, unit  # noqa: E402


def read(path, out):
    name = os.path.basename(path).replace('.max.fbx', '').replace(' ', '_'); file = f'{out}/{name}.npz'
    if os.path.exists(file): return
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=path); scene = bpy.context.scene
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); a, b = next(x.frame_range for x in bpy.data.actions if x.name.startswith('Bip01|'))
    bones = [rig.pose.bones[f'Bip01 {v}'] for v in SRC.values()]; at = np.zeros((int(b) - int(a) + 1, len(bones), 3, 4))
    for i in range(len(at)):
        scene.frame_set(int(a) + i); world = np.array(rig.matrix_world)
        for j, p in enumerate(bones): at[i, j] = C @ (world @ np.array(p.matrix))[:3]
    turn = unit(at) @ np.stack([basis(name[0], k) for k in SRC])
    np.savez_compressed(file, D=turn.astype('f4'), P=at[..., 3].astype('f4'), names=list(SRC), fps=scene.render.fps)


if __name__ == '__main__':
    home, out = sys.argv[1:3]; part, of = (int(x) for x in (sys.argv[3:5] or (0, 1))); os.makedirs(out, exist_ok=True)
    for f in sorted(glob.glob(f'{home}/Assets/Animations/*/*.fbx'))[part::of]: read(f, out)
