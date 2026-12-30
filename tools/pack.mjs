// Wraps the binary assets as JS modules, because some hosts will not serve .glb, .exr and .webp files next to a page.
//   node tools/pack.mjs [only these ...]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const A = new URL('../assets', import.meta.url).pathname, only = process.argv.slice(2), bins = (d) => readdirSync(`${A}/${d}`).filter((f) => f.endsWith('.bin')), who = bins('people');
for (const f of ['moves.bin', ...['people', 'cast'].flatMap((d) => bins(d).map((f) => `${d}/${f}`)), 'props.bin', 'sunset.exr', 'night.exr', ...readdirSync(A).filter((f) => /^(surf|wall|fx)-.*\.webp$/.test(f))]) if (!only.length || only.some((o) => f.startsWith(o))) writeFileSync(`${A}/${f}.js`, `export default "${readFileSync(`${A}/${f}`).toString('base64')}";\n`);
// who there is, for choosing people before their pictures are here: man or woman, the color of their hands, how far down the skin of the head goes and the neck hole of the clothes
const list = who.map((f) => { const b = readFileSync(`${A}/people/${f}`), H = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))); return `  ${H.id}: { s: '${H.s}', hand: ${JSON.stringify(H.hand)}, neck: ${JSON.stringify(H.neck)}, nk: ${JSON.stringify(H.nk)}${H.ch ? `, ch: ${JSON.stringify(H.ch)}` : ''} },`; });
writeFileSync(`${A}/people/index.js`, `// made by tools/pack.mjs\nexport default {\n${list.join('\n')}\n};\n`);
