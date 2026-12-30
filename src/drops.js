// What lies on the ground waiting to be picked up: money, bags, pills, guns in their cases. Everything sits on y = 0.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { soft } from './indoor.js';
import { makeRng } from './util.js';

/** common, uncommon, rare, epic, legendary */
export const RARE = [0xb9b2a4, 0x6fc058, 0x3f9cf0, 0xb55cf0, 0xffa51e];
const C = new THREE.Color();
/** a shape with its color and what it is made of. m: [roughness, metal, glow] */
const part = (g, c, x = 0, y = 0, z = 0, m = [0.75, 0, 0], ry = 0) => {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 3); q.deleteAttribute('uv'); if (ry) q.rotateY(ry); q.translate(x, y, z); C.set(c); for (let i = 0; i < n; i++) { C.toArray(a, i * 3); b.set(m, i * 3); } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.setAttribute('aStuff', new THREE.BufferAttribute(b, 3)); return q;
};
const slab = (w, h, d, c, x, y, z, m, ry, r = 0.02) => part(soft(w, h, d, Math.min(r, h * 0.45)), c, x, y + h / 2, z, m, ry), can = (r, h, c, x, y, z, m, top = r) => part(new THREE.CylinderGeometry(top, r, h, 16), c, x, y + h / 2, z, m), lying = (r, h, c, x, z, m, ry) => part(new THREE.CylinderGeometry(r, r, h, 12).rotateZ(Math.PI / 2), c, x, r, z, m, ry), hoop = (r, t, c, x, y, z, m, arc = Math.PI * 2) => part(new THREE.TorusGeometry(r, t, 6, 18, arc), c, x, y, z, m);
const STEEL = [0.35, 0.9, 0], PAPER = [0.9, 0, 0], GLASS = [0.12, 0.1, 0];

/** one banded stack of bills */
const wad = (x, y, z, a) => [slab(0.3, 0.07, 0.13, 0xa9a78e, x, y, z, PAPER, a, 0.006), slab(0.296, 0.074, 0.122, 0x66755a, x, y, z, PAPER, a, 0.006), slab(0.055, 0.079, 0.134, 0xb9a878, x, y, z, PAPER, a, 0.004)];
const case_ = (c) => [slab(0.66, 0.17, 0.4, 0x1d1e20, 0, 0, 0, [0.5, 0.1, 0], 0, 0.04), slab(0.64, 0.02, 0.385, 0x2a2b2e, 0, 0.165, 0, [0.6, 0.1, 0], 0, 0.008), slab(0.668, 0.022, 0.408, c, 0, 0.09, 0, [0.5, 0, 0.9], 0, 0.008), slab(0.5, 0.012, 0.03, c, 0, 0.182, 0, [0.5, 0, 0.9], 0, 0.004), ...[-0.2, 0.2].map((x) => slab(0.06, 0.07, 0.02, 0x8a8e92, x, 0.07, 0.202, STEEL, 0, 0.006)), hoop(0.07, 0.012, 0x141517, 0, 0.09, 0.2, [0.5, 0, 0], Math.PI).rotateX(0)];
/** an orange pharmacy bottle on its side, a colored label, and what rolled out */
const pills = (c) => [lying(0.075, 0.2, 0xa85a20, 0, 0, GLASS, 0.5), lying(0.077, 0.11, 0xcfcabc, 0, 0, PAPER, 0.5), lying(0.0785, 0.03, c, 0, 0, [0.7, 0, 0.25], 0.5), part(new THREE.CylinderGeometry(0.084, 0.084, 0.05, 16).rotateZ(Math.PI / 2).translate(-0.13, 0, 0), 0xd8d6d0, 0, 0.082, 0, [0.5, 0, 0], 0.5), ...Array.from({ length: 9 }, (_, i) => part(new THREE.SphereGeometry(0.022, 8, 6).scale(1.4, 0.6, 1), c, 0.16 + Math.cos(i * 2.4) * (0.03 + i * 0.014), 0.014, -0.1 + Math.sin(i * 2.4) * (0.03 + i * 0.014), [0.4, 0, 0.2]))];

const MAKE = {
  cash: () => [...wad(-0.14, 0, 0.05, 0.3), ...wad(0.17, 0, 0.1, -0.5), ...wad(0.02, 0, -0.14, 1.2), ...wad(0.0, 0.075, 0.02, 0.05), ...[[-0.3, 0.2, 0.9], [0.28, -0.16, 2.2], [0.1, 0.27, 0.2]].map(([x, z, a]) => slab(0.22, 0.006, 0.1, 0x7c8a6c, x, 0, z, PAPER, a, 0.002))],
  health: () => [slab(0.46, 0.18, 0.33, 0x7e211d, 0, 0, 0, [0.85, 0, 0], 0, 0.06), slab(0.465, 0.014, 0.335, 0x1c1a1a, 0, 0.085, 0, [0.6, 0, 0], 0, 0.005), slab(0.2, 0.012, 0.062, 0xe4e0d6, 0, 0.176, 0, [0.7, 0, 0.35], 0, 0.004), slab(0.062, 0.013, 0.2, 0xe4e0d6, 0, 0.176, 0, [0.7, 0, 0.35], 0, 0.004), hoop(0.06, 0.013, 0x2a1210, 0, 0.12, 0.165, [0.8, 0, 0], Math.PI)],
  armor: () => [slab(0.46, 0.12, 0.42, 0x24282d, 0, 0, 0.03, [0.9, 0, 0], 0, 0.05), ...[-1, 1].flatMap((s) => [slab(0.11, 0.07, 0.24, 0x24282d, s * 0.14, 0.02, -0.25, [0.9, 0, 0], 0, 0.03), slab(0.1, 0.05, 0.3, 0x2c3136, s * 0.25, 0.01, 0.06, [0.9, 0, 0], s * 0.12, 0.02)]), ...[-0.14, 0, 0.14].map((x) => slab(0.115, 0.05, 0.15, 0x31363c, x, 0.105, 0.13, [0.9, 0, 0], 0, 0.018)), slab(0.26, 0.012, 0.07, 0xb8bcc0, 0, 0.115, -0.07, [0.7, 0, 0.35], 0, 0.004)],
  ammo: () => [slab(0.44, 0.25, 0.2, 0x3b4330, 0, 0, 0, [0.55, 0.35, 0], 0, 0.015), slab(0.46, 0.035, 0.22, 0x454e38, 0, 0.245, 0, [0.5, 0.35, 0], 0, 0.012), hoop(0.075, 0.01, 0x6a6e62, 0, 0.28, 0, STEEL, Math.PI), slab(0.03, 0.12, 0.03, 0x6a6e62, 0.23, 0.13, 0, STEEL, 0, 0.006), slab(0.28, 0.04, 0.204, 0xb8963a, 0, 0.12, 0, [0.7, 0, 0.2], 0, 0.002), slab(0.24, 0.024, 0.206, 0x3b4330, 0, 0.128, 0, [0.6, 0.3, 0], 0, 0.002), ...[[-0.18, 0.2, 0.4], [0.02, 0.24, 1.3], [0.2, 0.19, 2.4], [0.1, 0.3, 0.1]].map(([x, z, a]) => lying(0.017, 0.09, 0xb08d46, x, z, [0.28, 0.95, 0], a))],
  bribe: () => [slab(0.4, 0.045, 0.24, 0xa88c5c, 0, 0, 0, PAPER, 0.2, 0.012), ...[0, 1, 2].map((i) => slab(0.22, 0.007, 0.1, 0x7c8a6c, 0.17 + i * 0.012, 0.014 + i * 0.01, -0.03 + i * 0.025, PAPER, 0.2 + i * 0.12, 0.002)), part(new THREE.CylinderGeometry(0.065, 0.07, 0.016, 8), 0xc09a48, -0.05, 0.052, 0.02, [0.3, 0.9, 0.12]), part(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16), 0x24344e, -0.05, 0.053, 0.02, [0.4, 0.3, 0])],
  tape: () => [slab(0.46, 0.07, 0.27, 0x17181a, 0, 0, 0, [0.45, 0, 0], 0.15, 0.012), slab(0.3, 0.008, 0.13, 0xcfc8b4, 0, 0.066, 0, [0.8, 0, 0.3], 0.15, 0.003), slab(0.3, 0.009, 0.03, 0xc8488a, 0, 0.0665, 0, [0.8, 0, 0.8], 0.15, 0.003), ...[-0.13, 0.13].map((x) => part(new THREE.CylinderGeometry(0.035, 0.035, 0.006, 16).translate(x, 0, 0.09), 0x5a5c60, 0, 0.07, 0, [0.5, 0, 0], 0.15))],
  /** the one you throw */
  nade1: () => MAKE.nade().slice(0, 6).map((g) => g.translate(0, -0.1, 0)),
  nade: () => [[0, 0], [0.2, 0.09]].flatMap(([x, z], i) => { const G = [part(new THREE.SphereGeometry(0.085, 16, 12).scale(1, 1.22, 1), 0x434c2e, 0, 0.1, 0, [0.6, 0.2, 0]), can(0.034, 0.05, 0x7a7e80, 0, 0.19, 0, STEEL), slab(0.026, 0.012, 0.09, 0x8a8e88, 0.0, 0.235, 0.04, STEEL, 0, 0.004), slab(0.026, 0.12, 0.012, 0x8a8e88, 0, 0.125, 0.09, STEEL, 0, 0.004), hoop(0.03, 0.005, 0xb8bcc0, 0.05, 0.215, 0, STEEL), part(new THREE.TorusGeometry(0.081, 0.006, 6, 20).rotateX(Math.PI / 2), 0xb8963a, 0, 0.135, 0, [0.6, 0, 0.2])]; if (i) for (const g of G) g.rotateX(1.45).translate(0, 0.085, -0.1); for (const g of G) g.translate(x, 0, z); return G; }),
  fire: () => [can(0.075, 0.2, 0x3e4a28, 0, 0, 0, GLASS), can(0.075, 0.07, 0x3e4a28, 0, 0.2, 0, GLASS, 0.028), can(0.026, 0.1, 0x3e4a28, 0, 0.27, 0, GLASS), slab(0.05, 0.09, 0.05, 0xb8a684, 0, 0.35, 0, [1, 0, 0], 0.4, 0.018), slab(0.11, 0.03, 0.045, 0xc07838, 0.045, 0.4, 0, [1, 0, 0.5], 0.4, 0.012), can(0.0765, 0.09, 0xb8ac90, 0, 0.06, 0, PAPER)],
  parcel: () => [slab(0.62, 0.42, 0.5, 0x8f6d45, 0, 0, 0, PAPER, 0, 0.015), slab(0.63, 0.425, 0.07, 0xb39a6c, 0, 0, 0, [0.35, 0, 0], 0, 0.012), slab(0.18, 0.008, 0.13, 0xd8d4c8, 0.17, 0.42, 0.14, [0.8, 0, 0.3], 0, 0.003), slab(0.62, 0.006, 0.035, 0x9a2a20, 0, 0.421, -0.18, [0.7, 0, 0.3], 0, 0.002)],
  d_moss: () => { const r = makeRng(5); return [part(soft(0.32, 0.1, 0.26, 0.045, 0.6), 0x9aa08c, 0, 0.05, 0, [0.2, 0, 0]), ...Array.from({ length: 12 }, (_, i) => part(new THREE.IcosahedronGeometry(0.035 + r() * 0.02, 1), i % 3 ? 0x56683a : 0x6a7a46, r.range(-0.11, 0.11), 0.09, r.range(-0.08, 0.08), [0.95, 0, 0.12])), slab(0.33, 0.012, 0.035, 0x3a6a4a, 0, 0.05, -0.13, [0.4, 0, 0.3], 0, 0.004)]; },
  d_snow: () => [slab(0.36, 0.11, 0.22, 0xc9c7be, 0, 0, 0, [0.35, 0, 0.1], 0, 0.025), slab(0.366, 0.114, 0.04, 0x8a7a54, 0, 0, 0, [0.3, 0, 0], 0, 0.02), slab(0.04, 0.115, 0.226, 0x8a7a54, 0, 0, 0, [0.3, 0, 0], 0, 0.02), slab(0.1, 0.006, 0.1, 0x9a2a20, 0.1, 0.111, 0.0, [0.6, 0, 0.3], 0.3, 0.002)],
};
for (const [k, c] of [['eye', 0xb8402c], ['jelly', 0xa8609a], ['knock', 0x5a68a8], ['toad', 0x6a9a48], ['last', 0x7a5aa8]]) MAKE['d_' + k] = () => pills(c);
RARE.forEach((c, i) => { MAKE['item' + i] = () => case_(c); });
const done = {};
export const dropGeo = (k) => (done[k] ||= mergeGeometries(MAKE[k]()));
