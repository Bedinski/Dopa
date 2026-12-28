// The Golden Gator with you in it. On a normal night it is a room full of tables. With a plan it is the biggest score in the city,
// and there are three ways to do it: in the dark through the back, in a stolen uniform, or with a drill and a lot of shouting.
import { clamp, dist, rnd, dampA, money } from './util.js';
import { news, speak } from './moment.js';
import { Heist } from './heist.js';
import { NAME, TABLES, MACHINES, LOOT, CASINO_LIGHT } from './casino.js';
import { spots } from './city.js';
import { randomLook, LOOKS } from './people.js';
import { rollItem, rollRarity } from './loot.js';
import { DOPE } from './drugs.js';
import { SCORE as SAY, QUIZ } from './talk.js';
import { TIERS } from './games.js';
import { theJob, PREPS } from './prep.js';

export const PLANS = {
  quiet: { name: 'Lights Out', c: '#8fb0ff', line: 'Kill the power, slip in the back, leave before the lights do.', go: 'Break in', prep: ['card', 'power'] },
  con: { name: 'The Pick-up', c: '#f5bd2b', line: 'Dress as the cash crew. Let the manager open the vault for you.', go: 'Walk in as the pick-up crew', prep: ['truck', 'suits'] },
  loud: { name: 'Loud', c: '#ff6a55', line: 'Two gunmen, one drill, and everybody on the floor.', go: 'Kick the door in', prep: ['drill', 'guns'] },
};
export const CREW = {
  gun: [{ name: 'Big Tommy', cut: 6, line: 'Pistol. Carries one load' }, { name: 'Sister Grace', cut: 11, line: 'SMG. Carries two loads' }],
  hack: [{ name: 'Pixel', cut: 5, line: 'Keeps the lights off for 100 seconds' }, { name: 'Nana Byte', cut: 10, line: 'Three dark minutes, and a drill that hardly jams' }],
  drive: [{ name: 'Stu', cut: 4, line: 'Leaves a Marlin outside. It runs' }, { name: 'Auntie Mo', cut: 8, line: 'Leaves an armored Bastion with the engine running' }],
};
export const NEED = 5, BRIBE = 1500, REST = 1500;
const PICS = [[-10.4, -3.3], [-4.6, -3.2], [13.6, -3.2]], PIC = ['Guard rota', 'Blind spots', 'The keypad'];
const UNIFORM = { ...LOOKS.cop, top: 0x5f7a5a, top2: 0x4c6448, pants: 0x2c3830, pants2: 0x2c3830, hat: 0x2c3830, metal: 0xf0c850 }, VEST = () => { const l = randomLook(); return { ...l, top: 0x1c1a22, top2: 0xf6f0e4, pants: 0x1c1a22, pants2: 0x1c1a22, acc: 0x9a1f2f, shoe: 0x14141a }; }, SECURITY = () => ({ ...LOOKS.cop, skin: randomLook().skin, top: 0x4a4e56, top2: 0x3a3e46, hat: 0x26282e }), BLACK = () => ({ ...randomLook(), top: 0x16161c, top2: 0x16161c, pants: 0x16161c, pants2: 0x16161c, shoe: 0x0e0e12 });
const CHIPS = { blackjack: 260, roulette: 380, dice: 300, poker: 420 };

export class Score extends Heist {
  constructor(G) { super(G, 5); this.plan = null; this.result = null; }
  /** what the city remembers about you and the casino */
  get S() { return (this.G.save.score ||= { n: 0, t: 0, ban: 0, loot: 'cash', plan: null, last: null, prep: {}, pics: [0, 0, 0], paid: 0, crew: { gun: 0, hack: 0, drive: 0 }, go: false }); }
  now() { return this.G.save.stats.time; }
  left(k) { return Math.max(0, Math.ceil(this.S[k] - this.now())); }
  open() { return this.G.save.story >= 1 && !this.G.jobs.cur; }
  shut() { return this.left('ban'); }
  /** can the big one be planned yet */
  get known() { return this.G.save.story >= NEED; }
  get ready() { const p = this.S.plan; return !!p && PLANS[p].prep.every((k) => this.S.prep[k]); }
  get rich() { return 1 + Math.min(this.G.save.lvl - 1, 20) * 0.03; }
  get each() { return LOOT[this.S.loot].each * this.rich; }
  /** how many trolleys a plan can carry out */
  loads(plan = this.S.plan) { const g = 1 + this.S.crew.gun; return plan === 'con' ? 5 + g : plan === 'loud' ? 4 + g * 2 : 4 + (this.S.crew.gun ? 1 : 0); }
  worth(plan) { return Math.round(this.loads(plan) * this.each / 500) * 500; }
  get gunCut() { return CREW.gun[this.S.crew.gun].cut; }
  get cuts() { return Object.keys(CREW).reduce((a, k) => a + CREW[k][this.S.crew[k]].cut, 0); }

  /* ---------- the way in ---------- */
  door(back) {
    const G = this.G, s = G.sim, S = this.S, w = this.shut(); if (G.jobs.cur) return null; if (S.go && this.ready && !this.left('t')) { if (back !== (S.plan === 'quiet')) { if (back) return null; } else return { label: PLANS[S.plan].go, sub: s.stars ? 'Lose the cops first' : `${CREW.gun[S.crew.gun].name} is ready. So is the van`, no: s.stars > 0, run: () => G.jobs.start(theJob(this), 1, 'score') }; }
    if (back || !this.open()) return null; return { label: `Enter ${NAME}`, sub: w ? `They threw you out. Try again in ${w > 90 ? `${Math.ceil(w / 60)} minutes` : `${w} seconds`}` : s.stars ? 'Not with cops around' : 'Blackjack, poker, dice, gators', no: w > 0 || s.stars > 0, run: () => G.enter('casino') };
  }
  begin(id) {
    const G = this.G, s = G.sim, P = s.player, R = s.room, L = R.shop, S = this.S, plan = this.plan, n = S.n + (plan && S.last === plan ? 2 : 0), few = G.save.set.q === 'low' || G.thrifty ? 0.55 : 1; s.live = false; this.maps = {};
    this.H = { id, calm: !plan, K: { name: NAME, reg: 0, safe: 0, guards: 0, mood: 'cold', clerk: 'the cashier' }, R, L, n, plan, t: 0, loud: false, sus: 0, warned: plan === 'quiet' ? 1 : 0, ctl: 1, bag: 0, ice: 0, pills: {}, hurt: 0, blown: false, code: false, hint: !!(plan && S.pics[2]), note: rnd.int(0, 2), looked: [], safe: false, cut: false, tape: false, alarm: false, cops: null, wave: 0, cases: [], till: Math.round(1500 * this.rich * rnd.range(0.85, 1.15)), inside: 0, people: [], w0: P.w, panic: 0.32, few: 6, chips: {}, piles: [0, 0], box: 0, held: 0, room: plan === 'con' ? 5 : 4, stacks: L.stacks.map(() => 0), mates: [], cams: L.eyes.map((e) => ({ cam: true, shop: 'guard', x: R.x + e.x, z: R.z + e.z, h: e.h, h0: e.h, sw: e.sw, m: e.m, out: true })), taken: {}, staff: false, vault: false, bore: null, dark: 0, load: null, idol: false, wet: false, open: 0, chat: 4 };
    // put the room back together
    for (const [i, q] of L.stacks.entries()) { q.m.geometry = L.GEO[S.loot]; q.m.visible = true; q.box.off = false; void i; } L.staff.box.off = L.vault.box.off = false; L.staff.m.rotation.y = 0; L.hinge.rotation.y = 0; L.drill.visible = false; L.glass.visible = L.idol.visible = true; L.loose.on = false; L.gator.g.scale.setScalar(0.72); for (const q of L.pile) q.m.visible = true; this.light(plan !== 'quiet');
    const H = this.H; P.w = 'fists'; G.pin = null; G.hunt = null; s.guide = (p, x, z) => this.guide(p, x, z); this.grid(R); if (plan === 'quiet') { P.x = R.x + L.back[0] + 0.5; P.z = R.z + L.back[1]; P.h = Math.PI / 2; }
    const add = (shop, at, h, outfit, look, o) => this.person(shop, at, h, outfit, look, o), fix = (shop, at, h, outfit, look, o = {}) => { const p = add(shop, at, h, outfit, look, o); if (p) p.fix = [p.x, p.z]; return p; };
    if (plan !== 'quiet') this.floor(fix, add, few); else for (const c of L.cust.slice(0, 3)) add('cust', c, rnd() * 6, rnd.pick(['tee', 'dress', 'elder']), randomLook(), { mood: 'nervous' });
    // behind the cage. In the dark there are more of them, and they are walking about
    const beats = [[[-9, -5.6], [1.6, -5.6], [1.6, -7.2], [-9, -7.2]], [[9.6, -5.4], [13.6, -5.6], [13.4, -7.2], [6.4, -7.2]], [[-11.4, -9.6], [-9, -7.4], [-9, -9.6]], [[2.6, -9.2], [4.2, -7.4], [-1.4, -7.2]]], N = plan === 'quiet' ? 2 + Math.min(2, n) : 2; for (let i = 0; i < N; i++) { const p = add('guard', beats[i][0], 0, 'cop', SECURITY(), { mood: 'tough', hp: 55 + n * 6 }); if (p) { p.route = beats[i]; p.leg = 0; p.rear = true; } }
    const man = fix('clerk', plan === 'con' ? [10.0, -2.9] : [-4.4, -12.35], plan === 'con' ? 0 : 0, 'suit', { ...randomLook(), skin: 0xd09a72, hair: 0xd8d4cc, top: 0xf0eadc, top2: 0x9a1f2f, pants: 0xe6dfce, pants2: 0xe6dfce }, { mood: 'posh', hp: 60 }); if (man) { man.man = true; man.lead = true; H.man = man; } if (plan !== 'quiet') fix('clerk', [2.4, -12.2], 0, 'bob', { ...VEST(), acc: 0x8fd077 }, { mood: 'nervous' });
    if (plan) { const pro = S.crew.gun, one = () => ({ outfit: plan === 'con' ? 'cop' : pro ? 'jacket' : 'beanie', look: plan === 'con' ? UNIFORM : { ...BLACK(), top2: 0xe8e4da, hat: 0x16161c } }); if (plan !== 'quiet') for (let i = 0; i < (plan === 'loud' ? 2 : 1); i++) { s.freeActor(); const p = s.addPed({ x: P.x + (i ? 1.4 : -1.4), z: P.z - 0.3, y: 0, room: R, keep: true, role: 'crew', slot: i, h: Math.PI, w: plan === 'con' ? 'fists' : pro ? 'smg' : 'pistol', hp: pro ? 260 : 150, ...one() }); if (p) { p.carry = 1 + pro; p.get = 3; H.mates.push(p); } } if (plan === 'con') P.actor.dress('cop', UNIFORM); }
    H.chips.at = rnd.int(3, 6); if (plan === 'quiet') { H.dark = S.crew.hack ? 180 : 100; G.life.after(1.2, () => { const p = rnd.pick(H.people.filter((q) => q.shop === 'guard')); if (this.H === H && p) G.ui.say(p, speak(this.G, SAY.power), 2.6); }); G.tip('dark', 'Torches only reach as far as the yellow. The lights come back when the clock runs out.', 7); }
    if (plan === 'con') { H.con = 'meet'; G.tip('con', 'Nobody looks twice at a uniform. Talk to the manager by the staff door.', 6); } if (plan === 'loud') G.life.after(1.1, () => { if (this.H === H && !H.loud) { G.ui.say(P, speak(this.G, SAY.open), 2.6, 'me'); this.start('me'); } }); if (!plan) G.tip('casino', 'Walk up to any table or machine to play. Winnings go straight to your bank, clean.', 7);
  }
  /** everybody on the gaming floor */
  floor(fix, add, few) {
    const H = this.H, L = H.L, deal = (id, at, h, outfit = rnd.pick(['suit', 'bob', 'bun', 'jacket'])) => { const p = fix('cust', at, h, outfit, VEST(), { mood: 'friendly' }); if (p) { p.table = id; H.dealer ||= {}; H.dealer[id] = p; } return p; }; deal('blackjack', [-7.4, -1.3], 0); deal('roulette', [-1.2, -2.65], 0); deal('dice', [10.4, -1.8], 0); deal('poker', [8, 3.3], 0); deal('race', [-14.2, -0.4], Math.PI / 2, 'loud'); deal('wheel', [6.6, 8.6], 0.3, 'party'); const bar = deal('bar', [12.9, 9.4], -Math.PI / 2, 'chef'); if (bar) bar.home = [bar.x, bar.z];
    H.seats = [fix('cust', [5.7, 4.9], Math.PI / 2, 'biker', { ...randomLook(), hair: 0xb8b4ac }, { mood: 'rude' }), fix('cust', [9.5, 3.3], 0, 'party', randomLook(), { mood: 'rude' }), fix('cust', [10.3, 4.9], -Math.PI / 2, 'suit', { ...randomLook(), skin: 0x52311f, top: 0x1c1c24, top2: 0xf4efe4, pants: 0x1c1c24 }, { mood: 'posh' })];
    for (const [i, [x, z]] of L.clerks.entries()) fix('clerk', [x, z], 0, i ? 'suit' : 'bun', VEST(), { mood: i ? 'posh' : 'nervous' }); const who = () => [rnd.pick(['tee', 'dress', 'loud', 'jacket', 'bob', 'elder', 'party', 'suit', 'cap', 'bun']), randomLook(), { mood: rnd.pick(['nervous', 'friendly', 'rude', 'posh', 'drunk', 'drunk']) }], put = (at, h, act) => { if (rnd() > few) return null; const p = fix('cust', at, h, ...who()); if (p) p.busy = act; return p; };
    const busy = {}; for (const i of rnd.shuffle(MACHINES.map((_, i) => i))) { const m = MACHINES[i]; if ((busy[m.id] = (busy[m.id] || 0) + 1) < 3 && put([m.x, m.z + 1.05], Math.PI, 'work')) H.taken[i] = 1; } for (const [at, h, a] of [[[-2.8, 0.12], Math.PI, 'cross'], [[0.4, 0.12], Math.PI, 'phone'], [[8.7, 1.05], Math.PI, 'cheer'], [[12.2, 1.05], Math.PI, 'cross'], [[-8.9, 1.4], Math.PI, null], [[-5.8, 1.4], Math.PI, 'cross'], [[10.1, 7.4], Math.PI / 2, null], [[10.1, 11.4], Math.PI / 2, 'phone'], [[-12.1, 1.3], -Math.PI / 2, 'cross'], [[-3.4, 4.4], Math.PI / 2, 'film']]) put(at, h, a);
    for (const c of L.cust.slice(0, Math.round(4 * few))) add('cust', c, rnd() * 6, ...who()); for (const x of [-2.5, 2.5]) { const p = fix('guard', [x, 11.2], 0, 'suit', BLACK(), { mood: 'tough', hp: 70 }); if (p) p.bounce = true; } const g = add('guard', [-10.2, 6.6], 0, 'cop', SECURITY(), { mood: 'tough', hp: 60 }); if (g) { g.route = [[-10.2, 6.6], [-4, 6.6], [-4, 1.9], [3.8, 0.9], [4.6, 6.6], [-4, 9.8]]; g.leg = 0; }
    const boss = add('guard', [3.4, -2.4], 0, 'boss', { ...randomLook(), skin: 0x9a6440, hair: 0x1c1512, top: 0x2a1c3a, top2: 0xe9b23a, pants: 0x16161c, pants2: 0x16161c }, { mood: 'tough', hp: 90 }); if (boss) { boss.route = [[3.4, -2.4], [-4.4, -2.9], [-4.4, 1.9], [4.2, 1.2]]; boss.leg = 0; H.boss = boss; }
  }
  /** full light, or torches and the green of the exit signs */
  light(on) { this.G.gfx.indoor = on ? CASINO_LIGHT.casino : CASINO_LIGHT.dark; }

  /* ---------- eyes ---------- */
  get eyes() { const H = this.H; return [...H.people, ...H.cams]; }
  reach(p) { return this.H.dark > 0 ? (p.shop === 'guard' ? 4.8 : 3) : super.reach(p); }
  crime() { const H = this.H, P = this.G.sim.player; if (P.host) return 2.4; if (H.job?.bad) return 1.1; if (H.dial) return 0.8; const back = this.zone(P.x, P.z); if (H.plan === 'con') return H.con === 'meet' ? (back ? 0.6 : 0) : H.con === 'late' ? 0.3 : 0; if (H.plan === 'quiet') return H.dark > 0 ? 0.55 : 0.8; return back && !(H.grace > 0) ? 0.62 : 0; }
  look(dt) {
    const H = this.H; for (const c of H.cams) { c.out = H.plan !== 'quiet' || H.tape || H.dark > 0; if (!c.out) c.h = c.h0 + Math.sin(H.t * 0.7 + c.sw * 9) * c.sw; c.m.rotation.y = c.h; } super.look(dt);
  }
  /** on an ordinary night the worst they do for a photo is show you the door */
  shoo(p) { const H = this.H, G = this.G; if (H.plan || G.sim.player.host || H.dial || p?.body) return false; H.job = null; H.sus = 0; H.grace = 4; if (!H.told) { H.told = 1; G.ui.say(p, speak(this.G, SAY.photo), 2.6); G.buzz([20, 40, 20]); if (!p.fix) p.tail = 5; return true; } G.ui.say(p, speak(this.G, SAY.thrown), 2.6); this.throw_(240); return true; }
  throw_(secs) { const S = this.S; S.ban = this.now() + secs; this.G.life.after(1.6, () => this.on && !this.loud && this.leave('front')); }

  /* ---------- everybody inside ---------- */
  mind(p, dt, D) {
    const H = this.H, s = this.G.sim, P = s.player; if (!H || p.role !== 'ped') return false; if (p.out) return true; if (H.loud) return super.mind(p, dt, D); if (p === H.man && H.con && H.con !== 'meet') return this.escort(p, dt, D);
    if (p.fix) { p.x = p.fix[0]; p.z = p.fix[1]; p.spot = Math.max(0, (p.spot || 0) - dt); const turn = p.spot > 0 || (p.bounce && D < 4) || (p.table && this.G.tables.on && this.G.tables.o.npc === p); p.h = dampA(p.h, turn ? Math.atan2(P.x - p.x, P.z - p.z) : p.post + Math.sin(s.t * 0.5 + p.born) * 0.25, 5, dt); p.doing = turn ? null : p.busy || (p.table && Math.sin(s.t * 0.4 + p.born) > 0.5 ? 'work' : null); return true; }
    return super.mind(p, dt, D);
  }
  /** the manager takes you down himself */
  escort(p, dt, D) {
    const H = this.H, s = this.G.sim, P = s.player, at = (x, z) => [H.R.x + x, H.R.z + z], face = (x, z) => { p.h = dampA(p.h, Math.atan2(x - p.x, z - p.z), 5, dt); }; p.fix = null; p.doing = null; if (H.con === 'walk') { if (D > 7) { face(P.x, P.z); return true; } if (!H.staff) { const [x, z] = at(12.2, -3.3); if (s.walkTo(p, x, z, 2.5, dt) || dist(p.x, p.z, x, z) < 0.6) this.unstaff(); return true; } const [x, z] = at(10.3, -7.35); if (s.walkTo(p, x, z, 2.7, dt) || dist(p.x, p.z, x, z) < 0.5) { H.con = 'open'; H.wait = 1.8; } return true; }
    if (H.con === 'open') { p.doing = 'work'; face(...at(10.3, -9)); if ((H.wait -= dt) <= 0) { this.unvault(); H.con = 'load'; H.load = 50; } return true; } const [x, z] = at(8.0, -7.3); if (dist(p.x, p.z, x, z) > 0.5) s.walkTo(p, x, z, 2, dt); else { p.doing = H.con === 'late' ? 'phone' : 'cross'; face(P.x, P.z); } return true;
  }
  async quiz() {
    const G = this.G, H = this.H, m = H.man, sure = this.S.pics[2], D = await G.talkTo({ who: 'preacher', name: 'Mr. Fontaine', npc: m, at: G.sim.player }); await D.say('you', "You're the pick-up crew? I don't know your faces.", { mood: 'cold' });
    for (const [q, A] of rnd.shuffle(QUIZ.slice()).slice(0, 3)) { await D.say('you', q, { mood: 'flat' }); await D.ask(rnd.shuffle([0, 1, 2]).map((i) => ({ t: A[i], tag: sure && !i ? 'Sounds right' : '', go: async (E) => { if (!i) return; H.sus += 0.34; await E.say('you', H.sus > 0.9 ? "I've heard enough." : rnd.pick(['Excuse me?', "That's not what they told me.", 'Say that again?']), { mood: 'angry' }); } }))); if (H.sus > 0.9) break; }
    const bad = H.sus > 0.9; await D.say('you', bad ? speak(this.G, SAY.onto) : "All right. Follow me, and don't touch anything.", { mood: bad ? 'angry' : 'cold' }); await D.end(); if (this.H !== H) return; if (bad) this.start('caught'); else H.con = 'walk';
  }
  person(shop, at, h, outfit, look, o) { const p = super.person(shop, at, h, outfit, look, o); if (p && shop === 'cust') p.t = 1e6; return p; }

  /* ---------- doors ---------- */
  regrid() { this.maps = {}; this.grid(this.H.R); }
  unstaff() { const H = this.H; if (H.staff) return; H.staff = true; H.L.staff.box.off = true; this.G.audio.door(H.R.x + 12.2, H.R.z - 4); this.regrid(); }
  unvault() { const H = this.H, G = this.G; if (H.vault) return; H.vault = H.safe = true; H.bore = null; H.L.drill.visible = false; H.L.vault.box.off = true; this.regrid(); G.audio.clank(H.R.x + 10.3, H.R.z - 8.3, 0.9); G.audio.win(); G.buzz([40, 40, 90]); G.sim.fx.shake = 0.3; const m = H.mates.find((q) => !q.dead); if (m) G.life.after(0.9, () => m.dead || G.ui.say(m, speak(this.G, SAY.vault), 2.4)); }
  /** the dial, or a grenade: both end up here */
  unlock(k) { const H = this.H; if (k < 0.9) { H.stacks.forEach((v, i) => { if (!v && i % 2) this.burn(i); }); } this.unvault(); }
  burn(i) { const H = this.H, q = H.L.stacks[i]; H.stacks[i] = 1; q.m.visible = false; q.box.off = true; this.G.sim.fx.debris(H.R.x + q.x, 0.8, H.R.z + q.z, 16, [0x8fd077, 0x333333, 0xf2c23c], 0.12, 4); }
  crack() { super.crack(); const D = this.H.dial; D.of = 5; D.v *= 0.94; }
  blow() { const G = this.G; if ((G.toss.have.nade || 0) < 3) { G.pop('Takes three grenades'); return; } G.toss.have.nade -= 2; super.blow(); }
  drill(lock) { const H = this.H, G = this.G, pro = this.S.crew.hack; H.bore = { t: 0, T: lock ? 80 : pro ? 38 : 50, lock, jam: false, next: lock ? 1e9 : pro ? 20 : rnd.range(11, 16) }; H.L.drill.visible = !lock; G.audio.clank(G.sim.player.x, G.sim.player.z, 0.6); if (lock) G.pop('Time lock', null, 'bad'); }

  /* ---------- it goes loud ---------- */
  start(why) {
    const G = this.G, H = this.H, s = G.sim, P = s.player; if (!H || H.loud) return; if (why === 'caught' && this.shoo(H.eye)) return; const plan = H.plan; if (H.dark > 0) { H.dark = 0; this.light(true); } for (const p of H.people) p.fix = null; super.start(why === 'caught' && !plan ? 'me' : why); if (!plan) this.S.ban = this.now() + 600; H.con = null; H.load = null; for (const m of H.mates) if (m.w === 'fists') { m.w = 'pistol'; m.actor.gun('pistol'); }
    if (plan === 'loud') { this.phoned(62); const m = H.mates[1]; if (m) { m.post = { x: H.R.x - 3.4, z: H.R.z + 1.9 }; G.life.after(2.4, () => m.dead || G.ui.say(m, speak(this.G, SAY.mate), 2)); } } else this.phoned(plan ? 44 : 55); G.life.after(plan === 'loud' ? 7 : 3, () => this.H === H && this.unstaff()); void P;
  }
  /** with a gun on the floor the crowd stays down much longer */
  control(dt) { const m = this.H.mates[1]; super.control(m && !m.dead ? dt * 0.35 : dt); }
  phoned(secs, why) { super.phoned(secs + (this.H.plan && this.S.paid ? 15 : 0) + (this.H.plan === 'loud' ? 8 : 0), why); }
  squeeze(p) {
    const H = this.H, G = this.G; if (!H || !p.shop) return false; if (p !== H.man) return super.squeeze(p); p.deal = 2; p.mouthy = false; if (!p.lame && p.role === 'ped') { p.state = 'held'; p.doing = 'hands'; } G.life.after(0.8, () => { if (this.H !== H || p.dead) return; if (H.vault) return G.ui.say(p, 'Take it! Take all of it!', 2.4); if (H.plan === 'quiet') { H.code = true; G.ui.say(p, 'Eight, eight, three, one! That\'s the code!', 2.8); G.pop('Vault code', null, 'hot'); } else if (!H.bore && this.known) { G.ui.say(p, "It's a time lock! I started it! Eighty seconds!", 3); this.drill(true); } else G.ui.say(p, "It's on a timer! I can't open it any faster!", 2.6); }); return true;
  }

  /* ---------- hands on things ---------- */
  stash(i, who) { const H = this.H, q = H.L.stacks[i], K = LOOT[this.S.loot], n = Math.round(this.each * rnd.range(0.92, 1.08)), X = H.R.x + q.x, Z = H.R.z + q.z; if (H.stacks[i]) return; H.stacks[i] = 1; q.m.visible = false; q.box.off = true; H.bag += n; H.held++; this.regrid(); this.G.sim.fx.cash(X, 1, Z, 14); this.G.audio.cash(true); this.G.pop(who ? `${who} takes ${K.name.toLowerCase()}` : K.name, n); this.G.buzz(25); }
  boxes() { const H = this.H, G = this.G, u = rnd(), X = H.R.x + H.L.boxes[0], Z = H.R.z + H.L.boxes[1]; H.box++; G.audio.clank(X, Z, 0.5); if (u < 0.5) this.take('cash', rnd.int(300, 900) * this.rich, X, Z); else if (u < 0.75) { G.loot(rollItem(G.save.lvl, rollRarity(G.sim.buff.luck, 2))); } else if (u < 0.9) { const k = rnd.pick(Object.keys(DOPE)); this.take(k, 3, X, Z); G.pop(DOPE[k].name, '+3', 'hot'); } else { G.pop(rnd.pick(['Love letters', 'Old passports', 'Land deeds', 'Family photos'])); G.audio.click(); } }
  /** glass, water, and a very hungry landlord */
  flood_() { const H = this.H, G = this.G, L = H.L, X = H.R.x, Z = H.R.z + 3.6; if (H.wet) return; H.wet = true; L.glass.visible = false; G.audio.glass(X, Z); G.sim.fx.debris(X, 1, Z, 40, [0xcfeaf4, 0x9fe0e0, 0xe8f8ff], 0.15, 6); G.sim.fx.puffs(X, 0.4, Z, 20, { r: 0.6, gr: 0.9, b: 0.95, a: 0.5 }); G.sim.fx.shake = 0.6; L.loose.on = true; this.beast = { x: X + 1.2, z: Z + 2.9, h: 0, bite: 0, y: 0, room: H.R, t: 0 }; L.gator.g.scale.setScalar(1.05); for (const p of H.people.filter((q) => q.role === 'ped')) if (rnd() < 0.5) { p.run = true; if (rnd() < 0.4) G.ui.say(p, speak(this.G, SAY.run), 2.2); } if (!H.loud) this.start('me'); G.daily('gator'); }
  /** he goes for whoever is closest, but he likes uniforms best */
  hunt(dt) {
    const H = this.H, G = this.G, s = G.sim, P = s.player, B = this.beast, g = H.L.gator; if (!B || !H.wet) return; B.t += dt; B.bite = Math.max(0, B.bite - dt); let T = null, bd = 1e9; for (const p of s.peds) { if (p.room !== H.R || p.dead || p.role === 'crew' || p.role === 'host') continue; const d = dist(p.x, p.z, B.x, B.z) * (p.role === 'cop' || p.role === 'gang' ? 0.4 : 1); if (d < bd) { bd = d; T = p; } } const dp = dist(P.x, P.z, B.x, B.z); if (!P.dead && dp < 2.2 && dp < bd && B.t > 5) T = P; if (T) { const d = dist(T.x, T.z, B.x, B.z), [x, z] = this.guide(B, T.x, T.z); B.h = dampA(B.h, Math.atan2(x - B.x, z - B.z), 5, dt); if (d > 1.5) { B.x += Math.sin(B.h) * 3.4 * dt; B.z += Math.cos(B.h) * 3.4 * dt; const c = s.hitStatic(B.x, B.z, 0.45); if (c) { B.x += c.nx * c.pen; B.z += c.nz * c.pen; } } else if (!B.bite) { B.bite = 1.1; T.last = { t: s.t, kind: 'bite', part: rnd.pick(['legL', 'legR']), dx: Math.sin(B.h), dz: Math.cos(B.h) }; s.gore.hit(T.x, 0.7, T.z, Math.sin(B.h), Math.cos(B.h), 1.4); s.hurtPed(T, T.isPlayer ? 24 : 70, { dog: true }); G.audio.thud(T.x, T.z, 0.8); } }
    g.g.position.set(B.x, 0, B.z); g.g.rotation.y = B.h; g.tick(dt, T ? 1 : 0.2, B.bite > 0.7 ? 1 : 0);
  }

  /* ---------- the yellow button ---------- */
  spots() {
    const H = this.H, L = H.L, S = this.S, o = [], add = (k, [x, z], r = 1.15, i) => o.push({ k, x: H.R.x + x, z: H.R.z + z, r, i }), free = !H.loud && !H.plan; if (free) { for (const k in TABLES) add('table', [TABLES[k].x, TABLES[k].z], 1.35, k); MACHINES.forEach((m, i) => H.taken[i] || add('slot', [m.x, m.z + 1.05], 0.78, i)); add('cage', L.reg, 1.3); add('bar', [10.1, 9.4], 1.5); add('tank', [0, 5.75], 1.3); if (this.known) PICS.forEach((p, i) => S.pics[i] || add('photo', p, 1.1, i)); }
    if (H.plan === 'con' && H.con === 'meet' && H.man) add('man', [H.man.x - H.R.x, H.man.z - H.R.z], 2.4); if (H.loud) { for (const k in CHIPS) if (!H.chips[k]) add('chips', [TABLES[k].x, TABLES[k].z], 1.5, k); if (H.till) add('till', L.reg, 1.4); if (!H.staff) add('staff', [L.staff.x, L.staff.z + 0.9], 1.2); if (!H.wet) add('glass', [0, 5.75], 1.4); else if (!H.idol) add('idol', [1.7, 1.45], 1.3); }
    if (!H.plan && !H.loud) return o; if (!H.cut && !H.alarm && H.plan !== 'con') add('alarm', L.alarm, 1.0); if (!H.tape && H.plan !== 'con') add('tape', L.tape, 1.1); L.pile.forEach((p, i) => H.piles[i] || add('pile', [p.x, p.z], 1.0, i)); if (H.box < 4 && H.vault) add('boxes', L.boxes, 0.95); if (H.plan === 'quiet' && !H.code && !H.vault) L.note.forEach((n, i) => H.looked[i] || add('note', n, 1.0, i)); if (!H.vault && (H.loud || H.plan === 'quiet')) add('vault', L.safe, 1.3); if (H.vault) L.stacks.forEach((q, i) => H.stacks[i] || add('stack', [q.x + (q.x > 14 ? -1 : q.x < 7 && q.z > -11 ? 1 : 0), q.z + (q.z < -12 ? 1 : 0)], 1.0, i)); add('back', L.back, 1.0); return o;
  }
  offer() {
    const G = this.G, H = this.H, s = G.sim, P = s.player, S = this.S; if (!H || P.dead) return null; if (H.dial) return { label: 'Leave it', sub: `${H.dial.of - H.dial.n} to go`, run: () => { H.dial = null; G.ui.dial(null); } }; if (H.job) return { label: H.job.label, sub: 'Stay where you are', k: H.job.t / H.job.T, run: () => {} };
    const door = P.z > H.R.z1 - 1.05 && Math.abs(P.x - H.R.x) < 1.5; if (!door) H.moved = true; else if (H.moved && !G.hostage.siege) return { label: 'Leave', sub: H.raid ? 'Straight through the cops' : this.sum ? `With ${money(this.sum)}` : '', run: () => this.leave('front') };
    let b = null, bd = 1e9; for (const o of this.spots()) { const d0 = dist(P.x, P.z, o.x, o.z), d = d0 + (o.k === 'boxes' ? 0.6 : 0); if (d0 < o.r && d < bd) { bd = d; b = o; } } if (!b) return null; const { k, i, x, z } = b, eyes = !H.loud && this.watched, risk = eyes ? 'They can see you' : H.loud ? '' : 'Nobody is looking', K = LOOT[S.loot]; const cap = TIERS[G.tables.tier].max;
    if (k === 'table') { const T = TABLES[i], wait = i === 'wheel' ? Math.max(0, Math.ceil((G.save.gator?.free || 0) - this.now())) : 0; return { label: i === 'wheel' ? 'Free spin' : `Play ${T.name.toLowerCase()}`, sub: wait ? `Again in ${wait > 90 ? `${Math.ceil(wait / 60)} minutes` : `${wait} seconds`}` : i === 'wheel' ? 'On the house' : i === 'race' && !G.trade.held ? 'Pick a gator' : `Bets up to ${money(cap)}`, no: wait > 0, run: () => this.play(i) }; }
    if (k === 'slot') return { label: 'Play the machine', sub: { gold: 'There is a jackpot', neon: 'Pays little and often', swamp: 'Three gators, free spins' }[MACHINES[i].id], run: () => this.play('slots', i) }; if (k === 'bar') { const c = G.tables.tier ? 0 : 20; return { label: c ? `Drink ${money(c)}` : 'Drink, on the house', sub: P.hp >= P.maxHp ? 'For the taste' : 'Full health', no: G.funds < c, run: () => { if (!G.pay(c)) return; P.hp = P.maxHp; G.audio.cash(); const q = H.dealer?.bar; if (q) G.ui.say(q, speak(this.G, SAY.bar), 2.4); } }; }
    if (k === 'cage') return s.dirty >= 1 ? { label: `Wash ${money(s.dirty)}`, sub: this.fee ? `They keep ${Math.round(this.fee * 100)}%` : 'Free, for you', run: () => this.wash() } : { label: 'The cage', sub: 'Bring dirty cash and they wash it', run: () => { const c = H.people.find((p) => p.shop === 'clerk' && !p.man && dist(p.x, p.z, P.x, P.z) < 4); if (c) G.ui.say(c, speak(this.G, SAY.cage), 2.4); G.audio.click(); } };
    if (k === 'tank') return { label: 'Feed the gator', sub: '$50 of steak. Brings you luck', no: G.funds < 50, run: () => { if (!G.pay(50)) return; G.audio.cash(); this.luck = 3; G.ui.say({ ...P, x: H.R.x, z: H.R.z + 3.6, y: 0 }, speak(this.G, SAY.gator), 2.4); } }; if (k === 'photo') return { label: 'Take a photo', sub: `${PIC[i]}. ${risk}`, run: () => this.work('Holding still', 1.4, () => { S.pics[i] = 1; G.audio.ping(x, z); G.pop(PIC[i], null, 'hot'); G.xp(15); G.store(); const n = S.pics.reduce((a, c) => a + c, 0); if (n === 3) G.ui.call('dice', 'Dice', "Those photos are perfect. Open your phone and pick how we do this."); }, true, x, z - 1) };
    if (k === 'man') return { label: 'Talk to the manager', sub: S.pics[2] ? 'You know what to say' : 'Think before you answer', run: () => this.quiz().catch((e) => { console.error(e); G.ui.cine(false); G.scene.close(); G.mode('play'); }) }; if (k === 'till') return { label: 'Empty the cage', sub: 'Whatever they had out front', run: () => this.work('Grabbing', 2, () => { const n = H.till; H.till = 0; this.take('cash', n, x, z); }, true, x, z - 1) }; if (k === 'chips') return { label: 'Grab the bank', sub: '', run: () => this.work('Grabbing', 0.9, () => { H.chips[i] = 1; this.take('cash', CHIPS[i] * this.rich * rnd.range(0.8, 1.2), x, z); }, true, x, z - 1) };
    if (k === 'staff') return { label: 'Kick it in', sub: 'Staff only', run: () => this.work('Kicking', 1, () => this.unstaff(), true, x, z - 1) }; if (k === 'glass') return { label: 'Break the tank', sub: 'The alligator does the rest', run: () => { P.swing = 0.34; P.actor.play('punchR', { once: true, force: true, speed: 2.1, fade: 0.05 }); this.flood_(); } }; if (k === 'idol') return { label: 'Take the golden gator', sub: 'Solid gold. Two hands', run: () => this.work('Lifting', 1.6, () => { H.idol = true; H.L.idol.visible = false; this.take('cash', 2600 * this.rich, x, z); G.pop('Golden gator', null, 'hot'); }, true, x, z + 1) };
    if (k === 'note') return { label: H.hint && i === H.note ? 'Get the code' : 'Search', sub: H.hint && i === H.note ? 'You saw him write it down' : risk, run: () => this.work('Searching', H.hint && i === H.note ? 0.8 : 1.5, () => { H.looked[i] = 1; if (i === H.note) { H.code = true; G.audio.loot(2); G.pop('Vault code', null, 'hot'); G.buzz([20, 20, 40]); } else { G.pop(rnd.pick(['Tax papers', 'Unpaid fines', 'A bottle of gin', 'A spare tie'])); G.audio.click(); } }, false, x, z - 1) };
    if (k === 'alarm') return { label: 'Cut the alarm', sub: H.loud ? 'Buys you time' : 'If it goes wrong, nobody hears', run: () => this.work('Cutting', 2, () => { H.cut = true; if (H.cops !== null && !H.raid) H.cops += 15; G.audio.ping(x, z); G.pop('Alarm dead', null, 'hot'); }, false, x - 1, z) }; if (k === 'tape') return { label: 'Kill the cameras', sub: H.loud ? 'One star less outside' : 'They stay off when the lights come back', run: () => this.work('Pulling cables', 1.8, () => { H.tape = true; G.audio.click(); G.pop('No faces', null, 'hot'); }, false, x, z - 1) };
    if (k === 'pile') return { label: 'Take the count', sub: H.plan === 'con' ? 'The manager will not like that' : risk, run: () => this.work('Bagging', 1.3, () => { H.piles[i] = 1; H.L.pile[i].m.visible = false; this.take('cash', 900 * this.rich * rnd.range(0.85, 1.15), x, z); }, H.plan === 'con', x, z - 1) }; if (k === 'boxes') return { label: 'Force a box', sub: H.plan === 'con' ? 'That is not what crews do' : `${4 - H.box} left. Could be anything`, run: () => this.work('Prying', 1.9, () => this.boxes(), H.plan === 'con', x, z - 1) };
    if (k === 'stack') { const full = H.held - (H.aid || 0) >= H.room; return { label: full ? 'You cannot carry more' : `Bag the ${K.name.toLowerCase()}`, sub: full ? 'Get out of here' : `${money(this.each)}. Room for ${H.room - H.held + (H.aid || 0)} more`, no: full, run: () => this.work('Bagging', K.secs, () => this.stash(i), false, H.R.x + H.L.stacks[i].x, H.R.z + H.L.stacks[i].z) }; }
    if (k === 'vault') {
      if (H.fuse) return null; const B = H.bore; if (B) return B.jam ? { label: 'Fix the drill', sub: 'It is jammed', run: () => this.work('Fixing', 0.9, () => { B.jam = false; B.next = B.t + rnd.range(12, 18); G.audio.clank(x, z, 0.5); }, false, x, z - 1) } : { label: B.lock ? 'Time lock' : 'Drilling', sub: `${Math.ceil(B.T - B.t)} seconds`, k: B.t / B.T, run: () => {} }; if (H.plan === 'loud') return { label: 'Set up the drill', sub: `${S.crew.hack ? 38 : 50} seconds, if nothing jams`, run: () => this.work('Setting up', 1.2, () => this.drill(false), false, x, z - 1) };
      if (H.plan === 'quiet') return H.code ? { label: 'Open the vault', sub: 'Keycard and code', run: () => this.work('Opening', 2, () => this.unvault(), false, x, z - 1) } : { label: 'Crack the vault', sub: 'Or find the code in the office', run: () => { P.h = Math.PI; this.crack(); } }; return { label: 'The vault', sub: this.known ? 'Ask the manager, or use grenades' : 'Not yet', no: true, run() {} };
    }
    return { label: H.plan === 'con' ? 'Load the truck and go' : 'Out the back', sub: this.sum ? `With ${money(this.sum)}` : 'Nothing in the bag yet', run: () => this.leave('back') };
  }
  get main() { const H = this.H; return H && !H.loud && !H.dial && !H.plan && this.G.m !== 'play' ? null : super.main; }
  arc(M) { const H = this.H; if (H && !H.loud && !H.plan) return []; return super.arc(M); }

  /* ---------- an ordinary night ---------- */
  play(id, i) { const G = this.G, H = this.H, R = H.R; if (id === 'slots') { const m = MACHINES[i]; G.tables.open('slots', { id: m.id, at: [R.x + m.x, R.z + m.z + 1.05], look: [R.x + m.x, R.z + m.z] }); return; } const T = TABLES[id]; G.tables.open(id, { at: [R.x + T.x, R.z + T.z], h: Math.atan2(T.look[0] - T.x, T.look[1] - T.z), look: [R.x + T.look[0], R.z + T.look[1]], npc: H.dealer?.[id], seats: H.seats }); }
  get fee() { return [0.1, 0.06, 0.03, 0][this.G.tables.tier]; }
  wash() { const G = this.G, s = G.sim, n = Math.floor(s.dirty), v = Math.round(n * (1 - this.fee)); if (n < 1) return; s.dirty -= n; G.save.bank += v; G.audio.cash(true); G.pop('Clean', v, 'hot'); G.daily('wash'); G.store(); }
  /** the house looks after people who lose a lot */
  gift(t) { const G = this.G; if (t === 1) G.ui.call('dice', 'Dice', "The casino just moved you up a tier. Free drinks, and the cage keeps less when you wash money."); if (t > 1) { G.life.after(1, () => G.loot(rollItem(G.save.lvl + t, t > 2 ? 4 : 3))); G.respect(t * 10); } }
  prize(k, n) { const G = this.G; if (k === 'cash') { G.save.bank += n; G.pop('Won', n, 'hot'); } else if (k === 'ammo') G.gun(['smg', 'shotgun', 'pistol'].find((w) => G.sim.player.guns[w] !== undefined) || 'pistol', n); else if (k === 'drugs') { const d = rnd.pick(Object.keys(DOPE)); G.trade.bag[d] = (G.trade.bag[d] || 0) + n; } else if (k === 'nade') G.toss.give('nade', n); else if (k === 'xp') G.xp(n); else if (k === 'gear') G.loot(rollItem(G.save.lvl, rollRarity(G.sim.buff.luck, n))); else if (k === 'car') { this.won = true; G.respect(15); G.ui.call('vin', 'Vin', "You won a car? For free? It's parked out front. If you ever want to sell it, call me first."); } if (G.sim.player.w !== 'fists' && !this.loud) G.sim.player.w = 'fists'; }
  /** caught with your hand in the shoe */
  async cheated(n) {
    const G = this.G, H = this.H, b = H?.boss; if (!H) return; const P = G.sim.player, fine = Math.max(100, Math.round(n * 2 / 50) * 50); if (b && !b.dead) { b.x = P.x + 1.3; b.z = P.z + 0.9; b.h = Math.atan2(P.x - b.x, P.z - b.z); b.tail = 3; } const D = await G.talkTo({ who: 'biker', name: 'Sal, pit boss', npc: b, at: P }); await D.say('you', speak(this.G, SAY.boss), { mood: 'angry', pose: 'cross' }); let out = null;
    await D.ask([{ t: 'You got me. Here.', tag: `Pay ${money(fine)}`, no: G.funds < fine, go: async (E) => { G.pay(fine); await E.say('you', speak(this.G, SAY.fined), { mood: 'smirk' }); } }, { t: "I'm just having a good night.", tag: `Bluff, ${Math.round((0.35 + G.sim.rank * 0.08) * 100)}%`, go: async (E) => { if (rnd() < 0.35 + G.sim.rank * 0.08) await E.say('you', speak(this.G, SAY.joke), { mood: 'laugh' }); else { await E.say('you', speak(this.G, SAY.nojoke), { mood: 'cold' }); out = 'thrown'; } } }, { t: 'Take your hand off me.', tag: 'Fight', mood: 'angry', go: async () => { out = 'fight'; } }]);
    await D.end(); if (this.H !== H) return; if (out === 'fight') this.start('me'); if (out === 'thrown') { this.throw_(300); }
  }

  /* ---------- every step ---------- */
  update(dt) {
    const G = this.G, H = this.H, s = G.sim, P = s.player; if (!H) return; super.update(dt); if (this.H !== H || P.dead) return; const L = H.L; if (H.staff) L.staff.m.rotation.y = clamp(L.staff.m.rotation.y + dt * 4, 0, 1.9); this.hunt(dt);
    if (!H.loud && !H.plan && (H.chat -= dt) <= 0) { H.chat = rnd.range(5, 9); const N = H.people.filter((p) => !p.dead && dist(p.x, p.z, P.x, P.z) < 6.5 && !p.man), p = rnd.pick(N); if (p && !G.ui.talking()) G.ui.say(p, speak(G, p.table === 'bar' ? SAY.bar : p.table || p.shop === 'clerk' ? SAY.staff : p.shop === 'guard' ? SAY.guard : SAY.floor), 2.8); }
    if (H.dark > 0 && !H.loud) { const t0 = H.dark; H.dark -= dt; if (t0 > 15 && H.dark <= 15) { G.pop('15 seconds of dark left', null, 'bad'); G.audio.tick(true); } if (H.dark <= 0) { H.dark = 0; this.light(true); G.audio.clank(P.x, P.z, 0.7); const p = H.people.find((q) => q.shop === 'guard' && this.awake(q)); if (p) G.ui.say(p, speak(this.G, SAY.back), 2.6); G.buzz([30, 30, 60]); } }
    if (H.load !== null && !H.loud) { H.load -= dt; if (H.con === 'load' && H.load < 20) { H.con = 'late'; if (H.man && !H.man.dead) G.ui.say(H.man, speak(this.G, SAY.second), 3); G.buzz([30, 40, 30]); G.audio.tick(true); } if (H.load <= 0) { H.load = null; if (H.man) G.ui.say(H.man, speak(this.G, SAY.onto), 2.6); this.start('caught'); } }
    const B = H.bore; if (B && !B.jam) { B.t += dt; if (!B.lock) { if ((B.fx = (B.fx || 0) - dt) <= 0) { B.fx = 0.12; s.fx.sparks?.(H.R.x + 10.3, 0.95, H.R.z - 7.95, 3); } if ((B.hum = (B.hum || 0) - dt) <= 0) { B.hum = 0.5; G.audio.clank(H.R.x + 10.3, H.R.z - 8, 0.12); } L.drill.position.x = H.R.x + 10.3 + Math.sin(H.t * 60) * 0.012; } if (B.t >= B.T) this.unvault(); else if (B.t >= B.next) { B.jam = true; G.audio.lose(); G.buzz([60, 40, 60]); const m = H.mates.find((q) => !q.dead); if (m) G.ui.say(m, speak(this.G, SAY.jam), 2.4); else G.pop('Drill jammed', null, 'bad'); } }
    if (H.vault) for (const m of H.mates) { if (m.dead || !m.carry) continue; if (H.held && m.post) m.post = null; if (dist(m.x, m.z, H.R.x + 10.3, H.R.z - 10) < 5.5 && (m.get -= dt) <= 0) { const i = H.stacks.findIndex((v) => !v); if (i < 0) { m.carry = 0; continue; } m.get = 4.5; m.carry--; H.aid = (H.aid || 0) + 1; this.stash(i, m.slot ? 'The drone' : CREW.gun[this.S.crew.gun].name.split(' ').pop()); } } for (const m of H.mates) if (m.dead && !m.told) { m.told = 1; const o = H.mates.find((q) => !q.dead); if (o) G.ui.say(o, speak(this.G, SAY.matedown), 2.4); }
  }
  clock() { const H = this.H; return H.loud ? super.clock() : H.dark > 0 ? H.dark : H.load; }
  words() {
    const H = this.H; if (!H) return null; const b = this.sum ? `. Bag <b>${money(this.sum)}</b>` : ''; if (!H.plan && !H.loud) return this.known && this.S.pics.some((v) => !v) ? `Vault photos <em>${this.S.pics.reduce((a, c) => a + c, 0)}/3</em>` : ''; const full = H.held - (H.aid || 0) >= H.room; if (H.raid) return `Get out${b}`;
    if (H.vault) return (full ? 'Out the back door' : `Fill the bags <em>${H.held - (H.aid || 0)}/${H.room}</em>`) + b; if (H.plan === 'con' && !H.loud) return H.con === 'meet' ? 'Talk to <em>the manager</em>' : 'Follow <em>the manager</em>'; if (H.bore) return `${H.bore.jam ? 'Fix the <em>drill</em>' : H.bore.lock ? 'Hold on for the <em>time lock</em>' : 'Hold on while it <em>drills</em>'}${b}`; if (H.plan === 'quiet' && !H.loud) return H.code ? 'Open <em>the vault</em>' : 'Find the code in <em>the office</em>, or crack the vault'; return (H.plan === 'loud' || (H.plan && H.loud) ? 'Get to <em>the vault</em>, down the back' : 'Grab what you can') + b;
  }
  bar() { const H = this.H; if (!H) return null; if (H.bore) return [H.bore.jam ? 'Drill jammed' : H.bore.lock ? 'Time lock' : 'Drill', H.bore.t / H.bore.T]; return super.bar(); }
  /** nobody needs to see cones on the carpet while they are losing at dice */
  get cones() { const H = this.H; if (H.plan === 'con') return H.job || H.con === 'late' || this.crime() > 0; return H.plan || H.job || this.spots().some((o) => o.k === 'photo' && dist(o.x, o.z, this.G.sim.player.x, this.G.sim.player.z) < 3); }

  /* ---------- the way out ---------- */
  alley() { return { x: spots.casinoBack[0] - 1.2, z: spots.casinoBack[1] }; }
  out(how) {
    const G = this.G, H = this.H, s = G.sim, S = this.S; if (!H.plan && !H.loud) { this.reset(); s.live = false; G.goOut(); this.gate(); return; } if (!H.plan) { const v = H.vault; super.out(how); S.ban = this.now() + 600; if (v) S.t = this.now() + REST; this.gate(); return; }
    this.result = { take: Math.round(this.sum), how, loud: H.loud, raid: H.raid, stars: s.stars, blown: H.blown || H.loud, hurt: H.hurt, held: H.held, tape: H.tape, mates: H.mates.filter((m) => !m.dead).length, crew: H.mates.length }; for (const g in H.pills) G.trade.bag[g] = (G.trade.bag[g] || 0) + H.pills[g]; if (how === 'back') G.outside = this.alley(); this.reset(); s.live = false; G.goOut(); s.stars = 0; s.heat = 0; s.evade = 0;
  }
  /** the car you won is at the kerb */
  gate() { const G = this.G, s = G.sim; if (!this.won) return; this.won = false; const c = s.addCar('sport', spots.casino[0] + 7, spots.casino[1] + 17, Math.PI / 2, { color: 0xf0b41c, role: 'left', hp: 220, maxHp: 220 }); c.leftT = s.t; c.mark = '#8fd077'; G.mine = c; }
  reset() { const G = this.G, H = this.H, P = G.sim.player; if (H) { if (G.tables.on) { G.tables.game?.quit?.(); G.tables.close(); } if (H.plan === 'con') P.actor.dress('hero', 'hero'); H.L.loose.on = false; H.L.gator.g.scale.setScalar(0.72); } this.beast = null; super.reset(); this.plan = null; }

  /* ---------- the board ---------- */
  tab(b) {
    const G = this.G, ui = G.ui, S = this.S; if (G.save.story < 1) return; if (!this.known) { ui.row(b, NAME, 'Cards, dice, slots and a live alligator', 'Go', () => this.go(false), 'done'); return; } const w = this.left('t'); ui.row(b, 'The casino job', w ? `Too hot. ${Math.ceil(w / 60)} more minute${w > 60 ? 's' : ''}` : !S.plan ? 'Pick a plan' : this.ready ? `${PLANS[S.plan].name} is ready` : `${PLANS[S.plan].name}. ${PLANS[S.plan].prep.filter((k) => !S.prep[k]).length} thing${PLANS[S.plan].prep.filter((k) => !S.prep[k]).length > 1 ? 's' : ''} to get first`, w ? '' : `~${money(this.worth())}`, () => { if (!w) this.board(); }, w ? 'no' : this.ready ? 'hot' : '');
  }
  go(back) { const G = this.G, [x, z] = back ? spots.casinoBack : spots.casino; G.way = { x, z, shop: 'casino' }; G.plan(); G.ui.close(); }
  board() {
    const G = this.G, ui = G.ui, S = this.S; G.mode('pause'); ui.sheet('The casino job', (b) => {
      const seen = S.pics.reduce((a, c) => a + c, 0), P = S.plan && PLANS[S.plan]; ui.text(b, seen ? `In the vault this week: ${LOOT[S.loot].name.toLowerCase()}, ${money(this.each)} a load.` : 'You don\'t know what is in the vault this week. Take photos inside and find out.');
      for (const k in PLANS) { const L = PLANS[k], e = document.createElement('button'); e.className = 'pick plan' + (S.plan === k ? ' on' : ''); e.style.setProperty('--c', L.c); e.innerHTML = `<small>${S.plan === k ? 'The plan' : S.last === k ? 'They expect this one' : ''}</small><b>${L.name}</b><span>${L.line}</span>`; e.onclick = () => { S.plan = k; S.go = false; G.audio.ui(); G.store(); ui.refresh(); }; b.append(e); } if (!P) return; if (this.ready) ui.row(b, 'Do it', `${S.plan === 'quiet' ? 'Go to the back door' : 'Go to the front door'}. About ${money(this.worth() * (1 - this.cuts / 100))} for you`, 'Go', () => { S.go = true; G.store(); this.go(S.plan === 'quiet'); }, 'hot');
      ui.text(b, 'What you need first'); for (const k of P.prep) { const q = PREPS[k]; ui.row(b, q.name, q.line, S.prep[k] ? '✓' : 'Get it', S.prep[k] ? null : () => { ui.close(); G.mode('play'); if (G.jobs.cur || G.sim.stars) { G.pop(G.sim.stars ? 'Lose the cops first' : 'Finish your job first'); return; } G.jobs.start(q, 1, 'prep'); }, S.prep[k] ? 'done' : ''); }
      ui.row(b, 'Photos', seen === 3 ? 'You know the rota, the cameras and the code' : 'Three, on the casino floor. They make everything easier', `${seen}/3`, seen === 3 ? null : () => this.go(false), seen === 3 ? 'done' : ''); ui.row(b, 'Pay off the captain', S.paid ? 'One star less, and slower sirens' : 'One star less, and slower sirens', S.paid ? '✓' : money(BRIBE), S.paid ? null : () => { if (G.pay(BRIBE)) { S.paid = 1; G.audio.cash(); G.store(); } else G.audio.click(); }, S.paid ? 'done' : G.funds < BRIBE ? 'no' : '');
      ui.text(b, `Your crew. They take ${this.cuts}% between them. Tap to change.`); for (const k in CREW) { const c = CREW[k][S.crew[k]]; ui.row(b, c.name, c.line, `${c.cut}%`, () => { S.crew[k] ^= 1; G.audio.ui(); G.store(); }); }
    }, () => G.mode('play'));
  }
  /** the end of a prep, or of the whole thing */
  paid(J) {
    const G = this.G, S = this.S, k = J.def.id; if (J.kind === 'prep') { S.prep[k] = 1; G.audio.win(); G.buzz([30, 40, 60]); G.xp(60); G.respect(8); G.pop(PREPS[k].got, null, 'hot'); G.store(); G.life.after(2.4, () => { if (this.ready) G.ui.call('dice', 'Dice', "That's everything we need. Open your phone when you're ready to go in."); }); return; }
    const r = J.split; S.n++; S.last = S.plan; S.prep = {}; S.pics = [0, 0, 0]; S.paid = 0; S.go = false; S.plan = null; S.t = this.now() + REST; S.loot = rnd.pick(Object.keys(LOOT).filter((q) => q !== S.loot)); G.save.bank += r.you; G.save.stats.earned += r.you; G.save.stats.heists = (G.save.stats.heists || 0) + 1; G.save.stats.score = Math.max(G.save.stats.score || 0, r.you); G.save.stats.best = Math.max(G.save.stats.best || 0, r.you); G.audio.win(); G.buzz([60, 40, 60, 40, 160]); G.xp(350); G.respect(70); news(G, 'casino'); G.daily('shop'); if (r.ghost) G.daily('ghost'); G.store(); G.mode('pause');
    G.ui.sheet(r.ghost ? 'They never saw you' : 'You robbed the Gator', (b) => { G.ui.row(b, 'Out the door', `${r.held} load${r.held === 1 ? '' : 's'} of ${r.what.toLowerCase()}`, money(r.take), null, 'done'); if (r.bonus) G.ui.row(b, 'Clean job', 'Unmarked, nobody looking', `+${money(r.bonus)}`, null, 'done'); if (r.lost > 1) G.ui.row(b, 'Lost on the road', 'Every crash cost you some', `−${money(r.lost)}`, null, 'no'); G.ui.row(b, 'The crew', r.dead ? `${r.dead} dead. Their share goes to the families` : `${r.pc}%`, `−${money(r.crew)}`, null, 'no'); G.ui.row(b, 'Yours', 'Already clean, already in the bank', money(r.you), null, 'hot'); }, () => { G.mode('play'); G.life.after(1, () => G.loot(rollItem(G.save.lvl + 2, 4))); G.life.after(4, () => G.ui.call('dice', 'Dice', speak(this.G, SAY.done))); });
  }
}
