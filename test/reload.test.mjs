import { open } from './lib.mjs';

export const title = 'Reloading: closing the page in the middle of things';
export const bare = true;
export const weight = 2;

const KEY = 'dopa-city-1', boot = async (t, save, o = {}) => { const g = await open(t.browser, t.base, { storage: save === null ? null : { [KEY]: typeof save === 'string' ? save : JSON.stringify(save) }, ...o }); await g.page.evaluate(() => document.querySelector('#play').click()); await g.page.waitForTimeout(300); return g; };
const old = { bank: 5000, dirty: 200, story: 4, fronts: { arcade: 1 }, up: { nitro: 1, tyres: 0, plate: 1, health: 1, fence: 0 }, guns: { pistol: 30, smg: 40 }, tapes: [1], gigs: { hit: 2 }, seen: {}, set: { music: 0.5, sfx: 0.8, buzz: true, q: 'medium' }, stats: { time: 9, wrecks: 2, kills: 3, escapes: 1, best: 10, earned: 900 } };
const look = (g) => g.page.evaluate(() => { const G = window.G; return { m: G.m, bank: G.save.bank, dirty: Math.floor(G.sim.dirty), story: G.save.story, rank: G.sim.rank, guns: Object.keys(G.sim.player.guns).filter((k) => k !== 'fists').sort(), lvl: G.save.lvl, hp: G.sim.player.maxHp }; });

export default {
  async 'closing the page mid-job keeps the cash and the chapter, not the job'(t) {
    const g = await boot(t, old); await g.page.evaluate(async () => { const T = window.T, G = T.G; G.mode('play'); G.jobs.start(G.jobs.story, 1, 'story'); await T.real(() => { if (G.ui.choose) G.ui.choose(0); G.ui.say1?.(true); return G.m === 'play' && G.jobs.cur; }, 5000); G.sim.dirty = 777; G.store(); }); await g.page.reload(); await g.page.waitForFunction(() => window.G); await g.page.evaluate(() => document.querySelector('#play').click()); await g.page.waitForTimeout(300); const r = await look(g), J = await g.page.evaluate(() => !!window.G.jobs.cur); t.eq([r.story, r.dirty, J], [4, 777, false], 'back on the street'); t.eq(g.errors, [], 'no errors'); await g.close();
  },
  async 'closing it inside a shop, holding somebody, puts you back outside'(t) {
    const g = await boot(t, old); await g.page.evaluate(async () => { const T = window.T, G = T.G; await T.fresh({ save: { story: 4 }, guns: { pistol: 30 }, w: 'pistol' }); const p = G.places.find((q) => q.id === 'pawn'); T.P.x = p.x; T.P.z = p.z + 1; G.snap(); await T.run(0.3); T.use(); await T.real(() => T.s.room?.id === 'pawn' && !G.busy, 6000); G.heist.start(); await T.run(0.5); G.sim.dirty = 350; G.store(); }); await g.page.reload(); await g.page.waitForFunction(() => window.G); await g.page.evaluate(() => document.querySelector('#play').click()); await g.page.waitForTimeout(300); const r = await look(g), o = await g.page.evaluate(() => [window.G.sim.room, window.G.sim.stars, window.G.sim.player.x < 400]); t.eq([o[0] ?? null, o[1], o[2], r.dirty], [null, 0, true, 350], 'outside, clean, paid'); await g.close();
  },
};
