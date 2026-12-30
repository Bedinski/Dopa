export const title = 'Violence is a decision: point first, shoot second';

const press = `async (T, ms = 0.1) => { T.G.input.held.fire = 1; T.G.input.tapped.fire = true; await T.run(ms); delete T.G.input.held.fire; T.G.input.up = true; await T.run(0.07); }`;
export default {
  async 'the gun stays away until you use it'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 40 }, w: 'pistol', nocops: true }); const a = T.s.out; T.foe({ d: 5, a: 4, hp: 400 }); await T.run(0.4); const b = T.s.out; return { a, b }; }); t.eq(r.a, false, 'in the waistband'); t.eq(r.b, true, 'out as soon as there is trouble');
  },
  async 'first press points, second press shoots'(t) {
    const r = await t.game(async (T, press) => { press = eval(press); await T.fresh({ guns: { pistol: 40 }, w: 'pistol', nocops: true, god: true, h: 4 }); const p = T.civ({ d: 5, a: 4, mood: 'nervous' }); p.nerve = 'freeze'; const n0 = T.P.guns.pistol; await press(T); const a = { shots: n0 - T.P.guns.pistol, hp: p.hp, state: p.state, doing: p.doing, point: T.P.point === p }; T.draw(); a.buttons = T.buttons(); await T.run(0.3); await press(T); await T.run(0.2); return { a, shots: n0 - T.P.guns.pistol, hp: p.hp }; }, press);
    t.eq(r.a.shots, 0, 'no shot yet'); t.ok(r.a.point, 'the gun is on them'); t.eq([r.a.state, r.a.doing], ['held', 'hands'], 'hands go up'); t.ok(r.a.buttons.some((b) => b.startsWith('Rob')) && r.a.buttons.some((b) => b.startsWith('Threaten')), `choices from across the street: ${r.a.buttons}`); t.more(r.shots, 0, 'second press fires'); t.less(r.hp, r.a.hp, 'and hits');
  },
  async 'holding the button also means it, after a moment'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 40 }, w: 'pistol', nocops: true, god: true, h: 4 }); const p = T.civ({ d: 5, a: 4 }); p.nerve = 'freeze'; T.G.input.held.fire = 1; await T.run(0.35); const a = T.P.guns.pistol; await T.run(0.8); const b = T.P.guns.pistol; delete T.G.input.held.fire; return { a, b }; }); t.eq(r.a, 40, 'nothing for the first third of a second'); t.less(r.b, 40, 'then it fires');
  },
  async 'enemies are shot at straight away'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 40 }, w: 'pistol', nocops: true, god: true, ctl: 'full' }); T.G.save.set.auto = false; T.foe({ d: 7, a: 4, hp: 400 }); T.civ({ d: 4, a: 3.6 }); T.P.h = 4; T.G.input.held.fire = 1; await T.run(0.2); delete T.G.input.held.fire; return T.P.guns.pistol; }); t.less(r, 40, 'rounds left');
  },
  async 'auto aim never picks a stranger'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { smg: 200 }, w: 'smg', nocops: true, god: true }); const p = T.civ({ d: 4, a: 0 }), a = T.s.aimAssist(0, 3.2, 30); const f = T.foe({ d: 8, a: 4 }), b = T.s.aimAssist(0, 3.2, 30); return { a: a === null, b: b === f, hp: p.hp }; }); t.ok(r.a, 'alone on the street: nobody'); t.ok(r.b, 'an enemy further away: yes');
  },
  async 'somebody with bare hands is not shot automatically'(t) {
    const r = await t.game(async (T) => { const go = async (pin) => { await T.fresh({ guns: { pistol: 40 }, w: 'pistol', nocops: true, god: true }); const p = T.civ({ d: 2, a: 0 }); p.nerve = p.state = 'fight'; p.t = 30; p.angry = true; if (pin) T.G.pin = 'pistol'; T.aim(p); await T.run(1.5); return [40 - T.P.guns.pistol, p.last?.kind]; }; const o = [await go(false), await go(true)]; T.G.pin = null; return o; }); t.eq(r[0], [0, 'fists'], 'fists against fists'); t.more(r[1][0], 0, 'unless you pick the gun yourself');
  },
  async 'different people take a gun in the face differently'(t) {
    const r = await t.game(async (T) => { const { aimed } = await import('/src/caution.js'), o = {}; for (const n of ['freeze', 'run', 'hide', 'call', 'fight', 'armed']) { o[n] = {}; for (let i = 0; i < 10; i++) { await T.fresh({ guns: { pistol: 40 }, w: 'pistol', nocops: true, god: true, seed: i + 1, save: { story: 4 } }); const p = T.civ({ d: 10, a: 0 }); p.nerve = n; T.P.point = p; T.P.pointT = T.s.t + 20; aimed(T.G, p); let k = p.state; if (k === 'held') { k = p.mouthy ? 'dares you' : 'hands up'; if (n === 'armed') { await T.run(3.4); if (p.role === 'gang') k = 'draws'; } } o[n][k] = (o[n][k] || 0) + 1; } } return o; });
    t.eq(r.freeze, { 'hands up': 10 }, 'freeze'); t.eq(r.run, { flee: 10 }, 'run'); t.ok((r.hide.hide || 0) + (r.hide.flee || 0) === 10, 'hide'); t.eq(r.call, { call: 10 }, 'call'); t.more(r.fight['dares you'] || 0, 4, 'hotheads dare you'); t.more(r.armed.draws || 0, 2, 'armed people draw'); t.note(JSON.stringify(r));
  },
  async 'somebody on the ground can be robbed, finished or spared'(t) {
    const r = await t.game(async (T) => { await T.fresh({ guns: { pistol: 40 }, w: 'pistol', nocops: true, god: true }); const p = T.civ({ d: 1.6, a: 0 }); for (let i = 0; i < 12 && !p.lame && !p.dead; i++) T.hit(p, 'gun', 13); await T.run(0.5); T.draw(); const b = T.buttons(), hp = p.hp; T.press('Spare'); await T.run(2); return { b, hp, bleed: p.bleed, now: p.hp, dead: !!p.dead, spared: p.spared, n: T.G.save.stats.spared }; });
    for (const k of ['Rob', 'Spare', 'Execute']) t.ok(r.b.some((q) => q.startsWith(k)), `${k} is offered`); t.eq([r.bleed, r.dead, r.spared, r.n], [0, false, true, 1], 'spared: the bleeding stops');
  },
  async 'shots empty the street for a while'(t) {
    const r = await t.game(async (T) => { await T.fresh({ crowd: true, god: true, nocops: true, guns: { smg: 400 }, w: 'smg' }); const live = () => T.s.peds.filter((p) => p.role === 'ped' && !p.dead && T.dist(p) < 25 && !['flee', 'cower', 'hide'].includes(p.state)).length; await T.run(4); const a = live(); for (let i = 0; i < 14; i++) T.s.panic(T.P.x, T.P.z, 26); await T.run(9); const b = live(), al = T.s.alarm; await T.run(75, 1 / 20); return { a, b, al, c: live(), end: T.s.alarm }; });
    t.less(r.b, r.a * 0.6, 'people left after the shots'); t.more(r.al, 0.4, 'alarm'); t.less(r.end, 0.05, 'over in a bit more than a minute'); t.more(r.c, r.b, 'and they come back'); t.note(JSON.stringify(r));
  },
};
