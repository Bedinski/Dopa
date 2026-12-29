// One goal at a time. What you are after right now, and one list of everything else that is open.
import { MODELS } from './cars.js';
import { DEALERS } from './boost.js';
import { FRONTS } from './firms.js';
import { GOODS } from './goods.js';
import { HOMES } from './homes.js';
import { fillDaily, dailyText, fillHustles, hustleText } from './hustle.js';
import { WHO } from './jobs.js';
import { SHOPS } from './shops.js';
import { REG } from './street.js';
import { BLOCKS } from './turf.js';
import { HOODS } from './trade.js';
import { DATES } from './women.js';
import { dist, money } from './util.js';

const GOLD = '#f5bd2b', RED = '#ff6a55', PINK = '#ff7ad0', GREEN = '#8fd077', AT = { lou: 'at the noodle bar', vin: 'at the chop shop', dice: 'at Club Velvet' };
export const clock = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const plain = (t) => t.replace(/<[^>]*>/g, '');

export class Track {
  constructor(G) { this.G = G; }
  /** everything open, most pressing first. t: what to do. s: why. left: seconds. pay: what is in it for you */
  list() {
    const G = this.G, s = G.sim, L = [], add = (id, t, sub, p, o = {}) => p && L.push({ id, t, s: sub, x: p.x, z: p.z, c: GOLD, ...o }); if (G.jobs.cur) return L; const B = G.biz, E = G.estate, I = G.infamy, H = G.hostage, V = G.love;
    { const R = G.turf.raid; if (R) add('raid', `Defend <em>${R.b.name}</em>`, 'Somebody is taking your corner', R.b, { left: R.hot ? undefined : R.end - s.t, c: RED }); }
    for (const k of B.mine) { const Q = B.of(k), n = FRONTS[k].name; if (Q.hit) add('hit:' + k, `Save <em>${n}</em>`, 'People are smashing the place up', B.spot(k), { left: Q.hit.left, c: RED }); else if (Q.ev) add('ask:' + k, `<em>${n}</em> needs an answer`, 'Tap to decide', B.spot(k), { left: Q.ev.left, open: () => { B.at = k; G.phoneApp.show('Business'); } }); }
    for (const id of E.mine) if (E.of(id).thief) add('thief:' + id, `Burglar at <em>${HOMES[id].n}</em>`, 'Catch them before they get away', HOMES[id], { left: E.of(id).thief, c: RED });
    if (I.T) add('mugging', 'Stop the <em>robbery</em>', 'Somebody is being robbed close by', I.T, { left: I.T.t, c: RED }); if (I.C) add('copycat', 'Stop the <em>copycat</em>', 'He kills people and signs your name', I.C.p, { left: I.C.t, c: RED });
    { const Q = V.plan; if (Q?.T && !Q.with && !V.dates.on) add('date', `Meet <em>${V.who(Q.id)}</em>`, `${DATES[Q.kind].n || 'Your date'}. She is waiting`, Q.T, { left: 420 - Q.t, c: PINK }); }
    if (H.at) add('drop', 'Hand over your <em>hostage</em>', 'Dice has a buyer', H.at, { pay: H.at.n }); else if (H.nab) add('nab', `Grab <em>${H.nab.T.n}</em>`, 'Alive, and into a trunk', H.nab.p || H.nab, { pay: H.nab.pay });
    { const J = G.boost.job; if (J) { const n = MODELS[J.o.m].name, d = DEALERS[J.o.d].name; add('car', J.got ? `Bring the ${n} to <em>${d}</em>` : `Steal the <em>${n}</em>`, J.got ? 'Every dent costs you' : `${d} wants it`, J.got ? G.boost.spot(J.o.d) : J.c, { pay: J.o.v, left: J.got ? undefined : J.o.left }); } }
    if (G.trade.open) { G.street.S.orders.forEach((o) => add('order:' + o.who, `Sell ${o.n} ${GOODS[o.g].name} to <em>${REG[o.who]?.n || 'a new customer'}</em>`, "They're waiting on the corner", o, { left: o.left, c: GREEN })); const R = G.trade.rush; if (R && G.trade.bag[R.g]) add('rush', `Sell ${GOODS[R.g].name} in <em>${HOODS[R.h][0]}</em>`, 'They pay double right now', G.trade.spot(R.h), { left: R.end - s.t, c: GREEN }); }
    { const K = G.folk, c = K.S.code, q = c && G.places.find((o) => o.id === c); if (K.want) add('want', 'Somebody needs <em>help</em>', "They're waving at you", K.want.p, { left: K.want.end - s.t }); if (K.bag) add('bag', 'Pick up the <em>dumped bag</em>', 'Somebody threw it away in a hurry', K.bag, { left: K.bag.end - s.t }); if (q) add('code', `Rob <em>${SHOPS[c].name}</em>`, 'You have the code to the safe', q); if (K.weak) { const b = BLOCKS.find((o) => o.id === K.weak.id); add('weak', `Take <em>${b.name}</em>`, 'Two men on it. Usually there are more', b, { left: K.weak.end - s.t }); } if (K.bargain) add('bargain', `Buy <em>${HOMES[K.bargain.id].n}</em>`, 'A third off, for now', HOMES[K.bargain.id], { left: K.bargain.end - s.t, c: GREEN }); }
    if (G.ship) add('ship', "Take the <em>Baron's shipment</em>", 'One crate, five guards', G.ship, { left: G.ship.end - s.t });
    { const c = G.contact(); if (c) add('story', `See <em>${WHO[c.who].name}</em> ${AT[c.who]}`, `Next job: ${G.jobs.story.name}`, c, { pay: G.jobs.story.pay }); } const P = G.prize(); if (P) add('next', P.text, 'The next step up', P, { c: GREEN });
    { const k = Object.keys(FRONTS).filter((q) => !G.save.fronts[q]).sort((a, b) => FRONTS[a].cost - FRONTS[b].cost)[0]; if (k && G.save.story > 0 && !(P && /^Buy/.test(P.text)) && G.funds >= FRONTS[k].cost) add('buy', `Buy <em>${FRONTS[k].name}</em>`, `You can afford it. ${money(FRONTS[k].inc)} a minute`, B.spot(k), { c: GREEN }); } return L;
  }
  /** what the arrow is about. A marker somebody set stands for the thing that is there */
  now(L = this.list()) {
    const G = this.G, w = G.way; if (!w) return L.find((q) => q.id === 'story') || L.find((q) => q.id === 'next') || null; const it = (w.id && L.find((q) => q.id === w.id)) || (!w.id && L.find((q) => dist(q.x, q.z, w.x, w.z) < 4)); if (it) return it;
    return w.id ? null : { id: 'pin', t: w.n ? `Go to <em>${w.n}</em>` : 'Go to <em>your marker</em>', s: '', x: w.x, z: w.z, c: GOLD };
  }
  /** the player picked one */
  follow(q) { const G = this.G; if (q.open) { G.ui.close(); q.open(); return; } G.way = q.id === 'story' || (q.id === 'next' && !G.contact()) ? null : { x: q.x, z: q.z, id: q.id }; G.plan(); G.ui.close(); this.tick(); }
  /** a few times a second: moving targets, things that are over, and the line on the screen */
  tick() {
    const G = this.G, w = G.way, L = (this.L = this.list()); let q = this.now(L); if (w && !q) { G.way = null; q = this.now(L); G.plan(); } if (w && q && q.id !== 'pin') { w.id = q.id; w.x = q.x; w.z = q.z; } this.cur = q; this.more = Math.max(0, L.length - (q && L.includes(q) ? 1 : 0)); return q;
  }
  get c() { return this.G.jobs.cur ? GOLD : this.cur?.c || GOLD; }
  /** the line under the map */
  line() { const q = this.tick(); return q ? `${q.t}${q.left > 0 && q.left < 600 ? ` <b>${clock(q.left)}</b>` : ''}` : ''; }
  /** and the small one below it: whatever cannot wait, or how much else there is */
  also() { const G = this.G, q = this.L?.find((o) => o.c === RED && o !== this.cur && o.left > 0); return q ? `<i class="hot">${plain(q.t)} ${clock(q.left)}</i>` : this.more ? `<i>${this.more} more</i>` : ''; }
  sheet() {
    const G = this.G, ui = G.ui; G.mode('pause'); G.audio.ui(); ui.sheet('What to do', (b) => { this.open(b); this.slow(b); }, () => { if (G.m === 'pause') G.mode('play'); });
  }
  open(b) {
    const G = this.G, ui = G.ui, J = G.jobs.cur, F = G.sim.focus(); if (J) { ui.row(b, J.def.name, `${plain(document.querySelector('#obj span').innerHTML) || "You're on it"}. Everything else waits`, 'Quit', () => { ui.close(); G.jobs.drop(); }, 'on'); }
    else { const L = this.list(), c = this.now(L); if (L.length) ui.text(b, 'Tap one to follow it. The arrow shows the way.'); for (const q of L) { const on = q.id === c?.id; ui.row(b, plain(q.t), [q.s, q.left > 0 && q.left < 600 && `${clock(q.left)} left`, `${Math.round(dist(q.x, q.z, F.x, F.z) / 10) * 10} m`].filter(Boolean).join('. '), on ? 'Following' : q.pay ? money(q.pay) : q.open ? 'Answer' : 'Go', () => this.follow(q), on ? 'on' : q.c === RED ? 'hot' : ''); } if (c?.id === 'pin') ui.row(b, plain(c.t), 'Your own marker', 'Remove', () => { G.way = null; G.plan(); }, 'on'); }
  }
  /** contracts and side bets: nothing to follow, they count by themselves */
  slow(b) {
    const G = this.G, ui = G.ui; if (G.save.story > 0) { ui.text(b, 'These fill up while you play'); for (const q of fillDaily(G.save).L) ui.row(b, dailyText(q), q.got ? 'Paid' : `Today. Pays ${money(G.dayPay(q.r))}`, q.got ? '✓' : `${q.n}/${q.of}`, null, q.got ? 'done' : ''); for (const h of fillHustles(G.save)) ui.row(b, hustleText(h), `Side bet. Pays ${money(G.betPay())}`, `${h.n}/${h.of}`, null, ''); }
  }
}
