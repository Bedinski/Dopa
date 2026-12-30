// What a name does once you have one: the street reacts, the police change how they work, a detective wants a word, somebody
// copies you, and on the good side people need help and gangs come looking. The names and their numbers are in fame.js.
import * as City from './city.js';
import { lookOf } from './who.js';
import { KNOWN, NAMES, TIERS, DEED, NICKS, page, count, grade, goodTier, worn, called, nick } from './fame.js';
import { elite } from './loot.js';
import { gang } from './jobs.js';
import { moment, pick, fill } from './moment.js';
import { clamp, dist, money, rnd } from './util.js';

export const INFAMY = {
  fear: {
    any: ["Keep walking. Don't make eye contact.", "That's the one from the news.", 'My sister said you were taller.', 'I have kids! I have so many kids!', "Please don't learn my name.", "I'm not here. You never saw me.", 'They call you {called}. You knew that, right?'],
    menace: ['Everybody cross the street. Now.', "Is it dangerous out here? Oh. It's now."], lunatic: ["Don't twitch. They like it when you twitch.", "Smile back. No! Don't smile back!"], psycho: ['Why are your hands so clean?', 'Stop smiling at me. Please stop smiling.'],
    killer: ['I always walk home in groups. Of forty.', 'I locked the door. I locked it twice.'], badges: ["My brother's a cop. I mean, a baker. Baker!", 'Is that a real badge? How many do you have?'], firebug: ['Do you smell gas? Oh no. Hi.', 'My shop is fully insured. Just saying.'],
    road: ["I'm on the sidewalk! It counts! It counts!", 'Where did you park? Please say far away.'], butcher: ["I need these arms. I'm a waiter.", 'Count your fingers, honey. Count them again.'], boogey: ["I told my kids you weren't real.", 'I checked under my bed. You were out, I guess.'],
  },
  thanks: ['My nephew got his phone back. Thank you!', "You're the one who stopped that mugger!", 'First quiet week on this block in years.', 'My grandma prays for you. And your aim.', "Coffee's on me. Forever.", 'Somebody finally did something!', 'I walk the dog at two a.m. now. Alone!'],
  boo: ['Boo.', 'I know where you park.', 'Nice badge. Can I have it?', 'Run.', 'Is that your knee shaking?', "What's your name, officer? For the stone."],
  bolt: ['Nope. Nope. I quit!', 'Not worth the pension!', 'My shift just ended!', 'I have a boat! I want to see my boat!', 'Tell my sergeant I was never here!', "I don't even like this job!"],
  cops: {
    menace: ["It's the Menace! Shoot! Just shoot!", "All units! It's them again!"], lunatic: ['If their eyes go wide, we leave. Agreed?', "Oh no. It's the lunatic."], psycho: ["I'm not cuffing that. You cuff that.", 'Stay back! Nobody get close!'], killer: ["That's the one Sloan keeps talking about!", 'Call Sloan! Tell her we found them!'],
    badges: ['Hide your badge! HIDE YOUR BADGE!', "They have Miller's badge. I can see it!"], firebug: ['Park further back! FURTHER!', 'Nobody light a cigarette!'], road: ['Stay off the road! All of you!', "I'm not standing in front of that!"], butcher: ['Keep your arms in! Arms IN!', "Don't look at the boots. Don't look."],
    boogey: ["It's real. Oh God, it's real.", 'My daughter drew this. Exactly this.'], hero: ["It's our friend. Do we have to?", "Captain, it's the good one. Over.", 'Half my family loves you. Hands up.'],
  },
  faint: ["I don't feel so...", 'Is that a hand? Is that a...', 'Tell my wife I was brave.'],
  explain: ['They were robbing people. Check the news.', 'You know who I am. You know what I do.', 'He had a knife. Now he has a doctor.'], let: ['Go. I saw a tall guy. Blond.', 'Fine. My wife says hi.', "Write your own report. I'm on lunch.", 'I saw nothing, and it was great work.'],
  hide: ['In here! Quick! Behind the fridge!', 'They went THAT way, officer! In a boat!', "Stand behind me. I'm wide."],
  mugger: ['Wallet! Phone! Watch! Shoes!', 'Give me the bag before I get creative!', "I'm counting to three! I can count!"], victim: ['HELP! Somebody, help!', "He's robbing me! Hey! HEY!", 'I only have a library card!'], butt: ['Walk on. This is private.', 'You want some too, hero?', 'Wait your turn!'], quit: ["Oh shit. It's YOU. I'm out!", "Keep it! Keep the wallet! I'm gone!"],
  saved: ['Thank you! He took my sandwich too!', 'You saved me! Here, take it. Really.', 'I thought heroes wore more than that.', "I'm telling everybody about this. Everybody!"], late: ['Thanks for nothing, everybody!', 'He took my shoes. My SHOES.'],
  hunt: ["There! That's the one who got Marcus!", "Big hero! Let's see how big!", 'You cost us a whole street!'], copy: ["I'm you! Say it! Say I'm you!", 'I studied you! I have a whole wall!', 'Only one of us can be me!'], bottle: ['Leave them alone, you animals!', 'Not on my street!', 'I have more bottles! I have a RECYCLING BIN!'],
};
const SIDE = ['menace', 'badges'];
const $ = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, many = (n, w) => `${n.toLocaleString('en-US')} ${w}`;

export class Infamy {
  constructor(G) { this.G = G; this.reset(); }
  /** everything that belongs to one outing, not to the save */
  reset() {
    this.drop?.(); this.gone?.(); this.leave?.(); Object.assign(this, { q: [], tick: 0, chat: 18, boo: 0, letT: 0, hidT: 0, cop: false, tT: 45, hT: 200, sT: 80, bT: 0, T: null, C: null, D: null, hood: [] });
  }
  get F() { return page(this.G.save); }
  get now() { return worn(this.G.save); }
  get bad() { const w = this.now; return w && w.id !== 'hero' ? w : null; }
  get good() { const w = this.now; return w?.id === 'hero' ? w.g : 0; }
  /** anything on the page yet? */
  get any() { const F = this.F; return !!(F.n.all || F.n.limb || F.good || F.file); }
  get known() { return this.F.file >= KNOWN; }
  line(L) { const G = this.G, M = moment(G), l = pick(L, M); return l === null ? '' : fill(l, M); }
  say(p, L, s = 2.6) { this.G.ui.say(p, this.line(L), s); }

  /* ---------- counting ---------- */
  /** somebody died and it was you, or your dog */
  killed(d, streak) {
    if (d.slayer?.mad || ['npc', 'crew', 'host'].includes(d.role)) return; const G = this.G, s = G.sim, P = s.player, F = this.F, N = F.n, L = d.last || {}, by = L.exec ? 'exec' : NICKS[L.kind] ? L.kind : 'gun', add = (k) => { N[k] = (N[k] || 0) + 1; }, thug = d.kind === 'thug' || d.mugs;
    add('all'); F.by[by] = (F.by[by] || 0) + 1; if (d.role === 'gang' || thug) add('gang'); else add('crowd'); if (d.role === 'cop') { add('cop'); this.cop = true; } if (by === 'exec' || by === 'fists') { add('close'); const h = s.buff.gut || 0; if (h) P.hp = Math.min(P.maxHp, P.hp + h); }
    if (by === 'fire' || by === 'blast') add('fire'); if (by === 'car') add('car'); if (streak === 5) add('spree'); if (!s.stars && !this.seen(d)) add('quiet'); if (d.role === 'cop' && rnd() < (s.buff.trophy || 0)) s.drop(rnd() < 0.7 ? 'armor' : 'bribe', d.x + 0.8, d.z + 0.8, 1, null, { life: 40, once: true });
    if (d.copycat) return this.caught(); this.deed(d.elite ? DEED.elite : thug ? DEED.thug : DEED[d.role] || 0); this.look();
  }
  /** does anybody still standing see the body? */
  seen(d) { const s = this.G.sim; for (const p of s.peds) if (p !== d && !p.dead && !p.out && !p.room === !d.room && !['crew', 'npc'].includes(p.role) && dist(p.x, p.z, d.x, d.z) < 16 && s.los(p.x, p.z, d.x, d.z)) return true; return false; }
  limb(d) { if (['npc', 'crew', 'host'].includes(d.role)) return; const N = this.F.n; N.limb = (N.limb || 0) + 1; this.look(); }
  robbed(p) { if (p.kind === 'thug') return; this.deed(p === this.T?.v ? DEED.rob * 4 : DEED.rob); }
  /** the good side goes up and down */
  deed(n) {
    const F = this.F, was = goodTier(F); if (!n || (n < 0 && !F.good)) return; F.good = clamp(F.good + n, 0, 5000); const g = goodTier(F); if (g === was) return;
    if (g < was) { if (F.worn === 'hero' && !g) { const L = Object.keys(F.got); F.worn = L.at(-1); F.mine = 0; this.q.push([this.G.sim.t + 1.5, 'The city takes it back', TIERS[0].n, 'bad']); } this.tune(); return; }
    if (!F.worn || (!F.mine && !SIDE.includes(F.worn))) F.worn = 'hero'; if (g > F.best) { F.best = g; this.shout(TIERS[g - 1].n, TIERS[g - 1].paper, F.worn === 'hero'); } this.tune();
  }
  /** has a counter just earned you a name? */
  look() {
    const F = this.F; for (const id in NAMES) { const g = grade(id, count(F, NAMES[id].by)); if (g <= (F.got[id] || 0)) continue; F.got[id] = g; const N = NAMES[id], new1 = !F.worn || (!F.mine && (F.worn !== 'hero' || SIDE.includes(id))); if (new1) F.worn = id; this.shout(id === 'killer' && g > 1 ? nick(F) : N.n[g - 1], N.paper.replace('{nick}', nick(F)), new1 || F.worn === id); this.tune(); }
  }
  /** a name in the papers. It waits until the shooting has gone quiet for a second */
  shout(n, paper, on) { const G = this.G; this.q.push([G.sim.t + 1.6, on ? 'They call you' : 'New name', n, 'hot']); G.hunch.post(paper, null); this.fresh = true; G.badge(true); G.store(); }
  wear(id) { const F = this.F; if (id === 'hero' ? !goodTier(F) : !F.got[id]) return; F.worn = id; F.mine = 1; this.G.audio.ui(); this.tune(); this.G.store(); }
  /** hand the numbers to the simulation */
  tune() { this.G.fit(); this.law(); }
  law() { const s = this.G.sim, w = this.known ? this.now : null, f = w?.fuzz || {}; s.fuzz = f.dark ? (this.night ? f : {}) : f; }
  get night() { const h = this.G.gfx.hour; return h >= 19.5 || h < 6; }

  /* ---------- the police file ---------- */
  /** a chase is over, however it ended */
  runin() {
    const G = this.G, F = this.F, was = this.known; F.file++; this.cop = false; if (!this.known || was) return; this.law(); if (!F.worn) return; const s = G.sim; this.q.push([s.t + 5, 'The police know your name', called(G.save), 'hot']); G.tip('file', 'From now on the cops treat you like your name. See Infamy on your phone.', 6); this.fresh = true; G.badge(true);
  }
  get price() { return Math.min(4000, 250 + this.F.file * 150); }
  clerk() { const G = this.G, F = this.F; if (!F.file || !G.pay(this.price)) return false; F.file = 0; this.law(); G.store(); return true; }
  /** what a cop shouts when he recognises you */
  bark() { const w = this.known && this.now; return w ? this.line(INFAMY.cops[w.id]) : null; }

  /* ---------- the yellow button ---------- */
  /** a detective who came to see you goes before the shop you happen to stand at */
  hail() { const G = this.G, s = G.sim, P = s.player, p = this.D; if (!p || p.dead || p.gone || P.dead || P.car || s.room || s.locked || s.stars || G.jobs.cur || G.hostage.on || dist(p.x, p.z, P.x, P.z) >= 3.2) return null; return { label: 'Talk', sub: 'Detective Sloan', run: () => this.talk().catch((e) => { console.error(e); G.ui.cine(false); G.scene.close(); G.mode('play'); }) }; }
  offer() {
    const G = this.G, s = G.sim, P = s.player, w = this.now; if (P.dead || P.car || s.room || s.locked || G.hostage.on) return null; const near = (p, r) => p && !p.dead && !p.gone && !p.out && !p.fly && dist(p.x, p.z, P.x, P.z) < r;
    if (!w || G.life.mark?.deal) return null;
    if (w.id === 'hero') {
      if (w.g > 1 && this.known && !this.cop && s.stars > 0 && s.stars < 3 && s.t > this.letT) { const p = s.peds.find((q) => q.role === 'cop' && near(q, 9) && !q.rout); if (p) return { label: 'Explain', sub: 'He knows what you do', run: () => this.explain(p) }; }
      if (w.g > 3 && s.stars > 0 && s.t > this.hidT) { const p = s.peds.find((q) => q.role === 'ped' && near(q, 2.6) && q.kind !== 'beat' && q.kind !== 'thug'); if (p) return { label: 'Hide me', sub: "They'd do anything for you", run: () => this.hideout(p) }; } return null;
    }
    if (!this.known || s.t < this.boo || s.stars > 4) return null; const p = s.peds.find((q) => (q.role === 'cop' || (q.kind === 'beat' && q.role === 'ped')) && near(q, 6.5) && !q.rout && !q.lame && !q.booed && !q.high && q !== P.host); return p ? { label: 'Boo!', sub: called(G.save), run: () => this.scare(p) } : null;
  }
  scare(p) {
    const G = this.G, s = G.sim, P = s.player, w = this.now; this.boo = s.t + 15 - w.g * 2; P.h = Math.atan2(p.x - P.x, p.z - P.z); G.ui.say(P, this.line(INFAMY.boo), 1.6, 'me'); s.busting = 0; G.xp(6); G.audio.star(2); G.buzz([20, 30, 20]); const L = [p, ...(w.g > 1 ? s.peds.filter((q) => q !== p && q.role === 'cop' && !q.dead && !q.rout && !q.lame && dist(q.x, q.z, p.x, p.z) < 5).slice(0, w.g - 1) : [])];
    L.forEach((q, i) => G.life.after(0.35 + i * 0.25, () => { if (q.dead || q.gone) return; this.flee(q); if (!i) this.say(q, INFAMY.bolt); if (rnd() < 0.6) s.drop('cash', q.x, q.z, rnd.int(2, 7) * 10, null, { life: 30 }); else if (q.w !== 'fists' && q.role === 'cop') { s.drop('ammo', q.x, q.z, 1, q.w, { life: 30 }); q.w = 'fists'; q.actor.gun(null); } }));
  }
  flee(p) { p.booed = true; if (p.role === 'ped') return this.G.life.flee(p); p.rout = true; p.wind = p.burst = p.aim = 0; }
  explain(p) { const G = this.G, s = G.sim; this.letT = s.t + 120; G.ui.say(s.player, this.line(INFAMY.explain), 1.8, 'me'); s.busting = 0; s.setHeat(0); this.runin(); G.life.after(1, () => { if (!p.dead && !p.gone) this.say(p, INFAMY.let); }); G.audio.cash(); G.xp(10); }
  hideout(p) { const G = this.G, s = G.sim, n = s.stars; this.say(p, INFAMY.hide); G.on('escaped', n); s.setHeat(0); s.busting = 0; this.hidT = s.t + 180; }

  /* ---------- somebody needs help ---------- */
  /** a free spot on the pavement, just out of sight */
  spot(a = 13, b = 24, wide = false) { const s = this.G.sim, F = s.focus(); for (let i = 0; i < 40; i++) { const u = rnd() * 6.28, r = rnd.range(a, b), x = F.x + Math.sin(u) * r, z = F.z + Math.cos(u) * r, y = City.groundY(x, z); if (y < 0.1 || y > 0.4 || (!wide && !s.away(x, z)) || s.hitStatic(x, z, 1) || s.hitStatic(x + 1.4, z, 0.6)) continue; return [x, z]; } return null; }
  trouble() {
    const G = this.G, s = G.sim, q = this.spot(); if (!q) return false; s.freeActor(); const [x, z] = q, m = s.addPed(gang({ x, z, w: 'pistol', hp: 40 + G.save.lvl * 2, cool: true, keep: true, grp: 'mug' + Math.floor(s.t), mugs: true, h: Math.PI / 2 })); s.freeActor(); const v = m && s.addPed({ x: x + 1.4, z, role: 'ped', kind: null, outfit: rnd.pick(['tee', 'bob', 'dress', 'elder', 'cap']), state: 'idle', t: 1e6, pin: true, doing: 'hands', mood: 'nervous', keep: true, vic: true, h: -Math.PI / 2, home: [x, z], lim: [x - 9, x + 9, z - 9, z + 9] }); if (!v) { if (m) s.removePed(m); return false; }
    this.T = { m, v, t: 45, bark: 0, x, z, go: null }; G.tip('trouble', 'Somebody is being robbed nearby. Help, or let it happen.', 6); return true;
  }
  helping(dt) {
    const T = this.T, G = this.G, s = G.sim, P = s.player, { m, v } = T, D = dist(P.x, P.z, m.x, m.z), over = m.dead || m.gone || m.out || m.rout || m.lame; T.t -= dt; if (v.dead || v.gone) { m.cool = false; m.alert = true; return this.drop(); }
    if (over) { if (m.dead ? !m.slayer?.isPlayer && !m.slayer?.dog && m.slayer?.role !== 'crew' : !T.hot && !(m.hp < m.hp0) && !m.out) { this.free(v); return this.drop(); } this.deed(DEED.saved); this.F.n.saved = (this.F.n.saved || 0) + 1; this.look(); this.free(v); this.say(v, INFAMY.saved); s.drop(P.hp < P.maxHp * 0.7 ? 'health' : 'cash', v.x + 0.7, v.z + 0.7, 40 + G.save.lvl * 8 + this.good * 30, null, { life: 40 }); G.respect(2); G.xp(25); G.pop('Good deed', null, 'hot'); G.audio.cash(); return this.drop(); }
    if (m.hp < m.hp0 || (T.hot === undefined && D < 6.5 && s.los(P.x, P.z, m.x, m.z))) { if (T.hot) return; T.hot = true; m.cool = false; m.mark = true; const w = this.now, run = w && m.hp >= m.hp0 && rnd() < 0.25 + w.g * 0.12; if (run) { this.say(m, INFAMY.quit); this.flee(m); return; } m.alert = true; m.cd = 1.3; this.say(m, INFAMY.butt); return; }
    if (T.hot) return; m.h = Math.atan2(v.x - m.x, v.z - m.z); m.aim = 0.4; if ((T.bark -= dt) <= 0 && D < 26) { T.bark = 3.6; T.n = (T.n || 0) + 1; this.say(T.n % 2 ? v : m, T.n % 2 ? INFAMY.victim : INFAMY.mugger, 2.2); } if (T.t <= 0 || D > 75) { if (D < 30) this.say(v, INFAMY.late); m.cool = false; m.rout = true; this.free(v); this.drop(); }
  }
  free(v) { if (v.dead || v.gone) return; v.pin = false; v.doing = null; v.keep = false; v.state = 'walk'; v.tgt = null; }
  drop() { const T = this.T; if (!T) return; this.T = null; for (const p of [T.m, T.v]) p.keep = false; if (T.go && this.G.way === T.go) this.G.way = null; }

  /* ---------- the ones who come after you ---------- */
  hunters() {
    const G = this.G, s = G.sim, q = this.spot(20, 30); if (!q) return false; const n = 1 + this.now.T.hunted, L = []; for (let i = 0; i < n; i++) { s.freeActor(); const o = { x: q[0] + (i % 2) * 1.5, z: q[1] + Math.floor(i / 2) * 1.5, w: i === 1 && n > 2 ? 'smg' : 'pistol', hp: 38 + G.save.lvl * 3, alert: true, mark: true, grp: 'hunt', cd: 2 + i * 0.4 }, p = s.addPed(gang(!i && n > 3 ? elite(o, G.save.lvl) : o)); if (p) L.push(p); } if (!L.length) return false; this.say(L[0], INFAMY.hunt, 3); this.hood = L; return true;
  }
  /** at three and up the street throws things for you */
  bottle() { const G = this.G, s = G.sim, P = s.player, g = s.peds.find((p) => p.role === 'gang' && p.alert && !p.dead && !p.lame && !p.boss && !(p.stun > 0) && dist(p.x, p.z, P.x, P.z) < 15 && s.inView(p.x, p.z)), v = g && s.peds.find((p) => p.role === 'ped' && !p.dead && !p.keep && p.state !== 'held' && dist(p.x, p.z, g.x, g.z) < 11 && s.los(p.x, p.z, g.x, g.z)); if (!v) return false; v.state = 'idle'; v.t = 1.5; v.h = Math.atan2(g.x - v.x, g.z - v.z); v.swing = 0.4; v.actor.play('punchR', { force: true, speed: 1.4 }); this.say(v, INFAMY.bottle, 2); G.life.after(0.4, () => { if (g.dead || g.gone) return; g.stun = 1.8; g.burst = g.wind = 0; g.actor.play('hit', { force: true }); G.audio.glass(g.x, g.z); s.fx.sparks(g.x, g.y + 1.7, g.z, 10); }); return true; }

  /* ---------- the copycat ---------- */
  copycat() {
    const G = this.G, s = G.sim, q = this.spot(48, 90, true); if (this.C || !q) return false; s.freeActor(); const lv = G.save.lvl, P = s.player, p = s.addPed({ ...gang({ x: q[0], z: q[1], w: 'smg', hp: 130 + lv * 11, keep: true, mark: true, grp: 'copy', copycat: true, cd: 1 }), outfit: P.actor.outfit || 'hero', look: { ...G.threads.look() }, elite: 'wild', title: 'The Copycat', scale: 1.22, plate: 40 + lv * 3 }); if (!p) return false; p.maxHp = p.hp0;
    const mk = G.fx.marker(0xff4a5a, 2.2, 6); mk.position.set(p.x, City.groundY(p.x, p.z), p.z); this.C = { p, mk, t: 260, go: null }; return true;
  }
  copying(dt) { const C = this.C, G = this.G, s = G.sim, P = s.player, p = C.p; C.t -= dt; if (p.gone || p.dead) return this.gone(); C.mk.position.set(p.x, City.groundY(p.x, p.z), p.z); C.mk.visible = !p.alert; if (p.alert && !C.said) { C.said = true; this.say(p, INFAMY.copy, 3); } if (C.t < 0 && dist(P.x, P.z, p.x, p.z) > 40) { s.removePed(p); this.gone(); } }
  gone() { const C = this.C; if (!C) return; this.C = null; C.p.keep = false; C.mk.removeFromParent(); if (C.go && this.G.way === C.go) this.G.way = null; }
  caught() { const G = this.G, s = G.sim, F = this.F, C = this.C; F.n.copy = (F.n.copy || 0) + 1; if (C) { s.drop('item', C.p.x, C.p.z, G.find(2), null, { life: 200 }); s.drop('cash', C.p.x + 1, C.p.z, 500 + G.save.lvl * 60, null, { life: 200 }); } G.respect(12); G.xp(60); this.q.push([s.t + 1.6, "There's only one", called(G.save) || 'you', 'hot']); G.hunch.post('Copycat found. Original asks to be credited.', null); this.gone(); this.deed(DEED.copycat); this.look(); }

  /* ---------- Detective Sloan ---------- */
  sloan() { const s = this.G.sim, q = this.spot(12, 20); if (this.D || !q) return false; s.freeActor(); const p = s.addPed({ x: q[0], z: q[1], role: 'npc', keep: true, god: true, waved: true, near: 2.4, outfit: 'sleuth', look: lookOf('sloan'), star: 'sloan', home: 0 }); if (!p) return false; this.D = p; this.dT = 90; this.dN = 0; return true; }
  leave() { const p = this.D; if (!p) return; this.D = null; p.keep = false; p.god = false; p.role = 'ped'; p.near = 0; p.star = null; p.state = 'walk'; p.home = [p.x, p.z]; p.lim = [p.x - 40, p.x + 40, p.z - 40, p.z + 40]; p.sp = 2.2; }
  waiting(dt) { const p = this.D, G = this.G, s = G.sim, P = s.player, d = dist(p.x, p.z, P.x, P.z); p.waved = true; this.dT -= dt; if (p.gone || p.dead) { this.D = null; return; } if (s.stars || this.dT <= 0 || d > 60) return void this.leave(); if (d < 11 && !this.dN) { this.dN = 1; G.ui.say(p, `Homicide. Got a minute, ${called(G.save) || 'you'}?`, 3); } }
  async talk() {
    const G = this.G, F = this.F, N = F.n, p = this.D, w = this.now, n = F.talks++, good = w?.id === 'hero', cost = Math.max(500, this.price * 2); this.dT = 0; const D = await G.talkTo({ who: 'sloan', name: 'Detective Sloan', c: '#9fb8d8', npc: p });
    const fav = Object.keys(F.by).sort((a, b) => F.by[b] - F.by[a])[0], how = { gun: 'You like it clean. One bullet, no speech.', shotgun: 'You redecorate. I had to buy new shoes.', fists: 'With your hands. Who raised you?', exec: 'Up close. You look at them first. I noticed that.', car: 'You use a car. My mother drove like that, and she had an excuse.', blast: 'You blow things up. Do you know who has to count the pieces? Me.', fire: "Fire. I've smelled like barbecue since spring.", bleed: "You let them bleed. That's a long time to stand there.", bite: 'The dog. You had the DOG do it.' }[fav];
    if (!n) { await D.say('you', 'Sloan, homicide. Twenty-six years. Relax, I came alone and my knees are bad.', { mood: 'tired', shot: 'mid' }); await D.say('you', good ? `${many(N.gang || 0, 'gangsters')} in my morgue, and ${many(N.saved || 0, N.saved === 1 ? 'person' : 'people')} who swear they never saw you.` : `${many(N.all || 0, 'bodies')} with your name on them. I had to order a second fridge.`, { mood: 'cold', shot: 'close' }); if (how) await D.say('you', how, { mood: 'think' }); } else await D.say('you', rnd.pick(good ? ['My captain wants you in a cell. I want you to take the night shift.', "You're putting me out of work. Keep going, I'd like to fish."] : [`You again. ${many(N.all || 0, 'now')}. I do the count every morning with my coffee.`, `I got a new wall for your photos. ${many(N.all || 0, 'so far')}. It needs to be a bigger wall.`]), { mood: good ? 'smirk' : 'tired', shot: 'mid' });
    const other = n > 0 || good; if (other) await D.say('you', "Anyway, you're not why I came. There's somebody out there doing your act. Badly.", { mood: 'cold', shot: 'tight' });
    await D.ask([other && { t: 'Where?', tag: 'Hunt the Copycat', mood: 'cold', go: async () => { this.want = true; await D.say('you', "It's on your map. I never said that, and you never do anything.", { mood: 'smirk' }); } }, { t: good ? 'Somebody has to do it.' : 'I deliver soup.', tag: 'Thinner file', mood: good ? 'warm' : 'smirk', go: async () => { F.file = Math.max(0, F.file - 2); this.law(); await D.say('you', good ? "Somebody does. I lose a page now and then. It happens when you're old." : 'Then I hope I never meet somebody who delivers pizza. Fine. I lost two pages.', { mood: good ? 'warm' : 'smirk' }); } },
      !good && { t: 'You missed a few.', tag: 'Respect', mood: 'smirk', go: async () => { G.respect(15); F.file++; await D.say('you', "I know. I'm saving those for a slow week.", { mood: 'cold', shot: 'tight' }); } }, F.file > 0 && { t: 'What would it take to lose the file?', tag: money(cost), no: G.funds < cost, mood: 'think', go: async () => { if (!G.pay(cost)) return; F.file = 0; this.law(); await D.say('you', 'My pension is terrible. Look at that, it slipped behind the cabinet.', { mood: 'smirk' }); } }, { t: 'Why do you still do this?', mood: 'think', go: async () => { await D.say('you', rnd.pick(["My husband golfs. I'd rather look at bodies.", 'Because one of these days somebody will just say it was them. I want to be there.']), { mood: 'tired' }); return 'again'; } }]);
    await D.say('you', rnd.pick(['Get some sleep. You look worse than my last case.', 'See you around. In one way or the other.', 'Watch the shoes. We match the shoes.']), { mood: 'tired' }); await D.end(); this.leave(); this.sT = rnd.range(420, 620); G.store(); if (this.want) { this.want = false; this.copycat(); }
  }

  /* ---------- every step ---------- */
  update(dt) {
    const G = this.G, s = G.sim, P = s.player; if (this.q.length && s.t >= this.q[0][0] && !P.dead && !s.locked) { const [, a, b, c] = this.q.shift(); G.pop(a, b, c); G.audio.win(); G.buzz([30, 40, 60]); if (this.q.length) this.q[0][0] = Math.max(this.q[0][0], s.t + 1.7); if (!this.F.seen && c === 'hot') { this.F.seen = 1; G.tip('fame', 'People have a name for you. See what it does under Infamy on your phone.', 6); } }
    if (this.T) this.helping(dt); if (this.C) this.copying(dt); if (this.D) this.waiting(dt); if ((this.tick -= dt) > 0) return; const e = 0.5 - this.tick; this.tick = 0.5; const w = this.now; if (s.fuzz?.dark || w?.fuzz?.dark) this.law();
    if (s.stars && s.fuzz.faint) this.faint(s.fuzz.faint); if (this.good > 2 && s.t > this.bT && this.bottle()) this.bT = s.t + 4;
    const calm = !s.stars && !s.room && !P.dead && !G.jobs.cur && !G.turf.fight && !G.turf.raid?.hot && !G.hostage.on && !G.ship?.men?.some((m) => m.alert) && G.save.story > 0 && !G.boost?.hot; if (!calm) return; const slow = !P.car || P.car.speed < 14, free = !this.T && !this.C && !this.D && !this.hood.some((p) => !p.dead && !p.gone);
    if (free) { if ((this.tT -= e) <= 0 && slow) this.tT = this.trouble() ? rnd.range(...(this.good ? [75, 120] : [170, 260])) : 6; else if (this.good > 1 && (this.hT -= e) <= 0 && slow) this.hT = this.hunters() ? rnd.range(210, 320) : 6; else if (w && this.known && (this.sT -= e) <= 0 && !P.car) this.sT = this.sloan() ? 500 : 6; } if (w && !P.car && (this.chat -= e) <= 0) this.chat = this.greet(w) ? rnd.range(17, 30) : 2.5;
  }
  /** some of them cannot stand the sight of you */
  faint(k) { const G = this.G, s = G.sim, P = s.player; for (const p of s.peds) if (p.role === 'cop' && !p.dead && !p.gutsy && !p.out && !p.lame && dist(p.x, p.z, P.x, P.z) < 8.5) { p.gutsy = true; if (rnd() > k) continue; this.say(p, INFAMY.faint, 2.2); G.life.after(0.6, () => { if (p.dead || p.gone) return; p.out = p.ko = true; p.aim = p.wind = p.burst = 0; p.role = 'ped'; p.state = 'idle'; p.t = 1e3; p.pin = true; p.doing = null; G.audio.thud?.(p.x, p.z); }); return; } }
  /** the rage: whoever has read the file runs */
  frenzy() { const s = this.G.sim, P = s.player, k = s.fuzz?.bolt; if (!k) return; let n = 0; for (const p of s.peds) if (p.role === 'cop' && !p.dead && !p.lame && !p.rout && dist(p.x, p.z, P.x, P.z) < 15 && rnd() < k) { this.flee(p); if (n++ < 2) this.say(p, INFAMY.bolt); } }
  /** one passer-by who has heard of you */
  greet(w) {
    const G = this.G, s = G.sim, P = s.player; if (G.ui.talking() || G.life.mark?.deal) return false; const p = s.peds.find((q) => q.role === 'ped' && !q.dead && !q.keep && !q.pin && !q.out && !q.lame && (q.state === 'walk' || q.state === 'idle') && !q.deal && !/beat|thug|corner|vendor|dealer/.test(q.kind || '') && dist(q.x, q.z, P.x, P.z) < 8.5 && s.inView(q.x, q.z, -0.5)); if (!p) return false;
    p.h = Math.atan2(P.x - p.x, P.z - p.z); const give = (k, n) => s.drop(k, p.x + Math.sin(p.h) * 0.8, p.z + Math.cos(p.h) * 0.8, n, null, { life: 30 }); if (w.id === 'hero') { this.say(p, INFAMY.thanks, 3); p.waveT = 1.4; p.actor.play('wave'); if (rnd() < 0.3 + w.g * 0.08) give(P.hp < P.maxHp * 0.8 ? 'health' : 'cash', rnd.int(2, 5) * 10 * w.g); return true; }
    this.say(p, rnd() < 0.55 ? INFAMY.fear[w.id] : INFAMY.fear.any, 3); const u = rnd(); if (u < 0.45) G.life.after(1.2, () => p.dead || p.gone || G.life.flee(p)); else if (u < 0.6) G.life.after(0.9, () => p.dead || p.gone || (give('cash', rnd.int(2, 6) * 10 * w.g), G.life.flee(p))); else { p.state = 'idle'; p.t = 3; p.doing = 'hands'; } return true;
  }
  /** marks for the map */
  marks() { const L = [], T = this.T, C = this.C, D = this.D; if (T) L.push({ x: T.m.x, z: T.m.z, c: '#ff5a4a', t: '!', ring: true }); if (C) L.push({ x: C.p.x, z: C.p.z, c: '#ff4a5a', t: '?', ring: true }); if (D) L.push({ x: D.x, z: D.z, c: '#9fb8d8', t: 'S' }); return L; }

  /* ---------- on the phone ---------- */
  app(b) {
    const G = this.G, F = this.F, ui = G.ui, w = this.now, top = $('div', 'crown infa'), facts = (to, L) => { for (const [k, v, c] of L) { const l = $('span', c); l.append($('u', '', k), document.createTextNode(v)); to.append(l); } };
    top.append($('b', w?.id === 'hero' ? 'hero' : w ? 'bad' : '', w ? called(G.save) : 'Nobody yet')); if (!w) top.append($('p', '', 'Kill enough people, or save enough of them, and the city gives you a name. Every name changes what you can do and how the police treat you.')); else { const d = $('div', 'tier on'); facts(d, w.id === 'hero' ? [['Good', w.T.good, 'love'], ['But', w.T.but, 'fear']] : [['You', w.N.good[w.g - 1], 'love'], ['Police', w.N.cops, 'fear']]); top.append(d); } b.append(top);
    const k = F.file, d = $('div', 'pips'); for (let i = 0; i < KNOWN; i++) d.append($('i', i < k ? 'on' : '')); b.append(d); ui.text(b, this.known ? `The police know your name after ${many(k, k === 1 ? 'chase' : 'chases')}, and act like it.` : `${KNOWN - k} more ${KNOWN - k === 1 ? 'chase' : 'chases'} and the police know your name.`); if (k) ui.row(b, 'Pay the records clerk', 'Your file gets lost. They have to learn your name again', money(this.price), () => this.clerk(), G.funds < this.price ? 'no' : '');
    const card = (name, sub, val, id, p, on, cls = '') => { const r = ui.row(b, name, sub, val, on ? () => this.wear(id) : null, `nm ${cls} ${F.worn === id ? 'worn' : on ? '' : 'done'}`); r.style.setProperty('--p', `${Math.round(clamp(p, 0, 1) * 100)}%`); return r; };
    { const g = goodTier(F), T = TIERS[g - 1], X = TIERS[g]; ui.text(b, 'Who you do it for'); card(T?.n || 'Good Neighbor', `${T ? `${T.good}. ${T.but}` : 'Stop muggers, take down gangsters, leave everybody else alone'}`, F.worn === 'hero' && T ? 'Yours' : T ? 'Use' : `${Math.floor(F.good)}/${X.at}`, 'hero', X ? F.good / X.at : 1, !!T, 'love'); if (T && X) ui.text(b, `${Math.floor(F.good)} of ${X.at} good deeds to ${X.n}. ${X.good}.`); }
    ui.text(b, 'What you did'); const L = Object.keys(NAMES).sort((x, y) => (F.got[y] || 0) - (F.got[x] || 0) || count(F, NAMES[y].by) / NAMES[y].of[0] - count(F, NAMES[x].by) / NAMES[x].of[0]); for (const id of L) { const N = NAMES[id], g = F.got[id] || 0, n = count(F, N.by), to = N.of[g]; card(id === 'killer' && g > 1 ? `${N.n[0]}, ${nick(F)}` : N.n[Math.max(0, g - 1)], g ? `${N.good[g - 1]}. Police: ${N.cops[0].toLowerCase()}${N.cops.slice(1)}` : N.how, F.worn === id ? 'Yours' : g ? 'Use' : `${n}/${to}`, id, to ? n / to : 1, !!g, 'fear'); }
    ui.text(b, 'One name counts at a time. Tap another to use it.');
  }
}
