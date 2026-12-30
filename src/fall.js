// Bodies that fall: a loose frame of fourteen joints held together by rods, thrown by whatever hit it, stopped by the ground and by walls.
// It starts from the pose the body is in, is stiff for a moment (people buckle before they drop), and lies still for free once it has come to rest.
import * as THREE from 'three';
import { clamp } from './util.js';
import { groundY } from './city.js';
import { wayOf, maimed } from './maim.js';

const { sqrt, abs, min, max, atan2, sin, cos, hypot } = Math;
// hips, shoulders, middle of the back, head, elbows, wrists, knees, ankles
const HL = 0, HR = 1, SL = 2, SR = 3, M = 4, H = 5, EL = 6, WL = 7, ER = 8, WR = 9, KL = 10, AL = 11, KR = 12, AR = 13, N = 14;
const AT = ['UpperLegL', 'UpperLegR', 'UpperArmL', 'UpperArmR', 'Torso', 'Head', 'LowerArmL', 'WristL', 'LowerArmR', 'WristR', 'LowerLegL', 'FootL', 'LowerLegR', 'FootR'];
const THICK = [0.105, 0.105, 0.09, 0.09, 0.11, 0.1, 0.05, 0.035, 0.05, 0.035, 0.06, 0.065, 0.06, 0.065], LIGHT = [0.5, 0.5, 0.6, 0.6, 0.5, 0.9, 1.2, 1.4, 1.2, 1.4, 0.9, 1.2, 0.9, 1.2];
// how much the ground holds on to each of them: hips and shoulders stay put, feet and heads slide, or people end up folded over with their behind in the air
const GRIP = [0.4, 0.4, 0.35, 0.35, 0.4, 0.12, 0.2, 0.2, 0.2, 0.2, 0.2, 0.06, 0.2, 0.06];
const RODS = [[HL, HR], [SL, SR], [HL, M], [HR, M], [SL, M], [SR, M], [H, SL], [H, SR], [SL, EL], [EL, WL], [SR, ER], [ER, WR], [HL, KL], [KL, AL], [HR, KR], [KR, AR]];
// never closer than this share of how far apart they are on somebody standing straight (or metres, when it starts with an m)
const APART = [[HL, SL, 0.7], [HR, SR, 0.7], [HL, SR, 0.72], [HR, SL, 0.72], [H, M, 0.82], [HL, AL, 0.42], [HR, AR, 0.42], [SL, WL, 0.4], [SR, WR, 0.4], [KL, KR, 0.15, 1], [AL, AR, 0.13, 1], [KL, M, 0.3, 1], [KR, M, 0.3, 1], [EL, M, 0.24, 1], [ER, M, 0.24, 1], [WL, M, 0.17, 1], [WR, M, 0.17, 1], [H, KL, 0.32, 1], [H, KR, 0.32, 1], [WL, H, 0.15, 1], [WR, H, 0.15, 1]];
// and nobody ends up rolled into a ball: chest off the knees, heels off the behind, a little more every moment they fall
const OPEN = [[SL, KL, 0.86], [SR, KR, 0.8], [HL, AL, 0.82], [HR, AR, 0.62]];
const FAR = [[KL, KR, 0.72], [EL, ER, 1.05]], FIRM = [[HL, AL], [HR, AR], [SL, WL], [SR, WR], [WL, HL], [WR, HR], [KL, SL], [KR, SR], [H, M]];

/* small vectors in one array: a place is where its three numbers start */
const v = new Float64Array(120), F = new Float64Array(9), Q = new Float64Array(4), R1 = new Float64Array(4), R2 = new Float64Array(4);
const sub = (o, A, i, B, j) => { v[o] = A[i] - B[j]; v[o + 1] = A[i + 1] - B[j + 1]; v[o + 2] = A[i + 2] - B[j + 2]; };
const dot = (a, b) => v[a] * v[b] + v[a + 1] * v[b + 1] + v[a + 2] * v[b + 2];
const unit = (a) => { const l = 1 / max(1e-9, sqrt(dot(a, a))); v[a] *= l; v[a + 1] *= l; v[a + 2] *= l; };
const cross = (o, a, b) => { const x = v[a + 1] * v[b + 2] - v[a + 2] * v[b + 1], y = v[a + 2] * v[b] - v[a] * v[b + 2], z = v[a] * v[b + 1] - v[a + 1] * v[b]; v[o] = x; v[o + 1] = y; v[o + 2] = z; };
const add = (o, a, k) => { v[o] += v[a] * k; v[o + 1] += v[a + 1] * k; v[o + 2] += v[a + 2] * k; };
const mix = (o, A, i, j) => { v[o] = (A[i] + A[j]) / 2; v[o + 1] = (A[i + 1] + A[j + 1]) / 2; v[o + 2] = (A[i + 2] + A[j + 2]) / 2; };
function qmul(r, a, b) { const x = a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], y = a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], z = a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], w = a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]; r[0] = x; r[1] = y; r[2] = z; r[3] = w; }
/** the turn that takes x to the axis at a and y to the one at b (both unit, square to each other) */
function turn(r, a, b) {
  cross(117, a, b); const m = F; m[0] = v[a]; m[3] = v[a + 1]; m[6] = v[a + 2]; m[1] = v[b]; m[4] = v[b + 1]; m[7] = v[b + 2]; m[2] = v[117]; m[5] = v[118]; m[8] = v[119]; const t = m[0] + m[4] + m[8]; let s;
  if (t > 0) { s = 0.5 / sqrt(t + 1); r[3] = 0.25 / s; r[0] = (m[7] - m[5]) * s; r[1] = (m[2] - m[6]) * s; r[2] = (m[3] - m[1]) * s; } else if (m[0] > m[4] && m[0] > m[8]) { s = 2 * sqrt(1 + m[0] - m[4] - m[8]); r[3] = (m[7] - m[5]) / s; r[0] = 0.25 * s; r[1] = (m[1] + m[3]) / s; r[2] = (m[2] + m[6]) / s; } else if (m[4] > m[8]) { s = 2 * sqrt(1 + m[4] - m[0] - m[8]); r[3] = (m[2] - m[6]) / s; r[0] = (m[1] + m[3]) / s; r[1] = 0.25 * s; r[2] = (m[5] + m[7]) / s; } else { s = 2 * sqrt(1 + m[8] - m[0] - m[4]); r[3] = (m[3] - m[1]) / s; r[0] = (m[2] + m[6]) / s; r[1] = (m[5] + m[7]) / s; r[2] = 0.25 * s; }
}
function between(r, a, b, k) { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, y = 1 - k; let l = 0; for (let i = 0; i < 4; i++) { r[i] = a[i] * y + b[i] * s; l += r[i] * r[i]; } l = 1 / sqrt(l); for (let i = 0; i < 4; i++) r[i] *= l; }
const conj = (r, a) => { r[0] = -a[0]; r[1] = -a[1]; r[2] = -a[2]; r[3] = a[3]; };
/** v at o turned by q */
function spun(o, q, x, y, z) { const tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); v[o] = x + q[3] * tx + q[1] * tz - q[2] * ty; v[o + 1] = y + q[3] * ty + q[2] * tx - q[0] * tz; v[o + 2] = z + q[3] * tz + q[0] * ty - q[1] * tx; }

const NAMES = ['Body', 'Hips', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Head', 'ShoulderL', 'UpperArmL', 'LowerArmL', 'WristL', 'ShoulderR', 'UpperArmR', 'LowerArmR', 'WristR', 'UpperLegL', 'LowerLegL', 'UpperLegR', 'LowerLegR', 'FootL', 'FootR', 'ToeL', 'ToeR'], UPON = [-1, 0, 1, 2, 3, 4, 5, 4, 7, 8, 9, 4, 11, 12, 13, 0, 15, 0, 17, 16, 18, 19, 20];
const W = NAMES.map(() => new Float64Array(4));

export class Fall {
  /** a: the actor. o: vx, vy, vz of the whole body in metres a second, a hit (hx, hz, at: height it lands at, 0 to 1, pow), firm: how long they hold themselves up, floor(x, z), wall(x, z, r, y) */
  constructor(a, o) {
    this.a = a; this.o = o; this.t = 0; this.rest = 0; this.still = false; this.g = o.g || 11; this.firm = o.firm ?? 0.35; const p = this.p = new Float64Array(N * 3), q = this.q = new Float64Array(N * 3), s = this.s = a.root.scale.y * a.rig.scale.y, B = a.bones, R = a.move.R; a.root.updateWorldMatrix(true, true);
    for (let i = 0; i < N; i++) { const b = B[AT[i]].matrixWorld.elements; p[i * 3] = b[12]; p[i * 3 + 1] = b[13]; p[i * 3 + 2] = b[14]; }
    { const e = B.Head.matrixWorld.elements, l = 0.09 * s / Math.hypot(e[4], e[5], e[6]); for (let j = 0; j < 3; j++) p[H * 3 + j] += e[4 + j] * l; } // the middle of the head, not where it starts
    const at = (i) => (i === H ? [0, R.at.Head[1] + 0.09, R.at.Head[2]] : R.at[AT[i]]), gap = (i, j) => { const x = at(i), y = at(j); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * s; };
    this.rods = RODS.map(([i, j], n) => (n > 7 ? this.far(i, j) : gap(i, j))); this.apart = APART.map(([i, j, k, m]) => (m ? k * s : k * gap(i, j))); this.open = OPEN.map(([i, j, k]) => k * (i < 2 ? gap(i, i < 1 ? KL : KR) + gap(i < 1 ? KL : KR, j) : gap(i, i === SL ? HL : HR) + gap(i === SL ? HL : HR, j))); this.farthest = FAR.map((r) => r[2] * s); this.hold = FIRM.map(([i, j]) => this.far(i, j)); this.r = THICK.map((r) => r * s); this.cut = a.cut;
    const lo = min(p[AL * 3 + 1], p[AR * 3 + 1]), hi = max(p[H * 3 + 1], lo + 0.4), hy = lo + (hi - lo) * (o.at ?? 0.7), pow = o.pow || 0; for (let i = 0; i < N; i++) { const near = max(0, 1 - abs(p[i * 3 + 1] - hy) / (hi - lo) * 1.7), up = (p[i * 3 + 1] - lo) / (hi - lo); q[i * 3] = p[i * 3] - ((o.vx || 0) + (o.hx || 0) * pow * near + (o.sx || 0) * (1 - up)) / 60; q[i * 3 + 1] = p[i * 3 + 1] - (o.vy || 0) / 60; q[i * 3 + 2] = p[i * 3 + 2] - ((o.vz || 0) + (o.hz || 0) * pow * near + (o.sz || 0) * (1 - up)) / 60; }
    this.acc = 0; this.wall = 0; this.low = new Float64Array(N);
  }
  far(i, j) { const p = this.p; i *= 3; j *= 3; return Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2]); }
  /** where the hips are */
  get x() { return (this.p[0] + this.p[3]) / 2; } get y() { return (this.p[1] + this.p[4]) / 2; } get z() { return (this.p[2] + this.p[5]) / 2; }
  /** hit again, or moved by something */
  push(x, y, z, at = 0.5) { this.still = false; this.rest = 0; this.t = min(this.t, 1.5); const q = this.q; for (let i = 0; i < N; i++) { const k = i === H || i === SL || i === SR ? at : i < 5 ? 0.75 : 1 - at * 0.6; q[i * 3] -= x * k / 60; q[i * 3 + 1] -= y * k / 60; q[i * 3 + 2] -= z * k / 60; } }
  /** everything over by dx, dz */
  shift(dx, dz) { const { p, q } = this; for (let i = 0; i < N * 3; i += 3) { p[i] += dx; q[i] += dx; p[i + 2] += dz; q[i + 2] += dz; } }
  step(dt) { if (this.still) return; this.acc = min(this.acc + dt, 0.07); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; this.tick(); } }
  tick() {
    const { p, q, r, o } = this, up = this.t < this.firm ? 0.9 * (1 - this.t / this.firm) : 0, G = this.g / 3600, sat = this.t > 0.3 && (min(p[1] - this.low[0], p[4] - this.low[1]) < 0.2 || p[H * 3 + 1] - this.low[H] < 0.45), drag = this.t > 0.6 ? max(0.82, 0.972 - max(0, this.t - 1.3) * 0.11) : 0.988; this.t += 1 / 60; let fast = 0;
    for (let i = 0; i < N; i++) { const k = i * 3, lift = i < 6 ? up : 0; for (let j = 0; j < 3; j++) { const d = clamp((p[k + j] - q[k + j]) * drag, -0.3, 0.3); q[k + j] = p[k + j]; p[k + j] += j === 1 ? (sat && (i >= KL || i < 2) && d > 0 ? d * 0.5 : d) - G * (sat && (i >= KL || i < 2) ? 1.9 : 1 - lift) : d; } }
    const wide = min(1, max(0, this.t - 0.12) * 1.6), stiff = o.loose ? 0 : max(0, 0.35 - this.t * 0.75), soft = 0.6 / (1 + max(0, this.t - 0.9) * 5), L = this.low; for (let i = 0; i < N; i++) L[i] = o.floor(p[i * 3], p[i * 3 + 2]) + r[i];
    for (let n = 0; n < 6; n++) {
      for (let i = 0; i < RODS.length; i++) this.rod(RODS[i][0], RODS[i][1], this.rods[i], 1); for (let i = 0; i < APART.length; i++) this.rod(APART[i][0], APART[i][1], this.apart[i], soft, 1); if (wide) for (let i = 0; i < OPEN.length; i++) if (!(this.cut?.[i % 2 ? 'legR' : 'legL'])) { if (i > 1 && p[OPEN[i][1] * 3 + 1] > L[OPEN[i][1]] + 0.12) continue; this.rod(OPEN[i][0], OPEN[i][1], this.open[i] * wide, soft * (i < 2 ? 0.3 : 0.12), 2); } for (let i = 0; i < FAR.length; i++) this.rod(FAR[i][0], FAR[i][1], this.farthest[i], soft, -1); if (stiff) for (let i = 0; i < FIRM.length; i++) this.rod(FIRM[i][0], FIRM[i][1], this.hold[i], stiff);
      this.joints(); for (let i = 0; i < N; i++) { const k = i * 3, g = L[i]; if (p[k + 1] < g) { const f = GRIP[i]; p[k + 1] = g; p[k] -= (p[k] - q[k]) * f; p[k + 2] -= (p[k + 2] - q[k + 2]) * f; if (q[k + 1] < g) q[k + 1] += (g - q[k + 1]) * 0.8; } }
    }
    if (o.wall) { this.wall = (this.wall + 1) % 3; for (const i of [[H, KL, WL], [M, KR, WR], [HL, AL, AR]][this.wall]) { const k = i * 3, h = o.wall(p[k], p[k + 2], r[i], p[k + 1] - L[i] + r[i]); if (h) { p[k] += h.nx * h.pen; p[k + 2] += h.nz * h.pen; const d = (p[k] - q[k]) * h.nx + (p[k + 2] - q[k + 2]) * h.nz; if (d < 0) { q[k] += h.nx * d; q[k + 2] += h.nz * d; } } } }
    for (let i = 0; i < 6 * 3; i++) fast = max(fast, abs(p[i] - q[i])); this.rest = fast < (this.t > 1.8 ? 0.007 : 0.0035) ? this.rest + 1 : 0; if (this.rest > 14 || this.t > 2.9) { this.still = true; for (let i = 0; i < N * 3; i++) q[i] = p[i]; }
  }
  /** keep two joints d apart. only: 1 not closer, -1 not farther */
  rod(i, j, d, k, only = 0) { const p = this.p, a = i * 3, b = j * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = sqrt(x * x + y * y + z * z) || 1e-6; if (only && (l - d) * only >= 0) return; const e = (l - d) / l * k, A = LIGHT[i] / (LIGHT[i] + LIGHT[j]), B = 1 - A; p[a] += x * e * A; p[a + 1] += y * e * A; p[a + 2] += z * e * A; p[b] -= x * e * B; p[b + 1] -= y * e * B; p[b + 2] -= z * e * B; if (only) { const q = this.q, m = this.t > 0.9 || only === 2 ? e : e * 0.75; q[a] += x * m * A; q[a + 1] += y * m * A; q[a + 2] += z * m * A; q[b] -= x * m * B; q[b + 1] -= y * m * B; q[b + 2] -= z * m * B; } }
  /** which way hips and chest face: x to their left at 0 and 9, up the back at 3 and 12, ahead at 6 and 15 */
  axes() { const p = this.p; sub(0, p, HL * 3, p, HR * 3); unit(0); mix(18, p, HL * 3, HR * 3); v[3] = p[M * 3] - v[18]; v[4] = p[M * 3 + 1] - v[19]; v[5] = p[M * 3 + 2] - v[20]; add(3, 0, -dot(3, 0)); unit(3); cross(6, 0, 3); sub(9, p, SL * 3, p, SR * 3); unit(9); mix(21, p, SL * 3, SR * 3); v[12] = v[21] - p[M * 3]; v[13] = v[22] - p[M * 3 + 1]; v[14] = v[23] - p[M * 3 + 2]; add(12, 9, -dot(12, 9)); unit(12); cross(15, 9, 12); }
  /** knees bend one way, elbows the other, thighs do not fold backwards */
  joints() {
    const { p, q } = this, late = this.t > 0.9, keep = late ? 1 : 0.8, most = 0.08 / (1 + max(0, this.t - 0.9) * 16), move = (i, d) => { p[i] += d; q[i] += d * keep; }; this.axes(); const over = (i, j, k, f, lim, s) => { const a = i * 3, b = j * 3, c = k * 3, x = p[b] - (p[a] + p[c]) / 2, y = p[b + 1] - (p[a + 1] + p[c + 1]) / 2, z = p[b + 2] - (p[a + 2] + p[c + 2]) / 2, d = (x * v[f] + y * v[f + 1] + z * v[f + 2]) * s; if (d >= lim) return; const e = min(most, (lim - d) * 0.3) * s; for (let n = 0; n < 3; n++) { move(b + n, v[f + n] * e); move(a + n, v[f + n] * e * -0.5); move(c + n, v[f + n] * e * -0.5); } };
    over(HL, KL, AL, 6, 0.01, 1); over(HR, KR, AR, 6, 0.01, 1); over(SL, EL, WL, 15, 0, -1); over(SR, ER, WR, 15, 0, -1);
    for (const [i, j] of [[HL, KL], [HR, KR]]) { const a = i * 3, b = j * 3, d = (p[b] - p[a]) * v[6] + (p[b + 1] - p[a + 1]) * v[7] + (p[b + 2] - p[a + 2]) * v[8], m = -0.12 * this.s; if (d < m) for (let n = 0; n < 3; n++) move(b + n, v[6 + n] * min(most, (m - d) * 0.4)); }
    for (const [i, s] of [[KL, 1], [KR, -1]]) { const b = i * 3, h = (s > 0 ? HL : HR) * 3, d = ((p[b] - p[h]) * v[0] + (p[b + 1] - p[h + 1]) * v[1] + (p[b + 2] - p[h + 2]) * v[2]) * s, m = -0.1 * this.s; if (d < m) for (let n = 0; n < 3; n++) move(b + n, v[n] * s * min(most, (m - d) * 0.4)); }
  }
  /** the frame as turns of the bones. S: every bone against its parent, P: where the hips are, in the body's own lengths */
  sample(S, P) {
    const { a, p, s } = this, R = a.move.R, h = a.root.rotation.y, set = (i, q) => W[i].set(q); this.axes(); turn(R1, 0, 3); turn(R2, 9, 12); set(0, R1); set(1, R1); between(Q, R1, R2, 0.35); set(2, Q); between(Q, R1, R2, 0.75); set(3, Q); set(4, R2); set(7, R2); set(11, R2);
    // the head hangs from the neck, no further round than a neck goes
    v[24] = p[H * 3] - v[21]; v[25] = p[H * 3 + 1] - v[22]; v[26] = p[H * 3 + 2] - v[23]; unit(24); add(24, 12, 0.9); unit(24); { const lo = (this.o.floor(p[H * 3], p[H * 3 + 2]) + this.r[H] - v[22]) / ((R.at.Head[1] + 0.09 - R.at.UpperArmL[1]) * s); if (v[25] < lo && lo < 0.95) { const k = sqrt((1 - lo * lo) / max(1e-6, 1 - v[25] * v[25])); v[24] *= k; v[26] *= k; v[25] = lo; } } v[27] = v[9]; v[28] = v[10]; v[29] = v[11]; add(27, 24, -dot(27, 24)); unit(27); turn(Q, 27, 24); set(5, Q); set(6, Q);
    for (const [i, j, k, u, e] of [[SL, EL, WL, 8, 1], [SR, ER, WR, 12, -1]]) { sub(30, p, j * 3, p, i * 3); unit(30); sub(33, p, k * 3, p, j * 3); unit(33); this.limb(e, 30, 33, 9, 12, 15, e, u, false); }
    for (const [i, j, k, u, n] of [[HL, KL, AL, 15, 19], [HR, KR, AR, 17, 20]]) {
      sub(30, p, j * 3, p, i * 3); unit(30); sub(33, p, k * 3, p, j * 3); unit(33); this.limb(1, 30, 33, 0, 3, 6, 0, u, true);
      // a foot nobody holds: pointed, but not through the ground
      const g = this.o.floor(p[k * 3], p[k * 3 + 2]), y = p[k * 3 + 1] - g; cross(45, 36, 33); v[45] *= -1; v[46] *= -1; v[47] *= -1; if (dot(45, 45) < 0.5) { v[45] = v[6]; v[46] = v[7]; v[47] = v[8]; } let f = clamp(this.t * 2.4, 0, 0.75); for (let c = 0; c < 7; c++) { if (y + (v[46] * cos(f) + v[34] * sin(f)) * 0.17 * s > 0.03 * s) break; f = clamp(f + (v[34] * cos(f) - v[46] * sin(f) > 0 ? 0.17 : -0.17), -0.4, 1.5); } const c = cos(f), z = sin(f); for (let m = 0; m < 3; m++) { v[48 + m] = v[45 + m] * z * -1 + v[33 + m] * c; } v[48] *= -1; v[49] *= -1; v[50] *= -1; unit(48); v[51] = v[36]; v[52] = v[37]; v[53] = v[38]; add(51, 48, -dot(51, 48)); unit(51); turn(Q, 51, 48); set(n, Q); set(n + 2, Q);
    }
    // into the body's own space, then every bone against the one it hangs from
    R1[0] = R1[2] = 0; R1[1] = sin(-h / 2); R1[3] = cos(-h / 2); for (let i = 0; i < 23; i++) { const u = UPON[i]; if (u < 0) qmul(Q, R1, W[i]); else { conj(R2, W[u]); qmul(Q, R2, W[i]); } S[i * 4] = Q[0]; S[i * 4 + 1] = Q[1]; S[i * 4 + 2] = Q[2]; S[i * 4 + 3] = Q[3]; }
    const o = a.root.position, b = R.at.Body, m = (R.at.UpperLegL[1]), n = R.at.UpperLegL[2]; v[54] = (v[18] - o.x) / s; v[55] = (v[19] - o.y) / s; v[56] = (v[20] - o.z) / s; for (let i = 0; i < 3; i++) v[54 + i] += v[3 + i] * (b[1] - m) + v[6 + i] * (b[2] - n); spun(57, R1, v[54], v[55], v[56]); P[0] = v[57]; P[1] = v[58]; P[2] = v[59];
  }
  /** both halves of a limb along the directions at d and e. s: which side for arms; x, y, z: axes of the part it hangs from */
  limb(s, d, e, x, y, z, arm, u, leg) {
    cross(36, d, e); if (leg) { v[39] = v[x]; v[40] = v[x + 1]; v[41] = v[x + 2]; add(39, z, x === 0 && u === 15 ? -0.35 : 0.35); } else { cross(39, d, z); const l = dot(39, 39); if (l < 0.05) { v[39] = -v[x] * s; v[40] = -v[x + 1] * s; v[41] = -v[x + 2] * s; } }
    add(39, d, -dot(39, d)); unit(39); add(36, 39, 0.2); add(36, d, -dot(36, d)); unit(36); v[42] = v[36]; v[43] = v[37]; v[44] = v[38]; void y; void arm;
    for (const [i, w, h] of [[u, d, 36], [u + 1, e, 42]]) { add(h, w, -dot(h, w)); unit(h); if (leg) { v[60] = -v[w]; v[61] = -v[w + 1]; v[62] = -v[w + 2]; turn(Q, h, 60); } else { v[60] = v[w] * s; v[61] = v[w + 1] * s; v[62] = v[w + 2] * s; v[63] = v[h] * -s; v[64] = v[h + 1] * -s; v[65] = v[h + 2] * -s; turn(Q, 60, 63); } W[i].set(Q); if (!leg && i === u + 1) W[i + 1].set(Q); }
    if (leg) { v[36] = v[42]; v[37] = v[43]; v[38] = v[44]; }
  }
  /** lying on the back? and which way the head points */
  get up() { this.axes(); return v[16] > 0; }
  get way() { this.axes(); return atan2(v[21] - v[18], v[23] - v[20]); }
}

/* ---------- people in the game ---------- */
const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _v = new THREE.Vector3(), WAY = {}, SPOT = { hip: 0.52, leg: 0.25, head: 0.95 };
/** give the body another frame to stand in (fn moves the root) without the picture jumping: what is on screen stays, and melts into whatever comes next */
export function reroot(p, fn) {
  const a = p.actor, r = a.root, m = a.move; m.read(); _q.copy(r.quaternion); if (a.rig.rotation.y) _q.multiply(a.rig.quaternion); _v.copy(r.position); fn(); _r.copy(r.quaternion); if (a.rig.rotation.y) _r.multiply(a.rig.quaternion); _r.invert(); _v.sub(r.position).applyQuaternion(_r).divideScalar(r.scale.y * a.rig.scale.y); m.rebase(_r.multiply(_q), _v);
}
const EDGE = { nx: 0, nz: 0, pen: 0 };
/** the four walls of a room, for a body that is thrown at them */
function edge(R, x, z, r) { const a = R.x0 + r - x, b = x - R.x1 + r, c = R.z0 + r - z, d = z - R.z1 + r, m = max(a, b, c, d); if (!(m > 0)) return null; EDGE.pen = m; EDGE.nx = m === a ? 1 : m === b ? -1 : 0; EDGE.nz = EDGE.nx ? 0 : m === c ? 1 : -1; return EDGE; }
/** somebody loses their feet. o: see Fall, plus kind */
export function tumble(s, p, o = {}) {
  const a = p.actor; if (p.fall) { p.fall.push(o.vx || (o.hx || 0) * (o.pow || 0), o.vy || 0, o.vz || (o.hz || 0) * (o.pow || 0), o.at); return; } p.upT = 0; p.duck = false; p.dk = p.fk = p.ak = a.mk = 0;
  if (!a.root.visible || !a.rig.visible || p.car) { p.flat = true; return; } if (hypot(a.root.position.x - p.x, a.root.position.z - p.z) > 1.5) { a.root.position.set(p.x, p.y, p.z); a.root.rotation.set(0, p.h, 0); } a.root.updateWorldMatrix(true, true); const F = new Fall(a, { ...o, floor: groundY, wall: (x, z, r, y) => (p.room && edge(p.room, x, z, r + 0.1)) || s.hitStatic(x, z, r, y) }); reroot(p, () => { a.root.rotation.set(0, p.h, 0); a.rig.rotation.y = 0; a.root.position.set(p.x, p.y, p.z); }); p.lie = 0; p.fall = F; F.at = [p.x, p.z]; a.cur = 'fall'; a.move.give(F, 0.2);
}
/** which way a take starts out lying */
function lies(a, k) { if (WAY[k] !== undefined) return WAY[k]; Q.set(a.P.moves.get(k).q.subarray(0, 4)); spun(57, Q, 0, 1, 0); return (WAY[k] = atan2(v[57], v[59])); }
/** back on their feet, from however they came to lie */
export function rise(p, speed = 1.6) {
  const F = p.fall, a = p.actor, k = (F.up ? ['upback', 'upback2'] : ['upfront', 'upfront2'])[p.isPlayer || p.born % 1 < 0.55 ? 0 : 1], h = F.way - lies(a, k); reroot(p, () => { p.h = h; a.root.rotation.set(0, h, 0); }); p.fall = null; a.move.go(k, { fade: 0.5, speed }); a.cur = k; if (a.style) a.style.f = h; p.upN = p.upT = a.P.moves.takes[k].s / speed; p.stun = max(p.stun || 0, p.isPlayer ? 0 : p.upT);
}
/** one step of a body that is falling, lying there, or getting up again. True while that is all it does */
export function falling(s, p, dt) {
  const a = p.actor, F = p.fall; if (p.upT > 0) { p.upT -= dt; if (!p.isPlayer) p.stun = max(p.stun || 0, 0.01); a.root.position.set(p.x, p.y, p.z); a.move.update(dt * (p.upT <= 0 ? 0.5 : 1)); return true; } if (!F) return false; const ox = p.x - F.at[0], oz = p.z - F.at[1];
  if (p.fly) { F.step(dt); const x = (p.x - F.x) * 0.25, z = (p.z - F.z) * 0.25; if (!F.still) F.shift(x, z); } else { if (abs(ox) + abs(oz) > 1e-4) { F.shift(ox, oz); F.lies = null; } F.step(dt); p.x = F.x; p.z = F.z; } if (p.room) { const R = p.room, x = clamp(p.x, R.x0 + 0.35, R.x1 - 0.35), z = clamp(p.z, R.z0 + 0.35, R.z1 - 0.35); if (x !== p.x || z !== p.z) { F.shift(x - p.x, z - p.z); p.x = x; p.z = z; } } F.at = [p.x, p.z]; if (!F.still || !F.lies) { p.y = groundY(p.x, p.z) * (p.fly ? 0 : 1) + (p.fly ? p.y : 0); a.root.rotation.y = p.h; a.root.position.set(p.x, p.y, p.z); } a.move.update(dt); if (p.dead || p.out || p.fly) return true;
  if (wayOf(p)?.down) { if (F.t > 0.75 && (F.still || F.rest > 2 || F.t > 1.5)) crawl(s, p, F); return true; } if (F.still || (F.t > 1 && F.rest > 3) || F.t > 2.4) rise(p, p.isPlayer ? 2.3 : 1.6); else p.stun = max(p.stun || 0, 0.05); return true;
}
/** from lying in a heap to crawling: the hand-made ways of getting about (maim.js) take over from here */
function crawl(s, p, F) { const a = p.actor, h = F.way; p.lie = 1; reroot(p, () => { for (const q of [h, h + Math.PI]) { p.h = q; a.mk = 0; a.root.rotation.set(0, q, 0); maimed(p, s.t, 0); if (a.root.rotation.x > 0) break; } }); a.mk = 0; p.fall = null; a.move.go('idle', { fade: 0.5 }); a.cur = 'idle'; }
/** where on the body a shot of this kind lands */
export const spot = (L) => SPOT[L?.part] ?? 0.62;
