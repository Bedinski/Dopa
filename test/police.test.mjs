export const title = 'Police: slow to come, possible to lose';

export default {
  async 'nobody sees it, nobody calls; small stuff in public never brings cops at once'(t) {
    const r = await t.game(async (T) => { await T.fresh({}); T.s.crime(4.5, 'x', true); const alone = T.s.heat; T.civ({ d: 6 }); T.s.crime(4.5, 'x', true); const seen = [T.s.heat, T.s.stars]; T.s.setHeat(0); for (let i = 0; i < 3; i++) T.s.crime(1.5); const petty = T.s.stars; T.s.setHeat(0); T.s.crime(14, 'x'); return { alone, seen, petty, cop: T.s.stars }; });
    t.eq(r.alone, 0, 'no witness, no heat'); t.more(r.seen[0], 0, 'a witness counts'); t.eq([r.seen[1], r.petty], [0, 0], 'but one small thing is no star'); t.more(r.cop, 0, 'something serious is');
  },
  async 'a first minute of ordinary trouble leaves you alive'(t) {
    const r = await t.game(async (T) => { const { roadC } = await import('/src/city.js'), out = []; for (const seed of [1, 2, 3]) { await T.fresh({ traffic: true, crowd: true, seed, x: roadC(3) + 6, z: -90 }); const c = T.s.addCar('sedan', roadC(3) + 2.4, -90, 0, { role: 'left' }); T.s.enterCar(c); T.stick(0); let stars = 0; await T.run(8, 1 / 30, () => { stars = Math.max(stars, T.s.stars); }); T.stick(null); await T.run(22, 1 / 30, () => { stars = Math.max(stars, T.s.stars); }); out.push({ stars, dead: T.P.dead, m: T.G.m }); } return out; }); for (const q of r) { t.ok(!q.dead && q.m === 'play', 'alive'); t.less(q.stars, 2, 'at most one star for crashing about'); }
  },
  async 'break the line of sight and they forget you'(t) {
    const r = await t.game(async (T) => { const o = []; for (const st of [1, 3, 5]) { await T.fresh({ god: true }); const at = [0, 11, 49, 116][[0, 1, 3, 5].indexOf(st)]; T.s.setHeat(at); await T.run(0.1); const s0 = T.s.stars; const secs = await T.until(() => T.s.stars === 0, 60, 1 / 15, () => { for (const c of T.s.cars.slice()) if (c.role === 'cop') T.s.removeCar(c); for (const p of T.s.peds.slice()) if (p.role === 'cop') T.s.removePed(p); T.s.copT = 9; if (T.s.heli) { T.s.heli.x = 900; } }); o.push([s0, secs]); } return o; });
    t.eq(r.map((q) => q[0]), [1, 3, 5], 'the stars asked for'); for (const [n, secs] of r) t.ok(secs !== null && secs < 5 + n * 5, `${n} stars gone in ${secs}s`); t.less(r[0][1], r[2][1], 'five take longer than one');
  },
  async 'a chase: cars come, more with more stars, and nobody materialises on top of you'(t) {
    const r = await t.game(async (T) => { const o = {}; for (const [k, h] of [[1, 12], [4, 80]]) { await T.fresh({ god: true, x: -10, z: -12, seed: 3 }); T.s.setHeat(h); const seen = new Set(); let near = 1e9; await T.run(14, 1 / 30, () => { for (const c of T.s.cars) if (c.role === 'cop' && !seen.has(c)) { seen.add(c); if (!c.block) near = Math.min(near, T.dist(c)); } T.s.unseen = 0; T.s.evade = 0; }); o[k] = { n: seen.size, near: Math.round(near) }; } return o; });
    t.more(r[1].n, 0, 'one star sends somebody'); t.more(r[4].n, r[1].n, 'four send more'); t.more(Math.min(r[1].near, r[4].near), 24, 'they drive in from out of sight');
  },
  async 'arrest takes a moment and you can break free; giving up costs the cash'(t) {
    const r = await t.game(async (T) => { await T.fresh({ seed: 2 }); T.s.setHeat(12); T.s.dirty = 500; const c = T.cop({ d: 1.6, w: 'fists' }); const began = await T.until(() => T.s.busting > 0.15, 12, 1 / 30, () => { T.s.unseen = 0; T.s.evade = 0; }); const mid = T.s.busting; T.P.x += 25; await T.run(3); const free = T.s.busting < mid && T.G.m === 'play'; void c; T.G.down('busted'); await T.run(0.1); const m = T.G.m; await T.real(() => T.G.m === 'play' && !T.G.busy, 9000); return { began, mid, free, m, dirty: T.s.dirty, stars: T.s.stars }; });
    t.ok(r.began !== null, `an arrest starts (${r.began}s)`); t.less(r.mid, 0.6, 'and is not instant'); t.ok(r.free, 'running works'); t.eq([r.m, r.dirty, r.stars], ['dead', 0, 0], 'busted: dirty cash gone, stars gone');
  },
  async 'badges on the ground and killing cops do what you think'(t) {
    const r = await t.game(async (T) => { await T.fresh({ god: true }); T.s.setHeat(30); const a = T.s.stars; T.s.drop('bribe', T.P.x, T.P.z, 1); await T.run(0.4); const b = T.s.stars; await T.fresh({ god: true }); T.s.setHeat(12); const s0 = T.s.stars; for (let i = 0; i < 4; i++) { T.s.killPed(T.cop({ d: 5, a: i }), T.P); T.s.crime(14); } await T.run(0.2); return { a, b, s0, s1: T.s.stars }; }); t.eq(r.b, r.a - 1, 'a badge takes a star'); t.more(r.s1, r.s0, 'dead cops add some');
  },
};
