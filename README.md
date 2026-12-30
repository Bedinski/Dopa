# Dopa City

An isometric open-world crime game for phones and computers. Plain ES modules and three.js, no build step. Contains violence, blood, strong language and drug references.

**The loop:** cause trouble, earn dirty cash, and let your wanted stars multiply every payout. Then lose the police and bank it. Get busted and the dirty cash is gone (half of it once you are a Shot Caller); get killed and you drop a quarter. Failing a job never costs cash. Banked money buys guns, upgrades and four businesses. Finish the eight story jobs and own every business to take the city. After the story, the arrow leads to the next business you can afford, or to a job that helps pay for it.

**The first three minutes** are an ambush: a man on the quay hands you your cousin's bag, two cars full of gunmen want it back, and you learn cover, shooting, stealing a car and losing the police because you have to.

**Gunfights** are about cover. Let go of the stick next to a parked car, a planter or the corner of a house and you duck behind it. Tap somebody to lean out and shoot, and go back down to reload. They do the same: they run for cover, wait for you to show yourself, come around the side, and throw something if you never move. See [Cover](#cover).

**Growing into it**

- **Respect** has six ranks, Nobody to Kingpin. Each one unlocks something on your phone: a car to the kerb, a lift to the job, a crew, a police captain on the payroll. Strangers and contacts talk to you differently.
- **Loot** drops from people, wrecks, jobs and heists in five colours: grey, green, blue (Rare), purple (Epic) and orange (Legendary). It picks itself up and the best piece is worn automatically. See [Loot](#loot).
- **Levels** give a choice of one skill from three cards. Some pairs of skills unlock a combo.
- **Friends:** each job for Lou, Vin or Dice counts towards their two favours.
- **Rampage** charges as you land hits. One tap for seven seconds of free bullets, more damage and less pain.
- **Guns** learn tricks as you use them: three each for the pistol, SMG and shotgun, after 15, 45 and 100 people beaten with them. Your phone's Bag tab shows the progress.
- **Named enemies** wear armour, fire long bursts or blow up when they drop. They have a gold ring, a health bar and better loot.
- **Corners:** twelve of them, held by four crews. Beat the crew at the flag and the corner pays you every minute, with two of your people standing guard. Rivals try to take corners back: go there, pay to send people, or lose it.
- **The workshop:** every car and every gun in parts. Engine, tires, brakes, armor, nitro and a plow; paint, finishes, flames, neon, spoilers and a giant donut for the roof. Barrels, magazines, sights, triggers, bullets and colors for the guns. See [Workshop](#workshop).
- **Stealing to order:** five car dealers with their own taste and prices that move, and a short list of cars somebody wants badly right now. See [Stolen cars](#stolen-cars).
- **Trading:** six neighbourhoods, five products, prices that drift and move as you buy and sell. Shortages pay double. A bust costs you the bag.
- **The dog:** a stray turns up. Pet it, name it, and it bites whoever attacks you, fetches loot and rides along. A close friend sniffs out mixtapes.
- **Throwables:** grenades and molotovs from Ammo or off the dead.
- **Shop heists:** four shops you can walk into: a deli, a pawn shop, a pharmacy and a jeweller. Look around first, then pick your way: pull a gun and work through staff, guard and glass before the cops arrive; slip behind the counter, find the code and empty the safe with nobody the wiser (pays half as much again); or grab somebody and make the others fill your bag. Sell stolen jewelry at the pawn shop or to Vin.
- **The Golden Gator:** a casino you can walk around in. Blackjack, roulette, dice, hold'em against three regulars, three slot machines, alligator racing and a free wheel, all with one thumb. Honest odds, a jackpot, a cage that washes money, better treatment the more you bet, and ways to cheat if you can live with the pit boss.
- **The casino job:** a plan on your phone, two errands, photos from the floor, a crew that wants its cut, and three different heists in the same building: in the dark, in a stolen uniform, or with a drill. Then you still have to drive the money home.
- **Hostages:** grab anybody, cops included. They stop bullets, they have pockets, and the police will bargain: cash, a car, drugs or a way out. Free somebody to look reasonable, hurt somebody to raise the price.
- **Robbing people:** a warning shot, a kneecap, or the end of the conversation. Each changes what they give up and who hears about it.
- **One goal at a time:** the line under the map is the one thing you are doing, and the arrow, the map and its color agree with it. Tap it (J on a computer) for a list of everything open, most urgent first, and tap another one to follow that instead.
- **Cars and people:** a tap is a tap. Walking speed gets you sworn at, town speed knocks somebody down and hurts them, and it takes a real run-up to kill.
- **People fight back:** everybody has a temper. Some freeze, some run, some hide, some call the police, some swing first and a few have a gun of their own. See [Violence is a decision](#violence-is-a-decision).
- **Dating:** eight women with a story of their own and everybody else in the city. Flirting, numbers, texts, eight kinds of dates, presents, a girlfriend who rides along, and trouble if you want two. See [Dating](#dating).
- **People come to you:** a toll on the sidewalk, a jealous boyfriend, a watch that may be real, a bet on a fist fight, a job scaring somebody. Always a line, two or three answers, and something that follows.
- **Drugs:** seven of them, each with an upside, a downside and a comedown. Take them, or throw them at people and watch. They come cut, street, clean or pure, and at the mixing table in the loft they turn into something else. See [Chemistry](#chemistry).
- **Daily contracts:** three a day, with something rare for doing them all.
- **Side bets** (three small goals), **shipments** (guarded crates, purple on the map) and **Last Stand** (waves, a pick after each, walk away with the pot) fill the time between jobs.

## Run it

Any static server works, for example `python3 -m http.server`, then open the address on a phone or a computer. Every push also deploys to GitHub Pages through `.github/workflows/pages.yml`.

## Street people

Strangers have moods and opinions. Around them work food vendors, builders, buskers, beggars, dealers, night-time street workers, tourists, joggers, preachers, gang members and beat cops, placed by neighbourhood and time of day. Vendors heal you, dealers fill Rampage, street workers (fur, knee boots, big hair, street corners, after dark) sell pillow talk: secrets worth having. The wild ones fill in the rest: shirtless bodybuilders flexing on the beach among the bikinis, party girls in crop tops and miniskirts, camo survivalists, bikers, punks and sunburnt drunks. Touch one gang member and the whole corner turns on you. Robbing people back to back pays more each time, until somebody calls it in.

Around 60 people fill the few blocks near you (38 on Low graphics), many of them in groups at cafes, benches and beach umbrellas. Anyone hidden by a tree, an awning or a nearby wall is painted through it, and enemies glow red.

## Cutscenes and conversations

Story moments and conversations cut to a close-up with detailed faces, expressions and a few answers to pick from. Answers matter: they change your pay, trust, respect, gear or Rampage, and one decides what happens to the Baron. Walk up to a street person and tap Talk for theirs. Skip jumps to the end. Close-up people load only when needed, and a conversation still works as plain text if one fails to load.

## What people say

### People who matter

Fourteen people have a name, a corner and a memory: Nando and his hot dogs, Ozzie who deals, Ruby, Sherry and Pixie, Walt who used to drive a cab, Nia who plays, Reverend Cole, Kyle, Kaylee, Hutch, Moose, Cricket and Officer Decker. `src/folktalk.js` holds what they say, `src/folk.js` runs them.

- **Trust.** Do somebody a favor (a mark over the head means they have one) and they pay you, then help: free food, a place to hide, a tip-off about undercover cops, a cheaper laundry, a bodyguard. A second favor makes it better.
- **Grudges.** Rob or hurt one and prices double until you pay them back. Kill one and somebody else takes the corner, once.
- **News is true.** Whatever they tell you, or you overhear, happens: which district pays double, where a wanted car is, the code to a shop's safe, a stash, a fixed bet, a house a third off, a corner with nobody on it.
- **Strangers.** Now and then somebody waves: they were just robbed, are owed money, need a ride, a parcel moved, a phone gone. Give it back or keep it. They look for you later, either way.

Every other line lives in `src/talk.js` (the street), `src/script.js` (phone calls, barks, contacts) or `src/scenes.js` (close-ups and the story). Three rules keep it from turning into noise:

1. A line is about something that is happening: you, the place, the hour, or whatever the speaker is busy with.
2. It is what that person would say, about something they want, lost or know. No joke that could come from anybody anywhere.
3. It fits in a bubble, 58 characters at most.

A line can ask for its moment with tags in front: `'night,beach|Beach is better at night.'` only comes up at night on the beach. `src/moment.js` knows the tags: time, weather, neighbourhood, who you are to people, what you carry, blood, the dog, shots and killings nearby, whose corner this is, how far the story is, and the last few minutes of news (a robbed shop, the casino, a corner, a big chase). `{shop}` and friends are filled in from that news. Conversations between strangers start when you are close enough to listen, run from the first word to the last, and only one plays at a time. `test/talk.test.mjs` fails when a line is too long, is there twice, mentions rain without asking for rain, or turns up at the wrong moment.

## Controls

### On a phone

One thumb is enough. The street itself is the button.

| Touch | On foot | Driving |
|---|---|---|
| Hold and drag anywhere | Move. You pick the right gun by yourself and roll away when it goes badly | Point where you want to go. Sharp turns drift by themselves |
| Let go next to a car, a planter or a corner | Take cover while somebody is shooting at you. Moving leaves it | |
| Tap an enemy | Shoot that one until they drop. From cover: lean out, shoot, back down | |
| Tap a stranger | Walk up to them. Tap again to threaten them: your gun points first, and shoots if you keep at it | |
| Tap a car | Run over and get in, even if somebody is driving it | |
| Tap the ground | Run there | |
| Flick, either thumb | Dodge that way. Dodge as the red line lights up for a moment of slow motion | |
| Press and hold a spot or an enemy | A ring fills. Let go to throw what you carry. Slide back onto yourself to cancel | The same, out of the window |
| Drag a second finger, anywhere | Aim and fire by hand while you keep moving | |
| Big button | Tap to attack the nearest enemy, hold to keep firing, drag to aim. On a stranger the first tap only points | Boost |
| Other buttons, only when useful | Rob, Threaten, Talk, Rampage, enter, buy | Get out, Rampage, respray, sell, bank |

The camera hangs low and close behind a wide lens: you fill about 12% of the height on a computer, 13% on a phone on its side and 8% on an upright phone, and still see well up the street. In a fight it slides over, and pulls back only as far as it has to, to keep you and the nearest attackers in view and out from under your thumbs. Red marks on the edge of the screen point at the rest.

Tap the minimap for the full map, settings and stats. Set Controls to Full there for separate roll, drift, swap and fire buttons. Camera distance, gore, left-handed buttons and button size are in there too. The phone next to it holds calls, side bets, gear and skills.

## Loot

Ten slots: four guns, vest, shoes, chain, gloves, shades and watch. Each has three or four kinds of thing in it, and each colour adds more properties, so names like *Burning Riot Gun of Tips* say what they do. The numbers and chances live in `src/gear.js`, the special effects in `src/perks.js`, the screen in `src/bag.js`.

| Who | Drops something | Grey | Green | Blue | Purple | Orange |
|---|---|---|---|---|---|---|
| People on the street | 3% | 54% | 26% | 13% | 5% | 2% |
| Gang members | 30% | 54% | 26% | 13% | 5% | 2% |
| Cops | 16% | 40% | 30% | 20% | 8% | 2% |
| Wrecked cop cars | 25% | 40% | 30% | 20% | 8% | 2% |
| Jobs and side bets | always | | 45% | 35% | 15% | 5% |
| Named enemies | always | | | 62% | 28% | 10% |
| Bosses | always | | | | 60% | 40% |

Luck from gear and skills lifts blue, purple and orange. The game shows the same table with your luck already counted, under Phone, Bag, Drop chances. Eighteen drops without a purple guarantee one, seventy without an orange do too.

There are twenty legendary pieces, two per slot, each with a rule of its own: The Divorce always takes something off up close, Airmail rockets steer themselves, Sunday Best gets you up from a killing hit. A legendary piece is never taken off for you. Spares are sold or broken into parts, and parts bring an old favourite up to your level.

## Street

Carry product and stand still: people walk up, one at a time, and the yellow button sells. A few of them are not what they say.

- **Undercover cops** sound like cops. Tap Check and listen to the answer, then Cop! to send them home, or walk away. Sell to one and you get a star and lose what you handed over. Every sale warms up the street, and a hot street has more of them, plus uniforms who watch. It cools down when you move on.
- **Stick-ups** cost you half the bag, or a fight. Drop the one who runs off with it and you have it back. The better known you are, the more of them recognize you in time.
- **Orders** come by phone from ten regulars, each with a favourite product, a lowest quality and two effects they pay extra for. Hearts mean bigger orders and better prices. Messages from a new number are worth double, or a trap.
- **Your corners** sell whatever you leave with your people there, and lose it when the corner is lost.

People in `src/street.js`, words in `STREET` and `TEXTS` in `src/talk.js`.

## Phone

A home screen, one icon per app, a red number where something waits. **Hunch** is the one with the money in it: five questions at a time, a price for Yes and for No, bets you can cash out while the day is still deciding. The odds are honest (there is a test for it) and the house takes two cents a ticket. Some questions are about things you can go and do yourself; the app catches on and pays less the next time. The same app sells shares in seven companies, and what you do in the city moves them. An open phone stops the city and draws nothing.

`src/phone.js` is the home screen, `src/hunch.js` the odds and the shares, `src/headlines.js` every question with both answers.

## Influence

Ten tiers, from **Nobody** to **El Jefe**. Finishing work earns respect and nothing loses it. Every tier opens something that reaches into the rest of the game, and at every tier you say how you got there: **feared** or **loved**, two different bonuses, for good.

| Tier | Respect | What opens |
| --- | --- | --- |
| Runner | 90 | A car or a driver on call, cheaper ammo |
| Earner | 280 | A crew of two, bigger pockets, returning buyers |
| Enforcer | 420 | 25% more from robberies, police wait longer when you hold somebody |
| Shot Caller | 560 | The captain, the lawyer |
| Capo | 730 | Nobody breaks into what you own, corners pay 50% more and half the attacks never reach you |
| Underboss | 900 | A third gun, nobody swings back, the casino crew takes a third less |
| Kingpin | 1,300 | Everything you own pays double, the fastest car, the casino is slower to notice cheating |
| Untouchable | 2,000 | Small crimes stop counting, busts cost nothing, one call brings five guns |
| El Jefe | 3,000 and the story done | Triple income, silver or lead for any cop, the white suit, the golden car, a statue in Sunset Park |

`src/respect.js` has the tiers and choices, `src/reign.js` the page on the phone, the way people greet you, and the statue.

## Trips and blackouts

**Jelly** takes you to one other city for twenty-four seconds, **Toad** to three in a row, with a giant toad for a guide. There are seven: animal heads and mushrooms, rubber duck traffic, the bottom of the sea, a candy shop, a comic book, a street full of eyes, and the moon. All seven come round before any comes twice. Each one helps you in its own way and says how: on the moon people fly when you punch them, in the candy shop you heal, among the ducks your nitro never runs out. Walk into anything gold and find out afterwards what it was. The camera, your feet and your aim stay exactly as they are: colors, faces and things change, nothing sways, bends or blurs.

**Last Call** gives you four good seconds and then switches the lights off. So does Knock on top of anything else. You wake up hours later in another part of town with three things to look at: the bodies, the ring on your finger, a police car with the seat set to your height. Look at as many as you like and say what you think you did. One clue pays three times as much as three, a wrong answer costs nothing, and Skip ends it at once.

Whatever it was, it really happened. There are ten nights, and none comes twice until you have had them all: a killing spree goes on your record and into your police file, cleaning up a gang counts for the good side, a wedding costs you the rings and leaves you in a suit, and you may own a car, a corner or a house you do not remember buying. It never happens in the middle of a job, a robbery or a standoff, and nobody is looking for you in the morning.

Only two markets each sell Toad and Last Call. Thrown, Toad makes people hop about like frogs, and Last Call puts them to sleep until they have forgotten who you are.

The code is in `src/trip.js` and `src/blackout.js`.

## Infamy

A second reputation, for how you treat people. It has two sides, and one name counts at a time: the newest, until you pick one yourself under Infamy on the phone.

| Name | Earned by | You get | Police who know you |
| --- | --- | --- | --- |
| Menace | 15, 60, 180 civilians and cops | Robberies pay 15 to 40% more, few people argue | Shoot in a panic, one more car |
| Lunatic | Five kills in one go, 2, 6, 15 times | Longer Rampage that fills faster | Run when you start one |
| Psycho | 8, 25, 65 with your fists or as executions | Kills up close heal you | Nobody dares to cuff you at one star, then they shoot sooner |
| Serial Killer | 6, 20, 50 nobody saw. The papers name you after your favorite way | Lose the police faster | One car fewer, and Detective Sloan |
| Badge Collector | 8, 30, 90 cops | Dead cops leave armor or a badge | SWAT one star early |
| Firebug | 10, 35, 100 with fire or explosions | Bigger explosions | Park far away |
| Road Hazard | 8, 30, 90 run over | Harder rams, longer boost | Early roadblocks nobody wants to stand in |
| Butcher | 10, 35, 100 arms and legs | More limbs | Some faint |
| Boogeyman | Five of the names above | Nobody argues, more double hits | Nobody answers a call after dark |

The good side counts gangsters, muggers and people saved. Bystanders, cops and robberies cost points, and the city can take the name back.

| Tier | Good deeds | You get | But |
| --- | --- | --- | --- |
| Good Neighbor | 30 | Tips about trouble, small gifts, 10% more respect | Robbing pays 25% less |
| Vigilante | 110 | Explain yourself to a cop and lose up to two stars | Gangs send people after you, robbing pays 40% less |
| Guardian | 280 | Slower police, bystanders throw bottles for you | More of them, robbing pays half |
| Folk Hero | 650 | Somebody hides you in the middle of a chase | Their best come, robbing pays 60% less |

The police only change how they work after three chases. Then a yellow **Boo!** next to a cop sends him running, Detective Sloan may walk up for a talk, and a records clerk can lose your file for money. Muggings happen around you for anybody to stop, and somebody out there copies your act.

`src/fame.js` has the names and numbers, `src/infamy.js` plays them out.

## Dating

There are a lot of women in this city and any of them can like you. Everybody is an adult with a job and a temper of her own.

- **Meeting somebody:** eight women have a story and a favourite place, from a getaway driver at the docks to a singer at the club. Your phone shows where they are, and when things are quiet one of them walks up to you. Any woman on the street can be flirted with too: pick a line, read her mood, get the number or get laughed at. Or swipe on **Smolder**.
- **Texts:** they write to you. Three answers, one tap.
- **Dates:** dinner, dancing, a night drive, the beach, the casino, target practice, robbing a store together, or a movie at your place. Each is a talk with a small one-thumb game in the middle, and everybody likes something else. Presents work if you remember what she said.
- **Getting closer:** just met, flirting, dating, girlfriend, ride or die. Every step asks for something: a kiss, the question, a favor. The favor is a job of its own.
- **What it does for you:** each one is good at something, and closer is stronger. Faster cars, cheaper doctors, less heat, better loot. Your girlfriend counts in full, whoever you see besides her a little.
- **Out together:** she walks with you, rides along, talks back, and fights if she is the type. She never dies: she goes down, and you help her up. Do ugly things in front of the wrong one and she goes home.
- **Home:** a night at your place ends at the bedroom door and picks up over coffee. You wake up healed and stronger for ten minutes. Ride or die can move in, leave you money, and get you out of jail once in a while.
- **Trouble:** see two at once and it may get out. Own up, lie, or ask for something open, and hope she is the type. Exes come back for something they love.

`src/women.js` is who they are, `src/lovetalk.js` what a temper sounds like, `src/love.js` runs it, `src/dates.js` plays the scenes, `src/favors.js` holds the favors and `src/smolder.js` is the app.

## Homes

Ten places with a sign outside, from a motel room to the villa, each with a price that belongs to its neighborhood. The index of all six moves by itself, drops when you shoot the place up and rises with the corners you hold. The **Homes** app has the charts, the listings and your own.

- **Viewing.** Somebody is waiting inside to sell it to you, and there are eight of them: one adds an alligator, one pays you to join her oil business, one comes with a religion, one takes four percent off per punch in the face. Everything wrong with the place is a button: point at it, hear the excuse, and the price drops.
- **What you find.** Thirteen kinds of trouble: a stranger cooking pills, squatters, clowns, tenants who never left, a rug with shoes, a safe, a hologram of the last owner. Every one can be thrown out, and most can be kept and put to work.
- **Fixing it up.** The board by the door: walls, a cleaning crew, three styles (each neighborhood pays more for one), six extras you can use. Every line says what it adds to the price before you pay.
- **Then** live there, throw parties for people who buy what you carry, rent it to tenants with problems, or put it on the market and wait for offers. Selling a house with a lab in it is how you meet the police.
- Burglars call ahead, in a way: your neighbor phones and you have three minutes to get there. An alligator or a shark tank solves that for good.

`src/homes.js` is what there is, `src/realtors.js` who sells it and what they say, `src/interior.js` draws the rooms, `src/estate.js` runs it.

## Spending it

**Drip or Drown** (Downtown) sells fifteen outfits. Each does one thing for you, from 12% less heat to better product prices, colors are free, and the close-ups wear what you bought. `src/clothes.js` is the list, `src/threads.js` the shop and the closet on your phone.

**Pico Motors** (Midtown) has three cars on the floor and the rest on the screen: nine ordinary ones, eight one-of-a-kinds and one deal a day. Drive it round the block for 75 seconds, pay now, or pay 30% now and the rest by the minute. Miss two payments and a tow truck comes. `src/motors.js`.

**Businesses**: seven of them, each a room you walk into. Upgrade it twice, give somebody the keys (cousin Dale, Uncle Sal, Brenda, a retired judge, an MBA who cuts corners), and choose how filthy the trade in the back is. They call when something goes wrong, with two answers to choose from, and now and then a crew is inside breaking things. Run well, each one pays for itself in roughly ten to fifteen minutes. The door says how long, a bar shows how much has come back so far, and they earn a third of their usual rate while the game is closed, for up to two hours. Each has one thing to do there and one perk that follows you around:

| Business | There | Everywhere |
| --- | --- | --- |
| Pixel Arcade | Cop Whacker | 10% more experience |
| The Greasy Gull | Eat | 15 more health |
| Suds Laundry | Wash your cash, 10% on top | the same at its door |
| Iron Temple | Lift for health you keep, up to 20 | Fists hit 40% harder |
| Club Velvet | Buy everybody a drink | Product sells for 10% more |
| Cabbage Cabs | A cab | A cab from your phone |
| Harbor Cargo | Open what fell off a ship | a crate every five minutes |

`src/firms.js` has the businesses, bosses, calls and rooms, `src/biz.js` runs them, `src/hall.js` is what every room that comes and goes has in common.

## Chemistry

| Grade | Price | Good part | Bad part |
|---|---|---|---|
| Cut | ×0.6 | 60%, and shorter | Half as bad again |
| Street | ×1 | As described | As described |
| Clean | ×1.45 | 120%, longer | 70% |
| Pure | ×2.1 | 145%, longest | 40% |

Every market has its own batch, and it changes every few minutes. At the mixing table you tip in one of eight things you can buy in any shop, from Zap Cola to horse pills. Each adds an effect, up to three, and some react with what is already there: something spicy and a can of cola make Dragon, and Dragon with mouthwash makes the best thing in the game. Seventeen effects, a recipe book that fills in as you find them, and nearly seven hundred versions of each drug. All of them work on you, most of them work on whoever you throw them at. Cutting gives twice as much a grade worse, purifying half as much a grade better. The chemistry is invented; the rules live in `src/goods.js`, the table in `src/lab.js`.

## Workshop

Drive into a spray shop (or your garage at the loft) and press the yellow button; guns are worked on at the bench in Ammo's. The thing turns on top of the screen, the parts are below it, and trying anything on is free: the bars show what would change, and only the yellow button costs money. A look you bought once is yours to swap back.

The first thing you fit makes a stolen car your own. Up to eight wait in the garage, the last one you drove comes when you call, and a wrecked one can be rebuilt. `src/custom.js` holds every part, price and effect, `src/carkit.js` and `src/guns3d.js` build what you see, `src/stage.js` is the little showroom and `src/workshop.js` the screen. Nothing is drawn while the picture stands still.

## Stolen cars

| Dealer | Where | Pays well for | Dents |
|---|---|---|---|
| Vin | The chop shop | Nothing, but takes anything | Shrugs |
| Sunny | Ocean Strip | Sports cars, muscle, hatchbacks | Hates them |
| The Colonel | The Docks | SUVs, pickups, vans, trucks, buses | Fine |
| Auntie Rosa | Old Town | Family cars and cabs, and she feeds you | Minds a bit |
| Moth | Midtown, after dark | Police cars and armored trucks | Fine |

Prices drift all the time, fall when you bring the same car again and again, and rise by 10% at three, eight and sixteen deliveries. Up to four cars are wanted at any moment, for a limited time and about twice the money: some alarmed, some guarded, some only without a scratch. One tap in the phone's Cars tab finds one and marks it, and once you are in it the arrow leads to the buyer. It all lives in `src/boost.js`.

## Saving

The game saves by itself: every eight seconds of play, whenever something important happens, and when the page is hidden or closed. It keeps where you stand, the car you were in, health, ammo, cash, the time of day and the job you were on, which it offers to restart. `src/keep.js` writes two slots in turn, each with a checksum, and mirrors them to the browser's database once a minute, so a crash, a half-written save or cleared storage costs seconds rather than the game. Everything read back is checked and repaired. A second tab takes over and the first one stops writing. New game keeps the old one, and Menu, Move to another phone turns a save into a code you can paste elsewhere.

## Focus

When somebody wants you dead and you hold a loaded gun, a blue Focus button appears. Tap it and time drops to a fifth, the camera goes in on that person and six marks show what you can hit: head, body, each arm, each leg. One tap is one shot, and it lands. When they are finished the view slides to the next one by itself. Tap somebody else to switch, or let go with the big button.

It costs you the rest of the street. The map, your health, the markers and most of the sound are gone, everything around the target turns dark, you stand still, and anybody you are not looking at hurts you half as much again. The bar lasts about five seconds, shots and pain drain it, and it fills slowly by itself or a little with every head.

## Cover

`src/cover.js` finds the places. For every solid thing nearby (parked cars, planters, dumpsters, cabinets, crates, walls) it works out which side is hidden from the person shooting at you, so there is nothing to place by hand and it works on every street. A search takes about a hundredth of a millisecond.

- **Down**, bullets from the front stop at whatever you are behind. From the side they do not. Cars take the hits, and a car that takes too many burns.
- **Up**, you can shoot and be shot. Somebody who has only just come up is harder to hit.
- **In the open** three people shoot at you at once instead of two, sooner and straighter. Running helps.
- **They** run bent over from one thing to the next, duck when bullets hit what they are behind, change places, and send somebody around the side. Shotguns walk straight at you. Sit still for six seconds and one of them throws a grenade or a bottle: a red ring shows where it lands.
- You get your breath back sooner behind something.

`src/opening.js` is the ambush that teaches all of it.

## Violence is a decision

Fights are slower than they look in most shooters of this kind, and nobody has to die in them.

- **Point first.** Your gun stays away until you use it. The first press on a stranger only points it at them, and that is an event of its own: hands up, a chase, a phone call, or a gun pointed back. Then you choose: threaten, rob, kneecap, let go, or press again to shoot. Enemies get shot straight away, and automatic aim never picks a stranger.
- **Hits look like hits.** A bullet rocks the body the way it flies, takes a step or two out of them, and a leg shot or one too many puts them on a knee. A punch hurts when the fist arrives. Somebody shot while throwing drops the bottle at their own feet.
- **They come around the corner.** Gangsters, police, your crew and you yourself, when you tap somebody, find the way around houses and containers instead of running against the wall.
- **Down is not dead.** Bullets make people stagger and drop. On the ground they can be robbed, spared or finished. Fists put people to sleep, and they wake up again. Getting an enemy out of the fight pays the same as killing them.
- **Fists.** Your first punch at a stranger is a shove. What comes back depends on them. They wind up before they swing, so step back or dodge, then hit. A raised guard stops punches but not a kick. Two at most swing at the same time. Bare hands get bare hands back unless you pick a gun yourself.
- **Guns** need reloading: twelve shots in the pistol, thirty in the SMG, six in the shotgun. The other side reloads too. See [Cover](#cover).
- **Friends and heroes** step in, two at most. Now and then a bystander with a gun decides that they have seen enough.
- **Witnesses** have to finish the call. You have five and a half seconds to talk them out of it, or be gone. A cop who sees it needs no phone, and by the third person you shoot in a row nobody does: a dozen is worth three stars. Bad driving is only bad driving.
- **Police on foot come in waves.** Whoever goes down holds up the next car, so there is a moment to reload, talk or run.
- **The street remembers.** Shots empty the block for a while. Somebody you robbed may come back with friends.

`src/nerve.js` holds the tempers, `src/caution.js` the first press, `src/runin.js` the people who walk up to you.

## In pieces

Bullets mostly leave people whole. Limbs are for shotguns up close, explosions, fast cars, Rampage and shots you aim in Focus.


Losing a limb takes away what that limb did, and every combination has its own way of carrying on (`src/maim.js`):

| Gone | What they do |
|---|---|
| Left arm | Stagger, holding the hole. A gunman keeps shooting, badly |
| Right arm | Drop the gun, then pull a spare with the left |
| Both arms | Run in circles until they trip |
| Left leg | Hop for it, fall, try again |
| Right leg | Shuffle backwards on the seat of their pants, throw you the wallet, beg |
| Both legs | Crawl on the belly, hand over hand |
| Left arm and leg | Roll away like a barrel |
| Right arm and leg | Spin on the spot, kicking |
| Left arm, right leg | Swim for it on one side |
| Right arm, left leg | Three-point crawl |
| Both arms, left leg | Inch along like a caterpillar |
| Both arms, right leg | Shove along on the back, staring at you |
| All but the right arm | Reach, haul, rest, reach again |
| All but the left arm | Come for your ankle and hang on. Dodge to get loose |
| Everything | Lie there and insult you |

Shots that take nothing off still leave a wound: belly, shoulder, thigh or throat, each held and walked differently. Some bodies take a few steps without a head, some go down on their knees first. The fewer parts are left, the sooner they bleed out, and it counts as yours. Nobody wastes bullets on somebody who is done for: walk up to finish or rob them.


## Tests

`npm install && npx playwright install chromium && npm test` runs the whole game in a real browser: every system, a full story played by a bot that can only do what a thumb can, six phone sizes, two computer screens, real keys and a real mouse, old and broken saves, and speed. It takes about three minutes.

`node test/run.mjs heist` runs one file, `--only "words"` one test, `--shots` keeps pictures in `test/out`, `--list` shows everything there is. A test gets the running game as `T` (`test/page.js`): `T.fresh()` for a clean street, `T.run(2)` for two seconds of play, `T.press('Rob')` for a button.

## Code

| File | What it does |
|---|---|
| `src/main.js` | Boot, loop, camera, money, shops, rooms, saves |
| `src/sim.js` | Cars, traffic, people, weapons, police |
| `src/jobs.js` | Story jobs and side gigs, written as generators |
| `src/loot.js`, `src/hustle.js`, `src/respect.js` | Gear, rarity, skills, side bets, ranks and favours: data and maths only |
| `src/script.js` | Phone calls and barks |
| `src/scenes.js` | Cutscenes and briefings: lines, answers and what they do |
| `src/folk.js`, `src/folktalk.js` | Named people on the street, favors, strangers with a problem, news that is true |
| `src/scene.js` | The close-up stage: lights, shots, background, dialogue flow |
| `src/cast.js`, `src/faces.js` | Close-up people and their expressions; small portraits for phone calls |
| `src/city.js`, `src/rooms.js`, `src/cars.js` | Procedural city, interiors and vehicles |
| `src/indoor.js`, `src/furnish.js` | What rooms are made of: wood, cloth, plaster, metal, stone and carpet, up to eight lamps and the shadows on the floor; sofas, beds, bars, shelves, plants, signs |
| `src/drops.js` | What lies on the ground to be picked up |
| `src/textures.js`, `src/gfx.js` | Materials (scanned surfaces from `assets/surf-*.webp`, house fronts from `assets/wall-*.webp`, painted markings on top), lighting and post |
| `src/moves.js`, `src/gait.js`, `src/bones.js`, `src/fall.js` | Recorded movement: playing and blending it; walking with planted feet and a gun that points where you aim; the skeleton; bodies that fall |
| `src/fx.js`, `src/flip.js` | What an explosion, a shot or a wound is made of; and the two lists that draw it: everything in the air, everything left on the ground and the walls |
| `src/toss.js`, `src/dog.js`, `src/turf.js`, `src/trade.js` | Throwables, the dog, corners and raids, buying and selling |
| `src/shops.js`, `src/heist.js` | The four shops; suspicion, alarms, staff, safes, cases, raids and getaways |
| `src/casino.js`, `src/gator.js`, `src/art.js` | The casino building, the alligator, and the drawings on cards and reels |
| `src/games.js`, `src/tables.js` | The rules and odds of every game; the panel you play them on |
| `src/score.js`, `src/prep.js` | A night at the casino, the big job with its three plans, its errands and the getaway |
| `src/hostage.js`, `src/mug.js`, `src/deal.js` | Human shields and bargaining with the police; robbing and threatening |
| `src/custom.js`, `src/carkit.js`, `src/guns3d.js`, `src/stage.js`, `src/workshop.js` | Parts and what they do, their shapes, the showroom and its screen |
| `src/boost.js` | Car dealers, prices and wanted cars |
| `src/nerve.js`, `src/caution.js`, `src/runin.js` | Tempers and how people fight back; pointing before shooting; people who come up to you |
| `src/street.js` | Customers, undercover cops, stick-ups, orders, corners that sell |
| `src/track.js` | What you are doing now, and everything else you could be doing |
| `src/phone.js`, `src/hunch.js`, `src/headlines.js` | The phone, bets, shares and the news |
| `src/homes.js`, `src/realtors.js`, `src/interior.js`, `src/estate.js` | Homes: what there is, who sells it, the rooms, the market |
| `src/clothes.js`, `src/threads.js`, `src/motors.js`, `src/firms.js`, `src/biz.js`, `src/hall.js` | Clothes, new cars, businesses, and the rooms they are in |
| `src/women.js`, `src/lovetalk.js`, `src/love.js`, `src/dates.js`, `src/favors.js`, `src/smolder.js` | The women, their lines, dating, the dates, their favors, the app |
| `src/goods.js`, `src/lab.js` | Grades, effects, reactions and prices; the mixing table |
| `src/drugs.js` | What each drug does, to you and to them |
| `src/trip.js` | Seven other cities: colors, faces, plants, gold, the toad |
| `src/blackout.js` | Ten nights you do not remember, their clues and what they cost |
| `src/gore.js` | Blood, severed limbs, gibs, footprints |
| `src/maim.js` | What people do with parts missing: fifteen ways of moving, wounds, headless steps |
| `src/bones.js` | Small helpers to pose a body by hand |
| `src/path.js` | The way around houses and containers, for everybody on foot |
| `src/cover.js` | Cover: where it is, ducking, leaning out, and how the people shooting at you use it |
| `src/opening.js` | The first three minutes |
| `src/eye.js` | Focus: slow time, zoom in, pick a body part |
| `src/pc.js` | Keyboard, mouse, menus without a finger, interface size on big screens |
| `src/assist.js` | Simple controls: what a tap means, dodging, drifting and gun choice |
| `src/pace.js` | How many pictures a second are worth drawing, and the battery saver |
| `src/life.js`, `src/talk.js`, `src/moment.js` | Street people: who they are, what they do and say, robbing and threatening. What is true right now, so a line fits |
| `src/people.js` | People on the street: who wears what, putting them together, moving them |
| `src/ui.js`, `src/input.js`, `src/audio.js` | HUD and menus, touch, synthesised sound and radio |

## Credits

- People, on the street and close up, their skeletons and most of how they move: the [Microsoft Rocketbox avatar library](https://github.com/microsoft/Microsoft-Rocketbox), Copyright (c) 2020 Microsoft, MIT (`assets/rocketbox.LICENSE`). Only the adults are used. `tools/build-people.py` and `tools/read-rocketbox.py` make them fit for a phone
- Blows, rolls, getting up and holding a gun: the [Carnegie Mellon University Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), free to use, in the form fitted for dm_control, cut and put on the skeleton by `tools/build-moves.py`. The database was created with funding from NSF EIA-0196217
- Sunset and night lighting: Poly Haven HDRIs, CC0, via `@pmndrs/assets`
- Asphalt, concrete, brick, grass, sand, planks, roofing, dirt and bark: scans from [Poly Haven](https://polyhaven.com) and [ambientCG](https://ambientcg.com), CC0, via npm packages, baked by `tools/build-surf.py`
- House fronts, shop fronts, street furniture, trash, leaves and palm fronds: modeled, painted and lit in [Blender](https://www.blender.org) by the scripts in `tools/`, nothing borrowed but the brick scan
- [three.js](https://threejs.org), MIT (`vendor/three.LICENSE`); its bundled fflate, MIT
- Anton and Barlow Condensed fonts, SIL Open Font License 1.1

`node tools/pack.mjs` rewraps the binary assets after you change one.

`tools/build-people.py` cuts the library's people down for the game: `assets/people/<id>.bin` is somebody on the street (a full and a light version of body and head, and four small pictures, about 190 KB), `assets/cast/<id>.bin` the same person for a conversation, with a face that moves. Bodies and heads are separate, so they can be mixed. `tools/people.json` lists who is used and which parts of their clothes take another color, `src/who.js` who wears what. `tools/build-moves.py` puts the recorded movement together from the list in `tools/moves.json`. Each file starts with how to run it.

The street is built in Blender, by scripts, so anything can be changed and baked again. They all need `pip install bpy` and take a folder to write to; copy what comes out to `assets/` and run `node tools/pack.mjs`.

| Script | Makes |
|---|---|
| `tools/build-props.py` | 27 pieces of street furniture (`props.bin`) and the two pictures they share. Their shapes are in `tools/props_shapes.py`. About twenty minutes; `SHAPES_ONLY=1` redoes the shapes in seconds |
| `tools/build-walls.py` | Six kinds of house front and sixteen shop fronts (`wall-*.webp`): color, relief, and what is glass, what gets painted and what lights up at night. About a minute each |
| `tools/build-leaves.py` | Twigs and palm fronds (`surf-leaf.webp`, `surf-palm.webp`) |
| `tools/build-room.py` | Boards, cloth, plaster, metal, stone and carpet for the rooms (`surf-rooma.webp`, `surf-roomb.webp`), one per color channel |
| `tools/build-litter.py` | Drains, stains, skid marks, newspapers, dry leaves and trash (`surf-litter.webp`) |

`tools/blend.py` holds what they share: the materials, and the ways to make a shape.

`tools/build-fx.py` makes the pictures for fire, smoke, explosions, blood, water, bullet holes and stains (`assets/fx-*.webp`). It simulates and lights them itself, so nothing is borrowed. It needs Python with numpy and Pillow and about twenty minutes for everything; name a book (`boom`, `billow`, `marks`, ...) to redo only that one. `BOOK` and `MARK` in `src/flip.js` list what is in there, in the same order.

The city's layout, the vehicles, the signs, the music and the sound are all made in code.

### On a computer

The game notices a mouse or a keyboard by itself. Touch a touchscreen and the thumb controls come back.

| Key | On foot | Driving |
|---|---|---|
| W A S D or arrows | Move. Two keys together follow the street | Gas, brake and reverse, steer |
| Mouse | Aim. What is under the pointer is what you hit | Aim out of the window |
| Stand still next to a car or a corner | Take cover while somebody is shooting at you | |
| Left click | Hit or shoot, hold to keep firing. From cover you lean out for it. On a stranger the first click only points | The same |
| Right click | Focus: slow time and pick a body part | |
| Wheel, 1 to 5 | Change gun | The same |
| Shift | Sprint | Boost |
| Space | Dodge roll | Handbrake |
| E | Whatever the yellow sign says: talk, buy, enter, sell | The same |
| F | Get in | Get out |
| R, T, C, V, X, Z | Rob, threaten or warn, grab, kneecap, execute, let go | |
| G | Hold to aim a throw, let go to throw | |
| Q | Rampage | The same |
| Tab, I, H, M | Phone, bag, pockets, map and settings | The same |
| N, B | | Next station, camera distance (B works on foot too) |

The keys for robbing, grabbing and the rest only appear when there is somebody to use them on. Every key can be changed under Keys in the menu, and driving can be switched to "point where you want to go". Menus work with the mouse or with arrows, Enter and Esc, answers with the number keys, table games with Space.

The interface keeps the same share of the screen on a laptop and on a 4K monitor, drawn at the full resolution of each. `src/pc.js` has all of it: keys, mouse, menus, sizes and the wording. It fills in the same frame of input that `src/input.js` fills in for thumbs, so the rest of the game does not know the difference.

## Performance

- **Draw calls:** each prop shape is one instanced mesh for the whole city, holding only what is on screen (`Field` in `src/city.js`). Building shadows are a single merged mesh.
- **People:** about 3,700 triangles each on screen and 740 in shadows and outlines, one draw call and one shared picture. Strangers reuse bodies nobody around is wearing. Anyone off screen or fully behind a building is not animated or drawn.
- **Simulation:** people and cars are kept sorted by position (`chart()` in `src/sim.js`), so each check only looks at close neighbours.
- **Effects:** everything in the air is one draw call, everything on the ground and the walls another, chips and skid marks two or three more. A puff is written once, at birth; the graphics chip works out where it is from then on. The lists have a fixed length, the oldest makes room, and with nothing going on nothing is updated or drawn. Phones load the pictures at half size.
- **Resolution:** `adapt()` in `src/gfx.js` lowers it when a device falls behind and raises it again when that did not help or is no longer needed. A 4K screen starts a little lower and climbs within seconds if the graphics card keeps up.

**Battery.** The game draws only what is worth drawing: at least 60 pictures a second in action (on a 120 Hz screen, exactly 60 instead of 120), 30 when you stand still with nobody after you or watch a scene, and none while a menu is open. Settings has Balanced, Smooth (as fast as the screen goes) and Saver (30, softer image, smaller crowds). Balanced switches to Saver under 20% battery on browsers that report the charge. A phone that cannot keep up at its lowest resolution gets a steady 30 for a while. A computer on mains power goes up to 144 pictures a second, and its limit stays at 60 or more except in menus.
