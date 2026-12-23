# Dopa City

An isometric open-world crime game for phones. Plain ES modules and three.js, no build step. Contains violence, blood, strong language and drug references.

**The loop:** cause trouble, earn dirty cash, and let your wanted stars multiply every payout. Then lose the police and bank it. Get busted and the dirty cash is gone (half of it once you are a Shot Caller); get killed and you drop a quarter. Failing a job never costs cash. Banked money buys guns, upgrades and four businesses. Finish the eight story jobs and own every business to take the city. After the story, the arrow leads to the next business you can afford, or to a job that helps pay for it.

**Growing into it**

- **Respect** has six ranks, Nobody to Kingpin. Each one unlocks something on your phone: a car to the kerb, a lift to the job, a crew, a police captain on the payroll. Strangers and contacts talk to you differently.
- **Loot** drops from enemies, wrecks and jobs in five rarities. It picks itself up and the best piece is worn automatically. Spares sell in one tap.
- **Levels** give a choice of one skill from three cards. Some pairs of skills unlock a combo.
- **Friends:** each job for Lou, Vin or Dice counts towards their two favours.
- **Rampage** charges as you land hits. One tap for seven seconds of free bullets, more damage and less pain.
- **Side bets** (three small goals), **shipments** (guarded crates, purple on the map) and **Last Stand** (waves, a pick after each, walk away with the pot) fill the time between jobs.

## Run it

Any static server works, for example `python3 -m http.server`, then open the address on a phone. Every push also deploys to GitHub Pages through `.github/workflows/pages.yml`.

## Street people

Strangers have moods and opinions. Around them work food vendors, builders, buskers, beggars, dealers, night-time street workers, tourists, joggers, preachers, gang members and beat cops, placed by neighbourhood and time of day. Vendors heal you, dealers fill Rampage, street workers (fur, knee boots, big hair, street corners, after dark) sell pillow talk: secrets worth having. The wild ones fill in the rest: shirtless bodybuilders flexing on the beach among the bikinis, party girls in crop tops and miniskirts, camo survivalists, bikers, punks and sunburnt drunks. Touch one gang member and the whole corner turns on you. Robbing people back to back pays more each time, until somebody calls it in.

Around 60 people fill the few blocks near you (38 on Low graphics), many of them in groups at cafes, benches and beach umbrellas. Anyone hidden by a tree, an awning or a nearby wall is painted through it, and enemies glow red.

## Cutscenes and conversations

Story moments and conversations cut to a close-up with detailed faces, expressions and a few answers to pick from. Answers matter: they change your pay, trust, respect, gear or Rampage, and one decides what happens to the Baron. Walk up to a street person and tap Talk for theirs. Skip jumps to the end. Close-up people load only when needed, and a conversation still works as plain text if one fails to load.

## Controls

| | On foot | Driving |
|---|---|---|
| Stick (either side) | Move. You shoot back, dodge and pick the right gun by yourself | Point where you want to go. Sharp turns drift by themselves |
| Big button | Hold to start a fight, drag to aim by hand | Boost |
| Other buttons, only when useful | Rob or Threaten whoever is in front of you, steal or drive a car, Rampage | Get out, Rampage |
| Yellow button | Enter, talk, buy | Respray, sell, bank, start a job |

Tap the minimap for the full map, settings and stats. Set Controls to Full there for separate roll, drift, swap and fire buttons. Camera distance, gore, left-handed buttons and button size are in there too. The phone next to it holds calls, side bets, gear and skills.

## Code

| File | What it does |
|---|---|
| `src/main.js` | Boot, loop, camera, money, shops, rooms, saves |
| `src/sim.js` | Cars, traffic, people, weapons, police |
| `src/jobs.js` | Story jobs and side gigs, written as generators |
| `src/loot.js`, `src/hustle.js`, `src/respect.js` | Gear, rarity, skills, side bets, ranks and favours: data and maths only |
| `src/script.js` | Phone calls and barks |
| `src/scenes.js` | Cutscenes, briefings and street conversations: lines, answers and what they do |
| `src/scene.js` | The close-up stage: lights, shots, background, dialogue flow |
| `src/cast.js`, `src/faces.js` | Close-up people and their expressions; small portraits for phone calls |
| `src/city.js`, `src/rooms.js`, `src/cars.js` | Procedural city, interiors and vehicles |
| `src/textures.js`, `src/gfx.js`, `src/fx.js` | Canvas-painted materials, lighting and post, particles |
| `src/gore.js` | Blood, severed limbs, gibs, footprints |
| `src/assist.js` | Simple controls: automatic shooting, dodging, drifting and gun choice |
| `src/life.js`, `src/talk.js` | Street people: who they are, what they do and say, robbing and threatening |
| `src/people.js` | Character wardrobe and animation |
| `src/ui.js`, `src/input.js`, `src/audio.js` | HUD and menus, touch, synthesised sound and radio |

## Credits

- Characters and animation: [Quaternius](https://quaternius.com), CC0, repacked by `tools/build-people.mjs`
- Close-up people: [MakeHuman](http://www.makehumancommunity.org) base mesh, skins, clothes and hair, CC0, via the `ara3d-data` npm package, baked by `tools/build-cast.py`. Community clothes and hair by Margaret Toigo, Elvaerwyn, culturalibre, RehmanPolanski, aethelraed and mindfront, CC0
- Sunset and night lighting: Poly Haven HDRIs, CC0, via `@pmndrs/assets`
- [three.js](https://threejs.org), MIT (`vendor/three.LICENSE`); its bundled fflate, MIT
- Anton and Barlow Condensed fonts, SIL Open Font License 1.1

`node tools/pack.mjs` rewraps the binary assets after you change one.

`tools/build-lod.mjs` makes the lighter versions of the street characters (`assets/people-lod.bin`); it needs `npm i meshoptimizer` and only runs when the wardrobe changes.

City, vehicles, props, textures, music and sound are all made in code.

## Performance

- **Draw calls:** each prop shape is one instanced mesh for the whole city, holding only what is on screen (`Field` in `src/city.js`). Building shadows are a single merged mesh.
- **People:** about a third of the original triangles on screen, a tenth in shadows and outlines. Anyone off screen or fully behind a building is not animated or drawn.
- **Simulation:** people and cars are kept sorted by position (`chart()` in `src/sim.js`), so each check only looks at close neighbours.
- **Resolution:** `adapt()` in `src/gfx.js` lowers it when a phone falls behind and raises it again when that did not help or is no longer needed.
