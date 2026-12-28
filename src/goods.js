// What is in the bag. A thing is written down as `moss|3|glow,giant`: what it is, how pure, and what was mixed into it. Plain
// `moss` is ordinary street quality with nothing in it. Everything here is made up, and so is the chemistry.
export const GOODS = {
  moss: { name: 'Moss', sub: 'Slows everything down', base: 24, c: '#8fd077', k: { park: 0.55, docks: 0.85, old: 1, mid: 1.2, centre: 1.35, beach: 1.6 } },
  eye: { name: 'Red-eye', sub: 'Pills. Pure anger', base: 60, c: '#ff7a62', k: { old: 0.6, mid: 0.85, docks: 1, park: 1.05, beach: 1.3, centre: 1.6 } },
  knock: { name: 'Knock', sub: 'Puts you to sleep', base: 42, c: '#9aa8e8', k: { mid: 0.6, beach: 0.9, docks: 1, centre: 1.05, park: 1.35, old: 1.6 } },
  jelly: { name: 'Jelly', sub: 'You see things', base: 82, c: '#e58cff', k: { beach: 0.6, park: 0.85, old: 0.95, centre: 1.1, docks: 1.35, mid: 1.6 } },
  toad: { name: 'Toad', sub: 'One lick. A minute of somewhere else', base: 150, c: '#7fd84a', at: ['park', 'beach'], k: { park: 0.65, beach: 0.8, docks: 1.1, old: 1.15, mid: 1.3, centre: 1.55 } },
  last: { name: 'Last Call', sub: 'You will not remember this', base: 105, c: '#b58cff', at: ['old', 'docks'], k: { old: 0.7, docks: 0.8, park: 1.1, mid: 1.25, beach: 1.35, centre: 1.5 } },
  snow: { name: 'Snowcone', sub: 'Fast, then you crash', base: 115, c: '#9fd8ff', k: { docks: 0.6, centre: 0.9, park: 0.95, mid: 1, old: 1.2, beach: 1.55 } },
};
/** k: price. T: how long. up: the good part. down: the bad part. dose: how hard it is on your heart */
export const GRADES = [
  { n: 'Cut', c: '#a79c8c', k: 0.6, T: 0.7, up: 0.6, down: 1.5, dose: 44, s: 'Mostly baking soda' }, { n: 'Street', c: '#d8cdb8', k: 1, T: 1, up: 1, down: 1, dose: 36, s: 'What everybody sells' },
  { n: 'Clean', c: '#5fb8ff', k: 1.45, T: 1.2, up: 1.2, down: 0.7, dose: 31, s: 'Stronger, longer, softer landing' }, { n: 'Pure', c: '#c98bff', k: 2.1, T: 1.45, up: 1.45, down: 0.4, dose: 26, s: 'The good stuff' },
];
/** v: added to the price. on: what it does to you. them: what it does to people it is thrown at. x: found by reaction, not in a bottle */
export const FX = {
  wired: { n: 'Wired', v: 0.08, c: '#ffd23f', on: { move: 1.15 }, s: 'You run faster' },
  spicy: { n: 'Spicy', v: 0.12, c: '#ff5a2a', on: { fire: 0.22 }, them: 'burn', s: 'Your hits set people on fire' },
  fresh: { n: 'Minty', v: 0.18, c: '#7df0c8', on: { cool: 1 }, s: 'Cops lose interest twice as fast' },
  beast: { n: 'Beastly', v: 0.12, c: '#c98a4a', on: { dmg: 1.2 }, them: 'mad', s: 'You hit a fifth harder' },
  glow: { n: 'Glowing', v: 0.2, c: '#c8ff4a', on: { heal: 1.6, light: 1 }, them: 'glow', s: 'You heal, and light up the street' },
  syrup: { n: 'Syrupy', v: 0.12, c: '#a0304a', on: { world: 0.84 }, s: 'Everybody else slows down' },
  bounce: { n: 'Bouncy', v: 0.15, c: '#ff8ac8', on: { hop: 1, soft: 0.6 }, them: 'hop', s: 'You bounce. Crashes hurt less' },
  tough: { n: 'Thick-skinned', v: 0.12, c: '#8d9a5a', on: { hurt: 0.8 }, s: 'A fifth less damage' },
  giant: { n: 'Giant', v: 0.42, c: '#ff9a3f', on: { size: 1.42, dmg: 1.4, hurt: 0.7 }, them: 'giant', x: 1, s: 'You are enormous' },
  tiny: { n: 'Tiny', v: 0.36, c: '#5ad0ff', on: { size: 0.58, move: 1.22, hurt: 0.7 }, them: 'tiny', x: 1, s: 'Small, quick, hard to hit' },
  dragon: { n: 'Dragon', v: 0.52, c: '#ff3a1a', on: { breath: 1, fire: 0.4 }, them: 'burn', x: 1, s: 'You breathe fire when you attack' },
  ghost: { n: 'Ghosted', v: 0.5, c: '#d8d4ff', on: { hide: 1 }, x: 1, s: 'Nobody sees you until you attack' },
  thunder: { n: 'Thunder', v: 0.5, c: '#6a9aff', on: { zap: 0.45 }, them: 'zap', x: 1, s: 'Your hits jump to the next one' },
  float: { n: 'Floating', v: 0.4, c: '#ffc8f0', on: { hop: 2, soft: 0.25, move: 1.1 }, them: 'float', x: 1, s: 'Your feet leave the ground' },
  gassy: { n: 'Gassy', v: -0.1, c: '#9ab83a', on: { stink: 1 }, them: 'stink', x: 1, s: 'People leave. All of them' },
  toxic: { n: 'Toxic', v: -0.45, c: '#4a6a2a', on: { rot: 3 }, them: 'rot', x: 1, s: 'Bad for you. Worse when thrown' },
  halo: { n: 'Holy', v: 0.95, c: '#fff0a0', on: { heal: 6, hurt: 0.5, dmg: 1.3, light: 2 }, them: 'glow', x: 1, s: 'Nearly nothing can kill you' },
};
/** what goes in. fx: what it does by itself. to: what it turns other effects into */
export const MIX = {
  cola: { n: 'Zap Cola', c: '#5a2f1c', cost: 3, fx: 'wired', to: { spicy: 'dragon', tough: 'gassy', syrup: 'toxic', bounce: 'float' } },
  sauce: { n: 'Hot sauce', c: '#d0311c', cost: 4, fx: 'spicy', to: { wired: 'dragon', fresh: 'gassy', glow: 'toxic' } },
  wash: { n: 'Mouthwash', c: '#2fc8b0', cost: 5, fx: 'fresh', to: { spicy: 'gassy', syrup: 'ghost', dragon: 'halo', gassy: 'fresh' } },
  dog: { n: 'Dog vitamins', c: '#b8793a', cost: 5, fx: 'beast', to: { tough: 'giant', glow: 'thunder', tiny: 'giant' } },
  stick: { n: 'Glow stick', c: '#b8ff3a', cost: 7, fx: 'glow', to: { wired: 'thunder', bounce: 'float', beast: 'thunder', ghost: 'toxic' } },
  cough: { n: 'Cough syrup', c: '#8a1f3a', cost: 5, fx: 'syrup', to: { fresh: 'ghost', tough: 'tiny', wired: 'toxic', giant: 'tiny' } },
  gum: { n: 'Bubble gum', c: '#ff7ac0', cost: 2, fx: 'bounce', to: { glow: 'float', syrup: 'gassy' } },
  horse: { n: 'Horse pills', c: '#e8dcc0', cost: 6, fx: 'tough', to: { beast: 'giant', syrup: 'tiny', bounce: 'tiny', toxic: 'tough' } },
};
export const MOST = 3;
/** the order names are built in: the loudest effect goes first */
const RANK = Object.keys(FX).sort((a, b) => Math.abs(FX[b].v) - Math.abs(FX[a].v));

export const split = (id) => { const [g, q, f] = String(id).split('|'); return { g, q: q === undefined || q === '' ? 1 : +q, fx: f ? f.split(',') : [] }; };
export const join = (g, q = 1, fx = []) => (q === 1 && !fx.length ? g : `${g}|${q}${fx.length ? '|' + [...fx].sort().join(',') : ''}`);
const seen = new Map();
/** everything about one thing in the bag */
export function ware(id) {
  let w = seen.get(id); if (w) return w; const { g, q, fx } = split(id), G = GOODS[g]; if (!G) return null; const top = RANK.find((f) => fx.includes(f)), k = GRADES[q].k * Math.max(0.25, 1 + fx.reduce((a, f) => a + FX[f].v, 0));
  w = { id, g, q, fx, k, c: G.c, base: G.base, name: top ? `${FX[top].n} ${G.name}` : G.name, grade: GRADES[q], full: `${q === 1 ? '' : GRADES[q].n + ' '}${top ? FX[top].n + ' ' : ''}${G.name}`, sub: fx.length ? fx.map((f) => FX[f].n).join(', ') : G.sub, worth: Math.round(G.base * k) }; if (seen.size > 600) seen.clear(); seen.set(id, w); return w;
}
/** stir something in. Returns { id, made: [new effects], keys: [what you would learn] }, or null when there is no room for it */
export function stir(id, m) {
  const { g, q, fx } = split(id), M = MIX[m], out = [], keys = [], made = []; for (const f of fx) { const t = M.to[f]; if (t) { keys.push(`${m}>${f}`); if (!out.includes(t) && !fx.includes(t)) { out.push(t); made.push(t); } else if (!out.includes(t)) out.push(t); } else if (!out.includes(f)) out.push(f); }
  if (!keys.length) { if (fx.includes(M.fx) || fx.length >= MOST) return null; out.push(M.fx); made.push(M.fx); keys.push(m); } return { id: join(g, q, out), made, keys };
}
/** twice as much, half as good */
export const thin = (id) => { const { g, q, fx } = split(id); return q > 0 ? join(g, q - 1, fx) : null; };
/** half as much, one step better */
export const refine = (id) => { const { g, q, fx } = split(id); return q < 3 ? join(g, q + 1, fx) : null; };
/** a name out of a damaged save. Null when it cannot be anything */
export function sound(id) { const { g, q, fx } = split(id); if (!Object.hasOwn(GOODS, g) || !(q >= 0 && q <= 3) || !Number.isInteger(q)) return null; const F = [...new Set(fx.filter((f) => Object.hasOwn(FX, f)))].slice(0, MOST); return join(g, q, F); }
/** every way to get every effect, for the test and for the hints */
export const howTo = (f) => { const L = []; for (const m in MIX) { if (MIX[m].fx === f) L.push([m]); for (const k in MIX[m].to) if (MIX[m].to[k] === f) L.push([m, k]); } return L; };
