// Interiors. Each is an isometric "dollhouse": floor plus the two back walls, with the roof and both camera-side walls left off.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { patch, U } from './gfx.js';
import { colliders } from './city.js';
import { makeRng, TAU } from './util.js';
import { buildShops, SHOP_LIGHT } from './shops.js';
import { buildCasino, CASINO_LIGHT } from './casino.js';

const col = new THREE.Color();
export class Kit {
  constructor(x, z, w, d) { Object.assign(this, { x, z, w, d, g: [], glow: [], col: [] }); }
  put(g, c, x, y, z, glow) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.translate(this.x + x, y, this.z + z); col.set(c); if (glow) col.multiplyScalar(glow); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); (glow ? this.glow : this.g).push(g); return this; }
  box(w, h, d, c, x, y, z, glow) { return this.put(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, glow); }
  cyl(r, h, c, x, y, z, r2 = r, glow) { return this.put(new THREE.CylinderGeometry(r2, r, h, 16), c, x, y + h / 2, z, glow); }
  /** h under 1.2 can be seen and shot over */
  solid(w, d, x, z, h = 2) { colliders.push({ x0: this.x + x - w / 2, x1: this.x + x + w / 2, z0: this.z + z - d / 2, z1: this.z + z + d / 2, y: 0, h }); return this; }
  block(w, h, d, c, x, z, top) { return this.box(w, h, d, c, x, 0, z).solid(w, d, x, z, top); }
  shell({ floor, alt, tile = 1, wall, wall2 = wall, skirt = 0x3a2c24, H = 3.3, trim }) { // floor tiles, back walls at -x and -z, a low lip at the front
    const { w, d } = this; for (let i = 0; i < w / tile; i++) for (let j = 0; j < d / tile; j++) this.box(tile - 0.02, 0.1, tile - 0.02, (i + j) % 2 ? floor : alt ?? floor, -w / 2 + (i + 0.5) * tile, -0.1, -d / 2 + (j + 0.5) * tile);
    this.box(w + 0.6, 0.3, d + 0.6, 0x1c1718, 0, -0.41, 0).box(0.25, H, d + 0.25, wall2, -w / 2 - 0.125, 0, -0.125).box(w, H, 0.25, wall, 0, 0, -d / 2 - 0.125).box(0.06, 0.22, d, skirt, -w / 2 + 0.03, 0, 0).box(w, 0.22, 0.06, skirt, 0, 0, -d / 2 + 0.03);
    if (trim) this.box(0.1, 0.1, d, trim, -w / 2 + 0.05, 1.15, 0).box(w, 0.1, 0.1, trim, 0, 1.15, -d / 2 + 0.05); this.box(0.18, 0.16, d + 0.4, 0x2a2224, w / 2 + 0.09, 0, 0).box(w / 2 - 1.1, 0.16, 0.18, 0x2a2224, -w / 4 - 0.55, 0, d / 2 + 0.09).box(w / 2 - 1.1, 0.16, 0.18, 0x2a2224, w / 4 + 0.55, 0, d / 2 + 0.09).box(2, 0.03, 1, 0xb8443a, 0, 0, d / 2 - 0.55); return this;
  }
  window(x, wall, w = 1.6) { const f = (a, h, b, c, dx, y, dz, g) => (wall === 'z' ? this.box(a, h, b, c, x + dx, y, -this.d / 2 + dz, g) : this.box(b, h, a, c, -this.w / 2 + dz, y, x + dx, g)); f(w + 0.2, 1.6, 0.08, 0xefe6d6, 0, 1.1, 0.03); f(w, 1.4, 0.1, 0x8fb8d8, 0, 1.2, 0.04, 1.4); f(0.08, 1.4, 0.12, 0xefe6d6, 0, 1.2, 0.04); return this; }
}

export const LIGHTING = {
  loft: { key: 0xffd2a0, power: 2.6, sky: 0xc8b8d8, ground: 0x6a5048, fill: 0.9, exp: 1.0, bg: 0x120d10 },
  ammo: { key: 0xf2f4ff, power: 3.4, sky: 0xb8c8d0, ground: 0x4a4a44, fill: 1.25, exp: 1.08, bg: 0x0c0e10 },
  noodle: { key: 0xffb870, power: 2.8, sky: 0xe8a890, ground: 0x6a3028, fill: 0.8, exp: 1.02, bg: 0x140a0a },
  club: { key: 0xb48cff, power: 2.6, sky: 0x9a74ff, ground: 0xc02a90, fill: 2.1, exp: 1.15, bg: 0x07050f }, ...SHOP_LIGHT, ...CASINO_LIGHT,
};

let solid, lit;
/** put one room up. Homes are built when you walk in and taken down when you leave */
export function raise(scene, id, i, w, d, f, light = LIGHTING[id]) {
  const k = new Kit(1000 + i * 80, 0, w, d), extra = f(k) || {}, group = new THREE.Group(), m = new THREE.Mesh(mergeGeometries(k.g), solid); m.castShadow = m.receiveShadow = true; group.add(m); if (k.glow.length) group.add(new THREE.Mesh(mergeGeometries(k.glow), lit)); if (extra.mesh) group.add(extra.mesh); group.visible = false; scene.add(group); return { id, group, x: k.x, z: k.z, w, d, x0: k.x - w / 2, x1: k.x + w / 2, z0: k.z - d / 2, z1: k.z + d / 2, door: [k.x, k.z + d / 2 - 0.8], light, anim: extra.anim, shop: extra.shop, at: (a, b) => [k.x + a, k.z + b] };
}
/** a loose piece of furniture in the same materials */
export function piece(group, k) { const L = []; if (k.g.length) L.push(new THREE.Mesh(mergeGeometries(k.g), solid)); if (k.glow.length) L.push(new THREE.Mesh(mergeGeometries(k.glow), lit)); for (const m of L) { m.castShadow = m.material === solid; group.add(m); } return L; }
export function buildRooms(scene) {
  solid = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), { name: 'room' }); lit = new THREE.MeshBasicMaterial({ vertexColors: true });
  const rooms = {}, make = (id, i, w, d, f) => { rooms[id] = raise(scene, id, i, w, d, f); }, r = makeRng(9);

  make('loft', 0, 11, 9, (k) => { k.shell({ floor: 0x9a6b43, alt: 0x8d613c, tile: 0.5, wall: 0xb0583f, wall2: 0xe6d8c2, trim: null }).window(-2.6, 'z').window(0.4, 'z').window(1.2, 'x');
    k.block(2.1, 0.45, 2.8, 0x4a3428, -4.2, -2.9).box(1.95, 0.25, 2.6, 0xf0e8da, -4.2, 0.45, -2.85).box(1.98, 0.2, 1.6, 0x2f5f7a, -4.2, 0.55, -2.3).box(0.75, 0.2, 0.45, 0xffffff, -4.65, 0.7, -3.8).box(0.75, 0.2, 0.45, 0xffffff, -3.75, 0.7, -3.8); // bed
    k.box(3.6, 0.03, 2.6, 0xc4573f, 1.2, 0, 0.6).box(3.2, 0.032, 2.2, 0xe8d6b0, 1.2, 0, 0.6).block(2.6, 0.45, 1, 0x35606a, 1.2, 2.0).box(2.6, 0.55, 0.28, 0x2d525b, 1.2, 0.4, 2.42).box(0.28, 0.35, 1, 0x2d525b, -0.1, 0.4, 2.0).box(0.28, 0.35, 1, 0x2d525b, 2.5, 0.4, 2.0).block(1.3, 0.35, 0.7, 0x6a4a30, 1.2, 0.5).cyl(0.12, 0.18, 0xe8b04a, 1.4, 0.35, 0.5); // lounge
    k.block(2.2, 0.5, 0.5, 0x3a2c24, 1.2, -3.9).box(1.7, 1.0, 0.1, 0x14161a, 1.2, 0.6, -3.95).box(1.56, 0.86, 0.02, 0x46c8e8, 1.2, 0.67, -3.88, 1.6); // tv
    k.block(1.1, 1.3, 0.9, 0x4c5660, 4.6, -3.8).box(0.9, 1.05, 0.04, 0x6a7680, 4.6, 0.12, -3.34).cyl(0.14, 0.06, 0xe0b04c, 4.6, 0.65, -3.28); // safe
    k.block(0.9, 0.9, 2.4, 0x7a5a3a, -4.8, 2.0).box(1.0, 0.08, 2.5, 0xa87c4c, -4.8, 0.9, 2.0).box(0.1, 1.2, 2.2, 0x5a636b, -5.4, 1.2, 2.0); for (let i = 0; i < 6; i++) k.box(0.06, 0.4 + r() * 0.3, 0.08, r.pick([0xd8503c, 0xc8ccd0, 0xe8b04a]), -5.32, 1.5, 1.2 + i * 0.32); k.block(0.85, 0.9, 2.3, 0x4c5660, 4.75, 1.2).box(0.95, 0.06, 2.4, 0xc8ccd0, 4.75, 0.9, 1.2).cyl(0.2, 0.03, 0x2c2f33, 4.75, 0.96, 1.1).cyl(0.13, 0.32, 0x8fd077, 4.75, 0.99, 1.1, 0.16, 0.9).cyl(0.05, 0.2, 0xd8e4e8, 4.75, 1.3, 1.1); for (const [z, c, h] of [[0.3, 0xd0311c, 0.3], [0.5, 0x2fc8b0, 0.34], [0.7, 0x8a1f3a, 0.26], [1.6, 0xb8793a, 0.24], [1.82, 0xff7ac0, 0.3], [2.05, 0xb8ff3a, 0.36]]) k.cyl(0.07, h, c, 4.85, 0.96, z).cyl(0.035, 0.08, 0xe8e4da, 4.85, 0.96 + h, z); k.cyl(0.22, 0.4, 0xb8653f, 4.9, 0, 3.6); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.box(0.12, 1.0, 0.12, 0x4f7a3a, 4.9 + Math.cos(a) * 0.22, 0.4, 3.6 + Math.sin(a) * 0.22); } k.box(1.5, 0.9, 0.05, 0xf2b63c, 3.2, 1.7, -4.42).box(1.3, 0.7, 0.06, 0xd8412f, 3.2, 1.8, -4.4); });

  make('ammo', 1, 10, 8, (k) => { k.shell({ floor: 0x6d6f6c, alt: 0x646663, tile: 1, wall: 0x59604f, wall2: 0x4d5445, trim: 0xe8b43a, skirt: 0x22241f }); for (let i = 0; i < 3; i++) { k.box(2.6, 1.5, 0.08, 0x2c2f29, -3.2 + i * 3.1, 1.3, -3.94); for (let j = 0; j < 3; j++) k.box(1.6 + r() * 0.5, 0.12, 0.08, 0x17181a, -3.2 + i * 3.1, 1.5 + j * 0.45, -3.86).box(0.12, 0.28, 0.08, 0x5a3a24, -3.9 + i * 3.1, 1.38 + j * 0.45, -3.86); }
    k.block(7.6, 1.0, 0.9, 0x6a4a30, -0.6, -2.4).box(7.8, 0.08, 1.05, 0x2f3230, -0.6, 1.0, -2.4); for (const [x, c] of [[-3.4, 0x5b6a3a], [-0.4, 0xd8a43c], [2.2, 0xb8452f]]) k.box(0.5, 0.25, 0.35, c, x, 1.08, -2.4); for (const x of [-3.6, -1.2, 1.2, 3.6]) k.cyl(0.46, 0.75, 0x3a3e3a, x, 0, 0.6, 0.4).cyl(0.42, 0.05, 0xf2c050, x, 0.76, 0.6, 0.42, 1.6).solid(0.6, 0.6, x, 0.6); for (let i = 0; i < 4; i++) k.block(0.9, 0.7, 0.7, r.pick([0x5b6a3a, 0x4a5a32, 0xa87c4c]), -4.5, -0.6 + i * 0.85); k.box(4, 0.08, 0.2, 0xffffff, 0, 3.0, -3.7, 2.2); k.block(0.85, 0.95, 2.1, 0x7a5636, 4.5, -1.4).box(0.95, 0.07, 2.2, 0x2f3230, 4.5, 0.95, -1.4).box(0.22, 0.2, 0.3, 0xb8452f, 4.5, 1.02, -2.1).box(0.3, 0.05, 0.12, 0x8d9298, 4.5, 1.22, -2.1).box(0.6, 0.03, 0.9, 0x2a5a58, 4.45, 1.02, -1.1).box(0.09, 0.05, 0.5, 0x17181a, 4.4, 1.05, -1.15).box(0.1, 0.05, 0.16, 0x3a3e42, 4.62, 1.05, -0.85).cyl(0.05, 0.12, 0xe8b43a, 4.72, 1.02, -1.55).cyl(0.03, 0.5, 0x22241f, 4.8, 1.02, -0.6).box(0.34, 0.08, 0.2, 0xf2c050, 4.66, 1.5, -0.65, 1.8); });

  make('noodle', 2, 11, 8, (k) => { k.shell({ floor: 0xd8cbb4, alt: 0x7a2c26, tile: 0.8, wall: 0xb03a2e, wall2: 0xe8d4b0, trim: 0x2f2420 }); k.block(8.2, 1.05, 0.8, 0x7a4a2c, -0.6, -1.4).box(8.4, 0.08, 1.0, 0xe8dcc4, -0.6, 1.05, -1.4).block(8.2, 0.9, 0.7, 0x9aa0a4, -0.6, -3.6); for (let i = 0; i < 3; i++) k.cyl(0.32, 0.45, 0x3c4044, -3.4 + i * 1.6, 0.9, -3.6).cyl(0.29, 0.02, 0xe8b04a, -3.4 + i * 1.6, 1.36, -3.6); for (let i = 0; i < 6; i++) k.cyl(0.24, 0.6, 0x2a2224, -4 + i * 1.35, 0, -0.5, 0.05).cyl(0.26, 0.1, 0xd8412f, -4 + i * 1.35, 0.6, -0.5); for (let i = 0; i < 4; i++) k.cyl(0.17, 0.13, 0xf6f0e4, -3.6 + i * 1.9, 1.13, -1.25, 0.24); for (const [x, z] of [[-3.4, 1.9], [0.2, 2.2], [3.6, 1.8]]) { k.block(1.2, 0.78, 0.9, 0x6a3f26, x, z).box(0.5, 0.45, 0.5, 0xd8412f, x - 1, 0, z).box(0.5, 0.45, 0.5, 0xd8412f, x + 1, 0, z).cyl(0.17, 0.12, 0xf6f0e4, x, 0.78, z, 0.23); } for (let i = 0; i < 6; i++) k.put(new THREE.SphereGeometry(0.26, 10, 8).scale(1, 1.2, 1), 0xff5a3c, -4.4 + i * 1.7, 2.75, -2.3 + (i % 2) * 0.5, 1.7); k.box(3, 0.7, 0.06, 0xffd27a, 0.5, 2.1, -3.96, 1.3); for (let i = 0; i < 5; i++) k.box(0.4, 0.5, 0.05, 0x7a2018, -0.6 + i * 0.55, 2.2, -3.92); });

  make('club', 3, 14, 11, (k) => { k.shell({ floor: 0x231c33, alt: 0x1d172c, tile: 1, wall: 0x2c1c4a, wall2: 0x241640, trim: null, skirt: 0x0e0a18 }); const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(1.06, 0.06, 1.06), new THREE.MeshBasicMaterial(), 25); const m = new THREE.Matrix4(); for (let i = 0; i < 25; i++) { tiles.setMatrixAt(i, m.makeTranslation(k.x - 0.8 + (i % 5 - 2) * 1.12, 0.03, k.z + 0.4 + ((i / 5 | 0) - 2) * 1.12)); tiles.setColorAt(i, col.set(0xffffff)); }
    k.block(5, 0.6, 1.6, 0x140f20, -0.8, -4.4, 0.59).box(2.2, 0.55, 0.8, 0x2f2f3a, -0.8, 0.6, -4.3).cyl(0.3, 0.05, 0x111114, -1.4, 1.15, -4.3).cyl(0.3, 0.05, 0x111114, -0.2, 1.15, -4.3); for (const x of [-4.4, 2.8]) k.block(1.1, 2.3, 1, 0x121018, x, -4.7).cyl(0.01, 0.01, 0, x, 0, 0); for (const x of [-4.4, 2.8]) for (const y of [0.6, 1.6]) k.put(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 18).rotateX(Math.PI / 2), 0x46e6ff, x, y, -4.18, 0.7); k.block(1, 1.1, 5.4, 0x3a2050, 5.4, 0.4).box(1.15, 0.07, 5.6, 0xff4fc8, 5.4, 1.1, 0.4, 1.3); for (let i = 0; i < 4; i++) k.cyl(0.24, 0.7, 0xd8c8f0, 4.3, 0, -1.6 + i * 1.3); for (let i = 0; i < 9; i++) k.box(0.13, 0.4, 0.13, r.pick([0x46e6ff, 0xffb030, 0x7dff9a]), 5.6, 1.17, -1.8 + i * 0.5, 1.2); for (const z of [-2, 1, 3.6]) k.block(1, 0.5, 2, 0x7a2a6a, -6.2, z).box(0.3, 0.6, 2, 0x642058, -6.7, 0.45, z); k.box(6, 0.12, 0.08, 0xff4fc8, -0.8, 2.5, -5.4, 2).box(6, 0.12, 0.08, 0x46e6ff, -0.8, 2.8, -5.4, 2).box(0.08, 0.12, 8, 0x46e6ff, -6.9, 2.6, 0, 2);
    return { mesh: tiles, anim: (t) => { const b = Math.floor(t * 2.05); for (let i = 0; i < 25; i++) { const h = ((i * 37 + b * 53) % 25) / 25; col.setHSL((h * 0.45 + 0.5 + t * 0.03) % 1, 0.95, ((i + b) % 3) ? 0.16 : 0.55).multiplyScalar(1.5); tiles.setColorAt(i, col); } tiles.instanceColor.needsUpdate = true; } }; });
  buildShops(make, r); buildCasino(make, r); void U; return rooms;
}
