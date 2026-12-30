// The first three minutes. No soup, no tutorial windows: somebody who knew your cousin Rae hands you her bag, the people who want
// it back show up, and you learn everything by needing it: getting behind a van, shooting back, taking a car, losing the police.
import { dist } from './util.js';
import { spots } from './city.js';
import { beaten } from './nerve.js';
import { gang } from './jobs.js';
import { meet } from './scenes.js';
import { PERSON, lookOf } from './who.js';

const { sign, PI, max } = Math;
/** on the quay, with the sun going down over the water */
export const STAGE = { x: 3.4, z: 217.3, h: -2.6, hour: 17.2 };
const VAN = { x: 2, z: 214.3 }, SAID = ["That's Rae's bag! Take it off them!", 'More of them behind the van! Go around!'];

/** a car full of them comes down the road and stops across from you. They get out and look for something to hide behind */
function* pull(J, id, from, to, z, color, men) {
  const s = J.sim, c = J.car(id, from, z, from < to ? PI / 2 : -PI / 2, { mode: 'ai', sim: s, driver: { role: 'gang' }, lights: true, color, hp: 400, maxHp: 400, god: true }); c.vx = sign(to - from) * 17; let t = 0;
  c.think = (q, dt) => { const d = (to - q.x) * sign(to - from); if (d < 1.2 || (d < 7 && q.speed < 2)) { q.thr = -1; q.hb = true; q.steer = 0; if (q.speed < 0.8) q.done = true; return; } s.driveTo(q, to + sign(to - from) * 6, z, dt, { speed: max(3.5, d * 0.85) }); }; while (!c.done && (t += J.dt) < 9) yield; c.think = null; c.mode = 'idle'; c.vx = c.vz = 0; c.driver = null; c.hb = false; s.fx.shake = max(s.fx.shake, 0.1);
  const L = []; men.forEach((w, i) => { const p = J.ped(gang({ x: c.x + (i ? 1.7 : -1.7), z: c.z - c.model.hw - 0.7, w, hp: 38, grp: 'first', alert: true, mark: true })); if (p) { p.h = 0; p.cd = 1.1 + i * 0.5; L.push(p); } }); return [c, L];
}

export const FIRST = { id: 'first', who: 'lou', name: 'The Handoff', pay: 250, *run(J) {
  const G = J.G, s = J.sim, P = s.player, again = G.fails?.first > 0; s.maxStar = 0; s.density = 0; for (const c of s.cars.slice()) if (c !== P.car && !c.keep && (c.driver || dist(c.x, c.z, VAN.x, VAN.z - 6) < 46)) s.removeCar(c); for (const p of s.peds.slice()) if (p.role === 'ped' && dist(p.x, p.z, VAN.x, VAN.z) < 22) s.removePed(p);
  J.car('van', VAN.x, VAN.z, PI / 2, { color: 0xc9c2b4, hp: 600, maxHp: 600, god: true, locked: true }); for (const [id, x] of [['sedan', -13], ['hatch', 12.6]]) J.car(id, x, 204, PI / 2, {}); const teo = J.ped({ role: 'npc', star: 'teo', outfit: PERSON.teo.o, look: lookOf('teo'), x: 0.9, z: 217, h: 1.4, home: 1.4, still: true, god: true });
  if (!again) yield* J.film(meet(G, teo)); if (!P.guns.pistol) G.gun('pistol', 60); else P.w = 'pistol'; const cov = { x: VAN.x + 0.6, z: VAN.z + 1.6 }, L = [];
  // first car: two men. Getting down behind the van is the first thing you do
  G.ui.say(teo, 'Get behind the van! Now!', 2.6); J.target(cov, { r: 1 }); J.obj('Get behind the <em>van</em>'); const a = yield* pull(J, 'muscle', -62, -4.5, 207.4, 0x3c2a48, ['pistol', 'pistol']), mine = a[0]; L.push(...a[1]); if (L[0]) G.ui.say(L[0], SAID[0], 2.8);
  let t = 0, hid = !!P.cov, two = null, more = null; const count = () => L.filter((p) => !beaten(p)), n = () => L.length + (two === true ? 0 : 2);
  while (true) {
    t += J.dt; if (P.cov && !hid) { hid = true; J.target(null); } if (teo && !teo.dead && t > 1.6) { teo.god = false; teo.last = { t: s.t, kind: 'gun', dx: 0, dz: 1 }; s.fx.shake = 0.2; G.audio.shot('pistol', teo.x, 207); s.hurtPed(teo, 99, L[0]); G.ui.say(P, 'Teo!', 1.6); }
    const up = count(); if (!two && ((t > 5 && up.length < 2) || t > 24)) { two = 1; more = pull(J, 'sedan', 66, 9, 207.8, 0x1c1c20, ['pistol', 'shotgun']); } if (two === 1) { const r = more.next(); if (r.done) { two = true; L.push(...r.value[1]); if (r.value[1][0]) G.ui.say(r.value[1][0], SAID[1], 2.8); } }
    if (two === true && !count().length) break; J.obj(!hid ? `${G.pc.on ? 'Stand still' : 'Let go'} next to the <em>van</em> to hide` : up.length ? `${G.pc.on ? 'Click' : 'Tap'} a <em>gunman</em> to shoot <em>${L.length - up.length}/${n()}</em>` : 'Stay down. <em>Another car</em>'); if (hid) J.T = up[0] || null; yield;
  }
  J.T = null; yield* J.wait(1.1); mine.god = false; const ride = mine; s.maxStar = 2; J.need(() => ride.dead && P.car === ride, 'You wrecked it.'); yield* J.steal(ride, 'Sirens. Take <em>their car</em>');
  // the phone in the bag rings
  s.density = 0.7; s.setHeat(18); s.spawnCop(); G.call('rae'); G.tip('evade', 'Break line of sight to lose them.', 6); yield* J.wait(2.5); yield* J.escape(); yield* J.go({ x: spots.lou[0], z: spots.lou[1] + 6.5 }, { r: 9, text: 'Get to the <em>noodle bar</em>', clean: true }); J.note = "Teo's gun is yours now";
} };
/** put the player on the quay and begin */
export function opening(G) {
  const s = G.sim, P = s.player; G.gfx.hour = STAGE.hour; if (s.room) G.goOut(); P.x = STAGE.x; P.z = STAGE.z; P.vx = P.vz = 0; P.h = STAGE.h; P.y = 0.16; s.warm(); G.snap(); G.arrive?.(); G.mode('play'); G.jobs.start(FIRST, 1, 'first');
}
