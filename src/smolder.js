// Smolder, the dating app: who texted, everybody you know, who is around town and strangers to swipe on.
import { money } from './util.js';
import { DATES, GIFTS, TIERS, WOMEN, woman } from './women.js';
import { voice } from './moment.js';

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const TABS = ['Yours', 'Swipe', 'In town'], ROUND = 8, AGAIN = 240;

export class Smolder {
  constructor(L) { this.L = L; this.tab = 'Yours'; this.at = null; this.ask = null; this.queue = []; this.left = ROUND; this.leftT = 0; }
  get G() { return this.L.G; }
  get n() { return this.L.S.in.length; }
  go(fn) { return () => { fn(); this.G.audio.ui(); this.G.ui.refresh(); }; }
  /** her picture. Strangers get theirs drawn the first time you look, one after the other */
  pic(id, size) {
    const W = woman(id), F = this.G.ui.faces, d = el('div', 'pic'); d.style.setProperty('--c', W.c); if (size) d.classList.add(size); const im = el('img'); im.alt = ''; if (F[id]) im.src = F[id]; else { d.append(el('b', '', W.s[0])); im.hidden = true; this.queue.push([id, im]); this.draw(); } d.append(im); return d;
  }
  async draw() { if (this.busy) return; this.busy = true; while (this.queue.length) { const [id, im] = this.queue.shift(), W = woman(id), F = this.G.ui.faces; if (!F[id]) { if (this.G.fast) continue; const u = await this.G.scene.portrait(W.face || id, W.tint).catch(() => null); if (!u) continue; F[id] = u; } im.src = F[id]; im.hidden = false; im.parentNode?.querySelector('b')?.remove(); } this.busy = false; }
  hearts(id) { const k = this.L.bar(id), e = el('span', 'hs'); for (let i = 0; i < 5; i++) { const h = el('i', '', '♥'); h.style.setProperty('--f', `${Math.round(Math.max(0, Math.min(1, k - i)) * 100)}%`); e.append(h); } return e; }
  build(b) {
    const G = this.G, L = this.L; if (this.at && L.of(this.at)) return this.her(b, this.at); this.at = null; const T = el('div', 'tabs'); for (const n of TABS) { const q = el('button', this.tab === n ? 'on' : '', n); q.onclick = this.go(() => { this.tab = n; }); T.append(q); } b.append(T); this[{ Yours: 'yours', Swipe: 'swipe', 'In town': 'town' }[this.tab]](b); void G;
  }
  yours(b) {
    const L = this.L, S = L.S, ui = this.G.ui, all = L.list; if (this.reply) { const r = this.reply, d = el('div', 'sms'); d.append(this.pic(r.id)); const t = el('div'); t.append(el('b', '', L.who(r.id)), el('p', '', r.said)); d.append(t); b.append(d); this.reply = null; } for (const q of S.in) this.message(b, q); if (!all.length) ui.text(b, 'Nobody yet. Talk to women on the street, look at who is in town, or swipe.');
    for (const id of all) { const W = woman(id), R = L.of(id), e = el('button', `row who${R.x ? ' no' : ''}`), t = el('span'); t.append(el('b', '', W.s), el('small', '', R.x ? 'It is over' : `${id === S.gf ? 'Your girlfriend' : TIERS[R.t].n}. ${L.feel(id)}`)); e.append(this.pic(id), t); if (!R.x) e.append(this.hearts(id)); e.onclick = this.go(() => { this.at = id; this.ask = null; }); b.append(e); }
  }
  message(b, q) {
    const L = this.L, W = woman(q.id), d = el('div', 'sms'), t = el('div'), A = q.w ? null : L.book(q.id)[q.i]?.[1]; d.append(this.pic(q.id)); t.append(el('b', '', W.s), el('p', '', L.said(q))); d.append(t); b.append(d); const y = el('div', 'rep'); b.append(y);
    if (A) A.forEach(([w], i) => { const x = el('button', '', w); x.onclick = this.go(() => { const r = L.answer(q, i); this.reply = { id: q.id, said: r.said }; this.G.audio.text(); }); y.append(x); }); else { const x = el('button', '', 'Sorry. I will make it up to you'); x.onclick = this.go(() => { L.S.in = L.S.in.filter((o) => o !== q); L.mood(q.id, 6); this.G.badge(); }); y.append(x); }
  }
  /** one of them, up close */
  her(b, id) {
    const L = this.L, G = this.G, S = L.S, W = woman(id), R = L.of(id), ui = G.ui, back = el('button', 'all', '‹ Everybody'); back.onclick = this.go(() => { if (this.ask) this.ask = null; else this.at = null; }); b.append(back); const top = el('div', 'prof'), t = el('div'); top.append(this.pic(id, 'big'), t); t.append(el('b', '', `${W.n}, ${W.age}`), el('small', '', W.job), el('p', '', W.bio)); b.append(top);
    if (this.ask === 'date') { ui.text(b, 'Where to? She will be waiting for you there.'); for (const k of Object.keys(DATES)) { const D = DATES[k]; if (!L.can(id, k) && G.funds >= D.$) continue; const rest = L.rest(id), how = R.d[k] ? (W.love.includes(k) ? ' She loves this.' : W.hate === k ? ' She hates this.' : '') : ''; ui.row(b, D.n, D.sub + '.' + how, D.$ ? money(D.$) : 'Free', () => this.out(id, k), G.funds < D.$ || rest ? 'no' : ''); } return; }
    if (this.ask === 'gift') { ui.text(b, 'A courier brings it. In person counts for more.'); for (const k of Object.keys(GIFTS)) { const g = GIFTS[k], w = L.known(id, k); ui.row(b, g.n, w ? `She ${w === 'likes' ? 'liked' : w === 'loves' ? 'LOVED' : 'hated'} it` : 'You have not tried this one', money(g.$), () => { if (!G.pay(g.$)) return G.audio.click(); if (R.x) { const ok = L.moved(id, k); if (ok) L.back(id); L.give(id, k, 0); this.ask = null; this.note = ok ? 'She is talking to you again. Barely.' : 'She sent it back. Unopened.'; G.store(); return; } const r = L.give(id, k, 0.6); this.ask = null; G.audio.cash(); G.store(); this.note = { love: `She loves it. +${r.n} ♥`, like: `She likes it. +${r.n} ♥`, meh: 'That was the wrong one', again2: `She has one already. +${Math.max(0, r.n)} ♥` }[r.how]; }, G.funds < g.$ ? 'no' : ''); } return; }
    if (this.note) { ui.text(b, this.note); this.note = null; } const k = el('div', 'bond'); k.append(el('b', '', R.x ? 'It is over' : id === S.gf ? 'Your girlfriend' : TIERS[R.t].n), R.x ? el('i') : this.hearts(id), el('small', '', `${R.x ? '' : `${L.feel(id)}. `}${L.next(id)}`)); b.append(k); const on = R.t > 1 && R.m >= 30 && !R.x; const p = el('div', `tier${on ? ' on' : ''}`); p.append(el('b', '', W.perk.n), el('p', '', `${W.perk.sub}. ${on ? `Active${R.t === 4 ? ', three times over' : id === S.gf ? ', twice as strong' : ''}` : 'Starts when you are dating'}`)); b.append(p);
    if (R.last) { const s = el('div', 'talked'); s.append(el('p', '', R.last[0]), el('p', 'me', R.last[1]), el('p', '', R.last[2])); b.append(s); } const y = el('div', 'yn'), act = (n, sub, cls, fn) => { const x = el('button', cls, n); x.append(el('small', '', sub)); x.onclick = fn; y.append(x); return x; };
    if (!R.x) { const rest = L.rest(id), at = L.plan?.id === id; act('Ask out', at ? `Set: ${DATES[L.plan.kind].n}` : R.m < 30 ? 'She is angry' : rest ? `Give her ${Math.ceil(rest / 60)} min` : 'Pick a place', rest || R.m < 30 || at ? 'dim' : 'yes', this.go(() => { if (!rest && R.m >= 30 && !at) this.ask = 'date'; })); act('Call over', L.her?.id === id ? 'She is with you' : 'She comes to you', L.her?.id === id ? 'dim' : '', () => { if (L.her?.id === id) return; const no = L.call(id); if (no) { this.note = no; G.audio.click(); return ui.refresh(); } ui.close(); G.pop(`${W.s} is on her way`, null, '#ff7ab8'); }); }
    act(R.x ? 'Win her back' : 'Send a gift', R.x ? 'With something she loves' : 'By courier', '', this.go(() => { this.ask = 'gift'; })); b.append(y);
    const z = el('button', 'all end', this.sure ? 'Tap again. This is goodbye' : R.x ? 'Delete her number' : 'Break up'); z.onclick = this.go(() => { if (!this.sure) { this.sure = true; setTimeout(() => { this.sure = false; }, 2600); return; } this.sure = false; if (R.x) L.forget(id); else L.left(id); this.at = null; }); b.append(z);
  }
  out(id, kind) { const L = this.L, G = this.G, D = DATES[kind]; if (L.rest(id) || G.funds < D.$ || G.jobs.cur) return G.audio.click(); this.ask = null; L.set(id, kind, L.her?.id === id); G.ui.close(); G.pop(`${L.who(id)}: ${D.n}`, L.plan.T ? 'She is waiting there' : 'She is on her way', '#ff7ab8'); if (L.plan.T) G.tip('ddate', 'Follow the yellow line. She waits by the door.', 5); }
  /** a stranger with a job and a sentence about herself */
  card() { const S = this.L.S, n = (S.swipe ??= Math.floor(voice() * 9e6)); return `r${(Math.imul(n + 7, 2654435761) >>> 0) % 9999991}${'abc'[n % 3]}${(n * 5) % 7}`; }
  swipe(b) {
    const L = this.L, G = this.G, ui = G.ui; if (this.left <= 0 && L.now > this.leftT) this.left = ROUND; if (this.luck) { ui.text(b, this.luck); this.luck = null; } if (this.left <= 0) return ui.text(b, 'That is everybody for now. New faces in a few minutes.'); const id = this.card(), W = woman(id), d = el('div', 'card1'), t = el('div'); d.append(this.pic(id, 'huge'), t); t.append(el('b', '', `${W.s}, ${W.age}`), el('small', '', W.job), el('p', '', W.bio)); b.append(d); const y = el('div', 'yn sw'); b.append(y);
    const next = (like) => this.go(() => { L.S.swipe++; if (--this.left <= 0) this.leftT = L.now + AGAIN; if (!like) return; if (voice() < 0.62) { L.number(id, 4); L.text(id); this.luck = `It is a match! ${W.s} just texted you.`; G.audio.notes([79, 84, 88, 91], 'sine', 0.24, 0.08, 0.3); G.buzz(30); } else this.luck = `${W.s} swiped the other way.`; }); for (const [n, c, l] of [['Pass', '', 0], ['Like ♥', 'yes', 1]]) { const x = el('button', c, n); x.onclick = next(l); y.append(x); }
  }
  /** the ones you can run into, and where */
  town(b) {
    const L = this.L, G = this.G, ui = G.ui; ui.text(b, 'Seen around the city. Tap one to set a route.'); for (const id of Object.keys(WOMEN)) { const W = WOMEN[id], R = L.of(id), on = G.save.story >= W.need, e = el('button', `row who${on ? '' : ' no'}`), t = el('span'); t.append(el('b', '', on ? W.s : 'Somebody new'), el('small', '', on ? `${W.job}. ${L.hood(id)}` : 'Finish more jobs to meet her')); const p = on ? this.pic(id) : el('div', 'pic'); if (!on) p.append(el('b', '', '?')); e.append(p, t, el('em', '', on ? (R ? (R.x ? 'Ex' : '♥') : 'Go') : '')); if (on) e.onclick = () => { const T = L.spot(id); G.way = { x: T.x, z: T.z, love: true }; G.plan(); ui.close(); }; b.append(e); }
  }
}
