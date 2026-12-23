// Lighter triangle lists for the street people, written to assets/people-lod.bin.
//   npm i meshoptimizer && node tools/build-lod.mjs && node tools/pack.mjs
// Each piece of the wardrobe gets two extra index lists into its own vertices: `mid` is what the street camera draws,
// `low` is what shadows and the painted-over outline use. Clothes slots never bleed into each other.
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';

const glb = fs.readFileSync(new URL('../assets/people.glb', import.meta.url)), jl = glb.readUInt32LE(12), J = JSON.parse(glb.subarray(20, 20 + jl)), bin = glb.subarray(28 + jl);
const TYPE = { 5121: [Uint8Array, 1], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] }, SIZE = { SCALAR: 1, VEC3: 3, VEC4: 4 };
function read(i) { const a = J.accessors[i], v = J.bufferViews[a.bufferView], [T, b] = TYPE[a.componentType], n = SIZE[a.type], stride = v.byteStride || n * b, out = new T(a.count * n); for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { const o = (v.byteOffset || 0) + (a.byteOffset || 0) + k * stride + c * b; out[k * n + c] = b === 1 ? bin.readUInt8(o) : b === 2 ? bin.readUInt16LE(o) : T === Float32Array ? bin.readFloatLE(o) : bin.readUInt32LE(o); } return out; }

await S.ready; const head = {}, parts = []; let at = 0;
for (const m of J.meshes) {
  const p = m.primitives[0], pos = read(p.attributes.POSITION), slot = read(p.attributes._SLOT), idx = read(p.indices), n = slot.length;
  // facets do not share vertices: weld by place and slot so the simplifier sees one surface, and drop the copies
  const first = new Map(), back = [], weld = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((c) => Math.round(pos[i * 3 + c] * 1e6)).join() + '|' + slot[i]; if (!first.has(k)) { first.set(k, back.length); back.push(i); } weld[i] = first.get(k); }
  const tri = []; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [weld[idx[i]], weld[idx[i + 1]], weld[idx[i + 2]]]; if (a !== b && b !== c && a !== c) tri.push(a, b, c); }
  const src = new Uint32Array(tri), xyz = new Float32Array(back.flatMap((i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]])), kind = new Float32Array(back.map((i) => slot[i]));
  const cut = (k, err) => S.simplifyWithAttributes(src, xyz, 3, kind, 1, [1], null, Math.floor(src.length * k / 3) * 3, err, [])[0].map((i) => back[i]);
  const mid = cut(/Head/.test(m.name) ? 0.3 : 0.4, 0.02), low = cut(0.1, 0.08); head[m.name] = {};
  for (const [k, list] of [['mid', mid], ['low', low]]) { const a = Uint16Array.from(list); head[m.name][k] = [at, a.length]; at += a.length; parts.push(Buffer.from(a.buffer)); }
  console.log(m.name.padEnd(18), idx.length / 3, '->', mid.length / 3, low.length / 3);
}
const h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((2 - (h.length % 2)) % 2, 32), len = Buffer.alloc(4); len.writeUInt32LE(h.length + pad.length);
fs.writeFileSync(new URL('../assets/people-lod.bin', import.meta.url), Buffer.concat([len, h, pad, ...parts]));
