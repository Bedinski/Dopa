// Selling on the street. People come to you while you carry, one at a time. Most of them just want some. A few are cops with a
// story, a few would rather have the whole bag. Ask first and they give themselves away. Regulars text you what they need, and a
// corner you hold sells what you leave there.
import { beaten } from './nerve.js';
import { GRADES, GOODS, join, split, ware } from './goods.js';
import { HOODS, hoodOf } from './trade.js';
import { BLOCKS } from './turf.js';
import * as City from './city.js';
import { clamp, dist, money, rnd } from './util.js';
import { fill, moment, pick } from './moment.js';
import { STREET, TEXTS } from './talk.js';

/** the people in your phone. g: what they take. q: the worst they accept. fx: what they pay extra for. at: the rank that gets you their number */
export const REG = {
  skids: { n: 'Skids', h: 'mid', g: 'moss', q: 0, fx: ['bounce', 'gassy'], at: 0, kind: 'punk', c: '#6fe04a' },
  tuna: { n: 'Big Tuna', h: 'docks', g: 'knock', q: 0, fx: ['syrup', 'tough'], at: 0, kind: 'worker', c: '#e8762a' },
  brick: { n: 'Coach Brick', h: 'beach', g: 'eye', q: 1, fx: ['beast', 'giant'], at: 1, kind: 'muscle', c: '#e0432f' },
  kiki: { n: 'Kiki', h: 'beach', g: 'jelly', q: 1, fx: ['float', 'glow'], at: 1, kind: 'party', c: '#ff5fa8' },
  doyle: { n: 'Father Doyle', h: 'park', g: 'moss', q: 2, fx: ['halo', 'glow'], at: 2, kind: 'preacher', c: '#e8e4dc' },
  socks: { n: 'DJ Wet Socks', h: 'old', g: 'snow', q: 1, fx: ['wired', 'thunder'], at: 2, kind: 'busker', c: '#46c8e6' },
  abby: { n: 'Mrs. Abernathy', h: 'centre', g: 'jelly', q: 2, fx: ['glow', 'tiny'], at: 2, o: 'elder', c: '#c98bff' },
  tooth: { n: 'Dr. Goodnight', h: 'mid', g: 'knock', q: 2, fx: ['ghost', 'fresh'], at: 3, o: 'suit', c: '#9ad8ff' },
  marlowe: { n: 'Widow Marlowe', h: 'old', g: 'eye', q: 2, fx: ['dragon', 'spicy'], at: 3, o: 'bob', c: '#b8a0b0' },
  reyes: { n: 'The Councilman', h: 'centre', g: 'snow', q: 3, fx: ['fresh', 'halo'], at: 4, o: 'suit', c: '#d9b872' },
};
export const WAIT = 420, LOVE = 5;
const BUYS = (p) => p.role === 'ped' && !p.dead && !p.gone && !p.room && !p.fly && !p.pin && !p.shop && !p.pal && !p.deal && !p.robbed && !p.mask && !p.lame && !p.high && !p.star && !(p.served > 0) && (p.state === 'walk' || p.state === 'idle') && !['beat', 'vendor', 'jogger', 'dealer', 'corner', 'beggar', 'busker', 'thug'].includes(p.kind);
/** where people meet: the quiet corner of every block, by neighbourhood */
const MEETS = (() => { const o = {}; for (let i = 0; i < City.N; i++) for (let j = 0; j < City.N; j++) { const x = City.cellC(i), z = City.cellC(j); (o[hoodOf(x, z)] ||= []).push(...[[19.4, -19.4], [-19.4, 19.4]].map(([a, b]) => ({ x: x + a, z: z + b }))); } return o; })();

export class Street {
  constructor(G) { this.G = G; this.reset(); }
  reset() { this.next = 5; this.scan = 0; this.orderT = 45; this.till = 0; this.stick = null; this.sale = 0; this.beatT = 15; for (const m of this.met || []) if (m.p && !m.p.gone) { m.p.keep = false; this.G.sim?.removePed(m.p); } this.met = []; }
  get S() { const S = (this.G.save.street ||= {}); S.heat ||= {}; S.love ||= {}; S.orders ||= []; S.stock ||= {}; S.sold ||= 0; return S; }
  get open() { return this.G.trade.open; }
  get h() { const F = this.G.sim.focus(); return hoodOf(F.x, F.z); }
  heat(h = this.h) { return this.S.heat[h] || 0; }
  warm(n, h = this.h) { this.S.heat[h] = clamp((this.S.heat[h] || 0) + n, 0, 1); }
  mood(h = this.h) { const v = this.heat(h); return v < 0.25 ? 'Quiet street' : v < 0.6 ? 'People are talking' : 'Cops know this street'; }
  words(list, w) { const M = moment(this.G), m = { on: M.on, w: { ...M.w, ...w } }, l = pick(list, m); return l === null ? '' : fill(l, m); }
  say(p, k, w, secs = 2.6) { const L = STREET[k], l = this.words(Array.isArray(L) ? L : [...(L[p.kind] || []), ...(L[p.kind] || []), ...(L[p.mood] || []), ...L.any], w); if (l) this.G.ui.say(p, l, secs); }

  /* ---------- who wants some ---------- */
  /** nobody walks up to a gunfight, a job or a man with sirens behind him */
  get calm() { const G = this.G, s = G.sim, P = s.player; return this.open && G.m === 'play' && !s.stars && !s.room && !G.jobs.cur && !P.car && !P.dead && !P.fly && !this.stick && !G.turf.fight && !G.hostage.on && !G.film && !(G.foe && !G.foe.dead) && s.t - (s.shotT ?? -99) > 8; }
  get buyers() { return this.G.sim.peds.filter((p) => p.buy && !p.dead && !p.gone); }
  /** the one in front of you */
  near(r = 3) { const P = this.G.sim.player; if (P.car || P.dead) return null; let b = null, bd = r; for (const p of this.G.sim.peds) if (p.buy && !p.dead && !p.gone && (p.state === 'buy' || p.buy.meet)) { const d = dist(p.x, p.z, P.x, P.z); if (d < bd) { bd = d; b = p; } } return b; }
  /** what they pay for one: all of the quality, half of what the neighbourhood is like, and the mood they are in */
  unit(id, p, h = this.h) { const w = ware(id), G = this.G; return w.worth * (1 + (GOODS[w.g].k[h] - 1) * 0.5) * 1.3 * ({ posh: 1.3, nervous: 1.1, drunk: 1.15, rude: 0.92, tough: 0.95 }[p.mood] || 1) * (G.sim.buff?.dealer || 1); }
  /** somebody makes up their mind. force: cop, thief or real */
  want(p, force) {
    const G = this.G, s = G.sim, S = this.S, L = Object.keys(G.trade.bag).filter((id) => G.trade.bag[id] > 0); if (!L.length) return null; G.life.mood(p); const id = rnd.pick(L), h = this.h, most = Math.min(G.trade.bag[id], 2 + Math.ceil(s.rank / 2) + (p.kind === 'party' ? 1 : 0)), n = rnd.int(1, most);
    const cop = S.sold < 3 ? 0 : 0.04 + this.heat(h) * 0.26, thief = S.sold < 6 || s.rank > 4 || G.folk.has('thug') ? 0 : clamp(0.04 + G.trade.held * 0.004, 0, 0.12) * [1, 1, 0.8, 0.6, 0.35, 0][s.rank] * (s.crew.length ? 0.3 : 1), u = rnd();
    p.buy = { id, n, is: force || (u < cop ? 'cop' : u < cop + thief ? 'thief' : 'real'), v: 0, t: 14, asked: 0 }; p.buy.v = Math.max(5, Math.round(this.unit(id, p, h) * n)); return p.buy;
  }
  /** they come over and say so */
  come(p, force) {
    const G = this.G; if (!this.want(p, force)) return false; const B = p.buy; p.state = 'buy'; p.tgt = null; p.doing = B.is === 'cop' && rnd() < 0.6 ? 'phone' : null; if (B.is === 'cop') G.folk.smell(p); const w = ware(B.id), odd = B.is === 'cop' ? rnd() < 0.7 : B.is === 'thief' ? rnd() < 0.75 : false; B.odd = odd; this.say(p, odd ? B.is : 'want', { g: w.name, n: B.n }, 3.2);
    if (G.dog?.near && B.is !== 'real') G.life.after(1.1, () => { if (p.buy && !p.buy.asked) { G.dog.bark(2); G.ui.say(p, this.words(STREET.dog, { dog: G.save.dog.name }), 2.2); } }); G.tip('street', 'People want what you carry. Stand still and sell with the yellow button.', 6); if (this.S.sold >= 3) G.tip('street2', 'Not sure about somebody? Tap CHECK before you sell. Cops are bad liars.', 7); return true;
  }
  leave(p, flee) { p.buy = null; p.served = 1; p.doing = null; if (p.dead || p.gone) return; if (p.meet) { p.meet = null; p.keep = false; p.home = null; p.lim = null; p.pin = false; } p.tgt = null; if (flee) this.G.life.flee(p); else p.state = 'walk'; }

  /* ---------- buttons ---------- */
  offer() {
    const G = this.G, s = G.sim, P = s.player; if (!this.open || P.car || P.dead || s.room || G.jobs.cur) return null; const K = this.stick; if (K) return { label: 'Hand it over', sub: `They take ${K.n} of ${G.trade.held}`, k: clamp(K.t / 6, 0, 1), run: () => this.robbed() };
    const p = this.near(); if (p?.buy.meet) return this.handOver(p); if (p) { const B = p.buy, w = ware(B.id); if ((G.trade.bag[B.id] || 0) < B.n) return null; return { label: `Sell ${B.n} for ${money(B.v)}`, sub: this.watched() ? 'A cop is watching' : `${w.name}${this.heat() > 0.25 ? `. ${this.mood()}` : ''}`, run: () => this.sell(p) }; }
    const b = G.turf.at; if (b && G.turf.own[b.id] && !G.turf.fight && G.trade.held > 0 && !s.stars && dist(P.x, P.z, b.x, b.z) < 6) { const n = Math.min(G.trade.held, this.room(b)); if (n > 0) return { label: `Leave ${n} here`, sub: 'Your people sell it for you', run: () => this.leaveStock(b) }; }
    const m = G.life.mark; if (this.calm && m && G.trade.held > 0 && BUYS(m) && m.kind !== 'corner' && !m.offered && s.t > (this.sale || 0)) return { label: 'Offer your stuff', sub: 'They might say no', run: () => this.pitch(m) }; return null;
  }
  /** the round buttons for a customer */
  arc(M) { if (!M?.buy || M.buy.meet === 'reg' || M.state === 'held') return null; return [M.buy.asked ? 'bust' : 'check', 'rob']; }
  act(k) { const p = this.near(3.6); if (!p?.buy) return false; if (k === 'check') this.check(p); else if (k === 'bust') this.call(p); else return false; return true; }
  watched() { const s = this.G.sim, P = s.player; return !!s.peds.find((p) => p.kind === 'beat' && p.role === 'ped' && !p.dead && dist(p.x, p.z, P.x, P.z) < 13 && s.los(p.x, p.z, P.x, P.z)); }

  /** you ask somebody who did not ask you */
  pitch(p) {
    const G = this.G; p.offered = 1; this.me('pitch'); p.state = 'idle'; p.t = 4; p.h = Math.atan2(G.sim.player.x - p.x, G.sim.player.z - p.z); const u = rnd(), yes = { nervous: 0.35, posh: 0.45, tough: 0.5, rude: 0.4, friendly: 0.6, drunk: 0.85 }[G.life.mood(p)] + (p.kind === 'party' || p.kind === 'punk' ? 0.25 : 0) + G.sim.rank * 0.04;
    G.life.after(0.9, () => { if (p.dead || p.gone || p.state !== 'idle') return; if (u < yes) { this.come(p, this.S.sold < 3 ? 'real' : undefined); return; } if (p.mood === 'nervous' && u > 0.88) { this.say(p, 'snitch'); this.warm(0.12); G.life.flee(p); return; } this.say(p, 'no', { g: ware(Object.keys(G.trade.bag)[0] || 'moss').name }); p.t = 1.2; });
  }
  me(k) { this.G.ui.say(this.G.sim.player, this.words(STREET.me[k]), 1.8, 'me'); }
  /** one question. A cop always gives something away, a real customer sometimes takes it badly */
  check(p) {
    const B = p.buy, G = this.G; B.asked = 1; B.t = Math.max(B.t, 9); this.me('check'); G.audio.click(); G.life.after(1, () => { if (p.buy !== B || p.dead || p.gone) return; if (B.is === 'real' && p.mood === 'nervous' && !B.meet && rnd() < 0.3) { this.say(p, 'spooked'); this.leave(p); return; } this.say(p, { real: 'clean', cop: 'lie', thief: 'shifty' }[B.is], {}, 3.4); });
  }
  /** you say it to their face */
  call(p) {
    const B = p.buy, G = this.G; this.me('bust'); G.life.after(0.9, () => { if (p.buy !== B || p.dead || p.gone) return; if (B.is === 'cop') { this.say(p, 'blown', {}, 3); this.warm(-0.25); G.respect(3); G.xp(20); G.daily('spot'); G.pop('Cover blown', null, 'hot'); G.audio.star(3); this.close(B); this.leave(p); } else if (B.is === 'thief') { this.say(p, 'caught', {}, 2.6); G.respect(2); G.xp(12); this.close(B); this.leave(p, true); } else { this.say(p, 'insult', {}, 2.8); this.close(B); this.leave(p); } });
  }
  /** a sale: the money, the talk, and now and then the wrong person */
  sell(p) {
    const G = this.G, s = G.sim, P = s.player, B = p.buy, w = ware(B.id), h = this.h; if (!B || (G.trade.bag[B.id] || 0) < B.n) return; P.h = Math.atan2(p.x - P.x, p.z - P.z); p.h = P.h + Math.PI; if (B.is === 'cop') return this.sting(p); if (B.is === 'thief') return this.jump(p);
    this.take(B.id, B.n); this.paid(B.v, B.n, w); this.warm((0.05 + B.n * 0.012) * (w.q === 0 ? 1.3 : 1) * (s.buff?.quiet || 1), h); G.audio.cash(); G.fx.puffs?.(p.x, 1.6, p.z, 3, { r: 0.4, gr: 0.9, b: 0.4, s: 0.12, life: 0.5, up: 1 }); P.act = 0.4; const seen = this.watched(); this.sale = s.t + 1.5;
    if (w.q === 0 && rnd() < 0.24) { p.buy = null; p.served = 1; p.state = 'idle'; p.t = 2; G.life.after(1.1, () => { if (p.dead || p.gone || p.state !== 'idle') return; this.say(p, 'bad', {}, 2.8); if (p.mood === 'tough' || p.mood === 'rude') { p.state = 'fight'; p.t = 9; } else this.leave(p); }); }
    else { this.say(p, w.q > 1 || w.k > 1.6 ? 'great' : 'sold'); this.leave(p); if (w.fx.length ? rnd() < 0.55 : rnd() < 0.18) G.life.after(1.8, () => { if (!p.dead && !p.gone && !p.high && p.state === 'walk') G.drugs.dose(p, B.id); }); if (w.q > 1) this.next = Math.min(this.next, 2.5); } if (seen) G.life.seen(P.x, P.z);
  }
  take(id, n) { const b = this.G.trade.bag; b[id] -= n; if (b[id] <= 0) delete b[id]; if (this.G.trade.paid) delete this.G.trade.paid[id]; }
  paid(v, n, w) { const G = this.G, S = this.S; S.sold += n; G.sim.dirty += v; G.save.stats.earned += v; G.xp(clamp(4 + v / 22, 5, 45)); if (S.sold % 5 < n) G.respect(1); G.daily('street', n); G.pop(`${n} ${w.name}`, v); G.buzz(12); G.store(); }
  close(B) { if (B.order) { const L = this.S.orders, i = L.indexOf(B.order); if (i >= 0) L.splice(i, 1); this.G.phoneApp?.dot(); } }
  /** badge out, gun out, and what you handed over is evidence */
  sting(p) {
    const G = this.G, s = G.sim, B = p.buy; this.take(B.id, Math.min(B.n, G.trade.bag[B.id] || 0)); this.close(B); p.buy = null; p.keep = p.meet ? 14 : p.keep; p.meet = null; p.pin = false; p.doing = null; this.warm(0.3); this.say(p, 'sting', {}, 2.8); G.audio.star(2); G.buzz([60, 40, 60]); p.role = 'cop'; p.w = 'pistol'; p.hp = 55; p.state = 'walk'; p.actor.gun('pistol'); p.cd = 1.4; p.served = 1;
    if (!s.cheat.nocops && s.maxStar > 0) s.setHeat(Math.max(s.heat, this.heat() > 0.85 && s.rank > 2 ? 27 : 11)); G.life.mark = null; G.tip('sting', 'That was a cop. Next time tap CHECK and listen to the answer.', 6);
  }
  /** they want the bag, not a deal */
  jump(p, men = 1 + (this.G.save.lvl > 5 ? 1 : 0)) {
    const G = this.G, s = G.sim, P = s.player, B = p.buy; if (s.rank > 3 && !B.meet && rnd() < 0.5) { this.say(p, 'knows', {}, 3); G.respect(1); this.leave(p, true); return; } this.close(B); p.buy = null; p.keep = true; p.meet = null; p.pin = false; p.doing = null; p.served = 1; p.role = 'gang'; p.cool = true; p.alert = false; p.grp = 'stick'; p.w = 'pistol'; p.actor.gun('pistol'); p.hp = Math.max(p.hp, 40 + G.save.lvl * 2); p.state = 'walk'; const L = [p];
    for (let i = 0; i < men; i++) { const a = P.h + Math.PI + (i ? -1 : 1) * (0.5 + i * 0.3), x = P.x + Math.sin(a) * 5.5, z = P.z + Math.cos(a) * 5.5; if (s.hitStatic(x, z, 0.5)) continue; s.freeActor(); const q = s.addPed({ role: 'gang', outfit: rnd.pick(['hoodie', 'beanie']), x, z, h: a + Math.PI, w: i ? 'shotgun' : 'pistol', hp: 34 + G.save.lvl * 2, grp: 'stick', cool: true, keep: true }); if (q) L.push(q); }
    this.stick = { L, t: 6, n: Math.max(1, Math.ceil(G.trade.held * 0.5)) }; this.say(p, 'stick', {}, 3); G.audio.star(1); G.buzz([80, 40, 80]); s.slowmo(0.35, 0.4); G.life.mark = null; G.tip('stick', 'Hand it over with the yellow button, or shoot first. Drop them and you keep everything.', 7);
  }
  /** no heroics today. They take half and run, and you can still run after them */
  robbed() {
    const G = this.G, K = this.stick; if (!K) return; let n = K.n; const got = {}; for (const id of Object.keys(G.trade.bag).sort((a, b) => ware(b).worth - ware(a).worth)) { const k = Math.min(n, G.trade.bag[id]); if (!k) continue; this.take(id, k); got[id] = k; n -= k; } this.stick = null; this.say(K.L[0], 'took'); G.audio.swish(); G.pop('Robbed', null, 'bad'); G.store();
    K.L.forEach((p, i) => { if (p.dead || p.gone) return; p.role = 'ped'; p.keep = 20; p.grp = null; if (!i) { p.got = got; p.mark = true; } G.life.flee(p); p.t = 14; });
  }
  fight() { const K = this.stick; this.stick = null; for (const p of K.L) if (!p.dead && !p.gone) { p.cool = false; p.alert = true; p.mark = true; p.cd = rnd.range(0.3, 0.8); } }

  /* ---------- orders on the phone ---------- */
  love(id) { return Math.min(LOVE, this.S.love[id] || 0); }
  known() { return Object.keys(REG).filter((id) => this.G.sim.rank >= REG[id].at); }
  /** what an order would get out of your bag, best fit first. Null when you are short */
  fit(o) {
    const G = this.G, R = REG[o.who], L = G.trade.kinds(o.g).filter((id) => split(id).q >= o.q).sort((a, b) => this.each(o, b) - this.each(o, a)); let n = o.n, v = 0; const use = []; for (const id of L) { const k = Math.min(n, G.trade.bag[id]); use.push([id, k]); v += this.each(o, id) * k; n -= k; if (!n) break; } void R; return { have: o.n - n, use: n ? null : use, v: Math.round(v) };
  }
  /** what one of them is worth to this person: quality, what they love, and how long you have known each other */
  each(o, id) { const R = REG[o.who], w = ware(id); return GOODS[o.g].base * GRADES[w.q].k * Math.max(0.6, 1 + (w.k / GRADES[w.q].k - 1) * 0.6 + (R && w.fx.some((f) => R.fx.includes(f)) ? 0.45 : 0)) * 1.75 * (o.is === 'real' ? 1 + this.love(o.who) * 0.07 : 1.8) * (this.G.sim.buff?.dealer || 1); }
  /** the least it can pay, for the message */
  about(o) { return Math.round(this.each(o, join(o.g, o.q)) * o.n); }
  /** a message comes in */
  text(force) {
    const G = this.G, s = G.sim, S = this.S, busy = S.orders.map((o) => o.who), L = this.known().filter((id) => !busy.includes(id)), trap = force === 'cop' || force === 'thief' ? force : S.done >= 3 && !busy.includes('new') && rnd() < 0.16 ? (rnd() < 0.5 ? 'cop' : 'thief') : null; if (!L.length && !trap) return null;
    const who = trap ? 'new' : force && REG[force] ? force : rnd.pick(L), R = REG[who] || { h: rnd.pick(Object.keys(HOODS)), g: rnd.pick(Object.keys(GOODS)), q: 1 }, F = s.focus(), spots = (MEETS[R.h] || MEETS.mid).filter((m) => !s.hitStatic(m.x, m.z, 0.8) && dist(m.x, m.z, F.x, F.z) > 45), at = rnd.pick(spots.length ? spots : MEETS[R.h]), n = clamp(rnd.int(2, 3 + Math.floor(s.rank * 0.8) + Math.floor(this.love(who) / 2)), 2, G.trade.cap - 2);
    const o = { who, g: R.g, n, q: R.q, x: +at.x.toFixed(1), z: +at.z.toFixed(1), left: WAIT, is: trap || 'real' }; o.t = this.words(TEXTS[trap ? 'trap_' + trap : who], { n: String(n), g: GOODS[o.g].name }); S.orders.push(o); G.ui.call(null, REG[who]?.n || 'New number', o.t); G.audio.text(); G.badge(true); G.phoneApp?.dot(); G.tip('order', 'Somebody wants a delivery. Open your phone and tap Burner.', 6); G.store(); return o;
  }
  /** an order somebody is standing around for */
  handOver(p) {
    const o = p.buy.order, f = this.fit(o), g = GOODS[o.g].name; if (!f.use) return { label: `Needs ${o.n} ${g}`, sub: f.have ? `You have ${f.have}` : o.q > 1 ? `${GRADES[o.q].n} or better` : 'You have none', no: true, run: () => 0 };
    return { label: `Hand over ${o.n} for ${money(f.v)}`, sub: this.watched() ? 'A cop is watching' : `${g}${o.who === 'new' ? '. You have never met' : this.heat() > 0.25 ? `. ${this.mood()}` : ''}`, run: () => this.deliver(p) };
  }
  deliver(p) {
    const G = this.G, o = p.buy.order, f = this.fit(o), P = G.sim.player, S = this.S; if (!f.use) return; P.h = Math.atan2(p.x - P.x, p.z - P.z); p.h = P.h + Math.PI; if (G.way?.order) G.way = null; if (o.is === 'cop') { p.buy.id = f.use[0][0]; p.buy.n = f.use[0][1]; const more = G.sim.addPed({ ...this.face('new'), role: 'cop', x: p.x + 2, z: p.z + 2, w: 'pistol', hp: 50 }); if (more) more.cd = 2; return this.sting(p); } if (o.is === 'thief') return this.jump(p, 2);
    const R = REG[o.who], loved = f.use.some(([id]) => ware(id).fx.some((e) => R.fx.includes(e))), better = f.use.some(([id]) => split(id).q > o.q), seen = this.watched(); for (const [id, n] of f.use) this.take(id, n); this.close(p.buy); S.love[o.who] = Math.min(LOVE, (S.love[o.who] || 0) + (loved ? 1 : 0.5) + (better ? 0.25 : 0)); S.done = (S.done || 0) + 1;
    this.paid(f.v, o.n, ware(f.use[0][0])); G.xp(18); G.respect(loved ? 3 : 2); G.daily('deliver'); this.warm(0.06); G.audio.cash(true); this.say(p, loved ? 'great' : 'sold', {}, 3); G.life.after(2.5, () => this.leave(p)); p.buy = null; p.served = 1; if (loved) G.pop('Exactly what they wanted', null, 'hot'); if (seen) G.life.seen(P.x, P.z);
  }
  face(id) { const G = this.G, R = REG[id]; if (R?.kind) return { ...G.life.make(R.kind, { x: 0, z: 0 }), star: null }; return { outfit: R?.o || rnd.pick(['tee', 'cap', 'jacket']), mood: id === 'new' ? 'friendly' : 'posh' }; }
  route(o) { const G = this.G; G.way = { x: o.x, z: o.z, order: true }; G.plan(); G.ui.close(); }

  /* ---------- corners that sell for you ---------- */
  room(b) { const T = this.S.stock[b.id] || {}; return 12 + this.G.sim.rank * 3 - Object.values(T).reduce((a, n) => a + n, 0); }
  leaveStock(b) { const G = this.G, T = (this.S.stock[b.id] ||= {}); let n = Math.min(G.trade.held, this.room(b)); const was = n; for (const id of Object.keys(G.trade.bag)) { const k = Math.min(n, G.trade.bag[id]); if (!k) continue; this.take(id, k); T[id] = (T[id] || 0) + k; n -= k; } G.audio.cash(); G.pop(`${was} on ${b.name}`, null, 'hot'); G.tip('stock', "Your people sell it one by one and pay you every minute. Lose the corner and it's gone.", 7); G.store(); return was; }
  /** one goes every few seconds, on every corner that has some */
  shop(dt) {
    this.shopT = (this.shopT || 0) + dt; if (this.shopT < 11) return; this.shopT = 0; const S = this.S, G = this.G; for (const id in S.stock) { const T = S.stock[id], b = BLOCKS[id]; if (!b || !G.turf.own[id]) { delete S.stock[id]; continue; } const L = Object.keys(T); if (!L.length) { delete S.stock[id]; continue; } const k = rnd.pick(L), w = ware(k), h = hoodOf(b.x, b.z); this.till += w.worth * (1 + (GOODS[w.g].k[h] - 1) * 0.5) * 0.95; if (--T[k] <= 0) delete T[k]; }
  }
  /** once a minute, with the rest of your income */
  collect() { const v = Math.round(this.till); this.till = 0; return v; }
  stocked() { return Object.entries(this.S.stock).map(([id, T]) => [BLOCKS[id], Object.values(T).reduce((a, n) => a + n, 0)]).filter(([b, n]) => b && n > 0); }

  /* ---------- every step ---------- */
  update(dt) {
    const G = this.G, s = G.sim, P = s.player; if (!this.open) return; const S = this.S, F = s.focus(); this.shop(dt); for (const h in S.heat) if ((S.heat[h] -= dt / 300) <= 0) delete S.heat[h];
    for (let i = S.orders.length - 1; i >= 0; i--) if ((S.orders[i].left -= G.jobs.cur ? 0 : dt) <= 0 && !this.met.some((m) => m.o === S.orders[i] && m.p && dist(m.p.x, m.p.z, F.x, F.z) < 14)) { S.orders.splice(i, 1); G.phoneApp?.dot(); }
    if (this.stick) this.heldUp(dt); for (const p of s.peds) {
      if (p.got) { if (p.dead || p.lame || p.out || p.quit) { let n = 0; for (const id in p.got) { G.trade.put(id, p.got[id]); n += p.got[id]; } p.got = null; G.pop(`Got ${n} back`, null, 'hot'); G.audio.win(); G.store(); } else if (p.t < 1) p.t = 3; }
      if (!p.buy) continue; const B = p.buy; if (B.meet) { if (p.dead || p.state === 'flee' || p.state === 'fight' || p.state === 'held' || p.role !== 'ped') { this.close(B); p.buy = null; } continue; } if (p.state !== 'buy' || p.role !== 'ped') { if (p.state !== 'buy') p.buy = null; continue; } const D = dist(p.x, p.z, P.x, P.z); B.t -= dt; if (B.t <= 0 || D > 17 || !this.calm || (G.trade.bag[B.id] || 0) < B.n) { if (D < 6 && B.t <= 0) this.say(p, 'bored'); this.leave(p); continue; }
      if (D > 1.7) { const k = 1.35 / D; p.wx = P.x + (p.x - P.x) * k; p.wz = P.z + (p.z - P.z) * k; } else { p.wx = undefined; p.h = Math.atan2(P.x - p.x, P.z - p.z); if (p.doing === 'phone') p.doing = null; }
    }
    if ((this.scan -= dt) <= 0) { this.scan = 0.4; this.meets(F); if (s.stars || G.jobs.cur || s.room) return; if (this.heat() > 0.55 && (this.beatT -= 0.4) <= 0) { this.beatT = 26; this.patrol(F); } } if (!this.calm) { this.next = Math.max(this.next, 2.5); return; }
    if (!S.met && G.trade.held === 0) S.met = 0; if ((this.orderT -= dt) <= 0) { this.orderT = rnd.range(75, 130) - s.rank * 6; if (S.orders.length < 1 + Math.ceil(s.rank * 0.7)) this.text(); }
    if (G.trade.held > 0 && Math.hypot(P.vx, P.vz) < 5.2 && (this.next -= dt) <= 0) { this.next = rnd.range(4.5, 8) - s.rank * 0.5; if (this.buyers.filter((p) => !p.buy.meet).length || G.action()) return; const L = s.peds.filter((p) => BUYS(p) && dist(p.x, p.z, P.x, P.z) < 13 && dist(p.x, p.z, P.x, P.z) > 2 && s.inView(p.x, p.z, -1) && s.los(p.x, p.z, P.x, P.z)); if (L.length) this.come(rnd.pick(L)); }
  }
  /** somebody has a gun on you and wants the bag */
  heldUp(dt) { const K = this.stick, G = this.G, s = G.sim, P = s.player; K.t -= dt; for (const p of K.L) if (!p.dead && !p.gone) { p.h = Math.atan2(P.x - p.x, P.z - p.z); p.aimT = 0.3; } if (P.dead || !K.L.some((p) => !beaten(p))) { this.stick = null; return; } if (K.t <= 0 || P.car || (P.loud || 0) > s.t - 0.2 || K.L.some((p) => p.dead || p.angry || p.hp < p.hp0 - 1 || p.alert) || dist(P.x, P.z, K.L[0].x, K.L[0].z) > 9) this.fight(); }
  /** more uniforms on a street that has seen too much */
  patrol(F) { const s = this.G.sim; if (s.cheat.nocops || s.peds.some((p) => p.kind === 'beat' && !p.dead && dist(p.x, p.z, F.x, F.z) < 34)) return; for (let i = 0; i < 10; i++) { const a = rnd() * 6.28, r = 22 + (s.wide || 0), x = F.x + Math.sin(a) * r, z = F.z + Math.cos(a) * r; if (s.hitStatic(x, z, 0.6) || s.onScreen(x, z, 1)) continue; s.freeActor(); s.addPed({ ...this.G.life.make('beat', { x, z }), star: null }); return; } }
  /** whoever ordered something stands where they said they would */
  meets(F) {
    const G = this.G, s = G.sim, S = this.S; for (let i = this.met.length - 1; i >= 0; i--) { const m = this.met[i], p = m.p; if (!S.orders.includes(m.o) || p.gone || p.dead || dist(p.x, p.z, F.x, F.z) > 82 || G.jobs.cur) { if (!p.gone && !p.dead && p.buy?.order === m.o) { p.keep = false; if (!s.onScreen(p.x, p.z, 1)) s.removePed(p); else this.leave(p); } this.met.splice(i, 1); } } if (G.jobs.cur || s.room) return;
    for (const o of S.orders) { if (this.met.some((m) => m.o === o)) continue; const d = dist(o.x, o.z, F.x, F.z); if (d > 56 || (!this.fresh && s.onScreen(o.x, o.z, 1))) continue; s.freeActor(); const p = s.addPed({ ...this.face(o.who), home: [o.x, o.z], lim: [o.x, o.x, o.z, o.z], x: o.x, z: o.z, h: rnd() * 6.28, state: 'idle', t: 1e6, pin: true, keep: true, doing: o.is === 'cop' ? 'phone' : rnd.pick(['smoke', 'cross', 'phone']) }); if (!p) continue; p.meet = true; p.mark = null; p.buy = { order: o, meet: o.is === 'real' ? 'reg' : 'new', id: join(o.g, o.q), n: o.n, is: o.is, t: 1e6, asked: 0 }; this.met.push({ o, p }); } this.fresh = false;
  }
}
