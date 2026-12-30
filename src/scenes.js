// What gets said face to face, and what your answers are worth.
import { spots } from './city.js';
import { money } from './util.js';

const cut = (n) => ({ tag: `+${money(n)}`, go: (D) => { D.J.cut = n; } }), rep = (n) => ({ tag: 'Respect', go: (D) => { D.G.respect(n); } }), fam = (who, n = 1) => ({ tag: 'Trust', go: (D) => { D.G.save.fam[who] += n; } });
const rage = { tag: 'Rampage', go: (D) => { D.G.sim.rage = 1; } }, vest = { tag: 'Armor', go: (D) => { D.G.sim.player.armor = 100; } }, gun = (k, n, tag) => ({ tag, go: (D) => { D.G.gun(k, n); } });
/** an answer: what you say, what it is worth, what they say back */
const A = (t, fx, reply, mood = 'smirk', mine = 'smirk') => ({ t, tag: fx?.tag, mood: mine, go: async (D) => { fx?.go(D); await D.say('you', reply, { mood }); } });

/* ---------- job briefings: [line, mood, pose], then your answer, then the last word ----------
   The story, so that every line agrees with it: your cousin Rae drove for Lou. The Baron owns the police, the docks and every shop's
   protection money. His bookkeeper wanted out, Rae was going to drive her, and the Baron had Rae's brakes cut. Nobody told you. */
export const BRIEF = {
  noodles: { in: [["So you're the cousin. You have Rae's face when you're hungry.", 'tired', 'cross'], ["Teo called me before he met you. He sounded happy. That was the last time.", 'sad', 'cross', 'first'], ["Three boxes, three addresses. The soup is real. What's under the soup isn't your business.", 'cold']],
    ask: [A("Where's Rae?", fam('lou'), "Do this right and we'll talk about Rae. Not before.", 'sad', 'worry'), A("I'd want extra for not asking.", cut(50), "Fifty more. And now you've stopped asking.", 'tired'), A("I won't drop anything.", rep(2), 'Rae never did either. Go on.', 'smirk', 'cold')], out: ["Red Pico, out front. They're waiting, and they aren't patient people.", 'flat'] },
  borrowed: { in: [["You're the new driver! Lou does soup. I do cars. You'll have more fun with me.", 'laugh', 'up'], ["There's a yellow Vantage parked on Ocean Strip. It belongs to the Baron's surgeon, and I have a buyer for tonight.", 'smirk']],
    ask: [A("Who's the Baron?", fam('vin'), "He owns this city. The cops, the docks, everybody's rent. So let's start with his doctor's car.", 'smirk', 'think'), A('Pay me something up front.', cut(100), 'A hundred now. The rest depends on how it looks when I get it.', 'worry', 'cold'), A('Give me ten minutes.', rep(3), "That's what Rae used to say. Go, go!", 'warm')], out: ['It has a tracker, so the cops will be on you fast. Lose them before you come here. And watch the paint.', 'worry'] },
  review: { in: [['The Baron wants forty percent of this place. My cook told his boys no, so they broke his jaw.', 'angry', 'cross'], ["They're outside the laundry right now. They think it's finished.", 'cold']],
    ask: [A('How is he?', fam('lou'), "His jaw is wired shut for two months. He's twenty-three.", 'sad', 'worry'), A('This one costs extra.', cut(100), "A hundred. I would've paid two.", 'cold'), A("It's not finished.", rage, "No. It isn't. Hold on to that.", 'cold', 'angry')], out: ['Use your hands. I want them to remember it.', 'cold'] },
  coast: { in: [["I'm Dice. This is my club. Lou says you can drive, and Lou never says anything nice.", 'smirk'], ["I run a race on the strip. Three regulars, one lap. A thousand if you're first.", 'warm']],
    ask: [A('Make it worth my evening.', cut(250), "Another two-fifty, then. I like people who know what they're worth.", 'smirk'), A('Did Rae ever race for you?', fam('dice'), 'Every Friday. She beat all of them and never once bragged about it. I miss her.', 'sad', 'think'), A('Tell them to stay home.', rep(3), "I'll pass that along. Word for word.", 'laugh', 'cold')], out: ['Through every gate, and first over the line. Go on, darling. Show me.', 'smirk'] },
  bullion: { in: [['Every shop in this city pays the Baron, and it all goes in one truck. Same loop, every day.', 'angry', 'up'], ['I welded a steel beam to the front of a Hauler. You hit that truck until the doors give.', 'laugh']],
    ask: [A('Will it hold?', vest, "The Hauler will. You might not. Here, put this on.", 'worry'), A('I want a bigger share.', cut(200), "Two hundred more. That's coming out of my rent, you know.", 'worry', 'cold'), A("He'll come after you for this.", fam('vin'), "He came after Rae. I checked her brakes the week before. They were fine, kid. They were perfect.", 'sad', 'worry')], out: ["Grab the bags fast. Half the police eat from that truck, and they'll all come running.", 'cold'] },
  turf: { in: [["I should have told you sooner. Rae is dead. Somebody cut her brakes.", 'sad'], ["Eight of the Baron's men in the container yard. They did it, and last night they laughed about it in my bar.", 'cold', 'cross']],
    ask: [A('Why her?', rage, "The Baron's bookkeeper wanted out. Rae was going to drive her. He got to the car first.", 'sad', 'worry'), A('Eight is fine.', rep(4), "Eight is a lot. Stay behind the containers. Don't be brave out in the open.", 'worry', 'cold'), A('I need a better gun.', gun('smg', 60, 'SMG'), "Under the rice. It was Rae's. She never had to use it.", 'tired')], out: ["Don't leave anyone who can call him.", 'angry'] },
  toohot: { in: [["The Baron's bookkeeper is in my cellar. Rae died trying to get her out. Tonight we finish it.", 'cold', 'cross'], ['I need every cop in the city looking at you while she leaves. Three stars, and keep them there.', 'smirk']],
    ask: [A('What does she know?', fam('dice'), "Every bribe, every name, every account. Without her he can't pay anybody.", 'smirk', 'think'), A('A hundred a star.', cut(300), "Three hundred. Done. I would've gone higher.", 'smirk', 'cold'), A('Rae would want it loud.', rep(4), 'She would. So make it loud.', 'warm')], out: ["My Bastion is outside. It's armored. Drive it like you hate it.", 'warm'] },
  baron: { in: [["He's running! No books, no cops, nobody left to pay. Two escort cars and a black Bastion.", 'worry', 'up'], ['If he gets out of the city, he comes back with an army. It has to be right now.', 'cold']],
    ask: [A('This is for Rae.', rage, "For Rae. Yeah. Don't let him talk his way out.", 'sad', 'cold'), A("What's he carrying?", cut(500), 'One suitcase. Whatever is in it, five hundred extra is yours.', 'smirk'), A('Then the city is mine.', rep(5), "It belongs to whoever is left standing. So stay standing.", 'worry', 'angry')], out: ['Take the Brawler. Stop the car, then finish it.', 'angry'] },
};
/** run one briefing. The answer sticks, so a retry goes straight back to work */
export async function brief(G, J, npc) {
  const B = BRIEF[J.def.id], W = J.who, D = await G.talkTo({ who: W.id, name: W.name, c: W.c, npc, place: W.id === 'vin' ? 'chop' : null }); D.J = J; for (const [t, mood, pose, key] of B.in) if (!key || G.save.seen[key]) await D.say('you', t, { mood, pose, keep: true }); await D.ask(B.ask); await D.say('you', B.out[0], { mood: B.out[1] }); await D.end();
}
/** nothing on the job board, just a chat */
export async function idle(G, W, npc, line) { const D = await G.talkTo({ who: W.id, name: W.name, c: W.c, npc, place: W.id === 'vin' ? 'chop' : null }); await D.say('you', line, { mood: { lou: 'tired', vin: 'laugh', dice: 'smirk' }[W.id], pose: { lou: 'cross', vin: 'up', dice: 'stand' }[W.id] }); await D.end(); }

/* ---------- the story's big moments ---------- */
/** the first minute: Rae's friend Teo, a bag, and somebody else's car coming down the road */
export async function meet(G, npc) {
  const D = await G.talkTo({ who: 'teo', name: 'Teo', c: '#9fc3d8', npc, me: true }), S = G.scene, P = G.sim.player; D.ui.film(true); if (D.live) S.picture('sky', { x: P.x + 40, z: P.z - 30, up: 30, tilt: -2.6, h: -2.3, sharp: true, k: 1.05 });
  D.ui.title('Dopa City'); await D.say('me', 'My cousin Rae drove for people in this city. Six weeks ago she stopped calling.', { mood: 'cold', shot: D.live ? 'low' : null, pic: 'sky' }); D.ui.film(false);
  await D.say('you', "You've got her eyes. I'm Teo. I load the trucks here. Rae drove them.", { mood: 'worry', shot: 'mid' }); await D.say('you', "This is her bag. She said, if anybody ever comes asking, it's theirs.", { mood: 'sad', shot: 'close' });
  await D.ask([A('Where is she?', null, "I don't know. The people who do know won't say it out loud.", 'sad', 'worry'), A("What's in it?", null, "Her phone. And my gun, because I don't like how today feels.", 'worry', 'think'), A("Why are you shaking?", null, "You're the second one to ask about her this week. The first one had a badge.", 'scared', 'cold')], { mood: 'worry' });
  await D.say('you', 'Go see Lou at the noodle bar. She knows... Shit. Whose car is that?', { mood: 'scared', shot: 'tight', pose: 'up' }); await D.end();
}
/** the Baron, on his knees. Resolves to 'kill' or 'deal' */
export async function mercy(G, npc) {
  const D = await G.talkTo({ who: 'baron', name: 'The Baron', c: '#e9e2d4', npc, light: 'wreck' }); let out = 'kill'; if (D.live) G.scene.stars.you.blood(0.8); await D.say('you', 'Wait. Wait. How much do you want?', { mood: 'scared', pose: 'up', shot: 'mid' });
  await D.ask([{ t: 'Nothing.', tag: 'Finish him', mood: 'cold', go: async () => { await D.say('you', "You deliver soup. You can't just...", { mood: 'shock', shot: 'tight' }); out = 'kill'; } }, { t: 'The suitcase. And you leave tonight.', tag: '+$5,000', mood: 'smirk', go: async () => { await D.say('you', "Take it! I'm gone. You'll never hear my name again.", { mood: 'scared', pose: 'up' }); await D.say('me', 'Nobody will.', { mood: 'cold' }); out = 'deal'; } }, { t: 'Why Rae?', mood: 'angry', go: async () => { await D.say('you', 'She picked the wrong passenger. It was one phone call. I went to lunch after.', { mood: 'cold', shot: 'tight' }); return 'again'; } }], { mood: 'scared' });
  await D.end(); return out;
}
export async function ending(G, spared) {
  const D = await G.talkTo({ who: 'vin', name: 'Vin', c: '#ffa53a', at: { x: spots.vin[0], z: spots.vin[1] }, light: 'chop' }); D.ui.film(true); await D.say('you', spared ? 'My guy at the harbor watched him get on the boat. No suitcase, one shoe. He was crying!' : "It's all over the police radio. They don't know who to call, kid. There's nobody left to call!", { mood: 'laugh', pose: 'up', shot: 'mid' });
  await D.recast('dice', 'Dice', '#4fd6c4', { room: 'club', dx: 3.1, dz: 3.4 }); await D.say('you', "His table was booked until New Year. I put your name on it.", { mood: 'smirk', pose: 'cross', shot: 'mid' });
  await D.recast('lou', 'Lou', '#ff8f6b', { room: 'noodle', dx: -0.6, dz: -2.45 }); await D.say('you', "Rae would have yelled at both of us for this. Then she'd have asked what it paid.", { mood: 'sad', shot: 'mid' }); await D.say('you', 'So. What do I call you now?', { mood: 'warm', shot: 'close' });
  await D.ask([{ t: 'Boss.', tag: 'Respect', go: async () => { G.respect(10); G.save.called = 'Boss'; await D.say('you', 'Boss. All right. I can live with that.', { mood: 'smirk' }); } }, { t: "Rae's cousin.", tag: 'Trust', mood: 'warm', go: async () => { G.save.fam.lou += 2; G.save.called = "Rae's cousin"; await D.say('you', "Good. Sit down. You haven't eaten.", { mood: 'warm' }); } }, { t: 'Just pay me.', tag: '+$1,000', mood: 'cold', go: async () => { G.earn(1000, null, true); G.save.called = 'Nobody'; await D.say('you', "That's her. That's exactly what she'd say.", { mood: 'laugh' }); } }]);
  await D.say('me', 'Rae used to say this city never gives you anything.', { mood: 'cold', shot: 'mid' }); await D.say('me', 'She was right. You have to take it.', { mood: 'smirk', shot: 'close' }); D.ui.film(false); await D.end();
}
