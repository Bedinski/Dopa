// Focus: time slows to a crawl, the camera goes in on one person, and you choose which part of them to hit. One tap, one shot, and
// it lands. What it costs is everything else: no map, no warnings, no moving, and whoever you are not looking at hurts you more.
import * as THREE from 'three';
import { WEAPONS } from './sim.js';
import { fire, weight, hit as landed } from './perks.js';
import { dist, clamp, view } from './util.js';

const PARTS = { head: 'Head', body: 'Torso', armL: 'LowerArmL', armR: 'LowerArmR', legL: 'LowerLegL', legR: 'LowerLegR' }, KEYS = Object.keys(PARTS), GUNS = ['pistol', 'smg', 'shotgun'];
const SLOW = 0.2, MIN = 0.3, GAP = 46, _v = new THREE.Vector3();

export class Eye {
  constructor(G) { this.G = G; this.k = 1; this.on = false; this.T = null; this.cd = 0; this.fade = 0; this.dots = {}; this.at = {}; }
  /** how many seconds a full bar lasts */
  get span() { const s = this.G.sim; return 5 + s.rank * 0.3 + (s.buff?.eye || 0); }
  can(p) { const s = this.G.sim; return !!p && !p.model && !p.dead && !p.gone && !p.fly && !p.god && !['npc', 'crew', 'host'].includes(p.role) && !p.room === !s.room; }
  /** worth a button right now? Only with a loaded gun, on your feet, and somebody who wants you dead in sight */
  ready() { const G = this.G, s = G.sim, P = s.player; return !this.on && this.k >= MIN && !P.car && !P.dead && !P.fly && !P.host && !s.locked && !G.hostage.on && GUNS.includes(P.w) && P.guns[P.w] > 0 && this.can(G.foe) && s.isFoe(G.foe); }
  start() {
    const G = this.G, s = G.sim; if (!this.ready()) return false; this.on = true; this.view = s.viewH || 26; this.from = s.camFocus || { x: s.player.x, z: s.player.z }; this.hold = 0; this.beat = 0; this.shots = 0; this.look(G.foe); G.hunt = G.errand = null; G.input.eye = true; G.audio.tunnel(true); G.audio.whoosh(); G.buzz(25); G.ui.hush();
    document.body.classList.add('eye'); G.tip('eyes', "Tap the part you want to hit. You won't see the others coming.", 5); this.e ||= document.querySelector('#eye'); for (const k of KEYS) if (!this.dots[k]) { const d = this.dots[k] = document.createElement('i'); d.className = k === 'head' ? 'h' : k === 'body' ? 'b' : 'l'; this.e.append(d); } return true;
  }
  look(p) { this.T = p; this.hold = 0; this.G.sim.blind = p; }
  stop() {
    if (!this.on) return; const G = this.G, s = G.sim; this.on = false; this.T = null; s.blind = null; s.slowT = Math.min(s.slowT, 0.05); G.zoom = null; G.input.eye = false; G.input.tap = null; G.audio.tunnel(false); document.body.classList.remove('eye'); for (const k in this.dots) this.dots[k].style.opacity = 0; G.cam.lx = G.cam.lz = 0;
  }
  /** the next one who wants you dead, closest to where you are looking */
  next() { const s = this.G.sim, P = s.player, T = this.T; let b = null, bd = 1e9; for (const p of s.peds) if (p !== T && this.can(p) && s.isFoe(p) && s.inView(p.x, p.z, -0.3)) { const d = dist(p.x, p.z, T.x, T.z); if (d < bd && s.los(P.x, P.z, p.x, p.z)) { bd = d; b = p; } } return b; }
  /** once a frame, in real time, before anything moves */
  step(I, dt) {
    const G = this.G, s = G.sim, P = s.player; if (I.eye) { if (this.on) this.stop(); else this.start(); I.eye = false; I.tap = null; }
    if (!this.on) { this.k = Math.min(1, this.k + dt / 50); return; }
    if (P.dead || P.car || P.fly || s.locked || G.hostage.on || (P.hp < P.maxHp * 0.2 && s.t - (s.hurtT ?? -9) < 0.1)) return this.stop();
    let T = this.T; this.k -= dt / this.span; this.cd -= dt; s.slowS = this.hold > 0 ? 0.13 : SLOW; s.slowT = 0.2; I.mag = I.wx = I.wz = 0; I.fire = I.hold = I.roll = I.enter = I.use = I.hb = I.boost = I.swap = I.rage = false; I.flick = I.press = I.lob = I.toss = null; I.auto = true;
    if ((this.beat -= dt) <= 0) { this.beat = 0.85 - 0.35 * (1 - this.k); G.audio.thump(); G.buzz(8); }
    if (T.dead || T.gone || T.gibbed || (T.tame && this.shots && !I.tap)) { if (this.hold <= 0) this.hold = T.tame && !T.dead ? 0.9 : 0.6; if ((this.hold -= dt) <= 0) { const n = this.next(); if (!n) return this.stop(); this.look(n); T = n; G.audio.swish(); } }
    if (this.k <= 0) { this.k = 0; return this.stop(); } if (P.guns[P.w] <= 0 || !GUNS.includes(P.w)) { const g = GUNS.find((w) => P.guns[w] > 0); if (!g) return this.stop(); P.w = g; }
    P.h = Math.atan2(T.x - P.x, T.z - P.z); P.hunt = T; P.aimT = 0.3; if (I.tap) this.tap(I.tap.x / view.s, I.tap.y / view.s); I.tap = null; if (this.on) G.zoom = { x: this.T.x, z: this.T.z, H: innerWidth < innerHeight ? 5.8 : 4.6, up: -0.09, eye: true };
  }
  /** the closest part under the finger, or somebody else entirely */
  tap(x, y) {
    let b = null, bd = 95; if (!this.T.dead) for (const k of KEYS) { const q = this.at[k]; if (!q) continue; const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = k; } }
    const s = this.G.sim, cam = this.G.gfx.camera; let o = null, od = Math.min(bd, 60); for (const p of s.peds) if (p !== this.T && this.can(p)) { _v.set(p.x, p.y + 1.1, p.z).project(cam); const d = Math.hypot((_v.x + 1) / 2 * view.w - x, (1 - _v.y) / 2 * view.h - y) * 0.8; if (d < od) { od = d; o = p; } }
    if (o) { this.look(o); this.G.audio.click(); } else if (b) this.shoot(b);
  }
  shoot(k) {
    const G = this.G, s = G.sim, P = s.player, T = this.T, w = P.w, W = WEAPONS[w]; if (this.cd > 0 || T.dead) return false; if (P.guns[w] <= 0) { G.audio.click(); return false; } this.cd = w === 'shotgun' ? 0.5 : w === 'smg' ? 0.2 : 0.3; const [, hard, free] = fire(s, P, w); if (!free) P.guns[w]--; this.k -= 0.05; this.shots++; s.shotT = s.t; P.shot = 0.25; const a = P.h, dx = Math.sin(a), dz = Math.cos(a), ox = P.x + dx * 0.75, oz = P.z + dz * 0.75;
    const b = T.actor.bones[PARTS[k]]; b.getWorldPosition(_v); const x = _v.x, y = _v.y, z = _v.z; s.audio?.shot(W.sound, ox, oz); s.fx.muzzle(ox, P.y + 1.45, oz, false, a, w); s.fx.shell(ox - dx * 0.4, P.y + 1.45, oz - dz * 0.4, a, w); s.fx.shake = Math.max(s.fx.shake, 0.2); G.buzz(30); s.panic(ox, oz, 26); s.crime(1, null, true);
    if (!s.los(P.x, P.z, T.x, T.z)) { const d = s.ray(ox, oz, dx, dz, W.range); s.fx.tracer(ox, P.y + 1.45, oz, ox + dx * d, 1.4, oz + dz * d); if (d < W.range - 0.5) { const q = s.face(ox + dx * d, oz + dz * d, dx, dz); s.fx.impact(ox + dx * d, 1.4, oz + dz * d, q.tree ? 'tree' : 'wall', q.nx, q.nz); } return true; }
    s.fx.tracer(ox, P.y + 1.45, oz, x, y, z); s.gore.hit(x, y, z, dx, dz, 1.3); T.actor.bld.value = Math.min(0.8, T.actor.bld.value + 0.2); const big = T.elite || T.boss, near = dist(P.x, P.z, T.x, T.z) < 8; s.charge(0.03); if (T.role === 'ped') s.crime(5); T.angry = true;
    T.last = { t: s.t, kind: 'gun', dx, dz, crit: k === 'head', near, aimed: k }; const hurt = (d) => s.hurtPed(T, d, P), dmg = W.dmg * (W.pellets ? 3 : 1) * (1 + (s.buff?.dmg || 0) + (s.buff?.gun?.[w]?.dmg || 0) + (s.buff?.gun?.[w]?.focus || 0)) * hard * weight(s, T, w);
    if (k === 'head') { if (T.plate > 0) { s.audio?.ping(x, z); s.fx.sparks(x, y, z, 10); hurt(dmg * 2); } else if (big) hurt(dmg * 4); else { this.k = Math.min(1, this.k + 0.08); G.save.stats.heads = (G.save.stats.heads || 0) + 1; hurt(9999); } } else if (k === 'body' || big) { if (k === 'body' && w === 'shotgun' && near && !big) { T.last.kind = 'shotgun'; hurt(9999); } else hurt(dmg * 2.4); if (!T.dead && big) T.stun = 0.9; } else { G.gore.sever(T, k, dx, dz, 6); s.audio?.gib(x, z); T.hp = Math.max(8, T.hp - dmg * 0.6); s.lost(T, k, P); G.xp(3); }
    if (!T.dead) landed(s, T, w, dmg, dx, dz, dist(P.x, P.z, T.x, T.z), P); return true;
  }
  /** after everything has moved: put the marks where the body parts are now, never closer together than a fingertip */
  draw(cam) {
    if (!this.on || !this.T) return; const T = this.T, A = T.actor, W = view.w, H = view.h, L = [];
    for (const k of KEYS) { const cut = T.dead || A.cut[k], d = this.dots[k]; d.style.opacity = cut ? 0 : 1; this.at[k] = null; if (cut) continue; A.bones[PARTS[k]].getWorldPosition(_v); if (k === 'head') _v.y += 0.12; _v.project(cam); L.push(this.at[k] = [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H, k === 'body' ? 0 : k === 'head' ? 0.25 : 1]); }
    for (let n = 0; n < 4; n++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j]; let x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y); if (l >= GAP) continue; if (l < 2) { x = i % 2 ? 1 : -1; y = 0.4; l = 1.08; } const m = (GAP - l) / l / (p[2] + q[2]); p[0] -= x * m * p[2]; p[1] -= y * m * p[2]; q[0] += x * m * q[2]; q[1] += y * m * q[2]; }
    for (const k of KEYS) { const q = this.at[k]; if (q) this.dots[k].style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; }
    const C = this.G.pc; if (C.on) { let b = null, bd = 95; for (const k of KEYS) { const q = this.at[k], d = q ? Math.hypot(q[0] - C.mx / view.s, q[1] - C.my / view.s) : 99; if (d < bd) { bd = d; b = k; } } for (const k of KEYS) this.dots[k].classList.toggle('hot', k === b); }
  }
  /** how narrow the world has become, for the picture: comes fast, leaves slowly */
  tunnel(dt) { this.fade = clamp(this.fade + (this.on ? dt * 5 : -dt * 1.6), 0, 1); return this.fade; }
  /** pain costs you your calm */
  hurt() { if (this.on) { this.k -= 0.1; this.G.sim.fx.shake = Math.max(this.G.sim.fx.shake, 0.45); } }
}
