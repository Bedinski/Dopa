// Characters: MakeHuman bodies, clothes and hair (CC0) cut to the CC0 Quaternius rig and its clips, put together per person and recoloured
// through a 12-entry palette. tools/build-crowd.py makes assets/crowd.bin.js, tools/crowd.py says what there is to wear.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { clone } from '../vendor/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { patch, U } from './gfx.js';
import { asset, rnd } from './util.js';
import { gunGeo, gunKey, toWrist } from './guns3d.js';
import { Moves, Mover } from './moves.js';
import { actOf } from './gait.js';

// palette channels
const CH = { skin: 0, hair: 1, top: 2, top2: 3, pants: 4, pants2: 5, shoe: 6, sole: 7, acc: 8, eye: 9, metal: 10, hat: 11 };
// how each of them takes the light: roughness, metalness
const SHEEN = [[0.56, 0], [0.5, 0], [0.88, 0], [0.88, 0], [0.9, 0], [0.9, 0], [0.55, 0], [0.8, 0], [0.8, 0], [0.42, 0], [0.32, 0.75], [0.82, 0]];

/* outfit -> how to make somebody who wears it. Lists are choices, 'a+b' goes on together, '' is nothing.
   s: man or woman, b: builds, hair, w: what goes on, layer by layer, face: always this one, 'buzz' and '' are no hair at all: shaved or bald, old: grey heads only, re: paint one channel with the colour of another */
const CUTS = ['short01', 'short02', 'short04', 'buzz', 'swept', 'buzz', ''], BUILD = ['avg', 'slim', 'fit', 'heavy', 'avg'], HERS = ['avg', 'slim', 'curvy', 'avg', 'heavy'], NICE = ['avg', 'slim', 'curvy'];
export const OUTFITS = {
  hero: { s: 'm', b: ['fit'], hair: ['swept'], face: 'hero', w: [['jack'], ['jeans'], ['sneak'], ['shades']] },
  tee: { s: 'm', b: BUILD, hair: CUTS, w: [['tee', 'teep', 'tees', 'tee', 'tank'], ['jeans', 'jeans', 'shorts', 'trous'], ['sneak', 'sneak', 'boot']] },
  cap: { s: 'm', b: BUILD, hair: [''], w: [['tee', 'teep', 'longs', 'shirt'], ['jeans', 'shorts', 'jeans'], ['sneak'], ['cap+capbill']] },
  beanie: { s: 'm', b: BUILD, hair: [''], w: [['longs', 'hoodie+hood', 'jack'], ['jeans', 'cargo'], ['boot', 'sneak'], ['beanie']] },
  hoodie: { s: 'm', b: BUILD, hair: [''], w: [['hoodie+hoodup'], ['jeans', 'cargo', 'jeans'], ['sneak', 'boot']] },
  jacket: { s: 'm', b: BUILD, hair: CUTS, w: [['jack'], ['jeans', 'trous'], ['oxford', 'boot', 'sneak']] },
  elder: { s: 'm', b: ['avg', 'slim', 'heavy'], hair: ['short04', 'swept', '', 'short03'], old: true, w: [['shirt', 'rolled', 'jack'], ['trous'], ['oxford']] },
  suit: { s: 'm', b: ['avg', 'slim', 'fit', 'heavy'], hair: ['swept', 'short04', 'buzz', 'short03'], w: [['suit', 'dbl', 'suit'], ['trous'], ['oxford'], ['shades', '']] },
  bob: { s: 'f', b: HERS, hair: ['bob', 'curl', 'bobcut', 'crop', 'pony'], w: [['ftee', 'blouse', 'croptop', 'blouse'], ['fjeans', 'pencil', 'fjeans', 'fshorts'], ['sneak', 'pump']] },
  dress: { s: 'f', b: HERS, hair: ['long', 'curl', 'pony', 'fafro', 'braid', 'big'], w: [['cutout', 'midi', 'tiered'], ['pump'], ['hoops', 'drops']], re: { acc: 'top' } },
  bun: { s: 'f', b: HERS, hair: ['bun', 'pony', 'bun'], w: [['croptop', 'ftee', 'ftee'], ['legging', 'fjeans', 'fshorts'], ['sneak'], ['shades', '']] },
  cop: { s: 'm', b: ['avg', 'fit', 'heavy'], hair: [''], w: [['copshirt'], ['trous'], ['boot', 'oxford'], ['duty'], ['peak+peakbill']] },
  swat: { s: 'm', b: ['fit', 'avg'], hair: [''], w: [['longs'], ['cargo'], ['boot'], ['vest+pouches'], ['helmet+helmbits']] },
  docker: { s: 'm', b: BUILD, hair: [''], w: [['longs+hivis', 'over', 'shirt+hivis'], ['jeans', 'cargo'], ['boot'], ['hardhat+hardbrim']] },
  boss: { s: 'm', b: ['avg', 'heavy'], hair: ['swept', 'short04'], w: [['dinner', 'dbl'], ['trous'], ['oxford'], ['shades']] },
  sleuth: { s: 'f', b: ['avg'], hair: ['bun'], face: 'sloan', w: [['fdbl'], ['ftrous'], ['pump']] },
  corner: { s: 'f', b: NICE, hair: ['big', 'long', 'curl'], w: [['croptop+fur'], ['pencil'], ['kneeboot+pump'], ['hoops'], ['bag']], re: { pants: 'top' } },
  muscle: { s: 'm', b: ['big'], hair: ['short04', 'buzz', 'short02'], w: [['trunks'], ['sneak'], ['band', '']] },
  party: { s: 'f', b: NICE, hair: ['long', 'big', 'pony', 'fafro'], w: [['croptop'], ['mini', 'mini', 'fshorts'], ['pump', 'kneeboot+pump'], ['hoops']] },
  surf: { s: 'f', b: NICE, hair: ['long', 'pony', 'braid'], w: [['croptop+sarong', 'bikini+sarong'], ['shades', '']] },
  swim: { s: 'f', b: NICE, hair: ['long', 'pony', 'bun', 'fafro'], w: [['bikini'], ['shades', '']] },
  camo: { s: 'm', b: ['avg', 'fit', 'heavy'], hair: [''], w: [['camojack'], ['camopants'], ['boot'], ['cap+capbill'], ['shades', ''], ['pack']] },
  biker: { s: 'm', b: ['heavy', 'big'], hair: [''], w: [['tee+cutv', 'tank+cutv'], ['jeans'], ['boot'], ['bandana+knot'], ['shades']] },
  loud: { s: 'm', b: ['heavy', 'avg'], hair: [''], w: [['loud'], ['shorts'], ['sneak'], ['fedora'], ['shades', '']] },
  punk: { s: 'm', b: ['slim', 'avg'], hair: [''], w: [['tank+cutv', 'teep+cutv'], ['jeans'], ['boot'], ['mohawk'], ['spikes']] },
  chef: { s: 'm', b: ['avg', 'heavy'], hair: ['short04', 'buzz', 'short02'], w: [['shirt', 'tee'], ['trous'], ['oxford'], ['apron']] },
};
// a night out and a day at the beach, once for every way of wearing your hair
export const HAIRS = ['long', 'pony', 'bun', 'bobcut', 'crop', 'afro', 'braid'];
for (const h of HAIRS) { const hair = [h === 'afro' ? 'fafro' : h]; OUTFITS['gown_' + h] = { s: 'f', b: ['avg'], hair, w: [['gown', 'midi'], ['pump'], ['drops']] }; OUTFITS['wrap_' + h] = { s: 'f', b: ['avg'], hair, w: [['bikini+sarong'], ['shades', '']] }; }
// who you see depends on the neighbourhood and the hour
const STREET = {
  beach: { o: ['tee', 'dress', 'bun', 'bob', 'cap', 'hero', 'dress'], top: [0xd8728a, 0x4a9c9a, 0xd8c070, 0xe8e6e0, 0xd08a5a, 0x7aa0c4], pants: [0xdedbd2, 0xc8b494, 0x86a4a4, 0xc48e94] },
  suits: { o: ['suit', 'suit', 'jacket', 'boss', 'bob', 'dress', 'elder'], top: [0x23283a, 0x3a3d44, 0x6b6660, 0x1a1a1f, 0x4a3038], pants: [0x1d2028, 0x2c2c33, 0x3c3a3a] },
  docks: { o: ['docker', 'beanie', 'hoodie', 'cap', 'docker', 'tee'], top: [0x3c5a78, 0x6a5a48, 0x4a5a42, 0x5a3a30], pants: [0x3a3f4a, 0x4a4238, 0x2a2c30] },
  night: { o: ['dress', 'jacket', 'bob', 'bun', 'hero', 'dress', 'suit'], top: [0x9a1c34, 0x16151a, 0xb8944a, 0x58346e, 0x2a8c88, 0xb83a6c], pants: [0x111014, 0x1c1830, 0x2a1a24] },
};
export function streetStyle(kind, night) { const k = night && 'BMD'.includes(kind) ? 'night' : kind === 'B' ? 'beach' : kind === 'D' || kind === 'P' ? 'suits' : 'IJC'.includes(kind) ? 'docks' : null; if (!k || rnd.chance(0.25)) return {}; const q = STREET[k], p = rnd.pick(q.pants); return { outfit: rnd.pick(q.o), look: randomLook({ top: rnd.pick(q.top), top2: rnd.pick(q.top), pants: p, pants2: p }) }; }
export const PED_OUTFITS = ['tee', 'tee', 'cap', 'beanie', 'hoodie', 'jacket', 'elder', 'bob', 'bob', 'dress', 'dress', 'bun'];

const GUNS = { // barrel along +y, up along -x in wrist space, metres
  pistol: [[0.03, 0.03, 0.2, 0.075, 0.13, 0x1c1d20], [0.1, 0.028, 0.045, 0.02, 0.075, 0x2c2a28]],
  smg: [[0.055, 0.045, 0.3, 0.075, 0.18, 0x222428], [0.1, 0.03, 0.045, 0.02, 0.09, 0x2c2a28], [0.17, 0.028, 0.04, -0.02, 0.22, 0x141416], [0.025, 0.025, 0.14, 0.08, 0.38, 0x111]],
  shotgun: [[0.045, 0.045, 0.62, 0.075, 0.32, 0x26282c], [0.05, 0.05, 0.2, 0.045, 0.4, 0x7a4d2c], [0.08, 0.04, 0.24, 0.05, -0.1, 0x7a4d2c]],
  launcher: [[0.11, 0.11, 0.95, 0.1, 0.18, 0x49583a], [0.15, 0.15, 0.1, 0.1, 0.62, 0x2c3324], [0.12, 0.03, 0.04, 0.0, 0.1, 0x222]],
};
const guns = {}; let gunMat;
/** m: what is screwed on to it. With m you get the detailed gun, without it the simple one everybody else carries */
export function gunMesh(k, m) {
  const id = m ? gunKey(k, m) : k; if (!guns[id]) guns[id] = m ? toWrist(gunGeo(k, m)) : mergeGeometries(GUNS[k].map(([h, w, l, up, f, c]) => { const g = new THREE.BoxGeometry(h, l, w); g.translate(-up, f, 0); const col = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const t = new Float32Array(n * 4); for (let i = 0; i < n; i++) { t[i * 4] = 0.4; t[i * 4 + 1] = 0.5; } g.setAttribute('aMat', new THREE.BufferAttribute(t, 4)); return g; })).scale(0.013, 0.013, 0.013);
  gunMat ||= patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }), { name: 'gun', vhead: 'attribute vec4 aMat; varying vec4 vMat;', vert: [['#include <color_vertex>', '#include <color_vertex>\n vMat=aMat;']], head: 'varying vec4 vMat;', frag: [['#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;'], ['#include <emissivemap_fragment>', 'if(vMat.w>4.5) totalEmissiveRadiance+=vColor.rgb*1.6;']] });
  const o = new THREE.Mesh(guns[id], gunMat); o.castShadow = true; return o;
}

const SKIN = [0xe2b896, 0xd2a07a, 0xbc8660, 0x946040, 0x6e4630, 0x55362a], HAIR = [0x17110f, 0x33221a, 0x553a26, 0x94744c, 0x8d8a86, 0x562c1e, 0x1e1d22], TOPS = [0x8a3a36, 0x3c6468, 0xb08a4a, 0x36476a, 0xd8d3c8, 0x5a6650, 0x5c4656, 0xa8684a, 0x26272c, 0x8a9fac, 0xb88a8c], PANTS = [0x2c3648, 0x46536a, 0x232429, 0x5c5142, 0x877d6c, 0x3a3d37];
const hex = (h) => new THREE.Color(h), DYED = new Map(), _h = {};
/** real cloth never gets as loud as a color picker: strong colors are taken down, white is never quite white */
const dye = (h) => { let c = DYED.get(h); if (!c) { DYED.set(h, c = hex(h)); c.getHSL(_h, THREE.SRGBColorSpace); c.setHSL(_h.h, _h.s > 0.32 ? 0.32 + (_h.s - 0.32) * 0.42 : _h.s, _h.l > 0.5 ? 0.5 + (_h.l - 0.5) * 0.76 : _h.l, THREE.SRGBColorSpace); } return c; };
/** what they have on never has the color of their own skin, or from up here it looks like nothing at all. s: skin */
const cloth = (h, s) => { const c = dye(h), a = _u.copy(c).convertLinearToSRGB(), b = _w.set(s).convertLinearToSRGB(); if (Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b) > 0.2) return c; const l = (b.r + b.g + b.b) / 3; c.getHSL(_h, THREE.SRGBColorSpace); return hex(0).setHSL((_h.h + (l > 0.5 ? 0.52 : 0)) % 1, _h.s * 0.7, l > 0.5 ? 0.3 : Math.min(0.72, l + 0.4), THREE.SRGBColorSpace); }, _u = new THREE.Color(), _w = new THREE.Color();
const ANY = new WeakMap(); // looks made up on the spot, and the body each of them got
export function randomLook(o = {}) { const t = rnd.pick(TOPS), p = rnd.pick(PANTS), L = { skin: rnd.pick(SKIN), hair: rnd.pick(HAIR), top: t, top2: rnd.chance(0.5) ? t : rnd.pick(TOPS), pants: p, pants2: p, shoe: rnd.pick([0xc4c0b6, 0x25262b, 0x5e4232, 0x5a5d63]), sole: 0xe8e4da, acc: rnd.pick(TOPS), eye: 0x14110f, metal: 0xc8b070, hat: rnd.pick(TOPS), ...o }; ANY.set(L, ''); return L; }
export const LOOKS = {
  hero: { face: 'hero', skin: 0xc98e64, hair: 0x1a1310, top: 0xb8382a, top2: 0xe6dcc6, pants: 0x27324a, pants2: 0x27324a, shoe: 0xcfcabf, sole: 0xd8412f, acc: 0xf1e6cf, eye: 0x101012, metal: 0xe0b04c, hat: 0x222222 },
  cop: { skin: 0xd09a72, hair: 0x2a1c14, top: 0x2a4a80, top2: 0x213c6a, pants: 0x161d30, pants2: 0x161d30, shoe: 0x101114, sole: 0x101114, acc: 0x101114, eye: 0x101114, metal: 0xf0c850, hat: 0x141c34 },
  swat: { skin: 0xc08a64, hair: 0x201612, top: 0x272c34, top2: 0x272c34, pants: 0x20242b, pants2: 0x14171c, shoe: 0x0e0f12, sole: 0x0e0f12, acc: 0x14171c, eye: 0x4a90c8, metal: 0xe8e8e8, hat: 0x14171c },
  gang: { skin: 0xb07a52, hair: 0x1a1310, top: 0x55336b, top2: 0x232028, pants: 0x232028, pants2: 0x232028, shoe: 0xeae6dc, sole: 0x55336b, acc: 0x55336b, eye: 0x111111, metal: 0xe0b04c, hat: 0x55336b },
  lou: { face: 'lou', skin: 0xe2b48c, hair: 0x8f8c8a, top: 0xc8443c, top2: 0xc8443c, pants: 0x3a3a42, pants2: 0x3a3a42, shoe: 0x2a2a2e, sole: 0x2a2a2e, acc: 0xf4efe4, eye: 0x1a1512, metal: 0xccaa66, hat: 0xffffff },
  vin: { face: 'vin', skin: 0xd09a72, hair: 0x3a2418, top: 0x3c5a78, top2: 0x3c5a78, pants: 0x5a4c3a, pants2: 0x5a4c3a, shoe: 0x3a2a20, sole: 0x222222, acc: 0xe8762a, eye: 0x111111, metal: 0xf4f0e0, hat: 0xf0c22c },
  dice: { face: 'dice', skin: 0x70452c, hair: 0x181210, top: 0xf0c22c, top2: 0x1f8a83, pants: 0x1d1f26, pants2: 0x1d1f26, shoe: 0xcfcabf, sole: 0x1f8a83, acc: 0x1f8a83, eye: 0x111111, metal: 0xe0b04c, hat: 0x1f8a83 },
  baron: { face: 'baron', skin: 0xe6bd98, hair: 0xe8e4dc, top: 0xf0eadc, top2: 0xf0eadc, pants: 0xe6dfce, pants2: 0xe6dfce, shoe: 0x6a3a22, sole: 0x3a2014, acc: 0x8a1f2a, eye: 0x101012, metal: 0xe0b04c, hat: 0x222222 },
};
/** the same number for the same person, every time. k: which question about them */
const roll = (n, k) => { let x = Math.imul(n ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const sum = (L, n = 0) => { for (const k in L) if (typeof L[k] === 'number') n = Math.imul(n, 31) + L[k] + (L[k] >>> 9) | 0; return n; };
const pickBy = (L, n, k) => L[Math.floor(roll(n, k) * L.length)];
const light = (h) => { const f = (s) => (((h >> s) & 255) / 255) ** 2.2; return 0.2126 * f(16) + 0.7152 * f(8) + 0.0722 * f(0); }, GREY = (h) => { const r = (h >> 16) & 255, g = (h >> 8) & 255, b = h & 255; return Math.max(r, g, b) - Math.min(r, g, b) < 22 && r > 110; };
const VARIETY = 10; // how many different people one outfit and one skin tone can be

export class People {
  bodies = []; // everyone's mesh, so the shadow pass can swap in the light one
  made = new Map(); kins = {}; turn = 0;
  async load() {
    const [glb, crowd, moves] = await Promise.all([asset('people.glb'), asset('crowd.bin'), asset('moves.bin')]), g = this.gltf = await new GLTFLoader().parseAsync(glb, ''), n = new DataView(crowd).getUint32(0, true), H = this.kit = JSON.parse(new TextDecoder().decode(new Uint8Array(crowd, 4, n))); this.moves = new Moves(moves); this.raw = crowd; this.at = 4 + n; await this.picture(H);
    let first; const rest = []; g.scene.traverse((o) => { if (o.isSkinnedMesh) { if (first) rest.push(o); else first = o; } }); for (const o of rest) o.removeFromParent(); this.names = first.skeleton.bones.map((b) => b.name); this.rig = g.scene; first.name = 'body'; this.joints(first.skeleton, H.joints);
    this.pieces = {}; for (const p of H.pieces) this.pieces[p.s + p.n] = p; return this;
  }
  /** the one picture all of them share. A phone gets a smaller one */
  async picture(H) {
    const b = new Blob([new Uint8Array(this.raw, this.at + H.pic[0], H.pic[1])], { type: 'image/webp' }), small = globalThis.matchMedia?.('(pointer:coarse)').matches, z = small ? Math.round(H.size * 0.7) : H.size; let im; try { im = await createImageBitmap(b, { premultiplyAlpha: 'none', ...(small ? { resizeWidth: z, resizeHeight: z, resizeQuality: 'high' } : {}) }); } catch { im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); }
    const t = this.map = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  }
  /** arms and hands of real length: moves joints of the rig, in the pose the bodies are cut for, without turning any of them */
  joints(sk, J) { const M = sk.bones.map((b, i) => sk.boneInverses[i].clone().invert()), at = (b) => sk.bones.indexOf(b); sk.bones.forEach((b, i) => { const p = J[b.name]; if (p) M[i].setPosition(p[0] / 100, p[1] / 100, p[2] / 100); }); sk.bones.forEach((b, i) => { sk.boneInverses[i].copy(M[i]).invert(); const p = at(b.parent); if (p >= 0 && (J[b.name] || J[b.parent.name])) b.position.setFromMatrixPosition(M[i]).applyMatrix4(_m.copy(M[p]).invert()); }); this.arms = ['L', 'R'].map((s) => sk.bones.find((b) => b.name === 'UpperArm' + s).position.clone()); }
  /** the numbers of one piece, read once */
  piece(id) {
    const p = this.pieces[id]; if (!p || p.pos) return p; const B = this.raw, o = this.at, V = p.v, u16 = (a, n) => new Uint16Array(B, o + a, n), q = u16(p.p, V * 3); p.pos = Float32Array.from(q, (x, i) => x * p.sc + p.lo[i % 3]); p.uvs = u16(p.uv, V * 2); p.bone = new Uint8Array(B, o + p.b, V * 4); p.wt = new Uint8Array(B, o + p.w, V * 4); p.ch = new Uint8Array(B, o + p.c, V); p.mid = u16(p.i, p.m); p.low = u16(p.i + p.m * 2, p.l); p.dl = new Int8Array(B, o + p.d, V * 3 * p.sh.length);
    // points at one spot (a seam in the picture runs through them) count as one when it comes to shading; so do the edges of head and body
    const seen = new Map(); p.weld = new Uint16Array(V); for (let i = 0; i < V; i++) { const k = (q[i * 3] * 65536 + q[i * 3 + 1]) * 65536 + q[i * 3 + 2], w = seen.get(k); if (w === undefined) seen.set(k, i); p.weld[i] = w ?? i; }
    if (p.k === 'head') { const S = this.piece(p.s + 'skin'), near = []; p.seam = []; for (let i = 0; i < S.v; i++) if (S.pos[i * 3 + 1] > 1.4) near.push(i); for (let i = 0; i < V; i++) if (p.pos[i * 3 + 1] < 1.56) for (const k of near) if (Math.abs(S.pos[k * 3] - p.pos[i * 3]) + Math.abs(S.pos[k * 3 + 1] - p.pos[i * 3 + 1]) + Math.abs(S.pos[k * 3 + 2] - p.pos[i * 3 + 2]) < 2e-4) { p.seam.push(i, k); break; } }
    if (p.rim !== undefined) { p.rims = new Uint8Array(B, o + p.rim, V); p.line = new Uint8Array(B, o + p.hl, V); } if (p.g) p.hide = u16(p.g[0], p.g[1]); return p;
  }
  /** the faces and the hair that go with a skin colour and an age */
  kin(O, L) {
    const l = light(L.skin ?? 0xc48a5e), dark = l < 0.12, old = O.old || GREY(L.hair ?? 0), id = `${O.s}${old}${L.skin}`, F = this.kit.faces[O.s === 'm' ? 'male' : 'female'], far = (f) => Math.abs(Math.log(f.tone / l));
    return { faces: (this.kins[id] ||= F.filter((f) => !UNIQUE.includes(f.id) && (old ? f.age > 0.55 : f.age < 0.7)).sort((a, b) => far(a) - far(b)).slice(0, old ? 3 : 6)), like: (this.kins[id + '~'] ||= F.filter((f) => !UNIQUE.includes(f.id) && (old ? f.age > 0.55 : f.age < 0.7) && far(f) < 0.5).map((f) => f.id)), hair: O.hair.length < 2 || !dark ? O.hair : O.s === 'm' ? ['afro', 'buzz', 'short01', 'buzz', ''] : O.hair.includes('fafro') ? ['fafro', 'braid', 'big', 'pony'] : O.hair };
  }
  /** who is it? The clothes, build, face and hair of somebody in this outfit with these colours, as a short name for the geometry */
  cast(outfit, L, extra = 0) {
    const O = OUTFITS[outfit] || OUTFITS.tee, F = this.kit.faces[O.s === 'm' ? 'male' : 'female'], want = LOOKS[L.face] && LOOKS[L.face].skin !== L.skin ? O.face : L.face || O.face, me = want === 'hero', n = me ? 0 : Math.floor(roll(sum(L, extra), 0) * VARIETY), K = this.kin(O, L), face = (want && F.find((f) => f.id === want)) || pickBy(K.faces, n, 1), hair = me && O.hair.length > 1 ? 'swept' : pickBy(K.hair, n, 2);
    const w = O.w.flatMap((c, i) => { const x = pickBy(c, n, 3 + i); return x ? x.split('+') : []; }); return `${outfit}|${O.s}|${pickBy(O.b, n, 9)}|${face.id}|${hair}|${[...new Set(w)].join()}`;
  }
  /** the same for a stranger: somebody who would fit and is not around right now comes back in other colours, so nothing has to be made while you walk */
  extra(outfit, L, turn) {
    const key = this.cast(outfit, L, turn), out = this.about(); if (this.made.has(key) && !out.has(key)) return key; const K = this.kin(OUTFITS[outfit] || OUTFITS.tee, L), faces = K.faces.map((f) => f.id); let near = '';
    for (const k of this.made.keys()) { const q = k.split('|'); if (q[0] === outfit && !out.has(k) && K.hair.includes(q[4])) { if (faces.includes(q[3])) return k; if (!near && K.like.includes(q[3])) near = k; } } if (near) return near;
    for (let i = 0; i < 9; i++) { const k = this.cast(outfit, L, turn + i * 977); if (!out.has(k)) return k; } return key;
  }
  /** the bodies somebody around is wearing now, in the picture or just outside it */
  about() { const o = new Set(); for (const m of this.bodies) if (m.userData.root.visible || m.userData.who.used) o.add(m.userData.key); return o; }
  /** the body for such a name: { mid, low }. Made when first needed, kept while anyone wears it */
  body(key) { let b = this.made.get(key); if (b) { this.made.delete(key); this.made.set(key, b); return b; } b = this.build(key); this.made.set(key, b); if (this.made.size > 168) { const out = this.about(); for (const [k, v] of this.made) { if (this.made.size <= 144) break; if (k === key || out.has(k)) continue; v.mid.dispose(); v.low.dispose(); this.made.delete(k); } } return b; }
  build(key) {
    const [outfit, s, shape, face, hair, worn] = key.split('|'), O = OUTFITS[outfit] || OUTFITS.tee, F = this.kit.faces[s === 'm' ? 'male' : 'female'].find((f) => f.id === face), W = worn ? worn.split(',') : []; if (s === 'f' && !W.some((w) => TOPPED.has(w) && this.pieces[s + w])) W.push('ftee');
    const hat = W.some((w) => HATS.has(w)), list = ['skin', 'head', ...W, ...(hair ? [hair] : [])].map((k) => this.piece(s + k)).filter(Boolean), re = {}; for (const k in O.re || {}) re[CH[k]] = CH[O.re[k]];
    let nv = 0, nm = 0, nl = 0; for (const p of list) { nv += p.v; nm += p.m; nl += p.l; } const skin = list[0], pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), weld = new Uint16Array(nv), gone = new Uint8Array(skin.v), mid = new Uint16Array(nm), low = new Uint16Array(nl); let o = 0, im = 0, il = 0; for (const w of list) if (w.hide) for (const i of w.hide) gone[i] = 1;
    for (const p of list) {
      const own = p.k === 'head', D = p.sh.indexOf(own || p.k === 'hair' || p.k === 'hat' ? face : shape) * p.v * 3, E = own ? p.sh.indexOf(shape) * p.v * 3 : -1, P = p.pos, d = p.dl, ds = p.ds, all = p === skin; p.o = o;
      for (let i = 0, n = p.v * 3, q = o * 3; i < n; i++, q++) { let v = P[i]; if (own) { const r = p.rims[i / 3 | 0] / 255; if (D >= 0) v += d[D + i] * ds * (1 - r); if (r && E >= 0) v += d[E + i] * ds * r; } else if (D >= 0) v += d[D + i] * ds; pos[q] = v * 0.01; }
      for (let i = 0; i < p.v; i++) weld[o + i] = o + p.weld[i]; if (own) for (let i = 0; i < p.seam.length; i += 2) weld[o + p.seam[i]] = weld[p.seam[i + 1]];
      for (let i = 0, S = p.mid; i < S.length; i += 3) { const a = S[i], b = S[i + 1], c = S[i + 2]; if (all && gone[a] && gone[b] && gone[c]) continue; mid[im++] = o + a; mid[im++] = o + b; mid[im++] = o + c; }
      for (let i = 0, S = p.low; i < S.length; i += 3) { const a = S[i], b = S[i + 1], c = S[i + 2]; if (all && gone[a] && gone[b] && gone[c]) continue; low[il++] = o + a; low[il++] = o + b; low[il++] = o + c; } o += p.v;
    }
    // neighbours share one normal; the light mesh has a few points of its own
    const done = new Uint8Array(nv); for (let i = 0; i < im; i++) done[weld[mid[i]]] = 1;
    for (const [L, n] of [[mid, im], [low, il]]) for (let i = 0; i < n; i += 3) { const a = L[i] * 3, b = L[i + 1] * 3, c = L[i + 2] * 3, x1 = pos[b] - pos[a], y1 = pos[b + 1] - pos[a + 1], z1 = pos[b + 2] - pos[a + 2], x2 = pos[c] - pos[a], y2 = pos[c + 1] - pos[a + 1], z2 = pos[c + 2] - pos[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (let q = 0; q < 3; q++) { const w = weld[L[i + q]]; if (L === low && done[w]) continue; nor[w * 3] += x; nor[w * 3 + 1] += y; nor[w * 3 + 2] += z; } }
    // from the feet up: seen through a tree nothing sorts the triangles, and we always look from above
    const T3 = Array.from({ length: il / 3 }, (_, i) => i * 3), up = (i) => pos[low[i] * 3 + 1] + pos[low[i + 1] * 3 + 1] + pos[low[i + 2] * 3 + 1], was = low.slice(0, il), hi = Float32Array.from(T3, up); T3.sort((a, b) => hi[a / 3] - hi[b / 3]).forEach((t, i) => { low[i * 3] = was[t]; low[i * 3 + 1] = was[t + 1]; low[i * 3 + 2] = was[t + 2]; });
    // only the points somebody uses. Skin that is half under cloth moves inwards
    const to = new Uint16Array(nv), Z = 65535 / this.kit.size, z = this.kit.cell * Z / 65535, [fx, fy] = F.at.map((v) => v * Z); let m = 0; for (let i = 0; i < im; i++) to[mid[i]] = 1; for (let i = 0; i < il; i++) to[low[i]] = 1;
    for (let i = 0; i < nv; i++) if (to[i]) m++; const P = new Float32Array(m * 3), Q = new Int8Array(m * 4), T = new Uint16Array(m * 2), I = new Uint8Array(m * 4), S = new Uint8Array(m * 4), C = new Float32Array(m); let k = 0;
    for (const p of list) { const own = p.k === 'head'; for (let i = 0; i < p.v; i++) {
      const v = p.o + i; if (!to[v]) continue; const w = weld[v] * 3, l = Math.hypot(nor[w], nor[w + 1], nor[w + 2]) || 1, deep = p === skin && gone[i] ? 9e-5 : 0; for (let c = 0; c < 3; c++) { const n = nor[w + c] / l; Q[k * 4 + c] = Math.round(n * 127); P[k * 3 + c] = pos[v * 3 + c] - n * deep; }
      T[k * 2] = own ? fx + p.uvs[i * 2] * z : p.uvs[i * 2]; T[k * 2 + 1] = own ? fy + p.uvs[i * 2 + 1] * z : p.uvs[i * 2 + 1]; for (let c = 0; c < 4; c++) { I[k * 4 + c] = p.bone[i * 4 + c]; S[k * 4 + c] = p.wt[i * 4 + c]; } const c = own && p.line[i] && (hair || hat) ? CH.hair : p.ch[i]; C[k] = re[c] ?? c; to[v] = k++;
    } }
    const A = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(Q, 4, true), uv: new THREE.BufferAttribute(T, 2, true), skinIndex: new THREE.BufferAttribute(I, 4), skinWeight: new THREE.BufferAttribute(S, 4, true), aCh: new THREE.BufferAttribute(C, 1) }, geo = (L, n) => { const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.setIndex(new THREE.BufferAttribute(L.slice(0, n).map((v) => to[v]), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.009, 0), 0.0125); return g; }; return { mid: geo(mid, im), low: geo(low, il) };
  }
  /** a loose limb: same material as people, not attached to anyone */
  loose() { const pal = { value: Array.from({ length: 12 }, () => new THREE.Color()) }, bld = { value: 0.5 }, m = new THREE.Mesh(this.body(this.cast('hero', LOOKS.hero)).mid, skinOf(this.map, pal, { value: 0 }, { value: 0.12 }, bld)); m.userData = { pal, bld }; m.castShadow = true; m.frustumCulled = false; return m; }
  /** cut the triangles that belong to some bones out of a body, centred on themselves */
  part(key, has) {
    const g = this.body(key).mid, n = g.attributes.position.count, ix = g.index.array, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ok = new Uint8Array(n), keep = []; for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let q = 0; q < 4; q++) { const v = sw.getComponent(i, q); if (v > w) { w = v; b = si.getComponent(i, q); } } ok[i] = has.test(this.names[b]) ? 1 : 0; } for (let i = 0; i < ix.length; i += 3) if (ok[ix[i]] + ok[ix[i + 1]] + ok[ix[i + 2]] > 1) keep.push(ix[i], ix[i + 1], ix[i + 2]); if (!keep.length) return null;
    const o = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['aCh', 1]]) { const src = g.attributes[k], a = new Float32Array(keep.length * s); keep.forEach((v, i) => { for (let q = 0; q < s; q++) a[i * s + q] = src.getComponent(v, q); }); o.setAttribute(k, new THREE.BufferAttribute(a, s)); } o.center(); return o;
  }
  make(outfit, look, scale = 1.18) { return new Actor(this, outfit, look, scale); }
}
// faces that belong to somebody in the story
const TOPPED = new Set(['ftee', 'croptop', 'blouse', 'fdbl', 'cutout', 'midi', 'gown', 'tiered', 'bikini']);
const UNIQUE = ['hero', 'lou', 'vin', 'dice', 'baron', 'sloan'], HATS = new Set(['cap', 'beanie', 'helmet', 'hardhat', 'peak', 'bandana', 'fedora', 'hoodup']);

const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), SHEENS = `vec2 sheen(int c){ ${SHEEN.map(([r, m], i) => `if(c==${i}) return vec2(${r.toFixed(2)},${m.toFixed(2)});`).join(' ')} return vec2(.8,0.); }`;
/* the picture holds light and shade, twice as dark as meant, and multiplies the palette colour. Its alpha says where the colour is its own (eyes, prints) and, for hair, where there is none */
const skinOf = (map, pal, hurt, self, bld) => patch(new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 1, envMapIntensity: 0.8, side: THREE.DoubleSide }), { name: 'person', uniforms: { uPal: pal, uHurt: hurt, uSelf: self, uBld: bld }, vhead: `attribute float aCh; varying vec3 vPal, vB, vSh; uniform vec3 uPal[12]; ${SHEENS}`, vert: [['#include <begin_vertex>', '#include <begin_vertex>\n int ci=int(aCh+.5); vPal=uPal[ci]; vSh=vec3(sheen(ci),ci==1?1.:0.); vB=position*100.;']], head: `varying vec3 vPal, vB, vSh; uniform float uHurt, uSelf, uBld;
 float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
 float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`, frag: [['#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); if(tx.a<.4) discard; diffuseColor.rgb=tx.rgb*2.*mix(vec3(.5),vPal,mix(clamp(tx.a*2.-1.,0.,1.),1.,vSh.z));'], ['#include <color_fragment>', 'float wet=0.; if(uBld>.01){ vec3 q=vB*vec3(9.,6.,9.); float n=n3(q)*.55+n3(q*2.7+5.)*.3+n3(q*8.)*.15+(.16-abs(vB.y-1.2)*.28); wet=smoothstep(.98-uBld*.62,1.06-uBld*.62,n); float rim=smoothstep(.91-uBld*.62,1.-uBld*.62,n); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.06,.05)+vec3(.05,.001,.001),rim*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.002,.004),wet*.85); } { float f=texture2D(uNoise,vB.xy*.42+vB.z*.3).r, fine=texture2D(uNoise,vB.xy*3.1+vB.z*2.3).r; diffuseColor.rgb*=mix(vec3(.94+.12*f),mix(vec3(.78,.75,.72),vec3(1.08),f*.75+fine*.25),step(.6,vSh.x)*(1.-vSh.z)); } vec3 pal=diffuseColor.rgb;'], ['#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vSh.x,.24,wet*.8);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=vSh.y;'], ['#include <normal_fragment_maps>', '{ float cl=step(.6,vSh.x)*(1.-vSh.z); vec2 q=vec2(vB.x*1.5+vB.z*1.2,vB.y*.8), w=vec2(vB.x*.6-vB.z*.7,vB.y*2.1+vB.x*.5); float hh=(texture2D(uNoise,q).r*.022+texture2D(uNoise,w).r*.018)*mix(.18,1.,cl); vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition), r1=cross(py,normal), r2=cross(normal,px); float det=dot(px,r1); normal=normalize(abs(det)*normal-sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2)); }'],
 ['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pal*uSelf+vec3(1.,.15,.1)*uHurt*.12; { vec3 rv=normalize(vViewPosition); totalEmissiveRadiance+=pal*pow(1.-abs(dot(rv,normalize(vNormal))),4.)*(.02+uNight*.16); }']] });

/* people behind leaves are painted over them in their own colors; behind anything solid they are a dim shape with a lit edge, or they would seem to stand on top of it */
const ghostOf = (pal, see, tint, solid) => new THREE.ShaderMaterial({
  uniforms: { uPal: pal, uSee: see, uTint: tint, uSolid: solid, uNight: U.uNight }, depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    attribute float aCh; uniform vec3 uPal[12]; varying vec3 vPal, vN; varying float vUp;
    void main(){ vPal=uPal[int(aCh+.5)];
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 w=modelMatrix*vec4(transformed,1.); vUp=w.y-modelMatrix[3][1]; vN=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uSee, uNight, uSolid; uniform vec3 uTint; varying vec3 vPal, vN; varying float vUp;
    void main(){ if(vUp<.14) discard; vec3 n=normalize(vN); float l=.5+.35*n.y+.25*max(dot(n,vec3(.57,.5,.57)),0.); float rim=pow(1.-max(dot(n,vec3(.4056,.8192,.4056)),0.),3.); vec4 leaf=vec4(vPal*l*mix(1.15,.7,uNight)+uTint*(.12+rim*.8),uSee), shape=vec4(uTint*(.1+rim*1.5),uSee*(.42+rim*.45)); gl_FragColor=mix(leaf,shape,uSolid); }`,
});

/** cloth has been washed: nothing anybody wears is as bright as paint */
const worn = (c, k) => { if (k < 2 || k > 9 && k < 11) return; const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.r += (l - c.r) * 0.24; c.g += (l - c.g) * 0.24; c.b += (l - c.b) * 0.24; c.multiplyScalar(1 - 0.22 * l); };
export class Actor {
  constructor(P, outfit, look, scale) {
    this.P = P; this.id = P.count = (P.count || 0) + 1; this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; const c = clone(P.rig); this.root.add(c); this.root.scale.setScalar(scale); this.rig = c; c.updateMatrixWorld = function (force) { if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, force || this.stale); this.stale = !this.visible; }; this.tops = []; c.traverse((o) => { if (o.isBone && !o.parent.isBone) this.tops.push(o); });
    c.traverse((o) => { if (o.isSkinnedMesh) this.mesh = o; if (o.name === 'WristR') this.hand = o; if (o.name === 'Head') this.head = o; });
    this.pal = { value: Array.from({ length: 12 }, () => new THREE.Color()) }; this.hurt = { value: 0 }; this.self = { value: 0.05 }; this.bld = { value: 0 }; this.cut = {}; this.bones = Object.fromEntries(this.mesh.skeleton.bones.map((b) => [b.name, b]));
    this.mesh.material = skinOf(P.map, this.pal, this.hurt, this.self, this.bld);
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; P.bodies.push(this.mesh); this.mesh.userData.root = this.root; this.mesh.userData.who = this; this.move = new Mover(this, P.moves);
    this.see = { value: 0 }; this.solid = { value: 1 }; this.tint = { value: new THREE.Color(0x8c8880) }; const g = this.ghost = new THREE.SkinnedMesh(this.mesh.geometry, ghostOf(this.pal, this.see, this.tint, this.solid)); g.bind(this.mesh.skeleton, this.mesh.bindMatrix); g.position.copy(this.mesh.position); g.quaternion.copy(this.mesh.quaternion); g.scale.copy(this.mesh.scale); g.frustumCulled = false; g.visible = false; g.renderOrder = 1; this.mesh.renderOrder = 2; this.mesh.parent.add(g); this.cur = null; this.dress(outfit, look); this.bare();
  }
  /** put clothes and colours on. Uniforms come out of one drawer (a look by name), so there the face goes by turns */
  dress(outfit, look) {
    const P = this.P, same = typeof look === 'string', l = same ? LOOKS[look] : look, turn = same && !l.face ? ++P.turn : 0, L = turn ? { ...l, skin: SKIN[Math.floor(roll(turn, 5) * 5)], hair: HAIR[Math.floor(roll(turn, 6) * 4)] } : l.pants === l.skin ? { ...l, pants: l.acc } : l, had = !same && ANY.get(look), some = turn || (!same && ANY.has(look) && !l.face); this.outfit = had && had.startsWith(outfit + '|') ? had : some ? P.extra(outfit, L, turn) : P.cast(outfit, L, turn); if (some && !same) ANY.set(look, this.outfit); const b = P.body(this.outfit), m = this.mesh;
    m.userData.key = this.outfit; m.geometry = b.mid; m.boundingSphere = b.mid.boundingSphere; m.userData.low = this.ghost.geometry = b.low; this.ghost.boundingSphere = m.boundingSphere; for (const k in CH) worn(this.pal.value[CH[k]].copy(k === 'skin' || L[k] === L.skin ? hex(L[k]) : CH[k] === CH.hair ? dye(L[k]) : cloth(L[k] ?? L.pants ?? 0x888888, L.skin)), CH[k]); const f = OUTFITS[outfit]?.s === 'f', w = f ? 0.84 : /\|slim\|/.test(this.outfit) ? 0.93 : 1; this.she = f; this.wears = outfit; this.style = null; this.wide = 0.516 + 0.484 * w; ['L', 'R'].forEach((s, i) => this.bones['UpperArm' + s].position.copy(P.arms[i]).multiplyScalar(w)); this.rig.scale.setScalar(L.face ? 1 : 0.955 + roll(sum(L, turn), 7) * 0.08 + (f ? -0.025 : 0.01));
  }
  /** something they do with the whole body: a blow, a wave, a dive. Walking and standing about is gait.js */
  play(name, { fade = 0.16, speed = 1, force = false } = {}) {
    const m = this.move; if (this.cur === name && !force) { m.speed = speed; return; } const [k, at] = actOf(name); if (m.top) m.over(null); m.yaw = m.lx = m.lz = 0; m.go(k, { fade: fade * 1.5, speed, at }); this.cur = name;
  }
  /** a blow from outside, dx and dz in the world: the upper body gives way and swings back */
  shake(dx, dz, k) { const h = this.root.rotation.y, c = Math.cos(h), s = Math.sin(h); this.move.jolt(dx * c - dz * s, dx * s + dz * c, k); }
  /** the end of the barrel in the world, or null when there is no gun to see */
  tip(v) { const g = this.gunM; if (!g || !this.root.visible || !this.rig.visible) return null; if (!g.geometry.boundingBox) g.geometry.computeBoundingBox(); const b = g.geometry.boundingBox; g.updateWorldMatrix(true, false); return g.localToWorld(v.set((b.min.x * 0.7 + b.max.x * 0.3), b.max.y, 0)); }
  /** lose a part: the joint closes up and a wet stump covers it */
  sever(part, P, geo, mat) { const b = this.bones[P.at], s = this.stumps?.[part] || new THREE.Mesh(geo, mat), r = part === 'head' ? 0.0013 : 0.0015; (this.stumps ||= {})[part] = s; b.scale.setScalar(1e-3); s.position.copy(b.position); s.scale.setScalar(r); b.parent.add(s); this.cut[part] = P; this.bare(); }
  /** feet hang from the root of this rig, so a lost leg has to pull its foot up to the knee */
  mend() { for (const k in this.cut) { const f = this.cut[k].foot; if (!f) continue; const b = this.bones[f]; this.bones[this.cut[k].at].getWorldPosition(_v); b.parent.worldToLocal(_v); b.position.copy(_v); b.scale.setScalar(1e-3); } }
  reset() { this.move.stop(); this.cur = null; this.style = null; this.move.hold('open'); this.root.rotation.x = this.root.rotation.z = this.rig.rotation.y = 0; this.mk = this.pk = 0; this.hurt.value = 0; this.bld.value = 0; for (const k in this.cut) { const P = this.cut[k]; this.bones[P.at].scale.setScalar(1); if (P.foot) this.bones[P.foot].scale.setScalar(1); this.stumps[k].removeFromParent(); } this.cut = {}; this.bare(); }
  /** bones only need looking through when something is attached to one */
  bare() { const v = !!this.gunM || Object.keys(this.cut).length > 0; for (const b of this.tops) b.visible = v; }
  gun(k, left) { const id = this.mods && k ? gunKey(k, this.mods[k] || {}) : k; if (this.gunK === id) return; this.gunK = id; this.gunM?.removeFromParent(); this.gunM = k && GUNS[k] ? gunMesh(k, this.mods && (this.mods[k] || {})) : null; if (this.gunM) { (left ? this.bones.WristL : this.hand).add(this.gunM); if (left) this.gunM.rotation.y = Math.PI; } this.bare(); }
}
