// The island: layout, buildings, ground, props, trees, baked street light, colliders and points of interest.
import * as THREE from 'three';
import * as TX from './textures.js';
import { patch, U, WORLD } from './gfx.js';
import { makeRng, clamp, damp, TAU } from './util.js';
import { gatorStatue } from './gator.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';

export const N = 7, P = 60, RW = 14, ORG = -210, HB = (P - RW) / 2; // cells, pitch, road width, first road centre, half block
export const cellC = (i) => ORG + P * (i + 0.5), roadC = (i) => ORG + P * i;
const EDGE = 217, PROM = 226;
const rng = makeRng(20261);

const MAP = [ // rows run north -> south, columns west -> east
  'OOOMMBB',
  'OGOMDMB',
  'OODDDMB',
  'KKDPDWB',
  'OMDDDMB',
  'OWMMAMB',
  'IICIJII'];
export const DISTRICT = { O: 'Old Town', G: 'Old Town', M: 'Midtown', W: 'Midtown', A: 'Midtown', B: 'Ocean Strip', D: 'Downtown', P: 'Downtown', K: 'Sunset Park', I: 'The Docks', J: 'The Docks', C: 'The Docks' };
export const kindAt = (x, z) => { const i = Math.floor((x - ORG) / P), j = Math.floor((z - ORG) / P); return MAP[j]?.[i]; };
export function districtAt(x, z) { if (x > EDGE) return Math.abs(z) < 34 ? 'Paradise Pier' : 'Coral Beach'; return DISTRICT[MAP[clamp(Math.floor((z - ORG) / P), 0, 6)][clamp(Math.floor((x - ORG) / P), 0, 6)]]; }

/* ---------- geometry buckets ---------- */
const _c = new THREE.Color(), cache = {};
const col = (h) => cache[h] || (_c.set(h), cache[h] = [_c.r, _c.g, _c.b]);
const sh = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
class Bucket {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, n, uv, ca, cb = ca) { // a,b bottom; c,d top
    const o = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); this.n.push(...n, ...n, ...n, ...n); this.u.push(...uv); this.c.push(...ca, ...ca, ...cb, ...cb); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  take(b, q) { const o = this.p.length / 3; for (let i = q * 12; i < q * 12 + 12; i++) { this.p.push(b.p[i]); this.n.push(b.n[i]); this.c.push(b.c[i]); } for (let i = q * 8; i < q * 8 + 8; i++) this.u.push(b.u[i]); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const U4 = [0, 0, 1, 0, 1, 1, 0, 1];
let chunks = {}, chunk, lights = [];
export const colliders = [];
const B = (name) => chunk[name] || (chunk[name] = new Bucket());
const solidBox = (x0, y0, z0, x1, y1, z1, h) => colliders.push({ x0, z0, x1, z1, y: y0, h: h ?? y1 });

function sbox(x0, y0, z0, x1, y1, z1, c, name = 'solid', bottom = false) {
  const b = B(name), k = typeof c === 'number' ? col(c) : c, s = name === 'solid' ? 1 : 1 / 3, w = (x1 - x0) * s, d = (z1 - z0) * s, h = (y1 - y0) * s;
  b.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [0, 0, w, 0, w, h, 0, h], k);
  b.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [0, 0, d, 0, d, h, 0, h], k);
  b.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [0, 0, w, 0, w, h, 0, h], k);
  b.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [0, 0, d, 0, d, h, 0, h], k);
  b.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [0, 0, w, 0, w, d, 0, d], k);
  if (bottom) b.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], [0, 0, w, 0, w, d, 0, d], k);
}
function cyl(x, y, z, r0, r1, h, seg, c, cap = true) {
  const b = B('solid'), k = typeof c === 'number' ? col(c) : c, sl = (r0 - r1) / h;
  for (let i = 0; i < seg; i++) { const a = i / seg * TAU, q = (i + 1) / seg * TAU, m = (a + q) / 2, ca = Math.cos(a), sa = Math.sin(a), cq = Math.cos(q), sq = Math.sin(q);
    b.quad([x + cq * r0, y, z + sq * r0], [x + ca * r0, y, z + sa * r0], [x + ca * r1, y + h, z + sa * r1], [x + cq * r1, y + h, z + sq * r1], [Math.cos(m), sl, Math.sin(m)], U4, k);
    if (cap) b.quad([x, y + h, z], [x + cq * r1, y + h, z + sq * r1], [x + ca * r1, y + h, z + sa * r1], [x, y + h, z], [0, 1, 0], U4, k); }
}
/** a turned shape: the outline as [radius, height, shade], smooth where it bends gently and sharp where it does not; eight sides stay eight sides */
function turn(x, y, z, line, seg, c) {
  const b = B('solid'), k = col(c), N = line.slice(1).map(([r, h], i) => { const dr = r - line[i][0], dh = h - line[i][1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; }), at = (j, i) => { const m = N[j], o = N[i]; if (!o || m[0] * o[0] + m[1] * o[1] < 0.5) return m; const u = m[0] + o[0], v = m[1] + o[1], l = Math.hypot(u, v); return [u / l, v / l]; };
  for (let i = 0; i < seg; i++) { const a = i / seg * TAU, q = (i + 1) / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), cq = Math.cos(q), sq = Math.sin(q), m = (a + q) / 2, [xa, za, xq, zq] = seg < 12 ? [Math.cos(m), Math.sin(m), Math.cos(m), Math.sin(m)] : [ca, sa, cq, sq];
    for (let j = 0; j < N.length; j++) { const [r0, h0, s0 = 1] = line[j], [r1, h1, s1 = 1] = line[j + 1], [u0, v0] = at(j, j - 1), [u1, v1] = at(j, j + 1); b.quad([x + cq * r0, y + h0, z + sq * r0], [x + ca * r0, y + h0, z + sa * r0], [x + ca * r1, y + h1, z + sa * r1], [x + cq * r1, y + h1, z + sq * r1], [0, 1, 0], U4, sh(k, s0), sh(k, s1)); b.n.splice(-12, 12, xq * u0, v0, zq * u0, xa * u0, v0, za * u0, xa * u1, v1, za * u1, xq * u1, v1, zq * u1); } }
}
/** still water, seen from above */
function disc(x, y, z, r, seg = 32) { const b = B('pool'), w = col(0xffffff); for (let i = 0; i < seg; i++) { const p = (t) => [x + Math.cos(t / seg * TAU) * r, y, z + Math.sin(t / seg * TAU) * r]; b.quad([x, y, z], p(i + 1), p(i), [x, y, z], [0, 1, 0], U4, w); } }
/** water running over the lip of a bowl, and the foam where it lands. The second coordinate runs from 0 at the lip to 1 below; foam is 2 to 3 */
function spill(x, z, r0, y0, r1, y1, seg) {
  const b = B('fall'), w = col(0xffffff), n = 4; for (let i = 0; i < seg; i++) { const a = i / seg * TAU, q = (i + 1) / seg * TAU, m = (a + q) / 2, u0 = i / seg * 4, u1 = (i + 1) / seg * 4, at = (t, r, y) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r];
    for (let j = 0; j < n; j++) { const f = j / n, g = (j + 1) / n, rf = r0 + (r1 - r0) * Math.sqrt(f), rg = r0 + (r1 - r0) * Math.sqrt(g), yf = y0 + (y1 - y0) * f, yg = y0 + (y1 - y0) * g; b.quad(at(q, rg, yg), at(a, rg, yg), at(a, rf, yf), at(q, rf, yf), [Math.cos(m) * 0.9, 0.44, Math.sin(m) * 0.9], [u1, g, u0, g, u0, f, u1, f], w); }
    b.quad(at(a, r1 * 0.72, y1 + 0.015), at(q, r1 * 0.72, y1 + 0.015), at(q, r1 * 1.4, y1 + 0.015), at(a, r1 * 1.4, y1 + 0.015), [0, 1, 0], [u0, 2, u1, 2, u1, 3, u0, 3], w); }
}
/** a stone fountain with two bowls. R is the basin, k the size of the middle */
function fountain(x, z, R, k, c = 0xb3a893) {
  const y = 0.16, seg = Math.round(24 + R * 4); turn(x, y, z, [[R + 0.16, 0, 0.7], [R + 0.16, 0.1, 0.85], [R + 0.02, 0.16, 0.9], [R - 0.04, 0.42, 0.95], [R + 0.06, 0.5], [R + 0.12, 0.56, 1.05], [R + 0.12, 0.63, 1.08], [R + 0.06, 0.68, 1.1], [R - 0.34, 0.68, 1.02], [R - 0.4, 0.62, 0.8], [R - 0.4, 0.4, 0.45]], seg, c); disc(x, y + 0.46, z, R - 0.38, seg);
  turn(x, y + 0.3, z, [[0.86, 0, 0.45], [0.86, 0.3, 0.62], [0.74, 0.36, 0.8], [0.5, 0.42, 0.85], [0.33, 0.56, 0.8], [0.25, 0.8, 0.8], [0.27, 1.02, 0.85], [0.42, 1.12, 0.8], [0.86, 1.24, 0.66], [1.2, 1.42, 0.62], [1.3, 1.54, 0.8], [1.3, 1.6, 1], [1.22, 1.62, 1], [1.14, 1.56, 0.6]].map(([r, h, s]) => [r * k, h * k, s]), 30, c); disc(x, y + 0.3 + 1.58 * k, z, 1.17 * k, 30);
  turn(x, y + 0.3, z, [[0.2, 1.5, 0.6], [0.15, 1.75, 0.8], [0.14, 2.0, 0.85], [0.22, 2.08, 0.8], [0.46, 2.2, 0.66], [0.55, 2.3, 0.85], [0.53, 2.35, 1], [0.46, 2.3, 0.6], [0.12, 2.3, 0.7], [0.14, 2.42, 0.9], [0.09, 2.56, 1], [0.12, 2.64, 1], [0.08, 2.74, 1], [0, 2.78, 1]].map(([r, h, s]) => [r * k, h * k, s]), 22, c);
  spill(x, z, 0.55 * k, y + 0.3 + 2.33 * k, 0.72 * k, y + 0.3 + 1.6 * k, 24); spill(x, z, 1.31 * k, y + 0.3 + 1.6 * k, 1.5 * k, y + 0.48, 40);
}
const flat = (name, x0, z0, x1, z1, y, t, c = 0xffffff) => B(name).quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0 / t, -z1 / t, x1 / t, -z1 / t, x1 / t, -z0 / t, x0 / t, -z0 / t], typeof c === 'number' ? col(c) : c);

/** one wall. side 0:+z 1:+x 2:-z 3:-x */
function wall(name, side, x0, z0, x1, z1, y0, y1, uv, c0, c1) {
  const b = B(name);
  if (side === 0) b.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uv, c0, c1);
  else if (side === 1) b.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], uv, c0, c1);
  else if (side === 2) b.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], uv, c0, c1);
  else b.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uv, c0, c1);
}
const WINW = { brick: 2.7, deco: 4.6, office: 4.4, glass: 4.2, stone: 3, metal: 5 }, FH = 3.3;
function facadeBox(kind, x0, z0, x1, z1, y0, floors, c, fh = FH) {
  for (let s = 0; s < 4; s++) { const len = s % 2 ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(len / WINW[kind])), u = rng.int(0, 60) / 4, v = rng.int(0, 60) / 4; wall(kind, s, x0, z0, x1, z1, y0, y0 + floors * fh, [u, v, u + n / 4, v, u + n / 4, v + floors / 4, u, v + floors / 4], c); }
  return y0 + floors * fh;
}
function ring(x0, z0, x1, z1, y0, y1, out, inn, c) { // cornice / parapet
  sbox(x0 - out, y0, z1 - inn, x1 + out, y1, z1 + out, c, 'solid', true); sbox(x1 - inn, y0, z0 - out, x1 + out, y1, z1 - inn, c, 'solid', true); sbox(x0 - out, y0, z0 - out, x1 - inn, y1, z0 + inn, c, 'solid', true); sbox(x0 - out, y0, z0 + inn, x0 + inn, y1, z1 - inn, c, 'solid', true);
}
/** sign panel on a wall. vertical=true makes a neon blade sticking out over the pavement */
function sign(id, side, x, y, z, w, h, blade) {
  const [u, v, uw, vh] = TX_SIGN[id], b = B('sign'), uv = [u, v, u + uw, v, u + uw, v + vh, u, v + vh], W = col(0xffffff);
  if (!blade) { if (side === 0) { sbox(x - w / 2 - 0.1, y - 0.1, z, x + w / 2 + 0.1, y + h + 0.1, z + 0.18, 0x221f22); b.quad([x - w / 2, y, z + 0.2], [x + w / 2, y, z + 0.2], [x + w / 2, y + h, z + 0.2], [x - w / 2, y + h, z + 0.2], [0, 0, 1], uv, W); } else { sbox(x, y - 0.1, z - w / 2 - 0.1, x + 0.18, y + h + 0.1, z + w / 2 + 0.1, 0x221f22); b.quad([x + 0.2, y, z + w / 2], [x + 0.2, y, z - w / 2], [x + 0.2, y + h, z - w / 2], [x + 0.2, y + h, z + w / 2], [1, 0, 0], uv, W); } }
  else { const r = [u, v + vh, u, v, u + uw, v, u + uw, v + vh]; // rotated 90 degrees, reads bottom to top
    if (side === 0) { sbox(x - 0.12, y, z + 0.1, x + 0.12, y + w, z + 0.1 + h, 0x221f22); b.quad([x + 0.14, y, z + 0.1 + h], [x + 0.14, y, z + 0.1], [x + 0.14, y + w, z + 0.1], [x + 0.14, y + w, z + 0.1 + h], [1, 0, 0], [r[2], r[3], r[0], r[1], r[6], r[7], r[4], r[5]], W); }
    else { sbox(x + 0.1, y, z - 0.12, x + 0.1 + h, y + w, z + 0.12, 0x221f22); b.quad([x + 0.1, y, z + 0.14], [x + 0.1 + h, y, z + 0.14], [x + 0.1 + h, y + w, z + 0.14], [x + 0.1, y + w, z + 0.14], [0, 0, 1], [r[2], r[3], r[0], r[1], r[6], r[7], r[4], r[5]], W); } }
  lights.push([x + (side ? 3 : 0), z + (side ? 0 : 3), blade ? 9 : 11, TX.SIGNS[id][1], 0.75]);
}
let TX_SIGN, TX_POST;
function billboard(x, y, z, side, id) { // rooftop poster on a steel frame
  const w = 7, h = 3.5, [u, v, uw, vh] = TX_POST[id], b = B('poster'), uv = [u, v, u + uw, v, u + uw, v + vh, u, v + vh], W = col(0xffffff);
  for (const k of [-2.6, 0, 2.6]) side === 0 ? sbox(x + k - 0.08, y, z - 0.9, x + k + 0.08, y + 1.4, z - 0.1, 0x3a3a3e) : sbox(x - 0.9, y, z + k - 0.08, x - 0.1, y + 1.4, z + k + 0.08, 0x3a3a3e);
  if (side === 0) { sbox(x - w / 2 - 0.15, y + 1.2, z - 0.2, x + w / 2 + 0.15, y + 1.5 + h, z, 0x2c2c30); b.quad([x - w / 2, y + 1.35, z + 0.03], [x + w / 2, y + 1.35, z + 0.03], [x + w / 2, y + 1.35 + h, z + 0.03], [x - w / 2, y + 1.35 + h, z + 0.03], [0, 0, 1], uv, W); }
  else { sbox(x - 0.2, y + 1.2, z - w / 2 - 0.15, x, y + 1.5 + h, z + w / 2 + 0.15, 0x2c2c30); b.quad([x + 0.03, y + 1.35, z + w / 2], [x + 0.03, y + 1.35, z - w / 2], [x + 0.03, y + 1.35 + h, z - w / 2], [x + 0.03, y + 1.35 + h, z + w / 2], [1, 0, 0], uv, W); }
}

function roofStuff(x0, z0, x1, z1, y, style) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (w < 5 || d < 5) return;
  const spot = (m) => [rng.range(x0 + m, x1 - m), rng.range(z0 + m, z1 - m)];
  // stair bulkhead
  { const bx = x0 + 1.2, bz = z0 + 1.2; sbox(bx, y, bz, bx + 2.6, y + 2.5, bz + 3.4, 0xb7aea2); sbox(bx + 0.7, y, bz + 3.4, bx + 1.7, y + 2, bz + 3.46, 0x54616b); sbox(bx - 0.15, y + 2.5, bz - 0.15, bx + 2.75, y + 2.65, bz + 3.55, 0x7d766e); }
  const heli = (style === 'glass' || style === 'office') && w > 11 && d > 11 && rng.chance(0.5), pool = style === 'deco' && w > 9 && d > 9, keep = heli ? 5.2 : pool ? 4.6 : 0;
  const acs = rng.int(1, Math.min(5, 1 + (w * d) / 70 | 0));
  for (let i = 0; i < acs; i++) { const [x, z] = spot(1.9), s = rng.range(0.8, 1.25); if ((x < x0 + 4.6 && z < z0 + 5.4) || (keep && Math.hypot(x - cx, z - cz) < keep + s)) continue; decor(s > 1.08 ? 'drum' : 'aircon', x, z, Math.floor(s * 97) % 4 * Math.PI / 2, y); }
  for (let i = 0; i < 4; i++) { const [x, z] = spot(1); if (keep && Math.hypot(x - cx, z - cz) < keep) continue; decor('duct', x, z, x, y); }
  if (style === 'brick' && rng.chance(0.55)) { const x = x1 - 2.8, z = z0 + 2.8; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) sbox(x + a - 0.09, y, z + b - 0.09, x + a + 0.09, y + 2, z + b + 0.09, 0x3b3532); cyl(x, y + 2, z, 1.5, 1.42, 2.5, 14, 0x8a5f3f, false); for (const k of [2.3, 3.1, 3.9]) cyl(x, y + k, z, 1.54, 1.54, 0.08, 14, 0x3d342e, false); cyl(x, y + 4.5, z, 1.72, 0.05, 1.05, 14, 0x5a4b42); }
  if (style === 'brick' && rng.chance(0.4)) { const z = cz + 2; for (const x of [cx - 2.6, cx + 2.6]) sbox(x - 0.05, y, z - 0.05, x + 0.05, y + 1.9, z + 0.05, 0x5c5754); const q = [0xe8e0d0, 0xc4594c, 0x4f7ea6, 0xe3b75a, 0x6d9a78]; for (let i = 0; i < 6; i++) sbox(cx - 2.4 + i * 0.8, y + 0.85, z - 0.02, cx - 1.8 + i * 0.8, y + 1.8, z + 0.02, rng.pick(q)); }
  if (style === 'glass' || style === 'office') {
    if (heli) { cyl(cx, y, cz, 4.2, 4.2, 0.35, 28, 0x55585c); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; sbox(cx + Math.cos(a) * 3.6 - 0.2, y + 0.35, cz + Math.sin(a) * 3.6 - 0.2, cx + Math.cos(a) * 3.6 + 0.2, y + 0.37, cz + Math.sin(a) * 3.6 + 0.2, 0xe8c33a); } for (const [a, b, e, f] of [[-1.2, -1.6, -0.8, 1.6], [0.8, -1.6, 1.2, 1.6], [-0.8, -0.2, 0.8, 0.2]]) sbox(cx + a, y + 0.35, cz + b, cx + e, y + 0.375, cz + f, 0xf2f0ea); }
    else for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = cx - 2 + i * 2.4, z = cz + j * 2.2; if (x + 1 < x1 - 0.6 && z + 0.9 < z1 - 0.6) { const b = B('solid'); b.quad([x - 1, y + 0.3, z + 0.8], [x + 1, y + 0.3, z + 0.8], [x + 1, y + 1, z - 0.7], [x - 1, y + 1, z - 0.7], [0, 0.9, 0.42], U4, col(0x1f2d4c)); sbox(x - 0.9, y, z - 0.5, x + 0.9, y + 0.5, z - 0.3, 0x77797a); } }
    if (rng.chance(0.5)) { const x = x1 - 1.6, z = z0 + 1.6; cyl(x, y, z, 0.16, 0.05, 6, 6, 0xb9b9bb); cyl(x, y + 6, z, 0.16, 0.16, 0.2, 6, 0xff3028); lampsRed.push([x, y + 6.1, z]); }
  }
  if (pool) { // rooftop pool
    const a = cx - 0.2, b = cz + 0.4; sbox(a - 3, y, b - 1.9, a + 3.4, y + 0.35, b + 2.3, 0xf1ead9); flat('pool', a - 2.6, b - 1.5, a + 3, b + 1.9, y + 0.37, 4); lights.push([a, b, 1, '#40e0ff', 0]); for (let i = 0; i < 4; i++) { sbox(a - 2.8 + i * 1.6, y, b + 2.7, a - 2.1 + i * 1.6, y + 0.3, b + 4.1, 0xf6f2ea); sbox(a - 2.8 + i * 1.6, y + 0.3, b + 2.7, a - 2.1 + i * 1.6, y + 0.36, b + 4.1, rng.pick([0xff8aa8, 0x6cd6cf, 0xffd36b])); }
  }
}
const lampsRed = [];
const AWN = [0x2c4038, 0x5e2a28, 0x2b3a4a, 0x3a3936, 0x8c7d62, 0x6b4c36, 0x39505a], dress = makeRng(88);
/** cloth on a frame over one shop window, or a steel canopy, or nothing. `p` is the wall, a to b the width */
function awning(s, p, a, b, h) {
  const k = dress(); if (k < 0.22) return; const at = (u, y, o) => (s ? [p + o, y, a + b - u] : [u, y, p + o]), N = (y, o) => (s ? [o, y, 0] : [0, y, o]), D = 1.35;
  if (k < 0.36) { const c = 0x3f4244, y = h - 0.62; s ? sbox(p, y, a, p + 1.5, y + 0.12, b, c, 'solid', true) : sbox(a, y, p, b, y + 0.12, p + 1.5, c, 'solid', true); for (const u of [a + 0.3, b - 0.3]) for (let i = 0; i < 6; i++) { const t = i / 6, e = (i + 1) / 6, [x0, y0, z0] = at(s ? a + b - u : u, h + 0.5 - (h + 0.4 - y) * t, 1.3 * t), [x1, , z1] = at(s ? a + b - u : u, 0, 1.3 * e); sbox(Math.min(x0, x1) - 0.02, y0 - 0.12, Math.min(z0, z1) - 0.02, Math.max(x0, x1) + 0.02, y0, Math.max(z0, z1) + 0.02, 0x2a2c2d); } return; }
  const B1 = B('awning'), c = sh(col(dress.pick(AWN)), 1), c2 = dress.chance(0.16) ? col(0x9c937f) : c, seams = Math.max(3, Math.round((b - a) / 0.72)), S = 5, prof = (t) => [h - 0.95 * t + 0.09 * Math.sin(t * Math.PI), D * t], U0 = Math.floor(dress() * 8) / 8;
  for (let i = 0; i < seams; i++) { const u0 = a + (b - a) * i / seams, u1 = a + (b - a) * (i + 1) / seams, q = i % 2 ? c2 : c, t0 = U0 + i / 8, t1 = t0 + 1 / 8; for (let j = 0; j < S; j++) { const [y0, o0] = prof((j + 1) / S), [y1, o1] = prof(j / S), l = Math.hypot(o0 - o1, y1 - y0), n = N((o0 - o1) / l, (y1 - y0) / l); B1.quad(at(u0, y0, o0), at(u1, y0, o0), at(u1, y1, o1), at(u0, y1, o1), n, [t0, 0.2 + 0.8 * (1 - (j + 1) / S), t1, 0.2 + 0.8 * (1 - (j + 1) / S), t1, 0.2 + 0.8 * (1 - j / S), t0, 0.2 + 0.8 * (1 - j / S)], q); }
    const [y] = prof(1); B1.quad(at(u0, y - 0.24, D + 0.01), at(u1, y - 0.24, D + 0.01), at(u1, y, D + 0.01), at(u0, y, D + 0.01), N(0, 1), [t0, 0, t1, 0, t1, 0.18, t0, 0.18], sh(q, 0.9)); }
  const [yb] = prof(1); for (const [u, d] of [[a, -1], [b, 1]]) { const m = s ? [0, 0, -d] : [d, 0, 0], q = [at(u, yb, 0), at(u, yb, D), at(u, prof(0.5)[0], D / 2), at(u, h, 0)]; if (d < 0 ? !s : !!s) q.reverse(); B1.quad(...(d < 0 === !s ? [q[1], q[0], q[3], q[2]] : q), m, [U0, 0.2, U0 + 0.1, 0.2, U0 + 0.1, 1, U0, 1], sh(c, 0.8)); }
}
let signN = 0;
/** the shops you can rob: [sign, x, z of the door] */
const DOORS = [[16, cellC(2) + 6, cellC(5) + 20.8], [17, cellC(2) + 4, cellC(1) + 20.8], [18, cellC(4) - 6, cellC(2) + 20.8], [19, cellC(3) + 6, cellC(4) + 20.8]];
function shopfront(x0, z0, x1, z1, y0, y1, streets, named, back) {
  for (let s = 0; s < 4; s++) { const len = s % 2 ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(len / 4.4)), u = rng.int(0, 7) / 4, v = rng.int(0, 3) / 4; if (!streets[s]) { wall(back, s, x0, z0, x1, z1, y0, y1, [0, 0, n / 4, 0, n / 4, 0.25, 0, 0.25], [0.55, 0.53, 0.5], [0.8, 0.78, 0.75]); continue; } wall('shop', s, x0, z0, x1, z1, y0, y1, [u, v, u + n / 4, v, u + n / 4, v + 0.25, u, v + 0.25], [0.75, 0.75, 0.75], [1, 1, 1]);
    if (s > 1) { continue; }
    lights.push(s ? [x1 + 2.5, (z0 + z1) / 2, 9, '#ffc27a', 0.5] : [(x0 + x1) / 2, z1 + 2.5, 9, '#ffc27a', 0.5]);
    rng.pick(AWN); const few = !rng.chance(0.75); for (let i = 0; i < n; i++) { const w = len / n, a = (s ? z0 : x0) + i * w; if (!few || i % 3 === 1) awning(s, s ? x1 : z1, a + 0.14, a + w - 0.14, y1 - 0.5); }
    const own = s === 0 ? DOORS.find(([, x, z]) => x > x0 - 1 && x < x1 + 1 && Math.abs(z - z1) < 4) : null, id = named ?? (signN++ % 12), w = Math.min(6.4, len * 0.62); s === 0 ? sign(own ? own[0] : id, 0, own ? clamp(own[1], x0 + w / 2 + 0.2, x1 - w / 2 - 0.2) : (x0 + x1) / 2, y1 - 0.25, z1, w, w / 4.4) : sign(id, 1, x1, y1 - 0.25, (z0 + z1) / 2, w, w / 4.4);
    if (named == null && rng.chance(0.5)) { const id2 = signN++ % 12; s === 0 ? sign(id2, 0, x1 - 0.8, y1 + 1.4, z1, 5.6, 1.4, true) : sign(id2, 1, x1, y1 + 1.4, z0 + 0.8, 5.6, 1.4, true); }
  }
}
function fireEscape(side, x0, z0, x1, z1, y0, floors) {
  const c = 0x2f2c2c, L = 4.2, len = side ? z1 - z0 : x1 - x0; if (len < 8) return; const m = side ? (z0 + z1) / 2 : (x0 + x1) / 2;
  const bx = (a, y, o, b, y2, o2) => (side ? sbox(x1 + o, y, a, x1 + o2, y2, b, c, 'solid', true) : sbox(a, y, z1 + o, b, y2, z1 + o2, c, 'solid', true));
  for (let f = 1; f < floors; f++) { const y = y0 + f * FH - 0.35; bx(m - L / 2, y, 0, m + L / 2, y + 0.07, 1.15); bx(m - L / 2, y + 0.92, 1.1, m + L / 2, y + 0.98, 1.15); bx(m - L / 2, y + 0.5, 1.11, m + L / 2, y + 0.54, 1.14); for (let k = 0; k <= 6; k++) bx(m - L / 2 + k * L / 6 - 0.025, y, 1.1, m - L / 2 + k * L / 6 + 0.025, y + 0.95, 1.15); if (f < floors - 1) for (let k = 0; k < 9; k++) { const t = f % 2 ? k : 8 - k; bx(m - 1.4 + t * 0.32, y + 0.2 + k * 0.36, 0.45, m - 1.1 + t * 0.32, y + 0.26 + k * 0.36, 1.05); } }
}
function balconies(side, x0, z0, x1, z1, y0, floors, c) {
  const len = side ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(len / WINW.deco)), w = len / n;
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { if ((i + f) % 2 && n > 1) continue; const a = (side ? z0 : x0) + i * w + 0.4, b = a + w - 0.8, y = y0 + f * FH; const q = (p, y1, o, r, y2, o2, k) => (side ? sbox(x1 + o, y1, p, x1 + o2, y2, r, k, 'solid', true) : sbox(p, y1, z1 + o, r, y2, z1 + o2, k, 'solid', true)); q(a, y, 0, b, y + 0.14, 1.2, c); q(a, y + 0.14, 1.1, b, y + 0.95, 1.2, 0xfaf5ec); q(a, y + 0.14, 0, a + 0.1, y + 0.95, 1.1, 0xfaf5ec); q(b - 0.1, y + 0.14, 0, b, y + 0.95, 1.1, 0xfaf5ec); }
}
const TINT = { brick: [0xa8604a, 0x8f5140, 0xb07a58, 0xb8a07e, 0x7f5146, 0x9a6150, 0xbfae94], stone: [0xe6e0d4, 0xd8ccb8, 0xcac2b4, 0xd9c4ac], deco: [0xe0bcae, 0xb4cabc, 0xe2cda6, 0xb6c6cc, 0xe0d8bc, 0xd6ab90, 0xdcd6cc, 0xece8de], office: [0xdedbd4, 0xc8bcab, 0xb0b6b8, 0xbcae9a], glass: [0xc4d0d6, 0xd2c6ae, 0xaab8c2], metal: [0x95a3a6, 0xad8f72, 0xc2beb2, 0x7e8d80, 0x9c6456] };
const TRIM = { brick: 0xc4bba9, stone: 0xd2c9b8, deco: 0xe6e0d2, office: 0xcfcbc2, glass: 0x8f979c, metal: 0x7d8182 };

export function building(x0, z0, x1, z1, o) {
  const { kind, floors, streets = [1, 1, 1, 1] } = o, tint = col(o.color ?? rng.pick(TINT[kind])), trim = o.trim ?? TRIM[kind], y0 = 0.16;
  solidBox(x0, 0, z0, x1, 60, z1, 60); let y = y0;
  const H0 = 4.4; if (o.shop) { shopfront(x0, z0, x1, z1, y, y + H0, streets, o.name, kind === 'glass' ? 'office' : kind); y += H0; ring(x0, z0, x1, z1, y - 0.1, y + 0.28, 0.16, 0.1, trim); } else { sbox(x0 - 0.12, y, z0 - 0.12, x1 + 0.12, y + 0.9, z1 + 0.12, sh(col(trim), 0.62)); }
  const f = o.shop ? floors - 1 : floors; let X0 = x0, Z0 = z0, X1 = x1, Z1 = z1, left = f;
  const base = kind === 'glass' || kind === 'office' ? Math.max(2, Math.round(f * 0.55)) : f, wallY = y;
  y = facadeBox(kind, X0, Z0, X1, Z1, y, base, tint); left -= base;
  if (kind === 'brick') { if (streets[1] && rng.chance(0.6)) fireEscape(1, X0, Z0, X1, Z1, wallY, base); else if (streets[0]) fireEscape(0, X0, Z0, X1, Z1, wallY, base); }
  if (kind === 'deco') { balconies(0, X0, Z0, X1, Z1, wallY, base, trim); balconies(1, X0, Z0, X1, Z1, wallY, base, trim); for (let k = 1; k < base; k++) ring(X0, Z0, X1, Z1, wallY + k * FH - 0.12, wallY + k * FH + 0.06, 0.12, 0.05, trim); }
  if (kind === 'office' || kind === 'stone') for (const [a, b] of [[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0]]) sbox(a - 0.3, wallY, b - 0.3, a + 0.3, y, b + 0.3, sh(col(trim), 0.95));
  const cap = (a, b, c, d, yy) => { ring(a, b, c, d, yy - 0.35, yy + 0.12, kind === 'brick' || kind === 'stone' ? 0.42 : 0.18, 0.1, trim); ring(a, b, c, d, yy + 0.12, yy + 0.95, 0.02, 0.28, sh(col(trim), 0.86)); flat('roof', a, b, c, d, yy + 0.05, 9, sh(col(o.roof ?? rng.pick([0xcfc8bd, 0x9b9590, 0xb9aa98, 0x8d9096])), 1)); };
  cap(X0, Z0, X1, Z1, y);
  if (left > 0) { const s = Math.min(X1 - X0, Z1 - Z0) * 0.14, py = y; X0 += s; Z0 += s; X1 -= s; Z1 -= s; y = facadeBox(kind, X0, Z0, X1, Z1, y + 0.05, left, tint); if (kind === 'office') for (const [a, b] of [[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0]]) sbox(a - 0.25, py, b - 0.25, a + 0.25, y, b + 0.25, sh(col(trim), 0.95)); cap(X0, Z0, X1, Z1, y); }
  if (kind === 'metal') { const b = B('ribs'), my = y + 2.2, mz = (Z0 + Z1) / 2, c = sh(tint, 0.9); b.quad([X0 - 0.4, y + 0.6, Z1 + 0.5], [X1 + 0.4, y + 0.6, Z1 + 0.5], [X1 + 0.4, my + 0.6, mz], [X0 - 0.4, my + 0.6, mz], [0, 0.95, 0.3], [0, 0, (X1 - X0) / 8, 0, (X1 - X0) / 8, 1, 0, 1], c); b.quad([X1 + 0.4, y + 0.6, Z0 - 0.5], [X0 - 0.4, y + 0.6, Z0 - 0.5], [X0 - 0.4, my + 0.6, mz], [X1 + 0.4, my + 0.6, mz], [0, 0.95, -0.3], [0, 0, (X1 - X0) / 8, 0, (X1 - X0) / 8, 1, 0, 1], c); for (const [xx, n] of [[X1 + 0.1, 1], [X0 - 0.1, -1]]) b.quad([xx, y + 0.6, n > 0 ? Z1 : Z0], [xx, y + 0.6, n > 0 ? Z0 : Z1], [xx, my + 0.55, mz], [xx, my + 0.55, mz], [n, 0, 0], U4, c); for (let i = 0; i < 3; i++) cyl(X0 + (X1 - X0) * (i + 0.5) / 3, my + 0.5, mz, 0.5, 0.5, 0.8, 10, 0x8c9192); }
  else roofStuff(X0 + 0.3, Z0 + 0.3, X1 - 0.3, Z1 - 0.3, y + 0.05, kind);
  if (o.board != null && kind !== 'metal') billboard(o.boardSide ? X1 - 1.4 : (X0 + X1) / 2, y, o.boardSide ? (Z0 + Z1) / 2 : Z1 - 1.4, o.boardSide || 0, o.board);
  return y;
}

/* ---------- props ---------- */
export const PROPS = {}; // name -> {list, r, mass, geo...}
const PDEF = { lamp: { r: 0.22, m: 1.2, tall: 1 }, hydrant: { r: 0.3, m: 1 }, bin: { r: 0.36, m: 0.3 }, bench: { r: 0.6, m: 0.5 }, mail: { r: 0.4, m: 0.7 }, meter: { r: 0.15, m: 0.25 }, news: { r: 0.35, m: 0.4 }, cone: { r: 0.25, m: 0.08 }, cafe: { r: 0.8, m: 0.4 }, planter: { r: 0.55, m: 1.1 }, barrel: { r: 0.36, m: 0.5 }, crate: { r: 0.55, m: 0.5 }, dumpster: { r: 1, m: 2.5 }, signal: { r: 0.2, m: 1.3, tall: 1 }, brolly: { r: 0.2, m: 0.15 }, stand: { r: 1.0, m: 0.9 }, cabinet: { r: 0.5, m: 1.6 }, bags: { r: 0.6, m: 0.2 }, boxes: { r: 0.6, m: 0.12 }, pallet: { r: 0.6, m: 0.3 }, board: { r: 0.32, m: 0.15 }, rack: { r: 0.6, m: 0.6 }, bollard: { r: 0.12, m: 1.4 } };
for (const k in PDEF) PROPS[k] = { ...PDEF[k], name: k, list: [] };
const prop = (name, x, z, a = 0, y = 0.16) => PROPS[name].list.push({ x, z, a, y, name });
/** things nobody can bump into, on roofs mostly */
const DECOR = { aircon: [], duct: [], drum: [], rope: [] }, decor = (name, x, z, a, y) => DECOR[name].push({ x, z, a, y });
export const trees = { round: [], palm: [], cypress: [] };
const tree = (k, x, z, s = 1, y = 0.16) => { trees[k].push({ x, z, s: s * rng.range(0.85, 1.15), a: rng() * TAU, y }); colliders.push({ x0: x - 0.22, x1: x + 0.22, z0: z - 0.22, z1: z + 0.22, y: 0, h: 5, tree: { k, i: trees[k].length - 1 } }); };

/* ---------- layout ---------- */
export const spots = {}; // named world positions used by the game
export const ramps = [];
export const spotLights = [];
const ALL = [1, 1, 1, 1];
function slab(cx, cz, inner, innerTile, innerC) {
  const h = 0.16, R = 3.4, seg = 5, pts = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= seg; i++) { const a = (a0 + i / seg) * Math.PI / 2; pts.push([cx + sx * (HB - R) + Math.cos(a) * R, cz + sz * (HB - R) + Math.sin(a) * R]); }
  const b = B('pave'), s = B('solid'), W = col(0xffffff), K = col(0xb9b4ab), n = pts.length, T = 6;
  for (let i = 0; i < n; i++) { const [x, z] = pts[i], [u, w] = pts[(i + 1) % n], nx = (x + u) / 2 - cx, nz = (z + w) / 2 - cz, k = (px, pz, t) => [cx + (px - cx) * t, cz + (pz - cz) * t], t = 1 - 0.32 / HB, [xi, zi] = k(x, z, t), [ui, wi] = k(u, w, t);
    b.quad([cx, h, cz], [ui, h, wi], [xi, h, zi], [cx, h, cz], [0, 1, 0], [cx / T, -cz / T, ui / T, -wi / T, xi / T, -zi / T, cx / T, -cz / T], W);
    s.quad([ui, h, wi], [u, h, w], [x, h, z], [xi, h, zi], [0, 1, 0], U4, K); const l = Math.hypot(nx, nz); s.quad([u, 0, w], [x, 0, z], [x, h, z], [u, h, w], [nx / l, 0, nz / l], U4, sh(K, 0.6), K); }
  if (inner) flat(inner, cx - 19, cz - 19, cx + 19, cz + 19, h + 0.01, innerTile, innerC);
}
function streetFurniture(cx, cz, kind) {
  const r = 22.1;
  for (let s = 0; s < 4; s++) { const treeKind = kind === 'B' || (s % 2 ? 'MDWA' : 'ODPG').includes(kind) ? 'palm' : 'round', at = (t, d) => (s === 0 ? [cx + t, cz + d] : s === 1 ? [cx + d, cz - t] : s === 2 ? [cx - t, cz - d] : [cx - d, cz + t]), face = s * Math.PI / 2;
    for (const t of [-13, 9]) { const [x, z] = at(t, r); prop('lamp', x, z, face); const [lx, lz] = at(t, r + 2.2); lights.push([lx, lz, 12.5, kind === 'B' ? '#ffb898' : '#ffb870', 1.25]); }
    if (kind !== 'I' && kind !== 'J' && kind !== 'C') for (const t of [-18, -8, -2, 3, 14]) if (rng.chance(0.68)) { const [x, z] = at(t, r - 0.2); if (s === 0 && kind === 'B' && cz === 0 && Math.abs(t) < 9) { rng(); rng(); } else tree(treeKind, x, z, treeKind === 'palm' ? 1 : 0.85); }
    const bits = [['hydrant', 0.45], ['bin', 0.75], ['mail', 0.35], ['news', 0.45], ['meter', 0.9], ['meter', 0.9], ['bench', kind === 'B' || kind === 'K' ? 0.9 : 0.35], ['planter', kind === 'D' || kind === 'P' ? 0.8 : 0.2]];
    bits.forEach(([n, p], i) => { if (rng.chance(p)) { const [x, z] = at(-15.6 + i * 3.7 + rng() * 1.2, r); prop(n, x, z, face); } });
    const [sx, sz] = at(20.4, 22.2); prop('signal', sx, sz, face); }
}
const lots = {
  O(cx, cz) { for (const j of [0, 1]) { let x = cx - 19; const z0 = j ? cz + 1.6 : cz - 19, z1 = j ? cz + 19 : cz - 1.6; const w = rng.pick([[12, 13, 13], [18.5, 19.5], [13, 12, 13], [11, 15, 12]]); w.forEach((ww, i) => { const k = rng.pick(['brick', 'brick', 'brick', 'stone']); building(x, z0 + (rng.chance(0.3) ? 1 : 0), x + ww - 0.05, z1, { kind: k, floors: rng.int(3, 5), shop: rng.chance(0.62), streets: [j, i === w.length - 1, !j, i === 0], board: rng.chance(0.16) ? rng.int(0, 3) : null, boardSide: rng.int(0, 1) }); x += ww; }); } prop('dumpster', cx - 6, cz, 0); prop('dumpster', cx + 9, cz, 0); prop('crate', cx, cz + 0.4, 0.4); },
  M(cx, cz) { for (const i of [0, 1]) for (const j of [0, 1]) { const x0 = i ? cx + 1.5 : cx - 19, x1 = i ? cx + 19 : cx - 1.5, z0 = j ? cz + 1.5 : cz - 19, z1 = j ? cz + 19 : cz - 1.5; building(x0, z0, x1, z1, { kind: rng.pick(['office', 'stone', 'brick', 'deco', 'office']), floors: rng.int(3, 6) - (i && j ? 1 : 0), shop: true, streets: [j, i, !j, !i], board: rng.chance(0.4) ? rng.int(0, 3) : null, boardSide: rng.int(0, 1) }); } prop('dumpster', cx, cz + 6, Math.PI / 2); prop('dumpster', cx - 8, cz, 0); },
  D(cx, cz) { const t = rng.int(0, 2), k = () => rng.pick(['glass', 'glass', 'office', 'stone']); if (t === 0) building(cx - 17, cz - 17, cx + 17, cz + 17, { kind: 'glass', floors: rng.int(7, 9), shop: true }); else if (t === 1) { building(cx - 19, cz - 19, cx - 2, cz + 19, { kind: k(), floors: rng.int(6, 9), shop: true, streets: [1, 0, 1, 1] }); building(cx + 2, cz - 19, cx + 19, cz + 2, { kind: k(), floors: rng.int(5, 7), shop: true, streets: [0, 1, 1, 0] }); building(cx + 2, cz + 6, cx + 19, cz + 19, { kind: k(), floors: rng.int(4, 6), shop: true, streets: [1, 1, 0, 0], board: rng.int(0, 3) }); } else { building(cx - 19, cz - 19, cx + 19, cz - 3, { kind: k(), floors: rng.int(6, 9), shop: true, streets: [0, 1, 1, 1] }); building(cx - 19, cz + 2, cx - 2, cz + 19, { kind: k(), floors: rng.int(5, 8), shop: true, streets: [1, 0, 0, 1] }); building(cx + 3, cz + 4, cx + 19, cz + 19, { kind: k(), floors: rng.int(4, 6), shop: true, streets: [1, 1, 0, 0], board: rng.int(0, 3), boardSide: 1 }); } },
  B(cx, cz) { for (const j of [0, 1]) for (const i of [0, 1]) { const x0 = i ? cx + 1 : cx - 19, x1 = i ? cx + 17 : cx - 2.5, z0 = j ? cz + 2.5 : cz - 19, z1 = j ? cz + 19 : cz - 1.5; building(x0, z0, x1, z1, { kind: 'deco', floors: rng.int(3, 5) + (i ? 0 : 1), shop: true, streets: [j, i, !j, !i], board: rng.chance(0.2) ? rng.int(0, 3) : null }); } for (const t of [-13, -4, 5, 13]) prop('cafe', cx + 19.3, cz + t, rng()); tree('palm', cx - 0.6, cz + 0.4, 1.15); },
  I(cx, cz) { building(cx - 19, cz - 19, cx + 6, cz - 3, { kind: 'metal', floors: 2 }); building(cx - 19, cz + 4, cx + 2, cz + 19, { kind: 'metal', floors: 2 }); if (rng.chance(0.6)) building(cx + 10, cz - 19, cx + 19, cz - 6, { kind: 'brick', floors: 2 }); else stack(cx + 14, cz - 12); stack(cx + 12, cz + 10); for (let i = 0; i < 4; i++) prop(rng.pick(['barrel', 'crate', 'crate']), cx + 5 + rng() * 4, cz - 1 + rng() * 12, rng() * 3); },
  J(cx, cz) { for (const [x, z] of [[-13, -13], [0, -13], [13, -13], [-13, 0], [13, 0], [-13, 13], [13, 13]]) stack(cx + x, cz + z); for (const [x, z] of [[-3, -2], [4, 3], [-5, 8], [6, -5], [0, 10]]) prop(rng.chance(0.5) ? 'barrel' : 'crate', cx + x, cz + z, rng() * 3); spots.yard = [cx, cz + 2]; },
  K(cx, cz) { const west = cx < -150; // lawn, winding path, pond, trees
    const path = (x0, z0, x1, z1) => flat('sand', cx + x0, cz + z0, cx + x1, cz + z1, 0.19, 6, 0xd9c8a8); path(-19, -1.6, 19, 1.6); path(-1.6, -19, 1.6, 19);
    if (west) { const b = B('pool'), s = B('solid'); for (let i = 0; i < 24; i++) { const f = (a, k) => [cx + 9 + Math.cos(a) * 7.5 * k, cz - 10 + Math.sin(a) * 6 * k * (1 + 0.15 * Math.sin(a * 3))], a = i / 24 * TAU, q = (i + 1) / 24 * TAU, [x0, z0] = f(a, 1), [x1, z1] = f(q, 1), [x2, z2] = f(a, 1.09), [x3, z3] = f(q, 1.09); b.quad([cx + 9, 0.2, cz - 10], [x1, 0.2, z1], [x0, 0.2, z0], [cx + 9, 0.2, cz - 10], [0, 1, 0], [0, 0, x1 / 4, z1 / 4, x0 / 4, z0 / 4, 0, 0], col(0x7fff40)); s.quad([x1, 0.24, z1], [x3, 0.17, z3], [x2, 0.17, z2], [x0, 0.24, z0], [0, 1, 0], U4, col(0xa39c90)); } for (let z = -5; z <= 5; z += 2) { const w = 7.3 * Math.sqrt(1 - (z / 6.6) ** 2); solidBox(cx + 9 - w, 0, cz - 10 + z - 1, cx + 9 + w, 0.6, cz - 10 + z + 1); } }
    else { const x = cx + 9, z = cz - 9, wood = 0xcdc4b2; turn(x, 0.16, z, [[4.1, 0, 0.7], [4.1, 0.2, 0.8], [3.75, 0.2, 0.95], [3.75, 0.4, 0.85], [0, 0.4, 0.9]], 8, 0x9d958a); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; turn(x + Math.cos(a) * 3.2, 0.5, z + Math.sin(a) * 3.2, [[0.17, 0, 0.8], [0.17, 0.3], [0.1, 0.34], [0.09, 2.3], [0.16, 2.4], [0.16, 2.62, 0.9]], 14, wood); } for (const [y, h] of [[1.32, 0.08], [0.72, 0.06], [2.92, 0.22]]) turn(x, y, z, [[3.44, 0, 0.7], [3.52, 0, 0.8], [3.52, h], [3.4, h], [3.4, 0, 0.7]], 8, wood);
      turn(x, 3.1, z, [[4.3, 0, 0.6], [4.34, 0.1, 1.5], [4.2, 0.16, 1.1], [3.1, 0.62, 0.95], [1.9, 1.3, 0.85], [1.25, 1.75, 0.8], [1.2, 1.8, 1.6], [1.05, 1.8, 0.7], [1.05, 2.2, 0.9], [1.34, 2.22, 1.5], [1.2, 2.3, 1], [0.5, 2.75, 0.85], [0.1, 3.2, 0.8], [0, 3.2, 0.8]], 8, 0x51473f); turn(x, 6.25, z, [[0.08, 0], [0.16, 0.12], [0.05, 0.26], [0.03, 0.6], [0, 0.62]], 10, 0x6d5a34); lights.push([cx + 9, cz - 9, 8, '#ffd9a0', 0.9]); solidBox(cx + 6, 0, cz - 12, cx + 12, 4, cz - 6); }
    for (let i = 0; i < 22; i++) { const x = rng.range(-18, 18), z = rng.range(-18, 18); if (Math.abs(x) < 3 || Math.abs(z) < 3 || (x > 0 && z < -1)) continue; tree(rng.chance(0.8) ? 'round' : 'cypress', cx + x, cz + z, rng.range(1.05, 1.5)); }
    for (const [x, z, a] of [[-6, 2.6, 0], [6, -2.6, Math.PI], [2.6, 9, Math.PI / 2], [-2.6, -9, -Math.PI / 2]]) prop('bench', cx + x, cz + z, a); for (const [x, z] of [[-10, 2.4], [2.4, -12], [10, 2.4], [-2.4, 12]]) { prop('lamp', cx + x, cz + z, rng() * 6, 0.16); lights.push([cx + x, cz + z, 8, '#ffcf90', 0.8]); } prop('stand', cx - 4, cz - 4, 0.8); },
  P(cx, cz) { // fountain plaza
    turn(cx, 0.16, cz, [[8.5, 0, 0.8], [8.5, 0.1, 0.95], [8.42, 0.14], [7.5, 0.14]], 56, 0xa89f90); fountain(cx, cz, 7.3, 2.1); solidBox(cx - 7.4, 0, cz - 7.4, cx + 7.4, 2, cz + 7.4); lights.push([cx, cz, 15, '#7fd8ff', 0.8]); spots.fountain = [cx, cz];
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; tree('cypress', cx + Math.cos(a) * 16, cz + Math.sin(a) * 16, 0.8); prop('bench', cx + Math.cos(a + 0.26) * 12, cz + Math.sin(a + 0.26) * 12, -a - 0.26 + Math.PI / 2 + Math.PI); } for (const [x, z] of [[-17, 17], [17, 17], [17, -17]]) { prop('stand', cx + x * 0.8, cz + z * 0.95, 0); prop('cafe', cx + x, cz + z * 0.75); } },
};
// drive-in lots: building at the back, open forecourt towards the camera
function forecourt(cx, cz, id, name, kind, color, floors, pump) {
  flat('lot', cx - 19, cz - 1, cx + 19, cz + 21, 0.18, 10, 0x9a969a); building(cx - 19, cz - 19, cx + 9, cz - 3, { kind, floors, color, shop: true, name, streets: ALL }); building(cx + 11, cz - 19, cx + 19, cz - 4, { kind: 'brick', floors: 3, shop: false });
  for (let i = 0; i < 3; i++) flat('solid', cx - 9 + i * 7 - 0.06, cz + 1, cx - 9 + i * 7 + 0.06, cz + 6, 0.2, 1, 0xe8e2d4); flat('solid', cx - 5, cz + 21, cx + 5, cz + 22.9, 0.175, 1, 0x8f8b88);
  lights.push([cx, cz + 6, 16, '#ffe2b0', 0.8]); prop('barrel', cx - 17, cz, 0); prop('barrel', cx - 16, cz + 0.7, 0); prop('cone', cx + 7, cz + 16); prop('cone', cx - 7, cz + 16); tree(kind === 'deco' ? 'palm' : 'round', cx + 16, cz + 14); if (pump) { for (const x of [11, 15]) { sbox(cx + x - 0.4, 0.18, cz + 5, cx + x + 0.4, 1.9, cz + 5.7, 0xd8503c); solidBox(cx + x - 0.4, 0, cz + 5, cx + x + 0.4, 2, cz + 5.7); } sbox(cx + 8, 4.2, cz + 2.4, cx + 18.4, 4.6, cz + 8.4, 0xf2ebdd, 'solid', true); for (const x of [8.6, 17.8]) sbox(cx + x - 0.12, 0.18, cz + 5.2, cx + x + 0.12, 4.2, cz + 5.5, 0xbdb8ae); }
  spots[id] = [cx - 5, cz + 6];
}
lots.G = (cx, cz) => forecourt(cx, cz, 'garage', 12, 'brick', 0x9a5644, 3);
let sprayN = 0; lots.W = (cx, cz) => forecourt(cx, cz, 'spray' + ++sprayN, 14, 'deco', 0xb4cabc, 2, true);
lots.A = (cx, cz) => forecourt(cx, cz, 'ammo', 13, 'brick', 0x8f8d86, 3);
lots.C = (cx, cz) => forecourt(cx, cz, 'chop', 15, 'metal', 0xad8f72, 2);

const CONT = [0xc4472f, 0x2f6f9c, 0xd99a2b, 0x3f7d5a, 0x8b8f92, 0xe0d8c8, 0x7a3550];
function stack(x, z) { const n = rng.int(1, 3); for (const dz of [-1.45, 1.45]) { const h = rng.int(1, n); for (let i = 0; i < h; i++) { const y = 0.16 + i * 2.7, o = rng.range(-0.3, 0.3), c = rng.pick(CONT); const b = B('ribs'), X0 = x - 5 + o, X1 = x + 5 + o, Z0 = z + dz - 1.3, Z1 = z + dz + 1.3; for (let s = 0; s < 4; s++) wall('ribs', s, X0, Z0, X1, Z1, y, y + 2.6, s % 2 ? [0, 0, 0.2, 0, 0.2, 1, 0, 1] : [0, 0, 0.7, 0, 0.7, 1, 0, 1], col(c)); b.quad([X0, y + 2.6, Z1], [X1, y + 2.6, Z1], [X1, y + 2.6, Z0], [X0, y + 2.6, Z0], [0, 1, 0], [0, 0, 0.9, 0, 0.9, 0.2, 0, 0.2], sh(col(c), 0.9)); for (const k of [X0, X1]) sbox(k - 0.05, y, Z1 - 0.05, k + 0.05, y + 2.6, Z1 + 0.05, sh(col(c), 0.7)); } } solidBox(x - 5.2, 0, z - 2.8, x + 5.2, 8, z + 2.8); }

/** ground height, including kerbs, beach slope and stunt ramps */
export const ROOM = { cur: null }; // set while the player is indoors
export function groundY(x, z) {
  if (x > 600) return 0;
  for (const r of ramps) { const dx = x - r.x, dz = z - r.z, f = dx * r.dx + dz * r.dz, s = -dx * r.dz + dz * r.dx; if (f > -r.l / 2 && f < r.l / 2 && Math.abs(s) < r.w / 2) return r.y + (f / r.l + 0.5) * r.h; }
  if (x > PROM) { if (Math.abs(z) < 8.5 && x < 306) return 0.2; return 0.1 - (x - PROM) * 0.034; }
  if (Math.abs(x) > EDGE || Math.abs(z) > EDGE) return 0.16;
  const u = ((x - ORG) % P + P) % P, v = ((z - ORG) % P + P) % P; return u > 7 && u < 53 && v > 7 && v < 53 ? 0.16 : 0;
}
/** what is underfoot: road, pave, grass, sand, wood, or the floor of a room */
export function soil(x, z) { if (x > 600) return 'floor'; if (x > PROM) return Math.abs(z) < 8.5 ? 'wood' : 'sand'; if (x > EDGE) return 'wood'; return groundY(x, z) < 0.05 ? 'road' : kindAt(x, z) === 'K' ? 'grass' : 'pave'; }
export const inBounds = (x, z, r = 0) => (x > -PROM + 1.2 + r && z > -PROM + 1.2 + r && z < 245 - r && (x < 262 - r || (x < 305 - r && Math.abs(z) < 8 - r)));
/** clamp a position into the playable island */
export function clampWorld(p, r) {
  if (p.x > 600 && ROOM.cur) { const q = ROOM.cur; p.x = clamp(p.x, q.x0 + r, q.x1 - r); p.z = clamp(p.z, q.z0 + r, q.z1 - r); return false; }
  let hit = false; const lo = -PROM + 1.2 + r; if (p.x < lo) { p.x = lo; hit = true; } if (p.z < lo) { p.z = lo; hit = true; } if (p.z > 245 - r) { p.z = 245 - r; hit = true; }
  if (p.x > 262 - r) { if (Math.abs(p.z) < 8) { if (p.x > 305 - r) { p.x = 305 - r; hit = true; } if (Math.abs(p.z) > 8 - r) { p.z = Math.sign(p.z) * (8 - r); hit = true; } } else { p.x = 262 - r; hit = true; } }
  return hit;
}

/** The casino stands where four hotels would have been. Those are still drawn up and thrown away, so the dice for the rest of the city fall the same. */
function instead(old, build) { const c = chunk, L = [colliders, lights, lampsRed, ...Object.values(PROPS).map((p) => p.list), ...Object.values(trees)], n = L.map((l) => l.length); chunk = {}; old(); chunk = c; L.forEach((l, i) => { l.length = n[i]; }); build(); }
function casino(cx, cz) {
  const x0 = cx - 18, x1 = cx + 18, z0 = cz - 19, z1 = cz + 7, cream = 0xd8cbb2, gold = 0x9a7a44, wine = 0x3c1a20, y1 = 6.4; flat('pave', cx - 19, z1, cx + 19, cz + 21, 0.18, 4, 0xd6cabb); flat('carpet', cx - 1.7, z1, cx + 1.7, cz + 20.6, 0.2, 3.4, 0x5e1a20); for (const s of [-1, 1]) flat('solid', cx + s * 1.8 - 0.09, z1, cx + s * 1.8 + 0.09, cz + 20.6, 0.205, 1, gold);
  solidBox(x0, 0, z0, x1, 60, z1, 60); sbox(x0, 0.16, z0, x1, y1, z1, cream); ring(x0, z0, x1, z1, 0.16, 1.1, 0.1, 0.1, wine); ring(x0, z0, x1, z1, y1 - 0.5, y1 + 0.25, 0.3, 0.2, gold); ring(x0, z0, x1, z1, y1 + 0.25, y1 + 1, 0.05, 0.3, wine); flat('roof', x0, z0, x1, z1, y1 + 0.1, 9, 0xcfc8bd);
  for (let i = 0; i < 9; i++) { const x = x0 + 2 + i * 4; if (Math.abs(x - cx) > 3) { sbox(x - 1.3, 1.6, z1, x + 1.3, 5, z1 + 0.12, gold, 'solid', true); wall('shop', 0, x - 1.15, z0, x + 1.15, z1 + 0.14, 1.75, 4.85, [0.25 * (i % 7), 0.25, 0.25 * (i % 7) + 0.25, 0.25, 0.25 * (i % 7) + 0.25, 0.5, 0.25 * (i % 7), 0.5], [1, 0.9, 0.8], [1, 1, 1]); } } for (let i = 0; i < 6; i++) { const z = z0 + 2.5 + i * 4.2; sbox(x1, 1.6, z - 1.3, x1 + 0.12, 5, z + 1.3, gold, 'solid', true); wall('shop', 1, x0, z - 1.15, x1 + 0.14, z + 1.15, 1.75, 4.85, [0.25 * i, 0, 0.25 * i + 0.25, 0, 0.25 * i + 0.25, 0.25, 0.25 * i, 0.25], [1, 0.9, 0.8], [1, 1, 1]); }
  // the way in: two doors under a gold roof on four columns
  sbox(cx - 2.6, 0.16, z1, cx + 2.6, 5.4, z1 + 0.3, wine); for (const s of [-1, 1]) { sbox(cx + s * 1.15 - 1, 0.2, z1 + 0.3, cx + s * 1.15 + 1, 3.6, z1 + 0.36, 0xc9ad78); sbox(cx + s * 1.15 - 0.05, 0.2, z1 + 0.36, cx + s * 1.15 + 0.05, 3.6, z1 + 0.42, gold); sbox(cx + s * 0.3 - 0.04, 1.5, z1 + 0.36, cx + s * 0.3 + 0.04, 2.5, z1 + 0.5, gold); } sbox(cx - 4.4, 4.4, z1, cx + 4.4, 4.9, z1 + 4.6, gold, 'solid', true); sbox(cx - 4.1, 4.9, z1, cx + 4.1, 5.3, z1 + 4.3, wine); for (const s of [-1, 1]) { cyl(cx + s * 3.9, 0.16, z1 + 4.1, 0.3, 0.26, 4.3, 20, cream); solidBox(cx + s * 3.9 - 0.3, 0, z1 + 3.8, cx + s * 3.9 + 0.3, 5, z1 + 4.4); cyl(cx + s * 3.9, 0.16, z1 + 4.1, 0.42, 0.36, 0.4, 20, gold); } sign(20, 0, cx, 5.55, z1 + 4.2, 9.2, 2.3);
  // the hotel nobody sleeps in, set back so that the roof keeps its gator
  building(cx - 17, cz - 18, cx - 2, cz - 6, { kind: 'glass', floors: 7, color: 0xd8c6a2, streets: ALL }); for (const q of [colliders.pop()]) void q; sbox(cx - 17.3, 23, cz - 18.3, cx - 1.7, 23.6, cz - 5.7, gold, 'solid', true); sign(21, 0, cx - 9.5, 17, cz - 5.95, 11, 2.75); sign(21, 1, cx - 1.95, 17, cz - 12, 9, 2.25); cyl(cx + 9, y1 + 0.1, cz - 4, 3.4, 3, 1.1, 20, wine); cyl(cx + 9, y1 + 1.2, cz - 4, 3.05, 3.05, 0.2, 20, gold);
  // fountains either side of the carpet, and palms because this is where the palms go
  for (const s of [-1, 1]) { const x = cx + s * 9.4, z = cz + 14; fountain(x, z, 3, 1); solidBox(x - 2.5, 0, z - 2.5, x + 2.5, 1, z + 2.5); lights.push([x, z, 7, '#bfe4ee', 0.5]); tree('palm', x + s * 5.4, z - 4.4, 1.2); prop('planter', cx + s * 3.6, cz + 19.4, 0); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = cx + s * 2.5, z = z1 + 5.6 + i * 2.6; decor('rope', x, z, 0, 0.16); if (i < 2) for (let q = 0; q < 10; q++) { const b = B('solid'), c = col(0x4a1218), y = (t) => 1.08 - 0.34 * Math.sin(t / 10 * Math.PI), a = y(q), e = y(q + 1), z0 = z + q * 0.26, z2 = z0 + 0.26, R = 0.028, uv = [0, 0, 0, 0, 0, 0, 0, 0]; b.quad([x + R, a - R, z0], [x + R, e - R, z2], [x + R, e + R, z2], [x + R, a + R, z0], [1, 0, 0], uv, sh(c, 0.8)); b.quad([x - R, e - R, z2], [x - R, a - R, z0], [x - R, a + R, z0], [x - R, e + R, z2], [-1, 0, 0], uv, sh(c, 0.8)); b.quad([x - R, a + R, z0], [x + R, a + R, z0], [x + R, e + R, z2], [x - R, e + R, z2], [0, 1, 0], uv, c); } } lights.push([cx, z1 + 5, 13, '#ffd9a0', 0.8], [cx + 10, z1 + 3, 9, '#ffb27a', 0.55], [cx - 10, z1 + 3, 9, '#ffb27a', 0.55], [x1 + 3, cz - 4, 11, '#ffd9a0', 0.6]); spots.casino = [cx, z1 + 1.6]; spots.gator = [cx + 9, y1 + 1.4, cz - 4]; spots.casinoBack = [x0 - 1.6, cz - 9];
}
export const parking = []; // {x,z,a}
export function buildCity(scene, q) {
  TX.setAniso(q.aniso); TX.prepare();
  const S = TX.signAtlas(), PS = TX.posterAtlas(); TX_SIGN = S.cells; TX_POST = PS.cells;
  U.uNoise.value = TX.noiseTex(); U.uGrime.value = TX.surf('grime'); U.uGrime.value.anisotropy = 1;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const key = i + ',' + j; chunk = chunks[key] || (chunks[key] = {}); const k = MAP[j][i], cx = cellC(i), cz = cellC(j);
    slab(cx, cz, k === 'K' ? 'grass' : k === 'P' ? 'pave' : 'lot', k === 'K' ? 7 : k === 'P' ? 9 : 12, k === 'K' || k === 'P' ? 0xffffff : 0xa8a4a4); i === 6 && j === 3 ? instead(() => lots.B(cx, cz), () => casino(cx, cz)) : lots[k](cx, cz); streetFurniture(cx, cz, k);
    // kerb-side parking
    const open = 'GWAC'.includes(k); for (let s = 0; s < 4; s++) for (const t of [-13.5, -7, -0.5, 6, 12.5]) { if (open && s === 0) continue; if (!rng.chance(0.4)) continue; const d = 28.35 - 4.45, x = [cx + t, cx + 24.35, cx - t, cx - 24.35][s], z = [cz + 24.35, cz - t, cz - 24.35, cz + t][s]; parking.push({ x, z, a: [Math.PI / 2, 0, -Math.PI / 2, Math.PI][s], kind: k, d }); }
  }
  edge(); chunk = chunks['0,0'];
  spots.pier = [292, 0]; spots.beach = [244, 60]; spots.lou = [cellC(5) + 2, cellC(4) + 20.8]; spots.dice = [cellC(3) + 4, cellC(5) + 20.8]; spots.arcade = [cellC(3) - 6, cellC(1) + 20.8]; spots.laundry = [cellC(1) + 8, cellC(4) + 20.8]; spots.club = [cellC(5) - 6, cellC(2) + 20.8]; spots.cargo = [cellC(6) - 2, cellC(6) - 20.8]; spots.hq = [cellC(2) - 4, cellC(2) + 20.8]; ['deli', 'pawn', 'pharm', 'jewel'].forEach((id, i) => { spots[id] = DOORS[i].slice(1); }); clutter(); litter();

  spots.loft = [cellC(1) - 5, cellC(1) - 1.7]; spots.ammoDoor = [cellC(4) - 5, cellC(5) - 1.7]; spots.vin = [cellC(2) + 4, cellC(6) + 1.5];
  const M = materials(q, S, PS), group = new THREE.Group(); scene.add(group);
  // thin layers found everywhere are one mesh each; the rest are cut by block so that most of them are out of view
  const wide = ['pave', 'lot', 'roof', 'shop', 'sign', 'awning', 'litter', 'carpet'], flat = [...wide.filter((n) => n !== 'shop'), 'grass', 'pool', 'fall', 'sand', 'plank', 'poster'], walls = [];
  for (const n in M) for (const q of tiles(n, wide.includes(n) ? 1e5 : P)) { const m = new THREE.Mesh(q.geo(), M[n]); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m); if (n === 'litter') m.renderOrder = -1; if (n === 'solid' || n === 'awning') m.castShadow = true; else if (!flat.includes(n)) walls.push(q); }
  { const all = new Bucket(); for (const q of walls) for (let i = 0; i < q.p.length / 12; i++) all.take(q, i); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(all.p, 3)); g.setIndex(all.i); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.castShadow = true; m.matrixAutoUpdate = false; scene.userData.casters = [m]; scene.add(m); m.visible = false; } // every wall's shadow in one go
  chunks = {}; group.matrixAutoUpdate = false;
  // roads: one plane, one repeating cell, extra grain from the normal map
  const road = new THREE.PlaneGeometry(EDGE * 2, EDGE * 2); road.rotateX(-Math.PI / 2); { const u = road.attributes.uv, p = road.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) - ORG) / P, -(p.getZ(i) - ORG) / P); }
  const rm = new THREE.Mesh(road, M.road); rm.receiveShadow = true; group.add(rm);
  U.uCity.value = bakeLights();
  buildProps(scene, M); buildTrees(scene, q); const dyn = landmarks(scene, M);
  return { M, dyn };
}

/** everything of one material, regrouped into square tiles */
function tiles(name, size) {
  const out = new Map(); for (const k in chunks) { const b = chunks[k][name]; if (!b) continue; for (let q = 0; q < b.p.length / 12; q++) { const o = q * 12, x = (b.p[o] + b.p[o + 6]) / 2, z = (b.p[o + 2] + b.p[o + 8]) / 2, key = Math.floor((x - ORG) / size) * 99 + Math.floor((z - ORG) / size); let t = out.get(key); if (!t) out.set(key, t = new Bucket()); t.take(b, q); } } return out.values();
}

function edge() { // promenade, beach, docks, pier
  chunk = chunks.edge = {}; const W = 0xffffff;
  flat('pave', -PROM, -PROM, -EDGE, PROM, 0.16, 6, W); flat('pave', -EDGE, -PROM, EDGE, -EDGE, 0.16, 6, W); flat('plank', EDGE, -PROM, PROM, PROM, 0.17, 5, W); flat('lot', -PROM, EDGE, PROM, 246, 0.16, 12, 0xa8a4a4);
  for (const [a, b, c, d] of [[-EDGE - 0.3, -EDGE, -EDGE, EDGE], [-EDGE, -EDGE - 0.3, EDGE, -EDGE], [EDGE, -EDGE, EDGE + 0.3, EDGE], [-EDGE, EDGE, EDGE, EDGE + 0.3]]) sbox(a, 0, b, c, 0.19, d, 0xb9b4ab);
  // sea wall and balustrade
  sbox(-PROM - 0.8, -4, -PROM - 0.8, -PROM, 0.6, 246, 0xa79f94); sbox(-PROM, -4, -PROM - 0.8, PROM, 0.6, -PROM, 0xa79f94); sbox(-PROM - 0.8, -4, 246, PROM + 0.8, 0.45, 247, 0x8d8a86); sbox(PROM, -4, PROM + 0.0, PROM + 0.8, 0.5, 246, 0x8d8a86);
  for (let t = -PROM; t < PROM; t += 2.4) { sbox(-PROM - 0.55, 0.6, t, -PROM - 0.25, 1.15, t + 0.3, 0xe6dfd2); sbox(t, 0.6, -PROM - 0.55, t + 0.3, 1.15, -PROM - 0.25, 0xe6dfd2); } sbox(-PROM - 0.7, 1.15, -PROM - 0.7, -PROM - 0.1, 1.3, PROM, 0xf0eadf); sbox(-PROM - 0.7, 1.15, -PROM - 0.7, PROM, 1.3, -PROM - 0.1, 0xf0eadf);
  // sand
  { const b = B('sand'), n = 12; for (let i = 0; i < n; i++) { const x0 = PROM + i * 5, x1 = x0 + 5, y0 = 0.1 - (x0 - PROM) * 0.034, y1 = 0.1 - (x1 - PROM) * 0.034; for (let z = -230; z < 230; z += 20) b.quad([x0, y0, z + 20], [x1, y1, z + 20], [x1, y1, z], [x0, y0, z], [0.034, 1, 0], [x0 / 8, -(z + 20) / 8, x1 / 8, -(z + 20) / 8, x1 / 8, -z / 8, x0 / 8, -z / 8], col(W)); } }
  for (let z = -214; z <= 214; z += 11) { if (Math.abs(z) < 12) continue; tree('palm', EDGE + 4.5 + rng() * 1.5, z + rng() * 3, 1.2); if (rng.chance(0.5)) prop('bench', EDGE + 7.5, z + 5, Math.PI / 2, 0.17); lights.push([EDGE + 4, z, 9, '#ffb68c', 0.55]); }
  for (let i = 0; i < 70; i++) { const x = rng.range(231, 254), z = rng.range(-214, 214); if (Math.abs(z) < 14) continue; prop('brolly', x, z, rng() * TAU, 0.1 - (x - PROM) * 0.034); }
  for (const z of [-140, -50, 80, 165]) { const x = 250, y = -0.7; for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]]) sbox(x + a - 0.12, y, z + b - 0.12, x + a + 0.12, y + 3, z + b + 0.12, 0xe8e2d6); sbox(x - 1.8, y + 2.6, z - 1.8, x + 1.8, y + 2.8, z + 1.8, 0xf0e8d8); sbox(x - 1.3, y + 2.8, z - 1.3, x + 1.3, y + 4.6, z + 1.3, 0xe85d4c); sbox(x + 1.3, y + 3.5, z - 0.9, x + 1.33, y + 4.3, z + 0.9, 0x2a3a44); sbox(x - 1.7, y + 4.6, z - 1.7, x + 1.7, y + 4.8, z + 1.7, 0xfaf4e6); solidBox(x - 1.5, 0, z - 1.5, x + 1.5, 4, z + 1.5); }
  // pier
  flat('plank', PROM, -8.5, 306, 8.5, 0.2, 5, W); for (let x = 236; x < 306; x += 7) for (const z of [-8, 8]) cyl(x, -5, z, 0.35, 0.35, 5.1, 8, 0x4d3f33); for (const z of [-8.5, 8.5]) { sbox(PROM + 6, 1.0, z - 0.06, 306, 1.12, z + 0.06, 0xf4eee0); for (let x = 233; x < 306; x += 2.5) sbox(x, 0.2, z - 0.05, x + 0.1, 1.0, z + 0.05, 0xf4eee0); } sbox(305.8, 0.2, -8.5, 306, 1.12, 8.5, 0xf4eee0);
  for (const [x, z, c] of [[246, -5.6, 0xe86a5a], [256, 5.6, 0x55b6ad], [266, -5.6, 0xf0b84c]]) { sbox(x - 2, 0.2, z - 1.6, x + 2, 2.9, z + 1.6, c); sbox(x - 2.3, 2.9, z - 1.9, x + 2.3, 3.2, z + 1.9, 0xfaf3e4); solidBox(x - 2, 0, z - 1.6, x + 2, 3, z + 1.6); lights.push([x, 0, 10, '#ffcf7a', 0.9]); sign([3, 7, 4][(x - 246) / 10], 0, x, 2.0, z + (z < 0 ? 1.6 : 1.6), 3.4, 0.8); }
  lights.push([286, 0, 22, '#ff8ad0', 1]);
  // working dock: containers and bollards
  for (let x = -200; x < 210; x += 28) { if (Math.abs(x) < 24) continue; stack(x + rng.range(-3, 3), 235); } for (let x = -215; x < 220; x += 9) cyl(x, 0.16, 244.6, 0.3, 0.38, 0.6, 8, 0xd8a43c); for (let x = -200; x < 210; x += 40) lights.push([x, 226, 16, '#cfe4ff', 0.7]);
  // stunt ramps
  for (const [x, z, dx, dz] of [[-221.5, -40, 0, 1], [-221.5, 90, 0, -1], [40, -221.5, 1, 0], [-90, -221.5, -1, 0], [0, 226, 1, 0], [240, -100, 0, 1], [240, 130, 0, -1]]) ramp(x, z, dx, dz);
}
function ramp(x, z, dx, dz, w = 4.4, l = 7.5, h = 2.1) {
  const y = groundY(x, z), sx = -dz, sz = dx, at = (f, s, yy) => [x + dx * f + sx * s, yy, z + dz * f + sz * s], b = B('solid'), a = l / 2, k = w / 2; ramps.push({ x, z, dx, dz, w, l, h, y });
  for (let i = 0; i < 6; i++) { const f0 = -a + l * i / 6, f1 = f0 + l / 6, y0 = y + h * i / 6, y1 = y0 + h / 6; b.quad(at(f0, k, y0), at(f0, -k, y0), at(f1, -k, y1), at(f1, k, y1), [-dx * 0.27, 0.96, -dz * 0.27], U4, col(i % 2 ? 0xf2c53a : 0x2a2a2c)); }
  const side = col(0x7b5a38); for (const s of [1, -1]) { const q = [at(-a, s * k, y), at(a, s * k, y), at(a, s * k, y + h), at(-a, s * k, y)]; s > 0 ? b.quad(q[1], q[0], q[3], q[2], [sx, 0, sz], U4, side) : b.quad(q[0], q[1], q[2], q[3], [-sx, 0, -sz], U4, side); b.quad(...(s > 0 ? [q[0], q[1], q[2], q[3]] : [q[1], q[0], q[3], q[2]]), [sx * s, 0, sz * s], U4, side); } b.quad(at(a, -k, y), at(a, k, y), at(a, k, y + h), at(a, -k, y + h), [dx, 0, dz], U4, side); b.quad(at(a, k, y), at(a, -k, y), at(a, -k, y + h), at(a, k, y + h), [dx, 0, dz], U4, side);
}

function materials(q, S, PS) {
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), M = {};
  // behind the glass there is a room: the line of sight goes on until it meets a floor, a wall or the back of it
  const ROOM = (shop) => /* glsl */`
      vec3 room=vec3(0.); float hole=smoothstep(.72,.95,win); vec3 wc=h2>.86?vec3(.62,.82,1.):h2>.8?vec3(1.,.55,.75):vec3(1.,.7,.4);
      { vec3 gx=dFdx(vWPos), gy=dFdy(vWPos), gn=normalize(cross(gx,gy)), gt=normalize(vec3(gn.z,0.,-gn.x)+vec3(1e-5,0.,0.)), ray=normalize(vWPos-cameraPosition); vec2 ux=dFdx(vMapUv)*4., uy=dFdy(vMapUv)*4.;
        float sx=dot(gx,gt), sy=dot(gy,gt), kx=(ux.x*sx+uy.x*sy)/max(sx*sx+sy*sy,1e-9), ky=(ux.y*gx.y+uy.y*gy.y)/max(gx.y*gx.y+gy.y*gy.y,1e-9);
        vec3 q=vec3(fract(vMapUv*4.),0.), d=vec3(dot(ray,gt)*kx,ray.y*ky,abs(dot(ray,gn))*max(abs(kx),.12)*${shop ? '.55' : '.8'}); d+=vec3(1e-4); vec3 tt=(step(vec3(0.),d)-q)/d; float tm=min(tt.x,min(tt.y,tt.z)); vec3 hit=clamp(q+d*tm,0.,1.);
        vec3 wall=mix(vec3(.62,.58,.52),vec3(.42,.5,.55),h1)*(.7+.5*h2), flr=mix(vec3(.34,.22,.13),vec3(.4,.38,.36),step(.6,h2)); float isF=step(tm,tt.x)*step(tm,tt.z)*step(.5,1.-hit.y), isC=step(tm,tt.x)*step(tm,tt.z)*(1.-isF);
        room=mix(wall,flr,isF); room=mix(room,vec3(.7),isC); float things=smoothstep(.52,.56,texture2D(uNoise,vec2(hit.x*.21+h1*3.,hit.y*.16+hit.z*.23+h2*5.)).r); room*=mix(1.,${shop ? '1.' : '.38'},things*(1.-isC));
        ${shop ? 'vec2 gd=vec2(hit.x*31.+hit.z*5.,(1.-isF)*hit.y*7.+isF*hit.z*9.), gc=floor(gd), gf=fract(gd); float cell=hash12(gc+cid*3.), tall=.35+.5*hash12(gc+9.1); vec3 ware=mix(mix(vec3(.3,.13,.1),vec3(.12,.2,.24),step(.25,cell)),mix(vec3(.38,.3,.18),vec3(.5,.48,.44),step(.75,cell)),step(.5,cell))*(.7+.6*hash12(gc*1.7+3.)); float on2=(1.-isC)*step(gf.x,.8)*mix(step(gf.y,tall),step(.35,cell)*step(.3,gf.y),isF); room=mix(room*mix(1.,.62,(1.-isF)*(1.-isC)*step(.93,gf.y)),ware*(.6+.6*gf.y),on2*.9);' : ''}
        room*=(1.-.55*hit.z)*(.55+.45*smoothstep(0.,.18,min(hit.x,1.-hit.x))); room=mix(room,room*vec3(.75,.95,1.05),.4); }`;
  const winFrag = (shop, dirt = 1) => [['#include <color_fragment>', /* glsl */`
      float win=texture2D(roughnessMap,vRoughnessMapUv).r; vec2 cid=floor(vMapUv*4.); float h1=hash12(cid+.5),h2=hash12(cid.yx+7.3); vec3 raw=diffuseColor.rgb; float solid=1.-smoothstep(.12,.26,win), lit=smoothstep(.42,.55,win);
      ${ROOM(shop)}
      diffuseColor.rgb*=mix(vec3(.8+h2*.3),vColor.rgb,solid); vec2 gw=vec2(vWPos.x+vWPos.z,vWPos.y); vec3 g1=texture2D(uGrime,gw*vec2(.13,.045)).rgb, g2=texture2D(uGrime,gw*.37).rgb;
      diffuseColor.rgb*=mix(1.,(.8+.4*g2.b)*(1.-.34*g1.r*${dirt.toFixed(2)})*mix(.66,1.,smoothstep(-.1,1.5,vWPos.y+g2.r*.6)),solid); diffuseColor.rgb*=.9+.2*texture2D(uNoise,gw*.03).r; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.026,.03)+vec3(.05,.065,.08)*smoothstep(.35,.65,fract((gw.x+gw.y*.7)*.19)),hole);`],
    ['#include <emissivemap_fragment>', shop ? 'totalEmissiveRadiance+=mix(lit*raw*raw*.4,room*(.22+uNight*1.5),hole)*mix(vec3(1.,.8,.56),vec3(.85,.93,1.),step(.8,h2));' : /* glsl */`
      float on=step(1.-uLit,h1)*uNight; totalEmissiveRadiance+=lit*on*wc*mix(raw*1.1,room*2.3,hole)*(.6+h2*.7)+room*hole*.26*(1.-uNight);`]];
  for (const k of TX.WALLS) { const f = TX.facade(k); M[k] = patch(std({ map: f.map, normalMap: f.normalMap, roughnessMap: f.mask, metalnessMap: f.mask, roughness: 1, metalness: 1, envMapIntensity: k === 'glass' ? 1.7 : 1.15 }), { name: k === 'shop' ? 'shop' : `facade${k === 'glass' ? 'g' : ''}`, cut: true, height: k === 'shop' ? 0.08 : 0.15, frag: winFrag(k === 'shop', k === 'glass' ? 0.25 : 1) }); }
  { const f = TX.ribs(512); M.ribs = patch(std({ map: f.map, normalMap: f.normalMap, roughness: 0.6, metalness: 0.15 }), { name: 'plain', cut: true }); }
  // dirt on anything that stands up: rain runs down the sides, dust and spills lie on top
  const mottled = [['#include <color_fragment>', /* glsl */`#include <color_fragment>
      { float up=abs(normalize(vNormal).y); vec2 q=up>.6?vWPos.xz:vec2(vWPos.x+vWPos.z,vWPos.y); vec3 fine=texture2D(uGrime,q*.42).rgb, big=texture2D(uGrime,up>.6?q*.077+.31:vec2(q.x*.16,q.y*.045+.4)).rgb;
      diffuseColor.rgb*=(.62+.76*fine.b)*(1.06-.42*big.r); }`]];
  M.solid = patch(std({ roughness: 0.78 }), { name: 'solid', cut: true, frag: mottled });
  { const pic = TX.surf('props', true), pack = TX.surf('propsm'); M.thing = patch(new THREE.MeshStandardMaterial({ map: pic, aoMap: pack, roughnessMap: pack, metalnessMap: pack, roughness: 1, metalness: 1, side: THREE.DoubleSide }), { name: 'thing', cut: true }); }
  M.prop = patch(std({ roughness: 0.55, metalness: 0.05 }), { name: 'solid', cut: true, frag: mottled });
  // wet ground: darker, glossy puddles, and neon smeared towards the camera
  const wet = (kind) => { const road = kind === 'road', pave = kind === 'pave', up = road ? 1 : 0.9; return [['#include <color_fragment>', `#include <color_fragment>
      vec3 gr=texture2D(uGrime,mat2(.89,.454,-.454,.89)*vWPos.xz*${road ? '.071' : '.0909'}).rgb; vec3 nd=texture2D(uGrain,${pave ? 'vMapUv' : 'vWPos.xz*.4167'}).rgb;
      ${road ? 'float line=smoothstep(.36,.5,diffuseColor.r); diffuseColor.rgb*=.34+1.32*nd.b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105)*(.4+1.2*nd.b),line*smoothstep(.52,.36,nd.b+gr.b*.35-.17)); diffuseColor.rgb*=(1.-.34*gr.r)*(1.-.72*gr.g);' : 'diffuseColor.rgb*=(1.-.46*gr.r)*(1.-.62*gr.g);'}
      diffuseColor.rgb*=.84+.32*texture2D(uNoise,vWPos.xz*.011).r; float pud=0.; if(uWet>.01) pud=smoothstep(.5,.62,texture2D(uNoise,vWPos.xz*.021+.37).r); float wetk=uWet*(${road ? '.55+.45*pud' : '.35+.4*pud'}); diffuseColor.rgb*=1.-wetk*.48;`],
    ['#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,mix(.34,.05,pud),wetk);'],
    ['#include <normal_fragment_maps>', `normal=normalize(mix(normalize((viewMatrix*vec4((nd.r*2.-1.)*${up.toFixed(2)},1.,(nd.g*2.-1.)*${(pave ? -up : up).toFixed(2)},0.)).xyz),normalize(vNormal),wetk*pud));`],
    ['#include <emissivemap_fragment>', 'if(uNight>.02&&wetk>.02){ vec3 rf=vec3(0.); for(int i=1;i<6;i++) rf+=cityLight(vWPos.xz-vec2(.7071)*float(i)*1.5)*(1.-float(i)*.13); rf*=.2; totalEmissiveRadiance+=rf*rf*uNight*wetk*(.4+pud*.7)*.75; }']]; };
  // the bumps are read by hand: three's own way works out a slope for every pixel that flat ground does not need
  const grain = (k) => { const t = TX.surf(k); t.anisotropy = 2; return { head: 'uniform sampler2D uGrain;', uniforms: { uGrain: { value: t } } }; };
  M.road = patch(new THREE.MeshStandardMaterial({ map: TX.roadTile(2048, P, RW), roughness: 0.9 }), { name: 'road', frag: wet('road'), ...grain('road') });
  M.pave = patch(std({ map: TX.surf('pave', true), roughness: 0.88 }), { name: 'pave', frag: wet('pave'), ...grain('paven') }); M.lot = patch(std({ map: TX.surf('roof', true), roughness: 0.92 }), { name: 'lot', frag: wet('lot'), ...grain('road') });
  M.awning = patch(std({ map: TX.cloth(), roughness: 0.92, side: THREE.DoubleSide }), { name: 'solid', cut: true, frag: mottled }); M.carpet = patch(std({ map: TX.pile(), roughness: 1 }), { name: 'solid', cut: true, frag: mottled }); M.litter = patch(std({ map: TX.sheet('litter'), roughness: 0.82, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { name: 'litter' });
  M.roof = patch(std({ map: TX.surf('roof', true), roughness: 0.92 }), { name: 'roof', cut: true, frag: mottled });
  M.grass = patch(std({ map: TX.surf('grass', true), roughness: 0.96 }), { name: 'solid2', frag: mottled });
  M.sand = patch(std({ map: TX.surf('sand', true), normalMap: TX.surf('sandn'), roughness: 0.96 }), { name: 'sand', frag: [['#include <color_fragment>', '#include <color_fragment>\n { diffuseColor.rgb*=.86+.28*texture2D(uNoise,vWPos.xz*.03).r; float w=smoothstep(250.,262.,vWPos.x+sin(vWPos.z*.12)*2.+sin(uTime*.5+vWPos.z*.05)*1.4); diffuseColor.rgb*=1.-w*.42; } ']] });
  M.plank = patch(std({ map: TX.surf('wood', true), roughness: 0.82 }), { name: 'solid2', frag: mottled });
  const wn = TX.waves(); M.pool = patch(new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: wn, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.08, metalness: 0, envMapIntensity: 0.7 }), { name: 'pool', cut: true, frag: [
    // a tiled floor seen through moving water; ponds have mud instead
    ['#include <color_fragment>', /* glsl */`float pond=step(vColor.b*1.3,vColor.g), glint; { vec2 w=(texture2D(normalMap,vWPos.xz*.3+uTime*.04).xy+texture2D(normalMap,vWPos.zx*.23-uTime*.03).xy-1.)*.5, q=vWPos.xz*3.2+w, g=abs(fract(q)-.5), id=floor(q); float line=smoothstep(.42,.47,max(g.x,g.y)), tone=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5); glint=pow(1.-abs(texture2D(uNoise,vWPos.xz*.16+w*.09+uTime*.012).r+texture2D(uNoise,vWPos.zx*.13-uTime*.01).r-1.),22.);
      diffuseColor.rgb=mix(vec3(.030,.078,.084)*(.72+.5*tone)*(1.+.5*line),vec3(.022,.034,.018),pond)*(.7+.6*texture2D(uNoise,vWPos.xz*.05).r)+glint*vec3(.032,.055,.052)*(1.-pond); }`],
    ['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.010,.040,.044)*uNight*(1.-pond)*(.75+glint*.5);'], ['#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,vWPos.xz*.3+uTime*.04).xyz+texture2D(normalMap,vWPos.zx*.23-uTime*.03).xyz-1.; mapN.xy*=.35; normal=normalize(tbn*mapN);']] });
  M.fall = patch(new THREE.MeshStandardMaterial({ map: wn, color: 0xdfe6e6, roughness: 0.3, transparent: true, depthWrite: false, side: THREE.DoubleSide }), { name: 'fall', frag: [['#include <map_fragment>', /* glsl */`{ vec2 u=vMapUv; float a; if(u.y<1.5){ float s=texture2D(uNoise,vec2(u.x*3.,u.y*.22-uTime*.55)).r*.55+texture2D(uNoise,vec2(u.x*8.,u.y*.3-uTime*.8)).r*.45; a=smoothstep(.40,.72,s)*(.3+.4*u.y); } else { float f=u.y-2., s=texture2D(uNoise,vWPos.xz*.55+vec2(uTime*.09,-uTime*.07)).r*.6+texture2D(uNoise,vWPos.zx*1.3-uTime*.16).r*.4; a=smoothstep(.42,.66,s)*smoothstep(0.,.25,f)*smoothstep(1.,.35,f)*.75; } diffuseColor.a*=a; }`]] });
  M.water = patch(new THREE.MeshStandardMaterial({ color: 0x0f5563, normalMap: wn, roughness: 0.12, metalness: 0, envMapIntensity: 1.5 }), { name: 'water', frag: [
    ['#include <color_fragment>', /* glsl */`float shore=vWPos.x-259.-sin(vWPos.z*.12)*2.-sin(uTime*.5+vWPos.z*.05)*1.4; float shal=vWPos.x>226.&&abs(vWPos.z)<232.?exp(-max(shore,0.)*.055):0.; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.55,.52),shal*.85);
      float fn=texture2D(uNoise,vWPos.xz*.05+uTime*.012).r; float foam=vWPos.x>226.&&abs(vWPos.z)<232.?smoothstep(2.4,0.,abs(shore-1.2))*smoothstep(.3,.6,fn)+smoothstep(.72,.8,sin(shore*.42-uTime*.7)*.5+.5)*smoothstep(26.,4.,shore)*smoothstep(.45,.62,fn)*.7:0.; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.96,.95),clamp(foam,0.,1.));`],
    ['#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,vWPos.xz*.045+uTime*.012).xyz+texture2D(normalMap,vWPos.zx*.11-uTime*.02).xyz-1.; mapN.xy*=.55; normal=normalize(tbn*mapN);'],
    ['#include <opaque_fragment>', '{ vec3 rf=cityLight(vWPos.xz-vec2(5.,5.)); outgoingLight+=rf*rf*uNight*.5; }\n#include <opaque_fragment>']] });
  const glowMat = (map, day, night) => patch(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, roughness: 0.5 }), { name: 'sign' + night, cut: true, frag: [['#include <emissivemap_fragment>', `{ vec3 e=texture2D(emissiveMap,vEmissiveMapUv).rgb; float fl=${night > 2 ? 'step(.02,fract(sin(floor(uTime*9.)+floor(vWPos.x*.2)*13.7)*43.7))' : '1.'}; totalEmissiveRadiance=e*e*(${day}+uNight*${night}.)*fl; }`]] });
  M.sign = glowMat(S.tex, '.35', 5); M.poster = glowMat(PS.tex, '.1', 1);
  return M;
}

function bakeLights() {
  const s = 1024, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), k = s / WORLD; g.fillStyle = '#000'; g.fillRect(0, 0, s, s); g.globalCompositeOperation = 'lighter';
  const calm = {}, hsl = {}, tone = (h) => (calm[h] ||= (() => { const t = new THREE.Color(h).getHSL(hsl, THREE.SRGBColorSpace); return '#' + new THREE.Color().setHSL(t.h, t.s * 0.5, t.l, THREE.SRGBColorSpace).getHexString(); })());
  for (const [x, z, r, paint, a] of lights) { if (!a) continue; const color = tone(paint); const X = (x + WORLD / 2) * k, Y = (z + WORLD / 2) * k, R = r * k, q = g.createRadialGradient(X, Y, 0, X, Y, R); g.globalAlpha = a * 0.8; q.addColorStop(0, color); q.addColorStop(0.35, color + '8c'); q.addColorStop(1, color + '00'); g.fillStyle = q; g.fillRect(X - R, Y - R, 2 * R, 2 * R); }
  // how much sky the ground sees: every building spreads darkness round its feet, the taller the further. Two wide blurs of the footprints do it
  const n = 512, open = (r, most) => { const A = new Float32Array(n * n), T = new Float32Array(n * n), q = n / WORLD; for (const b of colliders) { const h = Math.min(1, (b.h - 2.2) / most); if (h <= 0 || b.tree || b.y > 1) continue; const x0 = Math.max(0, Math.round((b.x0 + WORLD / 2) * q)), x1 = Math.min(n, Math.round((b.x1 + WORLD / 2) * q)), z0 = Math.max(0, Math.round((b.z0 + WORLD / 2) * q)), z1 = Math.min(n, Math.round((b.z1 + WORLD / 2) * q)); for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) A[z * n + x] = Math.max(A[z * n + x], h); }
    for (let pass = 0; pass < 3; pass++) for (const [a, b] of [[1, n], [n, 1]]) { for (let j = 0; j < n; j++) { let s = 0; for (let i = -r; i <= r; i++) s += A[clamp(i, 0, n - 1) * a + j * b]; for (let i = 0; i < n; i++) { T[i * a + j * b] = s / (2 * r + 1); s += A[Math.min(n - 1, i + r + 1) * a + j * b] - A[Math.max(0, i - r) * a + j * b]; } } A.set(T); } return A; };
  const near = open(2, 5), far = open(7, 16), d = g.getImageData(0, 0, s, s).data, out = new Uint8Array(s * s * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (y * s + x) * 4, k = Math.min(n - 1, y >> 1) * n + (x >> 1); out[i] = d[i]; out[i + 1] = d[i + 1]; out[i + 2] = d[i + 2]; out[i + 3] = 255 * clamp((1 - near[k] * 0.75) * (1 - far[k] * 0.85) + 0.05, 0.1, 1); }
  const t = new THREE.DataTexture(out, s, s); t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0);
const CELL = 16;
/**
 * Everything of one shape in the whole city: a lamp post, a palm's leaves, a signal lamp. `all` holds every placement and
 * the instanced mesh only gets the ones that can be seen, or whose shadow can, so each shape costs one draw call.
 */
class Field {
  constructor(scene, geo, mat, list, o = {}) {
    const n = list.length; this.n = n; this.list = list; this.all = new Float32Array(n * 16); this.tint = o.tint ? new Float32Array(n * 3) : null; this.R = o.r ?? 1.5; this.top = o.top ?? 3; this.shade = !!o.shade; this.cells = new Map(); this.dirty = true;
    list.forEach((p, i) => { const k = Math.floor(p.x / CELL) * 4096 + Math.floor(p.z / CELL); this.cells.has(k) ? this.cells.get(k).push(i) : this.cells.set(k, [i]); });
    const m = this.mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.count = 0; m.visible = false; m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(); m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (o.tint) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } m.castShadow = this.shade; m.receiveShadow = o.receive ?? true; if (o.depth) m.customDepthMaterial = o.depth; scene.add(m); fields.push(this);
  }
  set(i, m) { m.toArray(this.all, i * 16); this.dirty = true; }
  color(i, c) { c.toArray(this.tint, i * 3); this.dirty = true; }
  view(V) {
    this.dirty = false; const { all, tint, mesh } = this, A = mesh.instanceMatrix.array, C = tint && mesh.instanceColor.array, R = this.R, t = this.top, k = this.shade ? t : 0, far = R + 11 + Math.max(t * 0.75, Math.hypot(V.sx, V.sz) * k); let c = 0;
    // sideways and up-screen reach of the thing itself plus the shadow it throws
    const sr = (V.sx - V.sz) * 0.7071 * k, su = -(V.sx + V.sz) * 0.7071 * k, r0 = V.w + R + Math.max(0, -sr), r1 = V.w + R + Math.max(0, sr), u0 = V.h + R + Math.max(t * 0.75, su, 0), u1 = V.h + R + Math.max(0, -su);
    const e = (V.w + V.h) * 0.7071 + far, x1 = Math.floor((V.x + e) / CELL), z1 = Math.floor((V.z + e) / CELL);
    for (let x = Math.floor((V.x - e) / CELL); x <= x1; x++) for (let z = Math.floor((V.z - e) / CELL); z <= z1; z++) { const L = this.cells.get(x * 4096 + z); if (!L) continue; for (const i of L) { const o = i * 16, dx = all[o + 12] - V.x, dz = all[o + 14] - V.z, r = (dx - dz) * 0.7071, u = -(dx + dz) * 0.7071; if (r > r0 || r < -r1 || u < -u0 || u > u1) continue; const q = c * 16; for (let j = 0; j < 16; j++) A[q + j] = all[o + j]; if (C) { C[c * 3] = tint[i * 3]; C[c * 3 + 1] = tint[i * 3 + 1]; C[c * 3 + 2] = tint[i * 3 + 2]; } c++; } }
    mesh.count = c; mesh.visible = c > 0; if (!c) return; push(mesh.instanceMatrix, c * 16); if (C) push(mesh.instanceColor, c * 3); mesh.boundingSphere.center.set(V.x, 1, V.z);
  }
}
const push = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; };
const fields = [], VIEW = { x: 1e9, z: 0, w: 0, h: 0, sx: 0, sz: 0 }, SLACK = 3;
/** pick what to draw around (x, z): half-width and half-height of the picture in metres, and where the sun is */
export function look(x, z, w, h, sun) {
  const V = VIEW, k = Math.min(2.7, Math.hypot(sun.x, sun.z) / Math.max(0.1, sun.y)) / (Math.hypot(sun.x, sun.z) || 1), sx = -sun.x * k, sz = -sun.z * k; const moved = Math.abs(x - V.x) + Math.abs(z - V.z) > SLACK - 0.5 || w + 0.5 > V.w - SLACK + 1 || h + 0.5 > V.h - SLACK + 1 || w < V.w - SLACK - 3 || Math.abs(sx - V.sx) + Math.abs(sz - V.sz) > 0.05;
  if (moved) { V.x = x; V.z = z; V.w = w + SLACK; V.h = h + SLACK; V.sx = sx; V.sz = sz; } for (const f of fields) if (moved || f.dirty) f.view(V);
}
/** odds and ends against the walls and in the alleys, wherever there is room */
function clutter() {
  const r = makeRng(4242), full = (x, z, d) => Object.values(PROPS).some((q) => q.list.some((p) => Math.hypot(p.x - x, p.z - z) < d + q.r)) || Object.values(trees).some((l) => l.some((t) => Math.hypot(t.x - x, t.z - z) < d + 0.4)) || Object.values(spots).some((q) => Math.hypot(q[0] - x, q[1] - z) < 5) || DOORS.some(([, a, b]) => Math.hypot(a - x, b - z) < 3), inside = (x, z, d) => colliders.some((b) => !b.tree && x > b.x0 - d && x < b.x1 + d && z > b.z0 - d && z < b.z1 + d), put = (n, x, z, a, d = 0.5) => { if (!full(x, z, d) && !inside(x, z, d * 0.7)) prop(n, x, z, a); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = MAP[j][i], cx = cellC(i), cz = cellC(j); if (k === 'K' || k === 'P' || (i === 6 && j === 3)) continue; const dock = 'IJC'.includes(k);
    for (let s = 0; s < 4; s++) for (let t = -17; t < 18; t += 3.4) { const u = t + r() * 1.6, d = 19.62, [x, z] = s === 0 ? [cx + u, cz + d] : s === 1 ? [cx + d, cz - u] : s === 2 ? [cx - u, cz - d] : [cx - d, cz + u], face = s * Math.PI / 2, q = r(); if (q < 0.07) put('cabinet', x, z, face); else if (q < 0.14) put(dock ? 'pallet' : 'board', x, z, face); else if (q < 0.21) put('bags', x, z, r() * 6); else if (q < 0.26) put('boxes', x, z, r() * 6); else if (q < 0.3 && !dock) put('rack', x, z, face + Math.PI / 2, 0.8); }
    for (let n = 0; n < 7; n++) put(r.pick(['bags', 'boxes', 'pallet', 'bags', 'barrel', 'crate']), cx + r.range(-17, 17), cz + r.range(-17, 17), r() * 6, 0.6);
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (!dock && r.chance(0.35)) for (const o of [-1, 0, 1]) { const q = 21.35 - Math.abs(o) * 0.45; put('bollard', cx + a * (q + (o > 0 ? 0.35 : 0)), cz + b * (q + (o < 0 ? 0.35 : 0)), 0, 0.2); } }
}
/** covers, drains, stains, skid marks, leaves and trash, all of it one picture and one draw call */
function litter() {
  const r = makeRng(77), b = B('litter'), R = roadC, put = (k, x, z, y, w, a, l = w) => { const c = Math.cos(a), s = Math.sin(a), at = (p, q) => [x + p * w / 2 * c + q * l / 2 * s, y, z - p * w / 2 * s + q * l / 2 * c], u = (k % 4 + 0.012) / 4, v = 1 - ((k >> 2) + 0.988) / 4, e = 0.976 / 4, g = 0.78 + r() * 0.3; b.quad(at(-1, 1), at(1, 1), at(1, -1), at(-1, -1), [0, 1, 0], [u, v, u + e, v, u + e, v + e, u, v + e], [g, g, g]); };
  for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) for (const x of [0, 1]) { const mid = R(i), a0 = R(j) + 11, len = P - 22, on = (k, o, t, w, a, l) => (x ? put(k, a0 + t * len, mid + o, 0.012, w, a + Math.PI / 2, l) : put(k, mid + o, a0 + t * len, 0.012, w, a, l)), lane = () => r.pick([-2.4, 2.4, -2.1, 2.7]), side = () => r.pick([-1, 1]), turn = () => r() * TAU;
    if (Math.abs(mid) > EDGE) continue; on(0, r.pick([-1.5, 1.6, 3.2]), r(), 0.82, turn()); if (r.chance(0.4)) on(0, r.pick([-3.3, 0.9]), r(), 0.82, turn()); for (const e of [-1, 1]) on(1, e * 6.62, 0.12 + r() * 0.76, 1.1, Math.PI / 2);
    for (let n = 0; n < 5; n++) on(2, side() * (5.6 + r() * 0.6), r(), 0.9 + r() * 1.1, turn()); for (let n = 0; n < 3; n++) on(3, lane(), r(), 1.1 + r() * 0.8, r() * 0.3, 2.2 + r() * 2); for (let n = 0; n < 3; n++) on(9, r.range(-6, 6), r(), 1.4 + r() * 2, turn());
    if (r.chance(0.7)) on(8, lane(), r(), 1.75, (r() - 0.5) * 0.12 + (r.chance(0.5) ? Math.PI : 0), 5 + r() * 4); for (let n = 0; n < 2; n++) on(12, r.range(-5, 5), r(), 2 + r() * 1.6, turn()); if (r.chance(0.35)) on(11, r.range(-4, 4), r(), 1.2, r.pick([0, 1, 2, 3]) * Math.PI / 2); for (const e of [-1, 1]) for (let n = 0; n < 2; n++) if (r.chance(0.6)) on(r.pick([4, 6, 6, 5, 4]), e * (6.1 + r() * 0.4), r(), 1.3 + r() * 0.6, turn()); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = MAP[j][i], cx = cellC(i), cz = cellC(j), y = 0.172; if (k === 'K') continue; for (let s = 0; s < 4; s++) { const on = (n, t, d, w, a) => { const [x, z] = s === 0 ? [cx + t, cz + d] : s === 1 ? [cx + d, cz - t] : s === 2 ? [cx - t, cz - d] : [cx - d, cz + t]; put(n, x, z, y, w, a); }, T = () => r.range(-20, 20), O = () => 19.6 + r() * 2.6, dirty = 'OGIJCA'.includes(k) ? 1.6 : k === 'D' || k === 'P' ? 0.5 : 1;
      for (let n = 0; n < 5; n++) on(10, T(), O(), 1.7, r() * TAU); for (let n = 0; n < 4; n++) on(9, T(), O(), 1 + r() * 1.5, r() * TAU); if (r.chance(0.5)) on(2, T(), O(), 0.7 + r() * 0.5, r() * TAU); for (let n = 0; n < 2; n++) if (r.chance(0.45 * dirty)) on(4, T(), O(), 1.5, r() * TAU); if (r.chance(0.3 * dirty)) on(5, T(), O(), 1.4, r() * TAU); if (r.chance(0.16 * dirty)) on(15, T(), O(), 1.2, r() * TAU); if (r.chance(0.12 * dirty)) on(13, T(), 19.8, 1.4, r() * TAU); if (r.chance(0.3)) on(11, T(), O(), 1.1, r.pick([0, 1, 2]) * Math.PI / 2); if (k === 'B') for (let n = 0; n < 3; n++) on(14, T(), O(), 2.4 + r() * 1.6, r() * TAU); }
    for (let n = 0; n < 16; n++) put(r.pick([2, 9, 9, 4, 5, 10, 13, 6, 9]), cx + r.range(-18, 18), cz + r.range(-18, 18), 0.19, 1.2 + r(), r() * TAU); }
  for (const k in trees) for (const t of trees[k]) { if (t.x > EDGE) continue; const a = r() * TAU, d = 0.5 + r() * 1.1; if (k === 'palm') { if (r.chance(0.45)) put(7, t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, t.y + 0.014, 2 + r() * 0.8, r() * TAU); } else for (let n = 0; n < 2; n++) if (r.chance(0.75)) put(6, t.x + Math.cos(a + n * 2) * d, t.z + Math.sin(a + n * 2) * d, t.y + 0.014, 1.7 + r() * 0.9, r() * TAU); }
}
function buildProps(scene, M) {
  const tint = [0xff6b5e, 0x3fb8ae, 0xf7c04a, 0x5b8def, 0xf48fb1];
  // a food cart on most blocks, wherever the kerb is free
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if ('MDBOK'.includes(MAP[j][i])) { const free = (x, z) => !Object.values(PROPS).some((d) => d.list.some((p) => Math.hypot(p.x - x, p.z - z) < 1.9)) && !Object.values(trees).some((l) => l.some((t) => Math.hypot(t.x - x, t.z - z) < 1.6)) && !Object.values(spots).some((q) => Math.hypot(q[0] - x, q[1] - z) < 7); let put = false; for (let n = 0; n < 24 && !put; n++) { const s = (i + j * 2 + (n >> 3)) % 4, t = [0.5, 5.5, -5, 12, -10.5, 7, -3, 3][n % 8], d = 21.4, cx = cellC(i), cz = cellC(j), [x, z] = s === 0 ? [cx + t, cz + d] : s === 1 ? [cx + d, cz - t] : s === 2 ? [cx - t, cz - d] : [cx - d, cz + t]; if (free(x, z)) { prop('stand', x, z, s * Math.PI / 2); put = true; } } }
  for (const k in DECOR) { const g = TX.shape(k); g.computeBoundingBox(); const b = g.boundingBox, f = new Field(scene, g, M.thing, DECOR[k], { r: 1.4, top: b.max.y, shade: true }); DECOR[k].forEach((p, i) => f.set(i, _m.compose(_p.set(p.x, p.y, p.z), _q.setFromAxisAngle(_up, p.a), _s))); }
  for (const k in PROPS) { const d = PROPS[k], g = TX.shape(k); d.list.forEach((p, n) => { p.n = n; p.def = d; p.r = d.r; });
    g.computeBoundingBox(); const b = g.boundingBox, f = new Field(scene, g, M.thing, d.list, { r: Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * 1.2, top: b.max.y, shade: !['cone', 'news', 'meter'].includes(k), tint: k === 'brolly' });
    d.list.forEach((p, i) => { p.field = f; f.set(i, _m.compose(_p.set(p.x, p.y, p.z), _q.setFromAxisAngle(_up, p.a), _s)); if (f.tint) f.color(i, _c.set(rng.pick(tint))); }); }
}
/** a tree: sprays of leaves on cards, and wood. `hub` is the point a card shrinks to and its turn to go when the tree thins out */
function foliageGeo(kind) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), r = makeRng(kind.length), p = [], n = [], uv = [], cc = [], hub = [], tr = [], up = V(0, 1, 0);
  const quad = (P4, N4, U4, s, h, k) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...P4[i].toArray()); n.push(...N4[i].toArray()); uv.push(...U4[i]); cc.push(...(s[i] ?? s)); hub.push(h.x, h.y, h.z, k); } };
  const pole = (a, b, ra, rb, seg, turn = 1) => { const d = b.clone().sub(a), l = d.length(), g = new THREE.CylinderGeometry(rb, ra, l, seg, 1, true), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * turn, t.getY(i) * l * 0.55 + a.y * 0.55); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.divideScalar(l))); g.translate(a.x, a.y, a.z); tr.push(g); };
  if (kind === 'palm') {
    const at = (q) => V(0.8 * q * q, 7.4 * q, 0), top = at(1); for (let i = 0; i < 13; i++) pole(at(i / 13), at((i + 1) / 13), 0.19 - i * 0.0066 + (i ? 0 : 0.07), 0.162 - i * 0.0066, 9);
    for (let i = 0; i < 30; i++) { const dead = i > 26, a = i * 2.39996 + r() * 0.3, L = dead ? 1.6 : 2.35 + r() * 0.75, rise = dead ? -0.5 : 1.35 - i * 0.052, sag = dead ? 1.5 : 1.55 + i * 0.05, pts = [], c = Math.cos(a), s = Math.sin(a), side = V(-s, 0, c), roll = (r() - 0.5) * 0.5, turn = dead ? 0.96 : 0.13 + 0.86 * ((i * 0.618) % 1); for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push(V(top.x + c * L * t * (1 - t * t * 0.2), top.y + rise * Math.sin(t * 2.1) - t * t * sag, top.z + s * L * t * (1 - t * t * 0.2))); }
      for (let k = 0; k < 5; k++) for (const e of [-1, 1]) { const w = 0.78, dip = 0.3 + e * roll * 0.4, A = pts[k], B = pts[k + 1], o = side.clone().multiplyScalar(e * w).addScaledVector(up, -dip), N0 = side.clone().multiplyScalar(e * 0.42).add(up).normalize(), l0 = dead ? 0.8 : 0.72 + 0.07 * k, sh = dead ? [l0 * 1.5, l0 * 0.98, l0 * 0.72] : [l0, l0, l0], v0 = 0.5, v1 = e < 0 ? 0 : 1; quad([A, B, B.clone().add(o), A.clone().add(o)], [N0, N0, N0, N0], [[k / 5, v0], [(k + 1) / 5, v0], [(k + 1) / 5, v1], [k / 5, v1]], [sh, sh, sh, sh], top, turn); } }
  } else {
    const tall = kind === 'cypress', mid = V(0, tall ? 2.2 : 3.35, 0), arms = []; if (tall) { pole(V(0, 0, 0), V(0, 1.5, 0), 0.15, 0.11, 7); for (let i = 0; i < 20; i++) { const q = i / 20, a = i * 2.4; arms.push([V(Math.cos(a) * 0.1, 0.5 + q * 3.5, Math.sin(a) * 0.1), V(Math.cos(a) * 0.42 * (1.15 - q), 1.25, Math.sin(a) * 0.42 * (1.15 - q)).normalize(), 0.95 - q * 0.25]); } }
    else { pole(V(0, 0, 0), V(0.05, 1.1, 0.03), 0.19, 0.13, 9); pole(V(0.05, 1.1, 0.03), V(-0.03, 2.4, 0), 0.13, 0.11, 8); for (let i = 0; i < 8; i++) { const a = i * 2.39996, h = 2.05 + i * 0.12, R = i === 7 ? 0.15 : 1.25 + r() * 0.4, b = V(Math.cos(a) * R, h + 0.95 + i * 0.14, Math.sin(a) * R), f = V(-0.02, h * 0.98, 0); pole(f, b, 0.07, 0.028, 5); arms.push([f, b]); } }
    const card = (c, d, L, W, k) => { const s = d.clone().cross(V(r() - 0.5, 0.7 + r(), r() - 0.5)).normalize(), u = r() < 0.5 ? 0 : 0.5, N = (q) => q.clone().sub(mid).divide(V(1, 1.15, 1)).normalize().addScaledVector(up, 0.35).normalize(), b = c.clone().addScaledVector(d, L), q = [c.clone().addScaledVector(s, -W / 2), c.clone().addScaledVector(s, W / 2), b.clone().addScaledVector(s, W / 2), b.clone().addScaledVector(s, -W / 2)], lit = (v) => { const h = clamp((v.y - (tall ? 0.4 : 1.9)) / 3, 0, 1), o = clamp(v.distanceTo(mid) / (tall ? 1.6 : 1.9), 0, 1), l = 0.34 + 0.3 * h + 0.36 * o * o; return [l, l, l]; }; quad(q, q.map(N), [[u, 1], [u + 0.5, 1], [u + 0.5, 0], [u, 0]], q.map(lit), c, k); };
    if (tall) for (const [c, d, L] of arms) for (let i = 0; i < 5; i++) { const a = r() * TAU; card(c.clone().add(V(0, i * 0.07, 0)), d.clone().add(V(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34)).normalize(), L * (0.8 + r() * 0.35), 0.75, r()); }
    else for (const [f, b] of arms) for (let i = 0; i < 18; i++) { const q = 0.5 + r() * 0.6, c = f.clone().lerp(b, q), a = r() * TAU, e = r() * 1.5 - 0.42, d = c.clone().sub(mid).multiplyScalar(0.55).add(V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(0.9)).normalize(), L = 1 + r() * 0.5; card(c.addScaledVector(d, -0.18), d, L, L * 1.05, r()); }
  }
  const leaf = new THREE.BufferGeometry(), at = (k, a, s) => leaf.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); at('position', p, 3); at('normal', n, 3); at('uv', uv, 2); at('color', cc, 3); at('hub', hub, 4);
  return { leaf, trunk: mergeGeometries(tr) };
}
/** the trees that are thinning out because somebody is under them */
const thin = new Set();
/** somebody is under this tree: how much of its leaves to take away, 0 to 1 */
export function shelter(o, much, t) { if (t - (o.at ?? -9) > 0.1 || much > (o.want || 0)) o.want = much; o.at = t; thin.add(o); }
/** let trees thin out and fill up again. The amount rides on the blue of the tint, in steps of a sixteenth */
export function thinning(dt, t) { for (const o of thin) { const to = t - o.at < 0.7 ? o.want : 0; o.thin = damp(o.thin || 0, to, 5, dt); const k = Math.round(o.thin * 16); if (k !== (o.step || 0)) { o.step = k; const [r, g, b] = o.green; o.fs[0].color(o.i, _c.setRGB(r, g, b + k * 4)); } if (!to && o.thin < 0.01) { o.thin = 0; thin.delete(o); } } }
function buildTrees(scene) {
  const texs = { round: TX.leaves(false), palm: TX.leaves(true) }, greens = { round: [0xd8cdb4, 0xc8c4a4, 0xdcc89c, 0xc4c4ae, 0xd0c8ac], palm: [0xc8b89c, 0xbcb08c, 0xd0bc94], cypress: [0xb9c4b0, 0xc4ccb2] }, bark = TX.surf('bark', true);
  for (const k in trees) { const { leaf, trunk } = foliageGeo(k), list = trees[k], t = texs[k === 'palm' ? 'palm' : 'round'];
    const vert = [['#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      #ifdef USE_INSTANCING_COLOR
      { float th=floor(instanceColor.b*.25); vColor.b=color.b*(instanceColor.b-th*4.); transformed=mix(transformed,hub.xyz,smoothstep(hub.w-.12,hub.w,th/16.)); }
      #endif
      { float ph=instanceMatrix[3][0]*.13+instanceMatrix[3][2]*.17; transformed.xz+=vec2(sin(uTime*1.3+ph+position.y),cos(uTime*1.1+ph+position.x))*.045*max(position.y-1.5,0.)*.6; transformed.y+=sin(uTime*2.3+hub.w*40.+ph)*.03*length(position-hub.xyz); }
      #endif`]];
    // lit as one round crown whichever way a card faces, with some light coming through the leaves
    const lm = patch(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, roughness: 0.72, envMapIntensity: 0.55 }), { name: 'leaf', cut: true, vhead: 'uniform float uTime; attribute vec4 hub;', vert, frag: [['#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal; float faceDirection=1.;'], ['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.,.5)*.07*(1.-uNight);']] });
    const tm = patch(new THREE.MeshStandardMaterial({ map: bark, color: k === 'palm' ? 0xb5a48c : 0x8a7360, roughness: 0.95 }), { name: 'trunk', cut: true }), dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.4, side: THREE.DoubleSide });
    const o = { r: 4.6, top: k === 'palm' ? 9.6 : 6.6, shade: true }, L = new Field(scene, leaf, lm, list, { ...o, tint: true, depth: dm }), T = new Field(scene, trunk, tm, list, o);
    list.forEach((o, i) => { o.fs = [L, T]; o.i = i; _m.compose(_p.set(o.x, o.y, o.z), _q.setFromAxisAngle(_up, o.a), _s.set(o.s, o.s, o.s)); L.set(i, _m); T.set(i, _m); L.color(i, _c.set(greens[k][i % greens[k].length])); o.green = _c.toArray(); }); _s.set(1, 1, 1); }
}

function landmarks(scene, M) { // things that move: water, big wheel, cranes, ship, traffic-light lamps
  const dyn = {}; const w = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), M.water); w.rotation.x = -Math.PI / 2; w.position.y = -1.15; w.receiveShadow = true; scene.add(w);
  const paint = (g, c) => { const k = col(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(k, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; };
  const bx = (w2, h, d, x, y, z, c, rz = 0) => { const g = new THREE.BoxGeometry(w2, h, d); g.rotateZ(rz); g.translate(x, y, z); return paint(g, c); };
  // big wheel on the pier: rim in the x-y plane so it faces the camera
  { const R = 10, parts = []; for (const z of [-1.1, 1.1]) { const t = new THREE.TorusGeometry(R, 0.16, 6, 48); t.translate(0, 0, z); parts.push(paint(t, 0xf4eee2)); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI; const g = new THREE.BoxGeometry(R * 2, 0.1, 0.1); g.rotateZ(a); g.translate(0, 0, z); parts.push(paint(g, 0xe8e0d2)); } }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const g = new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5); g.rotateX(Math.PI / 2); g.translate(Math.cos(a) * R, Math.sin(a) * R, 0); parts.push(paint(g, 0x9a9a9a)); }
    const wheel = new THREE.Mesh(mergeGeometries(parts), M.prop); wheel.castShadow = true; const hub = new THREE.Group(); hub.position.set(286, 11.6, -4.5); hub.rotation.y = Math.PI / 4; hub.add(wheel); scene.add(hub);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 9, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 72); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; bulbs.setMatrixAt(i, _m.makeTranslation(Math.cos(a) * R, Math.sin(a) * R, 1.35)); bulbs.setColorAt(i, _c.setHSL(i % 24 / 24, 0.9, 0.6)); } wheel.add(bulbs);
    const cab = mergeGeometries([bx(1.5, 0.7, 1.3, 0, -1.5, 0, 0xffffff), bx(1.7, 0.1, 1.5, 0, -0.35, 0, 0xffffff), bx(0.06, 1, 0.06, -0.65, -0.8, 0.55, 0x888888), bx(0.06, 1, 0.06, 0.65, -0.8, 0.55, 0x888888)]), cabs = new THREE.InstancedMesh(cab, M.prop, 12); for (let i = 0; i < 12; i++) cabs.setColorAt(i, _c.set([0xe8574a, 0xf2b63c, 0x3fb0a4, 0x5a86d8][i % 4])); cabs.castShadow = true; hub.add(cabs);
    const legs = new THREE.Mesh(mergeGeometries([bx(0.45, 13, 0.45, -3.2, -5.6, 1.9, 0xf4eee2, -0.5), bx(0.45, 13, 0.45, 3.2, -5.6, 1.9, 0xf4eee2, 0.5), bx(0.45, 13, 0.45, -3.2, -5.6, -1.9, 0xf4eee2, -0.5), bx(0.45, 13, 0.45, 3.2, -5.6, -1.9, 0xf4eee2, 0.5), bx(0.9, 0.9, 4.6, 0, 0, 0, 0xd8503c)]), M.prop); legs.castShadow = true; hub.add(legs); colliders.push({ x0: 279, x1: 293, z0: -8, z1: -1.5, y: 0, h: 20 }); dyn.wheel = { wheel, cabs, bulbs, R }; }
  // the gator on the casino roof, and the bulbs that never stop running round the edge of the building
  { const [x, y, z] = spots.gator, [cx, cz] = [spots.casino[0], spots.casino[1]], m = new THREE.Mesh(gatorStatue(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.55, emissive: 0x6a4200, emissiveIntensity: 0.5 })); m.scale.setScalar(2.7); m.position.set(x - 0.9, y, z - 0.9); m.rotation.y = Math.PI / 4; m.castShadow = true; scene.add(m);
    const P2 = [], E = [[cx - 18.4, cz - 1.25, cx + 18.4, cz - 1.25, 6.1], [cx + 18.4, cz - 1.25, cx + 18.4, cz - 27, 6.1], [cx - 4.5, cz + 3.1, cx + 4.5, cz + 3.1, 4.65], [cx + 4.5, cz + 3.1, cx + 4.5, cz - 1.2, 4.65]]; for (const [a, b, c, d, h] of E) { const n = Math.round(Math.hypot(c - a, d - b) / 0.62); for (let i = 0; i <= n; i++) P2.push([a + (c - a) * i / n, h, b + (d - b) * i / n]); } const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 9, 6), patch(new THREE.MeshBasicMaterial({ color: 0xffffff }), { name: 'bulb', cut: true }), P2.length); P2.forEach((p, i) => { bulbs.setMatrixAt(i, _m.makeTranslation(...p)); bulbs.setColorAt(i, _c.set(0xffffff)); }); bulbs.computeBoundingSphere(); scene.add(bulbs); dyn.chase = { bulbs, n: P2.length, step: -1 }; }
  // dock cranes and a cargo ship
  for (const x of [-120, 95]) { const c = 0xd8663a, g = [bx(0.9, 17, 0.9, -5, 8.5, 0, c), bx(0.9, 17, 0.9, 5, 8.5, 0, c), bx(0.9, 17, 0.9, -5, 8.5, 9, c), bx(0.9, 17, 0.9, 5, 8.5, 9, c), bx(11, 0.8, 0.8, 0, 14.5, 0, c), bx(11, 0.8, 0.8, 0, 14.5, 9, c), bx(1, 1, 9, -5, 16.7, 4.5, c), bx(1, 1, 9, 5, 16.7, 4.5, c), bx(1.1, 1.3, 40, 0, 18, 12, c), bx(3, 2.4, 3, 0, 16.4, 9, 0xf0ead8), bx(0.1, 6, 0.1, 0, 14.5, 24, 0x222222), bx(3, 0.4, 2.4, 0, 11.4, 24, 0xe8c33a)]; const m = new THREE.Mesh(mergeGeometries(g), M.prop); m.position.set(x, 0.16, 235); m.castShadow = m.receiveShadow = true; scene.add(m); for (const [a, b] of [[-5, 0], [5, 0], [-5, 9], [5, 9]]) colliders.push({ x0: x + a - 0.5, x1: x + a + 0.5, z0: 235 + b - 0.5, z1: 235 + b + 0.5, y: 0, h: 17 }); }
  { const g = [bx(74, 5, 15, 0, 1, 0, 0x2b3a4a), bx(74, 1, 15.2, 0, -1.4, 0, 0x9c3a2c), bx(10, 9, 12, -30, 7.5, 0, 0xf0ebdf), bx(10.2, 1.2, 12.2, -30, 10, 0, 0x26323c), bx(3, 5, 3, -33, 14, 0, 0xd8663a)]; for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) for (let h = 0; h < 1 + ((i * 7 + k * 5) % 3); h++) g.push(bx(5.8, 2.5, 2.5, -20 + i * 6.2, 4.9 + h * 2.6, -4.2 + k * 2.8, CONT[(i * 3 + k * 5 + h) % 7])); const m = new THREE.Mesh(mergeGeometries(g), M.prop); m.position.set(20, -0.6, 259); m.castShadow = m.receiveShadow = true; scene.add(m); dyn.ship = m; }
  // little lights: signals in four phase groups, red aviation beacons and lamp heads, all glowing on their own
  const bead = new THREE.SphereGeometry(0.17, 14, 10), bulb = (o) => new THREE.MeshBasicMaterial({ color: 0xffffff, ...o }), pin = lampsRed.map(([x, y, z]) => ({ x, y, z }));
  for (const p of PROPS.signal.list) { const i = Math.round((p.x - ORG) / P), j = Math.round((p.z - ORG) / P), axis = Math.round(p.a / (Math.PI / 2)) % 2; p.grp = ((i + j) % 2) * 2 + axis; }
  dyn.signals = new Field(scene, bead, bulb(), PROPS.signal.list.flatMap((p) => [p, p]), { r: 3.2, top: 5, tint: true, receive: false }); dyn.lit = []; PROPS.signal.list.forEach((p, i) => { p.sf = dyn.signals; p.si = i * 2; setSignal(p, true); });
  dyn.beacons = new Field(scene, bead, bulb({ color: 0xff2a1a }), pin, { r: 1, top: 60, receive: false }); pin.forEach((p, i) => dyn.beacons.set(i, _m.makeTranslation(p.x, p.y, p.z)));
  dyn.lampHeads = new Field(scene, new THREE.BoxGeometry(0.26, 0.04, 0.6), bulb(), PROPS.lamp.list, { r: 2.4, top: 6.2, receive: false }); for (const p of PROPS.lamp.list) setLampHead(dyn, p, true);
  return dyn;
}
/** move one tree (used when a car flattens it) */
export function setTree(k, i, rx, rz, sink = 0) { const o = trees[k][i]; _q.setFromAxisAngle(_p.set(Math.cos(rz), 0, -Math.sin(rz)), rx); const q2 = new THREE.Quaternion().setFromAxisAngle(_up, o.a); _q.multiply(q2); _m.compose(_p.set(o.x, o.y - sink, o.z), _q, _s.set(o.s, o.s, o.s)); _s.set(1, 1, 1); for (const f of o.fs) f.set(i, _m); }
export function setProp(p, x, y, z, rx, ry, rz, s = 1) { _q.setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')); _m.compose(_p.set(x, y, z), _q, _s.set(s, s, s)); _s.set(1, 1, 1); p.field.set(p.n, _m); }
export function setLampHead(dyn, p, on) { if (on) _m.compose(_p.set(p.x + Math.sin(p.a) * 1.8, p.y + 5.88, p.z + Math.cos(p.a) * 1.8), _q.setFromAxisAngle(_up, p.a), _s); else _m.makeScale(0, 0, 0); dyn.lampHeads.set(p.n, _m); }
export function setSignal(p, on) { for (const [k, y, f] of [[0, 4.65, 2.68], [1, 3.15, 0.42]]) { on ? _m.makeTranslation(p.x + Math.sin(p.a) * f, p.y + y, p.z + Math.cos(p.a) * f) : _m.makeScale(0, 0, 0); p.sf.set(p.si + k, _m); } }
const SIG = { g: new THREE.Color(0.1, 2.2, 0.6), y: new THREE.Color(2.6, 1.5, 0.1), r: new THREE.Color(2.8, 0.15, 0.1) };
export const CYCLE = 18;
/** phase for a signal group: axis 1 heads (facing along x roads) alternate with axis 0 */
export function phase(i, j, alongX, t) { const g = (t + ((i + j) % 2) * CYCLE / 2) % CYCLE, u = alongX ? g : (g + CYCLE / 2) % CYCLE; return u < CYCLE / 2 - 3 ? 'g' : u < CYCLE / 2 - 1.2 ? 'y' : 'r'; }
export function animateCity(dyn, t, dt) {
  const { wheel, cabs, bulbs, R } = dyn.wheel; if (Math.abs(VIEW.x - 286) + Math.abs(VIEW.z) < 160) { wheel.rotation.z = t * 0.12; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * 0.12; cabs.setMatrixAt(i, _m.makeTranslation(Math.cos(a) * R, Math.sin(a) * R, 0)); } cabs.instanceMatrix.needsUpdate = true; }
  const n = U.uNight.value; bulbs.material.color.setScalar(0.5 + n * (2 + Math.sin(t * 4))); dyn.lampHeads.mesh.material.color.setRGB(0.8 + n * 5, 0.75 + n * 3.4, 0.65 + n * 1.7); dyn.beacons.mesh.material.color.setRGB(0.3 + 3 * Math.max(0, Math.sin(t * 2.4)) * (0.3 + n), 0.02, 0.02); dyn.ship.position.y = -0.6 + Math.sin(t * 0.5) * 0.12;
  { const H = dyn.chase, q = Math.floor(t * 7); if (q !== H.step && Math.abs(VIEW.x - 180) + Math.abs(VIEW.z) < 90) { H.step = q; for (let i = 0; i < H.n; i++) { const on = (i + q) % 4 < 2; H.bulbs.setColorAt(i, _c.setRGB(on ? 1.2 + n * 1.6 : 0.45, on ? 0.85 + n * 0.9 : 0.25, on ? 0.3 + n * 0.1 : 0.12)); } H.bulbs.instanceColor.needsUpdate = true; } }
  for (let k = 0; k < 4; k++) { const c = phase(k >> 1, 0, !(k & 1), t); if (dyn.lit[k] === c) continue; dyn.lit[k] = c; for (const p of PROPS.signal.list) if (p.grp === k) { p.sf.color(p.si, SIG[c]); p.sf.color(p.si + 1, SIG[c]); } }
}
