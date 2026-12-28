// Hunch: the app where the whole city bets on everything. A question, a price for Yes and a price for No, and it plays out over
// the day. The price is always a fair guess, so the house lives off two cents a ticket. The rest is up to you: some of the
// questions are about things you happen to be good at. Shares work the same way, and the city moves them, mostly through you.
import { clamp, money, rnd } from './util.js';
import { GOODS } from './goods.js';
import { HOODS } from './trade.js';
import { NEWS, WHAT } from './headlines.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
/** the bell curve, summed up to x */
export const phi = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd());
const TICK = 3, KEEP = 40, EDGE = 0.02, OPEN = 5;
/** what the city can do about it. k: what is counted, of: how often. A third of the stake is allowed on these */
export const DEEDS = {
  cops: { q: 'Will {n} cop cars be wrecked?', k: 'copcar', of: [2, 3, 5], p: 0.34 }, shop: { q: 'Will a store get robbed?', k: 'shop', of: [1], p: 0.36 }, corner: { q: 'Will a corner change hands?', k: 'turf', of: [1], p: 0.36, need: (S) => S.story > 2 }, boom: { q: 'Will {n} things explode?', k: 'boom', of: [3, 5, 8], p: 0.4 },
  escape: { q: 'Will somebody outrun the cops?', k: 'escape', of: [1, 2], p: 0.42 }, taxi: { q: 'Will {n} people be robbed in the street?', k: 'rob', of: [3, 5], p: 0.4 }, dope: { q: 'Will {n} bags be sold on the street?', k: 'street', of: [6, 10], p: 0.38, need: (S) => S.story > 1 }, kidnap: { q: 'Will somebody be taken hostage?', k: 'grab', of: [1, 2], p: 0.35 }, near: { q: 'Will there be {n} near misses in traffic?', k: 'near', of: [8, 14], p: 0.45 },
};
/** shares. mu: what it is worth on a normal day. vol: how nervous. up/down: what moves it, and by how much */
export const STOCKS = {
  KEVL: { n: 'Kevlar & Sons', s: 'Body armour. Goes up when cops have a bad day', mu: 64, vol: 0.012, k: { copcar: 0.03, escape: 0.02, hot: 0.05 } },
  GATR: { n: 'Golden Gator', s: 'The casino. Goes down when it gets robbed', mu: 120, vol: 0.01, k: { casino: -0.45, bet: -0.004, bigwin: -0.05 } },
  PICO: { n: 'Pico Motors', s: 'Cars. Goes up when people need a new one', mu: 38, vol: 0.013, k: { wreck: 0.008, theft: 0.02, sell: 0.02 } },
  ZAPP: { n: 'Zap Cola', s: 'Drinks. Goes up when somebody mixes with it', mu: 22, vol: 0.009, k: { mix: 0.03, shop: -0.02 } },
  HRSE: { n: 'Horse Pharma', s: 'Pills. Hates competition on the street', mu: 85, vol: 0.014, k: { street: -0.006, deliver: -0.015, bust: 0.12 } },
  NOOD: { n: 'Noodle King', s: 'Boring. Always goes back to where it was', mu: 15, vol: 0.005, k: { riot: -0.04 } },
  DOOM: { n: 'Doomsday Homes', s: 'Bunkers. Goes up when the city burns', mu: 9, vol: 0.022, k: { boom: 0.02, riot: 0.18, turf: 0.05, kill: 0.004 } },
};
export const STAKES = [50, 250, 1000, 5000];

/** a price over time: one line, a dot where it is now. big: with a scale and a finger to read it with */
export function line(h, o = {}) {
  const W = o.w || 92, H = o.h || 34, big = !!o.big, L = h.length > 1 ? h : [h[0], h[0]], lo = o.lo ?? Math.min(...L), hi = o.hi ?? Math.max(...L), s = Math.max(hi - lo, (hi || 1) * 0.02), x = (i) => 4 + i / (L.length - 1) * (W - 12), y = (v) => H - 5 - (v - lo) / s * (H - 10), pts = L.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '), e = el('div', big ? 'plot big' : 'plot');
  e.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${o.label || 'Price over time'}">${big ? [0, 0.5, 1].map((k) => `<line class="g" x1="0" x2="${W}" y1="${y(lo + s * k)}" y2="${y(lo + s * k)}"/>`).join('') : ''}<polyline points="${pts}"/><circle cx="${x(L.length - 1)}" cy="${y(L.at(-1))}" r="${big ? 5 : 4}"/></svg>`;
  if (big) {
    const f = o.fmt || String, svg = e.firstChild, tag = el('b', 'at', f(L.at(-1))), top = el('i', 'hi', f(lo + s)), bot = el('i', 'lo', f(lo)), hair = document.createElementNS('http://www.w3.org/2000/svg', 'line'), dot = svg.querySelector('circle'); hair.setAttribute('class', 'hair'); svg.append(hair); e.append(top, bot, tag);
    const at = (ev) => { const r = svg.getBoundingClientRect(), i = clamp(Math.round(((ev.clientX - r.left) / r.width * W - 4) / (W - 12) * (L.length - 1)), 0, L.length - 1); for (const [k, v] of [['x1', x(i)], ['x2', x(i)], ['y1', 0], ['y2', H]]) hair.setAttribute(k, v); dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(L[i])); tag.textContent = f(L[i]); }; e.onpointerdown = at; e.onpointermove = at;
  }
  return e;
}

export class Hunch {
  constructor(G) { this.G = G; this.t = 0; this.tabId = 'Bets'; this.fresh = 0; }
  get S() { const S = (this.G.save.hunch ||= {}); S.q ||= []; S.px ||= {}; S.own ||= {}; S.feed ||= []; S.n ||= 0; S.stake ||= 50; S.sure ||= {}; for (const k in STOCKS) S.px[k] ||= { x: rnd.range(-0.15, 0.15), h: [STOCKS[k].mu] }; return S; }
  get open() { return this.G.save.story > 1; }
  /** the most you may have riding on one question or one company */
  cap(m) { const l = this.G.save.lvl, k = this.G.sim.rank; return Math.round((500 + l * 250 + k * 1000) * (m.deed ? 0.34 : 1) / 50) * 50; }
  get capS() { return 3000 + this.G.save.lvl * 1000 + this.G.sim.rank * 4000; }

  /* ---------- questions ---------- */
  /** the price of Yes, between nothing and a dollar */
  p(m) { if (m.deed) { const k = m.n / m.of; return clamp(k >= 1 ? 0.99 : (m.p0 * m.left / m.len) * (1 - k) + k * 0.86, 0.02, 0.97); } if (m.good) { const v = this.G.trade.price(m.good, m.hood); return clamp(phi((v / m.at - 1) / (0.2 * Math.sqrt(Math.max(0.02, m.left / m.len)))), 0.03, 0.97); } return clamp(phi(m.x / Math.sqrt(Math.max(1e-4, m.left / m.len))), 0.01, 0.99); }
  ask() {
    const G = this.G, S = this.S, u = rnd(), len = rnd.range(260, 660), id = ++S.n, m = { id, len, left: len, yes: 0, no: 0, cost: 0, n: 0 }, deeds = Object.keys(DEEDS).filter((k) => !S.q.some((q) => q.deed === k) && (!DEEDS[k].need || DEEDS[k].need(G.save)));
    if (u < 0.36 && deeds.length && S.q.filter((q) => q.deed).length < 2) { const k = rnd.pick(deeds), D = DEEDS[k]; m.deed = k; m.of = D.of[Math.min(D.of.length - 1, Math.floor(rnd() * D.of.length + G.save.lvl / 14))]; m.p0 = clamp(D.p + (S.sure[k] || 0), 0.2, 0.82); m.q = D.q.replace('{n}', m.of); }
    else if (u < 0.5 && G.trade.open && !S.q.some((q) => q.good)) { const g = rnd.pick(Object.keys(GOODS)), h = rnd.pick(Object.keys(HOODS)), v = G.trade.price(g, h) * rnd.range(0.88, 1.12); m.good = g; m.at = Math.round(v); m.hood = h; m.q = `Will ${GOODS[g].name} be over ${money(m.at)} in ${HOODS[h][0]}?`; }
    else { const L = Object.keys(WHAT).filter((k) => !S.q.some((q) => q.w === k) && !(this.last ||= []).includes(k)); m.w = rnd.pick(L); this.last.push(m.w); if (this.last.length > 9) this.last.shift(); m.q = WHAT[m.w][0]; m.x = rnd.range(-0.9, 0.9); }
    m.hist = [+this.p(m).toFixed(3)]; S.q.push(m); return m;
  }
  /** tickets you hold: yes and no are how many dollars you get if it goes that way */
  price(m, yes) { const p = this.p(m); return clamp((yes ? p : 1 - p) + EDGE, 0.03, 0.99); }
  buy(m, yes, n) { const G = this.G; n = Math.min(n, this.cap(m) - m.cost); if (n < 1 || m.left < 2 || !G.pay(n)) return false; m[yes ? 'yes' : 'no'] += n / this.price(m, yes); m.cost += n; G.store(); return true; }
  /** what your tickets are worth this second */
  worth(m) { const p = this.p(m); return Math.floor(m.yes * Math.max(0, p - 0.01) + m.no * Math.max(0, 1 - p - 0.01)); }
  cash(m) { const G = this.G, v = this.worth(m); if (!m.cost) return 0; G.save.bank += v; this.tally(v - m.cost); m.yes = m.no = m.cost = 0; G.audio.cash(v > 200); G.store(); return v; }
  tally(d) { const S = this.S; S.net = (S.net || 0) + d; if (d > 0) { this.G.xp(clamp(d / 40, 2, 60)); this.G.daily('hunch'); } }
  /** the day has decided */
  settle(m, yes) {
    const G = this.G, S = this.S; S.q.splice(S.q.indexOf(m), 1); const t = m.w ? WHAT[m.w][yes ? 1 : 2] : m.deed ? NEWS[m.deed]?.[yes ? 0 : 1] : `${GOODS[m.good].name} closed ${yes ? 'over' : 'under'} ${money(m.at)} in ${HOODS[m.hood][0]}.`; this.post(t, yes ? 'Yes' : 'No'); if (m.deed) S.sure[m.deed] = clamp((S.sure[m.deed] || 0) + (yes ? 0.14 : -0.1), -0.1, 0.44); if (!m.cost) return;
    const v = Math.round(yes ? m.yes : m.no), d = v - m.cost; G.save.bank += v; this.tally(d); this.fresh++; G.badge(); G.ui.call(null, 'Hunch', v ? `${yes ? 'Yes' : 'No'}! ${t} You get ${money(v)}.` : `${yes ? 'Yes' : 'No'}. ${t} You lost ${money(m.cost)}.`); if (v) G.audio.cash(true); else G.audio.text(); G.store();
  }

  /* ---------- shares ---------- */
  quote(k) { return STOCKS[k].mu * Math.exp(this.S.px[k].x); }
  invest(k, n) { const G = this.G, S = this.S, O = (S.own[k] ||= { n: 0, cost: 0 }); n = Math.min(n, this.capS - O.cost); if (n < 1 || !G.pay(n)) { if (!O.n) delete S.own[k]; return false; } O.n += n / (this.quote(k) * 1.005); O.cost += n; G.store(); return true; }
  value(k) { const O = this.S.own[k]; return O ? Math.floor(O.n * this.quote(k) * 0.995) : 0; }
  sell(k) { const G = this.G, S = this.S, O = S.own[k], v = this.value(k); if (!O) return 0; delete S.own[k]; G.save.bank += v; this.tally(v - O.cost); G.audio.cash(v > 500); G.store(); return v; }
  /** something happened in the city */
  saw(k, n = 1) {
    if (!this.open) return; const S = this.S; for (const m of S.q) if (m.deed && DEEDS[m.deed].k === k) m.n = Math.min(m.of, m.n + n); for (const c in STOCKS) { const d = STOCKS[c].k[k]; if (d) S.px[c].x = clamp(S.px[c].x + d * n * (1 - Math.min(0.85, Math.abs(S.px[c].x) * 1.1) * (Math.sign(d) === Math.sign(S.px[c].x) ? 1 : 0)), -0.9, 0.9); }
  }
  post(t, tag) { if (!t) return; const S = this.S; S.feed.unshift({ t, tag, h: +this.G.gfx.hour.toFixed(2) }); S.feed.length = Math.min(S.feed.length, 14); }

  /** one look at the numbers every three seconds. The rest of the time this costs one addition */
  update(dt) {
    if (!this.open) return; this.t += dt; if (this.t < TICK) return; const e = this.t; this.t = 0; const G = this.G, S = this.S; while (S.q.length < OPEN) this.ask(); this.beat = (this.beat || 0) + 1; const keep = this.beat % 4 === 0;
    for (const m of S.q.slice()) { m.left -= e; if (m.w) m.x += gauss() * Math.sqrt(Math.min(e, Math.max(0, m.left + e)) / m.len); if (keep) { m.hist.push(+this.p(m).toFixed(3)); if (m.hist.length > KEEP) m.hist.shift(); } if (m.deed && m.n >= m.of) this.settle(m, true); else if (m.left <= 0) this.settle(m, m.deed ? false : m.good ? G.trade.price(m.good, m.hood) > m.at : m.x > 0); }
    for (const k in STOCKS) { const P = S.px[k], C = STOCKS[k]; P.x += gauss() * C.vol * Math.sqrt(e / 6) - P.x * e / 900; if (keep) { P.h.push(+this.quote(k).toFixed(2)); if (P.h.length > KEEP) P.h.shift(); } }
    if (this.beat % 24 === 0 && rnd() < 0.6) this.post(rnd.pick(NEWS.chatter));
  }

  /* ---------- the app ---------- */
  tab(b) {
    const G = this.G, S = this.S, ui = G.ui, t = el('div', 'tabs'); this.fresh = 0; G.badge(); for (const n of ['Bets', 'Stocks', 'News']) { const q = el('button', this.tabId === n ? 'on' : '', n); q.onclick = () => { this.tabId = n; this.at = null; G.audio.ui(); ui.refresh(); document.querySelector('#sheet .scroll').scrollTop = 0; }; t.append(q); } b.append(t);
    if (this.tabId === 'News') { ui.text(b, 'What the city is talking about. Some of it moves prices.'); for (const f of S.feed) { const d = el('div', 'post'); d.append(el('small', '', `${Math.floor(f.h)}:${String(Math.floor(f.h % 1 * 60)).padStart(2, '0')}${f.tag ? `. The answer was ${f.tag}` : ''}`), el('b', '', f.t)); b.append(d); } if (!S.feed.length) ui.text(b, 'Nothing has happened yet. Go and do something.'); return; }
    if (this.tabId === 'Stocks') return this.stocks(b); this.chips(b); if (!S.q.length) ui.text(b, 'The first questions open in a moment.'); for (const m of S.q.slice().sort((a, c) => (c.cost > 0) - (a.cost > 0) || a.left - c.left)) this.card(b, m);
  }
  /** how much one tap is */
  chips(b) { const G = this.G, S = this.S, d = el('div', 'stakes'); d.append(el('span', '', this.G.ui.w('One tap bets'))); for (const v of STAKES) { const q = el('button', S.stake === v ? 'on' : '', v >= 1000 ? `$${v / 1000}K` : `$${v}`); if (G.funds < v) q.className += ' dim'; q.onclick = () => { S.stake = v; G.audio.ui(); G.ui.refresh(); }; d.append(q); } b.append(d); }
  when(m) { const h = (this.G.gfx.hour + m.left * 24 / this.G.gfx.dayLength) % 24; return `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; }
  card(b, m) {
    const G = this.G, S = this.S, p = this.p(m), d = el('div', 'bet'), pc = `${Math.round(p * 100)}%`, top = el('div', 'top'), q = el('p'); q.append(el('b', '', m.q), el('small', '', `By ${this.when(m)}${m.deed && m.of > 1 ? `. ${m.n} of ${m.of} so far` : ''}`)); const r = el('div', 'odds'); r.append(el('b', '', pc), line([...m.hist, p], { lo: 0, hi: 1, label: `Chance of yes, now ${pc}` })); top.append(q, r); d.append(top); const A = el('div', 'yn'), S0 = S.stake, act = (t, sub, cls, fn) => { const x = el('button', cls, t); x.append(el('small', '', sub)); x.onclick = () => { if (!fn || !fn()) G.audio.click(); G.ui.refresh(); }; A.append(x); }, full = m.cost + 1 > this.cap(m), n = Math.min(S0, this.cap(m) - m.cost);
    if (m.cost) { const w = this.worth(m), side = m.yes >= m.no; act(`Cash out ${money(w)}`, `${money(m.cost)} on ${side ? 'Yes' : 'No'}, pays ${money(Math.max(m.yes, m.no))}`, 'out', () => this.cash(m)); if (!full) act(`Add ${money(n)}`, side ? 'to Yes' : 'to No', G.funds < n ? 'dim' : '', () => this.buy(m, side, n)); } else for (const yes of [true, false]) { const c = this.price(m, yes); act(yes ? 'Yes' : 'No', `${money(n)} pays ${money(n / c)}`, `${yes ? 'yes' : 'nope'}${G.funds < n ? ' dim' : ''}`, () => this.buy(m, yes, n)); }
    d.append(A); b.append(d);
  }
  stocks(b) {
    const G = this.G, S = this.S, ui = G.ui; const mine = Object.keys(S.own).filter((k) => S.own[k].n > 0); if (this.at) return this.company(b, this.at); ui.text(b, mine.length ? `Your shares are worth ${money(mine.reduce((a, k) => a + this.value(k), 0))}. The city moves the prices, and you are part of the city.` : 'Buy low, sell high. The city moves the prices, and you are part of the city.');
    for (const k of Object.keys(STOCKS).sort((a, c) => mine.includes(c) - mine.includes(a))) { const C = STOCKS[k], v = this.quote(k), P = S.px[k], was = P.h[0], up = v / was - 1, r = ui.row(b, C.n, mine.includes(k) ? `You have ${money(this.value(k))}` : C.s, '', () => { this.at = k; G.audio.ui(); }, 'stk'), e = r.lastChild; e.append(line([...P.h, v], { label: `${C.n}, ${money(v)}` })); const n = el('span', 'px'); n.append(el('b', '', `$${v.toFixed(v < 100 ? 1 : 0)}`), el('i', up >= 0 ? 'up' : 'dn', `${up >= 0 ? '▲' : '▼'} ${Math.abs(up * 100).toFixed(0)}%`)); e.append(n); }
  }
  company(b, k) {
    const G = this.G, S = this.S, ui = G.ui, C = STOCKS[k], v = this.quote(k), O = S.own[k], w = this.value(k), n = Math.min(S.stake, this.capS - (O?.cost || 0)); const back = el('button', 'all', '‹ All companies'); back.onclick = () => { this.at = null; G.audio.ui(); ui.refresh(); }; b.append(back); const H = el('div', 'co'); H.append(el('b', '', C.n), el('small', '', C.s)); b.append(H, line([...S.px[k].h, v], { big: true, w: 340, h: 150, fmt: (q) => `$${q.toFixed(q < 100 ? 1 : 0)}`, label: `${C.n} over the last while` }));
    this.chips(b); const A = el('div', 'yn'); const act = (t, sub, cls, fn) => { const x = el('button', cls, t); x.append(el('small', '', sub)); x.onclick = () => { if (!fn()) G.audio.click(); ui.refresh(); }; A.append(x); }; if (n > 0) act(`Buy ${money(n)}`, `${(n / v).toFixed(n / v < 10 ? 1 : 0)} shares`, `yes${G.funds < n ? ' dim' : ''}`, () => this.invest(k, n)); if (O) act(`Sell for ${money(w)}`, w >= O.cost ? `You are up ${money(w - O.cost)}` : `You are down ${money(O.cost - w)}`, 'out', () => this.sell(k)); b.append(A);
  }
}
