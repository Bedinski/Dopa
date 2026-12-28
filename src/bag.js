// The bag: what you found, what you wear, what the rest is worth, and what the chances were. One tap shows a thing, one more tap
// wears it, sells it or takes it to bits for parts.
import { RARITY, SLOTS, ODDS, DRY, DRYL, LEGENDS, TRICKS, TRICK_AT, tier, lines, legend, worth, scrap, odds, rollRarity, rollItem, powerAt, pct } from './loot.js';
import { WEAPONS } from './sim.js';
import { rnd, money } from './util.js';

export const ROOM = 24;
const I = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICON = {
  pistol: I('M3 9h26v6H17l-1 3h-4l-2 9H4l3-11H3z'), smg: I('M2 10h28v5h-9v10h-5V15h-3l-3 9H5l3-9H2z'), shotgun: I('M1 18l8-5h22v3H19v3h-6v-2l-9 6z'), launcher: I('M1 9h5v2h20l5-3v12l-5-3H6v2H1zM11 18h4v8h-4z'),
  vest: I('M8 4l4 4h8l4-4 4 8-3 3v13H7V15l-3-3z'), shoes: I('M3 9h8l3 6 12 4c3 1 4 3 4 6H3zM3 26h27v2H3z'), chain: I('M7 3l3 1 3 13 3 4 3-4 3-13 3-1-4 17-3 4 1 3-3 3-3-3 1-3-3-4z'),
  gloves: I('M8 28V16L4 12l3-3 4 3V4h3v8h1V3h3v9h1V4h3v9h1V7h3v12l-3 9z'), shades: I('M2 11h28v3h-1c0 6-3 9-7 9s-5-3-6-7c-1 4-2 7-6 7s-7-3-7-9H2z'), watch: I('M11 2h10l1 6a9 9 0 0 1 0 16l-1 6H11l-1-6a9 9 0 0 1 0-16zM15 11v7h6v-2h-4v-5z'),
};
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

export class Kit {
  constructor(G) { this.G = G; this.at = null; }
  get S() { return this.G.save; }
  /** legends you already own, so the next one is new */
  get mine() { const S = this.S; return [...Object.values(S.gear), ...S.bag].filter((i) => i?.u).map((i) => i.u); }
  /** roll something of at least this rarity, from one of the tables in gear.js */
  find(floor = 0, src = 'job', up = 0) { const S = this.S; return this.make(rollRarity(this.G.sim.buff.luck, floor, S.dry, S.dryL, src), up); }
  make(r, up = 0) { return rollItem(this.S.lvl + up, r, null, null, this.mine); }
  /** maybe leave something on the ground */
  spoils(x, z, src, c = ODDS[src].c) { const s = this.G.sim; if (rnd() > c * (1 + (s.buff.luck || 0) * 0.4)) return null; return s.drop('item', x + rnd.range(-1, 1), z + rnd.range(-1, 1), this.find(0, src), null, { life: 60 }); }
  /** picked up by touching it, worn if it beats what you have, sold if the bag is full. A legend never comes off by itself */
  loot(i, quiet) {
    const G = this.G, S = this.S, old = S.gear[i.s], better = !old || (i.p > old.p && (old.r < 4 || i.r === 4)), c = RARITY[i.r].c; S.dry = i.r >= 3 ? 0 : S.dry + 1; S.dryL = i.r === 4 ? 0 : (S.dryL || 0) + 1; let note;
    if (better && S.set.wear !== false) { this.wear(i); note = old ? `▲ ${i.p - old.p}` : 'Equipped'; } else { S.bag.push(i); note = 'In the bag'; if (S.bag.length > ROOM) { S.bag.sort((a, b) => (b.r === 4) - (a.r === 4) || b.p - a.p); const x = S.bag.pop(); if (x === i) note = null; const v = G.earn(worth(x), null, true); note ||= '+' + money(v); } }
    if (!quiet) { if (i.r > 1) G.pop(i.n, note, c); G.audio.loot(i.r); G.buzz(i.r >= 3 ? [40, 40, 90] : 15); if (i.r >= 3) G.sim.slowmo(0.25, 0.12); if (i.u) G.ui.tip(`${LEGENDS[i.u][2]}: ${LEGENDS[i.u][3]}.`, 6); } if (i.r === 4) G.callOnce('legend', 900); G.tip('loot', 'Loot picks itself up, and you wear the best automatically. Your phone shows the rest.', 6); return note;
  }
  wear(i) { const G = this.G, S = this.S, k = S.bag.indexOf(i), old = S.gear[i.s], g = G.sim.player.guns; if (k >= 0) S.bag.splice(k, 1); if (old) S.bag.push(old); S.gear[i.s] = i; if (SLOTS[i.s].gun && g[i.s] === undefined) G.gun(i.s, Math.ceil(WEAPONS[i.s].ammo * 0.6)); G.fit(); }
  sell(L) { const S = this.S, n = L.reduce((a, i) => a + worth(i), 0); S.bag = S.bag.filter((i) => !L.includes(i)); this.G.earn(n, null, true); this.G.audio.cash(true); this.G.store(); }
  strip(L) { const S = this.S; S.parts = (S.parts || 0) + L.reduce((a, i) => a + scrap(i), 0); S.bag = S.bag.filter((i) => !L.includes(i)); this.G.audio.clank(this.G.sim.player.x, this.G.sim.player.z, 0.5); this.G.buzz(20); this.G.store(); }
  /** what it costs to bring an old favourite up to your level, or null when it already is */
  tuneCost(i) { const to = powerAt(this.S.lvl, i.r); return to - i.p < 2 ? null : { to, n: Math.ceil((to - i.p) * (i.r + 1) * 0.45) }; }
  tune(i) { const S = this.S, c = this.tuneCost(i); if (!c || (S.parts || 0) < c.n) return false; S.parts -= c.n; i.p = c.to; this.G.fit(); this.G.audio.win(); this.G.buzz([20, 30, 40]); this.G.store(); return true; }

  /* ---------- the screen ---------- */
  tile(i, slot, o = {}) {
    const b = el('button', 'tile' + (o.on ? ' on' : '') + (o.dim ? ' dim' : '') + (i?.u ? ' leg' : ''), ICON[slot] + (i ? `<b>${o.d === undefined ? i.p : o.d ? (o.d > 0 ? '▲' : '▼') + Math.abs(o.d) : '='}</b>` : '')); b.style.setProperty('--c', i ? RARITY[i.r].c : '#5a4c46'); b.setAttribute('aria-label', i ? `${i.n}, ${RARITY[i.r].name} ${SLOTS[slot].name}` : `${SLOTS[slot].name}, empty`); if (o.d !== undefined) b.classList.add(o.d > 0 ? 'up' : 'dn'); if (o.fn) b.onclick = () => { this.G.audio.ui(); o.fn(); this.G.ui.refresh(); }; return b;
  }
  card(to, i, worn) {
    const G = this.G, S = this.S, c = el('div', worn ? 'item' : 'item pin'), old = S.gear[i.s], d = i.p - (old?.p || 0), u = legend(i); c.style.setProperty('--c', RARITY[i.r].c); const h = el('p', 'nm'); h.append(el('b'), el('small')); h.firstChild.textContent = i.n; h.lastChild.textContent = `${RARITY[i.r].name} ${SLOTS[i.s].name.toLowerCase()}, power ${i.p}${worn ? ', wearing' : old ? `. ${d > 0 ? `▲ ${d}` : d < 0 ? `▼ ${-d}` : 'Same'} against ${old.n}` : ''}`; c.append(h);
    h.onclick = () => { this.at = null; G.ui.refresh(); }; const L = el('ul'); if (u) { const q = el('li', 'pow'); q.textContent = u[3]; L.append(q); } for (const t of lines(i)) { const q = el('li'); q.textContent = t; L.append(q); } c.append(L); const B = el('p', 'acts'), act = (t, sub, fn, cls = '') => { const b = el('button', cls); b.append(t); if (sub) { const s = el('small'); s.textContent = sub; b.append(s); } b.onclick = () => { fn(); G.ui.refresh(); }; B.append(b); };
    if (!worn) act('Wear', '', () => { this.wear(i); G.audio.loot(i.r); this.at = i; G.store(); }, 'main'); const t = this.tuneCost(i); if (t && (worn || i.r > 2)) act(`Tune to ${t.to}`, `${t.n} parts`, () => this.tune(i) || G.audio.click(), (S.parts || 0) < t.n ? 'no' : worn ? 'main' : ''); if (!worn) { act('Sell', money(worth(i)), () => { this.sell([i]); this.at = null; }); act('Break', `${scrap(i)} parts`, () => { this.strip([i]); this.at = null; }); } if (B.children.length) c.append(B); to.append(c);
  }
  tab(b) {
    const G = this.G, S = this.S, ui = G.ui, sel = this.at && (S.bag.includes(this.at) || S.gear[this.at.s] === this.at) ? this.at : null, pick = (i) => () => { this.at = this.at === i ? null : i; }; this.at = sel; const W = el('div', 'kit'); for (const s in SLOTS) W.append(this.tile(S.gear[s], s, { on: sel && S.gear[s] === sel, fn: S.gear[s] ? pick(S.gear[s]) : null })); b.append(W);
    const worn = sel && S.gear[sel.s] === sel; if (worn) this.card(b, sel, true); else if (!Object.keys(S.gear).length) ui.text(b, 'Nothing yet. Enemies, wrecks and jobs drop gear. Walk over it.');
    const spare = S.bag.map((i) => [i, i.p - (S.gear[i.s]?.p || 0)]).sort((a, c) => (c[0].r === 4) - (a[0].r === 4) || c[1] - a[1]); if (spare.length) { const h = el('p', 'cap'); h.textContent = `Spares ${spare.length}/${ROOM}`; const q = el('span'); q.textContent = `${S.parts || 0} parts`; h.append(q); b.append(h); const K = el('div', 'kit'); for (const [i, d] of spare) K.append(this.tile(i, i.s, { d, on: i === sel, dim: worn && i.s !== sel.s, fn: pick(i) })); b.append(K); if (sel && !worn) this.card(b, sel, false);
      const junk = S.bag.filter((i) => i.r < 2), J = junk.length ? junk : S.bag.filter((i) => i.r < 4), sum = J.reduce((a, i) => a + worth(i), 0), n = J.reduce((a, i) => a + scrap(i), 0), what = junk.length ? 'grey and green' : 'spares, legends stay'; if (J.length) { ui.row(b, `Sell ${J.length} ${junk.length ? 'cheap ones' : 'spares'}`, `All the ${what}`, money(sum), () => this.sell(J)); ui.row(b, `Break ${J.length} into parts`, `All the ${what}`, `${n} parts`, () => this.strip(J)); } } else if (S.parts) ui.text(b, `${S.parts} parts for the workbench and for tuning gear.`);
    ui.row(b, 'Drop chances', 'Who drops what, and how often', '', () => this.chances()); ui.row(b, 'Wear the best automatically', 'Legendary gear stays on until you change it', S.set.wear === false ? 'Off' : 'On', () => { S.set.wear = S.set.wear === false; });
    for (const w in TRICKS) if (G.sim.player.guns[w] !== undefined) { const n = S.mast?.[w] || 0, k = tier(n), nx = TRICKS[w][k]; ui.row(b, k ? `${WEAPONS[w].name}: ${TRICKS[w].slice(0, k).map((q) => q[0]).join(', ')}` : `${WEAPONS[w].name} practice`, nx ? `Next, ${nx[0]}: ${nx[1].toLowerCase()}` : 'Nothing left to learn', nx ? `${n}/${TRICK_AT[k]}` : '★★★', null, k ? 'done' : 'no'); }
    if (G.drugs.full) G.drugs.rows(b, () => ui.close());
  }
  /** the same numbers the dice use, luck included */
  chances() {
    const G = this.G, S = this.S, luck = G.sim.buff.luck || 0; G.ui.sheet('Drop chances', (b) => {
      const key = el('p', 'odk'); RARITY.forEach((r) => { const q = el('span'); q.style.setProperty('--c', r.c); q.textContent = r.name; key.append(q); }); b.append(key);
      for (const k in ODDS) { const O = ODDS[k], P = odds(k, luck), c = Math.min(1, O.c * (1 + luck * 0.4)), d = el('div', 'odr'); d.append(el('b'), el('em')); d.firstChild.textContent = O.n; d.lastChild.textContent = c >= 1 ? 'Always drop' : `${pct(c)} drop`; const bar = el('i'); P.forEach((v, i) => { if (v <= 0) return; const u = el('u'); u.style.cssText = `flex:${v.toFixed(3)};--c:${RARITY[i].c}`; bar.append(u); }); const nums = el('p'); P.forEach((v, i) => { if (v <= 0) return; const s = el('span'); s.style.setProperty('--c', RARITY[i].c); s.textContent = v < 0.095 ? (v * 100).toFixed(1).replace('.0', '') + '%' : pct(v); nums.append(s); }); d.append(bar, nums); b.append(d); }
      G.ui.row(b, 'Your luck', luck ? 'Lifts blue, purple and orange' : 'Lucky gear and the Nose For It skill lift the rare colours', luck ? `+${pct(luck)}` : 'None', null, 'done'); G.ui.row(b, 'Purple or better, guaranteed', `After ${DRY} drops without one`, `${Math.min(S.dry, DRY)}/${DRY}`, null, 'done'); G.ui.row(b, 'Orange, guaranteed', `After ${DRYL} drops without one`, `${Math.min(S.dryL || 0, DRYL)}/${DRYL}`, null, 'done');
    }, () => G.phone('Bag'));
  }
}
