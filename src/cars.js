// Vehicle models. Each body is lofted from a side profile + plan curve, then merged into one instanced mesh:
// vertex colour + aMat (roughness, metalness, paint mask, light id) means one draw call per model.
import * as THREE from 'three';
import { patch, U } from './gfx.js';
import { mergeGeometries, toCreasedNormals } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { beam, glow } from './textures.js';
import { clamp, lerp } from './util.js';
import { carKit, kitKey, NEON } from './carkit.js';
import { LOOK } from './custom.js';

const CAP = 34; // instances per model
const interp = (pts, z) => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (z - a) / (c - a); } return pts[pts.length - 1][1]; };

/* light ids: 1 head, 2 tail, 3 siren red, 4 siren blue, 5 always on */
export class Parts {
  constructor() { this.g = []; }
  add(g, color, { r = 0.5, m = 0, paint = 0, light = 0 } = {}) {
    g = g.index ? g.toNonIndexed() : g; if (!g.attributes.normal) g.computeVertexNormals(); for (const k in g.attributes) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const c = new THREE.Color(color), n = g.attributes.position.count, ca = new Float32Array(n * 3), ma = new Float32Array(n * 4); for (let i = 0; i < n; i++) { ca.set([c.r, c.g, c.b], i * 3); ma.set([r, m, paint, light], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(ma, 4)); this.g.push(g); return this;
  }
  box(w, h, d, x, y, z, color, o, rx = 0) { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return this.add(g, color, o); }
  sides(w, h, d, x, y, z, color, o, rx) { this.box(w, h, d, x, y, z, color, o, rx); return this.box(w, h, d, -x, y, z, color, o, rx); }
  geo() { return mergeGeometries(this.g); }
}
export const PAINT = { r: 0.32, m: 0.35, paint: 1 }, GLASS = { r: 0.05, m: 0.85 }, TRIM = { r: 0.6, m: 0.1 }, CHROME = { r: 0.18, m: 1 }, RUB = { r: 0.9 };

function loft(stations, sect) { // stations z[], sect(z)->[[x,y],...] from bottom right edge, over the top, to bottom left
  const pos = [], rows = stations.map((z) => sect(z).map(([x, y]) => [x, y, z])), n = rows[0].length, tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j + 1], d = rows[i + 1][j]; tri(a, b, c); tri(a, c, d); }
  const capf = (row, flip) => { const m = [0, row.reduce((s, p) => s + p[1], 0) / n, row[0][2]]; for (let j = 0; j < n - 1; j++) flip ? tri(m, row[j + 1], row[j]) : tri(m, row[j], row[j + 1]); }; capf(rows[0], true); capf(rows[rows.length - 1], false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeBoundingBox();
  // orient outward: check signed volume
  let v = 0; for (let i = 0; i < pos.length; i += 9) { const [a, b, c, d, e, f, g2, h, k] = pos.slice(i, i + 9); v += a * (e * k - f * h) - b * (d * k - f * g2) + c * (d * h - e * g2); } if (v < 0) for (let i = 0; i < pos.length; i += 9) for (let j = 0; j < 3; j++) { const t = pos[i + 3 + j]; pos[i + 3 + j] = pos[i + 6 + j]; pos[i + 6 + j] = t; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return toCreasedNormals(g, 0.62);
}
const zs = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

function carBody(s) {
  const P = new Parts(), L = s.L / 2, W = s.W / 2, y0 = s.clear, deck = s.deck; // deck: [[z,y]...] rear -> front, body top line
  const wid = (z) => W * (1 - (s.pinch ?? 0.13) * Math.pow(Math.abs(z) / L, 5)); // rounded plan at both ends
  const lowY = (z) => y0 + 0.13 * Math.pow(Math.abs(z) / L, 8);
  P.add(loft(zs(-L, L, 26), (z) => { const w = wid(z), t = interp(deck, z), b = lowY(z), belt = lerp(b, t, 0.62), tw = w * (s.tumble ?? 0.9); return [[w * 0.93, b], [w, b + 0.12], [w * 1.005, belt], [w * 0.985, t - 0.075], [tw, t], [tw * 0.5, t + (s.crown ?? 0.035)], [-tw * 0.5, t + (s.crown ?? 0.035)], [-tw, t], [-w * 0.985, t - 0.075], [-w * 1.005, belt], [-w, b + 0.12], [-w * 0.93, b]]; }), 0xffffff, PAINT);
  // greenhouse: glass loft, painted roof cap and pillars
  const c = s.cab; if (c) { const [zr, zrt, zft, zf] = c.z, yb = (z) => interp(deck, z) - 0.02, H = c.h, wb = W * (c.wb ?? 0.88), wt = W * (c.wt ?? 0.7);
    const top = (z) => z < zrt ? lerp(yb(zr), H, clamp((z - zr) / (zrt - zr), 0, 1)) : z > zft ? lerp(H, yb(zf), clamp((z - zft) / (zf - zft), 0, 1)) : H + 0.03 * Math.sin(Math.PI * (z - zrt) / (zft - zrt));
    const st = [zr, lerp(zr, zrt, 0.5), zrt, ...zs(zrt, zft, 4).slice(1, -1), zft, lerp(zft, zf, 0.5), zf], half = (z, y) => lerp(wb, wt, clamp((y - yb(0)) / (H - yb(0)), 0, 1));
    P.add(loft(st, (z) => { const t = Math.max(top(z), yb(z) + 0.005), w = half(z, t); return [[wb, yb(z)], [w, t - 0.02], [w * 0.92, t], [-w * 0.92, t], [-w, t - 0.02], [-wb, yb(z)]]; }), 0x46545f, GLASS);
    P.add(loft(zs(zrt - 0.05, zft + 0.05, 6), (z) => { const t = H + 0.035 * Math.sin(Math.PI * clamp((z - zrt) / (zft - zrt), 0, 1)), w = wt * 1.02; return [[w, t - 0.035], [w * 0.97, t + 0.025], [w * 0.6, t + 0.045], [-w * 0.6, t + 0.045], [-w * 0.97, t + 0.025], [-w, t - 0.035]]; }), 0xffffff, PAINT);
    const strut = (za, ya, xa, zb, yb2, xb, w = 0.075, col = 0xffffff, o = PAINT) => { for (const q of [1, -1]) { const a = new THREE.Vector3(xa * q, ya, za), b = new THREE.Vector3(xb * q, yb2, zb), g = new THREE.BoxGeometry(0.045, a.distanceTo(b), w); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); P.add(g, col, o); } };
    strut(zf, yb(zf), wb * 0.985, zft, H, wt); strut(zr, yb(zr), wb * 0.985, zrt, H, wt, c.fat ?? 0.14); for (const m of c.pill ?? [lerp(zrt, zft, 0.48)]) strut(m, yb(m), wb, m, H, wt, 0.09, 0x111316, TRIM); if (c.solidRear) P.box(wb * 1.9, H - yb(zr) - 0.1, 0.02, 0, (H + yb(zr)) / 2, zr - 0.01, 0xffffff, PAINT);
    P.sides(0.2, 0.13, 0.1, W * 0.98, yb(zf) + 0.12, zf - 0.32, 0xffffff, PAINT); } // mirrors
  // wheel arches, sills, bumpers, shut lines, handles
  for (const z of s.axles) for (const q of [1, -1]) { const g = new THREE.CircleGeometry(s.R * 1.19, 18, 0, Math.PI); g.rotateY(q * Math.PI / 2); g.translate(q * (wid(z) * 1.005 + 0.012), s.R * 0.94, z); P.add(g, 0x060607, RUB); const f = new THREE.TorusGeometry(s.R * 1.2, 0.045, 5, 16, Math.PI); f.rotateY(Math.PI / 2); f.translate(q * wid(z) * 1.0, s.R * 0.94, z); P.add(f, s.flare ?? 0xffffff, s.flare ? TRIM : PAINT); }
  P.sides(0.05, 0.14, s.axles[1] - s.axles[0] - s.R * 2.4, W * 0.985, y0 + 0.07, (s.axles[0] + s.axles[1]) / 2, 0x15161a, TRIM);
  const fy = interp(deck, L), ry = interp(deck, -L);
  P.box(W * 1.72, 0.17, 0.14, 0, y0 + 0.17, L - 0.0, s.bump ?? 0x17181b, TRIM).box(W * 1.72, 0.17, 0.14, 0, y0 + 0.19, -L + 0.0, s.bump ?? 0x17181b, TRIM);
  P.box(W * (s.grille ?? 0.95), (fy - y0) * 0.34, 0.05, 0, lerp(y0, fy, 0.62), L + 0.005, 0x0b0c0e, CHROME).box(W * (s.grille ?? 0.95) * 0.96, 0.025, 0.07, 0, lerp(y0, fy, 0.62), L + 0.01, 0xc8ccd0, CHROME);
  P.sides(s.lampW ?? 0.36, s.lampH ?? 0.15, 0.09, W * 0.7, fy - 0.14, L - 0.02, 0xf4f6ff, { r: 0.1, light: 1 }); P.sides(s.tailW ?? 0.4, s.tailH ?? 0.13, 0.07, W * 0.66, ry - 0.15, -L + 0.0, 0xc01818, { r: 0.2, light: 2 });
  P.box(0.5, 0.13, 0.03, 0, y0 + 0.34, -L - 0.02, 0xe9e4d4, TRIM);
  if (s.doors !== 0) for (const z of s.lines ?? [0.62, -0.38, -1.05]) P.sides(0.012, 0.42, 0.018, W * 1.0, y0 + 0.42, z, 0x0a0a0c, RUB); for (const z of s.handles ?? [-0.15, -0.85]) P.sides(0.03, 0.03, 0.17, W * 1.005, interp(deck, 0) - 0.2, z, 0xc8ccd0, CHROME);
  if (s.hoodLine !== 0 && c) P.box(W * 1.5, 0.012, 0.02, 0, interp(deck, c.z[3] + 0.12) + 0.03, c.z[3] + 0.12, 0x0a0a0c, RUB);
  s.extra?.(P, { W, L, H: c?.h, deck: (z) => interp(deck, z), y0 }); return P.geo();
}
const spoiler = (P, { W, L, deck }) => { P.box(W * 1.75, 0.05, 0.3, 0, deck(-L) + 0.26, -L + 0.2, 0xffffff, PAINT); P.sides(0.05, 0.24, 0.18, W * 0.62, deck(-L) + 0.12, -L + 0.22, 0x15161a, TRIM); };
const stripes = (P, { W, L, H, deck }) => { for (const q of [-0.2, 0.2]) { for (const z of zs(0.75, L - 0.1, 5).slice(0, -1)) { const d = (L - 0.85) / 5; P.box(0.2, 0.02, d + 0.03, q, (deck(z) + deck(z + d)) / 2 + 0.042, z + d / 2, 0xf4f0e6, { r: 0.35 }, Math.atan2(deck(z) - deck(z + d), d)); } P.box(0.2, 0.02, 1.0, q, H + 0.085, -0.35, 0xf4f0e6, { r: 0.35 }); } };

// deck lines run rear -> front
const SED = { L: 4.7, W: 1.86, R: 0.34, clear: 0.2, deck: [[-2.35, 0.84], [-1.9, 0.95], [-1.3, 0.98], [0.9, 0.96], [1.9, 0.82], [2.35, 0.7]], axles: [-1.42, 1.42], cab: { z: [-1.75, -0.95, 0.35, 1.05], h: 1.43 } };
export const MODELS = {
  sedan: { ...SED, name: 'Marlin', mass: 1.3, hp: 100, acc: 15, top: 27, grip: 7.5, price: 400, colors: [0xb9bec4, 0x23272d, 0x7c2d2a, 0x2f4d6b, 0xd9d4c6, 0x4f5d4d] },
  hatch: { L: 4.0, W: 1.78, R: 0.32, clear: 0.2, deck: [[-2, 0.86], [-1.7, 0.96], [0.9, 0.93], [1.6, 0.8], [2, 0.68]], axles: [-1.25, 1.22], cab: { z: [-1.95, -1.45, 0.2, 0.98], h: 1.46, fat: 0.3 }, name: 'Pico', mass: 1.0, hp: 85, acc: 15, top: 25, grip: 8.2, price: 300, colors: [0xe0b23a, 0x3f9b92, 0xd4573f, 0xe8e4da, 0x6f9fc9, 0x9b4f6d] },
  muscle: { ...SED, L: 4.85, W: 1.95, R: 0.37, clear: 0.19, deck: [[-2.42, 0.88], [-2, 0.97], [-1.2, 0.95], [0.6, 0.95], [1.7, 0.88], [2.42, 0.78]], axles: [-1.45, 1.5], cab: { z: [-1.95, -0.95, 0.05, 0.75], h: 1.34, wt: 0.68, fat: 0.24, pill: [-0.45] }, lampW: 0.3, tailW: 0.62, grille: 1.5, lines: [0.45, -0.75], handles: [-0.55], extra: stripes, name: 'Brawler', mass: 1.5, hp: 120, acc: 21, top: 33, grip: 6.0, price: 1200, colors: [0xa8231c, 0x1d3a73, 0x1b1c1e, 0xd8701e, 0x2f5a35] },
  sport: { L: 4.45, W: 1.98, R: 0.35, clear: 0.14, deck: [[-2.22, 0.86], [-1.8, 0.92], [-0.9, 0.88], [0.7, 0.8], [1.6, 0.68], [2.22, 0.5]], axles: [-1.32, 1.36], pinch: 0.17, cab: { z: [-1.75, -0.6, 0.1, 1.05], h: 1.16, wt: 0.62, fat: 0.2, pill: [-0.35] }, lampW: 0.46, lampH: 0.08, tailW: 0.6, tailH: 0.07, grille: 1.1, lines: [0.6, -0.62], handles: [-0.45], hoodLine: 0, extra: (P, k) => { spoiler(P, k); P.sides(0.06, 0.22, 0.5, k.W * 0.99, 0.56, -0.95, 0x0c0d0f, RUB); }, name: 'Vantage GT', mass: 1.2, hp: 95, acc: 25, top: 39, grip: 8.6, price: 2600, colors: [0xe8b414, 0xc9281f, 0x1f8a83, 0xf0eee8, 0x6b2fa0, 0xe8641e] },
  suv: { L: 4.85, W: 2.0, R: 0.4, clear: 0.28, deck: [[-2.42, 1.08], [-2.2, 1.14], [1.0, 1.12], [2.0, 1.04], [2.42, 0.92]], axles: [-1.45, 1.5], cab: { z: [-2.36, -2.05, 0.35, 1.1], h: 1.82, wt: 0.78, fat: 0.16, pill: [-1.25, -0.35] }, bump: 0x24262a, flare: 0x17181b, extra: (P, { W, H }) => { P.sides(0.05, 0.05, 2.1, W * 0.66, H + 0.1, -0.85, 0x15161a, TRIM); }, name: 'Bastion', mass: 1.9, hp: 150, acc: 15, top: 28, grip: 7.0, price: 1100, colors: [0x1b1d20, 0xe6e2d8, 0x3c4a3a, 0x54606c, 0x5b2a26] },
  pickup: { L: 5.2, W: 1.98, R: 0.41, clear: 0.3, deck: [[-2.6, 1.05], [0.0, 1.06], [1.3, 1.06], [2.2, 1.0], [2.6, 0.9]], axles: [-1.6, 1.62], cab: { z: [-0.65, -0.45, 0.65, 1.3], h: 1.78, wt: 0.76 }, flare: 0x17181b, extra: (P, { W }) => { P.box(W * 1.72, 0.03, 1.72, 0, 1.1, -1.66, 0x131416, RUB); P.sides(0.12, 0.16, 1.9, W * 0.86, 1.13, -1.66, 0xffffff, PAINT); P.box(W * 1.8, 0.16, 0.1, 0, 1.13, -2.55, 0xffffff, PAINT); P.box(0.7, 0.4, 0.5, 0.3, 1.3, -1.2, 0xa87c4c, RUB); }, name: 'Hauler', mass: 1.8, hp: 140, acc: 15, top: 27, grip: 6.6, price: 700, colors: [0x9a3a2a, 0x3b5a78, 0xd8d2c2, 0x4b5148] },
  van: { L: 5.1, W: 2.05, R: 0.36, clear: 0.24, deck: [[-2.55, 1.15], [1.35, 1.15], [2.1, 1.05], [2.55, 0.85]], axles: [-1.55, 1.6], cab: { z: [0.7, 0.82, 1.15, 1.95], h: 2.05, wt: 0.84, pill: [] }, lines: [0.6, -0.6], handles: [0.3], extra: (P, { W }) => { const b = loft([-2.52, -2.3, 0.6, 0.86], (z) => { const t = z < -2.4 ? 2.06 : 2.13, w = W * 0.95; return [[w, 1.1], [w * 0.98, t - 0.14], [w * 0.88, t], [-w * 0.88, t], [-w * 0.98, t - 0.14], [-w, 1.1]]; }); P.add(b, 0xffffff, PAINT); P.box(0.02, 1.5, 0.03, 0, 1.3, -2.56, 0x0a0a0c, RUB); P.sides(0.012, 0.9, 0.02, W * 0.965, 1.5, -0.6, 0x0a0a0c, RUB); P.sides(0.02, 0.5, 1.3, W * 0.955, 1.62, -1.5, 0xd8563f, { r: 0.5 }); }, name: 'Courier', mass: 2.0, hp: 150, acc: 12, top: 23, grip: 6.4, price: 600, colors: [0xe9e6dd, 0x6a8fa8, 0xd8b45a, 0x8a8f8a] },
  taxi: { ...SED, name: 'Cab', mass: 1.3, hp: 110, acc: 16, top: 28, grip: 7.6, price: 450, colors: [0xf0b41c], extra: (P, { W, H }) => { P.box(0.75, 0.2, 0.26, 0, H + 0.16, -0.3, 0xfff1c0, { r: 0.4, light: 5 }); for (let i = 0; i < 14; i++) P.sides(0.015, 0.09, 0.13, W * 1.012, 0.62 + (i % 2) * 0.09, -0.95 + i * 0.13, 0x101010, RUB); } },
  police: { ...SED, L: 4.85, deck: [[-2.42, 0.86], [-1.95, 0.97], [-1.3, 1.0], [0.9, 0.98], [1.95, 0.86], [2.42, 0.74]], name: 'Interceptor', mass: 1.6, hp: 120, acc: 21, top: 33, grip: 8.0, price: 900, colors: [0x14171c], extra: (P, { W, H, L }) => { P.box(1.1, 0.07, 0.3, 0, H + 0.1, -0.3, 0x1a1c20, TRIM); for (const [x, c, l] of [[0.33, 0xff2a2a, 3], [-0.33, 0x2a5aff, 4]]) P.box(0.42, 0.13, 0.26, x, H + 0.19, -0.3, c, { r: 0.2, light: l }); P.sides(0.02, 0.5, 1.75, W * 1.004, 0.66, -0.2, 0xf4f4f0, { r: 0.35, m: 0.1 }); P.box(W * 1.35, 0.42, 0.09, 0, 0.55, L + 0.12, 0x101114, TRIM); P.box(W * 1.2, 0.025, 1.2, 0, H + 0.04, -0.3, 0xf4f4f0, { r: 0.35 }); } },
  swat: { L: 5.8, W: 2.35, R: 0.5, clear: 0.36, deck: [[-2.9, 1.3], [1.4, 1.3], [2.4, 1.25], [2.9, 1.05]], axles: [-1.75, 1.8], cab: { z: [0.75, 0.9, 1.35, 1.85], h: 2.2, wt: 0.86, pill: [] }, lines: [0.4], handles: [0.2], extra: (P, { W }) => { P.add(loft([-2.86, -2.7, 0.7, 0.95], (z) => { const w = W * 0.95, t = 2.34; return [[w, 1.25], [w * 0.98, t - 0.2], [w * 0.84, t], [-w * 0.84, t], [-w * 0.98, t - 0.2], [-w, 1.25]]; }), 0xffffff, PAINT); for (const [x, c, l] of [[0.6, 0xff2a2a, 3], [-0.6, 0x2a5aff, 4]]) P.box(0.5, 0.14, 0.25, x, 2.42, 0.6, c, { r: 0.2, light: l }); P.sides(0.03, 0.28, 0.6, W * 0.96, 1.85, -0.6, 0x46545f, GLASS).sides(0.03, 0.28, 0.6, W * 0.96, 1.85, -1.8, 0x46545f, GLASS); P.box(W * 1.75, 0.5, 0.14, 0, 0.75, 3.0, 0x0d0e10, TRIM); P.sides(0.03, 0.16, 2.4, W * 1.006, 1.05, -0.8, 0xf0f0ea, { r: 0.4 }); }, name: 'Riot Van', mass: 4, hp: 320, acc: 14, top: 26, grip: 6.5, price: 1500, colors: [0x232a34] },
  armored: { L: 6, W: 2.4, R: 0.5, clear: 0.36, deck: [[-3, 1.3], [1.5, 1.3], [2.5, 1.2], [3, 1.05]], axles: [-1.85, 1.9], cab: { z: [0.85, 1.0, 1.4, 1.95], h: 2.2, wt: 0.86, pill: [] }, lines: [0.5], handles: [0.3], extra: (P, { W }) => { P.add(loft([-2.96, -2.8, 0.8, 1.05], () => { const w = W * 0.97, t = 2.55; return [[w, 1.25], [w * 0.99, t - 0.12], [w * 0.92, t], [-w * 0.92, t], [-w * 0.99, t - 0.12], [-w, 1.25]]; }), 0xffffff, PAINT); P.sides(0.03, 0.42, 3.3, W * 0.985, 1.75, -1.1, 0xd8a43c, { r: 0.3, m: 0.7 }); for (const z of [-2.6, -1.1, 0.4]) P.sides(0.05, 1.2, 0.07, W * 0.985, 1.85, z, 0x3c4248, CHROME); }, name: 'Bullion Truck', mass: 5, hp: 260, acc: 10, top: 21, grip: 6.2, price: 0, colors: [0x5a6a62] },
  bus: { L: 9.6, W: 2.5, R: 0.5, clear: 0.32, deck: [[-4.8, 1.2], [4.8, 1.2]], axles: [-2.9, 3.1], pinch: 0.05, lines: [], handles: [], doors: 0, lampW: 0.4, extra: (P, { W }) => { P.add(loft([-4.76, -4.6, 4.5, 4.78], (z) => { const w = W * 0.97, t = Math.abs(z) > 4.65 ? 2.8 : 2.95; return [[w, 1.15], [w * 0.99, t - 0.18], [w * 0.9, t], [-w * 0.9, t], [-w * 0.99, t - 0.18], [-w, 1.15]]; }), 0xffffff, PAINT); for (let i = 0; i < 7; i++) P.sides(0.02, 0.85, 1.08, W * 0.985, 2.02, -3.9 + i * 1.22, 0x46545f, GLASS); P.box(W * 1.75, 1.15, 0.05, 0, 2.0, 4.79, 0x46545f, GLASS).box(W * 1.6, 0.8, 0.05, 0, 2.05, -4.78, 0x46545f, GLASS); P.box(1.5, 0.26, 0.05, 0, 2.7, 4.8, 0xffb028, { r: 0.4, light: 5 }); P.sides(0.02, 0.28, 9.2, W * 1.0, 0.98, 0, 0xf4eee0, { r: 0.4 }); for (const z of [-2, 1.5]) P.box(1.5, 0.28, 1.8, 0, 3.08, z, 0xd8d6cf, TRIM); }, name: 'City Bus', mass: 7, hp: 340, acc: 9, top: 19, grip: 5.5, price: 900, colors: [0x2f8a86, 0xc8563a] },
};
for (const k in MODELS) { const m = MODELS[k]; m.id = k; m.hw = m.W / 2; m.hl = m.L / 2; }

/** height of the bodywork at z */
export const deckOf = (m, z) => interp(m.deck, z);

function wheelGeo() { // unit radius, width 1, axle along x, outer face on +x
  const P = new Parts(); const t = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true); t.rotateZ(Math.PI / 2); P.add(t, 0x121214, RUB); for (const q of [1, -1]) { const s = new THREE.RingGeometry(0.66, 1, 20); s.rotateY(q * Math.PI / 2); s.translate(q * 0.5, 0, 0); P.add(s, 0x18181a, RUB); }
  const d = new THREE.CircleGeometry(0.67, 20); d.rotateY(Math.PI / 2); d.translate(0.36, 0, 0); P.add(d, 0x2a2c30, CHROME); const r = new THREE.CylinderGeometry(0.67, 0.67, 0.16, 20, 1, true); r.rotateZ(Math.PI / 2); r.scale(1, 1, 1); r.translate(0.43, 0, 0); const RIM = { ...CHROME, paint: 1 }; P.add(r, 0x9aa0a6, RIM);
  for (let i = 0; i < 5; i++) { const b = new THREE.BoxGeometry(0.1, 0.66, 0.17); b.translate(0.45, 0.32, 0); b.rotateX(i / 5 * Math.PI * 2); P.add(b, 0xc4c9ce, RIM); } const h = new THREE.CylinderGeometry(0.14, 0.14, 0.14, 10); h.rotateZ(Math.PI / 2); h.translate(0.46, 0, 0); P.add(h, 0xd8dce0, RIM); return P.geo();
}

export class CarRenderer {
  /** few: a small set with only the bodies it is asked for */
  constructor(scene, few) {
    this.scene = scene; this.m = {}; this.kits = new Map(); this.few = !!few; this.dummy = new THREE.Object3D(); this.mat = this.material(); this._m = new THREE.Matrix4(); this._w = new THREE.Matrix4(); this._c = new THREE.Color();
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); void depth;
    if (!few) for (const k in MODELS) this.inst(k, carBody(MODELS[k]), CAP);
    this.wheels = this.inst('wheel', wheelGeo(), few === true ? 8 : few || CAP * 10); this.wheels.mesh.castShadow = false;
    const bm = new THREE.MeshBasicMaterial({ map: beam(), color: 0xffe9c0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide }), bg = new THREE.PlaneGeometry(5.6, 13); bg.rotateX(-Math.PI / 2); bg.rotateY(Math.PI); bg.translate(0, 0.07, 6.5); this.beams = new THREE.InstancedMesh(bg, bm, 80); this.beams.frustumCulled = false; this.beams.renderOrder = 2; scene.add(this.beams); this.beamMat = bm;
    // soft contact shadow keeps cars planted
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); this.blob = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: glow(), color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 160); this.blob.frustumCulled = false; this.blob.renderOrder = 1; scene.add(this.blob);
    const gg = new THREE.PlaneGeometry(1, 1); this.glows = new THREE.InstancedMesh(gg, new THREE.MeshBasicMaterial({ map: glow(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 200); this.glows.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(600), 3); this.glows.frustumCulled = false; this.glows.renderOrder = 6; scene.add(this.glows);
  }
  material() {
    return patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5 }), { name: 'car', vhead: 'attribute vec4 aMat; varying vec4 vMat; attribute vec4 aState; varying vec4 vState;', vert: [['#include <color_vertex>', /* glsl */`
        vColor=vec4(1.); vColor.rgb=color; vMat=aMat; vState=aState;
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb=mix(color,color*instanceColor.rgb,aMat.z);
        #endif`]], head: 'varying vec4 vMat; varying vec4 vState;', frag: [
      ['#include <color_fragment>', 'diffuseColor.rgb*=vColor.rgb; float fin=floor((vState.w+.01)*.5), burnt=vState.w-fin*2., coat=vMat.z*(1.-burnt)*step(.5,1.-vMat.w); vec3 vd=normalize(vViewPosition); float rim=1.-abs(dot(normalize(vNormal),vd)); if(fin>2.5&&fin<3.5) diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.gbr*1.25+.06,coat*smoothstep(.15,.85,rim)); if(fin>3.5) diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.15+.12,coat); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02)+.03*hash12(floor(vWPos.xz*9.)),burnt);'],
      ['#include <roughnessmap_fragment>', 'float fr=fin<.5?vMat.x:fin<1.5?.78:fin<2.5?.3:fin<3.5?.24:.05; float roughnessFactor=mix(mix(vMat.x,fr,coat),.95,burnt);'], ['#include <metalnessmap_fragment>', 'float fm=fin<.5?vMat.y:fin<1.5?.05:fin<2.5?.9:fin<3.5?.6:1.; float metalnessFactor=mix(vMat.y,fm,coat)*(1.-burnt);'],
      ['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat*=vMat.z*(1.-burnt)*(fin>.5&&fin<1.5?0.:1.);'],
      ['#include <emissivemap_fragment>', /* glsl */`{ float id=vMat.w; vec3 e=vec3(0.); float fl=step(.5,fract(uTime*2.6));
        if(id>4.5) e=vColor.rgb*(.15+uNight*1.6); else if(id>3.5) e=vec3(.1,.35,1.)*vState.z*(1.-fl)*9.; else if(id>2.5) e=vec3(1.,.06,.04)*vState.z*fl*9.; else if(id>1.5) e=vec3(1.,.05,.03)*(vState.x*.9+vState.y*4.5); else if(id>.5) e=vec3(1.,.93,.78)*vState.x*5.;
        totalEmissiveRadiance+=e*(1.-burnt); }`]] });
  }
  inst(key, g, cap) { const st = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); st.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aState', st); const m = new THREE.InstancedMesh(g, this.mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.scene.add(m); this.m[key] = { mesh: m, st, cap }; return this.m[key]; }

  /** the mesh with everything bolted on to this car. Rebuilt only when it changes, dropped when the car has been gone a while */
  kit(c) {
    const id = c.own || 'try', key = kitKey(c); let k = this.kits.get(id); if (!k || k.key !== key) { if (k?.e) this.drop(k); const g = carKit(c.model, c.up, c.look, c.color); k = { key, e: null }; if (g) { const e = k.e = this.inst('kit' + id, g, 1); delete this.m['kit' + id]; e.mesh.count = 1; } this.kits.set(id, k); } k.seen = 0; return k.e;
  }
  drop(k) { k.e.mesh.removeFromParent(); k.e.mesh.geometry.dispose(); k.e.mesh.dispose(); }
  /** light from under the sills, on the road */
  halo(n) { if (!this.neon) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = this.neon = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: glow(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 8); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(24), 3); m.frustumCulled = false; m.renderOrder = 2; this.scene.add(m); } return n < 8; }
  /** write every visible vehicle into its instanced mesh */
  sync(cars, camera, night, time) {
    const n = {}; let w = 0, b = 0, s = 0, gl = 0, nn = 0; for (const [id, k] of this.kits) if (++k.seen > 1) { if (k.e) k.e.mesh.visible = false; if (k.seen > 600) { if (k.e) this.drop(k); this.kits.delete(id); } } const D = this.dummy, q = camera.quaternion, glow = (x, y, z, size, r, g, bl) => { if (gl >= 200) return; D.position.set(x, y, z); D.quaternion.copy(q); D.scale.setScalar(size); D.updateMatrix(); this.glows.setMatrixAt(gl, D.matrix); this.glows.instanceColor.setXYZ(gl++, r, g, bl); };
    for (const c of cars) { if (!c.vis) continue; const k = c.model.id, e = this.m[k] || this.inst(k, carBody(c.model), this.few ? 1 : CAP), i = n[k] || 0, F = c.look, fin = c.burnt + (F?.finish || 0) * 2; if (i >= e.cap) continue; n[k] = i + 1;
      D.position.set(c.x, c.y, c.z); D.rotation.set(c.pitch, c.h, c.roll, 'YXZ'); D.scale.set(1, 1, 1); D.updateMatrix(); e.mesh.setMatrixAt(i, D.matrix); this._m.copy(D.matrix); this._c.set(c.color); e.mesh.instanceColor.setXYZ(i, this._c.r, this._c.g, this._c.b);
      const on = c.lights && !c.dead ? 0.25 + night * 0.75 : 0; e.st.setXYZW(i, on, c.brake ? 1 : 0, c.siren ? 1 : 0, fin);
      if (F) { const q = this.kit(c); if (q) { q.mesh.setMatrixAt(0, D.matrix); q.mesh.instanceColor.setXYZ(0, this._c.r, this._c.g, this._c.b); q.st.setXYZW(0, on, 0, 0, fin); q.mesh.visible = true; q.mesh.instanceMatrix.needsUpdate = q.mesh.instanceColor.needsUpdate = q.st.needsUpdate = true; } this._r = (this._r || new THREE.Color()).set(LOOK.rims.o[F.rims]?.[2] ?? 0xffffff); if (F.neon && !c.dead && this.halo(nn)) { const f = F.neon === 6 && (time * 1.6) % 1 > 0.5 ? 0xff2020 : NEON[F.neon], p = (0.45 + night * 0.85) * 1.1; D.position.set(c.x, c.gy + 0.05, c.z); D.rotation.set(0, c.h, 0); D.scale.set(c.model.W * 2.5, 1, c.model.L * 1.75); D.updateMatrix(); this.neon.setMatrixAt(nn, D.matrix); this._c.set(f); this.neon.instanceColor.setXYZ(nn++, this._c.r * p, this._c.g * p, this._c.b * p); } }
      const M = c.model; for (const [a, z] of M.axles.entries()) for (const sd of [1, -1]) { if (w >= this.wheels.cap) break; D.position.set(sd * (M.hw - 0.09), M.R - (c.susp || 0), z); D.rotation.set(sd > 0 ? c.spin : -c.spin, (a ? c.steerVis : 0) + (sd > 0 ? 0 : Math.PI), 0, 'YXZ'); D.scale.set(0.24, M.R, M.R); D.updateMatrix(); this._w.multiplyMatrices(this._m, D.matrix); this.wheels.mesh.setMatrixAt(w, this._w); if (F) this.wheels.mesh.instanceColor.setXYZ(w, this._r.r, this._r.g, this._r.b); else this.wheels.mesh.instanceColor.setXYZ(w, 1, 1, 1); this.wheels.st.setXYZW(w++, 0, 0, 0, c.burnt); }
      const fx = Math.sin(c.h), fz = Math.cos(c.h);
      if (s < 160 && c.air < 2.5) { D.position.set(c.x, c.gy + 0.04, c.z); D.rotation.set(0, c.h, 0); D.scale.set(M.W * 1.75, 1, M.L * 1.35); D.updateMatrix(); this.blob.setMatrixAt(s++, D.matrix); }
      if (on && night > 0.15 && b < 80 && c.air < 1) { D.position.set(c.x + fx * M.hl, c.gy + 0.02, c.z + fz * M.hl); D.rotation.set(0, c.h, 0); D.scale.set(1, 1, 1); D.updateMatrix(); this.beams.setMatrixAt(b++, D.matrix); }
      if (on && night > 0.15) for (const q2 of [1, -1]) { const lx = q2 * M.hw * 0.7, X = c.x + fz * lx, Z = c.z - fx * lx; glow(X + fx * M.hl, c.y + 0.68, Z + fz * M.hl, 1.1, 0.7 * night, 0.62 * night, 0.45 * night); if (c.brake) glow(X - fx * M.hl, c.y + 0.75, Z - fz * M.hl, 1.0, 0.8, 0.05, 0.03); }
      if (c.siren && !c.dead) { const f = (time * 2.6) % 1 > 0.5, h = M.cab ? M.cab.h + 0.3 : 2.4; const k = 0.22 + night * 0.3; glow(c.x, c.y + h, c.z, 5 + night * 4, f ? k : 0.02, 0.03, f ? 0.03 : k * 1.15); } }
    for (const k in this.m) { const e = this.m[k], c = k === 'wheel' ? w : n[k] || 0; e.mesh.count = c; e.mesh.visible = c > 0; if (c) { e.mesh.instanceMatrix.needsUpdate = true; e.mesh.instanceColor.needsUpdate = true; e.st.needsUpdate = true; } }
    if (this.neon) { this.neon.visible = nn > 0; this.neon.count = nn; if (nn) this.neon.instanceMatrix.needsUpdate = this.neon.instanceColor.needsUpdate = true; } this.beams.visible = b > 0; this.blob.visible = s > 0; this.glows.visible = gl > 0; this.beams.count = b; this.beams.instanceMatrix.needsUpdate = true; this.beamMat.opacity = 0.34 * night; this.blob.count = s; this.blob.instanceMatrix.needsUpdate = true; this.glows.count = gl; this.glows.instanceMatrix.needsUpdate = true; this.glows.instanceColor.needsUpdate = true;
  }
}
