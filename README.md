# Dopa City

An isometric open-world crime game for phones. Plain ES modules and three.js, no build step. Contains violence, blood, strong language and drug references.

**The loop:** cause trouble, earn dirty cash, and let your wanted stars multiply every payout. Then lose the police and bank it. Get busted and all the dirty cash is gone. Banked money buys guns, upgrades and four businesses. Finish the eight story jobs and own every business to take the city.

## Run it

Any static server works, for example `python3 -m http.server`, then open the address on a phone. For GitHub Pages, serve the repository root.

## Controls

| | On foot | Driving |
|---|---|---|
| Left thumb | Move | Point where you want to go |
| Right thumb | Punch or fire, roll, swap weapon, steal car | Boost, drift, get out, fire |
| Yellow button | Enter, talk, buy | Respray, sell, bank, start a job |

Tap the minimap for the full map, settings and stats.

## Code

| File | What it does |
|---|---|
| `src/main.js` | Boot, loop, camera, money, shops, rooms, saves |
| `src/sim.js` | Cars, traffic, people, weapons, police |
| `src/jobs.js` | Story jobs and side gigs, written as generators |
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
