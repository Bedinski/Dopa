// Keeping your progress. The game saves by itself every few seconds while you play, whenever something important happens, and when
// you put the phone away. Two slots take turns, each with a checksum, so a write that goes wrong can only lose the last few seconds.
// A third copy sits in the browser's database in case the first two are wiped. Nothing in a save is trusted: whatever does not make
// sense is put right on the way in.
import { SLOTS, SKILLS, AFFIX, LEGENDS, BASES } from './loot.js';
import { MODELS } from './cars.js';
import { soundCar, soundGun } from './custom.js';
import { sound, GOODS } from './goods.js';
import { DEEDS, STOCKS } from './hunch.js';
import { FITS } from './clothes.js';
import { REGULARS } from './folktalk.js';
import { SHOPS } from './shops.js';
import { WOMEN, DATES, GIFTS, woman } from './women.js';
import { sound as fame } from './fame.js';
import { BOSSES, FRONTS } from './firms.js';
import { EXTRA, HOMES, QUIRKS } from './homes.js';
import { STYLE } from './interior.js';
import { REALTORS, TENANTS } from './realtors.js';
import { WHAT } from './headlines.js';
import { NIGHTS } from './blackout.js';

export const KEYS = ['dopa-city-1', 'dopa-city-1b'], OLD = 'dopa-city-old', V = 2, EVERY = 8;
const TAB = Math.random().toString(36).slice(2, 9);
/* ---------- the envelope ---------- */
export function sum(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
/** the save as text, with who wrote it, when, and a checksum in front */
export function seal(save, n, at = Date.now(), tab = TAB) { const body = JSON.stringify(save); return `{"$":${JSON.stringify({ v: V, n, at, tab, sum: sum(body) })}${body === '{}' ? '' : ','}${body.slice(1)}`; }
/** text back into a save: { save, n, at, tab, ok }. Null when it is not a save at all. Saves from before the envelope have no number */
export function unseal(text) {
  let o; try { o = JSON.parse(text); } catch { return null; } if (!o || typeof o !== 'object' || Array.isArray(o)) return null; const { $: e, ...save } = o; if (!Object.keys(save).length) return null; if (!e || typeof e !== 'object') return { save, n: 0, at: 0, ok: true }; return { save, n: +e.n || 0, at: +e.at || 0, tab: e.tab, ok: e.sum === sum(JSON.stringify(save)) };
}
/** the newest one that is whole; a damaged one only when there is nothing else */
export const best = (L) => L.filter(Boolean).sort((a, b) => b.ok - a.ok || b.n - a.n || b.at - a.at)[0] || null;

/* ---------- putting things right ---------- */
const num = (v, d = 0, lo = 0, hi = 1e12) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d), obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), int = (v, d, lo, hi) => Math.round(num(v, d, lo, hi));
/** the same shape as the pattern: numbers stay numbers, lists stay lists. Things the pattern does not know are left alone */
export function shape(v, like) {
  if (typeof like === 'number') return num(v, like); if (typeof like === 'boolean') return typeof v === 'boolean' ? v : like; if (Array.isArray(like)) return Array.isArray(v) ? v : [...like]; if (!obj(like)) return v ?? like; if (!obj(v)) return structuredClone(like); const o = { ...v }; for (const k in like) o[k] = shape(v[k], like[k]); return o;
}
/** an object that maps names to amounts */
const tally = (o, ok = () => true, hi = 1e9) => { if (!obj(o)) return {}; const r = {}; for (const k in o) if (ok(k) && typeof o[k] === 'number' && Number.isFinite(o[k]) && o[k] >= 0) r[k] = Math.min(hi, o[k]); return r; };
/** the car business: orders that make no sense are forgotten, the counters stay */
const order = (o) => obj(o) && ['sunny', 'colonel', 'rosa', 'moth'].includes(o.d) && Object.hasOwn(MODELS, o.m) && ['plain', 'alarm', 'guard', 'mint', 'rush'].includes(o.k) && Number.isFinite(o.v) && Number.isFinite(o.left) && (o.c === undefined || (Number.isInteger(o.c) && o.c >= 0 && o.c < 6));
const trade = (b) => ({ list: Array.isArray(b.list) ? b.list.filter(order) : [], fam: tally(b.fam), got: tally(b.got, (k) => Object.hasOwn(MODELS, k), 1), tide: tally(b.tide, undefined, 1.4), glut: tally(b.glut, undefined, 9), n: int(b.n, 0, 0, 1e9), done: int(b.done, 0, 0, 1e9), wait: num(b.wait, 0, 0, 60), turn: num(b.turn, 0, 0, 45) });
/** the street: how hot each part of town is, who likes you, who is waiting, what your corners still have */
const WHO = ['skids', 'tuna', 'brick', 'kiki', 'doyle', 'socks', 'abby', 'tooth', 'marlowe', 'reyes', 'new'], AREA = ['docks', 'old', 'park', 'mid', 'centre', 'beach'];
const wares = (o) => { const T = tally(o), B = {}; for (const id in T) { const k = sound(id); if (k && T[id] > 0) B[k] = Math.round((B[k] || 0) + T[id]); } return B; };
const deal = (o) => obj(o) && WHO.includes(o.who) && Object.hasOwn(GOODS, o.g) && Number.isInteger(o.n) && o.n > 0 && o.n < 99 && [0, 1, 2, 3].includes(o.q) && [o.x, o.z, o.left].every(Number.isFinite) && ['real', 'cop', 'thief'].includes(o.is) && typeof o.t === 'string';
const street = (b) => ({ heat: tally(b.heat, (k) => AREA.includes(k), 1), love: tally(b.love, (k) => WHO.includes(k), 5), orders: Array.isArray(b.orders) ? b.orders.filter(deal).slice(0, 6) : [], stock: obj(b.stock) ? Object.fromEntries(Object.entries(b.stock).filter(([k, v]) => /^\d+$/.test(k) && +k < 12 && obj(v)).map(([k, v]) => [k, wares(v)])) : {}, sold: int(b.sold, 0, 0, 1e9), done: int(b.done, 0, 0, 1e9) });
/** bets that make no sense are paid back by nobody: they are simply gone */
const chart = (h) => (Array.isArray(h) && h.length && h.every((v) => Number.isFinite(v) && v >= 0) ? h.slice(-40) : null);
const quiz = (m) => obj(m) && typeof m.q === 'string' && [m.id, m.len, m.left, m.yes, m.no, m.cost, m.n].every((v) => Number.isFinite(v) && v >= 0) && m.len > 0 && m.left <= m.len && !!chart(m.hist) && (m.deed ? Object.hasOwn(DEEDS, m.deed) && m.of > 0 && Number.isFinite(m.p0) : m.good ? Object.hasOwn(GOODS, m.good) && AREA.includes(m.hood) && m.at > 0 : Object.hasOwn(WHAT, m.w) && Number.isFinite(m.x));
const hunch = (b) => ({ q: Array.isArray(b.q) ? b.q.filter(quiz).slice(0, 8) : [], px: obj(b.px) ? Object.fromEntries(Object.entries(b.px).filter(([k, v]) => Object.hasOwn(STOCKS, k) && obj(v) && Number.isFinite(v.x) && chart(v.h)).map(([k, v]) => [k, { x: Math.max(-0.9, Math.min(0.9, v.x)), h: chart(v.h) }])) : {}, own: obj(b.own) ? Object.fromEntries(Object.entries(b.own).filter(([k, v]) => Object.hasOwn(STOCKS, k) && obj(v) && v.n > 0 && v.cost >= 0 && [v.n, v.cost].every(Number.isFinite))) : {}, feed: Array.isArray(b.feed) ? b.feed.filter((f) => obj(f) && typeof f.t === 'string' && Number.isFinite(f.h)).slice(0, 14) : [], n: int(b.n, 0, 0, 1e9), stake: [50, 250, 1000, 5000].includes(b.stake) ? b.stake : 50, sure: tally(b.sure), net: Number.isFinite(b.net) ? b.net : 0 });
/** homes: anything odd about one and it goes back on the market */
const pos = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);
const offer = (o) => obj(o) && typeof o.n === 'string' && typeof o.t === 'string' && [o.v, o.left].every((v) => Number.isFinite(v) && v > 0);
const quirk = (q) => obj(q) && Object.hasOwn(QUIRKS, q.k) && (['w', 't'].includes(q.s) || (Number.isInteger(q.s) && q.s >= 0 && q.s < 6));
const home = (h) => { if (!obj(h) || !Object.hasOwn(REALTORS, h.who) || !Number.isFinite(h.wear) || !Array.isArray(h.q)) return null; const o = { ...h, wear: Math.max(0, Math.min(0.95, h.wear)), off: Math.max(0.3, Math.min(1.6, pos(h.off, 1))), q: h.q.filter(quirk).slice(0, 9), style: Object.hasOwn(STYLE, h.style) ? h.style : 'bare', up: tally(h.up, (k) => Object.hasOwn(EXTRA, k), 1), seed: pos(h.seed, 7), left: pos(h.left, 300) }; for (const q of o.q) if (q.n !== undefined) q.n = pos(q.n); for (const k of ['paid', 'spent', 'thief', 'ammo', 'farm', 'ball']) if (o[k] !== undefined) o[k] = pos(o[k]); if (o.own) { o.own = 1; o.paid = pos(o.paid); o.spent = pos(o.spent); } o.sale = obj(o.sale) && Array.isArray(o.sale.L) ? { L: o.sale.L.filter(offer).slice(0, 3).map((q) => ({ ...q, ask: pos(q.ask) })), next: pos(o.sale.next, 20) } : null; o.rent = obj(o.rent) && typeof o.rent.n === 'string' && TENANTS[o.rent.i] && pos(o.rent.pay, -1) >= 0 ? { ...o.rent, next: pos(o.rent.next, 200), bad: obj(o.rent.bad) && typeof o.rent.bad.t === 'string' && pos(o.rent.bad.v, -1) >= 0 ? { ...o.rent.bad, left: pos(o.rent.bad.left, 60) } : null } : null; if (o.want && !(Array.isArray(o.want) && o.want.every((i) => TENANTS[i]))) delete o.want; if (o.coin && !Object.hasOwn(STOCKS, o.coin)) delete o.coin; return o; };
const estate = (b) => { const L = {}; if (obj(b.L)) for (const id in b.L) { const h = Object.hasOwn(HOMES, id) && home(b.L[id]); if (h) L[id] = h; } return { px: obj(b.px) ? Object.fromEntries(Object.entries(b.px).filter(([k, v]) => AREA.includes(k) && obj(v) && Number.isFinite(v.x)).map(([k, v]) => [k, { x: Math.max(-0.75, Math.min(0.8, v.x)), h: chart(v.h) || [] }])) : {}, L, n: int(b.n, 0, 0, 1e9), sold: int(b.sold, 0, 0, 1e9), made: Number.isFinite(b.made) ? b.made : 0, home: L[b.home]?.own ? b.home : null }; };
const biz = (b) => { const L = {}; if (obj(b.L)) for (const k in b.L) if (Object.hasOwn(FRONTS, k) && obj(b.L[k])) { const q = b.L[k], w = (L[k] = { side: int(q.side, 0, 0, 2) }); if (Object.hasOwn(BOSSES, q.boss)) w.boss = q.boss; for (const n of ['boost', 'shut', 'crate', 'paid']) if (pos(q[n], 0) > 0) w[n] = n === 'crate' ? Math.min(3, q[n]) : q[n]; if (obj(q.ev) && ['raid', 'day'].includes(q.ev.k)) w.ev = { k: q.ev.k, i: int(q.ev.i, 0, 0, 2), left: pos(q.ev.left, 60) }; if (obj(q.hit)) w.hit = { left: pos(q.hit.left, 60) }; } return { L, ...(pos(b.gain, 0) ? { gain: Math.min(20, b.gain) } : {}), ...(pos(b.best, 0) ? { best: int(b.best, 0, 0, 9999) } : {}), ...(pos(b.lift, 0) ? { lift: b.lift } : {}) }; };
const tint = (v) => Number.isInteger(v) && v >= 0 && v <= 0xffffff, wear = (b) => { const own = { hero: 1, ...tally(b.own, (k) => Object.hasOwn(FITS, k), 1) }, c = {}; if (obj(b.c)) for (const k in b.c) if (own[k] && obj(b.c[k])) c[k] = Object.fromEntries(Object.entries(b.c[k]).filter(([q, v]) => ['top', 'pants', 'shoe'].includes(q) && tint(v))); return { own, fit: own[b.fit] ? b.fit : 'hero', c, ...(tint(b.hair) ? { hair: b.hair } : {}) }; };
export function thing(i) {
  if (!obj(i) || !Object.hasOwn(SLOTS, i.s)) return null; const p = num(i.p, 0, 1, 9999); if (!p) return null; const o = { ...i, p, r: int(i.r, 0, 0, 4), n: typeof i.n === 'string' && i.n ? i.n : SLOTS[i.s].name }; if (o.b !== undefined) o.b = int(o.b, 0, 0, BASES[i.s].length - 1); if (o.a !== undefined) o.a = Array.isArray(o.a) ? o.a.filter((q) => Array.isArray(q) && Object.hasOwn(AFFIX, q[0]) && Number.isFinite(q[1])) : []; if (o.u !== undefined && !Object.hasOwn(LEGENDS, o.u)) delete o.u; return o;
}
/** everybody you know. Somebody who does not exist any more is dropped, the rest keeps its hearts */
const love = (L) => { const w = {}; let n = 0; if (obj(L.w)) for (const id in L.w) { const r = L.w[id]; if (!obj(r) || !woman(id) || (!Object.hasOwn(WOMEN, id) && ++n > 12)) continue; const q = { b: num(r.b, 0, 0, 240), t: int(r.t, 0, 0, 4), m: num(r.m, 60, 0, 100), at: num(r.at), n: int(r.n, 0, 0, 1e6), d: tally(r.d, (k) => Object.hasOwn(DATES, k)), g: tally(r.g, (k) => Object.hasOwn(GIFTS, k)), k: Array.isArray(r.k) ? r.k.filter((k) => Object.hasOwn(GIFTS, k)).slice(0, 12) : [], s: int(r.s, 0, 0, 9) }; for (const k of ['x', 'key', 'kiss', 'share']) if (r[k]) q[k] = k === 'key' ? int(r[k], 0, 0, 2) : 1; for (const k of ['nights', 'tx', 'out', 'sry', 'kissT']) if (r[k] !== undefined) q[k] = num(r[k]); if (typeof r.lastD === 'string') q.lastD = r.lastD; if (typeof r.sus === 'string' && woman(r.sus)) q.sus = r.sus; if (Array.isArray(r.last) && r.last.length === 3 && r.last.every((v) => typeof v === 'string')) q.last = r.last; w[id] = q; } const has = (id) => typeof id === 'string' && Object.hasOwn(w, id) && !w[id].x, o = { w, in: Array.isArray(L.in) ? L.in.filter((q) => obj(q) && has(q.id) && (typeof q.w === 'string' || Number.isInteger(q.i))).slice(-6).map((q) => ({ ...(typeof q.w === 'string' ? { w: q.w } : { i: q.i }), id: q.id, t: num(q.t) })) : [] }; if (has(L.gf)) o.gf = L.gf; if (has(L.home)) o.home = L.home; for (const k of ['giftT', 'bail', 'rest', 'swipe']) if (L[k] !== undefined) o[k] = num(L[k]); return o; };
/** things not every save has. A wrong one is dropped, and whoever owns it starts it again */
const MAY = {
  hunch: obj, black: obj, estate: obj, wear: obj, motors: obj, biz: obj, creed: obj, infamy: obj, street: obj, folk: obj, book: obj, cars: Array.isArray, mods: obj, boost: obj, ride: Number.isFinite, love: obj, turf: obj, toss: obj, stash: obj, shops: obj, gator: obj, mast: obj, dog: (v) => obj(v) && typeof v.name === 'string', day: (v) => obj(v) && Array.isArray(v.L) && v.L.every(obj), hustles: (v) => Array.isArray(v) && v.every((h) => obj(h) && Number.isFinite(h.n) && h.of > 0), at: (v) => obj(v) && [v.x, v.z, v.h].every(Number.isFinite), job: (v) => obj(v) && typeof v.kind === 'string',
  score: (v) => obj(v) && obj(v.prep) && obj(v.crew) && Array.isArray(v.pics), hot: Number.isFinite, favour: Number.isFinite, dirty: Number.isFinite, hp: Number.isFinite, armor: Number.isFinite, hour: Number.isFinite, tenth: Number.isFinite, parts: Number.isFinite, w: (v) => typeof v === 'string', draft: (v) => v === null || (Array.isArray(v) && v.every((c) => obj(c) && Object.hasOwn(SKILLS, c.k))),
};
/** who knows you on the street. Trust, favors, grudges, and people who will look for you later */
function folk(v) {
  const o = { L: {}, old: [], n: int(v.n, 0, 0, 1e9) }; if (obj(v.L)) for (const k in v.L) { const q = v.L[k]; if (!Object.hasOwn(REGULARS, k) || !obj(q)) continue; const R = (o.L[k] = { t: int(q.t, 0, 0, 2), n: int(q.n, 0, 0, 1e6) }); for (const f of ['met', 'wrong', 'dead']) if (q[f]) R[f] = 1; if (pos(q.gen)) R.gen = int(q.gen, 0, 0, 9); for (const f of ['at', 'heard', 'gift']) if (Number.isFinite(q[f])) R[f] = q[f]; }
  if (Array.isArray(v.old)) o.old = v.old.filter((q) => obj(q) && ['thanks', 'sour'].includes(q.k) && Number.isFinite(q.at) && obj(q.o)).slice(-8); if (typeof v.code === 'string' && Object.hasOwn(SHOPS, v.code)) o.code = v.code; if (pos(v.tips)) o.tips = int(v.tips, 0, 0, 1e9); return o;
}
export function repair(save, blank, guns = ['pistol', 'smg', 'shotgun', 'launcher']) {
  const s = { ...save }; for (const k in MAY) if (s[k] !== undefined && !(k === 'job' && s[k] === null) && !MAY[k](s[k])) delete s[k]; const o = shape(s, blank); o.lvl = int(o.lvl, 1, 1, 999); o.story = int(o.story, 0, 0, 99); o.picks = int(o.picks, 0, 0, 99);
  const G = {}; for (const k in o.gear) { const i = thing(o.gear[k]); if (i && i.s === k) G[k] = i; } o.gear = G; o.bag = o.bag.map(thing).filter(Boolean); o.guns = tally(o.guns, (k) => guns.includes(k), 9999); o.skills = tally(o.skills, (k) => Object.hasOwn(SKILLS, k), 999); o.fronts = tally(o.fronts); o.gigs = tally(o.gigs, undefined, 999); if (o.stash) o.stash = wares(o.stash); if (o.street) o.street = street(o.street); if (o.love) o.love = love(o.love); if (o.hunch) o.hunch = hunch(o.hunch); if (o.estate) o.estate = estate(o.estate); if (o.creed) o.creed = Object.fromEntries(Object.entries(o.creed).filter(([k, v]) => +k > 0 && +k < 10 && ['fear', 'love'].includes(v))); if (o.infamy) o.infamy = fame(o.infamy); if (o.folk) o.folk = folk(o.folk); if (o.black) { const b = o.black; o.black = { L: Array.isArray(b.L) ? b.L.filter((k) => Object.hasOwn(NIGHTS, k)) : [], n: int(b.n, 0, 0, 1e9), right: int(b.right, 0, 0, 1e9), ...(Object.hasOwn(NIGHTS, b.last) ? { last: b.last } : {}), ...(Number.isFinite(b.at) ? { at: b.at } : {}), ...(pos(b.wed, 0) ? { wed: int(b.wed, 0, 0, 999) } : {}) }; } if (o.wear) o.wear = wear(o.wear); if (o.biz) o.biz = biz(o.biz); o.fronts = tally(o.fronts, (k) => Object.hasOwn(FRONTS, k), 3); if (o.motors) o.motors = { had: tally(o.motors.had), bad: o.motors.bad ? 1 : 0, loan: obj(o.motors.loan) && ['id', 'per', 'left', 'miss'].every((k) => pos(o.motors.loan[k], -1) >= 0) && typeof o.motors.loan.n === 'string' ? o.motors.loan : null }; if (o.cars) o.cars = o.cars.map((e) => soundCar(e, MODELS)).filter((e) => e?.id).slice(0, 8); if (o.mods) for (const k in o.mods) { if (guns.includes(k)) o.mods[k] = soundGun(k, o.mods[k]); else delete o.mods[k]; } if (o.boost) o.boost = trade(o.boost); if (o.mast) o.mast = tally(o.mast); o.tapes = [...new Set(o.tapes.filter(Number.isFinite))]; if (o.draft === undefined) o.draft = null; if (!['low', 'medium', 'high', 'ultra'].includes(o.set.q)) o.set.q = 'medium'; { const S = o.set; if (S.keys !== undefined) { S.keys = Object.fromEntries(Object.entries(obj(S.keys) ? S.keys : {}).filter(([k, v]) => /^[a-z]{2,6}$/.test(k) && typeof v === 'string' && /^[A-Z][A-Za-z0-9]{1,20}$/.test(v))); if (!Object.keys(S.keys).length) delete S.keys; } if (S.ui !== undefined && ![0, 1, 2].includes(S.ui)) delete S.ui; if (S.cam !== undefined && ![0, 1, 2].includes(S.cam)) delete S.cam; } for (const k of ['music', 'sfx']) o.set[k] = Math.min(1, o.set[k]); return o;
}
export const ago = (ms) => { const m = ms / 6e4; return m < 1 ? 'just now' : m < 60 ? `${Math.floor(m)} minute${m < 2 ? '' : 's'} ago` : m < 1440 ? `${Math.floor(m / 60)} hour${m < 120 ? '' : 's'} ago` : `${Math.floor(m / 1440)} day${m < 2880 ? '' : 's'} ago`; };

/* ---------- a third copy ---------- */
const open = () => new Promise((ok, no) => { const r = indexedDB.open('dopa', 1); r.onupgradeneeded = () => r.result.createObjectStore('save'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
async function spare(text) { const d = await open(); try { return await new Promise((ok, no) => { const t = d.transaction('save', text === undefined ? 'readonly' : 'readwrite'), q = text === undefined ? t.objectStore('save').get('now') : t.objectStore('save').put(text, 'now'); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } }
const box = () => { try { return globalThis.localStorage; } catch { return null; } };

export class Keep {
  constructor(G, blank, past) { this.G = G; this.blank = blank; this.past = past; this.n = 0; this.at = 0; this.t = 0; this.far = 0; this.last = ''; this.bad = false; this.stale = false; }
  /** find the newest good save and make it make sense. Always returns something you can play */
  load(text) {
    const B = box(); let L = []; if (text) L = [unseal(text)]; else for (const k of KEYS) try { L.push(unseal(B?.getItem(k))); } catch { /* not allowed to look */ } const b = best(L); this.n = Math.max(0, ...L.filter(Boolean).map((q) => q.n)); this.at = b?.at || 0; this.last = ''; this.found = !!b; this.hurt = !!b && !b.ok; if (!b) return this.blank();
    try { const s = repair(b.save, this.blank()); if (b.save.rep === undefined) s.rep = this.past(s); return s; } catch { return this.blank(); }
  }
  /** nothing in the usual place: is there a copy in the database? */
  async rescue() { if (this.found || !box()) return null; const text = await Promise.race([spare().catch(() => null), new Promise((r) => setTimeout(r, 700))]); return text && unseal(text)?.ok ? this.load(text) : null; }
  /** write the older of the two slots. True when it is safely down */
  save(s) {
    if (this.stale) return false; const body = JSON.stringify(s); if (body === this.last) return true; const B = box(), text = seal(s, ++this.n), k = KEYS[this.n % 2], put = () => { B.setItem(k, text); return B.getItem(k) === text; }; let ok = false; try { ok = put(); } catch { try { B.removeItem(OLD); ok = put(); } catch { /* full, or not allowed */ } }
    if (ok) { this.last = body; this.at = Date.now(); this.text = text; } if (ok === this.bad) { this.bad = !ok; if (!ok) this.G.ui.tip("This browser isn't keeping your progress. The menu has a code you can copy.", 7); } return ok;
  }
  /** the slow copy: once a minute, and when the page goes away */
  mirror() { if (this.text && this.text !== this.sent) { this.sent = this.text; try { spare(this.text).catch(() => 0); } catch { /* no database */ } } }
  tick(dt) { if ((this.t += dt) < EVERY) return; this.t = 0; this.G.store(); if ((this.far += EVERY) >= 60) { this.far = 0; this.mirror(); } }
  /** a new game keeps the old one within reach */
  bury() { try { const B = box(), b = best(KEYS.map((k) => unseal(B.getItem(k)))); if (b && (b.save.story > 0 || b.save.bank > 0 || b.save.lvl > 1)) B.setItem(OLD, seal(b.save, b.n, b.at)); } catch { /* not allowed */ } }
  get old() { try { const b = unseal(box().getItem(OLD)); return b?.ok ? b : null; } catch { return null; } }
  /** everything in one line of text, to carry to another phone */
  code() { const b = new TextEncoder().encode(seal(this.G.save, this.n)); let t = ''; for (const c of b) t += String.fromCharCode(c); return 'DOPA' + btoa(t); }
  read(code) { try { const t = atob(code.trim().replace(/^DOPA/, '').replace(/\s/g, '')), q = unseal(new TextDecoder().decode(Uint8Array.from(t, (c) => c.charCodeAt(0)))); return q?.ok ? q.save : null; } catch { return null; } }
  /** put another save in place of this one and start again from it */
  swap(s) { this.bury(); this.last = ''; const ok = this.save(repair(s, this.blank())); this.mirror(); if (ok) { this.stale = true; setTimeout(() => location.reload(), 60); } return ok; }
  /** two pages, one game: the one you are not looking at stops writing */
  watch() {
    const G = this.G, gone = () => { G.store(); this.mirror(); }; addEventListener('pagehide', gone); addEventListener('freeze', gone); document.addEventListener('visibilitychange', () => { if (document.hidden) gone(); }); try { navigator.storage?.persist?.().catch(() => 0); } catch { /* old browser */ }
    addEventListener('storage', (e) => { if (!KEYS.includes(e.key) || !e.newValue || this.stale) return; const q = unseal(e.newValue); if (!q?.tab || q.tab === TAB || q.n <= this.n) return; this.stale = true; G.mode('pause'); G.ui.close(); G.mode('pause'); G.ui.big('Open twice', 'Dopa City is running in another tab', 'bad', [['Play here', () => location.reload()]]); });
  }
  /** the rows in the menu */
  tab(b) {
    const G = this.G, ui = G.ui, o = this.old; ui.row(b, this.bad ? 'Not saving' : 'Saved', this.bad ? "This browser won't keep it. Copy the code below" : 'By itself, every few seconds', this.bad ? '!' : ago(Date.now() - this.at), () => { this.last = ''; G.store(); G.audio.ui(); }, this.bad ? 'no' : 'done'); ui.row(b, 'Move to another phone', 'Copy your game as a code, or paste one', '', () => this.sheet()); if (o) ui.row(b, 'Bring back the last game', `Level ${Math.round(o.save.lvl || 1)}, from before you started over`, '', () => this.sure('Bring back the last game?', "The game you're playing now is kept in its place.", () => this.swap(o.save)));
  }
  sure(t, sub, fn) { const G = this.G; G.ui.close(); G.mode('pause'); G.ui.big(t, sub, 'good', [['Do it', fn], ['Never mind', () => G.menu(), true]]); }
  sheet() {
    const G = this.G; G.store(); G.ui.sheet('Move your game', (b) => {
      G.ui.text(b, 'Copy this code, open the game on the other phone, and paste it there.'); const a = document.createElement('textarea'); a.className = 'code'; a.value = this.code(); a.setAttribute('aria-label', 'Save code'); a.spellcheck = false; b.append(a); const own = a.value;
      const c = G.ui.row(b, 'Copy my code', '', '', null); c.onclick = async () => { a.value = own; a.select(); let ok = false; try { await navigator.clipboard.writeText(own); ok = true; } catch { try { ok = document.execCommand('copy'); } catch { /* by hand then */ } } c.querySelector('b').textContent = ok ? 'Copied' : 'Hold the box and choose Copy'; };
      const p = G.ui.row(b, 'Load the code in the box', 'Paste the other code over this one first', '', null); p.onclick = () => { if (a.value.trim() === own) { p.querySelector('small').textContent = 'That is the game you are playing. Paste the other code first'; return; } const s = this.read(a.value); if (!s) { p.querySelector('small').textContent = 'That is not a whole code. Copy all of it'; G.audio.click(); return; } this.sure('Load this game?', `Level ${Math.round(s.lvl || 1)}. The one you are playing is kept`, () => this.swap(s)); };
    }, () => G.menu());
  }
}
