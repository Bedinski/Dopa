export const title = 'Movement: real walks, planted feet, guns that point where they aim, falls that come to rest';
export const weight = 2;

export default {
  async 'every way of moving the game asks for was recorded'(t) {
    const r = await t.game(async (T) => { const have = Object.keys(T.G.people.moves.takes), src = await (await fetch('/src/gait.js')).text(), rows = src.split('\n').filter((l) => /^(const (MEN|RUNS|MOOD|DO|ACT)\b|  corner:)/.test(l)); return { have: have.length, rows: rows.length, gone: [...new Set(rows.flatMap((l) => l.match(/'[a-z0-9]+'/g)))].map((q) => q.slice(1, -1)).filter((q) => !have.includes(q)) }; });
    t.eq(r.rows, 6, 'tables read'); t.eq(r.gone, [], 'nothing missing'); t.more(r.have, 60, 'takes'); t.note(`${r.have} takes`);
  },
  async 'feet stay where they are put down: walking, running, and turning on the spot'(t) {
    const r = await t.game(async (T) => {
      const o = {}, foot = (p) => ['FootL', 'FootR', 'ToeL', 'ToeR'].map((b) => { const e = p.actor.bones[b].matrixWorld.elements; return [e[12], e[13] - p.y - (b[0] === 'F' ? 0.125 : 0), e[14]]; }), P = T.P; // the ankle stands an eighth of a metre above the heel
      const watch = async (secs, each) => { const sp = []; let last = null, all = 0, low = 9, high = -9; await T.run(secs, 1 / 60, () => { each?.(); P.actor.root.updateMatrixWorld(true); const f = foot(P); if (last) { const v = f.map((q, i) => Math.hypot(q[0] - last[i][0], q[2] - last[i][2]) * 60); const down = f.map((q, i) => (Math.max(q[1], last[i][1]) < 0.05 ? v[i] : 99)), s = Math.min(...down); if (s < 99) sp.push(s); all++; } const y = Math.min(...f.map((q) => q[1])); low = Math.min(low, y); high = Math.max(high, y); last = f; }); sp.sort((a, b) => a - b); return [+(sp[sp.length >> 1] ?? 99).toFixed(2), +low.toFixed(3), +high.toFixed(3), +(sp.length / all).toFixed(2)]; }; // half the time or more: a foot that swings low over the ground is not one that stands on it
      for (const [k, m] of [['stroll', 0.3], ['walk', 0.45], ['run', 1]]) { await T.fresh({ nocops: true, x: 60, z: 10 }); T.stick(0, m); await T.run(0.8); o[k] = [...await watch(1.6), +Math.hypot(P.vx, P.vz).toFixed(2)]; T.stick(null); }
      await T.fresh({ nocops: true, x: 60, z: 10 }); await T.run(1); o.stand = await watch(2); const a = foot(P); P.h += 0.4; await T.run(0.1); P.actor.root.updateMatrixWorld(true); const b = foot(P); o.plant = Math.max(...a.map((q, i) => Math.hypot(q[0] - b[i][0], q[2] - b[i][2]))); o.yaw = P.actor.move.yaw; P.h += 1.4; await T.run(0.8); o.after = P.actor.move.yaw; return o;
    });
    for (const k of ['stroll', 'walk', 'run']) { t.more(r[k][4], 0.8, `${k}: moving`); t.more(r[k][3], k === 'run' ? 0.25 : 0.5, `${k}: a foot is on the ground that share of the time`); t.less(r[k][0], r[k][4] * 0.27, `${k}: the foot on the ground hardly moves`); t.more(r[k][1], -0.05, `${k}: no foot in the ground`); } t.note(JSON.stringify(r)); t.less(r.stand[0], 0.06, 'standing: still'); t.less(r.plant, 0.08, 'the chest turns first'); t.less(r.yaw, -0.25, 'and the legs stay behind'); t.less(Math.abs(r.after), 0.35, 'until they step round');
  },
  async 'a gun points where it is aimed, at rest and on the run'(t) {
    const r = await t.game(async (T) => {
      const o = {}, P = T.P, v = P.actor.root.position.clone(), w = v.clone(); for (const g of ['pistol', 'smg', 'shotgun', 'launcher']) for (const a of [null, 0, 1.6, 3.1]) { await T.fresh({ nocops: true, god: true, guns: { [g]: 90 }, w: g, x: 60, z: 10, ctl: 'full' }); const f = T.foe({ d: 9, a: 0, hp: 9999 }); f.stun = 99; let worst = 0, n = 0; await T.run(1.6, 1 / 60, () => { P.hunt = f; P.outT = T.s.t + 9; P.aimT = 1; T.stick(a, 1); if (++n < 50) return; P.actor.root.updateMatrixWorld(true); P.actor.tip(v); P.actor.bones.WristR.getWorldPosition(w); worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(Math.atan2(v.x - w.x, v.z - w.z) - P.h), Math.cos(Math.atan2(v.x - w.x, v.z - w.z) - P.h)))); }); T.stick(null); o[`${g} ${a}`] = +worst.toFixed(2); } return o;
    });
    t.note(JSON.stringify(r)); for (const k in r) t.less(r[k], 0.45, k);
  },
  async 'whoever goes down ends up lying down, in the street and not in it, and lies still for free'(t) {
    const r = await t.game(async (T) => {
      const o = { n: 0, up: 0, deep: 0, late: 0, far: 0, moved: 0 }, K = ['gun', 'fists', 'shotgun', 'car', 'gun', 'blast'], O = ['tee', 'bob', 'cap', 'dress', 'jacket'], B = ['Head', 'Chest', 'Body', 'LowerLegL', 'LowerLegR', 'WristL', 'WristR'];
      for (let i = 0; i < 40; i++) { await T.fresh({ nocops: true, god: true, seed: i + 1, x: 60, z: 30 }); T.G.gore.k = 0; const p = T.civ({ hp: 20, d: 2 + (i % 2), a: i * 0.7, outfit: O[i % 5] }); p.h = i * 1.3; await T.run(0.2); const x = p.x, z = p.z; T.hit(p, K[i % 6], 90); if (!p.dead || p.gibbed) continue; const s = await T.until(() => p.fall?.still || p.gibbed || p.gone, 5); if (p.gibbed || p.gone) continue; o.n++; if (s === null) o.late++; await T.run(0.4); p.actor.root.updateMatrixWorld(true); const y = B.map((b) => p.actor.bones[b].matrixWorld.elements[13] - p.y); if (T.high(p) > 0.75) o.up++; o.deep = Math.min(o.deep, ...y); o.far = Math.max(o.far, Math.hypot(p.x - x, p.z - z)); const q = p.fall.p.slice(); await T.run(0.5); o.moved += q.some((k, j) => k !== p.fall.p[j]); } return o;
    });
    t.note(JSON.stringify(r)); t.more(r.n, 25, 'bodies'); t.eq([r.late, r.moved], [0, 0], 'all of them come to rest and stay there'); t.less(r.up, 3, 'and lie down'); t.more(r.deep, -0.2, 'nothing sinks'); t.less(r.far, 9, 'nobody flies off');
  },
  async 'knocked down is not knocked out: people get up again, and so do you, sooner if you want to'(t) {
    const r = await t.game(async (T) => {
      const o = { n: 0, secs: [], stand: 0 }; for (let i = 0; i < 10; i++) { await T.fresh({ nocops: true, god: true, seed: i + 1 }); const p = T.civ({ d: 3, a: i }); p.h = i; await T.run(0.2); p.last = { t: T.s.t, kind: 'fists', dx: Math.sin(i * 2), dz: Math.cos(i * 2) }; T.s.knockdown(p); await T.run(0.8); const low = T.high(p); const s = await T.until(() => !p.fall && !(p.upT > 0), 9); o.n += low < 0.9; o.secs.push(s); await T.run(0.6); o.stand += T.high(p) > 1.1 && Math.abs(p.actor.root.rotation.x) < 0.01; }
      const P = T.P, you = async (push) => { await T.fresh({ nocops: true, god: true }); P.fly = true; P.vy = 5; P.vx = 3; await T.run(1); const t0 = T.s.t; return T.until(() => !P.fall && !(P.upT > 0) && !P.fly, 9, 1 / 30, () => { if (push) T.stick(1, 1); }).then((v) => { T.stick(null); return v === null ? 99 : +(T.s.t - t0).toFixed(2); }); }; o.you = await you(false); o.push = await you(true); await T.run(0.8); o.at = T.high(P); return o;
    });
    t.note(JSON.stringify(r)); t.more(r.n, 7, 'really go down'); t.more(r.stand, 8, 'and they stand again'); t.less(Math.max(...r.secs), 6, 'seconds at most'); t.less(r.you, 3.4, 'you: quick'); t.less(r.push, r.you, 'pushing the stick is quicker'); t.more(r.at, 1.1, 'on your feet');
  },
  async 'a street full of moving people costs little'(t) {
    const r = await t.game(async (T) => { await T.fresh({ nocops: true, crowd: true, x: 60, z: 30 }); const L = T.s.peds.filter((p) => p.actor.root.visible), n = Math.max(1, L.length); let a = performance.now(); for (let k = 0; k < 200; k++) for (const p of L) p.actor.move.update(1 / 60); const walk = (performance.now() - a) / 200 / n; const p = T.civ({ d: 2 }); await T.run(0.1); T.s.knockdown(p); const F = p.fall; a = performance.now(); let k = 0; for (; k < 60; k++) { F.still = false; F.t = 0.5; F.step(1 / 60); } return { n, walk: +walk.toFixed(3), fall: +((performance.now() - a) / k).toFixed(3) }; });
    t.note(`${r.n} people, ${r.walk} ms each, ${r.fall} ms for one that falls`); t.less(r.walk, 0.12, 'milliseconds a person'); t.less(r.fall, 0.6, 'milliseconds a fall');
  },
};
