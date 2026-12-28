// Everything in the bag can be sold, swallowed or thrown. Taking one gives you something and costs you something. Thrown, it
// bursts into a cloud and does the same to whoever is standing in it. Doses pile up: three quick ones and you are on the floor.
import { clamp, dist, d2, damp, rnd } from './util.js';
import { speak } from './moment.js';
import { groundY } from './city.js';
import { GOODS } from './trade.js';
import { TOSS } from './toss.js';
import { DRUG as SAY } from './talk.js';

/** T: seconds. on: while it works. ebb, off: the bill. them: seconds it lasts on other people. c: cloud colour */
export const DOPE = {
  moss: { up: 'Heals you, and hits hurt less.', down: 'Slow, wobbly aim.', do: 'They stop caring', T: 28, on: { heal: 3.4, hurt: 0.65, move: 0.86, sway: 0.075 }, ebb: 0, them: 14, c: [0.42, 0.72, 0.3], trip: [0.12, 0, 0] },
  eye: { up: 'Rampage now, and you hit half as hard again.', down: 'Then everything hurts more.', do: 'They attack anybody', T: 22, on: { dmg: 1.5 }, ebb: 14, off: { hurt: 1.4 }, them: 11, c: [0.95, 0.25, 0.16], trip: [0, 0.35, 0.5] },
  snow: { up: 'Very fast feet, endless nitro.', down: 'Then you crash and crawl.', do: 'They sprint, then drop', T: 22, on: { move: 1.42, nitro: 1, sway: 0.03 }, ebb: 11, off: { move: 0.7 }, them: 13, c: [0.86, 0.94, 1], trip: [0.05, 0, 0.35] },
  jelly: { up: 'Everybody else at half speed.', down: 'Your feet go where they like.', do: 'They fight ghosts', T: 20, on: { world: 0.5, drift: 0.32 }, ebb: 6, off: { drift: 0.5 }, them: 13, c: [0.85, 0.35, 0.95], trip: [1, 0, 0.2] },
  knock: { up: 'Nothing hurts at all.', down: 'Slow. Half of it lands when it wears off.', do: 'They fall asleep', T: 13, on: { numb: 1, move: 0.72, sway: 0.04 }, ebb: 0, them: 15, c: [0.4, 0.46, 0.66], trip: [0.1, 0.8, 0] },
};
export const DOSE = 36, REACH = 3.5;
const list = Object.keys(DOPE);

export class Drugs {
  constructor(G) { this.G = G; this.on = {}; this.tox = 0; this.owed = 0; this.clouds = []; this.trip = [0, 0, 0]; G.sim.dose = (p, dt, D) => this.think(p, dt, D); this.calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1; }
  get bag() { return this.G.trade.bag; }
  n(k) { return this.bag[k] || 0; }
  get any() { return list.some((k) => this.n(k) > 0); }
  add(k, n = 1) { this.bag[k] = this.n(k) + n; this.G.pop(GOODS[k].name, `+${n}`, 'hot'); this.G.tip('dope', 'Tap yourself to open your pockets. Take it, or throw it at somebody.', 6); }

  /* ---------- in you ---------- */
  take(k) {
    const G = this.G, s = G.sim, P = s.player; if (!this.n(k) || P.dead) return false; this.bag[k]--; G.save.stats.doses = (G.save.stats.doses || 0) + 1; this.tox += DOSE; G.audio.whoosh(); G.buzz([15, 40, 15]); if (this.tox > 100) return this.overdose(); const D = DOPE[k]; this.on[k] = { t: D.T, ebb: false }; this.mix(); if (k === 'eye' && s.rageT <= 0) { s.rage = 1; G.audio.star(4); } if (k === 'knock') this.owed = 0; G.life.me('high'); G.pop(GOODS[k].name, null, GOODS[k].c); return true;
  }
  /** what everything in your blood adds up to. The simulation reads it from here */
  mix() {
    const M = { heal: 0, hurt: 1, move: 1, dmg: 1, sway: 0, drift: 0, world: 1, numb: 0, nitro: 0 }; let any = false; for (const k in this.on) { const o = DOPE[k][this.on[k].ebb ? 'off' : 'on']; any = true; for (const q in o) if (q === 'heal' || q === 'sway' || q === 'drift') M[q] += o[q]; else if (q === 'numb' || q === 'nitro') M[q] = 1; else M[q] *= o[q]; } this.G.sim.dope = any ? M : null;
  }
  overdose() {
    const G = this.G, s = G.sim, P = s.player; this.sober(); this.tox = 58; this.sick = 5; P.hp = Math.min(P.hp, Math.max(8, P.maxHp * 0.22)); s.hurtT = s.t; if (!P.car) { P.vy = 3; P.vx *= 0.3; P.vz *= 0.3; P.fly = true; for (let i = 0; i < 26; i++) s.fx.smoke.add({ x: P.x, y: P.y + 1.5, z: P.z, vx: Math.sin(P.h) * rnd.range(1, 4), vy: rnd.range(0, 2), vz: Math.cos(P.h) * rnd.range(1, 4), g: 9, life: 0.7, s0: 0.3, s1: 0.5, a: 0.9, r: 0.5, gr: 0.55, b: 0.1 }); }
    s.slowmo(0.35, 0.7); G.audio.lose?.(); G.buzz([200]); G.pop('Overdose', null, 'bad'); G.ui.tip('Too much at once. Give it a minute between doses.', 4); return true;
  }
  sober() { this.on = {}; this.owed = 0; this.G.sim.dope = null; }
  reset() { this.sober(); this.tox = 0; this.sick = 0; this.clouds.length = 0; for (const p of this.G.sim.peds) if (p.high) { p.high = null; p.out = false; p.mad = false; } }
  /** the stick, after the drugs have had a look at it */
  steer(I) { const d = this.G.sim.dope?.drift; if (!d || I.mag < 0.1) return; const t = this.G.sim.t, a = (Math.sin(t * 1.9) + Math.sin(t * 3.1) * 0.5) * d, c = Math.cos(a), n = Math.sin(a), x = I.wx, z = I.wz; I.wx = x * c + z * n; I.wz = z * c - x * n; }

  update(dt) {
    const G = this.G, s = G.sim, P = s.player; this.tox = Math.max(0, this.tox - dt * 0.9); this.sick = Math.max(0, (this.sick || 0) - dt); let was = false;
    for (const k in this.on) { const o = this.on[k], D = DOPE[k]; if ((o.t -= dt) > 0) continue; was = true; if (!o.ebb && k === 'knock') this.bill(); if (!o.ebb && D.ebb) { o.ebb = true; o.t = D.ebb; G.life.me('low'); } else delete this.on[k]; } if (was) this.mix(); const M = s.dope; if (M && !P.dead) { if (M.heal) P.hp = Math.min(P.maxHp, P.hp + M.heal * dt); if (M.nitro) s.nitro = 1; }
    for (let i = this.clouds.length - 1; i >= 0; i--) { const c = this.clouds[i], C = DOPE[c.k].c; if ((c.t -= dt) <= 0) { this.clouds.splice(i, 1); continue; } const R = c.R * clamp((c.T - c.t) * 5, 0.2, 1); for (let n = dt * 34 * clamp(c.t, 0, 1); n > 0; n--) if (n >= 1 || rnd() < n) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * R * 0.85; s.fx.smoke.add({ x: c.x + Math.sin(a) * r, y: c.y + rnd.range(0.2, 1.3), z: c.z + Math.cos(a) * r, vx: rnd.range(-0.4, 0.4), vz: rnd.range(-0.4, 0.4), vy: rnd.range(0.2, 0.7), life: rnd.range(0.9, 1.6), s0: 1.2, s1: 2.8, a: 0.42, vr: rnd.range(-0.8, 0.8), r: C[0], gr: C[1], b: C[2] }); } if ((c.n -= dt) <= 0) { c.n = 0.2; for (const p of s.peds) if (!p.room === !s.room && d2(p.x, p.z, c.x, c.z) < R * R) this.dose(p, c.k); } }
    // the screen joins in
    const T = this.trip, W = [0, 0, 0]; for (const k in this.on) { const o = this.on[k], q = DOPE[k].trip, f = o.ebb ? 0.4 : clamp(o.t / 3, 0, 1); for (let i = 0; i < 3; i++) W[i] = Math.max(W[i], q[i] * f); } if (this.sick) { W[0] = Math.max(W[0], 0.5); W[1] = 0.7; } for (let i = 0; i < 3; i++) T[i] = Math.abs(T[i] - W[i]) < 0.004 ? W[i] : damp(T[i], W[i], 2.5, dt); const U = G.gfx.mFinal.uniforms.uTrip.value; U.set(T[0] * this.calm, T[1], T[2]);
  }
  /** Knock keeps the pain for later */
  bill() { const s = this.G.sim, P = s.player, d = this.owed * 0.5; this.owed = 0; if (d < 1 || P.dead) return; P.hp = Math.max(Math.min(P.hp, 8), P.hp - d); s.hurtT = s.t; this.G.gore.hit(P.x, P.y + 1.2, P.z, 0, 0, 1); s.fx.shake = 0.4; }

  /* ---------- in them ---------- */
  burst(k, x, z) { const G = this.G, s = G.sim; this.clouds.push({ k, x, z, y: s.room ? 0 : groundY(x, z), R: REACH, t: 4.5, T: 4.5, n: 0 }); if (this.clouds.length > 4) this.clouds.shift(); G.audio.glass(x, z); G.audio.whoosh(); const C = DOPE[k].c; s.fx.puffs?.(x, 0.6, z, 10, { r: C[0], gr: C[1], b: C[2] }); }
  dose(p, k) {
    const G = this.G, s = G.sim; if (p.dead || p.gone || p.isPlayer || p.lame || ['crew', 'npc', 'host'].includes(p.role) || p.high?.k === k || p.god) return false; const boss = p.boss && k !== 'moss'; if (boss) { if (!(p.dizzy > s.t)) { p.dizzy = s.t + 6; p.stun = 1.4; } return false; }
    if (p.high) this.wake(p, true); p.high = { k, t: DOPE[k].them * (p.boss ? 0.25 : p.elite ? 0.5 : 1), n: rnd() }; p.wind = 0; p.burst = 0; p.aim = 0; p.mouthy = false; p.deal = null; p.waveT = 0; p.wx = undefined; p.mad = k === 'eye'; if (p.role === 'ped') { p.pin = false; p.state = 'idle'; p.t = 1e3; } p.doing = null; G.daily('dose'); G.save.stats.dosed = (G.save.stats.dosed || 0) + 1; if (p.role !== 'gang') s.crime(p.role === 'cop' ? 5 : 1.5); G.heist?.dosed?.(p, k); if (rnd() < 0.6) G.ui.say(p, speak(this.G, SAY[k]), 2.2); return true;
  }
  /** it wears off, and they are not grateful */
  wake(p, soft) { const s = this.G.sim, P = s.player; p.high = null; p.mad = false; p.prey = null; p.doing = null; p.out = false; if (soft) return; p.stun = 0.3; p.cd = 1; if (p.shop) return; if (p.role === 'ped') { p.state = 'flee'; p.t = 7; p.fx = P.x; p.fz = P.z; } }
  /** a dosed person's whole mind. True while it is in charge */
  think(p, dt, D) {
    const s = this.G.sim, H = p.high; if ((H.t -= dt) <= 0) { this.wake(p); return false; } const k = H.k; if (k === 'knock' || (k === 'snow' && H.t < 7)) { if (!p.out) { p.out = true; p.doing = null; this.G.audio.thud?.(p.x, p.z); } return true; } if (p.state === 'held' && p.deal) return true;
    if (k === 'moss') { p.doing = 'sway'; if (D < 12 && rnd() < dt * 0.12) this.G.ui.say(p, speak(this.G, SAY.moss), 2); return true; }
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
    const G = this.G, ui = G.ui, H = G.toss.have, near = this.tox + DOSE > 100, add = (P, t, sub, fn, cls = '') => { const q = document.createElement('button'), z = document.createElement('small'); q.textContent = t; z.textContent = sub; q.append(z); q.className = cls; q.onclick = fn; P.append(q); };
    for (const k of list) { const n = this.n(k); if (!n) continue; const D = DOPE[k], d = document.createElement('div'), left = this.on[k]; d.className = 'ware'; d.innerHTML = `<b style="color:${GOODS[k].c}">${GOODS[k].name} <i>×${n}</i></b><em></em><small>${D.up} ${D.down}</small><p></p>`; add(d.lastElementChild, 'Take', near ? 'You would overdose' : left && !left.ebb ? 'Start over' : `${D.T} seconds`, () => { this.take(k); done(); }, near ? 'bad' : ''); add(d.lastElementChild, 'Throw', D.do, () => { H.k = k; this.hand(); done(); }); b.append(d); }
    for (const k in TOSS) if (H[k] > 0) ui.row(b, `${TOSS[k].name} ×${H[k]}`, 'Tap here, then press and hold a spot', G.toss.kind === k ? 'In hand' : 'Throw', () => { H.k = k; this.hand(); done(); });
  }
  hand() { const G = this.G; G.audio.click(); G.ui.tip('Press and hold a spot. Let go to throw.', 4); }
  get full() { return this.any || this.G.toss.left > 0; }
  sheet() { const G = this.G; if (!this.full || G.m !== 'play') return false; G.mode('pause'); G.audio.ui(); G.ui.sheet('Pockets', (b) => { if (this.tox > 40) G.ui.text(b, this.tox + DOSE > 100 ? 'Your heart is racing. One more and you drop.' : 'You are already flying.'); this.rows(b, () => G.ui.close()); }, () => { G.mode('play'); G.store(); }); return true; }
  /** a thin bar under the others: how long it still works */
  bar() { let b = null; for (const k in this.on) { const o = this.on[k], f = o.t / (o.ebb ? DOPE[k].ebb : DOPE[k].T); if (!b || (b.ebb && !o.ebb) || (b.ebb === o.ebb && f > b.f)) b = { f, ebb: o.ebb, c: o.ebb ? '#8a8078' : GOODS[k].c }; } return b; }
}
