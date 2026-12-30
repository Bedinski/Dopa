export const title = 'Gore: people come apart one piece at a time';

export default {
  async 'a pistol leaves people in one piece: they go down, and stay whole'(t) {
    const r = await t.game(async (T) => { let cut = 0, blown = 0, down = 0, n = 0; for (let i = 0; i < 24; i++) { await T.fresh({ guns: { pistol: 50 }, nocops: true, ctl: 'full', seed: i + 1 }); const p = T.foe({ hp: 60, d: 5, a: 3.1 }); p.stun = 99; for (let k = 0; k < 9 && !p.dead && !p.lame; k++) { T.hit(p, 'gun', 13); await T.run(0.1); n++; } cut += T.cut(p).length > 0; blown += !!p.gibbed; down += !!p.lame && !p.dead; } return { cut, blown, down, n: n / 24 }; });
    t.less(r.cut, 7, 'of twenty four lose a part'); t.eq(r.blown, 0, 'nobody blows up'); t.more(r.down, 9, 'go down alive'); t.more(r.n, 4, 'shots each'); t.note(`${r.n.toFixed(1)} shots, ${r.down} down alive, ${r.cut} lost a part`);
  },
  async 'a shotgun up close takes parts one at a time: arm gone, gun gone; leg gone, crawling; and stumps bleed out as your kill'(t) {
    const r = await t.game(async (T) => {
      let dis = null, leg = null; for (let i = 0; i < 60 && !(dis && leg); i++) { await T.fresh({ guns: { shotgun: 50 }, nocops: true, god: true, ctl: 'full', seed: i + 1 }); const p = T.foe({ hp: 60, d: 5, a: 3.9 }), k0 = T.G.save.stats.kills; T.hit(p, 'shotgun', 30, { near: true }); if (p.dead) continue; const c = T.cut(p)[0]; if (c === 'armR') dis ||= [p.w, T.s.pickups.some((q) => q.kind === 'ammo')]; if (c?.startsWith('arm')) { await T.run(0.3); T.hit(p, 'shotgun', 16, { near: true }); } if (p.dead || leg || !T.cut(p).some((q) => q.startsWith('leg'))) continue; await T.run(1.6); const x = [p.x, p.z], lame = p.lame, flat = T.high(p); if (flat > 0.6 || p.dead) continue; await T.run(1.4); const went = Math.hypot(p.x - x[0], p.z - x[1]), secs = await T.until(() => p.dead, 15); leg = { lame, flat, went, secs, kills: T.G.save.stats.kills - k0, how: p.last.kind }; } return { dis, leg };
    });
    t.eq(r.dis, ['fists', true], 'gun arm off: unarmed, gun on the ground'); t.ok(r.leg?.lame, 'leg off: down'); t.less(r.leg.flat, 0.6, 'lying flat'); t.less(r.leg.went, 4, 'a crawl, not a run'); t.ok(r.leg.secs !== null, 'bleeds out'); t.eq([r.leg.kills, r.leg.how], [1, 'bleed'], 'counts as yours');
  },
  async 'a shotgun up close, a blast and a car at full speed: parts first, explosion last'(t) {
    // a shotgun blows somebody up about one time in eight, so it takes many tries to be sure of seeing it
    const r = await t.game(async (T) => {
      const out = {}; for (const [k, o] of [['shotgun', { near: true }], ['blast', {}], ['car', { d: 33 }]]) { out[k] = []; for (let i = 0, n = k === 'shotgun' ? 48 : 14; i < n; i++) { await T.fresh({ nocops: true, god: true, ctl: 'full', seed: i * 7 + 1 }); const p = T.foe({ d: 7, a: 3 }); T.hit(p, k, 400, o); const first = [T.cut(p).length, !!p.gibbed]; let t = 0; const steps = [first[0]]; while (t < 1.2 && !p.gibbed) { await T.run(1 / 30); t += 1 / 30; const n = T.cut(p).length; if (n !== steps.at(-1)) steps.push(n); } out[k].push({ first, steps, end: p.gibbed ? +t.toFixed(2) : null }); } } return out;
    });
    for (const k in r) { t.ok(r[k].every((q) => q.first[0] === 1 && !q.first[1]), `${k}: one part goes first and nobody is gone at once`); t.ok(r[k].some((q) => q.steps.length > 1), `${k}: more follow one by one`); t.ok(r[k].some((q) => q.end > 0.3), `${k}: some end in an explosion, a moment later`); }
    t.ok(r.blast.every((q) => q.end), 'explosives always finish the job'); t.ok(r.shotgun.some((q) => !q.end), 'a shotgun only sometimes');
  },
  async 'elites, crew and tame gore keep everything attached while alive'(t) {
    const r = await t.game(async (T) => { await T.fresh({ nocops: true, god: true, ctl: 'full' }); const e = T.foe({ hp: 100, elite: 'wild', a: 3 }); T.hit(e, 'gun', 80); T.G.gore.k = 0.3; const p = T.foe({ hp: 60, a: 2 }); T.hit(p, 'gun', 40); const q = T.foe({ hp: 20, a: 1 }); T.hit(q, 'blast', 90); await T.run(1); T.G.gore.k = 1; return [T.cut(e).length, T.cut(p).length, T.cut(q).length, !!q.gibbed, q.dead]; });
    t.eq(r, [0, 0, 0, false, true], 'nothing comes off');
  },
  async 'used bodies come back whole'(t) {
    const r = await t.game(async (T) => { await T.fresh({ nocops: true, god: true, ctl: 'full' }); for (let i = 0; i < 6; i++) { const p = T.foe({ a: i, d: 5 }); T.hit(p, 'shotgun', 300, { near: true }); } await T.run(1.2); await T.fresh({}); let bad = 0; for (let i = 0; i < 70; i++) { const a = T.civ({ d: 3 + i * 0.2, a: i }).actor; if (Object.keys(a.cut).length || a.root.rotation.x) bad++; for (const b of ['Head', 'UpperArmL', 'UpperArmR', 'LowerLegL', 'LowerLegR']) if (a.bones[b].scale.x < 0.9) bad++; } return bad; });
    t.eq(r, 0, 'missing parts on recycled people');
  },
  async 'every combination of missing arms and legs has its own way of carrying on'(t) {
    const r = await t.game(async (T) => {
      const B = { 1: 'armL', 2: 'armR', 4: 'legL', 8: 'legR' }, { WAYS } = await import('/src/maim.js'), o = {}, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      for (let m = 1; m < 16; m++) {
        await T.fresh({ nocops: true, god: true, seed: 5, guns: { pistol: 9 } }); const p = T.foe({ d: 4, a: 1, hp: 60 }); T.G.sim.assist = 0; for (const b of [1, 2, 4, 8]) if (m & b) { T.G.gore.sever(p, B[b], 0.5, 0.5, 5); T.s.lost(p, B[b], T.P); } p.rout = false; const keep = p.bleed, hp = p.hp; p.bleed = 0; p.hp = 9999; await T.run(0.8); await T.until(() => !p.fall && !(p.upT > 0), 6);
        const d0 = T.dist(p), q = { id: WAYS[m].id, w0: p.w, far: 0, turn: 0, roll: 0, up: 0, back: 0, life: hp / keep, tame: !!p.tame, shots: T.s.shots?.length }; let x = p.x, z = p.z, h = p.h, rr = p.actor.rig.rotation.y, flat = 0, n = 0; const hist = [];
        await T.run(5, 1 / 30, () => { const dx = p.x - x, dz = p.z - z, st = Math.hypot(dx, dz); q.far += st; q.turn += Math.abs(wrap(p.h - h)); q.roll += Math.abs(wrap(p.actor.rig.rotation.y - rr)); if (st > 0.004 && Math.cos(Math.atan2(dx, dz) - p.h) < -0.5) q.back++; if (p.fall || p.lie > 0.5) flat++; n++; x = p.x; z = p.z; h = p.h; rr = p.actor.rig.rotation.y; void hist; });
        q.flat = flat / n; q.d = T.dist(p) - d0; q.w = p.w; q.left = p.actor.gunM?.parent === p.actor.bones.WristL; q.snag = T.P.snag !== undefined && T.s.t - T.P.snag < 3; q.bad = !Number.isFinite(p.x + p.z + p.actor.root.position.y); o[m] = q; p.hp = 1; p.bleed = 3; await T.run(1.2); q.dead = !!p.dead; q.still = p.actor.root.position.y;
        T.P.snag = undefined;
      } return o;
    });
    const L = Object.values(r); t.eq(new Set(L.map((q) => q.id)).size, 15, 'fifteen different ways'); for (const m in r) { const q = r[m]; t.ok(!q.bad, `${q.id}: still a real place`); t.ok(q.dead, `${q.id}: bleeds out`); t.more(q.life, 5, `${q.id}: time enough to be seen`); t.less(q.life, 20, `${q.id}: but not all day`); }
    t.ok(r[2].left && r[2].w === 'pistol', 'gun arm gone: a spare gun in the other hand'); t.ok(r[1].w === 'pistol' && !r[1].tame, 'left arm gone: still shooting'); t.more(r[3].turn, 4, 'no arms: running in circles'); t.more(r[3].far, 9, 'and running'); t.less(r[4].flat, 0.75, 'left leg gone: hops as well as falls'); t.more(r[8].back, 20, 'right leg gone: shuffles away backwards, facing you'); t.more(r[8].d, 0.5, 'away from you');
    for (const m of [12, 6, 9, 7, 13]) { t.more(r[m].far, 0.5, `${r[m].id}: gets somewhere`); t.less(r[m].far, 8, `${r[m].id}: slowly`); } t.more(r[5].roll, 6, 'left side gone: rolls away'); t.more(r[10].turn, 6, 'right side gone: round and round'); t.less(r[14].d, -0.3, 'only a left arm: comes for your ankle'); t.less(r[15].far, 0.4, 'nothing left: going nowhere'); for (const m of [3, 6, 7, 10, 11, 15]) t.ok(r[m].tame, `${r[m].id}: no longer worth a bullet`); for (const m of [4, 8, 9, 12]) t.ok(!r[m].tame && r[m].w === 'pistol', `${r[m].id}: still has the gun, still dangerous`);
    t.note(L.map((q) => `${q.id} ${q.far.toFixed(1)} m`).join(', '));
  },
  async 'one shot can end three ways: a body part, a wound that slows them, or a last few steps without a head'(t) {
    const r = await t.game(async (T) => {
      const o = { ache: {}, walk: 0, knees: 0, n: 0, far: 0 }; for (let i = 0; i < 14; i++) { await T.fresh({ nocops: true, god: true, seed: i + 1, ctl: 'full' }); const p = T.foe({ hp: 90, d: 6, a: 3, w: 'fists' }); T.hit(p, 'gun', 24); if (p.ache) o.ache[p.ache] = 1; await T.run(0.2); }
      for (let i = 0; i < 14; i++) { await T.fresh({ nocops: true, god: true, seed: i + 1, ctl: 'full' }); const p = T.foe({ hp: 30, d: 6, a: 3 }); T.hit(p, 'gun', 99, i % 2 === 0 ? { aimed: 'head' } : {}); if (T.cut(p).includes('head')) o.n++; const x = p.x, z = p.z; if (p.reel) o[p.reel.how || p.reel] = (o[p.reel.how || p.reel] || 0) + 1; await T.run(2.4); if (p.dead) o.far = Math.max(o.far, Math.hypot(p.x - x, p.z - z)); } return o;
    });
    t.more(Object.keys(r.ache).length, 1, 'more than one kind of wound'); t.more(r.walk, 0, 'a headless body takes a few steps'); t.more(r.knees, 0, 'some drop to their knees first'); t.less(r.far, 6, 'nobody walks off for good');
  },
};
