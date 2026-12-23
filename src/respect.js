// Respect: earned by finishing work, never spent, never lost. Each rank makes you harder to stop and gives you people to call.
export const RANKS = [
  { name: 'Nobody', at: 0 },
  { name: 'Runner', at: 90, gain: 'Vin will leave a car wherever you stand. A driver will take you to work.' },
  { name: 'Earner', at: 280, gain: 'You have a crew. Call them and two armed friends ride with you.' },
  { name: 'Shot Caller', at: 560, gain: 'A police captain takes your calls. Your lawyer halves what a bust costs.' },
  { name: 'Underboss', at: 900, gain: 'A third gun joins your crew. Nobody on the street dares swing at you.' },
  { name: 'Kingpin', at: 1300, gain: 'Businesses pay double. The best car in the city comes when you call.' },
];
export const rankOf = (rep) => { let r = 0; while (RANKS[r + 1] && rep >= RANKS[r + 1].at) r++; return r; };
/** what an older save, from before respect existed, has already earned */
export const pastRep = (s) => s.story * 100 + Object.keys(s.fronts || {}).length * 110 + Object.values(s.gigs || {}).reduce((a, l) => a + l * 30, 0);

/** what strangers say as you pass, by rank */
export const STREET = [
  ['Watch where you walk.', 'Who the hell are you?', 'Got a problem?', 'Move it, tourist.'],
  ["You're Lou's new kid, right?", 'Heard you can drive.', 'I know that face.'],
  ["That's the one from the docks.", 'Keep your head down, they work for Lou.', 'Evening. No trouble here.'],
  ['Whatever you need, just ask.', "I didn't see a thing.", "It's them. Don't stare."],
  ['Respect.', 'My cousin wants to work for you.', 'Your money is no good here.'],
  ['Boss.', 'The whole city is yours.', 'Good to see you, boss.', 'We sleep better with you around.'],
];
/** personal standing with each contact: three jobs earns the first favour, seven the second */
export const STANDING = { lou: ['Eat free at the noodle bar', 'Kills heal you a little'], vin: ['He pays 25% more for cars', 'Cars you call arrive armoured'], dice: ['The captain costs half', 'Lose cops 10% faster'] };
export const standAt = (n) => (n >= 7 ? 2 : n >= 3 ? 1 : 0);
export const GIG_FOR = { courier: 'lou', boost: 'vin', sprint: 'dice', hit: 'lou', stand: 'dice' };
/** how your contacts greet you between jobs once you matter */
export const REGARD = {
  lou: [null, null, 'Best table is yours now. Sit.', 'People ask me if I know you. I charge them for the answer.', 'I used to give you orders. Funny, that.', 'My mother lit a candle for you, boss. She hates everybody.'],
  vin: [null, null, 'You bring them in clean now. I noticed.', 'I tell people I taught you to drive. Let me have it.', 'Say a colour, I will steal it for you.', "Boss. Whole garage is yours. It always fucking was, wasn't it?"],
  dice: [null, null, 'You get the good glasses now.', 'They hold the door for you out there. I never told them to.', "I've had four kings in that booth. You're the first I'd work for.", 'The city used to dance for the Baron. Look at it now.'],
};
