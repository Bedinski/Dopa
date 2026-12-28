// What you can bolt on: five parts and a finish for each gun, six levels of tuning and seven kinds of looks for each car. Pure data
// and maths. workshop.js shows it, sim.js and loot.js read the numbers, cars.js and people.js draw it.
import { clamp } from './util.js';

/* ---------- guns ---------- */
/** every option: what it is called, what it costs, what it does. on: which guns take it */
export const GUN = {
  barrel: { n: 'Barrel', o: {
    long: { n: 'Long barrel', c: 500, add: { dmg: 0.14, range: 0.25 } }, comp: { n: 'Compensator', c: 650, add: { spread: 0.5, rate: 0.06 }, on: ['pistol', 'smg'] }, quiet: { n: 'Silencer', c: 900, add: { quiet: 1, dmg: -0.05 }, on: ['pistol', 'smg'] },
    choke: { n: 'Choke', c: 700, add: { spread: 0.4, range: 0.3 }, on: ['shotgun'] }, sawn: { n: 'Sawn down', c: 450, add: { dmg: 0.24, range: -0.25, rate: 0.08 }, on: ['shotgun'] }, wide: { n: 'Wide tube', c: 1400, add: { dmg: 0.25, rate: -0.05 }, on: ['launcher'] } } },
  mag: { n: 'Magazine', o: { ext: { n: 'Extended', c: 400, add: { ammo: 0.5 } }, quick: { n: 'Fast feed', c: 700, add: { rate: 0.15 } }, belt: { n: 'Double stack', c: 1100, add: { ammo: 0.35, thrift: 0.12 } } } },
  sight: { n: 'Sight', o: { dot: { n: 'Red dot', c: 450, add: { crit: 0.08 } }, laser: { n: 'Laser', c: 600, add: { spread: 0.3, crit: 0.04 }, on: ['pistol', 'smg', 'shotgun'] }, scope: { n: 'Scope', c: 850, add: { range: 0.35, crit: 0.05, focus: 0.25 } } } },
  trigger: { n: 'Trigger', o: { hair: { n: 'Hair trigger', c: 600, add: { rate: 0.18, dmg: -0.04 } }, heavy: { n: 'Heavy hammer', c: 600, add: { dmg: 0.2, rate: -0.08 } }, match: { n: 'Match trigger', c: 1000, add: { dmg: 0.08, rate: 0.08, crit: 0.03 } } } },
  rounds: { n: 'Bullets', o: { hollow: { n: 'Hollow points', c: 700, add: { limb: 0.08, dmg: 0.06 } }, ap: { n: 'Armor piercing', c: 900, add: { pierce: 1 } }, fire: { n: 'Dragon rounds', c: 1300, add: { burn: 0.18 } }, shock: { n: 'Shock rounds', c: 1300, add: { zap: 0.18 } } }, on: ['pistol', 'smg', 'shotgun'] },
  paint: { n: 'Finish', look: 1, o: { nickel: { n: 'Nickel', c: 150, col: 0xc9ced4 }, sand: { n: 'Desert', c: 150, col: 0xb09a6c }, jungle: { n: 'Jungle', c: 150, col: 0x4f6a3a }, pink: { n: 'Miami pink', c: 300, col: 0xff5fa8 }, blood: { n: 'Blood', c: 300, col: 0xa3141c }, ice: { n: 'Ice', c: 300, col: 0x6fd2ff }, ghost: { n: 'Bone', c: 300, col: 0xefe6d2 }, gold: { n: 'Solid gold', c: 2500, col: 0xffc233 } } },
};
/** the same chance on a gun that throws more bullets has to be smaller */
const EACH = { smg: 0.4, shotgun: 0.3, launcher: 1, pistol: 1 }, PER = ['burn', 'zap', 'limb'];
export const LEVELS = 5, POWER = 0.05;
export const fits = (w, k, o) => (!GUN[k].on || GUN[k].on.includes(w)) && (!GUN[k].o[o]?.on || GUN[k].o[o].on.includes(w));
export const gunOptions = (w, k) => (GUN[k].on && !GUN[k].on.includes(w) ? [] : Object.keys(GUN[k].o).filter((o) => fits(w, k, o)));
/** what level n of plain power costs: money and parts from broken loot */
export const powerCost = (n) => (n >= LEVELS ? null : { c: [300, 700, 1400, 2600, 4500][n], parts: [4, 10, 20, 35, 60][n] });
/** one gun's setup, as { property: number }. m: { barrel, mag, sight, trigger, rounds, paint, lvl } */
export function gunMods(w, m = {}) { const o = { dmg: (m.lvl || 0) * POWER }; for (const k in GUN) { const q = GUN[k].o[m[k]]; if (!q?.add || !fits(w, k, m[k])) continue; for (const p in q.add) o[p] = (o[p] || 0) + q.add[p] * (PER.includes(p) ? EACH[w] : 1); } return o; }
const says = { dmg: ['damage'], rate: ['fire rate'], range: ['range'], spread: ['accuracy'], ammo: ['ammo from every box'], crit: ['crits'], focus: ['damage in Focus'], thrift: ['free shots'] };
export function gunSays(w, k, o) { const q = GUN[k].o[o], L = []; if (!q?.add) return ''; for (const p in q.add) { const v = Math.round(q.add[p] * (PER.includes(p) ? EACH[w] : 1) * 100); L.push({ quiet: 'Hardly anybody hears it', pierce: 'Ignores armor, chews up cars', burn: `${v}% of hits set them on fire`, zap: `${v}% of hits jump to somebody else`, limb: `${v}% of hits take a limb` }[p] || `${v > 0 ? '+' : '−'}${Math.abs(v)}% ${says[p][0]}`); } return L.join(', '); }
/** the bars in the shop, 0 to 1. g: everything the gun gets, gear and skills included */
export function gunBars(W, m) { const p = W.pellets || 1; return { Damage: clamp(Math.sqrt(W.dmg * p * (1 + (m.dmg || 0)) / 260), 0.04, 1), 'Fire rate': clamp(Math.sqrt((1 + (m.rate || 0)) / W.rate / 17), 0.04, 1), Accuracy: clamp(1 - W.spread * (1 - Math.min(0.8, m.spread || 0)) * 5.2, 0.04, 1), Range: clamp(W.range * (1 + (m.range || 0)) / 62, 0.04, 1) }; }

/* ---------- cars ---------- */
export const TUNE = {
  engine: { n: 'Engine', c: [600, 1500, 3500], t: ['Cold air intake', 'Turbo', 'Twin turbo'], s: (l) => `+${l * 9}% acceleration, +${l * 6}% top speed` }, tyres: { n: 'Tires', c: [400, 1000, 2200], t: ['Street tires', 'Slicks', 'Race slicks'], s: (l) => `+${l * 10}% grip` }, brakes: { n: 'Brakes', c: [300, 800, 1800], t: ['Better pads', 'Big discs', 'Carbon discs'], s: (l) => `Stops ${l * 25}% harder, turns in ${l * 4}% faster` },
  armor: { n: 'Armor', c: [700, 1800, 4000], t: ['Door plates', 'Kevlar', 'Rolling bunker'], s: (l) => `+${l * 30}% health, ${l * 10}% less damage` }, nitro: { n: 'Nitro', c: [500, 1300, 3000], t: ['One bottle', 'Two bottles', 'The whole trunk'], s: (l) => `Boost lasts ${l * 30}% longer` }, ram: { n: 'Ram bar', c: [400, 1100, 2500], t: ['Push bar', 'Bull bar', 'The Persuader'], s: (l) => `Rams ${l * 25}% harder, costs you less` },
};
export const LOOK = {
  paint: { n: 'Paint', c: 120, o: [0x101114, 0xf4f1ea, 0x9aa2aa, 0xc9281f, 0xff7a1a, 0xffc61c, 0x2f9e44, 0x0f5a3c, 0x22c1c3, 0x2a6fdb, 0x1c2a6b, 0x7b2fd0, 0xff4fa0, 0x5b1220, 0x7a5230, 0xc9b27c] },
  finish: { n: 'Finish', o: [['Gloss', 0], ['Matte', 400], ['Metallic', 500], ['Pearl', 1200], ['Chrome', 2500]] },
  stripe: { n: 'Stripes', o: [['None', 0], ['Twin', 250], ['Center', 250], ['Side', 250], ['Hood', 300], ['Flames', 900]] },
  rims: { n: 'Wheels', o: [['Stock', 0, 0xffffff], ['Black', 300, 0x22242a], ['White', 300, 0xffffff], ['Red', 400, 0xff3a30], ['Pink', 500, 0xff5fb0], ['Gold', 1500, 0xffc040], ['Chrome', 1500, 0xffffff]] },
  wing: { n: 'Spoiler', o: [['None', 0], ['Lip', 300], ['Wing', 700], ['Way too big', 1600]] },
  neon: { n: 'Neon', o: [['None', 0], ['Pink', 700, 0xff2f8e], ['Cyan', 700, 0x1fd8ff], ['Green', 700, 0x3dff5a], ['Purple', 700, 0x9a3dff], ['Orange', 700, 0xff7a1f], ['Police', 1500, 0x3060ff]] },
  top: { n: 'On the roof', o: [['Nothing', 0], ['Shark fin', 500], ['Bull horns', 800], ['Giant donut', 1200], ['Disco ball', 1500], ['Loudspeakers', 600]] },
};
export const tuneCost = (k, l, price = 1000) => (TUNE[k].c[l] === undefined ? null : Math.round(TUNE[k].c[l] * (0.7 + Math.min(price, 3000) / 3000) / 50) * 50);
export const lookCost = (k, i) => (k === 'paint' ? LOOK.paint.c : LOOK[k].o[i]?.[1] ?? 0);
/** what tuning does to driving. u: { engine: 0..3, ... } */
export const drive = (u) => ({ acc: 1 + (u?.engine || 0) * 0.09, top: 1 + (u?.engine || 0) * 0.06, grip: 1 + (u?.tyres || 0) * 0.1, stop: 1 + (u?.brakes || 0) * 0.25, turn: 1 + (u?.brakes || 0) * 0.04, hp: 1 + (u?.armor || 0) * 0.3, soak: 1 - (u?.armor || 0) * 0.1, nitro: 1 + (u?.nitro || 0) * 0.3, ram: (u?.ram || 0) * 0.25 });
export function carBars(M, u) { const d = drive(u); return { Speed: clamp(M.top * d.top / 47, 0.05, 1), Accel: clamp(M.acc * d.acc / 32, 0.05, 1), Grip: clamp(M.grip * d.grip / 11.5, 0.05, 1), Armor: clamp(M.hp * d.hp / d.soak / 480, 0.05, 1), Boost: clamp((2.4 * d.nitro) / 4.7, 0.05, 1), Ram: clamp((Math.min(M.mass, 4) / 4) * 0.55 + d.ram * 0.55, 0.05, 1) }; }
export const LOOKS0 = { finish: 0, stripe: 0, rims: 0, wing: 0, neon: 0, top: 0 };
/** a car of your own, made from one on the street */
export const mine = (c, id) => ({ id, m: c.model.id, c: c.color, up: {}, look: { ...LOOKS0 }, own: {} });
/** half of what you put in comes back when you sell it */
export function carWorth(e, price) { let v = 0; for (const k in e.up) for (let i = 0; i < e.up[k]; i++) v += tuneCost(k, i, price); for (const k in e.look) v += lookCost(k, e.look[k]); return Math.round(v * 0.5); }
/** a car from a save, or null when it makes no sense */
export function soundCar(e, models) {
  if (!e || typeof e !== 'object' || !Object.hasOwn(models, e.m)) return null; const n = (v, hi) => (Number.isFinite(v) ? clamp(Math.round(v), 0, hi) : 0), up = {}, look = {}; for (const k in TUNE) up[k] = n(e.up?.[k], 3); for (const k in LOOKS0) look[k] = n(e.look?.[k], LOOK[k].o.length - 1); return { id: n(e.id, 1e9), m: e.m, c: Number.isFinite(e.c) ? n(e.c, 0xffffff) : models[e.m].colors[0], up, look, own: e.own && typeof e.own === 'object' && !Array.isArray(e.own) ? e.own : {}, hurt: e.hurt ? 1 : 0 };
}
export function soundGun(w, m) { const o = { own: {} }; if (!m || typeof m !== 'object') return o; if (Number.isFinite(m.lvl)) o.lvl = clamp(Math.round(m.lvl), 0, LEVELS); for (const k in GUN) { if (typeof m[k] === 'string' && Object.hasOwn(GUN[k].o, m[k]) && fits(w, k, m[k])) o[k] = m[k]; } if (m.own && typeof m.own === 'object') for (const q in m.own) if (m.own[q]) o.own[q] = 1; return o; }
/** turn a car on the street into the one from your garage */
export function fitOut(c, e) { c.own = e.id; c.up = e.up; c.look = e.look; c.color = e.c; c.dr = drive(e.up); return c; }
