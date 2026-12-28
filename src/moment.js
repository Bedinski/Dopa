// What is true right now, so that nobody says "morning" at midnight.
// A line may start with the tags it needs: 'night,beach|Beach is better at night.' All of them have to hold; '!' turns one round.
// Words in {braces} are filled in from what the city knows, and the line waits until there is something to fill in.
import { makeRng, dist } from './util.js';
import { hoodOf, HOODS } from './trade.js';
import { BLOCKS, CREWS } from './turf.js';
import { NAMES, worn, called } from './fame.js';

/** words have their own dice, so a new line in a list never changes a fight */
export const voice = makeRng((Date.now() ^ (Math.random() * 1e9)) >>> 0);
/** every tag a line may ask for */
export const TAGS = ['day', 'night', 'morning', 'noon', 'evening', 'late', 'rain', 'dry', 'docks', 'old', 'park', 'mid', 'centre', 'beach', 'inside', 'nobody', 'known', 'boss', 'armed', 'unarmed', 'bloody', 'hurt', 'high', 'dog', 'crew', 'car', 'cops', 'calm', 'baron', 'gone', 'truth', 'mine', 'rival', 'shots', 'killed', 'robbed', 'escaped', 'shopnews', 'casinonews', 'cornernews', 'copnews', 'rich', 'bag', 'feared', 'hero', ...Object.keys(NAMES)];
const NEWS = 480, cache = new Map(), cut = (l) => { let c = cache.get(l); if (!c) { const i = l.indexOf('|'), on = i < 0 ? [] : l.slice(0, i).split(','); cache.set(l, c = { t: l.slice(i + 1), on, need: [...l.slice(i + 1).matchAll(/\{(\w+)\}/g)].map((m) => m[1]) }); } return c; };

/** M.on is a set of tags, M.w the words */
export function moment(G) {
  const s = G.sim, P = s.player, S = G.save; if (G._m && Math.abs(s.t - G._m.t) < 0.4 && G._m.room === s.room) return G._m; const F = s.focus(), h = G.gfx.hour, on = new Set(), w = {}, add = (k, v) => { if (v) on.add(k); };
  add('day', h >= 6 && h < 19.5); add('night', h >= 19.5 || h < 6); add('morning', h >= 6 && h < 10.5); add('noon', h >= 11 && h < 15); add('evening', h >= 17 && h < 21); add('late', h >= 23 || h < 5); add('rain', G.gfx.rain > 0.35); add('dry', G.gfx.rain < 0.1);
  const at = s.room && G.outside ? G.outside : F, hood = hoodOf(at.x, at.z); on.add(hood); w.hood = HOODS[hood][0]; add('inside', !!s.room); add('nobody', s.rank < 1); add('known', s.rank >= 2); add('boss', s.rank >= 4);
  add('armed', P.w !== 'fists' && !P.car); add('unarmed', P.w === 'fists' && !P.car); add('bloody', P.actor?.bld.value > 0.3 && !P.car); add('hurt', P.hp < P.maxHp * 0.35); add('high', Object.keys(G.drugs?.on || {}).some((k) => !G.drugs.on[k].ebb)); if (G.dog?.near && !s.room) { on.add('dog'); w.dog = S.dog.name; } add('crew', s.crew.length > 0); add('car', !!P.car); add('cops', s.stars > 0); add('calm', !s.stars); add('baron', S.story < 8); add('gone', S.story >= 8); add('truth', S.story > 5); add('rich', G.funds > 20000); add('bag', G.trade?.held > 2);
  { const n = worn(S); if (n) { on.add(n.id); add('feared', n.id !== 'hero'); w.called = called(S); } }
  const b = !s.room && BLOCKS.find((q) => dist(q.x, q.z, F.x, F.z) < 34); if (b && G.turf?.open) { w.block = b.name; if (G.turf.own[b.id]) on.add('mine'); else { on.add('rival'); w.crew = CREWS[b.crew].name; } }
  const since = (t, n) => t !== undefined && s.t >= t && s.t - t < n; add('shots', since(s.shotT, 14)); add('killed', since(P.killT, 50)); add('robbed', since(G.life?.mugT, 45)); add('escaped', since(G.freeT, 70) && !s.stars); for (const k in G.news || {}) if (since(G.news[k].t, NEWS)) { on.add(k + 'news'); Object.assign(w, G.news[k].w); }
  return (G._m = { t: s.t, room: s.room, on, w });
}
/** something people will still be talking about in a few minutes. k: shop, casino, corner, cop */
export function news(G, k, w = {}) { (G.news ||= {})[k] = { t: G.sim.t, w }; }
export const fits = (l, M) => { const c = cut(l); return c.on.every((q) => (q[0] === '!' ? !M.on.has(q.slice(1)) : M.on.has(q))) && c.need.every((q) => M.w[q]); };
export const fill = (l, M) => cut(l).t.replace(/\{(\w+)\}/g, (_, k) => M.w[k] ?? '');

const said = [];
export const hush = () => { said.length = 0; };
/** things nobody would talk past */
const URGENT = ['cops', 'shots', 'killed', 'hurt', 'bloody', 'high', 'shopnews', 'casinonews', 'cornernews', 'copnews'];
/** one line out of a list. What nobody could ignore comes first, lines about this very moment win three times as often, and nothing comes back until forty others have been said */
export function pick(list, M, of = (l) => l) {
  let L = list.filter((l) => fits(of(l), M)); if (!L.length) return null; const fresh = L.filter((l) => !said.includes(of(l))); if (!fresh.length) { const l = L.reduce((a, b) => (said.lastIndexOf(of(b)) < said.lastIndexOf(of(a)) ? b : a)); said.push(of(l)); return l; } L = fresh; if (voice() < 0.7) { const now = L.filter((l) => cut(of(l)).on.some((q) => URGENT.includes(q))); if (now.length) L = now; } const W = L.map((l) => 1 + 2 * cut(of(l)).on.filter((q) => q[0] !== '!').length); let u = voice() * W.reduce((a, b) => a + b, 0), i = 0; while (i < L.length - 1 && (u -= W[i]) > 0) i++; const l = L[i]; said.push(of(l)); if (said.length > 40) said.shift(); return l;
}
/** the same, ready to be said */
export const speak = (G, list) => { const M = moment(G), l = pick(list, M); return l === null ? '' : fill(l, M); };
