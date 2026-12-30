// New cars. Look, drive it round the block, pay now or pay later. Bring it back on time or keep it the old-fashioned way.
import * as THREE from 'three';
import { CarRenderer, MODELS } from './cars.js';
import { LOOK, LOOKS0, carBars } from './custom.js';
import { cupboard, fern, sign, sofa } from './furnish.js';
import { address, Hall } from './hall.js';
import { randomLook } from './people.js';
import { dist, makeRng, money, rnd } from './util.js';

const SPIN = 75, MONTHS = 10, DOWN = 0.3, INTEREST = 1.3, CARS = 8;
export const SHOP = address({ n: 'Pico Motors', at: [5, 4, 'S', -12] });
/** m: model. c: price. up and look: what it comes with. one: only one of these was ever built */
export const STOCK = {
  hatch: { m: 'hatch', n: 'Pico', c: 1400, t: 'Cheap, small, and parks anywhere.' }, sedan: { m: 'sedan', n: 'Marlin', c: 1900, t: 'Invisible in any parking lot.' }, taxi: { m: 'taxi', n: 'Cab', c: 2400, t: 'People still get in at red lights.' }, van: { m: 'van', n: 'Courier', c: 2900, t: 'No windows in the back. We never ask.' }, pickup: { m: 'pickup', n: 'Hauler', c: 3400, t: 'Carries anything. Hoses out easy.' },
  suv: { m: 'suv', n: 'Bastion', c: 5200, t: 'Drives over the things you hit.' }, muscle: { m: 'muscle', n: 'Brawler', c: 6500, t: 'Eleven miles a gallon. Downhill.' }, bus: { m: 'bus', n: 'City Bus', c: 8000, t: 'Route 9 would like it back.' }, sport: { m: 'sport', n: 'Vantage GT', c: 13000, t: 'It makes everybody look, then hate you.' },
  granny: { one: 1, m: 'sedan', n: "Grandma's Marlin", c: 11000, col: 0xc9b27c, up: { engine: 3, nitro: 3, tyres: 2, brakes: 2 }, look: {}, t: 'Only driven on Sundays. At two hundred.' }, hearse: { one: 1, m: 'van', n: 'The Last Ride', c: 12500, col: 0x101114, up: { armor: 3, engine: 2, nitro: 1 }, look: { finish: 4, rims: 6 }, t: 'Seats one, permanently.' }, disco: { one: 1, m: 'hatch', n: 'Studio Pico', c: 9500, col: 0x7b2fd0, up: { engine: 2, tyres: 2, nitro: 2 }, look: { finish: 3, neon: 4, top: 4, rims: 4 }, t: 'Mirror ball, purple lights, terrible mileage.' },
  auction: { one: 1, m: 'police', n: 'Honest Auction Car', c: 15000, up: { engine: 2, armor: 2, ram: 2 }, look: {}, t: 'The city sold it. The siren still works.' }, widow: { one: 1, m: 'muscle', n: 'Widowmaker', c: 24000, col: 0x101114, up: { engine: 3, tyres: 3, brakes: 3, nitro: 2, armor: 1 }, look: { finish: 1, stripe: 5, rims: 3, wing: 2 }, t: 'Four owners so far. None of them sold it.' }, tide: { one: 1, m: 'sport', n: 'Low Tide', c: 38000, col: 0x22c1c3, up: { engine: 3, tyres: 3, brakes: 3, nitro: 3 }, look: { finish: 3, neon: 2, wing: 3, rims: 6 }, t: "Too fast for the speed cameras. We've tested it." },
  riot: { one: 1, m: 'swat', n: 'Family Van', c: 30000, up: { armor: 3, ram: 3, engine: 2 }, look: { top: 3 }, t: 'Holds eight. Stops for none.', rank: 3 }, dorado: { one: 1, m: 'suv', n: 'El Dorado', c: 55000, col: 0xffc61c, up: { engine: 3, tyres: 3, brakes: 3, armor: 3, nitro: 3, ram: 3 }, look: { finish: 4, rims: 5, top: 2, neon: 5 }, t: 'Gold plated, armored, and visible from space.', rank: 4 },
};
const HI = ["Hi, I'm Candy. You can test drive anything in here, even in that jacket.", "Welcome to Pico Motors. One car's a quarter off today. Ask me which.", 'No money down? Thirty percent down. We checked who you are.'], IDLE = ['The last guy never made a payment. We took the car back at his wedding.', "We take cash. We don't ask where the cash has been.", 'Miss three payments and a man named Dwight comes to your house.', "The sports car's fast. The insurance is faster.", "My boss says I can't sell to criminals. He's calling from prison.", 'You can drive any of these round the block. Seventy-five seconds. I count.'], BACK = ['Back already, and not a scratch. You want it? I can tell you want it.', "You brought it back. Most people your type don't.", 'So? Did it pull to the left? They all pull to the left.'], BENT = ['That bumper was on the car when you left.', "I'm going to need you to pay for that. And for whoever's hat that is."], GONE = "You're out of time and I don't see my car. I'm calling it in as stolen. Sorry, hon.", FREE = 'Oh my god. Take it. Take the car. Please just go.';

export class Motors extends Hall {
  constructor(G) { super(G, 'motors', 16); this.name = SHOP.n; this.ride = null; }
  get S() { return (this.G.save.motors ||= { had: {} }); }
  /** one car a day at a stupid price */
  get deal() { const d = Math.floor(this.G.save.stats.time / 720), L = Object.keys(STOCK).filter((k) => !STOCK[k].rank && !this.gone(k)); return L[(d * 7 + 3) % L.length]; }
  gone(k) { return !!(STOCK[k].one && this.S.had?.[k]); }
  price(k) { return Math.round(STOCK[k].c * (k === this.deal ? 0.75 : 1) / 50) * 50; }
  entry(k, c) { const Q = STOCK[k], M = MODELS[Q.m]; return { id: 0, m: Q.m, c: c ?? Q.col ?? M.colors[0], up: { ...Q.up }, look: { ...LOOKS0, ...Q.look }, own: {} }; }

  /* ---------- the showroom ---------- */
  place(add) { add({ x: SHOP.x, z: SHOP.z, r: 3.2, r0: 1.1, h: 1.1, c: 0x5fb0ff, id: 'motors', act: () => { const s = this.G.sim; return this.G.jobs.cur || this.ride ? null : { label: 'Go in', sub: SHOP.n, no: (s.stars > 0 && s.seen) || this.mad > s.t, run: () => this.G.enter('motors') }; } }); }
  exit() { return { x: SHOP.x + SHOP.out[0], z: SHOP.z + SHOP.out[1] }; }
  build() {
    const spots = [[-4.6, -1.8], [0.6, -2.2], [5.2, -0.6]];
    return this.put(16, 11, (k) => {
      k.shell({ floor: 0xa8a6a0, alt: 0x9e9c96, tile: 1.4, wall: 0xb8b2a6, wall2: 0x34404e, skirt: 0x17181a, trim: 0x3a3c40 }).window(-5, 'z', 2.4, 0).window(5, 'z', 2.4, 0).window(-2, 'x', 2.4, 0); sign(k, 0, 2.2, 4.8, 0.7, 0xf0603a); for (const [x, z] of spots) { k.as('metal').put(new THREE.CylinderGeometry(2.6, 2.65, 0.12, 48), 0x33363a, x, 0.06, z).as().put(new THREE.TorusGeometry(2.62, 0.014, 6, 64).rotateX(Math.PI / 2), 0xffe0b0, x, 0.1, z, 1.2).solid(4.4, 2.6, x, z, 1.1); k.stand.push([x, z, 3.4, 1.6, 0.4]); k.lamps.push({ c: 0xfff0d8, k: 0.8, x: k.x + x, y: 3.2, z: k.z + z, w: 2, h: 0.1, d: 0.5 }); k.as('metal').box(2.4, 0.05, 0.3, 0x8a8e92, x, 3.3, z).as(); }
      cupboard(k, -5.6, 3.6, 2.4, 1, 1, 2, 0x2c3238, 4, 1); k.as('stone').box(2.5, 0.05, 1.1, 0x9a968c, -5.6, 1, 3.6).as('plain').box(0.6, 0.38, 0.03, 0x17181a, -5.2, 1.09, 3.5).box(0.2, 0.04, 0.15, 0x17181a, -5.2, 1.05, 3.5).as('stone').cyl(0.04, 0.09, 0x7a2a24, -6.3, 1.05, 3.6).as(); for (const z of [2.5, 3.6]) sofa(k, 5.9, z, 1.0, 1, 0x5a2a26); k.as('plain').cyl(0.16, 0.95, 0xb8b4ac, 6.9, 0, 1.6).as('stone').cyl(0.13, 0.34, 0x8ab0c0, 6.9, 0.95, 1.6, 0.14).as(); k.stand.push([6.9, 1.6, 0.4, 0.4, 0.5]); const r = makeRng(33); fern(k, 7.3, -4.7, r, 1.5, 0x2a2624); fern(k, -7.3, -4.7, r, 1.5, 0x2a2624); for (const [x, c] of [[-1.9, 0x6a3a2e], [2.0, 0x34465a]]) k.as('wood').box(1.1, 1.3, 0.04, 0x1c1816, x, 0.7, -5.47).as('wall').box(1.0, 1.2, 0.01, c, x, 0.75, -5.44).box(0.7, 0.16, 0.01, 0xc8c0ae, x, 1.65, -5.43).box(0.8, 0.4, 0.01, 0x8a8478, x, 1.0, -5.43).as(); return {};
    }, { key: 0xfff4e4, power: 2.5, sky: 0xc8d0dc, ground: 0x6a6460, fill: 1.0, exp: 1.08, bg: 0x0b0c0e }, (R) => {
      if (!this.hold) { this.hold = new THREE.Group(); this.cr = new CarRenderer(this.hold, 24); } R.group.add(this.hold); const L = [this.deal, ...Object.keys(STOCK).filter((k) => k !== this.deal && !this.gone(k)).sort(() => rnd() - 0.5)].slice(0, 3);
      this.shown = L.map((k, i) => { const e = this.entry(k), M = MODELS[e.m]; return { k, model: M, color: e.c, look: e.look, up: e.up, own: 'show' + i, x: R.x + spots[i][0], y: 0.12, z: R.z + spots[i][1], h: [1.1, 0.75, 2.1][i], pitch: 0, roll: 0, spin: 0.3, steerVis: 0.35, susp: 0, gy: 0.12, air: 0, burnt: 0, vis: true, lights: true, k2: i }; }); this.fresh = 3;
    });
  }
  strike() { this.hold?.removeFromParent(); super.strike(); }
  arrive() { this.gal = this.npc(-3.7, 3.4, 0.6, 'dress', { ...randomLook(), hair: 0xff8a2c, top: 0xf4f0e6, top2: 0xd8412f, pants: 0x23252b, pants2: 0x23252b, metal: 0xe0b04c }, { who: 'candy' }); this.t = 0.8; this.said = 0; }
  act() {
    const P = this.G.sim.player, R = this.R; let b = null, bd = 3.4; for (const c of this.shown) { const d = dist(P.x, P.z, c.x, c.z); if (d < bd) { bd = d; b = c; } } if (b) return { label: STOCK[b.k].n, sub: `${money(this.price(b.k))}${b.k === this.deal ? ', today only' : ''}`, run: () => this.open(b.k) }; return dist(P.x, P.z, R.x - 4.4, R.z + 3.6) < 2.4 ? { label: 'Look at the cars', sub: 'All of them', run: () => this.open() } : null;
  }

  /* ---------- the screen ---------- */
  open(k) { this.k = k || this.deal; this.col = undefined; this.G.shop.openDesk(this, STOCK[this.k].one ? 'one' : 'new'); this.G.shop.tryOn(this.opts(STOCK[this.k].one ? 'one' : 'new').find((o) => o.id === this.k)); }
  title() { return 'Pico Motors'; }
  cats() { return ['new', 'one', 'col']; }
  part(k) { return { new: 'New cars', one: 'One of a kind', col: 'Color' }[k]; }
  real() { return { k: this.k, c: this.col }; }
  show(stage, t) { const e = this.entry(t.k, t.c); stage.car(Object.assign((this.dummy ||= { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0, spin: 0.3, steerVis: 0.42, susp: 0, gy: 0, air: 0, burnt: 0, vis: true, own: 'try', lights: true }), { model: MODELS[e.m], color: e.c, up: e.up, look: e.look })); }
  eye() { return [0.8, 0.24, 1]; }
  bars(t) { const e = this.entry(t.k); return carBars(MODELS[e.m], e.up); }
  opts(c) {
    const G = this.G; if (c === 'col') return LOOK.paint.o.map((v) => ({ id: v, n: '', sw: '#' + v.toString(16).padStart(6, '0'), cost: 0, on: (this.col ?? this.entry(this.k).c) === v }));
    return Object.keys(STOCK).filter((k) => !!STOCK[k].one === (c === 'one')).map((k) => { const Q = STOCK[k], lock = Q.rank && G.sim.rank < Q.rank, gone = this.gone(k); return { id: k, n: Q.n + (k === this.deal ? ', today only' : ''), sub: gone ? 'You already own the only one' : lock ? 'Not for you. Not yet' : k === this.deal ? FREE : Q.t, cost: this.price(k), old: gone || lock }; });
  }
  try(t, c, o) { if (c === 'col') { this.col = t.c = o.id; this.keepK = 1; } else { if (o.id !== this.k) this.col = undefined; this.k = t.k = o.id; t.c = this.col; } }
  word(o, c) { return `Buy it for ${money(this.price(c === 'col' ? this.k : o.id))}`; }
  cost() { return this.price(this.k); }
  /** the two small buttons */
  more() { const S = this.S, p = this.price(this.k), d = Math.round(p * DOWN); return [{ t: 'Drive it first', s: `${SPIN} seconds, free`, run: () => this.test() }, { t: `${money(d)} now`, s: S.bad ? 'Your credit is a crime scene' : S.loan ? 'You still owe on the last one' : `then ${money(Math.round((p - d) * INTEREST / MONTHS))} a minute`, no: !!S.bad || !!S.loan || this.G.funds < d || this.full, run: () => this.sell(d) }]; }
  get full() { return this.G.shop.cars.length >= CARS; }
  /** the yellow button. Returns what went wrong, if anything */
  buy() { const p = this.price(this.k); if (this.full) return `Your garage holds ${CARS} cars. Sell one first`; this.sell(p); return null; }
  sell(now) {
    const G = this.G, S = this.S, k = this.k, p = this.price(k), Q = STOCK[k]; if (this.full || G.funds < now) return; G.pay(now); const e = this.entry(k, this.col); G.shop.close(); e.id = 1 + G.shop.cars.reduce((m, q) => Math.max(m, q.id), 0); G.shop.cars.push(e); if (Q.one) (S.had ||= {})[k] = 1; if (now < p) S.loan = { id: e.id, n: Q.n, per: Math.round((p - now) * INTEREST / MONTHS), left: MONTHS, miss: 0 };
    G.respect(Math.min(20, Math.round(3 + p / 1500))); G.xp(20 + p / 200); G.bet('newcar'); G.audio.cash(true); G.goOut(); G.shop.bring(e, true); G.ui.big(Q.n, now < p ? 'Mostly yours' : 'Yours', 'good', [], 2); G.buzz([20, 30, 60]); G.store();
  }

  /* ---------- round the block ---------- */
  test() { const G = this.G, s = G.sim, e = this.entry(this.k, this.col); G.shop.close(); G.goOut(); const c = s.addCar(e.m, SHOP.x, SHOP.z + 5.4, Math.PI / 2, { role: 'left', color: e.c, up: e.up, look: e.look }); c.keep = true; c.own = null; s.enterCar(c); this.ride = { c, t: SPIN, k: this.k, far: 0 }; G.way = null; G.ui.call(null, 'Candy', `${SPIN} seconds, sweetheart. Bring it back here or I tell on you.`); }
  /** what the line at the top of the screen says */
  words() { const T = this.ride; return T ? `Bring the car back to <em>${SHOP.n}</em> <b>${Math.max(0, Math.ceil(T.t))}</b>` : null; }
  goal() { return this.ride ? { x: SHOP.x, z: SHOP.z + 5 } : null; }
  done(how) {
    const G = this.G, s = G.sim, T = this.ride, c = T.c; this.ride = null; c.keep = false; if (how === 'back') { const hurt = 1 - c.hp / c.maxHp, bill = hurt > 0.12 ? Math.round(hurt * this.price(T.k) * 0.2 / 10) * 10 : 0; if (s.player.car === c) s.leaveCar(true); s.removeCar(c); if (bill) G.pay(Math.min(bill, G.funds)); G.pop(bill ? `Dents ${money(Math.min(bill, G.funds + bill))}` : 'Good as new', null, bill ? 'bad' : 'hot'); G.ui.call(null, 'Candy', rnd.pick(bill ? BENT : BACK)); if (!bill) G.xp(25); }
    else if (how === 'wreck') { const p = Math.min(G.funds, Math.round(this.price(T.k) * 0.5)); G.pay(p); G.pop('You break it, you buy half', `-${money(p)}`, 'bad'); G.ui.call(null, 'Candy', "That was a car. I'm looking at it. It's not a car."); } else { this.mad = s.t + 300; s.setHeat(Math.max(s.heat, 24)); G.audio.star(2); G.ui.call(null, 'Candy', GONE); G.bet('theft'); G.respect(4); } G.store();
  }
  /** a line in the Cars app while you owe for one */
  debt(b) { const G = this.G, L = this.S.loan; if (!L) return; const c = L.per * L.left; G.ui.row(b, `You owe ${money(c)} on the ${L.n}`, `${money(L.per)} a minute. Miss two and the tow truck comes`, 'Pay it off', G.funds < c ? null : () => { G.pay(c); this.S.loan = null; G.audio.cash(true); G.store(); G.ui.refresh(); }, G.funds < c ? 'no' : 'hot'); }
  /** once a minute: what you owe */
  collect() {
    const G = this.G, S = this.S, L = S.loan; if (!L) return; const e = G.shop.cars.find((q) => q.id === L.id); if (G.funds >= L.per) { G.pay(L.per); L.miss = 0; if (--L.left <= 0) { S.loan = null; G.ui.call(null, 'Candy', `The ${L.n} is all yours. I cried a little. Then I billed you for the tissue. Kidding! It was in the price.`); } return; }
    if (++L.miss < 2) { G.ui.call(null, 'Candy', `Your payment bounced, sweetheart. ${money(L.per)}. You have one minute and I have a guy with a tow truck.`); return; } S.loan = null; S.bad = 1; if (!e) { G.save.rep = Math.max(0, G.save.rep - 40); G.ui.call(null, 'Candy', "You sold a car you never paid for. That's fraud, sweetheart. I'm impressed, and I'm telling everybody."); return; } G.shop.lose(e); for (const c of G.sim.cars.slice()) if (c.id === e.id && c !== G.sim.player.car) G.sim.removeCar(c); G.ui.call(null, 'Candy', `My guy took the ${L.n} back. He says hi. He says you left fries in it.`); G.audio.lose?.();
  }
  update(dt) {
    const G = this.G, s = G.sim, T = this.ride; if (T) { const c = T.c, P = s.player; T.t -= dt; const d = dist(c.x, c.z, SHOP.x, SHOP.z + 5); T.far = Math.max(T.far, d); if (c.dead || c.gone) this.done('wreck'); else if (T.far > 35 && d < 9 && c.speed < 6) this.done('back'); else if (T.t <= 0) this.done('late'); void P; }
    if (!this.R || s.room !== this.R) return; if (this.fresh > 0) { this.fresh--; this.cr.sync(this.shown, G.gfx.camera, 0.1, s.t); G.gfx.sun.shadow.needsUpdate = true; } if (this.gal && (this.t -= dt) < 0 && !G.ui.talking()) { this.t = rnd.range(8, 13); G.ui.say(this.gal, this.said++ ? rnd.pick(IDLE) : rnd.pick(HI), 3.2); }
  }
  closed() {}
  reset() { this.ride = null; this.mad = 0; if (this.R) this.leave(); }
}
