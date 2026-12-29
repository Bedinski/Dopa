// What influence feels like: people who know your name, a choice at every step up, and at the top a statue.
import * as THREE from 'three';
import * as City from './city.js';
import { Actor } from './people.js';
import { CREED, RANKS } from './respect.js';
import { dist, money, rnd } from './util.js';

const PLACE = [City.cellC(0), City.cellC(3) + 4], GOLD = 0xffc23c, CARS = 8;
export const HELLO = {
  fear: ["That's him. Don't look. I said DON'T look.", "I didn't see you here. I'll swear to it.", 'Take the wallet. The card works till Friday.', "Is he coming over here? Oh God, he's coming over.", 'My cousin owed him money. It was a nice funeral.', 'Kids, inside. Now. Leave the bikes.'],
  love: ['My mom has your picture up, next to the Pope.', 'Boss! You paid for my knee! Look, it bends!', 'You need a driver, you call me. Any hour.', "Nobody's robbed my shop since you took over.", "You're not eating, boss. Come by the diner.", 'If the cops ask, you were at my place all night.'],
  jefe: ['Jefe.', 'Get out of the way! That is El Jefe!', "Sorry about the parking, Jefe. I'll move it.", 'El Jefe shook my hand once. I still tell people.', "My son wants to be you. We're getting him help."],
}, PAID = ['Never saw you, Jefe.', "Wrong car. It was a silver one. That's my report.", 'Dispatch? False alarm. Kids.', 'That covers my kid through college. Drive safe.'], ODE = ['They got the nose wrong.', "It's bigger than the mayor's. I had it measured.", "Somebody left flowers. Somebody left a threat.", 'I paid for that chin. Worth every cent.', "Not one pigeon. They know better."];
const CALLS = [[5, 'lou', 'Lou', "You came in here in a stolen jacket and asked for credit. Now they call you Jefe. Your coffee's free. It always was, you never paid."], [14, 'vin', 'Vin', "There's a gold car in the garage with your name on it. Somebody sent it over. I checked it for bombs. Twice."], [23, 'dice', 'Dice', "The Baron's old crew want to know who they answer to. I told them you. Nobody argued."], [33, null, 'Mayor Gale', "The city put up a statue of you in Sunset Park. In return I'd like nobody to look at my campaign money. Deal? Deal."]];
const $ = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

export class Reign {
  constructor(G) { this.G = G; this.t = 12; this.q = []; this.show = 0; }
  get tier() { return this.G.sim.tier; }
  /** steps up you have not said how you made */
  get open() { const S = this.G.save, L = []; for (let t = 1; t <= this.tier; t++) if (!S.creed?.[t]) L.push(t); return L; }
  get mood() { const C = Object.values(this.G.save.creed || {}), f = C.filter((c) => c === 'fear').length; return f * 2 > C.length ? 'fear' : f * 2 < C.length ? 'love' : rnd() < 0.5 ? 'fear' : 'love'; }
  pick(t, how) { const G = this.G; if (t > this.tier || !CREED[t]?.[how]) return; (G.save.creed ||= {})[t] = how; G.fit(); G.audio.win(); G.buzz([20, 30, 40]); G.badge(); G.store(); }

  /* ---------- on the phone ---------- */
  app(b) {
    const G = this.G, S = G.save, t = this.tier, now = RANKS[t], nx = RANKS[t + 1], open = this.open[0], top = $('div', 'crown'), bar = $('i'), fill = $('u'); fill.style.width = `${nx ? Math.min(100, Math.round((S.rep - now.at) / (nx.at - now.at) * 100)) : 100}%`; bar.append(fill); top.append($('b', '', now.name), bar, $('p', '', nx ? `${Math.floor(S.rep).toLocaleString('en-US')} of ${nx.at.toLocaleString('en-US')} respect to ${nx.name}${S.rep >= nx.at ? `. ${nx.why}` : ''}` : 'Nobody is above you.')); b.append(top);
    if (open) { const C = CREED[open]; G.ui.text(b, `How did you make ${RANKS[open].name}?`); const T = $('div', 'creed'); for (const how of ['fear', 'love']) { const q = $('button', how); q.append($('em', '', how === 'fear' ? 'They fear you' : 'They love you'), $('b', '', C[how][0]), $('small', '', C[how][1])); q.onclick = () => { this.pick(open, how); G.ui.refresh(); }; T.append(q); } b.append(T); }
    const ahead = RANKS.map((_, i) => i).filter((i) => i > t), done = RANKS.map((_, i) => i).filter((i) => i && i <= t).reverse(); for (const i of [...ahead, ...done]) { if (i === t) G.ui.text(b, 'What you have'); const R = RANKS[i], on = i <= t, d = $('div', `tier${on ? ' on' : ''}${i === t + 1 ? ' next' : ''}`), c = S.creed?.[i]; const h = $('p'); h.append($('b', '', R.name), $('i', '', on ? '✓' : `${R.at.toLocaleString('en-US')}`)); d.append(h); if (on || i <= t + 2) for (const [k, v] of R.perks) { const l = $('span'); l.append($('u', '', k), document.createTextNode(v)); d.append(l); } if (on && c) { const l = $('span', c); l.append($('u', '', c === 'fear' ? 'Feared' : 'Loved'), document.createTextNode(CREED[i][c][1])); d.append(l); } b.append(d); }
    G.ui.text(b, 'Jobs, corners, heists, homes and businesses earn respect. Nothing you do can lose it.');
  }

  /* ---------- the way up ---------- */
  /** called once, the moment a tier is reached */
  up(t) { const G = this.G; this.fresh = true; G.fit(); G.badge(true); if (t === 9) this.crown(); }
  crown() {
    const G = this.G, S = G.save; (S.wear ||= { own: { hero: 1 }, fit: 'hero', c: {} }).own.boss = 1; if (!S.motors?.had?.dorado && G.shop.cars.length < CARS) { const e = G.motors.entry('dorado'); e.id = 1 + G.shop.cars.reduce((m, q) => Math.max(m, q.id), 0); G.shop.cars.push(e); ((S.motors ||= {}).had ||= {}).dorado = 1; }
    this.q = CALLS.map(([a, ...c]) => [G.sim.t + a, ...c]); this.show = 7; this.statue(); G.store();
  }
  /** three meters of you, in the park */
  statue() {
    const G = this.G; if (this.stone || !G.people?.clips) return; const s = G.sim; let [x, z] = PLACE; for (let i = 0; i < 80 && s.hitStatic(x, z, 1.9); i++) { x = PLACE[0] + Math.sin(i * 2.4) * i * 0.2; z = PLACE[1] + Math.cos(i * 2.4) * i * 0.2; }
    const y = City.groundY(x, z), g = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.8 }), gold = new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.85, roughness: 0.32, emissive: 0x4a2c04, emissiveIntensity: 0.6 }); const add = (geo, m, h) => { const q = new THREE.Mesh(geo, m); q.position.y = h; q.castShadow = q.receiveShadow = true; g.add(q); }; add(new THREE.CylinderGeometry(1.75, 1.9, 0.35, 8), stone, 0.17); add(new THREE.CylinderGeometry(1.05, 1.25, 1.3, 8), stone, 0.98); add(new THREE.CylinderGeometry(1.2, 1.1, 0.16, 8), gold, 1.7);
    const A = new Actor(G.people, 'boss', 'hero', 2.5); A.play('wave'); A.mixer.update(0.62); A.root.position.y = 1.78; A.root.traverse((o) => { if (o.isMesh) { o.material = gold; o.castShadow = true; o.frustumCulled = false; } }); g.add(A.root); const F = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), 26), M = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.95 + (i % 5) * 0.09; F.setMatrixAt(i, M.makeTranslation(Math.sin(a) * r, 0.1 + (i % 3) * 0.05, Math.cos(a) * r)); F.setColorAt(i, c.setHex([0xff4f6d, 0xf2c23c, 0xffffff, 0xd070ff][i % 4])); } g.add(F);
    g.position.set(x, y, z); g.rotation.y = 0.5; G.gfx.scene.add(g); G.outdoors.push(g); s.stat.box({ x0: x - 1.6, x1: x + 1.6, z0: z - 1.6, z1: z + 1.6, h: 3 }, x - 4, z - 4, x + 4, z + 4); this.stone = { g, x, z, a: A };
  }

  /* ---------- on the street ---------- */
  /** the yellow button */
  offer() {
    const G = this.G, s = G.sim, P = s.player; if (this.tier < 9 || P.dead || s.room) return null; if (s.stars > 0 && !G.jobs.cur?.hold && !G.hostage.on) { const c = 200 * s.stars, p = s.peds.find((q) => q.role === 'cop' && !q.dead && !q.room && dist(q.x, q.z, P.x, P.z) < 8); if (p) return { label: `Silver or lead ${money(c)}`, sub: 'He takes the silver. They all do', no: G.funds < c, run: () => this.silver(p, c) }; }
    const T = this.stone; return T && !P.car && !s.stars && dist(P.x, P.z, T.x, T.z) < 3.6 ? { label: 'Admire yourself', run: () => { G.ui.say(P, rnd.pick(ODE), 2.8, 'me'); if (s.t > (this.ode || 0)) { this.ode = s.t + 120; G.xp(15); } } } : null;
  }
  silver(p, c) { const G = this.G, s = G.sim; if (!G.pay(c)) return; s.setHeat(0); s.busting = 0; G.ui.say(p, rnd.pick(PAID), 2.8); G.pop('Nobody saw anything', null, 'hot'); G.audio.cash(true); G.xp(20); }
  update(dt) {
    const G = this.G, s = G.sim, P = s.player; if (this.tier === 9 && !this.stone) this.statue(); if (this.q.length && s.t > this.q[0][0] && !s.stars && !G.jobs.cur) { const [, id, n, t] = this.q.shift(); G.audio.text(); G.ui.call(id, n, t); }
    if (this.show > 0) { const a = this.show; this.show -= dt; if (Math.floor(a * 3) !== Math.floor(this.show * 3) && !s.room) { const F = s.focus(), d = rnd() * 6.28, r = rnd.range(4, 9), c = rnd.pick([[1, 0.75, 0.2], [1, 0.3, 0.5], [0.3, 0.8, 1], [0.6, 1, 0.4]]); const X = F.x + Math.sin(d) * r, Y = rnd.range(3, 6), Z = F.z + Math.cos(d) * r; for (let i = 0; i < 34; i++) { const u = rnd() * 6.28, v = rnd.range(-1, 1), w = Math.sqrt(1 - v * v) * 6; G.fx.fire.add({ x: X, y: Y, z: Z, vx: Math.sin(u) * w, vy: v * 6 + 1, vz: Math.cos(u) * w, g: 5, life: rnd.range(0.6, 1.2), s0: 0.3, s1: 0.05, r: c[0] * 5, gr: c[1] * 5, b: c[2] * 5 }); } G.audio.boom(F.x + Math.sin(d) * 30, F.z + Math.cos(d) * 30); } }
    if (this.stone) this.stone.g.visible = !s.room && dist(P.x, P.z, this.stone.x, this.stone.z) < 60; if ((this.t -= dt) > 0) return; this.t = rnd.range(16, 30); if (this.tier < 5 || s.stars || s.room || P.car || G.jobs.cur || G.turf.fight || G.ui.talking()) { this.t = 5; return; }
    const p = s.peds.find((q) => q.role === 'ped' && !q.dead && !q.keep && q.state === 'walk' && !q.kind?.match(/beat|thug|corner|vendor|dealer/) && !q.deal && dist(q.x, q.z, P.x, P.z) < 9 && s.inView(q.x, q.z, 0)); if (!p) { this.t = 2; return; } const m = this.tier === 9 && rnd() < 0.5 ? 'jefe' : this.mood; G.ui.say(p, rnd.pick(HELLO[m]), 3); p.h = Math.atan2(P.x - p.x, P.z - p.z); if (rnd() < 0.3) s.drop(m === 'love' && P.hp < P.maxHp ? 'health' : 'cash', p.x + Math.sin(p.h) * 0.8, p.z + Math.cos(p.h) * 0.8, rnd.int(2, 6) * 10 * (this.tier - 3), null, { life: 30 });
  }
  reset() { this.q = []; this.show = 0; this.t = 12; }
}
