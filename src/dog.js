// The dog. Follows you, rides along, goes for whoever is trying to kill you and brings back what they dropped. Nothing in this
// city can hurt it. One mesh, eleven bones, drawn from a handful of tubes.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { patch } from './gfx.js';
import { clamp, damp, dampA, dist, TAU } from './util.js';
import { groundY, clampWorld } from './city.js';

export const COATS = { rott: ['Black and tan', 0x1d1816, 0x9a5a2a, 0x9a5a2a], pit: ['Grey', 0x5d6168, 0xd8d4cc, 0x5d6168], gold: ['Sandy', 0xb98a52, 0xe4cfa4, 0xc79a60], snow: ['White', 0xe6e2d8, 0xf4f0e8, 0xd8c8b4] };
export const NAMES = ['Biscuit', 'Warrant', 'Meatball', 'Duchess', 'Evidence', 'Kevin'];
const BOND = [0, 12, 40], PERK = ['Bites, and brings you what they drop', 'Bites harder and drags people down', 'Finds hidden mixtapes near you'];
export const bond = (n) => (n >= BOND[2] ? 2 : n >= BOND[1] ? 1 : 0);

/* ---------- the body ---------- */
/** a tube through points [x, y, z, half width, half height], every point on one bone */
function tube(P, bone, top, low = top, seg = 9) {
  const pos = [], col = [], idx = [], a = new THREE.Color(top), b = new THREE.Color(low), c = new THREE.Color(), n = P.length;
  P.forEach(([x, y, z, w, h], i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dy, dz) || 1, ny = Math.abs(dz / l), nz = -Math.sign(dz || 1) * dy / l; for (let k = 0; k < seg; k++) { const t = k / seg * TAU, u = Math.sin(t); pos.push(x + Math.cos(t) * w, y + u * h * ny, z + u * h * nz); c.copy(b).lerp(a, clamp(u * 1.6 + 0.9, 0, 1)); col.push(c.r, c.g, c.b); } });
  const back = P[n - 1][2] > P[0][2]; for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const p = i * seg + k, q = i * seg + (k + 1) % seg, r = p + seg, s = q + seg; if (back) idx.push(p, q, r, q, s, r); else idx.push(p, r, q, q, r, s); }
  return skin(pos, col, idx, bone);
}
function skin(pos, col, idx, bone) { const g = new THREE.BufferGeometry(), n = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : bone)), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4)); return g; }
const ball = (x, y, z, r, bone, c, sy = 1, sz = 1) => tube([-1, -0.7, 0, 0.7, 1].map((t) => { const k = Math.sqrt(Math.max(0.0004, 1 - t * t)) * r; return [x, y, z + t * r * sz, k, k * sy]; }), bone, c, c, 7);
// pivots: body, head, tail, then upper and lower legs front left, front right, back left, back right
const PIV = [[0, 0.66, -0.05], [0, 0.84, 0.42], [0, 0.76, -0.52], ...[1, -1].map((s) => [s * 0.115, 0.62, 0.3]), ...[1, -1].map((s) => [s * 0.115, 0.64, -0.37]), ...[1, -1].map((s) => [s * 0.115, 0.36, 0.29]), ...[1, -1].map((s) => [s * 0.115, 0.38, -0.43])];
function body(k) {
  const [, A, B, L] = COATS[k] || COATS.rott, g = [
    tube([[0, 0.7, -0.57, 0.02, 0.02], [0, 0.7, -0.53, 0.1, 0.12], [0, 0.69, -0.39, 0.155, 0.175], [0, 0.69, -0.16, 0.135, 0.15], [0, 0.67, 0.1, 0.165, 0.2], [0, 0.68, 0.3, 0.185, 0.225], [0, 0.73, 0.44, 0.13, 0.17], [0, 0.76, 0.5, 0.04, 0.05]], 0, A, A),
    tube([[0, 0.6, 0.36, 0.09, 0.1], [0, 0.66, 0.47, 0.1, 0.12], [0, 0.72, 0.52, 0.03, 0.05]], 0, B, B), tube([[0, 0.72, 0.32, 0.13, 0.15], [0, 0.88, 0.47, 0.108, 0.118], [0, 1.01, 0.57, 0.1, 0.1]], 1, A, B), tube([[0, 0.85, 0.41, 0.128, 0.135], [0, 0.9, 0.465, 0.122, 0.13]], 1, 0xc9281f, 0xc9281f), ball(0, 0.78, 0.55, 0.035, 1, 0xf0c040),
    tube([[0, 1.03, 0.49, 0.02, 0.02], [0, 1.05, 0.53, 0.1, 0.095], [0, 1.06, 0.65, 0.128, 0.115], [0, 1.03, 0.75, 0.102, 0.09], [0, 0.99, 0.81, 0.07, 0.068]], 1, A, B), tube([[0, 0.99, 0.79, 0.074, 0.07], [0, 0.975, 0.94, 0.062, 0.056], [0, 0.975, 0.995, 0.03, 0.03]], 1, k === 'rott' ? B : A, B), ball(0, 1.0, 0.995, 0.03, 1, 0x14100f), ball(0.018, 0.915, 0.93, 0.03, 1, 0xe0708a, 0.5, 2),
    tube([[0, 0.75, -0.5, 0.04, 0.04], [0, 0.86, -0.64, 0.032, 0.032], [0, 1.0, -0.72, 0.012, 0.012]], 2, A)];
  for (const s of [1, -1]) {
    const i = s > 0 ? 0 : 1, x = s * 0.115; g.push(ball(s * 0.072, 1.085, 0.735, 0.021, 1, 0x100c0a), tube([[s * 0.085, 1.12, 0.6, 0.045, 0.03], [s * 0.115, 1.21, 0.585, 0.03, 0.02], [s * 0.135, 1.27, 0.6, 0.004, 0.004]], 1, A, A, 6));
    g.push(tube([[x, 0.7, 0.3, 0.07, 0.09], [x, 0.52, 0.295, 0.058, 0.07], [x, 0.35, 0.29, 0.042, 0.045]], 3 + i, A), tube([[x, 0.38, 0.29, 0.04, 0.042], [x, 0.12, 0.3, 0.034, 0.034], [x, 0.03, 0.3, 0.038, 0.036]], 7 + i, L), ball(x, 0.035, 0.335, 0.05, 7 + i, L, 0.7, 1.25));
    g.push(tube([[x, 0.74, -0.38, 0.08, 0.12], [x, 0.56, -0.38, 0.075, 0.1], [x, 0.37, -0.43, 0.046, 0.05]], 5 + i, A), tube([[x, 0.4, -0.42, 0.044, 0.046], [x, 0.24, -0.5, 0.034, 0.036], [x, 0.03, -0.46, 0.036, 0.034]], 9 + i, L), ball(x, 0.035, -0.42, 0.05, 9 + i, L, 0.7, 1.25));
  } return mergeGeometries(g);
}

export class Dog {
  constructor(G) {
    this.G = G; this.root = new THREE.Group(); this.root.scale.setScalar(1.16); this.root.visible = false; G.gfx.scene.add(this.root); this.bones = PIV.map(() => new THREE.Bone()); this.bones.forEach((b, i) => { const up = i === 0 ? null : i > 6 ? i - 4 : 0, p = PIV[i], q = up === null ? [0, 0, 0] : PIV[up]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.home = b.position.clone(); if (up !== null) this.bones[up].add(b); });
    this.x = this.z = this.y = this.h = this.v = this.ph = this.sit = this.lunge = this.wag = 0; this.cd = 0; this.t = 0; this.stray = 0; this.wait = 6; this.coat('gold');
  }
  get save() { return this.G.save.dog; }
  /** with you, on its feet and close enough to matter */
  get near() { const P = this.G.sim.player; return !!this.save && !this.save.home && dist(this.x, this.z, P.x, P.z) < 9; }
  coat(k) { if (this.k === k) return; this.k = k; const g = body(k); if (!this.mesh) { this.mesh = new THREE.SkinnedMesh(g, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }), { name: 'dog', frag: [['#include <emissivemap_fragment>', 'totalEmissiveRadiance=diffuseColor.rgb*(.05+uNight*.3);']] })); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.add(this.bones[0]); this.root.add(this.mesh); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(this.bones)); } else { this.mesh.geometry.dispose(); this.mesh.geometry = g; } }
  put(x, z) { this.x = x; this.z = z; this.y = groundY(x, z); this.v = 0; this.prey = this.bone = null; }
  reset() { this.stray = 0; this.wait = 6; this.prey = this.bone = null; this.root.visible = false; }
  bark(n = 1) { for (let i = 0; i < n; i++) setTimeout(() => this.G.audio.bark(this.x, this.z), i * 260); }

  /** steer towards a point; true when there */
  go(tx, tz, sp, dt, near = 0.5) {
    const d = dist(this.x, this.z, tx, tz); if (d < near) { this.v = damp(this.v, 0, 12, dt); return true; } const w = this.side > 0 ? this.way * 1.2 : 0; this.h = dampA(this.h, Math.atan2(tx - this.x, tz - this.z) + w, 11, dt); this.v = damp(this.v, Math.min(sp, d * 5 + 1), 8, dt); const x0 = this.x, z0 = this.z; this.x += Math.sin(this.h) * this.v * dt; this.z += Math.cos(this.h) * this.v * dt;
    const s = this.G.sim, h = s.hitStatic(this.x, this.z, 0.34, this.y); if (h) { this.x += h.nx * h.pen; this.z += h.nz * h.pen; } this.side = Math.max(0, (this.side || 0) - dt); if (dist(x0, z0, this.x, this.z) < this.v * dt * 0.35 && this.v > 1.5 && !(this.side > 0)) { this.side = 0.5; this.way = this.way > 0 ? -1 : 1; } return false;
  }
  /** a stray finds you once you have a job to your name, sits down and waits to be asked */
  visit(dt) {
    const G = this.G, s = G.sim, P = s.player; if (!this.stray) { if (G.save.story < 1 || G.jobs.cur || s.stars || P.car || s.room || G.foe || G.turf.at || G.m !== 'play') { this.wait = Math.max(this.wait, 3); return; } if ((this.wait -= dt) > 0) return; this.coat('gold'); const a = P.h + Math.PI, q = [0, 0.8, -0.8, 1.6, -1.6].map((o) => [P.x + Math.sin(a + o) * 13, P.z + Math.cos(a + o) * 13]).find(([x, z]) => s.away(x, z) && !s.hitStatic(x, z, 0.5) && s.los(x, z, P.x, P.z)); if (!q) { this.wait = 2; return; } this.stray = 1; this.put(...q); this.bark(2); }
    const D = dist(this.x, this.z, P.x, P.z); if (D > 60 || G.jobs.cur || G.turf.fight || s.room) { this.stray = 0; this.wait = 20; this.root.visible = false; return; } this.sit = damp(this.sit, D < 4.2 && this.v < 0.4 ? 1 : 0, 6, dt); if (D > (this.stray > 1 ? 5 : 2.6)) { this.stray = 1; this.go(P.x, P.z, D > 9 ? 7.5 : 3.6, dt, 2.5); } else { if (this.stray < 2) { this.stray = 2; this.bark(); } this.v = damp(this.v, 0, 12, dt); this.h = dampA(this.h, Math.atan2(P.x - this.x, P.z - this.z), 6, dt); }
  }
  offer() { const P = this.G.sim.player; return this.stray && !this.save && !P.car && dist(this.x, this.z, P.x, P.z) < 3.4 ? { label: 'Pet the dog', sub: 'A stray. It has been following you', run: () => this.adopt() } : null; }
  adopt() {
    const G = this.G; this.bark(2); G.mode('pause'); let name = null; const done = (n) => { name = n; G.ui.close(); }; G.ui.sheet('What do you call it?', (b) => { G.ui.text(b, 'It bites whoever is after you and brings back what they drop. Nothing can hurt it.'); for (const n of NAMES) G.ui.row(b, n, '', '', () => done(n)); G.ui.row(b, 'Coat', 'Tap to change', COATS[this.k][0], () => this.next()); }, () => { G.save.dog = { name: name || NAMES[0], coat: this.k, n: 0, home: false }; this.stray = 0; G.mode('play'); G.audio.win(); G.pop(`${G.save.dog.name} is yours`, null, 'hot'); G.store(); });
  }
  next() { const L = Object.keys(COATS); this.coat(L[(L.indexOf(this.k) + 1) % L.length]); if (this.save) this.save.coat = this.k; }
  /** a tap on your own dog */
  pet() { this.G.audio.bark(this.x, this.z); this.wag = 2.5; this.G.fx.puffs(this.x, this.y + 1.3, this.z, 5, { r: 1, gr: 0.35, b: 0.5, s0: 0.25, s1: 0.5, a: 0.9, life: 0.7 }); }

  update(dt, still) {
    const G = this.G, s = G.sim, P = s.player, S = this.save; this.t += dt; if (!S) { this.visit(dt); this.pose(dt); return; } this.coat(S.coat || 'gold'); if (S.home || P.dead) { this.root.visible = false; this.off = true; return; }
    if (P.car) { this.root.visible = false; this.off = true; this.prey = this.bone = null; return; } if (this.off || dist(this.x, this.z, P.x, P.z) > 34 || this.room !== s.room) { this.off = false; this.room = s.room; this.put(P.x - Math.sin(P.h + 0.6) * 1.4, P.z - Math.cos(P.h + 0.6) * 1.4); this.h = P.h; } if (still) return this.pose(dt);
    this.cd -= dt; const lv = bond(S.n), D = dist(this.x, this.z, P.x, P.z); this.scan = (this.scan || 0) - dt;
    if (this.scan <= 0 && !s.room) {
      this.scan = 0.3; const H = G.hunt; let T = H && !H.model && !H.dead && dist(H.x, H.z, P.x, P.z) < 20 ? H : s.hostile(P.x, P.z, 14); if (T?.model) T = null; if (T && T !== this.prey && !this.prey && s.t - (this.barkT || -9) > 5) { this.barkT = s.t; this.bark(2); } this.prey = T;
      if (this.bone && !s.pickups.includes(this.bone)) this.bone = null; if (!T && !this.bone && D < 12) { let bd = 15; for (const p of s.pickups) { if (p.keep || !['cash', 'ammo', 'item', 'nade', 'fire'].includes(p.kind) || p.t < 0.6) continue; const a = dist(p.x, p.z, P.x, P.z); if (a > 3.6 && a < bd && s.los(this.x, this.z, p.x, p.z)) { bd = a; this.bone = p; this.got = false; } } }
      if (lv > 1 && !T && s.t - (this.sniffT || -99) > 70) { const q = s.pickups.find((p) => p.kind === 'tape' && dist(p.x, p.z, P.x, P.z) < 120); if (q && !G.jobs.cur && !G.way) { this.sniffT = s.t; G.way = { x: q.x, z: q.z, n: 'whatever that smell is' }; G.plan(); this.bark(3); G.pop(`${S.name} smells something`, null, 'hot'); } }
    }
    const T = this.prey; if (T && (T.dead || T.gone)) this.prey = null; else if (T) this.attack(T, lv, dt); else if (this.bone) this.fetch(dt); else this.heel(D, dt);
    this.y = damp(this.y, groundY(this.x, this.z), 18, dt); clampWorld(this, 0.3); this.pose(dt);
  }
  attack(T, lv, dt) {
    const G = this.G, s = G.sim; this.sit = damp(this.sit, 0, 10, dt); const d = dist(this.x, this.z, T.x, T.z); if (d > 1.15) this.go(T.x, T.z, 10.5, dt, 1); else { this.v = damp(this.v, 0, 14, dt); this.h = dampA(this.h, Math.atan2(T.x - this.x, T.z - this.z), 16, dt); }
    if (d < 1.35 && this.cd <= 0) { this.cd = 1.15 - lv * 0.1; this.lunge = 1; const dmg = 15 + G.save.lvl * 1.4 + lv * 8; T.last = { t: s.t, kind: 'bite', dx: Math.sin(this.h), dz: Math.cos(this.h) }; s.fx.splat(T.x, (T.y || 0) + 1, T.z, Math.sin(this.h), Math.cos(this.h)); G.audio.punch(T.x, T.z); s.hurtPed(T, dmg, { role: 'crew', dog: true, x: this.x, z: this.z }); if (T.dead) this.score(3); else { T.stun = Math.max(T.stun || 0, T.elite || T.boss ? 0.3 : 0.55 + lv * 0.25); T.burst = 0; this.score(1); } G.daily('dog'); }
  }
  score(n) { const S = this.save, a = bond(S.n); S.n += n; const b = bond(S.n); if (b > a) { this.G.pop(`${S.name}: ${PERK[b].toLowerCase()}`, null, 'hot'); this.G.audio.win(); } }
  fetch(dt) {
    const s = this.G.sim, P = s.player, B = this.bone; this.sit = damp(this.sit, 0, 10, dt); if (!this.got) { if (this.go(B.x, B.z, 9, dt, 0.7)) { this.got = true; this.score(0.25); } return; }
    if (this.go(P.x, P.z, 9, dt, 1.5)) { this.bone = null; return; } B.x = this.x + Math.sin(this.h) * 0.9; B.z = this.z + Math.cos(this.h) * 0.9; B.m.position.x = B.x; B.m.position.z = B.z;
  }
  heel(D, dt) {
    const P = this.G.sim.player, v = Math.hypot(P.vx, P.vz), a = P.h + Math.PI - 0.75, tx = P.x + Math.sin(a) * 1.7, tz = P.z + Math.cos(a) * 1.7; this.idle = v < 0.4 && D < 3.2 ? (this.idle || 0) + dt : 0;
    if (this.idle > 1.2) { this.v = damp(this.v, 0, 12, dt); this.sit = damp(this.sit, 1, 5, dt); this.h = dampA(this.h, Math.atan2(P.x - this.x, P.z - this.z), 3, dt); return; } this.sit = damp(this.sit, 0, 9, dt); this.go(tx, tz, D > 6 ? 11 : Math.max(2.4, v * 1.12 + (D > 2.6 ? 1.5 : 0)), dt, 0.7);
  }
  /** a trot that opens into a gallop, a proper sit, and a tail */
  pose(dt) {
    const s = this.G.sim, on = (this.stray || (this.save && !this.save.home)) && (s.room ? this.room === s.room : !s.away(this.x, this.z)); this.root.visible = !!on; if (!on || !this.mesh) return; this.root.position.set(this.x, this.y, this.z); this.root.rotation.y = this.h;
    const B = this.bones, v = this.v, k = this.sit, run = clamp((v - 4.5) / 3, 0, 1), amp = clamp(v / 3, 0, 1) * (0.5 + run * 0.45), p = this.ph += dt * (v < 0.3 ? 0 : 5 + v * 1.25), L = this.lunge = Math.max(0, this.lunge - dt * 3.2), S = Math.sin(L * Math.PI); this.wag = Math.max(0, this.wag - dt);
    B[0].rotation.x = -0.62 * k - S * 0.28 + Math.sin(p) * 0.13 * run; B[0].position.y = B[0].home.y - 0.17 * k + Math.abs(Math.sin(p)) * 0.05 * amp + run * Math.max(0, Math.sin(p + 0.6)) * 0.1; B[0].position.z = B[0].home.z + S * 0.35;
    B[1].rotation.set(0.42 * k + S * 0.3 + run * 0.12 + Math.sin(p + 1) * 0.06 * amp + Math.sin(this.t * 1.7) * 0.03, S ? Math.sin(this.t * 38) * 0.3 * S : Math.sin(this.t * 0.6) * 0.16 * (1 - amp), 0); B[2].rotation.set(run * 0.7 - 0.1 - k * 0.25, Math.sin(this.t * (this.wag > 0 || k > 0.5 ? 15 : 8)) * (0.35 + (this.wag > 0 ? 0.5 : 0)) * (1 - run * 0.7), 0);
    for (let i = 0; i < 4; i++) { const back = i > 1, side = i % 2, off = run > 0.5 ? (back ? Math.PI + side * 0.5 : side * 0.5) : (back !== !!side ? 0 : Math.PI), w = Math.sin(p + off), f = Math.max(0, Math.cos(p + off)); B[3 + i].rotation.x = w * amp * (back ? 0.9 : 1) + (back ? -0.95 * k : 0.62 * k) - (back ? 0 : S * 0.9); B[7 + i].rotation.x = (back ? -0.55 : 0.9) * f * amp + (back ? 1.55 * k : 0) + (back ? 0 : S * 0.7); }
  }
  /** its line on your phone */
  tab(b) { const S = this.save, ui = this.G.ui; if (!S) return; const l = bond(S.n); ui.row(b, S.name, `${PERK[l]}${l < 2 ? `. Next: ${PERK[l + 1].toLowerCase()} (${Math.floor(S.n)}/${BOND[l + 1]})` : ''}`, S.home ? 'At home' : 'With you', () => { S.home = !S.home; this.off = true; this.G.store(); }); ui.row(b, 'Coat', '', COATS[S.coat || 'gold'][0], () => this.next()); }
}
