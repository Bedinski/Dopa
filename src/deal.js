// Bargaining over a hostage: who is on the other end of the line, what you can ask for, and the odds they say yes.
import { clamp, rnd } from './util.js';

/** the people the police send to talk. heat: patience a refusal costs you. give: how soft they are */
export const NEGS = [
  { name: 'Sgt. Boyle', heat: 13, give: 4, open: ["This is Boyle. I retire in March, so let's all go home alive. What do you want?", 'tired'], yes: ["Fine. It's not my money.", "All right. You'll get it. Keep them breathing."], no: ["Can't do that one.", "My captain would have my pension. No."], cold: "I'm trying to help you here. Stop making it harder.", hurt: 'Hey! Hey! Easy! We were talking!', done: "That's it, I'm done. They're coming in." },
  { name: 'Lt. Marsh', heat: 18, give: -6, open: ["Lieutenant Marsh. Let them go and you walk out in handcuffs. That's my offer.", 'cold'], yes: ["You get this one. Don't get used to it.", 'Agreed. Nobody else gets hurt.'], no: ['No.', "That's not going to happen."], cold: 'Every time you ask, I like you less.', hurt: "That's another ten years. Keep counting.", done: 'We are done talking. Breach.' },
  { name: 'Officer Pell', heat: 9, give: 10, open: ["Hi. I'm Pell. The real negotiator is stuck in traffic, so it's me. What do you need?", 'worry'], yes: ['Okay! Yes. They said yes!', "I can do that. I think I can do that. Yes."], no: ["They're all shaking their heads at me. Sorry.", "I'm not allowed to give you that."], cold: "Please don't. I've never lost anyone before.", hurt: "Oh God. Okay! Okay! Tell me what you want!", done: "They took the phone off me. They're coming in. I'm sorry." },
  { name: 'Det. Oro', heat: 12, give: 2, open: ["Oro. I've done forty of these. The smart ones ask for less. What do you want?", 'smirk'], yes: ["Done. See? It's easy when we both behave.", "I can sell that upstairs. You have it."], no: ["Too much. Try again, but smaller.", "No. And you knew I'd say no."], cold: "You're running out of my good mood.", hurt: "That was stupid. You were doing well.", done: "Shame. I thought you were one of the smart ones." },
];
/** base: the chance in a hundred before anything else counts */
export const ASKS = {
  cash: { t: (n) => `$${n.toLocaleString('en-US')} in a bag`, base: 64, again: 3, got: 'Cash' },
  car: { t: () => 'A squad car, engine on', base: 55, got: 'Squad car' },
  drugs: { t: () => 'The evidence locker', base: 42, got: 'Evidence bag' },
  arms: { t: () => 'Guns and a vest', base: 47, got: 'Guns' },
  walk: { t: () => 'We walk. No stars', base: 34, got: 'Free walk' },
};
/** what a hostage is worth to the people outside */
export const WORTH = { cop: 2, tourist: 1.45, posh: 1.4, clerk: 1.2, guard: 1.1, gang: 0.55, beggar: 0.8 };
export const bagOf = (S, lvl) => Math.round((380 + lvl * 55) * S.worth * [1, 1.7, 2.6][Math.min(2, S.bags || 0)] / 50) * 50;
/** how likely they are to say yes. S: { worth, hurt, got, pat, neg, liar, tired, rank, bags } */
export function odds(S, k) { const A = ASKS[k]; return Math.round(clamp(A.base + (S.worth - 1) * 24 + Math.min(S.hurt, 2) * 13 + S.neg.give - S.got.length * 9 - (k === 'cash' ? (S.bags || 0) * 9 : 0) - S.liar * 16 - (S.tired ? 22 : 0) + S.rank * 3 + (S.pat - 60) * 0.2, 4, 95)); }
/** one demand. Changes S, returns true when they agree */
export function demand(S, k, roll = rnd()) { const yes = roll * 100 < odds(S, k); if (yes) { S.got.push(k); if (k === 'cash') S.bags = (S.bags || 0) + 1; S.pat -= 5; } else S.pat -= S.neg.heat; S.pat = Math.max(0, S.pat); return yes; }
export const open = (S, k) => (k === 'cash' ? (S.bags || 0) < ASKS.cash.again : !S.got.includes(k));

/** people somebody would pay to meet */
export const NABS = [
  { n: 'The accountant', o: 'suit', say: "I'm an accountant! I just do the books!", sub: 'He knows where a crew keeps its money', pay: 900 }, { n: 'The DJ', o: 'cap', say: "I'll pay them back! Tell them Friday!", sub: 'Owes money to the wrong people', pay: 750 },
  { n: 'The dentist', o: 'elder', say: "Whatever I heard, I'll forget it! I promise!", sub: 'A patient talked too much under gas', pay: 1000 }, { n: 'The influencer', o: 'bun', say: 'My dad will pay! Call my dad!', sub: 'Rich father. He will pay fast', pay: 1200 },
  { n: 'The judge', o: 'suit', say: "I'm a judge! Do you know what you're doing?", sub: 'Somebody wants a trial postponed', pay: 1500 }, { n: 'The card cheat', o: 'jacket', say: "Is this about the Gator? I gave it back!", sub: 'Took too much from the wrong table', pay: 850 },
];
