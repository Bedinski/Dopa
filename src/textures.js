// Every surface is painted at load time: albedo + height (-> normal map) + a packed mask (R window, G roughness, B metal).
import * as THREE from 'three';
import { makeRng, clamp, picture, TAU } from './util.js';

const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctx = (c) => c.getContext('2d', { willReadFrequently: true });
export let ANISO = 4; export const setAniso = (n) => { ANISO = n; };

export function texOf(c, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; return t;
}

/** tileable fbm in 0..1 */
export function fbm(size, cells, oct, seed) {
  const r = makeRng(seed), out = new Float32Array(size * size); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const n = cells << o, g = new Float32Array(n * n).map(() => r());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * n, fy = y / size * n, x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
      out[y * size + x] += amp * ((g[y0 * n + x0] * (1 - a) + g[y0 * n + x1] * a) * (1 - b) + (g[y1 * n + x0] * (1 - a) + g[y1 * n + x1] * a) * b);
    }
    sum += amp; amp *= 0.5;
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
export const SURF = {};
export async function loadSurf() { await Promise.all(['road', 'pave', 'paven', 'grime', 'grass', 'sand', 'sandn', 'wood', 'roof', 'brick', 'leaf', 'bark'].map(async (k) => { SURF[k] = await picture(`surf-${k}.webp`); })); }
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
const M = (win, rough, metal) => `rgb(${win * 255 | 0},${rough * 255 | 0},${metal * 255 | 0})`;
function rectAll(a, h, m, x, y, w, hh, ca, ch, cm) { if (ca) { a.fillStyle = ca; a.fillRect(x, y, w, hh); } if (ch != null) { h.fillStyle = `rgb(${ch},${ch},${ch})`; h.fillRect(x, y, w, hh); } if (cm) { m.fillStyle = cm; m.fillRect(x, y, w, hh); } }
function pane(a, h, m, x, y, w, hh, r) {
  rectAll(a, h, m, x, y, w, hh, '#33414b', 60, M(1, 0.12, 0));
  const g = a.createLinearGradient(x, y, x, y + hh); g.addColorStop(0, '#5a6f7d'); g.addColorStop(0.5, '#2c3841'); g.addColorStop(1, '#1b2329'); a.fillStyle = g; a.fillRect(x, y, w, hh);
  // curtains and blinds, drawn into the glass so lit rooms read as rooms
  const k = r(); const soft = (x0, y0, w0, h0, c) => { a.fillStyle = c; a.fillRect(x0, y0, w0, h0); a.fillStyle = 'rgba(40,34,30,.2)'; if (w0 < w) for (let i = 0; i < w0; i += 6) a.fillRect(x0 + i, y0, 2, h0); else for (let i = 0; i < h0; i += 7) a.fillRect(x0, y0 + i, w0, 2); m.fillStyle = M(0.6, 0.6, 0); m.fillRect(x0, y0, w0, h0); };
  if (k < 0.3) { const cw = w * (0.18 + r() * 0.14), c = r() < 0.5 ? '#b9ab92' : '#8c8f94'; soft(x, y, cw, hh, c); soft(x + w - cw, y, cw, hh, c); } else if (k < 0.55) soft(x, y, w, hh * (0.2 + r() * 0.5), r() < 0.5 ? '#c4bba8' : '#a9a59c');
  a.fillStyle = 'rgba(0,0,0,.4)'; a.fillRect(x, y, w, 5); a.fillRect(x, y, 4, hh);
}
const PAINT = {
  brick(a, h, m, r) {
    rectAll(a, h, m, 0, 0, 1024, 1024, '#8d8177', 96, M(0, 0.92, 0)); a.filter = 'brightness(1.32) contrast(1.12)'; over(a, SURF.brick, 1024, 1024, 1024 / 6, 1, 'source-over'); a.filter = 'none'; over(h, SURF.brick, 1024, 1024, 1024 / 6, 1, 'source-over');
    for (let j = 0; j < 4; j++) { rectAll(a, h, m, 0, j * 256 + 236, 1024, 16, '#d9d2c4', 220, M(0, 0.8, 0));
      for (let i = 0; i < 4; i++) { const x = i * 256, y = j * 256;
        rectAll(a, h, m, x + 62, y + 34, 132, 20, '#e2dccf', 235, M(0, 0.75, 0)); rectAll(a, h, m, x + 56, y + 204, 144, 16, '#e8e2d6', 250, M(0, 0.7, 0));
        rectAll(a, h, m, x + 70, y + 54, 116, 150, '#cfc8ba', 120, M(0, 0.55, 0)); pane(a, h, m, x + 79, y + 62, 98, 134, r); rectAll(a, h, m, x + 79, y + 124, 98, 9, '#ded7ca', 130, M(0, 0.5, 0)); rectAll(a, h, m, x + 125, y + 62, 6, 134, '#ded7ca', 120, M(0, 0.5, 0)); } }
  },
  deco(a, h, m, r) {
    rectAll(a, h, m, 0, 0, 1024, 1024, '#f3eee6', 170, M(0, 0.78, 0));
    for (let j = 0; j < 4; j++) { for (const o of [216, 228, 240]) rectAll(a, h, m, 0, j * 256 + o, 1024, 5, '#c9c0b4', 90, null);
      for (let i = 0; i < 4; i++) { const x = i * 256, y = j * 256; rectAll(a, h, m, x + 22, y + 30, 212, 22, '#fffdf8', 250, M(0, 0.6, 0)); a.fillStyle = 'rgba(40,30,40,.22)'; a.fillRect(x + 22, y + 52, 212, 12);
        rectAll(a, h, m, x + 34, y + 54, 188, 140, '#fbf8f2', 140, M(0, 0.5, 0)); for (let k = 0; k < 3; k++) pane(a, h, m, x + 42 + k * 59, y + 62, 54, 124, r); rectAll(a, h, m, x + 30, y + 194, 196, 10, '#fffaf0', 235, M(0, 0.6, 0)); } }
  },
  office(a, h, m, r) {
    rectAll(a, h, m, 0, 0, 1024, 1024, '#d6d3cc', 180, M(0, 0.82, 0));
    for (let j = 0; j < 4; j++) { const y = j * 256; for (let i = 0; i < 4; i++) { rectAll(a, h, m, i * 256 + 126, y, 4, 60, '#9d9a94', 80, null); rectAll(a, h, m, i * 256 + 126, y + 200, 4, 56, '#9d9a94', 80, null); }
      rectAll(a, h, m, 0, y + 48, 1024, 160, '#4a4d50', 70, M(0, 0.4, 0.6)); for (let i = 0; i < 8; i++) pane(a, h, m, i * 128 + 6, y + 56, 116, 144, r); rectAll(a, h, m, 0, y + 206, 1024, 12, '#efece6', 240, M(0, 0.7, 0));
      for (let i = 0; i < 4; i++) rectAll(a, h, m, i * 256 - 11, y, 22, 256, '#e4e1da', 245, M(0, 0.78, 0)); rectAll(a, h, m, 1013, y, 11, 256, '#e4e1da', 245, M(0, 0.78, 0)); }
  },
  glass(a, h, m, r) {
    rectAll(a, h, m, 0, 0, 1024, 1024, '#2f3840', 90, M(0, 0.3, 0.8));
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = i * 128, y = j * 256, t = 60 + r() * 26; rectAll(a, h, m, x + 5, y + 6, 118, 56, `rgb(${t},${t + 14},${t + 24})`, 120, M(0, 0.22, 0.5)); pane(a, h, m, x + 5, y + 68, 118, 182, r); }
    for (let i = 0; i < 8; i++) rectAll(a, h, m, i * 128 - 4, 0, 8, 1024, '#aeb6ba', 240, M(0, 0.3, 0.9)); rectAll(a, h, m, 1020, 0, 4, 1024, '#aeb6ba', 240, M(0, 0.3, 0.9));
  },
  stone(a, h, m, r) {
    rectAll(a, h, m, 0, 0, 1024, 1024, '#a79d8e', 110, M(0, 0.9, 0));
    for (let j = 0; j < 24; j++) for (let i = -1; i < 9; i++) { const l = 214 + r() * 28; rectAll(a, h, null, i * 128 + (j % 2 ? 64 : 0) + 2, j * 42.667 + 2, 124, 38.6, `rgb(${l},${l * 0.955},${l * 0.875})`, 165 + r() * 25); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 256, y = j * 256; rectAll(a, h, m, x + 58, y + 28, 140, 196, '#efe6d6', 235, M(0, 0.75, 0)); rectAll(a, h, m, x + 72, y + 42, 112, 168, '#7d776c', 60, M(0, 0.7, 0)); pane(a, h, m, x + 79, y + 50, 98, 152, r); rectAll(a, h, m, x + 124, y + 50, 7, 152, '#3b3a36', 110, M(0, 0.5, 0.4)); rectAll(a, h, m, x + 79, y + 98, 98, 7, '#3b3a36', 110, M(0, 0.5, 0.4)); rectAll(a, h, m, x + 50, y + 216, 156, 16, '#f5ecdd', 255, M(0, 0.7, 0)); }
  },
  metal(a, h, m, r) {
    for (let i = 0; i < 64; i++) { const x = i * 16, g = a.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#b4b8b8'); g.addColorStop(0.4, '#e6e8e6'); g.addColorStop(1, '#989d9e'); a.fillStyle = g; a.fillRect(x, 0, 16, 1024); const hg = h.createLinearGradient(x, 0, x + 16, 0); hg.addColorStop(0, '#444'); hg.addColorStop(0.45, '#eee'); hg.addColorStop(1, '#444'); h.fillStyle = hg; h.fillRect(x, 0, 16, 1024); }
    m.fillStyle = M(0, 0.55, 0.35); m.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 90; i++) { const x = r() * 1024, y = Math.floor(r() * 4) * 256, l = 20 + r() * 180, g = a.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(128,62,24,${0.25 + r() * 0.4})`); g.addColorStop(1, 'rgba(128,62,24,0)'); a.fillStyle = g; a.fillRect(x, y, 3 + r() * 9, l); }
    for (let j = 0; j < 4; j++) { rectAll(a, h, m, 0, j * 256, 1024, 7, '#7b7f80', 200, M(0, 0.6, 0.4)); for (let i = 0; i < 4; i += 1) { rectAll(a, h, m, i * 256 + 40, j * 256 + 54, 176, 82, '#5b6062', 210, M(0, 0.5, 0.6)); for (let k = 0; k < 3; k++) pane(a, h, m, i * 256 + 47 + k * 55, j * 256 + 61, 50, 68, r); } }
  },
  ribs(a, h, m) { // shipping containers and tin roofs
    for (let i = 0; i < 64; i++) { const x = i * 16, g = a.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, '#a9a9a9'); g.addColorStop(0.4, '#f2f2f2'); g.addColorStop(1, '#8e8e8e'); a.fillStyle = g; a.fillRect(x, 0, 16, 1024); const q = h.createLinearGradient(x, 0, x + 16, 0); q.addColorStop(0, '#444'); q.addColorStop(0.45, '#eee'); q.addColorStop(1, '#444'); h.fillStyle = q; h.fillRect(x, 0, 16, 1024); }
    m.fillStyle = M(0, 0.55, 0.15); m.fillRect(0, 0, 1024, 1024);
  },
  // street level: four different shopfronts side by side, each one storey tall (repeated over four rows)
  shop(a, h, m, r) {
    rectAll(a, h, m, 0, 0, 1024, 1024, '#4d4642', 150, M(0, 0.6, 0));
    const wares = ['#e8b04a', '#d95f4c', '#6fb7a4', '#c98ad0', '#e9e0cc', '#7fa5d8'];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 256, y = j * 256; rectAll(a, h, m, x, y, 256, 44, '#37312e', 220, M(0, 0.6, 0)); rectAll(a, h, m, x, y + 226, 256, 30, '#6d655e', 230, M(0, 0.7, 0)); rectAll(a, h, m, x + 246, y, 10, 256, '#2e2a28', 240, M(0, 0.6, 0));
      const door = i % 2 ? 14 : 158, win = i % 2 ? 98 : 10; rectAll(a, h, m, x + win, y + 52, 142, 174, '#221f1e', 90, M(0, 0.4, 0.5));
      for (const [px, pw, bot] of [[win + 6, 62, 218], [win + 74, 62, 218], [door, 70, 250]]) { const g = a.createLinearGradient(0, y + 56, 0, y + bot); g.addColorStop(0, '#8d7c62'); g.addColorStop(0.6, '#5b4b3c'); g.addColorStop(1, '#2d2622'); a.fillStyle = g; a.fillRect(x + px, y + 58, pw, bot - 58); h.fillStyle = '#464646'; h.fillRect(x + px, y + 58, pw, bot - 58); m.fillStyle = M(1, 0.1, 0); m.fillRect(x + px, y + 58, pw, bot - 58); }
      for (let k = 0; k < 16; k++) { a.fillStyle = r.pick(wares); const w = 8 + r() * 14, hh = 10 + r() * 34, sh = r() < 0.5 ? 150 : 214; a.globalAlpha = 0.85; a.fillRect(x + win + 10 + r() * 108, y + sh - hh, w, hh); a.globalAlpha = 1; }
      a.fillStyle = 'rgba(20,16,14,.8)'; a.fillRect(x + win + 6, y + 150, 130, 4); a.fillStyle = '#d8d2c4'; a.fillRect(x + door + (i % 2 ? 60 : 4), y + 150, 5, 34); }
  },
};

export function facade(kind, size) {
  const r = makeRng(kind.length * 77 + kind.charCodeAt(0)), k = size / 1024, A = cv(size), H = cv(size), K = cv(size), a = ctx(A), h = ctx(H), m = ctx(K);
  for (const c of [a, h, m]) c.setTransform(k, 0, 0, k, 0, 0);
  PAINT[kind](a, h, m, r);
  over(a, speck, 1024, 1024, 256, 0.22); over(a, blotch, 1024, 1024, 512, 0.35); if (kind !== 'glass') over(a, streak, 1024, 1024, 512, 0.9, 'multiply');
  return { map: texOf(A), normalMap: texOf(normalFrom(H, 0.9 * k), false), mask: texOf(K, false) };
}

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

export function leaves(palm) {
  const W = palm ? 512 : SURF.leaf.width, H = palm ? 256 : SURF.leaf.height / 2, c = document.createElement('canvas'); c.width = W; c.height = palm ? H : H * 2; const g = c.getContext('2d', { willReadFrequently: true }), r = makeRng(4);
  if (palm) for (let i = 0; i < 74; i++) for (const s of [-1, 1]) { // one frond, base on the left, thin leaflets that sweep towards the tip
    const x = 10 + i * 6.3, L = 126 * Math.pow(Math.sin(Math.PI * (0.12 + 0.86 * i / 74)), 0.6) * (0.86 + r() * 0.16), k = 0.62 + r() * 0.55, dry = r() < 0.07, tx = x + 30 + L * 0.42, ty = 128 + s * L, m = g.createLinearGradient(x, 128, tx, ty), rgb = dry ? [150, 122, 66] : [84, 108, 44]; m.addColorStop(0, `rgb(${rgb.map((v) => v * k * 0.72 | 0)})`); m.addColorStop(0.55, `rgb(${rgb.map((v) => v * k | 0)})`); m.addColorStop(1, `rgb(${[rgb[0] * k * 1.25 | 0, rgb[1] * k * 1.12 | 0, rgb[2] * k | 0]})`);
    g.fillStyle = m; g.beginPath(); g.moveTo(x - 2.6, 128); g.quadraticCurveTo(x + 8 + L * 0.1, 128 + s * L * 0.56, tx, ty); g.quadraticCurveTo(x + 17 + L * 0.12, 128 + s * L * 0.5, x + 3.2, 128); g.fill(); }
  else g.drawImage(SURF.leaf, 0, 0);
  if (palm) { g.fillStyle = '#7d8248'; g.beginPath(); g.moveTo(0, 123); g.lineTo(505, 127); g.lineTo(505, 129); g.lineTo(0, 133); g.fill(); }
  const d = g.getImageData(0, 0, W, c.height).data; if (palm) { for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 200) { d[i] = 74; d[i + 1] = 94; d[i + 2] = 40; } } else for (let i = 0, n = W * H * 4; i < n; i += 4) d[i + 3] = d[n + i];
  const t = new THREE.DataTexture(new Uint8Array(d.buffer, 0, W * H * 4), W, H); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = ANISO; t.needsUpdate = true; return t;
}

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
export function puff() { const c = cv(128), g = ctx(c), r = makeRng(2); for (let i = 0; i < 46; i++) { const a = r() * TAU, R = r() * 30, x = 64 + Math.cos(a) * R, y = 64 + Math.sin(a) * R, q = g.createRadialGradient(x, y, 0, x, y, 28); q.addColorStop(0, 'rgba(255,255,255,.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } return texOf(c, true, false); }
export function glow() { const c = cv(128), g = ctx(c), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return texOf(c, true, false); }
export function beam() { // headlight pool: narrow at the bumper, widening ahead (up)
  const c = cv(128, 256), g = ctx(c), im = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const t = 1 - y / 256, w = 0.2 + t * 0.75, u = Math.abs(x / 64 - 1) / w, v = clamp(1 - u * u, 0, 1) * Math.pow(1 - t, 1.4) * clamp(t * 14, 0, 1); im.data.set([255, 255, 255, v * 255], (y * 128 + x) * 4); } g.putImageData(im, 0, 0); return texOf(c, true, false);
}
export { overlays as prepare };
