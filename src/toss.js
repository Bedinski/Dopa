// Throwables: press and hold a spot, let go, and it lands there. A grenade goes off after a beat, a molotov leaves a burning
// puddle. Your own never hurt you or the dog.
import { clamp, dist, d2, rnd } from './util.js';
import { under } from './assist.js';
import { pickupMesh } from './fx.js';
import { groundY } from './city.js';
import { REACH as WIDE } from './drugs.js';
import { ware } from './goods.js';

export const TOSS = {
  nade: { name: 'Grenades', one: 'Grenade', R: 5.6, dmg: 150, max: 9, price: 180, sub: 'Three. Press and hold a spot, then let go' },
  fire: { name: 'Molotovs', one: 'Molotov', R: 3.2, dmg: 12, max: 9, price: 120, sub: 'Three. They keep burning for a while' },
};
const REACH = 22, YELL = ['Grenade!', 'Oh, fuck!', 'Move! Move!', 'Get down!'];

export class Toss {
  constructor(G) { this.G = G; this.air = []; this.fires = []; this.show = null; }
  get have() { return (this.G.save.toss ||= { nade: 0, fire: 0 }); }
  /** the kind you picked up last, or whatever is left */
  get kind() { const H = this.have; return (ware(H.k) ? this.G.trade.bag : H)[H.k] > 0 ? H.k : H.nade > 0 ? 'nade' : H.fire > 0 ? 'fire' : null; }
  get left() { const k = this.kind; return k ? (ware(k) ? this.G.trade.bag : this.have)[k] : 0; }
  get label() { const k = this.kind, n = this.left; return !k ? '' : ware(k) ? `${ware(k).name} ${n}` : n; }
  give(k, n = 1) { const H = this.have; H[k] = Math.min(TOSS[k].max, (H[k] || 0) + n); H.k = k; }
  clear() { for (const o of this.air) o.m.removeFromParent(); this.air.length = this.fires.length = 0; this.show = null; }

  /** where a finger at x, y would send it: onto somebody if they are under it, never through a building */
  spot(x, y) {
    const s = this.G.sim, F = s.focus(), { o } = under(this.G, x, y), tx = o.x + (o.vx || 0) * 0.4, tz = o.z + (o.vz || 0) * 0.4, d = dist(F.x, F.z, tx, tz) || 1e-3, dx = (tx - F.x) / d, dz = (tz - F.z) / d;
    const k = Math.max(0.5, Math.min(d, REACH, s.ray(F.x, F.z, dx, dz, Math.min(d, REACH)) - 0.3)); return { x: F.x + dx * k, z: F.z + dz * k };
  }
  /** once a frame, before the street moves */
  aim(I) {
    const G = this.G, s = G.sim, P = s.player, k = this.kind; G.input.lob = k && !G.heist.H?.dial && (!s.room || (G.heist.on && k !== 'fire')) && !P.dead && !P.fly && !s.locked ? (P.car ? 1 : 2) : 0; const was = this.show; this.show = null; if (!G.input.lob) return;
    // one thumb resting on the glass is only a thumb, unless it is resting on somebody who wants you dead
    if (I.press) { const U = under(G, I.press.x, I.press.y); if (U.kind === 'foe' || U.o.tame) G.input.grip(); } const F = s.focus(), self = (T) => dist(T.x, T.z, F.x, F.z) < 1.8;
    if (I.lob) { const T = this.spot(I.lob.x, I.lob.y); this.show = { ...T, k: I.lob.k, R: ware(k) ? WIDE : TOSS[k].R, no: self(T) }; if (I.lob.k >= 1 && !(was?.k >= 1)) { this.slow = 2.4; G.buzz(14); G.audio.click(); } if (I.lob.k >= 1 && (this.slow -= G.dt || 0.016) > 0 && G.foe) { s.slowS = 0.4; s.slowT = 0.05; } }
    if (I.toss) { const T = this.spot(I.toss.x, I.toss.y); if (!self(T)) this.send(k, T); }
  }
  send(k, T) {
    const G = this.G, s = G.sim, P = s.player, F = s.focus(), d = dist(F.x, F.z, T.x, T.z), m = pickupMesh(ware(k) ? 'd_' + ware(k).g : k); m.scale.setScalar(1.1); s.scene.add(m); (ware(k) ? G.trade.bag : this.have)[k]--; G.audio.swish();
    if (!P.car) { P.h = Math.atan2(T.x - P.x, T.z - P.z); P.swing = 0.3; P.actor.play('punchR', { once: true, force: true, speed: 2.2, fade: 0.05 }); }
    this.air.push({ k, m, x0: F.x, z0: F.z, y0: (F.y || 0) + (P.car ? 1.4 : 1.9), x: T.x, z: T.z, y: groundY(T.x, T.z) + 0.12, t: 0, T: 0.3 + d * 0.026, up: 1.1 + d * 0.11 });
  }
  /** everybody with a brain runs the other way, about half the time */
  scatter(x, z, R) {
    const s = this.G.sim; let said = 0; for (const p of s.peds) { if (p.dead || p.role === 'crew' || p.role === 'npc' || d2(p.x, p.z, x, z) > R * R) continue; if (p.role === 'ped') { if (p.state !== 'flee') { p.state = 'flee'; p.t = 6; p.fx = x; p.fz = z; p.pin = false; p.doing = null; p.deal = null; } } else if (!p.boss && rnd() < 0.5) { p.duck = s.t + 0.9; p.fx = x; p.fz = z; if (!said++) this.G.ui.say(p, rnd.pick(YELL), 1.2); } }
  }
  step(dt) {
    const G = this.G, s = G.sim, P = s.player, fx = s.fx;
    for (let i = this.air.length - 1; i >= 0; i--) {
      const o = this.air[i]; o.t += dt; const q = o.t / o.T; if (q < 1) { o.m.position.set(o.x0 + (o.x - o.x0) * q, o.y0 + (o.y - o.y0) * q + 4 * o.up * q * (1 - q), o.z0 + (o.z - o.z0) * q); o.m.rotation.set(o.t * 9, 0, o.t * 6); if (o.k === 'fire') fx.fire.add({ x: o.m.position.x, y: o.m.position.y + 0.2, z: o.m.position.z, life: 0.16, s0: 0.5, s1: 0.2, r: 5, gr: 2, b: 0.4 }); continue; }
      if (ware(o.k)) { this.air.splice(i, 1); o.m.removeFromParent(); G.drugs.burst(o.k, o.x, o.z); continue; }
      if (o.k === 'fire') { this.air.splice(i, 1); o.m.removeFromParent(); this.burn(o.x, o.z); continue; }
      if (!o.down) { o.down = true; o.m.position.set(o.x, o.y, o.z); G.audio.clank(o.x, o.z, 0.4); s.bombs.push({ x: o.x, z: o.z, t: 0.6, R: TOSS.nade.R, d: TOSS.nade.dmg, by: P }); this.scatter(o.x, o.z, TOSS.nade.R + 1.5); } if (o.t > o.T + 0.6) { this.air.splice(i, 1); o.m.removeFromParent(); }
    }
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i]; f.t -= dt; if (f.t <= 0) { this.fires.splice(i, 1); continue; } const R = f.R * clamp(f.t, 0.3, 1);
      for (let n = dt * 62; n > 0; n--) if (n >= 1 || rnd() < n) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * R; fx.fire.add({ x: f.x + Math.sin(a) * r, y: f.y + 0.25, z: f.z + Math.cos(a) * r, vy: rnd.range(1.6, 3.4), life: rnd.range(0.35, 0.7), s0: 1, s1: 0.2, r: rnd.range(3.4, 5), gr: rnd.range(1, 1.8), b: 0.22 }); }
      if (rnd() < dt * 5) fx.smoke.add({ x: f.x, y: f.y + 1.4, z: f.z, vx: 0.5, vy: 2.6, life: 1.8, s0: 0.8, s1: 3, a: 0.4, r: 0.08, gr: 0.08, b: 0.08 });
      if ((f.n -= dt) > 0) continue; f.n = 0.25; for (const p of s.peds) if (!p.dead && p.role !== 'crew' && p.role !== 'npc' && d2(p.x, p.z, f.x, f.z) < (R + 0.3) * (R + 0.3)) p.burn = s.t + 2.2;
      for (const c of s.cars) if (!c.dead && c !== P.car && s.carDist(c, f.x, f.z) < R) s.hurtCar(c, 9 * (1 + (s.buff?.boom || 0)), P);
    }
    // once lit, people carry it with them
    for (const p of s.peds) if (p.burn > s.t && !p.dead && !p.gone) {
      const h = p.actor.root.position.y; if (rnd() < dt * 24) fx.fire.add({ x: p.x + rnd.range(-0.3, 0.3), y: h + rnd.range(0.5, 1.9), z: p.z + rnd.range(-0.3, 0.3), vy: 2, life: 0.4, s0: 0.8, s1: 0.2, r: 4.4, gr: 1.5, b: 0.25 });
      if ((p.burnN = (p.burnN || 0) - dt) <= 0) { p.burnN = 0.25; if (rnd() < 0.2) G.audio.scream(p.x, p.z); if (p.role !== 'ped' && !p.boss) { p.duck = s.t + 0.35; p.fx = p.x - Math.sin(p.h + rnd.range(-1, 1)); p.fz = p.z - Math.cos(p.h + rnd.range(-1, 1)); } p.last = { t: s.t, kind: 'fire', dx: Math.sin(p.h), dz: Math.cos(p.h) }; s.hurtPed(p, TOSS.fire.dmg * (1 + (s.buff?.boom || 0)), P); }
    }
  }
  /** a small fire that does not last */
  ember(x, z) { this.fires.push({ x, z, y: groundY(x, z), R: 1.5, t: 2.6, n: 0 }); if (this.fires.length > 5) this.fires.shift(); this.G.audio.whoosh(); }
  burn(x, z) { const G = this.G, s = G.sim, y = groundY(x, z); G.audio.glass(x, z); G.audio.whoosh(); s.fx.scorch(x, z, y, 6.5); G.gfx.flash(x, y + 1.4, z, 0xff8030, 260, 0.5); this.fires.push({ x, z, y, R: TOSS.fire.R * (1 + (s.buff?.boom || 0) * 0.4), t: 6, n: 0 }); if (this.fires.length > 5) this.fires.shift(); this.scatter(x, z, 6); s.panic(x, z, 22); }
}
