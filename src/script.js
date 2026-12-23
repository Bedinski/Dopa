// Short lines, one voice each. Lou is dry and tired, Vin never shuts up, Dice is polite right before it hurts, the Baron thinks he already won.
export const JOB_TALK = {
  noodles: ["You're Rae's cousin? Christ. You look like shit.", 'Three boxes. Noodles. If you smell anything else, no you fucking didn\'t.', 'Red Pico, out front. My customers shake when they wait.'],
  borrowed: ['The noodle kid! Lou moves powder in soup boxes. I move cars.', 'Yellow Vantage, Ocean Strip. Belongs to a surgeon with sweaty hands.', "It's tracked, so cops, immediately. Every scratch comes out of your end."],
  review: ["The Baron's boys kicked my cook's teeth in. On my corner.", "They're outside the laundry, laughing about it.", "Go be the last funny thing they see. Fists only. You haven't earned a gun."],
  coast: ['Vin says you can drive. Vin also says he can quit.', 'Three regulars, one lap. A grand if you win.', 'Lose, and you buy the bottles. You cannot afford my bottles.'],
  bullion: ['The Baron moves his cash in a truck. Same loop, every day. Arrogant prick.', 'Take my Hauler. I welded half a bridge to the front.', 'Crack it open. Then every cop in Dopa wants to meet you.'],
  turf: ['They burned my supplier in his own kitchen. I was at his wedding.', "Eight of them, container yard. High as fuck, and armed.", "I'm not asking for an apology."],
  toohot: ["I'm moving somebody tonight. I need every cop looking at you.", 'Be the worst thing that ever happened to them. Three stars, and hold it.', "My Bastion's outside. Armoured. Try not to bleed on the seats."],
  baron: ["He's running. Black Bastion, two escorts, one suitcase.", 'Lou wants him dead. Dice wants him dead. I want his car, but I can grieve.', 'Take the Brawler. Stop him, finish him, and this whole filthy city is yours.'],
};
/** heard over the phone while you play, never pausing anything */
export const CALLS = {
  buy: ['lou', 'Heard you\'ve got money. The Pixel Arcade\'s for sale, the $ on your map. Buy it and get paid while you sleep.'],
  first: ['lou', "Good. You drive like you've been arrested before."], tail: ['vin', "Cops already? He tracked it, the paranoid fuck. Lose them!"], fists: ['lou', 'Hit them again. For the dentist.'], race: ['dice', "They've all been drinking. So have the brakes."], truck: ['vin', "It's raining money! Grab it, grab it!"], yard: ['lou', 'Every one of them. Take your time.'], hold: ['dice', "Beautiful. They're all coming. Keep dancing."], vanish: ['dice', "It's done. Disappear, darling."], baron: ['baron', 'Lou sent the delivery kid? I own the street you learned to walk on.'], baronlow: ['baron', 'Wait. Name a number. Any fucking number.'], baronend: ['vin', "He's done. Holy shit, he's done. What do we call you now?"],
  stand: ['dice', 'No cops, no rules. Leave whenever you like. The clever ones do.'], ship: ['dice', "Something of the Baron's just landed. Nice boxes, bored guards. It's purple on your map."], shipped: ['dice', 'He is going to be so upset. Wear it somewhere he can see.'], auto: ['lou', 'Thumbs tired? Menu, auto-fire. No shame in it.'],
  star3: ['vin', 'Three stars! You know every one of those pays more, right?'], star5: ['dice', "They've sent everyone. I've poured you a drink. Come home and earn it."], hurt: ['lou', "You're leaking. Get behind something."], legend: ['vin', "Where did you get THAT? No. Don't tell me. Tell me."], broke: ['lou', 'Cash in your pocket is evidence. Bank it.'], crewdead: ['dice', "I'll send flowers. You send the next one home alive."],
};
export const FOE = { gang: ["It's Lou's dog. Drop them!", 'Wrong fucking corner!', 'The Baron pays double for that head!', "You're already dead, you just smell better."], cop: ['On the ground! Now!', 'Shots fired! Shots fired!', "Don't make me do the paperwork!", 'Drop it, asshole!'], scared: ["Oh fuck. It's them.", "I've got kids! Probably!", 'Nobody said it was THEM!', 'He is not paying us enough!'] };
/** between jobs: [any time, then what they say as your standing with them grows] */
export const IDLE = {
  lou: ['Broth takes nine hours. Bodies take less.', 'You bleed on my floor, you mop my floor.', 'Eat. You kill better on a full stomach.'], vin: ['Bring me anything with wheels. I love them all equally. I sell them all equally.', 'I had a wife once. Then I had her car.', "That noise? Transmission. Or the guy in the trunk. Kidding! It's the guy."], dice: ['Everybody here is running from something. Tip your bartender.', 'Heat is money. Spend it before it spends you.', 'I never threaten people. I just remember their mothers.'],
};
