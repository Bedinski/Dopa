export const title = 'People: tempers, fights, guns pointed, calls to the police';

export default {
  async 'fists put people to sleep, and they wake up again'(t) {
    const r = await t.game(async (T) => { await T.fresh({ god: true, nocops: true }); const p = T.civ({ d: 1.3 }); p.nerve = 'fight'; let n = 0; for (; n < 40 && !p.out && !p.dead; n++) T.hit(p, 'fists', 9); const down = { out: p.out, dead: !!p.dead, limbs: T.cut(p).length, n }; const woke = await T.until(() => !p.out, 40); return { down, woke, dead: !!p.dead }; });
    t.ok(r.down.out && !r.down.dead, 'asleep, not dead'); t.eq(r.down.limbs, 0, 'in one piece'); t.more(r.down.n, 3, 'punches needed'); t.ok(r.woke > 8, `wakes up after ${r.woke}s`); t.ok(!r.dead, 'alive');
  },
  async 'a bullet hurts, staggers and drops people, and only finishing them kills'(t) {
    const r = await t.game(async (T) => { const o = { down: 0, dead: 0, shots: 0, bleed: 0, whole: 0 }; await T.fresh({ god: true, nocops: true }); for (let i = 0; i < 20; i++) { const p = T.civ({ d: 4 }); let n = 0; while (!p.dead && !p.lame && n < 20) { T.hit(p, 'gun', 13); n++; } o.shots += n; if (p.dead) o.dead++; else { o.down++; if (p.bleed > 0) o.bleed++; } if (!T.cut(p).length) o.whole++; T.s.removePed(p); } return o; });
    t.more(r.shots / 20, 3, 'shots each'); t.more(r.down, 15, 'of twenty go down alive'); t.eq(r.bleed, r.down, 'and bleed'); t.more(r.whole, 16, 'stay in one piece'); t.note(`${r.down} down, ${r.dead} dead, ${r.shots / 20} shots each`);
  },
  async 'every stranger has a temper of their own, and it stays'(t) {
    const r = await t.game(async (T) => { const { nerve } = await import('/src/nerve.js'), o = {}; let same = true; await T.fresh({ save: { story: 4 } }); for (let i = 0; i < 300; i++) { const p = { mood: ['rude', 'nervous', 'friendly', 'tough', 'drunk', 'posh'][i % 6] }, n = nerve(T.s, p); o[n] = (o[n] || 0) + 1; same &&= nerve(T.s, p) === n; } const b = [0, 0]; for (let i = 0; i < 200; i++) { b[0] += nerve(T.s, { kind: 'muscle' }) === 'fight'; b[1] += nerve(T.s, { mood: 'nervous' }) === 'fight'; } return { o, same, b }; });
    for (const k of ['fight', 'armed', 'run', 'call', 'hide', 'freeze']) t.more(r.o[k] || 0, 8, `${k}`); t.ok(r.same, 'asked twice, same answer'); t.ok(r.b[0] > 150 && r.b[1] < 30, `bodybuilders fight (${r.b[0]}), nervous people do not (${r.b[1]})`); t.note(JSON.stringify(r.o));
  },
  async 'your first punch at a stranger is a shove, and what comes back depends on them'(t) {
    const r = await t.game(async (T) => { const o = {}; for (const n of ['fight', 'armed', 'run', 'freeze']) { o[n] = {}; for (let i = 0; i < 12; i++) { await T.fresh({ god: true, nocops: true, seed: i + 1 }); const p = T.civ({ d: 1.4, a: 0 }); p.nerve = n; const hp = p.hp; T.G.input.tapped.fire = true; await T.run(0.4); const k = p.hp < hp ? 'hurt' : p.state === 'fight' ? 'fights' : p.role === 'gang' ? 'draws' : p.state === 'flee' ? 'runs' : p.doing || p.state; o[n][k] = (o[n][k] || 0) + 1; } } return o; });
    for (const n in r) t.eq(r[n].hurt || 0, 0, `${n}: nobody is hurt by it`); t.more(r.fight.fights || 0, 1, 'hotheads hit back'); t.more((r.fight.argue || 0) + (r.fight.fights || 0), 11, 'or square up'); t.eq(r.armed.cross, 12, 'armed people warn you'); t.eq(r.run.runs, 12, 'runners run'); t.note(JSON.stringify(r));
  },
  async 'friends step in, and never the whole street at once'(t) {
    const r = await t.game(async (T) => { let joined = 0, most = 0; for (let i = 0; i < 12; i++) { await T.fresh({ god: true, nocops: true, seed: i + 1 }); const L = [0, 1, 2, 3].map((k) => T.man({ role: 'ped', kind: 'biker', mood: 'rude', d: 2, a: k * 0.5 })); for (const p of L) p.nerve = 'fight'; T.hit(L[0], 'fists', 9); await T.run(0.4); const n = L.slice(1).filter((p) => p.state === 'fight').length; joined += n > 0; most = Math.max(most, n); } return { joined, most }; });
    t.more(r.joined, 8, 'fights of twelve where friends join'); t.less(r.most, 3, 'friends at once');
  },
  async 'a brawler winds up where you can see it, guards, and two at most swing at once'(t) {
    const r = await t.game(async (T) => { await T.fresh({ nocops: true, seed: 3 }); const L = [0, 1, 2, 3].map((k) => T.civ({ d: 2, a: k * 1.5 })), { stand } = await import('/src/nerve.js'); for (const p of L) { p.nerve = 'fight'; stand(T.s, p); } T.P.maxHp = T.P.hp = 900; let tell = 0, most = 0, hits = 0, seen = new Set(); const on = T.G.on; T.G.on = function (n, d) { if (n === 'hurt') hits++; return on.call(this, n, d); }; await T.run(12, 1 / 30, () => { let n = 0; for (const p of L) if (p.windup > 0) { n++; seen.add(p); tell = Math.max(tell, p.windup); } most = Math.max(most, n); }); T.G.on = on; return { tell, most, hits, who: seen.size }; });
    t.more(r.tell, 0.28, 'seconds of warning'); t.less(r.most, 3, 'at once'); t.more(r.hits, 3, 'hits in twelve seconds'); t.more(r.who, 1, 'of them take turns');
  },
  async 'a raised guard stops punches but not a kick, and hitting first stops a swing'(t) {
    const r = await t.game(async (T) => { const one = async (combo, set) => { await T.fresh({ god: true, nocops: true }); const p = T.civ({ d: 1.3, a: 0 }); p.nerve = 'fight'; p.state = 'fight'; p.t = 20; p.angry = true; p.cd = 9; p.hp = p.hp0 = 400; set(p); T.P.combo = combo; T.P.hunt = p; const hp = p.hp; T.s.step(1 / 30, { fire: true, auto: true, mag: 0, wx: 0, wz: 0, aimAng: 0 }); return { d: hp - p.hp, wind: p.windup }; }; return { plain: await one(0, () => 0), guard: await one(0, (p) => { p.guard = T.s.t + 5; }), kick: await one(1, (p) => { p.guard = T.s.t + 5; }), first: await one(0, (p) => { p.windup = 0.4; }) }; });
    t.less(r.guard.d, r.plain.d * 0.4, 'through a guard'); t.more(r.kick.d, r.plain.d, 'a kick'); t.more(r.first.d, r.plain.d, 'an interrupted swing'); t.eq(r.first.wind, 0, 'the swing never comes');
  },
  async 'somebody at the end of their strength puts their hands up'(t) {
    const r = await t.game(async (T) => { const o = { quit: 0, other: 0 }; for (let i = 0; i < 20; i++) { await T.fresh({ god: true, nocops: true, seed: i + 1 }); const p = T.civ({ d: 1.4, a: 0 }); p.nerve = p.state = 'fight'; p.t = 20; p.angry = true; p.hp = 9; await T.run(0.4); if (p.quit && p.state === 'held') o.quit++; else o.other++; } return o; });
    t.more(r.quit, 4, 'of twenty give up'); t.more(r.other, 3, 'the others fight on');
  },
  async 'witnesses have to finish the call before anybody comes'(t) {
    const r = await t.game(async (T) => { const go = async (stop) => { await T.fresh({ god: true, save: { story: 4 } }); const w = T.civ({ d: 11, a: 1 }), v = T.civ({ d: 3, a: 3 }); w.nerve = 'call'; v.nerve = 'freeze'; T.hit(v, 'fists', 9); T.s.crime(9); await T.run(0.1); const o = { stars0: T.s.stars, calls: w.state === 'call' }; o.phone = await T.until(() => w.callT > 1, 8); if (stop) { T.P.x = w.x + 1.5; T.P.z = w.z; T.G.gun('pistol'); T.P.w = 'pistol'; T.P.outT = T.s.t + 9; } await T.run(6); o.stars = T.s.stars; o.state = w.state; return o; }; return [await go(false), await go(true)]; });
    t.eq(r[0].stars0, 0, 'no star yet'); t.ok(r[0].calls && r[0].phone, 'somebody rings'); t.eq(r[0].stars, 1, 'then they come'); t.eq(r[1].stars, 0, 'stopped in time'); t.eq(r[1].state, 'flee', 'and the caller runs');
  },
  async 'the third body in a row needs no phone call either, one an hour does'(t) {
    const r = await t.game(async (T) => { const go = async (gap) => { await T.fresh({ god: true, crowd: false, save: { story: 4 } }); const o = []; for (let i = 0; i < 4; i++) { const p = T.civ({ d: 3, a: i }); p.nerve = 'freeze'; T.s.killPed(p, T.P); T.s.removePed(p); o.push(T.s.stars > 0); T.s.t += gap; T.s.heat = T.s.stars ? T.s.heat : 0; } return o; }; let max = 0; await T.fresh({ god: true, crowd: false, save: { story: 6 } }); for (let i = 0; i < 13; i++) { const p = T.civ({ d: 3, a: i }); T.s.killPed(p, T.P); T.s.removePed(p); T.s.t += 2; max = Math.max(max, T.s.stars); } return [await go(3), await go(60), max]; });
    t.eq(r[0], [false, false, true, true], 'the third one'); t.eq(r[1], [false, false, false, false], 'spread out: nobody adds it up'); t.more(r[2], 2, 'thirteen: at least three stars');
  },
  async 'bad driving is not a massacre: people you run over do not add up to a manhunt'(t) {
    const r = await t.game(async (T) => { const go = async (kind) => { await T.fresh({ god: true, crowd: false, save: { story: 6 } }); if (kind === 'car') T.P.car = T.s.addCar('sedan', T.P.x, T.P.z, 0, { role: 'player' }); let first = 0; for (let i = 0; i < 6 && !first; i++) { const p = T.civ({ d: 3, a: i }); T.hit(p, kind, 400); T.s.removePed(p); T.s.t += 6; if (T.s.stars) first = i + 1; } return first; }; return [await go('car'), await go('gun')]; });
    t.eq(r[0], 0, 'six accidents in half a minute: nobody comes'); t.eq(r[1], 3, 'three people shot: they do');
  },
  async 'police on foot come in waves, and there is a lull when they go down'(t) {
    const r = await t.game(async (T) => { const s = T.s; await T.fresh({ god: true, x: 62, z: 30, save: { story: 6 }, seed: 5 }); s.setHeat(90); let most = 0, n = 0; const seen = new Set(); await T.run(30, 1 / 30, () => { s.seen = true; s.unseen = 0; const L = s.peds.filter((p) => p.role === 'cop' && !p.dead); for (const p of L) seen.add(p); most = Math.max(most, s.officers()); }); const wave = s.officers(); for (const p of s.peds.slice()) if (p.role === 'cop' && !p.dead) s.killPed(p, T.P); for (const c of s.cars.slice()) if (c.role === 'cop') s.removeCar(c); let quiet = 0; await T.until(() => s.cars.some((c) => c.role === 'cop'), 20, 1 / 30, () => { s.seen = true; s.unseen = 0; quiet += 1 / 30; }); return { most, wave, all: seen.size, quiet, stars: s.stars }; });
    t.more(r.wave, 1, 'they are there'); t.less(r.most, 13, 'never an army'); t.more(r.quiet, 5, 'time to breathe'); t.less(r.quiet, 12, 'but not forever'); t.note(JSON.stringify(r));
  },
  async 'indoors, hands up does not last for ever either'(t) {
    const r = await t.game(async (T) => { const { quit } = await import('/src/nerve.js'); await T.fresh({ nocops: true }); const p = T.foe({ d: 4 }), R = { shop: null }; quit(T.s, p); p.room = R; let n = 0; for (let i = 0; i < 390; i++) { T.s.t += 1 / 30; T.s.pedThink(p, 1 / 30); if (p.state === 'held') n++; } p.room = null; return [p.state, n / 30]; });
    t.eq(r[0], 'cower', 'on the floor in the end'); t.more(r[1], 8, 'but not at once');
  },
  async 'a cop who sees it needs no phone call'(t) {
    const r = await t.game(async (T) => { await T.fresh({ god: true, save: { story: 4 } }); T.cop({ d: 9 }); const p = T.civ({ d: 2, a: 2 }); T.hit(p, 'fists', 9); T.s.crime(13); await T.run(0.1); return T.s.stars; }); t.eq(r, 1, 'star at once');
  },
  async 'everybody on the street is dressed, no two look alike, and they are light enough to draw'(t) {
    const r = await t.game(async (T) => {
      const { OUTFITS, PED_OUTFITS, randomLook } = await import('/src/people.js'), P = T.G.people, o = { bare: [], heavy: [], n: 0, tris: 0, low: 0, seen: new Set() }, had = P.made; P.made = new Map(); await T.fresh();
      for (const k in OUTFITS) for (let i = 0; i < 14; i++) {
        const key = P.cast(k, randomLook(), i), b = P.build(key), g = b.mid, p = g.attributes.position, c = g.attributes.aCh, ix = g.index.array, her = key.split('|')[1] === 'f'; o.n++; o.tris += ix.length / 3; o.low += b.low.index.count / 3; if (ix.length / 3 > 5000 || b.low.index.count / 3 > 1100) o.heavy.push(key); const V = (v) => [p.getX(v) * 100, p.getY(v) * 100, p.getZ(v) * 100], sub = (a, b) => a.map((q, k) => q - b[k]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cloth = [], skin = []; let bare = 0;
        for (let q = 0; q < ix.length; q += 3) { const T = [V(ix[q]), V(ix[q + 1]), V(ix[q + 2])], m = T[0].map((a, k) => (a + T[1][k] + T[2][k]) / 3), x = Math.abs(m[0]); if (c.getX(ix[q]) + c.getX(ix[q + 1]) + c.getX(ix[q + 2])) cloth.push(T); else if ((her && m[2] > 0.07 && m[1] > 1.24 && m[1] < 1.29 && x > 0.05 && x < 0.12) || (m[1] > 0.88 && m[1] < 0.94 && x < 0.13)) skin.push([T, m]); }
        // skin that has cloth in front of it is fine: a skirt does not touch the legs
        for (const [T, m] of skin) { let n = cross(sub(T[1], T[0]), sub(T[2], T[0])); const l = Math.sqrt(dot(n, n)); if (l < 1e-9) continue; n = n.map((a) => a / l); const hid = cloth.some(([a, b, d]) => { const e = sub(b, a), f = sub(d, a), h = cross(n, f), k = dot(e, h); if (Math.abs(k) < 1e-12) return false; const s = sub(m, a), u = dot(s, h) / k, w = cross(s, e), v = dot(n, w) / k, t = dot(f, w) / k; return u >= -0.02 && v >= -0.02 && u + v <= 1.02 && t > -0.012 && t < 0.2; }); if (!hid) bare++; } if (bare) o.bare.push(`${key} ${bare}`); b.mid.dispose(); b.low.dispose();
      }
      for (let i = 0; i < 50; i++) o.seen.add(P.cast(PED_OUTFITS[i % PED_OUTFITS.length], randomLook())); P.made = had; return { ...o, seen: o.seen.size, tris: Math.round(o.tris / o.n), low: Math.round(o.low / o.n) };
    });
    t.eq(r.bare, [], 'chest and hips are covered'); t.eq(r.heavy, [], 'too many triangles'); t.less(r.tris, 4200, 'triangles each'); t.less(r.low, 950, 'in their shadow'); t.more(r.seen, 40, 'different bodies among fifty people'); t.note(`${r.n} bodies, ${r.tris} triangles each, ${r.low} in the shadow, ${r.seen} of fifty differ`);
  },
  /** putting a body together takes a few milliseconds, on a phone enough to feel. So strangers wear what nobody else has on right now, and new bodies stay rare */
  async 'new faces are made of old ones while you walk, and still no two next to each other are the same'(t) {
    const r = await t.game(async (T) => {
      const P = T.G.people, build = P.build, o = { made: [], pool: 0, twins: 0, seen: 0 }; let n = 0; P.build = function (k) { n++; return build.call(this, k); };
      try {
        await T.fresh({ crowd: true, god: true, nocops: true, hour: 13, x: -204, z: -170, seed: 5 }); await T.run(15);
        for (let i = 0; i < 4; i++) { n = 0; T.P.z += 60; T.G.snap(); await T.run(15); o.made.push(n); o.pool = Math.max(o.pool, P.made.size); const on = T.s.peds.filter((p) => p.role === 'ped' && !p.star).map((p) => p.actor.outfit); o.seen += on.length; o.twins += on.length - new Set(on).size; }
        const { randomLook } = await import('/src/people.js'), A = T.s.peds[0].actor, L = randomLook(), was = (A.dress('tee', L), A.outfit); for (let i = 0; i < 20; i++) A.dress('tee', randomLook()); A.dress('tee', L); o.same = A.outfit === was;
      } finally { P.build = build; } return o;
    });
    t.more(r.seen, 60, 'people met'); t.less(Math.max(...r.made), 26, `bodies made in a quarter of a minute (${r.made})`); t.less(r.pool, 170, 'bodies kept'); t.less(r.twins / r.seen, 0.12, 'share of people who look like somebody else around'); t.ok(r.same, 'the same stranger keeps the same body'); t.note(`${r.made.join(', ')} new bodies for ${r.seen} people, ${r.twins} twins, ${r.pool} kept`);
  },
};
