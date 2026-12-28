// What they call you. One set of names is for what you did to people, the other for who you did it for. Pure data and maths:
// infamy.js plays it out on the street, loot.js adds the numbers, keep.js checks what was saved.

/** the police know who you are after this many run-ins, and never forget it on their own */
export const KNOWN = 3;
/**
 * the violent names. by: which counter, of: how many for each of the three grades, add: what it is worth (numbers for loot.js),
 * fuzz: what it does to the police once they know you
 */
export const NAMES = {
  menace: { n: ['Menace', 'Public Menace', 'National Menace'], by: 'crowd', of: [25, 100, 300], how: 'Kill civilians and cops', good: ['Robberies pay 15% more, and few people argue', 'Robberies pay 25% more, and hardly anybody argues', 'Robberies pay 40% more. Nobody argues'], cops: 'They shoot in a panic and miss more. One more car comes', add: [{ rob: 0.15, dread: 0.3 }, { rob: 0.25, dread: 0.5 }, { rob: 0.4, dread: 0.8 }], fuzz: { cars: 1, miss: 1.7 }, paper: 'Police warn of a menace. Public already knew.' },
  lunatic: { n: ['Lunatic', 'Raving Lunatic', 'Certified Lunatic'], by: 'spree', of: [2, 8, 20], how: 'Kill five people in one breath', good: ['Rampage lasts 2 seconds longer and fills 25% faster', 'Rampage lasts 3 seconds longer and fills 40% faster', 'Rampage lasts 5 seconds longer and fills 60% faster'], cops: 'Start a Rampage and most of them run away', add: [{ frenzy: 2, fury: 0.25 }, { frenzy: 3, fury: 0.4 }, { frenzy: 5, fury: 0.6 }], fuzz: { bolt: 0.75 }, paper: 'Doctor watches street video, retires on the spot.' },
  psycho: { n: ['Psycho', 'Smiling Psycho', 'Textbook Psycho'], by: 'close', of: [12, 40, 100], how: 'Kill with your fists, or execute them', good: ['Every kill up close heals you 12', 'Every kill up close heals you 20', 'Every kill up close heals you 35'], cops: 'At one star nobody dares to cuff you. After that they shoot sooner', add: [{ gut: 12, fist: 0.1 }, { gut: 20, fist: 0.2 }, { gut: 35, fist: 0.3 }], fuzz: { shy: 1, quick: 0.75 }, paper: 'Witness describes the smile. Declines to draw it.' },
  killer: { n: ['Serial Killer', 'Serial Killer', 'Serial Killer'], by: 'quiet', of: [10, 30, 80], how: 'Kill with nobody watching and no stars', good: ['Lose the police 12% faster', 'Lose the police 20% faster', 'Lose the police 30% faster'], cops: 'One car fewer, because they never see it coming. Detective Sloan does', add: [{ evade: 0.12, crit: 0.03 }, { evade: 0.2, crit: 0.06 }, { evade: 0.3, crit: 0.1 }], fuzz: { cars: -1 }, paper: 'Third body, same style. The papers pick a name: {nick}.' },
  badges: { n: ['Badge Collector', 'Badge Hoarder', 'Cop Killer'], by: 'cop', of: [15, 50, 150], how: 'Kill police', good: ['Dead cops leave armor or a badge 15% of the time', 'Dead cops leave armor or a badge 25% of the time', 'Dead cops leave armor or a badge 40% of the time'], cops: 'SWAT comes one star early, with better things on them', add: [{ trophy: 0.15 }, { trophy: 0.25 }, { trophy: 0.4 }], fuzz: { swat: 1 }, paper: 'Police out of badges. Stickers ordered.' },
  firebug: { n: ['Firebug', 'Arsonist', 'The Inferno'], by: 'fire', of: [15, 50, 150], how: 'Kill with fire and explosions', good: ['Explosions are 15% bigger', 'Explosions are 25% bigger', 'Explosions are 40% bigger'], cops: 'They park far away and come on foot', add: [{ boom: 0.15 }, { boom: 0.25 }, { boom: 0.4 }], fuzz: { far: 1 }, paper: 'Fire station asks whoever it is for one day off.' },
  road: { n: ['Road Hazard', 'Roadkill Artist', 'Roadkill Legend'], by: 'car', of: [15, 50, 150], how: 'Run people over', good: ['Ram 20% harder, boost lasts 10% longer', 'Ram 35% harder, boost lasts 20% longer', 'Ram 50% harder, boost lasts 30% longer'], cops: 'Roadblocks from two stars. Nobody wants to stand in them', add: [{ ram: 0.2, nitro: 0.1 }, { ram: 0.35, nitro: 0.2 }, { ram: 0.5, nitro: 0.3 }], fuzz: { block: 1, empty: 1 }, paper: 'City adds a third traffic light: run.' },
  butcher: { n: ['Butcher', 'Head Butcher', 'Master Butcher'], by: 'limb', of: [20, 70, 200], how: 'Take off arms and legs', good: ['Pistol shots take a limb 8% more often, other guns 4%', 'Pistol shots take a limb 14% more often, other guns 7%', 'Pistol shots take a limb 20% more often, other guns 10%'], cops: 'A few faint when they see you up close', add: [{ chop: 0.08 }, { chop: 0.14 }, { chop: 0.2 }], fuzz: { faint: 0.22 }, paper: 'Lost and found asks people to stop bringing arms.' },
  boogey: { n: ['The Boogeyman'], by: 'names', of: [5], how: 'Earn five of the other names', good: ['Nobody argues, and you hit twice as hard 12% more often'], cops: 'After dark nobody answers a call below three stars', add: [{ dread: 0.8, crit: 0.12 }], fuzz: { dark: 3 }, paper: 'Parents stop telling the story. It has an address now.' },
};
/** the good side. Points for gangsters, muggers and people saved; hurting anybody else costs you, and the city takes the name back */
export const TIERS = [
  { n: 'Good Neighbor', at: 30, good: 'Strangers tell you about trouble and hand you things. Respect grows 10% faster', but: 'Robbing people pays 25% less', add: { rep: 0.1, rob: -0.25 }, fuzz: {}, paper: 'Mystery helper returns purse. Purse still full.' },
  { n: 'Vigilante', at: 110, good: 'Cops who know you let two stars slide if you explain. Respect grows 15% faster', but: 'Gangs send people after you. Robbing pays 40% less', add: { rep: 0.15, rob: -0.4 }, fuzz: {}, hunted: 1, paper: 'Vigilante loose in the city. Muggers want protection.' },
  { n: 'Guardian', at: 280, good: 'Police take their time, and people on the street fight next to you. Respect grows 20% faster', but: 'Gangs send more people. Robbing pays 50% less', add: { rep: 0.2, rob: -0.5 }, fuzz: { late: 1.8, cars: -1 }, hunted: 2, paper: 'Crime down in one street. Same street every time.' },
  { n: 'Folk Hero', at: 650, good: 'Now and then somebody hides you and the police lose you. Respect grows 30% faster', but: 'Gangs send their best. Robbing pays 60% less', add: { rep: 0.3, rob: -0.6 }, fuzz: { late: 1.8, cars: -1 }, hunted: 3, paper: 'Mural of local hero painted. Nose already argued about.' },
];
/** what a deed is worth on the good side */
export const DEED = { gang: 1, thug: 3, elite: 3, saved: 9, copycat: 20, ped: -5, cop: -3, rob: -1 };
/** the papers name a killer after the favourite way of doing it */
export const NICKS = { gun: 'The Accountant', shotgun: 'The Renovator', fists: 'The Masseur', exec: 'The Barber', car: 'The Valet', blast: 'The Handyman', fire: 'The Caterer', bleed: 'The Plumber', bite: 'The Dog Walker' };
export const COUNTS = ['crowd', 'spree', 'close', 'quiet', 'cop', 'fire', 'car', 'limb', 'gang', 'saved', 'copy', 'all'];

export const grade = (id, n = 0) => NAMES[id].of.filter((q) => n >= q).length;
/** a fresh page, or the saved one */
export const page = (S) => { const F = S.infamy ||= {}; F.n ||= {}; F.by ||= {}; F.got ||= {}; F.good ||= 0; F.file ||= 0; F.talks ||= 0; F.best ||= 0; return F; };
/** how many of a thing: names are counted from the others */
export const count = (F, k) => (k === 'names' ? Object.keys(F.got).filter((q) => q !== 'boogey').length : F.n[k] || 0);
export const goodTier = (F) => TIERS.filter((t) => F.good >= t.at).length;
export const nick = (F) => { const k = Object.keys(F.by).sort((a, b) => F.by[b] - F.by[a])[0]; return NICKS[k] || NICKS.gun; };
/** what they call you right now: {id, g, n, add, fuzz} or null. id 'hero' is the good side */
export function worn(S) {
  const F = S.infamy; if (!F?.worn) return null; if (F.worn === 'hero') { const g = goodTier(F), T = TIERS[g - 1]; return T ? { id: 'hero', g, n: T.n, add: T.add, fuzz: T.fuzz, T } : null; }
  const N = NAMES[F.worn], g = F.got?.[F.worn]; return N && g ? { id: F.worn, g, n: N.n[g - 1] || N.n[0], add: N.add[g - 1] || N.add[0], fuzz: N.fuzz, N } : null;
}
/** the name as people say it, with the one from the papers when there is one */
export const called = (S) => { const w = worn(S); return !w ? null : w.id === 'killer' && w.g > 1 ? nick(S.infamy) : w.n; };
export const perks = (S) => worn(S)?.add || {};
/** whatever is wrong with a saved page is dropped */
export function sound(o) {
  const int = (v, hi = 1e6) => (Number.isFinite(v) && v > 0 ? Math.min(hi, v) : 0), F = { n: {}, by: {}, got: {}, good: int(o.good, 5000), file: Math.floor(int(o.file, 99)), talks: Math.floor(int(o.talks, 999)), best: Math.min(TIERS.length, Math.floor(int(o.best))) };
  for (const k of COUNTS) if (int(o.n?.[k])) F.n[k] = Math.floor(int(o.n[k])); for (const k in NICKS) if (int(o.by?.[k])) F.by[k] = Math.floor(int(o.by[k])); for (const k in NAMES) { const g = grade(k, count(F, NAMES[k].by)); if (g) F.got[k] = g; }
  if (o.worn === 'hero' ? goodTier(F) : F.got[o.worn]) F.worn = o.worn; if (o.mine && F.worn) F.mine = 1; if (o.seen) F.seen = 1; return F;
}
