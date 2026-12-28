export const title = 'Combat: guns, fists, enemies, and staying alive';

export default {
  async 'every gun kills at its own range, and the best one is picked for you'(t) {
    const r = await t.game(async (T) => { const o = {}; for (const [k, d] of [['pistol', 14], ['smg', 14], ['shotgun', 6], ['launcher', 16]]) { await T.fresh({ guns: { [k]: 60 }, w: k, nocops: true, god: true }); const p = T.foe({ d, hp: 60, w: 'fists' }); p.stun = 99; T.G.pin = k; const secs = await T.until(() => p.dead, 12, 1 / 30, (i) => { const I = T.G.input; if (k !== 'launcher' || T.s.t * 2 % 1 < 0.6) I.held.fire = 1; else if (I.held.fire) { delete I.held.fire; I.up = true; } }); delete T.G.input.held.fire; await T.run(0.1); o[k] = { secs, used: 60 - T.P.guns[k] }; } T.G.pin = null; await T.fresh({ guns: { pistol: 50, smg: 200, shotgun: 30 }, nocops: true, god: true }); const a = T.foe({ d: 4, hp: 500 }); await T.run(1); o.near = T.P.w; T.s.removePed(a); T.foe({ d: 16, hp: 500 }); await T.run(1.2); o.far = T.P.w; return o; });
    for (const k of ['pistol', 'smg', 'shotgun', 'launcher']) t.ok(r[k].secs !== null && r[k].secs < 9, `${k} kills (${r[k].secs}s, ${r[k].used} rounds)`); t.eq(r.near, 'shotgun', 'shotgun up close'); t.ok(r.far !== 'shotgun', `something longer from afar (${r.far})`);
  },
  async 'somebody pressed right up against you can still be shot'(t) {
    const r = await t.game(async (T) => { const o = {}; for (const w of ['pistol', 'smg', 'shotgun']) for (const d of [0.55, 0.7, 1]) { await T.fresh({ nocops: true, god: true, guns: { [w]: 200 }, w }); const p = T.foe({ d, hp: 60, sp: 0 }); o[`${w} ${d}`] = await T.until(() => p.dead, 5); } return o; }); for (const k in r) t.ok(r[k] !== null && r[k] < 3, `${k} m: dead in under three seconds (${r[k]})`);
  },
  async 'fists: a few punches and a finisher'(t) {
    const r = await t.game(async (T) => { await T.fresh({ nocops: true }); const p = T.foe({ d: 1.4, w: 'fists', hp: 60 }); const secs = await T.until(() => p.dead, 12, 1 / 30, (i) => { if (i % 12 === 0) T.G.input.tapped.fire = true; }); return { secs, hp: T.P.hp / T.P.maxHp, fin: T.G.save.stats.finish || 0 }; }); t.ok(r.secs !== null, `down in ${r.secs}s`); t.more(r.hp, 0.4, 'you win a fist fight');
  },
  async 'enemies warn you before they fire, and a roll avoids it'(t) {
    const r = await t.game(async (T) => { const go = async (roll) => { await T.fresh({ nocops: true, seed: 4 }); for (let i = 0; i < 3; i++) T.foe({ d: 9, a: i * 0.4, hp: 900, cd: 0.4 }); let warned = false; await T.run(9, 1 / 30, () => { const w = T.s.peds.some((p) => p.wind > 0.55); if (T.s.peds.some((p) => p.wind > 0)) warned = true; if (roll && w && !(T.P.roll > 0)) T.G.input.flick = 1.6; }); return { warned, hurt: T.P.maxHp - T.P.hp, dead: T.P.dead }; }; return { stand: await go(false), roll: await go(true) }; });
    t.ok(r.stand.warned, 'a line shows first'); t.more(r.stand.hurt, 15, 'standing still hurts'); t.less(r.roll.hurt, r.stand.hurt * 0.75, 'rolling at the right moment hurts less'); t.note(`nine seconds against three guns: standing ${Math.round(r.stand.hurt)}, rolling ${Math.round(r.roll.hurt)}`);
  },
  async 'aim assist picks the threat, not the bystander, and never through a wall'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 90 }, w: 'pistol', nocops: true, god: true }); const c = T.civ({ d: 4, a: 0.7 }), f = T.foe({ d: 9, a: 0.1, hp: 900 }); await T.run(2.5); const o = { civ: c.hp, foe: f.hp, lock: T.P.lock === f }; const { cellC } = await import('/src/city.js'), i = [1, 2, 3, 4].find((q) => !T.s.los(cellC(q), cellC(4) + 21, cellC(q), cellC(4) - 21)); await T.fresh({ guns: { pistol: 90 }, w: 'pistol', nocops: true, god: true, x: cellC(i), z: cellC(4) + 21 }); T.foe({ x: cellC(i), z: cellC(4) - 21, hp: 900, w: 'fists', alert: false }); await T.run(1); o.wall = T.P.guns.pistol; o.los = T.s.los(T.P.x, T.P.z, cellC(i), cellC(4) - 21); return o; });
    t.eq(r.civ, 40, 'the bystander is fine'); t.less(r.foe, 900, 'the threat is not'); t.ok(r.lock, 'locked on'); t.eq([r.los, r.wall], [false, 90], 'no shots at a building');
  },
  async 'named enemies: tougher, one habit each, better loot'(t) {
    const r = await t.game(async (T) => { const { elite } = await import('/src/loot.js'); const o = []; for (let i = 0; i < 6; i++) { await T.fresh({ guns: { smg: 600 }, w: 'smg', nocops: true, god: true, seed: i + 1 }); const p = T.foe({ ...elite({ hp: 40, w: 'pistol' }, 3), d: 9 }); const bar = await T.until(() => document.querySelector('#foe').className === 'on', 3); const secs = await T.until(() => p.dead, 40, 1 / 30, () => { T.G.input.held.fire = 1; }); delete T.G.input.held.fire; await T.run(0.4); o.push({ k: p.elite, bar: bar !== null, secs, loot: T.s.pickups.some((q) => q.kind === 'item') || Object.keys(T.G.save.gear).length > 0 }); } return o; });
    for (const q of r) { t.ok(q.bar, `${q.k}: name and health on screen`); t.ok(q.secs !== null, `${q.k}: can be killed`); t.more(q.secs, 0.6, `${q.k}: not at once`); t.ok(q.loot, `${q.k}: always drops something`); } t.more(new Set(r.map((q) => q.k)).size, 1, 'more than one habit');
  },
  async 'rampage: fills by killing, then seven seconds of mayhem'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { smg: 600 }, w: 'smg', nocops: true, god: true }); for (let i = 0; i < 12; i++) { T.s.killPed(T.foe({ d: 5, a: i }), T.P); await T.run(0.1); } const full = T.s.rage; T.s.rage = 1; await T.run(0.1); const a0 = T.P.guns.smg; T.foe({ d: 8, hp: 2000 }); T.G.touch?.('rage'); T.s.rampage(); await T.run(2, 1 / 30, () => { T.G.input.held.fire = 1; }); delete T.G.input.held.fire; const on = T.s.rageT > 0, used = a0 - T.P.guns.smg; const secs = await T.until(() => !(T.s.rageT > 0), 12); return { full, on, used, secs }; });
    t.more(r.full, 0.4, 'kills fill it'); t.ok(r.on, 'running'); t.eq(r.used, 0, 'free bullets'); t.ok(r.secs > 2 && r.secs < 8, `and then it ends (${r.secs})`);
  },
  async 'your health comes back when you are left alone; ammo runs dry gracefully'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 3 }, w: 'pistol', nocops: true }); T.P.hp = 30; T.s.hurtT = T.s.t; await T.run(16); const hp = T.P.hp; T.P.guns.pistol = 1; const p = T.foe({ d: 7, hp: 900, w: 'fists' }); p.stun = 9; await T.run(1.5, 1 / 30, () => { T.G.input.held.fire = 1; }); delete T.G.input.held.fire; return { hp, w: T.P.w, n: T.P.guns.pistol }; }); t.more(r.hp, 45, 'regenerates'); t.eq([r.w, r.n], ['fists', 0], 'fists when the gun is empty');
  },
  async 'dying costs a quarter of the dirty cash and wakes you nearby'(t) {
    const r = await t.game(async (T) => { await T.fresh({ nocops: true }); T.s.dirty = 1000; T.s.hurtPed(T.P, 9999, T.foe({ d: 5 })); await T.run(0.2); const dead = T.P.dead || T.G.m === 'dead'; await T.real(() => T.G.m === 'play' && !T.P.dead, 9000); return { dead, dirty: T.s.dirty, hp: T.P.hp === T.P.maxHp, bank: T.G.save.bank }; }); t.ok(r.dead, 'dead'); t.eq(r.dirty, 750, 'three quarters left'); t.ok(r.hp, 'healthy again');
  },
};
