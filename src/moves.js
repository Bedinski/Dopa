// How people move: takes from a motion capture library (tools/build-moves.py), played on everybody's bones.
// One take runs at a time, a second one may hold the arms and the back (a gun, a phone, a drink) while the legs go on underneath.
// Changing over is not a fade between two takes: the new one starts at once and what the body was off by melts away, which is cheaper and has no floaty in-between.
import { clamp } from './util.js';

const ARMS = [2, 14], N = 21; // bones the second take may hold: from the small of the back up to both hands
const K = 0.70711 / 16383;

export class Moves {
  constructor(buf) {
    const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); this.bones = H.bones; this.hands = H.hands; this.raw = new Int16Array(buf, 4 + n); this.takes = H.clips; for (const k in this.takes) { const c = this.takes[k]; c.name = k; c.fps = (c.n - 1) / c.s; c.q = null; }
  }
  has(k) { return k in this.takes; }
  /** a take, unpacked the first time somebody needs it */
  get(k) {
    const c = this.takes[k]; if (!c) throw new Error('no such move: ' + k); if (c.q) return c; const W = 3 + N * 3, R = this.raw, q = c.q = new Float32Array(c.n * N * 4), p = c.p = new Float32Array(c.n * 3);
    for (let f = 0, o = c.o, a = 0; f < c.n; f++, o += W) { for (let i = 0; i < 3; i++) p[f * 3 + i] = R[o + i] / 800000; for (let b = 0; b < N; b++, a += 4) { const x = R[o + 3 + b * 3], y = R[o + 4 + b * 3], z = R[o + 5 + b * 3], m = (x & 1) | ((y & 1) << 1), A = (x >> 1) * K, B = (y >> 1) * K, C = (z >> 1) * K, w = Math.sqrt(Math.max(0, 1 - A * A - B * B - C * C)); let j = 0; for (let i = 0; i < 4; i++) q[a + i] = i === m ? w : j === 0 ? (j++, A) : j === 1 ? (j++, B) : C; } }
    return c;
  }
}

const S = new Float32Array(N * 4), T = new Float32Array(N * 4), P = new Float32Array(3), V = new Float32Array(4), U = new Float32Array(4);
/** a take at one moment, bones a to b */
function sample(c, t, out, a, b, pos) {
  let x = clamp(t, 0, c.s) * c.fps, i = Math.min(x | 0, c.n - 2); if (i < 0) i = 0; x -= i; const q = c.q, y = 1 - x, o = i * N * 4, n = o + N * 4;
  for (let k = a * 4, e = (b + 1) * 4; k < e; k += 4) { const s = q[o + k] * q[n + k] + q[o + k + 1] * q[n + k + 1] + q[o + k + 2] * q[n + k + 2] + q[o + k + 3] * q[n + k + 3] < 0 ? -x : x, X = q[o + k] * y + q[n + k] * s, Y = q[o + k + 1] * y + q[n + k + 1] * s, Z = q[o + k + 2] * y + q[n + k + 2] * s, W = q[o + k + 3] * y + q[n + k + 3] * s, l = 1 / Math.sqrt(X * X + Y * Y + Z * Z + W * W); out[k] = X * l; out[k + 1] = Y * l; out[k + 2] = Z * l; out[k + 3] = W * l; }
  if (pos) for (let k = 0; k < 3; k++) P[k] = c.p[i * 3 + k] * y + c.p[i * 3 + 3 + k] * x;
}
/** r = a * b, numbers from the arrays at the given places */
function mul(r, o, a, i, b, j) { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; r[o] = ax * bw + aw * bx + ay * bz - az * by; r[o + 1] = ay * bw + aw * by + az * bx - ax * bz; r[o + 2] = az * bw + aw * bz + ax * by - ay * bx; r[o + 3] = aw * bw - ax * bx - ay * by - az * bz; }
const flip = (q) => { q[0] = -q[0]; q[1] = -q[1]; q[2] = -q[2]; return q; };
/** v turned by the unit turn in q at i, added to r */
function spin(r, q, i, x, y, z) { const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); r[0] += x + w * tx + b * tz - c * ty; r[1] += y + w * ty + c * tx - a * tz; r[2] += z + w * tz + a * ty - b * tx; }

const W = new Float32Array(16), BASE = [0, 76, 80]; // turns of the back so far; the bones that hang from the root: body, feet
/** a small turn around x, y, z at once */
function small(r, x, y, z) { x /= 2; y /= 2; z /= 2; const l = 1 / Math.sqrt(1 + x * x + y * y + z * z); r[0] = x * l; r[1] = y * l; r[2] = z * l; r[3] = l; }
/** turn the bone at i by x, y, z as the body sees it. w: where the turn of its parent is kept */
function inject(i, w, x, y, z) { small(U, x, y, z); V[0] = W[w]; V[1] = W[w + 1]; V[2] = W[w + 2]; V[3] = W[w + 3]; mul(U, 0, U, 0, V, 0); flip(V); mul(U, 0, V, 0, U, 0); V[0] = S[i]; V[1] = S[i + 1]; V[2] = S[i + 2]; V[3] = S[i + 3]; mul(S, i, U, 0, V, 0); }

export class Mover {
  constructor(actor, M) {
    this.a = actor; this.M = M; const B = actor.bones, R = (this.R = M.rest ||= restOf(actor)); this.b = M.bones.map((n) => B[n]); this.q = new Float32Array(N * 4); this.oq = new Float32Array(N * 4); this.p = new Float32Array(3); this.op = new Float32Array(3); this.off = 0; this.len = 1; this.main = null; this.top = null; this.t = this.tt = 0; this.speed = this.tspeed = 1; this.done = false; this.fresh = true; this.hand = [null, null]; this.src = null; this.yaw = this.lx = this.lz = this.sx = this.sz = this.ux = this.uz = this.rec = 0;
    const o = B.Root; o.position.fromArray(R.root); o.quaternion.fromArray(R.rq); this.hold('open');
  }
  /** how the fingers are: open, fist, grip. side: L, R or both */
  hold(k, side = 'LR') { for (const s of side) { const i = s === 'L' ? 0 : 1; if (this.hand[i] === k) continue; this.hand[i] = k; const H = this.M.hands[k]; for (const n of this.R.fingers[i]) { const b = this.a.bones[n]; b.quaternion.fromArray(H[n]); b.matrixAutoUpdate = false; b.updateMatrix(); } } }
  /** what the body is off by from now on, so that the next pose starts where this one was */
  melt(len) { this.compose(); if (this.fresh) { this.off = 0; return; } const q = this.q, o = this.oq; for (let k = 0; k < N * 4; k += 4) { V[0] = -S[k]; V[1] = -S[k + 1]; V[2] = -S[k + 2]; V[3] = S[k + 3]; mul(o, k, q, k, V, 0); if (o[k + 3] < 0) { o[k] = -o[k]; o[k + 1] = -o[k + 1]; o[k + 2] = -o[k + 2]; o[k + 3] = -o[k + 3]; } } for (let i = 0; i < 3; i++) this.op[i] = this.p[i] - P[i]; this.off = this.len = Math.max(0.001, len); }
  /** start a take. Steps go on from the same foot when one way of walking follows another */
  go(k, { fade = 0.24, speed = 1, at = null } = {}) { const c = this.M.get(k), o = this.main; this.t = at ?? (c.k && o?.k ? (((this.t / o.s) * o.k) % 1) * c.s / c.k : 0); this.src = null; this.main = c; this.speed = speed; this.done = false; this.melt(fade); }
  /** somebody else decides how the body lies from now on (see fall.js): an object with sample(turns, place) */
  give(src, fade = 0.2) { this.src = src; this.main = this.top = null; this.melt(fade); }
  /** arms and back do something of their own. null lets them go again */
  over(k, { fade = 0.2, speed = 1, at = 0 } = {}) { const c = k ? this.M.get(k) : null; if (this.top === c) { this.tspeed = speed; return; } this.top = c; this.tt = at; this.tspeed = speed; if (this.main) this.melt(fade); }
  stop() { this.main = this.top = this.src = null; this.off = 0; this.fresh = true; this.yaw = this.lx = this.lz = this.sx = this.sz = this.ux = this.uz = this.rec = 0; }
  /** a push against the upper body, seen from the body itself (x: their left, z: ahead). It gives and swings back */
  jolt(x, z, k = 4) { this.ux += z * k; this.uz -= x * k; }
  /** what the bones really look like right now, whoever put them there */
  read() { const q = this.q; for (let i = 0; i < N; i++) { const b = this.b[i].quaternion, k = i * 4; q[k] = b._x; q[k + 1] = b._y; q[k + 2] = b._z; q[k + 3] = b._w; } this.b[0].position.toArray(this.p); this.fresh = false; }
  /** the frame the body stands in turns by a and moves by o: the body itself stays where it is */
  rebase(a, o) { V[0] = a.x; V[1] = a.y; V[2] = a.z; V[3] = a.w; const q = this.q, p = this.p; for (const i of [0, 76, 80]) { mul(U, 0, V, 0, q, i); q[i] = U[0]; q[i + 1] = U[1]; q[i + 2] = U[2]; q[i + 3] = U[3]; } P[0] = P[1] = P[2] = 0; spin(P, V, 0, p[0], p[1], p[2]); p[0] = P[0] + o.x / 100; p[1] = P[1] + o.y / 100; p[2] = P[2] + o.z / 100; }
  /** legs that walk another way than the chest looks, leaning into it, giving way to a hit, kicking back with the gun */
  bend() {
    const y = this.yaw, hx = this.sx, hz = this.sz, r = this.rec, lx = this.lx, lz = this.lz; if (!y && !r && !lx && !lz && Math.abs(hx) + Math.abs(hz) < 1e-3) return; mul(W, 0, S, 0, S, 4); mul(W, 4, W, 0, S, 8); mul(W, 8, W, 4, S, 12); if (r > 1e-3) { mul(W, 12, W, 8, S, 16); inject(28, 12, -r, 0, 0); inject(44, 12, -r, 0, 0); }
    inject(16, 8, hx * 0.35 - r * 0.25, -y * 0.25, hz * 0.35); inject(12, 4, hx * 0.35, -y * 0.35, hz * 0.35); inject(8, 0, hx * 0.3, -y * 0.4, hz * 0.3); small(U, lx, 0, lz); V[0] = V[2] = 0; V[1] = Math.sin(y / 2); V[3] = Math.cos(y / 2); mul(U, 0, U, 0, V, 0);
    for (const i of BASE) { V[0] = S[i]; V[1] = S[i + 1]; V[2] = S[i + 2]; V[3] = S[i + 3]; mul(S, i, U, 0, V, 0); } const a = P[0], b = P[1], c = P[2]; P[0] = P[1] = P[2] = 0; spin(P, U, 0, a, b, c);
  }
  compose() {
    if (this.src) { this.src.sample(S, P); return; } this.layer(); this.bend();
  }
  layer() {
    sample(this.main, this.t, S, 0, N - 1, true); const c = this.top; if (!c) return; sample(c, this.tt, T, 0, ARMS[1], false);
    // the back makes up for what the hips do underneath, so a gun stays on its line while the legs walk
    mul(V, 0, S, 0, S, 4); mul(U, 0, T, 0, T, 4); flip(V); mul(T, 0, V, 0, U, 0); mul(S, 8, T, 0, T, 8); for (let k = 12; k < (ARMS[1] + 1) * 4; k++) S[k] = T[k];
  }
  update(dt) {
    if (this.src) { if (this.src.still && this.src.lies === this) return; this.compose(); this.off = Math.max(0, this.off - dt); this.write(); if (this.src.still && !this.off) this.src.lies = this; return; } const c = this.main; if (!c) return; { const e = Math.min(dt, 0.03); this.ux -= (this.sx * 170 + this.ux * 15) * e; this.uz -= (this.sz * 170 + this.uz * 15) * e; this.sx = clamp(this.sx + this.ux * e, -0.7, 0.7); this.sz = clamp(this.sz + this.uz * e, -0.6, 0.6); this.rec *= Math.exp(-dt * 12); if (this.rec < 2e-3) this.rec = 0; }
    this.t += dt * this.speed; if (c.loop) { if (this.t >= c.s || this.t < 0) this.t = ((this.t % c.s) + c.s) % c.s; } else if (this.t >= c.s) { this.t = c.s; this.done = true; }
    const o = this.top; if (o) { this.tt += dt * this.tspeed; if (o.loop) this.tt %= o.s; else if (this.tt > o.s) this.tt = o.s; } this.compose(); this.off = Math.max(0, this.off - dt); this.write();
  }
  write() {
    const q = this.q, p = this.p, B = this.b; if (this.off > 0) { const u = this.off / this.len, k = u * u * (3 - 2 * u), O = this.oq; for (let i = 0; i < N * 4; i += 4) { const x = O[i] * k, y = O[i + 1] * k, z = O[i + 2] * k, w = 1 + (O[i + 3] - 1) * k, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); V[0] = x * l; V[1] = y * l; V[2] = z * l; V[3] = w * l; mul(q, i, V, 0, S, i); } for (let i = 0; i < 3; i++) p[i] = P[i] + this.op[i] * k; } else { q.set(S); p.set(P); }
    this.fresh = false; for (let i = 0; i < N; i++) { const b = B[i].quaternion, k = i * 4; b._x = q[k]; b._y = q[k + 1]; b._z = q[k + 2]; b._w = q[k + 3]; } B[0].position.fromArray(p); this.feet();
  }
  /** feet hang from the root of this skeleton: put them at the end of the legs */
  feet() {
    const q = this.q, R = this.R; for (let s = 0; s < 2; s++) { const u = this.b[15 + s * 2].position, l = this.b[16 + s * 2].position, a = R.ankle[s], h = R.heel[s]; P[0] = P[1] = P[2] = 0; mul(V, 0, q, 0, q, (15 + s * 2) * 4); mul(U, 0, V, 0, q, (16 + s * 2) * 4); spin(P, U, 0, a[0], a[1], a[2]); spin(P, V, 0, l.x, l.y, l.z); spin(P, q, 0, u.x, u.y, u.z); spin(P, q, (19 + s) * 4, h[0], h[1], h[2]); this.b[19 + s].position.set(P[0] + this.p[0], P[1] + this.p[1], P[2] + this.p[2]); }
  }
}

const ANKLE = [0.121, 0.085, -0.018];
/** numbers every skeleton shares: where the ankle sits on the shin, where the foot bone sits from the ankle, which bones are fingers */
function restOf(actor) {
  const K = actor.mesh.skeleton, at = (n) => K.boneInverses[K.bones.findIndex((b) => b.name === n)], v = actor.root.position.clone(), m = at('Root').clone(), q = actor.root.quaternion.clone(), s = v.clone(), R = { ankle: [], heel: [], fingers: [[], []], bind: {}, at: {} }; for (const b of K.bones) { at(b.name).clone().invert().decompose(v, q, s); R.bind[b.name] = q.toArray(); R.at[b.name] = v.multiplyScalar(100).toArray(); }
  for (const [i, S] of ['L', 'R'].entries()) { const A = [ANKLE[0] * (i ? -1 : 1) / 100, ANKLE[1] / 100, ANKLE[2] / 100]; R.ankle.push(v.fromArray(A).applyMatrix4(at('LowerLeg' + S)).toArray()); R.heel.push(v.fromArray(A).applyMatrix4(at('Foot' + S)).negate().toArray()); for (const b of K.bones) if (/^(Index|Middle|Ring|Pinky|Thumb)/.test(b.name) && b.name.endsWith(S)) R.fingers[i].push(b.name); }
  const o = K.bones.find((b) => b.name === 'Root').parent; m.invert(); m.premultiply(o.matrix.clone().setPosition(0, 0, 0).invert()); m.decompose(v, q, s); R.root = v.toArray(); R.rq = q.toArray(); return R;
}
