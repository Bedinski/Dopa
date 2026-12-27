export const title = 'Story: a new game played by a thumb, start to finish';
export const limit = 130;
export const weight = 9;

export default {
  async 'the whole story, from an empty save, with banking and leveling'(t) {
    const r = await t.game(async (T) => {
      await T.fresh({ x: 6, z: 21, crowd: true, traffic: true, seed: 11 }); const { human, watch } = await import('/test/player.js'), { makeRng } = await import('/src/util.js'), G = T.G, s = T.s, b = human(makeRng(5)), w = watch(), t0 = performance.now(), L = []; let last = -1;
      while (performance.now() - t0 < 85000 && G.save.story < 8) { if (!G.jobs.cur && s.dirty > 700 && !s.stars && !s.room) { const g = G.places.find((p) => p.id === 'garage'); b.goal = () => g; b.use = /^(Bank|Sell jewelry)/; } else b.goal = b.use = null; await T.run(1, 1 / 30, () => { b.tick(); w.tick(); for (const k of ['fire', 'roll', 'swap', 'drift', 'boost', 'rage']) { delete G.input.held[k]; delete G.input.tapped[k]; } }); if (G.m === 'cut') await T.wait(60); if (G.save.story !== last) { last = G.save.story; L.push(`${Math.round(b.clock)}s`); } }
      b.stop(); w.stop(); return { story: G.save.story, clock: Math.round(b.clock), deaths: b.deaths, busts: b.busts, fails: b.fails, bank: G.save.bank, cash: Math.round(s.dirty), lvl: G.save.lvl, gear: Object.keys(G.save.gear).length, rank: s.rank, bad: w.bad, quiet: Math.round(w.quiet), L, where: [G.m, s.room?.id, G.jobs.cur?.def.id, document.querySelector('#obj').textContent, T.P.x | 0, T.P.z | 0] };
    });
    t.note(`chapters done at ${r.L.slice(1).join(', ')}. ${r.deaths} deaths, ${r.busts} arrests, ${r.fails.length} retries. Level ${r.lvl}, $${r.bank} banked, ${r.gear} things worn, longest quiet spell ${r.quiet}s`);
    t.eq(r.bad, {}, 'nothing impossible happened'); t.more(r.story, 5, `gets through the story (${JSON.stringify(r.where)}, ${JSON.stringify(r.fails)})`); t.less((r.deaths + r.busts) / r.story, 1.5, 'without dying all the time'); t.more(r.bank, 1000, 'money in the bank'); t.more(r.lvl, 4, 'levels'); t.more(r.gear, 2, 'gear'); t.less(r.quiet, 75, 'never a dull minute');
  },
};
