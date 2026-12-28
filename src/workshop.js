// The workshop: one screen for cars and guns. The thing you are working on turns on top, everything you can do to it is one tap below,
// and nothing costs money until you press the yellow button.
import { WEAPONS } from './sim.js';
import { GUN, POWER, TUNE, LOOK, LOOKS0, carBars, carWorth, fitOut, gunBars, gunMods, gunOptions, gunSays, lookCost, mine, powerCost, tuneCost } from './custom.js';
import { mods as gearMods } from './gear.js';
import { MODELS } from './cars.js';
import { Stage } from './stage.js';
import { money } from './util.js';

const CARS = 8, GUNS = ['pistol', 'smg', 'shotgun', 'launcher'], PRICE = { pistol: 0.7, smg: 1, shotgun: 1.1, launcher: 1.7 };
/** where the camera goes for each part: round, up, closer */
const EYE = { engine: [0.5, 0.42, 0.9], tyres: [1.35, 0.1, 0.86], brakes: [1.2, 0.08, 0.82], armor: [1.05, 0.24, 0.95], nitro: [2.55, 0.42, 0.92], ram: [0.36, 0.16, 0.88], paint: [0.85, 0.26, 1], finish: [0.75, 0.3, 1], stripe: [0.8, 0.62, 1], rims: [1.4, 0.08, 0.86], wing: [2.45, 0.28, 0.95], neon: [0.95, 0.08, 1], top: [0.7, 0.36, 1],
  lvl: [1.45, 0.1, 1], barrel: [0.95, 0.12, 0.98], mag: [1.5, -0.06, 0.95], sight: [2.05, 0.3, 0.92], trigger: [1.57, 0, 0.86], rounds: [1.5, -0.02, 0.86], finishG: [1.3, 0.14, 1] };
const $ = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, hex = (n) => '#' + n.toString(16).padStart(6, '0');
export const PARTS = { lvl: 'Power', ...Object.fromEntries(Object.entries({ ...GUN, ...TUNE, ...LOOK }).map(([k, v]) => [k, v.n])) };

export class Workshop {
  constructor(G) { this.G = G; this.on = false; }
  get busy() { return this.on && this.stage.busy; }
  get cars() { return (this.G.save.cars ||= []); }
  /** the entry in your garage that belongs to a car on the street */
  entry(c) { return c?.own ? this.cars.find((e) => e.id === c.own) : null; }

  /* ---------- opening ---------- */
  open() {
    const G = this.G; this.stage ||= new Stage(G); if (!this.el) { this.el = $('div'); this.el.id = 'shop'; const v = this.view = $('div', 'view'); this.pan = $('div', 'pan'); this.el.append(v, this.pan); document.querySelector('#ui').append(this.el); let id = null, x = 0, y = 0; v.addEventListener('pointerdown', (e) => { id = e.pointerId; x = e.clientX; y = e.clientY; }); addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; this.stage.drag(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (e.pointerId === id) id = null; }); addEventListener('resize', () => { if (this.on) requestAnimationFrame(() => this.fit()); }); }
    this.on = true; G.mode('shop'); G.audio.ui(); this.el.classList.add('on'); this.stage.yaw = this.stage.to[0] - 1.1;
  }
  /** the picture belongs in the part of the screen the panel leaves free */
  fit() { const r = this.pan.getBoundingClientRect(), W = innerWidth, H = innerHeight, side = r.top < H * 0.2; this.stage.frame(...(side ? [(r.left > W - r.right ? -1 : 1) * (1 - Math.max(r.left, W - r.right) / W), 0, Math.max(r.left, W - r.right) / W * 0.94, 0.8] : [0, r.height / H, 0.95, (1 - r.height / H) * 0.84])); this.stage.live = 0.4; }
  close() { if (!this.on) return; this.on = false; this.el.classList.remove('on'); this.stage.gunOff(); const d = this.desk; this.desk = null; d?.closed(); const G = this.G; G.mode('play'); G.fit(); G.store(); this.done?.(); this.done = null; }
  /** c: the car you are sitting in, or an entry from the garage */
  openCar(c) {
    const own = c.model ? this.entry(c) : c; this.car = c.model ? c : null; this.kind = 'car'; this.real = own || mine(c, 0); this.side ||= 'Power'; this.open(); this.reset(); this.cat = this.side === 'Power' ? 'engine' : 'paint'; this.stage.car(this.dummy()); this.turn(); this.draw(true);
  }
  openGuns(w) { const P = this.G.sim.player; this.list = GUNS.filter((k) => P.guns[k] !== undefined); if (!this.list.length) return this.G.pop('Buy a gun first', null, 'bad'); this.kind = 'gun'; this.w = this.list.includes(w) ? w : this.list.includes(P.w) ? P.w : this.list[0]; this.open(); this.cat = 'lvl'; this.reset(); this.turn(); this.draw(true); }
  /** forget whatever was only being tried on */
  reset() { if (this.desk) { this.trial = { ...this.desk.real() }; this.real = this.desk.real(); this.pick = null; return; } if (this.kind === 'car') { const e = this.real; this.trial = { m: e.m, c: e.c, up: { ...e.up }, look: { ...LOOKS0, ...e.look } }; } else { const S = this.G.save; this.real = (S.mods ||= {})[this.w] ||= { own: {} }; this.real.own ||= {}; this.trial = { ...this.real }; } this.pick = null; }
  dummy() { const t = this.trial, M = MODELS[t.m]; return Object.assign((this.show ||= { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0, spin: 0.3, steerVis: 0.42, susp: 0, gy: 0, air: 0, brake: false, siren: false, dead: false, burnt: 0, vis: true, own: 'try' }), { model: M, color: t.c, up: t.up, look: t.look, lights: true }); }
  turn() { const c = this.cat; if (this.desk) return this.stage.look(...this.desk.eye(c)); this.stage.look(...(EYE[c === 'paint' && this.kind === 'gun' ? 'finishG' : c] || EYE.paint)); }
  update(dt) { this.stage.update(dt); if (this.count > 0) { this.count -= dt; } }

  /** somebody else's counter: clothes, new cars. d: { title, cats, part, real, show, eye, opts, try, word, buy, closed, bars?, more? } */
  openDesk(d, cat) { this.desk = d; this.kind = 'desk'; this.car = null; this.open(); this.cat = cat; this.reset(); d.show(this.stage, this.trial); this.turn(); this.draw(true); }
  /* ---------- what can be done ---------- */
  cats() { if (this.desk) return this.desk.cats(); if (this.kind === 'gun') return ['lvl', ...Object.keys(GUN).filter((k) => gunOptions(this.w, k).length)]; return Object.keys(this.side === 'Power' ? TUNE : LOOK); }
  /** every choice for the part you are looking at: { id, n, sub, cost, parts, on, sw } */
  opts() {
    const k = this.cat, r = this.real; if (this.desk) return this.desk.opts(k); if (this.kind === 'car') {
      if (TUNE[k]) { const have = r.up[k] || 0, p = MODELS[r.m].price; return TUNE[k].t.map((n, i) => { let cost = 0; for (let q = have; q <= i; q++) cost += tuneCost(k, q, p); return { id: i + 1, n, sub: TUNE[k].s(i + 1), cost, on: have === i + 1, old: have > i + 1 }; }); }
      if (k === 'paint') return LOOK.paint.o.map((c, i) => ({ id: c, n: '', sw: hex(c), cost: r.own['paint' + i] ? 0 : lookCost(k, i), key: 'paint' + i, on: r.c === c })); return LOOK[k].o.map(([n, , c], i) => ({ id: i, n, sw: c !== undefined ? hex(c) : null, cost: r.own[k + i] ? 0 : lookCost(k, i), key: k + i, on: (r.look[k] || 0) === i }));
    }
    const q = PRICE[this.w]; if (k === 'lvl') { const n = r.lvl || 0, c = powerCost(n); return c ? [{ id: n + 1, n: `Level ${n + 1}`, sub: `+${Math.round((n + 1) * POWER * 100)}% damage in total. Takes ${c.parts} parts, you have ${this.G.save.parts || 0}`, cost: Math.round(c.c * q / 50) * 50, parts: c.parts }] : [{ id: n, n: `Level ${n}`, sub: 'As good as it gets', on: true, cost: 0 }]; }
    return [{ id: '', n: GUN[k].look ? 'Factory' : 'Standard', sub: '', cost: 0, on: !r[k] }, ...gunOptions(this.w, k).map((o) => ({ id: o, n: GUN[k].o[o].n, sub: gunSays(this.w, k, o), sw: GUN[k].look ? hex(GUN[k].o[o].col) : null, cost: r.own[k + o] ? 0 : Math.round(GUN[k].o[o].c * q / 10) * 10, key: k + o, on: r[k] === o }))];
  }
  bars(t) { if (this.desk) return this.desk.bars?.(t) || {}; if (this.kind === 'car') return carBars(MODELS[t.m], t.up); const S = this.G.save, i = S.gear[this.w], m = i ? { ...gearMods(i) } : {}, g = gunMods(this.w, t); for (const k in g) m[k] = (m[k] || 0) + g[k]; return gunBars(WEAPONS[this.w], m); }
  /** put it on to see how it looks. Free */
  tryOn(o) { if (this.desk) { const d = this.desk; this.trial = { ...d.real() }; d.try(this.trial, this.cat, o); this.pick = o; d.show(this.stage, this.trial); this.turn(); this.G.audio.click(); return this.draw(); } this.reset(); this.pick = o; const t = this.trial, k = this.cat; if (this.kind === 'car') { if (TUNE[k]) t.up[k] = o.id; else if (k === 'paint') t.c = o.id; else t.look[k] = o.id; this.stage.car(this.dummy()); } else { t[k] = o.id || undefined; this.stage.gun(this.w, t); } this.turn(); this.G.audio.click(); this.draw(); }
  /** what it costs to get the dents out of the car you came in with */
  get dents() { const c = this.kind === 'car' && this.car; return c && c.hp < c.maxHp * 0.97 ? Math.max(20, Math.round((1 - c.hp / c.maxHp) * c.model.price * 0.03) * 10) : 0; }
  /** the yellow button */
  buy() {
    const G = this.G, S = G.save, o = this.pick, k = this.cat, r = this.real, fix = this.dents; if (this.desk) return this.deskBuy(o, k); if ((!o || o.on) && fix) { if (!G.pay(fix)) return this.shake(`You need ${money(fix - G.funds)} more`); this.car.hp = this.car.maxHp; this.car.fuse = 0; G.audio.cash(true); return this.draw(); } if (!o || o.on || o.old) return; if (o.parts > (S.parts || 0)) { G.audio.click(); return this.shake(`You need ${o.parts - (S.parts || 0)} more parts. Break down old gear in your bag`); } if (this.kind === 'car' && !r.id && this.cars.length >= CARS) return this.shake(`Your garage holds ${CARS} cars. Sell one first`); if (G.funds < o.cost) { G.audio.click(); return this.shake(`You need ${money(o.cost - G.funds)} more`); } if (o.cost) G.pay(o.cost); if (o.parts) S.parts -= o.parts; if (o.key) r.own[o.key] = 1;
    if (this.kind === 'car') { if (TUNE[k]) r.up[k] = o.id; else if (k === 'paint') r.c = o.id; else r.look[k] = o.id; this.keep(); } else { if (o.id === '') delete r[k]; else r[k] = o.id; if (!S.seen.mod) S.seen.mod = 1; } G.audio.cash(true); G.buzz([15, 25, 30]); G.stat?.('mods'); this.reset(); if (this.kind === 'car') this.stage.car(this.dummy()); else this.stage.gun(this.w, this.trial); this.stage.yaw += 0.5; this.flash = true; this.draw(); G.store();
  }
  /** keep a car as it is */
  take(c) { const e = this.keep(c, mine(c, 0)); this.fresh = false; return e; }
  deskBuy(o, k) { const G = this.G, d = this.desk; if (!o || o.on || o.old) return; const c = d.cost?.() ?? o.cost; if (G.funds < c) { G.audio.click(); return this.shake(`You need ${money(c - G.funds)} more`); } if (!d.cost && c) G.pay(c); const no = d.buy(k, o); if (no) return this.shake(no); if (!this.on) return; if (c) G.audio.cash(true); else G.audio.click(); G.buzz([15, 25, 30]); this.reset(); this.stage.yaw += 0.5; this.draw(); G.store(); }
  /** a stolen car becomes yours with the first thing you do to it */
  keep(c = this.car, e = this.real) { const G = this.G; if (!e.id) { e.id = 1 + this.cars.reduce((m, q) => Math.max(m, q.id), 0); this.cars.push(e); G.save.ride = e.id; this.fresh = true; } if (c) { const full = c.hp / c.maxHp; fitOut(c, e); c.maxHp = Math.round(c.model.hp * (c.dr?.hp || 1)); c.hp = Math.max(1, c.maxHp * full); } return e; }
  shake(t) { this.note = t; this.draw(); this.note = null; const b = this.pan.querySelector('.fit'); b?.classList.remove('no'); void b?.offsetWidth; b?.classList.add('no'); }

  /* ---------- the panel ---------- */
  draw(first) {
    const G = this.G, P = this.pan, car = this.kind === 'car', keep = P.querySelector('.cats')?.scrollLeft || 0, was = this.cat === this.was ? P.querySelector('.opts')?.scrollTop || 0 : 0, M = car ? MODELS[this.real.m] : null; const H = $('header'), t = $('div'); t.append($('b', '', this.desk ? this.desk.title() : car ? M.name : WEAPONS[this.w].name), $('small', '', money(G.funds))); H.append(t); if (car) { const N = $('div', 'seg'); for (const s of ['Power', 'Looks']) { const q = $('button', this.side === s ? 'on' : '', s); q.onclick = () => { this.side = s; this.cat = this.cats()[0]; this.reset(); this.stage.car(this.dummy()); this.turn(); G.audio.ui(); this.draw(true); }; N.append(q); } H.append(N); } const fix = this.dents;
    if (!car && !this.desk && this.list.length > 1) { const n = $('button', 'nx', 'Next gun'); n.onclick = () => { this.w = this.list[(this.list.indexOf(this.w) + 1) % this.list.length]; this.cat = this.cats().includes(this.cat) ? this.cat : 'lvl'; this.reset(); G.audio.ui(); this.stage.gun(this.w, this.trial); this.turn(); this.draw(); }; H.append(n); } const x = $('button', 'x', '×'); x.setAttribute('aria-label', 'Close'); x.onclick = () => { G.audio.ui(); this.close(); }; H.append(x);
    const a = this.bars(this.real), b = this.bars(this.trial), B = $('div', this.kind === 'gun' ? 'bars two' : 'bars'); for (const k in a) { const q = $('p'), d = Math.round((b[k] - a[k]) * 100); q.append($('span', '', k)); if (d) q.append($('em', d > 0 ? 'up' : 'dn', (d > 0 ? '+' : '−') + Math.abs(d))); const i = $('i'), lo = Math.min(a[k], b[k]), u = $('u'), v = $('u', d > 0 ? 'up' : 'dn'); u.style.width = `${lo * 100}%`; v.style.width = `${Math.abs(b[k] - a[k]) * 100}%`; i.append(u, v); q.append(i); B.append(q); }
    const C = $('div', 'cats'); for (const k of this.cats()) { const q = $('button', this.cat === k ? 'on' : '', this.desk ? this.desk.part(k) : PARTS[k]); q.onclick = () => { this.cat = k; this.reset(); if (this.desk) this.desk.show(this.stage, this.trial); else if (car) this.stage.car(this.dummy()); else this.stage.gun(this.w, this.trial); this.turn(); G.audio.ui(); this.draw(); }; C.append(q); }
    const L = this.opts(), sw = this.desk ? L[0]?.sw && !L[0].n : this.cat === 'paint' && car, O = $('div', 'opts' + (sw ? ' sw' : L.some((o) => o.sub) ? ' rows' : '')); if (!this.pick) this.pick = L.find((o) => o.on) || null; for (const o of L) { const q = $('button', (this.pick?.id === o.id ? 'sel ' : '') + (o.on ? 'have ' : o.old ? 'old ' : '')); if (o.sw) { const d = $('i'); d.style.background = o.sw; q.append(d); } if (!sw) { const w = $('span'); w.append($('b', '', o.n)); if (o.sub) w.append($('small', '', o.sub)); q.append(w, $('em', '', o.on ? (this.desk ? 'On you' : 'Fitted') : o.old ? (this.desk ? '' : 'Yours') : this.desk && o.own ? 'Yours' : o.cost ? money(o.cost) : 'Free')); } else q.setAttribute('aria-label', o.n || 'Color'); if (!o.old) q.onclick = () => this.tryOn(o); O.append(q); }
    const p = this.pick, g = $('button', 'fit' + (!p || p.on ? (fix ? '' : ' idle') : G.funds < (this.desk?.cost?.() ?? p.cost) || p.parts > (G.save.parts || 0) ? ' poor' : '')); g.append($('b', '', this.note || (!p || p.on ? (fix ? `Fix the dents for ${money(fix)}` : this.fresh ? 'This car is yours now' : G.ui.w('Tap something to try it on')) : this.desk ? this.desk.word(p, this.cat) : p.cost ? `Fit it for ${money(p.cost)}` : 'Fit it'))); this.fresh = false; g.onclick = () => this.buy(); const X = $('div', 'more'); for (const m of this.desk?.more?.() || []) { const q = $('button', m.no ? 'no' : '', m.t); q.append($('small', '', m.s)); if (!m.no) q.onclick = m.run; X.append(q); } P.replaceChildren(H, ...(B.childNodes.length ? [B] : []), C, O, ...(X.childNodes.length ? [X] : []), g); C.scrollLeft = first ? 0 : keep; this.was = this.cat; { O.scrollTop = was; const q = O.querySelector('.sel'), y = q ? q.offsetTop : 0; if (q && (y < O.scrollTop || y + q.offsetHeight > O.scrollTop + O.clientHeight)) O.scrollTop = y - 20; } { const s = C.querySelector('.on'); if (s && (s.offsetLeft < C.scrollLeft || s.offsetLeft + s.offsetWidth > C.scrollLeft + C.clientWidth)) C.scrollLeft = s.offsetLeft - 60; } if (this.flash) { this.flash = false; B.classList.add('hit'); } if (this.kind === 'gun' && !this.stage.g) this.stage.gun(this.w, this.trial); this.fit();
  }

  /* ---------- your cars ---------- */
  worth(e) { return Math.round(MODELS[e.m].price * 0.55 + carWorth(e, MODELS[e.m].price)); }
  repair(e) { return Math.max(100, Math.round(MODELS[e.m].price * 0.35 / 50) * 50); }
  /** the garage at the loft: every car you own, ready to go */
  garage() {
    const G = this.G, s = G.sim; G.mode('pause'); G.ui.sheet('Garage', (b) => {
      const c = s.player.car, L = this.cars; if (c && !c.own && c.role !== 'mission' && !c.keep && !G.jobs.cur) G.ui.row(b, `Keep this ${c.model.name}`, L.length >= CARS ? 'The garage is full' : 'Park it here and it is yours', 'Free', () => { if (L.length >= CARS) return; this.take(c); G.audio.door(); G.store(); }, L.length >= CARS ? 'no' : ''); if (!L.length && !c) G.ui.text(b, 'Drive a car in here to keep it. Then make it faster, louder and uglier.');
      for (const e of L) { const M = MODELS[e.m], here = c && c.own === e.id, tuned = Object.values(e.up).reduce((a, q) => a + q, 0); G.ui.row(b, M.name, e.hurt ? 'Wrecked. Tap to have it rebuilt' : here ? 'You are in it. Tap to work on it' : tuned ? `${tuned} of 18 upgrades. Tap to choose` : 'Tap to choose', e.hurt ? money(this.repair(e)) : here ? 'Tune' : 'Open', () => { if (e.hurt) { if (G.pay(this.repair(e))) { e.hurt = 0; G.audio.cash(true); G.store(); } return; } this.card(e, here ? c : null); }, e.hurt && G.funds < this.repair(e) ? 'no' : here ? 'done' : ''); }
    }, () => { if (G.m === 'pause') G.mode('play'); });
  }
  card(e, c) {
    const G = this.G, M = MODELS[e.m], v = this.worth(e); G.ui.sheet(M.name, (b) => { if (!c) G.ui.row(b, 'Drive it', 'Waiting outside, engine on', 'Go', () => { G.ui.close(); this.bring(e, true); }); G.ui.row(b, 'Work on it', 'Power and looks', 'Open', () => { G.ui.close(); this.openCar(c || e); }); G.ui.row(b, 'Sell it', this.sure === e.id ? 'Tap again. It will not come back' : 'Half of what you put in, and a bit for the car', money(v), () => { if (this.sure !== e.id) { this.sure = e.id; return; } this.sure = 0; this.lose(e); G.earn(v, 'Sold'); G.audio.cash(true); G.store(); G.ui.close(); }, 'no'); }, () => { this.sure = 0; if (G.m === 'pause') G.mode('play'); });
  }
  lose(e) { const S = this.G.save, i = this.cars.indexOf(e); if (i >= 0) this.cars.splice(i, 1); if (S.ride === e.id) S.ride = this.cars[0]?.id || 0; for (const c of this.G.sim.cars) if (c.own === e.id) { c.own = null; if (c === this.G.sim.player.car) continue; } }
  /** put one of your cars on the street next to you */
  bring(e, seat) { const G = this.G, s = G.sim; for (const c of s.cars.slice()) if (c.own === e.id && c !== s.player.car) s.removeCar(c); G.save.ride = e.id; const c = G.dropCar(e); if (seat && c && !s.room) { if (s.player.car) s.leaveCar(true); s.enterCar(c); } return c; }
  /** the one you drove last, if it still runs */
  get ride() { const L = this.cars; return L.find((e) => e.id === this.G.save.ride && !e.hurt) || L.find((e) => !e.hurt) || null; }
}
