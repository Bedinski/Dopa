// Moving product. Five made-up goods, six neighbourhoods, prices that wander. Buy where it is cheap, sell where it is dear.
// Get busted and the bag is gone.
import { cellC, kindAt } from './city.js';
import { clamp, dist, rnd, money } from './util.js';
import { GOODS, GRADES, join, split, ware } from './goods.js';

export const HOODS = { docks: ['The Docks', 1, 6], old: ['Old Town', 0, 2], park: ['Sunset Park', 0, 3], mid: ['Midtown', 3, 0], centre: ['Downtown', 4, 3], beach: ['Ocean Strip', 6, 2] };
export { GOODS };
export const MARKETS = Object.keys(HOODS).map((id) => { const [name, i, j] = HOODS[id], e = id === 'old' ? [20.8, 0] : [0, 20.8]; return { id, name, x: cellC(i) + e[0], z: cellC(j) + e[1] }; });
export const hoodOf = (x, z) => { const k = kindAt(x, z); return x > 212 || !k || k === 'B' ? 'beach' : 'IJC'.includes(k) ? 'docks' : 'OG'.includes(k) ? 'old' : 'DP'.includes(k) ? 'centre' : k === 'K' ? 'park' : 'mid'; };
export const TRADE_AT = 2, SPREAD = 0.88;

export class Trade {
  constructor(G) { this.G = G; this.push = {}; this.rush = null; this.rushT = 240; this.seed = rnd() * 99; this.scan = 0; }
  get open() { return this.G.save.story >= TRADE_AT; }
  get bag() { return (this.G.save.stash ||= {}); }
  get cap() { return 8 + this.G.sim.rank * 3; }
  get held() { return Object.values(this.bag).reduce((a, n) => a + n, 0); }
  spot(h) { return MARKETS.find((m) => m.id === h); }
  list() { return Object.keys(this.bag).filter((g) => this.bag[g]).map((g) => `${this.bag[g]} ${ware(g).full}`).join(', '); }
  /** everything you hold of one kind, whatever its quality */
  kinds(g) { return Object.keys(this.bag).filter((id) => this.bag[id] > 0 && split(id).g === g); }
  /** how good the batch is that this market has today. It changes every few minutes */
  grade(g, h) { const i = Object.keys(GOODS).indexOf(g) * 7 + Object.keys(HOODS).indexOf(h) * 13, q = Math.sin(Math.floor((this.G.sim.t + i * 31) / 260) * 12.9 + i + this.seed) * 43758.5, u = q - Math.floor(q), up = this.G.sim.rank * 0.03; return u < 0.16 - up ? 0 : u < 0.72 - up * 2 ? 1 : u < 0.93 - up ? 2 : 3; }
  /** a market pays for quality, but only half of what a good mix is worth. The street pays all of it */
  bulk(id) { const w = ware(id), q = GRADES[w.q].k; return q + Math.max(-q * 0.5, (w.k - q) * 0.5); }
  /** what one costs here right now: habit, a slow tide, how much you have moved lately, and shortages */
  price(id, h) { const { g } = split(id), t = this.G.sim.t / 170, i = Object.keys(GOODS).indexOf(g) * 2.1 + Object.keys(HOODS).indexOf(h) * 1.7 + this.seed; return GOODS[g].base * GOODS[g].k[h] * (1 + 0.13 * Math.sin(t + i) + 0.07 * Math.sin(t * 2.3 + i * 3)) * (1 + (this.push[g + h] || 0)) * (this.rush?.g === g && this.rush.h === h ? 2 : 1) * this.bulk(id); }
  /** a full bag moves the price by a fifth, and it takes a couple of minutes to settle */
  quote(id, h, n, sell) { const { g } = split(id); let sum = 0, p = this.price(id, h) / (1 + (this.push[g + h] || 0)), k = this.push[g + h] || 0; const q = 0.2 / this.cap; for (let i = 0; i < n; i++) { sum += p * (1 + k) * (sell ? SPREAD * (1 + (this.G.sim.buff?.deal || 0)) : 1); k = clamp(k + (sell ? -q : q), -0.45, 0.6); } return { sum: Math.round(sum), k }; }
  /** how many you can carry and pay for */
  room(g, h, most = 99) { const id = join(g, this.grade(g, h)); let n = Math.min(most, this.cap - this.held); while (n > 0 && this.quote(id, h, n).sum > this.G.funds) n--; return Math.max(0, n); }
  best(g, not) { return Object.keys(HOODS).filter((h) => h !== not).map((h) => [h, this.price(g, h) * SPREAD]).sort((a, b) => b[1] - a[1])[0]; }
  buy(g, h, n) { n = this.room(g, h, n); if (!n || (GOODS[g].at && !GOODS[g].at.includes(h))) return 0; const id = join(g, this.grade(g, h)), q = this.quote(id, h, n); if (!this.G.pay(q.sum)) return 0; this.push[g + h] = q.k; this.put(id, n, q.sum); return n; }
  put(id, n, cost) { this.bag[id] = (this.bag[id] || 0) + n; if (cost !== undefined) (this.paid ||= {})[id] = (this.paid?.[id] || 0) + cost; }
  sell(id, h) { const G = this.G, { g } = split(id), n = this.bag[id] || 0; if (!n) return 0; const q = this.quote(id, h, n, true), cost = this.paid?.[id]; this.push[g + h] = q.k; delete this.bag[id]; G.sim.dirty += q.sum; G.save.stats.earned += q.sum; const up = cost === undefined ? q.sum * 0.4 : q.sum - cost; if (this.paid) delete this.paid[id]; G.xp(clamp(up / 14, 2, 70)); if (up > 0) { G.daily('trade', Math.round(up)); this.sold = (this.sold || 0) + up; } G.audio.cash(true); G.store(); return q.sum; }
  bust() { const n = this.held; if (n) this.G.hunch.saw('bust'); this.G.save.stash = {}; this.paid = {}; return n; }

  update(dt) {
    const G = this.G, s = G.sim; for (const k in this.push) this.push[k] -= this.push[k] * Math.min(1, dt / 110); if (this.rush && (G.jobs.cur || s.room)) this.rush.end += dt; if (!this.open || s.room) return;
    if (this.rush && s.t > this.rush.end) { if (G.way?.rush) G.way = null; this.rush = null; } if (!this.rush && !G.jobs.cur && !s.stars && (this.rushT -= dt) <= 0) { this.rushT = 330; const F = s.focus(), M = rnd.pick(MARKETS.filter((m) => dist(m.x, m.z, F.x, F.z) > 90)), g = rnd.pick(Object.keys(GOODS)); this.rush = { h: M.id, g, end: s.t + 240 }; G.ui.call('dice', 'Dice', `Nobody in ${M.name} can get ${GOODS[g].name}. They'll pay double for the next four minutes.`); }
    // somebody works every market while you are anywhere near it
    if ((this.scan -= dt) > 0) return; this.scan = 0.5; const F = s.focus(); for (const m of MARKETS) { const d = dist(m.x, m.z, F.x, F.z), p = m.man; if (p && (p.gone || p.dead)) { if (p.dead) m.shut = s.t + 75; m.man = null; continue; } if (p && d > 80) { p.keep = false; s.removePed(p); m.man = null; } if (!p && d < 58 && s.t > (m.shut || 0) && (this.fresh || !s.onScreen(m.x, m.z, 1))) { s.freeActor(); m.man = s.addPed({ ...G.life.make('dealer', { x: m.x, z: m.z }), star: null, keep: true, h: Math.atan2(m.x - cellC(Math.round((m.x + 180) / 60)), m.z - cellC(Math.round((m.z + 180) / 60))) }); } } this.fresh = false;
  }
  /** the yellow button at a market */
  act(m) { const s = this.G.sim; if (!this.open || this.G.jobs.cur || s.t < (m.shut || 0) || m.man?.dead || m.man?.state === 'flee') return null; return { label: 'Trade', sub: s.stars ? 'Not with cops around' : this.held ? `You carry ${this.held}/${this.cap}` : 'Buy cheap, sell across town', no: s.stars > 0, run: () => this.sheet(m.id) }; }
  sheet(h) {
    const G = this.G, ui = G.ui; G.mode('pause'); G.audio.ui(); ui.sheet(`${HOODS[h][0]} market`, (b) => {
      ui.text(b, `You have ${money(G.funds)} and room for ${Math.max(0, this.cap - this.held)} more. A bust costs you the bag.`);
      const H = Object.keys(this.bag).filter((id) => this.bag[id] > 0); if (H.length > 1) { const v = this.haul(h); ui.row(b, 'Sell everything', this.list(), money(v), () => { let s = 0; for (const id of H) s += this.sell(id, h); this.late = { h, v: s }; }, 'done'); }
      for (const g in GOODS) {
        const o = GOODS[g], q = this.grade(g, h), id = join(g, q), p = this.price(id, h), mine = this.kinds(g), n = mine.reduce((a, k) => a + this.bag[k], 0), here = !o.at || o.at.includes(h); if (!here && !n) continue; const [bh, bp] = this.best(id, h), five = this.room(g, h, 5), all = this.room(g, h), d = document.createElement('div'), hot = this.rush?.g === g && this.rush.h === h; d.className = 'ware'; const k = p / o.base / this.bulk(id), Q = GRADES[q];
        d.innerHTML = `<b style="color:${o.c}">${o.name}${q === 1 ? '' : ` <u style="color:${Q.c}">${Q.n}</u>`}${n ? ` <i>you have ${n}</i>` : ''}</b><em class="${k > 1.12 ? 'hi' : k < 0.88 ? 'lo' : ''}">${money(p)}</em><small>${hot ? 'Shortage! They pay double. ' : k < 0.88 ? 'Cheap here. ' : k > 1.12 ? 'Expensive here. ' : ''}${bp > p * SPREAD * 1.08 ? `${HOODS[bh][0]} pays ${money(bp)}` : 'Nobody pays more today'}</small><p></p>`;
        const P = d.lastElementChild, add = (t, sub, fn, cls = '') => { const q = document.createElement('button'), z = document.createElement('small'); q.textContent = t; z.textContent = sub; q.append(z); q.className = cls + (fn ? '' : ' no'); q.onclick = () => { if (!fn) return G.audio.click(); fn(); ui.refresh(); }; P.append(q); };
        if (here) add(`Buy ${five || 5}`, five ? money(this.quote(id, h, five).sum) : this.cap > this.held ? 'Too dear' : 'Bag full', five ? () => this.buy(g, h, 5) : null); if (here && all > 5) add(`Buy ${all}`, money(this.quote(id, h, all).sum), () => this.buy(g, h, 99)); if (n) add(`Sell ${n}`, money(this.haul(h, mine)), () => { let v = 0; for (const k of mine) v += this.sell(k, h); this.late = { h, v }; }, 'sell'); b.append(d);
      }
      const T = this.trip(h); if (T) ui.row(b, `Take it to ${HOODS[T.h][0]}`, `The bag is worth ${money(T.v)} there`, 'Route', () => { const m = this.spot(T.h); G.way = { x: m.x, z: m.z, trade: true, n: HOODS[T.h][0] }; G.plan(); ui.close(); });
    }, () => { G.mode('play'); G.store(); this.after(h); });
  }
  /** what a market pays for all of it, one kind after the other */
  haul(h, L = Object.keys(this.bag).filter((id) => this.bag[id] > 0)) { const was = { ...this.push }; let v = 0; for (const id of L) { const q = this.quote(id, h, this.bag[id], true); v += q.sum; this.push[split(id).g + h] = q.k; } this.push = was; return v; }
  /** the neighbourhood that would pay most for everything in the bag */
  trip(not) { if (!this.held) return null; return Object.keys(HOODS).filter((h) => h !== not).map((h) => ({ h, v: this.haul(h) })).sort((a, b) => b.v - a.v)[0]; }
  /** big sales get noticed: now and then somebody would rather have the money back */
  after(h) {
    const G = this.G, s = G.sim, P = s.player, L = this.late; this.late = null; if (!L || L.v < 500 || G.save.story < 3 || P.car || s.t < (this.jumpT || 0) || rnd() > 0.2) return; this.jumpT = s.t + 400; const m = this.spot(h); if (m.man && !m.man.dead) { G.ui.say(m.man, 'Nothing personal.', 2.2); m.man.state = 'flee'; m.man.t = 8; m.man.fx = P.x; m.man.fz = P.z; }
    const lv = G.save.lvl; for (let i = 0, n = 2 + (lv > 6 ? 1 : 0); i < n; i++) for (const o of [0, 0.8, -0.8, 1.6]) { const a = P.h + Math.PI + (i - 1) * 1.3 + o, x = P.x + Math.sin(a) * 13, z = P.z + Math.cos(a) * 13; if (s.hitStatic(x, z, 0.5)) continue; s.freeActor(); const p = s.addPed({ role: 'gang', outfit: rnd.pick(['hoodie', 'beanie']), x, z, w: i === 1 ? 'shotgun' : 'pistol', hp: 34 + lv * 3, grp: 'jump', alert: true, mark: true }); if (p) p.cd = 1.4 + i * 0.4; break; } s.drop('cash', P.x + 4, P.z + 4, 120, null, { life: 90 });
  }
  tab(b) {
    const G = this.G, ui = G.ui; if (!this.open) return; const R = this.rush; if (R && !this.bag[R.g]) ui.row(b, `${HOODS[R.h][0]} pays double for ${GOODS[R.g].name}`, `${Math.ceil(R.end - G.sim.t)} seconds left. Tap to set a route`, 'Go', () => { const m = this.spot(R.h); G.way = { x: m.x, z: m.z, rush: true }; G.plan(); ui.close(); }, 'hot');
    const F = G.sim.focus(), m = MARKETS.slice().sort((a, c) => dist(a.x, a.z, F.x, F.z) - dist(c.x, c.z, F.x, F.z))[0], T = this.trip(), L = this.list(), to = T ? this.spot(T.h) : m; ui.row(b, T ? `Sell in ${HOODS[T.h][0]}` : 'Move some product', T ? `${L}. Worth ${money(T.v)} there. Tap to set a route` : `Buy in ${m.name}, sell across town. Tap to set a route`, `${this.held}/${this.cap}`, () => { G.way = { x: to.x, z: to.z, trade: true, n: HOODS[to.id]?.[0] }; G.plan(); ui.close(); });
  }
}
