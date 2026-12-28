// Everything in the bag can be sold, swallowed or thrown. Taking one gives you something and costs you something. Thrown, it
// bursts into a cloud and does the same to whoever is standing in it. Doses pile up: three quick ones and you are on the floor.
// Jelly and Toad also change the city itself, that part is in trip.js. Last Call, or Knock on top of anything else, puts you out for
// the night: blackout.js.
import { clamp, dist, d2, damp, rnd } from './util.js';
import { speak } from './moment.js';
import { groundY } from './city.js';
import { FX, GOODS, ware } from './goods.js';
import { TOSS } from './toss.js';
import { DRUG as SAY } from './talk.js';
import { Trip } from './trip.js';
import { Blackout } from './blackout.js';

/** T: seconds. on: while it works. ebb, off: the bill. them: seconds it lasts on other people. c: cloud colour. worlds: how many
 *  places it takes you to */
export const DOPE = {
  moss: { up: 'Heals you, and hits hurt less.', down: 'Slow, wobbly aim.', do: 'They stop caring', T: 28, on: { heal: 3.4, hurt: 0.65, move: 0.86, sway: 0.075 }, ebb: 0, them: 14, c: [0.42, 0.72, 0.3], trip: [0.12, 0, 0] },
  eye: { up: 'Rampage now, and you hit half as hard again.', down: 'Then everything hurts more.', do: 'They attack anybody', T: 22, on: { dmg: 1.5 }, ebb: 14, off: { hurt: 1.4 }, them: 11, c: [0.95, 0.25, 0.16], trip: [0, 0.35, 0.5] },
  snow: { up: 'Very fast feet, endless nitro.', down: 'Then you crash and crawl.', do: 'They sprint, then drop', T: 22, on: { move: 1.42, nitro: 1, sway: 0.03 }, ebb: 11, off: { move: 0.7 }, them: 13, c: [0.86, 0.94, 1], trip: [0.05, 0, 0.35] },
  jelly: { up: 'Everybody else at half speed, in a city that is not there.', down: 'Then your legs are jelly.', do: 'They fight ghosts', T: 24, on: { world: 0.5 }, ebb: 6, off: { move: 0.8 }, them: 13, c: [0.85, 0.35, 0.95], trip: [0, 0, 0], worlds: 1 },
  toad: { up: 'Three other cities, one after the other. Each one helps you.', down: 'A toad talks to you.', do: 'They think they are frogs', T: 66, on: {}, ebb: 0, them: 14, c: [0.45, 0.85, 0.3], trip: [0, 0, 0], worlds: 3 },
  knock: { up: 'Nothing hurts at all.', down: 'Slow. Half of it lands when it wears off.', do: 'They fall asleep', T: 13, on: { numb: 1, move: 0.72, sway: 0.04 }, ebb: 0, them: 15, c: [0.4, 0.46, 0.66], trip: [0.1, 0.8, 0] },
  last: { up: 'Hardly anything hurts, for four seconds. Then lights out.', down: 'You wake up hours later. Find out what you did.', do: 'They sleep and forget you', T: 4, on: { hurt: 0.2 }, ebb: 0, them: 18, c: [0.6, 0.45, 0.95], trip: [0, 1, 0.3] },
};
export const REACH = 3.5;
const KINDS = Object.keys(DOPE), PLAIN = { up: 1, down: 1 };
/** which way is up. A purer thing does more of the good and less of the bad */
const LESS = { hurt: 1, world: 1, soft: 1 }, ADD = { heal: 1, sway: -1, fire: 1, zap: 1, rot: -1 }, FLAG = ['numb', 'nitro', 'light', 'hop', 'hide', 'cool', 'stink', 'breath'];
const put = (M, o, Q) => { for (const q in o) { const v = o[q]; if (q in ADD) M[q] += v * (ADD[q] > 0 ? Q.up : Q.down); else if (FLAG.includes(q)) M[q] = Math.max(M[q], v); else if (q === 'size') M.size = v; else { const good = LESS[q] ? v < 1 : v > 1; M[q] *= Math.max(0.25, 1 + (v - 1) * (good ? Q.up : Q.down)); } } };
/** what it does, in a few words: the base first, then whatever was mixed in */
export const tells = (w) => [DOPE[w.g].up, ...w.fx.map((f) => FX[f].s + '.')].join(' ');

export class Drugs {
  constructor(G) { this.G = G; this.on = {}; this.tox = 0; this.owed = 0; this.clouds = []; this.look = [0, 0, 0]; this.trip = new Trip(G); this.black = new Blackout(G); G.sim.dose = (p, dt, D) => this.think(p, dt, D); this.calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1; }
  get bag() { return this.G.trade.bag; }
  n(k) { return this.bag[k] || 0; }
  get list() { return Object.keys(this.bag).filter((k) => this.bag[k] > 0 && ware(k)).sort((a, b) => KINDS.indexOf(ware(a).g) - KINDS.indexOf(ware(b).g) || ware(b).worth - ware(a).worth); }
  get any() { return this.list.length > 0; }
  add(k, n = 1) { this.bag[k] = this.n(k) + n; this.G.pop(ware(k).full, `+${n}`, 'hot'); this.G.tip('dope', 'Tap yourself to open your pockets. Take it, or throw it at somebody.', 6); }

  /* ---------- in you ---------- */
  /** would this one put you out for the night? */
  out(k) { const g = ware(k).g; return g === 'last' || (g === 'knock' && Object.keys(this.on).some((q) => q !== 'knock' && !this.on[q].ebb)); }
  take(k) {
    const G = this.G, s = G.sim, P = s.player; if (!this.n(k) || P.dead) return false; const out = this.out(k); if (out && this.black.why) { G.pop(this.black.why, null, 'bad'); return false; } this.bag[k]--; G.save.stats.doses = (G.save.stats.doses || 0) + 1; const w = ware(k); this.tox += w.grade.dose; G.audio.whoosh(); G.buzz([15, 40, 15]); if (this.tox > 100) return this.overdose(); const D = DOPE[w.g], T = D.T * w.grade.T; this.on[w.g] = { t: out ? 4 : T, T: out ? 4 : T, ebb: false, id: k, out }; k = w.g; this.mix(); if (k === 'eye' && s.rageT <= 0) { s.rage = 1; G.audio.star(4); } if (k === 'knock') this.owed = 0; if (D.worlds) this.trip.start(D.worlds, T, k === 'toad'); G.life.me('high'); G.pop(w.full, null, 'hot'); return true;
  }
  /** what everything in your blood adds up to. The simulation reads it from here */
  mix() {
    const M = { heal: 0, hurt: 1, move: 1, dmg: 1, sway: 0, world: 1, soft: 1, fire: 0, zap: 0, rot: 0, size: 1, numb: 0, nitro: 0, light: 0, hop: 0, hide: 0, cool: 0, stink: 0, breath: 0 }; let any = false; for (const k in this.on) { const e = this.on[k], w = ware(e.id || k); any = true; put(M, DOPE[k][e.ebb ? 'off' : 'on'] || {}, w.grade); if (!e.ebb) for (const f of w.fx) put(M, FX[f].on, w.grade); } if (this.trip.gift) { any = true; put(M, this.trip.gift, PLAIN); } M.world = Math.max(0.3, M.world); this.G.sim.dope = any ? M : null;
  }
  overdose() {
    const G = this.G, s = G.sim, P = s.player; this.sober(); this.trip.end(true); this.tox = 58; this.sick = 5; P.hp = Math.min(P.hp, Math.max(8, P.maxHp * 0.22)); s.hurtT = s.t; if (!P.car) { P.vy = 3; P.vx *= 0.3; P.vz *= 0.3; P.fly = true; for (let i = 0; i < 26; i++) s.fx.smoke.add({ x: P.x, y: P.y + 1.5, z: P.z, vx: Math.sin(P.h) * rnd.range(1, 4), vy: rnd.range(0, 2), vz: Math.cos(P.h) * rnd.range(1, 4), g: 9, life: 0.7, s0: 0.3, s1: 0.5, a: 0.9, r: 0.5, gr: 0.55, b: 0.1 }); }
    s.slowmo(0.35, 0.7); G.audio.lose?.(); G.buzz([200]); G.pop('Overdose', null, 'bad'); G.ui.tip('Too much at once. Give it a minute between doses.', 4); return true;
  }
  sober() { this.on = {}; this.owed = 0; this.G.sim.dope = null; }
  /** what other people see: how big you are, whether your feet touch the ground, and how much you shine */
  body(dt, M) {
    const P = this.G.sim.player, a = P.actor, t = this.G.sim.t; if (!M && !this.odd) return; const sz = M?.size || 1, mv = Math.hypot(P.vx, P.vz) > 1, hop = P.car || P.dead ? 0 : M?.hop || 0, y = hop === 2 ? 0.85 + Math.sin(t * 2.2) * 0.14 : hop ? Math.abs(Math.sin(t * 6)) * (mv ? 0.55 : 0.12) : 0; this.sz = damp(this.sz || 1, sz, 5, dt); P.lift = damp(P.lift || 0, y, hop === 1 ? 30 : 4, dt); const L = M?.light || 0; if (L && rnd() < dt * 14) this.G.fx.fire.add({ x: P.x + rnd.range(-0.5, 0.5), y: P.y + rnd.range(0.2, 2.2), z: P.z + rnd.range(-0.5, 0.5), vy: 0.8, life: 0.7, s0: 0.25, s1: 0, r: L > 1 ? 4 : 1.6, gr: 3.4, b: L > 1 ? 1.4 : 0.6 });
    this.odd = !!M || Math.abs(this.sz - 1) > 0.004 || P.lift > 0.004; if (!this.odd) { this.sz = 1; P.lift = 0; } a.root.scale.setScalar((this.big ||= a.root.scale.x) * this.sz);
  }
  /** nobody stays for this */
  fart(o, R) { const G = this.G, s = G.sim; G.audio.fart(o.x, o.z); for (let i = 0; i < 12; i++) { const a = rnd() * 6.28; s.fx.smoke.add({ x: o.x + Math.sin(a) * 0.4, y: (o.y || 0) + 0.9, z: o.z + Math.cos(a) * 0.4, vx: Math.sin(a) * 1.8, vz: Math.cos(a) * 1.8, vy: 0.4, life: 1.2, s0: 0.5, s1: 1.8, a: 0.4, r: 0.55, gr: 0.72, b: 0.2 }); } for (const p of s.peds) if (p !== o && !p.dead && !p.shop && !p.room === !s.room && dist(p.x, p.z, o.x, o.z) < R) { if (p.role === 'ped' && p.state !== 'held') { p.state = 'flee'; p.t = 5; p.fx = o.x; p.fz = o.z; p.doing = null; } else if (p.role === 'gang' || p.role === 'cop') { if (!p.boss) p.stun = Math.max(p.stun || 0, 0.7); } } }
  reset() { this.sober(); this.trip.end(true); this.sober(); this.tox = 0; this.sick = 0; this.clouds.length = 0; for (const p of this.G.sim.peds) if (p.high) { this.plain(p); p.high = null; p.out = false; p.mad = false; } this.body(9, null); }

  update(dt) {
    const G = this.G, s = G.sim, P = s.player; this.tox = Math.max(0, this.tox - dt * 0.9); this.sick = Math.max(0, (this.sick || 0) - dt); let was = false;
    for (const k in this.on) { const o = this.on[k], D = DOPE[k]; if (!o || (o.t -= dt) > 0) continue; was = true; if (o.out) { this.owed = 0; delete this.on[k]; this.black.begin(); continue; } if (!o.ebb && k === 'knock') this.bill(); if (!o.ebb && D.worlds && !Object.keys(this.on).some((q) => q !== k && DOPE[q].worlds && !this.on[q].ebb)) this.trip.end(); if (!o.ebb && D.ebb) { o.ebb = true; o.t = D.ebb * ware(o.id || k).grade.down; G.life.me('low'); } else delete this.on[k]; } if (was) this.mix(); this.black.update(dt); const M = s.dope; if (M && !P.dead) { if (M.heal) P.hp = Math.min(P.maxHp, P.hp + M.heal * dt); if (M.nitro) s.nitro = 1; if (M.rot) P.hp = Math.max(Math.min(P.hp, 6), P.hp - M.rot * dt); if (M.stink && (this.gas = (this.gas || 0) - dt) <= 0) { this.gas = rnd.range(1.6, 3.2); this.fart(P, 5.5); } } this.trip.update(dt); this.body(dt, M);
    for (let i = this.clouds.length - 1; i >= 0; i--) { const c = this.clouds[i], C = DOPE[ware(c.k).g].c; if ((c.t -= dt) <= 0) { this.clouds.splice(i, 1); continue; } const R = c.R * clamp((c.T - c.t) * 5, 0.2, 1); for (let n = dt * 34 * clamp(c.t, 0, 1); n > 0; n--) if (n >= 1 || rnd() < n) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * R * 0.85; s.fx.smoke.add({ x: c.x + Math.sin(a) * r, y: c.y + rnd.range(0.2, 1.3), z: c.z + Math.cos(a) * r, vx: rnd.range(-0.4, 0.4), vz: rnd.range(-0.4, 0.4), vy: rnd.range(0.2, 0.7), life: rnd.range(0.9, 1.6), s0: 1.2, s1: 2.8, a: 0.42, vr: rnd.range(-0.8, 0.8), r: C[0], gr: C[1], b: C[2] }); } if ((c.n -= dt) <= 0) { c.n = 0.2; for (const p of s.peds) if (!p.room === !s.room && d2(p.x, p.z, c.x, c.z) < R * R) this.dose(p, c.k); } }
    // the screen joins in
    const T = this.look, W = [0, 0, 0]; for (const k in this.on) { const o = this.on[k], q = DOPE[k].trip, f = o.ebb ? 0.4 : clamp(o.t / 3, 0, 1); for (let i = 0; i < 3; i++) W[i] = Math.max(W[i], q[i] * f); } if (this.sick) { W[0] = Math.max(W[0], 0.5); W[1] = 0.7; } for (let i = 0; i < 3; i++) T[i] = Math.abs(T[i] - W[i]) < 0.004 ? W[i] : damp(T[i], W[i], 2.5, dt); const U = G.gfx.mFinal.uniforms.uTrip.value; U.set(T[0] * this.calm, T[1], T[2]);
  }
  /** Knock keeps the pain for later */
  bill() { const s = this.G.sim, P = s.player, d = this.owed * 0.5; this.owed = 0; if (d < 1 || P.dead) return; P.hp = Math.max(Math.min(P.hp, 8), P.hp - d); s.hurtT = s.t; this.G.gore.hit(P.x, P.y + 1.2, P.z, 0, 0, 1); s.fx.shake = 0.4; }

  /* ---------- in them ---------- */
  burst(k, x, z) { const G = this.G, s = G.sim; this.clouds.push({ k, x, z, y: s.room ? 0 : groundY(x, z), R: REACH, t: 4.5, T: 4.5, n: 0 }); if (this.clouds.length > 4) this.clouds.shift(); G.audio.glass(x, z); G.audio.whoosh(); const C = DOPE[ware(k).g].c; s.fx.puffs?.(x, 0.6, z, 10, { r: C[0], gr: C[1], b: C[2] }); }
  dose(p, k) {
    const G = this.G, s = G.sim; if (p.dead || p.gone || p.isPlayer || p.lame || ['crew', 'npc', 'host'].includes(p.role) || p.high?.id === k || p.god) return false; const w = ware(k), id = k, Q = w.grade; k = w.g; if (p.high?.k === k && !w.fx.length) return false; const boss = p.boss && k !== 'moss'; if (boss) { if (!(p.dizzy > s.t)) { p.dizzy = s.t + 6; p.stun = 1.4; } return false; }
    if (p.high) this.wake(p, true); p.high = { k, id, t: DOPE[k].them * Q.T * (p.boss ? 0.25 : p.elite ? 0.5 : 1), n: rnd() }; for (const f of w.fx) if (FX[f].them) this.hitBy(p, FX[f].them, Q.up); p.wind = 0; p.burst = 0; p.aim = 0; p.mouthy = false; p.deal = null; p.waveT = 0; p.wx = undefined; p.mad = k === 'eye'; if (p.role === 'ped') { p.pin = false; p.state = 'idle'; p.t = 1e3; } p.doing = null; G.daily('dose'); G.save.stats.dosed = (G.save.stats.dosed || 0) + 1; if (p.role !== 'gang') s.crime(p.role === 'cop' ? 5 : 1.5); G.heist?.dosed?.(p, k); if (rnd() < 0.6) G.ui.say(p, speak(this.G, SAY[k]), 2.2); return true;
  }
  /** it wears off, and they are not grateful */
  wake(p, soft) { const s = this.G.sim, P = s.player; this.plain(p); if (p.high?.lift) { p.y += p.lift || 0; p.lift = 0; p.fly = true; p.vy = 0; p.stun = 1; } p.high = null; p.mad = false; p.prey = null; p.doing = null; p.out = false; if (soft) return; if (p.was) { p.was = 0; p.alert = p.hot = p.mark = false; p.cool = p.role === 'gang'; p.robbed = 0; if (p.role === 'ped') { p.state = 'walk'; p.tgt = null; } return; } p.stun = 0.3; p.cd = 1; if (p.shop) return; if (p.role === 'ped') { p.state = 'flee'; p.t = 7; p.fx = P.x; p.fz = P.z; } }
  /** what a mix does to somebody else's body */
  hitBy(p, how, k) {
    const s = this.G.sim, H = p.high, a = p.actor; if (how === 'burn') p.burn = Math.max(p.burn || 0, s.t + 3.5 * k); else if (how === 'rot') H.rot = 7 * k; else if (how === 'stink') H.gas = 0.6; else if (how === 'glow') H.glow = 0.85; else if (how === 'float') H.lift = 1; else if (how === 'hop') H.hop = 1; else if (how === 'mad') p.mad = true;
    else if (how === 'zap') { p.last = { t: s.t, kind: 'gun', dx: 0, dz: 0, near: false }; p.stun = 1.2; s.fx.sparks(p.x, 1.4, p.z, 14); s.hurtPed(p, 22 * k, s.player); } else if (how === 'giant' || how === 'tiny') { p.sz0 ||= a.root.scale.x; a.root.scale.setScalar(p.sz0 * (how === 'giant' ? 1.45 : 0.55)); p.hard0 ??= p.hard || 1; p.hard = how === 'giant' ? 1.6 : 0.25; if (how === 'giant') p.hp *= 1.6; else p.hp = Math.min(p.hp, 12); }
  }
  /** back to the size and shine they came with */
  plain(p) { if (p.sz0) { p.actor.root.scale.setScalar(p.sz0); p.hard = p.hard0; p.sz0 = 0; p.hard0 = undefined; } if (!p.high?.lift) p.lift = 0; }
  /** a dosed person's whole mind. True while it is in charge */
  think(p, dt, D) {
    const s = this.G.sim, H = p.high; if ((H.t -= dt) <= 0) { this.wake(p); return false; } if (H.rot) { if ((H.rn = (H.rn || 0) - dt) <= 0) { H.rn = 0.5; p.last = { t: s.t, kind: 'fists', dx: 0, dz: 1 }; s.hurtPed(p, H.rot * 0.5, s.player); if (p.dead || !p.high) return true; } } if (H.gas && (H.gas -= dt) <= 0) { H.gas = rnd.range(1.2, 2.4); this.fart(p, 5); } if (H.hop) p.lift = Math.abs(Math.sin(s.t * 6 + H.n * 6)) * 0.6; if (H.lift) { p.lift = Math.min(3.2, (p.lift || 0) + dt * 1.6); p.h += dt * 1.4; p.doing = 'dance'; return true; } const k = H.k; if (k === 'last') p.was = 1; if (k === 'knock' || k === 'last' || (k === 'snow' && H.t < 7)) { if (!p.out) { p.out = true; p.doing = null; this.G.audio.thud?.(p.x, p.z); } return true; } if (p.state === 'held' && p.deal) return true;
    if (k === 'moss') { p.doing = 'sway'; if (D < 12 && rnd() < dt * 0.12) this.G.ui.say(p, speak(this.G, SAY.moss), 2); return true; }
    if (k === 'toad') { p.doing = null; p.lift = Math.abs(Math.sin(s.t * 5 + H.n * 6)) * 0.75; if (Math.sin(s.t * 5 + H.n * 6) * Math.sin((s.t - dt) * 5 + H.n * 6) < 0) H.a = rnd() * 6.28; s.walkTo(p, p.x + Math.sin(H.a ?? 0) * 4, p.z + Math.cos(H.a ?? 0) * 4, 2.6, dt); if (rnd() < dt * 0.2) this.G.ui.say(p, speak(this.G, SAY.toad), 1.8); return true; }
    if (k === 'jelly') { p.doing = 'dance'; p.h += dt * 2.4 * (H.n < 0.5 ? 1 : -1); if (p.w !== 'fists' && p.role !== 'ped' && (H.g = (H.g ?? 1.2) - dt) <= 0) { H.g = rnd.range(0.9, 2); const a = Math.atan2(s.player.x - p.x, s.player.z - p.z) + rnd.range(1.2, 5); p.shot = 0.25; p.h = a; s.shoot(p, a, p.w, 0.5); } if (rnd() < dt * 0.12) this.G.ui.say(p, speak(this.G, SAY.jelly), 2); return true; }
    if (k === 'snow') { H.a = (H.a ?? rnd() * 6.28) + Math.sin(s.t * 2 + p.born) * dt * 3; if (s.hitStatic(p.x + Math.sin(H.a) * 1.2, p.z + Math.cos(H.a) * 1.2, 0.4)) H.a += 1.9; s.walkTo(p, p.x + Math.sin(H.a) * 5, p.z + Math.cos(H.a) * 5, 8.4, dt); return true; }
    // Red-eye: whoever is closest, friend or not
    let q = p.prey; if (!q || q.dead || q.gone || q.car || dist(q.x, q.z, p.x, p.z) > 20) { q = null; let bd = 20; for (const o of [...s.peds, s.player]) { if (o === p || o.dead || o.gone || o.car || o.fly || !o.room !== !p.room && !o.isPlayer || o.role === 'npc' || o.role === 'host') continue; const d = dist(o.x, o.z, p.x, p.z) * (o.isPlayer ? 2.2 : 1); if (d < bd && s.los(p.x, p.z, o.x, o.z)) { bd = d; q = o; } } p.prey = q; }
    if (!q) { H.a = (H.a ?? rnd() * 6.28) + dt; s.walkTo(p, p.x + Math.sin(H.a) * 4, p.z + Math.cos(H.a) * 4, 3.5, dt); return true; } const d = dist(q.x, q.z, p.x, p.z), a = Math.atan2(q.x - p.x, q.z - p.z); p.cd -= dt;
    if (p.w && p.w !== 'fists' && d > 1.2) { if (d > 12) s.walkTo(p, q.x, q.z, 5.4, dt); else { p.h = a; p.aim = 0.4; if (p.cd <= 0) { p.cd = rnd.range(0.35, 0.8); p.shot = 0.25; s.shoot(p, a + rnd.range(-0.05, 0.05), p.w, q.isPlayer ? 0.35 : 0.8); } } return true; }
    if (d > 1.35) s.walkTo(p, q.x, q.z, 6, dt); else { p.h = a; if (p.cd <= 0) { p.cd = rnd.range(0.5, 0.8); p.swing = 0.45; p.actor.play(rnd() < 0.5 ? 'punchL' : 'punchR', { once: true, force: true, speed: 1.7 }); s.audio?.punch(q.x, q.z); if (!q.isPlayer) { q.last = { t: s.t, kind: 'fists', dx: Math.sin(a), dz: Math.cos(a) }; s.gore.hit(q.x, 1.5 + q.y, q.z, Math.sin(a), Math.cos(a), 0.8); } s.hurtPed(q, q.isPlayer ? 7 : 24, p); } } return true;
  }

  /* ---------- pockets ---------- */
  /** the rows, on their own sheet or inside the phone. done: called when something was thrown or taken */
  rows(b, done) {
    const G = this.G, ui = G.ui, H = G.toss.have, add = (P, t, sub, fn, cls = '') => { const q = document.createElement('button'), z = document.createElement('small'); q.textContent = t; z.textContent = sub; q.append(z); q.className = cls; q.onclick = fn; P.append(q); };
    for (const k of this.list) { const n = this.n(k), w = ware(k), D = DOPE[w.g], d = document.createElement('div'), left = this.on[w.g], out = this.out(k), no = out && this.black.why, near = this.tox + w.grade.dose > 100; d.className = 'ware'; d.innerHTML = `<b style="color:${w.c}">${w.name}${w.q === 1 ? '' : ` <u style="color:${w.grade.c}">${w.grade.n}</u>`} <i>×${n}</i></b><em></em><small>${tells(w)} ${D.down}</small><p></p>`; add(d.lastElementChild, 'Take', near ? 'You would overdose' : no ? no : out ? 'You will black out' : left && !left.ebb ? 'Start over' : `${Math.round(D.T * w.grade.T)} seconds`, () => { this.take(k); done(); }, near || no ? 'bad' : ''); add(d.lastElementChild, 'Throw', D.do, () => { H.k = k; this.hand(); done(); }); b.append(d); }
    for (const k in TOSS) if (H[k] > 0) ui.row(b, `${TOSS[k].name} ×${H[k]}`, 'Tap here, then press and hold a spot', G.toss.kind === k ? 'In hand' : 'Throw', () => { H.k = k; this.hand(); done(); });
  }
  hand() { const G = this.G; G.audio.click(); G.ui.tip('Press and hold a spot. Let go to throw.', 4); }
  get full() { return this.any || this.G.toss.left > 0; }
  sheet() { const G = this.G; if (!this.full || G.m !== 'play') return false; G.mode('pause'); G.audio.ui(); G.ui.sheet('Pockets', (b) => { if (this.tox > 40) G.ui.text(b, this.tox + 36 > 100 ? 'Your heart is racing. One more and you drop.' : 'You are already flying.'); this.rows(b, () => G.ui.close()); }, () => { G.mode('play'); G.store(); }); return true; }
  /** a thin bar under the others: how long it still works */
  bar() { let b = null; for (const k in this.on) { const o = this.on[k], f = Math.min(1, o.t / (o.ebb ? DOPE[k].ebb : o.T || DOPE[k].T)); if (!b || (b.ebb && !o.ebb) || (b.ebb === o.ebb && f > b.f)) b = { f, ebb: o.ebb, c: o.ebb ? '#8a8078' : GOODS[k].c }; } return b; }
}
