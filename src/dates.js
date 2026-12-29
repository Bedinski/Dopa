// Evenings out. Every one is a short close-up with a choice or two and one thing to do with your thumb: tap on the beat, skip a stone, scare her a little.
import { clamp, money } from './util.js';
import * as City from './city.js';
import { DATES, GIFTS, WOMEN, woman } from './women.js';
import { TALK, PICKUP, STYLE, OUTSIDE, MINE, MOVIES } from './lovetalk.js';
import { voice } from './moment.js';
import { cut, PINK } from './love.js';
import { favor } from './favors.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), some = (L) => L[Math.floor(voice() * L.length) % L.length], CAB = 15;
const POSE = { angry: ['cross', 'hips'], cold: ['cross', 'hip'], flirt: ['hip', 'hip', 'stand'], smirk: ['hip', 'hips', 'cross'], laugh: ['stand', 'hip'], warm: ['stand', 'hip'], think: ['cross', 'stand'], tired: ['stand'], sad: ['stand'], worry: ['stand'], shock: ['stand'] };
/** three dishes: who orders what, and what she says when you guessed right */
const DISH = { wild: ['Extra hot. Two spoons', 'laugh: You remembered that I like to suffer.'], sharp: ['Clear soup, no nonsense', 'smirk: Correct. I hate that you knew that.'], sweet: ['Dumplings, and one more dumpling', 'warm: How did you KNOW? Do I have a dumpling face?'], cool: ['Whatever the chef is ashamed of', 'smirk: Finally. Somebody who orders like an adult.'] };
const LAST = [['Give her the last dumpling', 4, { wild: 'laugh: Too slow! ...Oh. You were giving it to me.', sharp: 'warm: A gentleman. Who did you rob to learn that?', sweet: 'warm: We share it. That is the rule. I just made the rule.', cool: 'smirk: I was about to take it. This is better.' }], ['Take it. No regrets', 1, { wild: 'laugh: Animal. I respect it.', sharp: 'cold: I am writing that down.', sweet: 'sad: ...I was looking at that one.', cool: 'think: Bold. Wrong, but bold.' }], ['Fight her for it', 3, { wild: 'laugh: I WIN. I bit you a little. Sorry. No, I am not.', sharp: 'smirk: You just lost to a fork. Think about that.', sweet: 'laugh: Stop! People are looking! I won!', cool: 'laugh: I have not done that since school. Never tell anybody.' }]];
const DONE = { stones: { wild: 'laugh: Did you SEE that one? It bounced off a guy!', sharp: 'smirk: Good angle. You were lucky with the wind.', sweet: 'laugh: Five! That is a record! I did not count, but it is!', cool: 'think: You threw that like it owed you something.' }, bottles: { wild: 'laugh: Again! Again! Give me the big one!', sharp: 'smirk: Your stance is bad and you hit everything. I hate that.', sweet: 'shock: They just... pop! Can I try? Am I allowed?', cool: 'flirt: Hm. I did not expect to enjoy watching that.' }, dance: { wild: 'laugh: You can MOVE! Who are you?', sharp: 'smirk: You counted. I heard you counting. It was sweet.', sweet: 'warm: Can we stay for one more? Just one. Or five.', cool: 'flirt: You lead well. I do not say that. I have never said that.' } };
const FLOP = { stones: 'smirk: That one just sank. It gave up.', bottles: 'think: The bottles are fine. The wall is not.', dance: 'laugh: That was my foot. And that was also my foot.' };
const FILM = { wild: 'laugh: I am rooting for the villain. I always root for the villain.', sharp: 'smirk: That is not how handcuffs work. Ask me how I know.', sweet: 'worry: Is the dog okay? Tell me the dog is okay.', cool: 'think: The lighting is dreadful. Do not stop it.' };
const THRILL = { stop: { wild: 'laugh: My heart! Feel that! We are doing this every day!', sharp: 'smirk: You broke nine laws. I counted. I stopped caring at four.', sweet: 'shock: I screamed the whole time! It was so good!', cool: 'flirt: Well. My hands are shaking. That does not happen.' }, dull: { wild: 'tired: My grandmother drives faster. She is dead.', sharp: 'think: That was safe. Was that the plan?', sweet: 'warm: It was nice to just drive around.', cool: 'flat: I saw a lot of traffic lights.' } };
const LOOT = { wild: 'laugh: We are RICH! I am never paying for gum again!', sharp: 'smirk: I did not see anything. I did not see it in great detail.', sweet: 'shock: We did a crime! I want to do it again! Is that bad?', cool: 'flirt: You were very calm in there. Come here.' };

export class Dates {
  constructor(L) { this.L = L; this.on = false; this.drive = null; }
  get G() { return this.L.G; }
  /** one scene at a time, and the city always comes back, whatever happens */
  async run(fn) {
    if (this.on) return; this.on = true; const G = this.G; this.next = null; try { await fn(); } catch (e) { console.error(e); G.ui.cine(false); G.ui.dark(false); G.scene.close(); G.zoom = null; G.ui.fade(false); G.busy = false; G.mode('play'); }
    this.on = false; G.ui.hearts(null); G.store(); const q = this.next; this.next = null; if (q) return q();
  }
  async open(id, o = {}) { const W = woman(id); this.got = 0; const D = await this.G.talkTo({ who: W.face || id, tint: W.tint, soft: true, face: this.L.pics[id], name: W.s, c: W.c, ...o }); D.id = id; D.W = W; return D; }
  /** one of her lines: 'mood: words' */
  async her(D, line, o = {}) { const [m, t] = cut(line); await D.say('you', t, { mood: m, pose: some(POSE[m] || ['stand']), ...o }); }
  me(D, t, o = {}) { return D.say('me', t, { mood: 'smirk', ...o }); }
  /** a script: her lines, yours, and choices that count */
  async play(D, S) { for (const l of S) { if (Array.isArray(l)) await this.choose(D, l); else if (l.startsWith('me: ')) await this.me(D, l.slice(4)); else await this.her(D, l); } }
  async choose(D, L, o) { await D.ask(L.map(([t, v, a]) => ({ t, go: async () => { this.heart(v); await this.her(D, a); } })), o); }
  /** what that did for you */
  heart(v) { this.got += v; const G = this.G; G.ui.hearts(clamp(this.got / 4, 0, 5), v); if (v > 0) G.audio.notes(v > 3 ? [79, 84, 88] : [79, 83], 'sine', 0.24, 0.08, 0.25); else if (v < 0) G.audio.notes([60, 55], 'sine', 0.26, 0.12, 0.3); G.buzz(v > 3 ? 25 : 10); }
  chat(D) { const L = TALK[D.W.type].chat, seen = (D.seen ||= []); const l = some(L.filter((q) => !seen.includes(q))); seen.push(l); return this.play(D, l); }

  /* ---------- meeting somebody ---------- */
  /** one of the eight, for the first time */
  meet(p) {
    const id = p.love, W = WOMEN[id], L = this.L, G = this.G; return this.run(async () => {
      p.near = 0; const D = await this.open(id, { npc: p, name: W.job }); await this.play(D, W.meet.slice(0, -1)); D.o.name = W.s; G.ui.title(W.s); await this.her(D, W.meet[W.meet.length - 1]); L.number(id, 7 + Math.max(0, this.got)); let walk = false;
      await D.ask([{ t: 'Walk with me', say: 'Walk with me for a bit.', go: async () => { walk = true; await this.her(D, some(TALK[W.type].yes)); } }, { t: 'I will call you', go: async () => { await this.her(D, some(TALK[W.type].num)); } }], { mood: 'warm' }); await D.end(); if (walk) L.join(id, p); this.saved(W);
    });
  }
  saved(W) { const G = this.G; G.pop(`${W.s}'s number`, 'In your phone', PINK); G.tip('smolder', 'Tap the phone and open Smolder to text her or ask her out.', 6); }
  /** anybody in a dress on the sidewalk. Three ways to start, and people differ in what works */
  flirt(p) {
    const L = this.L, G = this.G, id = L.idOf(p), W = woman(id), T = TALK[W.type]; p.flirted = true; if (L.of(id)) return this.hub(id, p); return this.run(async () => {
      const D = await this.open(id, { npc: p, name: 'She' }), K = STYLE[W.type]; await this.her(D, some(T.open)); const go = async (style) => { const k = K.indexOf(style); this.heart([6, 3, -2][k]); await this.her(D, some([T.good, T.fine, T.bad][k])); }, L3 = Object.keys(PICKUP).map((s) => ({ t: some(PICKUP[s]), go: () => go(s) })).sort(() => voice() - 0.5);
      await D.ask(L3, { mood: 'think' }); if (this.got < 6) await this.chat(D); else await this.her(D, some(T.again)); const ok = this.got >= 4; if (ok) { D.o.name = W.s; G.ui.title(W.s); await this.her(D, some(T.num)); L.number(id, 3 + this.got); } else await this.her(D, some(T.no)); await D.end(); if (ok) this.saved(W);
      const H = L.her; if (H && !L.of(H.id)?.share && L.of(H.id)?.t > 0) { L.mood(H.id, -14 * H.W.jeal - 3); setTimeout(() => L.her && G.ui.say(L.her.p || G.sim.player, cut(some(TALK[H.W.type].caught))[1], 3), 500); } else if (ok) L.leak(id, 0.4);
    });
  }

  /* ---------- talking to somebody you know ---------- */
  /** the one conversation everything starts from */
  hub(id, p) {
    const L = this.L, W = woman(id), T = TALK[W.type], R = L.of(id); return this.run(async () => {
      p.near = 0; const D = await this.open(id, { npc: p }), late = L.now - R.at > 700, first = !p.hello; p.hello = true; if (R.x) await this.her(D, W.leave || T.leave[0]); else if (R.m < 30) await this.her(D, some(T.stillmad)); else await this.her(D, first ? some(late ? T.tired : T.hi) : some(T.again)); R.at = L.now; await this.menu(D, id, p); await D.end(); if (!L.her && p.comes && !p.gone && !R.x) L.join(id, p);
    });
  }
  menu(D, id, p) {
    const L = this.L, G = this.G, W = D.W, T = TALK[W.type], R = L.of(id), S = L.S, bye = { t: 'Later', say: false, quiet: true }, mad = R.x || R.m < 30, rest = L.rest(id), O = [], mine = L.her?.id === id;
    if (mad) O.push({ t: 'Say sorry', say: some(MINE.sorry), no: L.now < (R.sry || 0), tag: L.now < (R.sry || 0) ? 'Give it time' : null, go: () => this.sorry(D, id) }); else {
      if (R.t === 2 && R.b >= 100) O.push({ t: 'Be my girlfriend', say: some(MINE.ask), go: () => this.ask(D, id) }); if (R.t === 3 && R.b >= 170 && R.key !== 2) O.push({ t: 'What do you need?', tag: 'Her favor', go: () => this.key(D, id) }); if (R.t === 4 && S.home !== id && G.estate.nest) O.push({ t: 'Move in with me', go: async () => { S.home = id; S.giftT = L.now + 300; this.heart(5); await this.her(D, W.move || some(T.move)); G.store(); } });
      if (!G.jobs.cur) O.push({ t: 'Let us go out', say: 'Let us go out. You and me.', tag: rest ? `${Math.ceil(rest / 60)} min` : null, go: () => (rest ? this.her(D, some(T.soon)).then(() => 'again') : this.where(D, id, p)) }); if (R.t > 0 && R.n > 0) O.push({ t: 'Kiss her', say: false, go: async () => { await this.kiss(D, id, true); this.after = true; } });
    }
    O.push({ t: 'I got you something', go: () => this.gifts(D, id) }); if (!mad) O.push(mine ? { t: 'See you later', say: some(MINE.bye), quiet: true, go: async () => { L.home(); } } : { t: 'Walk with me', go: async () => { await this.her(D, some(T.yes)); L.join(id, p); } }); O.push(bye); return D.ask(O).then(() => { if (this.after) { this.after = false; setTimeout(() => L.heckle(), 700); } });
  }
  /** where to? */
  async where(D, id, p) {
    const L = this.L, G = this.G, W = D.W, T = TALK[W.type], R = L.of(id), L8 = Object.keys(DATES).filter((k) => L.can(id, k) || G.funds < DATES[k].$); let kind = null; await D.ask([...L8.map((k) => ({ t: DATES[k].n, say: false, no: G.funds < DATES[k].$, tag: `${R.d[k] ? (W.love.includes(k) ? '♥ ' : W.hate === k ? '✕ ' : '') : ''}${DATES[k].$ ? money(DATES[k].$) : ''}` || null, go: async () => { kind = k; } })), { t: 'Maybe later', say: false, quiet: true }]); if (!kind) return; if (R.m < 40 && voice() < 0.4) { await this.her(D, some(T.nope)); return; } await this.her(D, W.hate === kind && R.d[kind] ? some(T.nope) : some(T.yes)); let cab = false;
    if (L.venue(kind)) await D.ask([{ t: 'I will drive', go: async () => {} }, { t: 'Take a cab', tag: money(CAB), no: G.funds < CAB + DATES[kind].$, say: 'Taxi!', go: async () => { cab = true; } }]); else await this.me(D, kind === 'drive' ? 'Get in. I will show you something.' : 'You keep watch. I do the talking.'); this.next = () => { if (cab) { G.pay(CAB); L.join(id, p); return this.start(id, kind, true); } L.set(id, kind, true); if (kind === 'drive') G.tip('ddrive', 'Get in any car. Drifts, jumps and near misses make her heart race.', 6); if (kind === 'rob') G.tip('drob', 'Walk into any store and rob it. She waits outside with the engine running.', 6); };
  }
  async gifts(D, id) { const L = this.L, G = this.G, T = TALK[D.W.type]; let k = null; await D.ask([...Object.keys(GIFTS).map((q) => ({ t: GIFTS[q].n, say: false, no: G.funds < GIFTS[q].$, tag: `${{ loves: '♥ ', hates: '✕ ' }[L.known(id, q)] || ''}${money(GIFTS[q].$)}`, go: async () => { k = q; } })), { t: 'Never mind', say: false, quiet: true }]); if (!k || !G.pay(GIFTS[k].$)) return 'again'; const R = L.of(id); await this.me(D, 'Here. This is for you.', { mood: 'warm' }); if (R.x) { if (L.moved(id, k)) { L.back(id); L.give(id, k); this.heart(4); await this.her(D, some(T.sorry)); } else { L.give(id, k, 0); await this.her(D, some(T.stillmad)); } return; } const r = L.give(id, k); this.heart(r.how === 'love' ? 5 : r.how === 'meh' ? -2 : 3); await this.her(D, some(T[r.how])); return; }
  async sorry(D, id) { const L = this.L, R = L.of(id), T = TALK[D.W.type]; R.sry = L.now + 120; if (R.x) return this.her(D, some(T.stillmad)); L.mood(id, 24); if (R.m >= 30) { this.heart(3); await this.her(D, some(T.sorry)); } else await this.her(D, some(T.stillmad)); }
  /** make it official */
  async ask(D, id) {
    const L = this.L, S = L.S, T = TALK[D.W.type], o = S.gf && S.gf !== id && !L.of(S.gf)?.x ? S.gf : null, R = L.of(id); if (R.m < 55) return this.her(D, some(T.notyet)); if (o && !L.of(o).share) { await this.her(D, some(T.other)); let end = false; await D.ask([{ t: `I will end it with ${L.who(o)}`, go: async () => { end = true; } }, { t: 'Let me think about it', quiet: true, go: async () => {} }]); if (!end) return; L.left(o); }
    this.heart(5); for (const l of D.W.girl || T.girl) await this.her(D, l); if (o && L.of(o)?.share) L.of(o).share = 1; L.official(id, !!(o && L.of(o)?.share)); await this.kiss(D, id, true);
  }
  /** the one favor */
  async key(D, id) { const F = favor(id); await this.play(D, F.ask); let go = false; await D.ask([{ t: 'Consider it done', go: async () => { go = true; } }, { t: 'Not today', quiet: true, go: async () => {} }]); if (go) this.next = () => this.work(id); }
  work(id) { const G = this.G, L = this.L, F = favor(id); L.of(id).key = 1; if (L.her?.id === id && F.alone) L.home(); if (G.jobs.cur) return; G.jobs.start({ id: 'love', name: F.n, pay: 0, she: id, run: F.run(id) }, 1, 'love'); }
  /** the favor went well */
  helped(id) { const L = this.L, R = L.of(id), W = woman(id), G = this.G; if (!R) return; R.key = 2; const at = L.her?.id === id ? L.her.p : null; return this.run(async () => { const D = await this.open(id, { npc: at }); await this.play(D, favor(id).done); await this.kiss(D, id); await D.end(); L.add(id, 12); L.mood(id, 40); G.xp(120); G.respect(20); G.pop(W.s, 'She will not forget it', PINK); }); }

  /* ---------- she found out ---------- */
  fight(p) {
    const L = this.L, id = p.love, R = L.of(id), W = woman(id), T = TALK[W.type], o = R.sus, O = woman(o), both = o && L.of(o)?.t > 1 && !L.of(o).x && voice() < 0.3; R.sus = null; return this.run(async () => {
      p.near = 0; const D = await this.open(id, { npc: p }); await this.her(D, W.jealous || some(T.jealous)); if (both) return this.pair(D, id, o, p);
      await D.ask([{ t: 'It is true. I am sorry', go: async () => { this.heart(1); L.mood(id, -22); L.add(id, -4); if (R.x) return; await this.her(D, some(T.sorry)); } }, { t: `${O ? O.s : 'She'}? Just a friend`, go: async () => { if (voice() < (W.type === 'sharp' ? 0.25 : 0.5)) { this.heart(1); await this.her(D, some(T.lied)); } else { this.heart(-4); L.mood(id, -48); if (!R.x) await this.her(D, some(T.caught)); } } }, { t: 'What if we keep it open?', go: async () => { if (R.m >= 45 && (['wild', 'cool'].includes(W.type) ? voice() < 0.75 : voice() < 0.3) && W.jeal < 0.95) { R.share = 1; this.heart(3); await this.her(D, some(T.share)); } else { this.heart(-3); L.mood(id, -30); if (!R.x) await this.her(D, some(T.caught)); } } }], { mood: 'cold' }); if (R.x) await this.her(D, W.leave || some(T.leave)); await D.end(); this.leaves(p);
    });
  }
  /** they compared notes */
  async pair(D, id, o, p) {
    const L = this.L, G = this.G, W = D.W, O = woman(o); await this.her(D, 'smirk: I brought somebody. We had coffee. We had a LOT of coffee.'); if (await D.swap({ who: O.face || o, tint: O.tint, name: O.s, c: O.c, face: L.pics[o] })) D.W = O; await this.her(D, `cold: Hi. ${O.s}. Remember me? From Tuesday?`); const cost = Math.min(800, Math.max(100, Math.round(G.funds * 0.1 / 50) * 50));
    await D.ask([{ t: 'I can explain', go: async () => { this.heart(-3); L.mood(id, -28); L.mood(o, -28); await this.her(D, `laugh: He can EXPLAIN. ${W.s}, he can explain!`); } }, { t: 'Dinner for both of you, on me', tag: money(cost), no: G.funds < cost, go: async () => { G.pay(cost); this.heart(2); L.mood(id, -6); L.mood(o, -6); await this.her(D, 'smirk: Without you. We are having the lobster. Twice.'); } }, { t: '(Run.)', say: false, quiet: true, go: async () => { L.mood(id, -18); L.mood(o, -18); await this.her(D, 'laugh: Look at him go. Honestly? Good form.'); } }], { mood: 'cold' }); await D.end(); this.leaves(p);
  }
  leaves(p) { const L = this.L; if (L.here === p) L.here = null; if (p && !p.gone) { p.near = 0; p.leave = this.G.sim.t; (L.gone ||= []).push(p); } }

  /* ---------- the evening itself ---------- */
  start(id, kind, cab) {
    const L = this.L, G = this.G, s = G.sim, P = s.player, K = DATES[kind], T = L.venue(kind); if (!G.pay(K.$)) return; return this.run(async () => {
      L.plan = null; if (G.way?.love) { G.way = null; G.plan(); } if (cab) { G.mode('cut'); G.audio.door(); await G.ui.fade(true); if (P.car) s.leaveCar(true); P.x = T.x; P.z = T.z; P.y = City.groundY(T.x, T.z); P.vx = P.vz = 0; s.warm?.(); G.snap(); } if (L.here?.love === id) { L.drop(L.here); L.here = null; }
      const room = { eat: 'noodle', dance: 'club', bet: 'casino', home: 'loft' }[kind]; if (room) G.halls[room]?.build(); const D = await this.open(id, room && G.rooms[room] ? { room, dx: { noodle: 2.6, club: 0.4, casino: 1, loft: 1.6 }[room] || 0, dz: { noodle: 1.6, club: 1.4, casino: 2, loft: 0.6 }[room] || 0 } : { at: { x: T.x + 1.4, z: T.z + 1.4 } }); if (cab) await G.ui.fade(false); await this[kind](D, id); await this.finish(D, id, kind);
    });
  }
  async eat(D, id) {
    const W = D.W, T = TALK[W.type], R = this.L.of(id); await this.her(D, some(T.hi)); const L = Object.keys(DISH).filter((k) => k !== W.type).sort(() => voice() - 0.5).slice(0, 2).concat(W.type).sort(() => voice() - 0.5); await D.ask(L.map((k) => ({ t: DISH[k][0], say: `For her: ${DISH[k][0][0].toLowerCase()}${DISH[k][0].slice(1)}.`, go: async () => { this.heart(k === W.type ? 4 : 0); await this.her(D, k === W.type ? DISH[k][1] : 'think: Not what I would have picked. I will eat it anyway.'); } })), { mood: 'think' });
    if (W.tales && R.s < W.tales.length) await this.play(D, W.tales[R.s++]); else await this.chat(D); await this.chat(D); await this.choose(D, LAST.map(([t, v, a]) => [t, v, a[W.type]]), { mood: 'smirk' });
  }
  async dance(D, id) { const W = D.W; await this.her(D, some(TALK[W.type].hi)); await this.me(D, 'Come on. One song.'); if (D.live) { this.G.scene.duo('dance', 'you'); D.last = null; } const k = await this.beat(D); this.closeUp(D); this.heart(Math.round(k * 11) - 1); await this.her(D, k > 0.5 ? DONE.dance[W.type] : FLOP.dance); await this.chat(D); void id; }
  async beach(D) { const W = D.W; await this.chat(D); await this.her(D, 'smirk: Flat stone. Ten bucks says it sinks.'); const k = await this.aim(D, { n: 4, label: 'Tap in the pink to skip it', hit: ['Three skips', 'Five skips', 'Seven skips'], miss: 'Plop', w: 0.2, sound: 'swish' }); this.heart(Math.round(k * 9)); await this.her(D, k > 0.4 ? DONE.stones[W.type] : FLOP.stones); await this.chat(D); }
  async shoot(D) { const W = D.W; await this.her(D, 'smirk: Six bottles, one wall. Loser buys the next six.'); const k = await this.aim(D, { n: 6, label: 'Tap when it is on the bottle', hit: ['Smash', 'Clean', 'Dead center'], miss: 'Wall', w: 0.15, sound: 'glass', speed: 1.25 }); this.heart(Math.round(k * 10)); await this.her(D, k > 0.4 ? DONE.bottles[W.type] : FLOP.bottles); await this.chat(D); }
  /** one spin. Losing well is worth something too */
  async bet(D) {
    const G = this.G, W = D.W, num = 1 + Math.floor(voice() * 36); await this.her(D, `flirt: ${num}. It is always ${num}. Do not ask me why.`); let stake = 0, how = null; await D.ask([{ t: `${money(100)} on ${num}`, tag: 'Pays 12x', no: G.funds < 100, go: async () => { stake = 100; how = 'num'; } }, { t: `${money(200)} on red`, tag: 'Pays 2x', no: G.funds < 200, go: async () => { stake = 200; how = 'red'; } }, { t: 'You blow on the dice, I watch', go: async () => { how = 'none'; this.heart(2); } }], { mood: 'flirt' }); if (stake) G.pay(stake);
    for (let i = 0; i < (D.skip || G.fast ? 1 : 9); i++) { G.audio.tick(); G.ui.game(String(1 + Math.floor(voice() * 36)), 'num'); await wait(G.fast ? 1 : 70 + i * 32); } const red = voice() < 0.5, win = how === 'num' ? voice() < 0.16 : how === 'red' ? red : voice() < 0.4; G.ui.game(how === 'num' && win ? String(num) : how === 'red' ? (red ? 'Red' : 'Black') : String(1 + Math.floor(voice() * 36)), win ? 'num good' : 'num'); await wait(G.fast ? 1 : 900); G.ui.game(null);
    if (win && stake) { G.earn(stake * (how === 'num' ? 12 : 2), null, true); G.audio.cash(true); } this.heart(win ? 8 : 2); await this.her(D, win ? { wild: 'laugh: YES! YES! I am a WITCH!', sharp: 'shock: That is one in thirty-seven. That does not happen. Do it again.', sweet: 'laugh: We won! I kissed a stranger! Sorry! I was happy!', cool: 'smirk: Of course. I told you the number.' }[W.type] : { wild: 'laugh: The house always wins. Let us rob the house.', sharp: 'smirk: Mathematically, we deserved that.', sweet: 'worry: Was that a lot? That looked like a lot.', cool: 'flat: Money. There is always more of it.' }[W.type]); await this.chat(D);
  }
  async home(D) { const W = D.W, L = MOVIES.slice().sort(() => voice() - 0.5).slice(0, 3); await this.her(D, some(TALK[W.type].home.map((l) => `warm: ${l}`))); await D.ask(L.map(([t, l]) => ({ t, say: `${t}. Trust me.`, go: async () => { this.heart(3); await this.her(D, `laugh: ${l}`); } })), { mood: 'smirk' }); await this.her(D, FILM[W.type]); await D.ask([['Yawn, and put your arm around her', 4, 'laugh: Smooth. Did you learn that in 1955?'], ['Give her the whole blanket', 4, 'warm: Now you are cold. Come under here, you idiot.'], ['Talk all the way through it', W.type === 'wild' ? 4 : -1, W.type === 'wild' ? 'laugh: Yes! Louder! I hate this movie!' : 'cold: One more word and you sleep in the movie.']].map(([t, v, a]) => ({ t, say: false, go: async () => { this.heart(v); await this.her(D, a); } }))); await this.chat(D); }

  /* ---------- how it went ---------- */
  async finish(D, id, kind) {
    const L = this.L, G = this.G, R = L.of(id), W = D.W, T = TALK[W.type], love = W.love.includes(kind), hate = W.hate === kind, same = R.lastD === kind; if (!R) return D.end(); const g = this.got, n = L.add(id, (6 + Math.max(-4, g)) * (love ? 1.5 : hate ? 0.55 : 1) * (same ? 0.75 : 1)), how = g >= 13 ? 'great' : g >= 6 ? 'okay' : 'poor';
    R.n++; R.d[kind] = (R.d[kind] || 0) + 1; R.lastD = kind; R.out = L.now; L.mood(id, { great: 14, okay: 6, poor: -6 }[how] + (love ? 5 : hate ? -8 : 0)); await this.her(D, some(T[how])); let stay = false, kissed = false; G.ui.hearts(null);
    if (how !== 'poor' && R.m >= 35) { await this.her(D, some(T.lean)); await D.ask([{ t: '(Kiss her)', say: false, go: async () => { kissed = await this.kiss(D, id); } }, { t: 'Good night', say: some(MINE.bye), quiet: true, go: async () => {} }], { mood: 'flirt' }); if (kissed && R.t > 1 && (how === 'great' || kind === 'home' || R.t > 2)) await D.ask([{ t: kind === 'home' ? 'Stay the night' : 'My place is close', say: kind === 'home' ? some(['Stay.', 'Do not go yet.']) : some(MINE.night), go: async () => { stay = true; } }, { t: 'Get home safe', quiet: true, go: async () => {} }], { mood: 'flirt' }); }
    if (stay) await this.night(D, id); await D.end(); L.plan = null; if (!stay || L.S.home !== id) { if (L.her?.id === id) { const p = L.her.p; L.her = null; L.drop(p); } } G.pop(how === 'great' ? 'Great night' : how === 'okay' ? 'Good night' : 'Rough night', n > 0 ? `+${n} ♥` : `${n} ♥`, PINK); G.xp(25 + (how === 'great' ? 25 : 0)); const hit = L.leak(id, stay ? 1.2 : 1); if (kissed && !stay && !hit) setTimeout(() => L.heckle(), 600);
  }
  closeUp(D) { if (D.live) this.G.scene.apart(); D.last = null; D.n = 0; }
  /** she decides too. Returns whether there was one */
  async kiss(D, id, quick) {
    const L = this.L, G = this.G, R = L.of(id), T = TALK[D.W.type], S = G.scene; if (R.m < 45 && !quick) { await this.her(D, some(T.duck)); return false; } if (D.live) { S.duo('near', 'you'); D.last = null; if (!D.skip) await wait(quick ? 700 : 1100); S.duo('kiss', 'you'); G.ui.dim(true); G.audio.notes([64, 71, 76, 80], 'sine', 0.16, 0.22, 0.9); if (!D.skip) for (let i = 0; i < 4 && !D.skip; i++) { G.audio.thump(); G.buzz(12); await wait(620); } G.ui.dim(false); this.closeUp(D); } const first = !R.kiss; R.kiss = 1; L.add(id, first ? 8 : L.now > (R.kissT || 0) ? 3 : 0); R.kissT = L.now + 90; L.mood(id, 4); await this.her(D, some(T.kissed)); return true;
  }
  /** the door closes. What the neighbors heard, and coffee */
  async night(D, id) {
    const L = this.L, G = this.G, R = L.of(id), W = D.W, T = TALK[W.type], S = G.scene, s = G.sim, P = s.player; await this.her(D, W.bed ? W.bed[Math.min(R.nights || 0, W.bed.length - 1)] : some(T.bed)); if (D.live) { S.duo('near', 'you'); D.last = null; } await this.her(D, some(T.tease), { still: D.live }); G.audio.door(); G.ui.dark(true); S.on = false; G.ui.title(''); await wait(G.fast ? 1 : 500); const L3 = OUTSIDE.slice().sort(() => voice() - 0.5).slice(0, 3); for (const [who, t, snd] of L3) { if (D.skip) break; G.audio[snd]?.(); G.buzz(15); await G.ui.line(who || '', t, '#cbbda6'); }
    D.skip = false; const T2 = L.venue('home'); if (s.room) G.goOut(); if (P.car) s.leaveCar(true); P.x = T2.x; P.z = T2.z; P.y = City.groundY(T2.x, T2.z); P.vx = P.vz = 0; G.gfx.hour = 8.6; P.hp = P.maxHp; s.setHeat(0); G.snap(); if (D.live) { S.apart(); D.set({ ...D.o, npc: null, room: 'loft', dx: 1.6, dz: 0.6 }); D.last = null; } G.ui.title('The next morning'); await wait(G.fast ? 1 : 700); G.ui.dark(false); G.audio.notes([72, 76, 79, 84], 'triangle', 0.18, 0.16, 0.5);
    R.nights = (R.nights || 0) + 1; L.S.rest = L.now + 600; G.fit(); L.add(id, 8); L.mood(id, 12); await this.her(D, W.morn ? W.morn[(R.nights - 1) % W.morn.length] : some(T.morn), { shot: 'mid' }); await D.ask([{ t: 'Coffee?', say: 'Coffee? It is the only thing I can cook.', go: async () => { this.L.add(id, 2); await this.her(D, { wild: 'laugh: Black, like your criminal record.', sharp: 'warm: You washed a cup. For me. Be careful, I could get used to it.', sweet: 'warm: You burned coffee. How? I love it.', cool: 'smirk: This is terrible. Make me another one.' }[W.type]); } }, { t: 'Five more minutes', go: async () => { this.L.add(id, 2); await this.her(D, some(T.stay)); } }, { t: 'I have to go', quiet: true, go: async () => { this.L.mood(id, -4); await this.her(D, 'smirk: Sure. Crime does not do itself.'); } }], { mood: 'warm' }); setTimeout(() => G.pop('Well rested', 'Tougher for ten minutes', 'hot'), 900);
  }

  /* ---------- in the car, and with a gun in your hand ---------- */
  /** her heart rate: speed, slides, jumps and close calls push it up, standing around lets it drop */
  driving(dt) {
    const L = this.L, G = this.G, Q = L.plan, c = G.sim.player.car, H = L.her; if (!H || !Q) return; if (!c) { if (Q.k > 0.02 || Q.go) G.ui.foe(`${H.W.s}: get back in`, Q.k); return; } if (!Q.go) { Q.go = true; Q.t = 0; Q.left = 80; L.bark('with', true); } Q.left -= dt; const v = c.speed; Q.k = clamp(Q.k + dt * (v > 20 ? 0.03 : v > 13 ? 0.014 : v < 4 ? -0.02 : 0.002), 0, 1); G.ui.foe(`${H.W.s}: ${Q.k > 0.75 ? 'screaming' : Q.k > 0.45 ? 'gripping the seat' : Q.k > 0.2 ? 'smiling' : 'checking her phone'}`, Q.k); if ((Q.k >= 1 || Q.left <= 0) && !G.sim.stars && v < 60) { if (v > 3) { Q.brake = true; G.ui.foe(`${H.W.s}: stop the car!`, Q.k); if (Q.left > -14) return; } this.parked(Q); }
  }
  /** something exciting happened: n is how much */
  thrill(n) { const Q = this.L.plan; if (Q?.kind === 'drive' && Q.go) { Q.k = clamp(Q.k + n, 0, 1); if (n > 0.05 && voice() < 0.3) this.L.bark('fast'); } }
  parked(Q) { const L = this.L, id = Q.id, k = Q.k; L.plan = null; this.G.ui.foe(null); return this.run(async () => { const D = await this.open(id, {}); this.heart(Math.round(k * 12)); await this.her(D, THRILL[k > 0.5 ? 'stop' : 'dull'][D.W.type]); await this.chat(D); await this.finish(D, id, 'drive'); }); }
  /** you walked out of a store with the money and she was there */
  robbed(v) { const L = this.L, Q = L.plan; if (Q?.kind !== 'rob' || !L.her || v < 1) return; Q.v = v; Q.done = true; }
  spoils() { const L = this.L, Q = L.plan, id = Q.id; L.plan = null; return this.run(async () => { const D = await this.open(id, { npc: L.her?.p && !L.her.p.gone ? L.her.p : null }); this.heart(clamp(6 + Math.round(Q.v / 250), 6, 13)); await this.her(D, LOOT[D.W.type]); await this.chat(D); await this.finish(D, id, 'rob'); }); }

  /* ---------- one thumb ---------- */
  /** a ring closes, tap when it meets the circle. Returns 0 to 1 */
  beat(D) {
    const G = this.G, n = 10, gap = G.fast ? 90 : 860, win = gap * 0.2, ui = G.ui; if (D.skip) return Promise.resolve(0.5); return new Promise((ok) => {
      const t0 = performance.now() + gap * 2, hit = Array(n).fill(0); let last = -1, done = false; ui.game('Tap on the beat', 'ring'); const end = (v) => { if (done) return; done = true; clearInterval(iv); ui.say1 = null; ui.game(null); D.skip = false; ok(v ?? hit.reduce((a, b) => a + b, 0) / n); }, iv = setInterval(() => { const t = performance.now() - t0, i = Math.max(0, Math.ceil((t - win) / gap)); if (i >= n) return end(); const left = (i * gap - t) / gap; ui.pulse(1 + Math.max(-0.12, left) * 1.5, left); const b = Math.floor(t / gap); if (b !== last && b >= 0) { last = b; G.audio.notes(b % 4 === 0 ? [45, 52] : [45], 'triangle', 0.26, 0, 0.3); } }, 16);
      ui.say1 = (hard) => { if (hard) return end(0.5); const t = performance.now() - t0, i = Math.round(t / gap), off = Math.abs(t - i * gap); if (i < 0 || i >= n || hit[i]) return; if (off < win) { hit[i] = off < win * 0.55 ? 1 : 0.7; ui.mark(hit[i] === 1 ? 'Perfect' : 'Good', true); G.audio.notes([69 + [0, 3, 7, 10, 12][i % 5]], 'sine', 0.24, 0, 0.3); G.buzz(12); } else { hit[i] = 0.001; ui.mark(t < i * gap ? 'Early' : 'Late'); } };
    });
  }
  /** a marker runs back and forth, tap while it is in the pink. Returns 0 to 1 */
  aim(D, { n, label, hit, miss, w, sound, speed = 1 }) {
    const G = this.G, ui = G.ui; if (D.skip) return Promise.resolve(0.5); return new Promise((ok) => {
      let i = 0, sum = 0, done = false, at = 0.3 + voice() * 0.4, t0 = performance.now(), hold = 0; ui.game(label, 'slide'); const pos = (t) => 0.5 - 0.5 * Math.cos((t - t0) / 1000 * (G.fast ? 14 : 2.5 * speed + i * 0.22)), end = (v) => { if (done) return; done = true; clearInterval(iv); ui.say1 = null; ui.game(null); D.skip = false; ok(v ?? sum / n); }, iv = setInterval(() => { const t = performance.now(); if (hold) { if (t < hold) return; hold = 0; t0 = t; if (i >= n) return end(); at = 0.18 + voice() * 0.64; } ui.sweep(pos(t), at, w, n - i); if (t - t0 > 14000) end(); }, 16);
      ui.say1 = (hard) => { if (hard) return end(0.5); if (hold) return; const x = pos(performance.now()), off = Math.abs(x - at), good = off < w / 2 + 0.02; i++; if (good) { sum += off < w / 5 ? 1 : 0.8; G.audio[sound]?.(); G.buzz(20); } else G.audio.click(); ui.mark(good ? hit[off < w / 5 ? 2 : off < w / 3 ? 1 : 0] : miss, good); hold = performance.now() + (G.fast ? 30 : 620); };
    });
  }
}
/** for the tests: everything that is said in this file */
export const SPOKEN = { DISH, LAST, DONE, FLOP, FILM, THRILL, LOOT };
