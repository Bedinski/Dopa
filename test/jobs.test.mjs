export const title = 'Jobs: every story job and side job starts, fails, retries and pays';
export const weight = 3;

export default {
  async 'all eight story jobs start from their briefing with something to do'(t) {
    const r = await t.game(async (T) => { const { STORY } = await import('/src/jobs.js'), o = []; for (let i = 0; i < STORY.length; i++) { await T.fresh({ save: { story: i }, guns: { pistol: 90, smg: 200 }, w: 'smg', god: true, seed: i + 2, x: -10, z: -12 }); T.G.jobs.start(T.G.jobs.story, 1, 'story'); const ok = await T.real(() => { if (T.G.ui.choose) T.G.ui.choose(0); T.G.ui.say1?.(true); return T.G.m === 'play' && T.G.jobs.cur?.T; }, 5000); await T.run(1); const J = T.G.jobs.cur; o.push({ id: STORY[i].id, ok, obj: document.querySelector('#obj span').textContent, T: !!(J && (J.T || J.time != null)), pay: STORY[i].pay }); } return o; });
    t.eq(r.length, 8, 'eight chapters'); for (const q of r) { t.ok(q.ok && q.T, `${q.id}: a target`); t.more(q.obj.length, 5, `${q.id}: says what to do`); t.less(q.obj.length, 34, `${q.id}: in one short line`); } const half = (a, b) => r.slice(a, b).reduce((n, q) => n + q.pay, 0); t.more(half(4, 8), half(0, 4) * 1.5, 'later chapters pay a lot more');
  },
  async 'finishing one pays, counts, levels and leaves nothing behind'(t) {
    const r = await t.game(async (T) => { const { STORY } = await import('/src/jobs.js'), o = []; for (let i = 0; i < STORY.length; i++) { await T.fresh({ save: { story: i } }); const J = { kind: 'story', def: STORY[i], lvl: 1 }; T.G.passed(J); await T.run(0.2); o.push([T.G.save.story, Math.round(T.s.dirty) >= STORY[i].pay, T.G.save.xp + T.G.save.lvl * 1000 > 1000, T.G.jobs.cur ?? null]); } return o; }); r.forEach((q, i) => t.eq(q, [i + 1, true, true, null], `chapter ${i + 1}`));
  },
  async 'failing offers a retry, and a way past after three'(t) {
    const r = await t.game(async (T) => { await T.fresh({ save: { story: 1 }, god: true }); const B = () => [...document.querySelectorAll('#big .btn')].map((b) => b.textContent), o = []; for (let i = 0; i < 3; i++) { if (!T.G.jobs.cur) T.G.jobs.start(T.G.jobs.story, 1, 'story'); await T.real(() => { if (T.G.ui.choose) T.G.ui.choose(0); T.G.ui.say1?.(true); return T.G.m === 'play'; }, 4000); await T.run(0.3); T.G.jobs.fail('Test.'); await T.run(0.1); o.push(B()); if (i < 2) { document.querySelector('#big .btn').click(); await T.run(0.2); } } [...document.querySelectorAll('#big .btn')].find((b) => /favour|crew/.test(b.textContent)).click(); await T.run(0.3); return { o, story: T.G.save.story, m: T.G.m, cash: T.s.dirty }; });
    t.eq(r.o[0], ['Retry', 'Walk away'], 'two choices'); t.eq(r.o[2].length, 3, 'a third after three tries'); t.eq([r.story, r.m], [2, 'play'], 'it moves the story on'); t.more(r.cash, 100, 'for half the money');
  },
  async 'side jobs: every one runs, gets harder, pays more'(t) {
    const r = await t.game(async (T) => { const { GIGS } = await import('/src/jobs.js'), o = {}; for (const k in GIGS) { await T.fresh({ save: { story: 6 }, guns: { smg: 900 }, w: 'smg', god: true, seed: 9, x: GIGS[k].spot().x, z: GIGS[k].spot().z }); await T.run(0.3); const offer = T.offer(); T.use(); await T.run(1.5); const J = T.G.jobs.cur; o[k] = { offer, on: !!J, obj: document.querySelector('#obj span').textContent, target: !!J?.T || J?.time != null }; const earn = (l) => { if (T.G.jobs.cur) T.G.jobs.drop(); T.s.dirty = 0; T.G.passed({ kind: k, def: GIGS[k], lvl: l, pay: 100 * l }); return T.s.dirty; }; o[k].best = [earn(1), T.G.save.gigs[k], earn(3), T.G.save.gigs[k]]; } await T.wait(1400); return o; });
    for (const k in r) { const q = r[k]; t.ok(q.offer && q.on, `${k}: starts from its marker`); t.ok(q.obj.length > 4, `${k}: says what to do`); t.eq([q.best[1], q.best[3]], [1, 3], `${k}: remembers your level`); t.more(q.best[2], q.best[0], `${k}: pays more later`); }
  },
  async 'dying in a job keeps your cash and offers the retry'(t) {
    const r = await t.game(async (T) => { await T.fresh({ save: { story: 1 } }); T.G.jobs.start(T.G.jobs.story, 1, 'story'); await T.real(() => { if (T.G.ui.choose) T.G.ui.choose(0); T.G.ui.say1?.(true); return T.G.m === 'play' && !!T.G.jobs.cur?.T; }, 6000); await T.run(0.3); T.s.dirty = 800; T.s.hurtPed(T.P, 9999, T.foe({ d: 5 })); await T.real(() => T.G.m === 'pause' && !!document.querySelector('#big .btn'), 9000); return { b: [...document.querySelectorAll('#big .btn')].map((b) => b.textContent), cash: T.s.dirty, dead: T.P.dead }; }); t.eq(r.b, ['Retry', 'Walk away'], 'retry'); t.eq([r.cash, r.dead], [800, false], 'cash safe, alive');
  },
};
