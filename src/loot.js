// Levels, skills, tricks and named enemies, and everything you wear folded into one set of numbers. What drops is in gear.js.
import { rnd } from './util.js';
import { SLOTS, mods, legend, pct, rollRarity } from './gear.js';
import { gunMods } from './custom.js';
import { wearing } from './clothes.js';
import { FRONTS } from './firms.js';
import { creed } from './respect.js';
import { perks } from './fame.js';
import { perks as loved } from './women.js';

export * from './gear.js';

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
export const TRICK_AT = [15, 45, 100];
export const tier = (n = 0) => TRICK_AT.filter((q) => n >= q).length;
/** people worth remembering: a name, one nasty habit, better loot */
export const ELITES = {
  plate: { names: ['Tin Can Tony', 'Fridge', 'Big Sal'], habit: 'Armored' }, wild: { names: ['Itchy', 'Mad Annie', 'Ricky Two Clips'], habit: 'Long bursts' }, bomb: { names: ['Boom Boom', 'Uncle Fuse', 'Short Wick'], habit: 'Goes off when dropped' },
};
export function elite(o, lvl) { const k = rnd.pick(Object.keys(ELITES)), hp = (o.hp || 40) * 3 + 40 + lvl * 7; return { ...o, elite: k, title: rnd.pick(ELITES[k].names), hp, maxHp: hp, scale: 1.36, plate: k === 'plate' ? 60 + lvl * 4 : 0, w: k === 'wild' ? 'smg' : o.w && o.w !== 'fists' ? o.w : 'pistol' }; }
const POWER = [1, 1.5, 2.2, 3.2, 1];
export const xpFor = (lvl) => 70 + lvl * 45;
/** three different cards. A combo you qualify for takes a slot about a third of the time. */
export function draft(have, luck, only) {
  const base = Object.keys(SKILLS).filter((k) => !SKILLS[k].need && (!only || only.includes(k))), combo = Object.keys(SKILLS).filter((k) => SKILLS[k].need && !have[k] && SKILLS[k].need.every((q) => have[q])), out = [];
  if (combo.length && rnd() < 0.35 + luck * 0.3) out.push({ k: rnd.pick(combo), r: 4 }); while (out.length < 3) { const k = rnd.pick(base); if (!out.some((c) => c.k === k)) out.push({ k, r: Math.min(3, rollRarity(luck + 0.4)) }); } return out;
}
export const cardValue = (c) => SKILLS[c.k].v * POWER[c.r];

const GUN = { dmg: 0, rate: 0, crit: 0, heal: 0, pop: 0, burn: 0, zap: 0, limb: 0, thrift: 0, giant: 0, tip: 0, spread: 0, range: 0, ammo: 0, quiet: 0, pierce: 0, focus: 0 };
/** everything worn and learned, folded into the numbers the simulation reads. u: the legends you have on */
export function build(save, temp) {
  const B = { dmg: 0, rate: 0, crit: 0, eye: 0, hp: 0, heal: 0, fist: 0, speed: 0, roll: 0, magnet: 0, luck: 0, cash: 0, nitro: 0, ram: 0, boom: 0, evade: 0, crew: 0, ammo: 0, armor: 0, xp: 0, shy: 0, deal: 0, rep: 0, rob: 0, turf: 0, biz: 0, regen: 0, thorns: 0, redmist: 0, executioner: 0, getaway: 0, warlord: 0, wrecker: 0, dread: 0, frenzy: 0, fury: 0, gut: 0, trophy: 0, chop: 0, gun: {}, trick: {}, u: {} };
  for (const k in save.skills) B[k] += save.skills[k]; for (const k in temp || {}) B[k] += temp[k]; { const C = creed(save); for (const k in C) B[k] += C[k]; const N = perks(save); for (const k in N) B[k] += N[k]; const H = loved(save); for (const k in H) B[k] += H[k]; const W = wearing(save); for (const k in W) B[k] += W[k]; for (const f in save.fronts || {}) for (const k in FRONTS[f]?.b || {}) B[k] += FRONTS[f].b[k]; } B.hp += Math.min(20, save.biz?.gain || 0);
  for (const s in save.gear) { const i = save.gear[s]; if (!i || !SLOTS[s]) continue; const m = mods(i); if (legend(i)) B.u[i.u] = true; if (SLOTS[s].gun) B.gun[s] = { ...GUN, ...m }; else for (const q in m) B[q] += m[q]; }
  for (const k in save.mods || {}) { const m = gunMods(k, save.mods[k]), g = B.gun[k] ||= { ...GUN }; for (const q in m) g[q] += m[q]; }
  if (B.chop) for (const k in TRICKS) (B.gun[k] ||= { ...GUN }).limb += B.chop * (k === 'pistol' ? 1 : 0.5);
  for (const k in TRICKS) { const n = B.trick[k] = tier(save.mast?.[k]); if (n > 1 && k !== 'shotgun') (B.gun[k] ||= { ...GUN }).rate += k === 'pistol' ? 0.2 : 0.15; }
  B.evade = Math.min(B.evade, 0.5); B.speed = Math.min(B.speed, 0.35); B.armor = Math.min(B.armor, 0.4); B.crit = Math.min(B.crit, 0.6); B.thorns = Math.min(B.thorns, 0.8); B.hp = Math.round(B.hp); return B;
}
