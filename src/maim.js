// What is left of people. Every combination of missing arms and legs has its own way of getting away, or of coming at you.
// Bits: 1 left arm, 2 right arm, 4 left leg, 8 right leg. The simulation decides who loses what, this decides what they do next.
import { rnd, clamp, dampA } from './util.js';
import { arm, leg, head, chest, lay } from './bones.js';

export const BIT = { armL: 1, armR: 2, legL: 4, legR: 8 };
const { sin, cos, abs, max, PI } = Math, STILL = 0.17;
const flat = (x, z) => Math.atan2(x, z);
/** straight away from the player, wandering a little */
const off = (s, p, w = 0.4) => { const F = s.focus(); return flat(p.x - F.x, p.z - F.z) + sin(p.born + s.t * 0.6) * w; };
/** move along a heading without having to face that way */
const slide = (p, a, v) => { p.vx = sin(a) * v; p.vz = cos(a) * v; p.moving = v; };
const armed = (p) => p.w !== 'fists';
/** they trip: forwards at v metres a second, or backwards, and then it is up to the ground */
const drop = (s, p, v) => { p.vx = sin(p.h) * v; p.vz = cos(p.h) * v; p.moving = 0; s.knockdown(p, { pow: 0, vx: p.vx, vz: p.vz, firm: 0.1 }); };
/** from the ground with a gun: mostly they crawl, now and then they turn round for a slow, bad shot. True while they do */
function snipe(s, p, dt, D, slow = 1) {
  const P = s.player; if (p.role === 'ped' || !armed(p) || P.dead || (slow >= 1 && (s.t + p.born * 3) % 4.6 > 1.7) || s.t - (p.downT ?? -9) < 2.4 || D > 18 || !s.isFoe(p) || !s.inView(p.x, p.z, -0.4)) return false; p.h = dampA(p.h, flat(P.x - p.x, P.z - p.z), 4 / slow, dt); p.aim = 0.3;
  if (p.cd <= 0 && s.los(p.x, p.z, P.x, P.z)) { p.cd = rnd.range(1.4, 2.4) * slow; p.shot = 0.25; p.kick = s.t; s.shoot(p, p.h, p.w, 0.15); } return true;
}

/* Each way: name, trail (how the blood lies), go(s, p, dt, D) moves them, pose(p, a, t, k, o) shapes them.
   down: they are on the ground. t stands still once they are dead. */
export const WAYS = {
  1: { id: 'clutch', // the left arm is gone: hold the hole, reel from side to side. With a gun they keep shooting, badly
    go(s, p, dt, D) { if (p.role !== 'ped' && !p.rout) return false; const c = (s.t + p.born) % 3.4; if (c < 0.6) { p.h = dampA(p.h, off(s, p), 5, dt); return true; } s.walkTo(p, p.x + sin(off(s, p) + sin(s.t * 2.2 + p.born) * 0.9) * 5, p.z + cos(off(s, p) + sin(s.t * 2.2 + p.born) * 0.9) * 5, 3.7, dt); void D; return true; },
    pose(p, a, t, k) { const w = sin(t * 2.2 + p.born); a.root.rotation.z = w * 0.13 * k; chest(a, 0.22, 1, 0.34, k); head(a, 0.35, 1, 0.3, k * 0.8); if (!armed(p)) arm(a, -1, [-0.35, -0.42, 0.8], [-1, 0.5 + w * 0.08, -0.12], k); } },
  2: { id: 'lefty', // the gun arm is gone: hold the hole a moment, then pull a spare with the left and carry on
    go(s, p, dt) { if (p.role !== 'ped' && !p.rout && !armed(p)) { if ((p.spare = (p.spare ?? 2.4) - dt) > 0) { s.walkTo(p, p.x + sin(off(s, p)) * 5, p.z + cos(off(s, p)) * 5, 2.6, dt); return true; } p.w = 'pistol'; p.cd = 0.8; p.actor.gun('pistol', true); s.ev('spare', p); return false; } if (p.role !== 'ped' && !p.rout) return false; s.walkTo(p, p.x + sin(off(s, p, 0.2)) * 5, p.z + cos(off(s, p, 0.2)) * 5, 4.8, dt); return true; },
    pose(p, a, t, k) { const w = sin(t * 7 + p.born); chest(a, -0.2, 1, 0.42, k); if (armed(p)) arm(a, 1, [0.05, 0.02 + w * 0.05, 1], [-0.12, 0.04 - w * 0.06, 1], k); else { arm(a, 1, [-0.35, -0.42, 0.8], [-1, 0.5, -0.12], k); head(a, -0.4, 1, 0.35, k * 0.8); } } },
  3: { id: 'chicken', // no arms: round and round at full speed until they trip
    go(s, p, dt) { p.trip = (p.trip ?? rnd.range(1.6, 2.8)) - dt; if (p.trip < 0) { p.trip = rnd.range(2.6, 4.2); drop(s, p, 4.4); return true; } p.turnA = (p.turnA ??= p.h) + dt * (p.born % 2 < 1 ? 1.7 : -1.7); s.walkTo(p, p.x + sin(p.turnA) * 4, p.z + cos(p.turnA) * 4, 5.8, dt); return true; },
    pose(p, a, t, k) { const w = sin(t * 13 + p.born); chest(a, w * 0.12, 1, 0.75, k); head(a, w * 0.6, 1, 0.25, k * 0.9); } },
  4: { id: 'hop', // the left leg is gone: hop for it, arms going like a windmill, fall over, try again
    hop: 1, go(s, p, dt, D) { if (snipe(s, p, dt, D)) { if (p.kick === s.t) drop(s, p, -1.6); return true; } p.trip = (p.trip ?? rnd.range(2.2, 3.4)) - dt; const a = off(s, p); if (p.trip < 0) { p.trip = rnd.range(2.6, 4.4); drop(s, p, 2.4); return true; } p.h = dampA(p.h, a, 6, dt); slide(p, p.h, 2.9 * max(0, sin(s.t * 7.4 + p.born))); return true; },
    pose(p, a, t, k) { const c = sin(t * 7.4 + p.born), up = max(0, c), w = t * 9 + p.born; a.root.position.y += up * 0.3 * k; a.root.rotation.z = (-0.1 + c * 0.05) * k; chest(a, -0.12, 1, 0.2, k); leg(a, 1, [0.12, -0.6, 0.75], [0, -1, 0], k); leg(a, -1, [0.02, -1, 0.35 - up * 0.3], [0, -1, -0.45 + up * 0.35], k); if (armed(p) && p.aim > 0) arm(a, 1, [1, 0.3 + sin(w) * 0.5, 0.1], [0.8, 0.6, 0.1], k); else for (const s of [1, -1]) arm(a, s, [0.9, sin(w) * 0.8, cos(w) * 0.8 * s], [0.7, sin(w + 0.7) * 0.9, cos(w + 0.7) * s], k); } },
  8: { id: 'scoot', // the right leg is gone: sit up, back away on the seat of the pants, throw you the wallet and beg
    down: 1, go(s, p, dt, D) { const F = s.focus(); p.h = dampA(p.h, flat(F.x - p.x, F.z - p.z), 5, dt); const sh = snipe(s, p, dt, D, 0.8); if (p.role === 'ped' && !p.robbed && D < 7) { p.robbed = true; s.ev('wallet', p); } if (p.state === 'held') return true; slide(p, p.h + PI, (sh ? 0.7 : 1.15) * max(0, sin(s.t * 5 + p.born))); return true; },
    pose(p, a, t, k, o) { const c = sin(t * 5 + p.born), b = 0.5 - c * 0.5, w = sin(t * 8 + p.born); lay(p, o.l, -0.28 - o.dead * 1.22, 0, 0, 0.2); leg(a, 1, [0.2, 0.15 + b * 0.75, 0.9], [0.05, -0.1 - b * 1.1, 1 - b * 0.55], k); leg(a, -1, [0.2, 0.12 + c * 0.05, 1], [0, 0, 1], k); chest(a, 0, 1, 0.22, k); arm(a, 1, [0.5, -0.8, -0.5], [0.15, -1, -0.15], k); if (armed(p)) arm(a, -1, [0.05, 0.05, 1], [0, 0.08, 1], k); else arm(a, -1, [0.25, 0.1 + w * 0.12, 1], [-0.1, 0.8, 0.55 + w * 0.2], k); } },
  12: { id: 'drag', // both legs: hand over hand, on the belly
    down: 1, go(s, p, dt, D) { if (snipe(s, p, dt, D)) return true; if (p.state === 'held') return true; const a = off(s, p); p.h = dampA(p.h, a, 5, dt); slide(p, p.h, 0.35 + 0.75 * abs(sin(s.t * 3 + p.born))); return true; },
    pose(p, a, t, k, o) { const q = sin(t * 3 + p.born); lay(p, o.l, 1.45, 0, q * 0.12, STILL); chest(a, q * 0.12, 1, -0.32, k); head(a, 0, 1, -0.3, k); if (armed(p) && p.aim > 0) { arm(a, -1, [0.05, 1, -0.25], [0, 1, -0.2], k); arm(a, 1, [0.6, 0.5, 0.6], [-0.4, 0.6, 0.2], k); } else { arm(a, 1, [0.25, 0.9 + q * 0.2, 0.25 - q * 0.3], [0.1, 1, 0.1 - q * 0.4], k); arm(a, -1, [0.25, 0.9 - q * 0.2, 0.25 + q * 0.3], [0.1, 1, 0.1 + q * 0.4], k); } leg(a, 1, [0.2, -1, q * 0.15], [0, -1, 0], k); leg(a, -1, [0.2, -1, -q * 0.15], [0, -1, 0], k); } },
  5: { id: 'log', // everything on the left: roll away like a barrel
    down: 1, trail: 'wide', go(s, p, dt) { if (p.state === 'held') return true; const a = off(s, p, 0.25); p.side ??= p.born % 2 < 1 ? 1 : -1; p.h = dampA(p.h, a + p.side * PI / 2, 4, dt); const v = 1.7 * (0.35 + 0.65 * max(0, sin(s.t * 1.6 + p.born))); slide(p, p.h - p.side * PI / 2, v); p.roll2 = (p.roll2 || 0) - p.side * v / 0.27 * dt; return true; },
    pose(p, a, t, k, o) { lay(p, o.l, 1.5, 0, p.roll2 || 0, 0.21); arm(a, -1, [0.12, 1, 0.1], [0.02, 1, 0.1], k); leg(a, -1, [0.05, -1, 0.05], [0, -1, -0.05], k); leg(a, 1, [0.1, -1, 0.1], [0, -1, 0], k); head(a, 0, 1, 0, k); } },
  10: { id: 'spin', // everything on the right: on their side, one leg kicking, round in a circle like a dropped firework
    down: 1, trail: 'ring', go(s, p, dt) { if (p.state === 'held') return true; const c = max(0, sin(s.t * 6 + p.born)); p.h += dt * (0.5 + 4.2 * c); slide(p, off(s, p), 0.18); return true; },
    pose(p, a, t, k, o) { const c = sin(t * 6 + p.born); lay(p, o.l, 1.5, 0, -1.35, 0.2); leg(a, 1, [0.15, -0.55, 0.85 * c], [0, -1, -0.5 - 0.45 * c], k); leg(a, -1, [0.1, -0.9, 0.35], [0, -1, 0], k); arm(a, 1, [0.9, sin(t * 7) * 0.5, cos(t * 7) * 0.7], [0.8, 0.5, cos(t * 7 + 1) * 0.7], k); chest(a, 0, 1, 0.3 * c, k); head(a, 0.3, 1, 0.2, k); } },
  9: { id: 'swim', // left arm, right leg: swim for it, on the side. Pull, kick, glide
    down: 1, go(s, p, dt, D) { if (snipe(s, p, dt, D, 1.2)) return true; if (p.state === 'held') return true; const a = off(s, p); p.h = dampA(p.h, a, 4, dt); slide(p, p.h, 1.9 * max(0, sin(s.t * 2.6 + p.born)) ** 2); return true; },
    pose(p, a, t, k, o) { const c = sin(t * 2.6 + p.born), g = cos(t * 2.6 + p.born), aimed = armed(p) && p.aim > 0; lay(p, o.l, 1.48, 0, aimed ? 0 : 0.95, 0.2); arm(a, -1, aimed ? [0.05, 1, -0.2] : [0.2, 0.75 + g * 0.6, 0.6 - g * 0.3], aimed ? [0, 1, -0.15] : [0.05, 0.6 + g * 0.6, 0.6 - g * 0.5], k); leg(a, 1, [0.25, -0.75, 0.35 - c * 0.6], [0, -1, -0.5 + c * 0.45], k); leg(a, -1, [0.1, -1, 0.2], [0, -1, 0], k); chest(a, 0, 1, 0.15 * g - (aimed ? 0.3 : 0), k); } },
  6: { id: 'tripod', // right arm, left leg: up on one hand and one knee, like a dog with a bad paw
    down: 1, go(s, p, dt) { if (p.state === 'held') return true; const a = off(s, p); p.h = dampA(p.h, a, 5, dt); slide(p, p.h, 1.5 * max(0.05, sin(s.t * 6.5 + p.born))); return true; },
    pose(p, a, t, k, o) { const c = sin(t * 6.5 + p.born), q = 1 - o.dead; lay(p, o.l, 1.3 + o.dead * 0.15, c * 0.06 * q, 0, STILL + (0.4 + max(0, c) * 0.08) * q); arm(a, 1, [0.12, 0.35 + c * 0.35 * q, q || 0.2], [0, 0.3 - c * 0.3 * q, q || 0.3], k); leg(a, -1, [0.12, -0.35 - 0.65 * o.dead, 0.95 * q - c * 0.25 * q], [0, -1, (0.05 - c * 0.12) * q], k); leg(a, 1, [0.1, -1, 0.35 * q], [0, -1, 0], k); chest(a, 0, 1, -0.12 * q, k); head(a, 0, 1, -0.55 * q, k); } },
  7: { id: 'worm', // one leg, no arms: bottom up, chin down, like a caterpillar
    down: 1, trail: 'thin', go(s, p, dt) { if (p.state === 'held') return true; const a = off(s, p, 0.2); p.h = dampA(p.h, a, 2, dt); slide(p, p.h, 0.95 * max(0, -cos(s.t * 3.4 + p.born))); return true; },
    pose(p, a, t, k, o) { const b = (0.5 + 0.5 * sin(t * 3.4 + p.born)) * (1 - o.dead); lay(p, o.l, 1.5 + b * 0.32, 0, 0, STILL + b * 0.3); leg(a, -1, [0.05, -1 + b * 0.55, b * 1.1], [0, -1, -b * 0.55], k); leg(a, 1, [0.1, -1, b * 0.6], [0, -1, 0], k); chest(a, 0, 1, -b * 0.35, k); head(a, 0, 1, -0.2 - b * 0.4, k); } },
  11: { id: 'back', // the other leg, no arms: flat on the back, shoving along head first, staring right at you
    down: 1, trail: 'thin', go(s, p, dt) { const F = s.focus(); p.h = dampA(p.h, flat(F.x - p.x, F.z - p.z), 3, dt); if (p.state === 'held') return true; slide(p, p.h + PI, 1.2 * max(0, sin(s.t * 4.2 + p.born))); return true; },
    pose(p, a, t, k, o) { const c = sin(t * 4.2 + p.born), b = (0.5 - c * 0.5) * (1 - o.dead); lay(p, o.l, -1.5, 0, c * 0.1, STILL); leg(a, 1, [0.12, -1 + b * 0.65, b * 1.1], [0, -1, -b * 0.95], k); leg(a, -1, [0.1, -1, 0.25 + c * 0.2], [0, -1, 0], k); head(a, 0, 1, 0.75 * (1 - o.dead), k); } },
  13: { id: 'haul', // one good arm: reach, haul, lie there, reach again. With a gun they lie still and use it
    down: 1, trail: 'thin', go(s, p, dt, D) { if (snipe(s, p, dt, D, 1.4)) return true; if (p.state === 'held') return true; const a = off(s, p), c = (s.t * 0.75 + p.born) % 1; p.h = dampA(p.h, a, 3, dt); slide(p, p.h, c > 0.45 && c < 0.8 ? 2 : 0); return true; },
    pose(p, a, t, k, o) { const c = (t * 0.75 + p.born) % 1, q = clamp((c - 0.45) / 0.35, 0, 1) * (c > 0.95 ? (1 - c) * 20 : 1), at = armed(p) && p.aim > 0; lay(p, o.l, 1.45, 0, at ? 0 : -0.35 * q, STILL); if (at) arm(a, -1, [0.05, 1, -0.25], [0, 1, -0.2], k); else arm(a, -1, [0.15 + q * 0.5, 1 - q * 0.8, 0.1 + q * 0.3], [0.02, 1, 0.12], k); leg(a, 1, [0.2, -1, 0.1], [0, -1, 0], k); leg(a, -1, [0.2, -1, 0.1], [0, -1, 0], k); chest(a, 0, 1, -0.2 - 0.15 * q, k); head(a, 0, 1, -0.35, k); } },
  14: { id: 'grab', // one arm, and it is not going anywhere without you: comes for your ankle
    down: 1, trail: 'thin', go(s, p, dt, D) { const P = s.player, on = !P.car && !P.dead && p.state !== 'held' && p.role !== 'crew'; p.h = dampA(p.h, flat(s.focus().x - p.x, s.focus().z - p.z), 5, dt); p.hang = max(0, (p.hang || 0) - dt); if (p.hang > 0 && on && !(P.roll > 0)) { P.snag = s.t; if (D > 1.15) { p.x += (P.x - p.x) * (1 - 1.15 / D); p.z += (P.z - p.z) * (1 - 1.15 / D); } if (p.hang <= dt) p.rest = s.t + 5; return true; } if (p.hang > 0) { p.hang = 0; p.rest = s.t + 5; } if (on && D < 1.35 && !(p.rest > s.t)) { p.hang = 3; s.ev('ankle', p); return true; } const c = (s.t * 0.9 + p.born) % 1; if (D > 1.1) slide(p, p.h, c > 0.4 && c < 0.75 ? 1.9 : 0); return true; },
    pose(p, a, t, k, o) { const c = (t * 0.9 + p.born) % 1, q = p.hang > 0 ? 0 : clamp((c - 0.4) / 0.35, 0, 1), w = sin(t * 14) * (p.hang > 0 ? 0.08 : 0.02); lay(p, o.l, 1.45, 0, 0.3 * q, STILL); arm(a, 1, [0.08 + q * 0.5, 1 - q * 0.8, -0.05 + q * 0.4 + w], [-0.03, 1, 0.12 + w], k); leg(a, 1, [0.2, -1, 0.1], [0, -1, 0], k); leg(a, -1, [0.2, -1, 0.1], [0, -1, 0], k); chest(a, 0, 1, -0.4 * (1 - o.dead), k); head(a, 0, 1, -0.6 * (1 - o.dead), k); } },
  15: { id: 'stump', // nothing left but the mouth
    down: 1, go(s, p, dt) { void s; void dt; p.moving = 0; return true; },
    pose(p, a, t, k, o) { const q = 1 - o.dead, c = sin(t * 5.5 + p.born) * q; lay(p, o.l, -1.42, 0, c * 0.55, STILL); leg(a, 1, [0.15, -0.9, 0.3 + c * 0.4], [0, -1, 0], k); leg(a, -1, [0.15, -0.9, 0.3 - c * 0.4], [0, -1, 0], k); chest(a, c * 0.15, 1, 0.12 + abs(c) * 0.25, k); head(a, sin(t * 9 + p.born) * 0.5 * q, 1, 0.55 * q, k); } },
  // shot in the leg, but it is still on: up on the elbows, one arm after the other, the good leg pushes and the bad one drags behind
  0: { id: 'crawl', down: 1, go(s, p, dt, D) { if (snipe(s, p, dt, D)) return true; if (p.state === 'held') return true; p.h = dampA(p.h, off(s, p), 3, dt); slide(p, p.h, 0.12 + 1.9 * max(0, sin(s.t * 3.1 + p.born))); return true; },
    pose(p, a, t, k, o) { const at = armed(p) && p.aim > 0, f = t * 3.1 + p.born, q = 1 - o.dead, u = (at ? 0.35 : 0.5 + 0.5 * cos(f)) * q, w = (at ? 0 : cos(f)) * q, g = p.born % 1 < 0.5 ? 1 : -1; lay(p, o.l, 1.42, 0, g * (0.16 * u - 0.05), STILL + 0.035 * u); chest(a, g * w * 0.16, 1, -0.5 * q, k); head(a, -g * w * 0.12, 1, -0.75 * q, k);
      for (const s of [1, -1]) { if (at && s < 0) { arm(a, -1, [0.08, 1, -0.2], [0, 1, -0.16], k); continue; } const r = at ? 0.2 : 0.5 + 0.5 * s * g * w; arm(a, s, [0.62 - r * 0.42, 0.1 + r * 0.8, 0.62 - r * 0.3], [-0.35 + r * 0.3, 1, 0.32 - r * 0.1], k); }
      leg(a, g, [0.12 + u * 0.95, -1 + u * 0.75, 0.1], [0.05 - u * 0.25, -1, -0.02], k); leg(a, -g, [0.14 + w * 0.03, -1, 0.03], [0.1, -1, 0], k); } },
};
/** which of them this is, or null for somebody still in one piece */
export const wayOf = (p) => (p.mask || p.lame ? WAYS[p.mask || 0] : null);
/** which clip runs underneath: people who run still run, everybody else is shaped by hand */
export const still = (p) => { const w = p.role === 'host' ? null : wayOf(p); return !!w && (!!w.down || !!w.hop); };
/** nobody worth shooting any more: down, or no hands, and nothing to shoot back with */
export const harmless = (p) => (p.lame && !armed(p)) || (p.mask & 3) === 3;

/** one step of whatever they still can do. False: carry on as usual */
export function limp(s, p, dt, D) { const w = wayOf(p); if (!w) return false; p.cd -= dt; return w.go(s, p, dt, D) !== false || !!w.down; }

/** shape the body. Called for the living and the dead */
export function maimed(p, t, dt) {
  const w = p.role === 'host' || p.out || p.fly ? null : wayOf(p), a = p.actor; if (!w) return false; let dead = 0;
  // a body without a head goes on for a moment, faster, before it notices
  if (p.dead) { if (!w.down) return false; const n = t - p.deadT; dead = clamp((n - (a.cut.head ? 0.9 : 0)) * 2.6, 0, 1); t = p.deadT + (a.cut.head ? Math.min(n, 1.3) * 2.4 : Math.min(n, 0.2)); }
  p.lie = clamp((p.lie || 0) + dt * (w.down ? 3.4 : -2.6), 0, 1); a.mk = Math.min(1, (a.mk || 0) + dt * 6); const l = p.lie * p.lie * (3 - 2 * p.lie); a.root.rotation.z = 0; w.pose(p, a, t, a.mk, { l, dead }); return true;
}

/** the blood they leave behind lies the way they moved */
export function smear(s, p) {
  const w = wayOf(p), x = p.x + rnd.range(-0.15, 0.15), z = p.z + rnd.range(-0.15, 0.15); if (!w) return; const v = Math.hypot(p.vx, p.vz), a = v > 0.2 ? flat(p.vx, p.vz) : p.h;
  if (w.trail === 'ring') { s.fx.jet(p.x - sin(p.h) * 1, p.z - cos(p.h) * 1, rnd.range(0.35, 0.6), p.h + PI / 2, 1.8); return; } if (v < 0.25) { s.fx.blood(x, z, null, rnd.range(0.35, 0.9), 0.1); return; } s.fx.jet(x, z, w.trail === 'wide' ? rnd.range(1, 1.5) : w.trail === 'thin' ? rnd.range(0.3, 0.45) : rnd.range(0.55, 0.85), a, w.trail === 'wide' ? 0.7 : 2);
}

/* ---------- the last second ---------- */
/** a body that has not heard the news yet: no head, or just too slow to fall. how: 'walk' a few steps, 'knees' straight down */
export function reel(s, p, how) { p.reel = { how, t: 0, end: how === 'walk' ? rnd.range(0.7, 1.5) : rnd.range(0.42, 0.72), h: p.h, turn: rnd.range(-1.6, 1.6), shots: how === 'walk' && armed(p) ? rnd.int(1, 3) : 0, gun: p.w }; }
export function reeling(s, p, dt) {
  const R = p.reel, a = p.actor; R.t += dt; if (R.t < R.end) { if (R.how === 'walk') { p.h += R.turn * dt; p.vx = sin(p.h) * 2.1; p.vz = cos(p.h) * 2.1; } else { const k = Math.exp(-5 * dt); p.vx *= k; p.vz *= k; } s.moveFoot(p, dt); if (R.shots && R.t > R.end * 0.3 * (3 - R.shots)) { R.shots--; const x = p.x + sin(p.h + 0.5) * 0.7, z = p.z + cos(p.h + 0.5) * 0.7; s.audio?.shot('pistol', x, z); s.fx.muzzle(x, p.y + 2.1, z); } } return a;
}
export function reelPose(p) {
  const R = p.reel, a = p.actor, k = Math.min(1, R.t * 7), w = sin(R.t * 16); if (R.how !== 'walk') { a.play('tuckbare', { fade: 0.2 }); if (R.t > 0.1) { const q = clamp((R.t - 0.1) / 0.2, 0, 1), g = clamp((R.t - 0.1) / (R.end - 0.1), 0, 1); chest(a, R.turn * 0.2 * g, 1, 0.3 + 1.1 * g * g, q); head(a, R.turn * 0.3 * g, 1, 0.4 + 1.5 * g, q); for (const s of [1, -1]) if (!a.cut[s > 0 ? 'armL' : 'armR']) arm(a, s, [0.3, -0.85, 0.4], s > 0 ? [-0.9, 0.05, 0.4] : [-0.1, -1, 0.15 - 0.3 * g], q); } return; }
  a.play('drunk', { speed: 1.5 }); chest(a, w * 0.08, 1, 0, k); for (const s of [1, -1]) { if (R.gun !== 'fists' && s < 0) arm(a, -1, [0.35, -0.25 + w * 0.12, 0.8], [0.1, -0.1 + w * 0.2, 1], k); else arm(a, s, a.cut.head ? [0.55, 0.45 + w * 0.12 * s, 0.35] : [0.35, -0.9, 0.15], a.cut.head ? [-0.55, 0.9, -0.05] : [0.1, -1, 0.15], k); }
}

/* ---------- wounds that leave everything attached ---------- */
/** where a bullet went in, for a few seconds: hold the belly, the shoulder, the thigh or the throat */
export function wound(s, p) { const u = rnd(); p.ache = u < 0.34 ? 'gut' : u < 0.62 ? 'arm' : u < 0.92 ? 'thigh' : 'neck'; p.acheT = s.t + (p.ache === 'neck' ? 9 : rnd.range(2.6, 4.2)); if (p.ache === 'neck') { p.bleed = max(p.bleed || 0, p.hp / 3.4); p.stun = 0; } }
export const slowed = (p, t) => (p.acheT > t ? (p.ache === 'thigh' ? 0.55 : p.ache === 'neck' ? 0.4 : p.ache === 'gut' ? 0.75 : 1) : 1);
export function aching(p, t, dt) {
  const a = p.actor, on = p.acheT > t && !p.dead && !p.mask; p.ak = clamp((p.ak || 0) + dt * (on ? 7 : -5), 0, 1); if (p.ak <= 0) return false; const k = p.ak, w = sin(t * 8 + p.born), gun = armed(p);
  if (p.ache === 'gut') { chest(a, 0, 1, 0.62, k); arm(a, 1, [0.3, -0.8, 0.45], [-0.95, -0.12, 0.35], k); if (!gun) arm(a, -1, [0.3, -0.8, 0.45], [-0.95, 0.02, 0.35], k); }
  else if (p.ache === 'arm') { chest(a, -0.12, 1, 0.22, k); arm(a, 1, [-0.3, -0.45, 0.8], [-1, 0.45, 0], k); if (!gun) arm(a, -1, [0.15, -1, 0.05], [0, -1, 0.1], k); }
  else if (p.ache === 'thigh') { a.root.rotation.z = (0.08 + w * 0.08) * k; chest(a, 0.1, 1, 0.5, k); arm(a, 1, [0.2, -0.95, 0.35], [-0.15, -1, 0.2], k); }
  else { chest(a, w * 0.05, 1, 0.12, k); head(a, 0, 1, -0.25, k); arm(a, 1, [0.45, -0.35, 0.7], [-0.75, 0.75, 0], k); if (!gun) arm(a, -1, [0.45, -0.35, 0.7], [-0.75, 0.7, 0.05], k); }
  return true;
}

