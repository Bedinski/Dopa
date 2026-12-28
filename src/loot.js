// Loot, rarity, levels and skills. Pure data and maths: nothing in here touches the scene or the page.
import { rnd } from './util.js';

export const RARITY = [
  { name: 'Street', c: '#c9c2b4', k: 1 }, { name: 'Solid', c: '#7fd069', k: 1.12 }, { name: 'Rare', c: '#58b4ff', k: 1.28 }, { name: 'Filthy', c: '#d27bff', k: 1.5 }, { name: 'Legend', c: '#ffb52e', k: 1.8 },
];
/** what you can wear: four guns and three pieces of gear, one slot each */
export const SLOTS = {
  pistol: { name: 'Pistol', gun: 1, lvl: 1 }, smg: { name: 'SMG', gun: 1, lvl: 2 }, shotgun: { name: 'Shotgun', gun: 1, lvl: 3 }, launcher: { name: 'Launcher', gun: 1, lvl: 6 },
  vest: { name: 'Vest', lvl: 1, stat: (p) => [`+${Math.round((p - 10) * 1.2 + 6)} health`] }, shoes: { name: 'Shoes', lvl: 1, stat: (p) => [`+${pct((p - 10) * 0.0028 + 0.02)} speed`] }, chain: { name: 'Chain', lvl: 1, stat: (p) => [`+${pct((p - 10) * 0.005 + 0.03)} cash`] },
};
const pct = (v) => Math.round(v * 100) + '%';
const TRAITS = {
  gun: { hollow: ['Hollow points', '+12% crits', { crit: 0.12 }], hair: ['Hair trigger', 'Fires 18% faster', { rate: 0.18 }], leech: ['Bloodthirsty', '+4 health a kill', { heal: 4 }], boom: ['Explosive rounds', 'Some shots blow up', { pop: 0.12 }] },
  gear: { luck: ['Lucky', '20% better loot', { luck: 0.2 }], ghost: ['Low profile', 'Lose cops 15% faster', { evade: 0.15 }], reach: ['Grabby', 'Loot from further away', { magnet: 1.5 }], tough: ['Reinforced', 'Take 8% less damage', { armor: 0.08 }] },
};
const LEGENDS = { pistol: ['Last Rites', 'hollow'], smg: ['Chatterbox', 'hair'], shotgun: ['The Divorce', 'boom'], launcher: ['Closing Argument', 'leech'], vest: ['Sunday Best', 'tough'], shoes: ['Statute of Limitations', 'ghost'], chain: ["Dead Man's Cuban", 'luck'] };
export const trait = (i) => (i?.t ? (SLOTS[i.s].gun ? TRAITS.gun : TRAITS.gear)[i.t] : null);
export const gunBonus = (i) => (i ? (i.p - 10) * 0.012 + 0.02 : 0);
export const statOf = (i) => (SLOTS[i.s].gun ? `+${pct(gunBonus(i))} damage` : SLOTS[i.s].stat(i.p)[0]);
export const worth = (i) => Math.round((i.r + 1) ** 2 * 22 + i.p * 3);

/** rarity first, thing second, so luck means the same everywhere; a long dry spell always ends */
export function rollRarity(luck = 0, floor = 0, dry = 0) { if (dry >= 18) floor = Math.max(floor, 3); const w = [56, 27, 12 * (1 + luck), 4 * (1 + luck * 1.6), 1 * (1 + luck * 2.2)].map((v, i) => (i < floor ? 0 : v)); let q = rnd() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < 5; i++) if ((q -= w[i]) <= 0) return i; return Math.max(floor, 0); }
export function rollItem(lvl, r, slot) {
  const s = slot || rnd.pick(Object.keys(SLOTS).filter((k) => SLOTS[k].lvl <= lvl)), p = Math.round((10 + lvl * 1.4) * RARITY[r].k * rnd.range(0.94, 1.06)), T = Object.keys(SLOTS[s].gun ? TRAITS.gun : TRAITS.gear);
  if (r === 4) return { s, r, p, n: LEGENDS[s][0], t: LEGENDS[s][1] }; return { s, r, p, n: `${RARITY[r].name} ${SLOTS[s].name}`, t: r >= 2 ? rnd.pick(T) : null };
}

/** skills: `v` is the strength of a Street pick, rarer picks are stronger. `need` marks combos that two other skills unlock. */
export const SKILLS = {
  dmg: { n: 'Steady Hands', v: 0.08, f: (v) => `+${pct(v)} gun damage` }, rate: { n: 'Itchy Finger', v: 0.06, f: (v) => `Fire ${pct(v)} faster` }, crit: { n: 'Soft Spots', v: 0.05, f: (v) => `+${pct(v)} chance to hit twice as hard` },
  eye: { n: 'Cold Blood', v: 0.6, f: (v) => `Focus lasts ${v.toFixed(1)} s longer` }, hp: { n: 'Thick Skin', v: 10, f: (v) => `+${Math.round(v)} health` }, heal: { n: 'Blood Money', v: 3, f: (v) => `+${Math.round(v)} health a kill` }, fist: { n: 'Heavy Hands', v: 0.25, f: (v) => `+${pct(v)} punch damage` }, speed: { n: 'Quick Feet', v: 0.03, f: (v) => `Run ${pct(v)} faster` },
  roll: { n: 'Slippery', v: 0.2, f: (v) => `+${pct(v)} damage after a roll` }, magnet: { n: 'Sticky Fingers', v: 1, f: (v) => `Grab loot from ${v.toFixed(1)} m further` }, luck: { n: 'Nose For It', v: 0.12, f: (v) => `${pct(v)} better loot` }, cash: { n: 'Silver Tongue', v: 0.05, f: (v) => `+${pct(v)} cash from everything` },
  nitro: { n: 'Lead Foot', v: 0.15, f: (v) => `Boost lasts ${pct(v)} longer` }, ram: { n: 'Battering Ram', v: 0.2, f: (v) => `Ram ${pct(v)} harder` }, boom: { n: 'Bigger Bang', v: 0.12, f: (v) => `+${pct(v)} explosions` }, evade: { n: 'Ghost', v: 0.07, f: (v) => `Lose cops ${pct(v)} faster` }, crew: { n: 'Good People', v: 0.2, f: (v) => `Crew ${pct(v)} stronger` }, ammo: { n: 'Deep Pockets', v: 0.2, f: (v) => `+${pct(v)} ammo` },
  redmist: { n: 'Red Mist', v: 1, need: ['heal', 'crit'], f: () => 'Every kill makes the next 3 seconds all crits' }, executioner: { n: 'Executioner', v: 1, need: ['dmg', 'rate'], f: () => 'Every sixth shot hits three times as hard' }, getaway: { n: 'Getaway Artist', v: 1, need: ['nitro', 'evade'], f: () => 'Boost barely drains at three stars or more' }, warlord: { n: 'Warlord', v: 1, need: ['crew', 'hp'], f: () => 'One more gun in your crew' }, wrecker: { n: 'Wrecking Ball', v: 1, need: ['ram', 'boom'], f: () => 'Cop cars you wreck always drop loot' },
};
/** the more people a gun has put down, the more it can do. Kept for good */
export const TRICKS = {
  pistol: [['Through and through', 'Bullets carry on into the next person'], ['Quick hands', 'Fires 20% faster'], ['Dead eye', 'The first hit on anyone counts double']],
  smg: [['Ricochet', 'Some bullets bounce to somebody else'], ['Light trigger', 'Fires 15% faster'], ['Pinball', 'Half the bullets bounce']],
  shotgun: [['Kickback', 'Up close it knocks them flying'], ['Wide load', 'Two more pellets a shot'], ['Chain reaction', 'Kills blow up']],
};
export const TRICK_AT = [20, 60, 140];
export const tier = (n = 0) => TRICK_AT.filter((q) => n >= q).length;
/** people worth remembering: a name, one nasty habit, better loot */
export const ELITES = {
  plate: { names: ['Tin Can Tony', 'Fridge', 'Big Sal'], habit: 'Armored' }, wild: { names: ['Itchy', 'Mad Annie', 'Ricky Two Clips'], habit: 'Long bursts' }, bomb: { names: ['Boom Boom', 'Uncle Fuse', 'Short Wick'], habit: 'Goes off when dropped' },
};
export function elite(o, lvl) { const k = rnd.pick(Object.keys(ELITES)), hp = (o.hp || 40) * 4 + 60 + lvl * 10; return { ...o, elite: k, title: rnd.pick(ELITES[k].names), hp, maxHp: hp, scale: 1.36, plate: k === 'plate' ? 60 + lvl * 4 : 0, w: k === 'wild' ? 'smg' : o.w && o.w !== 'fists' ? o.w : 'pistol' }; }
const POWER = [1, 1.5, 2.2, 3.2, 1];
export const xpFor = (lvl) => 70 + lvl * 45;
/** three different cards. A combo you qualify for takes a slot about a third of the time. */
export function draft(have, luck, only) {
  const base = Object.keys(SKILLS).filter((k) => !SKILLS[k].need && (!only || only.includes(k))), combo = Object.keys(SKILLS).filter((k) => SKILLS[k].need && !have[k] && SKILLS[k].need.every((q) => have[q])), out = [];
  if (combo.length && rnd() < 0.35 + luck * 0.3) out.push({ k: rnd.pick(combo), r: 4 }); while (out.length < 3) { const k = rnd.pick(base); if (!out.some((c) => c.k === k)) out.push({ k, r: Math.min(3, rollRarity(luck + 0.4)) }); } return out;
}
export const cardValue = (c) => SKILLS[c.k].v * POWER[c.r];

/** everything worn and learned, folded into the numbers the simulation reads */
export function build(save, temp) {
  const B = { dmg: 0, rate: 0, crit: 0, eye: 0, hp: 0, heal: 0, fist: 0, speed: 0, roll: 0, magnet: 0, luck: 0, cash: 0, nitro: 0, ram: 0, boom: 0, evade: 0, crew: 0, ammo: 0, armor: 0, redmist: 0, executioner: 0, getaway: 0, warlord: 0, wrecker: 0, gun: {}, trick: {} };
  for (const k in save.skills) B[k] += save.skills[k]; for (const k in temp || {}) B[k] += temp[k]; for (const s in save.gear) { const i = save.gear[s], t = trait(i); if (!i) continue; if (SLOTS[s].gun) B.gun[s] = { dmg: gunBonus(i), rate: 0, crit: 0, heal: 0, pop: 0, ...(t ? t[2] : {}) }; else { if (s === 'vest') B.hp += (i.p - 10) * 1.2 + 6; if (s === 'shoes') B.speed += (i.p - 10) * 0.0028 + 0.02; if (s === 'chain') B.cash += (i.p - 10) * 0.005 + 0.03; if (t) for (const q in t[2]) B[q] += t[2][q]; } }
  for (const k in TRICKS) { const n = B.trick[k] = tier(save.mast?.[k]); if (n > 1 && k !== 'shotgun') (B.gun[k] ||= { dmg: 0, rate: 0, crit: 0, heal: 0, pop: 0 }).rate += k === 'pistol' ? 0.2 : 0.15; }
  B.evade = Math.min(B.evade, 0.5); B.speed = Math.min(B.speed, 0.35); B.armor = Math.min(B.armor, 0.4); B.crit = Math.min(B.crit, 0.6); B.hp = Math.round(B.hp); return B;
}
