// Hostages. Grab anybody within reach and hold them in front of you: a shield, a wallet, and something the police will pay for.
// Keep them facing the guns. In a car they ride in the trunk, and with nobody chasing you they can be sold back.
import * as THREE from 'three';
import { clamp, dist, rnd, wrapA, money } from './util.js';
import { speak } from './moment.js';
import { cellC } from './city.js';
import { NEGS, ASKS, WORTH, NABS, bagOf, odds, demand, open } from './deal.js';
import { HOSTAGE as SAY } from './talk.js';
import { randomLook } from './people.js';

const names = { cash: (S) => `$${S.toLocaleString('en-US')}` };
export class Hostage {
  constructor(G) {
    this.G = G; this.p = null; this.siege = null; this.nab = null; G.sim.grip = (dt) => this.step(dt); const g = new THREE.BoxGeometry(0.05, 0.05, 1); g.translate(0, 0, 0.5);
    this.laser = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); this.laser.visible = false; this.laser.renderOrder = 9; G.gfx.scene.add(this.laser);
  }
  get on() { return !!this.p; }
  can(p) { const s = this.G.sim, P = s.player; return !(this.p || !p || p.dead || p.gone || p.fly || p.lame || p.boss || p.elite || p.god || p.plate > 0 || P.car || P.dead || P.fly || s.locked || !['ped', 'cop', 'gang'].includes(p.role)) && dist(p.x, p.z, P.x, P.z) < (p.role === 'ped' ? 3.2 : 2.4); }
  /** cops and gunmen are never your mark, but close enough to touch is close enough to grab */
  near() { if (this.p || this.G.sim.player.car) return null; const s = this.G.sim, P = s.player; let b = null, bd = 2.4; for (const p of s.peds) if (p.role !== 'ped' && this.can(p) && (!p.room || p.room === s.room)) { const d = dist(p.x, p.z, P.x, P.z); if (d < bd) { bd = d; b = p; } } return b; }

  grab(p) {
    if (!this.can(p)) return false; const G = this.G, s = G.sim, P = s.player, L = G.life, cop = p.role === 'cop' || p.kind === 'beat', kind = cop ? 'cop' : p.role === 'gang' ? 'gang' : p.shop || p.kind || p.mood;
    this.p = P.host = p; p.was = p.role; p.role = 'host'; p.cop = cop; p.kept = p.keep; p.keep = true; Object.assign(p, { state: 'held', doing: 'choke', deal: null, mouthy: false, pin: false, alert: false, mark: false, stun: 0, wind: 0, burst: 0, high: null, swing: 0, hurtN: 0, calm: cop ? 24 : p.was === 'gang' ? 15 : 60, worth: WORTH[kind] || 1 }); p.hp = Math.max(p.hp, 60); p.hp0 = Math.max(p.hp0, 60); p.actor.gun(null); s.busting = 0; P.roll = 0; P.prey = null; P.preyT = 0; if (L.mark === p) L.mark = null;
    if (this.nab?.p === p) p.worth = 1.6; G.audio.swish(); G.audio.punch(p.x, p.z); G.buzz([20, 20, 40]); L.me(cop ? 'grabcop' : 'grab'); L.after(0.9, () => this.p === p && G.ui.say(p, this.nab?.p === p ? this.nab.T.say : speak(this.G, SAY[cop ? 'cop' : p.was === 'gang' ? 'gang' : 'civ']), 2.8)); G.save.stats.hostages = (G.save.stats.hostages || 0) + 1; G.daily('grab'); s.crime(cop ? 14 : 5); G.heist?.grabbed(p);
    for (const q of s.peds) if (q !== p && q.role === 'ped' && !q.shop && !q.dead && dist(q.x, q.z, p.x, p.z) < 12) { if (q.kind === 'thug' && q.grp === p.grp) L.turn(q); else if (rnd() < 0.7) L.flee(q); else { q.state = 'idle'; q.t = 6; q.doing = 'film'; } } G.tip('host', 'Turn them towards the guns and nobody shoots. Near a car they go in the trunk.', 6); return true;
  }
  /** what the arc offers with somebody in your arm */
  list(car) { const p = this.p; if (!p) return []; return [car && 'car', !p.robbed && !p.cop && 'rob', p.hurtN < 3 && 'hurt', 'free', 'exec'].filter(Boolean).slice(0, 4); }
  act(k) { if (!this.p) return; if (k === 'rob') this.rob(); else if (k === 'hurt') this.hurt(); else if (k === 'free') this.free(); else if (k === 'exec') this.exec(); }
  rob() { const p = this.p, L = this.G.life; if (p.robbed) return; L.me('rob'); this.G.ui.say(p, speak(this.G, SAY.robbed), 2.2); if (p.shop && this.G.heist.squeeze(p)) return; L.pay(p, 1.5, true); p.doing = 'choke'; }

  /** hands the body back to the street. how: 'free' | 'lost' | 'loose' */
  drop(how) {
    const G = this.G, s = G.sim, p = this.p, P = s.player; if (!p) return null; this.p = null; P.host = null; p.keep = p.kept; p.car = null; p.doing = null; p.role = p.was; p.hp0 = Math.max(p.hp0, p.hp); if (p.gone) return p; p.actor.root.visible = !P.car;
    if (p.dead) return p; if (how === 'loose') { p.stun = 0.4; if (p.was === 'ped') { p.state = p.cop ? 'flee' : 'fight'; p.brave = true; p.t = 10; p.fx = P.x; p.fz = P.z; } else { p.alert = true; p.w = p.w === 'fists' && p.cop ? 'pistol' : p.w; p.cd = 0.8; } return p; }
    // they run, and they do not come back for more
    if (p.shop && s.room) { G.heist.loose(p); return p; } p.role = 'ped'; p.shop = null; p.kind = p.kind === 'beat' ? null : p.kind; p.state = 'flee'; p.t = 14; p.fx = P.x; p.fz = P.z; p.sp = 2; p.home = null; p.lim = null; p.cell = null; const a = P.h; p.x = P.x + Math.sin(a) * 0.9; p.z = P.z + Math.cos(a) * 0.9; return p;
  }
  free() {
    const G = this.G, s = G.sim, S = this.siege, p = this.p; if (!p) return; const paid = S?.deal; this.drop('free'); G.ui.say(p, rnd.pick(p.hurtN ? SAY.freehurt : SAY.free), 2.4); G.audio.swish(); this.nabbed(p, false);
    if (S) { if (paid) { G.xp(45); G.respect(7); G.daily('swap'); G.save.stats.deals = (G.save.stats.deals || 0) + 1; this.tired = s.t + 240; this.calm(S.got.includes('walk') ? 0 : Math.max(0, s.stars - 1), 10); G.pop('Deal done', null, 'hot'); G.audio.win(); if (S.room) G.heist.standDown(); } else { this.calm(Math.max(0, s.stars - 1), 6); G.respect(3); G.pop('One star less', null, 'hot'); } this.end(); } else if (!s.stars) G.respect(1);
  }
  /** the police stand back for a moment and forget some of it */
  calm(stars, secs) { const s = this.G.sim, at = [0, 11, 27, 49, 79, 116][stars]; if (stars < s.stars) { s.stars = stars; if (stars) s.heat = at; else s.setHeat(0); } s.evade = 0; s.truce = s.t + secs; if (!stars) for (const p of s.peds) if (p.role === 'cop') p.t = 0; }
  /** three times is all anybody can take */
  hurt() {
    const G = this.G, s = G.sim, P = s.player, p = this.p, S = this.siege; if (!p || p.dead || p.hurtN > 2) return; const n = ++p.hurtN, a = P.h, dx = Math.sin(a), dz = Math.cos(a), gun = G.mug.armed; p.calm = 60; P.shot = 0.2; G.buzz(30); s.fx.shake = Math.max(s.fx.shake, 0.25);
    if (n === 1) { G.audio.punch(p.x, p.z); G.gore.hit(p.x, p.y + 1.7, p.z, dx, dz, 0.9); p.actor.bld.value = Math.max(p.actor.bld.value, 0.28); } else { if (gun) { if (P.guns[P.w] > 0) P.guns[P.w]--; s.audio?.shot(P.w === 'smg' ? 'smg' : 'pistol', p.x, p.z); s.fx.muzzle(p.x, p.y + 1.1, p.z); } G.audio.gib(p.x, p.z); G.gore.spray(p.x, p.y + 1.1, p.z, 30, dx, dz, 5, 5, 0.3); G.gore.streaks(p.x, p.z, 3, dx, dz, 4); p.actor.bld.value = Math.max(p.actor.bld.value, 0.3 * n); if (n === 2) { G.gore.sever(p, 'armL', dx, dz, 5); p.bleed = 0.3; } else { p.hp = Math.min(p.hp, 50); p.bleed = 2; } p.killer = P; }
    G.audio.scream(p.x, p.z); G.ui.say(p, speak(this.G, SAY['hurt' + n]), 2.6); s.crime(S ? 2 : 5); G.heist?.scared(p, 0.5); if (S) { S.hurt = n; S.pat = Math.max(0, S.pat - 9); if (n === 3) G.ui.tip('They are bleeding out. Close the deal or let them go.', 4); }
  }
  exec() {
    const G = this.G, s = G.sim, P = s.player, p = this.p, S = this.siege; if (!p) return; this.drop('lost'); p.x = P.x + Math.sin(P.h) * 0.75; p.z = P.z + Math.cos(P.h) * 0.75; G.mug.exec(p, G.mug.armed); if (S) this.breach('killed'); this.nabbed(p, true);
  }

  /* ---------- every step: they go where you go ---------- */
  step(dt) {
    const G = this.G, s = G.sim, P = s.player, p = this.p; if (!p) return; if (p.dead || p.gone) { const S = this.siege; this.drop('lost'); this.nabbed(p, true); if (S) this.breach('dead'); else if (!P.car) G.pop('Your shield is dead', null, 'bad'); return; } if (P.dead) { this.drop('free'); this.end(); return; }
    if (P.car) { p.car = P.car; p.x = P.x; p.z = P.z; p.actor.root.visible = false; if (p.bleed) { p.hp -= p.bleed * dt * 0.5; if (p.hp <= 0) { p.car = null; p.dead = p.gone = true; } } return; }
    p.car = null; p.room = s.room || undefined; if (P.fly) return this.loosen(); p.x = P.x + Math.sin(P.h) * 0.46; p.z = P.z + Math.cos(P.h) * 0.46; p.y = P.y; p.h = P.h; p.moving = Math.hypot(P.vx, P.vz); if (p.doing !== 'choke') p.doing = 'choke';
    if ((p.calm -= dt) < 3.5 && !p.warnT) { p.warnT = 1; G.ui.say(p, speak(this.G, SAY.brave), 2.6); G.buzz([15, 30, 15]); } if (p.calm <= 0) { G.ui.say(p, speak(this.G, SAY.broke), 2); s.hurtPed(P, 9, p); this.loosen(); } else if (p.calm > 4) p.warnT = 0;
  }
  loosen() { const S = this.siege, p = this.drop('loose'); this.nabbed(p, true); if (S) this.breach('loose'); }

  /* ---------- the standoff ---------- */
  start(room) {
    const G = this.G, s = G.sim, S = this.siege = { t: (room ? 80 : 85 + s.rank * 4) + (s.tier > 2 ? 20 : 0), neg: rnd.pick(NEGS), pat: 72 + s.rank * 3, got: [], hurt: this.p.hurtN, worth: this.p.worth, liar: this.liar || 0, get tired() { return s.t < (G.hostage.tired || 0); }, rank: s.rank, room: !!room, snT: s.stars > 2 ? 16 : 34 }; if (G.jobs.cur) S.t = 30; s.siege = S; s.shy = true; G.audio.star(2); if (G.jobs.cur) return;
    G.ui.call('cop', S.neg.name, `${S.neg.open[0]}`); this.G.tip('siege', 'They will not shoot while you hold somebody. Tap Negotiate and name your price.', 6);
  }
  end() { this.siege = null; this.G.sim.siege = null; this.laser.visible = false; this.G.ui.timer(null); }
  /** talking is over */
  breach(why) {
    const G = this.G, s = G.sim, S = this.siege, P = s.player; this.end(); s.shy = false; s.truce = 0; if (why === 'time' || why === 'done' || why === 'liar') { const p = this.drop('free'); if (p && !p.dead) p.stun = 1; G.gfx.flash?.(P.x, 3, P.z, 0xffffff, 1600, 0.6); G.audio.boom(P.x, P.z); s.fx.shake = 0.8; s.slowmo(0.5, 0.4); if (why === 'liar') this.liar = Math.min(3, (this.liar || 0) + 1); G.pop(why === 'liar' ? 'You broke the deal' : 'They are coming in', null, 'bad'); } else if (why === 'killed' || why === 'dead') G.pop('Nothing left to trade', null, 'bad');
    if (!s.cheat.nocops) { const n = Math.min(s.maxStar, Math.max(2, s.stars + 1)); s.setHeat([0, 11, 27, 49, 79, 116][n]); s.seen = true; } if (S?.room) G.heist.flood(); G.life.me('breach');
  }
  update(dt) {
    const G = this.G, s = G.sim, P = s.player, p = this.p; s.shy = !!p; if (p && !P.car) this.watch(dt); else { this.laser.visible = false; if (this.siege && !p) this.end(); else if (this.siege && P.car) { this.end(); } } this.ransom(dt);
  }
  watch(dt) {
    const G = this.G, s = G.sim, P = s.player, S = this.siege; if (!S) { if (s.room ? G.heist.H?.raid : s.stars && (s.seen || s.stars > 1) && s.peds.some((q) => q.role === 'cop' && !q.dead && dist(q.x, q.z, P.x, P.z) < 26)) this.start(!!s.room); return; }
    if (!s.stars && !S.room) { this.end(); return; } s.evade = 0; s.busting = 0; if (S.deal) { S.deal.t -= dt; G.ui.timer(S.deal.t); if (S.deal.t <= 0) this.breach('liar'); return; } S.t -= dt * (S.pat <= 0 ? 6 : 1); if (!s.room || S.room) G.ui.timer(S.t); if (S.t <= 0) return this.breach(S.pat <= 0 ? 'done' : 'time');
    if ((S.barkT = (S.barkT ?? 2) - dt) <= 0) { S.barkT = rnd.range(5, 9); const c = s.peds.filter((q) => q.role === 'cop' && !q.dead && dist(q.x, q.z, P.x, P.z) < 18); if (c.length) G.ui.say(rnd.pick(c), speak(this.G, SAY.police), 2.2); } if (!S.room) this.sniper(dt, S);
  }
  /** somewhere up there is a rifle. The red line tells you where: put your friend in the way */
  sniper(dt, S) {
    const G = this.G, s = G.sim, P = s.player; if ((S.snT -= dt) > 0) return; if (!S.sn) { const a = P.h + rnd.range(1.4, 4.9); S.sn = { x: P.x + Math.sin(a) * 24, z: P.z + Math.cos(a) * 24, k: 0 }; G.tip('sniper', 'Sniper! Push the stick towards the red line to hide behind them.', 5); G.audio.tick(true); }
    const q = S.sn, a = Math.atan2(q.x - P.x, q.z - P.z), safe = Math.abs(wrapA(a - P.h)) < 1.15; q.k = clamp(q.k + (safe ? -dt / 1.1 : dt / 2.6), 0, 1); const L = this.laser, y0 = 9; L.visible = true; L.position.set(P.x + Math.sin(a) * 0.4, P.y + 1.35, P.z + Math.cos(a) * 0.4); L.lookAt(q.x, y0, q.z); L.scale.set(1 + q.k * 1.6, 1 + q.k * 1.6, dist(P.x, P.z, q.x, q.z)); L.material.opacity = safe ? 0.28 : 0.45 + q.k * 0.5; q.good = (q.good || 0) + (safe ? dt : 0);
    if (q.k >= 1) { s.audio?.shot('shotgun', q.x, q.z); s.fx.tracer(q.x, y0, q.z, P.x, 1.3, P.z); s.hurtPed(P, 34, { x: q.x, z: q.z, w: 'pistol' }); q.k = 0; S.sn = null; S.snT = 11; L.visible = false; G.buzz([80]); } else if (q.good > 3.5) { S.sn = null; S.snT = rnd.range(9, 15); L.visible = false; G.xp(5); }
  }

  /** the yellow button */
  offer() {
    const G = this.G, s = G.sim, p = this.p, S = this.siege, P = s.player; if (!p) return null; if (this.at && dist(P.x, P.z, this.at.x, this.at.z) < 7 && !s.room) return { label: 'Hand them over', sub: s.stars ? 'Not with cops around' : money(this.at.n), no: s.stars > 0 || (P.car && P.car.speed > 6), run: () => this.sell() };
    if (S && !P.car && !G.jobs.cur) return S.deal ? { label: 'Let them go', sub: 'Keep your side of it', run: () => this.free() } : { label: 'Negotiate', sub: `${S.neg.name}. ${p.hurtN > 2 ? 'Hurry, they are dying' : p.cop ? 'A cop is worth a lot' : 'Name your price'}`, run: () => this.bargain().catch((e) => { console.error(e); G.ui.cine(false); G.scene.close(); G.mode('play'); }) }; return null;
  }
  async bargain(again) {
    const G = this.G, s = G.sim, S = this.siege, p = this.p; if (!S || !p) return; const P = s.player, cop = s.peds.filter((q) => q.role === 'cop' && !q.dead && q.room == s.room).sort((a, b) => dist(a.x, a.z, P.x, P.z) - dist(b.x, b.z, P.x, P.z))[0], D = await G.talkTo({ who: 'cop', name: S.neg.name, npc: cop && !s.room ? cop : null, at: P });
    if (again) await D.say('you', S.neg.hurt, { mood: 'angry' }); else if (!S.met) { S.met = 1; await D.say('you', S.neg.open[0], { mood: S.neg.open[1] }); await D.say('me', rnd.pick(p.cop ? SAY.mecop : SAY.me), { mood: 'cold' }); }
    let out = null; while (!out) {
      const L = Object.keys(ASKS).filter((k) => open(S, k)).map((k) => ({ t: ASKS[k].t(bagOf(S, G.save.lvl)), tag: `${odds(S, k)}%`, k, mood: 'cold' })); if (S.got.length) L.unshift({ t: 'Deal', tag: this.haul(S), out: 'deal', say: speak(this.G, SAY.deal), mood: 'smirk' }); if (p.hurtN < 3) L.push({ t: 'Hurt them', tag: 'Better odds', out: 'hurt', quiet: true, say: speak(this.G, SAY.watch), mood: 'angry' }); L.push({ t: 'Hang up', out: 'end', quiet: true, say: false });
      await D.ask(L.map((o) => ({ ...o, go: async (E) => {
        if (o.out) { out = o.out; return; } const n = bagOf(S, G.save.lvl), yes = demand(S, o.k); if (yes && o.k === 'cash') S.sum = (S.sum || 0) + n; G.audio[yes ? 'cash' : 'lose']?.(); if (S.pat <= 0) { await E.say('you', S.neg.done, { mood: 'cold' }); out = 'done'; return; } await E.say('you', yes ? rnd.pick(S.neg.yes) : S.pat < 25 ? S.neg.cold : rnd.pick(S.neg.no), { mood: yes ? 'tired' : S.pat < 25 ? 'angry' : 'cold' });
      } })));
    }
    await D.end(); if (out === 'hurt') { this.hurt(); G.life.after(1.5, () => this.siege === S && this.p === p && !S.deal && G.m === 'play' && this.bargain(true).catch(console.error)); } else if (out === 'deal') this.deliver(S); else if (out === 'done') S.t = Math.min(S.t, 5);
  }
  haul(S) { return S.got.filter((k, i, a) => a.indexOf(k) === i).map((k) => (k === 'cash' ? names.cash(S.sum || 0) : ASKS[k].got)).join(' + '); }
  /** they pay first. That is the whole point of a hostage */
  deliver(S) {
    const G = this.G, s = G.sim, P = s.player, room = s.room, put = (r) => { for (let i = 0; i < 24; i++) { const a = P.h + rnd.range(-1.2, 1.2) + (i > 12 ? 3 : 0), d = r + rnd.range(-1, 1.5), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; if (!s.hitStatic(x, z, r > 5 ? 2 : 0.6) && !s.cars.some((c) => dist(c.x, c.z, x, z) < 5) && (!room || (x > room.x0 + 0.6 && x < room.x1 - 0.6 && z > room.z0 + 0.6 && z < room.z1 - 0.6))) return [x, z]; } return [P.x + 1.5, P.z + 1.5]; };
    if (S.sum) for (let i = 0; i < Math.min(4, 1 + S.bags); i++) { const [x, z] = put(3); s.drop('cash', x, z, Math.round(S.sum / Math.min(4, 1 + S.bags)), null, { flat: true, life: 90 }); } if (S.got.includes('drugs')) { const b = G.trade.bag, n = 2 + Math.round(S.worth); for (const g of ['moss', rnd.pick(['eye', 'knock']), rnd.pick(['snow', 'jelly'])]) b[g] = (b[g] || 0) + n + rnd.int(0, 2); G.pop('Evidence bag', `${G.trade.held}`, 'hot'); }
    if (S.got.includes('arms')) { G.gun(P.guns.smg === undefined ? 'smg' : P.guns.shotgun === undefined ? 'shotgun' : 'smg', 90); P.armor = 100; G.pop('Guns and a vest', null, 'hot'); } if (S.got.includes('car')) { if (room) this.wheels = true; else this.cruiser(...put(8)); }
    S.deal = { t: 20 }; G.audio.cash(true); G.ui.tip('Take it, then let them go.', 4);
  }
  cruiser(x, z) { const s = this.G.sim, c = s.addCar('police', x, z, Math.abs(((x + 210) % 60) - 30) > 21 ? 0 : Math.PI / 2, { role: 'left', lights: true }); c.crew = 0; c.mark = '#f5bd2b'; c.leftT = s.t; this.G.pop('Squad car delivered', null, 'hot'); return c; }

  /* ---------- selling somebody back ---------- */
  ransom(dt) {
    const G = this.G, s = G.sim, P = s.player, p = this.p, N = this.nab; if (N && !N.p && !N.done && !s.room && dist(N.x, N.z, s.focus().x, s.focus().z) < 60) this.post(N); if (!p) { if (this.at) { this.at = null; if (G.way?.drop) G.way = null; } return; }
    if (this.at || !P.car || s.stars || G.jobs.cur || s.room) { if (this.at && !G.way && !G.jobs.cur) G.way = { ...this.at, drop: true }; return; } if ((p.rideT = (p.rideT || 0) + dt) < 2.5) return; const F = s.focus(); let b = null; for (let i = 0; i < 40; i++) { const x = cellC(rnd.int(0, 6)) + rnd.pick([-20.8, 20.8]), z = cellC(rnd.int(0, 6)) + rnd.range(-12, 12), d = dist(x, z, F.x, F.z); if (d > 90 && d < 230 && !s.hitStatic(x, z, 1.2)) { b = { x, z }; break; } } if (!b) return;
    const mine = N && N.p === p, n = Math.round((mine ? N.pay : (240 + G.save.lvl * 34) * p.worth) * (p.hurtN ? 1 - p.hurtN * 0.15 : 1) / 10) * 10; this.at = { ...b, n }; G.way = { ...this.at, drop: true }; G.plan(); G.ui.call('dice', 'Dice', mine ? `That's the one. ${money(n)} when you hand them over alive.` : `Somebody will pay to get that one back. ${money(n)}, at the marker. Lose any cops first.`);
  }
  sell() {
    const G = this.G, s = G.sim, P = s.player, p = this.p, A = this.at; if (!p || !A) return; if (P.car) s.leaveCar(true); const mine = this.nab?.p === p; this.at = null; if (G.way?.drop) G.way = null; this.drop('free'); if (mine) { this.nab.done = true; this.nab = null; this.nabT = s.t + 150; } p.stun = 0.2; s.drop('cash', P.x + 1.6, P.z + 1.2, A.n, null, { flat: true, life: 90 }); G.audio.cash(true); G.pop('Ransom paid', null, 'hot'); G.xp(30); G.respect(mine ? 10 : 5); G.daily('ransom'); G.save.stats.ransoms = (G.save.stats.ransoms || 0) + 1; if (!mine && G.save.story > 2 && rnd() < 0.3) this.trap(); G.store();
  }
  /** sometimes the family sends cousins */
  trap() { const G = this.G, s = G.sim, P = s.player, lv = G.save.lvl; G.ui.call('dice', 'Dice', "Those aren't the people who called me. Get down!"); for (let i = 0; i < 3; i++) for (const o of [0, 0.7, -0.7, 1.4]) { const a = i * 2.1 + o, x = P.x + Math.sin(a) * 13, z = P.z + Math.cos(a) * 13; if (s.hitStatic(x, z, 0.5)) continue; s.freeActor(); const p = s.addPed({ role: 'gang', outfit: 'jacket', x, z, w: i === 1 ? 'shotgun' : 'pistol', hp: 34 + lv * 3, grp: 'cousins', alert: true, mark: true }); if (p) p.cd = 1.6 + i * 0.4; break; } }
  /** a contract from the phone */
  take(T) { const G = this.G, F = G.sim.focus(); let b = null; for (let i = 0; i < 60 && !b; i++) { const x = cellC(rnd.int(0, 6)) + rnd.range(-12, 12), z = cellC(rnd.int(0, 5)) + 20.6, d = dist(x, z, F.x, F.z); if (d > 70 && d < 220 && !G.sim.hitStatic(x, z, 1)) b = { x, z }; } if (!b) return; this.nab = { T, ...b, pay: Math.round(T.pay * (1 + G.save.lvl * 0.06) / 10) * 10, p: null }; G.way = { ...b, nab: true }; G.plan(); G.ui.call('dice', 'Dice', `${T.n}. I need them alive. Grab them, put them in a trunk and drive.`); }
  post(N) {
    const s = this.G.sim, lv = this.G.save.lvl; s.freeActor(); N.p = s.addPed({ x: N.x, z: N.z, role: 'ped', outfit: N.T.o, look: randomLook(), mood: 'nervous', state: 'idle', t: 1e6, home: [N.x, N.z], lim: [N.x - 5, N.x + 5, N.z - 3, N.z + 3], keep: true, mark: true, doing: 'phone', hp: 90 }); if (!N.p) return;
    for (let i = 0, n = this.G.save.story > 2 ? 2 : 1; i < n; i++) { const p = s.addPed({ x: N.x + (i ? -1.7 : 1.7), z: N.z + 0.4, role: 'gang', outfit: 'suit', w: 'pistol', hp: 36 + lv * 3, grp: 'nab', cool: true, keep: true }); if (p) p.h = 0; }
  }
  /** somebody we were paid for is dead or gone */
  nabbed(p, dead) { const N = this.nab; if (!N || N.p !== p) return; if (dead && p.dead) { this.G.ui.call('dice', 'Dice', "They're dead? Then nobody pays. We'll find another one."); this.fail(); } else if (p.role === 'ped') { p.keep = true; p.t = 5; p.state = 'flee'; } }
  fail() { const N = this.nab, s = this.G.sim; if (!N) return; this.nab = null; this.nabT = s.t + 120; if (N.p) { N.p.keep = false; N.p.mark = false; } for (const p of s.peds) if (p.grp === 'nab') p.keep = false; if (this.G.way?.nab || this.G.way?.drop) this.G.way = null; }
  /** phone, Jobs tab */
  tab(b) {
    const G = this.G, ui = G.ui, s = G.sim; if (G.save.story < 1) return; const N = this.nab; if (N) { if (N.p?.dead) this.fail(); else { ui.row(b, `Kidnap: ${N.T.n}`, this.p ? 'Take them to the marker' : 'Grab them and put them in a trunk', money(N.pay), () => { const T = this.at || N; G.way = { x: T.x, z: T.z, nab: true }; G.plan(); ui.close(); }, 'hot'); ui.row(b, 'Call it off', '', '', () => { this.fail(); }); } return; }
    const w = Math.ceil((this.nabT || 0) - s.t), T = NABS[(G.save.stats.ransoms || 0) % NABS.length]; ui.row(b, `Kidnap ${T.n[0].toLowerCase() + T.n.slice(1)}`.replace('dJ', 'DJ'), w > 0 ? `Ready in ${w} seconds` : T.sub, money(Math.round(T.pay * (1 + G.save.lvl * 0.06) / 10) * 10), () => { if (w > 0 || G.jobs.cur || s.room) return G.audio.click(); this.take(T); ui.close(); }, w > 0 || G.jobs.cur ? 'no' : '');
  }
  /** a clean slate: death, arrest, a new game */
  reset() { const p = this.p; if (p) { this.p = null; this.G.sim.player.host = null; p.keep = false; p.role = p.dead ? p.was : 'ped'; p.state = 'flee'; p.t = 6; p.doing = null; p.car = null; } this.end(); this.G.sim.shy = false; this.G.sim.truce = 0; this.at = null; if (this.nab) this.fail(); this.nabT = 0; this.wheels = false; }
}
