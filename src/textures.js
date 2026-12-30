// Every surface is painted at load time: albedo + height (-> normal map) + a packed mask (R window, G roughness, B metal).
import * as THREE from 'three';
import { asset, makeRng, clamp, picture, TAU } from './util.js';

const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctx = (c) => c.getContext('2d', { willReadFrequently: true });
export let ANISO = 4; export const setAniso = (n) => { ANISO = n; };

export function texOf(c, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; return t;
}

/** tileable fbm in 0..1 */
export function fbm(size, cells, oct, seed) {
  const r = makeRng(seed), out = new Float32Array(size * size); let amp = 1;
  for (let o = 0; o < oct; o++) {
    const n = cells << o, g = new Float32Array(n * n).map(() => r());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * n, fy = y / size * n, x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
      out[y * size + x] += amp * ((g[y0 * n + x0] * (1 - a) + g[y0 * n + x1] * a) * (1 - b) + (g[y1 * n + x0] * (1 - a) + g[y1 * n + x1] * a) * b);
    }
    amp *= 0.5;
  }
  let lo = 9, hi = -9; for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return out.map((v) => (v - lo) / (hi - lo));
}
const grey = (f, size, lo, hi, alpha) => { const c = cv(size), g = ctx(c), im = g.createImageData(size, size); f.forEach((v, i) => { const k = lo + (hi - lo) * v; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = k; im.data[i * 4 + 3] = alpha ? alpha(v) : 255; }); g.putImageData(im, 0, 0); return c; };

export function normalFrom(c, k) {
  const w = c.width, h = c.height, s = ctx(c).getImageData(0, 0, w, h).data, o = cv(w, h), g = ctx(o), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) { const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, yy = y * w;
    for (let x = 0; x < w; x++) { const dx = (s[(yy + (x + w - 1) % w) * 4] - s[(yy + (x + 1) % w) * 4]) * k, dy = (s[(yd + x) * 4] - s[(yu + x) * 4]) * k, l = 127.5 / Math.sqrt(dx * dx + dy * dy + 65025), i = (yy + x) * 4;
      d[i] = 127.5 + dx * l; d[i + 1] = 127.5 + dy * l; d[i + 2] = 127.5 + 255 * l; d[i + 3] = 255; } }
  g.putImageData(im, 0, 0); return o;
}

/** surfaces baked from real scans by tools/build-surf.py */
export const SURF = {}, WALLS = ['brick', 'deco', 'office', 'glass', 'stone', 'metal', 'shop'];
export async function loadSurf() { await Promise.all(['road', 'pave', 'paven', 'grime', 'grass', 'sand', 'sandn', 'wood', 'roof', 'leaf', 'palm', 'bark', 'props', 'propsm', 'litter', 'rooma', 'roomb', ...WALLS.flatMap((k) => [`wall-${k}`, `wall-${k}n`, `wall-${k}m`])].map(async (k) => { SURF[k] = await picture(`${k.startsWith('wall') ? '' : 'surf-'}${k}.webp`); })); SURF.shapes = await asset('props.bin'); }
/** a piece of street furniture, modeled and painted in Blender by tools/build-props.py */
export function shape(name) {
  const B = SURF.shapes, n = new DataView(B).getUint32(0, true), I = SURF.index ||= JSON.parse(new TextDecoder().decode(new Uint8Array(B, 4, n))), [at, v, i] = I[name], o = 4 + n + at, g = new THREE.BufferGeometry(), p = new Int16Array(B.slice(o, o + v * 6)), u = new Uint16Array(B.slice(o + v * 6, o + v * 10)), q = new Int8Array(B.slice(o + v * 10 + i * 2, o + v * 14 + i * 2)), P = new Float32Array(v * 3), N = new Int8Array(v * 4);
  for (let k = 0; k < P.length; k++) P[k] = p[k] / 1000; N.set(q); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(B.slice(o + v * 10, o + v * 10 + i * 2)), 1)); return g;
}
export const surf = (k, srgb = false) => texOf(SURF[k], srgb);
let speck, blotch, streak;
function overlays() {
  const r = makeRng(5), f = new Float32Array(256 * 256).map(() => r()); speck = grey(f, 256, 90, 166);
  blotch = grey(fbm(256, 4, 5, 9), 256, 70, 186);
  streak = cv(256); const g = ctx(streak); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { const x = r() * 256, y = r() * 256, l = 30 + r() * 120, gr = g.createLinearGradient(0, y, 0, y + l), a = 0.05 + r() * 0.12; gr.addColorStop(0, `rgba(20,16,12,${a})`); gr.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + r() * 7, l); g.fillRect(x, y - 256, 1 + r() * 7, l); }
}
const over = (g, img, w, h, tile, a, mode = 'overlay') => { g.save(); g.globalAlpha = a; g.globalCompositeOperation = mode; for (let y = 0; y < h; y += tile) for (let x = 0; x < w; x += tile) g.drawImage(img, x, y, tile, tile); g.restore(); };

/* ---------- facades ---------- */
// painters receive three contexts in 1024x1024 units (4x4 windows, 256 each): a albedo, h height, m mask
/** shipping containers and tin roofs */
export function ribs(size) {
  const k = size / 1024, A = cv(size), H = cv(size), a = ctx(A), h = ctx(H); for (const c of [a, h]) c.setTransform(k, 0, 0, k, 0, 0);
  for (let i = 0; i < 64; i++) { const x = i * 16, g = a.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#a9a9a9'); g.addColorStop(0.4, '#f2f2f2'); g.addColorStop(1, '#8e8e8e'); a.fillStyle = g; a.fillRect(x, 0, 16, 1024); const q = h.createLinearGradient(x, 0, x + 16, 0); q.addColorStop(0, '#444'); q.addColorStop(0.45, '#eee'); q.addColorStop(1, '#444'); h.fillStyle = q; h.fillRect(x, 0, 16, 1024); }
  over(a, speck, 1024, 1024, 256, 0.22); over(a, blotch, 1024, 1024, 512, 0.35); over(a, streak, 1024, 1024, 512, 0.9, 'multiply'); return { map: texOf(A), normalMap: texOf(normalFrom(H, 0.9 * k), false) };
}
/** four by four windows or shop fronts, modeled and painted in Blender by tools/build-walls.py. The mask holds how much is window, roughness and metal */
export function facade(kind) { const [a, n, m] = ['', 'n', 'm'].map((x) => SURF[`wall-${kind}${x}`]); return { map: texOf(a), normalMap: texOf(n, false), mask: texOf(m, false) }; }

/* ---------- ground ---------- */
export function roadTile(size, P, RW) { // one city cell: block in the middle, half a road on every side
  const c = cv(size), g = ctx(c), s = size / P, r = makeRng(31), hw = RW / 2; g.scale(s, s);
  g.fillStyle = '#767677'; g.fillRect(0, 0, P, P);
  // tyre-polished lanes, patches and oil. The cracks are in the dirt map
  const both = (f) => { f(false); g.save(); g.transform(0, 1, 1, 0, 0, 0); f(true); g.restore(); };
  const soft = (x, y, w, h, c, a) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(0.5, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x, y, w, h); };
  both(() => { for (const e of [2.35, P - 2.35]) { for (const o of [-0.85, 0.85]) soft(0, e + o - 0.3, P, 0.6, '150,148,146', 0.12); for (let i = 0; i < 16; i++) soft(r() * P, e - 0.35 + (r() - 0.5) * 0.3, 1.5 + r() * 7, 0.7, '22,22,24', 0.05 + r() * 0.1); }
    for (const e of [hw - 0.42, P - hw - 0.18]) { g.fillStyle = 'rgba(150,146,138,.5)'; g.fillRect(0, e, P, 0.6); } for (let i = 0; i < 26; i++) for (const e of [hw - 0.6, P - hw - 0.1]) soft(r() * P, e, 0.8 + r() * 5, 0.7, '20,18,16', 0.12 + r() * 0.3); });
  both(() => { for (let i = 0; i < 9; i++) { const x = r() * P, y = r() < 0.5 ? r() * 5 : P - r() * 5 - 1; g.fillStyle = `rgba(${r() < 0.5 ? '30,29,33' : '104,101,98'},${0.16 + r() * 0.24})`; g.fillRect(x, y, 1.5 + r() * 5, 0.8 + r() * 2.2); } });
  for (let i = 0; i < 70; i++) { const x = r() * P, y = r() * P, R = 0.2 + r() * 0.8, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(14,13,16,${0.2 + r() * 0.35})`); gr.addColorStop(1, 'rgba(14,13,16,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
  const Y = '#d8a43c', W = '#dcd9d2';
  both(() => { g.fillStyle = Y; for (const o of [0.12, P - 0.24]) g.fillRect(hw + 5.2, o, P - RW - 10.4, 0.12);
    g.fillStyle = W; for (const o of [4.62, P - 4.72]) for (let x = hw + 6; x < P - hw - 6; x += 6) { g.fillRect(x, o, 2.2, 0.1); }
    for (const [o, x0] of [[0.35, hw + 4.4], [P - hw + 0.6 - 0.6, P - hw - 4.8]]) g.fillRect(x0, o, 0.42, o < 5 ? 4.3 : 0); g.fillRect(P - hw - 4.8, P - 4.65, 0.42, 4.3);
    for (const x0 of [hw + 0.7, P - hw - 3.5]) for (let y = -hw + 0.55; y < hw - 0.3; y += 1.18) g.fillRect(x0, (y + P) % P, 2.8, 0.62); });
  g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0);
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.5; g.drawImage(blotch, 0, 0, size, size); g.globalAlpha = 0.4; for (let y = 0; y < size; y += 256) for (let x = 0; x < size; x += 256) g.drawImage(speck, x, y); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.22; for (let y = 0; y < size; y += size / 3) for (let x = 0; x < size; x += size / 3) g.drawImage(blotch, x, y, size / 3, size / 3); g.restore();
  return texOf(c);
}
export function grain(size = 256, amt = 0.5) { return texOf(normalFrom(speck, amt), false); }
export function waves() { return texOf(normalFrom(grey(fbm(256, 5, 5, 41), 256, 0, 255), 2.2), false); }
export function noiseTex() { const t = texOf(grey(fbm(256, 4, 5, 9), 256, 0, 255), false); return t; }

/** a picture with holes: color in the upper half, how solid it is in the lower */
export function sheet(k) {
  const p = SURF[k], W = p.width, H = p.height / 2, d = p.getContext('2d').getImageData(0, 0, W, H * 2).data, o = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) { const f = (H - 1 - y) * W * 4; o.set(d.subarray(f, f + W * 4), y * W * 4); for (let x = 0; x < W; x++) o[(y * W + x) * 4 + 3] = d[f + (H * W + x) * 4]; }
  const t = new THREE.DataTexture(o, W, H); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = ANISO; t.needsUpdate = true; return t;
}
/** sun-bleached canvas with a seam every eighth of the picture. The bottom fifth is the hem */
export function cloth() {
  const c = cv(1024, 256), g = ctx(c), r = makeRng(19); g.fillStyle = '#d6d3cc'; g.fillRect(0, 0, 1024, 256); over(g, speck, 1024, 256, 128, 0.35); over(g, blotch, 1024, 256, 512, 0.5);
  for (let i = 0; i < 8; i++) { const x = i * 128, q = g.createLinearGradient(x, 0, x + 128, 0); q.addColorStop(0, 'rgba(0,0,0,.34)'); q.addColorStop(0.05, 'rgba(255,255,255,.16)'); q.addColorStop(0.5, 'rgba(0,0,0,.1)'); q.addColorStop(0.95, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = q; g.fillRect(x, 0, 128, 256); }
  { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(20,18,16,.5)'); q.addColorStop(0.12, 'rgba(20,18,16,0)'); q.addColorStop(0.62, 'rgba(255,250,235,.1)'); q.addColorStop(0.79, 'rgba(30,26,20,.35)'); q.addColorStop(0.82, 'rgba(30,26,20,.05)'); q.addColorStop(0.97, 'rgba(30,26,20,.1)'); q.addColorStop(1, 'rgba(20,16,12,.6)'); g.fillStyle = q; g.fillRect(0, 0, 1024, 256); }
  for (let i = 0; i < 70; i++) { const x = r() * 1024, y = r() * 150, l = 20 + r() * 90, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(48,42,32,${r() * 0.3})`); q.addColorStop(1, 'rgba(48,42,32,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + r() * 12, l); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(236,232,220,${0.3 + r() * 0.5})`; g.beginPath(); g.ellipse(r() * 1024, r() * 200, 1 + r() * 4, 2 + r() * 7, r(), 0, TAU); g.fill(); } return texOf(c);
}
/** a walked-on carpet: short pile, trodden down the middle, with a border woven in */
export function pile() {
  const c = cv(512), g = ctx(c), r = makeRng(23); g.fillStyle = '#cfcac6'; g.fillRect(0, 0, 512, 512); over(g, speck, 512, 512, 128, 0.8); over(g, blotch, 512, 512, 256, 0.6);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,16,16' : '255,250,245'},${0.04 + r() * 0.08})`; g.fillRect(r() * 512, r() * 512, 1.5, 3 + r() * 5); }
  { const q = g.createLinearGradient(0, 0, 512, 0); q.addColorStop(0.15, 'rgba(60,50,46,0)'); q.addColorStop(0.5, 'rgba(60,50,46,.34)'); q.addColorStop(0.85, 'rgba(60,50,46,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }
  for (const x of [14, 34, 474, 494]) { g.fillStyle = 'rgba(226,190,120,.55)'; g.fillRect(x, 0, x % 20 === 14 ? 5 : 3, 512); } for (let i = 0; i < 22; i++) { const x = 40 + r() * 430, y = r() * 512, R = 5 + r() * 26, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(24,18,16,.3)'); q.addColorStop(1, 'rgba(24,18,16,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); } return texOf(c);
}
/** the leaves of a tree, grown in Blender by tools/build-leaves.py */
export function leaves(palm) { const p = SURF[palm ? 'palm' : 'leaf'], W = p.width, H = p.height / 2, d = p.getContext('2d').getImageData(0, 0, W, H * 2).data; for (let i = 0, n = W * H * 4; i < n; i += 4) d[i + 3] = d[n + i]; const t = new THREE.DataTexture(new Uint8Array(d.buffer, 0, W * H * 4), W, H); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = ANISO; t.needsUpdate = true; return t; }

/* ---------- signs ---------- */
// every business in town is invented
export const SIGNS = [
  ['LUCKY NOODLE', '#ff4d3d', '#2a0d12'], ['HOTEL CORAL', '#ff7ab8', '#1c1030'], ['BIG GUY GYM', '#ffd23f', '#1d1a10'], ['CLUB NEON', '#46e6ff', '#0d1526'],
  ['EL RAYO TACOS', '#ffb02e', '#3a1410'], ['THE VINYL ROOM', '#c58bff', '#1a1026'], ['FRESH CUTS', '#7dff9a', '#0f2016'], ['ARCADE', '#ff5fd2', '#140f2c'],
  ['CINEMA PARADISO', '#ffe08a', '#35101a'], ['BLUE NOTE BAR', '#6aa8ff', '#0c1428'], ['SUDS LAUNDRY', '#9be8ff', '#12303a'], ['OCEAN SPA', '#5ff0d0', '#0d2a2c'],
  ['MOTOR WORKS', '#ff8a3c', '#24201d'], ['AMMO DEPOT', '#ff5a4a', '#20211c'], ['SPRAY SHOP', '#8aff5c', '#182215'], ['CARGO CO.', '#ffffff', '#20435c'],
  ['24H DELI', '#7dff9a', '#0f2016'], ['2ND CHANCE PAWN', '#ffb347', '#24170c'], ['FEELGOOD', '#6fe0ff', '#0c2230'], ['KARAT & SONS', '#ffe08a', '#33101c'], // these four have a door you can use
  ['THE GOLDEN GATOR', '#ffd23f', '#2a0a18'], ['CASINO', '#ff4fc8', '#1c0a24'],
];
export function signAtlas() {
  const rows = Math.ceil(SIGNS.length / 2), H = rows * 128, c = cv(1024, H), g = ctx(c), cells = []; g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGNS.forEach(([t, col, bg], i) => { const x = (i % 2) * 512, y = (i >> 1) * 128; g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.strokeStyle = col; g.lineWidth = 6; g.shadowColor = col; g.shadowBlur = 14; g.strokeRect(x + 12, y + 12, 488, 104); let fs = 78; do { g.font = `400 ${fs}px Anton, Impact, sans-serif`; fs -= 3; } while (g.measureText(t).width > 440); g.fillStyle = col; g.fillText(t, x + 256, y + 69); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.35)'; g.fillText(t, x + 256, y + 69); cells.push([x / 1024, 1 - (y + 128) / H, 0.5, 128 / H]); });
  return { tex: texOf(c, true, false), cells };
}
export function posterAtlas() { // four billboards, 512x256 each
  const c = cv(1024, 512), g = ctx(c); g.textBaseline = 'middle';
  const P = [
    (w, h) => { let q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ff5e62'); q.addColorStop(1, '#ffb347'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#fff2c4'; g.beginPath(); g.arc(390, 150, 84, 0, TAU); g.fill(); g.fillStyle = '#7a1f4e'; for (let i = 0; i < 3; i++) g.fillRect(300, 150 + i * 22, 180, 8); g.fillStyle = '#fff'; g.font = '92px Anton,Impact'; g.fillText('DOPA', 28, 92); g.font = '92px Anton,Impact'; g.fillText('COLA', 28, 186); },
    (w, h) => { g.fillStyle = '#10243c'; g.fillRect(0, 0, w, h); g.fillStyle = '#46e6ff'; g.beginPath(); g.moveTo(230, 200); g.lineTo(300, 120); g.lineTo(410, 112); g.lineTo(470, 160); g.lineTo(500, 200); g.fill(); g.fillStyle = '#10243c'; g.beginPath(); g.arc(300, 200, 26, 0, TAU); g.arc(440, 200, 26, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = '70px Anton,Impact'; g.fillText('GO FASTER', 24, 60); g.font = '36px Anton,Impact'; g.fillStyle = '#ffd23f'; g.fillText('MOTOR WORKS', 24, 112); },
    (w, h) => { g.fillStyle = '#f4e9d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d5342b'; g.beginPath(); g.arc(120, 128, 92, 0, TAU); g.fill(); g.fillStyle = '#f4e9d2'; g.beginPath(); g.arc(120, 112, 58, 0, Math.PI); g.fill(); g.fillStyle = '#26120e'; g.font = '68px Anton,Impact'; g.fillText('LUCKY', 240, 86); g.fillText('NOODLE', 240, 166); },
    (w, h) => { let q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#2b1055'); q.addColorStop(1, '#d53a9d'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe08a'; g.font = '82px Anton,Impact'; g.fillText('HEAT PAYS', 40, 100); g.fillStyle = '#fff'; g.font = '38px Anton,Impact'; g.fillText('91.7 COASTLINE FM', 40, 182); }];
  P.forEach((f, i) => { g.save(); g.translate((i % 2) * 512, (i >> 1) * 256); g.beginPath(); g.rect(0, 0, 512, 256); g.clip(); f(512, 256); g.restore(); });
  over(g, blotch, 1024, 512, 512, 0.3);
  return { tex: texOf(c, true, false), cells: [[0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5], [0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5]] };
}
/** rings of light for the ground: a thin line that fades inward. halo: whole, foe: open on three sides, zone: a faint disc in it, aim: four short arcs. The line lies at 0.8 of the picture */
export function ring(kind) {
  const n = 256, c = cv(n), g = ctx(c), im = g.createImageData(n, n), e = (x, w) => Math.exp(-((x / w) ** 2)), gap = { foe: [3, 0.13], aim: [4, 0.24] }[kind];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, d = Math.hypot(u, v) / 0.8, a = Math.atan2(v, u) / TAU + 1.125, f = gap ? clamp((Math.abs(((a * gap[0]) % 1) - 0.5) * -1 + 0.5 - gap[1] / 2) * 14, 0, 1) : 1, w = kind === 'zone' ? 0.012 : kind === 'aim' ? 0.045 : 0.032, i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * clamp(e(d - 1, w) * f + e(d - 1, w * 4) * 0.22 * f + (d < 1 ? (kind === 'zone' ? 0.1 + 0.16 * d ** 6 : kind === 'aim' ? 0 : 0.2 * clamp((d - 0.45) / 0.55, 0, 1) ** 2) : 0), 0, 1); }
  g.putImageData(im, 0, 0); return texOf(c, true, false);
}
export function glow() { const c = cv(128), g = ctx(c), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return texOf(c, true, false); }
export function beam() { // headlight pool: narrow at the bumper, widening ahead (up)
  const c = cv(128, 256), g = ctx(c), im = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const t = 1 - y / 256, w = 0.2 + t * 0.75, u = Math.abs(x / 64 - 1) / w, v = clamp(1 - u * u, 0, 1) * Math.pow(1 - t, 1.4) * clamp(t * 14, 0, 1); im.data.set([255, 255, 255, v * 255], (y * 128 + x) * 4); } g.putImageData(im, 0, 0); return texOf(c, true, false);
}
export { overlays as prepare };
