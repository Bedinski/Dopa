"""Models the street furniture in Blender and bakes one picture with its paint, rust, dirt and shade.
   python3 tools/build-props.py <folder> [size] [preview folder]      needs `pip install bpy`
Writes props.bin (the shapes), surf-props.webp (color) and surf-propsm.webp (red shade, green roughness, blue metal) into the folder."""
import json, os, random, struct, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from blend import *
from props_shapes import SHAPES, DENSE

OUT = sys.argv[1]; SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; PREV = sys.argv[3] if len(sys.argv) > 3 else None

# ---------- lay them out in a row, unwrap, bake ----------
objs = []; ids = {}
for i, (name, make) in enumerate(SHAPES.items()):
    T = Thing(name); random.seed(name); make(T); me = bpy.data.meshes.new(name); T.bm.normal_update(); T.bm.to_mesh(me); T.bm.free(); me.transform(FLIP)
    for m in T.mats: me.materials.append(m)
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); o.location = ((i % 8) * 9, (i // 8) * 9, 0); objs.append(o)
    a = me.attributes.new('id', 'INT', 'FACE'); a.data.foreach_set('value', [i] * len(me.polygons)); me.set_sharp_from_angle(angle=.7)
floor = bpy.data.meshes.new('floor'); floor.from_pydata([(-9, -9, 0), (80, -9, 0), (80, 80, 0), (-9, 80, 0)], [], [(0, 1, 2, 3)]); fo = bpy.data.objects.new('floor', floor); scene.collection.objects.link(fo)
bpy.ops.object.select_all(action='DESELECT')
for o in objs:
    bpy.context.view_layer.objects.active = o; o.select_set(True); w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 80; bpy.ops.object.modifier_apply(modifier='w'); o.select_set(False)
for o in objs: o.select_set(True)
bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.transform_apply(location=True, rotation=False, scale=False); bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; me = ob.data
me.uv_layers.new(name='bake'); me.uv_layers.active = me.uv_layers['bake']; me.uv_layers['bake'].active_render = True
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.1, island_margin=0, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
# big plain things get fewer pixels, small ones that carry a face or a word get more
uv = me.uv_layers['bake']; n = len(uv.data); U = np.empty(n * 2, np.float32); uv.data.foreach_get('uv', U); U = U.reshape(-1, 2); fid = np.empty(len(me.polygons), np.int32); me.attributes['id'].data.foreach_get('value', fid); ls = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_start', ls); lt = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', lt); lid = np.repeat(fid, lt); names = list(SHAPES); U *= np.array([DENSE.get(k, 1) for k in names], np.float32)[lid][:, None]; uv.data.foreach_set('uv', U.ravel())
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin_method='FRACTION', margin=1.6 / SIZE, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
pics = {}
for what in ('col', 'pack') if not os.environ.get('SHAPES_ONLY') else ():
    im = bpy.data.images.new(what, SIZE, SIZE, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'
    for M in MATS.values():
        t = M['tree']; n = t.nodes.new('ShaderNodeTexImage'); n.image = im; t.nodes.active = n; t.links.new(M[what], M['em'].inputs[0])
    scene.render.bake.margin = 6; scene.render.bake.use_clear = True; bpy.ops.object.bake(type='EMIT', margin=6); a = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); a = np.clip(a.reshape(SIZE, SIZE, 4)[::-1, :, :3], 0, 1)
    if what == 'col': a = np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
    pics[what] = Image.fromarray((a * 255 + .5).astype(np.uint8)); pics[what].save(os.path.join(OUT, 'surf-props.webp' if what == 'col' else 'surf-propsm.webp'), quality=84 if what == 'col' else 72, method=6)
# ---------- shapes: for every one its corners (position, normal, place in the picture) and triangles ----------
me.calc_loop_triangles(); me.corner_normals; blob = b''; index = {}; vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]; nr = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3); me.uv_layers['bake'].data.foreach_get('uv', (U := np.empty(len(me.loops) * 2, np.float32))); U = U.reshape(-1, 2); tl = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tl); tl = tl.reshape(-1, 3); tp = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get('polygon_index', tp)
for i, name in enumerate(names):
    T = tl[fid[tp] == i].ravel(); P = co[T] - np.array([(i % 8) * 9, (i // 8) * 9, 0], np.float32); P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1); N = nr[T]; N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1); Q = np.concatenate([np.round(P * 1000), np.round(N * 127), np.round(np.stack([U[T][:, 0], U[T][:, 1]], 1) * 65535)], 1).astype(np.int64); V, J = np.unique(Q, axis=0, return_inverse=True); J = J.ravel(); assert len(V) < 65536
    index[name] = [len(blob), len(V), len(J)]; blob += V[:, :3].astype('<i2').tobytes() + V[:, 6:8].astype('<u2').tobytes() + J.astype('<u2').tobytes() + np.concatenate([V[:, 3:6], np.zeros((len(V), 1), np.int64)], 1).astype('i1').tobytes(); blob += b'\0' * (-len(blob) % 4); print(f'{name:10} {len(V):5} corners {len(J) // 3:5} triangles')
head = json.dumps(index).encode(); head += b' ' * (-len(head) % 4); open(os.path.join(OUT, 'props.bin'), 'wb').write(struct.pack('<I', len(head)) + head + blob); print(len(blob), 'bytes')

if PREV:  # a look at them in the light of an afternoon
    for M in MATS.values():
        t = M['tree']; b = t.nodes.new('ShaderNodeBsdfPrincipled'); s = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(M['col'], b.inputs['Base Color']); t.links.new(M['pack'], s.inputs[0]); t.links.new(s.outputs[1], b.inputs['Roughness']); t.links.new(s.outputs[2], b.inputs['Metallic']); t.links.new(b.outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
    w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .62, .8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8; sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 4; sun.angle = .02; so = bpy.data.objects.new('s', sun); so.rotation_euler = (.8, .3, .6); scene.collection.objects.link(so)
    c = bpy.data.cameras.new('c'); co_ = bpy.data.objects.new('c', c); scene.collection.objects.link(co_); scene.camera = co_; c.lens = 60; scene.render.resolution_x = scene.render.resolution_y = 420; scene.cycles.samples = 24; scene.view_settings.view_transform = 'AgX'
    fm = bpy.data.materials.new('f'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.3, .29, .27, 1); floor.materials.append(fm)
    for i, name in enumerate(names):
        x, y = (i % 8) * 9, (i // 8) * 9; me.vertices; sel = co[tl[fid[tp] == i].ravel()] - np.array([x, y, 0], np.float32); h = float(sel[:, 2].max()); r = max(h, float(np.abs(sel[:, :2]).max()) * 1.7); at = Vector((x, y, h * .45)); d = Vector((.55, -.62, .56)).normalized() * r * 2.6; co_.location = at + d; co_.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); scene.render.filepath = os.path.join(PREV, f'prop-{name}.png'); bpy.ops.render.render(write_still=True)
