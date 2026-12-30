// Characters: people of the Microsoft Rocketbox library (MIT, Copyright (c) 2020 Microsoft), made small by tools/build-people.py.
// Everybody is a body and a head, each with its own pictures. All men share one skeleton and so do all women, so bodies and heads mix.
import * as THREE from 'three';
import { patch, U } from './gfx.js';
import { asset, rnd } from './util.js';
import { gunGeo, gunKey, toWrist } from './guns3d.js';
import { Moves, Mover } from './moves.js';
import { actOf } from './gait.js';
import WHO from '../assets/people/index.js';
import { PERSON, lookOf, shadeOf } from './who.js';

const nums = (s, a) => a.split(' ').map((n) => s + n), MEN = [...nums('m', '1 2 3 4 5 6 7 8 9 10 11 12 13 14 16 17 20'), 'bm1', 'bm2', 'bm3', 'bm4', 'bm5', 'bm6', 'bm7', 'pm6', 'pm7', 'sm1', 'sm3', 'sm4', 'dr2', 'dr3'], WOMEN = [...nums('f', '1 2 3 4 5 7 8 9 11 12 13 14 15 17'), 'fp1', 'fp2', 'bf1', 'bf2', 'bf3', 'bf4', 'sf1', 'sf2', 'nf1'], GREYS = ['m3', 'm5', 'm13', 'm14', 'bm4', 'bm7', 'dr3'], YOUNG = MEN.filter((k) => !GREYS.includes(k));
/* outfit -> who wears it. s: man or woman, b: bodies to choose from, h: heads to choose from (own: everybody keeps the one they came with), shape: builds, keep: these clothes are never dyed */
export const OUTFITS = {
  hero: { s: 'm', b: ['m10'], h: ['m17'], keep: 1 },
  tee: { s: 'm', b: ['m9', 'm16', 'm11', 'm6', 'm1', 'm8', 'wm1'], h: YOUNG, shape: ['', '', 'fat', 'fit', 'slim'] },
  cap: { s: 'm', b: ['m16', 'm9', 'm1', 'wm1', 'm11'], h: ['wm1', 'wm1', 'dm1'], shape: ['', 'fat', 'slim'] },
  beanie: { s: 'm', b: ['dm1', 'm20', 'm12', 'm4'], h: ['dm1'], shape: ['', 'fit', 'slim'] },
  hoodie: { s: 'm', b: ['m18', 'm20', 'm4', 'm17', 'm18'], h: ['m18', 'm20', 'm4', 'm17', 'm12', 'm9'], shape: ['', 'slim', 'fit'], pair: { m18: 'm18' } },
  jacket: { s: 'm', b: ['m12', 'm7', 'm10', 'm4', 'm5', 'm3'], h: MEN, shape: ['', '', 'fat', 'fit'] },
  elder: { s: 'm', b: ['m13', 'm14', 'm3', 'm5', 'm2'], h: GREYS, shape: ['', 'fat', 'slim'] },
  suit: { s: 'm', b: ['bm1', 'bm2', 'bm3', 'bm5', 'bm4', 'bm6'], h: ['bm1', 'bm2', 'bm3', 'bm4', 'bm5', 'bm6', 'bm7', 'm7', 'm8', 'm12', 'm17', 'm13'], shape: ['', '', 'fat', 'fit'] },
  bob: { s: 'f', b: ['f1', 'f5', 'f7', 'f8', 'f13', 'f14', 'f17', 'f9', 'bf4'], h: WOMEN, shape: ['', '', 'slim', 'fat'] },
  dress: { s: 'f', b: ['fp2', 'f11', 'f15', 'f2', 'fp1', 'bf3'], h: WOMEN, shape: ['', '', 'slim'] },
  bun: { s: 'f', b: ['sf2', 'f12', 'f3', 'f17', 'f8', 'fp1'], h: WOMEN, shape: ['', '', 'slim', 'fat'] },
  cop: { s: 'm', b: ['pm3', 'pm3', 'gm1'], h: ['pm3', 'gm1'], keep: 1, pair: { pm3: 'pm3', gm1: 'gm1' }, shape: ['', 'fat', 'fit'] },
  swat: { s: 'm', b: ['pm2'], h: ['pm2'], keep: 1 },
  docker: { s: 'm', b: ['cm1', 'cm2', 'cm3', 'cm7'], h: ['cm1', 'cm2', 'cm3', 'cm7'], keep: 1, shape: ['', 'fat', 'fit'] },
  boss: { s: 'm', b: ['bm4', 'bm5', 'm3'], h: ['bm4', 'bm5', 'm3', 'bm7'], shape: ['', 'fat'] },
  sleuth: { s: 'f', b: ['bf4'], h: ['bf4'], keep: 1 },
  corner: { s: 'f', b: ['fp1', 'fp2', 'fp1'], h: ['fp1', 'fp2', 'f8', 'f15', 'f5', 'f3'], shape: ['', 'slim'] },
  muscle: { s: 'm', b: ['sm1'], h: ['sm1', 'm16', 'm12', 'm17', 'm11', 'bm5', 'sm4', 'm8'], shape: ['big'] },
  party: { s: 'f', b: ['fp2', 'fp1', 'f3'], h: ['fp1', 'fp2', 'f8', 'f15', 'f5', 'f3', 'f12', 'f1'], shape: ['', 'slim'] },
  surf: { s: 'f', b: ['fp1', 'sf1', 'sf2'], h: WOMEN, shape: ['', 'slim'] },
  swim: { s: 'f', b: ['sf1'], h: ['sf1', 'f8', 'f15', 'f1', 'f12', 'fp2', 'f17', 'fp1', 'f5'], shape: ['', 'slim'] },
  camo: { s: 'm', b: ['am2', 'am5', 'am6'], h: ['am2', 'am5', 'am6'], keep: 1, shape: ['', 'fat', 'fit'] },
  biker: { s: 'm', b: ['m12', 'wm1', 'dm1'], h: ['m5', 'dm1', 'bm4', 'm4'], shape: ['fat', 'big'] },
  loud: { s: 'm', b: ['cm1', 'm8', 'm1'], h: ['bm7', 'm13', 'm14', 'm5', 'wm1'], shape: ['fat', 'fat', ''] },
  punk: { s: 'm', b: ['m9', 'm20', 'm4'], h: ['m4', 'm10', 'sm3', 'm6'], shape: ['slim', ''] },
  chef: { s: 'm', b: ['bm6'], h: MEN, keep: 1, shape: ['', 'fat'] },
  // people with a trade, for the places where they work
  medic: { s: 'm', b: ['dr2'], h: ['dr2', 'm8', 'bm5', 'm16'], keep: 1 },
  doctor: { s: 'm', b: ['dr3'], h: ['dr3', 'bm4', 'bm7'], keep: 1 },
  nurse: { s: 'f', b: ['nf1'], h: ['nf1', 'f13', 'bf1', 'f9'], keep: 1 },
  cook: { s: 'f', b: ['kf1'], h: ['kf1'], keep: 1 },
  guard: { s: 'm', b: ['gm1'], h: ['gm1'], keep: 1, shape: ['', 'fat', 'big'] },
  vest: { s: 'm', b: ['pm6', 'pm7'], h: ['pm6', 'pm7', 'm8', 'bm5'], keep: 1, shape: ['', 'fit'] },
  ball: { s: 'm', b: ['sm3', 'sm4'], h: ['sm3', 'sm4', 'm12', 'm16'], shape: ['fit', ''] },
  office: { s: 'f', b: ['bf1', 'bf2', 'bf3', 'bf4'], h: ['bf1', 'bf2', 'bf3', 'bf4', 'f9', 'f2'], shape: ['', 'slim'] },
};
// the women you can get to know, dressed for the street, for a night out and for the beach
OUTFITS.gown = { s: 'f', b: ['fp1', 'f3', 'fp2', 'sf2', 'f17', 'f8'], h: WOMEN, shape: ['', 'slim'] }; OUTFITS.wrap = { s: 'f', b: ['sf1'], h: WOMEN };
// who you see depends on the neighbourhood and the hour
const STREET = {
  beach: { o: ['tee', 'dress', 'bun', 'bob', 'cap', 'party', 'dress', 'ball'], top: [0xd8728a, 0x4a9c9a, 0xd8c070, 0xe8e6e0, 0xd08a5a, 0x7aa0c4], pants: [0xdedbd2, 0xc8b494, 0x86a4a4, 0xc48e94] },
  suits: { o: ['suit', 'suit', 'jacket', 'boss', 'office', 'office', 'dress', 'elder'], top: [0x23283a, 0x3a3d44, 0x6b6660, 0x1a1a1f, 0x4a3038], pants: [0x1d2028, 0x2c2c33, 0x3c3a3a] },
  docks: { o: ['docker', 'beanie', 'hoodie', 'cap', 'docker', 'tee'], top: [0x3c5a78, 0x6a5a48, 0x4a5a42, 0x5a3a30], pants: [0x3a3f4a, 0x4a4238, 0x2a2c30] },
  night: { o: ['dress', 'jacket', 'bob', 'party', 'hoodie', 'dress', 'suit'], top: [0x9a1c34, 0x16151a, 0xb8944a, 0x58346e, 0x2a8c88, 0xb83a6c], pants: [0x111014, 0x1c1830, 0x2a1a24] },
};
export function streetStyle(kind, night) { const k = night && 'BMD'.includes(kind) ? 'night' : kind === 'B' ? 'beach' : kind === 'D' || kind === 'P' ? 'suits' : 'IJC'.includes(kind) ? 'docks' : null; if (!k || rnd.chance(0.25)) return {}; const q = STREET[k]; return { outfit: rnd.pick(q.o), look: randomLook(rnd.chance(0.5) ? {} : { top: rnd.pick(q.top), pants: rnd.pick(q.pants), raw: false }) }; }
export const PED_OUTFITS = ['tee', 'tee', 'cap', 'beanie', 'hoodie', 'jacket', 'jacket', 'elder', 'bob', 'bob', 'bob', 'dress', 'dress', 'bun', 'bun'];

const GUNS = new Set(['pistol', 'smg', 'shotgun', 'launcher']); // what somebody can hold: barrel along +y, up along -x in wrist space, metres
const guns = {}; let gunMat;
/** m: what is screwed on to it */
export function gunMesh(k, m = {}) {
  const id = gunKey(k, m); guns[id] ||= toWrist(gunGeo(k, m));
  gunMat ||= patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }), { name: 'gun', vhead: 'attribute vec4 aMat; varying vec4 vMat;', vert: [['#include <color_vertex>', '#include <color_vertex>\n vMat=aMat;']], head: 'varying vec4 vMat;', frag: [['#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.y;'], ['#include <emissivemap_fragment>', 'if(vMat.w>4.5) totalEmissiveRadiance+=vColor.rgb*1.6;']] });
  const o = new THREE.Mesh(guns[id], gunMat); o.castShadow = true; return o;
}

const SKIN = [0xe2b896, 0xd2a07a, 0xbc8660, 0x946040, 0x6e4630, 0x55362a], HAIR = [0x17110f, 0x33221a, 0x553a26, 0x94744c, 0x8d8a86, 0x562c1e, 0x1e1d22], TOPS = [0x8a3a36, 0x3c6468, 0xb08a4a, 0x36476a, 0xd8d3c8, 0x5a6650, 0x5c4656, 0xa8684a, 0x26272c, 0x8a9fac, 0xb88a8c], PANTS = [0x2c3648, 0x46536a, 0x232429, 0x5c5142, 0x877d6c, 0x3a3d37];
const hex = (h) => new THREE.Color(h), DYED = new Map(), _h = {};
/** real cloth never gets as loud as a color picker: strong colors are taken down, white is never quite white */
const dye = (h) => { let c = DYED.get(h); if (!c) { DYED.set(h, c = hex(h)); c.getHSL(_h, THREE.SRGBColorSpace); c.setHSL(_h.h, _h.s > 0.32 ? 0.32 + (_h.s - 0.32) * 0.42 : _h.s, _h.l > 0.5 ? 0.5 + (_h.l - 0.5) * 0.76 : _h.l, THREE.SRGBColorSpace); } return c; };
const ANY = new WeakMap(); // looks made up on the spot, and the body each of them got
/** colors for somebody nobody knows. raw: they wear their clothes in the colors those came in */
export function randomLook(o = {}) { const t = rnd.pick(TOPS), p = rnd.pick(PANTS), L = { skin: rnd.pick(SKIN), hair: rnd.pick(HAIR), top: t, top2: t, pants: p, pants2: p, raw: o.top === undefined && rnd.chance(0.55), ...o }; ANY.set(L, ''); return L; }
export const LOOKS = {
  hero: { face: 'hero', skin: 0xc98e64, hair: 0x1a1310, top: 0xb8382a, top2: 0xe6dcc6, pants: 0x27324a, pants2: 0x27324a, shoe: 0xcfcabf, sole: 0xd8412f, acc: 0xf1e6cf, eye: 0x101012, metal: 0xe0b04c, hat: 0x222222 },
  cop: { skin: 0xd09a72, hair: 0x2a1c14, top: 0x2a4a80, top2: 0x213c6a, pants: 0x161d30, pants2: 0x161d30, shoe: 0x101114, sole: 0x101114, acc: 0x101114, eye: 0x101114, metal: 0xf0c850, hat: 0x141c34 },
  swat: { skin: 0xc08a64, hair: 0x201612, top: 0x272c34, top2: 0x272c34, pants: 0x20242b, pants2: 0x14171c, shoe: 0x0e0f12, sole: 0x0e0f12, acc: 0x14171c, eye: 0x4a90c8, metal: 0xe8e8e8, hat: 0x14171c },
  gang: { skin: 0xb07a52, hair: 0x1a1310, top: 0x55336b, top2: 0x232028, pants: 0x232028, pants2: 0x232028, shoe: 0xeae6dc, sole: 0x55336b, acc: 0x55336b, eye: 0x111111, metal: 0xe0b04c, hat: 0x55336b },
  lou: lookOf('lou'), vin: lookOf('vin'), dice: lookOf('dice'), baron: lookOf('baron'),
};
/** the same number for the same person, every time. k: which question about them */
const roll = (n, k) => { let x = Math.imul(n ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const sum = (L, n = 0) => { for (const k in L) if (typeof L[k] === 'number') n = Math.imul(n, 31) + L[k] + (L[k] >>> 9) | 0; return n; };
const pickBy = (L, n, k) => L[Math.floor(roll(n, k) * L.length)], lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
const tone = (h) => { const f = (s) => (((h >> s) & 255) / 255) ** 2.2; return 0.2126 * f(16) + 0.7152 * f(8) + 0.0722 * f(0); };
/** who can wear this: the skin of a head has to go down as far as the clothes are open */
const heads = (O, b) => { if (O.pair?.[b]) return [O.pair[b]]; const L = O.h.filter((h) => h === b || (WHO[h]?.neck[0] ?? 9) < WHO[b].neck[1] + 0.03); return L.length ? L : [b]; };
// these are there before the first picture: you, and enough others that nobody is missing. Everybody else arrives while you play
const FIRST = ['m10', 'm17', 'm9', 'm12', 'm13', 'bm5', 'dm1', 'f1', 'f8', 'fp2', 'fp1', 'pm3', 'cm3'], NEXT = ['pm2', 'sm1', 'sf1', 'am5', 'm18', 'gm1', 'bm2', 'sf2', 'wm1', 'm16', 'f11', 'f15', 'bf4', 'bm6', 'm20', 'm3', 'f3', 'f5', 'bf1', 'm4', 'm5', 'bm7'];
// a phone does without these: whoever would wear them looks like somebody else in the same trade
const SPARE = new Set(['m2', 'm6', 'm7', 'm14', 'bm1', 'bm3', 'bm4', 'cm2', 'cm7', 'dr2', 'dr3', 'am2', 'am6', 'pm4', 'pm6', 'pf1', 'gf1', 'sm4', 'f2', 'f4', 'f7', 'f9', 'f14', 'bf2', 'bf3', 'kf1', 'nf1', 'pm7']);
/** how far cloth moves outwards for a build, bone by bone, in metres */
const SHAPE = { fat: { Body: 0.035, Hips: 0.035, Abdomen: 0.06, Torso: 0.05, Chest: 0.022, Neck: 0.008, UpperArm: 0.012, LowerArm: 0.005, UpperLeg: 0.02, LowerLeg: 0.006, Shoulder: 0.012, front: 0.8 }, slim: { Abdomen: -0.008, Torso: -0.007, Body: -0.006, Chest: -0.004, UpperArm: -0.004, UpperLeg: -0.006 }, fit: { Chest: 0.014, Shoulder: 0.014, UpperArm: 0.012, LowerArm: 0.005, Neck: 0.006 }, big: { Chest: 0.026, Torso: 0.01, Shoulder: 0.03, UpperArm: 0.03, LowerArm: 0.015, Neck: 0.016, UpperLeg: 0.018, LowerLeg: 0.008 } };

/** a file of tools/build-people.py: who it is with the meshes asked for, and the rest as it came */
export function unpack(B, kinds) {
  const n = new DataView(B).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, n))), o = 4 + n, A = { id: H.id, s: H.s, hand: H.hand, mean: H.mean, open: H.open };
  for (const k of kinds) { const m = H[k], v = m.v; A[k] = { v, t: m.t, lo: m.lo, sc: m.sc / 65535, p: new Uint16Array(B, o + m.p, v * 3), n: new Int8Array(B, o + m.n, v * 4), u: new Uint16Array(B, o + m.u, v * 2), b: new Uint8Array(B, o + m.b, v * 4), w: new Uint8Array(B, o + m.w, v * 4), c: new Uint8Array(B, o + m.c, v), i: new Uint16Array(B, o + m.i, m.t * 3) }; } return [A, B, H, o];
}
/** an empty skeleton under parent, and its bones by name */
export function skeleton(M, parent) { const L = M.all.map((n) => { const b = new THREE.Bone(); b.name = n; return b; }); L.forEach((b, i) => (M.up[i] < 0 ? parent : L[M.up[i]]).add(b)); return L; }

export class People {
  bodies = []; // everyone's mesh, so the shadow pass can swap in the light one
  made = new Map(); have = new Map(); coming = new Map(); turn = 0; actors = new Set(); known = new Set(); // those who belong to somebody are never left out
  async load() { this.small = !!globalThis.matchMedia?.('(pointer:coarse)').matches; const [moves] = await Promise.all([asset('moves.bin'), ...FIRST.map((id) => this.fetch(id))]); this.moves = new Moves(moves); this.names = this.moves.all; return this; }
  /** everybody else, two at a time, those with a trade first */
  async rest() { const L = [...NEXT, ...Object.keys(WHO)].filter((id, i, a) => a.indexOf(id) === i && !this.have.has(id) && !this.gone(id)), one = async () => { while (L.length) { await this.fetch(L.shift()); await new Promise((r) => setTimeout(r, 30)); } }; await Promise.all([one(), one()]); }
  gone(id) { return this.small && SPARE.has(id) && !this.known.has(id); }
  /** one person of the library with their pictures, unpacked */
  fetch(id) {
    if (this.coming.has(id)) return this.coming.get(id); const go = async () => {
      const [A, B, H, o] = unpack(await asset(`people/${id}.bin`), ['bn', 'bf', 'hn', 'hf']);
      A.look = async () => { [A.pic, A.nor, A.face, A.fnor] = await Promise.all([['pic', 0.75, 1], ['nor', 0.5, 0], ['face', 0.75, 1], ['fnor', 0.5, 0]].map(([w, k, color]) => this.picture(new Uint8Array(B, o + H[w][0], H[w][1]), this.small ? k : w === 'nor' ? 0.75 : 1, color, A[w]))); }; await A.look(); this.have.set(id, A);
      for (const a of this.actors) if (a.wants?.has(id)) { a.wants.delete(id); if (!a.wants.size && a.redo) { const [f, l] = a.redo; a.dress(f, l); } } return A;
    }; const p = go().catch((e) => { console.warn('nobody called', id, e); this.coming.delete(id); }); this.coming.set(id, p); return p;
  }
  /** the graphics card forgot everything, as phones do when you come back after a while */
  async again() { for (const A of this.have.values()) await A.look(); }
  async picture(bytes, k, color, t = new THREE.Texture()) {
    const b = new Blob([bytes], { type: 'image/webp' }), O = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; let im; try { im = await createImageBitmap(b, O); if (k < 1) im = await createImageBitmap(im, { ...O, resizeWidth: Math.round(im.width * k), resizeHeight: Math.round(im.height * k), resizeQuality: 'high' }); } catch { im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); }
    t.image = im; t.onUpdate = () => { im.close?.(); t.onUpdate = null; }; t.flipY = false; if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = color ? 4 : 1; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
  }
  /** who is it? Body, head and build of somebody in this outfit with these colors, as a short name */
  cast(outfit, L, extra = 0) {
    const O = OUTFITS[outfit] || OUTFITS.tee, n = sum(L, extra), p = PERSON[L.face], body = L.body || (p?.o === outfit ? p.b : 0), own = WHO[body]?.s === O.s, b = own ? body : pickBy(O.b, n, 1), f = p ? p.h : L.face, face = WHO[f]?.s === O.s ? f : null, H = face ? [face] : heads(O, b); let h = pickBy(H, n, 2); if (own) this.known.add(b); if (face) this.known.add(face);
    // somebody whose skin was decided for them gets a face that has it
    if (!face && H.length > 2 && L.raw === undefined && L.skin !== undefined) { const l = tone(L.skin), far = (id) => Math.abs(Math.log(lum(WHO[id].hand) / l)); h = pickBy(H.slice().sort((x, y) => far(x) - far(y)).slice(0, 3), n, 2); } return `${outfit}|${b}|${h}|${(own || face ? (p?.shape ?? (O.shape?.length === 1 ? O.shape[0] : '')) : pickBy(O.shape || [''], n, 3)) || ''}`;
  }
  kept(o) { return !!OUTFITS[o]?.keep; }
  /** all a close-up has to know about somebody: an actor, a name from who.js, or { outfit, look } */
  card(x) { const a = x instanceof Actor, o = a ? x.wears : x.outfit || PERSON[x]?.o, L = a ? x.L : x.look || lookOf(x); return o && L ? { key: a ? x.outfit : this.cast(o, L), o, L, id: a ? `${x.outfit}|${L.top}|${L.pants}|${L.dark || L.tone}` : `${o}|${L.face}|${L.body}|${L.top}|${L.pants}` } : null; }
  /** the same for a stranger: somebody who does not look like anybody around */
  extra(outfit, L, turn) { const out = this.about(); let best = '', low = Infinity; for (let i = 0; i < 14; i++) { const k = this.cast(outfit, L, turn + i * 977), [, b, h] = k.split('|'), n = (out.get(h) || 0) * 2 + (out.get(b) || 0) + (this.have.has(b) && this.have.has(h) ? 0 : 1); if (n < low) { low = n; best = k; } if (!n) break; } return best; }
  /** how often every head and every body is around, in the picture or just outside it */
  about() { const o = new Map(); for (const m of this.bodies) if (m.userData.root.visible || m.userData.who.used) for (const k of [m.userData.b, m.userData.h]) o.set(k, (o.get(k) || 0) + 1); return o; }
  /** the one who stands in for somebody who is not here yet, or never comes on a phone */
  stand(id, L, s) { if (this.have.has(id)) return id; if (!this.gone(id)) this.fetch(id); const i = Math.max(0, L.indexOf(id)); for (let k = 1; k < L.length; k++) { const q = L[(i + k) % L.length]; if (this.have.has(q)) return q; } const A = [...this.have.values()].filter((a) => a.s === s && !['pm3', 'cm3', 'pm2', 'sm1', 'sf1', 'gm1'].includes(a.id)); return A[(id.charCodeAt(id.length - 1) + id.length * 3) % A.length].id; }
  /** the mesh for such a name: { mid, low, b, h }. Made when first needed, kept while anyone wears it */
  body(key) {
    const [outfit, b0, h0, shape] = key.split('|'), O = OUTFITS[outfit] || OUTFITS.tee, b = this.stand(b0, O.b, O.s), h = this.stand(h0, heads(O, b), O.s), id = `${b}|${h}|${shape}`; let m = this.made.get(id); if (m) { this.made.delete(id); this.made.set(id, m); return m; }
    m = this.build(b, h, shape); this.made.set(id, m); if (this.made.size > 150) { const used = new Set(this.bodies.map((q) => q.userData.made)); for (const [k, v] of this.made) { if (this.made.size <= 120) break; if (k === id || used.has(k)) continue; v.mid.dispose(); v.low.dispose(); v.shade.dispose(); this.made.delete(k); } } return m;
  }
  /** bare shoulders close round whoever's neck this is: how far to move the points of the body near the hole, x and z */
  snug(B, H) {
    const out = new Map(), at = [], cz = -0.02, R = new Float32Array(16), m = H.hn, b = B.bn, y0 = Math.min(...B.rim) - 0.01, y1 = Math.max(...B.rim) + 0.02; for (let i = 0; i < m.v; i++) { const x = m.p[i * 3] * m.sc + m.lo[0], y = m.p[i * 3 + 1] * m.sc + m.lo[1], z = m.p[i * 3 + 2] * m.sc + m.lo[2], s = sector(x, z); if (m.c[i] === 2 && Math.abs(y - B.rim[s] - 0.012) < 0.03) R[s] = Math.max(R[s], Math.hypot(x, z - cz)); }
    for (const i of B.edge) { const x = b.p[i * 3] * b.sc + b.lo[0], z = b.p[i * 3 + 2] * b.sc + b.lo[2], r = Math.hypot(x, z - cz), k = R[sector(x, z)]; if (k) at.push([x, b.p[i * 3 + 1] * b.sc + b.lo[1], z, Math.max(-0.07, Math.min(0.03, k - 0.004 - r)) / r]); }
    for (let i = 0; i < b.v; i++) { const x = b.p[i * 3] * b.sc + b.lo[0], y = b.p[i * 3 + 1] * b.sc + b.lo[1], z = b.p[i * 3 + 2] * b.sc + b.lo[2]; if (y < y0 - 0.09 || y > y1 + 0.09 || Math.abs(x) > 0.24) continue; let d = 1, k = 0; for (const e of at) { const f = Math.hypot(e[0] - x, e[1] - y, e[2] - z); if (f < d) { d = f; k = e[3]; } } if (d < 0.09) { k *= (1 - d / 0.09) ** 1.5; out.set(i, [x * k, (z - cz) * k]); } } return out;
  }
  /** how high the neck hole of a body starts, all the way round. What a borrowed head has below that is under the clothes */
  rim(B) {
    if (B.rim) return B.rim; const m = B.bn, at = new Map(), w = new Uint16Array(m.v), E = new Map(), R = new Float32Array(16).fill(9), edge = []; for (let i = 0; i < m.v; i++) { const k = `${m.p[i * 3]},${m.p[i * 3 + 1]},${m.p[i * 3 + 2]}`; if (!at.has(k)) at.set(k, i); w[i] = at.get(k); } for (let i = 0; i < m.i.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = w[m.i[i + a]], q = w[m.i[i + b]], k = p < q ? p * 65536 + q : q * 65536 + p; E.set(k, (E.get(k) || 0) + 1); }
    for (const [k, n] of E) if (n === 1) for (const i of [Math.floor(k / 65536), k % 65536]) { const x = m.p[i * 3] * m.sc + m.lo[0], y = m.p[i * 3 + 1] * m.sc + m.lo[1], z = m.p[i * 3 + 2] * m.sc + m.lo[2]; if (y > 1.33 && Math.abs(x) < 0.13) { const s = sector(x, z); R[s] = Math.min(R[s], y); edge.push(i); } }
    for (let i = 0; i < 16; i++) if (R[i] > 8) R[i] = Math.min(R[(i + 1) % 16], R[(i + 15) % 16], 1.44); B.edge = edge; return (B.rim = R);
  }
  build(b, h, shape) { const B = this.have.get(b), H = this.have.get(h), geo = this.knit(B, H, shape), low = geo([B.bf, H.hf]); return { mid: geo([B.bn, H.hn]), low, shade: this.shade(low), b, h, id: `${b}|${h}|${shape}` }; }
  /** where a neck goes into a chest: it takes on the color of the rest (more and more, lower down), and with bare shoulders it dives under their skin and shares their light, so there is no edge to see */
  sink(m, P, N, C, o, rim, bare) {
    const B = []; if (bare) for (let j = 0; j < o; j++) if (P[j * 3 + 1] > 1.3 && Math.abs(P[j * 3]) < 0.17 && C[j] === 3) B.push(j);
    for (let i = 0; i < m.v; i++) {
      if (m.c[i] !== 2) continue; const q = (o + i) * 3, y = P[q + 1] - rim[sector(P[q], P[q + 2])]; if (y > 0.07) continue; const f = Math.min(1, 1 - y / 0.07), k = f * f * (3 - 2 * f); C[o + i] = 2 + 0.4 * k; if (!B.length) continue;
      let d = 0.0049, n = -1; for (const j of B) { const x = P[j * 3] - P[q], v = P[j * 3 + 1] - P[q + 1], z = P[j * 3 + 2] - P[q + 2], e = x * x + v * v + z * z; if (e < d) { d = e; n = j; } } if (n < 0) continue; const nx = N[n * 4] / 127, ny = N[n * 4 + 1] / 127, nz = N[n * 4 + 2] / 127; if (y < 0) { const u = (P[q] - P[n * 3]) * nx + (P[q + 1] - P[n * 3 + 1]) * ny + (P[q + 2] - P[n * 3 + 2]) * nz + 0.004; if (u > 0) { P[q] -= nx * u; P[q + 1] -= ny * u; P[q + 2] -= nz * u; } }
      const w = k * 0.85, a = N[(o + i) * 4] / 127 * (1 - w) + nx * w, b = N[(o + i) * 4 + 1] / 127 * (1 - w) + ny * w, c = N[(o + i) * 4 + 2] / 127 * (1 - w) + nz * w, l = 127 / (Math.hypot(a, b, c) || 1); N[(o + i) * 4] = a * l; N[(o + i) * 4 + 1] = b * l; N[(o + i) * 4 + 2] = c * l;
    }
  }
  /** puts a body and a head together: gives back what does it for the two meshes it is asked for */
  knit(B, H, shape) {
    const b = B.id, h = H.id, S = SHAPE[shape], grow = S && this.names.map((n) => S[n.replace(/[LR]$/, '')] || 0), own = b === h, rim = own && !B.open ? null : this.rim(B), snug = B.open && !own ? this.snug(B, H) : null; return (L) => {
      const nv = L[0].v + L[1].v, P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), T = new Uint16Array(nv * 2), I = new Uint8Array(nv * 4), W = new Uint8Array(nv * 4), C = new Float32Array(nv), X = new Uint16Array((L[0].t + L[1].t) * 3); let o = 0, x = 0, low = null;
      for (const m of L) {
        const head = m === L[1]; N.set(m.n, o * 4); T.set(m.u, o * 2); I.set(m.b, o * 4); W.set(m.w, o * 4); C.set(m.c, o); if (head) for (let i = 0; i < m.v; i++) if (m.c[i] === 6) C[o + i] = 2; if (head && rim) low = Uint8Array.from({ length: m.v }, (_, i) => (m.c[i] === 2 && m.p[i * 3 + 1] * m.sc + m.lo[1] < rim[sector(m.p[i * 3] * m.sc + m.lo[0], m.p[i * 3 + 2] * m.sc + m.lo[2])] - 0.012 ? 1 : 0)); for (let i = 0; i < m.i.length; i += 3) { const a = m.i[i], b = m.i[i + 1], c = m.i[i + 2]; if (low && low[a] && low[b] && low[c]) continue; X[x++] = a + o; X[x++] = b + o; X[x++] = c + o; }
        for (let i = 0; i < m.v; i++) {
          let g = 0; const q = (o + i) * 3, near = snug && !head && snug.get(i); for (let c = 0; c < 3; c++) P[q + c] = m.p[i * 3 + c] * m.sc + m.lo[c]; if (near) { P[q] += near[0]; P[q + 2] += near[1]; } if (grow) for (let c = 0; c < 4; c++) g += grow[m.b[i * 4 + c]] * m.w[i * 4 + c] / 255; if (g) { const nz = m.n[i * 4 + 2] / 127, k = head ? 0.4 : 1; g *= k * (S.front ? 1 - S.front / 2 + S.front * Math.max(-0.4, nz) : 1); P[q] += m.n[i * 4] / 127 * g; P[q + 1] += m.n[i * 4 + 1] / 127 * g * 0.5; P[q + 2] += nz * g; }
          if (rim && m.c[i] === 6) { const y = rim[sector(P[q], P[q + 2])] - 0.03; if (P[q + 1] > y) P[q + 1] = y; } // the edge that goes down into a collar, however deep that is
        } if (head && rim) this.sink(m, P, N, C, o, rim, snug); o += m.v;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); g.setAttribute('aCh', new THREE.BufferAttribute(C, 1)); g.setIndex(new THREE.BufferAttribute(X.slice(0, x), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.25); return g;
    };
  }
  /** what throws the shadow: a little thinner than the body, or its corners would darken the skin they stick out of. No loose hair and no neck, which only ever shade themselves */
  shade(g) {
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.aCh, p = P.array.slice(), ix = g.index.array, keep = []; for (let i = 0; i < P.count; i++) { const k = C.getX(i) > 4.5 ? 0.003 : 0.013; p[i * 3] -= N.getX(i) * k; p[i * 3 + 1] -= N.getY(i) * k; p[i * 3 + 2] -= N.getZ(i) * k; }
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2], h = C.getX(a); if (h === 1 || (h === 2 && Math.max(P.getY(a), P.getY(b), P.getY(c)) < 1.53)) continue; keep.push(a, b, c); }
    const s = new THREE.BufferGeometry(); for (const k of ['skinIndex', 'skinWeight']) s.setAttribute(k, g.attributes[k]); s.setAttribute('position', new THREE.BufferAttribute(p, 3)); s.setIndex(new THREE.BufferAttribute(Uint16Array.from(keep), 1)); s.boundingSphere = g.boundingSphere; return s;
  }
  /** what a body needs to be drawn: its pictures and how its cloth and skin are colored */
  paint(u, m, O, L) { this.color(u, this.have.get(m.b), this.have.get(m.h), O, L); }
  color(u, B, H, O, L) {
    u.uPic.value = B.pic; u.uNor.value = B.nor; u.uFace.value = H.face; u.uFnor.value = H.fnor; const glove = lum(B.hand) < 0.02 || B === H, k = u.uSkin.value; if (glove) k.set(1, 1, 1); else k.set(...B.hand.map((c, i) => Math.min(3, H.hand[i] / Math.max(0.01, c)))); const t = L.tone || (L.dark ? shadeOf(L.dark) : ONE); u.uTone.value.set(...t); const N = WHO[H.id].nk, D = WHO[B.id].ch || B.hand; u.uNeck.value.set(...H.hand.map((c, i) => Math.min(1.6, Math.max(0.5, (glove && B !== H ? c : B === H ? D[i] : D[i] * c / Math.max(0.01, B.hand[i])) / Math.max(0.02, N[i]))))); k.multiply(u.uTone.value); u.uRef.value.set(lum(B.mean.top || [0.2, 0.2, 0.2]), lum(B.mean.pants || [0.1, 0.1, 0.1]));
    for (const [n, c] of [['uTop', L.top], ['uLeg', L.pants]]) { const v = u[n].value; if (O.keep || L.raw || c === undefined || c === L.skin) { v.w = 0; continue; } const d = dye(c); v.set(d.r, d.g, d.b, 0.94); }
  }
  /** a loose limb: same material as people, not attached to anyone */
  loose() { const u = uniforms(), m = new THREE.Mesh(new THREE.BufferGeometry(), skinOf(u)); u.uSelf.value = 0.12; m.userData = { u, bld: u.uBld }; m.castShadow = true; m.frustumCulled = false; return m; }
  /** the same pictures and colors as somebody else */
  like(m, A) { const a = m.userData.u, b = A.u; for (const k of ['uPic', 'uNor', 'uFace', 'uFnor']) a[k].value = b[k].value; for (const k of ['uTop', 'uLeg', 'uSkin', 'uTone', 'uNeck', 'uRef']) a[k].value.copy(b[k].value); }
  /** cut the triangles that belong to some bones out of a body, centered on themselves */
  part(key, has) {
    const g = this.body(key).mid, n = g.attributes.position.count, ix = g.index.array, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ok = new Uint8Array(n), keep = []; for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let q = 0; q < 4; q++) { const v = sw.getComponent(i, q); if (v > w) { w = v; b = si.getComponent(i, q); } } ok[i] = has.test(this.names[b]) ? 1 : 0; } for (let i = 0; i < ix.length; i += 3) if (ok[ix[i]] + ok[ix[i + 1]] + ok[ix[i + 2]] > 1) keep.push(ix[i], ix[i + 1], ix[i + 2]); if (!keep.length) return null;
    const o = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['aCh', 1]]) { const src = g.attributes[k], a = new Float32Array(keep.length * s); keep.forEach((v, i) => { for (let q = 0; q < s; q++) a[i * s + q] = src.getComponent(v, q); }); o.setAttribute(k, new THREE.BufferAttribute(a, s)); } o.center(); return o;
  }
  make(outfit, look, scale = 1.18) { return new Actor(this, outfit, look, scale); }
}

const ONE = [1, 1, 1], sector = (x, z) => Math.floor((Math.atan2(x, z + 0.02) / Math.PI + 1) * 8) & 15; // which way from the middle of the neck
export const uniforms = () => ({ uPic: { value: null }, uNor: { value: null }, uFace: { value: null }, uFnor: { value: null }, uTop: { value: new THREE.Vector4() }, uLeg: { value: new THREE.Vector4() }, uSkin: { value: new THREE.Vector3(1, 1, 1) }, uTone: { value: new THREE.Vector3(1, 1, 1) }, uNeck: { value: new THREE.Vector3(1, 1, 1) }, uRef: { value: new THREE.Vector2(0.2, 0.2) }, uHurt: { value: 0 }, uSelf: { value: 0.05 }, uBld: { value: 0 } });
/* aCh says what a point belongs to: 0 hands and bare skin, 1 a strand of hair, 2 head, 3 top, 4 pants, 5 shoes and things they carry.
   The alpha of the body's picture says how much of a spot is cloth. Cloth can be dyed: its own light and shade stay, only the color goes. What is not cloth is skin, and takes the tone of the head */
const PERSON_V = 'attribute float aCh; varying vec4 vReg; varying float vHair, vEye, vNeck; varying vec2 vUvP; varying vec3 vB;', PERSON_SET = 'vEye=step(6.5,aCh); vNeck=aCh>2.&&aCh<2.5?(aCh-2.)*2.5:0.; vReg=vec4(abs(aCh-3.)<.5?1.:0.,abs(aCh-4.)<.5?1.:0.,abs(aCh-5.)<.5?1.:0.,(aCh>.5&&aCh<2.5)||aCh>6.5?1.:0.); vHair=abs(aCh-1.)<.5?1.:0.; vUvP=uv; vB=position;';
const PERSON_F = `
#ifndef CUT
#define CUT .38
#endif
varying vec4 vReg; varying float vHair, vEye, vNeck; varying vec2 vUvP; varying vec3 vB; uniform sampler2D uPic, uFace; uniform vec4 uTop, uLeg; uniform vec3 uSkin, uTone, uNeck; uniform vec2 uRef;
  vec3 dyed(vec3 c, vec4 d, float ref){ float l=dot(c,vec3(.2126,.7152,.0722)); return mix(c,d.rgb*min((l+.015)/(ref+.015),2.6),d.a); }
  vec4 person(vec2 dx, vec2 dy){ if(vReg.w>.5){ vec4 t=textureGrad(uFace,vUvP,dx,dy); if(vHair>.5&&t.a<CUT) discard; return vec4(vHair>.5?t.rgb:t.rgb*uTone*mix(vec3(1.),uNeck,vNeck),vHair>.5?t.a:0.); }
    vec4 t=textureGrad(uPic,vUvP,dx,dy); vec3 skin=t.rgb*mix(uSkin,vec3(1.),min(1.,vReg.z+t.a)); return vec4(mix(skin,dyed(t.rgb,vReg.x>vReg.y?uTop:uLeg,vReg.x>vReg.y?uRef.x:uRef.y),t.a*step(.5,vReg.x+vReg.y)),max(t.a,vReg.z)); }`;
export const skinOf = (u) => patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.8, side: THREE.DoubleSide }), { name: 'person', uniforms: u, vhead: PERSON_V, vert: [['#include <begin_vertex>', `#include <begin_vertex>\n ${PERSON_SET}`]], head: `${PERSON_F} uniform sampler2D uNor, uFnor; uniform float uHurt, uSelf, uBld;
  float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`, frag: [
  ['#include <map_fragment>', 'vec2 pdx=dFdx(vUvP), pdy=dFdy(vUvP); vec4 px=person(pdx,pdy); vec3 nr=vReg.w>.5?textureGrad(uFnor,vUvP,pdx,pdy).rgb:textureGrad(uNor,vUvP,pdx,pdy).rgb; diffuseColor.rgb=px.rgb; if(vHair>.5) px.a=0.;'],
  ['#include <color_fragment>', 'float wet=0.; if(uBld>.01){ vec3 q=vB*vec3(9.,6.,9.); float n=n3(q)*.55+n3(q*2.7+5.)*.3+n3(q*8.)*.15+(.16-abs(vB.y-1.2)*.28); wet=smoothstep(.98-uBld*.62,1.06-uBld*.62,n); float rim=smoothstep(.91-uBld*.62,1.-uBld*.62,n); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.06,.05)+vec3(.05,.001,.001),rim*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.002,.004),wet*.85); } vec3 pal=diffuseColor.rgb;'],
  ['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n { float dull=mix(1.,.12,vHair+.6*(vReg.w-vHair)*step(dot(pal,vec3(1.)),.24)); material.specularColor*=dull; material.specularColorBlended*=dull; material.specularF90*=dull*.45; }'],
  ['#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.62,.92,px.a)-nr.b*.42,.24,wet*.8); if(vHair>.5) roughnessFactor=.55;'],
  ['#include <normal_fragment_maps>', '{ vec3 e0=dFdx(-vViewPosition), e1=dFdy(-vViewPosition), q1=cross(e1,normal), q0=cross(normal,e0), Tn=q1*pdx.x+q0*pdy.x, Bn=q1*pdx.y+q0*pdy.y; float det=max(dot(Tn,Tn),dot(Bn,Bn)); vec2 m=(nr.xy*2.-1.)*vec2(1.,-1.)*1.15*(1.-vHair); if(det>0.) normal=normalize((Tn*m.x+Bn*m.y)*inversesqrt(det)+normal*sqrt(max(.05,1.-dot(m,m)))); }'],
  ['#include <aomap_fragment>', '{ vec3 a=reflectedLight.indirectDiffuse/max(pal,vec3(.004)); a=mix(a,dot(a,vec3(.3,.5,.2))*vec3(1.12,1.,.88),.62); reflectedLight.indirectDiffuse=a*pal; }'],
  ['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pal*uSelf+vec3(1.,.15,.1)*uHurt*.12; { vec3 rv=normalize(vViewPosition); totalEmissiveRadiance+=pal*pow(1.-abs(dot(rv,normalize(vNormal))),4.)*(.02+uNight*.16); }']] });

/* people behind leaves are painted over them in their own colors; behind anything solid they are a dim shape with a lit edge, or they would seem to stand on top of it */
const ghostOf = (u, see, tint, solid) => new THREE.ShaderMaterial({
  uniforms: { uPic: u.uPic, uFace: u.uFace, uTop: u.uTop, uLeg: u.uLeg, uSkin: u.uSkin, uTone: u.uTone, uNeck: u.uNeck, uRef: u.uRef, uSee: see, uTint: tint, uSolid: solid, uNight: U.uNight }, depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    ${PERSON_V} varying vec3 vN; varying float vUp;
    void main(){ ${PERSON_SET}
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 w=modelMatrix*vec4(transformed,1.); vUp=w.y-modelMatrix[3][1]; vN=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${PERSON_F} uniform float uSee, uNight, uSolid; uniform vec3 uTint; varying vec3 vN; varying float vUp;
    void main(){ if(vUp<.14) discard; vec3 c=person(dFdx(vUvP),dFdy(vUvP)).rgb, n=normalize(vN); float l=.5+.35*n.y+.25*max(dot(n,vec3(.57,.5,.57)),0.); float rim=pow(1.-max(dot(n,vec3(.4056,.8192,.4056)),0.),3.); vec4 leaf=vec4(c*l*mix(1.5,.9,uNight)+uTint*(.1+rim*.6),uSee), shape=vec4(uTint*(.1+rim*1.5),uSee*(.42+rim*.45)); gl_FragColor=mix(leaf,shape,uSolid); }`,
});

const HOLD = { R: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1)), L: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, -1, 0, -1, 0, 0, 0, 0, 0, 0, 1)) };
export class Actor {
  constructor(P, outfit, look, scale) {
    this.P = P; this.id = P.count = (P.count || 0) + 1; this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; this.root.scale.setScalar(scale); const c = this.rig = new THREE.Group(); this.root.add(c); c.updateMatrixWorld = function (force) { if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, force || this.stale); this.stale = !this.visible; };
    const M = P.moves, L = skeleton(M, c); this.bones = Object.fromEntries(L.map((b) => [b.name, b])); this.tops = [L[0]]; this.hand = this.bones.WristR; this.head = this.bones.Head; this.sex = null;
    const u = this.u = uniforms(); this.hurt = u.uHurt; this.self = u.uSelf; this.bld = u.uBld; this.cut = {}; this.skeleton = new THREE.Skeleton(L, M.rest.m.inv); const m = this.mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), skinOf(u)); m.bind(this.skeleton, new THREE.Matrix4()); c.add(m);
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; P.bodies.push(m); P.actors.add(this); m.userData.root = this.root; m.userData.who = this; this.move = new Mover(this, M);
    this.see = { value: 0 }; this.solid = { value: 1 }; this.tint = { value: new THREE.Color(0x8c8880) }; const g = this.ghost = new THREE.SkinnedMesh(m.geometry, ghostOf(u, this.see, this.tint, this.solid)); g.bind(this.skeleton, m.bindMatrix); g.frustumCulled = false; g.visible = false; g.renderOrder = 1; m.renderOrder = 2; c.add(g); this.cur = null; this.dress(outfit, look); this.bare();
  }
  /** a man's skeleton or a woman's */
  frame(sex) { if (this.sex === sex) return; this.sex = sex; const R = this.move.R = this.P.moves.rest[sex]; this.skeleton.boneInverses = R.inv; this.skeleton.bones.forEach((b, i) => { if (i) b.position.fromArray(R.off[i]); }); this.move.refit(); }
  /** put clothes and colors on. Uniforms come out of one drawer (a look by name), so there the face goes by turns */
  dress(outfit, look) {
    const P = this.P, O = OUTFITS[outfit] || OUTFITS.tee, same = typeof look === 'string', l = same ? LOOKS[look] : look, turn = same && !l.face ? ++P.turn : 0, L = turn ? { ...l, raw: false, skin: SKIN[Math.floor(roll(turn, 5) * 5)] } : l.tone || l.face || O.keep ? l : { ...l, dark: l.dark ?? Math.floor(roll(sum(l), 11) ** 2 * 9.99) }, had = !same && ANY.get(look), some = turn || (!same && ANY.has(look) && !l.face); this.outfit = had && had.startsWith(outfit + '|') ? had : some ? P.extra(outfit, turn ? { ...L, raw: true } : L, turn) : P.cast(outfit, L, turn); if (some && !same) ANY.set(look, this.outfit);
    const b = P.body(this.outfit), m = this.mesh, d = m.userData, [, wb, wh] = this.outfit.split('|'); this.wants = new Set([wb, wh].filter((id) => !P.have.has(id) && !P.gone(id))); this.redo = this.wants.size ? [outfit, look] : null; d.key = this.outfit; d.made = b.id; d.b = b.b; d.h = b.h; this.frame(O.s); m.geometry = b.mid; m.boundingSphere = b.mid.boundingSphere; d.low = b.shade; this.ghost.geometry = b.low; this.ghost.boundingSphere = m.boundingSphere; P.paint(this.u, b, O, L);
    this.she = O.s === 'f'; this.wears = outfit; this.L = L; this.style = null; this.rig.scale.setScalar(L.face ? 1 : 0.96 + roll(sum(L, turn), 7) * 0.08);
  }
  /** something they do with the whole body: a blow, a wave, a dive. Walking and standing about is gait.js */
  play(name, { fade = 0.16, speed = 1, force = false } = {}) {
    const m = this.move; if (this.cur === name && !force) { m.speed = speed; return; } const [k, at] = actOf(name); if (m.top) m.over(null); m.yaw = m.lx = m.lz = 0; m.go(k, { fade: fade * 1.5, speed, at }); this.cur = name;
  }
  /** a blow from outside, dx and dz in the world: the upper body gives way and swings back */
  shake(dx, dz, k) { const h = this.root.rotation.y, c = Math.cos(h), s = Math.sin(h); this.move.jolt(dx * c - dz * s, dx * s + dz * c, k); }
  /** a bullet, a fist, a bumper: the whole body answers. Seen from the outside like shake; k: 1 is a pistol */
  blow(dx, dz, k, side, low) { const h = this.root.rotation.y, c = Math.cos(h), s = Math.sin(h); this.move.blow(dx * c - dz * s, dx * s + dz * c, k, side, low); }
  /** the end of the barrel in the world, or null when there is no gun to see */
  tip(v) { const g = this.gunM; if (!g || !this.root.visible || !this.rig.visible) return null; if (!g.geometry.boundingBox) g.geometry.computeBoundingBox(); const b = g.geometry.boundingBox; g.updateWorldMatrix(true, false); return g.localToWorld(v.set((b.min.x * 0.7 + b.max.x * 0.3), b.max.y, 0)); }
  /** lose a part: the joint closes up and a wet stump covers it */
  sever(part, P, geo, mat) { const b = this.bones[P.at], s = this.stumps?.[part] || new THREE.Mesh(geo, mat), r = part === 'head' ? 0.13 : 0.15; (this.stumps ||= {})[part] = s; b.scale.setScalar(1e-3); s.position.copy(b.position); s.scale.setScalar(r); b.parent.add(s); this.cut[part] = P; this.bare(); }
  reset() { this.move.stop(); this.cur = null; this.style = null; this.move.hold('open'); this.root.rotation.x = this.root.rotation.z = this.rig.rotation.y = 0; this.mk = this.pk = 0; this.hurt.value = 0; this.bld.value = 0; for (const k in this.cut) { this.bones[this.cut[k].at].scale.setScalar(1); this.stumps[k].removeFromParent(); } this.cut = {}; this.bare(); }
  /** bones only need looking through when something is attached to one */
  bare() { const v = !!this.gunM || Object.keys(this.cut).length > 0; for (const b of this.tops) b.visible = v; }
  gun(k, left) { const id = k ? gunKey(k, this.mods?.[k] || {}) : k; if (this.gunK === id) return; this.gunK = id; this.gunM?.removeFromParent(); const g = this.gunM = GUNS.has(k) ? gunMesh(k, this.mods?.[k] || {}) : null; if (g) { (left ? this.bones.WristL : this.hand).add(g); g.quaternion.copy(left ? HOLD.L : HOLD.R); g.position.set(0, -0.028, 0); } this.bare(); }
}
