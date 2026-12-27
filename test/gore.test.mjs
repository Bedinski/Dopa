export const title = 'Gore: people come apart one piece at a time';

export default {
  async 'a pistol takes an arm, then a leg, long before anybody dies'(t) {
    const r = await t.game(async (T) => {
      await T.fresh({ guns: { pistol: 50 }, nocops: true, ctl: 'full' }); const p = T.foe({ hp: 60, d: 5, a: 3.1 }), log = []; p.stun = 99;
      for (let i = 0; i < 6 && !p.dead; i++) { T.hit(p, 'gun', 10); log.push([T.cut(p).length, p.dead]); await T.run(0.3); } return { log, cut: T.cut(p), lame: p.lame, gibbed: !!p.gibbed };
    });
    t.eq(r.log.map((q) => q[0]).slice(0, 2), [0, 0], 'light wounds take nothing off'); t.ok(r.cut[0].startsWith('arm'), 'the first part to go is an arm'); t.ok(r.cut.some((k) => k.startsWith('leg')), 'then a leg'); t.ok(!r.gibbed, 'bullets do not blow people up');
  },
  async 'losing the gun arm drops the gun, losing a leg means crawling, and stumps bleed out as your kill'(t) {
    const r = await t.game(async (T) => {
      await T.fresh({ guns: { pistol: 50 }, nocops: true, god: true, ctl: 'full' }); let dis = null; for (let i = 0; i < 12 && !dis; i++) { const p = T.foe({ hp: 60, d: 6, a: 3 + i * 0.1 }); T.hit(p, 'gun', 25); if (T.cut(p)[0] === 'armR') dis = [p.w, T.s.pickups.some((q) => q.kind === 'ammo')]; else T.s.removePed(p); }
      await T.fresh({ guns: { pistol: 50 }, nocops: true, god: true, ctl: 'full' }); const p = T.foe({ hp: 60, d: 6, a: 3 }), k0 = T.G.save.stats.kills; T.hit(p, 'gun', 25); await T.run(0.4); T.hit(p, 'gun', 18); await T.run(0.6); const x = [p.x, p.z], lame = p.lame, flat = p.actor.root.rotation.x; await T.run(1.4); const went = Math.hypot(p.x - x[0], p.z - x[1]), secs = await T.until(() => p.dead, 15); return { dis, lame, flat, went, secs, kills: T.G.save.stats.kills - k0, how: p.last.kind };
    });
    t.eq(r.dis, ['fists', true], 'gun arm off: unarmed, gun on the ground'); t.ok(r.lame, 'leg off: down'); t.more(r.flat, 1.2, 'lying flat'); t.less(r.went, 4, 'a crawl, not a run'); t.ok(r.secs !== null, 'bleeds out'); t.eq([r.kills, r.how], [1, 'bleed'], 'counts as yours');
  },
  async 'a shotgun up close, a blast and a fast car: parts first, explosion last'(t) {
    const r = await t.game(async (T) => {
      const out = {}; for (const [k, o] of [['shotgun', { near: true }], ['blast', {}], ['car', { d: 24 }]]) { out[k] = []; for (let i = 0; i < 8; i++) { await T.fresh({ nocops: true, god: true, ctl: 'full', seed: i * 7 + 1 }); const p = T.foe({ d: 7, a: 3 }); T.hit(p, k, 400, o); const first = [T.cut(p).length, !!p.gibbed]; let t = 0; const steps = [first[0]]; while (t < 1.2 && !p.gibbed) { await T.run(1 / 30); t += 1 / 30; const n = T.cut(p).length; if (n !== steps.at(-1)) steps.push(n); } out[k].push({ first, steps, end: p.gibbed ? +t.toFixed(2) : null }); } } return out;
    });
    for (const k in r) { t.ok(r[k].every((q) => q.first[0] === 1 && !q.first[1]), `${k}: one part goes first and nobody is gone at once`); t.ok(r[k].every((q) => q.steps.length > 1), `${k}: more follow one by one`); t.ok(r[k].some((q) => q.end > 0.3), `${k}: some end in an explosion, a moment later`); }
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
};
