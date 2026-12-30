// What people are made of. Everybody on the street has a temperament, and it decides what a shove, a drawn gun or a shot does to
// them: some freeze, some run, some hide, some ring the police, some hit back, and a few are armed themselves. Friends stand up for
// friends. The ones who shoot at you think too: they get behind something, come round the side, and give up when it goes badly.
import { rnd, dist, clamp, wrapA, dampA } from './util.js';
import { arm, leg, chest, head, lay } from './bones.js';

/* what is left over after these freezes on the spot */
const MOOD = {
  rude: { fight: 0.42, armed: 0.08, run: 0.2, call: 0.14, hide: 0.04 }, tough: { fight: 0.52, armed: 0.2, run: 0.08, call: 0.02, hide: 0.04 }, drunk: { fight: 0.48, armed: 0.02, run: 0.14, call: 0.02, hide: 0.04 },
  nervous: { fight: 0.04, armed: 0.02, run: 0.36, call: 0.2, hide: 0.16 }, friendly: { fight: 0.18, armed: 0.05, run: 0.28, call: 0.2, hide: 0.1 }, posh: { fight: 0.05, armed: 0.12, run: 0.22, call: 0.36, hide: 0.06 },
};
const KIND = {
  muscle: { fight: 0.88, armed: 0.02, run: 0.04, call: 0, hide: 0 }, biker: { fight: 0.6, armed: 0.3, run: 0.04, call: 0, hide: 0.02 }, camo: { fight: 0.34, armed: 0.5, run: 0.04, call: 0, hide: 0.1 }, punk: { fight: 0.62, armed: 0.06, run: 0.2, call: 0, hide: 0.04 },
  dealer: { fight: 0.2, armed: 0.6, run: 0.16, call: 0, hide: 0 }, corner: { fight: 0.4, armed: 0.14, run: 0.36, call: 0, hide: 0.04 }, vendor: { fight: 0.42, armed: 0.2, run: 0.1, call: 0.12, hide: 0.1 }, worker: { fight: 0.6, armed: 0.03, run: 0.12, call: 0.1, hide: 0.05 }, beggar: { fight: 0.2, armed: 0, run: 0.3, call: 0, hide: 0.2 },
};
const ORDER = ['fight', 'armed', 'run', 'call', 'hide'], LOOSE = ['walk', 'idle', 'chat'];
/** the kinds who stick together */
const TIGHT = ['biker', 'punk', 'muscle', 'party', 'corner', 'worker', 'camo'];
const SILENT = ['thug', 'dealer', 'corner', 'beat', 'biker', 'beggar'];

/** what this one does when it matters. It is decided once and then it stays: a name on the street makes people think twice */
export function nerve(s, p) {
  if (p.nerve) return p.nerve; s.moodOf?.(p); if (p.brave) return (p.nerve = 'fight'); const T = KIND[p.kind] || MOOD[p.mood] || MOOD.friendly, k = 1 - s.rank * 0.09; let u = rnd();
  for (const q of ORDER) if ((u -= T[q] * (q === 'fight' || q === 'armed' ? k : 1)) < 0) return (p.nerve = q === 'armed' && s.soft < 0.6 ? 'fight' : q); return (p.nerve = 'freeze');
}
/** no longer part of the fight: dead, gone, knocked out, on the ground without a gun, or hands up */
export const beaten = (p) => p.dead || p.gone || !!p.quit || !!p.rout || (!!p.tame && (!!p.lame || !!p.out));
const fit = (p) => p.role === 'ped' && !p.dead && !p.gone && !p.lame && !p.out && !p.fly && !p.shop && !p.high && p.state !== 'held' && !p.mask;
const calm = (p) => fit(p) && LOOSE.includes(p.state);
/** somebody you have no quarrel with yet */
export const stranger = (s, o) => !!o && !o.model && o.role === 'ped' && o.state !== 'fight' && !o.high && !o.dead;
const free = (p) => { p.doing = null; p.pin = false; p.deal = null; p.mouthy = false; p.pal = null; p.duck = false; p.buy = null; };

/* ---------- what they do ---------- */
export function stand(s, p, how = 'fight') { free(p); p.state = 'fight'; p.t = 24; p.cd = rnd.range(0.35, 0.8); p.guard = p.windup = 0; s.ev('nerve', { p, k: how }); }
/** they were carrying after all */
export function draw(s, p, wait = 1.1, how = 'gun') { free(p); p.role = 'gang'; p.grp = 'solo' + p.born + p.x; p.solo = true; p.alert = true; p.w = 'pistol'; p.actor.gun('pistol'); p.cd = wait; p.hp = Math.max(p.hp, 30); s.ev('nerve', { p, k: how }); }
export function bolt(s, p, x, z, t = rnd.range(9, 16)) { free(p); p.state = 'flee'; p.t = t; p.fx = x; p.fz = z; }
export function cower(s, p, t = rnd.range(3.5, 6.5)) { free(p); p.state = 'cower'; p.t = t; p.duck = true; }
/** a spot nobody can see from where x, z is, not too far from here */
export function shelter(s, p, x, z, near = 3, far = 9, min = 0) {
  let b = null, bs = 1e9; const a0 = rnd() * 6.28; for (let i = 0; i < 12; i++) { const a = a0 + i * 0.5236, r = near + (far - near) * ((i * 0.618) % 1), tx = p.x + Math.sin(a) * r, tz = p.z + Math.cos(a) * r; if (s.hitStatic(tx, tz, 0.5) || s.los(x, z, tx, tz) || !s.los(p.x, p.z, tx, tz)) continue; const D = dist(tx, tz, x, z); if (D < min) continue; const v = r + Math.abs(D - 11) * 0.4; if (v < bs) { bs = v; b = [tx, tz]; } } return b;
}
export function hide(s, p, x, z) { const q = shelter(s, p, x, z); if (!q) return bolt(s, p, x, z); free(p); p.state = 'hide'; p.t = rnd.range(9, 15); [p.hx, p.hz] = q; p.fx = x; p.fz = z; }
/** away first, then the phone comes out. Five seconds and the police know */
export function ring(s, p) { if (s.caller && s.caller !== p) return bolt(s, p, s.player.x, s.player.z); free(p); p.state = 'call'; p.t = 30; p.callT = 0; p.ran = 0; p.fx = s.player.x; p.fz = s.player.z; s.caller = p; }
/** hands up, gun on the ground. From here on they are a person again, and yours to deal with */
export function quit(s, p) {
  if (p.w !== 'fists') s.drop('ammo', p.x + 0.9, p.z + 0.4, 1, p.w); p.w = 'fists'; p.actor.gun(null); free(p); p.quit = true; p.role = 'ped'; p.kind = null; p.mood = 'nervous'; p.nerve = 'freeze'; p.alert = false; p.mark = null; p.aim = p.wind = p.burst = 0; p.state = 'held'; p.heldT = 0; p.t = 9; p.doing = 'hands'; p.home = null; p.solo = false; s.prize(p, s.player); s.ev('nerve', { p, k: 'quit' });
}

/* ---------- what sets them off ---------- */
/** you hurt them. hot: with something worse than your hands */
export function stung(s, p, by) {
  p.fx = by.x; p.fz = by.z; if (p.shop) { p.state = 'flee'; p.t = 9; return; } const kind = p.last?.t === s.t ? p.last.kind : 'fists', hot = kind !== 'fists', D = dist(p.x, p.z, by.x, by.z); crowd(s, p, hot);
  if (p.state === 'fight') { p.t = Math.max(p.t, 14); return; } if (p.kind === 'thug' || p.kind === 'beat' || p.lame || p.mask) return; if (p.quit) return bolt(s, p, by.x, by.z, 20); if (kind === 'car' && p.last.d < 9) return jarred(s, p, by); const n = nerve(s, p);
  if (n === 'armed') return draw(s, p, hot ? 0.75 : 1.1); if (n === 'fight' && (!hot || (D < 7 && kind !== 'car' && rnd() < 0.5) || (kind === 'car' && !by.car))) return stand(s, p); if (hot) return rnd() < 0.18 && D < 9 ? cower(s, p) : bolt(s, p, by.x, by.z, rnd.range(12, 20));
  if (n === 'freeze' || n === 'hide') return cower(s, p, rnd.range(2.5, 4)); bolt(s, p, by.x, by.z);
}
/** a slow car put them on their backside. They get up, and they have an opinion about it */
export function jarred(s, p, by) {
  const n = nerve(s, p); p.stirred = true; if (!by.car && n === 'fight' && rnd() < 0.6) return stand(s, p); if (n === 'freeze' || n === 'hide' || n === 'run') return bolt(s, p, by.x, by.z, 5); free(p); p.state = 'idle'; p.t = p.kept = 4.5; p.doing = n === 'fight' ? 'finger' : 'argue'; p.h = Math.atan2(by.x - p.x, by.z - p.z);
}
/** the first time you put your hands on a stranger it is only a push. What comes back depends on who it is */
export function shoved(s, p) {
  const n = nerve(s, p), P = s.player; p.stirred = true; p.squareT = s.t + 6; crowd(s, p, false, 0.4); if (p.kind === 'thug' || p.kind === 'beat') return; if (n === 'fight' && rnd() < 0.45) return stand(s, p);
  if (n === 'fight' || n === 'armed') { free(p); p.state = 'idle'; p.t = p.kept = 3.4; p.doing = n === 'armed' ? 'cross' : 'argue'; p.h = Math.atan2(P.x - p.x, P.z - p.z); s.ev('nerve', { p, k: n === 'armed' ? 'carry' : 'square' }); return; }
  s.ev('nerve', { p, k: 'shoved' }); if (n === 'freeze') { free(p); p.state = 'idle'; p.t = p.kept = 2.2; p.doing = 'hands'; return; } bolt(s, p, P.x, P.z, 5);
}
/** the people around: friends step in, now and then a stranger does, the rest find somewhere else to be */
export function crowd(s, p, hot, k = 1) {
  if (p.kind === 'beat') return; let n = 0; for (const q of s.peds) {
    if (q === p || !calm(q) || q.kind === 'beat' || q.kind === 'thug' || q.stirred === p || !q.room !== !p.room) continue; const d = dist(q.x, q.z, p.x, p.z); if (d > 10 || !s.los(q.x, q.z, p.x, p.z)) continue; q.stirred = p; const pal = q.pal === p || p.pal === q || (d < 6.5 && !!p.kind && p.kind === q.kind && TIGHT.includes(p.kind)), w = nerve(s, q);
    if (pal && n < 2 && (w === 'fight' || w === 'armed') && rnd() < 0.85 * k) { n++; if (w === 'armed' && hot) draw(s, q, 1.3); else stand(s, q, 'pal'); continue; } if (pal) { q.state = 'idle'; q.t = q.kept = 2.4; q.doing = 'argue'; q.pal = null; q.h = Math.atan2(p.x - q.x, p.z - q.z); s.ev('nerve', { p: q, k: 'plead' }); continue; }
    if (!hot && !n && w === 'fight' && !p.kind && rnd() < 0.24 * k) { n++; stand(s, q, 'hero'); }
  }
}
/** a shot, or something louder, at x, z */
export function heard(s, p, x, z) {
  const d = dist(p.x, p.z, x, z), n = nerve(s, p); if (p.shop) { p.state = 'flee'; p.t = rnd.range(5, 10); p.fx = x; p.fz = z; return; } if (p.kind === 'beat' || p.kind === 'thug' || !fit(p) || p.state === 'fight') return; if ((n === 'armed' || n === 'fight') && d < (n === 'armed' ? 15 : 6) && !s.room && s.t > (s.braveT || 0) && dist(s.player.x, s.player.z, x, z) < 5 && !s.player.car && rnd() < 0.45 - s.rank * 0.05 && s.los(p.x, p.z, x, z)) { s.braveT = s.t + 5; if (n === 'armed') draw(s, p, rnd.range(0.9, 1.6)); else stand(s, p, 'hero'); return; } if (d < 9 && (n === 'freeze' || rnd() < 0.2)) return cower(s, p); if (n === 'hide') return hide(s, p, x, z); if (rnd() < 0.3) s.audio?.scream(p.x, p.z); bolt(s, p, x, z, rnd.range(12, 21));
}
/** somebody saw it who minds. One caller at a time, and only if there is anybody left to call */
export function witness(s) {
  if (s.stars || s.room || s.t < (s.callT || 0) || (s.caller && !s.caller.gone && s.caller.state === 'call')) return false; const F = s.focus(); let b = null, bs = 1e9;
  for (const p of s.peds) { if (!fit(p) || p.state === 'fight' || p.state === 'cower' || SILENT.includes(p.kind) || p.keep || p.robbed || p.quit || p.angry || p.buy) continue; const d = dist(p.x, p.z, F.x, F.z); if (d < 3 || d > 28 || !s.los(p.x, p.z, F.x, F.z)) continue; const n = nerve(s, p), v = Math.abs(d - 13) + (n === 'call' ? 0 : n === 'run' ? 14 : 26); if (v < bs) { bs = v; b = p; } }
  if (!b) return false; s.callT = s.t + 9; s.caller = null; ring(s, b); return true;
}

/* ---------- every step, for the ones who are doing something about it ---------- */
export function busy(s, p, dt, D) {
  const P = s.focus(); if (p.state === 'cower') { p.duck = true; p.h = dampA(p.h, Math.atan2(p.x - P.x, p.z - P.z), 3, dt); if (p.t <= 0) bolt(s, p, P.x, P.z); return true; }
  if (p.state === 'hide') { if (!p.duck && s.walkTo(p, p.hx, p.hz, 6, dt)) p.duck = true; if (p.duck && (D < 3 || (D < 10 && s.t % 0.5 < dt && s.los(p.x, p.z, P.x, P.z)))) { p.duck = false; bolt(s, p, P.x, P.z); return true; } if (p.t <= 0) { p.duck = false; p.state = 'walk'; p.tgt = null; } return true; }
  if (p.state !== 'call') return false; if (s.caller !== p) { bolt(s, p, P.x, P.z); return true; } const near = D < 4.2 && !s.player.car && (s.out || s.rank > 1 || p.angry);
  if (near) { s.caller = null; s.callT = s.t + 14; s.ev('nerve', { p, k: 'hangup' }); bolt(s, p, P.x, P.z, 12); return true; } p.ran += dt; if (!p.callT && p.ran < 4 && (D < 8 || p.ran < 1.2)) { const a = Math.atan2(p.x - P.x, p.z - P.z); s.walkTo(p, p.x + Math.sin(a) * 5, p.z + Math.cos(a) * 5, 5.4, dt); return true; }
  if (!p.callT) { p.doing = 'phone'; s.ev('nerve', { p, k: 'calling' }); } p.h = dampA(p.h, Math.atan2(P.x - p.x, P.z - p.z), 4, dt); p.callT += dt; if (p.callT < 5.5) return true; s.caller = null; s.callT = s.t + 20; bolt(s, p, P.x, P.z, 14); if (!s.stars && !s.room && s.maxStar > 0 && !s.cheat.nocops) { if (D < 60) { s.setHeat(Math.max(s.heat, 10.5)); s.ev('nerve', { p, k: 'told' }); } } return true;
}
/** knocked out. Everybody wakes up in the end, and most of them have had enough */
export function asleep(s, p) {
  p.moving = 0; if (!p.wakeT || s.t < p.wakeT || p.state === 'held') return; const P = s.focus(); p.out = p.ko = false; p.wakeT = 0; p.tame = false; p.hp = Math.max(p.hp, p.hp0 * 0.5); p.stun = 0.5; if (p.role !== 'ped') { p.rout = true; return; }
  p.pin = false; if (p.nerve === 'fight' && !p.woke && dist(p.x, p.z, P.x, P.z) < 9 && rnd() < 0.3) { p.woke = true; return stand(s, p, 'again'); } bolt(s, p, P.x, P.z, 14); s.ev('nerve', { p, k: 'woke' });
}

/* ---------- with their fists ---------- */
/** somebody who fights you: they keep their distance, cover up, wind up where you can see it, and swing. Two at a time at most */
export function brawl(s, p, dt, D) {
  const P = s.player; if (P.car || P.dead || p.t <= 0 || D > 20) { p.state = p.role === 'ped' ? 'walk' : p.state; p.tgt = null; p.guard = p.windup = 0; p.doing = null; return; } if (p.role === 'ped' && enough(s, p)) return; const a = Math.atan2(P.x - p.x, P.z - p.z);
  if (p.windup > 0) { p.h = dampA(p.h, a, 16, dt); p.windup -= dt; if (p.windup > 0) return; p.windup = 0; p.cd = rnd.range(0.9, 1.7); p.swing = 0.5; const k = p.heavy; p.actor.play(k ? 'kick' : rnd() < 0.5 ? 'punchL' : 'punchR', { force: true, speed: 1.7, fade: 0.06 }); if (D < 2 && !(P.roll > 0)) { s.hurtPed(P, (k ? 14 : 8) * (p.hard || 1), p); P.vx += Math.sin(p.h) * (k ? 9 : 4); P.vz += Math.cos(p.h) * (k ? 9 : 4); s.audio?.punch(P.x, P.z); } else s.audio?.swish?.(); return; }
  p.cd -= dt; if (D > 3.2) { p.guard = 0; s.walkTo(p, P.x, P.z, 5.4, dt); return; } p.h = dampA(p.h, a, 12, dt); let n = 0; for (const q of s.peds) if (q !== p && !q.dead && (q.windup > 0 || q.swing > 0)) n++;
  if (p.cd <= 0 && n < 2) { if (D > 1.45) { s.walkTo(p, P.x, P.z, 4.6, dt); return; } p.heavy = rnd() < 0.25; p.windup = p.heavy ? 0.5 : 0.32; p.guard = 0; if (!s.toldBox) { s.toldBox = true; s.ev('box'); } return; }
  // waiting for an opening: round you, hands up now and then
  if (!(p.guard > s.t) && p.sore > s.t - 0.5 && rnd() < dt * 5) p.guard = s.t + rnd.range(0.6, 1.1); const sd = p.born % 2 < 1 ? 1 : -1, out = D < 1.5 ? -1.6 : D > 2.2 ? 1.4 : 0; p.vx = Math.sin(a) * out + Math.cos(a) * sd * 1.1; p.vz = Math.cos(a) * out - Math.sin(a) * sd * 1.1; p.moving = 1.2;
}
/** had enough? Asked once, when they are down to the last third */
function enough(s, p) { if (p.asked || p.hp > p.hp0 * 0.34 || p.kind === 'muscle' || p.bet) return false; p.asked = true; if (rnd() > 0.45 + s.rank * 0.07) return false; free(p); p.quit = true; p.state = 'held'; p.heldT = 0; p.t = 9; p.doing = 'hands'; s.ev('nerve', { p, k: 'enough' }); return true; }

/* ---------- with a gun ---------- */
/** somebody just got hurt, or somebody next to them just dropped: is it still worth it? */
export function doubt(s, p, why) {
  if (p.role !== 'gang' || p.boss || p.elite || p.dead || p.quit || p.rout || p.lame || p.out || p.shop || p.copycat || p.mugs || p.doubt > s.t || s.room) return false; p.doubt = s.t + (why === 'mate' ? 1 : 3); let up = 0, down = 0; for (const q of s.peds) if (q.role === 'gang' || q.was === p.grp || q.grp === p.grp) { if (q.grp !== p.grp) continue; if (beaten(q)) down++; else up++; }
  const low = p.hp < p.hp0 * 0.45, lone = up <= 1 && down > 1; if (!low && !lone) return false; if (rnd() > (low ? 0.24 : 0) + (lone ? 0.3 : 0) + s.rank * 0.04) return false; if (dist(p.x, p.z, s.player.x, s.player.z) < 13 && rnd() < 0.65) quit(s, p); else { p.rout = true; p.aim = p.wind = p.burst = 0; s.prize(p, s.player); s.ev('nerve', { p, k: 'rout' }); } return true;
}
/** between bursts: get behind something and reload, or come round the side. True while they are busy with it */
export function tactics(s, p, dt, D, R) {
  if (p.room || p.elite === 'wild' || s.player.car) return false; const P = s.player;
  if (p.tac === 'cover') { p.wind = 0; p.cd = Math.max(p.cd, 0.62); if (!p.tucked) { p.tacT -= dt; if (s.walkTo(p, p.cx, p.cz, 6, dt) || p.tacT <= 0) { p.tucked = true; p.tacT = rnd.range(1, 2.2); if (rnd() < 0.35) s.ev('nerve', { p, k: 'reload' }); } return true; } p.duck = true; p.h = dampA(p.h, Math.atan2(P.x - p.x, P.z - p.z), 6, dt); if ((p.tacT -= dt) > 0 && D > 3.5) return true; p.tac = 'flank'; p.duck = p.tucked = false; p.tacT = rnd.range(1.6, 3); p.side = rnd() < 0.5 ? 1 : -1; if (rnd() < 0.2) s.ev('nerve', { p, k: 'flank' }); return true; }
  if (p.tac === 'flank') { if ((p.tacT -= dt) <= 0) { p.tac = null; return false; } const a = Math.atan2(p.x - P.x, p.z - P.z) + p.side * 0.75, r = clamp(D, 6, R * 0.85), tx = P.x + Math.sin(a) * r, tz = P.z + Math.cos(a) * r; if (s.hitStatic(tx, tz, 0.6) || !s.los(p.x, p.z, tx, tz)) { p.tac = null; return false; } p.cd = Math.max(p.cd, 0.55); s.walkTo(p, tx, tz, 5, dt); return true; }
  if (!p.spent) return false; p.spent = false; if (rnd() < 0.3) return false; const q = shelter(s, p, P.x, P.z, 2, 7.5, 5); if (q) { p.tac = 'cover'; [p.cx, p.cz] = q; p.tacT = 2.2; p.tucked = false; return true; } if (rnd() < 0.5) { p.tac = 'flank'; p.side = rnd() < 0.5 ? 1 : -1; p.tacT = rnd.range(1, 2); } return false;
}
/** a stranger who only wanted you to go away puts it back in the waistband once you are gone */
export function standDown(s, p, dt, D) { if (!p.solo) return false; p.lostT = p.sees && D < 24 ? 0 : (p.lostT || 0) + dt; if (p.lostT < 7 && D < 34) return false; p.solo = p.alert = false; p.role = 'ped'; p.w = 'fists'; p.actor.gun(null); p.home = null; p.nerve = 'armed'; bolt(s, p, s.player.x, s.player.z, 10); return true; }

/* ---------- on the ground, arms over the head ---------- */
export function crouch(p, dt) {
  p.dk = clamp((p.dk || 0) + dt * (p.duck && !p.dead && !p.fly ? 5 : -6), 0, 1); if (!p.dk) return false; const a = p.actor, k = p.dk * p.dk * (3 - 2 * p.dk), h = 0.88 * a.root.scale.y, gun = p.w !== 'fists'; lay(p, 1, 0.1 * k, 0, 0, h + ((gun ? 0.62 : 0.44) - h) * k); chest(a, 0, 1, gun ? 0.35 : 0.85, k); head(a, 0, 1, gun ? 0.1 : 0.6, k);
  if (gun) { arm(a, 1, [0.1, -0.35, 0.8], [-0.2, 0.7, 0.6], k); arm(a, -1, [0.1, -0.35, 0.8], [0, 0.9, 0.35], k); } else for (const q of [1, -1]) arm(a, q, [0.55, 0.45, 0.55], [-0.75, 0.6, -0.1], k); leg(a, 1, [0.16, -0.55, 0.85], [0.02, -0.75, -0.65], k); leg(a, -1, [0.12, -0.9, 0.3], [0.02, -0.25, -1], k); return true;
}
/** fists up: covering the face, or pulled back for a swing you can see coming */
export function stance(p, t, dt) {
  const on = p.state === 'fight' && p.w === 'fists' && !p.dead && !p.fly && !(p.swing > 0) && !(p.stun > 0) && !p.mask && (p.windup > 0 || p.guard > t); p.fk = clamp((p.fk || 0) + dt * (on ? 7 : -7), 0, 1); if (!p.fk) return false; const a = p.actor, k = p.fk, w = Math.sin(t * 7 + p.born) * 0.06, up = p.guard > t ? 0.3 : 0, back = p.windup > 0 ? 1 : 0;
  chest(a, back * 0.35, 1, 0.22 - back * 0.3, k); arm(a, 1, [0.25, -0.5 + up, 0.75], [-0.35, 1, 0.45 + w - up], k); if (back) arm(a, -1, p.heavy ? [0.95, 0.35, -0.55] : [0.7, 0, -0.75], p.heavy ? [0.1, 0.9, 0.4] : [-0.2, 0.5, 0.8], k); else arm(a, -1, [0.25, -0.5 + up, 0.7], [-0.3, 1, 0.4 - w - up], k); return true;
}
/** how close your aim is to somebody: 0 dead on */
export const off = (P, p) => Math.abs(wrapA(Math.atan2(p.x - P.x, p.z - P.z) - P.h));
