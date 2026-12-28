// One alligator, used three times: gold on the roof, gold on the plinth, and very much alive in the tank.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';

const _c = new THREE.Color();
/** back, belly, eye and tooth colours */
export const HIDE = { live: [0x4f6b32, 0xb9b27c, 0xf2c21a, 0xf6f0dc], gold: [0xf2b526, 0xffd968, 0x2a1a08, 0xfff2c8] };
function lump(L, g, c, x, y, z, rx = 0, ry = 0, rz = 0) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); g.computeVertexNormals(); _c.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) _c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(g); }
const egg = (a, b, c, d = 1) => new THREE.IcosahedronGeometry(1, d).scale(a, b, c);
/** four pieces, nose towards +z, about 3 metres long: body, jaw and two lengths of tail, each turning about its own origin */
export function gatorParts(hide = HIDE.live) {
  const [back, belly, eye, tooth] = hide, body = [], jaw = [], t1 = [], t2 = []; lump(body, egg(0.36, 0.22, 0.78, 2), back, 0, 0.3, 0); lump(body, egg(0.31, 0.17, 0.72), belly, 0, 0.22, 0.02); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) lump(body, new THREE.ConeGeometry(0.05, 0.12, 4), back, s * 0.11, 0.53 - Math.abs(i - 3) * 0.02, -0.55 + i * 0.18, 0, 0.78);
  lump(body, egg(0.25, 0.17, 0.3), back, 0, 0.36, 0.86); lump(body, new THREE.BoxGeometry(0.3, 0.1, 0.62), back, 0, 0.38, 1.24); lump(body, egg(0.1, 0.07, 0.09), back, 0, 0.44, 1.52); for (const s of [-1, 1]) { lump(body, egg(0.075, 0.085, 0.09), back, s * 0.14, 0.52, 0.94); lump(body, egg(0.04, 0.05, 0.045), eye, s * 0.175, 0.545, 0.97); for (let i = 0; i < 4; i++) lump(body, new THREE.ConeGeometry(0.02, 0.07, 4), tooth, s * 0.135, 0.31, 1.04 + i * 0.14, Math.PI); for (const z of [0.42, -0.42]) { lump(body, egg(0.1, 0.13, 0.14), back, s * 0.38, 0.22, z); lump(body, new THREE.BoxGeometry(0.17, 0.07, 0.24), back, s * 0.47, 0.04, z + 0.08); } }
  lump(jaw, new THREE.BoxGeometry(0.27, 0.07, 0.66), belly, 0, -0.03, 0.33); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lump(jaw, new THREE.ConeGeometry(0.018, 0.06, 4), tooth, s * 0.115, 0.03, 0.2 + i * 0.13); lump(t1, new THREE.CylinderGeometry(0.13, 0.25, 0.72, 7).scale(1, 1, 0.78), back, 0, 0, -0.34, -Math.PI / 2); lump(t2, new THREE.CylinderGeometry(0.02, 0.13, 0.86, 7).scale(1, 1, 0.78), back, 0, 0, -0.41, -Math.PI / 2);
  for (let i = 0; i < 4; i++) { lump(t1, new THREE.ConeGeometry(0.05, 0.13, 4), back, 0, 0.17 - i * 0.02, -0.1 - i * 0.17, 0, 0.78); lump(t2, new THREE.ConeGeometry(0.04, 0.12, 4), back, 0, 0.1 - i * 0.02, -0.08 - i * 0.18, 0, 0.78); } return [body, jaw, t1, t2].map((l) => mergeGeometries(l));
}
const JOINT = [0, 0.3, 0.92], ROOT = [0, 0.28, -0.62], MID = [0, 0, -0.68];
/** a whole one that does not move, for statues */
export function gatorStatue(hide = HIDE.gold, open = 0.5) { const [b, j, t, u] = gatorParts(hide); j.rotateX(open); j.translate(...JOINT); u.rotateY(0.5); u.translate(...MID); const T = mergeGeometries([t, u]); T.rotateY(0.35); T.translate(...ROOT); return mergeGeometries([b, j, T]); }
/** one that does. swim: 0 lies still, 1 is late for lunch */
export class Gator {
  constructor(material, hide) { const [b, j, t, u] = gatorParts(hide).map((g) => { const m = new THREE.Mesh(g, material); m.castShadow = true; return m; }); this.g = new THREE.Group(); this.g.add(b, j, t); t.add(u); j.position.set(...JOINT); t.position.set(...ROOT); u.position.set(...MID); Object.assign(this, { jaw: j, t1: t, t2: u, open: 0.06, p: 0 }); }
  tick(dt, swim, bite = 0) { this.p += dt * (1.2 + swim * 9); const a = Math.sin(this.p) * (0.1 + swim * 0.42); this.t1.rotation.y = a; this.t2.rotation.y = Math.sin(this.p - 0.9) * (0.14 + swim * 0.6); this.g.rotation.z = Math.sin(this.p) * swim * 0.05; this.open += (Math.max(0.05, bite) - this.open) * Math.min(1, dt * 14); this.jaw.rotation.x = this.open; }
}
