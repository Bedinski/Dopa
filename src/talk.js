// What the street says. Three rules, because breaking them is how dialogue turns into noise:
//   1. A line is about something that is happening: you, the place, the hour, or whatever the speaker is busy with.
//   2. It is what that person would say. Nothing random, no joke that could come from anybody anywhere.
//   3. It fits in a bubble, 48 characters at most, and can be read at a run.
// A line may ask for its moment with tags in front: 'night,beach|Beach is better at night.' See src/moment.js.
// Moods: rude, nervous, friendly, tough, drunk, posh. `any` is mixed in with whatever the mood has.
export const MOODS = ['rude', 'rude', 'rude', 'nervous', 'nervous', 'friendly', 'friendly', 'tough', 'tough', 'drunk', 'posh'];

export const SAY = {
  /** you walk past, nothing much going on */
  pass: {
    any: [
      "rain|I should've brought a coat.", "rain|It's really coming down.", 'noon,dry,!inside|Ninety-five degrees out here.', 'day,dry|Too hot to argue with anybody.', "late|Nobody good is out at this hour.", 'late|Last bus left an hour ago.', "morning|I haven't even had coffee yet.", 'evening|Finally off work.',
      "mine|It's been quiet since you took this block.", 'mine,known|Your people walked my mom home last night.', 'rival|Careful. This block belongs to {crew}.', "rival|{crew} run this corner. Keep moving.",
    ],
    rude: ['What are you looking at?', "Move. I'm walking here.", 'Do I know you? No? Then fuck off.', "You're in my way.", 'Say something or keep walking.', 'nobody|Another one off the night bus.', "known|I know who you are. I don't care.", 'centre|Stand to the side. How hard is it?', "rain|Splash me and you're buying me shoes.", 'late|What do you want at this hour?'],
    nervous: ["I don't want any trouble.", "I don't have anything on me.", 'Sorry. You go first.', "I'm just walking home.", "late|I shouldn't have walked tonight.", 'armed|Please point that somewhere else.', 'old|I hate cutting through Old Town.', "known|I'm not looking. I swear.", 'docks|This part of town scares me.', "baron|The Baron's guys were just here."],
    friendly: ['morning|Morning.', 'evening|Evening.', 'How you doing?', 'day,dry|Good day for the beach.', 'rain|Stay dry, okay?', "day|Lou's place does a good lunch.", 'late|Get home safe.', "nobody|New here? It's not so bad.", 'known|Hey. Good to see you.', 'beach|Water looks good today.', 'park|I come here to clear my head.', 'dog|Can I pet your dog?'],
    tough: ["You don't want to stop here.", 'Wrong street, friend.', 'baron|This street pays the Baron.', "gone|Baron's gone. We watch this block now.", "armed|Mine's in my waistband. Think about it.", 'known|Respect. Now keep moving.', 'Eyes forward.', 'docks|You work here? No? Then move.', "nobody|I don't know your face."],
    drunk: ["I'm fine. I just need a wall.", 'late|They stopped serving me. Me!', 'night|One more, then I go home.', "day|It's five o'clock somewhere.", "morning|I haven't been to bed yet.", 'You got a car? I need a ride.', 'Which way is up? I live up.', 'rain|When did it start raining?', "known|I know you! You're... you're somebody."],
    posh: ['Careful with the suit.', "day|I'm late for a meeting.", "Don't touch me, please.", 'I knew I should have taken a cab.', 'night|My driver is two minutes away.', 'armed|I have a wallet. Be sensible.', 'known|We have a friend in common, I believe.', 'boss|If you need a lawyer, call my office.', 'old|I took a wrong turn.', 'centre|I own the fourteenth floor.'],
  },
  bump: { any: ['Hey! Watch it!', "Look where you're going!", 'Jesus, slow down!', 'You almost knocked me over!'], rude: ['Use your eyes, asshole!', 'Say sorry, then!'], nervous: ['Sorry! My fault.', "Sorry, sorry. I'm going."], tough: ['Do that again and see.', 'You got one of those. One.'], drunk: ['Whoa. Who pushed me?', 'Did we just meet?'], posh: ["That's a nine-hundred-dollar jacket!", 'Unbelievable.'], friendly: ['Whoa! You okay?'] },
  carnear: { any: ['Slow down!', 'You almost killed me!', 'There are kids on this street!', "That's a sidewalk, not a road!", 'Learn to drive, asshole!', 'night|Turn your lights on!', "rain|It's wet out, slow down!"], drunk: ['Taxi! Hey! Taxi!'], posh: ["I'm calling somebody about you!"] },
  tap: { any: ['Hey! I am standing here!', "That's my knee!", 'Back up! Back up!', 'You just hit me with a car!'], rude: ['Touch me with that car again. Go on.', 'Get out and do that, asshole!'], nervous: ['Okay, okay, I am moving!', "Don't run me over!"], tough: ['You want to lose a headlight?'], drunk: ['Did that car just push me?'], posh: ['I will have your license for that!'], friendly: ['Whoa, whoa! Person here!'] },
  knock: { any: ['You hit me! You actually hit me!', 'Ow! My hip! Are you blind?!', 'Watch the road!', "I'm okay. I'm okay. No thanks to you!"], rude: ['Get out of that car, asshole!', 'Who gave you a license?!'], nervous: ["Please don't back up!"], tough: ["That's it? That's all that car's got?"], drunk: ['Who put a car there?'], posh: ['You will hear from my lawyer!'] },
  crash: { any: ['Look what you did to my car!', 'Brakes! Ever heard of brakes?', "That's a brand-new bumper!", "You're paying for that!", 'I got your plate number!', 'known|Forget it. I know who you are. Forget it.'] },
  jacked: { any: ["Hey! That's my car!", 'Get out of my car!', 'Somebody stop them!', 'My phone is in there!', "I've only had it a week!", "armed|Okay! Take it! Don't shoot!"] },
  hit: { any: ['Ow! What was that for?!', 'Stop! Stop it!', 'You broke my nose!', 'Somebody help me!', 'What did I do to you?!'], tough: ["That's all you got?"], rude: ["You're dead, asshole!"] },
  hitgun: { any: ["I'm hit! I'm hit!", 'You shot me!', "I'm bleeding! Somebody help!", 'Oh God, oh God, oh God!'] }, hitcar: { any: ['You ran me over!', 'My back! My back!', 'You drove right into me!'] }, hitbite: { any: ['Get it off me! Get it OFF!', 'Call off your dog!'] }, hitfire: { any: ["I'm on fire! I'm on FIRE!", 'Put it out! Put it out!'] },
  /** somebody finds a body */
  body: { any: ['Oh my God. Are they dead?', 'Somebody call an ambulance!', "Don't look. Keep walking.", "I'm going to be sick.", "There's so much blood."], tough: ["Seen it before. Keep walking.", 'They must have owed somebody.'], posh: ["I can't be seen here."], drunk: ['Hey. Hey, buddy. Get up.'], nervous: ["I didn't see it. I didn't see anything.", 'I want to go home.'], rude: ['Not my problem.'] },
  film: { any: ['Are you getting this?', "Nobody's going to believe me.", 'This is going online.', "Stay back, I'm filming."] },
  wanted: { any: ['Police! Over here!', "They're looking for you!", "Don't come near me!", 'Stay away from me!'], friendly: ['known|Side street. Go. I saw nothing.', "They're right behind you!"], tough: ['Two blocks back. Move.', "Don't bring that here."], nervous: ["I'm not with them! I'm not!", 'Please go somewhere else.'], drunk: ['Run! Run! This is great!'], posh: ['Officer! Officer!'], rude: ['Hope they get you.', 'Ha! You are so screwed.'] },
  /** half of a phone call: a whole thought, so it makes sense without the other half. Shown with a phone in the bubble */
  phone: { any: ["I'm two minutes away. Don't start without me.", "I said I'd pay you on Friday.", "I'll be home for dinner. Promise.", "No, I can't talk now. I'm outside.", 'Did you feed the cat?', "I'm not mad. I'm just asking who she is.", "night|I'm walking home. Stay on the line.", "late|I know what time it is. I'm sorry.", "rain|It's pouring. Can you pick me up?", "shots|I just heard gunshots. I'm serious.", "shopnews|{shop} got robbed! I walked right past it!", "armed|Somebody here has a gun. Call you back.", 'casinonews|They robbed the casino. The whole vault!', "copnews|I counted nine police cars. Nine!", "morning|Tell them I'm sick today.", 'evening|What do you want for dinner?'], posh: ['Sell it before they find out.', "Tell them I'll see them in court.", "Move the meeting. I don't care where."] },
  smoke: { any: ["I'm down to ten a day.", "My wife thinks I quit.", 'Got a light?', 'rain|Can\'t even keep a cigarette lit.', 'late|Can\'t sleep. So I smoke.'] },
  /** you already emptied their pockets once */
  robbed: { any: ['You already took it all!', 'I have nothing left. You have it!', 'Twice? Are you serious?'] },
  comply: { any: ['Okay! Okay, take it!', 'Here. Just take it.', "That's all I have.", "Take it. Please don't hurt me."], nervous: ['Please. I have a kid at home.', 'Take it, take it, take it!'], rude: ['Fine. Take it, asshole.', 'I hope they catch you.'], tough: ['Enjoy it while you can.', "I'll remember your face."], friendly: ["It's okay. It's okay. Here."], drunk: ["That's my drinking money.", "Here. Is that enough?"], posh: ["Take the watch too. It's insured.", 'Fine. Nobody has to get hurt.'] },
  refuse: { any: ['No.', 'Not a chance.', 'Get lost.'], rude: ['Fuck off.', 'Get a job.', "armed|You won't use that.", 'unarmed|With what? Your hands?'], tough: ['Try it.', 'You picked the wrong one.'], posh: ['Do you know who I work for?', 'Absolutely not.'], friendly: ["Come on. Don't do this."], drunk: ["I've got nothing. Look. Nothing."], nervous: ['I... no. No, please.'] },
  /** they said no and you let it go */
  thought: { any: ["That's what I thought.", 'Yeah. Walk away.', 'All talk.'] },
  fight: { any: ['Come on, then!', 'You picked the wrong one!', "I'm not scared of you!", 'Get away from me!'] },
  gun: { any: ['I have one too!', 'Back off! Back off!', "You're not the only one armed!", 'Not today!'] },
  run: { any: ['Help! Somebody help!', 'No, no, no!', 'Leave me alone!', "armed|They've got a gun!"] },
  beg: { any: ["Please. Please don't.", 'I have a family.', "I didn't do anything to you!", "Whatever you want. Just don't."], tough: ['Okay. Okay. Easy.'], posh: ["I have money. We can fix this."], drunk: ["I'm sober. I'm really sober now."] },
  /** they tell you where something is hidden */
  snitch: { any: ["There's a stash near here. I'll show you!", 'I know where something is hidden!', "Wait! I'll tell you where they keep it!"] },
  tribute: { any: ['Here. Take this and let me go.', 'Is this what you want? Take it!', "Here. We're good, right?"] },
  witness: { any: ["They're being robbed!", 'Somebody call the police!', "Don't get involved. Keep walking.", 'Hey! Leave them alone!', "That's a robbery. Right there."] },
  /** you let them go: said over the shoulder */
  after: { any: ["I'm calling the police!", 'I saw your face!', 'What is wrong with you?!', "I'm never walking home again!"], tough: ["We're not done!"], posh: ['My lawyer will find you!'], nervous: ['Thank you! Thank you!'] },
  swing: { any: ["That's for lying to me!", "Don't ever talk to me again!"] },
};
/** what anybody would say about the state you are in, or about what just happened here. Nobody says these without a reason */
export const REACT = [
  'armed|Is that a real gun?', 'armed|Put that away before somebody calls it in.', "armed|I didn't see a gun. I saw nothing.", 'bloody|You have blood all over you.', 'bloody|Is any of that yours?', "bloody|Wash that off before the cops see it.", 'hurt|You need a hospital.', 'hurt|Sit down before you fall down.', 'high|What are you on?', "high|Your eyes don't look right.",
  'dog|Does {dog} bite?', 'dog|Beautiful dog. What is it?', 'dog|Keep that dog on a leash.', 'crew|All of you carrying? Jesus.', 'crew|Whose funeral are you going to?',
  'shots|Did you hear that? Those were shots.', "shots|Get inside, somebody's shooting!", 'killed|Somebody just got killed back there.', 'escaped|Half the police force just drove past.', 'escaped|Were those sirens for you?', 'robbed|I saw what you just did to them.', 'robbed|Please keep walking. I have nothing.',
  'shopnews|Somebody hit {shop}. Cleaned it out.', "shopnews|{shop} got robbed. Did you hear?", "casinonews|They robbed the Golden Gator. The Gator!", 'casinonews|Whoever did the Gator is set for life.', 'copnews|Whole police force was out chasing somebody.', 'cornernews|{lost} changed hands. I heard the shooting.',
];
/** what you say. Few words, and you mean them */
export const ME = {
  rob: ['Wallet. Now.', 'Empty your pockets.', 'Cash. Quickly.', "Everything you've got.", 'armed|You see this? Wallet.', "armed|Money, or I use it.", 'known|You know who I am. Wallet.'],
  threat: ['Look at me. Look at me.', 'You know who I am?', 'You have something to tell me?', "armed|I'd talk, if I were you.", 'unarmed|You want to keep your teeth?', "known|You've heard what I do."],
  push: ["I won't ask again.", 'Last chance.', "You think I'm joking?", 'armed|One. Two.'],
  warn: ["Next one won't miss.", 'That was the warning.', 'I missed on purpose.'],
  exec: ['Should have listened.', 'I asked nicely.', "That's what no gets you."],
  grab: ["You're coming with me.", "Don't fight it.", 'Stay still and you go home.'],
  grabcop: ['Easy, officer.', 'Radio on the ground.', "Tell them to stay back."],
  breach: ['They\'re coming in!', 'Talking\'s over, then.'],
  heist: ['Everybody down! Now!', 'Hands where I can see them!', "This is a robbery. Nobody move!", "Do what I say and you all go home!"],
  high: ['Oh, that works.', 'There it is.', 'Okay. Okay. Here we go.'],
  low: ["It's wearing off.", 'My head...', 'I need to sit down.'],
};
/** two people, taking turns, from the first word to the last. The first line carries the tags for all of it. `any` is for people without a job */
export const CHATS = {
  any: [
    ["Rent's going up again.", 'How much?', 'Two hundred. Starting next month.', 'We should move.'],
    ['Did you ever call her back?', 'Not yet.', 'You should call her back.'],
    ['You owe me fifty bucks.', 'Friday.', 'You said that last Friday.'],
    ["How's your mother?", 'Better. She asks about you.', "Tell her I'll come by Sunday."],
    ['I got the job.', 'No way. The hotel?', 'I start Monday.', "Then drinks are on you."],
    ['They towed my car.', 'Where did you park?', 'Where I always park.', "It's always been illegal there."],
    ['You still seeing the dentist?', 'He went back to his wife.', 'He had a wife?', 'Apparently.'],
    ['Are you coming to the wedding?', "I wasn't invited.", "Oh. Forget I said anything."],
    ['My landlord changed the locks.', 'Can he do that?', "He did it."],
    ['He says he quit gambling.', 'You believe him?', "He asked me to hold his wallet."],
    ['baron|The Baron raised his rate again.', 'For what?', 'Protection.', 'From who?', 'From him.'],
    ["baron,!truth|Remember Rae? She drove for Lou.", "Haven't seen her in weeks.", "Nobody has. And nobody's asking."],
    ['gone|Is the Baron really gone?', "That's what they say.", 'So who do we pay now?', "Don't ask that out loud."],
    ['gone|Shops are open late again.', 'Nobody to be scared of anymore.', "There's always somebody."],
    ['shopnews|Did you hear about {shop}?', 'Robbed?', 'Cleaned out.', 'And nobody saw a face?'],
    ['casinonews|They got the vault at the Gator.', "That's not possible.", 'It was on the news.'],
    ['copnews|How many cop cars was that?', 'I stopped counting.', 'And they still lost them.'],
    ['cornernews|There was shooting on {lost}.', 'When?', "Earlier. It's somebody else's block now."],
    ['shots|Was that a gun?', 'Yes. Keep walking.', "Don't run. Just walk."],
    ['known|Is that who I think it is?', "Don't point.", "I'm not pointing.", "You're pointing."],
    ['boss|You know who that is?', 'Everybody knows who that is.', 'Then lower your voice.'],
    ['rain|Did you bring the umbrella?', 'I thought you had it.', 'Great.'],
    ['late|We should get a cab.', "It's a ten-minute walk.", "Ten minutes at this hour is a long time."],
    ['morning|You look terrible.', 'I had a double shift.', 'Go home. Sleep.'],
    ['evening|You coming out tonight?', 'To Velvet?', "Where else?", "Let me get my shoes."],
    ['centre|They fired the whole floor.', 'All of them? How?', 'By email.'],
  ],
  worker: [["They want it finished by Friday.", "With four people?", 'I told them the same thing.'], ["You see Eddie's hand?", 'He should have worn the glove.', 'He says it only hurts when he works.'], ['docks|What came in last night?', "Didn't see anything.", 'There was a truck here at three.', "I said I didn't see anything."], ['rain|They calling it off?', 'For this? Never.', 'Then hold the light.']],
  thug: [["You collect from the corner store?", 'He was short again.', 'Then go back tomorrow.'], ['baron|Boss wants a third of everything now.', 'It was a quarter.', "You want to tell him that?"], ["gone|So who's in charge now?", "Whoever's still standing.", "Then stand up straight."], ['known|Is that the one who works for Lou?', "That's the one.", "Doesn't look like much.", "That's what the last guy said."]],
  party: [["night|My feet are killing me.", 'Take them off. Everybody does.', "It's the street! It's disgusting!"], ["Did you text him?", 'No!', 'You texted him.', 'Once. Twice.'], ['day|What did I do last night?', 'You sang. On the bar.', 'Was I good?', 'You were loud.']],
  tourist: [["Where's the hotel from here?", 'The map says left.', 'It said left twenty minutes ago.'], ["beach|Is the water cold?", "It's perfect.", "You said that last time."], ["Fourteen dollars for a coffee.", 'You wanted the ocean view.', "I can't see the ocean."], ['shots|Honey, was that a car?', 'That was not a car.', 'Can we go back to the hotel?']],
  punk: [['Drummer quit.', 'Again?', 'He got a real job.', 'Traitor.'], ['centre|Look at that suit.', 'Four grand, easy.', "And he still looks sad."], ['How much do we get for the gig?', 'Drinks.', 'How many drinks?']],
  muscle: [['What are you benching?', 'Three-fifteen.', 'With your feet up?', 'Mind your own feet.'], ['You skipped legs again.', "I didn't skip. I moved them.", 'To when?']],
  biker: [["Hear the noise it's making?", "That's the chain.", "That's not the chain."], ['You coming to the funeral?', "I'll be there. Taking the coast road.", "He'd like that."], ['dry|We riding tonight?', 'If she starts.', "She'll start."]],
  corner: [['Slow night.', 'Rent night, though.', "Then smile, honey. Here comes one."], ['That guy in the blue car came back.', 'The one who cries?', "He tips, though."]],
};
/** these ones end with a punch */
export const ROWS = [['Where were you last night?', 'Working.', 'I called your work.'], ['You told him about the money.', 'I had to!', 'You had to?'], ['Did you sell my guitar?', 'I was going to tell you!', 'You sold my guitar.'], ['Whose number is this?', 'Give me my phone.', 'Whose number is this?!']];

/** people with a job, a corner or a cause. Each has their own voice */
export const WORK = {
  vendor: ['Hot dogs! Twelve bucks!', "Fresh off the grill. Who's next?", 'Onions, mustard, no extra charge!', 'hurt|You look awful. Eat something.', 'late|Still open. Somebody has to feed the drunks.', 'rain|Rain or shine, I\'m here. Hot dogs!', 'morning|Breakfast dogs! Egg on top!', 'baron|The Baron takes a third of this. A third.', "gone|First month I've kept my own money.", "armed|Put that away, you're scaring customers.", 'known|For you? Extra onions.', 'noon|Lunch rush. Know what you want?'],
  worker: ["Watch your step, there's a hole here.", 'Hard hat on, or go around.', "We're two weeks behind already.", 'rain|They never stop for rain. Never.', 'evening|Ten more minutes, then beers.', 'morning|Six a.m. start. Every day.', 'docks|A container fell here last week. Missed me.', 'docks|Night crew unloads stuff we never see.', "night|Overtime. That's the only reason I'm here.", "armed|Not on my site. Take it somewhere else."],
  busker: ['Any requests?', "Thanks for listening. I'm here all day.", 'That one was about my ex.', 'Every dollar helps.', 'rain|Rain is murder on the strings.', 'known|I wrote one about you. Want to hear it?', 'evening|This is when the good tips start.', "shots|I'll play louder, then."],
  beggar: ['Spare some change?', "I haven't eaten today.", 'Anything helps.', 'rain|Anything for a dry bed tonight?', "late|Shelter's full again.", 'I used to drive a cab in this city.', "known|I see everything from down here, you know.", "bloody|You're worse off than me today."],
  dealer: ['Looking for something?', 'I have what you need.', "Cash only. Don't stand there long.", "baron|The Baron's cut keeps going up.", "gone|Baron's gone. Prices are finally mine.", "armed|Easy. I'm just working here.", 'high|You already found somebody, I see.', 'bag|You selling, too? Other corner, please.', "night|Best hours of the day, right now.", 'copnews|Too many cops around today. Be quick.'],
  corner: ['Hey, you. Looking for company?', "You keep walking past. Make up your mind.", "Don't be shy. I'm not.", 'My feet are killing me in these boots.', 'Slow night. Come talk to me.', "I'm working, honey. Buy something or move on.", 'You look like you could use a warm hand.', "Cold out. I know a way to fix that.", "armed|Big gun. I've heard that before.", "rain|Rain is bad for business. Cheer me up.", 'bloody|Rough night, sugar? Come sit down.', "known|I'd do you a discount. Don't tell the girls.", "late|Last call, honey. For both of us.", 'dog|The dog has to wait outside.', "I'm a good listener. Among other things."],
  corner_bump: ['Easy, sugar. That costs extra.', 'Hands, honey. Hands.'], corner_comply: ["That's my whole night, you bastard.", 'Take it. I hope you choke on it.'], corner_refuse: ["No. I earned that.", "I've been robbed by scarier people than you."], corner_beg: ['Okay! Okay. I have a kid. Please.'], corner_carnear: ['Park it first, honey!'], corner_wanted: ["Cops? Stand by me. We're a couple.", "Go through the alley. I'll talk to them."],
  /** forty bucks of pillow talk, by what it bought you */
  whispercops: ["I'll send them the other way. Go.", "Men in uniform believe anything I say."], whispermap: ["Somebody hid something near here. Go look.", "A client talks in his sleep. It's on your map."], whisper: ['I told people you treat a girl right.', "Good company. I'll spread the word."],
  thug: ['You lost?', 'Keep walking.', 'Who are you looking at?', "baron|This is the Baron's block. Keep moving.", "gone|The Baron's gone. We're not.", "known|That's the one Lou sends. Watch them.", 'armed|You want to pull that out here? Really?', 'late|Late for a walk, isn\'t it?', 'night|You picked a bad street.', "nobody|I don't know you. That's a problem."],
  beat_wanted: ['Dispatch, I have eyes on them!', 'You! On the ground!'], beat_witness: ['Hey! Step away from them!'], beat_body: ['I need an ambulance here. Now.', 'Everybody stay back.'], beat_film: ['Stand back, please. All of you.'], beat_bump: ['Watch it.', 'Walk around me, not through me.'], beat_carnear: ['Slow that car down!'], thug_wanted: ['Take your cops somewhere else!', "Don't bring that to our block!"], thug_witness: ['Not on our block.', "Ha. Look at that."], dealer_wanted: ['Get those cops off my corner!', "You're killing my business! Go!"], vendor_wanted: ["Not behind my cart! Go, go!", 'If they ask, you bought a hot dog.'],
  beat: ['Keep it moving.', 'Hands out of your pockets.', "night,!shots|Quiet night. Let's keep it that way.", 'armed|Put that away. I won\'t ask twice.', 'bloody|Whose blood is that?', 'shots|Shots fired nearby. Get off the street.', "known|I know your face. I'm working on the name.", 'rain|Eight hours in this rain.', 'high|Look at me. How much did you take?', 'shopnews|You know anything about {shop}?', "late|Bars are closed. Go home.", "escaped|We're looking for somebody. Seen anything?"],
  tourist: ["!beach|Excuse me, which way is the beach?", 'Can you take one of both of us?', 'night|Is it safe to walk here at night?', 'The guidebook said this was the nice part.', 'beach|Look at that water, honey.', "armed|Honey. Honey, that's a gun.", 'shots|Were those fireworks?', "Fourteen dollars for a coffee!", 'rain|We flew nine hours for this weather.', 'casinonews|Wait, the casino got robbed? Our casino?'],
  jogger: ['On your left!', 'Coming through!', 'Excuse me, excuse me!', 'Two more miles.', 'morning|Best time of day for it.', "rain|Rain doesn't stop me.", "noon,dry|I picked the wrong time for this.", "shots|Nope! Going the other way!"],
  preacher: ['Repent while you still can!', 'He saw what you did last night!', "It's not too late for you.", 'This city was built on sin!', 'armed|Live by the gun, die by the gun.', "bloody|That blood won't wash off, child.", 'boss|Even kings kneel in the end.', 'killed|Pray for the one lying back there.', 'late|The devil works nights. So do I.', "rain|Let it rain. This city needs washing.", 'casinonews|The house of sin was robbed! Praise be!'],
  muscle: ['Four plates today. Personal best.', 'You work out? You should.', "Chest day. Don't touch me, I'm sore.", 'beach|Best gym in the city, right on the sand.', 'Feel that. Go on. Like a rock.', 'hurt|You need protein, bro.', 'night,!rain|I train better at night.', 'rain|Pump disappears in the cold.', 'known|I could be your security, you know.'], muscle_refuse: ['Bro. Look at me. No.', "You'd need three of you."], muscle_comply: ["armed|Okay. Muscles don't stop bullets.", 'Okay, chill! Take it!'],
  party: ["night|We're going to Velvet! Come with us!", "night|Who's buying the next round?", "I can't feel my feet in these heels.", "late|Nobody's going home yet!", 'day|We never went to bed.', "It's my birthday! Say happy birthday!", "rain|My hair! It took me two hours!", "casinonews|The casino got robbed? We were just there!", 'evening|Pre-drinks at mine, then the club.', 'known|Oh my God. Take a picture with me.'], party_refuse: ['No! Get away from me!', 'Girls! Somebody help!'], party_comply: ["Take the bag. Just don't hurt me.", 'Okay! Can I keep my phone? Please?'],
  surf: ["day|Swell's picking up. Finally.", 'day,dry|Water is perfect today.', 'night|Night swim. You should try it.', "rain|Rain doesn't matter when you're wet.", "You're standing on my towel.", 'evening|One more wave, then food.', 'morning|Best waves are before nine.', "armed|You won't need that in the water."],
  swim: ['day,dry|The sun is perfect right now.', "day,dry|You're blocking my sun.", 'day|Did you bring sunscreen?', 'night|Beach is better at night. No tourists.', 'rain|Typical. I only just got here.', 'Is there a lifeguard on today?', 'armed|Who brings a gun to the beach?', 'evening|I could stay here all night.', "dog|Aw! Is {dog} allowed on the beach?"],
  camo: ['Cameras on every corner. Count them.', 'I have six months of food buried.', "When the power goes, you'll look for me.", "Don't use your phone near me.", 'rain|Collect the rainwater. Nobody does.', "armed|Good. At least somebody's prepared.", "cornernews|Gangs trading streets. That's how it starts.", 'known|You have the right idea. Trust nobody.', 'night|I see better in the dark.'], camo_refuse: ['I trained for exactly this.', 'Come and take it.'], camo_comply: ['Fine. I have more buried.'],
  biker: ["Don't lean on the bike.", 'Thirty years riding. Two broken legs.', 'night,dry|Nice night for a ride.', 'rain|Wet roads. Not riding tonight.', 'You ride?', 'baron|We pay the Baron too. For now.', "gone|Heard you're why the Baron left. Good.", 'docks|Good place to work on an engine.', "dog|That's a real dog. Good."], biker_refuse: ['No. Go home, kid.', "I've done time for less."], biker_comply: ["You've got nerve. Take it."],
  loud: ['Two weeks, all-inclusive, baby!', "Where's the nearest bar?", "I'm never going back to that office.", "night|My wife went to bed. Don't tell her.", 'day,dry|Am I burning? I feel like I\'m burning.', 'beach|This is the life!', 'rain|I paid for sunshine!', 'late|Is anything still open?', 'casinonews|I lost four grand there. Good!'],
  punk: ["We're playing Friday. You should come.", 'Got a spare cigarette?', "centre|Look at them all in their suits.", 'baron|The Baron owns the council and the cops.', "gone|New boss, same rent. We'll see.", 'known|You rob the right people. Keep going.', 'rain|Great. There goes the hair.', "beach|I hate the beach. My friends made me."], punk_refuse: ['Rob a banker, not me!', 'I have six dollars. Fuck off.'], punk_comply: ["It's six dollars. Happy?"], punk_wanted: ['Run! Screw the cops!', 'Through the alley! Go!'],
  // what they say when you deal with them
  sold: ["There you go. Careful, it's hot.", 'Enjoy. Napkins are right there.', 'hurt|Eat it slow. You look awful.', 'known|On the house next time.'], high: ["Start with half.", "You didn't get it from me.", "Don't take it all at once."], thanks: ['Thank you. Really.', "God bless you.", "That's dinner. Thank you."], thanksmap: ["I saw somebody hide something. It's on your map.", "Here's a tip back. Look at your map."], freeze: ["Police! Don't move!", 'I saw that! Hands up!', 'Stop right there!'], turn: ['You just made a big mistake!', 'Get them!', 'Nobody touches one of ours!'],
};

/* ---------- robbing people the long way ---------- */
export const MUG = {
  stash: ["There's more in my shoe! Take it!", 'Okay! I have another wallet!', "Wait! Inside pocket! There's more!"],
  map: ["I know where something's hidden! Listen!", "Don't! I can tell you where a stash is!"],
  empty: ["That's everything! I swear!", 'You have it all already!', "There's nothing else! Look!"],
  leg: ['AAAH! My leg!', 'You shot me! You shot me!', 'Okay! Take it! Take everything!', "I can't feel my foot!"],
};
export const HOSTAGE = {
  civ: ["Please. I won't tell anyone.", 'I have kids. Please.', "You're hurting me.", "I'll do what you say. Don't shoot.", "Why me? What did I do?", "cops|Don't shoot! Please don't shoot!", 'inside|I just came in to buy something.'],
  cop: ["You don't want to do this.", "They won't let you walk away.", "There's still a way out of this. Think.", 'cops|Hold your fire! Hold your fire!', 'known|Everybody knows your face now.'],
  gang: ["You're dead for this.", 'My people will find you.', "They won't trade for me. You know that."],
  robbed: ['Back pocket. Just take it.', "It's in the jacket. Left side.", 'Okay, okay. Here.'],
  hurt1: ["Stop! I'm doing what you said!", 'Please! No more!', 'cops|Do what they want! Please!'],
  hurt2: ['AAAH! My arm!', 'cops|GIVE THEM WHAT THEY WANT!', 'My arm! My arm!'],
  hurt3: ["I'm so cold.", "I can't stand up. I can't...", 'Tell my mom. Please tell her...'],
  brave: ['Okay. On three.', "I'm getting out of this.", "Come on. Come on. Do it."],
  broke: ['Get OFF me!', 'Let GO!', "cops|I'm loose! Shoot!"],
  free: ['Thank you. Thank you.', "You're letting me go? Okay. Okay!", "I'm going. I'm going!"], freehurt: ['I need a hospital! Somebody!', "Help me! I'm bleeding!"],
  police: ['Let them go!', 'Put the gun down!', 'Hostage! Hold your fire!', 'Nobody has to die here!', "I don't have a shot!", "Let's talk about this!"],
  me: ['Back off, or this one dies.', 'Nobody shoots, nobody gets hurt.', "You want them back? Then listen."], mecop: ["I have one of yours. Stay back.", 'Lower the guns. All of you.', 'You want your friend home alive?'],
  deal: ['Good. Put it down and back away.', "Then we're done here.", 'You keep your word, I keep mine.'], watch: ["You think I won't?", 'Then watch.', "This one's on you."],
};
/** people who just got something thrown at them, or took it themselves */
export const DRUG = {
  moss: ['Why were we fighting?', "I'm so hungry all of a sudden.", 'Slow down, man. Sit down.', "It's all fine. It's all so fine."],
  eye: ["I'LL KILL YOU!", 'COME HERE!', 'WHO WANTS IT?!', "DON'T LOOK AT ME!"],
  snow: ["I can't stop! I can't stop!", 'My heart is going so fast!', 'I could run all night!', "Go, go, go, go!"],
  last: ['Who are you? Who am I?', 'I love this pavement.', 'Five more minutes, Mom.'],
  toad: ['Ribbit.', 'Ribbit? RIBBIT.', 'Has anybody seen my lily pad?', 'I need a fly. Any fly.'],
  jelly: ['The walls are moving.', "There's something behind you!", 'Who are all these people?', "Don't let it touch me!"],
  knock: ['I just need to sit down...', "Can't keep my eyes open...", 'So tired...'],
};
/** the four shops */
export const HEIST = {
  hi: { deli: ['What can I get you?', 'late|You\'re lucky, I was about to close.'], pawn: ['Buying or selling?', 'Everything on the shelf has a story. Don\'t ask.'], pharm: ['Do you have a prescription?', 'hurt|Oh. You need a doctor, not a pharmacist.'], jewel: ['Good day. Are you looking for a ring?', "Ask before you touch anything, please."] },
  bye: ['Take your time.', "Let me know if you need help.", "Don't touch what you won't buy."], bait: ["In the back? Give me a minute. Don't touch anything.", "I'll check. Stay on that side of the counter."], fence: ['I never saw these. Here is your money.', "These are nice. I won't ask."],
  where: ["It's fourteen digits. I keep it on the computer.", "I can't remember it. It's on the shelf in the back.", "It's in my coat pocket. Why do you ask?"],
  warn: ['Hey! Staff only back there!', 'Excuse me, you can\'t be here.', 'Wrong door. Customers stay out front.'], caught: ["Thief! We've got a thief!", 'Hey! What do you think you\'re doing?!', 'Stop! Put that back!'], junk: ['Old receipts', 'A cold sandwich', 'Unpaid bills', 'Divorce papers', 'Half a password'],
  yes: ["Okay! Okay. We're insured.", 'Take it all. I just work here!', "Please! I'm on minimum wage!", "Don't shoot! I'm not moving!"], giveup: ["I'm not dying for this job.", 'Gun is down! See? Gun is down!'], fight: ['Not in my shop!', 'Drop it! Drop it now!', "You picked the wrong store!"],
  brave: ['!crew|There\'s only one of them...', "They're not looking...", "I'm going for the door!", 'Somebody do something!'], dead: ["The alarm! It's not working!", "Nothing's happening! It's dead!"],
  till: ['The register! Take it! Coins too!', "That's everything we made today!"], code: ["Four, one, nine, seven! That's the code!", "The safe is my birthday! I'll tell you!"], extra: ["There's a second drawer! Under the first!", 'My boss hides cash behind the calendar!'], empty: ["There's nothing left! I swear!", 'You have it all! Please go!'], guard: ['Take the bullets. I never wanted them.', "Here. Ammo. That's all I carry."],
  dice: ["{shop}. I saw it on the news. Good work, darling.", "They're saying it was a professional. It was, wasn't it?"],
};
// The Golden Gator. DEAL: whoever runs the table you are sitting at, by what just happened to you
/** people with parts missing. Each way of being in pieces has its own words, plus what they say when they do something about it */
export const CUT = {
  clutch: ['My arm! Where\'s my ARM?!', "It won't stop! It won't STOP!", 'Somebody find my arm!'], lefty: ['My hand! You took my HAND!', "I needed that one!"], chicken: ["I can't feel my hands! I don't HAVE hands!", 'Get it off! Get it OFF! ...It\'s off!', 'Where are they?! Where ARE they?!'],
  hop: ["I can make it! I can make it!", "Still got one! Still got one!", "Don't look down. Don't look down."], scoot: ["Stop! Look at me! I'm done! I'm DONE!", 'I have kids! I have a dog!', 'Please! What do you want?!'], drag: ["I can't feel my legs!", 'Somebody! Please! Pull me!', 'Keep going. Keep going.'],
  log: ['Roll! Just roll!', 'Why is everything spinning?!'], spin: ["I'm going in circles! Why am I going in CIRCLES?!", 'Help! I can\'t steer!'], swim: ['Come on, move! MOVE!', "It's only blood. It's only blood."], tripod: ["Two's enough. Two's enough.", 'Get me out of here!'],
  worm: ['Not like this. Not like THIS.', 'Mom?'], back: ["Don't you come near me!", "I can see you! I can still SEE you!"], haul: ['One more. One more pull.', 'I got one arm and I\'m USING it!'], grab: ['Come here. Come HERE!', "You're not walking away from this!"],
  stump: ["Is that all you got?!", "Come back here! I'll bite you!", "I'll kill you! Give me a minute!", 'Well, go on! Finish it, you coward!'], crawl: ['My leg! My fucking leg!', "Don't shoot! I'm down! I'm down!"],
  spare: ["Good thing I shoot with both!", "I've got another hand, asshole!"], wallet: ['Take it! Take the wallet! Just stop!', "Here! That's everything! Here!"], ankle: ['Got you!', "You're coming with me!"],
};
/** the people who buy stolen cars. ok: any car, yes: one they ordered */
export const FENCE = {
  vin: { ok: ['Half of that is going in the river.', 'By noon this is six different cars.', 'I never saw it. You never had it.', 'Ugly. I love it.'], yes: ['That one was on the list. Nice.'] },
  sunny: { ok: ['One careful owner, I will say.', 'I can smell the airbags. Fine, fine.', 'Oh, my wife is going to want this.', 'Low mileage by Thursday, trust me.'], yes: ['Gorgeous! Did anybody cry?', 'My client is going to wet himself.', 'You beautiful thieving bastard.'] },
  colonel: { ok: ['It will be in Lagos by Friday.', 'Solid. Smells of dog. Acceptable.', 'Containers do not ask questions.', 'Another one for the boat, soldier.'], yes: ['Mission accomplished. At ease.', 'Exactly to order. I nearly smiled.', 'Good work. The buyer owns a country.'] },
  rosa: { ok: ['Eat something, you look like death.', 'There is a child seat in here, idiot.', 'Did you steal this from my cousin?', 'Good boy. Wipe your feet.', 'My nephew sells it back to them.'], yes: ['Ay, perfect! Take a tamale. Take two.', 'I said a prayer and you brought a car.', 'For this you may call me mama.'] },
  moth: { ok: ['You were never here. Neither was I.', 'Put it down. Walk away. Slowly.', 'No names. Not even mine.'], yes: ['They will miss this one. Good.', 'Somebody very bad says thank you.', 'I did not order this. Exactly.'] },
  guard: ['Hey! Hands off the car!', 'You lost, asshole?', 'Boss said nobody touches it!', 'Get your greasy hands off that!'],
};
/** selling on the street. {g} is the good, {n} how many. Every cop line has to sound like a cop */
export const STREET = {
  want: {
    any: ['You got {g}?', 'Somebody told me you have {g}.', 'Hey. {n} {g}. I have cash.', "You're the {g} guy, right?", '{n} {g} and I was never here.', 'Please tell me you still have {g}.', 'I need {n} {g} and a new life.'],
    rude: ["{g}. Now. I'm late for work.", "Don't make this weird. {n} {g}.", 'You selling, or just loitering?', '{n} {g}. No speech.'], nervous: ['Is this... do I just ask? {g}?', "I've never done this. {n} {g}, please?", 'Is anybody looking? {g}. Quick.', 'My hands are sweating. {n} {g}?'],
    friendly: ['My favourite person! {n} {g}?', 'Hey you! Any {g} left?', 'You look like you know a {g} guy.'], tough: ["{n} {g}. And don't short me.", '{g}. Count it in front of me.'], posh: ["It's for a dinner party. {n} {g}.", 'My therapist is away. {g}, please.', 'Do you take cards? {n} {g}.'], drunk: ['Heyyy. {g}? Gimme {g}.', 'I love you. Do you have {g}?', "I'm fine! I'm fine. {n} {g}."],
    party: ["It's my birthday. {n} {g}!", "We're six people and one brain. {n} {g}?"], muscle: ['Is {g} keto?', '{n} {g}. I have a pump to protect.'], punk: ['{n} {g}. For the band.', 'Got {g}? The drummer is awake.'], tourist: ['The hotel said to ask you about {g}?', 'Is {g} the local thing? {n}, please!'], biker: ['{n} {g}. The club says hi.', '{g}. My back is fucked.'], worker: ['Lunch is over in ten. {n} {g}.', '{n} {g}. The crane can wait.'], camo: ['{n} {g}. For the bunker.', 'They put trackers in {g}. Two, please.'],
  },
  cop: ['Hello, fellow criminal. One {g}, please.', "I'd like to purchase {n} illegal {g}.", 'Greetings. I am a regular drug user.', 'How much for the crimes?', 'Could you say the price into my shirt?', 'I too enjoy the {g}. Sell me {n}.', 'My badge... my bad. {n} {g}, please.', 'Is this where the felonies happen?', 'State your price. Clearly. For the... for me.', 'I have {n} marked... regular dollars.'],
  thief: ['Show me all of it first.', 'You out here by yourself?', '{g}? How much you carrying, exactly?', "Nice bag. What's in it?", 'Come over here where nobody can see.', "I'll take {g}. Is the bag heavy?"],
  clean: ['Do I look like I have dental?', 'My last job was feeding ducks.', 'A cop? In these pants?', 'I owe three people money. No.', 'Fuck you, and fuck the police. Happy?', 'I threw up on a cop once. Does that count?', "If I was a cop I'd have health insurance.", 'I peed on a police horse. Ask anybody.', "I'm banned from two zoos. Does that help?", 'My parole officer would laugh so hard.'],
  lie: ['No. Legally, I have to say no.', 'A cop? Me? Negative. I mean, no.', 'What is a cop? I have never met one.', "That's a ten-four. A no. It's a no.", "No. And please don't touch my chest.", 'Affirm... No.', 'No, citizen.', 'I hate cops. The sergeant can confirm.', "I'm a plumber. I love... pipes. Crimes.", 'Repeat the question for the microphone?'],
  shifty: ['Cop? No. Anybody else with you?', 'Relax. Just open the bag.', "No. Who's watching you, exactly?", 'Cops? I hate witnesses. I mean cops.', 'No. Turn around for a second, though.', "Nah. Is that all you've got on you?"],
  spooked: ['Now you made me paranoid. Bye.', 'You know what? Forget it.', 'Why would you ask that? Oh God.', 'Is it a trap? It IS a trap.'],
  me: { check: ['Are you a cop?', 'You have to tell me if you are a cop.', "Say something a cop wouldn't say.", 'What was your last arrest for?', 'Who sent you?'], bust: ['Nice shoes, officer.', 'Tell the sergeant I said hi.', 'Your wire is showing.', 'I can hear your radio, genius.', 'Try the next corner, detective.'], pitch: ['Need something for the weekend?', 'You look bored. I can fix that.', 'Psst. Want to feel better?', 'I have exactly what you need.', 'First time? Special price.'] },
  blown: ["Damn it. It's the shoes, isn't it?", 'Abort. Abort. Cover is blown.', 'I had a whole backstory!', 'My wife said this shirt would work.', 'Six weeks. Six weeks I grew this beard.', 'Can you at least not tell the others?'],
  caught: ['Okay, okay! No hard feelings!', 'Shit. Worth a try.', 'It was his idea! Whose? Nobody!', "I wasn't going to use the gun. Much."],
  insult: ["What? I'm a dentist!", 'You think I look like a COP? Fuck you.', 'My own mother never called me that.', "That's the worst thing anybody ever said to me."],
  sold: ['Pleasure. I was never here.', 'If my wife asks, it was ice cream.', 'Same time tomorrow?', 'Smells strong. Good.', 'Keep the change. There is none.', "You're a lifesaver. Medically, probably not.", 'My week just got shorter.', 'Tell nobody. I tell everybody.'],
  great: ['Holy shit. Is this real?', "I'm telling everybody. I mean nobody.", 'Oh, that is the good stuff.', 'I can see it glowing from here.', 'Marry me. Or give me your number.', 'This is going to ruin my marriage.'],
  bad: ['Hey! This is oregano!', "I've had stronger tea, asshole!", 'You sold me a bath bomb!', 'My grandma cooks with this!', 'This is just... flour? FLOUR?'],
  sting: ['Dopa PD! Hands where I can see them!', 'Got you! Everybody move in!', 'You have the right to shut up!', "And that's a promotion for me!", 'Police! I practiced this in the mirror!'],
  stick: ['Change of plans. Give me the bag.', "So here's the thing. This is a robbery.", 'Bag. Now. Slowly.', 'I do want it. All of it. For free.'], took: ['Smart. Have a nice day.', 'Pleasure robbing you.', 'Best customer service in town.'], knows: ["Wait. You're... oh no. Sorry. Sorry!", 'Shit, it is YOU? Never mind! Nice jacket!', 'You? I quit. I quit crime. Bye.'],
  no: ['Do I look like I want {g}?', "I'm at work, man.", 'I quit. Twice today. Go away.', 'My kid is right there, asshole.', 'Not from you.', 'No thanks, I have a job interview.', 'I only take vitamins and bad advice.', 'Get a real job. Like me. I juggle.'], snitch: ["I'm calling the cops!", 'Police! POLICE!', 'I have a whistle and I will use it!'],
  bored: ['Forget it. I know another guy.', 'Hello? Fine. Whatever.', 'Worst dealer in Dopa City.'], dog: ['Why is {dog} growling at me?', 'Nice dog. Call it off. Please.', "It smells my... sandwich. That's all."],
};
/** what your regulars write. {n} and {g} as above */
export const TEXTS = {
  skids: ['got {g}? need {n}. my landlord is being weird again', '{n} {g} pls. band practice. nobody can play', 'bro. {n} {g}. its an emergency (its not)'], tuna: ['Night shift. {n} {g}. Forklift stays parked. Promise.', '{n} {g}. The new guy keeps singing.', 'Need {n} {g}. Not for the fish this time.'],
  brick: ['{n} {g}. LEG DAY. NO QUESTIONS.', 'PUT DOWN THE SALAD AND BRING {n} {g}', 'MY CALVES ARE LAUGHING AT ME. {n} {g}.'], kiki: ['babe!! {n} {g}!! boat party!! i do not have a boat!!', '{n} {g} pls, my ex is here and he looks GOOD', 'can u bring {n} {g}? and a phone charger? ily'],
  doyle: ['{n} {g} for the choir. God is watching, so bring the good kind.', 'My child. {n} {g}. Sunday was very long.', '{n} {g}. We ran out of wine and patience.'], socks: ['set starts soon. {n} {g} or i play jazz', 'yo {n} {g}. the bass is not hitting MY FEET', '{n} {g}. do not bring socks. long story'],
  abby: ['Good afternoon dear. {n} {g} for the book club. Nobody reads.', 'Dear, {n} {g} please. Harold must not find out.', '{n} {g}, the clean kind. Bridge got violent.'], tooth: ['My patients keep waking up. {n} {g}. Clean, please.', '{n} {g}. It is for a root canal. Mine, emotionally.', 'Need {n} {g}. My licence arrives any day now.'],
  marlowe: ['Another funeral, darling. {n} {g}. I need to look sad.', '{n} {g}. My late husband says hello.', 'Bring {n} {g}. Wear black. I am between husbands.'], reyes: ['Big vote ahead. {n} {g}. This number does not exist.', '{n} {g}. Pure. I am very tough on crime.', 'Press conference in an hour. {n} {g}. Hurry.'],
  trap_cop: ['Hello. I wish to buy {n} illegal {g}. Bring them. Thank you.', 'Good day. {n} {g}. Cash. This is a normal message.', 'Hi it is me, your friend. {n} {g}. Please confirm the crime.', 'Need {n} {g}. Speak clearly when you arrive.'], trap_thief: ['yo bring {n} {g}. come alone. no dog lol', '{n} {g}. double price. park far away. trust me', 'u dont know me. {n} {g}. bring ALL u have just in case'],
};
export const DEAL = {
  all: { hi: ['evening|Evening. Have a seat.', 'Table\'s open. Place your bet.', 'Glad you could join us.'], win: ['Nicely done.', 'Congratulations.', "That's yours."], lose: ['Bad luck.', 'The house wins.', 'Next time.'], big: ["That's the best win I've paid all week.", 'They felt that one upstairs.', 'Drinks are on you, I think.'], broke: ['Come back when you\'re funded.', "There's an ATM by the door.", 'Maybe call it a night.'], eye: ['Keep your hands on the table, please.', 'The camera is right above you.', "I'd stop doing that if I were you."], roll: ['Good luck.', "Let's see it."] },
  blackjack: { hi: ['Blackjack pays three to two.', 'Place your bets, please.', 'Room for one more. Sit down.'], lose: ['Dealer wins.', 'Dealer has it. Sorry.', 'Tough hand.'], win: ['Player wins.', 'Well played.', 'You read that right.'], big: ['Blackjack. Beautiful.', "I don't deal many of those."] },
  roulette: { hi: ['Place your bets.', 'Red or black?', "The wheel's been kind so far."], lose: ['Not this time.', 'The house takes it.', 'So close.'], win: ['Winner. Well picked.', 'The ball likes you.'], big: ['Straight up! What a hit!', "Nobody's hit that number all night."] },
  dice: { hi: ['New shooter coming out!', 'Dice are hot. Step up.', 'Place your bets. Who\'s throwing?'], lose: ['Seven out. Line away.', 'Dice are cold. New shooter.'], win: ['Winner! Pay the line!', 'Same shooter! Same dice!'], roll: ['Dice are out!', 'Here we go!'], big: ["Don't leave now, you're on fire!"] },
  poker: { hi: ['Seat\'s open. Blinds are up.', 'No limit. Good luck.', 'Shuffling up. Take a seat.'], win: ['Pot to the new player.', 'Ship it over.'], lose: ['Next hand.', 'Pot goes the other way.'], big: ["That's the biggest pot I've seen all week."] },
  race: { hi: ['Six gators, one lane each. Pick one.', 'Next race in a minute. Any bets?', 'Look at the odds, then at the gators.'], go: ["And they're off!", 'Gate is open! Go!'], lose: ['Not your gator today.', 'He started strong, though.'], win: ['Your gator! First at the wall!', 'Photo finish? No. All yours.'], big: ["A long shot! I can't believe it!"] },
  wheel: { hi: ['One free spin. On the house.', "Give it a good pull."], big: ["The car? They're going to fire me."] },
};
export const SCORE = {
  // people on the gaming floor
  floor: ["I'm up two hundred. Out of nine thousand.", 'One more spin, then we go.', 'My wife thinks I\'m at work.', "This machine's about to pay. I can feel it.", 'I should have stopped at ten.', "Don't touch that one. It's mine.", 'late|What time is it? There are no clocks.', 'They gave me a free room. I lost the house.', "Who wants to split a cab? I'm out.", "The gator's awake. Look.", "known|Is that who I think it is? At our table?", 'night|Every table is full tonight.'],
  staff: ['Drinks are free while you play.', 'Cash out at the cage, in the back.', "Please don't tap on the glass.", 'Welcome to the Gator.', 'Twelve-hour shift. Six to go.'], bar: ['House special. Go easy.', "That one's strong. Sip it.", 'hurt|You look like you need it.', 'Same again?'], cage: ['All clean. Have a good one.', "We don't ask. That's the service."], gator: ['He likes you now.', 'Eight hundred pounds. He eats twice a week.'],
  guard: ['No photos on the floor, please.', 'Keep the aisle clear, folks.', "Staff only behind that door.", 'bloody|You\'re dripping on the carpet.', "known|I know who you are. Behave, and we're fine.", 'Enjoy the evening.'],
  photo: ['Hey! No pictures in here!', 'Put the phone away. Now.'], thrown: ["That's enough. You're out.", "I said no pictures. Get out."],
  boss: ["There's a camera over every table.", 'You think you\'re the first to try that?', "I've been watching you for ten minutes."], fined: ["Good. We're done. Now play fair.", 'Smart. Go back to your table.'], joke: ["Ha. You've got nerve. Go on, get out of here.", 'All right. I believe about half of that.'], nojoke: ['Do I look like I\'m laughing?', "Wrong answer."],
  // the job
  open: ['EVERYBODY DOWN! NOW!', "STAY DOWN! WE ONLY WANT THE VAULT!"], power: ['What happened to the lights?', 'Everybody stay where you are!', 'Backup should have started by now.', 'I can\'t see a thing. Check the back.'], back: ['Lights are back! Check the vault!', 'Power\'s up! Everybody look around!'],
  jam: ['Drill\'s stuck! Get over here!', "It's jammed! Free the bit!"], vault: ['Oh my God. Look at it all.', "That's more than they said.", 'Bags open. Fill them up.'], full: ["I'm full! Let's move!", "Can't carry more! Go!"], second: ["Boss? There's another pick-up crew out front.", "The pick-up crew just got here. So who's that?"], onto: ["Wait. You're not the crew.", "That's not the pick-up crew!"], run: ["The gator's out! It's OUT!", 'Get on the tables! Get up!', 'Who let it out?!'], mate: ['Watch the door!', "We're clear. Keep going!", 'How long?'], matedown: ["They got one of ours!", 'Man down!'],
  crewin: ['Ready.', 'In position.', "Let's go."], done: ["Nobody has ever robbed the Gator, darling. Until you.", "The whole city's talking about it. I'm saying nothing."],
};
/** what the manager wants to know before he opens the vault. The first answer is the right one */
export const QUIZ = [
  ["You're early. Where's Jerry?", ["Out sick. You've got us today.", "Who's Jerry?", 'Dead.']],
  ['How many bags did we agree on?', ['As many as fit. Same as every week.', 'Bags? What bags?', 'All of them.']],
  ['You people normally use the dock.', ["Dock's blocked. We parked out front.", 'We like the carpet.', "We've never been here before."]],
  ["That's a new truck.", ["Old one's in the shop. Transmission.", "It's stolen.", 'What truck?']],
  ['Where\'s the paperwork?', ["In the truck. You'll get it on the way out.", "We don't have any.", 'What paperwork?']],
  ["You're sweating.", ["Air-con's dead in the truck.", "I'm nervous.", 'No, I\'m not.']],
];
/** what comes out of people when it gets serious: shoved, hit, aimed at, on the phone to the police, or lying on the floor */
export const NERVE = {
  fight: ["Okay. Now you've done it.", 'You want to do this? Fine.', 'Wrong day, asshole.', 'Hands up, then. Come on.', 'known|I know who you are. Still going to hit you.'],
  pal: ["Hey! That's my friend!", 'Get your hands off them!', 'You touch one of us, you get all of us.'],
  hero: ['Hey! Pick on somebody your size!', 'Leave them alone. Last warning.', "Nobody else is going to help? Then I will."],
  again: ["I'm not finished with you.", 'You hit like that? Get up here.', 'That was a cheap shot.'],
  gun: ['Back up! I will shoot you!', "You're not the only one carrying!", 'Bad idea. Really bad idea.'],
  carry: ["Touch me again. I'm carrying.", 'I have a permit. Keep going.', 'Look at my belt. Now look at me.'],
  square: ['Push me again. Go on.', 'You have a problem?', "Who do you think you're pushing?", 'One more. Give me one more.'],
  shoved: ['What the hell?', "Don't touch me!", 'What is your problem?', "Okay, okay. I'm moving."],
  plead: ["Stop it! They didn't do anything!", 'Please, just let them go!', 'Somebody help them!'],
  calling: ["Police? It's happening right now!", 'Hello? I need the police. Now.', 'armed|Police? They have a gun. Hurry.'],
  hangup: ["Okay! I'm hanging up! Look!", "I wasn't calling anybody!", "It's off! The phone is off!"],
  told: ["They're coming for you, asshole!", 'The cops are on their way!', 'I gave them your face!'],
  woke: ["Where's my tooth?", 'My head. Oh God, my head.', "I'm going home.", 'How long was I out?'],
  enough: ['Okay! Okay! You win!', "Enough! I'm done!", 'Stop. Please. My ribs.'],
  quit: ["I'm done! Don't shoot!", "Gun's down! Look! It's down!", "They don't pay me enough for this!", 'I give up! I give up!'],
  rout: ["Fuck this, I'm out!", "I'm not dying for this!", 'Everybody run!'],
  reload: ['Reloading!', 'Cover me!', "I'm out! Changing mags!"],
  flank: ['Go around! Go around!', "I'm moving up!", 'Get behind them!'],
  aim: ['Whoa! Whoa. Easy.', 'Okay. My hands are up.', "Don't. Please don't.", 'Take whatever you want.'],
  grit: ['You going to use that?', 'Put it away before I take it.', 'Do it. In front of everybody.'],
  bled: ["Please. I can't move.", "Don't leave me here!", "I'm cold. Why am I cold?", 'Call somebody. Please.'],
  spared: ['You... thank you.', "I won't forget this.", 'I never saw you. I swear.'],
  letgo: ["I'm going. I'm going.", "Thank you. I'm gone.", 'You will never see me again.'],
  payback: ['That was my rent, asshole!', 'Give it back. All of it.', 'Turn around. I want my money.'],
};
/** strangers who come up to you with something on their mind. me: what you answer, the rest is what they say back */
export const RUNIN = {
  hey: ['Hey! You!', 'Hey. Hold on a second.', 'You. Yes, you.', 'Got a minute?'],
  ignored: ['Fine. Walk away.', 'Rude.', "I'm talking to you! Unbelievable."],
  bump: { open: ["You walked right into me, asshole.", 'You got the whole sidewalk. Use it.', 'My coffee! Look at my shirt!'], me: { sorry: ['My mistake.'], stare: ['Say that again.'], shove: ['Move.'] },
    fine: ["Yeah. It was.", 'Next time look up.'], kind: ["No, it's fine. Long day.", 'Huh. Nobody ever says that.'], back: ['Forget it. I said nothing.', 'I... nothing. Have a nice day.'], on: ['I said watch it!', "You deaf? Fine. Let's go."] },
  toll: { open: ['This sidewalk costs fifty.', 'Fifty bucks to walk here. New rule.', "Nice shoes. They cost fifty to keep."], me: { pay: ['Here. Get yourself something nice.'], no: ['It was free yesterday.'], scare: ['Do you know who you just stopped?'] },
    paid: ['Pleasure. Walk safe.', 'See? Easy.'], on: ['Then we take it.', 'Bad choice.'], back: ["Shit. We're good. We're good.", 'We were joking. It was a joke.'], gun: ["I don't care who you are!", 'Then you can afford it!'] },
  jealous: { open: ['Are you the one texting my wife?', 'You were at my house on Tuesday.', "I found your number in my wife's phone."], me: { calm: ['Wrong person. I just got here.'], who: ['You have to tell me which wife.'], drink: ['Sounds like you need a drink. On me.'] },
    ok: ['Then who the hell is Marco?', "You don't look like a Marco. Sorry."], on: ["You're lying to my face!", "That's it. That's it!"], pal: ['Nobody ever asked how I am. Thanks.', "You're all right. I'll tell you something."] },
  watch: { open: ["Gold watch. Sixty. It was my father's.", 'You look like a watch person. Sixty.', 'Real gold. Nearly real. Sixty.'], me: { buy: ['Sixty. Show me.'], haggle: ['Twenty-five. Last offer.'], take: ['Give me the watch.'] },
    sold: ['You have a good eye. Goodbye.', 'No refunds. Goodbye.'], deal: ['You are killing me. Fine.', 'Twenty-five. My father is crying.'], no: ['Twenty-five? Get out of here.', "I'd sooner throw it in the sea."] },
  scare: { open: ['That guy owes me. Scare him. Two hundred.', 'Two hundred to frighten somebody. Alive.'], me: { take: ['Point at him.'], more: ['Three hundred.'], no: ['Do it yourself.'] },
    go: ["That one. Don't kill him. I mean it.", 'Over there. Scare him, nothing more.'], more: ["Three. But he stays alive.", 'Fine. Three. No blood.'], cheap: ['Then I ask somebody cheaper.', 'Two or nothing. So, nothing.'], bye: ["Worth asking.", 'Keep it to yourself, then.'], him: ["I'll pay! Tell them I'll pay!", "I have the money! I'll bring it today!"] },
  lost: { open: ["Sorry, where is the beach from here?", 'Hi! We are so lost. The beach?', 'Do you know how to get to the water?'], me: { help: ['Straight down. You can smell it.'], lie: ['Through the docks. Ask for Big Tony.'], rob: ['Nice camera.'] },
    thanks: ['You are so kind! Here, for you.', 'Everybody here is so nice!'], lied: ['Big Tony! Got it! Thank you!', "Is it a restaurant? We'll find it!"] },
  snap: { open: ['I filmed what you did. Two hundred.', 'Great video of you back there. Two hundred.'], me: { pay: ['Delete it. In front of me.'], take: ['Give me the phone.'], bluff: ['Send it. See who believes you.'] },
    paid: ['Deleted. Look. All gone.', 'Nice doing business.'], gave: ["Take it! It's not even insured!", 'Okay! Here! Take it!'], ran: ['Help! Police!', "You're going to jail!"], fold: ['I... never mind. Bad idea.', "There's no video. I was hoping."] },
  fan: { open: ["You're... wow. Can I get a picture?", 'Oh my God. A selfie? Please?', "My cousin won't believe this. One photo?"], me: { pose: ['One. Make it quick.'], charge: ['Twenty bucks.'], no: ['Delete my face.'] },
    snap: ['Best day of my life!', 'This is going on the fridge.'], paid: ['Worth it. So worth it.', 'Twenty? I would have paid fifty.'], sad: ['Okay. Sorry. Sorry.', 'So it is true what they say.'] },
  bet: { open: ["Hundred says you can't knock me out.", "You look soft. Hundred bucks. Just fists."], me: { take: ['A hundred. Come here.'], more: ['Make it three.'], no: ['Go to the gym.'] },
    go: ['Fists only. Come on!', 'First one asleep pays.'], bye: ["That's what they all say.", 'Thought so.'], won: ['Lie down. You owe me.', 'Easy money.'], cheat: ['I said fists! Fists!', "That's cheating! That's a gun!"] },
  payback: { open: ["That's the one. That's who robbed me.", 'Remember me? You took my wallet.'], me: { give: ['Here. We never met.'], fight: ['You brought friends. Good.'], scare: ['You want to lose more than a wallet?'] },
    even: ['And fifty for my time. Now we are even.', "Don't come down this street again."], on: ['All of us. Now.', 'Hold them. I go first.'], back: ["This isn't worth it. Come on.", 'Let it go. Let it go.'], gun: ['Not this time!', 'I came prepared!'] },
  chat: { me: { ask: ['What do you hear around here?'], nice: ['You look like you own this street.', 'Good jacket. I mean it.', 'Have a good one, all right?'], insult: ['Did you get dressed in the dark?', 'Is that your face or a bet you lost?', 'I have stepped in better company.'] },
    map: ["Somebody hides things near here. That way.", 'There is a stash. You did not get it from me.'], know: ["I mind my business. You should too.", 'Nothing you want to hear.', 'baron|Everybody pays the Baron. That is the news.', 'gone|It got quiet since the Baron left.', 'night|Stay under the lights at this hour.', 'docks|Containers come in after dark. Ask nobody.', 'beach|Rich people. Unlocked cars. Say no more.'], glad: ['Ha! You made my day.', 'Finally, somebody with manners.', 'Are you flirting or selling?'], gift: ['Here. Get yourself a coffee.', 'You need this more than me.'], odd: ['Okay? Thanks, I guess.', 'What do you want from me?'] },
};
