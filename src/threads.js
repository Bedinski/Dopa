// Clothes. Every outfit does one thing for you, every color is free, and the man who sells them thinks you look terrible.
import * as THREE from 'three';
import { FITS } from './clothes.js';
import { cupboard, fern, lamp, pendant, sign } from './furnish.js';
import { address, Hall } from './hall.js';
import { LOOKS, randomLook } from './people.js';
import { makeRng, money, rnd } from './util.js';

const COL = { top: [0xd8412f, 0xf4f0e6, 0x1c1e24, 0x23283a, 0x2f5fb8, 0x2fc4c0, 0x3f7a42, 0xf2c23c, 0xff8a2c, 0xff5f8a, 0x8a3fd8, 0x6a3a22, 0x8a8e98, 0x8a1f3a, 0xb8ff3a, 0xe8d0a0], pants: [0x27324a, 0x1c1e24, 0x3a3f4a, 0x8a8e98, 0xf4f0e6, 0xc8b890, 0x6a4a30, 0x3f5a3a, 0x8a1f3a, 0x2f5fb8, 0xff5f8a, 0xf2c23c, 0x4a3068, 0x111114, 0xd8412f, 0x7a8a9a], shoe: [0xf4f0e6, 0x111114, 0x6a3a22, 0xd8412f, 0xf2c23c, 0x2f5fb8, 0xff5f8a, 0xb8ff3a], hair: [0x1a1310, 0x3a2418, 0x6a4424, 0xa8702c, 0xe8c868, 0xf4f0ea, 0x8a8e98, 0xb03020, 0xff4f9a, 0x46a8ff, 0x7dff5a, 0x8a3fd8, 0xff8a2c, 0x2fc4c0, 0xd8202a, 0x4a4a50] };
const NAME = { fit: 'Outfits', top: 'Top', pants: 'Pants', shoe: 'Shoes', hair: 'Hair' }, hex = (n) => '#' + n.toString(16).padStart(6, '0');
export const SHOP = address({ n: 'Drip or Drown', at: [3, 2, 'S', 10] });
const HI = ["Welcome to Drip or Drown. I'm Fabrizio. We'll fix this.", "There's blood on your sleeve. I'm not asking, I'm pricing.", "Good timing. You look like three police sketches at once.", "Try things on. The mirror doesn't call the cops."], IDLE = ["Dark clothes, less heat. Loud clothes, more tips. Your call.", "That suit was worn by a senator, right up to the arrest.", "A new outfit won't clear your warrants. It helps, though.", "The uniform in the back? What uniform? Buy something first.", "I dress half the Baron's crew. They pay late.", "I dressed a corpse last week. The family tipped better than you."], SOLD = ["Much better. Now you look guilty of expensive things.", "Blood comes out in cold water. Don't ask how I know.", "No refunds. Not even if you get shot in it.", "Good. Burn the old one. I mean that, there's evidence on it."];

export class Threads extends Hall {
  constructor(G) { super(G, 'threads', 15); this.name = SHOP.n; }
  get W() { const W = (this.G.save.wear ||= {}); W.own ||= { hero: 1 }; W.fit ||= 'hero'; W.c ||= {}; return W; }
  /** the colors somebody in this outfit would be drawn with. t: { fit, top, pants, shoe, hair } */
  look(t = this.now()) { const F = FITS[t.fit], base = typeof F.look === 'string' ? LOOKS[F.look] : F.look, L = { ...LOOKS.hero, ...base, skin: LOOKS.hero.skin }; if (t.top !== undefined) { const two = L.top2 === L.top; L.top = t.top; if (two) L.top2 = t.top; } if (t.pants !== undefined) L.pants = L.pants2 = t.pants; if (t.shoe !== undefined) L.shoe = t.shoe; if (t.hair !== undefined) L.hair = t.hair; else if (typeof base === 'object' && !base.hair) L.hair = LOOKS.hero.hair; if (t.fit === 'muscle') L.top = L.top2 = L.skin; return L; }
  now(fit = this.W.fit) { return { fit, ...this.W.c[fit], ...(this.W.hair !== undefined ? { hair: this.W.hair } : {}) }; }
  /** put on what you own */
  wear() { this.G.sim.player.actor.dress(this.W.fit, this.look()); this.G.fit(); }
  /** changing where nobody is looking is the oldest trick there is */
  change(fit) { const G = this.G, s = G.sim, W = this.W; if (!W.own[fit] || W.fit === fit) return; W.fit = fit; this.wear(); G.audio.door(); if (s.stars && !s.seen) { s.setHeat(Math.max(0, s.heat - 14)); G.pop('New clothes, new man', null, 'hot'); } G.store(); }

  /* ---------- the shop ---------- */
  place(add) { add({ x: SHOP.x, z: SHOP.z, r: 3.2, r0: 1.1, h: 1.1, c: 0xff7ad0, id: 'threads', act: () => (this.G.jobs.cur ? null : { label: 'Go in', sub: SHOP.n, no: this.G.sim.stars > 0 && this.G.sim.seen, run: () => this.G.enter('threads') }) }); }
  exit() { return { x: SHOP.x + SHOP.out[0], z: SHOP.z + SHOP.out[1] }; }
  build() {
    return this.put(12, 9, (k) => {
      k.shell({ floor: 0x8a6a4c, alt: 0x7e6044, wall: 0x2e2a2a, wall2: 0xb8aea0, skirt: 0x1c1816, trim: 0 }); sign(k, 0, 2.3, 4.4, 0.55, 0xf08ac0); for (const [x, w] of [[-4.2, 2.2], [4.2, 2.2]]) { k.as('metal').box(w, 0.035, 0.035, 0xa8843c, x, 1.75, -3.9); for (const a of [-1, 1]) k.box(0.035, 1.75, 0.035, 0xa8843c, x + a * w / 2, 0, -3.9).box(0.035, 0.035, 0.6, 0xa8843c, x + a * w / 2, 0, -3.9); k.box(w, 0.03, 0.4, 0xa8843c, x, 0.22, -3.9).solid(w, 0.7, x, -3.9, 1.8); for (let i = 0; i < 16; i++) { const u = x - w / 2 + 0.16 + i * (w - 0.32) / 15, h = 0.82 + (i * 7 % 5) * 0.05; k.as('cloth').box(0.075, h, 0.44, COL.top[(i * 5 + (x > 0 ? 3 : 0)) % 16], u, 1.68 - h, -3.9).as('metal').box(0.012, 0.08, 0.02, 0x8a8e92, u, 1.67, -3.9); } for (let i = 0; i < 4; i++) k.as('cloth').box(0.3, 0.12, 0.3, COL.top[(i * 3 + 2) % 16], x - 0.75 + i * 0.5, 0.25, -3.9); k.as(); }
      k.as('metal').box(0.05, 2.3, 1.7, 0xa8843c, -5.94, 0.1, 0.4).as().box(0.01, 2.18, 1.58, 0xa8b8c0, -5.9, 0.16, 0.4, 0.55); k.as('carpet').box(2.4, 0.02, 2.4, 0x5a2a34, -4.3, 0, 0.4).box(2.2, 0.024, 2.2, 0x8a7a6a, -4.3, 0, 0.4).box(2.1, 0.026, 2.1, 0x5a2a34, -4.3, 0, 0.4).as(); cupboard(k, 3.6, 0.6, 2.8, 1, 0.9, 0, 0x33241c, 5, 1, { face: 0x3e2c22, handle: 0x3e2c22 }); k.as('stone').box(2.95, 0.05, 1.05, 0xb8b0a2, 3.6, 1, 0.6).as('plain').box(0.42, 0.13, 0.36, 0x222427, 4.4, 1.05, 0.6).box(0.24, 0.15, 0.03, 0x17191b, 4.4, 1.24, 0.72).as('wall').box(0.24, 0.02, 0.32, 0xc8c0b0, 3.2, 1.05, 0.6).as(); for (const x of [-2, 0, 2]) { k.as('stone').cyl(0.62, 0.15, 0xa89e90, x, 0, -2.3).as().put(new THREE.TorusGeometry(0.61, 0.012, 6, 40).rotateX(Math.PI / 2), 0xffe0b8, x, 0.02, -2.3, 1.2).solid(0.9, 0.9, x, -2.3, 1); pendant(k, x, -2.1, 2.7, 0xffe8c8, 0x1c1a1a); } k.as('cloth').block(1.8, 0.4, 0.8, 0x6a3a48, -0.2, 2.2, 0.6); for (let i = 0; i < 3; i++) k.box(0.58, 0.1, 0.78, 0x6a3a48, -0.8 + i * 0.6, 0.37, 2.2); k.as(); const r = makeRng(31); fern(k, 5.3, 3.5, r, 1.4, 0x2a2624); fern(k, -5.3, 3.5, r, 1.2, 0xb0a890); lamp(k, 5.2, -1.6); return {};
    }, { key: 0xffecd8, power: 2.4, sky: 0xd8ccc8, ground: 0x6a5448, fill: 1.0, exp: 1.12, bg: 0x0e0b0b });
  }
  arrive() { const G = this.G, own = this.W.own, L = Object.keys(FITS).filter((k) => k !== 'hero' && !own[k]).sort(() => rnd() - 0.5).slice(0, 3); this.dolls = []; [-2, 0, 2].forEach((x, i) => { const k = L[i]; if (!k) return; const p = this.npc(x, -2.3, 0.35, k, { ...this.look({ fit: k }), skin: 0xd8d4cc, hair: 0xd8d4cc, eye: 0xd8d4cc }, { still: true, doll: true, fit: k }); if (p) { p.y = 0.16; this.dolls.push(p); } }); this.man = this.npc(3.6, -0.5, 0, 'jacket', { ...randomLook(), hair: 0xe8c868, top: 0xff7ad0, top2: 0x111014, pants: 0x111014, acc: 0xffffff }, { who: 'fabrizio' }); this.t = 0.8; this.said = 0; void G; }
  update(dt) { const G = this.G; if (!this.R || G.sim.room !== this.R || !this.man) return; if ((this.t -= dt) < 0 && !G.ui.talking()) { this.t = rnd.range(8, 13); G.ui.say(this.man, this.said++ ? rnd.pick(IDLE) : rnd() < 0.5 ? rnd.pick(HI) : FITS[this.W.fit].say, 3.2); } }
  act() { const P = this.G.sim.player, R = this.R, D = (x, z) => Math.hypot(P.x - R.x - x, P.z - R.z - z); for (const p of this.dolls) if (Math.hypot(P.x - p.x, P.z - p.z) < 1.5) { const F = FITS[p.fit]; return { label: `Try it on`, sub: `${F.n}, ${money(F.c)}`, run: () => this.open(p.fit) }; } if (D(3.6, 1.5) < 1.8 || D(-4.6, 0.4) < 1.7) return { label: 'Look at the clothes', sub: 'Try anything on for free', run: () => this.open() }; return null; }

  /* ---------- trying things on: the workshop screen, with you on the stand ---------- */
  open(fit) { this.pick = fit; this.G.shop.openDesk(this, 'fit'); if (fit) this.G.shop.tryOn(this.opts('fit').find((o) => o.id === fit)); }
  title() { return 'Your clothes'; }
  cats() { return Object.keys(NAME).filter((k) => k !== 'top' || !['muscle', 'cop'].includes(this.W.fit)); }
  part(k) { return NAME[k]; }
  real() { return this.now(); }
  show(stage, t) { stage.person(t.fit, this.look(t)); }
  eye(k) { return { shoe: [0.6, 0.12, 0.7], hair: [0.35, 0.05, 0.7], top: [0.35, 0.08, 0.72], pants: [0.6, 0.08, 0.74] }[k] || [0.4, 0.08, 0.74]; }
  opts(k) {
    const W = this.W, G = this.G; if (k === 'fit') return Object.keys(FITS).map((id) => { const F = FITS[id], own = !!W.own[id], lock = !own && F.rank && G.sim.rank < F.rank; return { id, n: F.n, sub: lock ? 'Not for you. Not yet' : F.s, cost: own ? 0 : F.c, own, on: W.fit === id, old: lock }; });
    const cur = k === 'hair' ? W.hair : W.c[W.fit]?.[k]; return COL[k].map((c) => ({ id: c, n: '', sw: hex(c), cost: 0, own: true, on: cur === c }));
  }
  try(t, k, o) { if (k === 'fit') Object.assign(t, { top: undefined, pants: undefined, shoe: undefined }, this.now(o.id)); else t[k] = o.id; }
  word(o) { return o.own ? 'Put it on' : `Buy it for ${money(o.cost)}`; }
  buy(k, o) { const W = this.W, G = this.G; if (k === 'fit') { const fresh = !W.own[o.id]; W.own[o.id] = 1; if (fresh) { G.respect(4); G.bet('clothes'); this.t = 0.4; this.after = 1; } if (W.fit !== o.id) { W.fit = o.id; } } else if (k === 'hair') W.hair = o.id; else (W.c[W.fit] ||= {})[k] = o.id; this.wear(); }
  closed() { const p = this.dolls?.find((q) => this.W.own[q.fit] && q.fit === this.pick); if (this.after && this.man) this.G.ui.say(this.man, rnd.pick(SOLD), 3); this.after = 0; if (p && this.R) { this.G.sim.removePed(p); this.dolls.splice(this.dolls.indexOf(p), 1); } }
  /** the closet: everything you own, one tap each, wherever you are */
  app(b) { const G = this.G, W = this.W, s = G.sim, hot = s.stars > 0 && s.seen; G.ui.text(b, hot ? 'Not while the cops are looking at you.' : s.stars ? 'Nobody is looking. Change now and lose some of the heat.' : `New ones at ${SHOP.n}, downtown. Colors are free there.`); for (const k in FITS) if (W.own[k]) G.ui.row(b, FITS[k].n, FITS[k].s, W.fit === k ? 'On you' : 'Wear', W.fit === k || hot ? null : () => this.change(k), W.fit === k ? 'done' : hot ? 'no' : ''); G.ui.row(b, 'Go shopping', SHOP.n, 'Route', () => { G.way = { x: SHOP.x, z: SHOP.z, n: SHOP.n }; G.plan(); G.ui.close(); G.pop('Route set', null, 'hot'); }); }
}
