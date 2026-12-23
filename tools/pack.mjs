// Wraps the binary assets as JS modules, because some hosts will not serve .glb and .exr files.
//   node tools/pack.mjs
import { readFileSync, writeFileSync } from 'node:fs';
for (const f of ['people.glb', 'people-lod.bin', 'sunset.exr', 'night.exr']) writeFileSync(`assets/${f}.js`, `export default "${readFileSync(`assets/${f}`).toString('base64')}";\n`);
