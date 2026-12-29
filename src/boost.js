// Stealing cars to order. Four dealers with their own taste, prices that drift, and a short list of cars somebody wants badly right now.
// Drive one on to a dealer's pad and the yellow button does the rest.
import { MODELS } from './cars.js';
import * as City from './city.js';
import { LOOKS } from './people.js';
import { speak } from './moment.js';
import { gang } from './jobs.js';
import { FENCE } from './talk.js';
import { clamp, dist, money, rnd } from './util.js';

const { cellC } = City, night = (h) => h >= 20 || h < 5;
/** pays: share of the car's price for each kind they like, else `rest`. dents: how much damage bothers them */
export const DEALERS = {
  vin: { name: 'Vin', shop: 'Chop shop', c: 0xffa53a, sub: 'Buys anything, even on fire. Pays the least', rest: 0.45, pays: {}, dents: 0.8 },
  sunny: { name: 'Sunny', shop: "Sunny's Pre-Loved", at: [6, 2, -13], c: 0xff5fb0, t: 'C', sub: 'Fast, shiny, no dents', rest: 0.3, pays: { sport: 0.8, muscle: 0.85, hatch: 0.7 }, dents: 1.7, look: { skin: 0xdca67c, hair: 0xb98b4a, top: 0xff8ac0, top2: 0xf4f0e6, pants: 0xf0ead8, pants2: 0xf0ead8, shoe: 0xf4f0e6 }, outfit: 'suit' },
  colonel: { name: 'The Colonel', shop: 'Dock 9 Export', at: [1, 6, -14], c: 0x7fb04a, t: 'C', sub: 'Big and heavy. Dents are fine', rest: 0.3, pays: { suv: 0.85, pickup: 1, van: 1.05, swat: 1, armored: 1, bus: 0.75 }, dents: 0.5, look: { ...LOOKS.gang, skin: 0xc48a5e, hair: 0x8d8a86, top: 0x4d5a35, top2: 0x6b6a4a, pants: 0x3a4028, pants2: 0x3a4028 }, outfit: 'jacket' },
  rosa: { name: 'Auntie Rosa', shop: "Rosa's Family Autos", at: [2, 1, 14], c: 0xe8553f, t: 'C', sub: 'Family cars. Feeds you too', rest: 0.35, pays: { sedan: 1.3, taxi: 1.3, hatch: 1.35, suv: 0.6, van: 0.7 }, dents: 1, look: { skin: 0xc48a5e, hair: 0x8d8a86, top: 0xb8344a, top2: 0xe8c86a, pants: 0x4a2a3a, pants2: 0x4a2a3a }, outfit: 'elder' },
  moth: { name: 'Moth', shop: 'Under the lamp', at: [5, 5, 5], c: 0x9a8fd0, t: 'C', sub: 'Police and armored cars. Only after dark', rest: 0.25, pays: { police: 1.7, swat: 1.6, armored: 1.6, bus: 0.9, taxi: 0.6 }, dents: 0.7, dark: true, look: { skin: 0xf0c4a0, hair: 0x14141a, top: 0x14141a, top2: 0x14141a, pants: 0x14141a, pants2: 0x14141a }, outfit: 'hoodie' },
};
const IDS = Object.keys(DEALERS); for (const k of IDS) { const d = DEALERS[k]; if (d.at) { d.x = cellC(d.at[0]) + d.at[2]; d.z = cellC(d.at[1]) + 24.35; } }
/** armored trucks have no list price: nobody sells them */
const VALUE = { armored: 2400 }, worth = (m) => VALUE[m] || MODELS[m].price;
export const TINTS = [['black', 0x15171b, 0], ['white', 0xf0eee8, 0], ['red', 0xc9281f, 0], ['yellow', 0xe8b414, 0], ['blue', 0x2a5fb8, 0], ['orange', 0xe8641e, 0]];
const FROM = { sunny: ['sport', 'sport', 'muscle', 'hatch'], colonel: ['suv', 'pickup', 'van', 'bus'], rosa: ['sedan', 'taxi', 'hatch', 'sedan'], moth: ['police', 'police', 'swat', 'taxi'] };
/** twists. k: how much more it pays */
const KIND = { plain: { k: 1, t: '' }, alarm: { k: 1.2, t: 'Alarmed. Expect company' }, guard: { k: 1.45, t: 'Somebody is watching it' }, mint: { k: 1.35, t: 'Not a scratch on it' }, rush: { k: 1.4, t: 'Needs it now' } };
export const TRUST = [3, 8, 16], trust = (n) => TRUST.filter((q) => n >= q).length;
const SLOTS = 4;

export class Boost {
  constructor(G) { this.G = G; this.t = 0; this.job = null; this.men = {}; }
  get S() { const S = this.G.save, o = S.boost ||= {}; o.list ||= []; o.fam ||= {}; o.got ||= {}; o.tide ||= {}; o.glut ||= {}; o.n ||= 0; return o; }
  get open() { return this.G.save.story > 0; }
  shut(k) { return DEALERS[k].dark && !night(this.G.gfx.hour); }
  spot(k) { return k === 'vin' ? { x: City.spots.chop[0], z: City.spots.chop[1] } : { x: DEALERS[k].x, z: DEALERS[k].z }; }

  /* ---------- prices ---------- */
  /** what a dealer pays for this kind of car today, in perfect shape */
  base(k, m) { const D = DEALERS[k], S = this.S; return worth(m) * (D.pays[m] ?? D.rest) * (S.tide[`${k}${m}`] || 1) * (1 + trust(S.fam[k] || 0) * 0.1) / (1 + (S.glut[`${k}${m}`] || 0) * 0.45); }
  shape(k, c) { return clamp(1 - (1 - clamp(c.hp / c.maxHp, 0, 1)) * DEALERS[k].dents, 0.15, 1); }
  /** does this car fill an order? */
  order(k, c) { return this.S.list.find((o) => o.d === k && o.m === c.model.id && (o.c === undefined || c.tint === o.c || (c.look && near(c.color, TINTS[o.c][1]))) && (o.k !== 'mint' || c.hp >= c.maxHp * 0.9)) || null; }
  /** { v, o } for one car at one dealer */
  quote(k, c) { const o = this.order(k, c), b = this.base(k, c.model.id) * this.shape(k, c); return { v: Math.round(o ? Math.max(o.v * this.shape(k, c), b) : b), o }; }
  best(c) { let b = null; for (const k of IDS) { if (this.shut(k)) continue; const q = this.quote(k, c); if (!b || q.v > b.v) b = { ...q, k }; } return b; }

  /* ---------- the list of wanted cars ---------- */
  make(id) {
    const S = this.S, r = this.G.sim.rank, L = IDS.filter((k) => k !== 'vin' && (k !== 'moth' || r > 0) && S.list.filter((o) => o.d === k).length < 2), d = rnd.pick(L.length ? L : ['sunny']), pool = FROM[d].filter((m) => !S.list.some((o) => o.m === m)), m = rnd.pick(pool.length ? pool : FROM[d]), k = rnd.pick(r > 1 ? ['plain', 'alarm', 'guard', 'mint', 'rush'] : ['plain', 'plain', 'alarm', 'mint', 'rush']), c = MODELS[m].colors.length > 2 && rnd() < 0.45 ? rnd.int(0, TINTS.length - 1) : undefined;
    const v = Math.max(350, worth(m) * Math.max(0.8, DEALERS[d].pays[m] || 0.8)) * rnd.range(1.5, 2.2) * KIND[k].k * (c === undefined ? 1 : 1.25) * (1 + r * 0.1); return { id, d, m, k, c, v: Math.round(v / 10) * 10, left: Math.round(k === 'rush' ? rnd.range(150, 220) : rnd.range(300, 620)) };
  }
  title(o) { return `${o.c === undefined ? '' : TINTS[o.c][0] + ' '}${MODELS[o.m].name}`.replace(/^./, (q) => q.toUpperCase()); }
  tick(dt) {
    const S = this.S; for (let i = S.list.length - 1; i >= 0; i--) { const o = S.list[i]; o.left -= dt; if (o.left > 0 || (this.job?.o === o && this.job.got)) continue; S.list.splice(i, 1); if (this.job?.o === o) { this.G.pop(`${DEALERS[o.d].name} found one elsewhere`, null, 'bad'); this.drop(); } }
    S.wait = (S.wait || 0) - dt; if (S.list.length < SLOTS && S.wait <= 0) { S.wait = S.list.length < 2 ? 2 : rnd.range(20, 60); S.list.push(this.make(S.n = (S.n || 0) + 1)); }
    S.turn = (S.turn || 0) - dt; if (S.turn <= 0) { S.turn = 45; for (const k of IDS) for (const m in MODELS) { const q = `${k}${m}`, v = (S.tide[q] || 1) + rnd.range(-0.09, 0.09); S.tide[q] = +clamp(v + (1 - v) * 0.12, 0.7, 1.4).toFixed(2); if (S.glut[q]) { S.glut[q] = +(S.glut[q] * 0.8 - 0.05).toFixed(2); if (S.glut[q] <= 0) delete S.glut[q]; } } }
  }

  /* ---------- going after one ---------- */
  /** put the car on the street somewhere sensible and point the way */
  track(o) {
    const G = this.G, s = G.sim, F = s.room ? G.outside : s.focus(); this.drop(); const fits = City.parking.map((p, i) => ({ ...p, i, d: dist(p.x, p.z, F.x, F.z) })).filter((p) => p.d > 55 && p.d < 260 && (!s.onScreen(p.x, p.z, 6) || s.room) && !s.cars.some((c) => dist(c.x, c.z, p.x, p.z) < 6)), p = fits.length ? fits.sort((a, b) => Math.abs(a.d - 110) - Math.abs(b.d - 110))[Math.floor(rnd() * Math.min(8, fits.length))] : null; if (!p) return false;
    const c = s.addCar(o.m, p.x, p.z, p.a, { role: 'parked', keep: true, mark: '#ff5fb0', color: o.c === undefined ? rnd.pick(MODELS[o.m].colors) : TINTS[o.c][1], tint: o.c }); c.order = o; this.job = { o, c, men: [], got: false }; G.way = { x: p.x, z: p.z }; G.plan(); return true;
  }
  /** people who would rather you did not */
  guard() { const J = this.job, G = this.G, s = G.sim, n = Math.min(4, 2 + Math.floor(s.rank / 2)); for (let i = 0; i < n; i++) { s.freeActor(); const a = i / n * 6.28 + 0.7, p = s.addPed(gang({ x: J.c.x + Math.sin(a) * 3, z: J.c.z + Math.cos(a) * 3, h: a, keep: true, grp: 'car', cool: true, w: i ? 'fists' : 'pistol', hp: 34 + G.save.lvl * 3 })); if (p) J.men.push(p); } J.up = true; }
  drop() { const J = this.job, G = this.G; if (!J) return; this.job = null; J.c.keep = false; J.c.mark = null; if (J.c.role === 'parked' && !G.sim.onScreen(J.c.x, J.c.z, 4)) G.sim.removeCar(J.c); for (const p of J.men) p.keep = false; if (G.way && dist(G.way.x, G.way.z, J.c.x, J.c.z) < 20) G.way = null; }
  /** you got into a car. Somebody may want it */
  took(c, was) {
    const G = this.G, J = this.job; if (J?.c === c && !J.got) { J.got = true; c.mark = null; for (const p of J.men) { p.cool = false; p.alert = true; } if (J.o.k === 'alarm') { G.audio.alarm?.(); G.sim.crime(15, 'Car alarm'); } const T = this.spot(J.o.d); G.way = { x: T.x, z: T.z }; G.plan(); G.pop(`Take it to ${DEALERS[J.o.d].name}`, null, 'hot'); return; }
    if (!this.open || G.jobs.cur || c.own || c.role === 'mission' || was === 'left' || was === 'player') return; for (const k of IDS) { const o = this.order(k, c); if (!o || this.shut(k)) continue; G.pop(`${DEALERS[k].name} wants this one`, o.v, 'hot'); const T = this.spot(k); if (!G.way && !J) { G.way = { x: T.x, z: T.z, n: DEALERS[k].name }; G.plan(); } return; }
    if (!G.save.seen.boost0) { G.save.seen.boost0 = 1; G.tip('boost', 'Car dealers all over town buy stolen cars. Your phone knows who pays the most.', 6); }
  }

  /* ---------- the pads ---------- */
  place(add) { for (const k of IDS) { const D = DEALERS[k]; if (k === 'vin') continue; const e = add({ x: D.x, z: D.z, r: 4.6, r0: 2.4, c: D.c, id: 'car-' + k, t: D.t, dealer: k, act: () => this.act(k) }); this.men[k] = null; void e; } }
  act(k) {
    const G = this.G, s = G.sim, c = s.player.car, D = DEALERS[k]; if (!this.open || G.jobs.cur || c?.role === 'mission' || c?.fuse > 0) return null; if (!c) return this.men[k] ? { label: `Ask ${D.name}`, sub: 'What is wanted, what it pays', run: () => { G.phone('Cars'); } } : null; if (this.shut(k)) return { label: `${D.name} is not here`, sub: 'Come back after dark', no: true, run: () => 0 };
    const q = this.quote(k, c), sh = this.shape(k, c), hot = s.stars > 0; return { label: `Sell ${c.model.name} ${money(q.v * G.mult())}`, sub: hot ? 'Lose the cops first' : c.own ? 'This one is yours. Gone for good' : q.o ? (sh < 0.95 ? 'On the list. Dents cost you' : 'On the list') : sh < 0.8 ? 'The dents cost you' : D.pays[c.model.id] ? 'Just what they like' : 'Not really their thing', no: hot || c.speed > 6, run: () => this.sell(k, c, q) };
  }
  sell(k, c, q = this.quote(k, c)) {
    const G = this.G, s = G.sim, S = this.S, D = DEALERS[k], m = c.model.id, f0 = trust(S.fam[k] || 0); if (c.own) { const e = G.shop.entry(c); if (this.sure !== c.own) { this.sure = c.own; G.tip('ownsell', 'That is your own car. Press again to sell it.', 4); return; } this.sure = 0; if (e) G.shop.lose(e); }
    const v = G.earn(q.v, q.o ? 'Delivered' : 'Sold'); S.fam[k] = (S.fam[k] || 0) + 1; S.glut[`${k}${m}`] = (S.glut[`${k}${m}`] || 0) + 1; G.bet('sell'); G.xp(q.o ? 45 : 12); if (q.o) { S.list.splice(S.list.indexOf(q.o), 1); S.done = (S.done || 0) + 1; G.respect(8); if (S.done % 3 === 0) G.loot(G.find(1)); }
    if (this.job?.c === c) { for (const p of this.job.men) p.keep = false; this.job = null; } if (G.way && dist(G.way.x, G.way.z, s.focus().x, s.focus().z) < 30) G.way = null; s.leaveCar(true); s.removeCar(c); this.fx(c); G.audio.cash(true); const man = this.men[k]; if (man && !man.gone && !man.dead) G.ui.say(man, speak(G, FENCE[k][q.o ? 'yes' : 'ok']), 3); if (k === 'rosa') s.player.hp = s.player.maxHp;
    const f1 = trust(S.fam[k]); if (f1 > f0) setTimeout(() => G.pop(`${D.name} pays you ${f1 * 10}% more now`, null, 'hot'), 1800); if (!S.got[m]) { S.got[m] = 1; const n = Object.keys(MODELS).length, h = Object.keys(S.got).length; if (h === n) setTimeout(() => { G.earn(25000, null, true); G.loot(G.kit.make(4)); G.ui.big('One of each', 'You have stolen every kind of car in the city', 'good', [], 3.4); G.audio.win(); }, 2400); } G.store(); return v;
  }
  fx(c) { this.G.fx.puffs(c.x, 1, c.z, 14, { a: 0.5, s1: 3 }); }
  update(dt) {
    const G = this.G, s = G.sim; if (!this.open) return; this.tick(dt); const J = this.job; if (J) { if (J.c.dead || J.c.gone) { if (!J.done) G.pop('The car is gone', null, 'bad'); this.drop(); } else if (!J.got && J.o.k === 'guard' && !J.up && dist(J.c.x, J.c.z, s.focus().x, s.focus().z) < 45) this.guard(); else if (J.up && !J.got && !J.woke && dist(J.c.x, J.c.z, s.player.x, s.player.z) < 7) { J.woke = true; let n = 0; for (const p of J.men) if (!p.dead) { p.cool = false; p.alert = true; if (!n++) G.ui.say(p, speak(G, FENCE.guard), 2.4); } } }
    this.t -= dt; if (this.t > 0 || s.room) return; this.t = 0.5; for (const k of IDS) { const D = DEALERS[k]; if (k === 'vin') continue; const d = dist(D.x, D.z, s.focus().x, s.focus().z), p = this.men[k]; if (p && (p.gone || p.dead)) { this.men[k] = null; if (p.dead) D.back = s.t + 90; continue; } if (!p && d < 60 && !this.shut(k) && !(s.t < (D.back || 0))) { s.freeActor(); this.men[k] = s.addPed({ x: D.x + 1.5, z: D.z - 3.6, h: 0, home: 0, role: 'npc', outfit: D.outfit, look: { ...LOOKS.gang, ...D.look }, keep: true, god: true, dealer: k }) || null; } else if (p && (d > 75 || this.shut(k))) { s.removePed(p); this.men[k] = null; } }
  }
  reset() { this.drop(); }

  /* ---------- on the phone ---------- */
  row(b, o) { const G = this.G, on = this.job?.o === o, m = Math.floor(o.left / 60), sec = String(Math.floor(o.left % 60)).padStart(2, '0'); G.ui.row(b, this.title(o), `${DEALERS[o.d].name}, ${m}:${sec} left. ${on ? (this.job.got ? 'You have it. Drive it over' : 'Marked on your map') : KIND[o.k].t || 'Tap to find one'}`, money(o.v * G.mult()), () => { if (on) { const T = this.job.got ? this.spot(o.d) : this.job.c; G.way = { x: T.x, z: T.z }; G.plan(); G.ui.close(); return; } if (G.jobs.cur) { G.audio.click(); return; } if (this.track(o)) { G.ui.close(); G.pop('Found one', null, 'hot'); G.audio.ui(); } }, on ? 'done' : ''); }
  tab(b) {
    this.G.motors.debt(b);
    const G = this.G, S = this.S, ui = G.ui, c = G.sim.player.car, mineL = G.shop.cars; if (!this.open) return ui.text(b, 'Do a job for Lou first. Then people will talk to you about cars.'); while (S.list.length < 2) S.list.push(this.make(S.n = (S.n || 0) + 1));
    ui.text(b, 'Wanted right now. Tap one and it is on your map.'); for (const o of [...S.list].sort((x, y) => y.v - x.v)) this.row(b, o); ui.text(b, c && !c.own ? `What they pay for the ${c.model.name} you are in.` : 'Dealers. Tap for the way there.');
    const L = IDS.map((k) => ({ k, q: c ? this.quote(k, c) : null })).sort((x, y) => (y.q?.v || 0) - (x.q?.v || 0)); for (const { k, q } of L) { const D = DEALERS[k], sh = this.shut(k), n = S.fam[k] || 0, t = trust(n); ui.row(b, D.name, sh ? 'Only after dark' : `${D.sub}${t ? `. Pays you ${t * 10}% more` : ''}`, q && !sh ? money(q.v * G.mult()) : 'Route', () => { const T = this.spot(k); G.way = { x: T.x, z: T.z, n: D.name }; G.plan(); ui.close(); }, sh ? 'no' : ''); }
    if (mineL.length) { ui.text(b, 'Your cars'); for (const e of mineL) ui.row(b, MODELS[e.m].name, e.hurt ? 'Wrecked. Fix it in the loft garage' : G.save.ride === e.id ? 'Your ride. This one comes when you call' : 'Tap to make it your ride', e.hurt ? 'Wrecked' : G.save.ride === e.id ? '★' : '', () => { if (!e.hurt) { G.save.ride = e.id; G.audio.ui(); } }, e.hurt ? 'no' : G.save.ride === e.id ? 'done' : ''); } ui.text(b, `Kinds of car sold: ${Object.keys(S.got).length} of ${Object.keys(MODELS).length}. One of each earns something special.`);
  }
}
/** repainted cars count when the color is close */
const near = (a, b) => { const f = (c, q) => (c >> q) & 255; return Math.abs(f(a, 16) - f(b, 16)) + Math.abs(f(a, 8) - f(b, 8)) + Math.abs(f(a, 0) - f(b, 0)) < 120; };
