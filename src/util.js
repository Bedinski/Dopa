export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapA = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const dampA = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
export const d2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
export const dist = (ax, az, bx, bz) => Math.sqrt(d2(ax, az, bx, bz));

export function makeRng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.range = (a, b) => a + (b - a) * r();
  r.int = (a, b) => Math.floor(r.range(a, b + 1));
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.chance = (p) => r() < p;
  r.shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  r.reseed = (n) => { a = n >>> 0; };
  return r;
}
/** the city's dice. The tests load them with reseed() */
export const rnd = makeRng((Date.now() ^ (Math.random() * 1e9)) >>> 0);
/** a binary asset packed by tools/pack.mjs, as an ArrayBuffer */
export async function asset(name) { const s = atob((await import(`../assets/${name}.js`)).default), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
/** a packed picture, drawn on a canvas so that it can be painted on */
export async function picture(name) { const b = await createImageBitmap(new Blob([await asset(name)], { type: 'image/webp' })), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d', { willReadFrequently: false }).drawImage(b, 0, 0); b.close?.(); return c; }
/** the glass in the units the interface is drawn in. On a big monitor one of those is more than one pixel of the browser */
export const view = { s: 1, get w() { return innerWidth / this.s; }, get h() { return innerHeight / this.s; }, box(e) { const r = e.getBoundingClientRect(), s = this.s; return { left: r.left / s, right: r.right / s, top: r.top / s, bottom: r.bottom / s, width: r.width / s, height: r.height / s }; } };
export const S2 = Math.SQRT1_2;
/** how steeply the camera looks down, and how much of a metre on the ground is left of it on the way up the screen */
export const TILT = 0.86, UP = Math.sin(TILT);
/** the lens, in degrees from top to bottom, and half of that as a slope. Wide enough that the far end of the street is still in the picture when you fill a good part of it */
export const FOV = 34, LENS = Math.tan(FOV * Math.PI / 360), FLAT = Math.cos(TILT);
/** metres of street above and below the middle of the picture, when `h` metres fit into it from top to bottom. The far side is longer */
export const reach = (h, k = 1) => [h * k / 2 / (UP - FLAT * LENS * k), h * k / 2 / (UP + FLAT * LENS * k)];
export const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
