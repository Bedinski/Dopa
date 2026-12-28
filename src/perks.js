// What special gear does to the street: jumps, fire, lost limbs, second chances. The numbers come from gear.js by way of sim.buff.
import { rnd, dist, wrapA, clamp } from './util.js';
import { order } from './gore.js';

const bad = (s, p) => p.dead || p.gone || p.car || ['crew', 'npc', 'host'].includes(p.role) || p.god;
/** before a shot leaves: [how much faster, how much harder, is it free] */
export function fire(s, P, w) {
  const B = s.buff, g = B?.gun[w], u = B?.u; let r = 1, k = 1; if (!B) return [1, 1, false]; if (u.chatter && w === 'smg') { P.chat = s.t - (P.chatT ?? -9) < 0.4 ? Math.min(1, (P.chat || 0) + 0.05) : 0; P.chatT = s.t; r += P.chat * 0.9; } if (u.rites && w === 'pistol' && P.rites) { P.rites = false; k *= 4; s.fx.shake = Math.max(s.fx.shake, 0.3); s.ev('rites'); } return [r, k, !!g?.thrift && rnd() < g.thrift];
}
/** how hard this one lands on this person */
export function weight(s, p, w) { const B = s.buff, g = B?.gun[w]; let k = 1; if (g?.giant && (p.elite || p.boss)) k += g.giant; if (B?.u.first && !p.met) { k *= 3; p.met = true; } return k; }
/** take a limb off somebody who still has one to give */
export function lop(s, p, dx, dz, by) { if (p.dead || p.elite || p.boss || p.shop || ['npc', 'crew', 'host'].includes(p.role) || s.gore.k < 1) return false; const L = order(p.actor.cut).filter((q) => q !== 'head'), k = rnd.pick(L); if (!k) return false; s.gore.sever(p, k, dx, dz, 6); s.audio?.gib(p.x, p.z); s.lost(p, k, by); return true; }
/** sparks from one person to the next */
function jump(s, from, n, dmg, by) {
  const seen = [from]; let a = from; for (let i = 0; i < n; i++) { let b = null, bd = 7.5; for (const p of s.peds) if (!seen.includes(p) && !bad(s, p) && (s.isFoe(p) || p.role === from.role)) { const d = dist(p.x, p.z, a.x, a.z); if (d < bd && s.los(a.x, a.z, p.x, p.z)) { bd = d; b = p; } } if (!b) return; const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1;
    for (let q = 0; q <= 7; q++) { const f = q / 7; s.fx.fire.add({ x: a.x + x * f + rnd.range(-0.25, 0.25), y: 1.4 + (a.y || 0) + rnd.range(-0.3, 0.3), z: a.z + z * f + rnd.range(-0.25, 0.25), life: 0.22, s0: 0.5, s1: 0.1, r: 1.5, gr: 3, b: 7 }); } s.audio?.ping(b.x, b.z); b.last = { t: s.t, kind: 'gun', dx: x / l, dz: z / l, near: false }; b.stun = Math.max(b.stun || 0, 0.25); s.hurtPed(b, dmg, by); seen.push(b); a = b; }
}
/** after a bullet has landed */
export function hit(s, p, w, dmg, dx, dz, L, by) {
  const B = s.buff, g = B?.gun[w], u = B?.u; if (s.dope && by?.isPlayer) spice(s, p, dmg, by); if (!B || !u) return; if ((u.static && w === 'smg') || (g?.zap && rnd() < g.zap)) jump(s, p, u.static && w === 'smg' ? 2 : 1, dmg * 0.5, by); if (p.dead || bad(s, p)) return;
  if ((u.breath && w === 'shotgun') || (g?.burn && rnd() < g.burn)) p.burn = Math.max(p.burn || 0, s.t + 2.4); if ((u.divorce && w === 'shotgun' && L < 11 && p.lopT !== s.t) || (g?.limb && rnd() < g.limb)) { p.lopT = s.t; lop(s, p, dx, dz, by); }
}
/** a hit by somebody full of hot sauce, or worse */
export function spice(s, p, dmg, by) { const M = s.dope; if (M.zap && rnd() < M.zap) jump(s, p, 2, dmg * 0.6, by); if (M.fire && !bad(s, p) && rnd() < M.fire) p.burn = Math.max(p.burn || 0, s.t + 2.6); }
/** dragon breath: everybody in front of your mouth */
export function flame(s, P) {
  if (P.car || s.t < (P.flameT || 0)) return; P.flameT = s.t + 0.3; const a = P.aimT > 0 ? P.aimA ?? P.h : P.h, y = 1.6 + P.y; for (let i = 0; i < 16; i++) { const q = a + rnd.range(-0.28, 0.28), v = rnd.range(8, 15); s.fx.fire.add({ x: P.x + Math.sin(a) * 0.5, y, z: P.z + Math.cos(a) * 0.5, vx: Math.sin(q) * v, vz: Math.cos(q) * v, vy: rnd.range(-0.6, 1.2), life: rnd.range(0.28, 0.5), s0: 0.4, s1: 1.7, r: 4.6, gr: 1.6, b: 0.25 }); } s.audio?.whoosh();
  for (const p of s.peds) if (!bad(s, p) && !p.room === !s.room) { const d = dist(p.x, p.z, P.x, P.z); if (d < 5.6 && Math.abs(wrapA(Math.atan2(p.x - P.x, p.z - P.z) - a)) < 0.42) { p.last = { t: s.t, kind: 'fire', dx: Math.sin(a), dz: Math.cos(a) }; p.burn = Math.max(p.burn || 0, s.t + 3); s.hurtPed(p, 9, P); } }
}
/** something hit you. True when it was not the end after all */
export function struck(s, P, d, by, raw = d) { const B = s.buff, k = (B?.thorns || 0) + (B?.u.sender ? 0.5 : 0); if (k && by && by !== P && by.actor && !by.isPlayer && !by.dead && d > 0) { by.last = { t: s.t, kind: 'gun', dx: 0, dz: 0, near: false }; s.fx.sparks(by.x, 1.4 + (by.y || 0), by.z, 6); s.hurtPed(by, raw * k, P); } if (B?.u.stolen && P.hp > 0 && P.hp < P.maxHp * 0.35 && s.t > (P.stolenT || 0)) { P.stolenT = s.t + 25; s.holdT = s.t + 3; s.ev('perk', 'stolen'); } }
export function rise(s, P) {
  if (!s.buff?.u.lazarus || s.t < (P.riseT || 0)) return false; P.riseT = s.t + 90; P.hp = P.maxHp * 0.5; P.stun = 0; s.slowmo(0.7, 0.25); s.ev('perk', 'lazarus'); for (const p of s.peds) if (!bad(s, p) && dist(p.x, p.z, P.x, P.z) < 6 && !p.boss) { const a = Math.atan2(p.x - P.x, p.z - P.z); p.vx = Math.sin(a) * 9; p.vz = Math.cos(a) * 9; p.vy = 4; p.fly = true; p.stun = 1; } return true;
}
/** the third punch */
export function finisher(s, p, dx, dz, P) { if (s.buff?.u.sandwich && !p.dead) lop(s, p, dx, dz, P); }
/** rockets that know where they are going */
export function guide(s, r, dt) { let b = null, bd = 30; const a = Math.atan2(r.vx, r.vz); for (const p of [...s.peds, ...s.cars]) if (p.model ? !p.dead && p !== s.player.car && (p.target || (p.role === 'cop' && s.stars > 1)) : !bad(s, p) && s.isFoe(p)) { const d = dist(p.x, p.z, r.x, r.z); if (d < bd && Math.abs(wrapA(Math.atan2(p.x - r.x, p.z - r.z) - a)) < 1.3 && s.los(r.x, r.z, p.x, p.z)) { bd = d; b = p; } } if (!b) return; const w = wrapA(Math.atan2(b.x - r.x, b.z - r.z) - a), q = a + clamp(w, -dt * 6, dt * 6), v = Math.hypot(r.vx, r.vz); r.vx = Math.sin(q) * v; r.vz = Math.cos(q) * v; }
/** three more, where the first one was */
export function scatter(s, x, z, by) { for (let i = 0; i < 3; i++) { const a = i * 2.09 + rnd() * 0.8, R = rnd.range(2.4, 4); s.bombs.push({ x: x + Math.sin(a) * R, z: z + Math.cos(a) * R, t: 0.25 + i * 0.16, R: 3.6, d: 60, by }); } }
/** somebody died of something you did */
export function slain(G, p) {
  const s = G.sim, P = s.player, B = s.buff, g = B?.gun[P.w]; if (!B || p.role === 'npc') return; if (g?.tip) G.earn(Math.round(g.tip)); if (B.u.rites && P.w === 'pistol') P.rites = true; if (B.u.stare && G.eye.on) G.eye.k = Math.min(1, G.eye.k + 0.35);
  if (B.u.tenth) { const S = G.save; S.tenth = (S.tenth || 0) + 1; if (S.tenth % 10 === 0) s.drop('item', p.x + 0.8, p.z + 0.8, G.find(2, 'gang'), null, { life: 90 }); }
}
/** Hush Money doubles what falls out of pockets */
export const pockets = (s, by) => (by?.isPlayer && s.buff?.u.hush && by.w === 'pistol' ? 2 : 1);
