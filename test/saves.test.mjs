import { open } from './lib.mjs';

export const title = 'Saves: old ones, broken ones, and closing the page in the middle of things';
export const bare = true;
export const weight = 3;

const KEY = 'dopa-city-1', boot = async (t, save, o = {}) => { const g = await open(t.browser, t.base, { storage: save === null ? null : { [KEY]: typeof save === 'string' ? save : JSON.stringify(save) }, ...o }); await g.page.evaluate(() => document.querySelector('#play').click()); await g.page.waitForTimeout(300); return g; };
const old = { bank: 5000, dirty: 200, story: 4, fronts: { arcade: 1 }, up: { nitro: 1, tyres: 0, plate: 1, health: 1, fence: 0 }, guns: { pistol: 30, smg: 40 }, tapes: [1], gigs: { hit: 2 }, seen: {}, set: { music: 0.5, sfx: 0.8, buzz: true, q: 'medium' }, stats: { time: 9, wrecks: 2, kills: 3, escapes: 1, best: 10, earned: 900 } };
const look = (g) => g.page.evaluate(() => { const G = window.G; return { m: G.m, bank: G.save.bank, dirty: Math.floor(G.sim.dirty), story: G.save.story, rank: G.sim.rank, guns: Object.keys(G.sim.player.guns).filter((k) => k !== 'fists').sort(), lvl: G.save.lvl, hp: G.sim.player.maxHp }; });

export default {
  async 'a save from the very first version still works, phone and all'(t) {
    const g = await boot(t, old), r = await look(g); t.eq([r.bank, r.dirty, r.story, r.guns], [5000, 200, 4, ['pistol', 'smg']], 'kept'); t.more(r.hp, 100, 'health upgrade'); t.more(r.rank, 0, 'respect from old deeds'); const x = await g.page.evaluate(() => { const T = window.T, G = T.G; G.mode('play'); G.phone(); const o = []; for (const b of document.querySelectorAll('#sheet .tabs button')) { b.click(); o.push(/undefined|NaN|\[object/.test(document.querySelector('#sheet').innerText)); } G.ui.close(); return o; }); t.ok(x.length > 3 && !x.includes(true), 'every tab reads well'); await g.page.evaluate(() => window.T.run(3)); t.eq(g.errors, [], 'no errors'); await g.close();
  },
  async 'a broken save starts a new game instead of a blank page'(t) {
    await Promise.all(['{"bank":', 'null'].map(async (s) => { const g = await boot(t, s), r = await look(g); t.ok(['play', 'cine', 'pause', 'cut'].includes(r.m), `${s}: runs`); t.eq([r.story, r.bank], [0, 0], `${s}: a new game`); t.eq(g.errors, [], s); await g.close(); }));
  },
  async 'no storage at all (private browsing) still plays'(t) {
    const g = await open(t.browser, t.base, { bench: false }); await g.page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('no storage'); } }); }); await g.page.reload(); await g.page.waitForFunction(() => window.G, null, { timeout: 30000 }); await g.page.evaluate(() => document.querySelector('#play').click()); await g.page.waitForTimeout(500); const m = await g.page.evaluate(() => { window.G.store(); return window.G.m; }); t.ok(m, 'plays'); t.eq(g.errors, [], 'no errors'); await g.close();
  },
};
