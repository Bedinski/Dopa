// Dating. Anybody can be met, several at once: what they think of you, who walks with you, who texts, who finds out.
// Scenes and evenings out are in dates.js, the women themselves in women.js, the things they say in lovetalk.js.
import * as THREE from 'three';
import { rnd, dist, clamp, dampA, money } from './util.js';
import * as City from './city.js';
import { TIERS, DATES, GIFTS, WOMEN, woman, idFor, wears } from './women.js';
import { TALK, STREET } from './lovetalk.js';
import { voice } from './moment.js';
import { HOODS, hoodOf } from './trade.js';
import { Dates } from './dates.js';

/** everyday numbers your phone holds, minutes between two evenings with the same person, how long somebody waits for you */
export const HOLDS = 12, REST = 150, WAITS = 420;
export const PINK = '#ff7ab8';
const SHE = /^(bob|dress|bun|party|surf|swim|office|gown|wrap)/, any = (L) => L[Math.floor(voice() * L.length) % L.length];
/** 'mood: words' in two pieces */
export const cut = (l) => { const i = l.indexOf(': '); return i > 0 && i < 8 && /^[a-z]+$/.test(l.slice(0, i)) ? [l.slice(0, i), l.slice(i + 2)] : ['flat', l]; };
const words = (L) => cut(any(L))[1];

export class Love {
  constructor(G) { this.G = G; this.dates = new Dates(this); this.reset(); G.sim.girl = (p, dt) => this.think(p, dt); }
  reset() { this.drop(this.here); this.drop(this.her?.p); this.drop(this.wife); this.here = this.her = this.plan = this.wife = null; this.wait = 45; this.textT = 160; this.t = 0; this.chk = 0; this.sayT = 12; this.still = 0; this.shockT = 0; if (this.heart) this.heart.visible = false; }
  get pics() { return this.G.ui.faces; }
  drop(p) { if (p && !p.gone) this.G.sim.removePed(p); }
  get S() { const L = (this.G.save.love ||= {}); L.w ||= {}; L.in ||= []; return L; }
  get now() { return this.G.save.stats.time; }
  get open() { return this.G.save.story >= 1; }
  of(id) { return this.S.w[id]; }
  /** everybody in your phone: your girlfriend first, then by how close you are, exes last */
  get list() { const S = this.S; return Object.keys(S.w).filter((id) => woman(id)).sort((a, b) => (S.w[a].x || 0) - (S.w[b].x || 0) || (b === S.gf) - (a === S.gf) || S.w[b].t - S.w[a].t || S.w[b].b - S.w[a].b); }
  who(id) { return woman(id)?.s; }
  lines(id) { return TALK[woman(id).type]; }

  /* ---------- how close you are ---------- */
  /** hearts stop here until the next step has been taken */
  lid(R) { return R.t < 2 ? (R.kiss ? 100 : 45) : R.t === 2 ? 100 : R.t === 3 && R.key !== 2 ? 170 : 240; }
  add(id, n) {
    const R = this.of(id); if (!R || R.x) return 0; if (n > 0 && R.m < 40) n *= 0.6; n = Math.round(n); R.b = clamp(R.b + n, TIERS[R.t].at, this.lid(R)); R.at = this.now;
    while (R.t < 4 && R.b >= TIERS[R.t + 1].at && (R.t === 0 || (R.t === 1 && R.kiss) || (R.t === 3 && R.key === 2))) this.rise(id); return n;
  }
  rise(id) { const R = this.of(id), W = woman(id), G = this.G; R.t++; G.fit(); G.store(); const t = R.t, show = () => { if (G.m !== 'play') return setTimeout(show, 600); if (t > 2) G.ui.big(t === 3 ? 'Girlfriend' : 'Ride or die', `${W.s}. ${W.perk.n}: ${W.perk.sub}${t === 4 ? '. Three times over' : ', twice as strong'}`, 'good', [], 4); else G.pop(`${W.s}: ${TIERS[t].n}`, t === 2 ? W.perk.n : null, PINK); G.audio.notes([76, 79, 83, 88], 'triangle', 0.3, 0.1, 0.4); }; setTimeout(show, 700); }
  /** what the next step takes, in words */
  next(id) { const R = this.of(id); if (R.x) return 'She left. Say sorry in person, bring what she loves'; if (R.t === 4) return 'It does not get closer than this'; const T = TIERS[R.t + 1]; if (R.b < T.at) return `${T.n}: ${Math.floor(clamp((R.b - TIERS[R.t].at) / (T.at - TIERS[R.t].at), 0, 0.99) * 100)}% there`; return R.t === 1 ? 'Kiss her at the end of a date' : R.t === 2 ? 'Ask her to be your girlfriend' : 'Do her the one favor she asks for'; }
  /** hearts out of five on the way to the next step */
  bar(id) { const R = this.of(id); if (R.t === 4) return 5; const a = TIERS[R.t].at, b = TIERS[R.t + 1].at; return R.t + 0.15 + clamp((R.b - a) / (b - a), 0, 1) * 0.85; }
  mood(id, n) { const R = this.of(id); if (!R || R.x) return; const was = R.m; R.m = clamp(R.m + (n > 0 ? n * this.G.folk.charm : n), 0, 100); if ((was < 30) !== (R.m < 30)) this.G.fit(); if (!R.m && R.t > 0) this.left(id); }
  feel(id) { const R = this.of(id); return R.x ? 'Gone' : R.m >= 80 ? 'Crazy about you' : R.m >= 55 ? 'Happy' : R.m >= 30 ? 'Distant' : 'Angry'; }
  /** a new number in your phone. The least important one makes room */
  number(id, b = 6) {
    const S = this.S; if (S.w[id]) return S.w[id]; const L = this.list.filter((k) => !WOMEN[k]); if (!WOMEN[id] && L.length >= HOLDS) { const k = L.filter((q) => q !== S.gf && q !== S.home && q !== this.her?.id).sort((p, q) => (S.w[q].x || 0) - (S.w[p].x || 0) || S.w[p].b - S.w[q].b)[0]; if (k) this.forget(k); }
    const R = (S.w[id] = { b, t: 0, m: 72, at: this.now, n: 0, d: {}, g: {}, k: [], s: 0 }); this.add(id, 0); this.G.store(); this.G.badge(true); return R;
  }
  forget(id) { const S = this.S; delete S.w[id]; S.in = S.in.filter((q) => q.id !== id); if (S.gf === id) S.gf = null; if (S.home === id) S.home = null; if (this.her?.id === id) this.home(); if (this.plan?.id === id) this.plan = null; }
  /** she has had enough of you */
  left(id) { const R = this.of(id), S = this.S; if (!R || R.x) return; R.x = 1; R.m = 0; R.b = Math.round(R.b / 2); if (S.gf === id) S.gf = null; if (S.home === id) S.home = null; S.in = S.in.filter((q) => q.id !== id); if (this.her?.id === id) this.home(); if (this.plan?.id === id) this.plan = null; this.G.fit(); this.G.store(); this.G.ui.call(id, this.who(id), cut(woman(id).leave || this.lines(id).leave[0])[1]); }
  /** you two are official */
  official(id, share) { const S = this.S, R = this.of(id); S.gf = id; R.share = share ? 1 : 0; R.m = 100; if (R.t < 3) { R.b = Math.max(R.b, TIERS[3].at); R.t = 2; this.rise(id); } this.G.fit(); this.G.store(); }
  back(id) { const R = this.of(id); R.x = 0; R.m = 45; R.t = Math.min(R.t, 2); R.b = clamp(R.b, TIERS[R.t].at, this.lid(R)); this.G.fit(); this.G.store(); }

  /* ---------- who finds out ---------- */
  /** you were with one of them. Does another one hear about it? Returns who */
  leak(id, loud = 1) {
    const S = this.S; let hit = null; for (const k of this.list) { const R = S.w[k], W = woman(k); if (k === id || R.x || R.t < 2 || R.share) continue; const gf = k === S.gf, u = rnd(); if (gf ? u < 0.34 * loud * (0.5 + W.jeal * 0.7) : u < 0.12 * loud * W.jeal) { if (gf) { R.sus = id; hit ||= k; } else { this.mood(k, -7); this.text(k, 'jealous'); } } }
    if (hit) this.angryT = 25; return hit;
  }

  /* ---------- texts ---------- */
  /** her own ones first, then what somebody like her would write */
  book(id) { return [...(woman(id).texts || []), ...this.lines(id).texts]; }
  text(id, kind) {
    const S = this.S, R = this.of(id), G = this.G; if (!R || S.in.some((q) => q.id === id)) return false; let q; if (kind) q = { id, w: cut(any(kind === 'miss' ? this.lines(id).miss : [woman(id)[kind] || this.lines(id)[kind][0]].flat()))[1], t: this.now }; else { const L = this.book(id), n = (R.tx = R.tx === undefined ? 0 : (R.tx + 1) % L.length); q = { id, i: n, t: this.now }; } S.in.push(q); if (S.in.length > 6) S.in.shift(); G.badge(true); G.audio.text(); if (G.m === 'play') G.ui.call(id, this.who(id), this.said(q)); return true;
  }
  said(q) { return q.w || this.book(q.id)[q.i]?.[0] || ''; }
  answer(q, k) { const S = this.S, a = this.book(q.id)[q.i]?.[1][k]; S.in = S.in.filter((o) => o !== q); if (!a) return null; const n = this.add(q.id, a[1]); this.mood(q.id, a[1] * 1.5); this.of(q.id).last = [this.said(q), a[0], a[2]]; this.G.store(); return { said: a[2], n }; }

  /* ---------- people on the street ---------- */
  /** somebody you could flirt with */
  lady(p) { return this.open && !!p && SHE.test(p.outfit || '') && !p.love && !p.flirted && p.role === 'ped' && !p.shop; }
  spot(id) { const a = woman(id).at, [x, z] = City.spots[a.s]; return { x: x + a.dx, z: z + a.dz }; }
  /** she could be out there right now */
  free(id) { const W = WOMEN[id], R = this.of(id); return this.G.save.story >= W.need && !(R && R.x && R.m > 0) && this.her?.id !== id && this.plan?.id !== id && this.S.home !== id; }
  dress(id, where) { return wears(woman(id), where); }
  put(id, { sea, ...o }) { const s = this.G.sim; s.freeActor(); return s.addPed({ role: 'npc', keep: true, god: true, love: id, star: id, h: 0, home: 0, scale: 1.12, ...this.dress(id, sea ? 'sea' : null), ...o }); }
  /** the one you are close to gets a body; walk away and it is somebody else's */
  haunt() {
    if (this.quiet) return; const G = this.G, s = G.sim, F = s.focus(), H = this.here; if (H) { if (H.gone) this.here = null; else if (dist(H.x, H.z, F.x, F.z) > (H.near ? 48 : 95) || (s.stars > 1 && !s.onScreen(H.x, H.z, 0)) || G.jobs.cur) { if (H.near) this.wait = 200; this.drop(H); this.here = null; } return; }
    if (s.room || s.stars || G.jobs.cur || this.dates.on) return; let b = null, bd = 74; for (const id in WOMEN) if (this.free(id)) { const T = this.spot(id), d = dist(T.x, T.z, F.x, F.z); if (d < bd && (d > 26 || !s.onScreen(T.x, T.z, 1))) { bd = d; b = id; } } if (!b) return; const T = this.spot(b), q = s.hitStatic(T.x, T.z, 0.5); if (q) { T.x += q.nx * q.pen; T.z += q.nz * q.pen; } this.here = this.put(b, { x: T.x, z: T.z, y: City.groundY(T.x, T.z), h: rnd() * 6, home: 0.8, sea: City.kindAt(T.x, T.z) === 'B' || T.x > 212 });
  }
  /** is there room for somebody else? Whoever only hangs around in the distance makes way */
  room4() { const H = this.here, F = this.G.sim.focus(); if (!H) return true; if (H.near || H.date || H.mad || dist(H.x, H.z, F.x, F.z) < 16) return false; this.drop(H); this.here = null; return true; }
  /** nobody in your phone yet, or it has been a while: one of them comes over by herself */
  approach() {
    const G = this.G, s = G.sim, P = s.player, L = Object.keys(WOMEN).filter((id) => !this.of(id) && this.free(id)); if (!L.length || !this.room4()) return false; const h = hoodOf(P.x, P.z), near = L.filter((id) => { const T = this.spot(id); return hoodOf(T.x, T.z) === h; }), id = rnd.pick(near.length ? near : L), at = this.out(18, 26); if (!at) return false;
    const p = this.put(id, { x: at[0], z: at[1], near: 2, sp: 2.2 }); if (!p) return false; this.here = p; p.cameT = this.t; G.runin.wait = Math.max(G.runin.wait, 30); return true;
  }
  /** a place to stand that you cannot see from here */
  out(a, b) { return this.G.infamy.spot(a, b, false) || this.G.infamy.spot(a * 0.7, b, true); }

  /* ---------- whoever is with you ---------- */
  /** she comes along. at: where she is standing already */
  join(id, at) { const W = woman(id); if (this.her && this.her.id !== id) this.home(); if (this.her) return this.her; const s = this.G.sim, P = s.player; this.her = { id, W, hp: 120, p: null, t: 0, cd: 1, bored: 0 }; if (at && !at.gone) { const o = { x: at.x, z: at.z, h: at.h }; this.drop(at); if (this.here === at) this.here = null; if (!P.car) this.body(o); } this.sayT = 9; return this.her; }
  body(o) { const H = this.her, s = this.G.sim, P = s.player, a = P.h + 2.2, at = { x: P.x + Math.sin(a) * 1.8, z: P.z + Math.cos(a) * 1.8 }; if (s.hitStatic(at.x, at.z, 0.45) || !s.los(P.x, P.z, at.x, at.z)) { at.x = P.x - Math.sin(P.h) * 0.7; at.z = P.z - Math.cos(P.h) * 0.7; } s.freeActor(); H.p = s.addPed({ ...at, y: P.y, role: 'crew', girl: H.id, love: H.id, star: H.id, scale: 1.12, w: H.W.w || 'fists', hp: H.hp, keep: true, ...this.dress(H.id, this.sea() ? 'sea' : null), ...o }); if (H.p) H.p.actor.gun(null); return H.p; }
  sea() { const F = this.G.sim.focus(); return F.x > 212; }
  /** good night. She walks off and is gone when you look away */
  home(say) { const H = this.her, s = this.G.sim; this.her = null; if (this.plan?.with) this.plan = null; const p = H?.p; if (!p || p.gone) return; if (say) this.G.ui.say(p, say, 2.6); p.role = 'npc'; p.god = true; p.girl = null; p.near = 0; p.leave = s.t; (this.gone ||= []).push(p); }
  /** what she does every frame while she walks with you */
  think(p, dt) {
    const s = this.G.sim, P = s.player, H = this.her; if (!H || H.p !== p) return; const D = dist(p.x, p.z, P.x, P.z); p.cd -= dt; if (p.down > 0) { p.duck = true; p.doing = 'cower'; p.h = dampA(p.h, Math.atan2(P.x - p.x, P.z - p.z), 3, dt); return; }
    if (D > 34) { p.x = P.x - Math.sin(P.h) * 2.4; p.z = P.z - Math.cos(P.h) * 2.4; } p.scan = (p.scan || 0) - dt; if (p.scan <= 0) { p.scan = 0.3; p.foe = s.hostile(p.x, p.z, H.W.w ? 20 : 13); if (p.foe && !(H.warT > s.t)) { H.warT = s.t + 14; this.bark('fight'); } p.actor.gun(p.foe && H.W.w ? H.W.w : null); }
    const T = p.foe, ok = T && !T.dead && !T.gone, k = this.of(H.id)?.t || 0; p.duck = false; if (p.doing === 'cower') p.doing = null;
    if (ok && H.W.w && D < 20) { p.h = dampA(p.h, Math.atan2(T.x - p.x, T.z - p.z), 14, dt); p.aim = 0.4; if (p.cd <= 0) { p.cd = 0.55 + rnd() * 0.5; p.shot = 0.25; s.shoot(p, Math.atan2(T.x - p.x, T.z - p.z) + rnd.range(-0.05, 0.05), H.W.w, 0.8 + k * 0.12); } return; }
    if (ok && H.W.fists && !T.model && dist(T.x, T.z, P.x, P.z) < 11) { const d = dist(p.x, p.z, T.x, T.z); if (d > 1.4) s.walkTo(p, T.x, T.z, 6.4, dt); else { p.h = Math.atan2(T.x - p.x, T.z - p.z); if (p.cd <= 0) { p.cd = 0.75; p.actor.play(rnd() < 0.5 ? 'punchL' : 'punchR', { speed: 1.6 }); s.blow(p, 0.1, () => { if (T.dead || T.gone) return; T.last = { t: s.t, kind: 'fists', dx: Math.sin(p.h), dz: Math.cos(p.h) }; s.audio?.punch(T.x, T.z); s.hurtPed(T, 13 + k * 2, p); }); } } return; }
    if (ok && !H.W.w && !H.W.fists) { const a = Math.atan2(P.x - T.x, P.z - T.z), x = P.x + Math.sin(a) * 3.2, z = P.z + Math.cos(a) * 3.2; if (dist(p.x, p.z, x, z) > 1) s.walkTo(p, x, z, 6.2, dt); else { p.duck = true; p.doing = 'cower'; } return; }
    const a = P.h + 2.05, x = P.x + Math.sin(a) * 1.35, z = P.z + Math.cos(a) * 1.35, d = dist(p.x, p.z, x, z), v = Math.hypot(P.vx, P.vz); if (d > (v > 0.5 ? 0.35 : 1.5)) s.walkTo(p, x, z, d > 5 ? 7.4 : d > 1.8 ? Math.max(3.2, v + 0.8) : Math.max(1.6, v), dt); else p.h = dampA(p.h, Math.atan2(P.x - p.x, P.z - p.z), 5, dt);
  }
  /** somebody hit her. She does not die, she gets angry at you */
  hit({ p, d, by }) { const H = this.her, s = this.G.sim; if (!H || p.down > 0) return; if (by?.isPlayer) { if (!(H.owT > s.t)) { H.owT = s.t + 6; this.mood(H.id, -8); this.G.ui.say(p, words(this.lines(H.id).shock), 2.2); } return; } H.hp = p.hp -= d * 0.6; p.actor.hurt.value = 1; if (H.hp > 0) return; p.down = 24; p.hp = H.hp = 120; p.foe = null; p.actor.gun(null); this.bark('down', true); this.G.tip('girl', 'She is down. Walk up to her and help her up.', 5); }
  up() { const H = this.her, p = H?.p; if (!p) return; p.down = 0; p.duck = false; p.doing = null; this.add(H.id, 3); this.mood(H.id, 6); this.bark('up', true); this.G.audio.ui(); }
  /** a line over her head, or out of the car window */
  bark(k, loud) { const H = this.her, ui = this.G.ui, s = this.G.sim; if (!H || (!loud && ui.talking() > 1)) return; const L = this.lines(H.id)[k]; if (!L) return; ui.say(H.p && !H.p.gone ? H.p : s.player.car || s.player, words(L), 2.5); }
  /** you did something in front of her */
  saw(d) {
    const H = this.her, s = this.G.sim; if (!H || !d || s.t < this.shockT) return; const wild = H.W.type === 'wild' || H.W.love?.includes('rob'), poor = d.role === 'ped' && !d.angry && d.state !== 'fight'; if (!poor || wild) return; this.shockT = s.t + 6; H.bored++; this.mood(H.id, -7); if (H.bored > 3 || this.of(H.id)?.m < 25) { this.bark('out', true); this.home(); this.G.pop(`${H.W.s} went home`, null, 'bad'); } else this.bark('shock', true);
  }
  /** she pays your way out once in a while */
  bail() { const S = this.S; if (!S.home || !(this.of(S.home)?.t === 4) || this.now < (S.bail || 0)) return null; S.bail = this.now + 900; return this.who(S.home); }

  /* ---------- plans ---------- */
  /** where an evening happens */
  venue(kind) { const D = DATES[kind], G = this.G; if (D.at) { const [x, z] = City.spots[D.at]; return { x, z: z + (D.at === 'yard' || D.at === 'beach' ? 0 : 1.6) }; } if (kind === 'home') { const n = G.estate.nest; return n ? { ...n } : { x: City.spots.loft[0], z: City.spots.loft[1] + 1.6 }; } return null; }
  can(id, kind) { const D = DATES[kind], R = this.of(id); return !(D.need && R.t < D.need - 1) && this.G.funds >= D.$ && !(kind === 'bet' && this.G.save.story < 2) && !(kind === 'rob' && this.G.save.story < 2); }
  /** seconds before she wants to go out again */
  rest(id) { const R = this.of(id); return Math.max(0, Math.ceil((R.out || -999) + REST - this.now)); }
  /** it is a date. come: she is with you already */
  set(id, kind, come) { const G = this.G, T = this.venue(kind); this.plan = { id, kind, T, with: !!come, t: 0, k: 0 }; if (T) { G.way = { x: T.x, z: T.z, love: true }; G.plan(); } if (!T && !come) this.over(id); else if (come && !this.her) this.join(id, this.here?.love === id ? this.here : null); return this.plan; }
  /** she comes to where you are */
  over(id) { const G = this.G, s = G.sim; if (this.her?.id === id) return true; if (this.here) { this.drop(this.here); this.here = null; } if (s.player.car) { this.join(id); this.bark('with', true); return true; } const at = this.out(12, 22); if (!at) { this.join(id); return true; } const p = this.put(id, { x: at[0], z: at[1], near: 1.8 }); if (!p) { this.join(id); return true; } p.comes = true; p.cameT = this.t; this.here = p; return true; }
  call(id) { const R = this.of(id), G = this.G; if (R.x) return 'She does not pick up'; if (G.sim.room || G.jobs.cur || G.sim.stars) return 'Not right now'; if (R.m < 30) return 'She let it ring'; this.over(id); return null; }
  sync(dt) {
    const Q = this.plan, G = this.G, s = G.sim, P = s.player; if (!Q || G.jobs.cur) return; const F = s.focus(); Q.t += dt; if (Q.t > WAITS && !this.dates.on) { this.plan = null; if (G.way?.love) G.way = null; if (Q.with) this.home(); else if (this.here?.love === Q.id) { this.drop(this.here); this.here = null; } if (Q.kind !== 'drive' && Q.kind !== 'rob') { this.mood(Q.id, -14); this.text(Q.id, 'miss'); G.pop(`${this.who(Q.id)} went home`, 'You never showed up', 'bad'); } return; }
    if (Q.T && !Q.with && !this.here?.date && !s.room && dist(F.x, F.z, Q.T.x, Q.T.z) < 60 && this.room4()) { const T = Q.T, p = this.put(Q.id, { x: T.x + 1.3, z: T.z + 0.6, y: City.groundY(T.x, T.z), h: 0, home: 0, sea: Q.kind === 'beach' }); this.here = p; if (p) p.date = true; } if (Q.kind === 'drive') this.dates.driving(dt); if (Q.done && !s.room && !P.dead && !(G.foe && !G.foe.dead)) this.dates.spoils();
  }

  /* ---------- every frame ---------- */
  /** another save was loaded: nobody stays who is not in it */
  sane() { const H = this.her; if (H && !this.of(H.id)) { this.her = null; this.drop(H.p); } if (this.plan && !this.of(this.plan.id)) this.plan = null; const E = this.here; if (E && (E.near || E.date) && (E.comes || E.date || E.mad) && !this.of(E.love)) { this.drop(E); this.here = null; } }
  update(dt) {
    this.sane(); if (this.wife?.gone) this.wife = null; const G = this.G, s = G.sim, P = s.player, H = this.her; this.t += dt; if (this.dates.on) return;
    if (H) { H.t += dt; if (P.dead) { this.home(); return; } if (P.car || s.room) { if (H.p) { H.hp = H.p.hp; this.drop(H.p); H.p = null; } } else if (!H.p || H.p.gone) this.body(); const p = H.p; if (p?.down > 0 && (p.down -= dt) <= 0) { this.mood(H.id, -10); this.bark('out', true); this.home(); } if ((this.sayT -= dt) <= 0) { this.sayT = rnd.range(24, 40); if (P.car) this.bark(P.car.speed > 17 ? 'fast' : P.car.speed > 3 ? 'slow' : 'with'); else if (!p?.foe) this.bark('with'); } if (H.t > 30 * ((H.pt || 0) + 1) && (H.pt || 0) < 6) { H.pt = (H.pt || 0) + 1; this.add(H.id, 1); this.mood(H.id, 1); } }
    this.still = !P.car && Math.abs(P.vx) + Math.abs(P.vz) < 0.2 && G.input.id === null ? this.still + dt : 0;
    for (const p of this.gone || []) { if (p.gone || s.t - p.leave > 14 || !s.onScreen(p.x, p.z, 0)) { this.drop(p); this.gone = this.gone.filter((q) => q !== p); } else if (s.t - p.leave > 1) { const a = Math.atan2(p.x - P.x, p.z - P.z); s.walkTo(p, p.x + Math.sin(a) * 4, p.z + Math.cos(a) * 4, 1.9, dt); } }
    this.sync(dt); { const p = this.here, h = this.mark(); h.visible = !!p && !p.gone && !s.room && s.onScreen(p.x, p.z, 1); if (h.visible) h.position.set(p.x, (p.y || 0) + 2.75 + Math.sin(this.t * 3) * 0.06, p.z); }
    if ((this.chk -= dt) > 0) return; this.chk = 0.5; if (!this.open) return; this.haunt(); const E = this.here; if (E?.near && !E.spoke && dist(E.x, E.z, P.x, P.z) < 3.4 && !P.car) { E.spoke = true; G.ui.say(E, words(this.lines(E.love)[E.comes ? 'hi' : 'open']), 3); if (!E.comes) G.tip('love', 'She came over to talk to you. Walk up and tap Talk.', 6); }
    const calm = G.runin.calm && !G.runin.cur && !H; if (calm && !this.plan && (this.wait -= 0.5) <= 0) this.wait = this.approach() ? 420 : 30;
    if ((this.angryT = (this.angryT || 0) - 0.5) <= 0 && G.runin.calm && !G.runin.cur && !this.here?.near) { const g = this.S.gf; if (g && this.of(g)?.sus) { const at = this.out(12, 20); if (at && !H && this.room4()) { const p = this.put(g, { x: at[0], z: at[1], near: 1.7 }); if (p) { p.mad = true; p.cameT = this.t; this.here = p; } } } }
    if (!s.stars && !G.jobs.cur && G.m === 'play' && (this.textT -= 0.5) <= 0) { this.textT = rnd.range(150, 240); const L = this.list.filter((id) => !this.of(id).x && this.of(id).m >= 30 && H?.id !== id && !this.S.in.some((q) => q.id === id)); if (L.length) this.text(rnd.pick(L)); }
    if (this.now > (this.driftT || 0) + 20) { this.driftT = this.now; if (this.S.rest && this.now > this.S.rest) { delete this.S.rest; G.fit(); } for (const id in this.S.w) { const R = this.S.w[id]; if (!R.x && this.now - R.at > 480 && R.m > (id === this.S.gf ? 34 : 46)) this.mood(id, -1); } for (const q of this.S.in.slice()) if (this.now - q.t > 600) { this.S.in = this.S.in.filter((o) => o !== q); this.mood(q.id, -3); } }
    if (this.S.home && this.now > (this.S.giftT || 0)) { if (this.S.giftT && !s.room) { const v = rnd.int(120, 260) * (1 + Math.floor(G.save.lvl / 4)); G.earn(v, `From ${this.who(this.S.home)}`, true); } this.S.giftT = this.now + 420; }
  }
  /** one heart over whoever is waiting for you */
  mark() {
    if (this.heart) return this.heart; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 34); g.beginPath(); g.moveTo(0, 22); g.bezierCurveTo(-34, -4, -22, -28, 0, -12); g.bezierCurveTo(22, -28, 34, -4, 0, 22); g.lineWidth = 7; g.strokeStyle = '#2a0f1c'; g.stroke(); g.fillStyle = PINK; g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = (this.heart = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false }))); m.scale.setScalar(0.72); m.renderOrder = 30; m.visible = false; this.G.gfx.scene.add(m); return m;
  }

  /* ---------- the yellow button ---------- */
  offer() {
    this.sane(); const G = this.G, s = G.sim, P = s.player; if (P.dead || s.stars || G.busy || G.jobs.cur || this.dates.on || (G.foe && !G.foe.dead)) return null; const Q = this.plan, F = s.focus();
    if (Q?.with && Q.T && !s.room && dist(F.x, F.z, Q.T.x, Q.T.z) < (P.car ? 9 : 5)) { if (P.car) return P.car.speed < 7 ? { label: 'Get out', sub: DATES[Q.kind].n, run: () => s.leaveCar() } : null; return { label: DATES[Q.kind].n, sub: `With ${this.who(Q.id)}${DATES[Q.kind].$ ? `. ${money(DATES[Q.kind].$)}` : ''}`, no: G.funds < DATES[Q.kind].$, run: () => this.dates.start(Q.id, Q.kind) }; }
    if (P.car) return null; const p = this.here && !this.here.gone && !s.room ? this.here : this.wife && s.room ? this.wife : null; if (!p || dist(p.x, p.z, P.x, P.z) > (p.near ? 3.6 : 2.9)) return null; const id = p.love, W = woman(id), R = this.of(id);
    if (p.mad) return { label: `Talk to ${W.s}`, sub: "She doesn't look happy", run: () => this.dates.fight(p) }; if (p.date) return { label: DATES[Q?.kind]?.n || 'Talk', sub: `${W.s} is here`, run: () => (this.plan ? this.dates.start(id, this.plan.kind) : this.dates.hub(id, p)) }; if (!R) return { label: 'Talk', sub: W.job, run: () => this.dates.meet(p) }; return { label: `Talk to ${W.s}`, sub: this.feel(id), run: () => this.dates.hub(id, p) };
  }
  /** nothing else to do and you are standing still next to her */
  idle() { const H = this.her, p = H?.p, P = this.G.sim.player; if (!p || p.gone || P.car || this.dates.on) return null; const D = dist(p.x, p.z, P.x, P.z); if (p.down > 0) return D < 2.6 ? { label: 'Help her up', sub: 'She will remember it', run: () => this.up() } : null; if (this.G.sim.stars || this.G.jobs.cur?.kind === 'love' || this.still < 0.7 || D > 2.4 || p.foe) return null; return { label: `Talk to ${H.W.s}`, sub: this.plan ? `On your way: ${DATES[this.plan.kind].n}` : this.feel(H.id), run: () => this.dates.hub(H.id, p) }; }
  /** who the strangers on the sidewalk have something to say to */
  heckle() { const s = this.G.sim, P = s.player, p = s.peds.find((q) => q.role === 'ped' && !q.dead && ['walk', 'idle', 'chat'].includes(q.state) && dist(q.x, q.z, P.x, P.z) < 11 && s.inView(q.x, q.z, -1)); if (p) { this.G.ui.say(p, any(STREET), 2.8); p.h = Math.atan2(P.x - p.x, P.z - p.z); } return !!p; }
  /** what the map shows */
  marks(all) { const L = []; if (!this.open || this.G.jobs.cur) return L; if (this.here) L.push({ x: this.here.x, z: this.here.z, c: PINK, t: '♥' }); const F = this.G.sim.focus(); for (const id in WOMEN) if (this.free(id) && this.here?.love !== id) { const T = this.spot(id); if (all || dist(T.x, T.z, F.x, F.z) < 90) L.push({ x: T.x, z: T.z, c: PINK, t: '♥' }); } return L; }
  /** she lives with you: put her in the room you just walked into */
  room(R) { const id = this.S.home; this.wife = null; if (!id || !R || this.her?.id === id || this.plan?.id === id) return null; const s = this.G.sim, L = R.id === 'loft'; if (!L && R.id !== 'home') return null; const x = R.x + (L ? 0.6 : (R.x0 + R.x1) / 2 - R.x), z = R.z + (L ? -1.4 : (R.z0 + R.z1) / 2 - R.z), q = s.hitStatic(x, z, 0.5); s.freeActor(); const p = this.put(id, { x: x + (q ? q.nx * q.pen : 0), z: z + (q ? q.nz * q.pen : 0), y: 0, room: R, h: 0 }); this.wife = p; if (p) setTimeout(() => { if (!p.gone && this.G.m === 'play') this.G.ui.say(p, words(this.lines(id).home), 2.8); }, 900); return p; }
  /** what to call somebody you just met: a number, and the face she has */
  idOf(p) { return (p.lid ||= idFor(p.actor, rnd.int(1, 9999999))); }
  hood(id) { const T = this.spot(id); return HOODS[hoodOf(T.x, T.z)][0]; }
  /** which gifts she turned out to like or not */
  known(id, k) { const R = this.of(id), W = woman(id); return !R.k.includes(k) ? '' : W.gift === k ? 'loves' : W.nogift === k ? 'hates' : 'likes'; }
  /** would this get an ex to open the door again? */
  moved(id, k) { const W = woman(id); return W.gift === k || (GIFTS[k].v > 9 && W.nogift !== k); }
  give(id, k, far = 1) { const R = this.of(id), W = woman(id), n = R.g[k] || 0, v = GIFTS[k].v; R.g[k] = n + 1; if (!R.k.includes(k)) R.k.push(k); const best = W.gift === k, how = W.nogift === k ? 'meh' : n > 1 ? 'again2' : best ? 'love' : 'like', pts = Math.round((best ? v * 1.8 : how === 'meh' ? -3 : v) * (n > 1 ? 0.4 : n ? 0.7 : 1) * far); this.mood(id, how === 'meh' ? -4 : 6 + v); return { how, n: this.add(id, pts) }; }
}
