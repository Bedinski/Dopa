// Blackouts. Last Call switches the lights off. Hours later you wake up somewhere you did not choose, with three things to look at and
// one question: what did you do? The fewer clues you need, the more it is worth. Whatever it was, it really happened: the bodies count,
// the money is gone or yours, and the ring does not come off.
import * as City from './city.js';
import { STOCK } from './motors.js';
import { HOMES } from './homes.js';
import { LOOKS, randomLook } from './people.js';
import { hoodOf } from './trade.js';
import { clamp, dist, money, rnd, TILT } from './util.js';

/** the clues: what it says on the button, then what you think when you look */
export const BLACK = {
  spree: { bodies: ["They're all dead. Regular people, dressed for dinner.", "Nobody here is sleeping. What the hell did I do?"], hands: ['My knuckles hurt. Everybody else looks worse.', "Dried blood up to my elbows, and none of it's mine."], news: ['The news has a sketch of me. They got the nose right.', "Fourteen missed calls, and every message is 'what the fuck'."] },
  hero: { bodies: ['Gang tattoos. Every single one of these assholes.', 'I know these guys. They shook down this whole street. Not anymore.'], card: ['A thank-you card signed by the whole block. It came with a casserole.', 'Some kid drew me in a cape. With abs.'], fan: ["This one says it's safe to walk the dog again. Because of me.", "'You got rid of them,' they say. Rid of who?"] },
  wed: { finger: ["There's a ring on my finger, and I didn't steal this one.", "A ring. It's engraved. It says 'forever'. Oh no. Oh no no no."], fan: ["'Morning, my love.' Who the fuck are you?", 'They say I cried during the vows. Bullshit. Probably.'], bill: ['A receipt: one suit, two rings, nine tequilas.', "Rice. Why's there rice in my underwear?"] },
  bet: { shoes: ['Casino chips. In my shoes. Who was I hiding them from?', 'A napkin with my system on it. The system is the word RED, underlined.'], wrist: ["A paper wristband that says 'High roller'. And somebody's phone number.", "A casino wristband. Somebody wrote 'no more free drinks' on it."], cash: ["That's not what I had on me yesterday. Let me count it again.", 'Every bill in my pocket smells like casino carpet.'] },
  party: { bag: ["Empty baggies in every pocket. I don't see any money for them.", "There's powder on my phone, my shirt and one eyebrow."], floor: ['Glitter, vomit and one roller skate. Somebody had a great time.', "I'm wearing two different shoes, and neither one's mine."], toad: ["There's a giant toad talking to me. So it hasn't worn off yet.", "The toad says we danced for three hours. I'm not proud of it."] },
  cop: { car: ["That's a police car, and the seat's set to my height.", 'I left the siren on all night. The whole street hates me.'], wrist: ['Handcuffs, on one hand only. So I got away.', "I'm wearing somebody's watch. 'To Officer Dougherty, for 20 years.'"], cop: ['A cop, passed out, hugging my shoe.', "He's breathing. He's snoring. And he's missing his car keys."] },
  car: { car: ["Nice car. My other sock's hanging from the mirror.", "The hood's still hot. Somebody drove the shit out of this."], keys: ["Car keys, and a trophy with another guy's name scratched off.", "Keys. The tag says 'you won it fair, you lunatic'."], road: ['Two sets of tire marks, a mile long. Mine are the ones in front.', 'That mailbox used to stand up. So did the next four.'] },
  turf: { bodies: ['I know this crew. They ran this corner. They sure as hell don\'t now.', 'Dealers. All of them. They never even got to their guns.'], wall: ['Somebody sprayed my name on the wall. They spelled it wrong.', "There's a fresh crown sprayed on the pavement. Paint's on my shoes."], fan: ['Some guy wants to know what he owes me every week.', "'Morning, boss.' Boss of what?"] },
  house: { keys: ["House keys, and they don't fit any door I know.", "A key ring with a little plastic house. It says 'congrats'."], paper: ['A contract. I signed it with a smiley face.', 'Forty pages, and I initialed every one with a dick.'], door: ["That door has my name on it, in marker. It's my handwriting.", "I slept on a welcome mat. I think it's my welcome mat."] },
  gift: { cash: ["Where's my money? Where the fuck is my money?", "All I have left in my pocket is a button and a thank-you note."], fan: ['They keep thanking me. It feels awful.', "'You paid my rent,' they say. The hell I did."], bill: ["A receipt from an orphanage, signed 'Big Softie'.", "A photo of me hugging forty strangers. I'm smiling. It's creepy."] },
};
const ASK = { bodies: 'The bodies', hands: 'Your hands', news: 'Your phone', card: 'The card', fan: 'The stranger', finger: 'Your finger', bill: 'The receipt', shoes: 'Your shoes', wrist: 'Your wrist', cash: 'Your pocket', bag: 'Your stash', floor: 'The ground', toad: 'The toad', car: 'The car', cop: 'The cop', keys: 'The keys', road: 'The road', wall: 'The wall', paper: 'The paperwork', door: 'The door' };
/** what you did, as an answer. And the news the next morning */
export const NIGHTS = {
  spree: { t: 'I went on a killing spree', news: 'Bodies found on quiet street. Police ask who had a bad night', at: ['old', 'mid', 'centre'] },
  hero: { t: 'I cleaned up a gang', news: 'Drunk stranger ends gang problem, asks for directions', at: ['old', 'docks', 'mid'], good: true },
  wed: { t: 'I got married', news: 'Couple who met at 2 a.m. married by 2:40', at: ['beach', 'park'], good: true },
  bet: { t: 'I gambled all night', news: 'Casino asks guest to please stop kissing the roulette wheel', at: ['centre', 'beach'], good: true },
  party: { t: 'I took all my own drugs', news: 'Police seek owner of single roller skate', at: ['park', 'beach'] },
  cop: { t: 'I stole a police car', news: 'Police deny losing car, ask public to look for car', at: ['centre', 'mid', 'park'] },
  car: { t: 'I won a street race', news: 'Unknown driver wins illegal race, crosses the line backward', at: ['docks', 'beach', 'mid'], good: true, need: (G) => !G.motors.full && prizes(G).length > 0 },
  turf: { t: 'I took over a corner', news: 'Drug corner under new management. Old management found dead', need: (G) => G.turf.open && G.turf.left().length > 2 && !G.turf.raid && !G.turf.fight, good: true },
  house: { t: 'I bought a house', news: 'Realtor sells house at 4 a.m. to man who sang his offer', need: (G) => G.estate.open && !!bargain(G), good: true },
  gift: { t: 'I gave my money away', news: 'Mystery donor hugs entire orphanage, weeps', at: ['park', 'old'], need: (G) => G.sim.dirty >= 200, good: true },
};
const IDS = Object.keys(NIGHTS), WAIT = { god: true, mag: 0, wx: 0, wz: 0, stick: true, stickMode: true, auto: true };
const prizes = (G) => ['hatch', 'sedan', 'taxi', 'suv'].filter((k) => STOCK[k] && !G.shop.cars.some((c) => c.m === STOCK[k].m));
const bargain = (G) => Object.keys(HOMES).filter((id) => { const h = HOMES[id], H = G.estate.of(id); return !H.own && !(h.need && !h.need(G)) && G.estate.price(id) * 0.6 < G.funds * 0.35; }).sort((a, b) => G.estate.price(a) - G.estate.price(b))[0];
const SEPIA = [0x2a1408, 0xb07a3c, 0xffeebb];

export class Blackout {
  constructor(G) { this.G = G; this.on = false; this.lie = 0; }
  get S() { const S = (this.G.save.black ||= {}); S.L ||= []; S.n ||= 0; S.right ||= 0; return S; }
  /** why you cannot pass out right now. Null: go ahead */
  get why() { const G = this.G; return G.jobs.cur ? 'Not in the middle of a job' : G.hostage.on || G.hostage.siege ? 'Not with somebody in your arms' : G.heist.on ? 'Not in the middle of a robbery' : G.turf.fight ? 'Not in the middle of a war' : null; }
  /** the next night. Everything comes round before anything comes twice */
  next() { const S = this.S, ok = (id) => !NIGHTS[id].need || NIGHTS[id].need(this.G); if (!S.L.some(ok)) S.L = IDS.filter((id) => id !== S.last).sort(() => rnd() - 0.5); const id = S.L.find(ok) || 'spree'; S.L = S.L.filter((q) => q !== id); S.last = id; return id; }

  /** lights out */
  async begin(id) {
    const G = this.G, s = G.sim, P = s.player; if (this.on || G.busy || P.dead || G.m !== 'play' || this.why) return false; this.on = true; G.busy = true; this.skip = false; G.mode('cut'); G.audio.lose(); G.buzz([200]);
    try {
      await G.ui.fade(true); G.ui.unbig(); this.id = id && NIGHTS[id] ? id : this.next(); this.night(this.id); await new Promise((r) => setTimeout(r, G.fast ? 30 : 900)); G.busy = false; await this.wake(this.id);
    } catch (e) { console.error(e); } finally { this.over(); }
    return true;
  }
  /** back on your feet, whatever happened */
  over() { const G = this.G; this.on = false; G.busy = false; if (G.film === this) G.film = null; this.flash(0); G.ui.cine(false); G.ui.choose = null; G.zoom = null; G.ui.fade(false); if (G.m === 'cine' || G.m === 'cut') G.mode('play'); G.store(); }

  /* ---------- what happened ---------- */
  /** a dry bit of pavement to wake up on, in one of these parts of town */
  bed(at) {
    const s = this.G.sim, P = s.player, ok = (x, z) => City.inBounds(x, z, 6) && City.groundY(x, z) > 0.05 && !s.hitStatic(x, z, 2) && !City.trees.oak?.some?.((o) => dist(o.x, o.z, x + 2, z + 2) < 5) && !blind(x, z), blind = (x, z) => { for (let q = 1.2; q < 34; q += 1.6) if (s.hitStatic(x + q * 0.7071, z + q * 0.7071, 0.8, 0.6 + q * Math.tan(TILT))) return true; return false; };
    for (let n = 0; n < 400; n++) { const x = rnd.range(-280, 280), z = rnd.range(-225, 225), d = dist(x, z, P.x, P.z); if ((n < 330 && (!at.includes(hoodOf(x, z)) || d < 50)) || !ok(x, z)) continue; return { x, z }; } return { x: City.spots.loft[0] + 2, z: City.spots.loft[1] + 4 };
  }
  /** the closest place to here with room to lie down */
  near(x, z) { const s = this.G.sim, ok = (a, b) => City.groundY(a, b) > -0.1 && [0, 0.6, 1.2, 1.8].every((k) => !s.hitStatic(a - Math.sin(2.2) * k, b - Math.cos(2.2) * k, 0.5)); for (let r = 0; r < 9; r += 0.6) for (let a = 0; a < 6.28; a += 0.5) { const q = x + Math.sin(a) * r, w = z + Math.cos(a) * r; if (ok(q, w)) return { x: q, z: w }; } return { x, z }; }
  person(x, z, o) { const s = this.G.sim; s.freeActor(); return s.addPed({ x, z, y: City.groundY(x, z), h: rnd.range(0, 6.28), look: randomLook(), role: 'ped', ...o }); }
  /** somebody you met last night, in the condition you left them in */
  dead(B, n, o) { const s = this.G.sim, L = []; for (let k = 0; k < 60 && L.length < n; k++) { const a = L.length / n * 6.28 + rnd.range(-0.4, 0.4) + k * 0.2, r = rnd.range(2.6, 4.4) + k * 0.05, x = B.x + Math.sin(a) * r, z = B.z + Math.cos(a) * r; if (s.hitStatic(x, z, 0.5) || L.some((p) => dist(p.x, p.z, x, z) < 1.3)) continue; const p = this.person(x, z, typeof o === 'function' ? o(k) : o); if (!p) break; p.last = { t: s.t, kind: rnd.pick(['gun', 'gun', 'fists']), dx: Math.sin(a), dz: Math.cos(a) }; s.killPed(p, s.player); L.push(p); } return L; }
  /** apply one night: move you, change the world, and collect the clues */
  night(id) {
    const G = this.G, s = G.sim, P = s.player, S = this.S, N = NIGHTS[id], lvl = G.save.lvl, C = this.C = []; let home = null, corner = null; this.gain = ''; this.pop = null; if (id === 'turf') corner = rnd.pick(G.turf.left().slice(0, 3)); if (id === 'house') home = bargain(G);
    const h = home && HOMES[home], B = corner ? this.near(corner.x, corner.z) : h ? this.near(h.x + h.out[0] * 1.6, h.z + h.out[1] * 1.6) : this.bed(N.at), clue = (k, o, zoom = 0.5) => C.push({ k, x: o.x, z: o.z, zoom }), me = { x: B.x, z: B.z }; G.reset(B); this.lie = 1; P.h = 2.2; G.gfx.hour = rnd.range(6.4, 8.8);
    if (id === 'spree') { const L = this.dead(B, 5 + Math.min(2, Math.floor(lvl / 8)), {}); P.actor.bld.value = 0.55; G.infamy.runin(); clue('bodies', L[0] || me, 0.62); clue('hands', me, 0.34); clue('news', me, 0.42); this.gain = `${L.length} people are dead, and the whole city's talking about it.`; }
    if (id === 'hero') { const L = this.dead(B, 4 + Math.min(2, Math.floor(lvl / 8)), () => ({ role: 'gang', outfit: rnd.pick(['hoodie', 'beanie', 'jacket']), look: { ...LOOKS.gang, skin: randomLook().skin }, w: 'fists', grp: 'black' })), f = this.fan(B); G.infamy.deed(12); P.actor.bld.value = 0.6; clue('bodies', L[0] || me, 0.62); clue('card', me, 0.36); clue('fan', f || me, 0.42); this.gain = `${L.length} thugs dead, and one very happy street.`; }
    if (id === 'wed') { const cost = Math.round(Math.min(2500, s.dirty * 0.2)), W = G.threads.W, f = this.fan(B, { outfit: rnd.pick(['dress', 'suit']), look: { ...randomLook(), top: 0xf8f4ec, top2: 0xf8f4ec, pants: 0xf8f4ec, pants2: 0xf8f4ec } }); s.dirty -= cost; W.own.suit = 1; W.fit = 'suit'; G.threads.wear(); S.wed = (S.wed || 0) + 1; this.wedT = 45; clue('finger', me, 0.32); clue('bill', me, 0.4); clue('fan', f || me, 0.42); this.gain = `I got to keep the suit.${cost ? ` The rings cost me ${money(cost)}.` : ''}`; }
    if (id === 'bet') { const win = rnd() < 0.55, n = Math.round(win ? clamp(s.dirty * 0.5, 250 + lvl * 40, 5000) : Math.min(3000, s.dirty * 0.25)); if (win) G.earn(n, null, true); else s.dirty -= n; clue('wrist', me, 0.36); clue('cash', me, 0.42); clue('shoes', me, 0.32); this.gain = win ? `And I won ${money(n)}.` : n ? `And I lost ${money(n)}.` : 'And I was broke when I got there, so I lost nothing.'; }
    if (id === 'party') { const bag = G.trade.bag; let n = 0; for (let i = 0; i < 6; i++) { const L = Object.keys(bag).filter((k) => bag[k] > 0); if (!L.length || n >= G.trade.held * 0.7) break; const k = rnd.pick(L); bag[k]--; if (!bag[k]) delete bag[k]; n++; } const D = G.drugs, T = 26; D.on.toad = { t: T, T, ebb: false, id: 'toad' }; D.trip.start(1, T, true); D.mix(); const g = D.trip.guide; if (g) { g.x = B.x + 2.2; g.z = B.z - 0.4; } clue('floor', me, 0.42); clue('bag', me, 0.36); clue('toad', g || me, 0.45); this.gain = n ? `${n} bag${n === 1 ? '' : 's'} from my own stash, and it hasn't worn off.` : "I didn't pay for any of it, and it hasn't worn off."; }
    if (id === 'cop') { const c = this.park('police', B), p = this.person(B.x + 1.9, B.z - 1.2, { role: 'cop', outfit: 'cop', look: { ...LOOKS.cop, skin: randomLook().skin }, w: 'fists', kind: 'beat' }); if (p) { p.high = { k: 'last', id: 'last', t: 45, n: rnd() }; p.out = true; } P.armor = 100; G.infamy.runin(); clue('wrist', me, 0.34); clue('car', c || me, 0.62); clue('cop', p || me, 0.42); this.gain = "The car's still here, and I kept the vest."; }
    if (id === 'car') { const k = prizes(G)[0], e = G.motors.entry(k); e.id = 1 + G.shop.cars.reduce((m, q) => Math.max(m, q.id), 0); G.shop.cars.push(e); G.save.ride = e.id; const c = this.park(null, B, e); clue('road', { x: B.x + 4, z: B.z + 4 }, 0.6); clue('keys', me, 0.34); clue('car', c || me, 0.6); this.gain = `The ${STOCK[k].n} is mine now, papers and all.`; }
    if (id === 'turf') { G.turf.own[corner.id] = 1; const L = this.dead(B, 4, () => ({ role: 'gang', ...G.turf.look(corner), w: 'fists', grp: 'black' })), f = this.fan(B, { outfit: 'hoodie' }); G.respect(12); P.actor.bld.value = 0.6; clue('wall', me, 0.5); clue('bodies', L[0] || me, 0.62); clue('fan', f || me, 0.42); this.gain = `${corner.name} pays me every minute now.`; }
    if (id === 'house') { G.estate.off(home, 0.6); const p = G.estate.price(home); if (!G.estate.buy(home)) throw new Error('no house'); G.ui.unbig(); clue('keys', me, 0.34); clue('paper', me, 0.42); clue('door', { x: h.x, z: h.z }, 0.55); this.gain = `${h.n}, for ${money(p)}. Drunk me haggles like a bastard.`; }
    if (id === 'gift') { const n = Math.round(clamp(s.dirty * 0.25, 100, 3000)), f = this.fan(B); s.dirty -= n; G.infamy.deed(16); G.respect(12); clue('bill', me, 0.4); clue('cash', me, 0.34); clue('fan', f || me, 0.42); this.gain = `${money(n)}, all of it to strangers. They love me now.`; }
    // let the dust settle behind the black screen, then the night is over and nobody is looking for you any more
    s.camFocus = { x: B.x, z: B.z }; for (let i = 0; i < 36; i++) s.step(1 / 24, { ...WAIT, aimAng: P.h }); s.setHeat(0); s.busting = 0; s.dismiss(); s.stars = 0; P.x = B.x; P.z = B.z; P.y = City.groundY(P.x, P.z); P.vx = P.vz = 0; P.hp = P.maxHp; P.dead = P.fly = false; P.actor.see.value = 0; G.hunch.post(N.news, null); S.n++; G.save.stats.black = (G.save.stats.black || 0) + 1; G.snap(); G.store();
  }
  fan(B, o = {}) { const s = this.G.sim; for (const [x, z] of [[1.7, -1.5], [-1.6, 1.6], [2.1, 1], [-1, -2]]) if (!s.hitStatic(B.x + x, B.z + z, 0.4)) { const p = this.person(B.x + x, B.z + z, { h: Math.atan2(-x, -z), ...o }); if (p) { p.pin = true; p.state = 'idle'; p.t = 40; p.mouthy = false; p.waved = true; p.talked = 1e9; } return (this.pal = p); } return null; }
  /** a car at the kerb next to you. e: one from your garage */
  park(id, B, e) { const G = this.G, s = G.sim; for (let r = 4.5; r < 13; r += 1.5) for (let a = 0; a < 6.28; a += 0.5) { const x = B.x + Math.sin(a) * r, z = B.z + Math.cos(a) * r; if (s.hitStatic(x, z, 2.6) || City.groundY(x, z) < -0.1) continue; for (const c of s.cars.slice()) if (dist(c.x, c.z, x, z) < 6 && c !== s.player.car) s.removeCar(c); const c = e ? G.unpark(e, x, z, a + 1.6) : s.addCar(id, x, z, a + 1.6, { role: 'left' }); if (c) { c.leftT = s.t; c.vx = c.vz = 0; } return c; } return null; }

  /* ---------- the morning ---------- */
  look(o, zoom) { const G = this.G, P = G.sim.player, me = dist(o.x, o.z, P.x, P.z) < 0.1, wide = innerWidth > innerHeight; this.G.zoom = { x: o.x - (me ? Math.sin(P.h) * 0.85 : 0), z: o.z - (me ? Math.cos(P.h) * 0.85 : 0), k: zoom * (wide ? 1.5 : 1.1), up: wide ? 0.08 : 0.15 }; }
  /** a memory: the city goes the colour of an old photograph */
  flash(k) { const u = this.G.gfx.mFinal.uniforms; if (this.G.drugs.trip.on) return; if (k) { ['uW0', 'uW1', 'uW2'].forEach((q, i) => u[q].value.setHex(SEPIA[i])); u.uWf.value.set(0.5, 0.5, 3); u.uWk.value.set(0.9, 0, 0, 0); } else if (this.lit) u.uWk.value.set(0, 0, 0, 0); this.lit = !!k; }
  hurry() { this.skip = true; const ui = this.G.ui; if (ui.choose) { const f = ui.choose; f(ui.opts.length - 1); if (ui.choose) setTimeout(() => ui.choose?.(ui.opts.length - 1), 240); } else ui.say1?.(true); }
  async say(name, t, c = '#d9b872') { if (!this.skip) await this.G.ui.line(name, t, c, null); }
  async wake(id) {
    const G = this.G, ui = G.ui, P = G.sim.player, N = NIGHTS[id], S = this.S; G.film = this; G.mode('cine'); ui.cine(true); this.look(P, 0.46); G.snap(); ui.fade(false); await this.say('You', rnd.pick(WAKE)); let left = this.C.slice(), seen = 0, guess = null;
    // look at something, or say what you think it was
    while (!this.skip && guess === null) {
      const k = 4 - seen, opts = left.map((q) => ({ t: ASK[q.k] })); if (seen) opts.push({ t: 'I know what I did', tag: `Reward ×${k}`, quiet: left.length > 0 }); if (!left.length) { guess = await this.guess(id); break; } const i = await ui.pick(opts); if (this.skip) break; G.audio.click(); if (i === left.length) { guess = await this.guess(id); break; }
      const q = left.splice(i, 1)[0]; seen++; this.look(q, q.zoom); this.flash(1); G.audio.whoosh(); await this.say('You', rnd.pick(BLACK[id][q.k])); this.flash(0); this.look(P, 0.46);
    }
    // one every five minutes pays in full, one after the other hardly anything
    const T = G.save.stats.time, rest = S.at === undefined ? 1 : clamp((T - S.at) / 300, 0.2, 1), right = guess === id, pay = right ? Math.round((90 + G.save.lvl * 18) * Math.max(1, 4 - seen) * rest / 10) * 10 : 0; S.at = T; if (right) { S.right++; G.audio.win(); G.buzz([30, 40, 60]); } else if (guess) G.audio.fart(); this.look(P, 0.6);
    if (!this.skip) await this.say(right ? 'It all comes back' : guess ? 'Not even close' : 'Last night', `${N.t}. ${this.gain}`, right ? '#8fd077' : '#ff8a5a'); ui.cine(false); G.zoom = null; await this.rise(); if (pay) { G.earn(pay, null, true); G.xp(12 * (4 - seen)); } ui.pop(right ? 'You remember' : this.told(N.t), pay || null, right ? 'hot' : ''); this.after(id);
  }
  told(t) { return t.replace(/^I /, 'You ').replace(/\bmy own\b/, 'your own').replace(/\bmy\b/, 'your'); }
  /** three answers, one of them true */
  async guess(id) { const L = [id, ...IDS.filter((q) => q !== id).sort(() => rnd() - 0.5).slice(0, 2)].sort(() => rnd() - 0.5), i = await this.G.ui.pick(L.map((q) => ({ t: NIGHTS[q].t }))); return this.skip ? null : L[i]; }
  async rise() { const G = this.G; this.up = true; if (!G.fast) await new Promise((r) => setTimeout(r, 1500)); this.up = false; this.lie = 0; this.pose(0); }
  after(id) { const G = this.G, p = this.pal; if (p && !p.dead) { p.pin = false; p.talked = 0; } this.pal = null; if (id === 'party') G.drugs.trip.scan = 0; G.tip('black', 'Whatever you did that night is real. Look around before you leave.', 6); }
  /** flat on your back while the scene runs, and up again at the end */
  pose(dt) { if (!this.on && !this.lie) return; this.G.halo.visible = false; const P = this.G.sim.player, a = P.actor; void dt; if (this.lie && a.cur !== 'upback') a.play('upback', { fade: 0, speed: 0, force: true }); if (this.up) a.move.speed = 2.6; a.root.rotation.x = 0; a.root.position.set(P.x, P.y, P.z); a.root.rotation.y = P.h; }
  /** later that day */
  update(dt) { if (this.wedT && (this.wedT -= dt) <= 0) { this.wedT = 0; const G = this.G; if (G.sim.stars || G.jobs.cur) { this.wedT = 20; return; } G.ring('Your spouse', rnd.pick(SPOUSE)); } }
  /** your bags say how the last ones ended */
  get tally() { const S = this.S; return S.n ? `${S.n} blackout${S.n > 1 ? 's' : ''}, ${S.right} remembered` : ''; }
}
export const WAKE = ['Ow. Where the fuck am I?', "Why's it morning? Why's it so loud?", 'My mouth tastes like a shoe. What did I do?', 'Head: still on. Pants: still on. Memory: gone.', "I remember somebody saying 'bet you won't'."];
export const SPOUSE = ['My mother wants to know what you do for work.', "I saved you as 'Tequila Guy'. Got a real name?", 'I saw the news. I want a divorce. And half.', 'You promised me a boat. In front of a priest.'];
