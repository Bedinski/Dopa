// People who come up to you with something on their mind: a shoulder in the chest, a toll nobody voted for, a husband with the wrong
// number, a gold watch that is not gold. They walk over, say it, and the round buttons turn into your answers. Nothing here stops the
// game: walk away and they shout after you. What you do comes back, too: somebody you robbed may return with friends.
import { rnd, dist } from './util.js';
import { ARC } from './mug.js';
import { ARCKEY } from './pc.js';
import { RUNIN } from './talk.js';
import { moment, pick, fill } from './moment.js';
import { nerve, stand, draw, bolt, ring, shoved, beaten } from './nerve.js';

const KEY = ['rob', 'threat', 'grab'], TOUGH = ['muscle', 'biker', 'punk', 'camo'], plain = (p) => !p.kind || p.kind === 'party' || p.kind === 'surf' || p.kind === 'loud';
/** who: who comes over. gate: when it can happen. opts: answer, words on the button, icon, colour. n: how many friends come along */
export const MEET = {
  bump: { who: (p) => plain(p) || TOUGH.includes(p.kind), opts: [['sorry', 'Sorry', 'ok'], ['stare', 'Stare', 'eye'], ['shove', 'Shove', 'fists', 'ex']] },
  toll: { who: (p) => TOUGH.includes(p.kind), gate: (G) => !G.folk.has('thug'), make: ['punk', 'biker'], n: 1, opts: [['pay', 'Pay $50', 'rob'], ['no', 'Refuse', 'no', 'ex'], ['scare', 'Scare', 'threat']] },
  jealous: { who: (p) => plain(p) && !p.kind, opts: [['calm', 'Not me', 'ok'], ['who', 'Which wife?', 'threat', 'ex'], ['drink', 'Drink $20', 'rob']] },
  watch: { who: (p) => plain(p), opts: [['buy', 'Pay $60', 'rob'], ['haggle', 'Haggle', 'threat'], ['take', 'Take it', 'fists', 'ex']] },
  scare: { who: (p) => plain(p), opts: [['take', 'Do it', 'ok'], ['more', 'Ask $300', 'rob'], ['no', 'No', 'no']] },
  lost: { who: (p) => p.kind === 'tourist' || p.kind === 'loud', make: ['tourist'], opts: [['help', 'Help', 'ok'], ['lie', 'Lie', 'threat'], ['rob', 'Rob', 'rob', 'ex']] },
  snap: { who: (p) => plain(p), gate: (G) => { const s = G.sim; return s.t - (s.player.killT ?? -999) < 90 || s.t - (G.life.mugT ?? -999) < 70; }, opts: [['pay', 'Pay $200', 'rob'], ['take', 'Take it', 'fists', 'ex'], ['bluff', 'Bluff', 'eye']] },
  fan: { who: (p) => plain(p), gate: (G) => G.sim.rank > 1 || !!G.infamy.now, opts: [['pose', 'Pose', 'ok'], ['charge', 'Ask $20', 'rob'], ['no', 'Refuse', 'no']] },
  bet: { who: (p) => p.kind === 'muscle' || p.kind === 'camo', make: ['muscle'], gate: (G) => G.sim.player.hp > G.sim.player.maxHp * 0.7, opts: [['take', 'Bet $100', 'fists'], ['more', 'Bet $300', 'fists', 'ex'], ['no', 'No', 'no']] },
  payback: { who: () => false, n: 1, gate: (G) => !!G.runin.grudge && G.sim.t > G.runin.grudge.t, opts: [['give', 'Pay back', 'rob'], ['fight', 'Fight', 'fists', 'ex'], ['scare', 'Scare', 'threat']] },
  want: { talk: true, opts: [['yes', "I'll help", 'ok'], ['no', 'Not now', 'no']] },
  chat: { talk: true, opts: [['ask', 'Ask around', 'threat'], ['nice', 'Be nice', 'ok'], ['insult', 'Insult', 'no', 'ex']] },
};
ARC.chat_flirt = ['Flirt', 'mercy', 'fl']; ARCKEY.chat_flirt = KEY[1];
for (const id in MEET) MEET[id].opts.forEach(([o, label, icon, cls], i) => { ARC[`${id}_${o}`] = [label, icon, cls || 'th']; ARCKEY[`${id}_${o}`] = KEY[i]; });

export class Runin {
  constructor(G) { this.G = G; this.reset(); }
  reset() { this.free(); this.cur = null; this.job = null; this.wait = 25; this.last = []; this.grudge = null; this.nice = -99; }
  /** the street is quiet and so are you */
  get calm() { const G = this.G, s = G.sim, P = s.player; return G.m === 'play' && !s.stars && !s.room && !P.car && !P.dead && !P.host && !P.fly && !G.jobs.cur && !G.turf.fight && !G.street.stick && !G.street.near() && !G.infamy.T && !G.eye.on && !G.busy && !s.locked && !(G.foe && !G.foe.dead) && (s.alarm || 0) < 0.35 && !P.point && !G.life.mark?.deal; }
  say(p, L, secs = 2.8) { const M = moment(this.G), l = pick(L, M); if (l !== null) this.G.ui.say(p, fill(l, M), secs); }
  me(L) { const M = moment(this.G), l = pick(L, M); if (l !== null) this.G.ui.say(this.G.sim.player, fill(l, M), 1.7, 'me'); }

  /* ---------- finding somebody ---------- */
  /** a passer-by who fits, or somebody new from round the corner */
  find(D) {
    const G = this.G, s = G.sim, P = s.player; let b = null, bd = 17; for (const p of s.peds) { if (p.role !== 'ped' || !['walk', 'idle'].includes(p.state) || p.dead || p.gone || p.room || p.keep || p.pin || p.buy || p.robbed || p.angry || p.stirred || p.met || p.lame || p.out || p.high || p.star || p.deal || p.fly || !D.who(p)) continue; const d = dist(p.x, p.z, P.x, P.z); if (d < bd && d > 3 && s.los(p.x, p.z, P.x, P.z)) { bd = d; b = p; } }
    return b || (D.make ? this.bring(G.life.make(rnd.pick(D.make), { x: 0, z: 0 })) : null);
  }
  /** put somebody on the pavement just out of sight */
  bring(o, near) {
    const s = this.G.sim, q = near ? null : this.G.infamy.spot(12, 20); let x, z; if (near) { for (let i = 0; i < 10 && x === undefined; i++) { const a = rnd() * 6.28, u = near.x + Math.sin(a) * 1.6, w = near.z + Math.cos(a) * 1.6; if (!s.hitStatic(u, w, 0.5)) { x = u; z = w; } } } else if (q) [x, z] = q; if (x === undefined) return null; s.freeActor(); const p = s.addPed({ ...o, x, z, role: 'ped', state: 'walk' }); if (p) { p.home = null; p.lim = null; p.pin = false; p.star = null; } return p || null;
  }
  start(id, who) {
    const G = this.G, s = G.sim, D = MEET[id]; let p = who || (id === 'payback' ? this.bring(this.grudge.o) : this.find(D)); if (!p) return false; const L = [p]; if (D.n) for (let i = 0; i < D.n + (id === 'payback' && G.save.lvl > 6 ? 1 : 0); i++) { const q = s.peds.find((o) => o !== p && !L.includes(o) && o.role === 'ped' && o.kind === p.kind && p.kind && ['walk', 'idle'].includes(o.state) && !o.pin && !o.lame && !o.out && !o.star && dist(o.x, o.z, p.x, p.z) < 7) || this.bring(G.life.make(p.kind && TOUGH.includes(p.kind) ? p.kind : 'punk', { x: 0, z: 0 }), p); if (q) L.push(q); }
    if (D.n && L.length < 2) return false; const E = this.cur = { id, D, p, L, on: false, t: 0, opts: [] }; for (const q of L) { q.met = true; q.keep = true; q.state = 'meet'; q.t = 60; q.doing = null; q.pal = null; q.tgt = null; q.pin = false; q.wx = q.x; q.wz = q.z; } if (id === 'toll' || id === 'bet') for (const q of L) q.nerve = 'fight'; this.last.push(id); if (this.last.length > 4) this.last.shift(); if (id === 'payback') { E.owe = this.grudge.n; E.sour = this.grudge.sour; this.grudge = null; } return E;
  }
  /** talk to anybody on the street: the yellow button starts it */
  talk(p) { const P = this.G.sim.player; if (this.cur || !this.can(p)) return false; const E = this.start('chat', p); if (!E) return false; P.h = Math.atan2(p.x - P.x, p.z - P.z); E.on = true; E.opts = this.answers(E); p.wx = undefined; p.talked = this.G.life.t + 25; p.actor.play('wave'); p.waveT = 0.8; return true; }
  can(p) { return !!p && p.role === 'ped' && ['walk', 'idle', 'chat'].includes(p.state) && !p.deal && !p.robbed && !p.angry && !p.stirred && !p.high && !p.shop && !p.keep && !p.buy && !(p.talked > this.G.life.t) && !['beat', 'thug', 'jogger'].includes(p.kind); }
  answers(E) { const L = E.D.opts.map(([o]) => `${E.id}_${o}`); if (E.id === 'chat' && this.G.love.lady(E.p)) L[1] = 'chat_flirt'; return L; }

  /* ---------- the buttons ---------- */
  arc() { const E = this.cur; return E?.on ? E.opts : null; }
  act(k) {
    const E = this.cur, G = this.G; if (!E?.on || !E.opts.includes(k)) return false; const o = k.slice(E.id.length + 1), p = E.p; if (o === 'flirt') { G.audio.click(); this.end(); G.love.dates.flirt(p); return true; } const P = G.sim.player; E.on = false; E.opts = []; E.t = 0; E.done = true; P.h = Math.atan2(p.x - P.x, p.z - P.z); this.me(RUNIN[E.id].me[o]); G.audio.click();
    G.life.after(o === 'shove' ? 0.25 : 1.05, () => { if (this.cur === E && !p.dead && !p.gone && p.state === 'meet') this[`${E.id}_${o}`](p, E, RUNIN[E.id]); }); return true;
  }
  /** let everybody go back to what they were doing */
  free() { for (const q of this.cur?.L || []) { q.keep = false; if (q.dead || q.gone || q.state !== 'meet') continue; q.state = 'walk'; q.tgt = null; q.wx = undefined; q.doing = null; } }
  end() { if (!this.cur) return; if (this.cur.id !== 'chat') this.wait = rnd.range(35, 60); this.free(); this.cur = null; }
  /** they all come at you */
  war(E) { const s = this.G.sim; const L = E.L; this.end(); for (const q of L) if (!q.dead && !q.gone && q.role === 'ped' && !q.out && !q.lame) { q.angry = true; stand(s, q, 'quiet'); } }
  /** do they believe you mean it? */
  bold(base) { const s = this.G.sim; return rnd() < base + s.rank * 0.09 + (s.out ? 0.25 : 0) + (this.G.infamy.bad ? 0.12 : 0) + (s.buff.dread || 0) * 0.4; }

  /* ---------- what your answers do ---------- */
  bump_sorry(p, E, T) { const k = rnd() < 0.35; this.say(p, k ? T.kind : T.fine); if (k) this.G.respect(1); this.end(); }
  bump_stare(p, E, T) { if (nerve(this.G.sim, p) !== 'fight' ? this.bold(0.7) : this.bold(0.3)) { this.say(p, T.back); this.G.respect(1); this.end(); } else { this.say(p, T.on); this.war(E); } }
  bump_shove(p) { const s = this.G.sim; this.end(); s.push(s.player, p); }
  toll_pay(p, E, T) { if (!this.G.pay(50)) return this.toll_no(p, E, T); this.say(p, T.paid); this.end(); }
  toll_no(p, E, T) { this.say(p, T.on); this.war(E); }
  toll_scare(p, E, T) { const G = this.G; if (this.bold(0.35)) { this.say(p, T.back); G.respect(2); G.xp(10); const L = E.L; this.end(); for (const q of L) bolt(G.sim, q, G.sim.player.x, G.sim.player.z, 6); return; } this.say(p, T.gun); const q = E.L[1]; this.war(E); if (G.save.story > 1 && q && !q.dead) draw(G.sim, q, 1.2, 'quiet'); }
  jealous_calm(p, E, T) { if (rnd() < 0.6) { this.say(p, T.ok); this.end(); } else { this.say(p, T.on); this.war(E); } }
  jealous_who(p, E, T) { this.G.respect(1); this.say(p, T.on); this.war(E); }
  jealous_drink(p, E, T) { const G = this.G; if (!G.pay(20)) return this.jealous_calm(p, E, T); this.say(p, T.pal); G.respect(1); G.life.stash(p) || G.xp(12); this.end(); }
  watch_buy(p, E, T, cost = 60) { const G = this.G; if (!G.pay(cost)) { this.say(p, T.no); return this.end(); } this.say(p, cost < 60 ? T.deal : T.sold); p.wad = cost; const real = rnd() < 0.35; G.life.after(2.6, () => { if (real) G.pop('The watch is real', G.earn(rnd.int(180, 320), null, true), 'hot'); else { G.pop('The watch is plastic', null, 'bad'); p.stirred = false; } }); this.end(); if (!p.dead) { p.state = 'walk'; p.sp = 3; } }
  watch_haggle(p, E, T) { if (rnd() < 0.6) return this.watch_buy(p, E, T, 25); this.say(p, T.no); this.end(); }
  watch_take(p) { this.rob(p); }
  rob(p) { const L = this.G.life; this.end(); if (p.dead || p.gone) return; p.state = 'idle'; L.mark = p; L.stop(p); p.deal = 1; L.after(0.3, () => L.answer(p, L.tough(p), 1.3)); }
  lost_help(p, E, T) { const G = this.G; this.say(p, T.thanks); G.respect(2); G.earn(rnd.int(10, 25), null, true); G.audio.cash(); this.end(); }
  lost_lie(p, E, T) { this.say(p, T.lied); this.G.xp(8); this.end(); }
  lost_rob(p) { this.rob(p); }
  snap_pay(p, E, T) { if (!this.G.pay(200)) return this.snap_bluff(p, E, T); this.say(p, T.paid); this.end(); }
  snap_take(p, E, T) { const G = this.G, s = G.sim; if (this.bold(0.45)) { this.say(p, T.gave); G.respect(1); G.xp(10); this.end(); bolt(s, p, s.player.x, s.player.z, 8); return; } this.say(p, T.ran); this.end(); s.caller = null; ring(s, p); }
  snap_bluff(p, E, T) { const s = this.G.sim; if (this.bold(0.45)) { this.say(p, T.fold); this.end(); return; } this.say(p, T.ran); this.end(); s.caller = null; ring(s, p); }
  fan_pose(p, E, T) { const G = this.G, s = G.sim; p.doing = 'film'; G.respect(2); this.say(p, T.snap); for (const q of s.peds) if (q !== p && q.role === 'ped' && ['walk', 'idle'].includes(q.state) && !q.pin && dist(q.x, q.z, p.x, p.z) < 8) { q.state = 'idle'; q.t = q.kept = 4; q.doing = 'film'; q.h = Math.atan2(s.player.x - q.x, s.player.z - q.z); } s.player.actor.play('wave'); G.life.after(1.8, () => this.cur === E && this.end()); }
  fan_charge(p, E, T) { const G = this.G; this.say(p, T.paid); G.earn(20, null, true); G.respect(1); G.audio.cash(); this.end(); }
  fan_no(p, E, T) { this.say(p, T.sad); this.end(); }
  bet_take(p, E, T, n = 100) { const G = this.G, s = G.sim; if (G.funds < n) { G.pop("You don't have that much", null, 'bad'); this.say(p, T.bye); return this.end(); } this.say(p, T.go); this.end(); p.keep = true; p.bet = n; p.hp = p.hp0 = Math.max(p.hp, 60 + G.save.lvl * 3); p.hard = n > 100 ? 1.3 : 1; p.angry = true; stand(s, p, 'quiet'); p.t = 60; this.job = { k: 'bet', p, n, t: 60, pin: G.pin, w: s.player.w }; G.pin = s.player.w = 'fists'; }
  bet_more(p, E, T) { this.bet_take(p, E, T, 300); }
  bet_no(p, E, T) { this.say(p, T.bye); this.end(); }
  payback_give(p, E, T) { const n = E.owe + 50; if (!this.G.pay(Math.min(n, Math.max(1, Math.floor(this.G.funds))))) return this.payback_fight(p, E, T); this.G.pop('Paid back', -n, ''); this.say(p, T.even); this.end(); }
  payback_fight(p, E, T) { this.say(p, T.on); this.war(E); }
  payback_scare(p, E, T) { const G = this.G; if (this.bold(0.3)) { this.say(p, T.back); G.respect(2); this.end(); return; } this.say(p, T.gun); this.war(E); if (G.save.story > 1) draw(G.sim, p, 1.2, 'quiet'); }
  want_yes(p, E) { this.end(); this.G.folk.yes(p, E.W); }
  want_no(p, E) { this.end(); this.G.folk.no(p, E.W); }
  /** strangers know things too, just not every minute */
  chat_ask(p, E, T) { const G = this.G, t = G.sim.t, q = t > (this.askT || 0) && rnd() < 0.6 && G.folk.tip(); if (q) { this.askT = t + 60; G.ui.say(p, G.folk.brief(q), 4.4); G.life.after(0.6, () => G.jobs.cur || G.folk.learn(q)); } else this.say(p, T.know, 3.4); this.end(); }
  chat_nice(p, E, T) { const G = this.G, s = G.sim, m = G.life.mood(p), u = rnd(), fresh = s.t - this.nice > 40; if (['friendly', 'drunk', 'posh'].includes(m) ? u < 0.75 : u < 0.4) { if (fresh && u < 0.22) { this.say(p, T.gift); G.earn(rnd.int(5, 20), null, true); G.audio.cash(); } else this.say(p, T.glad); if (fresh) { this.nice = s.t; G.respect(1); } } else this.say(p, T.odd); this.end(); }
  chat_insult(p) { const s = this.G.sim; this.end(); p.stirred = true; shoved(s, p); }

  /* ---------- scare him, do not kill him ---------- */
  scare_take(p, E, T, n = 200) {
    const G = this.G, s = G.sim, P = s.player; let b = null, bd = 60; for (const q of s.peds) if (q !== p && q.role === 'ped' && ['walk', 'idle'].includes(q.state) && !q.keep && !q.room && !q.star && !q.pin && !q.kind && !q.robbed) { const d = dist(q.x, q.z, P.x, P.z); if (d > 9 && d < bd) { bd = d; b = q; } } if (!b) { const q = this.bring({ mood: 'nervous', outfit: 'suit' }); if (q) b = q; } if (!b) { this.say(p, T.bye); return this.end(); }
    this.say(p, n > 200 ? T.more : T.go, 3.2); this.end(); b.keep = true; b.mark = true; b.met = true; b.nerve = rnd() < 0.3 ? 'fight' : rnd() < 0.5 ? 'run' : 'freeze'; this.job = { k: 'scare', p: b, n, t: 90, hp: b.hp }; G.ui.objective('Scare them. Do <em>not</em> kill them');
  }
  scare_more(p, E, T) { if (rnd() < 0.55 + this.G.sim.rank * 0.08) return this.scare_take(p, E, T, 300); this.say(p, T.cheap); this.end(); }
  scare_no(p, E, T) { this.say(p, T.bye); this.end(); }
  /** the one you were sent to has had a fright: held up, shoved, hurt, or shot at */
  jobStep(dt) {
    const J = this.job, G = this.G, s = G.sim, P = s.player, p = J.p, done = (ok, t, v) => { this.job = null; if (J.k === 'bet') { G.pin = J.pin; if (P.w === 'fists' && !P.dead) P.w = J.w; } p.keep = false; p.mark = false; p.bet = 0; G.pop(t, v, ok ? 'hot' : 'bad'); if (ok) { G.audio.win(); G.xp(25); G.respect(3); } else G.audio.lose(); this.wait = rnd.range(35, 60); }; J.t -= dt;
    if (J.k === 'bet') { if (p.gone) return done(false, 'Bet called off'); if (p.dead || s.t - (P.firedT ?? -99) < 0.3) { if (!p.dead) { this.say(p, RUNIN.bet.cheat); bolt(s, p, P.x, P.z, 14); } return done(false, 'No bet. Fists only'); } if (p.out || p.quit) return done(true, 'You won the bet', G.earn(J.n, null, true)); if (P.hp < P.maxHp * 0.25 || P.dead || J.t <= 0 || p.state !== 'fight') { const lost = Math.min(J.n, G.funds); if (P.hp < P.maxHp * 0.25 && !P.dead) { this.say(p, RUNIN.bet.won); G.pay(lost); p.state = 'walk'; p.tgt = null; P.hp = Math.max(P.hp, P.maxHp * 0.3); return done(false, 'You lost the bet', -lost); } if (p.state === 'fight') { p.state = 'walk'; p.tgt = null; } return done(false, 'Bet called off'); } return; }
    if (p.dead) return done(false, 'Alive, they said'); if (p.gone || J.t <= 0) return done(false, 'They got away'); if ((p.stirred && (p.state === 'held' || p.state === 'flee' || p.state === 'cower')) || p.deal || p.angry || beaten(p) || (p.state === 'flee' && dist(p.x, p.z, P.x, P.z) < 14)) { this.say(p, RUNIN.scare.him); done(true, 'Message delivered', G.earn(J.n, null, true)); if (!p.lame && !p.out && p.state !== 'fight') bolt(s, p, P.x, P.z, 14); }
  }
  /** you took something from somebody. Some of them come back with friends */
  took(p, n) { if (this.grudge || p.kind === 'beggar' || p.kind === 'tourist' || p.shop || rnd() > 0.35) return; const s = this.G.sim; this.grudge = { n: Math.round(n), t: s.t + rnd.range(60, 130), o: { outfit: p.outfit, look: p.look, mood: 'tough', scale: p.scale, kind: null } }; }

  /* ---------- every frame ---------- */
  update(dt) {
    const G = this.G, s = G.sim, P = s.player; if (this.job) this.jobStep(dt); const E = this.cur; if (E?.on) G.life.quiet = Math.max(G.life.quiet, G.life.t + 1.2); if (!E) { if (this.job || !this.calm || G.folk.want || G.folk.old) return; if ((this.wait -= dt) > 0) return; this.wait = 4; if (s.peds.some((p) => s.isFoe(p) && dist(p.x, p.z, P.x, P.z) < 40)) return; const L = Object.keys(MEET).filter((k) => !MEET[k].talk && !this.last.includes(k) && (!MEET[k].gate || MEET[k].gate(G))), id = L.includes('payback') ? 'payback' : L.includes('snap') && rnd() < 0.5 ? 'snap' : rnd.pick(L); if (id) this.start(id); return; }
    E.t += dt; const p = E.p, D = dist(p.x, p.z, P.x, P.z); if (p.dead || p.gone || p.state !== 'meet' || s.stars || P.car || P.dead || s.room || G.m !== 'play' || G.jobs.cur) return void this.end(); E.L.forEach((q, i) => { if (q.state !== 'meet') return; const a = Math.atan2(q.x - P.x, q.z - P.z), d = dist(q.x, q.z, P.x, P.z), stay = 1.5 + i * 0.5; q.h = Math.atan2(P.x - q.x, P.z - q.z); if (d > stay + 0.5) { q.wx = P.x + Math.sin(a) * stay; q.wz = P.z + Math.cos(a) * stay; } else q.wx = undefined; });
    if (E.done) { if (E.t > 6) this.end(); return; } if (E.on) { if (!p.doing && E.id !== 'chat') p.doing = ['bump', 'jealous', 'payback'].includes(E.id) ? 'argue' : 'talk'; if (D > 6.5 || E.t > 14) { if (E.id === 'want') return void this.want_no(p, E); if (E.id !== 'chat') this.say(p, RUNIN.ignored); this.end(); } return; }
    if (!E.hey && D < 10) { E.hey = true; this.say(p, RUNIN.hey, 1.8); } if (D < 2.5) { E.on = true; E.t = 0; E.opts = this.answers(E); this.say(p, E.sour ? [E.sour] : RUNIN[E.id].open, 4); G.audio.click(); G.buzz(10); G.tip('runin', 'They want something. Pick an answer, or walk away.', 6); return; } if (E.t > 11) this.end();
  }
}
