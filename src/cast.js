// Close-up people for conversations: the very person who stands in the street, now with everything the library has. The full body, big pictures, and a face that moves.
// Made by tools/build-people.py close. The body plays the same recorded takes as in the city; the lips follow the words.
import * as THREE from 'three';
import { skinOf, skeleton, uniforms, unpack } from './people.js';
import { Mover } from './moves.js';
import { asset, damp, clamp, rnd } from './util.js';

const cache = new Map(), ready = new Map(), small = !!globalThis.matchMedia?.('(pointer:coarse)').matches;
/** the two halves of somebody, by the short name people.js gives them */
export const halves = (key) => { const [, b, h] = key.split('|'); return b === h ? [b] : [b, h]; };
/** half a person, loaded on demand and kept */
function half(id) { if (!cache.has(id)) cache.set(id, load(id).catch((e) => { cache.delete(id); throw e; })); return cache.get(id); }
export const getCast = (key) => Promise.all(halves(key).map(half));
export const hasCast = (key) => halves(key).every((id) => ready.has(id));
/** forget people who are not needed, so phones do not run out of memory */
export function trimCast(keep, max = small ? 5 : 9) { const k = new Set(keep.flatMap(halves)); for (const [id, C] of ready) { if (ready.size <= max) break; if (k.has(id)) continue; for (const p of ['pic', 'nor', 'face', 'fnor']) C[p].dispose(); ready.delete(id); cache.delete(id); } }

async function picture(bytes, color, k = 1) {
  const b = new Blob([bytes], { type: 'image/webp' }); let im; try { im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (k < 1) im = await createImageBitmap(im, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: im.width * k, resizeHeight: im.height * k, resizeQuality: 'high' }); } catch { im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); }
  const t = new THREE.Texture(im); t.flipY = false; if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}
async function load(id) {
  const [A, B, H, o] = unpack(await asset(`cast/${id}.bin`), ['bn', 'hn']); [A.pic, A.nor, A.face, A.fnor] = await Promise.all(['pic', 'nor', 'face', 'fnor'].map((k, i) => picture(new Uint8Array(B, o + H[k][0], H[k][1]), !(i % 2), small && k === 'fnor' ? 0.5 : 1))); A.eye = H.eye;
  A.moves = Object.entries(H.moves).map(([k, [far, n, at, by]]) => ({ k, far: far / 127, at: new Uint16Array(B, o + at, n), by: new Int8Array(B, o + by, n * 3) })); ready.set(id, A); return A;
}
/** which corner stands for all that share its place, over a whole mesh */
function weld(P, n) { const at = new Map(), w = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`, h = at.get(k); if (h === undefined) at.set(k, w[i] = i); else w[i] = h; } return w; }
/** smooth normals, across the seams of the picture too. w: from weld() */
function round(P, ix, w) { const N = new Float32Array(P.length); for (let i = 0; i < ix.length; i += 3) { const a = w[ix[i]] * 3, b = w[ix[i + 1]] * 3, c = w[ix[i + 2]] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const v of [a, b, c]) { N[v] += x; N[v + 1] += y; N[v + 2] += z; } } for (let i = 0; i < w.length; i++) { const k = i * 3, l = Math.hypot(N[k], N[k + 1], N[k + 2]); if (w[i] !== i || !l) continue; N[k] /= l; N[k + 1] /= l; N[k + 2] /= l; } return N; }
/** the points a rounder mesh has more: one in the middle of every edge, pushed out to where the surface would be if it were curved. Gives the new triangles too */
function split(P, N, ix) {
  const at = new Map(), E = [], n = P.length / 3, out = new Uint32Array(ix.length * 4), mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let i = at.get(k); if (i === undefined) { at.set(k, i = n + E.length / 2); E.push(a, b); } return i; };
  for (let i = 0, o = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2], x = mid(a, b), y = mid(b, c), z = mid(c, a); for (const v of [a, x, z, x, b, y, z, y, c, x, y, z]) out[o++] = v; } return { E, ix: out };
}
/** where the middle of an edge goes: halfway, plus how far the two ends bend away from a straight line */
const bulge = (P, N, a, b, q) => { const d = [0, 1, 2].map((c) => (P[b * 3 + c] - P[a * 3 + c]) / 2), p = d[0] * N[a * 3] + d[1] * N[a * 3 + 1] + d[2] * N[a * 3 + 2], r = d[0] * N[b * 3] + d[1] * N[b * 3 + 1] + d[2] * N[b * 3 + 2]; return (P[a * 3 + q] + P[b * 3 + q]) / 2 + 0.36 * (r * N[b * 3 + q] - p * N[a * 3 + q]); };
/** part of a person as a mesh of its own, made rounder. pick: from, to of its points */
function rounder(g, from, to) {
  const A = g.attributes, n = to - from, ix = []; for (let i = 0, I = g.index.array; i < I.length; i += 3) if (I[i] >= from && I[i] < to) ix.push(I[i] - from, I[i + 1] - from, I[i + 2] - from); const cut = (a, k) => a.array.slice(from * k, to * k), P = cut(A.position, 3), w = weld(P, n), nn = cut(A.normal, 4), M = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) M[w[i] * 3 + q] += nn[i * 4 + q]; for (let i = 0; i < n; i++) { const k = w[i] * 3, l = Math.hypot(M[k], M[k + 1], M[k + 2]) || 1; if (w[i] === i) for (let q = 0; q < 3; q++) M[k + q] /= l; } for (let i = 0; i < n; i++) if (w[i] !== i) for (let q = 0; q < 3; q++) M[i * 3 + q] = M[w[i] * 3 + q];
  const s = split(P, M, ix), v = n + s.E.length / 2, o = new THREE.BufferGeometry(), grow = (a, k, T, f) => { const r = new T(v * k); r.set(a); for (let i = 0; i < s.E.length; i += 2) for (let q = 0; q < k; q++) r[(n + i / 2) * k + q] = f(s.E[i], s.E[i + 1], q); return r; }, half = (a, k) => (x, y, q) => (a[x * k + q] + a[y * k + q]) / 2;
  const u = cut(A.uv, 2), c = cut(A.aCh, 1), si = cut(A.skinIndex, 4), sw = cut(A.skinWeight, 4), I2 = new Uint8Array(v * 4), W2 = new Uint8Array(v * 4); I2.set(si); W2.set(sw);
  for (let i = 0; i < s.E.length; i += 2) { const m = new Map(), j = (n + i / 2) * 4; for (const e of [s.E[i], s.E[i + 1]]) for (let q = 0; q < 4; q++) if (sw[e * 4 + q]) m.set(si[e * 4 + q], (m.get(si[e * 4 + q]) || 0) + sw[e * 4 + q] / 2); const L = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), t = L.reduce((x, y) => x + y[1], 0) || 1; let left = 255; L.forEach(([b, k], q) => { const z = q === L.length - 1 ? left : Math.round(k / t * 255); I2[j + q] = b; W2[j + q] = z; left -= z; }); }
  o.setAttribute('position', new THREE.BufferAttribute(grow(P, 3, Float32Array, (a, b, q) => bulge(P, M, a, b, q)), 3)); o.setAttribute('normal', new THREE.BufferAttribute(grow(nn, 4, Int8Array, half(nn, 4)), 4, true)); o.setAttribute('uv', new THREE.BufferAttribute(grow(u, 2, Uint16Array, half(u, 2)), 2, true)); o.setAttribute('aCh', new THREE.BufferAttribute(grow(c, 1, Float32Array, (a, b) => (Math.round(c[a]) === Math.round(c[b]) ? (c[a] + c[b]) / 2 : c[a])), 1)); o.setAttribute('skinIndex', new THREE.BufferAttribute(I2, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(W2, 4, true)); o.setIndex(new THREE.BufferAttribute(s.ix, 1)); o.boundingSphere = g.boundingSphere; o.userData = { n, E: s.E, w, ix }; return o;
}
/** the body, and the head with every expression as a morph of it */
function mesh(P, B, H, shape) {
  const all = P.knit(B, H, shape)([B.bn, H.hn]), from = B.bn.v, n = H.hn.v, body = rounder(all, 0, from), head = rounder(all, from, from + n), { E, w, ix } = head.userData, rest = all.attributes.position.array.slice(from * 3), v = head.attributes.position.count, skin = []; for (let i = 0; i < ix.length; i += 3) if (H.hn.c[ix[i]] !== 1) skin.push(ix[i], ix[i + 1], ix[i + 2]);
  const N0 = round(rest, skin, w); head.morphTargetsRelative = true; head.morphAttributes.position = []; head.morphAttributes.normal = [];
  for (const m of H.moves) { const f = new Float32Array(v * 3), nn = new Float32Array(v * 3), p = rest.slice(); for (let i = 0; i < m.at.length; i++) for (let q = 0; q < 3; q++) p[m.at[i] * 3 + q] += f[m.at[i] * 3 + q] = m.by[i * 3 + q] * m.far; const N = round(p, skin, w); for (const i of m.at) for (let q = 0; q < 3; q++) nn[i * 3 + q] = N[w[i] * 3 + q] - N0[w[i] * 3 + q]; for (let i = 0; i < E.length; i += 2) { const j = n + i / 2; for (let q = 0; q < 3; q++) { f[j * 3 + q] = (f[E[i] * 3 + q] + f[E[i + 1] * 3 + q]) / 2; nn[j * 3 + q] = (nn[E[i] * 3 + q] + nn[E[i + 1] * 3 + q]) / 2; } } head.morphAttributes.position.push(new THREE.BufferAttribute(f, 3)); head.morphAttributes.normal.push(new THREE.BufferAttribute(nn, 3)); }
  if (H.id === 'm17') { const f = new Float32Array(v * 3), p = head.attributes.position.array; for (let i = 0; i < v; i++) if (p[i * 3 + 1] > 1.7 && p[i * 3 + 2] > 0.112) f[i * 3 + 2] = (0.112 - p[i * 3 + 2]) * 0.7; head.morphAttributes.position.push(new THREE.BufferAttribute(f, 3)); head.morphAttributes.normal.push(new THREE.BufferAttribute(new Float32Array(v * 3), 3)); } // a cap has to come off a forehead before a kiss
  all.dispose(); return [body, head];
}

/* close up, light goes a little way into skin and comes out red, eyes are wet, and single hairs end softly */
const NEAR = ['#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n#if NUM_DIR_LIGHTS > 0\n { vec3 L=directionalLights[0].direction; float nl=dot(normal,L), wrap=clamp((nl+.45)/1.45,0.,1.)-clamp(nl,0.,1.); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.3,.18)*directionalLights[0].color*wrap*.2*(1.-px.a)*(1.-vHair); }\n#endif'];
function skin(u, wisps) {
  const m = skinOf(u), old = m.onBeforeCompile; m.defines = { ...m.defines, CUT: wisps ? '.03' : '.5' }; if (wisps) Object.assign(m, { transparent: true, depthWrite: false });
  m.onBeforeCompile = (s, r) => { old(s, r); let f = s.fragmentShader; f = f.replace(...NEAR).replace('if(vHair>.5) roughnessFactor=.55;', 'if(vHair>.5) roughnessFactor=.5; if(vEye>.5) roughnessFactor=.05;').replace('float dull=mix(1.,.25,', 'float dull=vEye>.5?1.6:mix(1.,.3,').replace('normal=normalize((Tn*m.x', 'if(vEye<.5) normal=normalize((Tn*m.x'); if (wisps) f = f.replace('if(vHair>.5) px.a=0.;', 'if(vHair<.5) discard; diffuseColor.a=px.a; px.a=0.;'); s.fragmentShader = f; }; m.customProgramCacheKey = () => 'near' + !!wisps; return m;
}
/** what throws the shadow: hair is a net, not a board */
function shade(u) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uFace = u.uFace; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCh; varying float vHair; varying vec2 vUvP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vHair=abs(aCh-1.)<.5?1.:0.; vUvP=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHair; varying vec2 vUvP; uniform sampler2D uFace;').replace('#include <map_fragment>', '#include <map_fragment>\n if(vHair>.5&&texture2D(uFace,vUvP).a<.6) discard;'); }; m.customProgramCacheKey = () => 'nearshade'; return m;
}

/* which shape a mouth makes for a letter, how much of it, and for how long next to the others */
const LIPS = { a: ['aa', 0.75, 1.5], e: ['eh', 0.7, 1.2], i: ['ee', 0.7, 1.2], y: ['ee', 0.6, 0.9], o: ['oh', 0.8, 1.5], u: ['oo', 0.7, 1.2], w: ['oo', 0.75, 0.9], m: ['mm', 1, 0.9], b: ['mm', 1, 0.8], p: ['mm', 1, 0.8], f: ['ff', 0.9, 0.9], v: ['ff', 0.8, 0.8], s: ['ss', 0.7, 0.9], z: ['ss', 0.7, 0.9], x: ['ss', 0.7, 0.9], c: ['ch', 0.6, 0.7], j: ['ch', 0.8, 0.9], g: ['eh', 0.35, 0.6], k: ['eh', 0.35, 0.6], q: ['oo', 0.5, 0.6], l: ['ll', 0.7, 0.8], n: ['ll', 0.6, 0.7], d: ['ll', 0.6, 0.7], t: ['ll', 0.6, 0.6], r: ['ch', 0.45, 0.7], h: ['eh', 0.3, 0.4] };
/** a line as mouth shapes: [shape, how much, when it ends], spread over the seconds it takes to say */
export function lips(text, secs) {
  const L = []; let t = 0; const s = text.toLowerCase(); for (let i = 0; i < s.length; i++) { const c = s[i], two = c + (s[i + 1] || ''); if (/[.!?]/.test(c)) L.push([null, 0, t += 3]); else if (/[,;:]/.test(c)) L.push([null, 0, t += 1.8]); else if (c === ' ') L.push([null, 0, t += 0.35]); else if (two === 'sh' || two === 'ch') { L.push(['ch', 0.9, t += 1.1]); i++; } else if (two === 'th') { L.push(['ll', 0.8, t += 0.8]); i++; } else if ('aeo'.includes(c) && s[i + 1] === c) { L.push([{ a: 'aa', e: 'ee', o: 'oo' }[c], 0.8, t += 1.7]); i++; } else if (LIPS[c] && !(c === 'e' && /[^a-z]|$/.test(s[i + 1] || '.') && i > 2)) L.push([LIPS[c][0], LIPS[c][1], t += LIPS[c][2]]); }
  const k = secs / (t || 1); for (const q of L) q[2] *= k; return L;
}
const SHAPES = ['aa', 'eh', 'ee', 'oh', 'oo', 'mm', 'ff', 'ss', 'ch', 'll'], LISTEN = ['idle', 'listen', 'idle2', 'wait2'], TELL = ['talk', 'talk2', 'talk3', 'talk4', 'talk5'];
const SAY = { angry: ['argue', 'argue2'], snarl: ['argue'], cold: ['talk', 'talk3', 'talk5'], sad: ['talksad', 'talkshy'], tired: ['talksad', 'talk3'], worry: ['talkshy', 'talk2'], scared: ['talkshy'], shock: ['talkshy'], laugh: ['laugh', 'talk2'], think: ['think', 'talk3'] };
const ARMS = { cross: 'crossed', up: 'raised', waist: 'waist', neck: 'round' }, UP = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M4 = new THREE.Matrix4();

/** one person on set */
export class Star {
  /** P: the people of the game. card: who, from people.card() */
  constructor(P, card) {
    const [, b, h, shape] = card.key.split('|'), B = ready.get(b), H = ready.get(h), M = P.moves; this.P = P; this.id = card.id; this.key = card.key; this.she = B.s === 'f'; this.root = new THREE.Group(); const L = skeleton(M, this.root); this.bones = Object.fromEntries(L.map((q) => [q.name, q])); const R = M.rest[B.s]; L.forEach((q, i) => { if (i) q.position.fromArray(R.off[i]); });
    const u = this.u = uniforms(); u.uSelf.value = 0; P.color(u, B, H, { keep: P.kept(card.o) }, card.L); const g = this.geo = mesh(P, B, H, shape), sk = this.sk = new THREE.Skeleton(L, R.inv), near = skin(u), c = new THREE.SkinnedMesh(g[0], near), s = this.mesh = new THREE.SkinnedMesh(g[1], near); s.customDepthMaterial = shade(u); for (const m of [c, s]) m.castShadow = m.receiveShadow = true; const w = this.wisps = new THREE.SkinnedMesh(g[1], skin(u, true)); w.renderOrder = 1; for (const m of [c, s, w]) { m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; if (m !== c) m.updateMorphTargets(); this.root.add(m); } w.morphTargetInfluences = s.morphTargetInfluences;
    this.names = H.moves.map((m) => m.k); this.f = Object.fromEntries(this.names.map((k) => [k, 0])); this.mover = new Mover(this, M); this.mover.R = R; this.mover.refit(); this.up = H.eye[1] - R.at.Head[1]; this.out = H.eye[2] - 0.075 - R.at.Head[2]; this.head = [0, H.eye[1] - 0.045, 0]; this.at = new THREE.Vector3(0, this.head[1], 0); this.eyes = new THREE.Vector3();
    this.mood = 'flat'; this.pose = 'stand'; this.t = rnd() * 9; this.blink = 1 + rnd() * 3; this.look = { x: 0, y: 0 }; this.gaze = { x: 0, y: 0 }; this.turn = { x: 0, y: 0, z: 0, b: 0 }; this.talkT = 0; this.line = []; this.n = Math.floor(rnd() * 9); this.play('idle', 0); this.mover.update(0.001);
  }
  play(k, fade = 0.5) { if (this.cur === k) return; this.cur = k; this.mover.go(k, { fade, speed: 0.94 + rnd() * 0.1, at: k === 'idle' ? rnd() * 2 : 0 }); this.for = 4 + rnd() * 5; }
  dispose() { for (const g of this.geo) g.dispose(); this.mesh.material.dispose(); this.wisps.material.dispose(); this.mesh.customDepthMaterial.dispose(); this.sk.dispose(); this.root.removeFromParent(); }
  /** blood on the face and the clothes, 0 to 1 */
  blood(k) { this.u.uBld.value = k * 0.8; }
  /** say something: the lips know the words, the hands the mood */
  speak(secs, text = '') { this.talkT = this.long = secs; this.line = lips(text, secs); this.i = 0; const L = SAY[this.mood] || TELL; if (!ARMS[this.pose]) { this.cur = null; this.play(L[this.n++ % L.length], 0.4); } }
  /** the face: a mood, the word in the mouth, the eyes */
  face(dt) {
    const f = this.f, M = (this.soft && SOFT[this.mood]) || FACE[this.mood] || FACE.flat, talk = this.talkT > 0, W = { ...M }, t = this.t; this.talkT -= dt;
    if (talk) { const now = this.long - this.talkT; while (this.i < this.line.length - 1 && this.line[this.i][2] < now) this.i++; const q = this.line[this.i]; if (q?.[0]) { W[q[0]] = (W[q[0]] || 0) + q[1]; if ('aa oh eh'.includes(q[0])) W.open = (W.open || 0) + 0.1; } for (const k of ['smile', 'smirk', 'frown', 'press']) if (W[k]) W[k] *= 0.62; W.browUp = (W.browUp || 0) + clamp(Math.sin(t * 1.9) - 0.6, 0, 1) * 0.8; }
    this.blink -= dt; let bl = 0; if (this.blink < 0) { bl = 1; if (this.blink < -0.1) this.blink = rnd() < 0.15 ? 0.15 : rnd.range(1.6, 5); }
    this.sac = (this.sac || 0) - dt; if (this.sac < 0) { this.sac = rnd.range(0.5, 2.2); this.gaze = rnd() < 0.72 ? { x: rnd.range(-0.03, 0.03), y: rnd.range(-0.02, 0.02) } : { x: rnd.range(-0.35, 0.35), y: rnd.range(-0.25, 0.12) }; } const gx = clamp(this.gaze.x - this.turn.x * 1.4 + this.look.x * 0.4, -1, 1), gy = clamp(this.gaze.y + this.turn.y * 1.2, -1, 1); W.lookL = Math.max(0, gx); W.lookR = Math.max(0, -gx); W.lookU = Math.max(0, gy); W.lookD = Math.max(0, -gy);
    const I = this.mesh.morphTargetInfluences; this.names.forEach((k, i) => { const v = k === 'mm' && !talk ? Math.max(W.mm || 0, 0.16 - (W.open || 0) * 2 - (W.smile || 0) * 0.5) : k === 'blink' ? Math.max(bl, W.blink || 0) : clamp(W[k] || 0, 0, 1.2); f[k] = damp(f[k], v, k === 'blink' ? 42 : k.startsWith('look') ? 30 : SHAPES.includes(k) ? 26 : 7, dt); I[i] = f[k] < 0.004 ? 0 : f[k]; }); if (I.length > this.names.length) I[this.names.length] = damp(I[this.names.length], this.pose === 'waist' ? 1 : 0, 6, dt);
  }
  update(dt) {
    this.t += dt; this.face(dt); const m = this.mover, B = this.bones, M = (this.soft && SOFT[this.mood]) || FACE[this.mood] || FACE.flat, talk = this.talkT > 0, arms = ARMS[this.pose] || null;
    if (arms || !talk) { this.for -= dt; const calm = arms ? 'idle' : this.pose === 'hips' || this.pose === 'hip' ? 'hips' : null; if (calm) this.play(calm); else if (this.for < 0 || !LISTEN.concat('nod').includes(this.cur)) this.play(LISTEN[this.n++ % LISTEN.length], 0.7); } m.over(arms && this.P.moves.has(arms) ? arms : null, { fade: 0.45 }); m.update(dt);
    // whatever the recording does with its head, they look at whom they are talking to; and a mood tips it
    this.root.updateMatrixWorld(true); const h = M.head || [0, 0, 0], T = this.turn; Q.setFromRotationMatrix(M4.copy(this.root.matrixWorld).invert().multiply(B.Head.matrixWorld)); UP.set(0, 0, 1).applyQuaternion(Q); const yaw = Math.atan2(UP.x, UP.z), pitch = Math.asin(clamp(UP.y, -1, 1)); T.x = damp(T.x, clamp(-yaw * 0.72, -0.8, 0.8) + this.look.x * 0.5 + h[1], 9, dt); T.y = damp(T.y, clamp(pitch * 0.7, -0.5, 0.5) + this.look.y * 0.5 + h[0], 9, dt); T.z = damp(T.z, h[2] + (this.tip || 0), 5, dt); T.b = damp(T.b, (this.lean || 0) + (M.lean || 0), 5, dt);
    B.Neck.quaternion.multiply(Q.setFromEuler(E.set(T.y * 0.4, T.x * 0.4, T.z * 0.35))); B.Head.quaternion.multiply(Q.setFromEuler(E.set(T.y * 0.6 - T.b * 0.8, T.x * 0.6, T.z * 0.65))); if (T.b) B.Torso.quaternion.multiply(Q.setFromEuler(E.set(T.b, 0, 0)));
    this.root.updateMatrixWorld(true); this.eyes.set(0, this.up, this.out + 0.075).applyMatrix4(B.Head.matrixWorld); UP.set(0, this.up - 0.045, this.out).applyMatrix4(B.Head.matrixWorld); if (dt > 0 && this.seen) this.at.lerp(UP, 1 - Math.exp(-dt * 3.5)); else { this.at.copy(UP); this.seen = true; }
  }
}
/** the same feelings on somebody who likes you: real smiles, open eyes */
const SOFT = { warm: { smile: 0.62, browUp: 0.15, squint: 0.1 }, laugh: { smile: 0.95, open: 0.18, browUp: 0.3, squint: 0.3, head: [-0.08, 0, 0.05] }, flirt: { smile: 0.42, smirk: 0.2, cock: 0.3, blink: 0.1, head: [0.05, 0, 0.12] }, smirk: { smirk: 0.55, smile: 0.12, cock: 0.4, squint: 0.1, head: [0.03, 0, 0.08] }, think: { smirk: 0.15, cock: 0.4, squint: 0.15, head: [-0.05, 0.12, 0.05] }, dreamy: { blink: 0.25, smile: 0.4, browUp: 0.1 }, melt: { blink: 1, smile: 0.35 }, tired: { blink: 0.24, smile: 0.12, worry: 0.25, head: [0.07, 0, 0.03] } };
/** resting faces. head: tilt down, turn, tip */
export const FACE = {
  flat: {}, warm: { smile: 0.38, squint: 0.12, browUp: 0.1 }, laugh: { smile: 0.85, open: 0.2, squint: 0.4, browUp: 0.3, head: [-0.1, 0, 0.05] }, smirk: { smirk: 0.55, cock: 0.45, squint: 0.15, head: [0.03, 0, 0.07] }, cold: { browDown: 0.45, squint: 0.35, press: 0.3, head: [0.06, 0, 0] }, angry: { browDown: 1, squint: 0.35, snarl: 0.45, frown: 0.2, lean: 0.05, head: [0.08, 0, 0] },
  sad: { worry: 0.85, frown: 0.55, blink: 0.18, head: [0.12, 0, 0.05] }, worry: { worry: 0.9, wide: 0.2, frown: 0.3 }, scared: { worry: 1, wide: 0.7, open: 0.15, ee: 0.2, browUp: 0.4, lean: -0.06, head: [-0.04, 0, 0] }, tired: { blink: 0.26, frown: 0.2, worry: 0.2, head: [0.06, 0, 0.03] }, flirt: { smirk: 0.4, smile: 0.15, blink: 0.15, squint: 0.1, cock: 0.5, head: [0.05, 0, 0.12] }, think: { squint: 0.25, cock: 0.4, press: 0.3, head: [-0.05, 0.12, 0.05] }, shock: { wide: 0.9, browUp: 1, open: 0.3 }, kiss: { blink: 1, kiss: 0.6, browUp: 0.1 }, melt: { blink: 1, smile: 0.25, worry: 0.15 }, dreamy: { blink: 0.35, smile: 0.3, worry: 0.1 },
};
