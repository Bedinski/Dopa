// The people who sell houses in this city. Each has one very bad idea about how that is done, and each idea saves you money.
import { rnd, money } from './util.js';
import { STOCKS } from './hunch.js';

/** hi: first words. deal: what they throw in. cut: they give in. no: they do not. sold: goodbye */
export const REALTORS = {
  gary: { n: 'Gator Gary', c: '#a8c070', star: 'camo', outfit: 'camo', look: { skin: 0xe0a888, hair: 0x8a5a34, top: 0x5a6a3a, top2: 0x3a4a2a, pants: 0x4a5236, pants2: 0x4a5236 }, k: 1, tag: '12% off, one alligator',
    hi: [["Gary. Homes and reptiles. In this state it's the same license.", 'smirk', 'hips'], ["You're going to love it. The last fella loved it so much he's still here. Some of him.", 'laugh']], back: ["Back again! Hold on, I'm feeding Duchess. She's the alligator.", "Still here. So's the house. So are most of my fingers."],
    ask: "What's in the bathtub?", pitch: [["That's Duchess. Nine feet of alligator. She comes with the tub.", 'warm'], ["Take her too and I'll knock off twelve percent. My wife says it's the gator or her, and I've been slow about answering.", 'worry']], yes: "I'll take the alligator.", ok: ["Feed her Tuesdays. Or don't, and see who's missing Wednesday.", 'warm'], pay: 0.88, add: 'gator',
    cut: ["Fine. But Duchess heard you say that.", "All right, all right. You know what a vet charges for an alligator? Take it."], no: ["I lost a thumb on this house. I'm not losing a dime.", "Lower? Son, I've been bitten by better offers."], sold: ["It's yours! Check the tub before you get in it!", 'laugh'] },
  krystal: { n: 'Krystal Dawn', c: '#ff9ad8', star: 'party', outfit: 'party', look: { skin: 0xf0c4a0, hair: 0xe8c86a, top: 0xf4a0d0, top2: 0xffffff, pants: 0xffffff, pants2: 0xffffff }, k: 1.04, tag: '15% off, you join her team',
    hi: [["Hi! Welcome! Can I ask you something? Do you ever feel tired?", 'warm', 'up'], ["This house has amazing energy. It also has no wiring, so energy is really all it's got.", 'smirk']], back: ["You came back! That's the oils. That's the oils working!", "I knew it. I manifested you at eleven this morning."],
    ask: 'Why do you smell like a candle?', pitch: [["Essential oils! My cousin lost his leg last year, and he's so calm about it now.", 'laugh'], ["Join my team and it's fifteen percent off. You just take the starter kit. It's eighteen boxes.", 'flirt']], yes: 'Fine. I sell oils now.', ok: ["Welcome to the team! You're your own boss now! You report to me!", 'laugh', 'up'], pay: 0.85, add: 'oils',
    cut: ["Okay! Abundance mindset! Take it!", "For you? Yes. I'm not doing great, actually. Take it."], no: ["I'm hearing a lot of negative energy and it's coming out of your wallet.", "Mm, no. The universe says full price."], sold: ["Yay! Hug? No? Okay. I respect that. Yay!", 'laugh', 'up'] },
  dennis: { n: 'Brother Dennis', c: '#e9e2d4', star: 'preacher', outfit: 'elder', look: { skin: 0xd8a888, hair: 0xe8e4dc, top: 0xf4f0e4, top2: 0xf4f0e4, pants: 0xe4dcc8, pants2: 0xe4dcc8 }, k: 0.98, tag: '25% off, the family stays',
    hi: [["Welcome home. We don't say 'property'. We say 'vessel'.", 'warm', 'up'], ["I used to run a small spiritual community here. The court had another word for it.", 'smirk']], back: ["Welcome back. The circle kept your seat warm.", "You returned. We had a vote on whether you would. I won. I always win."],
    ask: "Who's humming?", pitch: [["That's my family. Three followers left. They garden, they chant, and they hand over everything they earn.", 'warm'], ["Let them stay and it's twenty-five percent off. They'll need somebody to hand it to.", 'smirk']], yes: 'I could lead a cult.', ok: ["Rule one: never let them vote. Everything else is just laundry.", 'warm', 'up'], pay: 0.75, add: 'cult',
    cut: ["Money is an illusion. So, fine. I'll take a smaller illusion.", "The Father provides. I'm the Father. Fine."], no: ["The comet didn't come, my friend, but the bills did.", "I forgave my brother. I won't forgive that number."], sold: ["Go in peace. The robes are in the dryer.", 'warm', 'up'] },
  chad: { n: 'Chad Bitton', c: '#7de0a0', star: 'dealer', outfit: 'jacket', look: { skin: 0xe0ac84, hair: 0x4a3020, top: 0x2f6a8a, top2: 0xf4f0e6, pants: 0xc8b890, pants2: 0xc8b890 }, k: 1.06, tag: 'Pays 30% back, in shares',
    hi: [["Bro. BRO. You're early. That's the whole secret. Being early.", 'laugh', 'up'], ["This isn't a house, it's an asset class with a toilet.", 'smirk']], back: ["He's back! I told my group chat about you. They said 'who'.", "Bro, I told my mom about you. I live with her. It's strategic."],
    ask: 'Do you take actual money?', pitch: [["I take actual money, and I give you thirty percent back in {stock}. It's up huge since breakfast.", 'smirk'], ["Is it legal? Bro, nobody's said it isn't. Not to my face.", 'laugh']], yes: 'Give me the shares.', ok: ["Never sell. I mean it. If you sell, I'm ruined.", 'worry'], pay: 1, add: 'coin',
    cut: ["Okay, but you have to tell people you paid more.", "Sure. It's not my money. It's technically nobody's money."], no: ["Can't, bro, I'm leveraged. Do you know what that means? I don't.", "Have fun staying poor. Sorry. That's a reflex."], sold: ["Congrats, bro! Now post it, before the price drops!", 'laugh', 'up'] },
  twins: { n: 'Rick and Nick', c: '#ff9a5a', star: 'muscle', outfit: 'muscle', look: { skin: 0xc98a5e, hair: 0x2a1a10, top: 0xd8412f, pants: 0xd8412f, pants2: 0xd8412f }, k: 1.03, tag: 'One of them is lying',
    hi: [["I'm Rick. I sell with my twin, Nick. I'm the strong one.", 'smirk', 'hips'], ["He's out getting ice. He'll tell you HE'S the strong one. He's a liar.", 'cold', 'hips']], back: ["You came back for the arms. I mean the house.", "Nick's still getting ice. How long does ice take?"],
    ask: 'What does your brother say it costs?', pitch: [["We each wrote a price on the fridge. One's right. One of us was on a lot of pre-workout.", 'think', 'hips'], ["Pick a name and that's your price. No crying.", 'smirk', 'hips']], special: 'twins',
    cut: ["Feel this arm first. Okay. Okay, fine.", "Deal. I need the money for eggs. So many eggs."], no: ["No. And I said that with my chest.", "Does this look like a discount? *flexes* No."], sold: ["Nice. Now help me carry the fridge. No? Then watch me carry the fridge.", 'laugh', 'hips'] },
  vlad: { n: 'Vlad', c: '#c08aff', star: 'thug', outfit: 'suit', look: { skin: 0xe8c0a0, hair: 0x1a1412, top: 0x1c1c22, top2: 0x1c1c22, pants: 0x1c1c22, pants2: 0x1c1c22 }, k: 0.92, tag: '45% off, no questions',
    hi: [["Is good house. Four walls. I count them myself.", 'cold', 'cross'], ["Papers? Papers are coming. Papers are always coming.", 'smirk']], back: ["You again. Good. I leave city at six.", "Quick, please. Is normal hurry. Not police hurry."],
    ask: "Whose house is this?", pitch: [["Mine, this week. Owners are on cruise. Eleven days, with buffet.", 'cold'], ["I give you forty-five percent off, you ask me nothing, and you change locks tonight.", 'cold', 'cross']], yes: "I didn't hear any of that.", ok: ["Good. If anybody knocks, you are cousin. You are ALWAYS cousin.", 'smirk'], pay: 0.55, add: 'hot',
    cut: ["Fine. I'm sentimental, and also a wanted man.", "Take it. Boat leaves at six."], no: ["In my country, for offer like this, we sell you garage. Not house.", "No. I already stole it once. I have costs."], sold: ["We never meet. You have lovely face, I forget it now.", 'cold'] },
  mort: { n: 'Mortimer Pale', c: '#9fb8a8', star: 'beggar', outfit: 'boss', look: { skin: 0xe8d4c4, hair: 0xc8c4bc, top: 0x15161a, top2: 0x15161a, pants: 0x15161a, pants2: 0x15161a }, k: 1.02, tag: '10% off for every body',
    hi: [["Good evening. It's always evening, for me.", 'cold'], ["I came to houses through the funeral trade. You'd be amazed how often they go together.", 'warm']], back: ["You look well. Pity.", "Ah. Still warm, I see."],
    ask: "Has anybody died in here?", pitch: [["Has anybody? My dear, how many can you find?", 'laugh'], ["Ten percent off for each one you show me. The families pay me per head, so we both come out ahead.", 'warm']], yes: "I'll have a look around.", ok: ["Check the rugs. People have no imagination.", 'smirk'], pay: 1, add: 'count',
    cut: ["Very well. You can't take it with you. I've checked their pockets.", "Agreed. Hold still. No, no, just admiring the height."], no: ["I've buried people for less. Statistically.", "I'm afraid that number is dead on arrival."], sold: ["Enjoy it. And do take my card. Everybody needs it eventually.", 'warm'] },
  rocco: { n: 'Rocco the Closer', c: '#d0a080', star: 'biker', outfit: 'biker', look: { skin: 0xd49a78, hair: 0x3a2a20, top: 0x26262c, top2: 0x4a2a20, pants: 0x2a3a5a, pants2: 0x2a3a5a }, k: 1.05, tag: '4% off for every punch',
    hi: [["They call me the Closer. Not for the houses. I used to close people's eyes.", 'cold', 'cross'], ["Now I see a counselor. Doctor Wendy. She says I need to feel things.", 'worry']], back: ["Doctor Wendy says I should be glad to see you. So I'm glad.", "You. Good. I didn't hit anybody since you left. Four minutes."],
    ask: 'What do you need to feel?', pitch: [["Your fist. In my face. Four percent off, every time.", 'cold', 'cross'], ["But if I go down, the deal's off, because then I can't sign anything.", 'think']], special: 'rocco',
    cut: ["Doctor Wendy says I should say yes more. Yes.", "Okay. I'm breathing. I'm counting. Okay."], no: ["I'm going to go sit with that number, and then I'm going to break a door.", "No. That's a boundary. I have those now."], sold: ["I'm crying. This is good. Wendy's gonna be so proud.", 'sad'] },
};
export const NAMES = Object.keys(REALTORS);
/** what they say while you hit them. The number is how many punches he has had */
const OUCH = ["That's it? My grandma hits harder, and she's dead.", 'There it is. Hello, Dad.', "Again. And look at me this time.", "Tastes like high school.", "One of my teeth is in the kitchen now. It comes with the house.", "I love this house. I love YOU.", 'Who turned the lights... No. They\'re on.', "Wendy? Wendy, is it Thursday?", "I'm fine. I'm fine. Which one of you is buying?"];

/** the talk with whoever is selling. E is the estate, id the home, npc the person in the room */
export async function pitch(E, id, npc) {
  const G = E.G, H = E.of(id), R = REALTORS[H.who], D = await G.talkTo({ who: R.star, name: R.n, c: R.c, npc }), say = (l) => D.say('you', l[0].replace('{stock}', STOCKS[H.coin]?.n || 'a thing'), { mood: l[1], pose: l[2] }), P = () => E.price(id);
  if (!H.met) { H.met = 1; for (const l of R.hi) await say(l); } else await D.say('you', rnd.pick(R.back), { mood: 'smirk' });
  for (let done = false; !done;) {
    const p = P(), low = Math.round(p * 0.88 / 50) * 50, armed = G.sim.player.w !== 'fists' || G.sim.player.guns.pistol !== undefined; await D.ask([
      { t: "I'll take it.", tag: money(p), no: G.funds < p, mood: 'smirk', go: async () => { if (!E.buy(id)) return; await say(R.sold); done = true; } },
      !H.deal && { t: R.ask, tag: R.tag, mood: 'think', go: async () => { for (const l of R.pitch) await say(l); if (R.special) return SPECIAL[R.special](D, E, id, say); await D.ask([{ t: R.yes, tag: R.tag, mood: 'smirk', go: async () => { E.deal(id); await say(R.ok); } }, { t: 'No. Just the house.', mood: 'cold', go: async () => { H.deal = 'no'; await D.say('you', "Your loss. The next one's going to jump on it.", { mood: 'cold' }); } }]); } },
      !H.hag && { t: `Make it ${money(low)}.`, tag: 'Haggle', mood: 'cold', go: async () => { H.hag = 1; if (rnd() < 0.5 + G.sim.rank * 0.06) { E.off(id, rnd.range(0.86, 0.92)); await D.say('you', rnd.pick(R.cut), { mood: 'worry' }); } else { E.off(id, 1.04); await D.say('you', rnd.pick(R.no) + ' Price just went up.', { mood: 'angry' }); } G.store(); } },
      !H.gun && armed && { t: 'Look at the gun. Now say the price again.', tag: 'Threaten', mood: 'angry', go: async () => { H.gun = 1; if (rnd() < 0.55 + G.sim.rank * 0.09) { E.off(id, 0.76); G.respect(2); await D.say('you', rnd.pick(["That's a very persuasive gun. It was always this price. I misspoke.", "Okay! Okay! There's a, there's a gun discount! I forgot to mention the gun discount!", "Fine, take it off! That's the third gun this week. I can't keep doing this!"]), { mood: 'scared', pose: 'up' }); } else { E.off(id, 1.1); await D.say('you', rnd.pick(["I sell houses in Dopa City. Do you think that's the first gun today? Ten percent for the attitude.", "My last buyer had a bigger one. The price is up ten percent, for my nerves."]), { mood: 'cold', pose: 'cross' }); } G.store(); } },
      { t: "I'll think about it.", mood: 'think', go: async () => { done = true; } },
    ]);
  }
  await D.end(); if (H.own) E.moved(id);
}
const SPECIAL = {
  /** two numbers on a fridge */
  async twins(D, E, id, say) {
    const H = E.of(id), p = E.price(id), low = Math.round(p * 0.74 / 50) * 50, high = Math.round(p * 1.12 / 50) * 50, liar = rnd() < 0.5, pick = async (rick) => { const good = rick !== liar; E.off(id, good ? 0.74 : 1.12); H.deal = 'twins'; await say(good ? [`${money(low)}. Damn it. That one's real.`, 'worry', 'hips'] : [`${money(high)}! Ha! He wrote that after leg day!`, 'laugh', 'hips']); };
    await D.say('you', `One says ${money(low)}. The other one says ${money(high)}. Rick or Nick?`, { mood: 'smirk', pose: 'hips' }); await D.ask([{ t: 'Rick.', tag: '50/50', go: () => pick(true) }, { t: 'Nick.', tag: '50/50', go: () => pick(false) }, { t: "Neither. I'm not betting on a fridge.", go: async () => { H.deal = 'no'; await say(['Smart. Boring, but smart.', 'cold', 'hips']); } }]);
  },
  /** how much can he take? More than you think, and less than he thinks */
  async rocco(D, E, id, say) {
    const G = E.G, H = E.of(id), max = rnd.int(4, 9); let n = 0; H.deal = 'rocco'; for (;;) {
      let stop = false; await D.ask([{ t: n ? 'Again.' : 'Hit him.', tag: `${(n + 1) * 4}% off`, mood: 'angry', say: false, go: async () => { n++; G.audio.punch(); G.buzz([30, 20, 40]); G.gfx.damage = 0.4; } }, { t: n ? 'That will do.' : "I'm not hitting you.", tag: n ? `Keep ${n * 4}% off` : '', say: false, go: async () => { stop = true; } }]);
      if (stop) break; if (n >= max) { await D.say('you', '...', { mood: 'shock', shot: 'tight' }); await D.say('me', "He's asleep. Shit.", { mood: 'worry' }); n = 0; break; } await D.say('you', OUCH[Math.min(n - 1, OUCH.length - 1)], { mood: n > 4 ? 'laugh' : 'angry', shot: 'tight' });
    }
    if (n) { E.off(id, 1 - n * 0.04); await say([`That's ${n * 4} percent. Thank you. Nobody's touched my face in years.`, 'warm']); }
  },
};
/** things only a grown-up with no shame would say about a house */
export const EXCUSE = {
  trash: ["The last owner was a collector. He collected garbage.", "Biodegradable. Give it forty years.", "That's staging. Buyers like a lived-in look."],
  hole: ["Open floor plan. It opened by itself.", "That's an indoor window.", "That hole's load-bearing. Don't touch it."],
  grow: ["Indoor garden. You'd pay extra for that uptown.", "Those are ferns. Very relaxed ferns.", "They're medicinal. I have a very bad back."],
  cook: ["He's the chef. The kitchen comes fully equipped.", "He's a scientist. That smell is science.", "He says he'll be out by Christmas. He didn't say which one."],
  squat: ["They're tenants. Nobody ever told them they weren't.", "Built-in security, and they work for soup.", "Those guys? They came with the carpet."],
  clowns: ["They were here when I got the listing. I don't ask.", "They're between agencies. It's a tough market for clowns.", "They're quiet on weekdays. It's mostly birthdays."],
  body: ["He's not on the lease.", "That's a rug. A heavy rug. With shoes.", "That's the last owner. Very attached to the place."],
  raccoons: ["That's wildlife. People pay extra for wildlife.", "They're quieter than kids, and they eat the trash.", "The big one found a knife. Just don't reach for it."],
  gator: ["Water feature.", "She only bit the plumber, and he was overcharging.", "It's a big tub. There's room for both of you."],
  shrine: ["The last tenant had a thing for the weatherman. Look at him. You get it.", "Leave the candles. She still comes by to check.", "Say it's a church and you save on property tax."],
  safe: ["Nobody has the code. Well, one guy did.", "Could be full. Could be empty. That's the fun of it.", "The safe stays. We tried. Four men and a truck."],
  karaoke: ["It has one song. You'll hate it, then you'll hum it.", "We cut the power in March. Turns out it has a battery.", "That's your entertainment center!"],
  ghost: ["That's Doris. Last owner. Her kids bought the hologram.", "She's on a lifetime plan. Not her lifetime, obviously.", "She's a roommate who never touches your food."],
};
/** people who want to buy, and what they want. w: only if the home has it. k: how much of the value they pay */
export const BUYERS = [
  { n: 'A tired dentist', t: "Is it quiet? I hear drills in my sleep. That's all I need to know.", k: 1.02 }, { n: 'Two newlyweds', t: "We love it! We'd love anything! We've been up for three days!", k: 1.1 }, { n: 'A flipper named Todd', t: "I flip forty of these a month. That's my number. Take it or don't.", k: 0.86 },
  { n: 'A widow', t: 'My fourth husband would have hated it. Perfect.', k: 1.12 }, { n: 'A man in a hat', t: "I don't need to see inside. I need to not be seen outside.", k: 1.18 }, { n: 'A retired stuntman', t: "I've been thrown out of nicer places. I'll take it.", k: 1.06 },
  { n: 'A yoga collective', t: "There are nineteen of us. Is that legal? Don't answer that.", k: 1.08 }, { n: 'A divorced magician', t: 'My assistant got the old house. And the rabbit.', k: 1.05 }, { n: 'A podcaster', t: "Is it a safe neighborhood? No? Even better.", k: 1.04 },
  { n: 'Paranormal Tonight', t: "We know Doris is a hologram. Our viewers don't. Don't tell them.", k: 1.45, w: 'ghost' }, { n: 'Swamp Dad', t: 'I heard there\'s a gator. My kids need something to film.', k: 1.4, w: 'gator' }, { n: 'Clown college', t: 'Leave the clowns where they are. We need teachers.', k: 1.42, w: 'clowns' },
  { n: 'Murder Mondays Podcast', t: "Please tell us you didn't clean up that rug.", k: 1.5, w: 'body' }, { n: 'A gallery artist', t: "Don't move anything. That garbage is my next show.", k: 1.36, w: 'trash' }, { n: 'Raccoon rescue', t: 'We want the raccoons. The house is fine too.', k: 1.38, w: 'raccoons' },
  { n: 'Channel 6 fan club', t: "Is Chip's shrine still up? We'll pay extra for the candles.", k: 1.4, w: 'shrine' }, { n: 'A man called Fumes', t: 'The kitchen. Tell me about the kitchen. Slowly.', k: 1.45, w: 'cook' }, { n: 'A gentle botanist', t: 'I can smell it from the street. The garden, I mean.', k: 1.4, w: 'grow' }, { n: 'A spiritual investor', t: "It comes with three followers? That's a business, my friend.", k: 1.42, w: 'cult' },
];
/** listen closely */
export const FEDS = [{ n: 'A normal couple', t: "We're a normal married couple. Is the illegal stuff included?", k: 1.3 }, { n: 'Dave Citizen', t: 'Great home, fellow homeowner. Could you say the price into my hat?', k: 1.34 }, { n: 'A plumber', t: "I'm here about the pipes. I'd also like to buy it. All of it. On the record.", k: 1.28 }];
/** pay: share of the usual rent. rough: what they do to the walls */
export const TENANTS = [
  { n: 'A retired hitman', t: 'Quiet. Tidy. Asks where you sleep.', pay: 1, rough: 0.004, ev: ["A guy from my old job rang the bell. It's handled. You need a new doormat.", "The drain's blocked. Send a plumber who doesn't ask with what."] },
  { n: 'Four DJs', t: 'They promise to take turns.', pay: 1.5, rough: 0.02, ev: ["The bass took some plaster off the wall. Can you send somebody?", "The fog machine set off the sprinklers. Everything's wet. Great set, though."] },
  { n: 'A man who sells knives', t: "Door to door. He practices on the doors.", pay: 1.15, rough: 0.012, ev: ["I showed a customer the big one and now there's no bathroom door.", "I demonstrated the bread knife on your sofa. It's a very good knife."] },
  { n: 'A TV weatherman', t: 'Gets hate mail every time it rains.', pay: 1.25, rough: 0.008, ev: ["A fan got in and lit candles for me. The curtains are gone.", "I said sunny and it hailed. Somebody put a brick through the window."] },
  { n: 'Paul and his six snakes', t: 'Paul pays. The snakes wander.', pay: 1.35, rough: 0.014, ev: ["I count five snakes. There should be six. Somebody has to open the wall.", "The heat's off, so the snakes went looking for a warm neighbor."] },
  { n: 'A former child star', t: 'You know him from TV. No? Think. THINK!', pay: 1.4, rough: 0.016, ev: ["I did my stunt from season two. The ceiling isn't what it was.", "My fan found me. There's just the one. He broke the lock."] },
  { n: 'A nun, probably', t: 'Pays in cash. So much cash.', pay: 1.7, rough: 0.01, risk: 1, ev: ["If a man asks for Sister Tony, I moved. He already kicked in one door.", "I need a better lock on my room. It's for the donations."] },
];
export const DORIS = ["That's what you're wearing? In my house?", 'I died in that kitchen. It was the shrimp. Never trust shrimp.', "To hear how Doris met her husband, upgrade to Premium.", "My husband hid money all over this house. The cheap bastard.", "My son picked my voice from a list. I never sounded like this.", "Forty years I kept this floor clean. Look at your shoes."];
export const FOUND = ["a love letter. It's mostly threats", "a jar of gold teeth. The gold's fake", "a wedding ring, and a finger that isn't using it", 'forty parking tickets from 1998, all unpaid', "somebody's divorce papers. He never told her"];
