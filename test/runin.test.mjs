export const title = 'People who come up to you: situations, answers, consequences';

/** play one situation: somebody walks up, you answer, a few seconds pass */
const act = `async (T, id, ans, seed = 1, o = {}, secs = 3) => { const G = T.G, s = T.s, M = (await import('/src/runin.js')).MEET[id]; await T.fresh({ nocops: true, god: true, seed, save: { story: 4, bank: 1000 }, ...o }); if (o.grudge) G.runin.grudge = { n: 80, t: 0, o: { outfit: 'tee', mood: 'tough' } }; const p = id === 'payback' ? null : T.civ({ d: 7, a: 0.4, ...(M.make ? { kind: M.make[0] } : {}), ...(o.p || {}) }); if (id === 'scare') { const q = T.civ({ d: 18, a: 2.5 }); q.home = null; } const E = G.runin.start(id, p || undefined); if (!E) return { none: true }; const came = await T.until(() => E.on, 9); T.draw(); const b = T.buttons(), money = G.funds; if (ans) { T.press(ans); await T.run(secs ?? 3); } return { E, p: E.p, L: E.L, came, b, d: G.funds - money, stars: s.stars, job: G.runin.job, cur: G.runin.cur }; }`;
const play = (t, id, ans, n, o, secs) => t.game(async (T, [src, id, ans, n, o, secs]) => { const go = eval(src), R = []; for (let i = 0; i < n; i++) { const r = await go(T, id, ans, i + 1, o || {}, secs); R.push({ came: r.came, b: r.b, d: Math.round(r.d || 0), st: (r.L || []).map((p) => (p.role === 'gang' ? 'draws' : p.state)), mark: !!r.job?.p.mark, kept: (r.L || []).filter((p) => p.keep).length, on: !!r.cur }); } return R; }, [act, id, ans, n, o, secs]);
const some = (R, k) => R.filter((r) => r.st.includes(k)).length;

export default {
  async 'they walk up, say it, and three answers are on the buttons'(t) {
    const ids = await t.game(async () => Object.keys((await import('/src/runin.js')).MEET).filter((k) => !['chat', 'want'].includes(k))); for (const id of ids) { const [r] = await play(t, id, null, 1, id === 'payback' ? { grudge: true } : {}); t.ok(r.came !== null && r.came < 9, `${id}: gets to you`); t.eq(r.b.filter((b) => !/^(Punch|Fire|Focus)/.test(b)).length, 3, `${id}: ${r.b}`); } t.note(ids.join(', '));
  },
  async 'every answer leads somewhere and nobody is left standing'(t) {
    const all = await t.game(async () => { const { MEET } = await import('/src/runin.js'), { RUNIN } = await import('/src/talk.js'); return Object.entries(MEET).flatMap(([id, D]) => D.opts.map(([o, l]) => [id, o, l, !!RUNIN[id].me[o]])); }); t.more(all.length, 30, 'answers');
    for (const [id, o, label, me] of all) { t.ok(me, `${id}.${o}: you say something`); if (['chat', 'want'].includes(id)) continue; const [r] = await play(t, id, label, 1, id === 'payback' ? { grudge: true } : {}, 4); t.ok(!r.on, `${id}.${o}: it ends`); t.eq(r.st.filter((q) => q === 'meet').length, 0, `${id}.${o}: nobody frozen (${r.st})`); }
  },
  async 'walk away and they give up'(t) {
    const r = await t.game(async (T, src) => { const go = eval(src), r = await go(T, 'bump', null); T.P.x += 9; await T.run(0.4); return { cur: !!T.G.runin.cur, st: r.p.state, wait: T.G.runin.wait }; }, act); t.eq(r.cur, false, 'over'); t.ok(['walk', 'idle'].includes(r.st), 'they walk on'); t.more(r.wait, 30, 'seconds until the next one');
  },
  async 'money answers cost what the button says'(t) {
    const [a] = await play(t, 'toll', 'Pay', 1), [b] = await play(t, 'jealous', 'Drink', 1), [c] = await play(t, 'fan', 'Ask', 1), [d] = await play(t, 'payback', 'Pay', 1, { grudge: true }); t.eq([a.d, b.d, c.d > 0, d.d], [-50, -20, true, -130], 'toll, drink, fan, payback'); t.eq(a.st.filter((q) => ['fight', 'draws', 'meet'].includes(q)), [], `and they leave you alone (${a.st})`);
  },
  async 'refusing a toll means a fight, scaring them works more often with a gun and a name'(t) {
    const no = await play(t, 'toll', 'Refuse', 4), weak = await play(t, 'toll', 'Scare', 14), strong = await play(t, 'toll', 'Scare', 14, { save: { story: 4, bank: 1000, rep: 4000 }, guns: { pistol: 20 }, w: 'pistol' }); t.eq(some(no, 'fight'), 4, 'they come at you'); const ran = (R) => R.filter((r) => !r.st.some((q) => q === 'fight' || q === 'draws')).length; t.more(ran(strong), ran(weak), 'more of them run from somebody'); t.note(`nobody: ${ran(weak)} of 14 back down, somebody: ${ran(strong)}`);
  },
  async 'the watch is real one time in three'(t) {
    const R = await play(t, 'watch', 'Pay', 24, {}, 5), good = R.filter((r) => r.d > 0).length; t.ok(R.every((r) => r.d === -60 || r.d >= 100), 'you pay sixty, or it was worth it'); t.more(good, 2, 'real ones'); t.less(good, 16, 'of twenty four');
  },
  async 'scare him, do not kill him: paid for a fright, not for a body'(t) {
    const r = await t.game(async (T, src) => { const go = eval(src), one = async (how) => { const r = await go(T, 'scare', 'Do it', 2, { guns: { pistol: 40 }, w: 'pistol' }, 2), J = T.G.runin.job; if (!J) return { none: true, b: r.b }; const m0 = T.G.funds, p = J.p, mark = !!p.mark; T.P.x = p.x - 1.6; T.P.z = p.z; await T.run(0.2); if (how === 'kill') { p.last = { t: T.s.t, kind: 'gun', exec: true, dx: 1, dz: 0 }; p.hp = 0; T.s.killPed(p, T.P); } else { T.G.life.mark = p; T.press('Threaten'); } await T.run(3); return { mark, d: T.G.funds - m0, job: !!T.G.runin.job, dead: !!p.dead }; }; return [await one('scare'), await one('kill')]; }, act);
    t.ok(r[0].mark, 'marked on the map'); t.more(r[0].d, 199, 'paid'); t.ok(!r[0].dead && !r[0].job, 'alive, done'); t.eq([r[1].d < 100, r[1].job], [true, false], 'a dead one pays nothing');
  },
  async 'a bet: knock them out and win, pull a gun and lose it, go down and pay'(t) {
    const r = await t.game(async (T, src) => { const go = eval(src), one = async (how) => { await go(T, 'bet', 'Bet $100', 3, { god: false, guns: { pistol: 40 } }, 2.2); const J = T.G.runin.job; if (!J) return null; const m0 = T.G.funds, p = J.p; if (how === 'win') for (let i = 0; i < 40 && !p.out && !p.dead; i++) T.hit(p, 'fists', 9); if (how === 'gun') T.P.firedT = T.s.t; if (how === 'lose') T.P.hp = T.P.maxHp * 0.2; await T.run(0.3); return { d: Math.round(T.G.funds - m0), job: !!T.G.runin.job, st: p.state, dead: !!T.P.dead }; }; return { win: await one('win'), gun: await one('gun'), lose: await one('lose') }; }, act);
    t.more(r.win.d, 90, 'won'); t.eq([r.gun.d, r.gun.st], [0, 'flee'], 'fists only'); t.eq([r.lose.d, r.lose.dead], [-100, false], 'lost, but not dead'); t.ok(!r.win.job && !r.gun.job && !r.lose.job, 'over each time');
  },
  async 'somebody you robbed can come back with friends'(t) {
    const r = await t.game(async (T) => { let n = 0; for (let i = 0; i < 40; i++) { await T.fresh({ nocops: true, seed: i + 1, save: { story: 4 } }); T.G.runin.took(T.civ({ d: 2 }), 60); n += !!T.G.runin.grudge; } await T.fresh({ god: true, nocops: true, crowd: true, meet: true, save: { story: 4, bank: 500 } }); T.G.runin.grudge = { n: 60, t: 0, o: { outfit: 'tee', mood: 'tough' } }; T.G.runin.wait = 0; await T.until(() => T.G.runin.cur, 20); const E = T.G.runin.cur; return { n, id: E?.id, L: E?.L.length }; }); t.ok(r.n > 5 && r.n < 25, `${r.n} of 40 remember it`); t.eq(r.id, 'payback', 'they come'); t.more(r.L, 1, 'not alone');
  },
  async 'talk to anybody: ask, be nice, insult'(t) {
    const r = await t.game(async (T) => { const go = async (ans, seed) => { await T.fresh({ god: true, nocops: true, seed, save: { story: 4 } }); const p = T.civ({ d: 1.6, a: 0 }); p.nerve = 'fight'; await T.run(0.2); T.draw(); const offer = T.offer(); T.use(); await T.run(0.3); T.draw(); const b = T.buttons(); T.press(ans); await T.run(2.5); return { offer, b, st: p.state, doing: p.doing }; }; const o = { nice: await go('Be nice', 1), ask: await go('Ask', 2), bad: [] }; for (let i = 0; i < 6; i++) o.bad.push(await go('Insult', i + 3)); return o; });
    t.ok(/^Talk/.test(r.nice.offer), `yellow button: ${r.nice.offer}`); t.eq(r.nice.b.filter((b) => /Ask around|Be nice|Insult/.test(b)).length, 3, 'three answers'); t.ok(['walk', 'idle'].includes(r.ask.st), 'they go on their way'); t.eq(r.bad.filter((q) => q.st === 'fight' || q.doing === 'argue').length, 6, 'a hothead does not take insults');
  },
  async 'nobody interrupts a job, a chase or a fight, and the first one takes its time'(t) {
    // two stars with nobody after you are gone in four seconds, and from then on somebody may walk up again: only the time you are wanted counts
    const r = await t.game(async (T) => { const G = T.G; const go = async (set, secs, hot) => { await T.fresh({ crowd: true, meet: true, god: true, save: { story: 4 } }); G.runin.wait = 1; set(); let n = 0; await T.run(secs, 1 / 24, () => { if (G.runin.cur && hot()) n++; }); return n; }; const o = { stars: await go(() => T.s.setHeat(30), 6, () => T.s.stars > 0), foe: await go(() => T.foe({ d: 9, hp: 9999 }), 5, () => true) }; await T.fresh({ crowd: true, meet: true, god: true, nocops: true, save: { story: 4 } }); o.first = G.runin.wait; o.t = await T.until(() => G.runin.cur, 60, 1 / 24); return o; });
    t.eq([r.stars, r.foe], [0, 0], 'quiet while it is hot'); t.eq(Math.round(r.first), 25, 'seconds of calm first'); t.ok(r.t > 20 && r.t < 55, `first one after ${r.t}s`);
  },
};
