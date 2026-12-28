export const title = 'The casino errands and the getaway, played by a thumb';
export const weight = 6;
export const limit = 80;

const kit = `if (!T.errand) {
  T.PREPS = (await import('/src/prep.js')).PREPS; T.player = await import('/test/player.js'); T.rng = (await import('/src/util.js')).makeRng;
  T.errand = async (id, o = {}) => { await T.fresh({ guns: { smg: 900, pistol: 200 }, w: 'smg', seed: 7, traffic: true, x: 6, z: 21, ...o, save: { story: 6, bank: 5000, lvl: 6, score: { n: 0, t: 0, ban: 0, loot: 'cash', plan: 'loud', last: null, prep: {}, pics: [0, 0, 0], paid: 0, crew: { gun: 0, hack: 0, drive: 0 }, go: false }, ...o.save } }); T.s.addCar('muscle', T.P.x + 3, T.P.z, 0, { role: 'left' }); T.G.jobs.start(T.PREPS[id], 1, 'prep'); await T.run(0.5); return T.G.jobs.cur; };
  T.bot = async (secs, use, o = {}) => { const b = T.player.human(T.rng(5)), w = T.player.watch(), J = T.G.jobs.cur, tag = J.def.id; b.use = use; const s0 = T.G.save.score.prep; const done = () => (o.done ? o.done() : !T.G.jobs.cur || T.G.m === 'pause'); await T.until(done, secs, 1 / 30, () => { b.tick(); w.tick(); o.each?.(); for (const k of ['fire', 'roll', 'swap', 'drift', 'boost', 'rage']) { delete T.G.input.held[k]; delete T.G.input.tapped[k]; } }); b.stop(); w.stop(); T.stick(null); void s0; return { got: T.G.save.score.prep[tag] || 0, t: Math.round(b.clock), fails: b.fails, bad: w.bad, stuck: b.stuck, obj: document.querySelector('#obj').textContent, big: document.querySelector('#big').textContent.slice(0, 80) }; };
}`;
const in_ = (t, fn, arg) => t.page.evaluate(`(async () => { const T = window.T; ${kit}; return (${fn})(T, ${JSON.stringify(arg ?? null)}); })()`);
const plays = (id, use, most) => async (t) => {
  const r = await in_(t, async (T, [id, use, most]) => { let o; for (const seed of [7, 8, 9]) { await T.errand(id, { god: true, seed }); o = await T.bot(most, new RegExp(use)); T.G.ui.close(); T.G.ui.unbig(); if (o.got) return { ...o, seed }; } return o; }, [id, use, most]);
  t.eq(r.got, 1, `finished in ${r.t}s: ${r.obj} / ${r.big}`); t.eq(r.bad, {}, 'nothing impossible'); t.note(`${r.t} seconds, ${r.stuck} times stuck`);
};

export default {
  async 'all six start with somewhere to go and one short line'(t) {
    const r = await in_(t, async (T) => { const o = {}; for (const id in T.PREPS) { const J = await T.errand(id, { god: true }); await T.run(0.4); o[id] = { T: !!J.T, obj: document.querySelector('#obj span').textContent, n: T.s.peds.length }; } return o; });
    t.eq(Object.keys(r).length, 6, 'six errands'); for (const k in r) { t.ok(r[k].T, `${k}: a target`); t.ok(r[k].obj.length > 5 && r[k].obj.length < 48, `${k}: "${r[k].obj}"`); }
  },
  'the blackout: plant it, run, boom': plays('power', '^(Plant|Get out)', 150),
  'the truck: take it from the guards, bring it to Vin': plays('truck', 'x^', 170),
  'the drill: drive like it is made of glass': plays('drill', 'x^', 150),
  'the hardware: chase the van, smash it, grab the crate': plays('guns', '^(Grab the crate|Get out)', 170),
  async 'the keycard: from behind, or the ugly way'(t) {
    const r = await in_(t, async (T) => { const o = {}, G = T.G; const near = async (back) => { let J = await T.errand('card', { god: true, traffic: false }); const m = T.s.peds.find((p) => p.outfit === 'suit' && p.role === 'ped' && p.mood === 'posh'); T.P.x = m.x + 4; T.P.z = m.z + 4; T.G.snap(); await T.run(0.6); const hold = () => { m.h = 0; m.state = 'idle'; m.t = 9; T.P.x = m.x; T.P.z = m.z + (back ? -1.2 : 1.2); }; await T.run(0.4, 1 / 30, hold); const f = T.offer(); T.use(); await T.run(0.3, 1 / 30, back ? null : hold); void J; return [f, m.state, !!m.dead, m]; }; const a = await near(true); o.back = a[0]; await T.run(1.5); o.quiet = [G.save.score.prep.card || 0, T.s.stars]; const b = await near(false); o.face = b[0]; o.runs = b[1]; T.s.hurtPed(b[3], 999, T.P); await T.run(0.3); T.P.x = b[3].x + 0.5; T.P.z = b[3].z; await T.run(0.3); o.dead = T.offer(); T.use(); await T.run(1); T.s.setHeat(0); await T.run(1.5); o.loud = G.save.score.prep.card || 0; return o; });
    t.ok(/hasn.t seen you/.test(r.back), `from behind: ${r.back}`); t.eq(r.quiet, [1, 0], 'and nobody notices'); t.ok(/can see you/.test(r.face), 'he can see you coming'); t.eq(r.runs, 'flee', 'then he runs'); t.ok(/Take the keycard/.test(r.dead || ''), `it can be taken off him: ${r.dead}`); t.eq(r.loud, 1, 'also counts');
  },
  async 'the uniforms: rob them or shoot them, then take the clothes'(t) {
    const r = await in_(t, async (T) => { const o = {}, G = T.G; for (const how of ['rob', 'kill']) { const J = await T.errand('suits', { god: true, traffic: false, nocops: true }); const L = T.s.peds.filter((p) => p.doing === 'talk' && p.outfit === 'cop'); T.P.x = L[0].x - 2; T.P.z = L[0].z + 3; T.G.snap(); await T.run(0.6); o[how + 'n'] = L.length; const got = []; for (const p of L) { if (how === 'kill') T.s.hurtPed(p, 999, T.P); else p.robbed = true; T.P.x = p.x + 0.8; T.P.z = p.z; await T.run(0.4, 1 / 30, () => { T.P.x = p.x + 0.8; T.P.z = p.z; }); const f = T.offer(); T.use(); await T.run(0.2); got.push([f, !!p.bare]); } await T.run(1); o[how] = got; o[how + 'done'] = G.save.score.prep.suits || 0; o[how + 'obj'] = document.querySelector('#obj').textContent; void J; } return o; });
    for (const k of ['rob', 'kill']) { t.eq(r[k + 'n'], 2, 'two couriers'); for (const [f, b] of r[k]) t.ok(/Take the uniform/.test(f || '') && b, `${k}: ${f}`); t.eq(r[k + 'done'], 1, `${k}: done, ${r[k + 'obj']}`); }
  },
  async 'break the thing you came for and it is over, with another try'(t) {
    const r = await in_(t, async (T) => { const o = {}; for (const id of ['truck', 'drill']) { const J = await T.errand(id, { god: true }); await T.run(0.5); T.s.wreck?.(J.T) ?? (J.T.hp = 0); if (!J.T.dead) T.s.hurtCar(J.T, 9999, null); await T.run(6); o[id] = [document.querySelector('#big').textContent, [...document.querySelectorAll('#big .btn')].map((b) => b.textContent)]; T.G.ui.unbig(); T.G.mode('play'); } return o; });
    for (const k in r) t.ok(/Failed/.test(r[k][0]) && r[k][1].includes('Retry'), `${k}: ${JSON.stringify(r[k])}`);
  },
  async 'the getaway: get in, lose them, deliver. Dents cost money, a retry starts outside'(t) {
    const r = await in_(t, async (T) => { const o = {}, G = T.G, P = T.P; await T.errand('card', { god: true }); G.jobs.drop(); const { theJob } = await import('/src/prep.js'), D = theJob(G.score); G.save.score.plan = 'loud'; D.done = { take: 20000, how: 'back', loud: true, raid: false, stars: 3, blown: true, hurt: 0, held: 4, tape: false, mates: 2, crew: 2 }; P.x = G.score.alley().x; P.z = G.score.alley().z; G.snap(); G.jobs.start(D, 1, 'score'); await T.run(0.5); o.stars = T.s.stars; o.crew = T.s.peds.filter((p) => p.role === 'crew').length; const f = G.save.bank; const b = await T.bot(230, /x^/, { done: () => !G.jobs.cur }); o.b = b; o.bank = G.save.bank - f; o.rows = T.rows(); o.n = G.save.score.n; G.ui.close(); return o; });
    t.more(r.stars, 2, 'hot from the first second'); t.eq(r.crew, 2, 'the crew rides along'); t.ok(r.n === 1, `delivered: ${r.b.obj} ${r.b.big} after ${r.b.t}s`); t.more(r.bank, 9000, 'still a fortune'); t.less(r.bank, 17100, 'minus the crew and the dents'); t.eq(r.b.bad, {}, 'nothing impossible'); t.note(`${r.b.t} seconds: ${r.rows.join(' / ')}`);
  },
};
