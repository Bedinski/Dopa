// The camera sits close, and still shows whatever matters.
import { open } from './lib.mjs';
export const title = 'Camera: close to you, wide enough for a fight, and nobody hidden or popping in';
export const weight = 3;
const SIZES = [['phone', {}, 0.076, 0.055], ['phone on its side', { size: [844, 390] }, 0.115, 0.09], ['computer', { pc: true, size: [1600, 900] }, 0.11, 0.085]];
/** the same page function on every kind of screen */
const each = (t, fn) => Promise.all(SIZES.map(async ([n, o, ...want]) => { const g = await open(t.browser, t.base, o), r = await g.page.evaluate(fn); t.eq(g.errors, [], `${n}: errors`); await g.close(); return [n, r, ...want]; }));

export default {
  async 'you fill a good part of the screen, on foot, in a fight and at the wheel'(t) {
    for (const [n, r, foot, fight] of await each(t, async () => {
      const T = window.T, G = T.G, o = {}; document.querySelector('#play').click(); const C = G.gfx.camera, y = (p, up) => (1 - C.position.clone().set(p.x, (p.y || 0) + up, p.z).project(C).y) / 2, tall = () => y(T.P, 0) - y(T.P, 1.8);
      await T.fresh({ save: { story: 4 }, crowd: false, nocops: true, god: true, x: -10, z: -12 }); await T.run(4); o.foot = [tall(), G.cam.H];
      o.fight = []; for (let k = 0; k < 8; k++) { await T.fresh({ save: { story: 4 }, crowd: false, nocops: true, god: true, x: 0, z: -30 }); const f = T.foe({ d: 6, a: k * Math.PI / 4 }); f.stun = 99; await T.run(2.5); const v = C.position.clone().set(f.x, 1, f.z).project(C); o.fight.push([tall(), G.cam.H, Math.max(Math.abs(v.x), Math.abs(v.y))]); }
      o.car = []; for (const v of [0, 20]) { await T.fresh({ crowd: false, traffic: false, nocops: true, x: 0, z: -30 }); const c = T.s.addCar('muscle', 0, -30, Math.PI / 2, { role: 'left' }); T.s.enterCar(c); await T.run(1.5); for (let i = 0; i < 20 && v; i++) { c.vx = v; c.vz = 0; await T.run(0.1); } o.car.push(G.cam.H); } return o;
    })) {
      const least = Math.min(...r.fight.map((q) => q[0])), off = r.fight.map((q, k) => [k * 45, +q[2].toFixed(2)]).filter((q) => q[1] > 0.99);
      t.more(r.foot[0], foot, `${n}: how much of the height you fill, standing`); t.more(least, fight, `${n}: and in a fight`); t.eq(off, [], `${n}: an enemy six metres away is on the screen from every side`); t.more(r.car[0], r.foot[1] * 1.2, `${n}: further back in a car`); t.more(r.car[1], r.car[0] * 1.1, `${n}: and further with speed`);
      t.note(`${n}: ${(r.foot[0] * 100).toFixed(1)}% on foot, ${(least * 100).toFixed(1)}% in a fight. ${r.foot[1].toFixed(1)} m, ${Math.max(...r.fight.map((q) => q[1])).toFixed(1)} m, in a car ${r.car.map((q) => q.toFixed(1)).join(' to ')} m`);
    }
  },
  async 'the game knows exactly what is in the picture'(t) {
    for (const [n, r] of await each(t, async () => {
      const T = window.T, G = T.G, s = T.s, bad = []; document.querySelector('#play').click(); await T.fresh({ crowd: false, traffic: false, nocops: true, x: 0, z: -30 }); await T.run(2); G.fx.shake = 0; await T.run(0.1); const C = G.gfx.camera; let ins = 0, m = 0;
      for (let i = 0; i < 1500; i++) { const a = i * 2.4, d = 0.6 * Math.sqrt(i), x = T.P.x + Math.sin(a) * d, z = T.P.z + Math.cos(a) * d, v = C.position.clone().set(x, 1, z).project(C), real = Math.max(Math.abs(v.x), Math.abs(v.y)); if (Math.abs(real - 1) < 0.04) continue; m++; if (real < 1) ins++; if (s.inView(x, z) !== real < 1) bad.push([x, z, real]); if (real < 1 && (s.away(x, z) || !s.onScreen(x, z))) bad.push(['away', x, z]); }
      return { bad: bad.slice(0, 5), ins, m };
    })) { t.eq(r.bad, [], `${n}: what counts as visible is what the lens shows`); t.more(r.ins, 30, `${n}: points inside`); t.more(r.m - r.ins, 100, `${n}: and outside`); }
  },
  async 'whoever stands next to you is drawn, anywhere in the city'(t) {
    for (const [n, r] of await each(t, async () => {
      const T = window.T, G = T.G, s = T.s, gone = [], me = []; let m = 0; document.querySelector('#play').click(); await T.fresh({ crowd: false, traffic: false, nocops: true }); const { hitAny } = { hitAny: (x, z) => s.hitStatic(x, z, 0.6) };
      for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) for (const [a, b] of [[38.5, 52], [52, 38.5], [38.5, 38.5], [81, 60]]) { const x = i * 60 + a, z = j * 60 + b; if (Math.abs(x) > 200 || Math.abs(z) > 200 || hitAny(x, z) || hitAny(x + 1.4, z)) continue; T.P.x = x; T.P.z = z; for (const p of s.peds.slice()) if (!p.isPlayer) s.removePed(p); const p = s.addPed({ role: 'ped', x: x + 1.4, z, state: 'idle', t: 99 }); if (!p) continue; G.snap(); await T.run(0.6); m++; const seen = p.actor.root.visible && (p.actor.mesh.visible || p.actor.ghost.visible); if (!seen) gone.push([x, z]); if (!T.P.actor.root.visible) me.push([x, z]); }
      return { gone, me, m };
    })) { t.more(r.m, 60, `${n}: places tried`); t.eq([r.gone, r.me], [[], []], `${n}: nobody missing`); }
  },
  async 'people arrive from outside the picture, never in it'(t) {
    for (const [n, r] of await each(t, async () => {
      const T = window.T, s = T.s, C = T.G.gfx.camera; document.querySelector('#play').click(); await T.fresh({ crowd: true, traffic: true, nocops: true, god: true, x: 22, z: 22 }); await T.run(2); const add = s.addPed, pop = []; let on = 0; s.addPed = function (o) { const p = add.call(this, o); if (p && !p.room && o.role !== 'driver' && !o.car) { on++; const v = C.position.clone().set(p.x, 1, p.z).project(C); if (Math.max(Math.abs(v.x), Math.abs(v.y)) < 1) pop.push([p.role, +v.x.toFixed(2), +v.y.toFixed(2)]); } return p; };
      for (let i = 0; i < 60; i++) { T.P.x = 22 + i * 1.2; await T.run(0.2); } delete s.addPed; return { on, pop };
    })) { t.more(r.on, 3, `${n}: newcomers`); t.eq(r.pop, [], `${n}: out of sight`); }
  },
  async 'somebody shooting from behind is in the picture within a second'(t) {
    for (const [n, r] of await each(t, async () => { const T = window.T, G = T.G, C = G.gfx.camera, o = []; document.querySelector('#play').click(); for (const a of [0.785, 2.356, -0.785]) { await T.fresh({ save: { story: 4 }, crowd: false, nocops: true, god: true, x: 0, z: -30 }); await T.run(1); const f = T.foe({ d: a > 0 && a < 1 ? 7 : 5.5, a }); f.stun = 99; o.push(await T.until(() => { const v = C.position.clone().set(f.x, 1, f.z).project(C); return Math.max(Math.abs(v.x), Math.abs(v.y)) < 0.97; }, 3)); } return o; })) { t.ok(r.every((q) => q !== null && q < 1), `${n}: seconds until you see him from below, right and left: ${r.map((q) => q?.toFixed(2)).join(', ')}`); t.note(`${n}: ${r.map((q) => q?.toFixed(2)).join(', ')} s`); }
  },
  async 'three distances to choose from, starting in the middle'(t) {
    for (const [n, r] of await each(t, async () => { const T = window.T, G = T.G, o = []; document.querySelector('#play').click(); await T.fresh({ crowd: false, nocops: true }); o.push(G.save.set.zoom || 0); for (const k of [2, 0, 1]) { G.save.set.zoom = k; await T.run(4); o.push(+G.cam.H.toFixed(1)); } G.save.set.zoom = 0; return o; })) { t.eq(r[0], 0, `${n}: starts on normal`); t.ok(r[2] > r[1] * 1.15 && r[3] > r[2] * 1.15, `${n}: close, normal, far: ${r.slice(1).join(', ')} m`); t.note(`${n}: ${r.slice(1).join(', ')} m`); }
  },
};
