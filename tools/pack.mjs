// Wraps the binary assets as JS modules, because some hosts will not serve .glb, .exr and .webp files next to a page.
//   node tools/pack.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
for (const f of ['people.glb', 'people-lod.bin', 'sunset.exr', 'night.exr', ...readdirSync('assets').filter((f) => /^surf-.*\.webp$/.test(f))]) writeFileSync(`assets/${f}.js`, `export default "${readFileSync(`assets/${f}`).toString('base64')}";\n`);
