// Turf wars. Twelve corners belong to four crews. Walk up, start it, win it, and the corner pays you every minute while two of
// your own people hold it and shoot whoever is chasing you. Now and then somebody wants one back.
import * as THREE from 'three';
import { cellC, groundY } from './city.js';
import { elite } from './loot.js';
import { LOOKS, randomLook } from './people.js';
import { patch } from './gfx.js';
import { dist, rnd, money, clamp } from './util.js';
import { news } from './moment.js';
import { beaten } from './nerve.js';
import { hoodOf } from './trade.js';

// what they wear, what they carry, how hard they are, what a corner is worth
export const CREWS = {
  altar: { name: 'the Altar Boys', one: 'Altar Boys', c: '#b06bff', o: ['jacket', 'suit'], w: ['pistol', 'shotgun', 'pistol'], top: 0x2a1838, top2: 0x6b2fa0, hp: 0, inc: 20, boast: ['Say your prayers!', 'You came to the wrong church!', 'Nobody walks off this corner!'] },
  dock: { name: 'the Longshoremen', one: 'Longshoremen', c: '#4aa8ff', o: ['docker', 'beanie'], w: ['pistol', 'fists', 'shotgun'], top: 0x1f4f8a, top2: 0x16304f, hp: 8, inc: 30, boast: ['Wrong pier, asshole!', "You're going in the water!", 'Close the gate! Nobody leaves!'] },
  sun: { name: 'the Sunburns', one: 'Sunburns', c: '#ff8a3c', o: ['cap', 'tee', 'hoodie'], w: ['smg', 'pistol', 'pistol'], top: 0xff6a2e, top2: 0xf4e8d0, hp: 4, inc: 40, boast: ['Beach is closed!', 'This is our sand! Get off it!', 'You want this corner? Come get it!'] },
  suit: { name: 'the Executives', one: 'Executives', c: '#ff4f6d', o: ['suit', 'jacket'], w: ['smg', 'shotgun', 'smg'], top: 0x17181c, top2: 0xe8e4dc, hp: 18, inc: 60, boast: ["You're bad for business.", 'Security! Deal with this!', 'You should have made an offer.'] },
};
const E = 20.8, SIDE = { N: [0, -E], S: [0, E], W: [-E, 0], X: [E, 0], SX: [19, 19], SW: [-19, 19] };
export const BLOCKS = [['Bell Street', 'altar', 0, 0, 'X'], ['Mercy Row', 'altar', 1, 2, 'X'], ['Candle Lane', 'altar', 0, 4, 'X'], ['Pier Nine', 'dock', 0, 6, 'X'], ['Rust Yard', 'dock', 3, 6, 'S'], ['Crane Alley', 'dock', 5, 6, 'X'], ['North Sands', 'sun', 6, 1, 'X'], ['Neon Mile', 'sun', 6, 3, 'X'], ['South Sands', 'sun', 6, 5, 'N'], ['Tower Plaza', 'suit', 4, 1, 'SX'], ['Bank Square', 'suit', 2, 2, 'S'], ['Glass Court', 'suit', 3, 4, 'SW']]
  .map(([name, crew, i, j, s], id) => ({ id, name, crew, i, j, x: cellC(i) + SIDE[s][0], z: cellC(j) + SIDE[s][1] }));
export const MINE = '#8fd077', OPEN = 3;

export class Turf {
  constructor(G) {
    this.G = G; this.men = []; this.at = null; this.fight = null; this.raid = null; this.raidT = 200; this.scan = 0;
    const pole = new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8); pole.translate(0, 2.3, 0); const cloth = new THREE.PlaneGeometry(1.9, 1.1, 8, 1); cloth.translate(0.98, 4, 0); this.flag = new THREE.Group(); this.cloth = new THREE.Mesh(cloth, patch(new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.25 }), { name: 'flag', vert: [['#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(position.x*3.4-uTime*5.)*.13*position.x;']], vhead: 'uniform float uTime;\n' })); const P = new THREE.Mesh(pole, new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.35, metalness: 0.6 })); P.castShadow = this.cloth.castShadow = true;
    const r = new THREE.RingGeometry(2.6, 2.8, 48); r.rotateX(-Math.PI / 2); r.translate(0, 0.06, 0); this.ring = new THREE.Mesh(r, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false })); this.ring.renderOrder = 3; this.flag.add(P, this.cloth, this.ring); this.flag.rotation.y = 0.785; this.flag.visible = false; G.gfx.scene.add(this.flag);
  }
  get open() { return this.G.save.story >= OPEN; }
  get own() { return (this.G.save.turf ||= {}); }
  get count() { return BLOCKS.reduce((n, b) => n + (this.own[b.id] ? 1 : 0), 0); }
  /** corners of yours in one neighbourhood */
  held(h) { return BLOCKS.reduce((n, b) => n + (this.own[b.id] && hoodOf(b.x, b.z) === h ? 1 : 0), 0); }
  get income() { return Math.round(BLOCKS.reduce((n, b) => n + (this.own[b.id] ? CREWS[b.crew].inc : 0), 0) * (1 + (this.G.sim.buff?.turf || 0))); }
  /** the first corners hit softer than the last ones */
  get ease() { return clamp(0.5 + this.count * 0.04, 0.5, 0.9); }
  color(b) { return this.own[b.id] ? MINE : CREWS[b.crew].c; }
  /** corners somebody else still holds, closest first */
  left() { const F = this.G.sim.focus(); return BLOCKS.filter((b) => !this.own[b.id]).sort((a, b) => dist(a.x, a.z, F.x, F.z) - dist(b.x, b.z, F.x, F.z)); }
  look(b) { const C = CREWS[b.crew]; return { outfit: rnd.pick(C.o), look: { ...LOOKS.gang, skin: randomLook().skin, top: C.top, top2: C.top2 } }; }
  man(b, i, n, r, o) { const s = this.G.sim; s.freeActor(); const a = i / n * 6.28 + 0.6, p = s.addPed({ x: b.x + Math.sin(a) * r, z: b.z + Math.cos(a) * r, h: a, keep: 14, ...o }); if (p) this.men.push(p); return p; }

  /** whoever holds the corner stands around the flag */
  post(b, run) {
    this.clear(); this.at = b; const lv = this.G.save.lvl, C = CREWS[b.crew];
    if (this.own[b.id]) { for (let i = 0; i < 2; i++) this.man(b, i, 2, 3, { role: 'crew', post: { x: b.x + (i ? -3 : 3), z: b.z }, outfit: i ? 'jacket' : 'hoodie', look: { ...LOOKS.gang, skin: randomLook().skin, top: 0x2f5a34, top2: 0x1c2a1e }, w: this.G.sim.rank > 2 ? 'smg' : 'pistol', hp: 200, slot: i }); if (run) this.far(b, 2).forEach(([x, z], i) => { const p = this.men[i]; if (p) { p.x = x; p.z = z; } }); return; }
    const n = Math.min(6, 3 + Math.floor(this.count / 3)); for (let i = 0; i < n; i++) this.man(b, i, n, 3.6, this.guard(b, i, lv, C, !i));
  }
  /** open ground just out of sight, on the far side of the flag */
  far(b, n) { const s = this.G.sim, P = s.player, a = Math.atan2(P.x - b.x, P.z - b.z) + Math.PI; return [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1].map((o) => [b.x + Math.sin(a + o) * 17, b.z + Math.cos(a + o) * 17]).filter(([x, z]) => !s.hitStatic(x, z, 0.5)).slice(0, n); }
  guard(b, i, lv, C, boss) { const w = C.w[i % C.w.length], o = { role: 'gang', ...this.look(b), grp: 'turf', cool: true, w: w === 'smg' && lv < 4 ? 'pistol' : w, hp: 34 + C.hp + lv * 3 }; return boss ? elite({ ...o, w: w === 'fists' ? 'pistol' : w }, lv) : o; }
  clear(all) { const s = this.G.sim; for (const p of this.men) { p.keep = false; p.mark = null; if (!p.gone && (all || !p.dead)) s.removePed(p); } this.men = []; this.at = this.fight = null; }
  reset() { this.clear(true); if (this.raid) { this.raid.hot = false; this.raid.end = Math.max(this.raid.end, this.G.sim.t + 60); } }

  offer() {
    const G = this.G, s = G.sim, P = s.player, b = this.at; if (!b || this.fight || P.car || G.jobs.cur || s.room || dist(P.x, P.z, b.x, b.z) > 7.5) return null; const C = CREWS[b.crew]; if (this.own[b.id]) return s.dirty >= 1 && this.count > 5 ? { label: `Bank ${money(s.dirty)}`, sub: s.stars ? 'Lose the cops first' : 'Your corner, your bank', no: s.stars > 0, run: () => G.bankIt() } : null;
    const n = this.men.filter((p) => !p.dead).length; return { label: `Take ${b.name}`, sub: `${n} of ${C.name}. Pays ${money(C.inc)} a minute`, run: () => this.start(b) };
  }
  start(b) { const G = this.G, C = CREWS[b.crew]; this.fight = { b, t: 0, more: this.count >= 8 ? 2 : this.count >= 2 ? 1 : 0, raid: false }; this.wake(rnd.pick(C.boast)); G.audio.star(3); G.buzz([30, 40, 60]); G.sim.slowmo(0.35, 0.25); if (!['pistol', 'smg', 'shotgun'].some((k) => G.sim.player.guns[k] > 0)) G.gun('pistol', 24); }
  wake(t) { let said = 0; for (const p of this.men) if (!p.dead && p.role === 'gang') { p.cool = false; p.alert = true; p.mark = true; p.cd = rnd.range(1.5, 2.8); if (t && !said++) this.G.ui.say(p, t, 2.2); } }

  update(dt) {
    const G = this.G, s = G.sim, P = s.player, F = s.focus(), busy = !!G.jobs.cur || !this.open; s.beef = this.fight ? this.ease : 0; if (busy || s.room) { if (this.raid) this.raid.end += dt; if (this.at && busy && !this.men.some((p) => !p.gone && s.onScreen(p.x, p.z, 1))) this.clear(true); if (busy) { this.flag.visible = false; if (this.fight) this.fight = null; } return; }
    this.scan -= dt; if (this.scan <= 0) { this.scan = 0.25; if (this.at && !this.fight && dist(F.x, F.z, this.at.x, this.at.z) > 72) this.clear(true); if (!this.at) { const b = BLOCKS.find((q) => { const d = dist(F.x, F.z, q.x, q.z); return d < 58 && (this.fresh || !s.onScreen(q.x, q.z, 5)) && this.raid?.b !== q; }); if (b) this.post(b); this.fresh = false; } }
    const b = this.fight?.b || this.at || (this.raid && dist(F.x, F.z, this.raid.b.x, this.raid.b.z) < 70 ? this.raid.b : null); this.flag.visible = !!b; if (b) { this.flag.position.set(b.x, groundY(b.x, b.z), b.z); this.cloth.material.color.set(this.color(b)); this.cloth.material.emissive.set(this.color(b)); this.ring.material.color.set(this.color(b)); const up = this.up = Math.min(1, (this.up ?? 1) + dt * 0.8); this.cloth.position.y = (up - 1) * 2.6; if (!this.fight && !this.own[b.id] && dist(P.x, P.z, b.x, b.z) < 16 && !s.stars) G.tip('turf', 'This corner belongs to somebody. Walk up to the flag to take it. Every corner you hold pays you.', 7); }
    if (this.fight) this.war(dt); else if (this.at && !this.own[this.at.id] && this.men.some((p) => p.role === 'gang' && (p.angry || p.dead || p.alert || p.burn > s.t))) this.start(this.at);
    this.trouble(dt);
  }
  war(dt) {
    const G = this.G, s = G.sim, P = s.player, W = this.fight, b = W.b, C = CREWS[b.crew], F = s.focus(); W.t += dt; const left = this.men.filter((p) => p.role === 'gang' && !beaten(p)); G.ui.objective(`${W.raid ? 'Hold' : 'Take'} <em>${b.name}</em>: ${left.length} left`);
    if (dist(F.x, F.z, b.x, b.z) > 75 || P.dead) { const raid = W.raid; this.clear(true); if (raid) this.raid.hot = false; return; }
    if (W.more && left.length <= 2) { W.more--; const n = 3, spots = this.far(b, n); for (let i = 0; i < spots.length; i++) { const p = this.man(b, i, n, 5, { ...this.guard(b, i + 1, G.save.lvl, C), cool: false, alert: true, mark: true }); if (p) { [p.x, p.z] = spots[i]; p.cd = 1.4 + i * 0.4; } } G.pop('Backup', null, 'bad'); return; }
    if (!left.length) this.won(b, W.raid);
  }
  won(b, raid) {
    const G = this.G, s = G.sim, S = G.save, C = CREWS[b.crew], lv = S.lvl; for (const p of this.men) p.keep = false; this.men = []; this.fight = null; this.at = null; const n = Math.round((raid ? 220 : 260 + C.inc * 6) + lv * 25); G.earn(n, null, true); G.xp(raid ? 60 : 90); G.audio.win(); G.buzz([30, 40, 60, 40, 120]); s.drop('item', b.x + 1.5, b.z, G.find(2), null, { life: 200 }); G.daily('turf');
    if (raid) { this.raid = null; this.raidT = 420; G.respect(10); if (G.way?.turf) G.way = null; G.ui.big(`${b.name} holds`, `${money(n)} and nobody will try that again`, 'good', [], 3); } else {
      this.own[b.id] = 1; this.up = 0; news(G, 'corner', { lost: b.name }); const c = this.count; G.respect(18); G.ui.big(`${b.name} is yours`, `${money(C.inc)} a minute. Your people will hold it`, 'good', [], 3.4); if (c === 1) setTimeout(() => G.call('turf1'), 4200); if (BLOCKS.filter((q) => q.crew === b.crew).every((q) => this.own[q.id])) { const x = G.earn(C.inc * 50, null, true); setTimeout(() => { G.pop(`${C.one} are finished`, x, 'hot'); G.loot(G.kit.make(3)); }, 4000); } if (c === BLOCKS.length) { G.earn(6000, null, true); setTimeout(() => G.call('turfall'), 5200); } this.raidT = Math.max(this.raidT, 260); }
    this.post(b, true); G.store();
  }

  /** every few minutes, if you hold enough to be worth robbing */
  trouble(dt) {
    const G = this.G, s = G.sim, P = s.player, R = this.raid, F = s.focus();
    if (!R) { if (this.count < 2 || s.stars > 1 || this.fight || G.ship) return; if ((this.raidT -= dt) > 0) return; if (s.tier > 4 && rnd() < 0.5) { this.raidT = 420; return; } const L = BLOCKS.filter((b) => { const d = dist(b.x, b.z, F.x, F.z); return this.own[b.id] && d > 70 && d < 300; }); if (!L.length) { this.raidT = 25; return; } this.raid = { b: rnd.pick(L), end: s.t + 150, hot: false }; G.call('raid'); G.tip('raid', 'One of your corners is under attack. It blinks on the map. Go there, or send people from your phone.', 7); return; }
    const d = dist(F.x, F.z, R.b.x, R.b.z); if (!R.hot && d < 52 && !this.fight) { if (this.at) this.clear(true); R.hot = true; this.at = R.b; const lv = G.save.lvl, n = Math.min(7, 4 + Math.floor(this.count / 4)), C = CREWS[R.b.crew]; for (let i = 0; i < n; i++) { const p = this.man(R.b, i, n, 4.5, { ...this.guard(R.b, i, lv, C, !i), cool: false }); if (p) p.mark = true; } this.fight = { b: R.b, t: 0, more: 0, raid: true }; }
    if (s.t > R.end && !R.hot && !P.dead) { const b = R.b; this.raid = null; this.raidT = 420; delete this.own[b.id]; if (G.way?.turf) G.way = null; G.pop(`Lost ${b.name}`, null, 'bad'); G.call('lost'); G.store(); }
  }
  /** pay somebody else to deal with it */
  send() { const G = this.G, c = this.cost; if (!this.raid || this.raid.hot || !G.pay(c)) return false; const b = this.raid.b; this.raid = null; this.raidT = 420; if (G.way?.turf) G.way = null; G.pop(`${b.name} is safe`, null, 'hot'); G.audio.win(); return true; }
  get cost() { return 150 + this.count * 50; }
  route(b) { const G = this.G; G.way = { x: b.x, z: b.z, turf: true }; G.plan(); G.ui.close(); }
  tab(b) {
    const G = this.G, ui = G.ui, R = this.raid; if (!this.open) return; if (R && !R.hot) { const t = Math.max(0, Math.ceil(R.end - G.sim.t)); ui.row(b, `${R.b.name} is under attack`, `${t} seconds left. Tap to set a route`, 'Go', () => this.route(R.b), 'hot'); ui.row(b, 'Send people instead', 'They will hold it for you', money(this.cost), () => { if (!this.send()) G.audio.click(); }, G.funds < this.cost ? 'no' : ''); }
    const L = this.left(), n = L[0]; ui.row(b, `Turf ${this.count}/${BLOCKS.length}`, n ? `Closest: ${n.name}, held by ${CREWS[n.crew].name}. Tap to set a route` : 'Every corner in the city is yours', `${money(this.income)}/min`, n ? () => this.route(n) : null, n ? '' : 'done');
  }
  /** colours on the map */
  tint(g, t) { if (!this.open) return; for (const b of BLOCKS) { const hit = this.raid?.b === b; g.globalAlpha = hit && Math.floor(t * 3) % 2 ? 0.95 : 0.62; g.fillStyle = hit && Math.floor(t * 3) % 2 ? '#ff4a3a' : this.color(b); g.fillRect(cellC(b.i) - 22, cellC(b.j) - 22, 44, 44); } g.globalAlpha = 1; }
  strength() { return clamp(this.count / BLOCKS.length, 0, 1); }
}
