// Taking cover. Let go of the stick next to something solid while somebody is shooting at you and you are down behind it: a parked
// car, a planter, a dumpster, the corner of a house. From there you lean out to shoot, and whoever leans out can be hit.
// The people who shoot at you know all of this too.
import { clamp, damp, dampA, dist, d2, rnd, smooth, wrapA } from './util.js';

const { sin, cos, abs, hypot, atan2, min, max, sign } = Math;
/** street furniture you fit behind: half its width */
const SOLID = { planter: 0.55, dumpster: 1, cabinet: 0.45, mail: 0.4, crate: 0.55, stand: 1, barrel: 0.36, news: 0.35, boxes: 0.55 };
const GAP = 0.5, OUT = 0.62;

/** does the line from a to b run through a box? c: its middle, s and k: which way it points, hl and hw: half its size */
function crosses(B, ax, az, bx, bz) {
  const rx = ax - B.x, rz = az - B.z, dx = bx - ax, dz = bz - az; let t0 = 0, t1 = 1;
  for (const [q, d, h] of [[rx * B.s + rz * B.k, dx * B.s + dz * B.k, B.hl], [rx * B.k - rz * B.s, dx * B.k - dz * B.s, B.hw]]) { if (abs(d) < 1e-6) { if (abs(q) > h) return false; continue; } const a = (-h - q) / d, b = (h - q) / d; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); if (t0 >= t1) return false; } return true;
}
const boxOf = (o) => (o.model ? { o, x: o.x, z: o.z, s: sin(o.h), k: cos(o.h), hl: o.model.hl, hw: o.model.hw } : o.def ? { o, x: o.x, z: o.z, s: 0, k: 1, hl: SOLID[o.name], hw: SOLID[o.name], round: true } : { o, x: (o.x0 + o.x1) / 2, z: (o.z0 + o.z1) / 2, s: 0, k: 1, hl: (o.z1 - o.z0) / 2, hw: (o.x1 - o.x0) / 2, tall: o.h > 1.7 });
/** still there, and still standing still? */
export const stands = (o) => (o.model ? !o.gone && !(o.fuse > 0) && o.speed < 1.4 && o.y < 0.6 : o.def ? !o.down : !o.off);

/** everything solid within R of a spot */
function solids(s, x, z, R) {
  const L = [], seen = new Set(), add = (o) => { if (!seen.has(o)) { seen.add(o); if (stands(o)) L.push(boxOf(o)); } };
  for (const c of s.cars) if (c !== s.player.car && d2(c.x, c.z, x, z) < (R + 2.6) ** 2 && c.mode !== 'rail') add(c);
  for (const i of [-R, 0, R]) for (const j of [-R, 0, R]) { for (const q of s.phash.at(x + i, z + j)) if (SOLID[q.name] && d2(q.x, q.z, x, z) < (R + 1) ** 2) add(q); for (const c of s.stat.at(x + i, z + j)) if (!c.tree && c.h >= 0.75 && !(c.y > 0.6) && x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R) add(c); } return L;
}
/** the places behind one box that somebody at ex, ez cannot hit, near x, z */
function behind(s, B, x, z, ex, ez, out) {
  const put = (f, l, nf, nl, lf, ll) => { const X = B.x + f * B.s + l * B.k, Z = B.z + f * B.k - l * B.s; if (!crosses(B, ex, ez, X, Z) && !(B.tall && !s.los(ex, ez, X, Z))) return; if (s.hitStatic(X, Z, 0.36)?.pen > 0.05 || s.cars.some((c) => c !== B.o && abs(c.x - X) < 5 && abs(c.z - Z) < 5 && s.inCarBox(c, X, Z, 0.3))) return; out.push({ o: B.o, x: X, z: Z, nx: nf * B.s + nl * B.k, nz: nf * B.k - nl * B.s, tall: !!B.tall, lx: X + lf * B.s + ll * B.k, lz: Z + lf * B.k - ll * B.s }); };
  if (B.round) { const d = dist(ex, ez, B.x, B.z) || 1, nx = (B.x - ex) / d, nz = (B.z - ez) / d; return put(nz * (B.hl + GAP), nx * (B.hl + GAP), nz, nx, 0, 0); }
  const F = (a, b) => a * B.s + b * B.k, L = (a, b) => a * B.k - b * B.s, ef = F(ex - B.x, ez - B.z), el = L(ex - B.x, ez - B.z), pf = F(x - B.x, z - B.z), pl = L(x - B.x, z - B.z);
  // one side runs along the box, the other across it: the same thing twice, turned
  for (const [e, p, h, w, turn] of [[el, pf, B.hl, B.hw, 0], [ef, pl, B.hw, B.hl, 1]]) {
    if (abs(e) < w * 0.7) continue; const n = -sign(e), side = n * (w + GAP), go = (q, lean) => (turn ? put(side, q, n, 0, 0, lean) : put(q, side, 0, n, lean, 0));
    if (!B.tall) { const m = max(0, h - 0.4); for (const q of new Set([clamp(p, -m, m), 0, -sign(turn ? el : ef) * m * 0.8])) go(q, 0); } else for (const q of [1, -1]) go(q * max(0, h - 0.32), q * (OUT + min(0.32, h)));
  }
}
/** the best place near x, z to be out of the line of fire of somebody at ex, ez. ok: what else it has to be */
export function nook(s, x, z, ex, ez, R, ok) {
  const all = []; for (const B of solids(s, x, z, R)) behind(s, B, x, z, ex, ez, all); let best = null, bs = 1e9;
  for (const c of all) { const d = dist(c.x, c.z, x, z); if (d > R || (c.tall && !s.los(c.lx, c.lz, ex, ez))) continue; const v = d + (c.tall ? 0.7 : 0) + (ok ? ok(c, d) : 0); if (v < bs) { bs = v; best = c; } } if (!best) return null; best.k = 0; best.up = false; best.upT = 0; best.at = s.t; return best;
}
/** down behind it, all of them, as long as nothing else has happened to them */
export const tucked = (p) => !!p.cov && !p.cov.up && !p.dead && !p.lame && !p.out && !p.fly && !p.fall && !p.quit && !p.rout && d2(p.x, p.z, p.cov.x, p.cov.z) < 1.2;
/** a shot coming this way stops at what they are behind */
export const shields = (p, dx, dz) => tucked(p) && dx * p.cov.nx + dz * p.cov.nz > 0.32;
/** somebody else is there already */
const taken = (s, c, me) => s.peds.some((q) => q !== me && !q.dead && q.cov && d2(q.cov.x, q.cov.z, c.x, c.z) < 1.1) || (me !== s.player && !!s.player.cov && d2(s.player.cov.x, s.player.cov.z, c.x, c.z) < 6);

/** hold on to the place, and move out of it as far as you lean */
export function hug(p, dt) { const C = p.cov, k = C.tall ? smooth(0, 1, C.k) : 0, tx = C.x + (C.lx - C.x) * k, tz = C.z + (C.lz - C.z) * k, dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz), v = min(6.4, d * 9); if (d > 1e-3) { p.vx = damp(p.vx, dx / d * v, 18, dt); p.vz = damp(p.vz, dz / d * v, 18, dt); } }
/** up or down, in about a fifth of a second. True once they can see and be seen */
export function lean(p, want, dt) { const C = p.cov; C.k = clamp(C.k + dt * (want ? 5.2 : -4.6), 0, 1); C.up = C.k > 0.5; C.upT = C.up ? C.upT + dt : 0; return C.k > 0.92; }

/* ---------- you ---------- */
/** who has a gun on you, and from where. Null while nobody does */
export function peril(s, P) {
  let b = null, bs = 0; if (s.room && !s.live) return null; for (const p of s.peds) { if (p.dead || p.w === 'fists' || !p.room !== !s.room || p.tame || p.quit || p.rout || p.lame || p.out || !(p.role === 'gang' ? p.alert : p.role === 'cop' && s.stars > 1)) continue; const d = dist(p.x, p.z, P.x, P.z); if (d > 30 || (!p.sees && !p.cov)) continue; const v = 1 / (d + 5) * (p === P.cov?.from ? 1.35 : 1); if (v > bs) { bs = v; b = p; } }
  for (const c of s.cars) if (c.role === 'cop' && c.crew && !c.dead && s.stars > 1) { const d = dist(c.x, c.z, P.x, P.z), v = 0.8 / (d + 5); if (d < 26 && v > bs) { bs = v; b = c; } } return b;
}
export function leave(P) { P.cov = null; P.rest = 0; }
/** once a frame, for the player. Moving is leaving */
export function cover(s, P, I, dt) {
  if ((P.lookT = (P.lookT || 0) - dt) <= 0) { P.lookT = 0.12; P.peril = P.car ? null : peril(s, P); if (P.peril && P.w !== 'fists') P.outT = max(P.outT ?? 0, s.t + 1.2); }
  const no = I.mag > 0.25 || I.roll || P.car || P.fly || P.fall || P.upT > 0 || P.host || s.locked || (s.room && !s.live) || s.rageT > 0; if (no) { if (P.cov) leave(P); P.rest = 0; return; } P.rest = (P.rest || 0) + dt;
  const E = P.peril?.gone || P.peril?.dead ? (P.peril = null) : P.peril; let C = P.cov;
  if (C && (!stands(C.o) || (C.calm > 2.4 && !I.fire) || d2(P.x, P.z, C.x, C.z) > 9)) { leave(P); C = null; } if (!C) { if (!E || P.rest < 0.07 || P.swing > 0) return; C = nook(s, P.x, P.z, E.x, E.z, 2.1, (c) => (taken(s, c, P) ? 9 : 0)); if (!C || taken(s, C, P)) return; P.cov = C; C.from = E; C.calm = 0; s.ev('cover', C); }
  C.calm = E ? 0 : C.calm + dt; if (P.w !== 'fists') P.outT = s.t + 3;
  // they come round: small things you can circle, and along a car you slide. Going round the corner is up to you
  if (E && !C.up && !C.tall && (C.fixT = (C.fixT || 0) - dt) <= 0) { C.fixT = 0.3; const q = nook(s, C.x, C.z, E.x, E.z, 1.5); if (q && q.o === C.o && (C.o.def || q.nx * C.nx + q.nz * C.nz > 0.9)) { C.x = q.x; C.z = q.z; C.nx = q.nx; C.nz = q.nz; } }
  const armed = P.w !== 'fists'; if (!armed && I.fire) return leave(P); // a single click counts, however short: up, one shot, down
  if (armed && I.fire) { C.keep = 0.32; C.owe = !C.ready; C.ang = I.aimAng; } else C.keep = max(0, (C.keep || 0) - dt); C.want = (!!I.fire || C.keep > 0 || C.owe) && !(P.loadT > 0) && P.guns[P.w] > 0; C.ready = lean(P, C.want, dt); if (!C.want) C.owe = false; if (C.owe && C.ready) { C.owe = false; if (!I.fire) { I.fire = true; I.aimAng ??= C.ang; } }
   if (!C.want && E) P.h = dampA(P.h, atan2(E.x - P.x, E.z - P.z), 10, dt);
}

/* ---------- them ---------- */
const WIND = 0.5;
/** a gunfight with somebody who thinks. True while they are busy with something else than shooting */
export function duel(s, p, dt, D, R) {
  const P = s.player, face = (k = 8) => { p.h = dampA(p.h, atan2(P.x - p.x, P.z - p.z), k, dt); }, off = () => { p.cov = null; p.tac = null; p.nextT = s.t + rnd.range(0.5, 1.4); }; let C = p.cov; p.low = false;
  if (C && (!stands(C.o) || dist(C.x, C.z, P.x, P.z) < 2.6)) { off(); C = null; if (rnd() < 0.5) round(s, p); }
  if (p.tac === 'go') { if (!C) { p.tac = null; return false; } p.low = true; p.aim = 0; p.cd = max(p.cd, 0.4); if (s.goTo(p, C.x, C.z, 5.8, dt) || (p.tacT -= dt) <= 0) { if (dist(p.x, p.z, C.x, C.z) > 1.1) off(); else { p.tac = 'tuck'; p.tacT = rnd.range(0.4, 1.1); C.n = 0; } } return true; }
  if (p.tac === 'tuck') {
    hug(p, dt); lean(p, false, dt); face(); p.aim = p.wind = p.burst = 0; p.cd = max(p.cd, 0.3); const d = D || 1, open = (p.x - P.x) / d * C.nx + (p.z - P.z) / d * C.nz < 0.2; if (open || (p.sore > s.t - 0.2 && !p.cov.up)) { off(); if (!settle(s, p, D, R)) round(s, p); return true; }
    if (C.sup > s.t) { C.pin = (C.pin || 0) + dt; if (C.pin < 3.2) return true; off(); if (rnd() < 0.5 || !settle(s, p, D, R)) round(s, p); return true; } if ((p.tacT -= dt) > 0) return true; if (C.n > 1 && (rnd() < 0.3 + (tucked(P) ? 0.25 : 0))) { off(); if (rnd() < 0.55 || !settle(s, p, D, R)) round(s, p); return true; }
    let n = 0; for (const q of s.peds) if (q !== p && !q.dead && q.turnT > s.t) n++; if (n >= (s.stars > 3 ? 3 : 2)) { p.tacT = 0.25; return true; } p.tac = 'peek'; p.tacT = 2.6; p.turnT = s.t + 1.4; p.spent = false; p.cd = WIND + 0.12; p.burst = 0; C.n++; return false;
  }
  if (p.tac === 'peek') { hug(p, dt); const up = lean(p, true, dt); if (p.spent || (p.tacT -= dt) <= 0 || (p.sore > s.t - 0.1 && !(p.stun > 0) && rnd() < 0.6)) { p.tac = 'tuck'; p.spent = false; p.tacT = rnd.range(0.8, 2) * (p.hard > 1.2 ? 0.75 : 1); p.wind = p.burst = 0; if (rnd() < 0.18) s.ev('nerve', { p, k: 'reload' }); return true; } if (!up) { face(14); p.cd = max(p.cd, WIND + 0.02); return true; } return false; }
  if (p.tac === 'flank') { if ((p.tacT -= dt) <= 0) { p.tac = null; p.nextT = s.t + 0.3; return false; } const a = atan2(p.x - P.x, p.z - P.z) + p.side * 0.75, r = clamp(D, 5, R * 0.8), tx = P.x + sin(a) * r, tz = P.z + cos(a) * r; if (s.hitStatic(tx, tz, 0.6) || !s.los(p.x, p.z, tx, tz)) { p.side = -p.side; p.tacT -= 0.6; } p.cd = max(p.cd, 0.45); p.low = true; s.walkTo(p, tx, tz, 5, dt); return true; }
  // out in the open. A shotgun walks up to you, everybody else looks for something to get behind, now and again after a burst
  if (p.w === 'shotgun' || p.boss) { if (!p.spent) return false; p.spent = false; if (rnd() < 0.5) round(s, p); return p.tac === 'flank'; } if (s.t < (p.nextT ?? 0) || p.burst > 0) return false; p.nextT = s.t + 1.5; if (settle(s, p, D, R)) return true; if (p.spent) { p.spent = false; round(s, p); return true; } return false;
}
function round(s, p) { p.tac = 'flank'; p.tacT = rnd.range(1.4, 2.8); p.side = rnd() < 0.5 ? 1 : -1; if (rnd() < 0.2) s.ev('nerve', { p, k: 'flank' }); }
/** pick a place to fight from: not too far to run, in the picture, not in your face and not where a friend is */
function settle(s, p, D, R) {
  const P = s.player, C = nook(s, p.x, p.z, P.x, P.z, 10, (c, d) => { const q = dist(c.x, c.z, P.x, P.z); return (q < 5 || q > R + 5 || !s.inView(c.x, c.z, -0.8) || taken(s, c, p) ? 99 : 0) + abs(q - 10) * 0.35 + d * 0.2; }); if (!C || taken(s, C, p)) return false; const q = dist(C.x, C.z, P.x, P.z); if (q < 5 || q > R + 5 || !s.inView(C.x, C.z, -0.8)) return false; p.cov = C; p.tac = 'go'; p.tacT = 3; return true;
}
/** stay behind the same thing for too long and somebody makes you move. One throw at a time, and you see where it lands */
export function flush(s, dt) {
  const P = s.player, C = P.cov; if (!C || s.room || P.dead) { s.sitT = Math.max(0, (s.sitT || 0) - dt * 2); return; } s.sitT = (s.sitT || 0) + dt; if (s.sitT < 6.5 || s.t < (s.lobT || 0)) return; s.lobT = s.t + 1; const L = s.peds.filter((p) => p.role === 'gang' && p.alert && !p.dead && !p.lame && !p.out && !p.quit && !p.rout && !p.solo && p.w !== 'fists' && !(p.stun > 0) && dist(p.x, p.z, P.x, P.z) < 19); if (L.length < 2) return;
  const p = L.find((q) => q.tac === 'tuck') || rnd.pick(L), k = rnd() < 0.6 ? 'fire' : 'nade'; s.lobT = s.t + rnd.range(10, 14); s.sitT = 2; p.tacT = max(p.tacT || 0, 0.9); p.cd = max(p.cd, 1.2); p.wind = p.burst = 0; s.ev('lob', { p, k, x: P.x + rnd.range(-0.6, 0.6), z: P.z + rnd.range(-0.6, 0.6) });
}
/** they duck when bullets hit what they are behind */
export function pinned(s, p) { if (p.cov) p.cov.sup = max(p.cov.sup || 0, s.t + 0.9); }
/** how much harder a target is to hit that has only just shown up */
export const quick = (T) => (T.cov ? 1 + 1.5 * max(0, 1 - T.cov.upT / 0.6) : 1);
export const turned = (p, x, z) => abs(wrapA(atan2(x - p.x, z - p.z) - p.h));
