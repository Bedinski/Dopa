// The people who sell houses in this city. Each has one very bad idea about how that is done, and each idea saves you money.
import { rnd, money } from './util.js';
import { STOCKS } from './hunch.js';

/** hi: first words. deal: what they throw in. cut: they give in. no: they do not. sold: goodbye */
export const REALTORS = {
  gary: { n: 'Gator Gary', c: '#a8c070', star: 'camo', outfit: 'camo', look: { skin: 0xe0a888, hair: 0x8a5a34, top: 0x5a6a3a, top2: 0x3a4a2a, pants: 0x4a5236, pants2: 0x4a5236 }, k: 1, tag: '12% off, one alligator',
    hi: [["Gary. Homes and reptiles. In this state it's the same license.", 'smirk', 'hips'], ["You're going to love it. The last fella couldn't leave. Well, his legs couldn't.", 'laugh']], back: ["Back again! She remembers you.", "Still here. So is the house. So are most of my fingers."],
    ask: "What's in the bathtub?", pitch: [["That's Brenda. She comes with the tub.", 'warm'], ["Take her too and I'll knock off twelve percent. My wife says it's Brenda or her, and I've been slow about answering.", 'worry']], yes: "I'll take the alligator.", ok: ["Feed her Tuesdays. Or don't, and see who's missing Wednesday.", 'warm'], pay: 0.88, add: 'gator',
    cut: ["Fine. But Brenda heard you say that.", "All right, all right. I've got a gator at the dentist, I need the cash."], no: ["I lost a thumb on this house. I'm not losing a dime.", "Lower? Son, I've been bitten by better offers."], sold: ["She's yours! The house too!", 'laugh'] },
  krystal: { n: 'Krystal Dawn', c: '#ff9ad8', star: 'party', outfit: 'party', look: { skin: 0xf0c4a0, hair: 0xe8c86a, top: 0xf4a0d0, top2: 0xffffff, pants: 0xffffff, pants2: 0xffffff }, k: 1.04, tag: '15% off, you join her team',
    hi: [["Hi! Welcome! Can I ask you something? Do you ever feel tired?", 'warm', 'up'], ["This house has amazing energy. It also has no wiring, so energy is really all it's got.", 'smirk']], back: ["You came back! That's the oils. That's the oils working!", "I knew it. I manifested you at eleven this morning."],
    ask: 'Why do you smell like a candle?', pitch: [["Essential oils! I cured my cousin's leg. He still doesn't have it, but he's calm about it.", 'laugh'], ["Join my team and it's fifteen percent off. You just take the starter kit. All of the starter kit.", 'flirt']], yes: 'Fine. I sell oils now.', ok: ["Welcome to the family! You owe me six thousand dollars! Kidding! It's four.", 'laugh', 'up'], pay: 0.85, add: 'oils',
    cut: ["Okay! Abundance mindset! Take it!", "For you? Yes. I'm not doing great, actually. Take it."], no: ["I'm hearing a lot of negative energy and it's coming out of your wallet.", "Mm, no. The universe says full price."], sold: ["Yay! Hug? No? Okay. I respect that. Yay!", 'laugh', 'up'] },
  dennis: { n: 'Brother Dennis', c: '#e9e2d4', star: 'preacher', outfit: 'elder', look: { skin: 0xd8a888, hair: 0xe8e4dc, top: 0xf4f0e4, top2: 0xf4f0e4, pants: 0xe4dcc8, pants2: 0xe4dcc8 }, k: 0.98, tag: '25% off, the family stays',
    hi: [["Welcome home. We don't say 'property'. We say 'vessel'.", 'warm', 'up'], ["I used to run a small community here. The court used another word, but the food was excellent.", 'smirk']], back: ["The circle opens for you again.", "You returned. We had a vote on whether you would. I won. I always win."],
    ask: "Who's humming?", pitch: [["That is the family. Three of them are left. They garden, they chant, and they give away everything they earn.", 'warm'], ["Let them stay and it's twenty-five percent off. They'll need somebody to give it to.", 'smirk']], yes: 'I could lead a cult.', ok: ["Rule one: never let them vote. Everything else is just laundry.", 'warm', 'up'], pay: 0.75, add: 'cult',
    cut: ["Money is an illusion. So, yes. Take off the illusion.", "The Father provides. I'm the Father. Fine."], no: ["The comet didn't come, my friend, but the bills did.", "I forgave my brother. I won't forgive that number."], sold: ["Go in peace. The robes are in the dryer.", 'warm', 'up'] },
  chad: { n: 'Chad Bitton', c: '#7de0a0', star: 'dealer', outfit: 'jacket', look: { skin: 0xe0ac84, hair: 0x4a3020, top: 0x2f6a8a, top2: 0xf4f0e6, pants: 0xc8b890, pants2: 0xc8b890 }, k: 1.06, tag: 'Pays 30% back, in shares',
    hi: [["Bro. BRO. You're early. That's the whole secret. Being early.", 'laugh', 'up'], ["This isn't a house, it's an asset class with a toilet.", 'smirk']], back: ["He's back. Diamond feet.", "Bro, I told my mom about you. I live with her. It's strategic."],
    ask: 'Do you take actual money?', pitch: [["I take actual money, and I give you thirty percent back in {stock}. It's up huge since breakfast.", 'smirk'], ["Is that legal? Bro, that's such a 2019 question.", 'laugh']], yes: 'Give me the shares.', ok: ["Never sell. I mean it. If you sell, I'm ruined.", 'worry'], pay: 1, add: 'coin',
    cut: ["Okay, but you have to tell people you paid more.", "Sure. It's not my money. It's technically nobody's money."], no: ["Can't, bro, I'm leveraged. Do you know what that means? I don't.", "Have fun staying poor. Sorry. That's a reflex."], sold: ["To the MOON, baby. The house can't go, but we can.", 'laugh', 'up'] },
  twins: { n: 'Rick and Nick', c: '#ff9a5a', star: 'muscle', outfit: 'muscle', look: { skin: 0xc98a5e, hair: 0x2a1a10, top: 0xd8412f, pants: 0xd8412f, pants2: 0xd8412f }, k: 1.03, tag: 'One of them is lying',
    hi: [["I'm Rick. He's Nick. We're twins, but I'm stronger.", 'smirk', 'hips'], ["He's not here right now. He's getting ice. But he'd tell you HE'S stronger, and he's a liar.", 'cold', 'hips']], back: ["You came back for the arms. I mean the house.", "Nick says hi. Nick's lying."],
    ask: 'What does your brother say it costs?', pitch: [["We wrote it on the fridge. Two numbers. One of us was on a lot of pre-workout.", 'think', 'hips'], ["Pick a name and that's your price. No crying.", 'smirk', 'hips']], special: 'twins',
    cut: ["Feel this arm first. Okay. Okay, fine.", "Deal. I need the money for eggs. So many eggs."], no: ["No. And I said that with my chest.", "Does this look like a discount? *flexes* No."], sold: ["Nice. Now help me carry the fridge. No? Then watch me carry the fridge.", 'laugh', 'hips'] },
  vlad: { n: 'Vlad', c: '#c08aff', star: 'thug', outfit: 'suit', look: { skin: 0xe8c0a0, hair: 0x1a1412, top: 0x1c1c22, top2: 0x1c1c22, pants: 0x1c1c22, pants2: 0x1c1c22 }, k: 0.92, tag: '45% off, no questions',
    hi: [["Is good house. Four walls. I count them myself.", 'cold', 'cross'], ["Papers? Papers are coming. Papers are always coming.", 'smirk']], back: ["You again. Good. I leave city at six.", "Quick, quick. Very normal hurry."],
    ask: "Whose house is this?", pitch: [["Nobody. They are on cruise. Eleven days, with buffet.", 'cold'], ["I give you forty-five percent off, you ask me nothing, and you change locks tonight.", 'cold', 'cross']], yes: "I didn't hear any of that.", ok: ["Good. If anybody knocks, you are cousin. You are ALWAYS cousin.", 'smirk'], pay: 0.55, add: 'hot',
    cut: ["Fine. I am sentimental, and also a wanted man.", "Take it. Boat leaves at six."], no: ["In my country, this offer is a crime. In my country I was the crime.", "No. I already stole it once. I have costs."], sold: ["We never meet. You have lovely face, I forget it now.", 'cold'] },
  mort: { n: 'Mortimer Pale', c: '#9fb8a8', star: 'beggar', outfit: 'boss', look: { skin: 0xe8d4c4, hair: 0xc8c4bc, top: 0x15161a, top2: 0x15161a, pants: 0x15161a, pants2: 0x15161a }, k: 1.02, tag: '10% off for every body',
    hi: [["Good evening. It's always evening, for me.", 'cold'], ["I came to houses through the funeral trade. You'd be amazed how often they go together.", 'warm']], back: ["You look well. Pity.", "Ah. Still warm, I see."],
    ask: "Has anybody died in here?", pitch: [["Has anybody? My dear, how many can you find?", 'laugh'], ["Ten percent off for each one you show me. It saves me bringing the good shoes.", 'warm']], yes: "I'll have a look around.", ok: ["Check the rugs. People have no imagination.", 'smirk'], pay: 1, add: 'count',
    cut: ["Very well. You can't take it with you. I've checked their pockets.", "Agreed. Hold still. No, no, just admiring the height."], no: ["I've buried people for less. Statistically.", "I'm afraid that number is dead on arrival."], sold: ["May you rest there. In it. May you rest IN it.", 'warm'] },
  rocco: { n: 'Rocco the Closer', c: '#d0a080', star: 'biker', outfit: 'biker', look: { skin: 0xd49a78, hair: 0x3a2a20, top: 0x26262c, top2: 0x4a2a20, pants: 0x2a3a5a, pants2: 0x2a3a5a }, k: 1.05, tag: '4% off for every punch',
    hi: [["They call me the Closer. Not for the houses. I used to close people's eyes.", 'cold', 'cross'], ["Now I see a counselor. Doctor Wendy. She says I need to feel things.", 'worry']], back: ["Doctor Wendy says I should be glad to see you. So I'm glad.", "You. Good. I didn't hit anybody since you left. Four minutes."],
    ask: 'What do you need to feel?', pitch: [["Your fist. In my face. Four percent off, every time.", 'cold', 'cross'], ["But if I go down, the deal's off, because then I'm unconscious and that's a paperwork thing.", 'think']], special: 'rocco',
    cut: ["Doctor Wendy says I should say yes more. Yes.", "Okay. I'm breathing. I'm counting. Okay."], no: ["I'm going to go sit with that number, and then I'm going to break a door.", "No. That's a boundary. I have those now."], sold: ["I'm crying. This is good. Wendy's gonna be so proud.", 'sad'] },
};
export const NAMES = Object.keys(REALTORS);
/** what they say while you hit them. The number is how many punches he has had */
const OUCH = ["That's it? My grandma hits harder, and she's in a jar.", 'There it is. Hello, Dad.', "Again. Don't look at me while you do it. No, look at me.", "I can taste my school years.", "One of my teeth is in the kitchen now. That's a feature.", "I love this house. I love YOU.", 'Who turned the... where did the ceiling go?', "Wendy? Wendy, is it Thursday?", "I'm fine. I'm a boat."];

/** the talk with whoever is selling. E is the estate, id the home, npc the person in the room */
export async function pitch(E, id, npc) {
  const G = E.G, H = E.of(id), R = REALTORS[H.who], D = await G.talkTo({ who: R.star, name: R.n, c: R.c, npc }), say = (l) => D.say('you', l[0].replace('{stock}', STOCKS[H.coin]?.n || 'a thing'), { mood: l[1], pose: l[2] }), P = () => E.price(id);
  if (!H.met) { H.met = 1; for (const l of R.hi) await say(l); } else await D.say('you', rnd.pick(R.back), { mood: 'smirk' });
  for (let done = false; !done;) {
    const p = P(), low = Math.round(p * 0.88 / 50) * 50, armed = G.sim.player.w !== 'fists' || G.sim.player.guns.pistol !== undefined; await D.ask([
      { t: "I'll take it.", tag: money(p), no: G.funds < p, mood: 'smirk', go: async () => { if (!E.buy(id)) return; await say(R.sold); done = true; } },
      !H.deal && { t: R.ask, tag: R.tag, mood: 'think', go: async () => { for (const l of R.pitch) await say(l); if (R.special) return SPECIAL[R.special](D, E, id, say); await D.ask([{ t: R.yes, tag: R.tag, mood: 'smirk', go: async () => { E.deal(id); await say(R.ok); } }, { t: 'No. Just the house.', mood: 'cold', go: async () => { H.deal = 'no'; await D.say('you', 'Your loss. Everybody says that later.', { mood: 'cold' }); } }]); } },
      !H.hag && { t: `Make it ${money(low)}.`, tag: 'Haggle', mood: 'cold', go: async () => { H.hag = 1; if (rnd() < 0.5 + G.sim.rank * 0.06) { E.off(id, rnd.range(0.86, 0.92)); await D.say('you', rnd.pick(R.cut), { mood: 'worry' }); } else { E.off(id, 1.04); await D.say('you', rnd.pick(R.no) + ' Price just went up.', { mood: 'angry' }); } G.store(); } },
      !H.gun && armed && { t: 'Look at the gun. Now say the price again.', tag: 'Threaten', mood: 'angry', go: async () => { H.gun = 1; if (rnd() < 0.55 + G.sim.rank * 0.09) { E.off(id, 0.76); G.respect(2); await D.say('you', rnd.pick(["That is a very persuasive gun. It was always this price. I misspoke.", "Okay! Okay! There's a, there's a gun discount! I forgot to mention the gun discount!", "I've had three guns in my face this week and yours is the best kept."]), { mood: 'scared', pose: 'up' }); } else { E.off(id, 1.1); await D.say('you', rnd.pick(["I sell houses in Dopa City. Do you think that's the first gun today? Ten percent for the attitude.", "My last buyer had a bigger one. The price is up ten percent, for my nerves."]), { mood: 'cold', pose: 'cross' }); } G.store(); } },
      { t: "I'll think about it.", mood: 'think', go: async () => { done = true; } },
    ]);
  }
  await D.end(); if (H.own) E.moved(id);
}
const SPECIAL = {
  /** two numbers on a fridge */
  async twins(D, E, id, say) {
    const H = E.of(id), p = E.price(id), low = Math.round(p * 0.74 / 50) * 50, high = Math.round(p * 1.12 / 50) * 50, liar = rnd() < 0.5, pick = async (rick) => { const good = rick !== liar; E.off(id, good ? 0.74 : 1.12); H.deal = 'twins'; await say(good ? [`${money(low)}. Damn it. That one's real.`, 'worry', 'hips'] : [`${money(high)}! Ha! He wrote that after leg day!`, 'laugh', 'hips']); };
    await D.say('you', `One says ${money(low)}. The other one says ${money(high)}. Rick or Nick?`, { mood: 'smirk', pose: 'hips' }); await D.ask([{ t: 'Rick.', tag: '50/50', go: () => pick(true) }, { t: 'Nick.', tag: '50/50', go: () => pick(false) }, { t: "Neither. I'm not playing fridge.", go: async () => { H.deal = 'no'; await say(['Smart. Boring, but smart.', 'cold', 'hips']); } }]);
  },
  /** how much can he take? More than you think, and less than he thinks */
  async rocco(D, E, id, say) {
    const G = E.G, H = E.of(id), max = rnd.int(4, 9); let n = 0; H.deal = 'rocco'; for (;;) {
      let stop = false; await D.ask([{ t: n ? 'Again.' : 'Hit him.', tag: `${(n + 1) * 4}% off`, mood: 'angry', say: false, go: async () => { n++; G.audio.punch(); G.buzz([30, 20, 40]); G.gfx.damage = 0.4; } }, { t: n ? 'That will do.' : 'I am not hitting you.', tag: n ? `Keep ${n * 4}% off` : '', say: false, go: async () => { stop = true; } }]);
      if (stop) break; if (n >= max) { await D.say('you', '...', { mood: 'shock', shot: 'tight' }); await D.say('me', "He's asleep. Shit.", { mood: 'worry' }); n = 0; break; } await D.say('you', OUCH[Math.min(n - 1, OUCH.length - 1)], { mood: n > 4 ? 'laugh' : 'angry', shot: 'tight' });
    }
    if (n) { E.off(id, 1 - n * 0.04); await say([`That's ${n * 4} percent. Thank you. Nobody's touched my face in years.`, 'warm']); }
  },
};
/** things only a grown-up with no shame would say about a house */
export const EXCUSE = {
  trash: ["That's not trash. That's the previous owner's memoir.", "Biodegradable. Give it forty years.", "It's staged. That's a lifestyle."],
  hole: ["Open floor plan. It just opened by itself.", "That's an indoor window.", "Load-bearing hole. Don't touch it."],
  grow: ["Mature garden, indoors. You'd pay extra for that uptown.", "Those are ferns. Very relaxed ferns.", "The plants convey. The plants convey a lot."],
  cook: ["That's the chef. The kitchen is fully equipped.", "He's a scientist. The smell is science.", "He says he'll be out by Christmas. He didn't say which."],
  squat: ["They're tenants. Emotionally.", "Built-in security, and they work for soup.", "Oh, those guys? They came with the carpet."],
  clowns: ["They were here when I got the listing. I don't ask. You don't ask.", "It's zoned for clowns.", "There were nine yesterday. I'd check the closets."],
  body: ["He's not on the lease.", "That's a rug. A heavy rug. With shoes.", "Previous owner. Very attached to the place."],
  raccoons: ["They vote in this district.", "They're quieter than children, and one of them has a knife, so be polite.", "The big one is called Steven. He handles the utilities."],
  gator: ["Water feature.", "She only bites the plumber.", "It's a big tub. There's room for both of you."],
  shrine: ["It's to a weatherman. Channel 6. He was right one time.", "Don't blow them out. I'm serious. I'm so serious.", "Religious exemption. You save on property tax."],
  safe: ["Locked. Nobody has the code. Well, one guy did.", "It's ticking? No. That's the pipes. Safes don't tick.", "That stays. We tried. Four men and a truck."],
  karaoke: ["It has one song. You'll hate it, and then you'll love it.", "We cut the power in March.", "Entertainment center!"],
  ghost: ["That's Doris. She's in the deed.", "She only screams on weekdays.", "Think of her as a very cold roommate."],
};
/** people who want to buy, and what they want. w: only if the home has it. k: how much of the value they pay */
export const BUYERS = [
  { n: 'A tired dentist', t: "It's quiet? I don't care about the rest.", k: 1.02 }, { n: 'Two newlyweds', t: "We love it! We'd love anything! We've been awake for three days!", k: 1.1 }, { n: 'A flipper named Todd', t: 'I do forty of these a week. Take it or cry.', k: 0.86 },
  { n: 'A widow', t: 'My fourth husband would have hated it. Perfect.', k: 1.12 }, { n: 'A man in a hat', t: "I don't need to see inside. I need to not be seen outside.", k: 1.18 }, { n: 'A retired stuntman', t: 'Are the stairs hard? How hard?', k: 1.06 },
  { n: 'A yoga collective', t: 'There are nineteen of us. We breathe loudly.', k: 1.08 }, { n: 'A divorced magician', t: 'I need closets. Do not ask what happened to Linda.', k: 1.05 }, { n: 'A podcaster', t: "Is it a safe neighborhood? No? Even better.", k: 1.04 },
  { n: 'Paranormal Tonight', t: "Is Doris still there? Please say Doris is still there.", k: 1.45, w: 'ghost' }, { n: 'Swamp Dad', t: 'I heard there\'s a gator. My kids need a role model.', k: 1.4, w: 'gator' }, { n: 'Clown college', t: 'Honk. That means we accept the clowns as they are.', k: 1.42, w: 'clowns' },
  { n: 'Murder Mondays Podcast', t: 'You did NOT clean up the rug, right?', k: 1.5, w: 'body' }, { n: 'A professor of trash', t: "Don't move anything. This is the best site I've seen in years.", k: 1.36, w: 'trash' }, { n: 'Raccoon rescue', t: 'We want the raccoons. The house is fine too.', k: 1.38, w: 'raccoons' },
  { n: 'Channel 6 fan club', t: 'He was right about the hail. HE WAS RIGHT.', k: 1.4, w: 'shrine' }, { n: 'A man called Fumes', t: 'The kitchen. Tell me about the kitchen. Slowly.', k: 1.45, w: 'cook' }, { n: 'A gentle botanist', t: 'I can smell it from the street. I mean the garden.', k: 1.4, w: 'grow' }, { n: 'A spiritual investor', t: 'I would like three followers and a sun porch.', k: 1.42, w: 'cult' },
];
/** listen closely */
export const FEDS = [{ n: 'A normal couple', t: 'We are a normal couple. Where do you keep the crime?', k: 1.3 }, { n: 'Dave Citizen', t: 'I love this home, fellow home owner. Speak into my hat.', k: 1.34 }, { n: 'A plumber', t: 'I am here about the pipes. I also want to buy it. I am a plumber.', k: 1.28 }];
/** pay: share of the usual rent. rough: what they do to the walls */
export const TENANTS = [
  { n: 'A retired hitman', t: 'Quiet. Tidy. Asks where you sleep.', pay: 1, rough: 0.004, ev: ["Somebody rang the bell. It's handled. You need a new doormat.", "I fixed the drain. It was an eye. Not my work."] },
  { n: 'Four DJs', t: 'They promise to take turns.', pay: 1.5, rough: 0.02, ev: ["The walls fell down a little at the drop.", "Is it okay if the kitchen is a fog machine now?"] },
  { n: 'A man who sells knives', t: 'Door to door. There are no more doors.', pay: 1.15, rough: 0.012, ev: ["Quick question, how much of the wall is the good wall?", "I demonstrated something on the sofa."] },
  { n: 'A TV weatherman', t: 'Cries when it rains.', pay: 1.25, rough: 0.008, ev: ["There are candles outside and people singing my name.", "I said sunny. It was not sunny. I broke the bath."] },
  { n: 'Six snakes and Paul', t: 'Paul pays. The snakes decide.', pay: 1.35, rough: 0.014, ev: ["Five snakes and Paul. Please don't sit down when you visit.", "One of them is in the wall and she's an influencer."] },
  { n: 'A former child star', t: 'You do know him. No, think. Think!', pay: 1.4, rough: 0.016, ev: ["I did the catchphrase and punched a hole in the ceiling.", "The fans found me. Fan. The fan found me. He's in the garden."] },
  { n: 'A nun, probably', t: 'Pays in cash. So much cash.', pay: 1.7, rough: 0.01, risk: 1, ev: ["If a man asks for Sister Tony, I moved.", "The Lord provided a second safe. Could you not open it?"] },
];
export const DORIS = ["That's what you're wearing? To my house?", 'I died in that kitchen. It was the shrimp. Never trust shrimp.', "You have the hands of a thief and the posture of a shrimp.", "My husband hid money in this wall. Then I hid my husband.", 'Boo. Sorry. Contract.', "Forty years I kept this floor clean. Forty years. Look at you. Look at your shoes."];
export const FOUND = ['a love letter. It is mostly threats', 'a jar of teeth. Some of them match', "a wedding ring, and a finger that isn't using it", 'a tape labeled "DO NOT". That is all it says', 'a tiny door. You close it again'];
