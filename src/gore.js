// Blood, guts and flying limbs. Purely visual: the simulation says who died and how, this decides how badly.
import * as THREE from 'three';
import { vis } from './fx.js';
import { patch } from './gfx.js';
import { rnd, clamp, dist, TAU } from './util.js';
import { BIT } from './maim.js';

const PARTS = {
  head: { at: 'Head', from: 'Neck', has: /^Head$/ }, armL: { at: 'UpperArmL', from: 'ShoulderL', has: /^(UpperArm|LowerArm|Wrist|Index\d|Middle\d|Ring\d|Pinky\d|Thumb\d)L$/ }, armR: { at: 'UpperArmR', from: 'ShoulderR', has: /^(UpperArm|LowerArm|Wrist|Index\d|Middle\d|Ring\d|Pinky\d|Thumb\d)R$/ },
  legL: { at: 'LowerLegL', from: 'UpperLegL', has: /^(LowerLeg|Foot|PT)L$/, foot: 'FootL' }, legR: { at: 'LowerLegR', from: 'UpperLegR', has: /^(LowerLeg|Foot|PT)R$/, foot: 'FootR' },
};
const LIMBS = Object.keys(PARTS), MEAT = [0x5a0809, 0x6e0c0c, 0x3c0507, 0x741210, 0x8e3a30, 0xcdbfa6], _d = new THREE.Object3D(), _c = new THREE.Color(), _v = new THREE.Vector3(), _q = new THREE.Vector3(), SIZE = 122;
/** what comes off next: an arm, a leg, the other arm, the head, the last leg. Never the same order twice, never the same part twice */
export const order = (cut = {}) => { const s = rnd() < 0.6 ? 'L' : 'R', o = s === 'L' ? 'R' : 'L', l = rnd() < 0.5 ? 'L' : 'R'; return ['arm' + s, 'leg' + l, 'arm' + o, 'head', 'leg' + (l === 'L' ? 'R' : 'L')].filter((k) => !cut[k]); };

export class Gore {
  constructor(scene, fx, people, audio) {
    this.scene = scene; this.fx = fx; this.people = people; this.audio = audio; this.k = 1; this.cache = {}; this.spurts = []; this.todo = []; this.ground = (x, z) => fx.ground(x, z);
    { const g = new THREE.IcosahedronGeometry(0.5, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + 0.25 * Math.sin(p.getX(i) * 9 + p.getY(i) * 7) + 0.15 * Math.sin(p.getZ(i) * 13); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); this.lump = g; this.wet = patch(new THREE.MeshStandardMaterial({ roughness: 0.2 }), { name: 'meat', frag: [['#include <normal_fragment_maps>', 'normal=normalize(normal+(texture2D(uNoise,vNormal.xy*.9+vNormal.z*.3).rgb-.5)*1.3);'], ['#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=.55+.9*texture2D(uNoise,vNormal.xy*.6+.3).r;']] }); this.N = 150; this.meat = new THREE.InstancedMesh(g, this.wet, this.N); this.meat.setColorAt(0, _c.set(0xffffff)); this.meat.castShadow = true; this.meat.frustumCulled = false; this.lumps = Array.from({ length: this.N }, () => ({ t: 9, life: 0 })); this.li = 0; for (let i = 0; i < this.N; i++) this.meat.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); scene.add(this.meat); this.red = patch(new THREE.MeshStandardMaterial({ color: 0x5e0708, roughness: 0.18 }), { name: 'gun' }); }
    // loose limbs, each with its own copy of the clothes and skin colours
    this.limbs = Array.from({ length: 20 }, () => { const m = people.loose(); m.visible = false; scene.add(m); return { m, t: 9, life: 0 }; }); this.bi = 0;
  }
  /** blood in the air: drops, and with a real hit a torn sheet and a mist as well. sp: how hard it is thrown, up: how high, s: how coarse */
  spray(x, y, z, n, dx, dz, sp = 5, up = 5, s = 0.3) {
    const F = this.fx, m = n * this.k, l = Math.hypot(dx, dz); F.drops(x, y, z, Math.ceil(m * 0.75), dx, dz, sp, up, s * 0.42, n > 6 ? 0.3 : 0.12); if (m < 10) return; F.mist(x, y, z, dx, dz, s * 3.2, 0.5);
    for (let i = 0; i < Math.min(4, m / 14); i++) { const a = l > 0.1 ? Math.atan2(dx, dz) + vis.range(-0.6, 0.6) : vis() * TAU; F.spurt(x, y, z, Math.sin(a), vis.range(0.1, 0.35) * up / 5, Math.cos(a), s * vis.range(4, 6.5)); }
  }
  /** streaks thrown outward in the direction of the shot */
  streaks(x, z, n, dx, dz, far = 4, spread = 0.6) { const a = Math.atan2(dx, dz), m = Math.ceil(n * this.k * 0.7); for (let i = 0; i < m; i++) { const q = dx || dz ? a + vis.range(-spread, spread) : (i + vis()) / m * TAU, d = vis.range(0, far * 0.22), l = vis.range(0.4, 0.85) * far; this.fx.splash(x + Math.sin(q) * d, z + Math.cos(q) * d, Math.sin(q), Math.cos(q), l, l * vis.range(0.45, 0.8), l / 14); if (vis() < 0.4) this.fx.blood(x + Math.sin(q) * l * 1.1, z + Math.cos(q) * l * 1.1, null, vis.range(0.5, 1.1)); } }
  lumpAt(x, y, z, o) { const i = this.li, b = this.lumps[i]; this.li = (i + 1) % this.N; Object.assign(b, { t: 0, life: rnd.range(8, 12), x, y, z, vx: 0, vy: 0, vz: 0, rx: rnd() * 6, ry: rnd() * 6, wx: rnd.range(-14, 14), s: 0.16, k: rnd.range(0.5, 1), wet: true }, o); this.meat.setColorAt(i, _c.set(o.c ?? rnd.pick(MEAT))); this.meat.instanceColor.needsUpdate = true; }
  chunks(x, y, z, n, dx, dz, sp = 5, s = 0.17) { for (let i = 0; i < n * this.k; i++) this.lumpAt(x, y, z, { vx: dx * rnd.range(0, 1.2) * sp + rnd.range(-1, 1) * sp * 0.6, vz: dz * rnd.range(0, 1.2) * sp + rnd.range(-1, 1) * sp * 0.6, vy: rnd.range(2.5, 8), s: s * rnd.range(0.5, 1.7) }); }
  /** any hit that lands on a person */
  hit(x, y, z, dx, dz, k = 1) { this.spray(x, y, z, 13 * k, dx, dz, 5, 4.5, 0.27); this.streaks(x, z, 1.4 * k, dx, dz, 3); if ((dx || dz) && vis() < 0.75) this.fx.stain(x, y, z, dx, dz, 3, 0.8 + 0.4 * k); if (rnd() < 0.3 * k) this.chunks(x, y, z, 1.4, dx, dz, 4, 0.1); }
  /** the shape of one part of a body, kept for the next time. The oldest go when there are too many */
  piece(who, part) { const C = this.cache, key = who + part; if (C[key] !== undefined) return C[key]; const K = Object.keys(C); if (K.length > 64) for (const k of K.slice(0, 24)) { if (this.limbs.some((L) => L.m.visible && L.m.geometry === C[k])) continue; C[k]?.dispose(); delete C[k]; } return (C[key] = this.people.part(who, PARTS[part].has)); }
  /** take one part off a body and send it flying */
  sever(p, part, dx, dz, sp = 5, burst) {
    const A = p.actor, P = PARTS[part]; if (A.cut[part]) return; if (!p.dead && BIT[part]) p.mask = (p.mask || 0) | BIT[part]; if (!(p.lie > 0) && !p.reel) { A.root.position.set(p.x, p.y, p.z); A.root.rotation.y = p.h; } const b = A.bones[P.at]; b.getWorldPosition(_v);  const x = _v.x, y = Math.max(_v.y, p.y + 0.3), z = _v.z; A.sever(part, P, this.lump, this.red); this.spurts.push({ p, b: P.at, t: rnd.range(2.2, 4), n: 0 }); this.spray(x, y, z, 18, dx, dz, 4, 7, 0.32);
    if (burst) { this.chunks(x, y, z, 9, dx, dz, 5, 0.13); return; } const geo = this.piece(A.outfit, part), L = this.limbs[this.bi]; this.bi = (this.bi + 1) % this.limbs.length; if (!geo) return; L.m.geometry = geo; L.m.visible = true; L.m.userData.pal.value.forEach((c, i) => c.copy(A.pal.value[i])); L.m.userData.bld.value = 0.55; L.m.scale.setScalar(SIZE * 1.15); Object.assign(L, { t: 0, life: 15, x, y, z, vx: dx * sp * rnd.range(0.5, 1.2) + rnd.range(-2, 2), vz: dz * sp * rnd.range(0.5, 1.2) + rnd.range(-2, 2), vy: rnd.range(4, 8.5), wx: rnd.range(-13, 13), wz: rnd.range(-13, 13), rest: 0, next: 0, r: part === 'head' ? 0.16 : 0.09 }); L.m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
  }
  /** nothing left to bury */
  burst(p, dx, dz, sp = 6) {
    const x = p.x, y = p.y + 1.1, z = p.z; for (const q of LIMBS) this.sever(p, q, dx || rnd.range(-1, 1), dz || rnd.range(-1, 1), sp * rnd.range(0.6, 1.2)); this.spurts = this.spurts.filter((s) => s.p !== p); p.gibbed = true; p.pooled = true; p.actor.root.visible = false; this.chunks(x, y, z, 22, dx, dz, sp, 0.21); this.spray(x, y, z, 70, dx * 0.5, dz * 0.5, 8, 9, 0.44); this.streaks(x, z, 9, 0, 0, 5.5); this.fx.blood(x, z, null, rnd.range(3.4, 4.6), 0.5); this.audio?.gib(x, z); this.fx.shake = Math.max(this.fx.shake, 0.35);
  }
  /** the next part goes in t seconds, so a body comes apart piece by piece and not all at once */
  later(p, t, fn) { this.todo.push({ p, t, fn }); }
  /** take n parts off one after another, then maybe blow up whatever is left */
  apart(p, n, dx, dz, sp, gap = 0.13, pop = 0) {
    const L = order(p.actor.cut).slice(0, n); L.forEach((k, i) => { const f = () => { this.sever(p, k, dx || rnd.range(-1, 1), dz || rnd.range(-1, 1), sp * rnd.range(0.7, 1.2)); this.audio?.gib(p.x, p.z); }; if (i) this.later(p, i * gap, f); else f(); });
    if (pop) this.later(p, Math.max(1, L.length) * gap + pop, () => this.burst(p, dx, dz, sp));
  }
  /** somebody still standing loses a part. Returns which one, or null when they are not that hurt yet */
  maim(p, share, h = {}) {
    if (this.k < 1) return null; const cut = p.actor.cut, n = Object.keys(cut).length; if (share > [0.55, 0.3, 0.12, 0.05, 0][n] || (p.maimT || -9) > this.fx.time - 0.22) return null; p.maimT = this.fx.time;
    const L = order(cut).filter((q) => q !== 'head'), leg = rnd() < (n ? 0.62 : 0.3), k = L.find((q) => q.startsWith('leg') === leg) || L[0]; if (!k) return null; this.sever(p, k, h.dx || 0, h.dz || 0, 5); this.audio?.gib(p.x, p.z); return k;
  }
  /** h: how it happened { kind, dx, dz, d, crit, rage, near, exec } */
  death(p, h = {}) {
    const dx = h.dx || 0, dz = h.dz || 0, u = rnd(), y = p.y + 1.3, k = h.kind; p.actor.bld.value = Math.max(p.actor.bld.value, 0.45); if (k === 'bleed') { this.fx.blood(p.x, p.z, null, rnd.range(1.6, 2.4), 0.6); return; }
    this.spray(p.x, y, p.z, 26, dx, dz, 6, 6, 0.34); this.streaks(p.x, p.z, 4, dx, dz, 5); if (dx || dz) this.fx.stain(p.x, y, p.z, dx, dz, 4, 1.4); if (this.k < 1 || k === 'fire') return;
    if (h.exec) { this.sever(p, 'head', dx, dz, 6, true); this.spray(p.x, p.y + 1.7, p.z, 46, dx, dz, 7, 8, 0.4); this.streaks(p.x, p.z, 7, dx, dz, 6, 0.4); this.audio?.gib(p.x, p.z); return; }
    if (k === 'blast') return this.apart(p, 3, dx, dz, 8, 0.12, 0.16);
    if (k === 'car') { this.streaks(p.x, p.z, 5, dx, dz, 9, 0.12); if (h.d < 24) { this.audio?.gib(p.x, p.z); return; } return this.apart(p, h.d > 30 ? 2 : 1, dx, dz, 7, 0.18, h.d > 32 && u < 0.3 ? 0.3 : 0); }
    if (k === 'shotgun' && h.near) return this.apart(p, u < 0.3 ? 2 : 1, dx, dz, 7, 0.18, u < 0.12 ? 0.3 : 0);
    if (k === 'bite') return this.apart(p, 1, dx, dz, 4); if (h.boss) return this.apart(p, 3, dx, dz, 6, 0.3); if (h.rage) return this.apart(p, 2, dx, dz, 6, 0.18, u < 0.25 ? 0.3 : 0);
    // a plain bullet leaves people in one piece. Heads and limbs are for shots you took your time over, and for the heavy stuff
    if (k === 'fists') this.chunks(p.x, y + 0.3, p.z, 5, dx, dz, 4, 0.06); else if (h.aimed === 'head' || (h.crit && u < 0.3)) this.sever(p, 'head', dx, dz, 5, u < 0.15); else if (u < 0.08) return this.apart(p, 1, dx, dz, 5); else this.chunks(p.x, y, p.z, 4, dx, dz, 4, 0.1);
    this.audio?.gib(p.x, p.z);
  }
  /** boots and tyres carry it with them */
  tracks(P) {
    const c = P.car, o = c || P, sp = c ? c.speed || 0 : Math.hypot(P.vx, P.vz); if (sp < 1 || (c && c.y > 0.6) || P.fly) return; const d = dist(o.x, o.z, o.bx ?? -999, o.bz ?? 0); if (d < (c ? 0.8 : 0.85)) return; o.bx = o.x; o.bz = o.z; if (this.fx.wetAt(o.x, o.z)) o.soak = c ? 34 : 14; if (!(o.soak > 0)) return; o.soak--; const a = Math.atan2(o.vx, o.vz), s = Math.sin(a), k = Math.cos(a), f = clamp(o.soak / 12, 0.25, 1);
    if (c) for (const q of [1, -1]) this.fx.track(o.x + k * q * 0.75 - s * 1.4, o.z - s * q * 0.75 - k * 1.4, 0.3, a, 3.1, true, f); else { o.foot = -(o.foot || 1); this.fx.track(o.x + k * o.foot * 0.16, o.z - s * o.foot * 0.16, 0.26, a, 1.9, false, f); }
  }
  update(dt, P) {
    if (dt && P) this.tracks(P); const t = this.fx.time;
    if (dt && this.todo.length) { const L = this.todo; this.todo = L.filter((q) => (q.t -= dt) > 0); for (const q of L) if (q.t <= 0 && !q.p.gone && !q.p.gibbed) q.fn(); }
    for (const s of this.spurts) { s.t -= dt; if (s.p.gone || s.p.gibbed) { s.t = 0; continue; } if (!s.p.actor.root.visible || !dt) continue; s.n -= dt; if (s.n > 0) continue; s.n = 0.045; const b = s.p.actor.bones[s.b]; b.getWorldPosition(_v); b.parent.getWorldPosition(_q); const pump = 0.35 + 0.65 * Math.max(0, Math.sin(t * 11)), l = _v.distanceTo(_q) || 1, ux = (_v.x - _q.x) / l, uz = (_v.z - _q.z) / l; this.spray(_v.x, _v.y, _v.z, 3, ux, uz, 2.6 * pump, 5.5 * pump * Math.min(1, s.t), 0.24); if (rnd() < 0.09) this.fx.blood(_v.x + ux * pump * 1.6 + rnd.range(-0.3, 0.3), _v.z + uz * pump * 1.6 + rnd.range(-0.3, 0.3), null, rnd.range(0.4, 0.9), 0.2); } this.spurts = this.spurts.filter((s) => s.t > 0);
    this.meat.visible = this.lumps.some((b) => b.t <= b.life + 0.1);
    if (dt) this.lumps.forEach((b, i) => { if (b.t > b.life + 0.1) return; b.t += dt; if (!b.still) { b.vy -= 16 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const g = this.ground(b.x, b.z) + b.s * 0.25; if (b.y < g) { b.y = g; if (b.wet) { b.wet = false; this.fx.blood(b.x, b.z, null, b.s * rnd.range(2.5, 4.5), 0.1); } b.vy = b.vy < -3 ? -b.vy * 0.28 : 0; b.vx *= 0.5; b.vz *= 0.5; b.wx *= 0.3; if (!b.vy && Math.hypot(b.vx, b.vz) < 0.2) b.still = true; } b.rx += b.wx * dt; } const f = b.t > b.life ? 0 : Math.min(1, (b.life - b.t) * 1.5); if (b.t > b.life) b.still = false; _d.position.set(b.x, b.y, b.z); _d.rotation.set(b.rx, b.ry, 0); _d.scale.set(b.s * f, b.s * b.k * f, b.s * 0.8 * f); _d.updateMatrix(); this.meat.setMatrixAt(i, _d.matrix); this.meat.instanceMatrix.needsUpdate = true; });
    if (dt) for (const L of this.limbs) { if (L.t > L.life) continue; L.t += dt; const m = L.m; if (L.t > L.life) { m.visible = false; continue; } if (!L.rest) { L.vy -= 17 * dt; L.x += L.vx * dt; L.y += L.vy * dt; L.z += L.vz * dt; m.rotation.x += L.wx * dt; m.rotation.z += L.wz * dt; L.next -= dt; if (L.next < 0) { L.next = 0.03; this.spray(L.x, L.y, L.z, 2, 0, 0, 1.4, 1.2, 0.2); } const g = this.ground(L.x, L.z) + L.r; if (L.y < g) { L.y = g; this.fx.blood(L.x, L.z, null, rnd.range(0.6, 1.1), 0.3); if (L.vy < -3) { L.vy *= -0.38; L.vx *= 0.6; L.vz *= 0.6; L.wx *= 0.5; L.wz *= 0.5; } else { L.rest = 1; } } } else if (L.life - L.t < 1) L.y -= dt * 0.4; m.position.set(L.x, L.y, L.z); }
  }
}
