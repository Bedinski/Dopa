// Who moves how. Everybody has a way of walking, a few ways of standing about and a way of running, and keeps them.
// The take follows the ground: it plays exactly as fast as the body really moves, so feet do not slide.
import { clamp, damp } from './util.js';

const { abs, sin, cos, atan2, hypot, max, min, PI } = Math, wrap = (a) => atan2(sin(a), cos(a)), roll = (n, k) => { const x = sin(n * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }, of = (L, u) => L[Math.floor(u * L.length) % L.length];
// women have takes of their own under the same names (see Moves.own)
const MEN = ['walk', 'walk2', 'walk3', 'walk4', 'brisk', 'stroll'], WOMEN = ['walk', 'walk2', 'walk3', 'walk4', 'swagger', 'brisk'], STAND = [['idle', 'idle2', 'idle3', 'wait', 'wait2', 'watch', 'hips'], ['idle', 'idle2', 'idle3', 'hips', 'wait', 'wait2', 'watch']];
const RUNS = [['run2', 'run3'], ['run3', 'run2'], ['run2', 'run2']];
/** what kind of person walks how. w: walk, i: standing about */
const KIND = {
  corner: { w: ['sass'], i: ['hips'] }, party: { w: ['sass', 'swagger', 'walk'] }, beggar: { w: ['sad', 'limp'], i: ['idle3', 'wait'] }, thug: { w: ['swagger', 'cool'], i: ['idle', 'watch', 'hips'] }, dealer: { w: ['cool'], i: ['watch', 'nervous', 'idle'] }, muscle: { w: ['swagger'], i: ['idle', 'hips'] }, biker: { w: ['swagger', 'heavy'], i: ['hips', 'idle'] }, punk: { w: ['cool', 'swagger'] }, beat: { w: ['cool', 'walk'], i: ['hips', 'watch', 'idle2'] }, jogger: { w: ['brisk'] }, tourist: { w: ['stroll', 'walk2'] }, preacher: { w: ['march', 'angry'] }, worker: { w: ['heavy', 'walk4'], i: ['hips', 'wait'] },
};
const MOOD = { drunk: ['drunk'], tough: ['swagger', 'cool', 'walk'], nervous: ['sad', 'walk3', 'brisk'] }, REST = { drunk: ['tipsy'], nervous: ['nervous', 'watch', 'wait'] };
/** the way somebody moves, worked out once from who they are */
export function styleOf(p) {
  const a = p.actor, n = (p.born || 0) * 7.31 + a.id * 3.7, she = a.she, K = KIND[p.kind] || {}, old = /^elder/.test(a.wears || ''), u = roll(n, 1), W = p.isPlayer ? ['walk'] : p.role === 'cop' ? ['walk', 'brisk'] : p.role === 'gang' ? ['swagger', 'cool', 'walk'] : p.role === 'crew' ? ['cool'] : p.girl || p.role === 'her' ? ['swagger', 'walk', 'walk4'] : K.w ? K.w.filter((k) => !she || !['swagger', 'heavy', 'cool'].includes(k) || K.w.length < 2) : p.mood && MOOD[p.mood] && !(she && p.mood === 'tough') ? MOOD[p.mood] : old ? ['old', 'heavy', 'stroll', 'walk2'] : she ? WOMEN : MEN;
  const w = of(W.length ? W : WOMEN, u); return { who: p, w, i: p.isPlayer ? ['idle', 'idle3'] : K.i || REST[p.mood] || STAND[she ? 1 : 0], r: p.isPlayer ? RUNS[0] : RUNS[Math.floor(roll(n, 2) * 3)], one: p.role === 'gang' && roll(n, 3) < 0.3, u: roll(n, 4), n };
}
/** how fast somebody likes to walk: the speed their own walk was recorded at */
export const easyOn = (p) => { const S = (p.actor.style = styleOf(p)); return p.actor.P.moves.takes[p.actor.P.moves.own(S.w, p.actor.she)].v * p.actor.root.scale.y * (0.98 + S.u * 0.2); };

const LONG = { smg: 1, shotgun: 1 };
export const aimOf = (p, S) => (p.w === 'launcher' ? 'aimtube' : LONG[p.w] ? 'aimlong' : S.one ? 'aimone' : 'aim');
const easeOf = (p) => (p.w === 'launcher' || LONG[p.w] ? 'easelong' : 'ease');
/** what they do with their whole body while they stand there doing something */
const DO = { talk: ['talk', 'talk2', 'talk3', 'talk4', 'talk5'], argue: ['argue', 'argue2'], dance: ['dance', 'dance2', 'dance3', 'dance4'], sway: ['dance4'], flex: ['flex'], laugh: ['laugh', 'laugh2'], text: ['text'], phone: ['phone'], drink: ['drink'], cheer: ['cheer'], clap: ['clap'], film: ['film'], listen: ['listen'], think: ['think'], nohow: ['nohow'], work: ['work'], cower: ['cower'], sit: ['sit', 'sit2'] };

/** one step of whatever the legs do. o: { armed, aim, run } */
export function carry(p, dt, o = {}) {
  const a = p.actor, m = a.move, S = a.style?.who === p ? a.style : (a.style = styleOf(p)), k = a.root.scale.y * a.rig.scale.y, M = a.P.moves, T = M.takes, gun = o.armed, v = o.v ?? hypot(p.vx, p.vz), halt = !!o.halt && (S.halt || (S.on && v < 5)), go = !halt && v > (o.hit ? 0.95 : S.on ? 0.3 : 0.45); if (halt && !S.halt && S.run) { m.kv += 3.4; m.ux -= 2.2; } S.halt = halt && v > 0.3; S.on = go;
  // where the legs are headed, seen from the chest
  let d = go ? wrap(atan2(p.vx, p.vz) - p.h) : 0; if (o.v !== undefined && hypot(p.vx, p.vz) < 0.2) d = 0; S.back = go && abs(d) > (S.back ? 1.4 : 1.8); if (S.back) d = wrap(d - PI); let yaw = go ? clamp(d, -1.2, 1.2) : 0;
  // standing still the feet stay where they are while the chest turns, and step round when it gets uncomfortable
  if (!go) { S.f ??= p.h; const q = wrap(S.f - p.h); S.q = abs(q) > 0.2 ? (S.q || 0) + dt : 0; if (abs(q) > 0.75 || S.q > 0.7) S.turn = 0.34; if (S.turn > 0) { S.turn -= dt; S.f = p.h + wrap(S.f - p.h) * Math.exp(-dt * 9); } yaw = clamp(wrap(S.f - p.h), -1.1, 1.1); m.yaw = yaw; } else { S.f = p.h + m.yaw; S.turn = 0; m.yaw = damp(m.yaw, yaw, 11, dt); }
  // leaning into turns, and into starting and stopping
  const c = cos(p.h), s = sin(p.h), ax = (p.vx - (S.vx ?? p.vx)) / max(dt, 0.008), az = (p.vz - (S.vz ?? p.vz)) / max(dt, 0.008); S.vx = p.vx; S.vz = p.vz; const side = ax * c - az * s, fwd = ax * s + az * c; m.lz = damp(m.lz, clamp(-side * 0.011, -0.17, 0.17), 7, dt); m.lx = damp(m.lx, clamp(fwd * 0.008, -0.13, 0.15) + (v > 4 && !o.aim ? 0.05 : 0), 7, dt);
  let take, rate = 1; if (go) { const e = v / k, r = S.run ? 0.25 : 0; const w = T[M.own(S.w, a.she)].v; take = e < 2.35 - r ? (e > w * 1.55 ? 'brisk' : S.w) : e < 2.9 - r ? 'jog' : e < 4 - r ? S.r[0] : e < 6.1 - r ? S.r[1] : 'sprint'; S.run = e > 2.35 - r; if (o.low && S.run) take = 'low'; if (o.tuck && v < 1.8) take = gun ? (LONG[p.w] || p.w === 'launcher' ? 'tucklong' : 'tuck') : 'tuckbare'; if (o.limp) take = 'limp'; rate = o.tuck && v < 1.8 ? 1 : min(e / T[M.own(take, a.she)].v, S.run ? 1.62 : 1.9) * (S.back ? -1 : 1); S.s = 0; } else if (o.tuck) { take = gun ? (LONG[p.w] || p.w === 'launcher' ? 'tucklong' : 'tuck') : 'tuckbare'; S.turn = 0; } else if (S.turn > 0) { take = S.w; rate = 0.9; } else if (o.aim) take = o.aim; else {
    const D = o.doing && DO[o.doing]; if (D) { take = of(D, S.u); rate = 0.94 + S.u * 0.12; } else { S.s = (S.s || 0) - dt; if (S.s <= 0 || !S.stand) { S.stand = of(S.i, roll(S.n, (S.k = (S.k || 0) + 1))); S.s = 7 + roll(S.n, S.k + 50) * 9; } take = S.stand; rate = 0.9 + S.u * 0.2; }
  }
  const same = a.cur === take; if (!same) { m.go(take, { fade: o.hit || halt ? 0.26 : S.run || o.aim ? 0.22 : go ? 0.3 : 0.45, speed: rate, at: T[take].loop && !T[take].k && !a.cur ? roll(S.n, 9) * T[M.own(take, a.she)].s : null }); a.cur = take; } else m.speed = rate;
  // arms: on the gun, or left to the walk
  const top = o.tuck ? null : o.aim ? (take === o.aim ? null : o.aim) : gun && (LONG[p.w] || p.w === 'launcher' || !go || !S.run) ? easeOf(p) : null; m.over(top, { fade: 0.2 }); m.hold(gun ? 'grip' : o.fist ? 'fist' : 'open', 'R'); m.hold(gun && (o.aim || LONG[p.w] || p.w === 'launcher') && !(o.aim === 'aimone') ? 'grip' : o.fist ? 'fist' : 'open', 'L');
}

/** blows, waves and the rest: which take a name stands for. Several to choose from where it would get old */
const ACT = { punchL: [['jab', 0.12]], punchR: [['cross', 0.08], ['cross', 0.08], ['hook', 0.1]], kick: [['kick', 0.2], ['kick2', 0.2]], hit: [['flinch', 0.4], ['dodge', 0.3]], throw: [['throw', 0.3]], wave: [['wave', 0], ['hail', 0]] };
let turnN = 0;
export const actOf = (k) => (ACT[k] ? of(ACT[k], roll(++turnN, 3)) : [k, null]);
