// Makes the triangle lists of tools/build-crowd.py lighter. It keeps a subset of the points, so every body shape still fits.
//   node tools/crowd-lod.mjs <in.json> <in.bin> <out.bin>     (MESHOPT may point at meshoptimizer's index.js)
import fs from 'node:fs';
const { MeshoptSimplifier: S } = await import(process.env.MESHOPT || 'meshoptimizer'); await S.ready;
const [, , head, data, out] = process.argv, H = JSON.parse(fs.readFileSync(head)), b = fs.readFileSync(data), at = (o, n, T) => new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * T.BYTES_PER_ELEMENT)), parts = [], R = [];
for (const p of H) {
  const pos = at(p.pos, p.v * 3, Float32Array), att = at(p.att, p.v * 5, Float32Array), idx = at(p.idx, p.t * 3, Uint32Array), lock = at(p.lock, p.v, Uint8Array);
  const go = (n, err, w, l, f = []) => S.simplifyWithAttributes(idx, pos, 3, att, 5, w, l, Math.min(n, p.t) * 3, err, f)[0];
  const mid = go(p.n, 0.2, p.hair ? [0.02, 0.02, 0.02, 0.3, 0.3] : [0.25, 0.25, 0.25, 0.12, 0.12], lock, ['Prune']);
  let low = p.low ? go(p.low, 1, [0.01, 0.01, 0.01, 0, 0], null) : new Uint32Array(0); if (p.low && low.length > p.low * 4.5) low = S.simplifySloppy(idx, pos, 3, null, p.low * 3, 1)[0];
  R.push([mid.length, low.length]); parts.push(Buffer.from(Uint32Array.from(mid).buffer), Buffer.from(Uint32Array.from(low).buffer));
}
fs.writeFileSync(out, Buffer.concat(parts)); console.log(JSON.stringify(R));
