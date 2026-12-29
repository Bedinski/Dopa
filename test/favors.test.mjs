export const title = 'Her one favor: eleven small jobs, played by a thumb';
export const weight = 40;
export const limit = 80;

const plays = (id, use, most, o = {}) => async (t) => {
  const r = await t.game(async (T, [id, use, most, o]) => {
    const G = T.G, L = G.love, { human, watch } = await import('/test/player.js'), { makeRng } = await import('/src/util.js'), { favor } = await import('/src/favors.js'); let out;
    for (const seed of [7, 8, 9]) {
      await T.fresh({ guns: { smg: 900, pistol: 200 }, w: 'smg', traffic: true, god: true, x: 6, z: 21, seed, save: { story: 8, bank: 5000, lvl: 8 } }); L.reset(); L.wait = L.textT = 1e9; const R = L.number(id, 30); Object.assign(R, { t: 3, b: 170, kiss: 1, m: 90, key: 1 }); T.s.addCar('muscle', T.P.x + 3, T.P.z, 0, { role: 'left' });
      const f = favor(id); let big = ''; const was = G.ui.big; G.jobs.start({ id: 'love', name: f.n, pay: 0, she: id, run: f.run(id) }, 1, 'love'); await T.run(0.5); const b = human(makeRng(5)), w = watch(), J = G.jobs.cur, objs = new Set(); b.use = new RegExp(use); let with_ = 0, n = 0; G.love.dates.helped = async () => { big = 'done'; }; await T.until(() => !G.jobs.cur || G.m === 'pause' || big, most, 1 / 30, () => { b.tick(); w.tick(); if (o.toss && n % 60 === 0 && J.T && Math.hypot(J.T.x - T.s.focus().x, J.T.z - T.s.focus().z) < 14) T.s.hurtCar(J.T, 60, T.P); n++; if (L.her?.id === id) with_++; for (const k of ['fire', 'roll', 'swap', 'drift', 'boost', 'rage']) { delete G.input.held[k]; delete G.input.tapped[k]; } objs.add(document.querySelector('#obj span')?.textContent); }); b.stop(); w.stop(); T.stick(null); delete G.love.dates.helped; void was;
      out = { seed, ok: big === 'done', t: Math.round(b.clock), at: [T.P.x, T.P.z, J.T?.x, J.T?.z, !!T.P.car, L.her?.id || '', T.offer()], key: R.key, fails: b.fails, stuck: b.stuck, bad: w.bad, obj: [...objs].filter(Boolean).slice(-3), with: with_ / Math.max(1, n), left: T.s.cars.filter((c) => c.mark).length }; G.ui.close(); G.ui.unbig(); if (G.m !== 'play') G.mode('play'); if (G.jobs.cur) G.jobs.drop(); if (out.ok) break;
    }
    return out;
  }, [id, use, most, o]);
  t.ok(r.ok, `finished after ${r.t}s: ${JSON.stringify(r)}`); t.eq(r.bad, {}, 'nothing impossible'); if (o.along) t.more(r.with, 0.8, 'she comes along'); t.note(`${r.t} seconds, seed ${r.seed}, ${r.stuck} times stuck, last: ${r.obj.at(-1)}`);
};

export default {
  'Marisol: her car back from Benny': plays('marisol', 'x^', 170, { along: true }),
  'Imani: the stolen medicine': plays('imani', 'x^', 170),
  'Yuki: three relay boxes': plays('yuki', '^(Wipe it|Get out)', 170, { along: true }),
  'Dana: the captain and his ledger': plays('dana', '^(Take the ledger|Get out)', 170),
  'Rocky: Leon and his boys': plays('rocky', '^Get out', 150, { along: true }),
  'Celeste: the painting in the grey van': plays('celeste', '^(Get in|Drive|Steal|Take)', 170),
  'Juno: three shows in one night': plays('juno', 'x^', 170, { along: true }),
  'Priya: two green vans': plays('priya', 'x^', 200, { toss: true }),
  'everybody else: moving day': plays('r3a0', '^(Take her things|Get out)', 150),
  'everybody else: late again': plays('r4a0', 'x^', 150, { along: true }),
  'everybody else: the collector': plays('r5a0', '^Get out', 170),
};
