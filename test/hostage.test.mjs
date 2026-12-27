export const title = 'Hostages: shields, standoffs, bargaining, ransom';

export default {
  async 'grab: they move with you, you walk slower and cannot roll'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', nocops: true }); const p = T.civ({ d: 1.6 }); await T.run(0.2); T.press('Grab'); await T.run(0.3); const x = T.P.x, z = T.P.z; T.stick(1.2); await T.run(1.5); const went = Math.hypot(T.P.x - x, T.P.z - z), gap = T.dist(p); T.G.input.flick = 2; await T.run(0.2); T.stick(null); return { on: T.G.hostage.on, went, gap, roll: T.P.roll, b: T.buttons(), h: Math.abs(p.h - T.P.h) }; });
    t.ok(r.on, 'holding somebody'); t.less(r.gap, 0.6, 'right in front of you'); t.less(r.went, 6.5, 'slow'); t.more(r.went, 2.5, 'but moving'); t.eq(r.roll, 0, 'no rolling'); for (const k of ['Rob', 'Hurt', 'Let go', 'Execute']) t.ok(r.b.includes(k), `${k} is offered`);
  },
  async 'a shield takes bullets from the front and not from behind'(t) {
    const r = await t.game(async (T) => {
      const go = async (a) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', nocops: true, h: 0 }); const p = T.civ({ d: 1.5, a: 0 }); T.G.hostage.grab(p); T.P.h = 0; await T.run(0.1); const g = T.foe({ d: 7, a, hp: 900 }); g.cd = 99; for (let i = 0; i < 6; i++) { T.P.h = 0; T.s.shoot(g, a + Math.PI, 'pistol', 1); } return [T.P.maxHp - T.P.hp, 60 - p.hp]; }; return { front: await go(0), back: await go(Math.PI) };
    });
    t.eq(Math.round(r.front[0]), 0, 'bullets from the front never reach you'); t.more(r.front[1], 10, 'your friend takes them'); t.more(r.back[0], 20, 'from behind they do');
  },
  async 'police hold fire, make a ring and start the clock'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol' }); T.G.hostage.grab(T.civ({ d: 1.5 })); T.s.setHeat(30); const C = [0, 1.5, 3].map((a) => T.cop({ d: 14, a })); T.G.hostage.siege = null; await T.run(6); return { siege: !!T.G.hostage.siege, hp: T.P.hp / T.P.maxHp, d: C.map((c) => T.dist(c)), offer: T.offer(), clock: document.querySelector('#timer').textContent, bust: T.s.busting, stars: T.s.stars }; });
    t.ok(r.siege, 'a standoff'); t.eq(r.hp, 1, 'not a scratch'); for (const d of r.d) { t.more(d, 4.5, 'they keep back'); t.less(d, 13.5, 'but close in'); } t.ok(/^Negotiate/.test(r.offer), 'you can negotiate'); t.ok(/^\d:\d\d$/.test(r.clock), 'the clock is on screen'); t.eq(r.bust, 0, 'no arrest');
  },
  async 'the odds: cops are worth more, hurting helps, greed and lies do not'(t) {
    const r = await t.game(async () => { const { odds, demand, NEGS, ASKS, bagOf } = await import('/src/deal.js'), S = (o) => ({ worth: 1, hurt: 0, got: [], pat: 72, neg: NEGS[0], liar: 0, tired: false, rank: 0, bags: 0, ...o }), all = []; for (const neg of NEGS) for (const k in ASKS) for (const worth of [0.55, 1, 2]) for (const hurt of [0, 2]) for (const liar of [0, 3]) all.push(odds(S({ neg, worth, hurt, liar }), k)); const q = S({}); let n = 0; while (q.pat > 0 && n < 99) { demand(q, 'walk', 0.999); n++; } return { base: odds(S({}), 'cash'), cop: odds(S({ worth: 2 }), 'cash'), hurt: odds(S({ hurt: 1 }), 'cash'), greedy: odds(S({ got: ['car', 'arms'] }), 'cash'), liar: odds(S({ liar: 1 }), 'cash'), min: Math.min(...all), max: Math.max(...all), n, bag: bagOf(S({ worth: 2 }), 1) / bagOf(S({}), 1) }; });
    t.more(r.cop, r.base, 'cop'); t.more(r.hurt, r.base, 'hurt'); t.less(r.greedy, r.base, 'greedy'); t.less(r.liar, r.base, 'liar'); t.ok(r.min >= 4 && r.max <= 95, 'never certain'); t.ok(r.n >= 3 && r.n <= 9, 'patience runs out after a few refusals'); t.more(r.bag, 1.8, 'a cop pays about double');
  },
  async 'a whole deal for a cop: cash, a squad car and drugs, then everybody walks'(t) {
    const r = await t.game(async (T) => {
      await T.fresh({ guns: { pistol: 50 }, w: 'pistol', seed: 9, save: { story: 3 } }); T.s.setHeat(30); const c = T.cop({ d: 1.5 }); await T.run(0.1); const saw = T.buttons().includes('Grab'); T.press('Grab'); await T.run(0.2); T.cop({ d: 11, a: 1 }); T.cop({ d: 11, a: 4 }); await T.until(() => T.G.hostage.siege, 6); const H = T.G.hostage, S = H.siege; const held = H.p === c; T.use(); await T.run(0.05); const seenOdds = []; let guard = 0;
      while (T.G.m === 'cine' && guard++ < 400) { const L = T.G.ui.opts; if (T.G.ui.choose && L) { const i = L.findIndex((o) => /in a bag/.test(o.t)), want = S.got.length >= 3 ? /^Deal$/ : !S.got.includes('cash') ? /in a bag/ : !S.got.includes('car') ? /squad/ : /locker/; seenOdds.push(L[i]?.tag); S.pat = 100; T.G.hostage.siege.liar = -9; T.pick(want); } T.G.ui.say1?.(true); await T.wait(12); }
      await T.run(0.4); const got = S.got.slice(), bag = T.G.trade.held, car = T.s.cars.some((q) => q.role === 'left' && q.model.id === 'police'), cash = T.cash() + T.s.dirty, offer = T.offer(); T.use(); await T.run(0.4); const st = T.s.stars; await T.run(3); return { saw, held, got, bag, car, cash, offer, st, hp: T.P.hp / T.P.maxHp, deals: T.G.save.stats.deals, freed: c.role, seenOdds: seenOdds.slice(0, 2) };
    });
    t.ok(r.saw && r.held, 'a cop in reach can be grabbed'); t.eq(r.got, ['cash', 'car', 'drugs'], 'agreed'); t.more(r.bag, 5, 'drugs in the bag'); t.ok(r.car, 'the car is there'); t.more(r.cash, 700, 'and the money'); t.ok(/^Let them go/.test(r.offer), 'now keep your word'); t.less(r.st, 3, 'fewer stars'); t.more(r.hp, 0.9, 'nobody shoots during the truce'); t.eq(r.deals, 1, 'counted'); t.eq(r.freed, 'ped', 'the cop runs');
  },
  async 'keeping them after a deal, running out the clock and killing them all end badly'(t) {
    const r = await t.game(async (T) => {
      const set = async () => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', seed: 2, god: true }); T.G.hostage.liar = 0; T.s.setHeat(30); T.G.hostage.grab(T.civ({ d: 1.5 })); T.cop({ d: 10, a: 1 }); await T.until(() => T.G.hostage.siege, 5); return T.G.hostage; }; let H = await set(); const s0 = T.s.stars; H.siege.deal = { t: 0.2 }; await T.run(0.6); const lie = [H.on, H.liar, T.s.stars > s0]; H = await set(); H.siege.t = 0.1; await T.run(0.5); const time = [H.on, T.s.stars > s0]; H = await set(); T.press('Execute'); await T.run(0.4); return { lie, time, kill: [H.on, T.s.stars > s0, !!T.s.shy] };
    });
    t.eq(r.lie, [false, 1, true], 'double-cross: they come in, more stars, and they remember'); t.eq(r.time, [false, true], 'out of time'); t.eq(r.kill, [false, true, false], 'nothing left to hide behind');
  },
  async 'hurting them three times: nose, arm, and then they are dying'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', nocops: true }); const p = T.civ({ d: 1.5 }); T.G.hostage.grab(p); await T.run(0.2); const L = []; for (let i = 0; i < 3; i++) { T.press('Hurt'); await T.run(0.3); L.push([p.hurtN, T.cut(p).length, p.bleed > 1]); } const gone = !T.buttons().includes('Hurt'), secs = await T.until(() => p.dead, 45); return { L, gone, secs, on: T.G.hostage.on }; });
    t.eq(r.L, [[1, 0, false], [2, 1, false], [3, 1, true]], 'each time worse'); t.ok(r.gone, 'no fourth time'); t.ok(r.secs > 12 && r.secs < 40, `bleeds out in a while (${r.secs})`); t.ok(!r.on, 'dead weight is dropped');
  },
  async 'hold a cop too long without a word and they break free'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', nocops: true }); const c = T.cop({ d: 1.5 }); T.G.hostage.grab(c); const secs = await T.until(() => !T.G.hostage.on, 40); await T.fresh({ guns: { pistol: 50 }, w: 'pistol', nocops: true }); T.G.hostage.grab(T.cop({ d: 1.5 })); await T.run(10); T.press('Hurt'); await T.run(25); return { secs, still: T.G.hostage.on }; });
    t.ok(r.secs > 18 && r.secs < 30, `breaks free (${r.secs}s)`); t.ok(r.still, 'a slap buys a minute');
  },
  async 'into the trunk, across town, sold back'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', nocops: true, seed: 8 }); const s = T.s, c = s.addCar('sedan', T.P.x + 2.2, T.P.z, 0, { role: 'left' }); const p = T.civ({ d: 1.5, a: -1 }); T.G.hostage.grab(p); await T.run(0.2); const b = T.buttons(); T.press('Trunk'); await T.run(0.6); const inside = !!T.P.car && !p.actor.root.visible; await T.run(3.5); const A = T.G.hostage.at; if (!A) return { b, inside }; c.x = A.x; c.z = A.z; c.vx = c.vz = 0; await T.run(0.4); const o = T.offer(); T.use(); await T.run(1.6); return { b, inside, n: A.n, o, cash: T.cash() + s.dirty, on: T.G.hostage.on, way: T.G.way }; });
    t.ok(r.b.includes('Trunk'), 'Trunk is offered'); t.ok(r.inside, 'inside'); t.ok(/^Hand them over/.test(r.o), 'buyer waiting'); t.ok(r.cash >= r.n, `paid ${r.n}`); t.ok(!r.on && !r.way, 'done');
  },
  async 'kidnap contracts from the phone'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { smg: 200 }, w: 'smg', nocops: true, seed: 12, save: { story: 3 } }); T.G.phone?.(); T.G.ui.close(); T.G.mode('play'); const H = T.G.hostage, { NABS } = await import('/src/deal.js'); H.take(NABS[0]); const N = H.nab; T.P.x = N.x; T.P.z = N.z + 3; T.G.snap(); await T.run(0.6); const there = !!N.p && T.s.peds.filter((p) => p.grp === 'nab').length; for (const g of T.s.peds.filter((p) => p.grp === 'nab')) T.s.removePed(g); T.P.x = N.p.x + 1; T.P.z = N.p.z; await T.run(0.1); H.grab(N.p); const c = T.s.addCar('sedan', T.P.x, T.P.z + 3, 0, { role: 'left' }); T.s.enterCar(c); await T.run(3.2); const n = H.at?.n; H.exec?.(); return { there, n, pay: N.pay, nab: H.nab }; });
    t.eq(r.there, 2, 'two guards'); t.eq(r.n, r.pay, 'full price'); t.eq(r.nab, null, 'dead people pay nothing');
  },
  async 'dying, arrest and jobs never leave a hostage behind'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol' }); T.G.hostage.grab(T.civ({ d: 1.5 })); T.s.setHeat(30); T.cop({ d: 9 }); await T.run(3); T.G.reset({ x: 30, z: 30 }); await T.run(0.3); return [T.G.hostage.on, !!T.P.host, !!T.s.siege, T.s.shy, document.querySelector('#timer').textContent, T.s.peds.filter((p) => p.role === 'host').length]; });
    t.eq(r, [false, false, false, false, '', 0], 'clean');
  },
};
