// Leaves the skeleton, the clips and one triangle in assets/people.glb: the bodies come from tools/build-crowd.py.
//   node tools/build-people.mjs … && node tools/trim-people.mjs && node tools/pack.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../assets/people.glb', import.meta.url), glb = readFileSync(F), jl = glb.readUInt32LE(12), J = JSON.parse(glb.subarray(20, 20 + jl)), bin = glb.subarray(28 + jl), SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const out = [], views = [], acc = [], map = new Map(); let at = 0;
/** copies the numbers one accessor points at, or only the first few of them */
const keep = (i, count) => {
  const k = `${i}:${count || ''}`; if (map.has(k)) return map.get(k);
  const a = J.accessors[i], v = J.bufferViews[a.bufferView], w = SIZE[a.componentType] * N[a.type], step = v.byteStride || w, n = count || a.count, from = (v.byteOffset || 0) + (a.byteOffset || 0), pad = (4 - (w % 4)) % 4, stride = count ? w + pad : w, b = Buffer.alloc(Math.ceil((n * stride) / 4) * 4);
  for (let q = 0; q < n; q++) bin.copy(b, q * stride, from + q * step, from + q * step + w);
  views.push({ buffer: 0, byteOffset: at, byteLength: b.length, ...(count && a.type !== 'SCALAR' ? { byteStride: stride } : {}) }); out.push(b); at += b.length; const { byteOffset, min, max, ...rest } = a; acc.push({ ...rest, count: n, bufferView: views.length - 1, ...(count ? {} : { min, max }) }); map.set(k, acc.length - 1); return acc.length - 1;
};
const own = J.nodes.findIndex((n) => n.mesh !== undefined), P = J.meshes[J.nodes[own].mesh].primitives[0], attributes = {};
for (const k of ['POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0']) attributes[k] = keep(P.attributes[k], 3);
Object.assign(acc[attributes.POSITION], { min: [-1, -1, -1], max: [1, 1, 1] });
for (const s of J.skins) s.inverseBindMatrices = keep(s.inverseBindMatrices);
for (const a of J.animations) for (const s of a.samplers) { s.input = keep(s.input); s.output = keep(s.output); }
J.meshes = [{ name: 'body', primitives: [{ attributes, material: P.material }] }]; J.nodes[own].mesh = 0;
// the other meshes hang on the root or the scene: take their nodes out and count the rest again
const gone = new Set(J.nodes.map((n, i) => (n.mesh !== undefined && i !== own ? i : -1)).filter((i) => i >= 0)), num = []; let c = 0; J.nodes.forEach((n, i) => { num[i] = gone.has(i) ? -1 : c++; }); const re = (l) => l.filter((i) => !gone.has(i)).map((i) => num[i]);
J.nodes = J.nodes.filter((n, i) => !gone.has(i)); for (const n of J.nodes) if (n.children) n.children = re(n.children); for (const s of J.scenes) s.nodes = re(s.nodes); for (const s of J.skins) { s.joints = s.joints.map((i) => num[i]); if (s.skeleton !== undefined) s.skeleton = num[s.skeleton]; } for (const a of J.animations) for (const q of a.channels) q.target.node = num[q.target.node];
J.accessors = acc; J.bufferViews = views; J.buffers = [{ byteLength: at }]; const js = JSON.stringify(J), head = Buffer.from(js + ' '.repeat((4 - (Buffer.byteLength(js) % 4)) % 4)), h = Buffer.alloc(20), t = Buffer.alloc(8); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + head.length + at, 8); h.writeUInt32LE(head.length, 12); h.writeUInt32LE(0x4e4f534a, 16); t.writeUInt32LE(at, 0); t.writeUInt32LE(0x004e4942, 4);
writeFileSync(F, Buffer.concat([h, head, t, ...out])); console.log(`${(glb.length / 1e3) | 0} kB -> ${((28 + head.length + at) / 1e3) | 0} kB`);
