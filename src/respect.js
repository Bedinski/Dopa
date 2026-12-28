// Respect: earned by finishing work, never spent, never lost. Each rank makes you harder to stop and gives you people to call.
export const RANKS = [
  { name: 'Nobody', at: 0 },
  { name: 'Runner', at: 90, gain: 'Vin will leave a car wherever you stand. A driver will take you to work.' },
  { name: 'Earner', at: 280, gain: 'You have a crew. Call, and two armed friends ride with you.' },
  { name: 'Shot Caller', at: 560, gain: 'A police captain takes your calls. Your lawyer halves what a bust costs.' },
  { name: 'Underboss', at: 900, gain: 'A third gun joins your crew. Nobody on the street dares swing at you.' },
  { name: 'Kingpin', at: 1300, gain: 'Businesses pay double. The best car in the city comes when you call.' },
];
export const rankOf = (rep) => { let r = 0; while (RANKS[r + 1] && rep >= RANKS[r + 1].at) r++; return r; };
/** what an older save, from before respect existed, has already earned */
export const pastRep = (s) => s.story * 100 + Object.keys(s.fronts || {}).length * 110 + Object.values(s.gigs || {}).reduce((a, l) => a + l * 30, 0);

/** personal standing with each contact: three jobs earns the first favour, seven the second */
export const STANDING = { lou: ['Eat free at the noodle bar', 'Kills heal you a little'], vin: ['He pays 25% more for cars', 'Cars you call arrive armored'], dice: ['The captain costs half', 'Lose cops 10% faster'] };
export const standAt = (n) => (n >= 7 ? 2 : n >= 3 ? 1 : 0);
export const GIG_FOR = { courier: 'lou', boost: 'vin', sprint: 'dice', hit: 'lou', stand: 'dice' };
/** how your contacts greet you between jobs once you matter */
export const REGARD = {
  lou: [null, null, "That table's yours now. Nobody else sits there.", 'People come in and ask if I know you. I tell them to order something.', 'I used to give you orders. Now I just give you soup.', "Every shop on this street sleeps at night because of you. Rae would've been proud, boss."],
  vin: [null, null, "You're bringing them in without a scratch now. I noticed. I notice!", 'I tell everybody I taught you to drive. Please let me have that.', "You need a car, any car, you say the color. I'll go get it.", "The whole garage is yours, boss. It has been for a while. I just work here!"],
  dice: [null, null, "I've moved you to the good glasses.", "The door staff stand up straight when you walk in. I never told them to.", "You're the first person in this club I'd actually work for.", 'They used to go quiet for the Baron. Now they go quiet for you.'],
};
