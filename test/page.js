// Runs inside the game. Everything a test needs to set a scene, play it at any speed and look at what happened.
import { rnd, UP } from '../src/util.js';
import { voice, hush } from '../src/moment.js';
import { today } from '../src/hustle.js';
import { randomLook, LOOKS } from '../src/people.js';
import { KEYS } from '../src/pc.js';

const G = window.G, s = G.sim, P = s.player, wait = (ms) => new Promise((r) => setTimeout(r, ms)), $$ = (q) => [...document.querySelectorAll(q)];
const seen = () => new Proxy({}, { get: (_, k) => (k === 'toJSON' ? undefined : 1), set: () => true });
const paint = G.gfx.render.bind(G.gfx), pools = { ped: s.pedMax, car: s.trafficMax };

const T = window.T = {
  G, s, P, wait,
  /** play for a while without drawing. each(i) runs before every step */
  async run(secs, dt = 1 / 30, each) { G.gfx.render = () => {}; for (let i = 0, n = Math.round(secs / dt); i < n; i++) { if (each?.(i) === false) break; G.frame(dt); if (i % 24 === 23) await wait(0); } G.gfx.render = paint; },
  /** play until something is true. Returns the seconds it took, or null */
  async until(fn, most = 20, dt = 1 / 30, each) { let t = 0; while (t < most) { if (fn()) return +t.toFixed(2); await T.run(dt * 3, dt, each); t += dt * 3; } return fn() ? most : null; },
  draw() { G.gfx.render = paint; G.frame(0.016); },
  /** wait in real time for scenes, fades and menus, which run on timers */
  async real(fn, most = 9000) { const t0 = performance.now(); while (performance.now() - t0 < most) { if (fn()) return true; G.gfx.render = () => {}; G.frame(1 / 30); G.gfx.render = paint; await wait(16); } return !!fn(); },
  /** a clean street. o: { save, x, z, h, crowd, traffic, guns, w, seed, god, nocops, ctl } */
  async fresh(o = {}) {
    if (G.busy && G.m === 'cut') await T.real(() => !G.busy, 1500); // somebody is still walking out of a door
    if (G.drugs.black.on) { G.drugs.black.hurry(); await T.real(() => !G.drugs.black.on); }
    if (G.m === 'dead') await T.real(() => G.m !== 'dead'); // somebody died in the last test: let the hospital finish first
    G.ui.close(); G.ui.news = null; G.ui.unbig(); if (G.film) { G.ui.cine(false); G.scene.close(); G.zoom = null; } G.busy = false; if (G.jobs.cur) G.jobs.drop?.(); if (G.shop.on) G.shop.close(); if (G.lab.on) G.lab.close(); G.boost.reset(); G.boost.men = {}; G.street.reset(); G.estate.reset(); G.motors.reset(); G.biz.reset(); G.reign.reset(); G.infamy.reset(); G.infamy.fresh = false; G.runin.reset(); G.love.reset(); G.love.quiet = !o.meet; if (!o.meet) G.love.wait = G.love.textT = 1e9; if (!o.crowd || !o.meet) G.runin.wait = 1e9; G.calmer(); Object.assign(G.infamy, o.crowd && o.fame ? {} : { tT: 1e9, hT: 1e9, sT: 1e9, chat: 1e9 }); if (G.threads.R) G.threads.leave(); G.street.next = o.crowd ? 5 : 1e9; G.street.orderT = 1e9; G.mode('play'); if (s.room) G.goOut(); if (P.car) s.leaveCar(true); s.locked = false; G.hostage?.reset?.(); G.heist?.reset?.(); G.tables.close(); G.score.plan = G.score.result = null; G.score.won = false; G.heist = G.shops; G.drugs?.reset?.(); G.input.clear(); G.input.lb = G.input.out = null; G.input.duo = -1e9;
    for (const k in localStorage) if (k.startsWith('dopa')) localStorage.removeItem(k); G.load(); const S = G.save; S.day = { d: today(), L: [] }; Object.assign(S, structuredClone(o.save || {})); if (!o.seen) S.seen = seen(); S.set.ctl = o.ctl || 'simple'; S.set.gore = true; G.gore.k = 1; G.input.wide = o.ctl !== 'full';
    s.cheat = { god: !!o.god, nocops: !!o.nocops }; s.dismiss(); s.setHeat(0); s.busting = 0; s.rage = s.rageT = 0; s.slowT = 0; s.chain = 0; s.bodies = 0; s.favour = 0; s.assist = 0; if (s.heli) { s.heli.g.visible = false; s.heli.g.userData.spot.visible = s.heli.g.userData.cone.visible = false; s.heli = null; }
    G.unship?.(); G.shipT = 1e9; G.news = {}; G._m = null; G.freeT = G.life.mugT = P.killT = undefined; G.life.ear = null; G.life.earT = 0; s.shotT = -99; G.gfx.rain = G.gfx.rainTarget = 0; G.gfx.rainTimer = 1e6; G.turf.reset(); G.turf.raid = null; G.turf.raidT = 1e9; G.toss.clear(); G.kit.at = null; P.rites = false; P.chat = P.riseT = P.stolenT = s.holdT = G.soleT = 0; G.dog.reset(); G.dog.wait = 1e9; G.trade.rush = null; G.way = null; G.hunt = G.errand = G.picked = G.foe = null; G.retry = null; G.fails = {}; G.calls = {}; G.called = {}; G.life.todo.length = 0; G.life.mark = null; G.life.lastRob = undefined; G.life.spree = 0; G.hintT = 1e9; s.bombs.length = 0; G.gore.todo.length = 0;
    for (const p of s.peds.slice()) if (p.who !== 'vin') s.removePed(p); for (const c of s.cars.slice()) s.removeCar(c); for (const p of s.pickups.slice()) if (!p.keep) { p.m.removeFromParent(); s.pickups.splice(s.pickups.indexOf(p), 1); } s.dirty = 0;
    Object.assign(P, { x: o.x ?? 62, z: o.z ?? 30, h: o.h ?? 0, vx: 0, vz: 0, dead: false, fly: false, fall: null, upT: 0, cd: 0, roll: 0, act: 0, stun: 0, armor: 0, w: 'fists', prey: null, preyT: 0, sore: 0, hunt: null, lock: null, cov: null, aimT: 0, shot: 0, swing: 0, god: false }); P.actor.reset(); P.y = 0.16; G.apply(); for (const k in o.guns || {}) G.gun(k, o.guns[k]); P.w = o.w || 'fists'; P.hp = P.maxHp;
    rnd.reseed(o.seed ?? 1); voice.reseed(o.seed ?? 1); hush(); document.querySelector('#call').className = ''; s.pedMax = o.crowd ? pools.ped : 0; s.trafficMax = o.traffic ? pools.car : 0; if (o.crowd || o.traffic) s.warm(); G.snap(); G.gfx.hour = o.hour ?? 14; await T.run(0.1); return T;
  },
  /** put somebody d metres from you, at an angle on the compass */
  man(o = {}) { s.freeActor(); const { d = 4, a = 0, ...q } = o; return s.addPed({ x: P.x + Math.sin(a) * d, z: P.z + Math.cos(a) * d, look: randomLook(), outfit: 'tee', state: 'idle', t: 1e6, home: [P.x, P.z], lim: [-999, 999, -999, 999], ...q }); },
  civ(o = {}) { return T.man({ role: 'ped', mood: 'friendly', d: 1.6, ...o }); },
  foe(o = {}) { return T.man({ role: 'gang', outfit: 'hoodie', look: { ...LOOKS.gang }, alert: true, mark: true, grp: 'test', w: 'pistol', hp: 45, ...o }); },
  cop(o = {}) { return T.man({ role: 'cop', outfit: 'cop', look: 'cop', w: 'pistol', hp: 55, ...o }); },
  /** pick somebody to shoot or punch, as a tap on them does */
  aim(p) { G.hunt = p; G.huntT = s.t; return p; },
  /** a real tap on them, through the screen */
  tap(p) { const c = G.gfx.camera, v = c.position.clone().set(p.x, (p.y || 0) + 0.95, p.z); c.updateMatrixWorld(); v.project(c); if (Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) return false; G.input.tap = { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; return true; },
  /** land one hit on somebody, the way a weapon would */
  hit(p, kind, d, o = {}) { const a = Math.atan2(p.x - P.x, p.z - P.z); p.last = { t: s.t, kind, dx: Math.sin(a), dz: Math.cos(a), ...o }; s.gore.hit(p.x, 1.3, p.z, Math.sin(a), Math.cos(a)); s.hurtPed(p, d, P); },
  cut: (p) => Object.keys(p.actor.cut),
  /** how high somebody carries their chest: standing is about 1.2, lying under 0.5 */
  high(p) { p.actor.root.updateMatrixWorld(true); return p.actor.bones.Chest.matrixWorld.elements[13] - (p.y || 0); },
  /** labels of the round buttons on screen */
  buttons: () => $$('#btns button,#btns .do span,#btns .side p span').map((b) => b.textContent.trim()).filter(Boolean),
  /** press one by its label, like a thumb would. False when it is not there */
  press(label) { const k = G.pc.on && $$('#btns p').find((q) => q.querySelector('span').textContent.startsWith(label))?.querySelector('kbd').textContent; if (k) { for (const q in KEYS) if (G.pc.name(q) === k) G.pc.hit.add(G.pc.bind(q)); if (/^Right/.test(k)) G.pc.turn = 1; if (k === 'Click') G.pc.shot = true; return true; } const b = $$('#btns button').find((q) => q.textContent.trim().startsWith(label)); if (!b) return false; G.input.tapped[b.dataset.act] = true; return true; },
  /** the yellow button */
  offer: () => { const e = document.querySelector('#use'); return e.classList.contains('on') ? e.textContent : null; },
  use() { if (!T.offer()) return false; G.input.tapped.use = true; return true; },
  /** the stick, as a compass heading */
  stick(a, k = 1) { if (a === null) { G.input.sx = G.input.sy = 0; return; } const x = Math.sin(a), z = Math.cos(a); G.input.sx = (x - z) * 0.7071 * k; G.input.sy = (x + z) * 0.7071 * UP * k; },
  to: (o) => Math.atan2(o.x - P.x, o.z - P.z), dist: (o) => Math.hypot(o.x - P.x, o.z - P.z),
  /** answers on screen during a scene */
  answers: () => $$('#cine .asks button').map((b) => b.textContent), rows: () => $$('#sheet .row').map((b) => b.textContent),
  pick(re) { const i = (G.ui.opts || []).findIndex((o) => re.test(o.t) && !o.no); if (i < 0 || !G.ui.choose) return false; G.ui.choose(i); return true; },
  /** every app on the phone that has a page */
  apps: () => Object.keys(G.phoneApp.apps).filter((k) => G.phoneApp.apps[k].build && !G.phoneApp.apps[k].off?.()),
  row(re) { const r = $$('#sheet .row').find((b) => re.test(b.textContent)); r?.click(); return !!r; },
  cash: () => s.pickups.filter((p) => p.kind === 'cash').reduce((a, p) => a + p.n, 0),
};
