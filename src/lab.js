// The mixing table. Pick what you have, tip something into it, see what happens. Reactions you have found are written on the
// bottle; the ones you have not say nothing, and that is the fun of it.
import { FX, GRADES, MIX, MOST, howTo, refine, stir, thin, ware } from './goods.js';
import { tells } from './drugs.js';
import { money } from './util.js';

const $ = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
/** a bottle, drawn. Every one is a different shape */
const SHAPE = { cola: 'M8 2h8v5l2 4v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V11l2-4z', sauce: 'M10 1h4v7l3 4v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V12l3-4z', wash: 'M9 2h6v4h3l1 3v17a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9l1-3h3z', dog: 'M6 4h12v4H6zM5 9h14v17a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z', stick: 'M10 2a2 2 0 0 1 4 0v24a2 2 0 0 1-4 0z', cough: 'M9 2h6v5c4 2 4 5 4 8v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V15c0-3 0-6 4-8z', gum: 'M12 6a10 10 0 1 0 .01 0zM12 2v5', horse: 'M12 3a6 6 0 0 1 6 6v11a6 6 0 0 1-12 0V9a6 6 0 0 1 6-6z' };
const bottle = (m) => `<svg viewBox="0 0 24 30" width="26" height="32" aria-hidden="true"><path d="${SHAPE[m]}" fill="${MIX[m].c}" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/></svg>`;

export class Lab {
  constructor(G) { this.G = G; }
  get book() { return (this.G.save.book ||= {}); }
  /** effects you have seen with your own eyes */
  get found() { return Object.keys(FX).filter((f) => this.book['=' + f]); }
  open(id) { const G = this.G, L = G.drugs.list; if (!L.length) { G.pop('Nothing to mix. Buy something first', null, 'bad'); return; } this.id = L.includes(id) ? id : L[0]; this.m = null; if (!this.el) { this.el = $('div'); this.el.id = 'lab'; document.querySelector('#ui').append(this.el); } this.on = true; this.new = null; G.mode('pause'); G.audio.ui(); this.el.classList.add('on'); this.draw(); }
  close() { if (!this.on) return; this.on = false; this.el.classList.remove('on'); this.G.mode('play'); this.G.store(); this.done?.(); this.done = null; }
  n(id = this.id) { return this.G.trade.bag[id] || 0; }
  /** what you already know about tipping this in: an effect, '' for unknown, null when it will not go */
  hint(m) { const r = stir(this.id, m); if (!r) return null; return r.keys.every((k) => this.book[k]) ? r.made[0] || '' : ''; }

  /* ---------- doing it ---------- */
  mix() {
    const G = this.G, m = this.m, r = m && stir(this.id, m), n = this.n(); if (!r || !n) return; const cost = MIX[m].cost * n; if (!G.pay(cost)) { G.audio.click(); this.note = `You need ${money(cost - G.funds)} more`; return this.draw(); } const T = G.trade, paid = T.paid?.[this.id]; delete T.bag[this.id]; if (T.paid) delete T.paid[this.id]; T.put(r.id, n, (paid ?? ware(this.id).worth * n * 0.6) + cost); if (m === 'cola') G.hunch.saw('mix'); const fresh = r.made.filter((f) => !this.book['=' + f]); for (const k of r.keys) this.book[k] = 1; for (const f of r.made) this.book['=' + f] = 1; this.id = r.id; this.m = null; this.new = { made: r.made, fresh }; G.save.stats.mixed = (G.save.stats.mixed || 0) + n; G.audio.whoosh(); G.buzz([12, 30, 18]);
    if (fresh.length) { G.xp(fresh.some((f) => FX[f].x) ? 60 : 20); G.audio.star(3); if (this.found.length === Object.keys(FX).length && !G.save.seen.chemist) { G.save.seen.chemist = 1; G.earn(15000, null, true); G.loot(G.kit.make(4)); this.note = 'You have found them all. The Chemist, they call you'; } } if (r.made.includes('gassy')) G.audio.fart(); this.draw(true); G.store();
  }
  step(up) { const G = this.G, T = G.trade, n = this.n(), id = up ? refine(this.id) : thin(this.id), room = T.cap - T.held; if (!id || !n || (up && n < 2)) return; const take = up ? n - (n % 2) : Math.min(n, room), make = up ? take / 2 : take * 2; if (take < 1) { this.note = 'Your bag is full'; return this.draw(); } const paid = T.paid?.[this.id]; T.bag[this.id] -= take; if (T.paid?.[this.id] !== undefined) T.paid[this.id] -= paid * take / n; if (!T.bag[this.id]) { delete T.bag[this.id]; if (T.paid) delete T.paid[this.id]; } T.put(id, make, paid === undefined ? undefined : paid * take / n); this.id = id; this.new = { q: 1 }; G.audio.swish(); G.buzz(12); this.draw(true); G.store(); }

  /* ---------- the table ---------- */
  draw(pop) {
    const G = this.G, E = this.el, T = G.trade, L = G.drugs.list, w = ware(this.id), n = this.n(), r = this.m ? stir(this.id, this.m) : null, known = this.m && this.hint(this.m), v = known && r ? ware(r.id) : null; const H = $('header'), t = $('div'); t.append($('b', '', 'Mixing table'), $('small', '', money(G.funds))); const bk = $('button', '', `Book ${this.found.length}/${Object.keys(FX).length}`); bk.onclick = () => { G.audio.ui(); this.read(); }; const x = $('button', 'x', '×'); x.setAttribute('aria-label', 'Close'); x.onclick = () => { G.audio.ui(); this.close(); }; H.append(t, bk, x);
    const C = $('div', 'have'); for (const id of L) { const q = ware(id), b = $('button', id === this.id ? 'on' : ''); b.innerHTML = `<b style="color:${q.c}">${q.name}</b><small>${q.q === 1 ? '' : q.grade.n + ' '}×${T.bag[id]}</small>`; b.onclick = () => { this.id = id; this.m = null; this.new = null; G.audio.ui(); this.draw(); }; C.append(b); }
    const J = $('div', 'jar' + (pop ? ' pop' : '')), P = $('div', 'pot'); P.style.setProperty('--c', w.fx.length ? FX[w.fx.at(-1)].c : w.c); P.style.setProperty('--b', w.c); P.innerHTML = '<i></i><i></i><i></i>'; const D = $('div', 'what'); D.append($('b', '', w.name)); const g = $('span', 'grade', w.grade.n); g.style.color = w.grade.c; D.append(g); const F = $('p'); for (let i = 0; i < MOST; i++) { const f = w.fx[i], e = $('span', f ? 'fx' : 'fx no', f ? FX[f].n : 'Empty'); if (f) e.style.setProperty('--c', FX[f].c); if (this.new?.fresh?.includes(f)) e.classList.add('new'); F.append(e); } D.append(F, $('small', '', this.new?.made?.length ? FX[this.new.made[0]].s : w.fx.length ? tells(w).split('. ').slice(-w.fx.length).join('. ') : w.grade.s), $('em', '', `${money(w.worth)} each on the street`)); J.append(P, D);
    const O = $('div', 'shelf'); for (const m in MIX) { const h = this.hint(m), b = $('button', (this.m === m ? 'sel ' : '') + (h === null ? 'no' : '')); b.innerHTML = `${bottle(m)}<span><b>${MIX[m].n}</b><small>${h === null ? 'Does nothing now' : h ? FX[h].n : '?'}</small></span>`; if (h) b.querySelector('small').style.color = FX[h].c; if (h !== null) b.onclick = () => { this.m = this.m === m ? null : m; this.new = null; G.audio.click(); this.draw(); }; O.append(b); }
    const S = $('div', 'also'), a = $('button', w.q === 0 || T.cap - T.held < 1 ? 'no' : ''), c = $('button', w.q === 3 || n < 2 ? 'no' : ''); a.innerHTML = `<b>Cut it</b><small>${w.q === 0 ? 'Nothing left to cut' : T.cap - T.held < 1 ? 'Bag is full' : `Twice as much, ${GRADES[w.q - 1].n}`}</small>`; c.innerHTML = `<b>Purify</b><small>${w.q === 3 ? 'As pure as it gets' : n < 2 ? 'Needs two' : `Half as much, ${GRADES[w.q + 1].n}`}</small>`; a.onclick = () => this.step(false); c.onclick = () => this.step(true); S.append(a, c);
    const B = $('button', 'fit' + (r ? (G.funds < MIX[this.m].cost * n ? ' poor' : '') : ' idle')); B.append($('b', '', this.note || (r ? `Mix ${n} for ${money(MIX[this.m].cost * n)}` : 'Pick something to tip in')), ...(r && !this.note ? [$('small', '', v ? `${v.full}, ${money(v.worth)} each` : 'Nobody knows what this does')] : [])); this.note = null; B.onclick = () => this.mix(); E.replaceChildren(H, C, J, O, S, B); const s = C.querySelector('.on'); if (s) C.scrollLeft = s.offsetLeft - 60;
  }
  /** what you have found, and a nudge towards what you have not */
  read() { const G = this.G; this.close(); G.mode('pause'); G.ui.sheet('Recipe book', (b) => { G.ui.text(b, 'Mix things to fill this in. Some only appear when two things meet.'); for (const f in FX) { const got = this.book['=' + f], how = howTo(f).filter(([m, k]) => this.book[k ? `${m}>${k}` : m])[0], any = howTo(f)[0]; G.ui.row(b, got ? FX[f].n : '???', got ? FX[f].s : `Something with ${MIX[any[0]].n.toLowerCase()}`, got && how ? (how[1] ? `${FX[how[1]].n} + ${MIX[how[0]].n}` : MIX[how[0]].n) : '', null, got ? 'done' : 'no'); } }, () => { if (G.m === 'pause') this.open(this.id); }); }
}

