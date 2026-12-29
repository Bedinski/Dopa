// Everything that drops with a colour: ten slots, a few kinds of thing in each, properties that stack, and twenty legends with a
// trick of their own. Pure data and maths. What the tricks do in the world is in perks.js.
import { rnd } from './util.js';

export const RARITY = [
  { name: 'Street', c: '#c9c2b4', k: 1 }, { name: 'Solid', c: '#7fd069', k: 1.12 }, { name: 'Rare', c: '#58b4ff', k: 1.28 }, { name: 'Epic', c: '#c983ff', k: 1.5 }, { name: 'Legendary', c: '#ffa93a', k: 1.8 },
];
export const pct = (v) => Math.round(v * 100) + '%';
/** what you can wear: four guns and six pieces of gear, one slot each. lvl: from when they drop */
export const SLOTS = {
  pistol: { name: 'Pistol', gun: 1, lvl: 1 }, smg: { name: 'SMG', gun: 1, lvl: 2 }, shotgun: { name: 'Shotgun', gun: 1, lvl: 3 }, launcher: { name: 'Launcher', gun: 1, lvl: 6 },
  vest: { name: 'Vest', lvl: 1, k: 'hp', v: (p) => (p - 10) * 1.2 + 6 }, shoes: { name: 'Shoes', lvl: 1, k: 'speed', v: (p) => (p - 10) * 0.0028 + 0.02 }, chain: { name: 'Chain', lvl: 1, k: 'cash', v: (p) => (p - 10) * 0.005 + 0.03 },
  gloves: { name: 'Gloves', lvl: 2, k: 'fist', v: (p) => (p - 10) * 0.014 + 0.12 }, shades: { name: 'Shades', lvl: 3, k: 'crit', v: (p) => (p - 10) * 0.0022 + 0.02 }, watch: { name: 'Watch', lvl: 4, k: 'xp', v: (p) => (p - 10) * 0.006 + 0.05 },
};
/** the kinds in each slot: a name and what makes it feel different */
export const BASES = {
  pistol: [['Nine', {}], ['Hand Cannon', { dmg: 0.32, rate: -0.18 }], ['Burner', { rate: 0.24, dmg: -0.06 }], ['Target Pistol', { crit: 0.1 }]],
  smg: [['Chopper', {}], ['Spray Can', { rate: 0.22, dmg: -0.06 }], ['Meat Grinder', { limb: 0.04 }], ['Burp Gun', { dmg: 0.2, rate: -0.08 }]],
  shotgun: [['Pump', {}], ['Sawn-Off', { dmg: 0.24, rate: -0.08 }], ['Riot Gun', { rate: 0.24 }], ['Goose Gun', { crit: 0.1 }]],
  launcher: [['Tube', {}], ['Stubby', { rate: 0.3, dmg: -0.08 }], ['Big Pipe', { dmg: 0.3, rate: -0.12 }]],
  vest: [['Vest', {}], ['Biker Leather', { speed: 0.02 }], ['Kevlar', { armor: 0.04 }], ['Tracksuit', { evade: 0.05 }]],
  shoes: [['Sneakers', {}], ['Steel Toes', { fist: 0.15 }], ['Loafers', { cash: 0.04 }], ['Runners', { roll: 0.15 }]],
  chain: [['Chain', {}], ['Rope Chain', { luck: 0.06 }], ['Medallion', { heal: 1 }], ['Name Plate', { xp: 0.06 }]],
  gloves: [['Gloves', {}], ['Hand Wraps', { rate: 0.04 }], ['Driving Gloves', { nitro: 0.15 }], ['Brass Knuckles', { fist: 0.2 }]],
  shades: [['Shades', {}], ['Aviators', { eye: 0.4 }], ['Night Glasses', { evade: 0.05 }], ['Gold Rims', { cash: 0.04 }]],
  watch: [['Watch', {}], ['Diver', { hp: 8 }], ['Gold Watch', { cash: 0.05 }], ['Burner Watch', { evade: 0.05 }]],
};
/** properties. on: gun, gear or both. v: smallest and largest roll. p and s: the word it adds in front of or behind the name */
export const AFFIX = {
  dmg: { on: 'gun', v: [0.06, 0.16], p: 'Heavy', s: 'of Regret', t: (v) => `+${pct(v)} damage` }, rate: { on: 'gun', v: [0.06, 0.16], p: 'Twitchy', s: 'of Haste', t: (v) => `Fires ${pct(v)} faster` }, crit: { on: 'both', v: [0.04, 0.1], p: 'Cruel', s: 'of Soft Spots', t: (v) => `+${pct(v)} crits` },
  heal: { on: 'both', v: [1.5, 4.5], p: 'Thirsty', s: 'of Blood', t: (v) => `+${Math.round(v)} health a kill` }, pop: { on: 'gun', v: [0.05, 0.13], p: 'Loud', s: 'of Bad News', t: (v) => `${pct(v)} of shots blow up` }, burn: { on: 'gun', v: [0.08, 0.2], p: 'Burning', s: 'of Hellfire', t: (v) => `${pct(v)} of hits set them on fire` },
  zap: { on: 'gun', v: [0.08, 0.2], p: 'Wired', s: 'of Static', t: (v) => `${pct(v)} of hits jump to somebody else` }, limb: { on: 'gun', v: [0.05, 0.14], p: "Butcher's", s: 'of Spare Parts', t: (v) => `${pct(v)} of hits take a limb off` }, thrift: { on: 'gun', v: [0.08, 0.22], p: 'Thrifty', s: 'of Plenty', t: (v) => `${pct(v)} of shots are free` },
  giant: { on: 'gun', v: [0.12, 0.35], p: 'Spiteful', s: 'of the Little Guy', t: (v) => `+${pct(v)} against bosses and named enemies` }, tip: { on: 'gun', v: [4, 14], p: 'Greedy', s: 'of Tips', t: (v) => `$${Math.round(v)} for every kill` },
  hp: { on: 'gear', v: [6, 18], p: 'Thick', s: 'of Survival', t: (v) => `+${Math.round(v)} health` }, speed: { on: 'gear', v: [0.015, 0.04], p: 'Quick', s: 'of Leaving', t: (v) => `Run ${pct(v)} faster` }, cash: { on: 'gear', v: [0.03, 0.08], p: 'Rich', s: 'of Greed', t: (v) => `+${pct(v)} cash` },
  luck: { on: 'gear', v: [0.06, 0.18], p: 'Lucky', s: 'of Fortune', t: (v) => `${pct(v)} better loot` }, evade: { on: 'gear', v: [0.05, 0.13], p: 'Quiet', s: 'of Alibis', t: (v) => `Lose cops ${pct(v)} faster` }, magnet: { on: 'gear', v: [0.8, 2], p: 'Grabby', s: 'of Long Arms', t: (v) => `Loot from ${v.toFixed(1)} m further` },
  armor: { on: 'gear', v: [0.03, 0.08], p: 'Plated', s: 'of the Wall', t: (v) => `Take ${pct(v)} less damage` }, fist: { on: 'gear', v: [0.1, 0.3], p: 'Brutal', s: 'of Fists', t: (v) => `+${pct(v)} punch damage` }, roll: { on: 'gear', v: [0.1, 0.3], p: 'Slippery', s: 'of Dodging', t: (v) => `+${pct(v)} damage after a roll` },
  nitro: { on: 'gear', v: [0.1, 0.25], p: 'Fast', s: 'of the Road', t: (v) => `Boost lasts ${pct(v)} longer` }, ram: { on: 'gear', v: [0.1, 0.25], p: 'Blunt', s: 'of Traffic', t: (v) => `Ram ${pct(v)} harder` }, boom: { on: 'gear', v: [0.06, 0.16], p: 'Volatile', s: 'of Fireworks', t: (v) => `+${pct(v)} explosions` },
  ammo: { on: 'gear', v: [0.1, 0.25], p: 'Loaded', s: 'of Deep Pockets', t: (v) => `+${pct(v)} ammo` }, eye: { on: 'gear', v: [0.3, 0.9], p: 'Cold', s: 'of Focus', t: (v) => `Focus lasts ${v.toFixed(1)} s longer` }, xp: { on: 'gear', v: [0.04, 0.12], p: 'Sharp', s: 'of Lessons', t: (v) => `+${pct(v)} XP` },
  regen: { on: 'gear', v: [0.3, 0.9], p: 'Healthy', s: 'of Clean Living', t: (v) => `Heal ${v.toFixed(1)} a second, always` }, thorns: { on: 'gear', v: [0.12, 0.3], p: 'Spiked', s: 'of Payback', t: (v) => `${pct(v)} of what hits you goes back` },
};
/** the orange ones. One of a kind, each with a rule of its own */
export const LEGENDS = {
  rites: ['pistol', 1, 'Last Rites', 'A kill makes your next shot hit four times as hard'], hush: ['pistol', 2, 'Hush Money', 'Kills pay double, and hardly anybody hears it'],
  chatter: ['smg', 0, 'Chatterbox', 'Goes faster the longer you hold it. No reloads'], static: ['smg', 1, 'Static', 'Every hit jumps to two more people'],
  divorce: ['shotgun', 1, 'The Divorce', 'Up close, something always comes off'], breath: ['shotgun', 0, 'Bad Breath', 'Sets everybody it hits on fire'],
  cluster: ['launcher', 2, 'Closing Argument', 'Every rocket leaves three more bombs'], airmail: ['launcher', 0, 'Airmail', 'Rockets find their own way'],
  lazarus: ['vest', 2, 'Sunday Best', 'Get up from a killing hit, once every 90 seconds'], sender: ['vest', 1, 'Return to Sender', 'Half of what hits you goes back'],
  statute: ['shoes', 2, 'Statute of Limitations', 'Out of sight, the cops forget you twice as fast'], soles: ['shoes', 3, 'Hot Soles', 'Every dodge leaves the street on fire'],
  tenth: ['chain', 1, "Dead Man's Cuban", 'Every tenth kill drops something blue or better'], blood: ['chain', 0, 'Blood Diamond', 'Picking up cash heals you'],
  sandwich: ['gloves', 3, 'Knuckle Sandwich', 'Your third punch takes something off'], mitts: ['gloves', 0, 'Sticky Mitts', 'Robberies pay double'],
  stare: ['shades', 1, 'Thousand Yard Stare', 'Kills in Focus fill the bar again'], first: ['shades', 3, 'First Impression', 'Your first hit on anybody counts triple'],
  stolen: ['watch', 2, 'Stolen Time', 'Badly hurt, everybody else slows down for three seconds'], overtime: ['watch', 0, 'Overtime', 'Rampage lasts twice as long'],
};
// what older saves carry
const TRAITS = {
  hollow: ['Hollow points', { crit: 0.12 }], hair: ['Hair trigger', { rate: 0.18 }], leech: ['Bloodthirsty', { heal: 4 }], boom: ['Explosive rounds', { pop: 0.12 }], luck: ['Lucky', { luck: 0.2 }], ghost: ['Low profile', { evade: 0.15 }], reach: ['Grabby', { magnet: 1.5 }], tough: ['Reinforced', { armor: 0.08 }],
};
export const gunBonus = (i) => (i ? (i.p - 10) * 0.012 + 0.02 : 0);
/** everything one thing adds up to, as { property: number } */
export function mods(i) {
  const o = {}, add = (q) => { for (const k in q) o[k] = (o[k] || 0) + q[k]; }, S = SLOTS[i.s]; if (S.gun) add({ dmg: gunBonus(i) }); else add({ [S.k]: S.v(i.p) }); if (i.b) add(BASES[i.s][i.b]?.[1] || {}); for (const [k, v] of i.a || []) add({ [k]: v }); if (i.t && TRAITS[i.t]) add(TRAITS[i.t][1]); return o;
}
export const legend = (i) => (i?.u ? LEGENDS[i.u] : null);
export const statOf = (i) => { const S = SLOTS[i.s], k = S.gun ? 'dmg' : S.k; return AFFIX[k].t(S.gun ? gunBonus(i) : S.v(i.p)); };
const signed = (k, v) => (v < 0 ? { dmg: `${pct(-v)} less damage`, rate: `Fires ${pct(-v)} slower` }[k] || AFFIX[k].t(v) : AFFIX[k].t(v));
/** one line for each thing it does, the main one first, added up */
export const lines = (i) => Object.entries(mods(i)).filter(([, v]) => Math.abs(v) > 0.004).map(([k, v]) => signed(k, v));
export const worth = (i) => Math.round((i.r + 1) ** 2 * 22 + i.p * 3 + (i.u ? 400 : 0));
/** parts you get for taking it to bits */
export const scrap = (i) => [1, 2, 5, 12, 30][i.r] + Math.floor(i.p / 20);

/* ---------- chances ---------- */
/** who drops how often, and what colour it is then: grey, green, blue, purple, orange */
export const ODDS = {
  street: { n: 'People on the street', c: 0.03, w: [54, 26, 13, 5, 2] }, gang: { n: 'Gang members', c: 0.3, w: [54, 26, 13, 5, 2] }, cop: { n: 'Cops', c: 0.16, w: [40, 30, 20, 8, 2] }, wreck: { n: 'Wrecked cop cars', c: 0.25, w: [40, 30, 20, 8, 2] }, job: { n: 'Jobs and side bets', c: 1, w: [0, 45, 35, 15, 5] }, elite: { n: 'Named enemies', c: 1, w: [0, 0, 62, 28, 10] }, boss: { n: 'Bosses', c: 1, w: [0, 0, 0, 60, 40] },
};
export const DRY = 18, DRYL = 70;
const weigh = (w, luck, floor) => w.map((v, i) => (i < floor ? 0 : v * (1 + luck * [0, 0, 1, 1.6, 2.2][i])));
/** the chances as shares of one */
export function odds(src, luck = 0, floor = 0) { const w = weigh(ODDS[src].w, luck, floor), n = w.reduce((a, b) => a + b, 0); return w.map((v) => v / n); }
/** rarity first, thing second, so luck means the same everywhere; a long dry spell always ends */
export function rollRarity(luck = 0, floor = 0, dry = 0, dryL = 0, src = 'gang') {
  if (dryL >= DRYL) return 4; if (dry >= DRY) floor = Math.max(floor, 3); let w = weigh(ODDS[src].w, luck, floor); if (!w.some((v) => v > 0)) w = [0, 0, 0, 0, 1]; let q = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < 5; i++) if ((q -= w[i]) <= 0 && w[i] > 0) return i; return Math.max(floor, 0);
}
/** how strong a thing of this rarity is at this level */
export const powerAt = (lvl, r, k = 1) => Math.round((10 + lvl * 1.4) * RARITY[r].k * k);
const LOTS = [0, 1, 2, 3, 2];
/** guns that throw more bullets get smaller chances for each one, so what the card says is what happens. Rockets only take what a blast can do */
const EACH = { smg: 0.4, shotgun: 0.3 }, PER = ['pop', 'burn', 'zap', 'limb'], TUBE = ['dmg', 'rate', 'crit', 'heal', 'thrift', 'tip'];
export function rollItem(lvl, r, slot, u, have = []) {
  if (r === 4) { const L = Object.keys(LEGENDS).filter((k) => (!slot || LEGENDS[k][0] === slot) && SLOTS[LEGENDS[k][0]].lvl <= Math.max(lvl, slot ? 99 : 0)), N = L.filter((k) => !have.includes(k)); u ||= rnd.pick(N.length ? N : L); slot = LEGENDS[u][0]; }
  const s = slot || rnd.pick(Object.keys(SLOTS).filter((k) => SLOTS[k].lvl <= lvl)), p = powerAt(lvl, r, rnd.range(0.94, 1.06)), b = u ? LEGENDS[u][1] : r ? rnd.int(0, BASES[s].length - 1) : 0, on = SLOTS[s].gun ? 'gun' : 'gear', pool = Object.keys(AFFIX).filter((k) => (AFFIX[k].on === on || AFFIX[k].on === 'both') && k !== SLOTS[s].k && (s !== 'launcher' || TUBE.includes(k))), a = [];
  for (let n = LOTS[r]; n > 0; n--) { const k = pool.splice(Math.floor(rnd() * pool.length), 1)[0], [lo, hi] = AFFIX[k].v, q = lo + (hi - lo) * (rnd() * 0.75 + (r > 2 ? 0.25 : 0)); a.push([k, +(q * (1 + Math.min(lvl, 30) * 0.012) * (PER.includes(k) ? EACH[s] || 1 : 1)).toFixed(3)]); }
  const i = { s, r, p, b, a }; if (u) i.u = u; i.n = nameOf(i); return i;
}
export function nameOf(i) { if (i.u) return LEGENDS[i.u][2]; const B = BASES[i.s][i.b || 0][0], a = i.a || []; return [a[0] ? AFFIX[a[0][0]].p : i.r ? '' : 'Worn', B, a[2] ? AFFIX[a[2][0]].s : ''].filter(Boolean).join(' '); }
