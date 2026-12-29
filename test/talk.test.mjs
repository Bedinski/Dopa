export const title = 'Dialogue: the right line at the right moment';

/** every line in the game with the name of its list */
const all = async (t) => t.page.evaluate(async () => {
  const L = [], walk = (o, p) => { if (typeof o === 'string') { const i = o.indexOf('|'); L.push({ p, on: i < 0 ? [] : o.slice(0, i).split(','), t: o.slice(i + 1) }); } else if (o && typeof o === 'object') for (const k in o) walk(o[k], `${p}.${k}`); };
  const T = await import('/src/talk.js'), S = await import('/src/script.js'), R = await import('/src/respect.js'), D = await import('/src/deal.js'), M = await import('/src/moment.js'), F = await import('/src/infamy.js');
  for (const k of ['SAY', 'REACT', 'ME', 'CHATS', 'ROWS', 'WORK', 'MUG', 'HOSTAGE', 'DRUG', 'HEIST', 'DEAL', 'SCORE', 'QUIZ', 'FENCE', 'STREET', 'TEXTS', 'NERVE', 'RUNIN']) walk(T[k], k); walk(S.CALLS, 'CALLS'); walk(S.FOE, 'FOE'); walk(S.IDLE, 'IDLE'); walk(R.REGARD, 'REGARD'); walk(F.INFAMY, 'INFAMY'); walk((await import('/src/trip.js')).LINES, 'LINES'); { const B = await import('/src/blackout.js'); walk(B.BLACK, 'BLACK'); walk(B.WAKE, 'BLACK.wake'); walk(B.SPOUSE, 'BLACK.spouse'); for (const k in B.NIGHTS) walk(B.NIGHTS[k].news, `BLACK.news.${k}`); } D.NEGS.forEach((q, i) => ['open', 'yes', 'no', 'cold', 'hurt', 'done'].forEach((k) => walk(q[k], `NEGS.${i}.${k}`))); return { L: L.filter((q) => q.t.length > 5 && !/^(CALLS\.\w+\.0|NEGS\.\d\.open\.1)$/.test(q.p)), TAGS: M.TAGS };
});
/** walk about for a while and write down everything anybody says */
const listen = async (t, o) => t.game(async (T, o) => {
  const G = T.G, L = [], say = G.ui.say, P = T.P; await T.fresh({ crowd: true, traffic: true, god: true, nocops: true, ...o }); if (o.rain) G.gfx.rain = G.gfx.rainTarget = 1; if (o.news) for (const k in o.news) G.news[k] = { t: T.s.t, w: o.news[k] }; if (o.w) P.outT = 1e9;
  G.ui.say = function (p, line, ...a) { L.push({ at: T.s.t, id: p.kind || p.role || 'car', me: !!p.isPlayer, line }); return say.call(this, p, line, ...a); }; const legs = [[0, 1], [1, 0], [0, -1], [-1, 0]]; await T.run(o.secs || 90, 1 / 30, (i) => { const k = legs[Math.floor(i / 340) % 4]; if (i % 340 < 200) { P.x += k[0] * 0.07; P.z += k[1] * 0.07; } }); G.ui.say = say; return L;
}, o);

export default {
  async 'every line is short, only said once, and asks for a moment that exists'(t) {
    const { L, TAGS } = await all(t), seen = {}, bad = [], roomy = /^(CALLS|BLACK|TEXTS|FENCE|IDLE|REGARD|NEGS|QUIZ|HEIST\.(bait|where|dice|hi|bye|fence)|SCORE\.(done|boss|fined|joke|nojoke))/; t.more(L.length, 900, 'lines');
    for (const q of L) { for (const k of q.on) if (!TAGS.includes(k.replace('!', ''))) bad.push(`unknown moment ${k}: ${q.t}`); if (q.t.length > (roomy.test(q.p) ? 96 : 48)) bad.push(`too long (${q.t.length}): ${q.t}`); if (seen[q.t] && !/^(CHATS|ROWS)/.test(q.p)) bad.push(`said twice: ${q.t}`); seen[q.t] = 1; }
    t.eq(bad, [], 'nothing wrong'); t.note(`${L.length} lines, ${L.filter((q) => q.on.length).length} of them wait for their moment`);
  },
  async 'a line that mentions the weather, the hour or the Baron asks for it first'(t) {
    const { L } = await all(t), bad = [], rule = (re, tags, skip) => { for (const q of L) if (re.test(q.t) && !(skip && skip.test(q.p)) && !tags.some((k) => q.on.includes(k))) bad.push(`${q.p}: ${q.t}`); };
    const later = /^(CHATS|ROWS)\..*\.[1-9]$/, dawn = /^BLACK|^(CHATS|ROWS)\..*\.[1-9]$/; rule(/\b(rain|raining|umbrella|pouring)\b/i, ['rain'], later); rule(/\b(morning|breakfast)\b/i, ['morning'], dawn); rule(/\btonight\b/i, ['night', 'evening', 'late', 'rain', 'dry'], later); rule(/\bBaron\b/, ['baron', 'gone', 'truth', '!truth'], /^(CALLS|REGARD|CHATS\..*\.[1-9]$)/); rule(/\b(sunscreen|sunshine|sun)\b/i, ['day', 'rain'], /^(CHATS|SCORE)/); rule(/\bRae\b/, ['truth', '!truth', 'baron'], /^(REGARD|CHATS\..*\.[1-9]$)/);
    t.eq(bad, [], 'all of them do');
  },
  async 'every list always has something to say'(t) {
    const { L } = await all(t), g = {}; for (const q of L) if (!/^(CHATS|ROWS|REACT|QUIZ|SAY\.pass)/.test(q.p)) (g[q.p.replace(/\.\d+$/, '')] ||= []).push(q); const bad = Object.entries(g).filter(([, l]) => l.every((q) => q.on.length) && !/^IDLE/.test(l[0].p)).map(([k]) => k); t.eq(bad, [], 'one line at least that needs nothing');
    const lost = await t.page.evaluate(async () => { const T = await import('/src/talk.js'), names = ['life', 'mug', 'hostage', 'heist', 'score', 'drugs', 'main', 'jobs', 'dog', 'toss', 'turf'], src = {}; for (const n of names) src[n] = await (await fetch(`/src/${n}.js`)).text(); const out = [], need = (re, has, where, list = names) => { for (const n of list) for (const m of src[n].matchAll(re)) if (!has(m[1])) out.push(`${where}.${m[1]} asked for in ${n}.js`); };
      need(/\.say\(\w+, '([a-z]+)'/g, (k) => T.SAY[k], 'SAY'); need(/\.me\('([a-z]+)'\)/g, (k) => T.ME[k], 'ME'); need(/WORK\.([a-z]+)/g, (k) => T.WORK[k], 'WORK'); for (const [n, k] of [['hostage', 'HOSTAGE'], ['heist', 'HEIST'], ['score', 'SCORE']]) need(/SAY\.([a-zA-Z]+)/g, (q) => T[k][q], k, [n]); return out; }); t.eq(lost, [], 'nobody asks for a list that is not there');
    const talk = await t.page.evaluate(async () => { const { moment, pick } = await import('/src/moment.js'), { IDLE } = await import('/src/script.js'), o = []; for (let st = 0; st < 9; st++) for (const h of [2, 8, 13, 18, 22]) { await T.fresh({ save: { story: st }, hour: h }); G._m = null; for (const w in IDLE) if (pick(IDLE[w], moment(G)) === null) o.push([w, st, h]); } return o; }); t.eq(talk, [], 'Lou, Vin and Dice always have something on their mind');
  },
  async 'people talk about the time and the place they are in'(t) {
    const night = await listen(t, { x: -120, z: 170, hour: 1, seed: 3, save: { story: 9, rep: 100 } }), beach = await listen(t, { x: 200, z: -40, hour: 13, seed: 4, save: { story: 3 } }), wet = await listen(t, { x: 62, z: 30, hour: 18, rain: 1, seed: 5, save: { story: 3 } }), text = (L) => L.map((q) => q.line).join('\n');
    for (const [n, L] of [['night', night], ['beach', beach], ['rain', wet]]) t.more(L.length, 5, `${n}: people talk`); t.ok(!/morning|sun is|sunscreen|lunch|good day/i.test(text(night)), 'nobody says good morning at one at night'); t.ok(!/This is the Baron|pays the Baron|baron raised/i.test(text(night)), 'and the Baron is gone'); t.ok(!/last bus|tonight|rain is/i.test(text(beach)), 'nobody talks about the night at noon'); t.ok(!/degrees out|sun is|good day for the beach|too hot/i.test(text(wet)), 'nobody sunbathes in the rain');
    t.note(`${night.length}, ${beach.length} and ${wet.length} lines in a minute and a half each`);
  },
  async 'they notice you: a gun, blood, the dog, and what you did'(t) {
    const count = (L, re) => L.filter((q) => !q.me && re.test(q.line)).length, base = { x: 62, z: 30, hour: 14, save: { story: 3, rep: 0 } }, calm = await listen(t, { ...base, seed: 7 }), gun = await listen(t, { ...base, seed: 7, w: 'pistol', guns: { pistol: 50 } }), shop = await listen(t, { ...base, seed: 7, news: { shop: { shop: 'Karat & Sons' } } }), re = /gun|put that away|waistband|somebody here has|wallet|point that|loaded|trigger|die by|big gun|prepared|scaring/i;
    t.eq(calm.filter((q) => !q.me && re.test(q.line)).map((q) => q.line), [], 'empty hands, no word about a gun'); t.more(count(gun, re), 0, 'a gun gets noticed'); t.eq(count(calm, /Karat/), 0, 'no robbery, no news'); t.more(count(shop, /Karat/), 1, 'a robbery is the talk of the street');
  },
  async 'conversations are heard from the first word, one at a time'(t) {
    const r = await t.game(async (T) => { const { CHATS, ROWS } = await import('/src/talk.js'), G = T.G, L = [], say = G.ui.say, P = T.P, strip = (q) => q.slice(q.indexOf('|') + 1), where = {}; for (const c of [...Object.values(CHATS).flat(), ...ROWS]) c.forEach((l, i) => (where[strip(l)] ||= []).push([c, i])); let n = 0, broken = [], over = 0;
      for (const seed of [2, 3, 4]) { await T.fresh({ crowd: true, god: true, nocops: true, x: -170, z: -40, hour: 13, seed, save: { story: 2 } }); let cur = null; G.ui.say = function (p, line, ...a) { const w = where[line]; if (w) { const first = w.find(([, i]) => i === 0); if (cur && w.some(([c, i]) => c === cur[0] && i === cur[1] + 1)) { cur[1]++; } else if (first) { if (cur && cur[1] < cur[0].length - 1 && T.s.t - cur[2] < 4) over++; cur = [first[0], 0]; n++; } else broken.push(line); if (cur) cur[2] = T.s.t; } return say.call(this, p, line, ...a); }; const legs = [[0, 1], [1, 0], [0, -1], [-1, 0]]; await T.run(80, 1 / 30, (i) => { const k = legs[Math.floor(i / 340) % 4]; if (i % 340 < 160) { P.x += k[0] * 0.07; P.z += k[1] * 0.07; } }); G.ui.say = say; } void L; return { n, broken, over }; });
    t.more(r.n, 2, 'some were overheard'); t.eq(r.broken, [], 'never the middle of one'); t.eq(r.over, 0, 'never two at once'); t.note(`${r.n} conversations overheard in four minutes`);
  },
  async 'nothing comes back soon, and the street is not a wall of noise'(t) {
    const L = (await listen(t, { x: 62, z: 30, hour: 14, seed: 11, secs: 150, save: { story: 3 } })).filter((q) => !q.me).map((q) => q.line), soon = L.filter((l, i) => L.slice(Math.max(0, i - 12), i).includes(l)); t.eq(soon, [], 'no line twice within a dozen'); t.less(L.length, 60, 'lines in two and a half minutes'); t.more(L.length, 9, 'but it is alive');
  },
  async 'with the police on you nobody makes small talk'(t) {
    const r = await t.game(async (T) => { const { SAY, WORK, REACT } = await import('/src/talk.js'), strip = (q) => q.slice(q.indexOf('|') + 1), G = T.G, L = [], say = G.ui.say, small = new Set([...Object.values(SAY.pass).flat(), ...Object.keys(WORK).filter((k) => !k.includes('_')).flatMap((k) => WORK[k]), ...REACT].map(strip)); await T.fresh({ crowd: true, god: true, x: 62, z: 30, hour: 14, seed: 5, save: { story: 3 } }); T.s.setHeat(20); T.s.stars = 2; G.ui.say = function (p, l, ...a) { L.push(l); return say.call(this, p, l, ...a); }; await T.run(40, 1 / 30, () => { T.s.setHeat(20); T.s.stars = 2; T.s.evade = 0; T.P.z += 0.03; }); G.ui.say = say; return { n: L.length, small: L.filter((l) => small.has(l)) }; });
    t.more(r.n, 1, 'people react'); t.eq(r.small, [], 'and only to that');
  },
};
