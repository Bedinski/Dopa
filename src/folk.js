// People on the street who matter. Regulars with a name, a corner and a memory; strangers who need something right now; and news that is
// true, wherever you hear it. Whatever you do for them, or to them, comes back.
import * as City from './city.js';
import { REGULARS, TIPS, SHORT, HEARD, WANTS, RIDE, AGAIN } from './folktalk.js';
import { DEALERS } from './boost.js';
import { SHOPS } from './shops.js';
import { GOODS, HOODS, MARKETS, hoodOf } from './trade.js';
import { HOMES } from './homes.js';
import { CREWS } from './turf.js';
import { randomLook } from './people.js';
import { beaten, bolt, stand } from './nerve.js';
import { fill, moment, pick } from './moment.js';
import { wheels } from './favors.js';
import { clamp, dist, money, rnd } from './util.js';

const REST = 200, some = (L) => rnd.pick(L), put = (t, w) => t.replace(/\{(\w+)\}/g, (_, k) => w[k] ?? '');
/** somebody new has the corner: other hair, other clothes */
const HEIR = { hair: 0x6a4a34, tone: 0xe8d4c4, dress: 0x9fb4c8 };
const near = (p, P, r) => dist(p.x, p.z, P.x, P.z) < r;
/** who somebody is, if they are anybody */
export const regular = (p) => { const k = p?.star === 'cop' ? 'beat' : p?.star; return p && p.kind && REGULARS[k] ? k : null; };

export class Folk {
  constructor(G) { this.G = G; this.reset(); }
  reset() { this.want = null; this.wait = 18; this.again = 90; this.lazyT = 0; this.weak = null; this.bag = null; this.bargain = null; this.told = []; this.old = null; this.on = []; this.hidT = -99; }
  /** t: how far they trust you, 0 to 2. n: things you did for them. gen: how many of them died on that corner. The rest is what they think of when they see you */
  get S() { const S = (this.G.save.folk ||= {}); S.L ||= {}; S.old ||= []; S.n ||= 0; return S; }
  of(k) { return (this.S.L[k] ||= { t: 0, n: 0 }); }
  has(k, t = 1) { const R = this.S.L[k]; return !!R && !R.wrong && !R.dead && (R.t || 0) >= t; }
  girls(t = 1) { return ['corner1', 'corner2', 'corner3'].some((k) => this.has(k, t)); }
  get now() { return this.G.save.stats.time; }
  say(p, t, secs = 3.2) { if (p && !p.gone && t) this.G.ui.say(p, t, secs); }

  /* ---------- news ---------- */
  /** everything worth knowing at this moment: { id, w: the words, go: what happens when you know it } */
  news() {
    const G = this.G, s = G.sim, L = [], F = s.room && G.outside ? G.outside : s.focus(), mark = (id, p) => { if (!G.way) { G.way = { id, x: p.x, z: p.z }; G.plan(); } }; if (G.jobs.cur) return L;
    if (G.trade.open && !G.trade.rush) { const M = MARKETS.filter((m) => dist(m.x, m.z, F.x, F.z) > 90), have = Object.keys(GOODS).filter((g) => G.trade.bag[g] > 0); if (M.length) { const m = some(M), g = some(have.length ? have : Object.keys(GOODS)); L.push({ id: 'rush', w: { hood: HOODS[m.id][0], good: GOODS[g].name }, go: () => { G.trade.rush = { h: m.id, g, end: s.t + 300 }; } }); } }
    if (G.boost.open && !G.boost.job) { const o = G.boost.S.list[0]; if (o) L.push({ id: 'car', w: { dealer: DEALERS[o.d].name, car: G.boost.title(o), v: money(o.v * G.mult()) }, go: () => G.boost.track(o) }); }
    { const O = Object.keys(SHOPS).filter((k) => G.heist.open(k) && !G.heist.shut(k) && SHOPS[k].safe); if (O.length && !this.S.code) { const k = some(O), p = G.places.find((q) => q.id === k); if (p) L.push({ id: 'shop', w: { shop: SHOPS[k].name }, go: () => { this.S.code = k; mark('code', p); } }); } }
    if (!this.bag) L.push({ id: 'stash', w: {}, go: () => this.stash() });
    if (G.hunch.open) { const m = G.hunch.S.q.find((q) => q.w && q.fix === undefined && q.left > 40); if (m) { const yes = rnd() < 0.5; L.push({ id: 'bet', w: { q: m.q, a: yes ? 'yes' : 'no' }, go: () => { m.fix = yes; } }); } }
    if (G.estate.open) { const O = Object.keys(HOMES).filter((k) => { const H = G.estate.of(k); return !H.own && H.off > 0.6 && !H.tip; }); if (O.length) { const k = some(O); L.push({ id: 'home', w: { home: HOMES[k].n }, go: () => { const H = G.estate.of(k); H.off *= 0.67; H.tip = 1; this.bargain = { id: k, end: s.t + 500 }; mark('bargain', HOMES[k]); } }); } }
    if (G.turf.open && !this.weak) { const b = G.turf.left()[0]; if (b) L.push({ id: 'corner', w: { block: b.name, crew: CREWS[b.crew].name }, go: () => { this.weak = { id: b.id, end: s.t + 420 }; mark('weak', b); } }); }
    if (G.save.story > 1 && this.lazyT < s.t) L.push({ id: 'cops', w: {}, go: () => { this.lazyT = s.t + 300; } });
    if (G.street.open && G.street.S.orders.length < 2 && G.street.known().length > G.street.S.orders.length) L.push({ id: 'order', w: {}, go: () => G.life.after(2.5, () => G.street.text()) }); return L;
  }
  /** one thing they know: what people did not already tell you. want: a kind of news somebody is good at */
  tip(want) { const L = this.news(), W = want && L.find((q) => q.id === want); if (W) return W; const f = L.filter((q) => !this.told.includes(q.id)), O = f.length ? f : L; return O.length ? some(O) : null; }
  /** now you know it */
  learn(q) { this.told.push(q.id); if (this.told.length > 4) this.told.shift(); q.go(); this.S.tips = (this.S.tips || 0) + 1; this.G.track.tick(); const t = { rush: `${q.w.hood} pays double`, car: `${q.w.car} on your map`, shop: `You have the code to ${q.w.shop}`, stash: 'A stash on your map', bet: 'Open Hunch on your phone', home: `${q.w.home} is a third off`, corner: `${q.w.block} is barely guarded`, cops: 'The cops are slow for five minutes', order: 'A customer will text you' }[q.id]; this.G.pop(t, null, 'hot'); this.G.store(); }
  tell(q) { return put(some(TIPS[q.id]), q.w); }
  brief(q) { return put(SHORT[q.id], q.w); }
  /** two people talking, and it is worth listening. Returns the lines and what you know at the end */
  overhear() { const L = this.news().filter((q) => HEARD[q.id] && !this.told.includes(q.id)); if (!L.length) return null; const q = some(L); return { T: some(HEARD[q.id]).map((t) => put(t, q.w)), q }; }
  stash() { const G = this.G, s = G.sim, q = G.infamy.spot(35, 80, true); if (!q) return false; const n = Math.round((160 + G.save.lvl * 32) * rnd.range(0.8, 1.3) / 10) * 10, d = s.drop('cash', q[0], q[1], n, null, { keep: true }); if (rnd() < 0.4) s.drop('item', q[0] + 0.8, q[1], G.find(1), null, { life: 400 }); this.bag = { x: q[0], z: q[1], d, end: s.t + 400 }; if (!G.way) { G.way = { x: q[0], z: q[1], id: 'bag' }; G.plan(); } return true; }
  /** corners somebody told you about have two people on them */
  thin(id, n) { return this.weak?.id === id && this.weak.end > this.G.sim.t ? Math.min(n, 2) : n; }

  /* ---------- regulars ---------- */
  /** is anybody left to stand there as this one, and is that place free */
  free1(id) { const k = id === 'cop' ? 'beat' : id; return !this.G.sim.peds.some((p) => p.star === id && !p.dead && !p.gone) && !((this.S.L[k]?.gen || 0) > 1); }
  look(id) { return this.S.L[id === 'cop' ? 'beat' : id]?.gen ? { hair: 0x4a3222 } : null; }
  title(k) { const R = this.of(k); return !R.met && !R.dead ? REGULARS[k].job : R.dead ? 'Somebody new' : this.ask(k) ? `${this.name(k)}, needs a favor` : R.wrong ? `${this.name(k)}, still angry` : this.name(k); }
  wronged(p) { const k = regular(p); if (!k) return; const R = this.of(k); R.wrong = 1; R.t = Math.max(0, R.t - 1); R.met = 1; }
  died(p) { const k = regular(p); if (!k) return; const R = this.of(k); this.S.L[k] = { t: 0, n: 0, dead: 1, gen: (R.gen || 0) + 1 }; }
  /** something they need, and have not needed from you already today */
  ask(k) { const R = this.of(k), F = REGULARS[k].fav; if (R.wrong || R.dead || R.gen || !R.met || R.t > 1 || this.G.jobs.cur || this.G.save.story < 1 || (R.at !== undefined && this.now - R.at < REST)) return null; const [type, t, thanks] = F[R.n % F.length]; return { type, t, thanks, k }; }
  hello(k, M) { const T = REGULARS[k], R = this.of(k); const L = (q) => pick(q, M, (l) => l[0]) || q[0]; if (R.dead) { delete R.dead; R.met = 1; return T.new[0]; } if (R.wrong) return R.gen ? ['You again. You pay double here.', 'cold', 'cross'] : T.wrong[0]; if (R.gen) return L(T.later); if (!R.met) { R.met = 1; return L(T.first); } if (R.hot) { const h = R.hot; R.hot = 0; return [h, 'laugh', 'up']; } return L(R.t > 0 ? [...T.back, ...T.warm] : T.back); }
  name(k) { const R = this.of(k), T = REGULARS[k]; return R.gen ? T.heir : T.n; }
  price(k, n) { const R = this.of(k); return R.wrong ? n * 2 : n; }
  async talk(p) {
    const G = this.G, k = regular(p), T = REGULARS[k], R = this.of(k), M = moment(G), D = await G.talkTo({ who: p.star, name: this.name(k), c: T.c, npc: p, tint: R.gen ? HEIR : undefined }), bad = R.wrong, [t, mood, pose] = this.hello(k, M); let job = null, shop = false; await D.say('you', fill(t, M), { mood, pose, shot: 'mid' });
    const F = this.ask(k), fresh = R.heard === undefined || this.now - R.heard > (this.has(k, 2) ? 45 : 150), O = [...this.services(p, k, D, () => { shop = true; })];
    if (F) O.push({ t: 'You need anything?', tag: 'Job', say: false, mood: 'think', go: async (E) => { await E.say('you', F.t, { mood: 'worry', shot: 'close' }); await E.ask([{ t: "I'll take care of it.", tag: 'Trust', mood: 'cold', go: async () => { job = F; } }, { t: 'Not today.', mood: 'flat', go: async () => 0 }]); return job ? 0 : 'again'; } });
    if (!bad) O.push({ t: 'What do you hear?', tag: fresh ? 'News' : null, mood: 'think', go: async (E) => { const q = fresh && this.tip({ beggar: this.has(k, 2) && 'shop', biker: this.has(k, 2) && 'car', thug: this.has(k, 2) && 'corner' }[k]); if (!q) { await E.say('you', "Nothing new since last time. Come back later.", { mood: 'tired' }); return 'again'; } R.heard = this.now; await E.say('you', this.tell(q), { mood: 'smirk', shot: 'close' }); this.learn(q); return 'again'; } });
    if (!bad && !R.gen) O.push({ t: T.talk[0], mood: 'think', go: async (E) => { const l = pick(T.talk[1], moment(G)); await E.say('you', l ? fill(l, moment(G)) : 'Long story.', { mood: 'tired' }); return 'again'; } }); if (bad) O.push({ t: 'I came to pay you back.', tag: '$150', no: G.funds < 150, mood: 'cold', go: async (E) => { if (!G.pay(150)) return; delete R.wrong; G.audio.cash(); await E.say('you', "That doesn't make us friends. But okay. We're even.", { mood: 'cold' }); return 'again'; } });
    if (k === 'thug') O.push({ t: 'Get off my street.', tag: G.sim.rank >= 2 ? 'Respect' : 'Fight', mood: 'cold', go: async (E) => { if (G.sim.rank >= 2) { await E.say('you', "Fine. FINE. I'll be back when you're asleep.", { mood: 'scared', pose: 'up' }); G.respect(4); G.life.scatter(p); } else { await E.say('you', "You and what army?", { mood: 'angry' }); this.wronged(p); G.life.turn(p); } } }); if (k === 'beat') O.push({ t: 'Go fuck yourself, officer.', tag: 'Trouble', mood: 'angry', go: async (E) => { await E.say('you', "Four months. Four MONTHS. Hands on the wall!", { mood: 'angry' }); this.wronged(p); G.life.arrest(p); } });
    O.push({ t: 'Later.', say: false, quiet: true }); await D.ask(O.filter(Boolean)); await D.end(); G.store(); if (shop) G.trade.sheet(hoodOf(p.x, p.z)); if (job) this.start(p, { ...job, n: T.n, reg: k });
  }
  /** what each of them does for money */
  services(p, k, D, shop) {
    const G = this.G, s = G.sim, P = s.player, R = this.of(k), free = this.has(k), buy = (t, tag, n, fn) => { const c = free && n && ['vendor', 'dealer', 'corner1', 'corner2', 'corner3', 'biker'].includes(k) ? 0 : this.price(k, n); return { t, tag: `${c ? money(c) : 'Free'} ${tag}`, no: G.funds < c, say: false, go: async () => { if (c && !G.pay(c)) return; if (c) G.audio.cash(); await fn(c); } }; }, you = (t, mood) => D.say('you', t, { mood });
    if (k === 'vendor') return [buy('Hot dog', 'Full health', 12, async () => { P.hp = P.maxHp; await you(some(["Careful, it's hot. Sue me and I'll sue you back.", "Extra onions. Nobody will talk to you for an hour, you look like you need that."]), 'warm'); })];
    if (k === 'dealer') return [s.rage < 1 && buy('Red-eye', 'Rampage', 90, async () => { s.rage = 1; await you("Ten seconds and you'll feel like God with a parking ticket. Don't stand near anybody you like.", 'cold'); }), G.trade.open && !G.jobs.cur && this.has(k, 2) && !(R.gift > this.now - 240) && G.trade.held < G.trade.cap && { t: 'Got something for me?', tag: 'Free', say: false, go: async () => { const n = Math.min(3, G.trade.cap - G.trade.held), g = some(Object.keys(GOODS)); R.gift = this.now; G.trade.put(g, n, 0); G.audio.loot(1); G.pop(`${n} ${GOODS[g].name}`, null, 'hot'); await you("From the good shelf. Sell it, don't take it. My roommate took it. He's still on the roof.", 'smirk'); } }, G.trade.open && !G.jobs.cur && { t: 'Show me the rest.', tag: 'Buy or sell', say: false, go: async () => shop() }];
    if (k.startsWith('corner')) return [buy('Keep me company.', 'Hear a secret', 40, async () => { const q = this.tip(); if (!q) return void (await you("Slow news day. So I'll tell you the truth instead: you need a haircut.", 'smirk')); await you(this.tell(q), 'flirt'); this.learn(q); })];
    if (k === 'beggar') return [buy('Here, take five.', 'What he saw today', 5, async () => { const q = this.tip(); G.respect(1); await you(q ? this.tell(q) : 'Thank you. Quiet day. I counted taxis.', 'warm'); if (q) this.learn(q); })];
    if (k === 'busker') return [buy('Play me something.', 'Respect', 5, async () => { G.respect(2); await you('This one\'s about a man who parks in two spots. It ends badly for him.', 'laugh'); })];
    if (k === 'preacher') { const c = this.has(k, 2) ? 0.04 : 0.1, n = Math.floor(s.dirty); return [free && n > 20 ? { t: 'For the collection plate.', tag: `Clean ${money(n)}, he keeps ${Math.round(c * 100)}%`, say: false, go: async () => { const v = Math.floor(s.dirty * (1 - c)); s.dirty = 0; G.save.bank += v; G.audio.cash(true); G.pop('Clean money', v, 'hot'); await you('The Lord accepts all currencies. It will be in your account by the time I say amen. Amen.', 'smirk'); } } : buy('Pray for me.', 'Respect', 20, async () => { G.respect(3); await you("Lord, watch over this one. Bring a helmet.", 'warm'); })]; }
    if (k === 'muscle') return [free && !s.crew.length ? { t: 'Walk with me.', tag: this.has(k, 2) ? 'Bodyguard, free' : '$100 Bodyguard', no: !this.has(k, 2) && G.funds < 100, say: false, go: async () => { if (!this.has(k, 2) && !G.pay(100)) return; s.callCrew(1, 'fists'); Object.assign(s.crew[0], { outfit: 'muscle', look: p.look, hp: 320 }); await you("Bodyguard! Finally, a job where my body's in the title.", 'laugh'); this.G.life.after(0.3, () => { if (!p.gone && !p.dead) s.removePed(p); }); } } : buy('Arm wrestle you.', 'Win $100', 50, async () => { const win = rnd() < 0.42 + Math.min(0.3, G.save.lvl * 0.03); await you('Elbow down. Three, two, one!', 'angry'); if (win) { G.earn(100, null, true); G.respect(2); } await you(win ? "OW! Okay! That's my good arm! Tell nobody!" : "And down you go. Eat something. Eat ANYTHING.", win ? 'scared' : 'laugh'); })];
    if (k === 'party') return [buy('Next round is on me.', 'Respect', 15, async () => { G.respect(3); await you('SHOTS! For everybody! Who ARE you? I love you!', 'laugh'); })];
    if (k === 'camo') { const n = free ? 40 : 80, two = this.has(k, 2); return [{ ...buy('Got anything loud?', `60 rounds${two ? ', 2 grenades' : ''}`, n, async () => { G.gun('pistol', 60); if (two) G.toss.give('nade', 2); await you(two ? 'Bullets for the first day. Grenades for the second.' : "From my own shelf. If they ask, you found them in a lake.", 'smirk'); }) }]; }
    if (k === 'biker') return [s.nitro < 0.95 && buy('Got any nitrous?', 'Full boost', 40, async () => { s.nitro = 1; await you('Full tank. Straight road, both hands. If you cry, cry quietly.', 'smirk'); })];
    if (k === 'thug') return [buy('Buy yourselves a drink.', 'Respect', 50, async () => { G.respect(4); await you("Huh. The last boss charged US for drinks. Okay. You're all right.", 'warm'); })];
    if (k === 'beat') return [!G.save.favour && buy('For the widows fund.', 'Next star vanishes', free ? 75 : 150, async () => { G.save.favour = s.favour = 1; await you("Very generous. Next time my radio says your name, I'll be in the bathroom.", 'smirk'); })]; return [];
  }
  /** friends who help while the cops are after you: one button, no talking */
  quick(p) {
    const k = regular(p), G = this.G, s = G.sim; if (!k || !s.stars || s.player.car || s.t - this.hidT < 60) return null; const girl = k.startsWith('corner'); if (!(girl ? this.has(k) && s.stars < 4 : k === 'vendor' && this.has(k, 2) && s.stars < 3)) return null;
    return { label: 'Hide', sub: `${this.name(k)} covers for you`, run: () => { this.hidT = s.t; s.setHeat(0); G.audio.cash(); this.say(p, girl ? some(["Officer! He ran that way! No shirt, very fast!", "Nobody here but us, officer. Want company?"]) : 'Get down. Officer! They went that way!', 3.4); } };
  }

  /* ---------- doing something for somebody ---------- */
  /** C: { type, n: who asks, reg: which regular, thanks }. They stay where they are until you are back */
  start(p, C) {
    const G = this.G; if (G.jobs.cur || p.dead || p.gone) return false; this.want = null; p.want = null; p.keep = true; p.state = 'idle'; p.t = 1e6; p.doing = 'phone'; p.wx = undefined; const pin = !!p.pin && !!C.reg, lv = G.save.lvl, pay = { snatch: 160, debt: 300, car: 380, ride: 220, guard: 320, parcel: 300, phone: 260 }[C.type] * (1 + lv * 0.07), who = { p, pin, x: p.x, z: p.z, n: C.n || 'them', look: p.look, outfit: p.outfit, kind: p.kind, star: p.star, reg: C.reg, W: C.W, thanks: C.thanks }; p.pin = true; this.who = who;
    G.jobs.start({ id: 'street', name: C.reg ? `A favor for ${C.n}` : { snatch: 'Stop, thief', debt: 'Money talks', car: 'Custody battle', ride: 'Get me there', guard: 'Closing time', parcel: "Don't open it", phone: 'Delete it' }[C.type], pay: Math.round(pay / 10) * 10, type: C.type, who, run: (J) => this[C.type](J, who, Math.round(pay / 10) * 10) }, 1, 'street'); return true;
  }
  /** back to them with it, or not. Standing still somewhere else offers to keep it */
  *either(J, W, what, v, o = {}) {
    const s = J.sim, P = s.player; let out = null, still = 0; J.target({ x: W.x, z: W.z }, { r: 1.8 }); for (;;) { if (out) break; if (W.p.dead || W.p.gone) { out = 'keep'; break; } const car = o.car, at = dist(P.x, P.z, W.x, W.z) < (car ? 9 : 2.8) && (car ? P.car === car && car.speed < 3 : !P.car); still = (P.car ? P.car.speed < 0.6 : Math.hypot(P.vx, P.vz) < 0.3) && !at ? still + J.dt : 0; J.obj(car && P.car !== car ? 'Get back in the car' : `Take ${what} back to <em>${W.n}</em>`); J.T = car && P.car !== car ? car : { x: W.x, z: W.z };
      J.use = at ? { label: 'Give it back', sub: W.n === 'them' ? "They won't forget it" : `${W.n} will not forget it`, run: () => { out = 'good'; } } : still > 1.2 && (!car || P.car === car) ? { label: o.keep || 'Keep it', sub: `${v ? money(v) + '. ' : ''}${W.n === 'them' ? 'They' : W.n} will not forget that either`, run: () => { out = 'bad'; } } : null; yield; } J.use = null; J.target(null); J.out = out; J.keptV = v; J.paid = out === 'good' ? J.def.pay : 0; if (out !== 'good') { if (v) J.G.earn(v, null, true); }
  }
  /** somebody on the pavement between a and b metres away */
  *place(J, a, b, o) { for (let i = 0; i < 40; i++) { const q = this.G.infamy.spot(a, b, true); if (q) { const p = J.ped({ x: q[0], z: q[1], role: 'ped', kind: null, outfit: 'jacket', look: { ...randomLook(), top: 0x17181c, top2: 0x17181c }, state: 'idle', t: 1e6, pin: true, mood: 'rude', ...o }); if (p) { p.met = true; return p; } } yield; } return null; }
  *snatch(J, W) {
    const G = this.G, s = J.sim, P = s.player, q = G.infamy.spot(9, 16, true) || [W.x + 9, W.z], t = J.ped({ x: q[0], z: q[1], role: 'ped', kind: null, outfit: 'hoodie', look: { ...randomLook(), top: 0x6a6e76, top2: 0x5a5e66, hat: 0x6a6e76 }, mood: 'nervous', state: 'flee', t: 1e3 }); if (!t) return J.fail('They got away.'); t.mark = true; t.met = true; let far = 0; J.obj('Catch the <em>thief</em>');
    for (;;) { J.T = t; const d = dist(t.x, t.z, P.x, P.z); if (t.gone) return J.fail('They got away.'); if (beaten(t) || t.lame || t.out || t.state === 'held' || t.state === 'cower') { if (d < 2.2 && !P.car) break; } else { if (t.state !== 'flee') { t.state = 'flee'; t.t = 1e3; } t.fx = P.x; t.fz = P.z; if (!P.car && d < 1.5) { s.push(P, t); this.say(t, some(['Okay! Take it! TAKE it!', "It's not even heavy! Here!"])); t.state = 'held'; t.t = 9; t.doing = 'hands'; } far = d > 70 ? far + J.dt : 0; if (far > 3) return J.fail('They got away.'); } yield; }
    t.mark = false; G.audio.cash(); const v = Math.round(J.def.pay * 1.7 / 10) * 10; G.pop(W.W?.in || 'You have it', null, 'hot'); if (!t.dead) G.life.after(1, () => t.dead || t.gone || (t.keep = false, t.pin = false, bolt(s, t, P.x, P.z, 9))); yield* this.either(J, W, W.W?.what || 'it', v);
  }
  /** somebody has something, and does not want to give it. One in three fights for it */
  *shake(J, W, o) {
    const G = this.G, s = J.sim, P = s.player, p = yield* this.place(J, 45, 90, o.p); if (!p) return J.fail('They left town.'); p.mark = true; p.nerve = rnd() < 0.35 ? 'fight' : 'freeze'; let spoke = false, t = 0; for (;;) { J.T = p; const d = dist(p.x, p.z, P.x, P.z); if (p.gone) return J.fail('They got away.'); J.obj(d < 9 ? o.do : o.go); if (d < 7 && !spoke && !P.car) { spoke = true; this.say(p, some(o.say), 3.6); t = 1.4; if (p.nerve === 'fight') G.life.after(1.6, () => { if (!p.dead && !p.gone && p.state === 'idle') stand(s, p, 'quiet'); }); }
      if ((p.robbed || p.given) || ((p.dead || p.lame || p.out || p.quit) && d < 2.4 && !P.car)) break; J.use = spoke && !P.car && d < 3 && !['fight', 'held'].includes(p.state) && (t -= J.dt) < 0 && p.nerve !== 'fight' ? { label: o.use, sub: "They're scared already", run: () => { p.given = true; G.life.me('threat'); } } : null; yield; } J.use = null; p.mark = false; G.audio.cash(); if (!p.dead && !p.lame) G.life.after(0.8, () => p.dead || p.gone || (p.pin = false, p.keep = false, bolt(s, p, P.x, P.z, 10))); return p;
  }
  *debt(J, W) { if (!(yield* this.shake(J, W, { p: { outfit: 'jacket' }, go: 'Find the <em>man who owes</em>', do: 'Get the <em>money</em>. Rob him, scare him, your call', use: 'Pay up', say: ["Half! I've got half! Tell them you never found me!", "It's not a debt, it's a disagreement! Okay, it's a debt!"] }))) return; yield* this.either(J, W, 'the money', 900 + this.G.save.lvl * 20); }
  *phone(J, W) { if (!(yield* this.shake(J, W, { p: { doing: 'film' }, go: 'Find the <em>man with the phone</em>', do: 'Get the <em>phone</em>. Rob him, scare him, your call', use: 'Give me the phone', say: ["It's a free country! I can film whoever I want!", 'Smile! You\'re live! Wait, no, no, no.'] }))) return; yield* this.either(J, W, 'the phone', J.def.pay * 2.2, { keep: 'Sell it back' }); }
  *car(J, W) {
    const s = J.sim, P = s.player, C = City.parking.map((q) => ({ ...q, d: dist(q.x, q.z, P.x, P.z) })).filter((q) => q.d > 60 && q.d < 190 && !s.onScreen(q.x, q.z, 6) && !s.cars.some((c) => near(c, q, 6))), q = C.length ? some(C.sort((a, b) => a.d - b.d).slice(0, 8)) : null; if (!q) return J.fail('Somebody already towed it.'); const c = J.car(W.reg === 'beggar' ? 'taxi' : W.reg === 'camo' ? 'pickup' : rnd.pick(['hatch', 'sedan', 'muscle', 'sport']), q.x, q.z, q.a, W.reg === 'corner3' ? { color: 0xff5fb0 } : {}); J.need(() => c.dead, 'The car is scrap now.');
    yield* J.steal(c, 'Take back the <em>car</em>'); if (rnd() < 0.5) { const p = J.ped({ x: q.x + 4, z: q.z + 3, role: 'ped', kind: null, outfit: 'tee', state: 'idle', mood: 'rude' }); if (p) { this.say(p, some(["HEY! That's my car now!", 'I have the papers! I have the PAPERS!'])); stand(s, p, 'quiet'); } } yield* this.either(J, W, 'the car', 0, { car: c, keep: 'Keep the car' }); if (J.out === 'good') { if (P.car === c) s.leaveCar(true); c.hp < c.maxHp * 0.6 && (J.paid = Math.round(J.paid * 0.7)); c.role = 'left'; c.leftT = s.t; } J.own = J.own.filter((o) => o !== c); c.keep = false; c.mark = null; if (P.car === c) c.role = 'player';
  }
  *ride(J, W) {
    const G = this.G, s = J.sim, P = s.player; yield* wheels(J); yield* J.go({ x: W.x, z: W.z }, { r: 8, slow: 4, text: `Pick up <em>${W.n === 'them' ? 'your passenger' : W.n}</em>` }); const c = P.car, o = { look: W.look, outfit: W.outfit, kind: W.kind, mood: W.p.mood }; if (!W.p.gone && !W.p.dead) s.removePed(W.p); let T = null; for (let i = 0; i < 60 && !T; i++) { const q = G.infamy.spot(110, 200, true); if (q) T = { x: q[0], z: q[1] }; } T ||= { x: City.cellC(3), z: City.cellC(3) + 20.8 }; const D = dist(P.x, P.z, T.x, T.z); J.time = D / 6.5 + 14; const full = J.time; let hp = c.hp, half = false, hits = 0; G.ui.say(c, some(RIDE.go), 3); J.target(T, { r: 3 }); J.need(() => c.dead, 'Your passenger wanted to arrive alive.');
    for (;;) { J.obj(P.car === c ? 'Drive. <em>Fast</em>' : 'Get back in the car'); J.T = P.car === c ? T : c; if (c.hp < hp - 6) { hp = c.hp; hits++; G.ui.say(c, some(RIDE.hit), 2.2); } if (!half && dist(c.x, c.z, T.x, T.z) < D * 0.45) { half = true; G.ui.say(c, some(RIDE.half), 2.8); } if (P.car === c && near(c, T, 8) && c.speed < 5) break; yield; } const left = J.time / full; J.time = null; G.ui.timer(null); J.target(null); J.paid = Math.round(J.def.pay * (1 + clamp(left, 0, 0.6)) * Math.max(0.5, 1 - hits * 0.12) / 10) * 10; J.out = 'good'; const a = c.h + Math.PI / 2, p = s.addPed({ ...o, role: 'ped', x: c.x + Math.sin(a) * 2.4, z: c.z + Math.cos(a) * 2.4, state: 'walk' }); if (p) { W.p = p; p.star = W.star; }
  }
  *guard(J, W) {
    const s = J.sim, P = s.player, G = this.G; J.need(() => W.p.dead, 'They got to them first.'); W.p.doing = 'cross'; for (let w = 0; w < 2; w++) { J.target({ x: W.x, z: W.z }, { r: 3 }); let t = w ? 2.5 : 5; while (t > 0) { J.obj(`Stay with <em>${W.n === 'them' ? 'them' : W.n}</em>`); if (dist(P.x, P.z, W.x, W.z) < 14) t -= J.dt; yield; } J.target(null); const q = G.infamy.spot(16, 26, true) || [W.x + 16, W.z], l = J.crew(w ? 2 : 3, q[0], q[1], 2, (i) => ({ grp: 'shake', w: w && !i ? 'pistol' : 'fists', hp: 34 + G.save.lvl * 2, cool: false, alert: true })); this.say(l[0], some(w ? ["You brought a friend? So did we!"] : ["Closing time! You know how this works!", "Who's this? Your grandson?"])); W.p.doing = 'hands'; yield* J.kill(l, 'Run them off'); } J.out = 'good'; J.paid = J.def.pay;
  }
  *parcel(J, W) {
    const G = this.G, s = J.sim, P = s.player, p = yield* this.place(J, 100, 190, { doing: 'cross', mood: 'nervous' }); if (!p) return J.fail('Nobody was there.'); J.need(() => p.dead, 'You were supposed to deliver it, not that.'); let still = 0, open = false; J.target({ x: p.x, z: p.z }, { r: 1.8 }); const amb = rnd() < 0.4 && G.save.lvl > 2 ? dist(P.x, P.z, p.x, p.z) * 0.5 : 0; let hit = false;
    for (;;) { const d = dist(P.x, P.z, p.x, p.z); if (amb && !hit && d < amb && !P.car) { hit = true; const q = G.infamy.spot(8, 14, true); if (q) { const l = J.crew(2, q[0], q[1], 1.5, () => ({ grp: 'box', w: 'fists', hp: 36, cool: false, alert: true })); this.say(l[0], "That box. Give it here!"); } } J.obj(open ? 'Deliver what is left of the <em>parcel</em>' : 'Deliver the <em>parcel</em>. Sealed'); J.T = p; still = !open && (P.car ? P.car.speed < 0.6 : Math.hypot(P.vx, P.vz) < 0.3) && d > 12 ? still + J.dt : 0; J.use = d < 2.8 && !P.car ? { label: 'Hand it over', sub: open ? 'It has been opened' : 'Still sealed', run: () => { J.out = open ? 'bad' : 'good'; } } : still > 1.2 ? { label: 'Open it', sub: 'They said not to', run: () => { open = true; const g = some(Object.keys(GOODS)); if (G.trade.open && rnd() < 0.6) { const n = 3 + Math.floor(rnd() * 3); G.trade.bag[g] = (G.trade.bag[g] || 0) + n; G.pop(`${n} ${GOODS[g].name}`, null, 'hot'); } else G.pop('Cash in a sock', G.earn(J.def.pay * 1.5, null, true), 'hot'); G.audio.loot(1); } } : null; if (J.out) break; yield; }
    J.use = null; J.target(null); this.say(p, open ? some(['This has been opened. THIS HAS BEEN OPENED.', "Half of it's missing! Did you think I wouldn't count?"]) : some(["Sealed. Good. You were never here.", "Finally. You don't want to know. Trust me."])); J.paid = open ? 0 : J.def.pay; J.keptV = open ? 1 : 0;
  }

  /** it is over. good, bad (you kept it) or keep (there was nobody left to give it back to) */
  done(J) {
    this.who = null; const G = this.G, W = J.def.who, p = W.p, good = J.out === 'good', K = W.reg, T = K && REGULARS[K], R = K && this.of(K); this.S.n += good ? 1 : 0; this.free(W); const line = good ? W.thanks || some(W.W?.good || ['Thank you!']) : some(W.W?.bad?.filter(Boolean).length ? W.W.bad : ["You kept it? After everything I told you?"]); if (good && p && !p.gone && !p.dead) { this.say(p, K && T ? W.thanks : line, 4.5); p.actor.play('wave'); p.waveT = 1.4; }
    if (J.paid) { const v = G.earn(J.paid, null, true); G.pop(J.def.name, v, 'hot'); G.audio.win(); } else if (J.out === 'bad') { G.audio.cash(); G.ui.call(null, W.n === 'them' ? 'The one who asked you' : W.n, line); } if (good) { G.respect(8); G.xp(45); if (rnd() < 0.35) G.loot(G.find(1)); } else { G.respect(-3); G.xp(15); }
    if (K) { R.at = this.now; if (good) { R.n++; R.t = Math.min(2, R.t + 1); delete R.hot; const k = T.perk[R.t - 1]; G.life.after(2.6, () => G.ui.call(null, T.n, `You have a friend here now. ${k}.`)); } else if (J.out === 'bad') { R.wrong = 1; R.t = 0; } } else if (J.out === 'good' || J.out === 'bad') { this.S.old.push({ k: good ? 'thanks' : 'sour', at: this.now + rnd.range(150, 260), type: J.def.type, what: W.W?.what || 'money', o: { outfit: W.outfit, look: W.look, kind: null }, v: Math.round(J.def.pay) }); while (this.S.old.length > 8) this.S.old.shift(); } G.store();
  }
  failed(J, why) { this.who = null; const G = this.G, W = J.def.who, K = W.reg; this.free(W); if (K) this.of(K).at = this.now; if (G.m === 'dead') return; G.audio.lose(); G.pop(why, null, 'bad'); if (!W.p.dead && !W.p.gone) this.say(W.p, some(['You had one job.', 'Forget it. Just forget it.'])); }
  free(W) { const p = W.p; if (!p || p.gone || p.dead) return; p.keep = false; if (W.reg) { p.pin = !!W.pin; this.G.life.resume(p); p.talked = this.G.life.t + 4; return; } p.pin = false; p.state = 'walk'; p.tgt = null; p.t = 4; p.doing = null; }

  /* ---------- strangers who need something ---------- */
  /** the button under your thumb: somebody nearby is waving at you */
  offer() { const Q = this.want, P = this.G.sim.player; if (!Q || P.car || this.G.jobs.cur || this.G.runin.cur || !near(Q.p, P, 3)) return null; return { label: 'Help', sub: { snatch: 'They were just robbed', debt: "They're owed money", car: 'They want a car back', ride: 'They need a ride', guard: "They're scared", parcel: 'They need a courier', phone: 'They need a phone gone' }[Q.W.type], run: () => { const p = Q.p; if (this.G.runin.start('want', p)) { const E = this.G.runin.cur; E.W = Q.W; E.on = true; E.t = 0; E.opts = ['want_yes', 'want_no']; this.say(p, Q.line, 5); this.G.audio.click(); } } }; }
  yes(p, W) { const P = this.G.sim.player; this.say(p, some(W.yes), 3); p.h = Math.atan2(P.x - p.x, P.z - p.z); this.start(p, { type: W.type, W }); }
  no(p, W) { this.say(p, some(W.bye), 2.6); this.drop(); }
  drop() { const Q = this.want; this.want = null; if (Q && !Q.p.gone && !Q.p.dead) { Q.p.want = null; this.free({ p: Q.p }); } }
  /** put somebody with a problem in your way */
  need(type) {
    const G = this.G, s = G.sim, P = s.player, W = type ? WANTS.find((w) => w.type === type) : some(WANTS.filter((w) => w.type !== this.last && !(w.type === 'guard' && s.stars))); let p = null, bd = 26; for (const q of s.peds) { if (q.role !== 'ped' || q.kind || !['walk', 'idle'].includes(q.state) || q.dead || q.gone || q.keep || q.pin || q.robbed || q.angry || q.met || q.lame || q.out || q.high || q.star || q.love || q.buy || q.deal || q.fly || q.pal) continue; const d = dist(q.x, q.z, P.x, P.z); if (d > 5 && d < bd) { bd = d; p = q; } } if (!p) return false;
    p.keep = true; p.met = true; p.pin = true; p.state = 'idle'; p.t = 1e6; p.wx = undefined; p.doing = 'argue'; this.last = W.type; this.want = p.want = { p, W, line: some(W.open), end: s.t + 55 }; return true;
  }

  /* ---------- people you met before ---------- */
  back() {
    const G = this.G, i = this.S.old.findIndex((o) => this.now > o.at); if (i < 0) return false; const o = this.S.old[i]; if (o.k === 'sour') { this.S.old.splice(i, 1); G.runin.grudge = { n: Math.max(100, o.v), t: 0, sour: put(some(AGAIN.sour), o), o: { ...o.o, mood: 'tough' } }; return G.runin.start('payback') || true; }
    const p = G.runin.bring({ ...o.o, mood: 'friendly' }); if (!p) return false; this.S.old.splice(i, 1); p.keep = true; p.met = true; p.state = 'meet'; p.t = 30; this.old = { p, o, t: 0 }; return true;
  }
  greet(dt) {
    const Q = this.old, G = this.G, s = G.sim, P = s.player, p = Q.p; Q.t += dt; const d = dist(p.x, p.z, P.x, P.z); if (p.gone || p.dead || Q.t > 22 || s.stars || G.jobs.cur || P.car) { if (!p.gone && !p.dead) { p.keep = false; p.state = 'walk'; p.tgt = null; p.wx = undefined; } this.old = null; return; } if (d > 2.2) { p.wx = P.x; p.wz = P.z; return; } p.wx = undefined; p.h = Math.atan2(P.x - p.x, P.z - p.z); p.actor.play('wave'); p.waveT = 1.2; const q = rnd() < 0.45 && this.tip();
    if (q) { this.say(p, put(AGAIN.told[0], { tip: this.brief(q) }), 5); this.learn(q); } else { this.say(p, put(some(Q.o.type === 'ride' ? AGAIN.ride : AGAIN.thanks), Q.o), 4); const v = Math.round((80 + G.save.lvl * 14) / 10) * 10; s.drop('cash', p.x + Math.sin(p.h) * 0.9, p.z + Math.cos(p.h) * 0.9, v, null, { life: 40 }); if (rnd() < 0.4) s.drop('item', p.x + 0.7, p.z, G.find(1), null, { life: 60 }); } this.old = null; G.life.after(3.5, () => { if (p.gone || p.dead) return; p.keep = false; p.state = 'walk'; p.tgt = null; });
  }

  /** what friends do for your name, and for how women see you */
  get fame() { return this.has('busker', 2) ? 1.2 : this.has('busker') ? 1.1 : 1; }
  get charm() { return this.has('party', 2) ? 1.3 : this.has('party') ? 1.15 : 1; }
  /** a new customer, and he is a cop. Walt has seen a lot of cops */
  smell(p) { if (this.has('beggar')) this.G.life.after(1.4, () => { if (p.buy && !p.gone) this.G.ui.call(null, 'Walt', "That customer's a cop. Look at the shoes. Send him home."); }); }

  /* ---------- every frame ---------- */
  /** who has a mark over their head: whoever needs you, and regulars with something to ask */
  list() { const s = this.G.sim, P = s.player, L = []; if (this.G.jobs.cur || s.room || s.stars) return L; if (this.want) L.push(this.want.p); for (const p of s.peds) { if (L.length > 2) break; if (p.dead || p.state !== 'idle' || p.role !== 'ped' || !p.star || !near(p, P, 24)) continue; const k = regular(p); if (k && this.ask(k)) L.push(p); } return L; }
  update(dt) {
    const G = this.G, s = G.sim, P = s.player; if (this.who && !G.jobs.cur) { this.free(this.who); this.who = null; } if (this.bag && (this.bag.d.taken || !s.pickups.includes(this.bag.d) || s.t > this.bag.end)) { if (s.pickups.includes(this.bag.d)) this.bag.d.keep = false; this.bag = null; } if (this.weak && (s.t > this.weak.end || G.turf.own[this.weak.id])) this.weak = null; if (this.bargain && (s.t > this.bargain.end || G.estate.of(this.bargain.id).own)) this.bargain = null; const Q = this.want;
    if (Q) { const p = Q.p, d = dist(p.x, p.z, P.x, P.z); if (p.dead || p.gone || p.role !== 'ped' || !['idle', 'meet'].includes(p.state) || s.t > Q.end || d > 60 || G.jobs.cur) { if (!G.jobs.cur) this.drop(); this.want = null; } else if (!G.runin.cur) { p.h = Math.atan2(P.x - p.x, P.z - p.z); if (d < 11 && !(Q.hey > s.t)) { Q.hey = s.t + 11; Q.cry ??= ['Hey! Please! Over here!', 'You! Can you help me?', 'Excuse me! Please! Anybody!']; if (Q.cry.length) this.say(p, Q.cry.splice(Math.floor(rnd() * Q.cry.length), 1)[0], 2.4); p.actor.play('wave'); p.waveT = 1.4; } } } if (this.old) this.greet(dt);
    if ((this.mk = (this.mk || 0) - dt) <= 0) { this.mk = 0.3; this.on = this.list(); s.slack = (this.lazyT > s.t ? 2 : 1) * (this.has('beat', 2) ? 1.3 : 1); } if (!G.runin.calm || G.runin.cur || this.want || this.old || G.save.story < 1) return; if ((this.again -= dt) <= 0) { this.again = 30; if (this.back()) this.again = 120; return; } if ((this.wait -= dt) <= 0) this.wait = this.need() ? rnd.range(80, 130) : 5;
  }
}
