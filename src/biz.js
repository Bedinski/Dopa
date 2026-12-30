// Your businesses: walk in, run them, hire somebody to do it for you, sell something worse out of the back. They ring you when it goes wrong.
import * as THREE from 'three';
import { CarRenderer, MODELS } from './cars.js';
import * as City from './city.js';
import { BOSSES, EVENTS, FRONTS, JUNK, LEVEL, MOLES, RAID, ROOM, SIDE, THUGS, seeded } from './firms.js';
import { address, Hall } from './hall.js';
import { GOODS } from './goods.js';
import { randomLook } from './people.js';
import { clamp, dist, money, rnd } from './util.js';

const IDS = Object.keys(FRONTS), { spots } = City, r10 = (v) => Math.round(v / 10) * 10, $ = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const FANS = { arcade: ['tee', 'hoodie', 'cap', 'punk'], diner: ['tee', 'elder', 'bun', 'docker'], laundry: ['bun', 'elder', 'tee', 'bob'], gym: ['muscle', 'tee', 'muscle', 'cap'], cabs: ['cap', 'loud', 'tee', 'elder'], cargo: ['docker', 'docker', 'beanie', 'docker'] };
const CHAT = { arcade: ['This machine owes me forty bucks.', "I'm forty-one. My wife thinks I'm at work.", "It tilted! I didn't touch it!"], diner: ['The menu says fish. Is it fish?', 'How old is this coffee? Be honest.', "I come here to park. The food's extra."], laundry: ['Thirty years old and I shrank everything I own.', "I've got one shirt, so I'm waiting for it.", 'What gets blood out? Asking for my brother.'], gym: ['Eleven. Twelve. Fuck. Eleven.', 'Are you using that, or texting on it?', 'I pulled something. Did anybody see?'], cabs: ['Your driver asked ME for directions.', "Forty minutes I've been waiting. Forty!", 'I left my phone in number nineteen.'], cargo: ["That one's heavier than the paper says.", "Don't sign anything. Trust me on that.", "We don't open those. Boss's orders."] };
const STUCK = 170, REPS = 3;

export class Biz extends Hall {
  constructor(G) { super(G, 'biz', 17); this.id = 'arcade'; this.t = 0; this.fresh = 0; this.at = null; this.wait = 150; for (const k of IDS) { const f = FRONTS[k]; if (f.at) Object.assign(f, address({ at: f.at })); } }
  get S() { return (this.G.save.biz ||= { L: {} }); }
  of(k) { return (this.S.L[k] ||= { side: 0 }); }
  get mine() { return IDS.filter((k) => this.G.save.fronts[k]); }
  get name() { return FRONTS[this.id].name; }
  spot(k) { const f = FRONTS[k]; return f.at ? f : { x: spots[k][0], z: spots[k][1], out: [0, 1.2] }; }
  lvl(k) { return clamp(this.G.save.fronts[k] | 0, 0, 3); }
  boss(k) { return BOSSES[this.of(k).boss]; }
  /** what a minute of it is worth. bare: on a normal day */
  inc(k, bare) { const B = this.of(k); if (!this.lvl(k)) return 0; const v = FRONTS[k].inc * LEVEL[this.lvl(k)].k * SIDE[B.side || 0].k * (this.boss(k)?.k || 1) * (1 + (this.G.sim.buff?.biz || 0)); return Math.round(bare ? v : B.shut > 0 ? 0 : v * (B.boost > 0 ? 1.5 : 1)); }
  /** minutes until the price is back in your pocket */
  back(k) { return Math.round(FRONTS[k].cost / FRONTS[k].inc); }
  get income() { return this.mine.reduce((a, k) => a + this.inc(k), 0); }
  get news() { return this.mine.filter((k) => this.of(k).ev || this.of(k).hit).length; }
  fee(k, b) { return r10(FRONTS[k].cost * BOSSES[b].fee); }
  up(k) { const l = this.lvl(k); return l < 3 ? r10(FRONTS[k].cost * LEVEL[l].up) : null; }

  /* ---------- the door ---------- */
  place(add) { for (const k of IDS) if (FRONTS[k].at) add({ x: FRONTS[k].x, z: FRONTS[k].z, r: 3.2, r0: 1.1, h: 1.1, c: 0xe9c46a, id: k, t: '$', biz: k, act: () => this.G.front(k) }); }
  door(k) {
    const G = this.G, s = G.sim, f = FRONTS[k]; if (!G.save.fronts[k]) return { label: `Buy ${f.name} ${money(f.cost)}`, sub: `${money(f.inc)} a minute. Pays for itself in ${this.back(k)} minutes`, no: G.funds < f.cost, run: () => this.buy(k) };
    if (s.dirty >= 1) return { label: `Bank ${money(s.dirty)}`, sub: s.stars ? 'Lose the cops first' : k === 'laundry' ? 'Comes out 10% bigger' : f.name, no: s.stars > 0, run: () => G.bankIt(k) }; if (k === 'club' && s.room) return { label: 'Run the club', sub: `${money(this.inc(k))} a minute`, run: () => this.sheet(k) };
    return G.jobs.cur || (s.stars && s.seen) ? null : { label: 'Go in', sub: this.of(k).hit ? 'Somebody is wrecking it!' : f.name, run: () => { this.id = k; G.enter('biz'); } };
  }
  buy(k) { const G = this.G, f = FRONTS[k]; if (G.save.fronts[k] || !G.pay(f.cost)) return; G.save.fronts[k] = 1; this.of(k); G.fit(); G.audio.win(); G.ui.big('Yours', `${f.name}. ${f.perk}`, 'good', [], 2.6); G.respect(110); G.bet('biz'); G.store(); G.checkWin(); }
  exit() { const p = this.spot(this.id); return { x: p.x + p.out[0], z: p.z + p.out[1] }; }

  /* ---------- inside ---------- */
  build() { const k = this.id, L = this.lvl(k), Q = ROOM[k]; return this.put(Q.w, Q.d, (kit) => { Q.draw(kit, L, seeded(k)); return {}; }, Q.light(L), (R) => { this.shown = Q.cars ? Q.cars(L).map(([m, x, z, h, color], i) => ({ model: MODELS[m], color, look: 0, up: 0, own: 'biz' + i, x: R.x + x, y: 0, z: R.z + z, h, pitch: 0, roll: 0, spin: 0.3, steerVis: 0.2, susp: 0, gy: 0, air: 0, burnt: 0, vis: true, lights: true })) : null; if (!this.shown) return; if (!this.hold) { this.hold = new THREE.Group(); this.cr = new CarRenderer(this.hold, 8); } R.group.add(this.hold); this.fresh = 3; }); }
  strike() { this.hold?.removeFromParent(); super.strike(); }
  arrive() { this.staff(); this.said = 2; const H = this.of(this.id); if (H.hit) { delete H.hit; this.brawl(2 + this.lvl(this.id), 'thugs', { at: ROOM[this.id].do, say: ['This your place? It was nicer before us.', "You didn't pay for protection. This is why.", 'Oh good, the owner. We were getting bored.'], w: 'pistol' }); } }
  staff() {
    const k = this.id, Q = ROOM[k], B = this.boss(k), L = this.lvl(k), n = Math.min(Q.crowd.length, L + 1 + (this.of(k).boost > 0 ? 1 : 0)); this.clerk = B ? this.npc(...Q.bossAt, B.outfit, { ...randomLook(), ...(B.outfit === 'suit' ? {} : { top: 0x2f5fb8 }) }, { boss: true }) : null; if (this.of(k).shut > 0) return;
    for (let i = 0; i < n; i++) this.npc(...Q.crowd[i], rnd.pick(FANS[k]), randomLook(), { still: true, fan: true, ...(k === 'gym' && i % 2 ? { dance: 0.5 } : {}) });
  }
  again() { for (const p of this.men.slice()) if (!p.house) this.G.sim.removePed(p); this.men = this.men.filter((p) => p.house); this.staff(); }
  act() {
    const G = this.G, P = G.sim.player, R = this.R, k = this.id, Q = ROOM[k], near = ([x, z]) => dist(P.x, P.z, R.x + x, R.z + z); if (R.brawl) return null; const a = near(Q.desk), b = near(Q.do);
    if (b < 1.7 && b <= a) { const o = this.can(k); return { label: FRONTS[k].do, sub: o.s, no: o.no, run: () => this.play(k) }; } if (a < 1.9) return { label: 'Run the place', sub: `${money(this.inc(k))} a minute`, run: () => this.sheet(k) }; return null;
  }
  /** the thing you can only do by being here */
  can(k) {
    const G = this.G, s = G.sim, P = s.player, B = this.of(k); if (B.shut > 0 && k !== 'laundry') return { no: true, s: `Closed for ${Math.ceil(B.shut)} more minutes` };
    return { arcade: () => ({ s: this.S.best ? `Cop Whacker. Best: ${this.S.best}` : 'Cop Whacker. Hit the cops, spare Grandma' }), diner: () => ({ s: P.hp < P.maxHp ? 'Full health, on the house' : 'Your health is already full', no: P.hp >= P.maxHp }), laundry: () => ({ s: s.dirty >= 1 ? `${money(s.dirty)} goes in, ${money(s.dirty * 1.1)} comes out` : 'You have no dirty cash on you', no: s.dirty < 1 || s.stars > 0 }), gym: () => { const g = this.S.gain || 0, w = this.rest; return { s: g >= 20 ? '20 of 20. This is as strong as it makes you' : w > 0 ? `Everything hurts. ${Math.ceil(w / 60)} more minutes` : `+2 health forever. ${g} of 20 so far`, no: g >= 20 || w > 0 }; }, club: () => ({ s: "Costs $200. They'll remember it", no: G.funds < 200 }), cabs: () => ({ s: 'Anywhere in the city, free', no: s.stars > 0 || !!G.jobs.cur }), cargo: () => ({ s: B.crate >= 1 ? `${Math.floor(B.crate)} waiting. Nobody will miss them` : 'Nothing yet. One comes in every five minutes', no: !(B.crate >= 1) }) }[k]();
  }
  get rest() { return Math.max(0, (this.S.lift || 0) - this.G.save.stats.time); }
  play(k) {
    const G = this.G, s = G.sim, P = s.player; if (this.can(k).no) return; if (k === 'arcade') return this.whack(); if (k === 'gym') return this.lift(); if (k === 'cabs') return this.cab(); if (k === 'laundry') return G.bankIt(k);
    if (k === 'diner') { P.hp = P.maxHp; G.audio.gib(); G.pop(rnd.pick(['Full health. It was mostly fish', 'Full health. Extra crunchy', 'Full health. Skip the coffee']), null, 'hot'); return; } if (k === 'club') { G.pay(200); G.xp(45); G.respect(4); G.audio.win(); for (const p of G.cast || []) if (p?.dance) { G.ui.say(p, rnd.pick(['Drinks are on the boss!', 'To whoever is paying for this!', 'Then make mine a double!']), 2.4); break; } return; }
    const B = this.of(k); B.crate -= 1; G.audio.crash(); G.fx.puffs(this.R.x + 2, 0.8, this.R.z - 0.6, 12, { r: 0.75, gr: 0.6, b: 0.4, s1: 1.8 }); this.crack(); G.store();
  }
  /** what was in the box */
  crack() { const G = this.G, q = rnd(); G.buzz([20, 30, 50]); if (q < 0.34) { G.loot(G.find(1)); return 'gear'; } if (q < 0.6) { const id = rnd.pick(Object.keys(GOODS)), n = rnd.int(2, 5); G.drugs.add(id, n); G.pop(`${GOODS[id].name} x${n}`, null, 'hot'); return 'goods'; } if (q < 0.86) { const n = rnd.int(18, 60) * 10 * (1 + G.sim.rank * 0.3) | 0; G.earn(n); G.pop('Cash, vacuum packed', n, 'hot'); return 'cash'; } G.xp(30); G.pop(rnd.pick(JUNK), null, 'hot'); return 'junk'; }

  /* ---------- running it ---------- */
  sheet(k) { const G = this.G; G.mode('pause'); G.audio.ui(); this.pickBoss = false; G.ui.sheet(FRONTS[k].name, (b) => this.panel(b, k), () => { if (G.m === 'pause') G.mode('play'); }, { cls: 'biz' }); }
  panel(b, k) {
    const G = this.G, ui = G.ui, B = this.of(k), l = this.lvl(k), c = this.up(k), E = this.boss(k); if (B.ev) this.asks(b, k); else this.tale(b, k);
    if (this.pickBoss) { ui.text(b, 'Who gets the keys?'); for (const q in BOSSES) if (q !== B.boss) { const f = this.fee(k, q); ui.row(b, BOSSES[q].n, BOSSES[q].s, f ? money(f) : 'Free', G.funds < f ? null : () => { this.hire(k, q); this.pickBoss = false; ui.refresh(); }, G.funds < f ? 'no' : ''); } ui.row(b, 'Never mind', '', '', () => { this.pickBoss = false; ui.refresh(); }); return; }
    const top = $('div', 'take'); top.append($('b', '', money(this.inc(k))), $('span', '', B.shut > 0 ? `Closed for ${Math.ceil(B.shut)} more minutes` : B.boost > 0 ? `a minute, busy for ${Math.ceil(B.boost)} more` : 'a minute'), $('i', '', FRONTS[k].perk), this.score(k)); b.append(top);
    if (c) ui.row(b, `Make it ${LEVEL[l + 1].n.toLowerCase()}`, `It is ${LEVEL[l].n.toLowerCase()} now. ${money(Math.round(this.inc(k, true) * LEVEL[l + 1].k / LEVEL[l].k))} a minute`, money(c), G.funds < c ? null : () => { this.upgrade(k); ui.refresh(); }, G.funds < c ? 'no' : 'hot'); else ui.row(b, 'Famous', 'As good as it gets', '★', null);
    ui.row(b, E ? E.n : 'Hire a manager', E ? E.s : 'They earn you more, each in their own way', E ? 'Change' : 'Pick', () => { this.pickBoss = true; ui.refresh(); }, E ? '' : 'hot'); ui.text(b, 'What do you sell here?'); const T = $('div', 'side'); FRONTS[k].side.forEach((t, i) => { const q = $('button', (B.side || 0) === i ? 'on' : '', t); q.append($('small', '', SIDE[i].s)); q.onclick = () => { B.side = i; G.audio.click(); G.store(); ui.refresh(); }; T.append(q); }); b.append(T); if (k === 'club') { const o = this.can(k); ui.row(b, FRONTS[k].do, o.s, '$200', o.no ? null : () => { ui.close(); this.play(k); }, o.no ? 'no' : ''); }
  }
  /** how far it is along to paying for itself, and how much it made after that */
  score(k) { const f = FRONTS[k], v = this.of(k).paid || 0, d = $('div', 'back'), i = $('i'); i.style.width = `${Math.min(100, v / f.cost * 100)}%`; d.append(i, $('small', '', v < f.cost ? `Earned ${money(v)} of the ${money(f.cost)} you paid` : `All profit now. ${money(v)} so far`)); return d; }
  upgrade(k) { const G = this.G, c = this.up(k); if (!c || !G.pay(c)) return false; G.save.fronts[k] = this.lvl(k) + 1; G.audio.win(); G.xp(30 + c / 100); G.respect(12); G.pop(`${FRONTS[k].name} is ${LEVEL[this.lvl(k)].n.toLowerCase()}`, null, 'hot'); if (this.id === k) this.refit(); G.store(); return true; }
  hire(k, b) { const G = this.G, f = this.fee(k, b); if (f && !G.pay(f)) return false; this.of(k).boss = b; G.audio.cash(true); if (this.id === k) this.refit(); G.store(); return true; }

  /* ---------- the phone ---------- */
  /** the question of the day, with two answers */
  asks(b, k) {
    const G = this.G, B = this.of(k), E = this.ask(k); b.append($('p', 'say', `“${E.t}”`)); const A = $('div', 'yn'); for (const [t, s, o, y] of E.a) { const x = $('button', y ? 'yes' : '', t); x.append($('small', '', s)); x.onclick = () => { G.audio.click(); B.ev = null; this.told = null; G.pop(this.hit(k, o), null, 'hot'); G.store(); G.badge(); G.ui.refresh(); }; A.append(x); } b.append(A);
  }
  /** what came of your answer, for as long as you are still looking at it */
  tale(b, k) { const q = this.told; if (q && q.k === k && Math.abs(this.G.sim.t - q.at) < 0.5) b.append($('p', 'say', q.t)); }
  ask(k) {
    const e = this.of(k).ev, m = this.inc(k, true), say = (o) => (o.odds ? `${Math.round(o.odds * 100)}%: ${say(o.win)}. Or: ${say(o.lose).replace(/^./, (c) => c.toLowerCase())}` : [o.pay && `Costs ${money(o.pay * m)}`, o.get && `Makes ${money(o.get * m)}`, o.loot && 'Something good', o.boost && `Busy for ${o.boost} minutes`, o.shut && `Closed for ${o.shut} minutes`, o.rep && (o.rep > 0 ? 'More respect' : 'Less respect'), o.heat && 'The cops hear about it'].filter(Boolean).map((v, i) => (i ? v[0].toLowerCase() + v.slice(1) : v)).join(', ') || 'Nothing happens');
    if (e.k === 'raid') { const o = { pay: 3, t: 'They counted it, shook your hand, and forgot the address.' }, p = { odds: 0.5, win: { rep: 5, t: 'They found an empty room and a very clean toilet. Everybody heard.' }, lose: { shut: 5, heat: 10, t: 'The toilet clogged. They closed the place and called it in.' } }; return { t: RAID[e.i % RAID.length].replace('{n}', FRONTS[k].name), a: [['Bribe them', say(o), o, 1], ['Flush everything', say(p), p]] }; } const q = EVENTS[k][e.i % 3]; return { t: q[0], a: [[q[1], say(q[2]), q[2], 1], [q[3], say(q[4]), q[4]]] };
  }
  /** carries out one answer, returns what to say about it */
  hit(k, o) {
    const G = this.G, B = this.of(k), m = this.inc(k, true); if (o.odds) { const w = rnd() < o.odds; if (!w) G.audio.fart(); return this.hit(k, w ? o.win : o.lose); } if (o.t) this.told = { k, t: o.t, at: G.sim.t }; const out = []; if (o.pay) { const n = Math.min(G.funds, o.pay * m); G.pay(n); out.push(`-${money(n)}`); } if (o.get) { G.save.bank += o.get * m; G.audio.cash(true); out.push(`+${money(o.get * m)}`); } if (o.boost) { B.boost = (B.boost || 0) + o.boost; out.push(`Busy for ${o.boost} minutes`); } if (o.shut) { B.shut = Math.max(B.shut || 0, o.shut); out.push(`Closed for ${o.shut} minutes`); }
    if (o.rep) { if (o.rep > 0) G.respect(o.rep); else G.save.rep = Math.max(0, G.save.rep + o.rep); if (!out.length) out.push(o.rep > 0 ? 'More respect' : 'Less respect'); } if (o.heat && !G.sim.room) G.sim.setHeat(Math.max(G.sim.heat, o.heat)); if (o.loot) { G.loot(G.find(2)); out.push('Something good'); } G.xp(12); return out.join('. ') || 'Fine';
  }
  app(b) {
    const G = this.G, ui = G.ui, mine = this.mine; this.fresh = 0; if (this.at) { const k = this.at; ui.row(b, '‹ All businesses', '', '', () => { this.at = null; this.pickBoss = false; ui.refresh(); }); b.append($('h3', '', FRONTS[k].name)); return this.panel(b, k); } if (G.save.fronts.cabs) { const o = this.can('cabs'); ui.row(b, 'Call a cab', o.no ? 'Not while people are chasing you' : 'Anywhere in the city, free', 'Go', o.no ? null : () => this.cab(), o.no ? 'no' : 'hot'); }
    for (const k of mine) { const B = this.of(k), d = $('div', 'bet home'), top = $('div', 'top'), q = $('p'), r = $('div', 'odds'); q.append($('b', '', FRONTS[k].name), $('small', '', B.hit ? 'Somebody is wrecking it! Go there' : B.shut > 0 ? `Closed for ${Math.ceil(B.shut)} more minutes` : `${LEVEL[this.lvl(k)].n}. ${this.boss(k)?.n || 'Nobody is in charge'}`)); r.append($('b', '', money(this.inc(k))), $('i', B.boost > 0 ? 'up' : '', B.boost > 0 ? '▲ busy' : 'a minute')); top.append(q, r); d.append(top); if (B.ev) this.asks(d, k); else this.tale(d, k); const A = $('div', 'yn'); for (const [t, s, f, c] of [['Go', B.hit ? 'Bring something heavy' : 'Set a route', () => this.route(k), B.hit ? 'yes' : ''], ['Run it', 'Upgrades, manager, goods', () => { this.at = k; this.pickBoss = false; ui.refresh(); document.querySelector('#sheet .scroll').scrollTop = 0; }]]) { const x = $('button', c || '', t); x.append($('small', '', s)); x.onclick = () => { G.audio.click(); f(); }; A.append(x); } d.append(A); b.append(d); }
    const L = IDS.filter((k) => !G.save.fronts[k]); if (L.length) ui.text(b, mine.length ? 'Still for sale' : "Buy one and it pays you every minute, even while you're not playing. Tap to go there."); for (const k of L) { const f = FRONTS[k]; ui.row(b, f.name, `${money(f.inc)} a minute. ${f.perk}`, money(f.cost), () => this.route(k), G.funds < f.cost ? 'dear' : ''); }
  }
  route(k) { const G = this.G, p = this.spot(k); G.way = { x: p.x, z: p.z, n: FRONTS[k].name }; G.plan(); G.ui.close(); G.pop('Route set', null, 'hot'); }

  /* ---------- time passes ---------- */
  /** once a minute */
  collect() {
    let v = 0; const G = this.G; for (const k of this.mine) { const B = this.of(k), E = this.boss(k); let n = this.inc(k); if (E?.steal && rnd() < E.steal) { n = Math.round(n * 0.5); this.ring(k, 'Half the money is gone from the till. Uncle Sal says he only borrowed it.', true); } v += n; { const c = FRONTS[k].cost, p = B.paid || 0; B.paid = p + n; if (p < c && B.paid >= c) this.ring(k, `It made back every dollar you paid. From here on it's all profit.`); } if (B.boost > 0) B.boost = Math.max(0, B.boost - 1); if (B.shut > 0) B.shut = Math.max(0, B.shut - 1); if (k === 'cargo') B.crate = Math.min(3, (B.crate || 0) + 0.2); if (G.jobs.cur || B.ev || B.hit) continue; const R = SIDE[B.side || 0].raid * (E?.clean ? 0.3 : 1); if (R && rnd() < R) { B.ev = { k: 'raid', i: rnd.int(0, 2), left: STUCK }; this.ring(k, this.ask(k).t); } } return v;
  }
  ring(k, text, quiet) { this.fresh++; this.G.badge(); if (!quiet) this.G.ring(FRONTS[k].name, text); }
  update(dt) {
    if (this.fresh > 0 && this.shown && this.R) { this.fresh--; this.cr.sync(this.shown, this.G.gfx.camera, 0.1, this.G.sim.t); this.G.gfx.sun.shadow.needsUpdate = true; }
    const G = this.G; if ((this.t += dt) > 1) { this.beat(this.t); this.t = 0; } if (!this.R || G.sim.room !== this.R) return; if (this.won) { const k = this.id; this.peace('Still yours', 'And now they know it'); G.respect(10); const n = this.inc(k, true) * 3; G.earn(n); G.pop('Their wallets', n, 'hot'); this.of(k).boost = (this.of(k).boost || 0) + 2; G.store(); }
    if (this.R.brawl || (this.said -= dt) > 0 || G.ui.talking()) return; this.said = rnd.range(7, 12); const E = this.boss(this.id), f = this.men.filter((p) => p.fan); if (this.clerk && rnd() < 0.55) G.ui.say(this.clerk, rnd.pick(E.say), 3); else if (f.length) G.ui.say(rnd.pick(f), rnd.pick(CHAT[this.id]), 3);
  }
  beat(e) {
    const G = this.G, L = this.mine; if (!L.length || G.jobs.cur) return; for (const k of L) { const B = this.of(k); if (B.ev && (B.ev.left -= e) < 0) { const raid = B.ev.k === 'raid'; B.ev = null; if (raid) B.shut = Math.max(B.shut || 0, 4); this.ring(k, raid ? "You never answered, so they raided the place. We're closed for four minutes." : 'Never mind. We handled it without you.', !raid); } if (B.hit && (B.hit.left -= e) < 0) { delete B.hit; B.shut = Math.max(B.shut || 0, 5); this.ring(k, "Nobody came, so they wrecked the place. We're closed for five minutes to clean up."); } }
    if (G.sim.room || G.sim.stars || L.some((k) => this.of(k).ev || this.of(k).hit)) return; if ((this.wait -= e * (0.6 + L.length * 0.25)) > 0) return; const k = rnd.pick(L), B = this.of(k), E = this.boss(k); this.wait = rnd.range(260, 420) / (E?.ev || 1); if (!E?.safe && G.sim.tier < 5 && k !== 'club' && G.save.story > 3 && rnd() < 0.3) { B.hit = { left: STUCK }; this.ring(k, rnd.pick(THUGS).replaceAll('{n}', FRONTS[k].name)); } else { B.ev = { k: 'day', i: rnd.int(0, 2), left: STUCK * 2 }; this.ring(k, this.ask(k).t); }
  }

  /* ---------- a cab ---------- */
  cab() {
    const G = this.G, go = [['Home', G.estate.nest || { x: spots.loft[0] + 2, z: spots.loft[1] + 2 }]], c = G.contact(), T = G.goal(); if (T && !G.jobs.cur) go.unshift(['Where the arrow points', T]); if (c) go.unshift(['Your next job', c]); for (const k of this.mine) go.push([FRONTS[k].name, this.spot(k)]); go.push(['The garage', { x: spots.garage[0], z: spots.garage[1] }], ["Ammo's", { x: spots.ammoDoor[0], z: spots.ammoDoor[1] }], ['The casino', { x: spots.casino[0], z: spots.casino[1] }], ['The beach', { x: spots.beach[0], z: spots.beach[1] }]);
    G.mode('pause'); G.ui.sheet('Where to?', (b) => { for (const [n, p] of go) G.ui.row(b, n, '', 'Go', () => { G.ui.close(); this.ride(p); }); }, () => { if (G.m === 'pause') G.mode('play'); }, { cls: 'biz' });
  }
  async ride(p) {
    const G = this.G, s = G.sim, P = s.player; if (G.busy) return; G.busy = true; G.mode('cut'); G.audio.door(); await G.ui.fade(true); if (P.car) s.leaveCar(true); if (s.room) G.goOut(); let x = p.x, z = p.z; for (let i = 0; i < 40 && (s.hitStatic(x, z, 0.5) || Math.abs(City.groundY(x, z) - City.groundY(p.x, p.z)) > 0.6 || !i); i++) { x = p.x + Math.sin(i * 2.4) * i * 0.16; z = p.z + 1.6 + Math.cos(i * 2.4) * i * 0.16; } P.x = x; P.z = z; P.y = City.groundY(x, z); P.vx = P.vz = 0; for (const c of s.cars.slice()) if (c !== P.car && c.role === 'traffic' && dist(c.x, c.z, x, z) < 6) s.removeCar(c); G.save.stats.time += 20; G.snap(); s.warm(); await G.ui.fade(false); G.busy = false; G.mode('play'); G.pop(rnd.pick(['He took the sidewalk. Twice', 'Four minutes, two red lights', 'He told you all about his divorce']), null, 'hot');
  }

  /* ---------- Cop Whacker, and the bench ---------- */
  screen(cls, title) { const G = this.G; if (!this.el) { this.el = $('div'); this.el.id = 'mini'; document.querySelector('#ui').append(this.el); } G.mode('pause'); this.el.className = `on ${cls}`; const X = $('button', 'x', '×'); X.setAttribute('aria-label', 'Close'); X.onclick = () => this.shut(); const h = $('header'); this.big = $('b', '', title); this.num = $('i', '', ''); h.append(this.big, this.num, X); this.el.replaceChildren(h); return this.el; }
  shut() { if (!this.el?.classList.contains('on')) return; this.el.classList.remove('on'); this.game = null; cancelAnimationFrame(this.raf); this.G.mode('play'); this.G.fit(); this.G.store(); }
  run(step) { cancelAnimationFrame(this.raf); let last = performance.now(); const f = (t) => { if (!this.game) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; step(dt); if (this.game) this.raf = requestAnimationFrame(f); }; this.raf = requestAnimationFrame(f); }
  whack() {
    const E = this.screen('whack', 'Cop Whacker'), B = $('div', 'holes'), g = (this.game = { t: 30, n: 0, run: 0, next: 0.5, holes: [] }); for (let i = 0; i < 9; i++) { const h = $('button'), f = $('span'); f.innerHTML = '<svg viewBox="0 0 60 60" aria-hidden="true"></svg>'; h.append(f); h.setAttribute('aria-label', `Hole ${i + 1}`); const H = { el: h, f, up: 0, who: null }; h.onpointerdown = (e) => { e.preventDefault(); this.bonk(H); }; g.holes.push(H); B.append(h); } E.append(B, $('p', 'hint', this.G.pc.on ? 'Hit the cops. Leave Grandma alone. The number pad works too.' : 'Hit the cops. Leave Grandma alone.')); this.num.textContent = '0'; this.run((dt) => this.moles(dt));
  }
  moles(dt) {
    const g = this.game; g.t -= dt; for (const H of g.holes) if (H.up > 0 && (H.up -= dt) <= 0) { H.el.className = ''; H.who = null; } if ((g.next -= dt) < 0 && g.t > 0.6) { const k = 1 - g.t / 30; g.next = 0.72 - k * 0.42; const F = g.holes.filter((h) => !h.who && !(h.up > 0)); if (F.length) { const H = rnd.pick(F), q = rnd(); H.who = q < 0.72 ? 'cop' : q < 0.93 ? 'granny' : 'lou'; H.up = 1.25 - k * 0.5; H.el.className = `up ${H.who}`; const [c, s] = MOLES[H.who]; H.f.firstChild.innerHTML = `<path d="M8 60V46a22 14 0 0144 0v14z" fill="${c}"/><circle cx="30" cy="28" r="15" fill="${s}"/>${{ cop: `<path d="M13 20a17 11 0 0134 0l2 4H11z" fill="${c}"/><circle cx="30" cy="16" r="3" fill="#ffd24a"/><path d="M22 36q8-6 16 0" fill="none" stroke="#2a1a14" stroke-width="3"/>`, granny: '<circle cx="30" cy="11" r="8" fill="#e8e8f0"/><path d="M14 26a16 14 0 0132 0q-16-10-32 0z" fill="#e8e8f0"/><path d="M23 35q7 5 14 0" fill="none" stroke="#8a3a3a" stroke-width="2.500"/>', lou: '<path d="M15 18h30l-3-12H18z" fill="#fff"/><path d="M21 34q9 6 18 0-9-4-18 0z" fill="#2a1a14"/>' }[H.who]}<circle cx="24" cy="27" r="2.200" fill="#17181a"/><circle cx="36" cy="27" r="2.200" fill="#17181a"/>`; } } const T = Math.max(0, Math.ceil(g.t)); if (T !== g.shown) { g.shown = T; this.el.style.setProperty('--left', `${g.t / 30 * 100}%`); } if (g.t <= 0) this.over();
  }
  bonk(H) { const g = this.game, G = this.G; if (!g || !H.who || H.up <= 0) return; const w = H.who; H.who = null; H.up = 0.22; H.el.className = `up hit ${w}`; if (w === 'granny') { g.n = Math.max(0, g.n - 5); g.run = 0; G.audio.fart(); G.buzz([60, 30, 60]); } else { g.run++; g.n += (w === 'lou' ? 5 : 1) + (g.run % 10 ? 0 : 3); G.audio.punch(); G.buzz(12); } this.num.textContent = g.n; }
  over() { const G = this.G, g = this.game, S = this.S, n = g.n, best = n > (S.best || 0); this.game = null; cancelAnimationFrame(this.raf); if (best) S.best = n; const xp = Math.min(80, n * 2), win = best && n > 9 ? n * 6 : 0; G.xp(xp); if (win) G.earn(win, null, true); this.done(n > 24 ? 'Public menace' : n > 9 ? 'Not bad' : 'Grandma is disappointed', `${n} ${n === 1 ? 'point' : 'points'}${best && n ? '. A new record' : ''}${win ? `. The machine pays ${money(win)}` : ''}`, () => this.whack()); (best && n ? G.audio.win : G.audio.click).call(G.audio); }
  lift() { const E = this.screen('lift', 'Lift'), m = $('div', 'meter'), z = $('i', 'zone'), p = $('i', 'pin'), t = $('button', 'go', 'Lift!'); m.append(z, p); const g = (this.game = { x: 0, d: 1, rep: 0, miss: 0, v: 0.75, a: 0.4, w: 0.26 }), set = () => { z.style.left = `${g.a * 100}%`; z.style.width = `${g.w * 100}%`; this.num.textContent = `${g.rep}/${REPS}`; }; set(); E.append(m, $('p', 'hint', this.G.pc.on ? "Press Space when it's in the green." : "Tap when it's in the green."), t); t.onpointerdown = (e) => { e.preventDefault(); if (this.game) this.rep(set); }; this.run((dt) => { g.x += g.d * g.v * dt; if (g.x > 1 || g.x < 0) { g.d *= -1; g.x = clamp(g.x, 0, 1); } p.style.left = `${g.x * 100}%`; }); }
  rep(set) { const G = this.G, g = this.game, S = this.S; if (g.x >= g.a - 0.02 && g.x <= g.a + g.w + 0.02) { g.rep++; G.audio.clank(undefined, 0, 1); G.buzz(20); g.v += 0.3; g.w -= 0.05; g.a = rnd.range(0.1, 0.9 - g.w); set(); if (g.rep < REPS) return; S.gain = Math.min(20, (S.gain || 0) + 2); S.lift = G.save.stats.time + 480; this.game = null; G.fit(); G.sim.player.hp = Math.min(G.sim.player.maxHp, G.sim.player.hp + 2); G.xp(30); G.audio.win(); this.done('Huge', `+2 health, forever. ${S.gain} of 20`); } else { G.audio.fart(); G.buzz([50, 30, 50]); if (++g.miss > 2) { S.lift = G.save.stats.time + 90; this.game = null; this.done('It fell on you', 'Three misses. Rest for a minute, then try again'); } } }
  done(title, text, more) { cancelAnimationFrame(this.raf); const E = this.el, d = $('div', 'end'); d.append($('h2', '', title), $('p', '', text)); if (more) { const a = $('button', 'go', 'Again'); a.onclick = more; d.append(a); } const c = $('button', more ? '' : 'go', 'Done'); c.onclick = () => this.shut(); d.append(c); E.replaceChildren(E.firstChild, d); }
  reset() { this.t = 0; this.at = null; this.pickBoss = false; this.wait = 150; this.shut(); if (this.R) this.leave(); }
}
