// The one thing each of them asks for. Same building blocks as every other job, so a retry and the map marker come for free.
import * as City from './city.js';
import { at, lane, nodeRoute } from './jobs.js';
import { WOMEN, woman } from './women.js';
import { dist } from './util.js';
const { roadC, cellC } = City, S = (id) => ({ x: City.spots[id][0], z: City.spots[id][1] });

/** a truck that drives its rounds */
function rounds(J, id, loop, o = {}) { const [a, b] = loop[0], s = lane(a, b, 0, 30), c = J.car(id, s.x, s.z, s.h, { mode: 'ai', sim: J.sim, mark: true, driver: { role: 'gang' }, lights: true, ...o }); let i = 0; nodeRoute(c, (q) => { const [x, y] = loop[i % loop.length], T = { x: roadC(x), z: roadC(y), o: { speed: q.hitT ? 13 : 9 } }; if (dist(q.x, q.z, T.x, T.z) < 10) i++; return T; }); return c; }
/** the nearest car that is not on fire or full of cops, and an arrow to it */
export function* wheels(J) { const s = J.sim, P = s.player; J.obj('Get in a <em>car</em>'); while (!P.car) { let b = null, bd = 90; for (const c of s.cars) if (!c.dead && !(c.fuse > 0) && c.role !== 'cop' && c.mode !== 'ai') { const d = dist(c.x, c.z, P.x, P.z); if (d < bd) { bd = d; b = c; } } J.T = b; yield; } J.T = null; }
/** she rides or stands next to you for this one */
const along = (J, id) => { const L = J.G.love; if (L.her?.id !== id) L.join(id); };

const F = {
  *marisol(J) {
    along(J, 'marisol'); const c = J.car('muscle', cellC(1) + 6, roadC(5) - 4.9, Math.PI / 2, { color: 0x8a1c2c, hp: 260, maxHp: 260 }), l = J.crew(4, c.x, c.z + 5, 4, (i) => ({ grp: 'benny', w: i % 2 ? 'pistol' : 'fists', hp: 42 })); J.need(() => c.dead, 'Her car is a cube now.');
    yield* J.steal(c, "Take back <em>Marisol's car</em>"); void l; J.sim.setHeat(16); J.sim.maxStar = 3; J.time = 100; yield* J.go(S('chop'), { r: 6, car: c, text: "Bring it to <em>Vin's garage</em>", clean: true });
  },
  *imani(J) {
    const Y = S('yard'), v = J.car('van', Y.x + 5, Y.z + 4, 0.4, { color: 0xf4f0e6, hp: 200, maxHp: 200 }), l = J.crew(6, Y.x, Y.z, 9, (i) => ({ grp: 'meds', w: i % 3 === 2 ? 'smg' : 'pistol', hp: 44 })); J.need(() => v.dead, 'The medicine burned.');
    yield* J.go(Y, { r: 26, text: 'Get to the <em>shipyard</em>', color: 0xff5a46 }); yield* J.kill(l, 'Clear out the thieves'); yield* J.steal(v, 'Get in the <em>medical van</em>'); yield* J.go(S('pharm'), { r: 7, car: v, text: 'Drive it to <em>Imani</em>' });
  },
  *yuki(J) {
    along(J, 'yuki'); let k = 0; for (const T of [at(3, 2, 9), at(4, 4, -9), at(2, 5, 7)]) { const l = k ? J.crew(1 + k, T.x + 2, T.z + 5, 3, (i) => ({ grp: 'net' + k, w: i ? 'pistol' : 'fists', hp: 40 })) : []; J.obj(`Relay box <em>${++k}/3</em>`); yield* J.hold(T, { label: 'Wipe it', sub: 'Yuki holds the flashlight', secs: 3 }); void l; J.G.audio.notes([60, 72, 84], 'square', 0.12, 0.06, 0.1); }
  },
  *dana(J) {
    const C = S('cargo'), T = { x: C.x + 1, z: C.z - 4 }, l = J.crew(7, C.x, C.z + 4, 9, (i) => ({ grp: 'pruitt', outfit: i % 3 ? 'suit' : 'jacket', w: i % 3 === 1 ? 'shotgun' : 'pistol', hp: 48 })); yield* J.go(C, { r: 26, text: 'Get to the <em>cargo pier</em>', color: 0xff5a46 }); yield* J.kill(l, "Take down the captain's crew"); J.obj('Find the <em>ledger</em>'); yield* J.hold(T, { label: 'Take the ledger', secs: 1.2 }); J.sim.setHeat(16); yield* J.escape();
  },
  *rocky(J) {
    along(J, 'rocky'); const A = S('arcade'), l = J.crew(5, A.x + 2, A.z + 4, 4, () => ({ grp: 'leon', w: 'fists', hp: 60, mark: true })); yield* J.go(A, { r: 16, text: "Find <em>Leon's boys</em> at the arcade", color: 0xff5a46 }); yield* J.kill(l, 'Teach them piano');
  },
  *celeste(J) {
    const c = rounds(J, 'van', [[4, 3], [6, 3], [6, 5], [3, 5], [3, 1], [5, 1]], { color: 0x2a2c34, hp: 170, maxHp: 170 }); J.need(() => c.dead, 'Four hundred years old, and you set her on fire.'); J.sim.maxStar = 3; J.obj('Stop the <em>grey van</em>. Gently'); J.T = c;
    while (J.sim.player.car !== c) { const F0 = J.sim.focus(), d = dist(c.x, c.z, F0.x, F0.z); if (d < 26) c.think = null; if (d < 45) J.ui.foe('The painting', c.hp / c.maxHp); if (d < 26) { c.mode = 'free'; c.thr = 0; c.hb = true; c.driver = null; } J.obj(d < 26 ? 'Get in the <em>van</em>' : 'Catch the <em>grey van</em>. Gently'); J.T = c; yield; } c.mark = null; J.sim.setHeat(Math.max(J.sim.heat, 16)); yield* J.go(S('casino'), { r: 8, car: c, text: 'Bring her to <em>the Golden Gator</em>', clean: true }); J.ui.foe(null);
  },
  *juno(J) {
    along(J, 'juno'); yield* wheels(J); J.time = 80; let k = 0; for (const T of [S('dice'), at(5, 1, 4), S('club')]) { yield* J.go(T, { r: 8, slow: 5, text: `Get Juno to show <em>${++k}/3</em>` }); J.time += 34; J.G.audio.notes([76, 79, 83, 86], 'triangle', 0.24, 0.1, 0.3); J.G.love.bark(k < 3 ? 'fast' : 'slow', true); }
  },
  *priya(J) {
    J.G.toss.give('nade', 3); J.sim.maxStar = 3; const l = [rounds(J, 'van', [[2, 3], [4, 3], [4, 5], [2, 5]], { color: 0x6a8a3a, hp: 110, maxHp: 110, target: true }), rounds(J, 'van', [[5, 5], [5, 2], [3, 2], [3, 5]], { color: 0x6a8a3a, hp: 110, maxHp: 110, target: true })];
    for (;;) { const r = l.filter((c) => !c.dead); if (!r.length) break; J.obj(`Blow up the <em>green vans</em> <em>${2 - r.length}/2</em>`); const Q = J.sim.focus(); J.T = r.reduce((a, b) => (dist(a.x, a.z, Q.x, Q.z) < dist(b.x, b.z, Q.x, Q.z) ? a : b)); const n = dist(J.T.x, J.T.z, Q.x, Q.z) < 45; J.ui.foe(n ? 'Moving van' : null, n ? J.T.hp / J.T.maxHp : 0); yield; } J.ui.foe(null); yield* J.escape();
  },
};

/** what everybody else might need. One of these belongs to every face in the phone */
const ANY = [
  { n: 'Moving Day', ask: ['worry: My ex still has my things. My guitar, my mother\'s ring, everything.', 'cold: He says I can come and get them. With his friends there.', 'me: I love friends.', "smirk: Don't kill anybody over a guitar. ...Maybe a little."], done: ['shock: My ring! You got my RING!', 'me: He was very polite about it. At the end.', 'warm: Nobody ever went to get anything for me before.'], *run(J) { const T = at(1, 3, 6, 20.8), l = J.crew(4, T.x, T.z + 3, 3, (i) => ({ grp: 'ex', w: i === 3 ? 'pistol' : 'fists', hp: 46 })); yield* J.go(T, { r: 15, text: "Find her <em>ex</em>", color: 0xff5a46 }); yield* J.kill(l, 'Talk to him and his friends'); yield* J.hold(T, { label: 'Take her things', secs: 1.5 }); } },
  { n: 'Late Again', alone: false, ask: ["worry: If I'm late one more time, they fire me. It starts in four minutes.", "sad: It's on the other side of town. The bus drove right past me.", 'me: Get in.', 'laugh: Please drive like the police want you. They probably do.'], done: ['laugh: Nine seconds early! My boss looked at a clock, then at me, then at the clock!', 'warm: You ran four red lights for my stupid job.', "flirt: That's the nicest crime anybody ever did for me."], *run(J, id) { along(J, id); yield* wheels(J); J.time = 75; let k = 0; for (const T of [at(5, 5, -6), at(1, 1, 8)]) { yield* J.go(T, { r: 8, slow: 6, text: k++ ? 'Get her to <em>work</em>' : 'Pick up her <em>uniform</em>' }); J.time += 30; } } },
  { n: 'Collector', ask: ["cold: I borrowed two thousand dollars. I paid back five. He says it's still two thousand.", "worry: He sends a man on Fridays. It's Friday.", 'me: Then we go to him.', "think: You'd do that? You don't even know my middle name."], done: ['shock: He tore up the paper? In front of you?', 'me: I helped him hold it.', "warm: It's Anne. My middle name. Now you know."], *run(J) { const T = at(4, 6, -8), l = J.crew(5, T.x, T.z + 3, 5, (i) => ({ grp: 'shark', outfit: i ? 'jacket' : 'suit', w: i % 2 ? 'pistol' : 'fists', hp: 44 })); yield* J.go(T, { r: 20, text: 'Find the <em>loan shark</em>', color: 0xff5a46 }); yield* J.kill(l, 'Cancel her debt'); yield* J.escape(); } },
];
/** her favor: name, how she asks, how she thanks you, and the job */
export function favor(id) { const W = woman(id); if (WOMEN[id]) return { n: W.key.n, ask: W.key.ask, done: W.key.done, run: () => (J) => F[id](J) }; const q = ANY[(W.seed || 0) % ANY.length]; return { n: q.n, ask: q.ask, done: q.done, run: () => (J) => q.run(J, id) }; }
export { ANY };

