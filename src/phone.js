// Your phone: a home screen with one icon per app, a red number where something is waiting, and the few things worth knowing on top.
// Every app is one list with big rows. Nothing here draws the city, so an open phone costs no battery.
import { money } from './util.js';
import { hoodOf, HOODS } from './trade.js';
import { REG, LOVE } from './street.js';
import { GOODS, GRADES, FX } from './goods.js';
import { Smolder } from './smolder.js';

const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const I = {
  Smolder: '<path class="f" d="M12 21S3.500 15.800 3.500 9.600A4.600 4.600 0 0112 7a4.600 4.600 0 018.500 2.600C20.500 15.800 12 21 12 21z"/>',
  Calls: '<path d="M6 3h4l1.500 5-2.500 2a12 12 0 005 5l2-2.500 5 1.500v4a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z"/>', Burner: '<path d="M4 4h16v12h-9l-5 4.500V16H4z"/><path d="M8 9h8M8 12.200h5"/>', Jobs: '<path d="M3 8h18v12H3zM8.500 8V5.500A1.500 1.500 0 0110 4h4a1.500 1.500 0 011.500 1.500V8M3 13h18M12 11.500v3"/>', Cars: '<path d="M4 16v-3l2-5.500A2 2 0 017.900 6h8.200A2 2 0 0118 7.500l2 5.500v3zM3 16h18v3H3zM6 12h12"/>', Bag: '<path d="M6 8h12l1.500 12h-15zM9 8V6a3 3 0 016 0v2"/>', Hunch: '<path d="M3 17l5.500-6 4 3.500L20.500 6M15 5.500h6v6M3 21h18"/>', Homes: '<path d="M3 11.500L12 4l9 7.500M5.500 10v10h13V10M10 20v-5.500h4V20"/>', Business: '<path d="M4 10v10h16V10M2.500 10L5 4h14l2.500 6zM9.500 20v-6h5v6"/>', Closet: '<path d="M12 8.500V7a2 2 0 1 1 2-2M12 8.500L3 15.500c-.8.700-.4 2 .7 2h16.600c1.100 0 1.500-1.300.7-2z"/>', Infamy: '<path d="M12 3a8 8 0 00-8 8c0 2.600 1.300 4.300 3 5.500V20h10v-3.500c1.700-1.200 3-2.900 3-5.500a8 8 0 00-8-8zM10.500 20v-2.500M13.500 20v-2.500"/><circle class="f" cx="9" cy="11.500" r="1.300"/><circle class="f" cx="15" cy="11.500" r="1.300"/>', Influence: '<path d="M3.500 18.500h17M4 15.500L3 7l5 4 4-6.500L16 11l5-4-1 8.500z"/>', Skills: '<path class="f" d="M12 2.500l2.900 6.300 6.800.8-5 4.600 1.400 6.800L12 17.600 5.900 21l1.400-6.800-5-4.600 6.800-.8z"/>', Map: '<path d="M9 4L3 6.500v14L9 18l6 2.500 6-2.500V4l-6 2.500zM9 4v14M15 6.500v14"/>',
};
const C = { Smolder: '#e0457f', Calls: '#2f9e5a', Burner: '#3a4048', Jobs: '#d8662e', Cars: '#2f78c4', Bag: '#8a5fd0', Hunch: '#c4356b', Homes: '#b8503a', Closet: '#c08a2e', Business: '#4a6a3a', Skills: '#d9a01e', Influence: '#8a2436', Infamy: '#3f2a5e', Map: '#2f8f96' };

export class Phone {
  constructor(G) {
    this.G = G; this.at = null; this.dates = null;
    /** build fills the page, n is the red number */
    this.apps = {
      Calls: { build: (b) => G.callTab(b) }, Burner: { build: (b) => this.burner(b), n: () => (G.street.open ? G.street.S.orders.length : 0), off: () => !G.street.open }, Smolder: { build: (b) => this.love.build(b), n: () => this.love.n, off: () => !G.love.open }, Jobs: { build: (b) => G.jobTab(b), n: () => (G.turf.raid && !G.turf.raid.hot ? 1 : 0) }, Cars: { build: (b) => G.boost.tab(b) }, Bag: { build: (b) => G.kit.tab(b), n: () => G.kit.news?.() || 0 }, Hunch: { build: (b) => G.hunch.tab(b), n: () => G.hunch.fresh, off: () => !G.hunch.open }, Homes: { build: (b) => G.estate.app(b), n: () => G.estate.news, off: () => !G.estate.open }, Business: { build: (b) => G.biz.app(b), n: () => G.biz.news, off: () => G.save.story < 2 }, Closet: { build: (b) => G.threads.app(b), off: () => Object.keys(G.save.wear?.own || {}).length < 2 }, Influence: { build: (b) => G.reign.app(b), n: () => G.reign.open.length }, Infamy: { build: (b) => G.infamy.app(b), n: () => (G.infamy.fresh ? 1 : 0), off: () => !G.infamy.any }, Skills: { build: (b) => G.skillTab(b), n: () => G.save.picks }, Map: { go: () => { G.ui.close(); G.menu(); } },
    };
  }
  /** the dating app is only made when you first need it */
  get love() { return (this.dates ||= new Smolder(this.G.love)); }
  /** straight into an app, or to the home screen. A new skill to pick comes first */
  open(id = this.G.save.picks ? 'Skills' : this.G.reign.fresh ? 'Influence' : this.G.infamy.fresh ? 'Infamy' : null) { const G = this.G; G.reign.fresh = false; G.mode('pause'); G.audio.ui(); G.badge(); this.show(id); }
  show(id) {
    const G = this.G, A = this.apps[id]; this.at = A ? id : null; if (id === 'Infamy') { G.infamy.fresh = false; G.badge(); } G.ui.sheet(A ? id : this.clock, A ? (b) => { b.classList.add('app'); A.build(b); } : (b) => this.home(b), () => { this.at = null; G.mode('play'); }, { cls: A ? 'ph' : 'ph home', back: A ? () => { G.audio.ui(); this.show(null); } : null });
  }
  /** something changed while the phone may be open */
  dot() { this.G.badge(); }
  get n() { return Object.values(this.apps).reduce((n, A) => n + (A.off?.() ? 0 : A.n?.() || 0), 0); }
  get clock() { const h = this.G.gfx.hour; return `${Math.floor(h)}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; }
  home(b) {
    const G = this.G, h = G.gfx.hour, s = G.sim, F = s.room && G.outside ? G.outside : s.focus(), top = el('p', 'where', `${HOODS[hoodOf(F.x, F.z)][0]}. ${G.gfx.rain > 0.35 ? 'Rain' : h >= 19.5 || h < 6 ? 'Clear night' : 'Sunny'}. <b>${money(G.funds)}</b>`); b.append(top);
    for (const [t, sub, val, fn] of this.notes().slice(0, 3)) G.ui.row(b, t, sub, val, fn, 'note'); const g = el('div', 'apps'); b.append(g);
    for (const id in this.apps) { const A = this.apps[id]; if (A.off?.()) continue; const q = el('button', '', `<i style="--c:${C[id]}"><svg viewBox="0 0 24 24">${I[id]}</svg></i><b>${id}</b>`), n = A.n?.(); if (n) q.firstChild.append(el('u', '', String(Math.min(99, n)))); q.onclick = () => { if (A.go) return A.go(); G.audio.ui(); this.show(id); }; g.append(q); }
  }
  /** what is waiting for you, most urgent first: [title, line, value, tap] */
  notes() {
    const G = this.G, L = [], R = G.turf.raid, S = G.street; if (G.save.picks) L.push(['Level up', 'Pick a skill', `${G.save.picks}`, () => this.show('Skills')]); if (G.love.open) for (const q of G.love.S.in.slice(0, 1)) L.push([G.love.who(q.id), G.love.said(q), 'Reply', () => { this.love.tab = 'Yours'; this.love.at = null; this.show('Smolder'); }]); if (R && !R.hot) L.push([`${R.b.name} is under attack`, 'Tap to set a route', 'Go', () => G.turf.route(R.b)]);
    if (G.estate.open) for (const id of G.estate.mine) { const H = G.estate.of(id), n = G.estate.home(id).n; if (H.thief) L.push([`Somebody is in ${n}`, `Gone in ${Math.ceil(H.thief / 60)} min. Tap to set a route`, 'Go', () => G.estate.route(id)]); else if (H.sale?.L.length) L.push([`An offer for ${n}`, H.sale.L[0].n, money(H.sale.L[0].v), () => { G.estate.tab = 'Yours'; this.show('Homes'); }]); }
    if (S.open) for (const o of S.S.orders) L.push([REG[o.who]?.n || 'New number', o.t, S.fit(o).use ? 'Go' : `${S.fit(o).have}/${o.n}`, () => S.route(o)]); const T = G.trade.rush; if (T) L.push([`${HOODS[T.h][0]} pays double for ${GOODS[T.g].name}`, 'Tap to set a route', 'Go', () => { const m = G.trade.spot(T.h); G.way = { x: m.x, z: m.z, rush: true }; G.plan(); G.ui.close(); }]); return L;
  }
  /** orders, what the streets are like, and what everybody likes */
  burner(b) {
    const G = this.G, ui = G.ui, S = G.street, O = S.S.orders, mins = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; ui.text(b, O.length ? 'Tap one to go there. They wait on the corner.' : 'Nobody needs anything right now. Sell some on the street and wait.');
    for (const o of O) { const f = S.fit(o), R = REG[o.who]; const q = ui.row(b, R?.n || 'New number', o.t, money(f.use ? f.v : S.about(o)), () => S.route(o), `msg${f.use ? '' : ' no'}`), i = el('small', 'nb'); q.style.setProperty('--c', R?.c || '#8a8078'); i.textContent = `${o.n} ${o.q > 1 ? GRADES[o.q].n + (o.q === 3 ? ' ' : ' or better ') : ''}${GOODS[o.g].name}. ${HOODS[hoodOf(o.x, o.z)][0]}, ${mins(o.left)} left${f.use ? '' : `. You have ${f.have}`}`; q.firstChild.append(i); }
    const T = S.stocked(); if (T.length) { ui.text(b, 'Your corners are selling'); for (const [c, n] of T) ui.row(b, c.name, HOODS[hoodOf(c.x, c.z)][0], `${n} left`, null, 'done'); }
    ui.text(b, 'Streets. Every sale gets noticed, and it wears off.'); for (const h in HOODS) { const v = S.heat(h); if (v > 0.08 || h === S.h) ui.row(b, HOODS[h][0], S.mood(h), h === S.h ? 'You are here' : '', null, v > 0.6 ? 'no' : 'done'); }
    ui.text(b, 'Regulars'); for (const id in REG) { const R = REG[id], on = G.sim.rank >= R.at, l = Math.floor(S.love(id)); ui.row(b, on ? R.n : 'Someone important', on ? `${R.q > 1 ? GRADES[R.q].n + ' ' : ''}${GOODS[R.g].name}. Loves ${R.fx.map((f) => (G.save.book?.['=' + f] || G.lab.found.includes(f) ? FX[f].n : '?')).join(' and ')}` : 'More respect gets you the number', on ? '♥'.repeat(l) + '♡'.repeat(LOVE - l) : 'Locked', null, on ? 'done' : 'no'); }
  }
}
