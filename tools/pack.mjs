// Wraps the binary assets as JS modules, because some hosts will not serve .glb, .exr and .webp files next to a page.
//   node tools/pack.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const A = new URL('../assets', import.meta.url).pathname;
for (const f of ['people.glb', 'moves.bin', 'props.bin', 'sunset.exr', 'night.exr', ...readdirSync(A).filter((f) => /^(surf|wall|fx)-.*\.webp$/.test(f))]) writeFileSync(`${A}/${f}.js`, `export default "${readFileSync(`${A}/${f}`).toString('base64')}";\n`);
