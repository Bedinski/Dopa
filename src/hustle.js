// Hustles: three small side bets that are always running. They count by themselves, pay by themselves and never expire.
import { rnd } from './util.js';

export const HUSTLES = {
  gang: { t: "Drop # of the Baron's people", n: [6, 10, 14], need: (S) => S.story > 2 }, copcar: { t: 'Wreck # cop cars', n: [3, 5, 8] }, drift: { t: 'Drift # times', n: [6, 10, 15] }, near: { t: 'Get # near misses', n: [5, 8, 12] }, air: { t: 'Catch air # times', n: [2, 4] },
  escape: { t: 'Lose the cops # times', n: [2, 3] }, hot: { t: 'Shake off three stars or more', n: [1] }, gear: { t: 'Pick up # pieces of gear', n: [3, 5] }, combo: { t: 'Land a ×8 combo', n: [1] }, sell: { t: 'Sell Vin # cars', n: [2, 3] }, triple: { t: 'Kill three people in one breath', n: [1, 1, 2], need: (S) => S.story > 2 },
  pistol: { t: 'Kill # with the pistol', n: [5, 8], need: (S) => S.guns.pistol !== undefined }, smg: { t: 'Kill # with the SMG', n: [6, 10], need: (S) => S.guns.smg !== undefined }, shotgun: { t: 'Kill # with the shotgun', n: [5, 8], need: (S) => S.guns.shotgun !== undefined }, car: { t: 'Run down # people who deserve it', n: [3, 5], need: (S) => S.story > 2 }, rage: { t: 'Go on a Rampage # times', n: [2, 3], need: (S) => S.story > 2 },
};
export const hustleText = (h) => HUSTLES[h.k].t.replace('#', h.of);
/** keep three on the list, never two alike, only ones you can do right now */
export function fillHustles(S) { S.hustles = (S.hustles || []).filter((h) => HUSTLES[h.k]); while (S.hustles.length < 3) { const k = rnd.pick(Object.keys(HUSTLES).filter((q) => !S.hustles.some((h) => h.k === q) && q !== S.lastHustle && (!HUSTLES[q].need || HUSTLES[q].need(S)))), n = HUSTLES[k].n; S.hustles.push({ k, n: 0, of: n[Math.min(n.length - 1, Math.floor((S.lvl - 1) / 5 + rnd()))] }); } return S.hustles; }
