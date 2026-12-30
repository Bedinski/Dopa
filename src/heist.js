// Robbing a shop. You walk in like anybody else. Quiet: slip into the back while nobody looks, cut the alarm, wipe the cameras,
// find the code, empty the safe, leave by the alley. Loud: hands up, smash the glass, keep them scared, and be gone before the
// police arrive. Or start one way and end the other.
import * as THREE from 'three';
import { clamp, dist, rnd, wrapA, dampA, money } from './util.js';
import { news, speak } from './moment.js';
import { ringMat, ringGeo } from './fx.js';
import { SHOPS } from './shops.js';
import { DOPE } from './drugs.js';
import { HEIST as SAY } from './talk.js';
import { LOOKS, randomLook } from './people.js';
import { PERSON, lookOf } from './who.js';

const HEAT = [0, 11, 27, 49, 79, 116], CELL = 0.4;
export class Heist {
  constructor(G, cones = 3) {
    this.G = G; this.H = null; G.sim.mind = (p, dt, D) => G.heist.mind(p, dt, D); this.maps = {}; const S = G.gfx.scene;
    // what each pair of eyes can see, drawn on the floor
    this.fans = Array.from({ length: cones }, () => { const g = new THREE.BufferGeometry(), n = 15; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 3), 3)); const ix = []; for (let i = 1; i < n; i++) ix.push(0, i, i + 1); g.setIndex(ix); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: (n + 1) * 4 }, (_, i) => (i % 4 < 3 ? 1 : i < 4 ? 0.34 : 0.07)), 4)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffdf9e, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; S.add(m); return m; });
    this.dots = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(ringGeo(0.38), ringMat('halo', 0xffc83a, 0.95)); m.visible = false; m.renderOrder = 5; S.add(m); return m; });
  }
  get on() { return !!this.H; }
  get loud() { return !!this.H?.loud; }
  st(id) { const A = (this.G.save.shops ||= {}); return (A[id] ||= { n: 0, t: 0 }); }
  /** seconds until a shop you robbed opens again */
  shut(id) { return Math.max(0, Math.ceil(this.st(id).t - this.G.save.stats.time)); }
  open(id) { return this.G.save.story >= SHOPS[id].need && !this.G.jobs.cur; }
  scale(n) { return (1 + (this.G.save.lvl - 1) * 0.06) * (1 + Math.min(n, 6) * 0.15); }
  worth(id) { const K = SHOPS[id], c = this.G.rooms[id].shop.cases.length; return Math.round((K.reg + K.safe + (K.ice || K.smokes || 60) * c) * this.scale(this.st(id).n) / 50) * 50; }

  /* ---------- the way in ---------- */
  door(id) {
    const G = this.G, s = G.sim, K = SHOPS[id], w = this.shut(id); if (!this.open(id)) return null; if (w && id === 'pawn' && this.hot) return { label: `Sell jewelry ${money(this.price(0.8))}`, sub: 'Through the letterbox. Gus is still angry', run: () => this.fence(0.8) };
    return { label: `Enter ${K.name}`, sub: w ? `Closed. Opens in ${w > 90 ? `${Math.ceil(w / 60)} minutes` : `${w} seconds`}` : s.stars ? 'Not with cops around' : 'Rob it, or have a look around', no: w > 0 || s.stars > 0, run: () => G.enter(id) };
  }
  begin(id) {
    const G = this.G, s = G.sim, P = s.player, R = s.room, K = SHOPS[id], n = this.st(id).n, L = R.shop, k = this.scale(n); s.live = false; this.H = { id, K, R, L, n, t: 0, loud: false, sus: 0, warned: 0, ctl: 1, bag: 0, ice: 0, pills: {}, hurt: 0, blown: false, code: G.folk.S.code === id, hint: false, note: rnd.int(0, 2), looked: [], safe: false, cut: false, tape: false, alarm: false, cops: null, wave: 0, cases: L.cases.map(() => 0), till: Math.round(K.reg * k * rnd.range(0.9, 1.15)), inside: Math.round(K.safe * k * rnd.range(0.9, 1.15)), people: [], w0: P.w };
    for (const c of L.cases) c.loot.visible = c.glass.visible = true; L.hinge.rotation.y = 0; P.w = 'fists'; G.pin = null; G.hunt = null; s.guide = (p, x, z) => this.guide(p, x, z); this.grid(R);
    const H = this.H, add = (...a) => this.person(...a);
    for (let i = 0; i < K.staff; i++) { const p = add('clerk', L.clerks[i], 0, i ? 'bob' : PERSON[K.who].o, i ? randomLook() : lookOf(K.who), { mood: K.tough ? 'tough' : 'friendly' }); if (p) p.lead = !i; } const guards = K.guards + (n > 1 ? 1 : 0); for (let i = 0; i < guards; i++) { const B = L.beat.length ? L.beat : [[-3.6, 0.4], [-3.6, 4.4], [3.6, 4.4]], j = Math.floor(i * B.length / 2) % B.length, p = add('guard', B[j], 0, 'cop', { ...LOOKS.cop, skin: randomLook().skin, top: 0x4a4e56, top2: 0x3a3e46, hat: 0x26282e }, { mood: 'tough', hp: 55 + n * 8 }); if (p) { p.route = B; p.leg = j; } }
    for (const c of L.cust.slice(0, K.cust)) add('cust', c, rnd() * 6.28, rnd.pick(['tee', 'jacket', 'bob', 'cap', 'elder', 'dress']), randomLook(), { mood: rnd.pick(['nervous', 'friendly', 'rude', 'posh']) });
    G.life.after(0.9, () => { const c = this.lead; if (this.H === H && !H.loud && c) G.ui.say(c, speak(G, SAY.hi[H.id]), 2.6); }); G.tip('heist', "Nobody knows why you're here yet. Yellow on the floor is what they can see.", 7);
  }
  /** somebody who is here when you walk in. shop: clerk, guard or cust */
  person(shop, [x, z], h, outfit, look, o = {}) { const s = this.G.sim, { R, people } = this.H; s.freeActor(); const p = s.addPed({ role: 'ped', shop, room: R, keep: true, x: R.x + x, z: R.z + z, y: 0, h, state: 'idle', t: 1e6, outfit, look, mood: 'friendly', hp: 40, sp: 1.6, ...o }); if (p) { p.home = [p.x, p.z]; p.lim = [R.x0, R.x1, R.z0, R.z1]; p.at = 0; p.w = 'fists'; p.post = h; people.push(p); } return p; }
  get lead() { return this.H?.people.find((p) => p.lead && !p.dead && !p.gone); }

  /* ---------- finding a way around the furniture ---------- */
  grid(R) { if (this.maps[R.id]) return; const s = this.G.sim, w = Math.ceil(R.w / CELL), d = Math.ceil(R.d / CELL), m = new Uint8Array(w * d); for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) m[j * w + i] = s.hitStatic(R.x0 + (i + 0.5) * CELL, R.z0 + (j + 0.5) * CELL, 0.3) ? 1 : 0; this.maps[R.id] = { w, d, m, F: new Map() }; }
  field(R, x, z) {
    const M = this.maps[R.id], { w, d, m } = M, ci = clamp(Math.floor((x - R.x0) / CELL), 0, w - 1), cj = clamp(Math.floor((z - R.z0) / CELL), 0, d - 1); let k = cj * w + ci; if (M.F.has(k)) return M.F.get(k); if (M.F.size > 40) M.F.clear(); const f = new Int16Array(w * d).fill(-1), q = [k]; f[k] = 0; if (m[k]) { let b = 1e9, bk = k; for (let c = 0; c < m.length; c++) if (!m[c]) { const e = ((c % w) - ci) ** 2 + (((c / w) | 0) - cj) ** 2; if (e < b) { b = e; bk = c; } } q[0] = bk; f[bk] = 0; }
    for (let h = 0; h < q.length; h++) { const c = q[h], i = c % w; for (const e of [i > 0 ? c - 1 : -1, i < w - 1 ? c + 1 : -1, c - w, c + w]) if (e >= 0 && e < f.length && !m[e] && f[e] < 0) { f[e] = f[c] + 1; q.push(e); } } M.F.set(k, f); return f;
  }
  clear(x0, z0, x1, z1) { const s = this.G.sim, d = dist(x0, z0, x1, z1), n = Math.ceil(d / 0.3); for (let i = 1; i < n; i++) if (s.hitStatic(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 0.27)) return false; return true; }
  /** the next place to put your feet on the way to x, z */
  guide(p, x, z) {
    const R = this.G.sim.room; if (!R?.shop) return [x, z]; x = clamp(x, R.x0 + 0.3, R.x1 - 0.3); z = clamp(z, R.z0 + 0.3, R.z1 - 0.3); if (this.clear(p.x, p.z, x, z)) return [x, z]; const { w, d } = this.maps[R.id], f = this.field(R, x, z); let i = clamp(Math.floor((p.x - R.x0) / CELL), 0, w - 1), j = clamp(Math.floor((p.z - R.z0) / CELL), 0, d - 1), best = [x, z];
    for (let n = 0; n < 7; n++) { let b = f[j * w + i] < 0 ? 1e9 : f[j * w + i], bi = i, bj = j; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const a = i + u, c = j + v; if (a < 0 || c < 0 || a >= w || c >= d) continue; const q = f[c * w + a]; if (q >= 0 && q + (u && v ? 0.4 : 0) < b && !(u && v && (f[j * w + a] < 0 || f[c * w + i] < 0))) { b = q + (u && v ? 0.4 : 0); bi = a; bj = c; } } if (bi === i && bj === j) break; i = bi; j = bj; const X = R.x0 + (i + 0.5) * CELL, Z = R.z0 + (j + 0.5) * CELL; if (n && !this.clear(p.x, p.z, X, Z)) break; best = [X, Z]; } return best;
  }

  /* ---------- eyes ---------- */
  awake(p) { return !p.dead && !p.gone && !p.out && !p.high && !p.lame && p.role !== 'host'; }
  reach(p) { return p.shop === 'guard' ? 7.5 : 6; }
  /** can this person see that spot */
  sees(p, x, z, R = this.reach(p)) { if (!this.awake(p)) return false; const d = dist(p.x, p.z, x, z); if (d > R) return false; if (d > 0.9 && Math.abs(wrapA(Math.atan2(x - p.x, z - p.z) - p.h)) > (p.shop === 'guard' ? 0.72 : 0.85)) return false; return this.G.sim.los(p.x, p.z, x, z); }
  /** everything in the building that can look at you */
  get eyes() { return this.H.people; }
  get watched() { const P = this.G.sim.player; return this.eyes.some((p) => p.shop !== 'cust' && this.sees(p, P.x, P.z)); }
  /** behind the counter or in the back */
  zone(x, z) { const { L, R } = this.H, a = x - R.x, b = z - R.z; return b < L.line.pz + 0.1 || (a > L.line.cx && b < L.line.cz); }
  /** what you are doing right now that a shopper would not be */
  crime() { const H = this.H, P = this.G.sim.player; if (P.host) return 2.4; if (H.job?.bad) return 1.1; if (H.dial) return 0.9; return this.zone(P.x, P.z) && !(H.grace > 0) ? 0.62 : 0; }
  look(dt) {
    const G = this.G, H = this.H, P = G.sim.player, bad = this.crime(); let k = 0; H.grace = Math.max(0, (H.grace || 0) - dt); for (const p of this.eyes) { p.sus = 0; if (p.shop === 'cust' ? !P.host : false) continue; if (!this.awake(p)) continue; if (bad && this.sees(p, P.x, P.z)) p.sus = bad * clamp(1.5 - dist(p.x, p.z, P.x, P.z) * 0.09, 0.6, 1.4) * (1 + H.n * 0.08); if (p.shop === 'guard') for (const q of H.people) if (q !== p && (q.dead || q.out) && !q.found && this.sees(p, q.x, q.z, 5.5)) { p.sus += 1.6; p.body = q; } k = Math.max(k, p.sus); if (p.sus) { p.spot = 1.2; H.eye = p; } }
    H.sus = clamp(H.sus + (k ? k * dt : -0.16 * dt), 0, 1); if (H.sus < 1) return; H.blown = true; const p = H.eye; if (!H.warned && !P.host && !H.job?.bad && !H.dial && !p?.body) { H.warned = 1; H.sus = 0.3; H.grace = 3.6; G.ui.say(p, speak(this.G, SAY.warn), 2.6); G.buzz([20, 40, 20]); G.audio.tick?.(true); if (p.shop === 'guard') { p.tail = 7; } return; } if (p?.cam) G.pop('Camera', null, 'bad'); else if (p && !H.calm) G.ui.say(p, speak(this.G, SAY.caught), 2.4); this.start('caught');
  }

  /* ---------- everybody in the shop ---------- */
  mind(p, dt, D) {
    const H = this.H, s = this.G.sim, P = s.player; if (!H || p.role !== 'ped') return false; if (p.out) return true; p.spot = Math.max(0, (p.spot || 0) - dt); const face = (x, z, k = 5) => { p.h = dampA(p.h, Math.atan2(x - p.x, z - p.z), k, dt); }, go = (x, z, v) => s.walkTo(p, x, z, v, dt), at = ([a, b]) => [H.R.x + a, H.R.z + b];
    if (H.loud) {
      if (p.run) { p.doing = 'hands'; const [x, z] = at(H.L.out); if (go(x, z, 5.4) || dist(p.x, p.z, x, z) < 0.8) { this.G.audio.door(); p.keep = false; H.people.splice(H.people.indexOf(p), 1); s.removePed(p); this.phoned(42, 'Somebody got out'); } return true; }
      if (p.bold) { const [x, z] = at(H.L.till); p.doing = null; if (go(x, z, 4.6) || dist(p.x, p.z, x, z) < 0.8) { p.bold = false; p.doing = 'hands'; if (!H.cut) this.alarm(); else { this.G.ui.say(p, speak(this.G, SAY.dead), 2.4); H.ctl = Math.min(1, H.ctl + 0.3); } } return true; }
      if (p.state !== 'held') { p.state = 'held'; p.doing = 'hands'; } if (!p.doing) p.doing = 'hands'; face(P.x, P.z, 6); return true;
    }
    if (p.shop === 'guard') {
      if (p.tail > 0) { p.tail -= dt; if (D > 2.2) go(P.x, P.z, 3.4); else face(P.x, P.z, 9); return true; } if (p.spot > 0) { face(P.x, P.z, 7); return true; } if ((p.rest = (p.rest || 0) - dt) > 0) { p.h += Math.sin(s.t * 0.9 + p.born) * dt * 0.7; return true; }
      const [x, z] = at(p.route[p.leg]); if (go(x, z, 1.5 + H.n * 0.06)) { p.leg = (p.leg + 1) % p.route.length; if (rnd() < 0.55) p.rest = rnd.range(1.2, 3); } return true;
    }
    if (p.shop === 'clerk') {
      if (p.bait > 0) { p.bait -= dt; const [x, z] = at(H.L.stock); if (dist(p.x, p.z, x, z) > 0.6) go(x, z, 2.2); else { p.doing = 'work'; p.h = dampA(p.h, Math.PI, 4, dt); } return true; } if (p.spot > 0) { p.doing = null; face(P.x, P.z, 7); return true; } if (dist(p.x, p.z, ...p.home) > 0.5) { p.doing = null; go(...p.home, 1.9); return true; }
      if ((p.turn = (p.turn ?? rnd.range(4, 9)) - dt) <= 0) { p.away = !p.away; p.turn = p.away ? rnd.range(5, 7) : rnd.range(7, 11); } p.doing = p.away ? 'work' : null; const h = p.away ? Math.PI : p.lead ? -0.35 + Math.sin(s.t * 0.4 + p.born) * 0.5 : 0.2; p.h = dampA(p.h, h, 3.5, dt); return true;
    }
    if ((p.rest = (p.rest ?? rnd.range(3, 9)) - dt) <= 0) { p.rest = rnd.range(6, 14); const c = rnd.pick(H.L.cust); p.go = at(c); } if (p.go) { if (go(p.go[0], p.go[1], 1.3)) p.go = null; } else p.doing ??= rnd() < 0.3 ? 'phone' : 'cross'; return true;
  }

  /* ---------- the moment it stops being shopping ---------- */
  start(why) {
    const G = this.G, H = this.H, s = G.sim, P = s.player; if (!H || H.loud) return; H.loud = true; H.quiet = false; H.job = H.dial = null; s.live = true; G.ui.dial(null); const g = ['smg', 'shotgun', 'pistol'].find((k) => P.guns[k] > 0); P.w = g || 'fists'; H.ctl = why === 'me' ? 1 : 0.6; if (why === 'me') G.life.me('heist'); s.seen = true; G.audio.scream(P.x, P.z); G.buzz([40, 30, 40]); s.fx.shake = Math.max(s.fx.shake, 0.3); G.daily('shop0');
    for (const p of H.people.slice()) { if (p.dead || p.out || p.high || p.role !== 'ped') continue; p.doing = 'hands'; p.state = 'held'; p.deal = null; p.go = null; p.tail = p.bait = p.spot = 0; const d = dist(p.x, p.z, P.x, P.z); if (p.shop === 'guard') { if (!(why === 'me' && d < 3.6 && rnd() < 0.85)) this.fight(p, d < 3 ? 1.1 : 0.7); else G.ui.say(p, speak(this.G, SAY.giveup), 2.2); } else if (p.shop === 'clerk') { if (H.K.tough && p.lead && (why !== 'me' || d > 3.4) && rnd() < 0.75) this.fight(p, 1.3, 'shotgun'); else if (why !== 'me' || (d > 4.5 && rnd() < 0.45)) p.bold = true; else if (rnd() < 0.7) G.life.after(0.5, () => p.dead || G.ui.say(p, speak(this.G, SAY.yes), 2)); } else if (rnd() < (H.panic ?? 0.16)) p.run = true; }
    if (why === 'shot') this.phoned(46); G.tip('loud', 'Keep them scared or somebody gets brave. Smash, grab, and mind the clock.', 6);
  }
  /** somebody who is not going to put their hands up */
  fight(p, cd = 0.8, w) { const G = this.G; p.role = 'gang'; p.grp = 'shop'; p.alert = true; p.mark = true; p.state = 'idle'; p.deal = null; p.doing = null; p.w = w || (this.H.n > 2 ? 'smg' : 'pistol'); p.cd = cd; p.bold = p.run = false; p.hp = Math.max(p.hp, (w ? 60 : 50) + G.save.lvl * 3); p.hp0 = Math.max(p.hp0 || 0, p.hp); G.ui.say(p, speak(this.G, SAY.fight), 1.8); }
  alarm() { const G = this.G, H = this.H; if (H.alarm || H.cut) return; H.alarm = true; G.audio.star(3); G.pop('Alarm', null, 'bad'); this.phoned(38); }
  /** the police know. How long until they are at the door */
  phoned(secs, why) { const H = this.H, G = this.G; const t = secs + (G.sim.crew.length ? 18 : 0) + (G.love.her ? 12 : 0) + Math.max(0, 8 - H.n * 3); if (H.cops === null) { H.cops = t; if (why) G.pop(why, null, 'bad'); } else if (!H.raid) H.cops = Math.min(H.cops, t); }
  /** they come through the front, two at a time */
  flood() { const H = this.H; if (H) { H.cops = 0; H.waveT = 0; H.raid = true; } }
  wave(dt) {
    const G = this.G, H = this.H, s = G.sim, P = s.player, R = H.R; if (s.siege || s.truce > s.t) return; if (!H.raid) { H.raid = true; H.waveT = 0; G.audio.star(3); const n = clamp(2 + (H.n > 2 ? 1 : 0), 2, s.maxStar); if (s.stars < n) { s.cheat.nocops || s.setHeat(HEAT[n]); s.stars = Math.max(s.stars, n); } s.seen = true; } if (s.cheat.nocops) return; if ((H.waveT -= dt) > 0) return; const L = s.peds.filter((p) => p.role === 'cop' && p.room === R && !p.dead); if (L.length >= 4 || H.wave >= 5 + H.n) { H.waveT = 1; return; } H.waveT = 8; H.wave++; if (H.wave % 3 === 0 && s.stars < Math.min(4, s.maxStar)) s.stars++; const [ox, oz] = [R.x, R.z1 - 0.8]; for (const q of H.wave > 2 ? [-0.9, 0, 0.9] : [-0.5, 0.5]) { s.freeActor(); const sw = s.stars > 3, p = s.addPed({ x: ox + q, z: oz, y: 0, room: R, role: 'cop', keep: true, outfit: sw ? 'swat' : 'cop', look: sw ? 'swat' : { ...LOOKS.cop, skin: randomLook().skin }, w: sw ? 'smg' : 'pistol', hp: (sw ? 90 : 62) + G.save.lvl * 3, h: Math.PI }); if (p) { p.cd = 0.45 + rnd() * 0.7; p.hard = 1.2; H.force = (H.force || 0) + 1; } } G.audio.door(); if (P.host && !s.siege) G.hostage.start(true);
  }
  /** a deal is a deal: they back out through the door */
  standDown() { const H = this.H, s = this.G.sim; if (!H) return; H.cops = null; H.raid = false; H.wave = 0; for (const p of s.peds.slice()) if (p.role === 'cop' && p.room === H.R) s.removePed(p); }

  /* ---------- scared people ---------- */
  /** anything frightening tops the bar up again */
  scared(p, k) { const H = this.H; if (!H) return; if (!H.loud) return this.start('me'); H.ctl = Math.min(1, H.ctl + k); for (const q of H.people) if (k >= 0.9) { q.bold = q.run = false; } if (p) p.bold = p.run = false; }
  control(dt) {
    const G = this.G, H = this.H, s = G.sim, P = s.player, L = H.people.filter((p) => this.awake(p) && p.role === 'ped'); H.crowd = L.length; if (!L.length || H.raid) return; const near = L.some((p) => dist(p.x, p.z, P.x, P.z) < 5.5 && s.los(P.x, P.z, p.x, p.z)); H.ctl -= dt * (0.024 + 0.006 * Math.min(L.length, 6)) * (near ? 1 : 1.7) * (P.host ? 0.4 : 1) * (P.w === 'fists' ? 1.5 : 1) * (G.mug.dread < 1 ? 0.55 : 1); if (H.ctl > 0) return; H.ctl = 0.55;
    const clerk = L.find((p) => p.shop === 'clerk' && !p.bold), guard = L.find((p) => p.shop === 'guard'), cust = L.filter((p) => p.shop === 'cust' && !p.run); const p = guard || (!H.alarm && clerk) || rnd.pick(cust); if (!p) return; G.ui.say(p, speak(this.G, SAY.brave), 2.2); G.buzz([15, 30, 15]); if (p === guard) this.fight(p, 1); else if (p === clerk) p.bold = true; else p.run = true;
  }
  /** Rob, said to somebody in a shop */
  asked(p, no, k) {
    const G = this.G, H = this.H, L = G.life; if (!H) return false; if (rnd() < no * (k > 1 ? 0.3 : 0.8)) { p.mouthy = true; p.doing = 'cross'; L.say(p, 'refuse', 1); H.ctl = Math.max(0, H.ctl - 0.12); L.after(4, () => { if (!p.dead && p.mouthy) { p.mouthy = false; p.doing = 'hands'; } }); return true; }
    if (this.squeeze(p)) return true; if (p.robbed) { G.ui.say(p, speak(this.G, SAY.empty), 2.2); p.deal = 2; return true; } L.say(p, 'comply', 1); p.robbed = true; p.deal = 2; L.after(0.5, () => p.dead || this.take('cash', rnd.int(20, 60) * this.scale(H.n), p.x, p.z)); return true;
  }
  /** staff know things. Each good fright shakes the next one loose. True when there was something to say */
  squeeze(p) {
    const G = this.G, H = this.H, L = G.life; if (!H || !p.shop) return false; const after = (t, f) => L.after(t, () => { if (this.H === H && !p.dead && !p.gone) f(); }); p.deal = 2; p.mouthy = false; if (!p.lame && p.role === 'ped') { p.state = 'held'; p.doing = 'hands'; } if (p.shop === 'cust') { if (p.robbed) { after(0.7, () => G.ui.say(p, speak(this.G, SAY.empty), 2.2)); return true; } p.robbed = true; after(0.7, () => { G.life.say(p, 'comply', 1); this.take('cash', rnd.int(25, 70) * this.scale(H.n), p.x, p.z); }); return true; }
    if (p.shop === 'guard') { if (p.robbed) return true; p.robbed = true; after(0.7, () => { G.ui.say(p, speak(this.G, SAY.guard), 2.2); G.gun('pistol', 24); G.pop('Pistol ammo', '+24', 'hot'); }); return true; }
    const clear = !H.till || (dist(p.x, p.z, H.R.x + H.L.till[0], H.R.z + H.L.till[1]) < 9); if (H.till && clear) { const n = H.till; H.till = 0; after(0.8, () => { G.ui.say(p, speak(this.G, SAY.till), 2.4); this.take('cash', n * 1.15, H.R.x + H.L.reg[0], H.R.z + H.L.reg[1]); }); return true; } if (!H.code && !H.safe) { H.code = true; after(0.8, () => { G.ui.say(p, speak(this.G, SAY.code), 3); G.pop('Safe code', null, 'hot'); }); return true; } if (!H.extra) { H.extra = true; const n = H.K.safe * 0.22 * this.scale(H.n); after(0.8, () => { G.ui.say(p, speak(this.G, SAY.extra), 2.6); this.take('cash', n, p.x, p.z); }); return true; } after(0.6, () => G.ui.say(p, speak(this.G, SAY.empty), 2.2)); return true;
  }
  grabbed(p) { const H = this.H; if (!H || !p.shop) return; p.bold = p.run = false; p.out = false; if (!H.loud && H.people.some((q) => q !== p && this.sees(q, p.x, p.z, 9))) this.start('me'); else if (H.loud) H.ctl = 1; }
  loose(p) { const H = this.H; if (!H) return; p.room = H.R; p.state = 'held'; p.doing = 'hands'; p.deal = null; if (!p.shop) { p.shop = 'cust'; H.people.push(p); } }
  dosed(p) { if (this.H) p.bold = p.run = false; }

  /* ---------- hands on things ---------- */
  take(kind, n, x, z) { const G = this.G, H = this.H; if (!H) return; n = Math.round(n); if (kind === 'cash') { H.bag += n; G.sim.fx.cash(x, 1, z, Math.min(18, 5 + n / 60)); G.audio.cash(n > 300); G.pop('Cash', n); } else if (kind === 'ice') { H.ice += n; G.audio.cash(true); G.pop('Jewelry', n); } else { H.pills[kind] = (H.pills[kind] || 0) + n; G.audio.cash(); } G.buzz(25); }
  /** what one glass case holds */
  loot(i) { const H = this.H, K = H.K, c = H.L.cases[i], X = H.R.x + c.x, Z = H.R.z + c.z, k = this.scale(H.n); H.cases[i] = 1; c.loot.visible = false; if (K.ice) this.take('ice', K.ice * k * rnd.range(0.85, 1.2), X, Z); else if (K.pills) { for (let q = 0; q < K.pills; q++) this.take(rnd.pick(Object.keys(DOPE)), rnd.int(1, 2), X, Z); this.G.pop('Pills', null, 'hot'); } else this.take('cash', K.smokes * k * rnd.range(0.85, 1.2), X, Z); if (H.id === 'pawn' && rnd() < 0.35) this.G.loot(this.G.find(1)); }
  smash(i) { const G = this.G, H = this.H, c = H.L.cases[i], X = H.R.x + c.x, Z = H.R.z + c.z, P = G.sim.player; P.h = Math.atan2(X - P.x, Z - P.z); P.swing = 0.34; P.actor.play('punchR', { force: true, speed: 2.1, fade: 0.05 }); c.glass.visible = false; G.audio.glass(X, Z); G.sim.fx.glass(X, c.y, Z, 26); G.sim.fx.shake = Math.max(G.sim.fx.shake, 0.25); G.life.after(0.18, () => this.H === H && this.loot(i)); if (!H.loud) this.start('caught'); this.alarm(); }
  /** something that takes a moment. Walking off stops it */
  work(label, T, fn, bad = true, x, z) { const P = this.G.sim.player; if (x !== undefined) P.h = Math.atan2(x - P.x, z - P.z); this.H.job = { label, t: 0, T: T * (this.G.sim.dope?.world ? 0.7 : 1), fn, bad, x: P.x, z: P.z }; this.G.audio.click(); }
  toil(dt) { const G = this.G, H = this.H, J = H.job, P = G.sim.player; if (!J) return; if (dist(P.x, P.z, J.x, J.z) > 0.55 || P.fly || P.dead) { H.job = null; return; } P.swing = Math.max(P.swing, 0.05); if ((J.t += dt) >= J.T) { H.job = null; J.fn(); } }

  /** the dial on the safe: the needle runs round the button, press when it crosses the gold */
  crack() { const H = this.H, G = this.G; H.dial = { a: 0, v: 2.5 + H.n * 0.14, at: rnd.range(1.6, 4.6), w: 0.62, n: 0, of: H.id === 'jewel' ? 4 : 3, x: G.sim.player.x, z: G.sim.player.z }; G.audio.click(); G.tip('dial', 'Press when the needle crosses the gold.', 5); }
  press() { const H = this.H, G = this.G, D = H.dial; if (!D) return; if (Math.abs(wrapA(D.a - D.at)) < D.w / 2 + 0.1) { D.n++; D.hit = 0.25; G.audio.tick?.(true); G.audio.clank(G.sim.player.x, G.sim.player.z, 0.3); G.buzz(30); if (D.n >= D.of) { H.dial = null; G.ui.dial(null); this.unlock(1); return; } D.v = -Math.sign(D.v) * (Math.abs(D.v) + 0.35); D.w *= 0.88; D.at = wrapA(D.a + Math.sign(D.v) * rnd.range(1.8, 4.4)); } else { D.miss = 0.35; D.n = Math.max(0, D.n - 1); G.audio.thud?.(G.sim.player.x, G.sim.player.z); G.buzz([60]); if (!H.loud) H.sus = Math.min(0.95, H.sus + (H.people.some((p) => p.shop !== 'cust' && this.awake(p) && dist(p.x, p.z, G.sim.player.x, G.sim.player.z) < 7) ? 0.24 : 0.08)); } }
  unlock(k) {
    const G = this.G, H = this.H, R = H.R, [a, b] = H.L.safe, X = R.x + a, Z = R.z + b; if (H.safe) return; H.safe = true; if (G.folk.S.code === H.id) delete G.folk.S.code; this.take('cash', H.inside * k, X, Z); if (H.K.pills) { for (let i = 0; i < 4; i++) this.take(rnd.pick(Object.keys(DOPE)), 1, X, Z); } if (k > 0.9 && rnd() < (H.id === 'jewel' ? 1 : 0.4)) G.life.after(0.8, () => G.loot(G.find(H.id === 'jewel' ? 2 : 1))); G.audio.win(); G.xp(20);
  }
  blow() { const G = this.G, H = this.H, [a, b] = H.L.safe, X = H.R.x + a, Z = H.R.z + b; if (H.safe || H.fuse || !(G.toss.have.nade > 0)) return; G.toss.have.nade--; H.fuse = 2.2; H.at = [X + 0.1, Z - 0.6]; G.audio.clank(X, Z, 0.4); G.pop('Get back', null, 'bad'); }

  /* ---------- the yellow button ---------- */
  /** everything in reach that you could use */
  spots() {
    const H = this.H, L = H.L, o = [], add = (k, [x, z], r = 1.15, i) => o.push({ k, x: H.R.x + x, z: H.R.z + z, r, i }); if (!H.loud) add('talk', L.reg, 1.3); else if (H.till && !H.people.some((p) => p.shop === 'clerk' && this.awake(p))) { add('till', L.till, 1.2); add('till', L.reg, 1.1); } L.cases.forEach((c, i) => { if (!H.cases[i]) add('case', [c.x, c.z], c.turn ? 1.75 : 1.6, i); });
    if (!H.code && !H.safe) L.note.forEach((n, i) => { if (!H.looked[i]) add('note', n, 1.0, i); }); if (!H.cut && !H.alarm) add('alarm', L.alarm, 1.0); if (!H.tape) add('tape', L.tape, 1.0); if (!H.safe) add('safe', L.safe, 1.1); add('back', L.back, 1.0); return o;
  }
  offer() {
    const G = this.G, H = this.H, s = G.sim, P = s.player; if (!H || P.dead) return null; if (H.dial) return { label: 'Leave it', sub: `${H.dial.of - H.dial.n} to go`, run: () => { H.dial = null; G.ui.dial(null); } }; if (H.job) return { label: H.job.label, sub: 'Stay where you are', k: H.job.t / H.job.T, run: () => {} };
    const door = P.z > H.R.z1 - 1.05 && Math.abs(P.x - H.R.x) < 1.3; if (!door) H.moved = true; else if (H.moved && !G.hostage.siege) return { label: 'Leave', sub: H.raid ? 'Straight through the cops' : this.sum ? `With ${money(this.sum)}` : '', run: () => this.leave('front') };
    let b = null, bd = 1e9; for (const o of this.spots()) { const d = dist(P.x, P.z, o.x, o.z); if (d < o.r && d < bd) { bd = d; b = o; } } if (!b) return null; const { k, i, x, z } = b, eyes = !H.loud && this.watched, risk = eyes ? 'They can see you' : H.loud ? '' : 'Nobody is looking';
    if (k === 'talk') { const c = this.lead; return c && this.awake(c) && !(c.bait > 0) && dist(c.x, c.z, P.x, P.z) < 3.4 ? { label: `Talk to ${H.K.clerk}`, sub: H.id === 'pawn' && this.hot ? `Buys jewelry. Yours is worth ${money(this.price(1))}` : '', run: () => this.talk(c).catch((e) => { console.error(e); G.ui.cine(false); G.scene.close(); G.mode('play'); }) } : null; }
    if (k === 'till') return { label: 'Empty the register', run: () => { const n = H.till; H.till = 0; this.take('cash', n, x, z); } }; if (k === 'case') { const c = H.L.cases[i], X = H.R.x + c.x, Z = H.R.z + c.z; return H.loud ? { label: 'Smash it', sub: H.cut || H.alarm ? '' : 'Sets off the alarm', run: () => this.smash(i) } : { label: 'Lift it', sub: risk, run: () => this.work('Lifting', 2.3, () => { c.glass.visible = true; this.loot(i); }, true, X, Z) }; }
    if (k === 'note') return { label: H.hint && i === H.note ? 'Get the code' : 'Search', sub: H.hint && i === H.note ? 'Right where they said' : risk, run: () => this.work('Searching', H.hint && i === H.note ? 0.8 : 1.5, () => { H.looked[i] = 1; if (i === H.note) { H.code = true; G.audio.loot(2); G.pop('Safe code', null, 'hot'); G.buzz([20, 20, 40]); } else { G.pop(rnd.pick(SAY.junk)); G.audio.click(); } }, false, x, z - 1) };
    if (k === 'alarm') return { label: 'Cut the alarm', sub: H.loud ? 'Before somebody presses it' : 'Then no button will call anybody', run: () => this.work('Cutting', 2, () => { H.cut = true; G.audio.ping(x, z); G.pop('Alarm dead', null, 'hot'); }, false, x, z - 1) }; if (k === 'tape') return { label: 'Wipe the cameras', sub: 'One star less when they come looking', run: () => this.work('Wiping', 1.6, () => { H.tape = true; G.audio.click(); G.pop('No faces', null, 'hot'); }, false, x + 1, z) };
    if (k === 'safe') return H.fuse ? null : H.code ? { label: 'Open the safe', sub: 'You have the code', run: () => this.work('Opening', 1.3, () => this.unlock(1), false, x, z - 1) } : { label: 'Crack the safe', sub: H.hint ? 'Or find the code first' : 'Or find the code. Somebody here knows it', run: () => { P.h = Math.PI; this.crack(); } };
    return { label: 'Out the back', sub: this.sum ? `With ${money(this.sum)}` : 'Nothing in the bag yet', run: () => this.leave('back') };
  }
  /** jewellery still has to be sold, so it counts for what a fence would pay */
  get sum() { return this.H.bag + this.H.ice; }
  get main() { const H = this.H; return !H ? null : H.dial ? ['Now', 'k:dial', 'dial'] : H.loud ? null : ['Hold up', 'k:holdup', this.G.sim.player.guns.pistol > 0 || this.G.sim.player.guns.smg > 0 || this.G.sim.player.guns.shotgun > 0 ? 'gun' : 'fists']; }
  arc(M) {
    const H = this.H, G = this.G, P = G.sim.player; if (!H) return null; if (H.dial || H.job) return []; if (G.hostage.on) return null; const safe = H.L.safe; if (!H.safe && !H.fuse && G.toss.have.nade > 0 && dist(P.x, P.z, H.R.x + safe[0], H.R.z + safe[1]) < 1.4) return ['blow']; if (H.loud) return null; if (!M || M.out || !this.awake(M) || dist(M.x, M.z, P.x, P.z) > 1.9 || this.sees(M, P.x, P.z)) return []; return ['ko', 'grab'];
  }
  act(k) { const H = this.H; if (!H) return false; if (k === 'holdup') this.start('me'); else if (k === 'dial') this.press(); else if (k === 'blow') this.blow(); else if (k === 'ko') this.knock(this.G.life.mark); else return false; return true; }
  /** from behind, and gently. They will have a headache */
  knock(p) { const G = this.G, H = this.H, P = G.sim.player; if (!p || p.dead) return; G.mug.hit(p); p.out = true; p.ko = true; p.doing = null; p.state = 'idle'; p.deal = null; G.gore.hit(p.x, 1.6, p.z, Math.sin(P.h), Math.cos(P.h), 0.3); G.audio.thud?.(p.x, p.z); G.xp(8); G.daily('ko'); if (H.people.some((q) => q !== p && this.sees(q, P.x, P.z, 8))) this.start('caught'); }

  /* ---------- the counter ---------- */
  async talk(c) {
    const G = this.G, H = this.H, K = H.K, D = await G.talkTo({ who: K.who, name: K.clerk, npc: c, at: G.sim.player }); if (!H.met) { H.met = 1; await D.say('you', speak(G, SAY.hi[H.id]), { mood: K.mood }); } let out = null;
    const O = []; if (H.id === 'pawn' && this.hot) O.push({ t: 'Sell the jewelry', tag: money(this.price(1)), go: async (E) => { this.fence(1); await E.say('you', speak(this.G, SAY.fence), { mood: 'smirk' }); } }); O.push({ t: 'Everybody down. Now.', tag: 'Hold up', mood: 'angry', go: async () => { out = 'loud'; } }); if (!H.baited) O.push({ t: 'Got anything special in the back?', tag: 'Sends them off', go: async (E) => { H.baited = true; c.bait = 16; await E.say('you', speak(this.G, SAY.bait), { mood: 'smirk' }); } }); if (!H.hint && !H.code) O.push({ t: 'Nice safe. Hard to remember the code?', tag: "Where is it?", go: async (E) => { H.hint = true; await E.say('you', SAY.where[H.note], { mood: 'tired' }); } }); O.push({ t: 'Just looking.', quiet: true, go: async (E) => { await E.say('you', speak(this.G, SAY.bye), { mood: K.mood }); } });
    await D.ask(O); await D.end(); if (out === 'loud' && this.H === H) this.start('me');
  }
  /** jewellery waiting to be sold */
  get hot() { return this.G.save.hot || 0; }
  price(k) { return Math.round(this.hot * k); }
  fence(k) { const G = this.G, n = this.price(k); if (!n) return 0; G.save.hot = 0; const v = G.earn(n, null, true); G.audio.cash(true); G.pop('Jewelry sold', v, 'hot'); G.xp(10); G.store(); return v; }

  /* ---------- every step ---------- */
  update(dt) {
    const G = this.G, H = this.H, s = G.sim, P = s.player; if (!H) { return; } if (s.room !== H.R) return this.reset(); H.t += dt; if (P.dead) return; for (const p of s.peds) if (p.room === H.R && p.role === 'ped' && !p.shop) p.shop = 'cust';
    this.toil(dt); const D = H.dial; if (D) { D.a = wrapA(D.a + D.v * dt); D.hit = Math.max(0, (D.hit || 0) - dt); D.miss = Math.max(0, (D.miss || 0) - dt); if (dist(P.x, P.z, D.x, D.z) > 0.6 || P.fly) { H.dial = null; G.ui.dial(null); } else G.ui.dial(D); } if (H.safe) H.L.hinge.rotation.y = clamp(H.L.hinge.rotation.y - dt * 3, -1.9, 0);
    if (H.fuse > 0 && (H.fuse -= dt) <= 0) { const [x, z] = H.at; s.fx.boom(x, 0.4, z, 0.7); G.audio.boom(x, z); s.blast(x, z, 3, 90, P, P); this.unlock(0.6); H.L.hinge.rotation.y = -1.9; if (!H.loud) this.start('caught'); this.phoned(30); }
    if (!H.loud) { this.look(dt); if (P.shot > 0.15 && P.w !== 'fists') this.start('shot'); } else { this.control(dt); if (P.shot > 0.15 && P.w !== 'fists') this.phoned(50, 'Shots reported'); if (H.cops !== null && !H.raid && !s.siege) { H.cops -= dt; if (H.cops <= 0) { H.cops = 0; this.wave(dt); } } else if (H.raid) this.wave(dt); if (H.alarm && !H.raid && (H.blink = (H.blink || 0) - dt) <= 0) { H.blink = 0.9; G.gfx.flash(H.R.x + H.L.alarm[0], 2.6, H.R.z + H.L.alarm[1] + 0.5, 0xff2a1a, 60, 0.4); } }
    for (const p of H.people) if (p.dead && !p.told) { p.told = 1; H.hurt++; } if (!s.siege) G.ui.timer(this.clock()); G.ui.foe(...(this.bar() || [null])); this.draw(dt);
  }
  /** the seconds on screen: how long until the police are here */
  clock() { const H = this.H; return H.loud && H.cops !== null && !H.raid ? H.cops : null; }
  /** worth drawing what they can see? */
  get cones() { return true; }
  /** the line at the top and the bar: suspicion while you shop, control once you do not */
  words() { const H = this.H; if (!H) return null; return `${H.loud ? (H.raid ? 'Get out' : 'Grab it and go') : this.sum ? 'Get out unseen' : 'Case the place'}${this.sum ? `. Bag <b>${money(this.sum)}</b>` : ''}`; }
  bar() { const H = this.H; if (!H) return null; if (!H.loud) return H.sus > 0.02 ? ['Suspicion', H.sus] : null; return H.crowd && !H.raid ? ['Fear', H.ctl] : null; }
  draw() {
    const H = this.H, s = this.G.sim, P = s.player, E = H.loud || !this.cones ? [] : this.eyes.filter((p) => p.shop !== 'cust' && this.awake(p)).map((p) => [p, dist(p.x, p.z, P.x, P.z) - (p.shop === 'guard' ? 3 : 0)]).sort((a, b) => a[1] - b[1]).map((q) => q[0]); this.fans.forEach((m, i) => { const p = E[i]; m.visible = !!p; if (!p) return; const a = m.geometry.attributes.position, w = p.shop === 'guard' ? 0.72 : 0.85, R = this.reach(p); a.setXYZ(0, p.x, 0.045, p.z); for (let q = 1; q < 16; q++) { const h = p.h - w + (q - 1) / 14 * w * 2, x = Math.sin(h), z = Math.cos(h); let d = s.ray(p.x, p.z, x, z, R); const L = H.R; d = Math.min(d, x > 0 ? (L.x1 - p.x) / x : (L.x0 - p.x) / Math.min(x, -1e-6), z > 0 ? (L.z1 - p.z) / z : (L.z0 - p.z) / Math.min(z, -1e-6)); a.setXYZ(q, p.x + x * d, 0.045, p.z + z * d); } a.needsUpdate = true; const hot = p.sus > 0; m.material.color.setHex(hot ? 0xff3a20 : 0xffd040); m.material.opacity = hot ? 0.4 : p.shop === 'guard' ? 0.22 : 0.15; });
    const L = this.spots().filter((o) => dist(o.x, o.z, P.x, P.z) < 5 && (o.k !== 'note' || !H.hint || o.i === H.note)).sort((a, b) => dist(a.x, a.z, P.x, P.z) - dist(b.x, b.z, P.x, P.z)); this.dots.forEach((m, i) => { const o = L[i]; m.visible = !!o; if (!o) return; let { x, z } = o; if (o.k === 'case') { const c = H.L.cases[o.i]; if (c.turn) x += c.x < 0 ? 0.85 : -0.85; else z += 0.8; } m.position.set(x, 0.05, z); m.scale.setScalar(1 + Math.sin(s.t * 4 + i) * 0.08); });
  }

  /* ---------- the way out ---------- */
  async leave(how) { const G = this.G; if (G.busy) return; G.busy = true; G.mode('cut'); G.audio.door(); await G.ui.fade(true); this.out(how); await G.ui.fade(false); G.busy = false; G.mode('play'); G.store(); }
  /** where the back door comes out */
  alley() { const G = this.G, x = G.outside.x, z = G.outside.z - 1.2 - 41.6; for (const q of [0, 2, -2, 4, -4, 7]) if (!G.sim.hitStatic(x + q, z - 1, 0.6)) return { x: x + q, z: z - 1 }; return null; }
  /** back on the street, with whatever you carried */
  out(how) {
    const G = this.G, H = this.H, s = G.sim, P = s.player, S = this.st(H.id), back = how === 'back', loud = H.loud, known = loud && (H.raid || H.alarm || H.cops !== null), ghost = !loud && !H.blown, sum = this.sum + Object.keys(H.pills).length; let st = known ? Math.max(H.raid ? 2 : 1, H.raid ? s.stars : 1 + (H.alarm ? 1 : 0)) + (H.hurt > 1 ? 1 : 0) : 0; if (st && H.tape) st--; if (st && back && !H.raid) st--; st = clamp(st, 0, s.maxStar);
    const at = back && this.alley(); if (at) G.outside = at; const kin = P.host; this.reset(); s.live = false; G.goOut(); if (kin) kin.room = null; s.stars = 0; s.heat = 0; s.evade = 0;
    if (sum) G.love.dates.robbed(sum); if (sum) { let k = ghost ? 1.5 : H.hurt ? 1 : 1.2; const v = H.bag ? G.earn(H.bag * k, null, true) : 0; if (H.ice) G.save.hot = this.hot + Math.round(H.ice * k); for (const g in H.pills) G.trade.bag[g] = (G.trade.bag[g] || 0) + H.pills[g]; const total = v + Math.round(H.ice * k); S.n++; S.t = G.save.stats.time + 480; G.save.stats.heists = (G.save.stats.heists || 0) + 1; G.save.stats.best = Math.max(G.save.stats.best || 0, total); G.xp(35 + total / 45); G.respect((ghost ? 12 : 7) + (H.id === 'jewel' ? 6 : 0)); G.daily('shop'); news(G, 'shop', { shop: H.K.name }); if (ghost) G.daily('ghost'); G.audio.win(); G.buzz([30, 40, 60]); G.ui.pop(ghost ? 'Ghost' : H.hurt ? 'Robbed' : 'Clean job', total, 'hot'); if (H.ice) G.life.after(2, () => G.tip('hot', 'Sell the jewelry at the pawn shop. Vin takes it too, for less.', 6)); if (total > 1500) G.life.after(3, () => G.ui.call('dice', 'Dice', speak(this.G, SAY.dice))); } else if (loud) S.t = G.save.stats.time + 240;
    if (st && !s.cheat.nocops) { s.setHeat(HEAT[st]); s.stars = st; s.seen = !back; if (back) { s.evade = 0.35; s.lastSeen = { x: G.outside.x, z: G.outside.z + 42 }; } } if (G.hostage.wheels) { G.hostage.wheels = false; G.hostage.cruiser(P.x + 3, P.z + (back ? -4 : 5)); }
  }
  /** puts the shop back the way it was and forgets everything */
  reset() {
    const G = this.G, H = this.H, s = G.sim; this.H = null; s.live = false; s.guide = null; for (const m of [...this.fans, ...this.dots]) m.visible = false; if (!H) return; G.ui.dial(null); G.ui.timer(null); G.ui.foe(null); for (const p of s.peds.slice()) if (p.room === H.R && p !== s.player.host) s.removePed(p); for (let i = s.pickups.length - 1; i >= 0; i--) if (s.pickups[i].x > 600) { s.pickups[i].m.removeFromParent(); s.pickups.splice(i, 1); } s.player.w = s.player.guns[H.w0] > 0 ? H.w0 : s.player.w;
  }
  /** phone, Jobs tab: where to go and what it is worth */
  tab(b) {
    const G = this.G, ui = G.ui; if (G.save.story < 1) return; if (this.hot) ui.row(b, 'Sell the jewelry', 'The pawn shop pays full price', money(this.hot), () => this.route('pawn'), 'hot'); for (const id in SHOPS) { const K = SHOPS[id], w = this.shut(id); if (G.save.story < K.need) continue; ui.row(b, `Rob ${K.name}`, w ? `Closed for ${Math.ceil(w / 60)} more minute${w > 60 ? 's' : ''}` : K.line, w ? '' : `~${money(this.worth(id))}`, () => { if (G.jobs.cur) return G.audio.click(); this.route(id); }, w ? 'no' : ''); }
  }
  route(id) { const G = this.G, p = G.places.find((q) => q.id === id); G.way = { x: p.x, z: p.z, shop: id, n: SHOPS[id]?.name }; G.plan(); G.ui.close(); }
}
