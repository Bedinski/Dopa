# Dopa City

An isometric open-world crime game for phones. Plain ES modules and three.js, no build step. Contains violence, blood, strong language and drug references.

**The loop:** cause trouble, earn dirty cash, and let your wanted stars multiply every payout. Then lose the police and bank it. Get busted and the dirty cash is gone (half of it once you are a Shot Caller); get killed and you drop a quarter. Failing a job never costs cash. Banked money buys guns, upgrades and four businesses. Finish the eight story jobs and own every business to take the city.

**Growing into it**

- **Respect** has six ranks, Nobody to Kingpin. Each one unlocks something on your phone: a car to the kerb, a lift to the job, a crew, a police captain on the payroll. Strangers and contacts talk to you differently.
- **Loot** drops from enemies, wrecks and jobs in five rarities. It picks itself up and the best piece is worn automatically. Spares sell in one tap.
- **Levels** give a choice of one skill from three cards. Some pairs of skills unlock a combo.
- **Friends:** each job for Lou, Vin or Dice counts towards their two favours.
- **Rampage** charges as you land hits. One tap for seven seconds of free bullets, more damage and less pain.
- **Side bets** (three small goals), **shipments** (guarded crates, purple on the map) and **Last Stand** (waves, a pick after each, walk away with the pot) fill the time between jobs.

## Run it

Any static server works, for example `python3 -m http.server`, then open the address on a phone. Every push also deploys to GitHub Pages through `.github/workflows/pages.yml`.

## Controls

| | On foot | Driving |
|---|---|---|
| Left thumb | Move | Point where you want to go |
| Right thumb | Hold to lock on and fire, drag to aim by hand, roll, swap weapon, steal car | Boost, drift, get out, fire |
| Yellow button | Enter, talk, buy | Respray, sell, bank, start a job |

Tap the minimap for the full map, settings and stats. Auto-fire, left-handed buttons and button size are in there. The phone next to it holds calls, side bets, gear and skills.

## Code

| File | What it does |
|---|---|
| `src/main.js` | Boot, loop, camera, money, shops, rooms, saves |
| `src/sim.js` | Cars, traffic, people, weapons, police |
| `src/jobs.js` | Story jobs and side gigs, written as generators |
| `src/loot.js`, `src/hustle.js`, `src/respect.js` | Gear, rarity, skills, side bets, ranks and favours: data and maths only |
| `src/script.js` | Dialogue: briefings, phone calls and barks |
| `src/city.js`, `src/rooms.js`, `src/cars.js` | Procedural city, interiors and vehicles |
| `src/textures.js`, `src/gfx.js`, `src/fx.js` | Canvas-painted materials, lighting and post, particles |
| `src/people.js` | Character wardrobe and animation |
| `src/ui.js`, `src/input.js`, `src/audio.js` | HUD and menus, touch, synthesised sound and radio |

## Credits

- Characters and animation: [Quaternius](https://quaternius.com), CC0, repacked by `tools/build-people.mjs`
- Sunset and night lighting: Poly Haven HDRIs, CC0, via `@pmndrs/assets`
- [three.js](https://threejs.org), MIT (`vendor/three.LICENSE`); its bundled fflate, MIT
- Anton and Barlow Condensed fonts, SIL Open Font License 1.1

`node tools/pack.mjs` rewraps the binary assets after you change one.

City, vehicles, props, textures, music and sound are all made in code.
