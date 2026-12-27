// Bargaining over a hostage: who is on the other end of the line, what you can ask for, and the odds they say yes.
import { clamp, rnd } from './util.js';

/** the people the police send to talk. heat: patience a refusal costs you. give: how soft they are */
export const NEGS = [
  { name: 'Sgt. Boyle', heat: 13, give: 4, open: ["I was eating. Let's be quick.", 'tired'], yes: ['Fine. Not my money.', "Sure. I retire in March."], no: ['Not a chance, champ.', 'Heard worse. Still no.'], cold: 'You just ruined my lunch AND my night.', hurt: 'Hey! HEY! Easy! I filled in a form for this one!', done: "I'm too old for this. Boys? Go." },
  { name: 'Lt. Marsh', heat: 18, give: -6, open: ["Let's skip the part where we're friends.", 'cold'], yes: ['Agreed. I will remember your face.', 'You get this one.'], no: ['No.', 'Ask me something I can say yes to.'], cold: 'You think this is a game?', hurt: "That's another ten years. Keep counting.", done: 'Talking is over. Breach.' },
  { name: 'Officer Pell', heat: 9, give: 10, open: ["Hi. It's my first one of these. Please don't make it weird.", 'worry'], yes: ['Oh thank God. Yes. Yes!', 'My captain says... yes? Yes!'], no: ['They are shaking their heads at me.', "I'm not allowed to say no but... no."], cold: "Oh no. Oh no no no.", hurt: "Oh my GOD. Okay! Okay! What do you want?!", done: "They took my radio. I'm so sorry. RUN." },
  { name: 'Det. Oro', heat: 12, give: 2, open: ['Between us? I had money on you lasting this long.', 'smirk'], yes: ['Done. You did not get it from me.', 'I respect it. Have it.'], no: ['Greedy. I like it. No.', 'Try again, but smaller.'], cold: 'Now you are embarrassing us both.', hurt: 'Creative. Horrible, but creative.', done: 'Shame. We could have had dinner.' },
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
  { n: 'The accountant', o: 'suit', say: "I can move numbers! Any numbers!", sub: "He did the Baron's taxes. All three versions.", pay: 900 }, { n: 'DJ Fondue', o: 'cap', say: 'Not the hands! The hands are insured!', sub: 'Owes money in four postcodes', pay: 750 },
  { n: 'The dentist', o: 'elder', say: 'You have beautiful gums! Terrible gums! Wait!', sub: 'Saw something under anaesthetic', pay: 1000 }, { n: 'The influencer', o: 'bun', say: 'Is this content? Tell me this is content.', sub: 'Her father will pay for the silence', pay: 1200 },
  { n: 'The judge', o: 'suit', say: 'I sentence you to... to... oh God.', sub: 'Expensive to buy. Cheaper to borrow', pay: 1500 }, { n: 'The magician', o: 'jacket', say: 'Pick a card! Any card! Please!', sub: 'Made the wrong thing disappear', pay: 850 },
];
