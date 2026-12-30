// The way around houses, containers and walls, for everybody on foot outside. Most of the time the straight line is free and that is
// all this looks at. Only when something solid is in between does it flood the streets around the goal, once for everybody going there.
import { d2, dist } from './util.js';
import { inBounds } from './city.js';

const LO = -256, W = 576, R = 40, S = R * 2 + 1, KEEP = 4;
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export class Paths {
  constructor(sim) { this.s = sim; this.map = new Uint8Array(W * W); this.F = []; this.q = new Int32Array(S * S); this.out = [0, 0]; this.floods = 0; }
  /** can somebody stand in this square meter? Looked up once, then remembered */
  free(i, j) { if (i < 0 || j < 0 || i >= W || j >= W) return false; const k = j * W + i; if (!this.map[k]) { const x = LO + i + 0.5, z = LO + j + 0.5; this.map[k] = inBounds(x, z, 0.2) && !this.s.hitStatic(x, z, 0.4) ? 1 : 2; } return this.map[k] === 1; }
  /** nothing solid on the straight line, for somebody as wide as people are */
  open(x0, z0, x1, z1) { const n = Math.ceil(dist(x0, z0, x1, z1) / 0.45); for (let i = 1; i < n; i++) if (this.s.hitStatic(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 0.26)) return false; return true; }
  /** how many steps every spot around the goal is away from it. A goal that moves a little keeps its map for a moment */
  field(x, z) {
    const t = this.s.t, gi = Math.floor(x - LO), gj = Math.floor(z - LO); let f = null; for (const o of this.F) if ((o.i === gi && o.j === gj) || (Math.abs(o.i - gi) < 3 && Math.abs(o.j - gj) < 3 && t >= o.t && t - o.t < 0.4)) f = o; if (f) { f.used = t; return f; }
    if (this.F.length < KEEP) this.F.push(f = { d: new Int16Array(S * S) }); else { f = this.F[0]; for (const o of this.F) if (o.used < f.used) f = o; } f.i = gi; f.j = gj; f.t = f.used = t; this.floods++;
    const { d } = f, q = this.q; d.fill(-1); let n = 0, c = null; for (let r = 0; r < 4 && !c; r++) for (let a = -r; a <= r && !c; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && this.free(gi + a, gj + b)) { c = [a, b]; break; } if (!c) return f; q[n++] = (c[1] + R) * S + c[0] + R; d[q[0]] = 0;
    for (let h = 0; h < n; h++) { const k = q[h], i = k % S, j = (k - i) / S; for (let e = 0; e < 4; e++) { const a = i + NEXT[e][0], b = j + NEXT[e][1]; if (a < 0 || b < 0 || a >= S || b >= S) continue; const m = b * S + a; if (d[m] >= 0 || !this.free(gi - R + a, gj - R + b)) continue; d[m] = d[k] + 1; q[n++] = m; } } return f;
  }
  /** the next spot to walk to on the way to x, z. Always the same array, so read it at once */
  to(p, x, z) {
    const o = this.out, s = this.s, w = p.way ||= { t: -9, x: 0, z: 0, gx: 0, gz: 0, on: false }; if (s.t < w.t && s.t > w.t - 1 && d2(x, z, w.gx, w.gz) < 4 && !(w.on && d2(p.x, p.z, w.x, w.z) < 0.3)) { o[0] = w.on ? w.x : x; o[1] = w.on ? w.z : z; return o; }
    w.t = s.t + 0.25; w.gx = x; w.gz = z; w.on = false; o[0] = x; o[1] = z; if (d2(p.x, p.z, x, z) > (R - 3) ** 2 || this.open(p.x, p.z, x, z)) return o;
    const f = this.field(x, z), at = (i, j) => (i < 0 || j < 0 || i >= S || j >= S ? -1 : f.d[j * S + i]), bi = f.i - R, bj = f.j - R; let i = Math.floor(p.x - LO) - bi, j = Math.floor(p.z - LO) - bj, d = at(i, j) < 0 ? 1e9 : at(i, j);
    for (let n = 0; n < 14; n++) { let ni = i, nj = j, b = d; for (const [u, v] of NEXT) { const q = at(i + u, j + v); if (q < 0 || (u && v && (at(i + u, j) < 0 || at(i, j + v) < 0) && d < 1e9)) continue; const c = q + (u && v ? 0.4 : 0); if (c < b) { b = c; ni = i + u; nj = j + v; } } if (ni === i && nj === j) break; i = ni; j = nj; d = at(i, j); const X = LO + bi + i + 0.5, Z = LO + bj + j + 0.5; if (n && !this.open(p.x, p.z, X, Z)) break; w.on = true; w.x = o[0] = X; w.z = o[1] = Z; } return o;
  }
}
