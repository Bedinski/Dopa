// Characters: CC0 Quaternius rig + modular wardrobe, recoloured per person through a 12-entry palette uniform.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/addons/loaders/GLTFLoader.js';
import { clone } from '../vendor/addons/utils/SkeletonUtils.js';
import { mergeGeometries, mergeVertices } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { patch, U } from './gfx.js';
import { asset, rnd } from './util.js';
import { gunGeo, gunKey, toWrist } from './guns3d.js';

// palette channels
const CH = { skin: 0, hair: 1, top: 2, top2: 3, pants: 4, pants2: 5, shoe: 6, sole: 7, acc: 8, eye: 9, metal: 10, hat: 11 };
const SLOTS = {
  Adventurer_Feet: ['sole', 'shoe'], Adventurer_Legs: ['pants2', 'pants'], Adventurer_Body: ['top2', 'top', 'skin'], Adventurer_Head: ['skin', 'hair', 'eye', 'hair'],
  Medieval_Body: ['top', 'top2', 'acc', 'skin', 'metal', null], Medieval_Feet: ['shoe', 'sole'], Medieval_Head: ['hat', 'hat', 'skin', null, 'eye'], Medieval_Legs: ['pants'],
  King_Feet: ['shoe'], King_Legs: ['shoe', 'pants', 'pants2'], King_Body: ['top', 'top2', 'acc', 'top2', 'skin'], King_Head: ['skin', 'hair', 'eye', null],
};
// the same head, clean-shaven
SLOTS['Adventurer_Head~'] = ['skin', 'hair', 'eye', null];
const A = 'Adventurer_', H = 'Medieval_', K = 'King_';
// outfit -> [pieces, extras]
const OUTFITS = {
  hero: [[A + 'Head', A + 'Body', A + 'Legs', A + 'Feet'], ['shades']],
  tee: [[A + 'Head', A + 'Body', A + 'Legs', A + 'Feet'], []],
  cap: [[A + 'Head', A + 'Body', A + 'Legs', A + 'Feet'], ['cap']],
  beanie: [[A + 'Head', A + 'Body', A + 'Legs', A + 'Feet'], ['beanie']],
  hoodie: [[H + 'Head', A + 'Body', A + 'Legs', A + 'Feet'], []],
  jacket: [[A + 'Head', K + 'Body', A + 'Legs', A + 'Feet'], []],
  elder: [[K + 'Head', A + 'Body', A + 'Legs', A + 'Feet'], []],
  suit: [[A + 'Head', K + 'Body', A + 'Legs', K + 'Feet'], ['shades']],
  bob: [[A + 'Head~', A + 'Body', A + 'Legs', A + 'Feet'], ['long']],
  dress: [[A + 'Head~', A + 'Body', A + 'Legs', A + 'Feet'], ['long', 'skirt']],
  bun: [[A + 'Head~', H + 'Body', H + 'Legs', A + 'Feet'], ['bun', 'shades']],
  cop: [[A + 'Head', A + 'Body', A + 'Legs', A + 'Feet'], ['peak', 'belt']],
  swat: [[A + 'Head', A + 'Body', A + 'Legs', H + 'Feet'], ['helmet', 'vest']],
  docker: [[A + 'Head', A + 'Body', A + 'Legs', H + 'Feet'], ['hardhat', 'vest']],
  boss: [[K + 'Head', K + 'Body', A + 'Legs', K + 'Feet'], ['shades']],
  sleuth: [[A + 'Head~', K + 'Body', A + 'Legs', K + 'Feet'], ['bun']],
  corner: [[A + 'Head~', A + 'Body', A + 'Legs', A + 'Feet'], ['big', 'pencil', 'fur', 'boots', 'bag']],
  muscle: [[A + 'Head~', A + 'Body', A + 'Legs', A + 'Feet'], ['ripped', 'trunks', 'band']],
  party: [[A + 'Head~', A + 'Body', A + 'Legs', A + 'Feet'], ['big', 'midriff', 'mini', 'boots']],
  surf: [[A + 'Head~', A + 'Body', A + 'Legs', A + 'Feet'], ['long', 'shades', 'midriff', 'wrap']],
  swim: [[A + 'Head~', A + 'Body', A + 'Legs', A + 'Feet'], ['long', 'shades', 'bikini']],
  camo: [[A + 'Head', A + 'Body', A + 'Legs', H + 'Feet'], ['cap', 'shades', 'pack'], ['top', 'top2', 'acc'], ['pants', 'pants2', 'acc']],
  biker: [[A + 'Head', A + 'Body', A + 'Legs', H + 'Feet'], ['bandana', 'shades', 'gut', 'cut']],
  loud: [[A + 'Head~', A + 'Body', A + 'Legs', A + 'Feet'], ['shades', 'brim', 'gut'], ['top', 'top2', 'acc'], null],
  punk: [[A + 'Head~', A + 'Body', H + 'Legs', H + 'Feet'], ['mohawk', 'spikes']],
  chef: [[A + 'Head', A + 'Body', A + 'Legs', A + 'Feet'], ['bun', 'apron']],
};
// who you see depends on the neighbourhood and the hour
const STREET = {
  beach: { o: ['tee', 'dress', 'bun', 'bob', 'cap', 'hero', 'dress'], top: [0xff5f8a, 0x2fc4c0, 0xf6e04a, 0xffffff, 0xff8a3c, 0x5fb0ff], pants: [0xffffff, 0xf2d0a0, 0x7fd0d0, 0xf48aa0] },
  suits: { o: ['suit', 'suit', 'jacket', 'boss', 'bob', 'dress', 'elder'], top: [0x23283a, 0x3a3d44, 0x6b6660, 0x1a1a1f, 0x4a3038], pants: [0x1d2028, 0x2c2c33, 0x3c3a3a] },
  docks: { o: ['docker', 'beanie', 'hoodie', 'cap', 'docker', 'tee'], top: [0x3c5a78, 0x6a5a48, 0x4a5a42, 0x5a3a30], pants: [0x3a3f4a, 0x4a4238, 0x2a2c30] },
  night: { o: ['dress', 'jacket', 'bob', 'bun', 'hero', 'dress', 'suit'], top: [0xc8143c, 0x111014, 0xd8b04a, 0x6b2fa0, 0x1fd0c0, 0xff2f86], pants: [0x111014, 0x1c1830, 0x2a1a24] },
};
export function streetStyle(kind, night) { const k = night && 'BMD'.includes(kind) ? 'night' : kind === 'B' ? 'beach' : kind === 'D' || kind === 'P' ? 'suits' : 'IJC'.includes(kind) ? 'docks' : null; if (!k || rnd.chance(0.25)) return {}; const q = STREET[k], p = rnd.pick(q.pants); return { outfit: rnd.pick(q.o), look: randomLook({ top: rnd.pick(q.top), top2: rnd.pick(q.top), pants: p, pants2: p }) }; }
export const PED_OUTFITS = ['tee', 'tee', 'cap', 'beanie', 'hoodie', 'jacket', 'elder', 'bob', 'bob', 'dress', 'dress', 'bun'];

/* extras in metres, bind pose: head joint at (0,1.59,-.03), face towards +z, crown at 1.85 */
// a night out and a day at the beach, once for every way of wearing your hair. These are only built when somebody first puts one on
export const HAIRS = ['long', 'pony', 'bun', 'bobcut', 'crop', 'afro', 'braid'], LATE = {};
for (const h of HAIRS) { const b = [A + 'Head~', A + 'Body', A + 'Legs', A + 'Feet']; LATE['gown_' + h] = [b, [h, 'gown', 'drops']]; LATE['wrap_' + h] = [b, [h, 'bikini', 'sarong', 'shades']]; }
function extra(name, low) {
  const g = [], add = (geo, ch, bone, x, y, z, rx = 0, rz = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; if (rx) geo.rotateX(rx); if (rz) geo.rotateZ(rz); geo.translate(x, y, z); g.push([geo, CH[ch], bone]); };
  const S = (r, a = 0, b = Math.PI) => new THREE.SphereGeometry(r, low ? 7 : 12, low ? 4 : 8, 0, Math.PI * 2, a, b), B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const dome = (r, h, ch, y) => { const s = S(r, 0, Math.PI * 0.52); s.scale(0.92, h / r, 1.12); add(s, ch, 'Head', 0, y, -0.035); };
  /* cloth from rows of [height, from angle, to angle, half width, half depth, how much the far edge is lifted] */
  const sheet = (rows, n, flip) => { const p = [], v = (r, k) => { const [y, a0, a1, rx, rz, up = 0] = r, a = a0 + (a1 - a0) * k; return [Math.sin(a) * rx, y + up * k * k * k, Math.cos(a) * rz]; }; for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < n; k++) { const a = v(rows[i], k / n), b = v(rows[i], (k + 1) / n), c = v(rows[i + 1], (k + 1) / n), d = v(rows[i + 1], k / n); p.push(...a, ...(flip ? c : b), ...(flip ? b : c), ...a, ...(flip ? d : c), ...(flip ? c : d)); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return q; }, n = low ? 5 : 9;
  switch (name) {
    case 'cap': dome(0.142, 0.15, 'hat', 1.735); { const c = new THREE.CylinderGeometry(0.12, 0.13, 0.018, 14, 1, false, -Math.PI / 2, Math.PI); c.scale(0.95, 1, 1.1); add(c, 'hat', 'Head', 0, 1.742, 0.1, 0.12); } break;
    case 'beanie': dome(0.145, 0.16, 'hat', 1.725); { const t = new THREE.TorusGeometry(0.133, 0.022, 6, 18); t.rotateX(Math.PI / 2); t.scale(0.95, 1.2, 1.15); add(t, 'hat', 'Head', 0, 1.735, -0.035); } break;
    case 'helmet': dome(0.165, 0.18, 'hat', 1.7); add(B(0.2, 0.075, 0.03), 'eye', 'Head', 0, 1.72, 0.14); add(B(0.04, 0.12, 0.12), 'hat', 'Head', 0.145, 1.66, -0.02); add(B(0.04, 0.12, 0.12), 'hat', 'Head', -0.145, 1.66, -0.02); break;
    case 'hardhat': dome(0.155, 0.16, 'hat', 1.745); { const c = new THREE.CylinderGeometry(0.17, 0.175, 0.014, 18); c.scale(0.95, 1, 1.15); add(c, 'hat', 'Head', 0, 1.747, -0.015); } break;
    case 'peak': { const c = new THREE.CylinderGeometry(0.172, 0.135, 0.075, 16); c.scale(0.95, 1, 1.08); add(c, 'hat', 'Head', 0, 1.82, -0.03, -0.08); const v = new THREE.CylinderGeometry(0.12, 0.13, 0.015, 12, 1, false, -Math.PI / 2, Math.PI); add(v, 'eye', 'Head', 0, 1.775, 0.08, 0.2); add(B(0.045, 0.045, 0.02), 'metal', 'Head', 0, 1.82, 0.135); } break;
    case 'shades': add(B(0.165, 0.042, 0.03), 'eye', 'Head', 0, 1.715, 0.095); break;
    case 'long': { const b = S(0.14); b.scale(1.0, 1.45, 0.85); add(b, 'hair', 'Head', 0, 1.655, -0.085); const t = S(0.135, 0, Math.PI * 0.5); t.scale(1, 0.95, 1.1); add(t, 'hair', 'Head', 0, 1.745, -0.035); } break;
    case 'bun': add(S(0.075), 'hair', 'Head', 0, 1.9, -0.09); { const t = S(0.137, 0, Math.PI * 0.5); t.scale(1, 0.95, 1.12); add(t, 'hair', 'Head', 0, 1.74, -0.04); } break;
    case 'pony': { const t = S(0.137, 0, Math.PI * 0.55); t.scale(1, 0.95, 1.12); add(t, 'hair', 'Head', 0, 1.74, -0.04); add(S(0.04), 'hair', 'Head', 0, 1.8, -0.19); for (let i = 0; i < 5; i++) { const s = S(0.056 - i * 0.004); s.scale(0.9, 1.35, 0.8); add(s, 'hair', 'Head', 0, 1.74 - i * 0.085, -0.225 + i * 0.012); } } break;
    case 'bobcut': { const b = S(0.148); b.scale(1, 1.08, 0.92); add(b, 'hair', 'Head', 0, 1.69, -0.075); const t = S(0.138, 0, Math.PI * 0.5); t.scale(1, 0.95, 1.12); add(t, 'hair', 'Head', 0, 1.745, -0.03); add(B(0.19, 0.05, 0.03), 'hair', 'Head', 0, 1.782, 0.1); } break;
    case 'crop': { const t = S(0.136, 0, Math.PI * 0.56); t.scale(0.96, 1, 1.1); add(t, 'hair', 'Head', 0, 1.742, -0.04); } break;
    case 'afro': add(S(0.185), 'hair', 'Head', 0, 1.8, -0.075); break;
    case 'braid': { const t = S(0.137, 0, Math.PI * 0.55); t.scale(1, 0.95, 1.12); add(t, 'hair', 'Head', 0, 1.74, -0.04); for (let i = 0; i < 6; i++) add(S(0.046 - i * 0.003), 'hair', 'Head', 0.05 + i * 0.012, 1.64 - i * 0.062, -0.13 + i * 0.022); } break;
    case 'drops': for (const x of [-0.112, 0.112]) { add(new THREE.OctahedronGeometry(0.014), 'metal', 'Head', x, 1.63, 0.005); add(new THREE.OctahedronGeometry(0.02), 'metal', 'Head', x, 1.59, 0.005); } break;
    // a halter gown: fitted, open at the front down to the ribs, tied behind the neck, with a slit in the skirt
    case 'gown':
      for (const s of [1, -1]) for (const f of [0, 1]) add(sheet([[1.6, s * 0.75, s * 1.15, 0.075, 0.085], [1.52, s * 0.52, s * 0.95, 0.135, 0.128], [1.43, s * 0.4, s * 1.25, 0.166, 0.148], [1.34, s * 0.2, s * 1.55, 0.178, 0.156], [1.25, 0, s * Math.PI, 0.166, 0.138], [1.13, 0, s * Math.PI, 0.156, 0.124], [1.04, 0, s * Math.PI, 0.18, 0.15]], n, (s > 0) === !f), 'acc', 'Torso', 0, 0, 0);
      for (const f of [0, 1]) add(sheet([[1.06, 0.75, 6.75, 0.181, 0.152], [0.95, 0.75, 6.75, 0.2, 0.17], [0.84, 0.8, 6.7, 0.208, 0.176], [0.72, 0.84, 6.64, 0.208, 0.176], [0.6, 0.9, 6.58, 0.206, 0.176], [0.46, 1, 6.5, 0.206, 0.182]], n * 2, !!f), 'acc', 'Skirt', 0, 0, 0); break;
    // a cloth tied on one hip over a bikini
    case 'sarong': for (const f of [0, 1]) add(sheet([[1.05, 0.62, 6.88, 0.186, 0.158], [0.95, 0.66, 6.82, 0.203, 0.174, 0.02], [0.82, 0.74, 6.72, 0.211, 0.182, 0.07], [0.68, 0.84, 6.6, 0.212, 0.184, 0.13], [0.54, 0.94, 6.48, 0.214, 0.188, 0.19]], n * 2, !!f), 'acc', 'Skirt', 0, 0, 0); { const k = S(0.034); k.scale(0.8, 1, 0.8); add(k, 'acc', 'Hips', 0.108, 1.045, 0.128); for (const [r, x] of [[0.35, 0.128], [-0.12, 0.1]]) { const t = new THREE.ConeGeometry(0.026, 0.17, 5); add(t, 'acc', 'Hips', x, 0.955, 0.158, -0.1, r); } } break;
    case 'skirt': { const c = new THREE.CylinderGeometry(0.17, 0.3, 0.48, 14, 1, true); add(c, 'top', 'Hips', 0, 0.86, 0); const d = new THREE.CylinderGeometry(0.165, 0.295, 0.48, 14, 1, true); d.scale(-1, 1, 1); add(d, 'top2', 'Hips', 0, 0.86, 0); } break;
    case 'vest': add(B(0.36, 0.4, 0.27), 'acc', 'Torso', 0, 1.27, -0.01); add(B(0.365, 0.05, 0.275), 'metal', 'Torso', 0, 1.2, -0.01); add(B(0.1, 0.12, 0.05), 'acc', 'Torso', -0.09, 1.16, 0.14); add(B(0.1, 0.12, 0.05), 'acc', 'Torso', 0.09, 1.16, 0.14); break;
    case 'belt': { const c = new THREE.CylinderGeometry(0.175, 0.175, 0.055, 14, 1, true); c.scale(1, 1, 0.75); add(c, 'eye', 'Hips', 0, 1.02, 0); add(B(0.06, 0.12, 0.08), 'eye', 'Hips', -0.18, 0.96, 0); add(B(0.05, 0.05, 0.02), 'metal', 'Torso', 0.08, 1.36, 0.125); } break;
    // big hair, gold hoops, a loud fur jacket, knee boots and a handbag
    case 'big': { for (const [x, y, z, r] of [[0, 1.77, -0.05, 0.15], [0.09, 1.68, -0.07, 0.1], [-0.09, 1.68, -0.07, 0.1], [0.1, 1.57, -0.08, 0.09], [-0.1, 1.57, -0.08, 0.09], [0, 1.6, -0.13, 0.13], [0, 1.48, -0.14, 0.11]]) add(S(r, 0, r === 0.15 ? Math.PI * 0.5 : Math.PI), 'hair', 'Head', x, y, z); for (const x of [-0.115, 0.115]) { const t = new THREE.TorusGeometry(0.034, 0.008, 5, 14); t.rotateY(Math.PI / 2); add(t, 'metal', 'Head', x, 1.585, 0.01); } } break;
    case 'pencil': { const c = new THREE.CylinderGeometry(0.172, 0.178, 0.5, 16, 1, true); c.scale(1.08, 1, 0.86); add(c, 'top', 'Hips', 0, 0.83, 0); const d = new THREE.CylinderGeometry(0.17, 0.176, 0.5, 16, 1, true); d.scale(-1.08, 1, 0.86); add(d, 'top2', 'Hips', 0, 0.83, 0); } break;
    case 'fur': for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const a = (i + (r % 2) / 2) / 12 * Math.PI * 2, w = [0.165, 0.175, 0.18, 0.19][r]; add(new THREE.IcosahedronGeometry([0.075, 0.066, 0.064, 0.07][r], low ? 0 : 1), (i * 5 + r * 3) % 7 < 2 ? 'hat' : 'acc', r < 1 ? 'Chest' : 'Torso', Math.sin(a) * w, 1.45 - r * 0.095, Math.cos(a) * w * 0.74); } break;
    case 'boots': for (const [x, b] of [[0.1, 'LowerLegL'], [-0.1, 'LowerLegR']]) { add(new THREE.CylinderGeometry(0.1, 0.092, 0.44, 12), 'shoe', b, x, 0.3, -0.015); const t = new THREE.TorusGeometry(0.096, 0.016, 5, 14); t.rotateX(Math.PI / 2); add(t, 'metal', b, x, 0.51, -0.015); } break;
    case 'bag': add(B(0.09, 0.15, 0.2), 'hat', 'Hips', -0.27, 0.93, 0.02); add(B(0.095, 0.03, 0.06), 'metal', 'Hips', -0.27, 0.98, 0.1); add(B(0.015, 0.44, 0.02), 'metal', 'Hips', -0.22, 1.2, 0.02, 0, -0.18); break;
    // the wild ones
    case 'ripped': { const e = (r, sx, sy, sz, b, x, y, z) => { const s = S(r); s.scale(sx, sy, sz); add(s, 'skin', b, x, y, z); }; for (const x of [1, -1]) { const l = x > 0 ? 'L' : 'R'; e(0.1, 1, 0.78, 0.6, 'Chest', x * 0.085, 1.4, 0.082); e(0.1, 0.95, 0.85, 0.9, 'Chest', x * 0.2, 1.47, -0.02); e(0.075, 1.5, 0.95, 1, 'UpperArm' + l, x * 0.33, 1.455, -0.03); e(0.058, 1.6, 0.9, 0.95, 'LowerArm' + l, x * 0.52, 1.45, -0.03); e(0.07, 1.1, 0.8, 0.8, 'Chest', x * 0.09, 1.54, -0.05); for (let i = 0; i < 3; i++) e(0.042, 1, 0.72, 0.5, 'Torso', x * 0.045, 1.27 - i * 0.068, 0.108); } } break;
    case 'trunks': { const c = new THREE.CylinderGeometry(0.176, 0.19, 0.2, 14, 1, true); c.scale(1.06, 1, 0.84); add(c, 'acc', 'Hips', 0, 0.96, 0); for (const [x, b] of [[0.1, 'UpperLegL'], [-0.1, 'UpperLegR']]) add(new THREE.CylinderGeometry(0.108, 0.118, 0.24, 12, 1), 'acc', b, x, 0.8, -0.005); } break;
    case 'band': { const t = new THREE.CylinderGeometry(0.138, 0.138, 0.035, 18, 1, true); t.scale(0.97, 1, 1.13); add(t, 'acc', 'Head', 0, 1.755, -0.03); } break;
    case 'midriff': { const c = new THREE.CylinderGeometry(0.152, 0.156, 0.13, 16, 1, true); c.scale(1.08, 1, 0.8); add(c, 'skin', 'Torso', 0, 1.13, 0.002); } break;
    case 'mini': { const c = new THREE.CylinderGeometry(0.168, 0.235, 0.3, 16, 1, true); c.scale(1.04, 1, 0.88); add(c, 'acc', 'Hips', 0, 0.93, 0); const d = new THREE.CylinderGeometry(0.166, 0.233, 0.3, 16, 1, true); d.scale(-1.04, 1, 0.88); add(d, 'acc', 'Hips', 0, 0.93, 0); for (const [x, b] of [[0.1, 'UpperLegL'], [-0.1, 'UpperLegR']]) add(new THREE.CylinderGeometry(0.1, 0.104, 0.16, 12, 1), 'acc', b, x, 0.82, -0.005); } break;
    case 'wrap': { const c = new THREE.CylinderGeometry(0.17, 0.24, 0.46, 16, 1, true, 0.35, 5.6); c.scale(1.04, 1, 0.9); add(c, 'acc', 'Hips', 0, 0.86, 0); const d = new THREE.CylinderGeometry(0.168, 0.238, 0.46, 16, 1, true, 0.35, 5.6); d.scale(-1.04, 1, 0.9); add(d, 'acc', 'Hips', 0, 0.86, 0); add(S(0.045), 'acc', 'Hips', 0.15, 1.06, 0.09); for (const [x, b] of [[0.1, 'UpperLegL'], [-0.1, 'UpperLegR']]) add(new THREE.CylinderGeometry(0.1, 0.104, 0.2, 12, 1), 'top', b, x, 0.82, -0.005); } break;
    case 'bikini': { const c = new THREE.CylinderGeometry(0.168, 0.16, 0.13, 16, 1, true); c.scale(1.08, 1, 0.84); add(c, 'acc', 'Torso', 0, 1.345, 0.002); for (const x of [-0.08, 0.08]) add(B(0.022, 0.16, 0.2), 'acc', 'Torso', x, 1.47, 0.005); const d = new THREE.CylinderGeometry(0.174, 0.18, 0.17, 16, 1, true); d.scale(1.05, 1, 0.86); add(d, 'acc', 'Hips', 0, 0.955, 0); for (const [x, b] of [[0.1, 'UpperLegL'], [-0.1, 'UpperLegR']]) add(new THREE.CylinderGeometry(0.106, 0.108, 0.07, 12, 1), 'acc', b, x, 0.87, -0.005); } break;
    case 'pack': add(B(0.3, 0.42, 0.17), 'acc', 'Torso', 0, 1.33, -0.21); add(B(0.32, 0.1, 0.12), 'top2', 'Torso', 0, 1.57, -0.2); for (const x of [-0.1, 0.1]) add(B(0.045, 0.36, 0.02), 'acc', 'Torso', x, 1.36, 0.125); add(B(0.4, 0.05, 0.05), 'eye', 'Torso', 0, 1.06, 0.12); break;
    case 'bandana': dome(0.141, 0.13, 'acc', 1.735); add(B(0.05, 0.12, 0.02), 'acc', 'Head', 0.03, 1.68, -0.19, 0.4); break;
    case 'gut': { const s = S(0.155); s.scale(1, 0.85, 0.85); add(s, 'top', 'Torso', 0, 1.13, 0.045); } break;
    case 'cut': { for (const x of [1, -1]) add(B(0.125, 0.4, 0.27), 'eye', 'Torso', x * 0.135, 1.3, -0.012); add(B(0.34, 0.4, 0.06), 'eye', 'Torso', 0, 1.3, -0.13); add(S(0.075), 'metal', 'Torso', 0, 1.36, -0.105); } break;
    case 'brim': { dome(0.142, 0.13, 'hat', 1.74); const c = new THREE.CylinderGeometry(0.24, 0.255, 0.014, 20); c.scale(0.95, 1, 1.08); add(c, 'hat', 'Head', 0, 1.752, -0.02); } break;
    case 'mohawk': for (let i = 0; i < 7; i++) { const a = -0.7 + i * 0.36, c = new THREE.ConeGeometry(0.042, 0.2, 6); c.scale(0.45, 1, 1); c.translate(0, 0.2, 0); c.rotateX(-a); add(c, 'hat', 'Head', 0, 1.735, -0.04); } break;
    case 'spikes': for (const x of [1, -1]) for (let i = 0; i < 4; i++) { const c = new THREE.ConeGeometry(0.018, 0.06, 5); c.rotateZ(-x * 0.5); add(c, 'metal', 'Chest', x * (0.12 + i * 0.035), 1.575 - i * 0.018, -0.03); } { const t = new THREE.TorusGeometry(0.075, 0.014, 5, 14); t.rotateX(Math.PI / 2); add(t, 'metal', 'Chest', 0, 1.555, -0.02); } break;
    case 'apron': add(B(0.3, 0.62, 0.03), 'acc', 'Torso', 0, 1.08, 0.135); break;
  }
  return g;
}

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

const SKIN = [0xf0c4a0, 0xdca67c, 0xc48a5e, 0x9a6440, 0x70452c, 0x52311f], HAIR = [0x1c1512, 0x3a2418, 0x6a4425, 0xb98b4a, 0x8d8a86, 0x7a2b1c, 0x24242c], TOPS = [0xc8443c, 0x2f7f8a, 0xe0a83a, 0x35508a, 0xe8e2d4, 0x5d7a4a, 0x7d4a7a, 0xd8764a, 0x24262c, 0x8fb4c8, 0xe28aa0], PANTS = [0x2f3d5a, 0x4a5a78, 0x23242a, 0x6b5a44, 0x8a7d68, 0x3c4038];
const hex = (h) => new THREE.Color(h);
export function randomLook(o = {}) { const t = rnd.pick(TOPS), p = rnd.pick(PANTS); return { skin: rnd.pick(SKIN), hair: rnd.pick(HAIR), top: t, top2: rnd.chance(0.5) ? t : rnd.pick(TOPS), pants: p, pants2: p, shoe: rnd.pick([0xe8e4da, 0x22242a, 0x8a4a34, 0x5a5e66]), sole: 0xe8e4da, acc: rnd.pick(TOPS), eye: 0x14110f, metal: 0xc8b070, hat: rnd.pick(TOPS), ...o }; }
export const LOOKS = {
  hero: { skin: 0xc98e64, hair: 0x1a1310, top: 0xd8412f, top2: 0xf1e6cf, pants: 0x27324a, pants2: 0x27324a, shoe: 0xf4f0e6, sole: 0xd8412f, acc: 0xf1e6cf, eye: 0x101012, metal: 0xe0b04c, hat: 0x222222 },
  cop: { skin: 0xd09a72, hair: 0x2a1c14, top: 0x2a4a80, top2: 0x213c6a, pants: 0x161d30, pants2: 0x161d30, shoe: 0x101114, sole: 0x101114, acc: 0x101114, eye: 0x101114, metal: 0xf0c850, hat: 0x141c34 },
  swat: { skin: 0xc08a64, hair: 0x201612, top: 0x272c34, top2: 0x272c34, pants: 0x20242b, pants2: 0x14171c, shoe: 0x0e0f12, sole: 0x0e0f12, acc: 0x14171c, eye: 0x4a90c8, metal: 0xe8e8e8, hat: 0x14171c },
  gang: { skin: 0xb07a52, hair: 0x1a1310, top: 0x6d2f8f, top2: 0x232028, pants: 0x232028, pants2: 0x232028, shoe: 0xeae6dc, sole: 0x6d2f8f, acc: 0x6d2f8f, eye: 0x111111, metal: 0xe0b04c, hat: 0x6d2f8f },
  lou: { skin: 0xe2b48c, hair: 0x8f8c8a, top: 0xc8443c, top2: 0xc8443c, pants: 0x3a3a42, pants2: 0x3a3a42, shoe: 0x2a2a2e, sole: 0x2a2a2e, acc: 0xf4efe4, eye: 0x1a1512, metal: 0xccaa66, hat: 0xffffff },
  vin: { skin: 0xd09a72, hair: 0x3a2418, top: 0x3c5a78, top2: 0x3c5a78, pants: 0x5a4c3a, pants2: 0x5a4c3a, shoe: 0x3a2a20, sole: 0x222222, acc: 0xe8762a, eye: 0x111111, metal: 0xf4f0e0, hat: 0xf0c22c },
  dice: { skin: 0x70452c, hair: 0x181210, top: 0xf0c22c, top2: 0x1f8a83, pants: 0x1d1f26, pants2: 0x1d1f26, shoe: 0xf4f0e6, sole: 0x1f8a83, acc: 0x1f8a83, eye: 0x111111, metal: 0xe0b04c, hat: 0x1f8a83 },
  baron: { skin: 0xe6bd98, hair: 0xe8e4dc, top: 0xf0eadc, top2: 0xf0eadc, pants: 0xe6dfce, pants2: 0xe6dfce, shoe: 0x6a3a22, sole: 0x3a2014, acc: 0x8a1f2a, eye: 0x101012, metal: 0xe0b04c, hat: 0x222222 },
};

export class People {
  bodies = []; // everyone's mesh, so the shadow pass can swap in the light one
  async load() {
    const [glb, lod] = await Promise.all([asset('people.glb'), asset('people-lod.bin')]), g = this.gltf = await new GLTFLoader().parseAsync(glb, ''); { const n = new DataView(lod).getUint32(0, true); this.lod = JSON.parse(new TextDecoder().decode(new Uint8Array(lod, 4, n))); this.tris = new Uint16Array(lod.slice(4 + n)); } this.clips = Object.fromEntries(g.animations.map((a) => [a.name, a]));
    // clips never move the root sideways: the simulation owns position
    for (const a of g.animations) for (const t of a.tracks) if (/^Root\.position/.test(t.name)) for (let i = 0; i < t.values.length; i += 3) { t.values[i] = t.values[0]; t.values[i + 2] = t.values[2]; }
    this.pieces = {}; let skel; g.scene.traverse((o) => { if (o.isSkinnedMesh) { this.pieces[o.name] = o; skel ||= o.skeleton; } });
    this.names = skel.bones.map((b) => b.name); const first = Object.values(this.pieces)[0]; for (const o of Object.values(this.pieces)) if (o !== first) o.removeFromParent(); this.rig = g.scene; first.name = 'body';
    this.outfits = {}; this.shapes = {}; for (const k in OUTFITS) { this.outfits[k] = this.build('mid', ...OUTFITS[k]); this.shapes[k] = this.build('low', ...OUTFITS[k]); }
    for (const k in LATE) for (const [o, l] of [[this.outfits, 'mid'], [this.shapes, 'low']]) Object.defineProperty(o, k, { configurable: true, enumerable: true, get: () => { const v = this.build(l, ...LATE[k]); Object.defineProperty(o, k, { value: v, enumerable: true }); return v; } }); return this;
  }
  /** splash three colours over the cloth, one facet at a time: camouflage, or a very loud shirt */
  /** a skirt hangs from the hips and moves with the legs further down, so knees never poke through */
  drape(g, a, w) { const p = g.attributes.position, [H, L, R] = ['Hips', 'UpperLegL', 'UpperLegR'].map((b) => this.names.indexOf(b)), ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }; for (let i = 0; i < p.count; i++) { const t = ease((1.02 - p.getY(i)) / 0.3) * 0.92, s = ease((p.getX(i) + 0.13) / 0.26); a.set([H, L, R, H], i * 4); w.set([1 - t, t * s, t * (1 - s), 0], i * 4); } }
  splash(g, sets) { const p = g.attributes.position, c = g.attributes.aCh; for (const set of sets) { if (!set) continue; const ids = set.map((k) => CH[k]), hit = [ids[0], ids[1]]; for (let i = 0; i < c.count; i += 3) { if (!hit.includes(c.getX(i))) continue; const f = 900, x = p.getX(i) * f, y = p.getY(i) * f, z = p.getZ(i) * f, n = Math.sin(x * 1.1 + Math.sin(y * 0.9) * 2) + Math.sin(y * 1.3 + z * 1.2) + Math.sin(z * 0.9 - x * 0.7), v = ids[n < -0.55 ? 1 : n > 0.75 ? 2 : 0]; for (let q = 0; q < 3; q++) c.setX(i + q, v); } } return g; }
  /** 'mid' is what the street camera draws, 'low' is for shadows and the outline of somebody hidden */
  build(level, list, extras, ...sets) {
    const low = level === 'low';
    const geos = list.map((n) => { const src = this.pieces[n.replace('~', '')].geometry, map = SLOTS[n], slot = src.attributes._slot, [at, len] = this.lod[n.replace('~', '')][level], idx = this.tris.subarray(at, at + len), keep = []; for (let i = 0; i < idx.length; i += 3) if (map[slot.getX(idx[i])]) keep.push(idx[i], idx[i + 1], idx[i + 2]);
      const g = new THREE.BufferGeometry(), ch = new Float32Array(slot.count); for (let i = 0; i < ch.length; i++) { ch[i] = CH[map[slot.getX(i)]] ?? 0; }
      const sw = src.attributes.skinWeight, wf = new Float32Array(sw.count * 4), si = src.attributes.skinIndex, sf = new Uint16Array(si.count * 4); for (let i = 0; i < sw.count; i++) { wf.set([sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)], i * 4); sf.set([si.getX(i), si.getY(i), si.getZ(i), si.getW(i)], i * 4); }
      g.setAttribute('position', src.attributes.position); g.setAttribute('skinIndex', new THREE.BufferAttribute(sf, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wf, 4)); g.setAttribute('aCh', new THREE.BufferAttribute(ch, 1)); g.setIndex(keep); const out = g.toNonIndexed(); out.computeVertexNormals(); return sets.length ? this.splash(out, sets) : out; });
    for (const e of extras) for (const [g, ch, bone] of extra(e, low)) { const n = g.attributes.position.count, bi = this.names.indexOf(bone), a = new Uint16Array(n * 4), w = new Float32Array(n * 4); if (bone === 'Skirt') this.drape(g, a, w); else for (let i = 0; i < n; i++) { a[i * 4] = bi; w[i * 4] = 1; } g.scale(0.01, 0.01, 0.01); g.deleteAttribute('uv'); g.setAttribute('skinIndex', new THREE.BufferAttribute(a, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setAttribute('aCh', new THREE.BufferAttribute(new Float32Array(n).fill(ch), 1)); geos.push(g); }
    let all = mergeGeometries(geos); if (low) { all.deleteAttribute('normal'); all = mergeVertices(all, 1e-6); all.computeVertexNormals(); } all.computeBoundingSphere(); return all;
  }
  /** a loose limb: same material as people, not attached to anyone */
  loose() { const pal = { value: Array.from({ length: 12 }, () => new THREE.Color()) }, bld = { value: 0.5 }, m = new THREE.Mesh(this.outfits.hero, skinOf(pal, { value: 0 }, { value: 0.12 }, bld)); m.userData = { pal, bld }; m.castShadow = true; m.frustumCulled = false; return m; }
  /** cut the triangles that belong to some bones out of an outfit, centred on themselves */
  part(outfit, has) {
    const g = this.outfits[outfit], n = g.attributes.position.count, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ok = new Uint8Array(n), keep = []; for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let q = 0; q < 4; q++) { const v = sw.getComponent(i, q); if (v > w) { w = v; b = si.getComponent(i, q); } } ok[i] = has.test(this.names[b]) ? 1 : 0; } for (let i = 0; i < n; i += 3) if (ok[i] + ok[i + 1] + ok[i + 2] > 1) keep.push(i, i + 1, i + 2); if (!keep.length) return null;
    const o = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['aCh', 1]]) { const src = g.attributes[k], a = new Float32Array(keep.length * s); keep.forEach((v, i) => { for (let q = 0; q < s; q++) a[i * s + q] = src.getComponent(v, q); }); o.setAttribute(k, new THREE.BufferAttribute(a, s)); } o.center(); return o;
  }
  make(outfit, look, scale = 1.18) { return new Actor(this, outfit, look, scale); }
}

const _v = new THREE.Vector3(), skinOf = (pal, hurt, self, bld) => patch(new THREE.MeshStandardMaterial({ roughness: 0.72, envMapIntensity: 0.8 }), { name: 'person', uniforms: { uPal: pal, uHurt: hurt, uSelf: self, uBld: bld }, vhead: 'attribute float aCh; varying vec3 vPal, vB; uniform vec3 uPal[12];', vert: [['#include <begin_vertex>', '#include <begin_vertex>\n vPal=uPal[int(aCh+.5)]; vB=position*100.;']], head: 'varying vec3 vPal, vB; uniform float uHurt, uSelf, uBld;', frag: [['#include <color_fragment>', 'float bn=sin(vB.x*31.+sin(vB.y*23.)*2.)*sin(vB.y*27.+vB.z*35.)*.5+.5; vec3 pal=mix(vPal,vec3(.21,.003,.006),smoothstep(1.-uBld*1.1,1.12-uBld*1.1,bn)*step(.01,uBld)); diffuseColor.rgb=pal;'], ['#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pal*uSelf+vec3(1.,.15,.1)*uHurt; { vec3 rv=normalize(vViewPosition); totalEmissiveRadiance+=pal*pow(1.-max(dot(rv,normalize(vNormal)),0.),3.)*(.35+uNight*.3); }']] });

/* people behind leaves, awnings and walls are painted over whatever hides them: same colours, flat light */
const ghostOf = (pal, see, tint) => new THREE.ShaderMaterial({
  uniforms: { uPal: pal, uSee: see, uTint: tint, uNight: U.uNight }, depthFunc: THREE.GreaterDepth, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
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
  fragmentShader: `uniform float uSee, uNight; uniform vec3 uTint; varying vec3 vPal, vN; varying float vUp;
    void main(){ if(vUp<.14) discard; vec3 n=normalize(vN); float l=.5+.35*n.y+.25*max(dot(n,vec3(.57,.5,.57)),0.); float rim=pow(1.-max(dot(n,vec3(.4056,.8192,.4056)),0.),3.); gl_FragColor=vec4(vPal*l*mix(1.15,.7,uNight)+uTint*(.12+rim*.8),uSee); }`,
});

export class Actor {
  constructor(P, outfit, look, scale) {
    this.P = P; this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; const c = clone(P.rig); this.root.add(c); this.root.scale.setScalar(scale); this.rig = c; c.updateMatrixWorld = function (force) { if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, force || this.stale); this.stale = !this.visible; }; this.tops = []; c.traverse((o) => { if (o.isBone && !o.parent.isBone) this.tops.push(o); });
    c.traverse((o) => { if (o.isSkinnedMesh) this.mesh = o; if (o.name === 'WristR') this.hand = o; if (o.name === 'Head') this.head = o; });
    this.pal = { value: Array.from({ length: 12 }, () => new THREE.Color()) }; this.hurt = { value: 0 }; this.self = { value: 0.05 }; this.bld = { value: 0 }; this.cut = {}; this.bones = Object.fromEntries(this.mesh.skeleton.bones.map((b) => [b.name, b]));
    this.mesh.material = skinOf(this.pal, this.hurt, this.self, this.bld);
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; P.bodies.push(this.mesh); this.mixer = new THREE.AnimationMixer(c); this.acts = {};
    this.see = { value: 0 }; this.tint = { value: new THREE.Color(0x333333) }; const g = this.ghost = new THREE.SkinnedMesh(this.mesh.geometry, ghostOf(this.pal, this.see, this.tint)); g.bind(this.mesh.skeleton, this.mesh.bindMatrix); g.position.copy(this.mesh.position); g.quaternion.copy(this.mesh.quaternion); g.scale.copy(this.mesh.scale); g.frustumCulled = false; g.visible = false; g.renderOrder = 1; this.mesh.renderOrder = 2; this.mesh.parent.add(g); this.cur = null; this.dress(outfit, look); this.bare();
  }
  dress(outfit, look) { this.outfit = outfit; this.mesh.geometry = this.P.outfits[outfit]; this.mesh.boundingSphere = this.mesh.geometry.boundingSphere; this.mesh.userData.low = this.ghost.geometry = this.P.shapes[outfit]; this.ghost.boundingSphere = this.mesh.boundingSphere; const l = typeof look === 'string' ? LOOKS[look] : look; for (const k in CH) this.pal.value[CH[k]].copy(hex(l[k] ?? 0x888888)); }
  play(name, { fade = 0.16, speed = 1, once = false, force = false } = {}) {
    if (this.cur === name && !force) { this.acts[name].timeScale = speed; return; }
    const a = this.acts[name] || (this.acts[name] = this.mixer.clipAction(this.P.clips[name])); const prev = this.acts[this.cur];
    a.reset(); a.timeScale = speed; a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.setEffectiveWeight(1); a.play(); if (prev && prev !== a) { a.fadeIn(fade); prev.fadeOut(fade); } this.cur = name;
  }
  /** lose a part: the joint closes up and a wet stump covers it */
  sever(part, P, geo, mat) { const b = this.bones[P.at], s = this.stumps?.[part] || new THREE.Mesh(geo, mat), r = part === 'head' ? 0.0013 : 0.0015; (this.stumps ||= {})[part] = s; b.scale.setScalar(1e-3); s.position.copy(b.position); s.scale.setScalar(r); b.parent.add(s); this.cut[part] = P; this.bare(); }
  /** feet hang from the root of this rig, so a lost leg has to pull its foot up to the knee */
  mend() { for (const k in this.cut) { const f = this.cut[k].foot; if (!f) continue; const b = this.bones[f]; this.bones[this.cut[k].at].getWorldPosition(_v); b.parent.worldToLocal(_v); b.position.copy(_v); b.scale.setScalar(1e-3); } }
  reset() { this.mixer.stopAllAction(); this.cur = null; this.root.rotation.x = this.root.rotation.z = this.rig.rotation.y = 0; this.mk = this.pk = 0; this.hurt.value = 0; this.bld.value = 0; for (const k in this.cut) { const P = this.cut[k]; this.bones[P.at].scale.setScalar(1); if (P.foot) this.bones[P.foot].scale.setScalar(1); this.stumps[k].removeFromParent(); } this.cut = {}; this.bare(); }
  /** bones only need looking through when something is attached to one */
  bare() { const v = !!this.gunM || Object.keys(this.cut).length > 0; for (const b of this.tops) b.visible = v; }
  gun(k, left) { const id = this.mods && k ? gunKey(k, this.mods[k] || {}) : k; if (this.gunK === id) return; this.gunK = id; this.gunM?.removeFromParent(); this.gunM = k && GUNS[k] ? gunMesh(k, this.mods && (this.mods[k] || {})) : null; if (this.gunM) { (left ? this.bones.WristL : this.hand).add(this.gunM); if (left) this.gunM.rotation.y = Math.PI; } this.bare(); }
}
