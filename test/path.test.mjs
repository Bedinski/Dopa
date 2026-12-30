export const title = 'Finding the way: nobody runs against a wall';

export default {
  async 'somebody who is after you comes around the container, and so do you when you tap them'(t) {
    const r = await t.game(async (T) => {
      const o = {}, G = T.G, P = T.P, s = T.s; await T.fresh({ nocops: true, god: true, x: 70, z: 161, seed: 3, guns: { pistol: 90 }, w: 'pistol' });
      const p = T.foe({ d: 11, a: 0, w: 'shotgun', hp: 900 }); p.x = 72; p.z = 172; p.alert = true; o.wall = !s.los(P.x, P.z, p.x, p.z); o.comes = await T.until(() => s.los(P.x, P.z, p.x, p.z), 9);
      await T.fresh({ nocops: true, god: true, x: 72, z: 161, seed: 3, guns: { pistol: 90 }, w: 'pistol' }); const q = T.foe({ d: 11, a: 0, w: 'pistol', hp: 900 }); q.x = 72; q.z = 172; q.stun = 99; s.reach; G.hunt = q; G.huntT = s.t + 20; o.go = await T.until(() => s.los(P.x, P.z, q.x, q.z), 9);
      await T.fresh({ nocops: true, god: true, x: 72, z: 161, seed: 3 }); G.errand = { kind: 'ground', x: 72, z: 173, t: s.t }; await T.until(() => !G.errand, 9); o.left = Math.hypot(P.x - 72, P.z - 173); return o;
    });
    t.ok(r.wall, 'there is a container in between'); t.ok(r.comes !== null, 'they come around it'); t.ok(r.go !== null, 'you go around it to whoever you picked'); t.less(r.left, 0.9, 'and to the spot you tapped');
  },
  async 'from every street corner to the middle of every block that has one, without getting stuck'(t) {
    const r = await t.game(async (T) => {
      const s = T.s, N = s.paths, bad = []; let n = 0; await T.fresh({ nocops: true }); const { makeRng } = await import('/src/util.js'), rng = makeRng(9);
      while (n < 160) { const x = rng.range(-215, 250), z = rng.range(-215, 235), a = rng() * 6.28, d = rng.range(9, 30), X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (![[x, z], [X, Z]].every(([u, v]) => N.free(Math.floor(u + 256), Math.floor(v + 256)) && !s.hitStatic(u, v, 0.4))) continue; const f = N.field(X, Z), i = Math.floor(x + 256) - f.i + 40, j = Math.floor(z + 256) - f.j + 40; if (f.d[j * 81 + i] < 0 || f.d[j * 81 + i] > 90) continue; n++; s.t += 1; const p = { x, z, r: 0.34, y: 0, h: 0 }; let k = 0; while (k++ < 900 && Math.hypot(p.x - X, p.z - Z) > 0.7) { s.t += 1 / 30; s.goTo(p, X, Z, 5.4, 1 / 30); s.moveFoot(p, 1 / 30); } if (k >= 900) bad.push([x, z, X, Z, p.x, p.z].map((v) => +v.toFixed(1))); }
      return { n, bad };
    });
    t.note(`${r.n} walks across the city, ${r.bad.length} stuck`); t.eq(r.bad, [], 'everybody arrives');
  },
  async 'a crowd that is after you costs next to nothing'(t) {
    const r = await t.game(async (T) => {
      const s = T.s, P = T.P, N = s.paths; await T.fresh({ nocops: true, god: true, x: 70, z: 161, seed: 3 }); for (let i = 0; i < 14; i++) { const p = T.foe({ d: 14, a: 0, w: 'fists', hp: 900 }); p.x = 58 + i * 1.6; p.z = 173 + (i % 3); p.alert = true; }
      const f0 = N.floods, L = s.peds.filter((p) => p.role === 'gang'); let ms = 0; for (let i = 0; i < 300; i++) { s.t += 1 / 60; P.x = 70 + Math.sin(i / 40) * 4; const t0 = performance.now(); for (const p of L) N.to(p, P.x, P.z); ms += performance.now() - t0; }
      const a = N.floods - f0; await T.fresh({ nocops: true, x: 6, z: 21 }); const f1 = N.floods, q = T.man({ d: 12, a: 1.57 }); for (let i = 0; i < 200; i++) { s.t += 1 / 60; N.to(q, P.x, P.z); } return { a, ms: ms / 300, open: N.floods - f1 };
    });
    t.note(`14 people, 5 seconds: ${r.a} searches, ${r.ms.toFixed(3)} ms a frame`); t.less(r.a, 16, 'one search for everybody, a few times a second at most'); t.less(r.ms, 0.6, 'cheap'); t.eq(r.open, 0, 'a free street needs no search at all');
  },
};
