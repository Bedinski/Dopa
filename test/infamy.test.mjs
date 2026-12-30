export const title = 'Infamy: names for how you kill, a good side, and police who know you';
export const weight = 3;

/** a save the police know, wearing one of the names at grade g */
const famous = (id, g = 1, more = {}) => ({ story: 8, rep: 100, bank: 90000, ...more, infamy: { n: {}, by: {}, got: id === 'hero' ? {} : { [id]: g }, good: id === 'hero' ? [0, 30, 110, 280, 650][g] : 0, file: 3, talks: 0, best: 0, worn: id, mine: 1 } });

export default {
  async 'every name is earned the way it says, and not one kill sooner'(t) {
    const r = await t.game(async (T) => {
      const G = T.G, s = T.s, P = T.P, { NAMES } = await import('/src/fame.js'), bad = [], got = {}; const kill = async (o, kind, x = {}) => { const p = (o.role === 'cop' ? T.cop : o.role === 'gang' ? T.foe : T.civ)({ hp: 1, d: 3, ...o }); T.hit(p, kind, 99, x); await T.run(0.05); return p; };
      const ways = {
        menace: () => kill({ mood: 'rude' }, 'gun'), badges: () => kill({ role: 'cop' }, 'gun'), psycho: () => kill({ role: 'gang' }, 'fists'), firebug: () => kill({ role: 'gang' }, 'blast'), road: () => kill({ role: 'gang' }, 'car', { d: 12 }), killer: () => kill({ role: 'gang' }, 'gun'),
        butcher: async () => { const p = T.foe({ d: 3, hp: 60 }); p.last = { t: s.t, kind: 'gun', dx: 0, dz: 1 }; s.lost(p, 'armL', P); await T.run(0.05); }, lunatic: async () => { for (let i = 0; i < 5; i++) { T.hit(T.foe({ d: 3, a: i, hp: 1 }), 'gun', 99); } await T.run(0.05); },
      };
      for (const id in ways) { const N = NAMES[id]; await T.fresh({ nocops: true, god: true, save: { story: 8 } }); if (id !== 'killer') T.civ({ d: 5, a: 4 }).god = true; const F = G.infamy.F; F.n[N.by] = N.of[0] - 2; await ways[id](); if (F.got[id]) bad.push(`${id}: too soon`); s.t += 9; await ways[id](); if (F.got[id] !== 1 || F.worn !== id) bad.push(`${id}: not earned, ${JSON.stringify(F)}`); got[id] = G.infamy.now?.n; await T.run(4); }
      await T.fresh({ nocops: true, god: true }); const F = G.infamy.F; F.got = { menace: 1, lunatic: 1, psycho: 1, killer: 1 }; F.n.cop = NAMES.badges.of[0]; G.infamy.look(); const four = F.got.boogey; G.infamy.look(); return { bad, got, four, five: F.got.boogey };
    });
    t.eq(r.bad, [], 'each one by its own way'); t.eq(r.got.psycho, 'Psycho', 'the name'); t.eq([!!r.four || !!r.five, r.five], [true, 1], 'five names make a boogeyman'); t.note(Object.values(r.got).join(', '));
  },
  async 'a kill somebody watched is not a secret, and the dog and strangers on pills are not you'(t) {
    const r = await t.game(async (T) => {
      const G = T.G, s = T.s, o = {}; await T.fresh({ nocops: true, god: true, save: { story: 8 } }); const N = G.infamy.F.n; T.hit(T.foe({ hp: 1, d: 3 }), 'gun', 99); o.alone = N.quiet; T.civ({ d: 6, a: 2 }); T.hit(T.foe({ hp: 1, d: 3, a: 1 }), 'gun', 99); o.seen = N.quiet; s.stars = 1; o.all = N.all; const m = T.civ({ d: 5 }), v = T.foe({ hp: 1, d: 6 }); m.mad = true; v.last = { t: s.t, kind: 'fists', dx: 0, dz: 1 }; s.hurtPed(v, 99, m); o.mad = N.all; T.s.stars = 0; return o;
    });
    t.eq([r.alone, r.seen], [1, 1], 'only the first was quiet'); t.eq(r.all, 2, 'both counted'); t.eq(r.mad, 2, 'his kill is his');
  },
  async 'every perk is exactly what the page says'(t) {
    const r = await t.game(async (T) => {
      const G = T.G, s = T.s, { NAMES, TIERS } = await import('/src/fame.js'), bad = []; let n = 0; const set = (id, g) => { Object.assign(G.infamy.F, { got: { [id]: g }, worn: id, good: id === 'hero' ? TIERS[g - 1].at : 0 }); G.fit(); return { ...s.buff }; }; await T.fresh({ nocops: true, save: { story: 8 } }); const base = { ...s.buff };
      const has = (say, v) => new RegExp(`(^|\\D)${Math.abs(v) < 1 ? Math.round(Math.abs(v) * 100) : v}(%|\\D|$)`).test(say); for (const id in NAMES) NAMES[id].good.forEach((say, i) => { const B = set(id, i + 1), add = NAMES[id].add[i]; n++; for (const k in add) if (Math.abs(B[k] - base[k] - add[k]) > 1e-6) bad.push(`${id} ${i} ${k}: ${B[k]}`); const k = Object.keys(add)[0]; if (id !== 'boogey' && !has(say, add[k])) bad.push(`${id} ${i} says ${say}, does ${add[k]}`); if (!NAMES[id].n[i]) bad.push(`${id} ${i} has no name`); });
      TIERS.forEach((q, i) => { const B = set('hero', i + 1); n++; for (const k in q.add) if (Math.abs(B[k] - base[k] - q.add[k]) > 1e-6) bad.push(`${q.n} ${k}`); if (!has(q.good, q.add.rep) || !has(q.but, q.add.rob)) bad.push(`${q.n}: words and numbers differ`); }); return { bad, n };
    });
    t.eq(r.bad, [], 'numbers and words agree'); t.eq(r.n, 29, 'all of them');
  },
  async 'perks in play: healing up close, a longer Rampage, robberies, trophies'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, s = T.s, P = T.P, o = {}; await T.fresh({ nocops: true, save: S.psycho }); P.hp = 40; T.hit(T.foe({ hp: 1, d: 1.2 }), 'fists', 99); o.gut = P.hp - 40; await T.fresh({ nocops: true, god: true, save: S.lunatic }); s.rage = 1; P.guns.pistol = 50; P.w = 'pistol'; s.rampage(); o.rage = s.rageT; s.rageT = 0; s.rage = 0; s.charge(0.1); o.fury = +s.rage.toFixed(3);
      const { rnd } = await import('/src/util.js'), loot = async (save, off) => { let c = 0; for (let i = 0; i < 12; i++) { await T.fresh({ nocops: true, god: true, save, w: 'pistol', guns: { pistol: 50 } }); if (off) { G.infamy.F.worn = null; G.fit(); } const p = T.civ({ d: 1.2 }); rnd.reseed(i + 1); G.life.pay(p, 1); c += T.cash(); } return c; }; o.pay = [await loot(S.menace, true), await loot(S.menace), await loot(S.hero)]; await T.fresh({ nocops: true, god: true, save: S.menace }); const p = T.civ({ mood: 'rude' }); o.tough = [G.life.tough(p)]; G.infamy.F.worn = null; G.fit(); o.tough.push(G.life.tough(p)); let k = 0; await T.fresh({ nocops: true, god: true, save: S.badges }); for (let i = 0; i < 40; i++) T.hit(T.cop({ hp: 1, d: 3, a: i }), 'gun', 99); k = s.pickups.filter((q) => q.once).length; o.trophy = k; return o;
    }, { psycho: famous('psycho'), lunatic: famous('lunatic'), menace: famous('menace', 3), hero: famous('hero', 4), badges: famous('badges', 3) });
    t.eq(r.gut, 12, 'psycho heals'); t.eq([r.rage, r.fury], [9, 0.125], 'lunatic rages longer and sooner'); t.ok(Math.abs(r.pay[1] / r.pay[0] - 1.4) < 0.03, `a menace is paid more: ${r.pay}`); t.ok(Math.abs(r.pay[2] / r.pay[0] - 0.4) < 0.03, 'a hero is not'); t.ok(r.tough[0] < r.tough[1] * 0.3, 'nobody argues'); t.ok(r.trophy > 7 && r.trophy < 26, `trophies: ${r.trophy} of 40`);
  },
  async 'three chases and they know your name, one clerk and they do not'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, s = T.s, I = G.infamy, o = { f: [] }; await T.fresh({ god: true, save: { ...S, infamy: { ...S.infamy, file: 0 } } }); for (let i = 0; i < 3; i++) { s.setHeat(20); o.f.push([I.F.file, I.known, Object.keys(s.fuzz).length]); s.unseen = 9; s.evade = 0.999; for (const c of s.cars.slice()) s.removeCar(c); await T.run(0.4); } o.f.push([I.F.file, I.known, Object.keys(s.fuzz).length]); o.stars = s.stars; o.bark = I.bark(); const a = G.funds, c = I.price; o.paid = I.clerk(); o.cost = a - G.funds === c; o.after = [I.F.file, I.known, Object.keys(s.fuzz).length, I.bark()]; return o;
    }, famous('menace'));
    t.eq(r.f, [[0, false, 0], [1, false, 0], [2, false, 0], [3, true, 2]], 'the file grows with every chase'); t.eq(r.stars, 0, 'they got away'); t.ok(r.bark?.length > 5, 'cops say so'); t.eq([r.paid, r.cost, r.after], [true, true, [0, false, 0, null]], 'and a clerk can lose it');
  },
  async 'every name changes how the police work'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, s = T.s, P = T.P, o = {}, at = async (id, g = 1, x = {}) => { await T.fresh({ god: true, save: { ...S, infamy: { ...S.infamy, got: { [id]: g }, worn: id, good: id === 'hero' ? 650 : 0 } }, ...x }); if (!id) G.infamy.F.worn = null, G.fit(); };
      const cars = async (id, stars, x) => { await at(id, 1, x); if (!x?.foot) P.car = s.addCar('sedan', P.x, P.z, 0, { role: 'player' }); s.setHeat(1); s.heat = [0, 12, 34, 60, 90][stars] + 1; s.setHeat(s.heat); s.stars = stars; const n = []; const spawn = s.spawnCop; s.spawnCop = (m) => { n.push(m); const c = s.addCar(m || 'police', P.x + 200 + n.length * 9, P.z, 0, { role: 'cop', crew: 2, mode: 'free' }); return c; }; for (let i = 0; i < 30; i++) { s.unseen = 0; s.copT = 0; s.police(0.03); } s.spawnCop = spawn; return [n.length, n.filter((m) => m === 'swat').length]; };
      o.none = [await cars(null, 1), await cars(null, 2), await cars(null, 3)]; o.menace = await cars('menace', 2); o.foot = [await cars(null, 2, { foot: true }), await cars('menace', 2, { foot: true })].map((q) => q[0]); o.killer = [await cars('killer', 1), await cars('killer', 3)]; o.badges = await cars('badges', 3); o.boogey = [await cars('boogey', 2, { hour: 23 }), await cars('boogey', 2, { hour: 13 })];
      // about one officer in six keeps his distance from anybody, so five of them get a try
      const near = async (id, stars) => { let min = 99; for (let i = 0; i < 5; i++) { await at(id, 1, { seed: i * 7 + 1 }); s.setHeat(20); s.stars = stars; const p = T.cop({ d: 9, w: 'pistol' }); await T.run(5, 1 / 30, () => { s.stars = stars; s.evade = 0; min = Math.min(min, T.dist(p)); }); } return +min.toFixed(1); }; o.cuff = [await near(null, 1), await near('psycho', 1)];
      const block = async (id, stars) => { await at(id); s.stars = stars; s.cars.length; const c = s.addCar('sedan', 0, 0, 0, {}); void c; let n = 0; s.roadblock = () => { n++; }; s.blockT = 0; for (let i = 0; i < 5; i++) { s.unseen = 0; s.copT = 9; s.police(0.03); } delete s.roadblock; return n; }; o.block = [await block(null, 2), await block('road', 2)];
      const spree = async (id) => { await at(id); s.setHeat(40); const L = [0, 1, 2, 3, 4, 5].map((a) => T.cop({ d: 7, a })); s.rage = 1; P.w = 'pistol'; P.guns.pistol = 9; s.rampage(); return L.filter((p) => p.rout).length; }; o.rage = [await spree(null), await spree('lunatic')]; o.faint = 0; for (let i = 0; i < 6; i++) { await at('butcher', 1, { seed: i + 1 }); s.setHeat(40); const L = [0, 1, 2, 3, 4].map((a) => T.cop({ d: 5, a })); await T.run(5, 1 / 30, () => { P.w = 'fists'; }); o.faint += L.filter((p) => p.ko).length; } return o;
    }, famous('menace'));
    t.eq(r.none.map((q) => q[0]), [1, 2, 3], 'as usual'); t.eq(r.foot, [1, 2], 'fewer on foot, and still one more for a menace'); t.eq(r.menace[0], 3, 'one more for a menace'); t.eq(r.killer.map((q) => q[0]), [1, 2], 'one fewer for a killer'); t.ok(r.none[2][1] === 0 && r.badges[1] === 1, `SWAT early: ${r.badges}`); t.eq(r.boogey.map((q) => q[0]), [0, 2], 'nobody answers after dark'); t.ok(r.cuff[0] < 2 && r.cuff[1] > 5, `nobody dares: ${r.cuff}`); t.eq(r.block, [0, 1], 'roadblocks early'); t.ok(r.rage[0] === 0 && r.rage[1] >= 3, `they run: ${r.rage}`); t.ok(r.faint > 1 && r.faint < 16, `${r.faint} of 30 faint`);
  },
  async 'boo: a cop who knows you runs, once, and only if he knows you'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, s = T.s, o = {}; await T.fresh({ god: true, save: S }); s.setHeat(20); const p = T.cop({ d: 5 }); await T.run(0.1); o.label = T.offer(); const d = T.dist(p); T.use(); await T.run(3.5); o.far = [d, T.dist(p)]; o.rout = p.rout; o.again = T.offer(); await T.fresh({ god: true, save: { ...S, infamy: { ...S.infamy, file: 0 } } }); s.setHeat(20); T.cop({ d: 5 }); await T.run(0.1); o.unknown = T.offer(); return o;
    }, famous('menace'));
    t.ok(/^Boo!/.test(r.label), `the button: ${r.label}`); t.ok(r.rout && r.far[1] > r.far[0] + 6, `he runs: ${r.far}`); t.ok(!/Boo/.test(r.again || ''), 'not twice in a row'); t.ok(!/Boo/.test(r.unknown || ''), 'strangers do not scare');
  },
  async 'the good side: up with every gangster, down with every bystander, and the city takes it back'(t) {
    const r = await t.game(async (T) => {
      const G = T.G, I = G.infamy, o = {}, pops = [], pop = G.ui.pop; await T.fresh({ nocops: true, god: true, save: { story: 8 } }); G.ui.pop = (...a) => { pops.push(a.slice(0, 2).join(' ')); return pop.apply(G.ui, a); }; const kill = async (p) => { T.hit(p, 'gun', 999); await T.run(0.05); }; I.F.good = 28; await kill(T.foe({ hp: 1 })); o.a = [I.F.good, I.now]; await kill(T.foe({ hp: 1 })); o.b = [I.F.good, I.now?.n]; await T.run(3); o.rep = T.s.buff.rep; await kill(T.civ({ hp: 1, d: 3 })); o.c = [I.F.good, I.now]; o.rob = T.s.buff.rob; await T.run(3); G.ui.pop = pop; o.pops = pops.filter((q) => /call you|takes it/.test(q));
      I.F.good = 29; I.robbed({}); o.d = I.F.good; I.F.good = 0; await kill(T.civ({ hp: 1, d: 3 })); o.floor = I.F.good; I.F.n.crowd = 25; I.look(); I.deed(120); o.mix = [I.now.id, I.good]; I.wear('hero'); o.own = [I.now.id, I.good, I.now.n]; I.F.n.fire = 15; I.look(); o.stay = I.now.id; return o;
    });
    t.eq(r.a, [29, null], 'not yet'); t.eq(r.b, [30, 'Good Neighbor'], 'thirty deeds'); t.eq(r.rep, 0.1, 'and it counts'); t.eq([r.c, r.rob], [[25, null], 0], 'one bystander takes it back'); t.eq(r.pops, ['They call you Good Neighbor', 'The city takes it back Good Neighbor'], 'both are said once'); t.eq([r.d, r.floor], [28, 0], 'robbing costs a little, and it never goes below nothing'); t.eq(r.mix, ['menace', 0], 'a menace stays one until you choose'); t.eq([r.own, r.stay], [['hero', 2, 'Vigilante'], 'hero'], 'and a name you chose stays');
  },
  async 'somebody is being robbed: stop it, or do not'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, s = T.s, P = T.P, I = G.infamy, o = {}; await T.fresh({ god: true, save: { story: 8 }, w: 'pistol', guns: { pistol: 90 } }); await T.run(0.2); o.on = I.trouble(); const { m, v } = I.T; o.off = !s.inView(m.x, m.z, 0); o.map = G.blips(true).some((b) => b.t === '!' && b.c === '#ff5a4a'); await T.run(2); o.wait = [!!m.alert, v.doing, Math.round(T.dist(m)) > 8]; P.x = m.x - 5; P.z = m.z; G.snap(); await T.run(0.6); o.turns = m.alert; T.hit(m, 'gun', 999); await T.run(0.6); o.good = I.F.good; o.done = [I.T, I.F.n.saved, v.dead || false, v.keep]; o.stars = s.stars; o.gift = s.pickups.some((q) => q.kind === 'cash' || q.kind === 'health');
      await T.fresh({ god: true, save: { story: 8 } }); I.trouble(); const w = I.T; w.t = 0.5; await T.run(1.2); o.late = [I.T, w.m.rout, w.m.keep, I.F.good]; await T.fresh({ god: true, save: S, w: 'pistol', guns: { pistol: 9 } }); let ran = 0; for (let i = 0; i < 24; i++) { I.trouble(); const Q = I.T; if (!Q) continue; P.x = Q.m.x - 5; P.z = Q.m.z; await T.run(0.4); if (Q.m.rout) ran++; I.drop(); for (const p of s.peds.slice()) s.removePed(p); } o.ran = ran; return o;
    }, famous('hero', 4));
    t.ok(r.on && r.off && r.map, 'it starts out of sight, with a mark on the map'); t.eq(r.wait, [false, 'hands', true], 'they wait for you'); t.ok(r.turns, 'he turns round'); t.eq(r.good, 12, 'one mugger less and somebody saved'); t.eq(r.done, [null, 1, false, false], 'and it is over'); t.eq(r.stars, 0, 'nobody calls the police for a mugger'); t.ok(r.gift, 'something for your trouble'); t.eq(r.late, [null, true, false, 0], 'ignored: he runs, and nothing happens to you'); t.ok(r.ran > 9, `a hero only has to show up: ${r.ran} of 24`);
  },
  async 'being a hero: cops listen, people hide you and throw bottles, and gangs come looking'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, s = T.s, I = G.infamy, o = {}; await T.fresh({ god: true, save: S }); s.setHeat(20); T.cop({ d: 5 }); await T.run(0.1); o.explain = T.offer(); T.use(); await T.run(0.2); o.free = s.stars; o.file = I.F.file; s.setHeat(20); T.cop({ d: 5, a: 1 }); await T.run(0.1); o.twice = T.offer(); await T.fresh({ god: true, save: S }); s.setHeat(20); T.hit(T.cop({ d: 5, hp: 1 }), 'gun', 99); T.cop({ d: 5, a: 1 }); await T.run(0.1); o.killer = T.offer();
      await T.fresh({ god: true, save: S }); s.setHeat(60); T.civ({ d: 1.6 }); await T.run(0.1); o.hide = T.offer(); T.use(); await T.run(0.2); o.hid = s.stars; await T.fresh({ god: true, nocops: true, save: S }); const g = T.foe({ d: 5, a: 0.785 }), v = T.civ({ d: 5, a: 0.2 }); g.stun = 0; o.bottle = I.bottle(); await T.run(0.8); o.stun = g.stun > 0; void v; await T.fresh({ god: true, nocops: true, save: S }); await T.run(0.1); o.hunt = I.hunters(); o.n = I.hood.length; o.elite = !!I.hood[0].elite; const d = Math.min(...I.hood.map(T.dist)); await T.run(4); o.come = [d, Math.min(...I.hood.map(T.dist))]; return o;
    }, famous('hero', 4));
    t.ok(/^Explain/.test(r.explain), `a word with the cop: ${r.explain}`); t.eq([r.free, r.file], [0, 4], 'he lets it go'); t.ok(!/Explain/.test(r.twice || ''), 'not every minute'); t.ok(!/Explain/.test(r.killer || ''), 'and not after a dead cop'); t.ok(/^Hide me/.test(r.hide), `a door opens: ${r.hide}`); t.eq(r.hid, 0, 'and they lose you'); t.ok(r.bottle && r.stun, 'a bottle flies'); t.eq([r.hunt, r.n, r.elite], [true, 4, true], 'the gangs send their best'); t.less(r.come[1], r.come[0], 'and they find you');
  },
  async 'the copycat wears your clothes, fights, and pays'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, s = T.s, P = T.P, I = G.infamy, o = {}; await T.fresh({ god: true, nocops: true, save: S, w: 'pistol', guns: { pistol: 90 } }); o.on = I.copycat(); const p = I.C.p; o.same = p.outfit === P.actor.outfit; o.way = !G.way && G.track.list().some((q) => q.id === 'copycat' && q.x === p.x) && G.blips(true).some((b) => b.t === '?'); for (let i = 0; i < 16; i++) { const a = i * 0.4, x = p.x + Math.sin(a) * 8, z = p.z + Math.cos(a) * 8; if (!s.hitStatic(x, z, 0.6) && s.los(x, z, p.x, p.z)) { P.x = x; P.z = z; break; } } G.snap(); await T.run(1.5); o.fights = !!p.alert; const c = T.cash() + s.dirty; T.hit(p, 'gun', 9999); T.hit(p, 'gun', 9999); o.loot = s.pickups.some((q) => q.kind === 'item'); await T.run(0.3); o.won = [p.dead, I.C, I.F.n.copy, G.way]; o.pay = T.cash() + s.dirty - c; return o;
    }, famous('psycho'));
    t.ok(r.on && r.same && r.way, 'he is out there, dressed like you'); t.ok(r.fights, 'he fights'); t.eq(r.won, [true, null, 1, null], 'and loses'); t.more(r.pay, 400, 'cash'); t.ok(r.loot, 'and something to wear');
  },
  async 'Detective Sloan walks up, quotes your numbers, and every answer works'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, s = T.s, P = T.P, I = G.infamy, out = [], long = []; for (const [re, good, n] of [[/soup/, 0, 0], [/missed a few/, 0, 0], [/lose the file/, 0, 0], [/Where/, 0, 1], [/Somebody has to/, 1, 0]]) {
        await T.fresh({ god: true, save: { ...S, infamy: { ...S.infamy, file: 5, talks: n, n: { all: 41, gang: 12, saved: 3 }, by: { car: 9 }, ...(good ? { good: 40, worn: 'hero' } : {}) } } }); await T.run(0.1); if (!I.sloan()) { out.push('no room'); continue; } const p = I.D, d0 = T.dist(p), side = [[-8, 0], [8, 0], [0, 8], [0, -8]].find(([x, z]) => !s.hitStatic(p.x + x, p.z + z, 0.5) && s.los(p.x + x, p.z + z, p.x, p.z)) || [-8, 0]; P.x = p.x + side[0]; P.z = p.z + side[1]; G.snap(); await T.run(6); const d = T.dist(p), l = T.offer(), rep = G.save.rep, f = G.funds; T.use(); await T.run(0.05); let said = '', c = 0; await T.real(() => { said += document.querySelector('#cine')?.textContent || ''; for (const a of T.answers()) if (a.length > 74) long.push(a); if (G.ui.choose) { if (c++ < 1) T.pick(/still do this/); else if (!T.pick(re)) return true; } else G.ui.say1?.(true); return G.m === 'play' && c > 1; }, 15000); await T.run(0.4); out.push([d0 > 8, d < 3.4, l, /41|12/.test(said), I.F.file, Math.round(G.save.rep - rep), f - G.funds > 0, !!I.C, p.role, I.F.talks - n]);
      } return { out, long };
    }, famous('psycho'));
    t.eq(r.long, [], 'short answers'); const [soup, more, lose, where, good] = r.out; for (const q of r.out) t.ok(q[0] && q[1] && /Detective Sloan/.test(q[2]) && q[3] && q[8] === 'ped' && q[9] === 1, `she comes, talks and leaves: ${JSON.stringify(q)}`); t.eq(soup[4], 3, 'thinner'); t.ok(more[4] === 6 && more[5] >= 15, 'thicker, with respect'); t.ok(lose[4] === 0 && lose[6], 'lost, for money'); t.ok(where[7], 'the hunt is on'); t.eq(good[4], 3, 'she likes you');
  },
  async 'it is saved, junk is dropped, and an old save starts clean'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, o = {}, { sound } = await import('/src/fame.js'); await T.fresh({ save: { ...S, infamy: { ...S.infamy, n: { crowd: 130, limb: 20 }, by: { gun: 100 }, got: {}, mine: 1 } } }); G.infamy.look(); G.infamy.wear('menace'); G.store(); G.save = null; G.load(); o.back = [G.save.infamy.worn, G.save.infamy.got, G.save.infamy.n.crowd, G.save.infamy.mine]; o.junk = sound({ n: { crowd: 'x', cop: -4, fire: 1e99, zz: 3, car: NaN }, got: { menace: 3, bad: 1 }, good: 'a', file: null, worn: 'menace' }); o.none = sound({}); await T.fresh({ save: { story: 3 } }); o.fresh = [G.infamy.now, G.infamy.known, G.infamy.bark()]; G.phone('Infamy'); o.page = document.querySelectorAll('#sheet .nm').length; G.ui.close(); return o;
    }, famous('menace'));
    t.eq(r.back, ['menace', { menace: 2, butcher: 1 }, 130, 1], 'there and back'); t.eq([r.junk.n, r.junk.got, r.junk.worn, r.junk.file, r.junk.good], [{ fire: 1000000 }, { firebug: 3 }, undefined, 0, 0], 'only what makes sense survives'); t.eq(r.none.n, {}, 'empty is fine'); t.eq(r.fresh, [null, false, null], 'nobody yet'); t.eq(r.page, 10, 'nine names and the good side');
  },
  async 'the page: tap a name to use it, and the clerk takes your money'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, o = {}, head = () => document.querySelector('#sheet .infa > b').textContent; await T.fresh({ save: { ...S, infamy: { ...S.infamy, n: { crowd: 30, limb: 25, all: 30 }, good: 40 } } }); G.infamy.F.mine = 1; G.infamy.look(); G.phone('Infamy'); o.a = head(); T.row(/^Butcher/); o.b = head(); o.buff = T.s.buff.chop; T.row(/^Good Neighbor/); o.c = head(); T.row(/^Lunatic/); o.d = head(); o.file = G.save.infamy.file; T.row(/records clerk/); o.lost = G.save.infamy.file; await T.real(() => 1); return o;
    }, famous('menace'));
    await t.shot('page'); t.eq([r.a, r.b, r.c, r.d], ['Menace', 'Butcher', 'Good Neighbor', 'Good Neighbor'], 'one tap each, and only names you have'); t.eq(r.buff, 0.08, 'at once'); t.eq([r.file, r.lost], [3, 0], 'the file is gone');
  },
  async 'ten minutes of being known costs nothing and piles nothing up'(t) {
    const r = await t.game(async (T, S) => {
      const G = T.G, s = T.s, I = G.infamy, n = { trouble: 0, hunters: 0, sloan: 0 }, L = []; await T.fresh({ crowd: true, traffic: true, god: true, fame: true, nocops: true, save: S, seed: 4 }); for (const k in n) { const f = I[k].bind(I); I[k] = () => { const q = f(); if (q) n[k]++; return q; }; } let ms = 0, c = 0; const up = I.update.bind(I); I.update = (dt) => { const a = performance.now(); up(dt); ms += performance.now() - a; c++; }; const legs = [[0, 1], [1, 0], [0, -1], [-1, 0]]; await T.run(600, 1 / 15, (i) => { const k = legs[Math.floor(i / 300) % 4]; T.P.x += k[0] * 0.12; T.P.z += k[1] * 0.12; if (i % 900 === 0) L.push(s.peds.filter((p) => p.keep).length); }); for (const k in n) delete I[k]; delete I.update; return { n, ms: ms / c, keep: L, end: s.peds.filter((p) => p.keep).length, say: I.q.length };
    }, famous('hero', 4));
    t.less(r.ms, 0.12, 'milliseconds a step'); t.ok(r.n.trouble >= 2 && r.n.trouble <= 8, `robberies ${r.n.trouble}`); t.ok(r.n.hunters <= 3, `gangs ${r.n.hunters}`); t.ok(r.n.sloan <= 2, `Sloan ${r.n.sloan}`); t.less(Math.max(...r.keep), 10, 'nobody is left behind'); t.note(`${r.ms.toFixed(3)} ms a step, ${JSON.stringify(r.n)} in ten minutes`);
  },
};
