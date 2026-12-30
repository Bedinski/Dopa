// Story missions and side gigs. Each job is a generator: it yields once per frame and simply reads top to bottom.
import * as City from './city.js';
import { brief, mercy, ending } from './scenes.js';
import { DIR } from './sim.js';
import { SKILLS, draft, cardValue, elite } from './loot.js';
import { beaten } from './nerve.js';
import { randomLook, LOOKS } from './people.js';
import { clamp, dist, rnd, money } from './util.js';
const { cellC, roadC, spots } = City;
export const WHO = { lou: { id: 'lou', name: 'Lou', c: '#ff8f6b' }, vin: { id: 'vin', name: 'Vin', c: '#ffa53a' }, dice: { id: 'dice', name: 'Dice', c: '#4fd6c4' }, baron: { id: 'baron', name: 'The Baron', c: '#e9e2d4' } };
export const at = (i, j, dx = 0, dz = 20.8) => ({ x: cellC(i) + dx, z: cellC(j) + dz }), lane = (i, j, d, f = 14) => { const [dx, dz] = DIR[d]; return { x: roadC(i) - dx * f - dz * 2.4, z: roadC(j) - dz * f + dx * 2.4, h: Math.atan2(dx, dz) }; };
const S = (id) => ({ x: spots[id][0], z: spots[id][1] });
export const gang = (o) => ({ role: 'gang', outfit: rnd.pick(['hoodie', 'beanie', 'jacket', 'cap']), look: { ...LOOKS.gang, skin: randomLook().skin }, ...o });

class Run {
  constructor(G, def, lvl) { Object.assign(this, { G, sim: G.sim, ui: G.ui, def, lvl, own: [], marks: [], drops: [], time: null, t: 0, guards: [] }); G.ui.also(''); this.gen = def.run(this); }
  car(id, x, z, h, o = {}) { for (const c of this.sim.cars.slice()) if (c !== this.sim.player.car && !c.keep && dist(c.x, c.z, x, z) < 6) this.sim.removeCar(c); const c = this.sim.addCar(id, x, z, h, { role: 'mission', keep: true, ...o }); this.own.push(c); return c; }
  /** a reinforced loaner parked by the contact, for the jobs that start a war */
  loan(id, spot, dx, dz, color) { return this.car(id, spots[spot][0] + dx, spots[spot][1] + dz, Math.PI / 2, { color, hp: 280, maxHp: 280 }); }
  ped(o) { this.sim.freeActor(); const p = this.sim.addPed({ keep: true, ...o }); if (p) this.own.push(p); return p; }
  crew(n, x, z, r, o) { const l = []; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + 0.4, p = this.ped(gang({ x: x + Math.cos(a) * r * rnd.range(0.6, 1), z: z + Math.sin(a) * r * rnd.range(0.6, 1), mark: true, ...(typeof o === 'function' ? o(i) : o) })); if (p) { const h = this.sim.hitStatic(p.x, p.z, 0.6); if (h) { p.x += h.nx * h.pen; p.z += h.nz * h.pen; } l.push(p); } } return l; }
  obj(t) { this.ui.objective(t); }
  target(T, o = {}) { this.mark?.removeFromParent(); this.mark = null; this.T = T; if (T && o.beam !== false) { this.mark = this.G.fx.marker(o.color || 0xd9b872, o.r || 2.6, 4); this.mark.position.set(T.x, City.groundY(T.x, T.z), T.z); } }
  need(fn, why) { const g = { fn, why }; this.guards.push(g); return g; }
  *wait(s) { while ((s -= this.dt) > 0) yield; }
  *until(f) { while (!f()) yield; }
  /** the face-to-face before the work. A retry skips it and keeps what you agreed */
  *brief() { const id = this.def.id, D = (this.G.deals ||= {}); this.who = WHO[this.def.who]; if (D[id] !== undefined && this.G.fails?.[id]) { this.cut = D[id]; return; } yield* this.film(brief(this.G, this, this.G.actorOf(this.def.who))); D[id] = this.cut || 0; }
  /** hold the job while a scene plays */
  *film(p) { let r = null; p.catch((e) => { console.error(e); this.G.ui.cine(false); this.G.scene.close(); this.G.mode('play'); return 'none'; }).then((v) => (r = v || 'done')); while (!r) yield; return r; }
  /** drive or walk to a glowing marker */
  *go(T, { r = 4.6, text, foot, car, slow, clean, color } = {}) {
    this.target(T, { color, r: Math.min(r, 3) }); if (text) this.obj(text);
    for (;;) { const F = this.sim.focus(), P = this.sim.player; if (car && P.car !== car) { this.obj('Get back in the car'); this.T = car; if (this.mark) this.mark.visible = false; } else { if (this.mark) this.mark.visible = true; this.T = T; if (clean && this.sim.stars) this.obj('Lose the cops first'); else { if (text) this.obj(text); if (dist(F.x, F.z, T.x, T.z) < r && !(foot && P.car) && !(slow && P.car && P.car.speed > slow)) break; } } yield; }
    this.target(null);
  }
  *steal(c, text) { this.obj(text); this.target(c, { beam: false }); c.mark = '#d9b872'; while (this.sim.player.car !== c) yield; c.mark = null; this.target(null); }
  *kill(list, text) { const n = list.length; for (;;) { const l = list.filter((p) => !beaten(p)); if (!l.length) break; this.obj(`${text} <em>${n - l.length}/${n}</em>`); const F = this.sim.focus(); this.T = l.reduce((a, b) => (dist(a.x, a.z, F.x, F.z) < dist(b.x, b.z, F.x, F.z) ? a : b)); yield; } this.T = null; }
  /** between waves: three boosts for this fight only, or walk away with the money */
  *deal(w, pot) {
    const G = this.G, S = this.sim; let pick = null; const cards = draft({}, 0.3 + w * 0.06, ['dmg', 'rate', 'crit', 'hp', 'heal', 'speed', 'roll', 'boom']); G.mode('pause'); this.ui.sheet(`Wave ${w} down`, (b) => {
      this.ui.text(b, 'Pick one for this fight, or take the money and go.'); for (const c of cards) this.ui.card(b, c, SKILLS[c.k].f(cardValue(c) * 2), () => { pick = c; G.audio.loot(c.r); this.ui.close(); });
      this.ui.row(b, 'Walk away', 'The money is yours', money(pot), () => { pick = 'out'; this.ui.close(); });
    }, () => { pick ||= 'on'; G.mode('play'); });
    while (!pick) yield; yield; if (pick === 'out') return false; if (pick !== 'on') { G.temp ||= {}; G.temp[pick.k] = (G.temp[pick.k] || 0) + cardValue(pick) * 2; G.fit(); } S.player.hp = Math.min(S.player.maxHp, S.player.hp + S.player.maxHp * 0.35); return true;
  }
  /** something to do with the yellow button at a spot. secs: how long you have to stand there */
  *hold(T, { label, sub = '', secs = 0, r = 1.8 }) { let t = -1; const P = this.sim.player; for (;;) { const near = !P.car && !P.dead && dist(P.x, P.z, T.x, T.z) < r; this.T = T; if (!near) t = -1; else if (t >= 0 && (t += this.dt) >= secs) break; this.use = !near ? (P.car && P.car.speed < 9 && dist(P.x, P.z, T.x, T.z) < r + 5 ? { label: 'Get out', sub: label, run: () => this.sim.leaveCar() } : null) : t >= 0 ? { label, sub: 'Stay where you are', k: t / secs, run() {} } : { label, sub, run: () => { t = 0; P.h = Math.atan2(T.x - P.x, T.z - P.z); this.G.audio.click(); } }; yield; } this.use = this.T = null; }
  *escape() { while (this.sim.stars) { this.obj('Lose the cops'); this.T = null; yield; } }
  clean(ok) { this.target(null); for (const m of this.props || []) m.removeFromParent(); for (const o of this.own) { o.keep = false; o.mark = null; if (o.gone) continue; if (o.model) { o.god = false; if (o === this.sim.player.car) o.role = 'player'; else { o.role = 'left'; o.leftT = this.sim.t; if (o.mode === 'ai') o.mode = 'free'; } } else if (!o.dead && !ok) this.sim.removePed(o); else if (!o.dead) { o.role = 'ped'; o.state = 'flee'; o.t = 30; o.fx = o.x; o.fz = o.z; o.home = [o.x, o.z]; o.lim = [-210, 210, -210, 210]; } } for (const p of this.drops) if (this.sim.pickups.includes(p)) p.keep = false; this.ui.objective(''); this.ui.timer(null); this.ui.foe(null); this.sim.density = 1; }
}
export const nodeRoute = (c, r) => { c.think = (q, dt) => { const T = r(q); if (!T) { q.thr = -1; q.steer = 0; return; } q.sim.driveTo(q, T.x, T.z, dt, T.o); }; };

/* ---------- story ---------- */
export const STORY = [
  { id: 'noodles', who: 'lou', name: 'Hot Noodles', pay: 300, *run(J) {
    yield* J.brief();
    const c = J.car('hatch', spots.lou[0] + 8, spots.lou[1] + 4.6, Math.PI / 2, { color: 0xd4362a }); J.need(() => c.dead, 'You torched the delivery car.'); yield* J.steal(c, 'Get in the <em>red Pico</em>'); J.G.tip('drive', 'Point the stick where you want to go. The car does the rest.');
    J.time = 105; let k = 0; for (const T of [at(3, 4, -14), at(1, 3, 10), at(3, 1, 12)]) { yield* J.go(T, { r: 6, car: c, text: `Drop the box <em>${++k}/3</em>` }); J.time += 9; J.G.earn(40, 'Delivered'); if (k === 1) J.G.call('first'); if (k === 1) J.G.tip('drift', 'Hold DRIFT into a corner. Sliding and near misses refill BOOST.', 6); }
    const left = Math.min(120, Math.round(J.time)) * 2; J.time = null; J.bonus = left; J.note = `${money(left)} tip for speed`; } },
  { id: 'borrowed', who: 'vin', name: 'Borrowed Time', pay: 600, *run(J) {
    yield* J.brief();
    const p = { x: cellC(6) + 12, z: roadC(3) - 4.9 }, c = J.car('sport', p.x, p.z, Math.PI / 2, { color: 0xe8b414, hp: 240, maxHp: 240 }); J.sim.maxStar = 2; J.need(() => c.dead, 'The car is scrap.'); while (J.sim.player.car !== c) { yield* J.steal(c, 'Steal the <em>yellow Vantage GT</em>'); } J.sim.setHeat(16); J.sim.spawnCop(); J.G.call('tail'); J.G.tip('evade', 'Break line of sight to lose them. More stars also means bigger pay.', 6);
    yield* J.go(S('chop'), { r: 8, car: c, slow: 13, clean: true, text: 'Take it to <em>Vin</em>' }); const k = clamp(c.hp / c.maxHp, 0, 1); J.bonus = Math.round(k * 400); J.note = `${money(J.bonus)} for condition (${Math.round(k * 100)}%)`; if (J.sim.player.car === c) J.sim.leaveCar(true); J.sim.removeCar(c); } },
  { id: 'review', who: 'lou', name: 'Bad Review', pay: 500, *run(J) {
    yield* J.brief();
    const L = S('laundry'); J.need(() => dist(J.sim.focus().x, J.sim.focus().z, L.x, L.z) > 130 && J.near, 'You walked away.'); const l = J.crew(4, L.x, L.z, 3.4, { grp: 'rev', w: 'fists', hp: 52 }); yield* J.go(L, { r: 13, text: 'Find the crew at the <em>laundry</em>', color: 0xff5a46 }); J.near = true; l.forEach((p) => (p.alert = true)); J.G.call('fists'); yield* J.kill(l, 'Beat them down');
    J.obj('Pick up the <em>pistol</em>'); const g = J.sim.drop('ammo', l[3].x, l[3].z, 1, 'pistol', { keep: true }); J.drops.push(g); J.T = g; yield* J.until(() => !J.sim.pickups.includes(g)); J.T = null; J.G.tip('gun', J.G.pc?.on ? 'Point the mouse and click to shoot.' : 'Tap somebody to shoot them. Hold FIRE to keep shooting.', 6); J.note = 'You kept a pistol'; } },
  { id: 'coast', who: 'dice', name: 'Coastline Sprint', pay: 1000, *run(J) {
    yield* J.brief(); yield* race(J, 1, 'sport'); } },
  { id: 'bullion', who: 'vin', name: 'Bullion Run', pay: 800, *run(J) {
    yield* J.brief();
    J.loan('pickup', 'vin', 5, 3, 0x4b5148); const s = lane(4, 3, 0, 30), c = J.car('armored', s.x, s.z, s.h, { mode: 'ai', sim: J.sim, mark: true, driver: { role: 'gang' }, lights: true, accK: 1.1, hp: 140, maxHp: 140, target: true }); let i = 0; const loop = [[4, 3], [6, 3], [6, 5], [3, 5], [3, 1], [6, 1]]; nodeRoute(c, (q) => { const [a, b] = loop[i % 6], T = { x: roadC(a), z: roadC(b), o: { speed: q.hitT ? 14 : 10 } }; if (dist(q.x, q.z, T.x, T.z) < 10) i++; return T; });
    J.sim.maxStar = 3; J.obj('Catch the <em>bullion truck</em>'); J.T = c; while (!c.dead) { if (dist(c.x, c.z, J.sim.focus().x, J.sim.focus().z) < 45) { J.obj('Smash it open'); J.ui.foe('Bullion truck', c.hp / c.maxHp); } else J.ui.foe(null); yield; } J.ui.foe(null); J.G.call('truck'); J.sim.setHeat(Math.max(J.sim.heat, 30)); J.sim.player.car && J.sim.fx.cash(c.x, 2, c.z, 26);
    const l = []; for (let q = 0; q < 6; q++) { const p = J.sim.drop('cash', c.x + Math.cos(q) * 5, c.z + Math.sin(q) * 5, 250, null, { keep: true, flat: true }); l.push(p); J.drops.push(p); } for (;;) { const r = l.filter((p) => J.sim.pickups.includes(p)); if (!r.length) break; J.obj(`Grab the cash <em>${6 - r.length}/6</em>`); { const F = J.sim.focus(); J.T = r.reduce((a, b) => (dist(a.x, a.z, F.x, F.z) < dist(b.x, b.z, F.x, F.z) ? a : b)); } yield; } yield* J.escape(); } },
  { id: 'turf', who: 'lou', name: 'Turf', pay: 1600, *run(J) {
    yield* J.brief();
    J.G.gun('pistol', 60); J.sim.player.armor = 100; J.G.tip('duck', 'Containers stop bullets. Shoot, roll, move.', 5); const Y = S('yard'), l = J.crew(8, Y.x, Y.z, 12, (i) => ({ grp: 'yard', w: i % 4 === 3 ? 'smg' : i % 4 === 1 ? 'shotgun' : 'pistol', hp: 48 })); yield* J.go(Y, { r: 30, text: 'Get to the <em>container yard</em>', color: 0xff5a46 }); for (const [x, z] of [[-6, 4], [8, 9]]) J.drops.push(J.sim.drop('health', Y.x + x, Y.z + z, 50)); J.G.call('yard'); yield* J.kill(l, 'Clear the yard'); yield* J.escape(); } },
  { id: 'toohot', who: 'dice', name: 'Too Hot', pay: 2200, *run(J) {
    yield* J.brief();
    J.loan('suv', 'club', 7, 4.6, 0x1f8a83); J.obj('Get in the <em>Bastion</em>'); yield* J.until(() => { const F = J.sim.player; J.T = J.sim.cars.filter((c) => !c.dead && c.role !== 'cop').reduce((a, b) => (!a || dist(b.x, b.z, F.x, F.z) < dist(a.x, a.z, F.x, F.z) ? b : a), null); return F.car; }); J.T = null; J.sim.setHeat(Math.max(J.sim.heat, 52)); J.sim.spawnCop(); J.sim.spawnCop(); J.sim.maxStar = 3; J.hold = true; J.G.call('hold'); let t = 45; while (t > 0) { if (J.sim.stars < 3) { J.sim.setHeat(52); } t -= J.dt; J.sim.evade = 0; J.ui.timer(t); J.obj('Keep them <em>busy</em>'); yield; } J.hold = false; J.ui.timer(null); if (J.sim.stars > 3) { J.sim.stars = 3; J.sim.heat = 52; } J.G.call('vanish'); yield* J.escape(); } },
  { id: 'baron', who: 'vin', name: 'The Baron', pay: 6000, *run(J) {
    yield* J.brief();
    J.G.gun('pistol', 60); J.sim.player.armor = 100; J.loan('muscle', 'vin', 5, 3, 0xd8701e); const s = lane(2, 2, 0, 26); let i = 0; const loop = [[2, 2], [4, 2], [4, 6], [1, 6], [1, 2]], mk = (id, f, o) => J.car(id, s.x - f, s.z, s.h, { mode: 'ai', sim: J.sim, driver: { role: 'gang' }, lights: true, ...o }), b = mk('suv', 0, { color: 0x101114, hp: 340, maxHp: 340, mark: true, target: true, accK: 1.3 });
    nodeRoute(b, (q) => { const [a, c] = loop[i % 5], T = { x: roadC(a), z: roadC(c), o: { speed: q.hitT ? 18 : 12 } }; if (dist(q.x, q.z, T.x, T.z) < 10) i++; return T; }); const esc = [mk('muscle', 9, { color: 0x3c2a48, accK: 1.15 }), mk('muscle', 17, { color: 0x3c2a48, accK: 1.15 })]; for (const e of esc) { e.gt = 1; nodeRoute(e, (q) => { const F = J.sim.focus(), D = dist(q.x, q.z, F.x, F.z), hot = b.hitT || q.hitT; if (hot && D < 24 && (q.gt -= J.dt) < 0) { q.gt = rnd.range(0.7, 1.5); if (J.sim.los(q.x, q.z, F.x, F.z)) J.sim.shoot({ x: q.x, z: q.z, y: q.y, role: 'gang', car: q }, Math.atan2(F.x - q.x, F.z - q.z) + rnd.range(-0.1, 0.1), 'smg', 0.6); } return hot && D < 60 ? { x: F.x, z: F.z, o: { ram: true } } : { x: b.x - Math.sin(b.h) * 9, z: b.z - Math.cos(b.h) * 9, o: { speed: dist(q.x, q.z, b.x, b.z) > 16 ? 24 : 12 } }; }); }
    J.obj('Hunt the <em>convoy</em>'); while (!b.dead && b.hp > 12 && J.sim.player.car !== b) { J.T = b; const n = dist(b.x, b.z, J.sim.focus().x, J.sim.focus().z) < 50; if (n) J.obj("Wreck the <em>Baron's car</em>"); J.ui.foe(n ? "The Baron's Bastion" : null, b.hp / b.maxHp); yield; }
    b.mode = 'free'; b.think = null; if (!b.dead) { b.god = true; b.hb = true; } b.mark = null; const k = Math.cos(b.h), z = Math.sin(b.h), B = J.ped({ role: 'gang', grp: 'bar', outfit: 'boss', look: 'baron', x: b.x + k * 2.4, z: b.z - z * 2.4, w: 'smg', hp: 340 + J.G.save.lvl * 26, alert: true, mark: true, keep: 11, boss: true }); J.crew(2, b.x, b.z, 5, { grp: 'bar', w: 'pistol', hp: 50, alert: true }); J.G.call('baron'); if (B) { const H = B.hp; let beg = 0, more = 0; while (!B.dead) { if (more < 2 && B.hp < H * (more ? 0.35 : 0.7)) { more++; J.crew(3, B.x - Math.sin(B.h) * 9, B.z - Math.cos(B.h) * 9, 3, { grp: 'bar', w: more > 1 ? 'smg' : 'pistol', hp: 45, alert: true }); } if (!beg && B.hp < H * 0.35 && !J.sim.player.dead) { beg = 1; const end = yield* J.film(mercy(J.G, B)); if (end === 'deal') { J.spared = true; J.bonus = 5000; J.note = 'The Baron left town without his suitcase'; J.sim.fx.cash(B.x, 1.4, B.z, 30); B.mark = false; B.boss = false; B.role = 'ped'; B.alert = false; B.state = 'flee'; B.t = 60; B.w = 'fists'; B.actor.gun(null); B.fx = J.sim.player.x; B.fz = J.sim.player.z; break; } if (end === 'kill') { J.G.respect(10); J.G.buzz(80); J.G.audio.gun?.('shotgun', B.x, B.z); B.last = { t: J.sim.t, kind: 'shotgun', part: 'head', dx: Math.sin(J.sim.player.h), dz: Math.cos(J.sim.player.h) }; J.sim.hurtPed(B, 9999, J.sim.player); } } J.T = B; J.obj('Kill <em>the Baron</em>'); J.ui.foe('The Baron', B.hp / H); yield; } } J.ui.foe(null); J.sim.slowmo(0.2, 0.5); J.G.call('baronend'); b.god = false; yield* J.wait(1.6); yield* J.escape(); yield* J.film(ending(J.G, J.spared)); J.win = true; } },
];

/* ---------- side gigs, repeatable and rising ---------- */
function* race(J, lvl, ride) {
  let me0; const S0 = { x: roadC(6) - 2.4, z: roadC(5) + 20, h: Math.PI }, G = J.G, P = J.sim.player; yield* G.cut(() => { const c = P.car && P.car.model.top > 30 && !P.car.dead ? P.car : J.car(ride, 0, 0, 0, { color: 0x1f8a83 }); if (P.car && P.car !== c) J.sim.leaveCar(true); if (P.car !== c) { P.act = 0; J.sim.enterCar(c); } J.own.includes(c) || J.own.push(c); Object.assign(c, { x: S0.x, z: S0.z + 8, h: S0.h, vx: 0, vz: 0, hp: c.maxHp, y: 0 }); J.me = c; J.sim.setHeat(0); me0 = c; }); me0.god = true; J.sim.density = 0.45; const me = J.me; for (const c of J.sim.cars.slice()) if (c !== me && !c.keep && (c.role === 'traffic' || (Math.abs(c.x - S0.x) < 9 && Math.abs(c.z - S0.z) < 40))) J.sim.removeCar(c);
  J.need(() => me.dead, 'You wrecked.'); const loops = [[[6, 1], [4, 1], [4, 3], [2, 3], [2, 5], [6, 5]], [[6, 2], [3, 2], [3, 0], [1, 0], [1, 5], [6, 5]], [[6, 4], [4, 4], [4, 2], [6, 2], [6, 0], [2, 0], [2, 5], [6, 5]]], pts = loops[(lvl - 1) % loops.length].map(([i, j]) => ({ x: roadC(i), z: roadC(j) }));
  const foes = [['sport', 0xc9281f, 2.4, 0], ['muscle', 0xd8701e, -2.4, 9], ['sport', 0x6b2fa0, 2.4, 9]].map(([id, color, dx, dz], n) => { const c = J.car(id, roadC(6) + (dx > 0 ? 2.4 : -2.4), S0.z + dz + 0.01 + (dx < 0 ? 8 : 0), S0.h, { color, mode: 'ai', sim: J.sim, driver: { role: 'racer' }, lights: true, mark: '#c9a6ff', cp: 0, god: true }); nodeRoute(c, (q) => { if (!J.go1) return null; const T = pts[q.cp]; if (!T) return null; if (dist(q.x, q.z, T.x, T.z) < 13) q.cp++; const lead = q.cp - J.cp + (dist(me.x, me.z, (pts[J.cp] || T).x, (pts[J.cp] || T).z) - dist(q.x, q.z, T.x, T.z)) / 120; const e = lead * (lead < 0 ? 0.2 : 0.3); q.accK = clamp(0.82 + Math.min(lvl, 9) * 0.02 - n * 0.05 - e, 0.5, 1.4); q.topK = clamp(0.6 - J.sim.assist * 0.3 + Math.min(lvl, 9) * 0.02 - n * 0.03 - e, 0.45, 1.1); return { x: T.x, z: T.z, o: { noHB: true } }; }); return c; });
  J.cp = 0; J.sim.locked = true; J.sim.nitro = 1; J.obj('Win the race'); for (const n of ['3', '2', '1']) { G.pop(n, null, 'hot'); G.audio.tick(); yield* J.wait(0.75); } G.pop('Go', null, 'hot'); G.audio.tick(true); J.sim.locked = false; J.go1 = true; G.call('race');
  while (J.cp < pts.length) { const T = pts[J.cp]; if (J.T !== T) J.target(T, { r: 6, color: J.cp === pts.length - 1 ? 0x8fd077 : 0xd9b872 }); const place = 1 + foes.filter((f) => f.cp > J.cp || (f.cp === J.cp && dist(f.x, f.z, T.x, T.z) < dist(me.x, me.z, T.x, T.z))).length; J.obj(`Place <em>${place}/4</em> &nbsp; Gate <em>${J.cp + 1}/${pts.length}</em>`); if (dist(me.x, me.z, T.x, T.z) < 12) { J.cp++; G.audio.cash(); if (J.cp === pts.length && place > 1) return J.fail(`You came ${['', '', '2nd', '3rd', 'last'][place]}.`); } if (foes.some((f) => f.cp >= pts.length)) return J.fail('Beaten to the line.'); yield; } J.target(null); J.obj('');
}
const corners = () => at(rnd.int(0, 6), rnd.int(0, 6), rnd.pick([-1, 1]) * 21, rnd.pick([-1, 1]) * 21);
export const GIGS = {
  courier: { name: 'Hot Potato', sub: 'Run packages before the clock dies', spot: () => at(3, 3, -14, 21), c: '#8fd0ff', t: 'P', need: 1, *run(J) { const n = Math.min(7, 2 + J.lvl); let F = J.sim.focus(); J.time = 24; for (let i = 0; i < n; i++) { let T = corners(), k = 0; while ((dist(T.x, T.z, F.x, F.z) < 90 || dist(T.x, T.z, F.x, F.z) > 230 || City.kindAt(T.x, T.z) === undefined) && k++ < 60) T = corners(); J.time += dist(T.x, T.z, F.x, F.z) * 1.35 / Math.min(17, 11.5 + J.lvl * 0.45); yield* J.go(T, { r: 6, text: `Drop the package <em>${i + 1}/${n}</em>` }); J.G.earn(45 + J.lvl * 12, 'Dropped'); F = T; } J.time = null; J.pay = 120 + J.lvl * 60; } },
  boost: { name: 'Shopping List', sub: 'Vin wants a specific car', spot: () => ({ x: spots.chop[0] + 12, z: spots.chop[1] + 9 }), c: '#ffa53a', t: 'B', need: 2, *run(J) { const id = rnd.pick(['muscle', 'sport', 'suv', 'pickup', 'taxi', 'van', J.lvl > 2 ? 'police' : 'sport']), [i, j] = [rnd.int(0, 6), rnd.int(0, 4)], s = lane(i, j + 1, rnd.pick([0, 2]), 30), c = J.car(id, clamp(s.x, -215, 215), s.z + 2.4, s.h, {}); J.need(() => c.dead, 'It burned.'); yield* J.steal(c, `Steal the <em>${c.model.name}</em>`); J.sim.setHeat(Math.max(J.sim.heat, Math.min(46, 12 + J.lvl * 8))); yield* J.go(S('chop'), { r: 6, car: c, slow: 10, clean: true, text: 'Bring it to <em>Vin</em>' }); const k = clamp(c.hp / c.maxHp, 0.1, 1); J.pay = Math.round((c.model.price * 0.35 + 200 + J.lvl * 90) * k); J.note = `Condition ${Math.round(k * 100)}%`; if (J.sim.player.car === c) J.sim.leaveCar(true); J.sim.removeCar(c); } },
  sprint: { name: 'Night Sprint', sub: 'Three rivals, one winner', spot: () => ({ x: spots.dice[0], z: spots.dice[1] }), c: '#4fd6c4', t: 'R', need: 4, *run(J) { yield* race(J, J.lvl, 'sport'); J.pay = 500 + J.lvl * 150; } },
  hit: { name: 'Wet Work', sub: 'Put a crew in the ground, then vanish', spot: () => at(5, 0, 6, 21), c: '#ff6a55', t: 'H', need: 3, *run(J) { const T = rnd.pick([S('yard'), S('hq'), S('cargo'), at(0, 3, 6), at(4, 6, 0, 2), at(2, 0, 0)]), n = Math.min(9, 2 + J.lvl), l = J.crew(n, T.x, T.z, 5 + n * 0.6, (i) => { const o = { grp: 'hit', w: J.lvl > 2 && i % 3 === 2 ? 'smg' : i % 4 === 1 ? 'shotgun' : 'pistol', hp: 38 + J.lvl * 5 }; return i === 0 && J.lvl > 1 ? elite(o, J.G.save.lvl) : o; }); yield* J.go(T, { r: 26, text: 'Find the <em>crew</em>', color: 0xff5a46 }); yield* J.kill(l, 'Leave nobody'); J.sim.setHeat(Math.max(J.sim.heat, 28)); yield* J.escape(); J.pay = 350 + J.lvl * 170; } },
  stand: { name: 'Last Stand', sub: 'Hold the yard as long as you dare', spot: () => at(4, 5, 6, 21), c: '#d27bff', t: 'W', need: 4, endless: true, *run(J) {
    const Y = S('yard'), P = J.sim.player, G = J.G; let pot = 0, w = 0; J.sim.setHeat(0); J.sim.maxStar = 0; yield* J.go(Y, { r: 14, foot: true, text: 'Get to the <em>container yard</em> on foot', color: 0xd27bff }); G.call('stand'); J.need(() => dist(P.x, P.z, Y.x, Y.z) > 75, 'You ran.');
    for (;;) {
      w++; G.pop(`Wave ${w}`, null, 'hot'); G.audio.star(Math.min(5, w)); G.gun(P.guns.smg !== undefined ? 'smg' : 'pistol', 45); const n = Math.min(11, 3 + w), boss = w % 4 === 0, base = Math.atan2(Y.x - P.x, Y.z - P.z), l = [];
      for (let i = 0; i < n; i++) { const a = base + (i / n - 0.5) * 4.4, r = 15 + rnd() * 5; const big = (o) => (w > 2 && !boss && i === 0 ? elite(o, w) : o); l.push(...J.crew(1, P.x + Math.sin(a) * r, P.z + Math.cos(a) * r, 0.1, big({ grp: 'wave', alert: true, w: i % 5 === 4 ? 'fists' : w > 2 && i % 4 === 2 ? 'smg' : i % 4 === 1 ? 'shotgun' : 'pistol', hp: 30 + w * 6 + Math.max(0, w - 5) * 8 }))); if (i % 3 === 2) yield* J.wait(0.8); }
      if (boss) { const b = J.ped(gang({ grp: 'wave', outfit: 'boss', x: P.x + Math.sin(base) * 17, z: P.z + Math.cos(base) * 17, w: 'shotgun', hp: 115 + w * 12, alert: true, mark: true, boss: true })); if (b) l.push(b); }
      yield* J.kill(l, `Wave ${w}`); J.pot = pot += 100 + w * 70; J.lvl = w; G.save.stats.wave = Math.max(G.save.stats.wave || 0, w); yield* J.wait(1.8); if (!(yield* J.deal(w, pot))) break;
    } J.pay = pot; J.note = `${w} wave${w > 1 ? 's' : ''} survived`; } },
};

export class Jobs {
  constructor(G) { this.G = G; }
  get story() { return STORY[this.G.save.story]; }
  start(def, lvl = 1, kind) { if (this.cur) return; this.G.pay0 = this.G.sim.dirty; const J = new Run(this.G, def, lvl); J.kind = kind; J.from = { ...this.G.where() }; J.fail = (why) => { J.failed = why; }; this.cur = J; }
  update(dt) {
    const J = this.cur; if (!J) return; J.dt = dt; J.t += dt; if (J.time != null) { J.time -= dt; this.G.ui.timer(Math.max(0, J.time)); if (J.time <= 0) J.failed = 'Out of time.'; const s = Math.ceil(J.time); if (s < 6 && s !== J.ls) { J.ls = s; this.G.audio.tick(); } }
    for (const g of J.guards) if (g.fn()) J.failed = g.why; if (J.failed) return this.fail(J.failed); const r = J.gen.next(); if (J.failed) return this.fail(J.failed); if (r.done) this.done(J);
  }
  drop() { const J = this.cur; if (J.kind === 'first' && !J.failed) this.G.save.seen.first = 1; this.cur = null; this.G.temp = null; J.clean(false); this.G.sim.locked = false; this.G.sim.maxStar = 5; return J; }
  fail(why) { if (!this.cur) return; const J = this.drop(); this.G.failed(J, why); }
  done(J) { this.cur = null; this.G.temp = null; J.clean(true); this.G.sim.locked = false; this.G.sim.maxStar = 5; this.G.passed(J); }
}
