// What the street says. Keep every line under about 40 characters: it has to fit in a bubble and be read at a run.
// Moods: rude, nervous, friendly, tough, drunk, posh. `any` is mixed in with whatever the mood has.
export const MOODS = ['rude', 'rude', 'rude', 'nervous', 'nervous', 'friendly', 'friendly', 'tough', 'tough', 'drunk', 'posh'];

export const SAY = {
  pass: {
    any: ['This city smells like piss and money.', 'Nice jacket. Whose is it?', 'You lost?', "It's too hot for this shit.", 'My landlord can choke.'],
    rude: ['The fuck are you looking at?', 'Move it, dipshit.', 'Nice face. Shame about it.', 'Oh great. Another asshole.', "Walk faster or don't walk.", 'Did you get dressed in the dark?', 'Keep staring, see what happens.', 'You walk like you owe money.'],
    nervous: ["I don't have any cash. Just saying.", 'Please keep walking. Please.', "I'm not looking at you.", 'Oh god. Oh no. Hi.', 'My therapist said go outside. Idiot.', 'Is it always this shooty here?'],
    friendly: ['Hey! Love the hair.', 'Try the noodles. Skip the meat.', 'Morning! Or whatever it is.', 'You look like trouble. I like it.', "Stay safe, yeah? It's a shithole.", 'Hey, you dropped your dignity. Kidding!'],
    tough: ['Wrong block, sweetheart.', "I've buried bigger.", 'Got a problem? Want one?', "You're brave. Or fucking stupid.", 'Eyes front.'],
    drunk: ['I love you. Who are you?', "I'm not drunk. The street's drunk.", 'Hold this. Wait, hold what?', "I pissed on a cop car! It's still wet!", 'Shhh. The pigeons are listening.', "Where's my other shoe?"],
    posh: ["I'm on the board. Of everything.", 'Do not breathe on the suit.', "I've paid more for parking.", 'Security? Where is security?', 'How rustic. A criminal.'],
  },
  known: { any: ["It's them. Don't stare.", 'Heard what you did. Fuck me.', 'My cousin wants to work for you.', "I didn't see a damn thing.", 'You need anything, you ask.'] },
  boss: { any: ['Boss.', 'The whole city is yours, boss.', 'I named my dog after you.', 'Whoever it was, they deserved it.', "Fuck the mayor. You've got my vote."] },
  bump: { any: ['Watch it!', 'Ow! What the fuck?', "I'm walking here, asshole!", 'Use your fucking eyes!'], nervous: ['Sorry! Sorry. Sorry.', 'My fault! Totally mine!'], tough: ['Do that again. Please.', "You just used up your one."], drunk: ['Are we dancing?', 'Whoa. Did you see that wall?'], posh: ['That was Italian!', "You'll hear from my lawyer."] },
  carnear: { any: ['Learn to drive, asshole!', 'Holy fucking shit!', 'There are PEOPLE here!', "I'll have your plates, dickhead!", 'Nice driving, grandma!'], drunk: ['Again! Do it again!'] },
  crash: { any: ['My car! You fucking animal!', 'Are you blind or just stupid?', "I just paid that off!", "You're paying for that, shithead!", 'Who gave you a licence?!'] },
  jacked: { any: ["That's my fucking car!", 'Not again! That is twice this week!', "There's a baby seat! No baby! But still!", 'Fine! The brakes are shit anyway!', "I hope it stalls, you prick!"] },
  hit: { any: ['Ow! Fuck!', 'What is wrong with you?!', 'My nose! My fucking nose!', 'Help! Somebody! Anybody!', "I'll sue! I'll fucking sue!"] },
  body: { any: ['Is that guy dead?', 'Oh fuck. Oh fuck, oh fuck.', "That's a lot of blood.", "I'm gonna be sick.", 'So... is anyone taking his shoes?', 'Nope. Nope. Nope.'], tough: ['Seen worse. Not today, though.'], posh: ['Somebody should clean that up.'], drunk: ["He's sleeping. Shhh.", 'Get up, buddy. Buddy?'] },
  film: { any: ['This is going online RIGHT now.', 'Do something crazy! I am live!', 'Oh, this is so many views.'] },
  blood: { any: ['Is that... your blood?', 'You got a little something. Everywhere.', 'Jesus. Rough day at work?', "That won't come out, you know."] },
  wanted: { any: ["They're over here, officer!", 'You are so fucked.', "Don't stand near me!", 'Run, you idiot!', "I'm not a witness! I'm not!"] },
  rain: { any: ['Of course it rains. Of fucking course.', "I'm soaked to the arse."] },
  phone: { any: ['No, YOU hang up. No. Seriously. Bye.', 'I told him: cash, or your knees.', "Mum, I'm fine. Those are fireworks.", 'He left me for his dentist!', "I can't talk, I'm at a funeral.", "Is it legal? What's legal?", 'Tell her the goat is dead.', "It burns when I... I'll call back."], posh: ['Sell it. Sell her, too. The boat.', 'Then fire his whole family.'] },
  smoke: { any: ["Quitting tomorrow.", 'Got a light? No? Useless.'] },
  robbed: { any: ['You already took everything!', "I've got lint. Want lint?", 'Again? Fuck me, get a job!'] },
  comply: { any: ['Okay! Okay! Take it!', 'Jesus, here! Here!', "It's all I've got, I swear!", 'Fuck! Fine! Take it!'], nervous: ["Don't kill me, I have a cat!", 'Take it! Take my shoes!', "I think I've peed. Take it."], rude: ['Hope you choke on it.', 'Buy yourself a personality.'], tough: ["Enjoy it. I'll remember you."], friendly: ['You could have just asked!'], drunk: ['Is this a tip? Do I tip you?'], posh: ["It's a card. Do you take card?", 'Fine. I make that in a minute.'] },
  refuse: { any: ['No. Fuck off.', "You haven't got the balls."], rude: ['Rob these nuts.', 'Get a job, you sack of shit.', 'With that haircut? No.'], tough: ['Make me.', 'I will feed you that hand.'], posh: ["Don't be absurd.", 'Do you know who I am?'], friendly: ["Aw, no thanks!"], drunk: ["Can't rob me. I'm invisible."], nervous: ['I... no? Is no okay?'] },
  thought: { any: ["Yeah. That's what I thought.", 'All mouth. Pathetic.', 'Run along, big man.'] },
  fight: { any: ['Wrong one, bitch!', 'Oh, you want to go?!', "I've been waiting for this all day!", 'Come here, you little shit!'] },
  gun: { any: ['Mine is bigger, asshole!', 'Surprise, motherfucker!', 'Everybody in this city is armed, dumbass!'] },
  run: { any: ['Nope! Fuck this!', 'HELP! THIEF! MURDERER!', "You'll never take me alive!", 'AAAAAAH!'] },
  after: { any: ["I'm telling everyone!", 'Worst. City. Ever.', 'I hate it here!', 'I hope you get crabs!', 'My wife is going to kill me!'] },
  beg: { any: ["Please! I've got kids! Two! Three!", "I'll do anything! Not that!", 'Not the face! It pays my rent!', "I'm nobody! Ask anyone!"], tough: ['Alright. Alright! We are cool.'], posh: ["I'll wire you money! Name it!"], drunk: ["I'm so sober now."] },
  snitch: { any: ["There's a stash! I'll show you! Map!", 'Okay! I know where something is!', "I'll tell you where he hides it!"] },
  tribute: { any: ["Here! We're good, right? Right?", 'Take it. For the... protection.', 'Consider it a gift, you maniac.'] },
  witness: { any: ['Oh shit, a robbery!', "I'm not getting involved.", 'Somebody call somebody!', 'In broad daylight? Classy.', 'Get his watch too!'] },
  swing: { any: ["That's for my sister!", 'Say it again! SAY IT AGAIN!'] },
};
export const ME = {
  rob: ['Wallet. Now.', 'Empty your pockets, fucker.', 'Cash. Quick. Smile.', "This is a robbery. You're doing great.", "Everything you've got."],
  threat: ['Look at me again. I dare you.', "I'll wear your teeth.", 'You know who I am?', 'Kneecaps. Left or right?', "I've had a very bad day."],
  push: ['Did I fucking stutter?', 'Last chance, hero.', 'Wallet, or teeth. Pick.', 'Say no one more time.'],
  warn: ['The next one has your name on it.', 'Oops. Missed. Want me to try again?', 'That was the polite bullet.', 'I only miss once.'],
  exec: ['Anybody else?', 'Told you.', 'And that was me being nice.', 'Clean that up.'],
  grab: ['You and me are going for a walk.', 'Congratulations. You are a shield.', 'Stay close. Closer.', "Don't take it personally."],
  grabcop: ['Badge first, handsome.', 'Tell your friends to be nice.', "Now you're MY partner."],
  breach: ['Oh, come ON!', 'Well. Shit.', 'So much for diplomacy.'],
  heist: ['Nobody be a hero!', 'Hands! Up! You know the drill!', 'This is a robbery. Five stars if you behave.', "Everybody down! Not you, grandma. Fine, you too."],
  high: ['Oh, that is GOOD.', 'I can hear colours.', 'Woo! Fuck! Woo!', 'Hello, old friend.'],
  low: ['Oh no. Oh no, here it comes.', 'I want to lie down. Forever.', 'Everything is too loud.'],
};
/** two strangers, taking turns */
export const CHATS = [
  ['He said it was a kidney stone.', 'And?', 'It was a bullet, Karen.'], ["I'm thinking of getting out of crime.", "You're a barista.", 'Exactly.'], ['Did you hear about Tony?', 'Which Tony?', 'There are fewer now.'], ['How much for the TV?', 'Is it hot?', "It's a TV. It gets warm."],
  ['I stopped drinking.', 'Since when?', 'Breakfast.'], ['Do you ever feel watched?', 'From above?', 'At an angle, yeah.'], ['My ex moved in next door.', 'Oh shit.', 'With my other ex.'], ['They found a finger in my soup.', 'Lou\'s place?', 'Extra dollar, too.'], ["You still owe me fifty.", 'I owe a lot of people.', "I'm the one with a bat."], ['Rent went up again.', "There's a hole in your roof.", "'Open plan', he said."],
];
/** these ones end with a punch */
export const ROWS = [['You slept with my brother!', 'Which one?', 'BOTH?!'], ['You scratched my car!', 'You scratched my LIFE!', "That's it!"], ['Say that to my face.', 'I am. That is your face?', 'Right, come here!']];

/** people with a job, a corner or a cause. Each has its own voice */
export const WORK = {
  vendor: ["Hot dogs! Don't ask what kind of hot!", 'Get your meat before it gets you!', 'Buy something or fuck off, chief.', 'Fresh today! Today-ish!', 'Health inspector? Never met the man. Buried him.', 'Extra onions, extra sorry.'],
  worker: ["I'm on break. I'm always on break.", 'Mind the hole. We lost Dave.', 'Union says I can call you a prick.', "Eight guys, one shovel. That's the job.", 'Hard hat area, dickhead!', "Boss wants it by Friday. Didn't say which."],
  busker: ["This one's about my divorce!", "Any requests? No? Fuck you too!", 'Tips are love! Love is rent!', 'I opened for nobody!'],
  beggar: ['Spare some change, killer?', 'I used to be a dentist!', "God bless. Or don't. I'm not picky.", "It's for booze. I respect you too much to lie."],
  dealer: ['Red? Blue? Wake-up? Shut-up?', "First one's not free. It's a recession.", "You a cop? You have to tell me. You don't? Shit.", 'This stuff will let you see God. He owes me money.'],
  corner: ['Hey, big spender.', "Is that a gun, or are you happy to see me?", "I don't bite. That's extra.", 'Long, hard night, sugar?', 'So... do you drive stick?', "Rates go up when I'm wet. I mean the rain.", 'I do birthdays. And parole hearings.', "Lonely? I take cash, card and secrets.", "Don't be shy. I've seen smaller. Cars.", 'Come here often? You could.', 'My safe word is \'exact change\'.', 'Relax. Nobody lasts long on this corner.', "Honey, I've had harder nights than you.", 'I give a discount for clean socks.', 'Eyes up here. Wallet out there.'],
  corner_bump: ['Buy me dinner first!', 'Ooh. At least ask my name.', 'Watch the fur, tiger!'], corner_comply: ["Fine! But I'm faking it.", 'Cash first? You ARE a gentleman.', "Take it. That's the fastest anyone finished."], corner_refuse: ["You couldn't afford to rob me.", 'Sugar, I charge double for rough talk.', "Is that all you've got? They all say no."], corner_beg: ["Easy, tiger! Easy! I bruise!", 'Okay! You like it rough. Noted!'], corner_after: ["You didn't even kiss me goodbye!", 'One star! Would not recommend!'], corner_blood: ['Ooh, messy. Want a towel, sugar?'], corner_carnear: ['Park it, then we can talk!'],
  whisper: ['Closer. Closer. Okay, that is my foot.', "That's all you get for forty, sugar.", 'Best forty you ever spent standing up.', "There. Didn't hurt a bit, did it?"],
  thug: ['This is our block, bitch.', 'You lost, or stupid?', 'Keep walking while you still can.', 'The Baron says hi. He says it with bullets.', "What're you looking at? Huh? HUH?"],
  beat: ["Keep moving. I'm three hours from my pension.", "Don't make me write something down.", 'I can smell the warrants on you.', "Nothing to see. I checked. I didn't look.", 'I shot a mailbox once. It had a tone.'],
  tourist: ['Excuse me! Is this the safe part?', 'Honey, take my picture with the criminal!', "The brochure didn't mention the blood.", 'Everything here is so... stabby!', 'Which way to the beach? Why are you laughing?'],
  jogger: ['On your left, shitbag!', "Can't stop! Heart rate!", 'Four miles! Zero friends!', 'Move! Personal best!'],
  preacher: ['The end is nigh! Tuesday, probably!', 'Repent, you horny bastards!', 'The pigeons are spies! SPIES!', 'I have seen Hell! It has better parking!'],
  muscle: ['Do you even lift, bro? DO YOU?', 'Feel that. FEEL IT. Okay stop.', 'Leg day is a government lie.', "I ate eleven eggs. I'm ANGRY.", "Shirts? Shirts are for cowards.", 'My veins have veins, bro.'], muscle_refuse: ['Bro. BRO. No.', "I'll fold you like laundry."], muscle_comply: ['Not the protein money!', 'Bro! My gains!'],
  party: ["WOOO! Whose birthday is it?!", "I've lost a shoe. And Kevin.", 'We are SO getting arrested!', "I'm not drunk, you're blurry!", 'Hold my hair. No, HOLD it.', 'Kiss the bride! I dunno, find one!'], party_refuse: ['Ew. No. This is VINTAGE.', 'Rob Kevin! Kevin has money!'], party_comply: ["It's all in fives! Don't ask!", 'Take it! I puked in it!'],
  surf: ['Water\'s warm. Too warm. Weird warm.', 'Saw a shark. It looked depressed.', 'Sun, sand, and one dead guy. Classic.', 'You\'re blocking my sun, killer.'],
  swim: ['Eyes up here, tourist.', 'Two mojitos and a small crime, please.', "That's not sunscreen. Don't ask.", 'Sand. Everywhere. EVERYWHERE.'],
  camo: ["You can't see me.", 'They put trackers in the noodles.', 'Six years of beans, buried. Ask me where.', 'I trained for this. In my mum\'s garage.', "Government's just a gang with parking."], camo_refuse: ['I have been WAITING for this!', "Molon labe, motherfucker."], camo_comply: ['Fine! You\'re on my list now!'],
  biker: ['Touch the bike, lose the hand.', "Loud pipes save lives. Fuck your sleep.", 'I got shot once. Tickled.', 'Nice wheels. For a child.', "That's not a stain. That's Gary."], biker_refuse: ["Adorable. Fuck off.", "I've passed bigger than you."], biker_comply: ['Alright. Ballsy. Take it.'],
  loud: ["I'm on HOLIDAY, bitch!", "Is this shirt too much? It's not enough!", "Where's the bar? Where's MY WIFE?", 'I can\'t feel my forehead!', 'All inclusive, my arse!'],
  punk: ['Eat the rich! They taste like shit!', 'Nice jacket. Did your mum pick it?', "Fuck you, fuck him, fuck that tree.", 'My band\'s called Tax Fraud.', 'No gods, no masters, got a light?'], punk_refuse: ['Rob a bank, class traitor!', "Property's theft! And so are you!"], punk_comply: ['Take it! Money\'s fake anyway!'],
  // what they say when you deal with them
  sold: ['Pleasure. No refunds.', "Don't chew. Just swallow.", 'Best decision you made today. Low bar.'], high: ["Atta boy. Don't operate a crane.", 'Give it ten seconds. Then run.', "If your teeth hum, that's normal."], tip: ["You didn't hear it from me.", 'Marked it on your map. Now shoo.', 'Go before somebody else does.'], thanks: ["You're alright. I'll tell the pigeons.", 'Finally! A patron of the arts!', "I'd hug you, but the lice."], freeze: ['HEY! Drop it! DROP IT!', 'Robbery? In front of ME?', 'Oh, for fuck\'s sake. FREEZE!'], turn: ['You touched one of ours!', 'Light this bitch up!', 'Oh you are SO dead!'],
};

/* ---------- robbing people the long way ---------- */
export const MUG = {
  stash: ['Okay! There is more in my sock!', 'Shit! Fine! The OTHER wallet!', 'My emergency money! This is the emergency!', "Jesus! Take my wife's too!"],
  map: ["I know where there's a package! Just stop!", "I'll tell you where they hide the good shit!", 'There is a stash! I will show you! On the map!'],
  empty: ["That's everything! I swear on my dog!", 'You already HAVE it all, you maniac!', 'I have a coupon! Do you want a coupon?!', 'I pissed myself. Happy?'],
  leg: ['MY KNEE! You absolute PRICK!', 'AAAH! Take it! Take it all!', "I needed that leg! It was my FAVOURITE!", 'Fuck! FUCK! Here! HERE!'],
};
export const HOSTAGE = {
  civ: ['I have a cat! Who will feed the cat?!', "Please. I'm a Capricorn.", "I'll do whatever you want! Not that! But most things!", 'Your breath smells like gunpowder.', "Not the hair! I just had it done!", 'Is this a prank? Where is the camera?'],
  cop: ["You're making a big mistake, son.", 'Two weeks from retirement. Two. Weeks.', "They don't pay me enough. They'll tell you that themselves.", 'Easy. EASY. I coach little league.'],
  gang: ["You're so fucking dead.", 'My boys will shoot right through me. They hate me!', "Okay, that's a good grip. Respect."],
  robbed: ['Back pocket! BACK pocket!', "It's in the jacket! Ow! The JACKET!", 'You could have just asked!'],
  hurt1: ['OW! My nose! My beautiful nose!', 'What the FUCK! I was cooperating!', 'They saw that! THEY SAW THAT!'],
  hurt2: ['MY ARM! WHERE IS MY ARM?!', 'AAAAH! GIVE THEM WHAT THEY WANT!', "THAT'S MY BOWLING ARM!"],
  hurt3: ["I'm cold. Why is it cold?", 'Tell my mother... tell her I was cool...', 'So much blood. Is that all mine?'],
  brave: ['You know what? Fuck this.', "I've done two weeks of karate.", 'One... two...', 'I am NOT dying today.'],
  broke: ['HA! KARATE, BITCH!', 'Get OFF me!', 'Not today, asshole!'],
  free: ["Oh God. Oh thank God. You're a good person. Kind of.", "I'm telling EVERYONE about this!", 'Running! I am running!', "I'll never leave the house again."], freehurt: ['Hospital! Where is the HOSPITAL?!', 'I need that arm back!', "I'm suing! I'm suing EVERYBODY!"],
  police: ['Let them go!', 'You have nowhere to run!', 'Nobody shoot! I said NOBODY!', "Put the gun down! Let's talk!", 'Hold your fire!', 'I have no shot!'],
  me: ["I've got a friend here. They're shy.", 'Here is how this works. You pay, they breathe.', "Let's talk about what this one is worth."], mecop: ["One of yours. Slightly used.", 'Blue looks good on my new shield.', "What's the going rate for a cop?"],
  deal: ['Pleasure doing business.', 'See? We can all be adults.', 'Leave it on the ground and back up.'], watch: ['Maybe you need motivation.', "You think I'm bluffing?", 'Listen closely. This is what no sounds like.'],
};
export const DRUG = {
  moss: ['Dude. DUDE. Look at my hands.', 'Why are we even fighting?', 'You have a really kind face.', 'Is anybody else SO hungry?', 'I love you, man. Robbing and all.'],
  eye: ['I WILL EAT YOUR FACE!', 'WHO LOOKED AT ME?!', 'EVERYBODY DIES!', 'I CAN SEE YOUR BONES!'],
  snow: ['I HAVE A BUSINESS IDEA!', 'WHY IS EVERYBODY SO SLOW?!', 'GO GO GO GO GO!', 'I CAN RUN HOME! I LIVE IN OHIO!'],
  jelly: ['The pavement is breathing!', 'Hello, tiny grandmother.', 'Get these lizards OFF me!', 'I am a beautiful lamp!', 'Dance with me, street lord!'],
  knock: ['Ooh. Bedtime.', 'Just five minutes, Mum...', 'I am so... so...', 'Wait, why is the floor...'],
};
export const HEIST = {
  hi: ['What do you need?', 'Touch it, you bought it.', 'Make it quick, I am on my break.'], bye: ['Look with your eyes.', 'Browse faster.', 'The door also works from the inside.'], bait: ['In the back? Give me a minute. Do not touch anything.', "I'll check. If something is missing, I know your face."], fence: ['Where did you... no. Do not tell me.', 'Beautiful. Still warm. I love it.'],
  where: ["It's 14 digits long! I keep it by the computer. Why?", 'My memory is shit. It lives on the shelf in the back.', 'Written inside my coat. Clever, no? Why are you smiling?'],
  warn: ['Hey! Staff only back there!', 'Can I HELP you?', 'Wrong door, buddy. Turn around.', 'You lost? The exit is THAT way.'], caught: ['THIEF! We got a fucking THIEF!', 'I KNEW it! I knew that face!', 'Hey! HEY! Hands where I can see them!'], junk: ['Old receipts', 'A sad sandwich', 'Somebody else\'s photo', 'Divorce papers', 'Half a password'],
  yes: ['Okay! Okay! Insurance covers it!', 'Take it all! I only work here!', "Please! I'm on minimum wage!", 'Not again. Third time this month.'], giveup: ["I'm not dying for eleven bucks an hour.", 'Gun is down! Gun is DOWN!'], fight: ['Not in MY shop!', 'Come on then, motherfucker!', 'I have been WAITING for this!'],
  brave: ['I can take them. I can take them.', 'Screw this!', 'I saw a video about this!', 'Somebody DO something! Fine, ME!'], dead: ['The button is dead! It is DEAD!', 'Why is nothing happening?!'],
  till: ['The register! Here! Take the coins too!', 'That is everything from today! And yesterday!'], code: ['Four, one, nine, seven! That is the code! PLEASE!', 'The safe! My birthday! I am a Leo!', 'I will tell you the code! Just stop waving that!'], extra: ['There is a second drawer! Under the first drawer!', 'My boss skims! It is behind the calendar!'], empty: ['There is nothing left! Look at me!', 'You have it ALL! Go home!'], guard: ['Take the bullets. I never liked them.', 'Here! Ammo! I am a painter really!'],
  dice: ['I saw it on the news. You looked thin. Well done.', 'Karat called me crying. Best call of my week.', 'Now THAT is shopping.'],
};
// The Golden Gator. DEAL: whoever runs the table you are sitting at, by what just happened to you
export const DEAL = {
  all: { hi: ['Welcome, moneybags.', 'Sit. Lose. Tip me.', 'Fresh meat!'], win: ['Beginner\'s luck.', 'Ugh. Fine.', 'Look at you!', 'Even a broken clock.'], lose: ['Ouch.', 'The house thanks you.', 'So close. Not really.', 'My kids need shoes anyway.'], big: ['HOLY SHIT!', 'Somebody call upstairs!', 'You are cut off! Kidding. Mostly.'], broke: ['Your pockets are crying.', 'We buy kidneys on Tuesdays.', 'Go rob somebody. I will wait.'], eye: ['Hands where I can see them.', 'Security is looking at you, hon.', 'What was that? What was THAT?'], roll: ['Come on, baby needs a boat!', 'Hot hands!'] },
  blackjack: { hi: ['Twenty-one. Even you can count that.', 'Place your bet, handsome mess.', 'Hit, stand, or cry.'], lose: ['Bust. Story of my marriage.', 'Dealer wins. Dealer does not get paid more.', 'Oof. That one hurt ME.'], win: ['Fine, take it.', 'You counting cards? You can count?'] },
  roulette: { hi: ['Red, black, regret.', 'Round and round it goes, there goes your rent.', 'Pick a number, honey.'], lose: ['Zero sympathy. Get it?', 'Wrong. Beautifully wrong.'], win: ['The ball likes you.', 'Lucky little shit.'] },
  dice: { hi: ['Throw the bones, big shot!', 'Dice are hot. So is the air con bill.', 'No spitting on the dice!'], lose: ['Seven out! Pay the ugly man!', 'Dead dice!'], win: ['WINNER! Shit, do it again!', 'Feed the shooter!'], roll: ['Again! AGAIN!', 'Baby needs a new liver!'] },
  poker: { hi: ['No crying on the felt.', 'Phones off, wallets out.', 'Big Earl farted. You have been warned.'], win: ['Ship it.', 'Nice hand. Horrible person.'], lose: ['Next hand.', 'You had THAT?'] },
  race: { hi: ['Six gators, one steak. Pick.', 'Number four ate my cousin. Good runner.', 'Fast money, slow reptiles.'], go: ['THEY ARE OFF!', 'RELEASE THE STEAK!', 'GO, YOU HANDBAGS!'], lose: ['That one is a handbag tomorrow.', 'He stopped for a nap. He does that.'], win: ['Look at that beautiful bastard swim!', 'Winner! Do not pet it.'] },
  wheel: { hi: ['Free spin! Nothing here is free!', 'Spin it, sugar.'], big: ['The CAR? Oh, I am getting fired.'] },
};
export const SCORE = {
  // people on the gaming floor, to nobody in particular
  floor: ['I am up two hundred! From minus nine thousand.', 'One more spin and I go home. I live here.', 'My wife thinks I am at church.', 'That machine looked at me first!', 'I bet the car. It was not my car.', 'Is it Tuesday? What MONTH is it?', 'The buffet gave me visions.', 'I can stop whenever I am broke.', 'Blow on my dice. No, not like that.', 'They comped my room. I lost my house.', 'I have a system! It is losing!', 'Somebody peed on machine six.', 'This is my kid\'s college. Go, college!', 'Do NOT touch my lucky machine, bitch.'],
  staff: ['Smile, they are watching.', 'No refunds. No bathroom. No hope.', 'My feet hurt in two languages.', 'Drinks are free. The hangover is extra.', 'Do not feed the gator. We feed the gator.'], bar: ['House special. Mostly petrol.', 'You look like you need two.', 'That one will take the paint off.', 'Drink up. Judgment goes first.'], cage: ['Clean money in, clean money out.', 'We do not ask. We REALLY do not ask.'], gator: ['*burp*', 'That was somebody\'s watch.', 'He likes you. Sprinkled.'],
  photo: ['Hey! No pictures!', 'Put the phone DOWN, tourist!'], thrown: ['Out! And stay out until I forget your face!', 'Nice try, Ansel fucking Adams. OUT!'],
  boss: ['We have a camera over every table, genius.', 'You know what we feed the gator? Guess.', 'My mother cheats better, and she is DEAD.'], fined: ['Pleasure. Cheat better next time.', 'Good. Now lose some honestly.'], joke: ['Ha! Balls on this one. Get back to your table.', 'You are lucky I am hungover.'], nojoke: ['Do I look like I am laughing?', 'That was not even a GOOD lie.'],
  // the job
  open: ['EVERYBODY ON THE FUCKING FLOOR!', 'NOBODY MOVES! THE HOUSE LOSES TONIGHT!'], power: ['Who turned off the lights?!', 'Not again. Did somebody pay the bill?', 'Nobody move! I hear chips!', 'Hello? I have a torch and a bad knee!'], back: ['Lights are back! Check the vault!', 'Power is up! Eyes open, people!'],
  jam: ['Drill is stuck! Fix it!', 'It is jammed! Kick the fucking thing!'], vault: ['Holy shit. Look at all that.', 'I could cry. I am crying.', 'Bag it! Bag ALL of it!'], full: ['I am full! Move!', 'Bags are packed! Go go go!'], second: ['Boss? There is ANOTHER pick-up crew out front.', 'Uh. Who are the guys out front, then?'], onto: ['Wait. You are not Jerry.', 'HEY! That is not the pick-up crew!'], run: ['The gator is OUT! THE GATOR IS OUT!', 'IT ATE GREG!', 'WHO LET HIM OUT?!'], mate: ['Watch the door!', 'Clear! Keep moving!', 'I love this job!'], matedown: ['Shit! They got one of ours!'],
  crewin: ['Copy.', 'Rolling.', 'Born ready.'], done: ['I just heard. The GATOR? You magnificent bastard.', 'They are saying aliens. Let them say aliens.', 'Every crook in this city just stood up straighter.'],
};
/** what the manager wants to know before he opens the vault. The first answer is the right one */
export const QUIZ = [
  ['You are early. Where is Jerry?', ['Kidney stones. He named them.', 'Who is Jerry?', 'Dead. Very dead.']],
  ['How many bags did we say?', ['As many as fit. Like every week.', 'Bags? What bags?', 'All of them. ALL of them.']],
  ['You boys usually use the front?', ['Loading dock is flooded. Again.', 'We love the carpet.', 'We are not boys, we are robbers. RECEIVERS.']],
  ['What is that smell?', ['The truck. Do not ask.', 'Fear?', 'Gunpowder. I mean cologne.']],
  ['Paperwork?', ['In the truck. Under a sandwich.', 'Paper is murder.', 'Here is a drawing of a horse.']],
  ['You are sweating.', ['You try wearing polyester in this heat.', 'Because I am nervous about the crime.', 'It is blood.']],
];
