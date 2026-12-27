export const title = 'Robbing people: hands up, then your choice';

export default {
  async 'walking up to somebody shows Rob and Grab, and an empty street shows neither'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 } }); await T.run(0.2); const none = T.buttons(); T.civ({ d: 1.5 }); await T.run(0.3); return { none, some: T.buttons() }; });
    t.ok(!r.none.includes('Rob'), 'nobody near, nothing to rob'); for (const k of ['Rob', 'Threaten', 'Grab']) t.ok(r.some.includes(k), `${k} appears`);
  },
  async 'rob: they pay and stay a moment, with four more choices on screen'(t) {
    const r = await t.game(async (T) => { let paid = 0, seen = null, again = false; for (let i = 0; i < 8; i++) { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', seed: 11 + i }); const p = T.civ({ mood: 'friendly', d: 1.5 }); await T.run(0.2); T.press('Rob'); await T.run(1.6); if (!p.robbed) continue; paid++; seen ||= T.buttons(); again ||= p.state === 'held'; await T.run(4); } return { paid, seen, again }; });
    t.more(r.paid, 4, 'friendly people mostly pay'); t.ok(r.again, 'still there after paying'); for (const k of ['Warn', 'Kneecap', 'Grab', 'Execute']) t.ok(r.seen.includes(k), `${k} is offered`);
  },
  async 'a warning shot changes minds and finds more money'(t) {
    const r = await t.game(async (T) => {
      const go = async (warn, seed) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', seed, nocops: true }); const p = T.civ({ mood: 'tough', d: 1.5 }); await T.run(0.2); T.press('Rob'); await T.run(1.7); const ammo = T.P.guns.pistol; if (warn) T.press('Warn'); await T.run(2.6); return { got: T.cash() + T.s.dirty, used: ammo - T.P.guns.pistol, yes: !!p.robbed }; };
      const A = [], B = []; for (let i = 0; i < 16; i++) { A.push(await go(false, 100 + i)); B.push(await go(true, 100 + i)); } const sum = (L) => L.reduce((a, q) => a + q.got, 0); return { plain: sum(A), warned: sum(B), yesA: A.filter((q) => q.yes).length, yesB: B.filter((q) => q.yes).length, used: B[0].used };
    });
    t.eq(r.used, 1, 'one bullet'); t.more(r.yesB, r.yesA - 1, 'as many people pay up, or more'); t.more(r.warned, r.plain * 1.3, 'and they pay more'); t.note(`16 tough people: $${r.plain} asking, $${r.warned} with a warning shot (${r.yesA} and ${r.yesB} paid)`);
  },
  async 'kneecap: one shot, down for good, everything they own'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', seed: 5 }); const p = T.civ({ d: 1.5 }); await T.run(0.2); T.press('Rob'); await T.run(0.4); const b0 = T.buttons().includes('Kneecap'), ok = T.press('Kneecap'); await T.run(1.4); const now = { ok, b0, lame: p.lame, dead: p.dead, cash: T.cash() + T.s.dirty, again: T.buttons().includes('Kneecap'), exec: T.buttons().includes('Execute'), heat: T.s.heat }; const x = [p.x, p.z]; await T.run(5); return { ...now, fled: Math.hypot(p.x - x[0], p.z - x[1]) }; });
    t.ok(r.b0 && r.ok, 'offered and pressed'); t.ok(r.lame && !r.dead, 'crippled, alive'); t.more(r.cash, 20, 'dropped the lot'); t.ok(!r.again, 'only once'); t.ok(r.exec, 'you can still finish it'); t.more(r.heat, 0, 'people noticed'); t.less(r.fled, 5, 'they can only crawl');
  },
  async 'execute: the head goes, you get a star, and the next person says yes'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', seed: 3 }); T.civ({ d: 9, a: 2 }); const p = T.civ({ d: 1.5 }); await T.run(0.2); T.press('Rob'); await T.run(0.4); const tough = T.G.life.tough({ mood: 'tough' }); T.press('Execute'); await T.run(0.5); return { dead: p.dead, cut: T.cut(p), heat: T.s.heat, star: T.s.stars, fear: T.G.life.tough({ mood: 'tough' }) / tough, n: T.G.save.stats.execs }; });
    t.ok(r.dead, 'dead'); t.ok(r.cut.includes('head'), 'headless'); t.more(r.heat, 2, 'heat'); t.less(r.fear, 0.5, 'fear makes people agree'); t.eq(r.n, 1, 'counted');
  },
  async 'bare hands get their own versions'(t) {
    const r = await t.game(async (T) => { await T.fresh({ seed: 4, nocops: true }); const p = T.civ({ d: 1.5 }); await T.run(0.2); T.press('Rob'); await T.run(0.3); const b = T.buttons(); T.press('Break leg'); await T.run(0.8); return { b, lame: p.lame, cut: T.cut(p) }; });
    for (const k of ['Slap', 'Break leg', 'Grab', 'Finish']) t.ok(r.b.includes(k), `${k} is offered`); t.ok(r.lame, 'leg broken'); t.eq(r.cut, [], 'nothing comes off');
  },
  async 'walking away lets them go, and nobody stays frozen'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 50 }, w: 'pistol', seed: 6, nocops: true }); const L = []; for (let i = 0; i < 6; i++) L.push(T.civ({ d: 1.5 + i * 0.4, a: i })); await T.run(0.2); T.press('Rob'); await T.run(1.5); await T.run(9); return L.filter((p) => p.state === 'held' && !p.gone).length; });
    t.eq(r, 0, 'people stuck with their hands up');
  },
};
