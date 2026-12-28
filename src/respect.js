// Influence: earned by finishing work, never spent, never lost. Ten tiers, from nobody to the one who runs it all.
/** at: how much respect. r: how much weight you carry (0 to 5), which is what the rest of the game asks about. gain: what you hear about first.
    b: numbers added to everything you wear. perks: [what it touches, what it does]. need: something respect alone will not buy */
export const RANKS = [
  { name: 'Nobody', at: 0, r: 0, perks: [] },
  { name: 'Runner', at: 90, r: 1, gain: 'Vin will leave a car wherever you stand. A driver will take you to work.', perks: [['Cars', 'A car or a driver whenever you call'], ['Guns', 'Ammo costs 10% less']] },
  { name: 'Earner', at: 280, r: 2, gain: 'You have a crew. Call, and two armed friends ride with you.', perks: [['Crew', 'Two armed friends, one call away'], ['Drugs', 'Bigger pockets, and buyers who come back']] },
  { name: 'Enforcer', at: 420, r: 2, gain: 'People reach for their wallets before you reach for anything.', b: { rob: 0.25 }, perks: [['Robbery', '25% more from everybody you rob'], ['Hostages', 'The police wait 20 seconds longer']] },
  { name: 'Shot Caller', at: 560, r: 3, gain: 'A police captain takes your calls. Your lawyer halves what a bust costs.', perks: [['Police', 'A captain who makes stars disappear'], ['Bail', 'Getting busted costs half']] },
  { name: 'Capo', at: 730, r: 3, gain: 'You have soldiers now. They stand in your doorways and collect on your corners.', b: { turf: 0.5 }, perks: [['Property', 'Nobody breaks into your homes or businesses'], ['Corners', '50% more a minute, and half the attacks never reach you']] },
  { name: 'Underboss', at: 900, r: 4, gain: 'A third gun joins your crew. Nobody on the street dares swing at you.', perks: [['Crew', 'Three guns, not two'], ['Streets', 'Nobody swings back'], ['Casino job', 'Your crew takes a third less']] },
  { name: 'Kingpin', at: 1300, r: 5, gain: 'Everything you own pays double. The best car in the city comes when you call.', perks: [['Money', 'Everything you own pays double'], ['Cars', 'The fastest car in the city, delivered'], ['Tables', 'The casino takes twice as long to notice you cheat']] },
  { name: 'Untouchable', at: 2000, r: 5, gain: 'Small crimes do not count when you do them. And one call brings everybody.', perks: [['Police', 'Nobody reports the small stuff'], ['Bail', 'Busted means a free cab home'], ['Crew', 'The whole gang: five guns, no charge']] },
  { name: 'El Jefe', at: 3000, r: 5, need: (S) => S.story >= 8, why: 'Finish the Baron first', gain: 'The city was always yours. Now it knows.', perks: [['Money', 'Everything you own pays triple'], ['Police', 'Silver or lead: one tap and any cop looks away'], ['Style', 'The white suit and the golden car, on the house'], ['The city', 'A statue in Sunset Park. Everybody bows']] },
];
/** each step up you choose how you got there: feared or loved. b goes into the same numbers as clothes and skills */
export const CREED = [null,
  { fear: ['Empty your pockets', '20% more from robberies', { rob: 0.2 }], love: ['Word of mouth', '10% more respect for everything', { rep: 0.1 }] },
  { fear: ['Bare hands', 'Fists hit 30% harder', { fist: 0.3 }], love: ['Good manners', 'Product sells for 6% more', { deal: 0.06 }] },
  { fear: ['Steady work', '8% more gun damage', { dmg: 0.08 }], love: ['Nobody saw a thing', '12% less heat', { shy: 0.12 }] },
  { fear: ['Do as I say', 'Your crew is 40% tougher', { crew: 0.4 }], love: ['Open doors', 'Businesses earn 15% more', { biz: 0.15 }] },
  { fear: ['Protection money', 'Corners pay 30% more', { turf: 0.3 }], love: ['Somebody always cooks', '20 more health', { hp: 20 }] },
  { fear: ['Between the eyes', '6% more critical hits', { crit: 0.06 }], love: ['Back doors', 'Lose the cops 12% faster', { evade: 0.12 }] },
  { fear: ['Make a point', 'Explosions reach 25% further', { boom: 0.25 }], love: ['Gifts', 'Better loot from everything', { luck: 0.3 }] },
  { fear: ['Touch me and see', 'Attackers take 20% of it back', { thorns: 0.2 }], love: ['A doctor who owes you', 'Your health comes back by itself', { regen: 1 }] },
  { fear: ['One look', '15% more damage with everything', { dmg: 0.15, fist: 0.15 }], love: ['Everybody eats', '25% more from every business and corner', { biz: 0.25, turf: 0.25 }] },
];
/** the highest tier this save has earned */
export const tierOf = (S) => { let t = 0; while (RANKS[t + 1] && S.rep >= RANKS[t + 1].at && (!RANKS[t + 1].need || RANKS[t + 1].need(S))) t++; return t; };
export const creed = (S) => { const B = {}; for (let t = 1; t <= tierOf(S); t++) { for (const b of [RANKS[t].b, CREED[t][S.creed?.[t]]?.[2]]) for (const k in b || {}) B[k] = (B[k] || 0) + b[k]; } return B; };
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
