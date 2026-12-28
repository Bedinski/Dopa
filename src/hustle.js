// Hustles: three small side bets that are always running. They count by themselves, pay by themselves and never expire.
import { rnd, makeRng } from './util.js';

export const HUSTLES = {
  gang: { t: "Drop # of the Baron's people", n: [6, 10, 14], need: (S) => S.story > 2 }, copcar: { t: 'Wreck # cop cars', n: [3, 5, 8] }, drift: { t: 'Drift # times', n: [6, 10, 15] }, near: { t: 'Get # near misses', n: [5, 8, 12] }, air: { t: 'Catch air # times', n: [2, 4] },
  escape: { t: 'Lose the cops # times', n: [2, 3] }, hot: { t: 'Shake off three stars or more', n: [1] }, gear: { t: 'Pick up # pieces of gear', n: [3, 5] }, combo: { t: 'Land a ×8 combo', n: [1] }, sell: { t: 'Sell Vin # cars', n: [2, 3] }, triple: { t: 'Kill three people in one breath', n: [1, 1, 2], need: (S) => S.story > 2 },
  pistol: { t: 'Kill # with the pistol', n: [5, 8], need: (S) => S.guns.pistol !== undefined }, smg: { t: 'Kill # with the SMG', n: [6, 10], need: (S) => S.guns.smg !== undefined }, shotgun: { t: 'Kill # with the shotgun', n: [5, 8], need: (S) => S.guns.shotgun !== undefined }, car: { t: 'Run down # people who deserve it', n: [3, 5], need: (S) => S.story > 2 }, rage: { t: 'Go on a Rampage # times', n: [2, 3], need: (S) => S.story > 2 },
};
export const hustleText = (h) => HUSTLES[h.k].t.replace('#', h.of);
/** keep three on the list, never two alike, only ones you can do right now */
export function fillHustles(S) { S.hustles = (S.hustles || []).filter((h) => HUSTLES[h.k]); while (S.hustles.length < 3) { const k = rnd.pick(Object.keys(HUSTLES).filter((q) => !S.hustles.some((h) => h.k === q) && q !== S.lastHustle && (!HUSTLES[q].need || HUSTLES[q].need(S)))), n = HUSTLES[k].n; S.hustles.push({ k, n: 0, of: n[Math.min(n.length - 1, Math.floor((S.lvl - 1) / 5 + rnd()))] }); } return S.hustles; }


/* ---------- today's contracts ---------- */
// three a day, picked by the date, harder and better paid from left to right. Miss a day and nothing happens
const DAILY = {
  easy: { kill: ['Drop # people who had it coming', 12], drift: ['Drift # times', 15], near: ['Get # near misses', 14], air: ['Catch air # times', 4], rob: ['Rob # people', 5], gear: ['Pick up # pieces of gear', 6], dodge: ['Dodge # bullets', 5], warn: ['Fire # warning shots', 4, (S) => S.guns?.pistol !== undefined || S.story > 0], grab: ['Take # hostages', 3], bet: ['Win # bets at the Golden Gator', 5, (S) => S.story > 0], street: ['Sell # on the street', 8, (S) => S.story > 1], hunch: ['Make money on # bets or shares', 2, (S) => S.story > 1] },
  mid: { escape: ['Lose the cops # times', 3], sell: ['Sell Vin # cars', 3], copcar: ['Wreck # cop cars', 6], rage: ['Go on a Rampage # times', 3], boom: ['Blow up # people', 6, (S) => S.story > 2], dog: ['Let the dog bite # people', 12, (S) => S.dog && !S.dog.home], gig: ['Finish # side jobs', 2, (S) => S.story > 1], ransom: ['Sell back # people', 2, (S) => S.story > 0], dose: ['Throw drugs at # people', 5, (S) => S.story > 1], shop: ['Rob # shops', 2, (S) => S.story > 0], bigwin: ['Win $1,000 on one bet', 1, (S) => S.story > 2 && S.bank >= 1500], deliver: ['Deliver # orders', 3, (S) => S.story > 1], spot: ['Catch # undercover cops', 2, (S) => S.story > 2] },
  hard: { swap: ['Trade a hostage with the cops', 1], ghost: ['Rob a shop and never get seen', 1, (S) => S.story > 1], turf: ['Take or defend a corner', 1, (S) => S.story > 2], trade: ['Make $# moving product', 900, (S) => S.story > 1], elite: ['Kill # with a name', 3, (S) => S.story > 2], hot: ['Shake off three stars or more', 1], triple: ['Kill three in one breath, # times', 3, (S) => S.story > 2], gang: ["Drop # of anybody's crew", 25, (S) => S.story > 2] },
};
const TIER = Object.keys(DAILY);
export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const dailyText = (c) => DAILY[TIER[c.r]][c.k][0].replace('#', c.of);
/** the list for a given day, only things you can already do */
export function fillDaily(S, day = today()) { if (S.day?.d === day && S.day.L.every((c) => DAILY[TIER[c.r]]?.[c.k])) return S.day; let h = 2166136261; for (const c of day + '!dopa') h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const R = makeRng(h), used = []; S.day = { d: day, L: TIER.map((t, r) => { const K = Object.keys(DAILY[t]).filter((k) => !used.includes(k) && (!DAILY[t][k][2] || DAILY[t][k][2](S))), k = K[Math.floor(R() * K.length)]; used.push(k); return { r, k, n: 0, of: DAILY[t][k][1], got: false }; }) }; return S.day; }
