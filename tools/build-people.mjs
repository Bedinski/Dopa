// Rebuilds assets/people.glb: one skeleton, one clip set, and a modular wardrobe
// (head / body / legs / feet pieces) cut from three CC0 Quaternius characters.
//   npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
//   node tools/build-people.mjs <dir with adventurer.glb, hooded_adventurer.glb, monarch.glb> assets/people.glb
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { resample, dequantize, prune, dedup } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';

const [src, out] = process.argv.slice(2);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

const KEEP = { Death: 'death', Gun_Shoot: 'shootStand', HitRecieve: 'hit', Idle_Neutral: 'idle', Idle_Gun: 'idleGun', Idle_Gun_Pointing: 'aim', Idle_Gun_Shoot: 'aimShoot', Interact: 'interact', Kick_Right: 'kick', Punch_Left: 'punchL', Punch_Right: 'punchR', Roll: 'roll', Run: 'run', Run_Shoot: 'runShoot', Walk: 'walk', Wave: 'wave' };

// column-major mat4 helpers
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const inv = (m) => { // affine inverse
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C);
  const o = [A * D, (c * h - b * i) * D, (b * f - c * e) * D, 0, B * D, (a * i - c * g) * D, (c * d - a * f) * D, 0, C * D, (b * g - a * h) * D, (a * e - b * d) * D, 0, 0, 0, 0, 1];
  o[12] = -(o[0] * x + o[4] * y + o[8] * z); o[13] = -(o[1] * x + o[5] * y + o[9] * z); o[14] = -(o[2] * x + o[6] * y + o[10] * z); return o;
};
const DEQ = (acc) => { const n = acc.getCount(), k = acc.getElementSize(), o = new Float32Array(n * k), e = []; for (let i = 0; i < n; i++) { acc.getElement(i, e); for (let j = 0; j < k; j++) o[i * k + j] = e[j]; } return o; };

const base = await io.read(`${src}/adventurer.glb`);
await base.transform(dequantize());
const baseSkin = base.getRoot().listSkins()[0], joints = baseSkin.listJoints(), names = joints.map((j) => j.getName());
const el = [];
const ibmOf = (skin, j) => { skin.getInverseBindMatrices().getElement(j, el); return el.slice(); };

const pieces = [];
let refIBM = null;
for (const file of ['adventurer', 'hooded_adventurer', 'monarch']) {
  const doc = file === 'adventurer' ? base : await io.read(`${src}/${file}.glb`);
  for (const node of doc.getRoot().listNodes()) {
    const skin = node.getSkin(), mesh = node.getMesh();
    if (!skin || !mesh || /Backpack/.test(node.getName())) continue;
    const jn = skin.listJoints().map((j) => j.getName()), remap = jn.map((n) => names.indexOf(n));
    const M = ibmOf(skin, jn.indexOf('Root')); // mesh -> Root-bone space, shared by every file
    const Mi = inv(M);
    const ib = []; jn.forEach((n, j) => { ib[remap[j]] = mul(ibmOf(skin, j), Mi); });
    if (!refIBM) refIBM = ib;
    // re-pose matrices: this file's bind pose -> the shared bind pose, per joint
    const RP = refIBM.map((m, j) => mul(inv(m), ib[j]));
    { const bad = refIBM.map((m, j) => [names[j], Math.max(...m.map((v, k) => Math.abs(v - ib[j][k])))]).filter((x) => x[1] > 0.02); if (bad.length) console.log(node.getName(), 're-posed joints:', bad.map((x) => x[0] + ' ' + x[1].toFixed(2)).join(', ')); }
    const P = [], N = [], J = [], W = [], S = [], I = [], slots = [];
    const Nm = Mi; // inverse transpose: n' = transpose(Mi) * n
    for (const p of mesh.listPrimitives()) {
      const off = P.length / 3, pos = DEQ(p.getAttribute('POSITION')), nor = DEQ(p.getAttribute('NORMAL')), jt = p.getAttribute('JOINTS_0'), wt = p.getAttribute('WEIGHTS_0'), slot = slots.length;
      slots.push([p.getMaterial().getName(), ...p.getMaterial().getBaseColorFactor().slice(0, 3).map((v) => +v.toFixed(3))]);
      for (let i = 0; i < pos.length / 3; i++) {
        const [x, y, z] = pos.subarray(i * 3), [a, b, c] = nor.subarray(i * 3);
        const q = [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];
        const w = wt.getElement(i, []), ji = jt.getElement(i, []), ws = w[0] + w[1] + w[2] + w[3] || 1, r = [0, 0, 0], X = new Array(16).fill(0);
        for (let k = 0; k < 4; k++) if (w[k]) { const m = RP[remap[ji[k]]]; for (let t = 0; t < 16; t++) X[t] += m[t] * w[k] / ws; }
        for (let t = 0; t < 3; t++) r[t] = X[t] * q[0] + X[4 + t] * q[1] + X[8 + t] * q[2] + X[12 + t];
        P.push(...r);
        const n0 = [Nm[0] * a + Nm[1] * b + Nm[2] * c, Nm[4] * a + Nm[5] * b + Nm[6] * c, Nm[8] * a + Nm[9] * b + Nm[10] * c];
        const n = [0, 1, 2].map((t) => X[t] * n0[0] + X[4 + t] * n0[1] + X[8 + t] * n0[2]), l = Math.hypot(...n) || 1;
        N.push(n[0] / l, n[1] / l, n[2] / l);
        jt.getElement(i, el); for (let k = 0; k < 4; k++) J.push(remap[el[k]]);
        wt.getElement(i, el); const s = el[0] + el[1] + el[2] + el[3] || 1; for (let k = 0; k < 4; k++) W.push(el[k] / s);
        S.push(slot);
      }
      const idx = p.getIndices().getArray(), flip = (M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5])) < 0;
      for (let i = 0; i < idx.length; i += 3) flip ? I.push(off + idx[i], off + idx[i + 2], off + idx[i + 1]) : I.push(off + idx[i], off + idx[i + 1], off + idx[i + 2]);
    }
    pieces.push({ name: node.getName(), slots, P, N, J, W, S, I });
  }
}

// strip everything but skeleton + clips from the base document, then add the merged pieces
const root = base.getRoot(), buf = root.listBuffers()[0];
for (const a of root.listAnimations()) { const k = KEEP[a.getName().split('|').pop()]; k ? a.setName(k) : a.dispose(); }
for (const n of root.listNodes()) if (n.getMesh()) n.dispose();
root.listMeshes().forEach((m) => m.dispose()); root.listMaterials().forEach((m) => m.dispose()); root.listSkins().forEach((s) => s.dispose());
const acc = (type, arr) => base.createAccessor().setBuffer(buf).setType(type).setArray(arr);
const skin = base.createSkin('rig').setInverseBindMatrices(acc('MAT4', new Float32Array(refIBM.flat()))); joints.forEach((j) => skin.addJoint(j));
const scene = root.listScenes()[0], mat = base.createMaterial('cloth');
for (const p of pieces) {
  const prim = base.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint16Array(p.I)))
    .setAttribute('POSITION', acc('VEC3', new Float32Array(p.P)))
    .setAttribute('NORMAL', acc('VEC3', new Int8Array(p.N.map((v) => Math.round(v * 127)))).setNormalized(true))
    .setAttribute('JOINTS_0', acc('VEC4', new Uint8Array(p.J)))
    .setAttribute('WEIGHTS_0', acc('VEC4', new Uint8Array(p.W.map((v) => Math.round(v * 255)))).setNormalized(true))
    .setAttribute('_SLOT', acc('SCALAR', new Uint8Array(p.S)));
  scene.addChild(base.createNode(p.name).setMesh(base.createMesh(p.name).addPrimitive(prim)).setSkin(skin).setExtras({ slots: p.slots }));
  console.log(p.name, p.I.length / 3, 'tris', JSON.stringify(p.slots));
}
await base.transform(resample(), prune(), dedup());
for (const e of root.listExtensionsUsed()) e.dispose();
await new NodeIO().write(out, base);
