export const title = 'Trips: the city turns into something else, helps you, and goes back to normal';
export const weight = 2;

const save = { story: 6, bank: 9000, stash: { toad: 9, jelly: 9, snow: 9, eye: 9 } };
export default {
  async 'one lick, three different places, and then not a trace of it'(t) {
    const r = await t.game(async (T, save) => {
      const G = T.G, s = T.s, o = { been: [], pops: [] }; await T.fresh({ nocops: true, god: true, crowd: true, traffic: true, save, seed: 3 }); const D = G.drugs, X = D.trip, u = G.gfx.mFinal.uniforms, blood = G.fx.bl.material.color.getHex(), pop = G.ui.pop; G.ui.pop = (...a) => { o.pops.push(a.slice(0, 2).filter(Boolean).join('. ')); return pop.apply(G.ui, a); }; D.take('toad'); let last = null, holes = 0; await T.run(70, 1 / 30, () => { if (X.w && X.w !== last) { last = X.w; o.been.push(last); } if (D.on.toad && !X.w) holes++; }); G.ui.pop = pop;
      o.holes = holes; o.end = [X.w, u.uWk.value.x, G.fx.bl.material.color.getHex() === blood, Object.values(X.L).filter((m) => m.visible).length, s.peds.filter((p) => p.lift > 0.01 && !p.high).length, s.dope, !!X.guide]; return o;
    }, save);
    t.eq(new Set(r.been).size, 3, `three places: ${r.been}`); t.eq(r.holes, 0, 'no gap between them'); t.eq(r.end, [null, 0, true, 0, 0, null, false], 'everything is back'); t.eq(r.pops.filter((p) => /\. /.test(p) && !/^Those/.test(p)).length, 3, 'each one says what it does for you');
  },
  async 'every place helps in its own way, and all of them come round before any comes twice'(t) {
    const r = await t.game(async (T, save) => { const G = T.G, s = T.s, { WORLDS } = await import('/src/trip.js'), bad = [], ids = Object.keys(WORLDS); await T.fresh({ nocops: true, god: true, save }); const X = G.drugs.trip, first = []; X.order = []; for (let i = 0; i < 7; i++) { X.start(1, 9); first.push(X.w); X.clear(); } const plain = { move: 1, dmg: 1, hurt: 1, world: 1, soft: 1, heal: 0, hop: 0, nitro: 0 }; for (const id of ids) { G.drugs.reset(); X.order = [id]; G.drugs.take('toad'); X.todo = []; await T.run(0.2); if (X.w !== id) bad.push(`${id} is ${X.w}`); const W = WORLDS[X.w]; for (const k in plain) { const v = W.on[k] ?? plain[k]; if (Math.abs(s.dope[k] - v) > 1e-6) bad.push(`${X.w} ${k}: ${s.dope[k]}, not ${v}`); } if (!W.n || !W.s) bad.push(X.w); } return { bad, n: new Set(first).size }; }, save);
    t.eq(r.bad, [], 'what it says is what you get'); t.eq(r.n, 7, 'seven of them');
  },
  async 'nothing dizzy: the camera, your feet and your aim are untouched'(t) {
    const r = await t.game(async (T, save) => { const G = T.G, s = T.s, go = async (k) => { await T.fresh({ nocops: true, god: true, save, x: 62, z: 30, seed: 2, guns: { pistol: 99 }, w: 'pistol' }); if (k) { G.drugs.trip.order = [k]; G.drugs.take('toad'); G.drugs.trip.todo = []; s.dope.move = 1; } await T.run(1.5); if (k) { s.dope.move = 1; s.dope.hop = 0; } T.stick(1.2); await T.run(1); T.stick(null); const c = G.gfx.camera; return [T.P.x, T.P.z, c.rotation.x, c.rotation.y, c.rotation.z, c.fov, c.position.x - T.P.x, c.position.z - T.P.z, s.dope?.sway || 0].map((v) => +v.toFixed(3)); }; const a = await go(null), L = {}; for (const k of ['zoo', 'ducks', 'sea', 'candy', 'toon', 'eyes', 'moon']) L[k] = await go(k); const fs = G.gfx.mFinal.fragmentShader; return { a, L, bend: /uv\s*\+=/.test(fs) }; }, save);
    for (const k in r.L) r.L[k].forEach((v, i) => t.ok(Math.abs(v - r.a[i]) < 0.02, `${k}: number ${i} is ${v}, sober ${r.a[i]}`)); t.ok(!r.bend, 'the picture is never bent');
  },
  async 'gold: walk into it, get paid when it is over, whatever ends it'(t) {
    const r = await t.game(async (T, save) => {
      const G = T.G, s = T.s, P = T.P, X = G.drugs.trip, o = {}, grab = async (n) => { for (let i = 0; i < n; i++) { const g = X.gold.find((q) => !q.hit); if (!g) { await T.run(0.5); continue; } P.x = g.x; P.z = g.z; await T.run(0.1); } }; await T.fresh({ nocops: true, god: true, save, x: 62, z: 30, seed: 5 }); G.drugs.take('jelly'); await T.run(1); o.some = X.gold.length; await grab(4); X.gold = []; X.scan = 99; o.n = X.got; o.v = X.made; o.now = s.dirty; await T.run(32); o.paid = s.dirty - o.now; o.on = X.on; o.more = [];
      for (const how of ['sick', 'reset', 'dead']) { await T.fresh({ nocops: true, god: how !== 'dead', save, x: 62, z: 30, seed: 5 }); G.drugs.take('jelly'); await T.run(1); await grab(3); const v = X.made, c = s.dirty; if (how === 'sick') G.drugs.overdose(); else if (how === 'reset') G.drugs.reset(); else { P.dead = true; X.update(0.03); P.dead = false; } o.more.push([how, v > 0, s.dirty - c === v, X.on]); } return o;
    }, save);
    t.ok(r.some >= 4, `${r.some} pieces about`); t.ok(r.n === 4 || r.n === 5, `four of them, or five when two lie close together (${r.n})`); t.eq([r.paid, r.now, r.on], [r.v, 0, false], 'paid at the end'); t.more(r.v, 50, 'worth picking up'); t.less(r.v, 400, 'but not a job'); t.eq(r.more, [['sick', true, true, false], ['reset', true, true, false], ['dead', true, true, false]], 'and never lost'); t.note(`four pieces: $${r.v}`);
  },
  async 'cars are ducks, faces are animals, and none of it is really there'(t) {
    const r = await t.game(async (T, save) => {
      const G = T.G, s = T.s, P = T.P, X = G.drugs.trip, o = {}; await T.fresh({ nocops: true, god: true, save, x: 62, z: 30 }); const c = s.addCar('taxi', 66, 30, 0, { role: 'left' }), p = T.civ({ d: 3 }), n = () => G.carsR.m.taxi.mesh.count; await T.run(0.2); T.draw(); o.before = n(); X.order = ['ducks']; G.drugs.take('jelly'); X.todo = []; await T.run(3); T.draw(); o.duck = [n(), X.L.car.count, X.L.h_duck.count]; { const m = X.L.h_duck.instanceMatrix.array; o.head = [...Array(X.L.h_duck.count)].some((_, i) => Math.hypot(m[i * 16 + 12] - p.x, m[i * 16 + 14] - p.z) < 0.7); } o.car = s.nearCar?.() === c || !!c; await T.run(32); T.draw(); o.after = [n(), X.L.car.visible];
      await T.fresh({ nocops: true, god: true, save, x: 62, z: 30 }); X.order = ['zoo']; G.drugs.take('jelly'); await T.run(3); const q = X.spots[0]; P.x = q.x; P.z = q.z; await T.run(0.1); o.through = Math.hypot(P.x - q.x, P.z - q.z) < 0.3; o.free = X.spots.every((k) => !s.hitStatic(k.x, k.z, 0.3)); return o;
    }, save);
    t.eq(r.before, 1, 'a taxi'); t.eq(r.duck.slice(0, 2), [0, 1], 'a duck'); t.ok(r.duck[2] >= 1 && r.head, 'the beak is where the face is'); t.ok(r.after[0] >= 1 && !r.after[1], 'a taxi again'); t.ok(r.through && r.free, 'you walk through mushrooms');
  },
  async 'on the moon punches send people off, in a comic they say so'(t) {
    const r = await t.game(async (T, save) => { const G = T.G, s = T.s, X = G.drugs.trip, o = {}, go = async (k) => { await T.fresh({ nocops: true, god: true, save, x: 62, z: 30 }); if (k) { X.order = [k]; G.drugs.take('jelly'); await T.run(1); } const p = T.foe({ d: 1.2, hp: 200 }); p.stun = 9; s.dope && (s.dope.world = 1); T.hit(p, 'fists', 12); let top = 0; await T.run(1, 1 / 30, () => { top = Math.max(top, p.y); }); return [top, document.querySelector('#nums .pow')?.textContent || '']; }; o.sober = await go(null); o.moon = await go('moon'); o.toon = await go('toon'); return o; }, save);
    t.less(r.sober[0], 0.4, 'normally they stay down'); t.more(r.moon[0], 1, 'up they go'); t.ok(/[A-Z]+!/.test(r.toon[1]), `it says ${r.toon[1]}`); t.eq(r.sober[1], '', 'sober people do not');
  },
  async 'thrown Toad: they hop about and forget they wanted to shoot you'(t) {
    const r = await t.game(async (T, save) => { await T.fresh({ nocops: true, save }); const s = T.s, L = [0, 0.3].map((a) => T.foe({ d: 7, a, cd: 3 })), hp = T.P.hp; T.G.drugs.burst('toad', L[0].x, L[0].z); let top = 0; await T.run(5, 1 / 30, () => { top = Math.max(top, L[0].lift || 0); }); return { n: L.filter((p) => p.high?.k === 'toad').length, foe: L.some((p) => s.isFoe(p)), top, hurt: hp - T.P.hp, on: T.G.drugs.trip.on }; }, save);
    t.eq([r.n, r.foe, r.hurt, r.on], [2, false, 0, false], 'both of them, and only them'); t.more(r.top, 0.5, 'hop');
  },
  async 'only two markets sell it, and it can be mixed, sold and thrown like the rest'(t) {
    const r = await t.game(async (T, save) => { const G = T.G, o = {}; await T.fresh({ save }); G.trade.bag = null; G.save.stash = {}; for (const h of ['park', 'beach', 'mid', 'docks']) { G.trade.sheet(h); o[h] = [...document.querySelectorAll('#sheet .ware b')].some((b) => /^Toad/.test(b.textContent)); G.ui.close(); } G.save.stash = { toad: 2 }; G.trade.sheet('mid'); const w = [...document.querySelectorAll('#sheet .ware')].find((d) => /^Toad/.test(d.textContent)); o.mid2 = [...w.querySelectorAll('button')].map((b) => b.firstChild.textContent); G.ui.close(); return o; }, save).catch((e) => ({ e: String(e) }));
    t.eq([r.park, r.beach, r.mid, r.docks, r.mid2], [true, true, false, false, ['Sell 2']], JSON.stringify(r));
  },
  async 'it is cheap: a handful of draw calls and a blink of time'(t) {
    const r = await t.game(async (T, save) => { const G = T.G, o = {}, X = G.drugs.trip; for (const k of [null, 'zoo', 'ducks', 'sea', 'candy', 'toon', 'eyes', 'moon']) { await T.fresh({ nocops: true, god: true, crowd: true, traffic: true, save, x: 22, z: 22, seed: 4 }); if (k) { X.order = [k]; G.drugs.take('toad'); X.todo = []; } await T.run(4); T.draw(); const n = G.gfx.renderer.info.render.calls; let ms = 0; for (let i = 0; i < 60; i++) { const a = performance.now(); X.update(1 / 60); X.draw(1 / 60); ms += performance.now() - a; } o[k || 'sober'] = [n, +(ms / 60).toFixed(3)]; } return o; }, save);
    for (const k in r) if (k !== 'sober') { t.less(r[k][0] - r.sober[0], 26, `${k}: draw calls`); t.less(r[k][1], 1.2, `${k}: milliseconds`); } t.note(Object.entries(r).map(([k, [n, ms]]) => `${k} ${n} calls ${ms} ms`).join(', '));
  },
};
