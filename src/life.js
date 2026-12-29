// Street life: moods, small talk, phone calls, rows on the corner, and what people do when you rob or threaten them.
import { elite } from './loot.js';
import * as THREE from 'three';
import { rnd, dist, clamp, dampA } from './util.js';
import { FOLK, street } from './scenes.js';
import { DOPE } from './drugs.js';
import { aim, arm } from './bones.js';
import { MOODS, SAY, REACT, ME, CHATS, ROWS, WORK } from './talk.js';
import { LOOKS, randomLook } from './people.js';
import { U } from './gfx.js';
import * as City from './city.js';
import { moment, pick, fill, speak } from './moment.js';
import { stand, draw } from './nerve.js';
import { GOODS, hoodOf } from './trade.js';

const calm = (p) => p.role === 'ped' && !p.dead && !p.fly && !p.gone && !p.room && (p.state === 'walk' || p.state === 'idle');
/** what somebody like that would say about k right now, or null when there is nothing worth saying */
const line = (G, k, p) => { const M = moment(G), W = WORK[p?.kind + '_' + k], L = SAY[k], own = L?.[p?.mood] || [], l = pick(W || [...own, ...own, ...(L.any || []), ...(k === 'pass' ? REACT : [])], M); return l === null ? null : fill(l, M); };

/* ---------- who works these streets ---------- */
// fur, dress, trim
const LOUD = [[0xff3f96, 0x17131c, 0xffa0d0], [0xd89a48, 0xc8143c, 0x3a2010], [0xf4eef4, 0x8a2fc0, 0xd0b8e0], [0x8a2fd0, 0xff2f86, 0xc890ff], [0xd8143c, 0x17131c, 0xf4d060]], pickLook = (o) => () => randomLook(o());
const KINDS = {
  vendor: { o: ['chef'], look: pickLook(() => ({ top: 0xf4efe4, acc: 0xc0392f })), mood: 'rude', pin: 1, doing: 'sell', rich: 1.8 },
  worker: { o: ['docker'], look: pickLook(() => ({ top: rnd.pick([0xe8762a, 0xd8d03a]), top2: 0x4a4238, acc: 0xe8762a, hat: 0xf0c22c })), mood: 'tough', doing: 'work', home: 6 },
  busker: { o: ['beanie', 'bun', 'cap'], mood: 'friendly', pin: 1, doing: 'dance' }, beggar: { o: ['hoodie', 'elder', 'beanie'], look: pickLook(() => ({ top: 0x5a5046, top2: 0x4a4038, pants: 0x3a342c, pants2: 0x3a342c })), mood: 'drunk', pin: 1, doing: 'beg', rich: 0.15 },
  dealer: { o: ['hoodie', 'cap', 'jacket'], look: pickLook(() => ({ top: 0x1c2a2a, top2: 0x1c2a2a, hat: 0x111111, pants: 0x20242b, pants2: 0x20242b })), mood: 'tough', pin: 1, doing: 'smoke', rich: 3 }, corner: { o: ['corner'], look: pickLook(() => { const c = rnd.pick(LOUD); return { top: c[1], top2: c[1], pants: 0x17131c, pants2: 0x17131c, acc: c[0], hat: c[2], shoe: rnd.pick([0xd8143c, 0xff3f96, 0xf4f0f4]), hair: rnd.pick([0xc8283c, 0xe8c868, 0x1a1214, 0xe85a9a, 0x7a2b1c]), metal: 0xf0c040 }; }), mood: 'rude', pin: 1, doing: 'hip', rich: 1.6 },
  thug: { o: ['hoodie', 'beanie', 'jacket', 'cap'], look: () => ({ ...LOOKS.gang, skin: randomLook().skin }), mood: 'tough', home: 3, doing: 'cross', rich: 1.6 }, beat: { o: ['cop'], look: () => ({ ...LOOKS.cop, skin: randomLook().skin }), mood: 'tough' },
  tourist: { o: ['tee', 'cap', 'bob', 'bun'], look: pickLook(() => ({ top: rnd.pick([0xff5f8a, 0xf6e04a, 0x2fc4c0]), pants: 0xf2d0a0, pants2: 0xf2d0a0 })), mood: 'nervous', doing: 'film', rich: 2.6 }, jogger: { o: ['tee', 'cap', 'bun'], look: pickLook(() => ({ top: rnd.pick([0x2fc4c0, 0xff5f8a, 0xf6e04a]), pants: 0x23283a, pants2: 0x23283a })), mood: 'rude', sp: 4.4, rich: 0.4 }, preacher: { o: ['elder', 'jacket'], look: pickLook(() => ({ top: 0x1a1a1f, top2: 0x1a1a1f, hair: 0xe8e4dc })), mood: 'drunk', pin: 1, doing: 'argue', rich: 0.5 },
  // the wild ones
  muscle: { o: ['muscle'], look: pickLook(() => { const k = rnd.pick([0xc48a5e, 0x9a6440, 0x70452c, 0xb87848]); return { skin: k, top: k, top2: k, pants: k, pants2: k, acc: rnd.pick([0xe0432f, 0x111014, 0x2fc4c0, 0xf5bd2b]) }; }), mood: 'tough', home: 2.5, doing: 'flex', scale: 1.27, rich: 0.6 },
  party: { o: ['party'], look: pickLook(() => { const k = rnd.pick([0xf0c4a0, 0xc48a5e, 0x9a6440, 0x70452c]), t = rnd.pick([0xff2f86, 0x2fd0ff, 0xf5e04a, 0xf4f0f4, 0x9a5ad8]); return { skin: k, pants: k, pants2: k, top: t, top2: t, acc: rnd.pick([0x17131c, 0xd8143c, 0xe8e4f0, 0x35508a]), shoe: rnd.pick([0xf4f0f4, 0x17131c, 0xff3f96]), hair: rnd.pick([0xe8c868, 0x1a1214, 0x7a2b1c, 0x46c8e6, 0xb98b4a]), metal: 0xf0c040 }; }), mood: 'drunk', home: 3, doing: 'dance', rich: 1.4 },
  surf: { o: ['surf'], look: pickLook(() => { const k = rnd.pick([0xdca67c, 0xc48a5e, 0x9a6440, 0x70452c]), t = rnd.pick([0xff5f8a, 0x2fc4c0, 0xf6e04a, 0xe0432f]); return { skin: k, pants: k, pants2: k, top: t, top2: t, acc: rnd.pick([0xf4efe4, 0xff8a3c, 0x5fb0ff]) }; }), mood: 'friendly', rich: 1.2 },
  swim: { o: ['swim'], look: pickLook(() => { const k = rnd.pick([0xf0c4a0, 0xdca67c, 0xc48a5e, 0x9a6440, 0x70452c]); return { skin: k, top: k, top2: k, pants: k, pants2: k, acc: rnd.pick([0xff3f7a, 0x2fc4c0, 0xf6e04a, 0xe0432f, 0xffffff, 0x17131c]) }; }), mood: 'friendly', rich: 0.8 },
  camo: { o: ['camo'], look: pickLook(() => { const d = rnd() < 0.4, c = d ? [0xc2a878, 0x8a7048, 0xe0cfa4] : [0x56663a, 0x2e3a24, 0x8a7a52]; return { top: c[0], top2: c[1], pants: c[0], pants2: c[1], acc: c[2], hat: c[1], shoe: 0x2a241c }; }), mood: 'tough', home: 4, doing: 'cross', rich: 1.2 },
  biker: { o: ['biker'], look: pickLook(() => ({ top: rnd.pick([0xe8e2d4, 0x3a3d44, 0x6a1f1f]), top2: 0x23242a, pants: 0x23283a, pants2: 0x23283a, acc: rnd.pick([0xb8322a, 0x111014, 0x35508a]), eye: 0x14110f, shoe: 0x14110f, hair: rnd.pick([0x8d8a86, 0x3a2418, 0x7a2b1c]) })), mood: 'rude', home: 3, doing: 'smoke', scale: 1.24, rich: 1.5 },
  loud: { o: ['loud'], look: pickLook(() => { const c = rnd.pick([[0xe0432f, 0xf6e04a, 0xf4f0e6], [0x2fc4c0, 0xff5f8a, 0xf6e04a], [0x35508a, 0xf4f0e6, 0xff8a3c]]); return { skin: 0xe88a6a, top: c[0], top2: c[1], acc: c[2], pants: 0xd8c8a0, pants2: 0xd8c8a0, hat: 0xe8d8a8 }; }), mood: 'drunk', doing: 'sway', rich: 2.8 },
  punk: { o: ['punk'], look: pickLook(() => ({ top: 0x17171c, top2: rnd.pick([0x8a1f2a, 0x3a3d44]), pants: rnd.pick([0x8a1f2a, 0x23242a, 0x4a3a6a]), hat: rnd.pick([0x6fe04a, 0xff2f86, 0x46c8e6, 0xf5bd2b]), hair: 0x24242c, metal: 0xd8d8e0, shoe: 0x14110f })), mood: 'rude', home: 3, doing: 'finger', rich: 0.5 },
};
// the odds by neighbourhood; whatever is left over is a stranger. n: only after dark
const CAST = { docks: { worker: 0.38, thug: 0.1, biker: 0.12, camo: 0.08 }, old: { thug: 0.09, beggar: 0.07, dealer: 0.08, preacher: 0.04, worker: 0.05, beat: 0.03, corner: 0.14, punk: 0.1, biker: 0.09, camo: 0.05 }, mid: { worker: 0.06, busker: 0.05, beggar: 0.05, dealer: 0.04, tourist: 0.05, beat: 0.04, jogger: 0.03, corner: 0.1, party: 0.09, punk: 0.07, muscle: 0.05, loud: 0.05, camo: 0.04, biker: 0.04 }, centre: { busker: 0.06, beggar: 0.05, tourist: 0.09, preacher: 0.05, beat: 0.06, worker: 0.04, party: 0.08, loud: 0.07, punk: 0.05, muscle: 0.04 }, beach: { muscle: 0.17, surf: 0.06, swim: 0.14, party: 0.12, loud: 0.1, tourist: 0.08, jogger: 0.09, busker: 0.04, dealer: 0.04, beat: 0.03, corner: 0.1 }, park: { jogger: 0.2, muscle: 0.12, camo: 0.1, tourist: 0.06, beggar: 0.05, preacher: 0.04, dealer: 0.05, punk: 0.08 } };
const HOOD = (k) => ('IJC'.includes(k) ? 'docks' : 'OG'.includes(k) ? 'old' : 'DP'.includes(k) ? 'centre' : k === 'K' ? 'park' : k === 'B' || !k ? 'beach' : 'mid');
const MANY = { worker: 6, thug: 3, jogger: 4, tourist: 5, corner: 4, muscle: 3, party: 4, surf: 2, swim: 4, camo: 2, biker: 3, loud: 3, punk: 3 };

// everyone you can stop and talk to has a close-up self, so the street model wears the same colours
export const FACE = {
  vendor: [['vendor', { skin: 0xb07a52, hair: 0x1a1210, top: 0xf0e8d8, top2: 0xf0e8d8, acc: 0xb8322a }]], dealer: [['dealer', { skin: 0xb48560, hair: 0x15110f, top: 0x2a3a38, top2: 0x1c2a2a, hat: 0x111111, pants: 0x22262c, pants2: 0x22262c }]], beggar: [['beggar', { skin: 0xc99e80, hair: 0x8a8278, top: 0x5a4a36, top2: 0x5a4a36, pants: 0x3a342c, pants2: 0x3a342c }]], busker: [['busker', { skin: 0x8a5638, hair: 0x2a1812, top: 0xe8b030, top2: 0xe8b030 }]], preacher: [['preacher', { skin: 0x5e3a26, hair: 0xd8d4cc, top: 0x1a1a1f, top2: 0x1a1a1f, acc: 0xe8e4dc }]], thug: [['thug', { skin: 0xb8865f }]], muscle: [['muscle', { skin: 0xc07a4c, top: 0xc07a4c, top2: 0xc07a4c, pants: 0xc07a4c, pants2: 0xc07a4c, hair: 0xe0c070 }]], party: [['party', { skin: 0xeec4a4, pants: 0xeec4a4, pants2: 0xeec4a4, hair: 0x4a2416, top: 0xff2f86, top2: 0xff2f86 }]], camo: [['camo', { skin: 0xe0b48c, hair: 0x4a3018, top: 0x56663a, top2: 0x2e3a24, pants: 0x56663a, pants2: 0x2e3a24, acc: 0x8a7a52, hat: 0x3c4a2c }]], biker: [['biker', { skin: 0xd8a888, hair: 0x5a4c40, top: 0x6a1f1f }]], beat: [['cop', { skin: 0xd8a884, hair: 0x3a2a1c }]],
  corner: [['corner1', { skin: 0xf0c8ac, hair: 0xc8202e, top: 0x8a4a22, top2: 0x8a4a22, acc: 0xd8143c, hat: 0xe8d8b0, shoe: 0xd8143c }], ['corner2', { skin: 0x7a4a30, hair: 0xe8c868, top: 0xe0207a, top2: 0xe0207a, acc: 0xff3f96, hat: 0xf4f0f4, shoe: 0xff3f96 }], ['corner3', { skin: 0xe8c0a0, hair: 0xe85a9a, top: 0x1f1a26, top2: 0x1f1a26, acc: 0xff3f96, hat: 0x9a5ad8, shoe: 0xf4f0f4 }]],
};

// one of each of these at a time has a close-up self; the rest of the group are only passing through
const LONE = ['muscle', 'party', 'camo', 'biker'];

export class Life {
  constructor(G) { this.G = G; this.mark = null; this.t = 0; this.next = 3; this.quiet = 0; this.todo = []; const g = new THREE.RingGeometry(0.52, 0.68, 28); g.rotateX(-Math.PI / 2); this.ring = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xf5bd2b, transparent: true, opacity: 0.85, depthWrite: false })); this.ring.renderOrder = 3; this.ring.visible = false; G.gfx.scene.add(this.ring); }
  /** the simulation wants another person on the street: decide who it is */
  cast(o) {
    const s = this.G.sim, night = U.uNight.value > 0.35, C = CAST[HOOD(o.x > 212 ? 'B' : City.kindAt(o.x, o.z))]; let u = rnd(), kind = null; for (const k in C) { if (k === 'corner' && !night) continue; if ((u -= C[k]) < 0) { kind = k; break; } } if (!kind || s.peds.filter((p) => p.kind === kind && !p.dead).length >= Math.ceil((MANY[kind] || 1) * 1.5)) return null; if (kind === 'corner') { const c = [Math.floor((o.x + 210) / 60), Math.floor((o.z + 210) / 60)].map((i) => City.cellC(Math.max(0, Math.min(6, i)))), sx = Math.sign(o.x - c[0]) || 1, sz = Math.sign(o.z - c[1]) || 1, x = c[0] + sx * 20.3, z = c[1] + sz * 20.3; if (!s.hitStatic(x, z, 0.6) && !s.onScreen(x, z, 0.5)) { o = { ...o, x, z }; if (rnd() < 0.6) { const m = s.addPed(this.make('corner', { x: x - sx * 1.5, z: z + sz * 0.3 })); if (m) m.h = Math.atan2(sx, sz) + 0.5; } } } const q = this.make(kind, o);
    if (['party', 'biker', 'punk', 'muscle'].includes(kind) && !this.crewing && rnd() < 0.6 && s.peds.filter((p) => p.kind === kind && !p.dead).length < MANY[kind]) { this.crewing = true; this.along(kind, o); this.crewing = false; }
    if (kind === 'thug' && !this.crewing) { this.crewing = true; q.grp = 'hood' + (this.hood = (this.hood || 0) + 1); for (let i = 0; i < rnd.int(1, 2); i++) this.along('thug', o, { grp: q.grp }); this.crewing = false; } return q;
  }
  /** a friend who arrives with o: right next to them, where there is room to stand; no room, no friend */
  along(kind, o, more) { const s = this.G.sim; for (let i = 0; i < 8; i++) { const a = rnd() * 6.28, x = o.x + Math.sin(a) * 1.5, z = o.z + Math.cos(a) * 1.5; if (!s.hitStatic(x, z, 0.4)) return s.addPed({ ...this.make(kind, { x, z }), ...more }); } return null; }
  make(kind, o) { const K = KINDS[kind], q = { ...o, kind, outfit: rnd.pick(K.o), look: K.look ? K.look() : randomLook(), mood: K.mood, sp: K.sp || o.sp || rnd.range(1.4, 2), scale: K.scale }; if (FACE[kind] && !(LONE.includes(kind) && this.G.sim.peds.some((p) => p.kind === kind && p.star && !p.dead))) { const [id, l] = rnd.pick(FACE[kind]); q.star = id; Object.assign(q.look = { ...q.look }, l); if (kind === 'preacher') q.outfit = 'elder'; if (kind === 'busker') q.outfit = 'bun'; if (kind === 'dealer') q.outfit = 'jacket'; if (kind === 'thug') q.outfit = 'beanie'; } if (K.pin || K.home) { const r = K.home || 0; delete q.cell; Object.assign(q, { home: [o.x, o.z], lim: [o.x - r, o.x + r, o.z - r, o.z + r], state: 'idle', t: K.pin ? 1e6 : rnd.range(5, 14), doing: K.doing, pin: !!K.pin, h: rnd() * 6.28 }); } return q; }
  /** a cook behind every cart near you */
  carts(F) { const s = this.G.sim; for (const c of City.PROPS.stand.list) { if (c.down) continue; const d = dist(c.x, c.z, F.x, F.z); if (d > 34 || d < 6 || (c.cook && !c.cook.gone && !c.cook.dead) || (c.shut > this.t)) continue; const x = c.x + Math.cos(c.a) * 1.6, z = c.z - Math.sin(c.a) * 1.6; if (s.onScreen(x, z, 0)) continue; c.cook = s.addPed({ ...this.make('vendor', { x, z }), h: Math.atan2(City.cellC(Math.floor((c.x + 210) / 60)) - c.x, City.cellC(Math.floor((c.z + 210) / 60)) - c.z) }); return; } }
  /** what the person in front of you has for sale, shown on the yellow button */
  offer() {
    const p = this.mark, G = this.G, s = G.sim, P = s.player; if (!p || p.deal || p.robbed || p.role !== 'ped' || p.state === 'meet' || p.state === 'held') return null; const calmNow = !s.stars && !(G.foe && !G.foe.dead); if (FOLK[p.kind] && (p.star || !LONE.includes(p.kind)) && calmNow && !P.car && !(p.talked > this.t)) return { label: 'Talk', sub: FOLK[p.kind].name, run: () => { p.talked = this.t + 2; P.h = Math.atan2(p.x - P.x, p.z - P.z); street(G, p, this).catch((e) => { console.error(e); G.ui.cine(false); G.scene.close(); G.mode('play'); }); } }; if (calmNow && !p.pin && !P.car && !s.room && G.runin.can(p)) return { label: 'Talk', sub: 'Ask around, be nice, or do not', run: () => G.runin.talk(p) }; if (!p.pin || p.state !== 'idle') return null; const buy = (label, sub, cost, fn, say) => ({ label: `${label} $${cost}`, sub, no: G.funds < cost, run: () => { if (this.t < (p.busy || 0) || !G.pay(cost)) return; p.busy = this.t + 1.2; const r = fn(); G.ui.say(p, speak(G, WORK[typeof say === 'string' ? say : say(r)]), 2.6); } });
    if (p.kind === 'vendor') return buy('Hot dog', P.hp < P.maxHp ? 'Fills your health' : 'You are already healthy', 12, () => { P.hp = P.maxHp; G.audio.cash(); }, 'sold');
    if (p.kind === 'dealer' && G.trade.open && !s.stars && !G.jobs.cur) return { label: 'Trade', sub: 'Buy cheap, sell across town', run: () => G.trade.sheet(hoodOf(p.x, p.z)) };
    if (p.kind === 'dealer') { const k = p.sells ||= rnd.pick(Object.keys(DOPE)); return buy(GOODS[k].name, DOPE[k].up, Math.round(GOODS[k].base * 1.1), () => { G.drugs.add(k); G.audio.cash(); }, 'high'); }
    if (p.kind === 'corner') return buy('Pillow talk', s.stars ? 'She sends the cops the wrong way' : 'She knows where things are hidden', 40, () => this.secret(p), (r) => ({ cops: 'whispercops', map: 'whispermap' }[r] || 'whisper'));
    if (p.kind === 'beggar' || p.kind === 'busker') return buy('Tip', 'Word gets around', 5, () => { G.respect(1); return rnd() < 0.3 && this.stash(p); }, (r) => (r ? 'thanksmap' : 'thanks')); return null;
  }
  /* what the choices in a conversation do */
  eat() { const P = this.G.sim.player; P.hp = P.maxHp; } high() { this.G.sim.rage = 1; this.G.audio.star(4); }
  secret(p) { const G = this.G, s = G.sim; if (s.stars) { if (s.stars < 4) s.setHeat(0); else s.evade = 0.95; return 'cops'; } if (this.stash(p)) return 'map'; G.respect(2); return 'word'; }
  kind(p) { this.G.respect(1); return rnd() < 0.4 && this.stash(p); }
  scatter(p) { for (const q of this.G.sim.peds) if (q.kind === 'thug' && q.role === 'ped' && (q === p || q.grp === p.grp)) { q.home = null; q.lim = null; this.flee(q); } }
  stash(p) { const G = this.G; if (G.jobs.cur || G.way) return false; const T = G.sim.pickups.filter((q) => q.kind === 'tape').sort((a, b) => dist(a.x, a.z, p.x, p.z) - dist(b.x, b.z, p.x, p.z))[0]; if (T) G.way = { x: T.x, z: T.z, n: 'the hidden mixtape' }; return !!T; }
  /** touch one of them and the whole corner wakes up */
  turn(p) { const s = this.G.sim; let said = 0; for (const q of s.peds) if (!q.dead && q.kind === 'thug' && q.role === 'ped' && (q === p || q.grp === p.grp || dist(q.x, q.z, p.x, p.z) < 7)) { q.role = 'gang'; q.alert = true; q.deal = null; q.doing = null; q.pin = false; q.mouthy = false; q.state = 'walk'; q.w = rnd() < 0.55 ? 'pistol' : 'fists'; q.hp = Math.max(q.hp, 42); q.cd = rnd.range(0.5, 1.3); if (!said && this.G.save.story > 2 && rnd() < 0.3) { Object.assign(q, elite({ hp: q.hp, w: 'pistol' }, this.G.save.lvl)); q.actor.root.scale.setScalar(q.scale); } if (!said++) this.G.ui.say(q, speak(this.G, WORK.turn), 2.2); } if (this.mark === p) this.mark = null; }
  /** a beat cop has seen enough */
  arrest(p) { const s = this.G.sim; if (p.role !== 'ped' || p.dead) return; p.role = 'cop'; p.w = 'pistol'; p.hp = 55; p.deal = null; p.doing = null; p.mouthy = false; p.state = 'walk'; this.G.ui.say(p, speak(this.G, WORK.freeze), 2.4); if (s.maxStar > 0 && !s.stars) s.setHeat(Math.max(s.heat, 11)); if (this.mark === p) this.mark = null; }
  seen(x, z) { const s = this.G.sim; if (this.G.save.story < 1) return; const c = s.peds.find((p) => p.kind === 'beat' && p.role === 'ped' && !p.dead && dist(p.x, p.z, x, z) < 13 && s.los(p.x, p.z, x, z)); if (c) this.arrest(c); }
  killed(d) { if (d.kind === 'thug') this.turn(d); if (d.role === 'ped') this.seen(d.x, d.z); if (d.kind === 'vendor') for (const c of City.PROPS.stand.list) if (c.cook === d) c.shut = this.t + 90; }
  mood(p) { return (p.mood ||= p.outfit === 'suit' || p.outfit === 'elder' ? rnd.pick(['posh', 'posh', 'rude', 'nervous']) : rnd.pick(MOODS)); }
  /** one person says something. Quiet lines give way when the street is already talking */
  say(p, k, loud) { this.mood(p); if (!loud && (this.G.ui.talking() > 1 || this.t < this.quiet)) return false; const s = this.G.sim; if (!s.inView(p.x, p.z, -1)) return false; const t = line(this.G, k, p); if (!t) return false; this.G.ui.say(p, t, loud ? 2.6 : 2.4, k === 'phone' ? 'ph' : ''); if (!loud) this.quiet = this.t + 1.1; return true; }
  me(k) { this.G.ui.say(this.G.sim.player, speak(this.G, ME[k]), 1.7, 'me'); }
  after(s, fn) { this.todo.push([this.t + s, fn]); }
  resume(p) { if (p.dead || p.gone) return; if (p.shop) { p.state = 'held'; p.doing = 'hands'; p.deal = null; return; } if (p.pin) { p.state = 'idle'; p.t = 1e6; p.doing = KINDS[p.kind].doing; p.deal = null; return; } p.state = 'walk'; p.tgt = null; p.doing = null; p.deal = null; }
  flee(p) { if (p.shop) return this.resume(p); const P = this.G.sim.player; p.state = 'flee'; p.t = rnd.range(6, 9); p.fx = P.x; p.fz = P.z; p.doing = null; p.deal = null; p.pin = false; if (this.mark === p) this.mark = null; }

  /* ---------- robbing and threatening ---------- */
  /** who the Rob button is about: the nearest person in arm's reach, and it sticks to them */
  choose() {
    const s = this.G.sim, P = s.player, foe = this.G.foe; if (P.car || P.dead || P.host || (s.room && !this.G.heist.on) || s.locked || (foe && !foe.dead && !foe.gone)) return null; { const E = this.G.runin.cur, O = P.point; if (E?.on || E?.done) return E.p; if (O && O.state === 'held' && !O.gone && !O.dead && dist(O.x, O.z, P.x, P.z) < 11) return O; } const ok = (p, r) => p && (p.role === 'ped' || (p.tame && (p.lame || p.out))) && !p.room === !s.room && !p.mad && p.high?.k !== 'snow' && !p.dead && !p.gone && !p.fly && p.state !== 'fight' && p.kind !== 'jogger' && dist(p.x, p.z, P.x, P.z) < r; const Q = this.G.picked; if (Q && s.t - this.G.pickT < 8 && Q !== this.mark && !this.mark?.deal && ok(Q, 3) && Q.state !== 'flee') return Q; const M = this.mark; if (!M?.buy && !M?.deal && this.G.street.near()?.state === 'buy') this.mark = null; else if (ok(M, M?.deal ? 6 : 3.4) && !(M.state === 'flee' && !M.deal)) return M;
    { const B = this.G.street.near(); if (B && ok(B, 3.4)) return B; } let b = null, bd = 2.7; for (const p of s.peds) if (ok(p, bd) && (p.state !== 'flee' || p.lame)) { bd = dist(p.x, p.z, P.x, P.z); b = p; } return b;
  }
  /** they stop and put their hands up, you square up to them */
  stop(p) { const s = this.G.sim, P = s.player; p.state = 'held'; p.t = 9; p.doing = 'hands'; p.pal = null; P.prey = p; P.preyT = 2; }
  tough(p) { const s = this.G.sim, P = s.player; return ({ rude: 0.45, tough: 0.7, posh: 0.4, drunk: 0.35, friendly: 0.15, nervous: 0.05 }[this.mood(p)]) * (P.w !== 'fists' ? 0.55 : 1) * (1 - s.rank * 0.17) * this.G.mug.dread * (p.high ? 0.1 : 1) * (1 - (s.buff.dread || 0)); }
  rob() { const p = this.mark; if (!p || (p.deal && !p.mouthy)) return; if (p.mouthy) return this.push(p); this.me('rob'); this.stop(p); this.G.audio.click(); if (p.robbed) { p.deal = 1; this.after(0.8, () => { if (this.gone(p)) return; this.say(p, 'robbed', 1); this.after(1, () => this.gone(p) || this.flee(p)); }); return; } p.deal = 1; this.after(0.75, () => this.answer(p, this.tough(p), 1)); }
  threaten() { const p = this.mark; if (!p || (p.deal && !p.mouthy)) return; if (p.mouthy) return this.push(p); this.me('threat'); this.stop(p); this.G.audio.click(); p.deal = 1; this.after(0.75, () => this.scared(p)); }
  /** they said no. You ask again, less nicely, and it nearly always works */
  push(p) { p.mouthy = false; this.me('push'); this.stop(p); p.deal = 1; this.G.audio.punch(p.x, p.z); this.after(0.7, () => this.answer(p, this.tough(p) * 0.3, 1.6)); }
  gone(p) { return p.dead || p.gone || p.state !== 'held'; }
  answer(p, no, k) {
    if (this.gone(p)) return; const s = this.G.sim, u = rnd(); if (p.shop && this.G.heist.asked(p, no, k)) return; if (p.kind === 'beat') return this.arrest(p); if (p.kind === 'thug' && rnd() < (0.75 - s.rank * 0.13) * (p.turnK || 1)) return this.turn(p); if (u < no) { const v = rnd(); if (k > 1 || v < 0.2) return v < 0.35 && s.rank < 4 && this.G.save.story > 1 ? this.pull(p) : this.swing(p); p.mouthy = true; p.doing = 'cross'; this.say(p, 'refuse', 1); this.after(4.5, () => { if (this.gone(p) || !p.mouthy) return; p.mouthy = false; this.say(p, 'thought', 1); this.resume(p); }); return; }
    if (k === 1 && this.mood(p) === 'nervous' && rnd() < 0.2) { this.say(p, 'run', 1); this.flee(p); s.crime(1); return; }
    this.say(p, 'comply', 1); this.after(0.5, () => { if (this.gone(p)) return; this.pay(p, k); p.deal = 2; this.after(0.9, () => { if (!this.gone(p) && !p.lame) p.doing = 'hands'; }); this.G.mug.hold(p, 3.4); this.G.tip('mug', 'They are still scared. Fire a warning shot, or take them with you.', 5); });
  }
  pay(p, k, more) { const G = this.G, s = G.sim, P = s.player, n = rnd.int(18, 55) * (KINDS[p.kind]?.rich || { posh: 3, tough: 1.4 }[p.mood] || 1) * k * (1 + G.save.lvl * 0.12) * (s.buff.u.mitts ? 2 : 1) * Math.max(0.25, 1 + (s.buff.rob || 0)), a = Math.atan2(P.x - p.x, P.z - p.z), run = (this.spree = this.t - (this.lastRob || -99) < 22 ? (this.spree || 0) + 1 : 0), hot = run >= (G.save.story < 2 ? 10 : 6) && !s.stars; this.lastRob = this.t; this.mugT = s.t; if (!more) G.daily('rob'); if (run > 1 && !more) G.pop(`Mugging spree ×${run + 1}`, null, 'streak'); p.robbed = true; if (!more) { G.infamy.robbed(p); G.runin.took(p, n); } if (!p.lame) p.doing = 'give'; p.pin = false; this.after(0.5, () => this.seen(p.x, p.z)); s.drop('cash', p.x + Math.sin(a) * 0.7, p.z + Math.cos(a) * 0.7, Math.round(n * (1 + Math.min(run, 5) * 0.15))); G.save.stats.robs = (G.save.stats.robs || 0) + 1; G.kit.spoils(p.x, p.z, 'street', 0.1); G.xp(4); s.crime(hot ? 14 : 1.6); if (hot) this.spree = 0; G.buzz(20); for (const q of s.peds) if (q !== p && calm(q) && dist(q.x, q.z, p.x, p.z) < 9) { if (this.say(q, 'witness')) q.h = Math.atan2(p.x - q.x, p.z - q.z); const u = rnd(); if (u < 0.4) { q.doing = 'film'; q.state = 'idle'; q.t = 4; } else if (u < 0.65) this.flee(q); } }
  scared(p) {
    if (this.gone(p)) return; if (p.kind === 'beat') return this.arrest(p); if (p.kind === 'thug' && rnd() < 0.6 - this.G.sim.rank * 0.12) return this.turn(p); const G = this.G, s = G.sim, u = rnd(), no = this.tough(p) * 0.6; if (u < no) { p.mouthy = true; p.doing = 'cross'; this.say(p, 'refuse', 1); this.after(4.5, () => { if (this.gone(p) || !p.mouthy) return; p.mouthy = false; this.say(p, 'thought', 1); this.resume(p); }); return; }
    const v = rnd(), T = !G.jobs.cur && !G.way && s.pickups.filter((q) => q.kind === 'tape').sort((a, b) => dist(a.x, a.z, p.x, p.z) - dist(b.x, b.z, p.x, p.z))[0]; G.respect(1);
    if (v < 0.3 && T) { this.say(p, 'snitch', 1); G.way = { x: T.x, z: T.z, n: 'the hidden mixtape' }; } else if (v < 0.6 && !p.robbed) { this.say(p, 'tribute', 1); this.after(0.4, () => this.gone(p) || this.pay(p, 0.6)); } else this.say(p, 'beg', 1); this.after(1.6, () => this.gone(p) || this.flee(p));
  }
  swing(p) { p.angry = true; stand(this.G.sim, p, 'quiet'); this.say(p, 'fight', 1); }
  pull(p) { draw(this.G.sim, p, 1, 'quiet'); this.say(p, 'gun', 1); }
  /** you robbed them and turned your back */
  grudge(p) { const s = this.G.sim, n = p.nerve; if (p.dead || p.gone || p.lame || p.out || p.role !== 'ped' || p.kind === 'thug' || !['fight', 'armed'].includes(n) || this.G.save.story < 1) return false; if (rnd() > (n === 'armed' ? 0.4 : 0.3) - s.rank * 0.05) return false; p.angry = true; if (n === 'armed') draw(s, p, 1.2, 'payback'); else stand(s, p, 'payback'); return true; }

  /* ---------- reactions ---------- */
  /** things the simulation tells us about */
  /** your bumper is against somebody's legs. They step aside and say so, and the hard ones bang on the hood */
  tapped(p) {
    const s = this.G.sim, c = s.player.car; if (!c || p.role !== 'ped' || p.dead || p.state === 'flee') return; this.say(p, 'tap', 1); const hard = p.mood === 'rude' || p.mood === 'tough'; p.h = Math.atan2(c.x - p.x, c.z - p.z); if (hard) { p.actor.play('punchR', { once: true, force: true, fade: 0.08, speed: 1.1 }); s.audio?.thud?.(p.x, p.z); }
    if (p.pin || p.state === 'held') return; p.state = 'idle'; p.t = p.kept = hard ? 2.6 : 1.4; p.doing = hard ? 'finger' : 'hands';
  }
  hurt(p) { if (p.role === 'ped' && !p.dead && p.kind === 'thug') return this.turn(p); if (p.role === 'ped' && !p.dead && p.kind === 'beat') return this.arrest(p); if (p.role !== 'ped' || p.dead || this.t < (p.ouch || 0)) return; p.ouch = this.t + 3; this.say(p, { gun: 'hitgun', shotgun: 'hitgun', bleed: 'hitgun', car: p.last?.d < 9 ? 'knock' : 'hitcar', bite: 'hitbite', fire: 'hitfire' }[p.last?.kind] || (p.state === 'fight' ? 'fight' : 'hit'), 1); }
  jacked(c) { const p = this.G.sim.peds.find((q) => q.role === 'ped' && !q.dead && q.state !== 'walk' && dist(q.x, q.z, c.x, c.z) < 4); if (p) this.say(p, 'jacked', 1); }
  ram(c, hit) { if (c.role === 'traffic' && !c.dead && hit > 4 && this.t > (this.ramT || 0)) { this.ramT = this.t + 3; this.G.ui.say(c, line(this.G, 'crash'), 2.4); } }

  update(dt) {
    const G = this.G, s = G.sim, P = s.player; this.t += dt; for (let i = this.todo.length - 1; i >= 0; i--) if (this.t >= this.todo[i][0]) { const f = this.todo[i][1]; this.todo.splice(i, 1); f(); }
    this.mark = this.choose(); const R = this.ring; R.visible = !!this.mark; if (this.mark) R.position.set(this.mark.x, this.mark.y + 0.05, this.mark.z); if (P.preyT > 0) { P.preyT -= dt; if (P.preyT <= 0 || P.prey?.dead || P.prey?.gone || P.car) { P.prey = null; P.preyT = 0; } }
    const F = s.focus(), sp = P.car ? P.car.speed : Math.hypot(P.vx, P.vz), off = s.room || P.dead; if (off) return;
    for (const p of s.peds) {
      if (p.role !== 'ped' || p.dead || p.room || p.fly) continue; const D = dist(p.x, p.z, F.x, F.z); if (p.state !== 'held') p.heldT = 0; else if ((p.heldT = (p.heldT || 0) + dt) > 12) { p.mouthy = false; this.flee(p); } if (D > 34 && p.state !== 'held') continue; p.eye = D < 7.5 && p.state !== 'flee' && !P.dead ? 1 : 0;
      if (p.state === 'held') { p.h = dampA(p.h, Math.atan2(P.x - p.x, P.z - p.z), 9, dt); if (D > (P.point === p ? 13 : 8) || P.car) { this.say(p, p.mouthy ? 'thought' : 'run', 1); p.mouthy = false; this.flee(p); } continue; }
      if (p.state === 'chat') { const q = p.pal; if (!q || q.dead || q.gone || q.state !== 'chat') { this.resume(p); continue; } p.h = dampA(p.h, Math.atan2(q.x - p.x, q.z - p.z), 5, dt); continue; }
      if (p.state === 'flee' || p.state === 'fight') { p.doing = null; p.pin = false; continue; }
      if (sp > 3 && !P.car && D < 0.95 && this.t > (p.bumpT || 0)) { p.bumpT = this.t + 5; this.say(p, 'bump', 1); if (!p.pin) { p.state = 'idle'; p.t = 1.8; } p.doing = p.mood === 'rude' || p.mood === 'tough' ? 'finger' : null; p.h = Math.atan2(P.x - p.x, P.z - p.z); }
      if (P.car && sp > 13 && D < 5 && this.t > (this.nearT || 0)) { this.nearT = this.t + 4; if (this.say(p, 'carnear', 1)) { p.doing = 'finger'; p.doT = this.t + 2; } }
      if (p.pin && p.state === 'idle') { if (p.out) continue; if (!p.doing) p.doing = KINDS[p.kind]?.doing; if (D < 5) p.h = dampA(p.h, Math.atan2(F.x - p.x, F.z - p.z), 4, dt); continue; } if (p.state === 'idle' && !p.doing && p.kept !== p.t && p.t > 1.2) { this.settle(p); p.kept = p.t; } if (p.state === 'walk' && p.doing && p.doing !== 'phone' && !(p.doT > this.t)) p.doing = null; if (p.state === 'walk' && p.doing === 'phone' && p.calls === false) p.doing = null; if (p.state === 'walk' && p.calls === undefined) { p.calls = !p.kind && rnd() < 0.14; if (p.calls) p.doing = 'phone'; }
    }
    if (this.t < this.next) return; this.next = this.t + 0.4; this.bodies(); if (!P.car || sp < 14) this.carts(F); if (!s.stars) { const p = rnd.pick(s.peds); if (p && p.state === 'walk' && calm(p) && p.doing !== 'phone' && !p.pal && !(p.rest > this.t) && dist(p.x, p.z, F.x, F.z) < 22) { p.rest = this.t + 25; p.state = 'idle'; p.t = 6; this.mood(p); } } if (this.t < (this.gab || 0)) return; this.gossip(F, sp);
  }
  /** somebody stopped: give them something to do */
  settle(p) {
    if (p.kind === 'jogger') return; if (p.kind && KINDS[p.kind].doing && rnd() < 0.7) { p.doing = KINDS[p.kind].doing; p.t = rnd.range(5, 12); return; }
    const s = this.G.sim, C = CHATS[p.kind || 'any'], q = C && !s.stars && rnd() < 0.6 && s.peds.find((o) => o !== p && (o.kind || 'any') === (p.kind || 'any') && calm(o) && !o.pin && !o.doing && !o.pal && dist(o.x, o.z, p.x, p.z) < 7); if (q) { const row = !p.kind && rnd() < 0.16; for (const [a, b] of [[p, q], [q, p]]) { a.state = 'chat'; a.pal = b; a.doing = row ? 'argue' : 'talk'; a.t = 20; } const d = dist(p.x, p.z, q.x, q.z), a = Math.atan2(q.x - p.x, q.z - p.z); if (d > 1.5) { q.wx = p.x + Math.sin(a) * 1.3; q.wz = p.z + Math.cos(a) * 1.3; } this.chat(p, q, row ? ROWS : C, row); return; }
    p.doing = rnd.pick(p.mood === 'drunk' ? ['sway', 'sway', 'phone'] : p.x > 215 ? ['dance', 'phone', 'film', 'cross'] : ['phone', 'phone', 'smoke', 'smoke', 'cross', 'cross', null]); if (p.kind && (p.doing === 'phone' || p.doing === 'film')) p.doing = 'cross'; p.t = rnd.range(5, 12);
  }
  /** they stand there talking. When you come close enough to listen they start something, and you hear it from the first word to the last, one conversation at a time. Otherwise they only move their hands */
  chat(a, b, L, row) {
    const G = this.G, s = G.sim, on = () => a.state === 'chat' && b.state === 'chat' && !a.dead && !b.dead && !s.stars, near = (r) => { const F = s.focus(); return dist(a.x, a.z, F.x, F.z) < r && s.inView(a.x, a.z, -1); }, stop = () => { for (const q of [a, b]) { if (q.state === 'chat') this.resume(q); if (q.pal === a || q.pal === b) q.pal = null; } if (this.ear === a) this.ear = null; }; let left = 26, T = null;
    const step = (i) => { if (!on()) return stop(); if (i < T.length) { G.ui.say(i % 2 ? b : a, T[i], 2.4); this.gab = Math.max(this.gab || 0, this.t + 3.2); this.after(1.5 + T[i].length * 0.028, () => step(i + 1)); return; }
      if (!row) { this.after(rnd.range(1, 4), stop); if (this.ear === a) this.ear = null; return; } a.h = Math.atan2(b.x - a.x, b.z - a.z); a.swing = 0.5; a.actor.play('punchR', { once: true, force: true, speed: 1.4 }); G.audio.punch(b.x, b.z); b.stun = 0.8; b.actor.play('hit', { once: true, force: true }); G.gore.hit(b.x, b.y + 1.6, b.z, Math.sin(a.h), Math.cos(a.h), 0.7); this.say(a, 'swing', 1); stop(); b.state = 'flee'; b.t = 5; b.fx = a.x; b.fz = a.z; b.doing = null; };
    const wait = () => { if (!on() || (left -= 0.5) < 0) return stop(); if (this.ear?.state === 'chat' || G.ui.talking() || this.t < (this.earT || 0) || !near(8.5)) return this.after(0.5, wait); this.ear = a; this.earT = this.t + 22; const M = moment(G), c = pick(L, M, (o) => o[0]); if (!c) return stop(); T = c.map((t) => fill(t, M)); step(0); };
    this.after(1.2, wait);
  }
  /** nobody just walks past a corpse */
  bodies() { const s = this.G.sim; for (const d of s.peds) { if (!d.dead || s.t - d.deadT > 16) continue; for (const p of s.peds) if (calm(p) && !p.saw && dist(p.x, p.z, d.x, d.z) < 7 && s.los(p.x, p.z, d.x, d.z)) { p.saw = true; p.h = Math.atan2(d.x - p.x, d.z - p.z); const u = rnd(); if (u < 0.4) { this.say(p, 'body'); p.state = 'flee'; p.t = 5; p.fx = d.x; p.fz = d.z; p.doing = null; } else { p.state = 'idle'; p.t = 4; p.doing = u < 0.72 ? 'film' : 'cross'; this.say(p, u < 0.72 ? 'film' : 'body'); } } } }
  /** a passer-by has an opinion */
  gossip(F, sp) {
    const G = this.G, s = G.sim, P = s.player; if (P.car && sp > 5) return; const L = s.peds.filter((p) => calm(p) && dist(p.x, p.z, F.x, F.z) < 6.5 && !(p.said > this.t)); if (!L.length) return; const p = rnd.pick(L), M = moment(G); this.mood(p); const own = WORK[p.kind], k = s.stars ? 'wanted' : own ? 'own' : p.doing === 'phone' ? 'phone' : p.doing === 'smoke' && rnd() < 0.4 ? 'smoke' : 'pass';
    if (k === 'own') { if (G.ui.talking() > 1 || this.t < this.quiet || !s.inView(p.x, p.z, -1)) return; const l = pick(['beat', 'thug'].includes(p.kind) ? own : [...own, ...REACT], M); if (l === null) return; G.ui.say(p, fill(l, M), 2.5); this.quiet = this.t + 1.1; } else if (!this.say(p, k)) return; p.said = this.t + 30; this.gab = this.t + rnd.range(4.5, 9);
    if (p.pin) p.said = this.t + 14; if (k !== 'phone' && p.kind !== 'jogger' && p.state === 'walk' && rnd() < 0.45) { p.state = 'idle'; p.t = 2.4; p.kept = p.t; p.h = Math.atan2(F.x - p.x, F.z - p.z); p.doing = p.mood === 'rude' && k === 'pass' && rnd() < 0.5 ? 'finger' : p.mood === 'tough' ? 'cross' : null; if (p.mood === 'friendly' || s.rank >= 4) { p.waveT = 1.4; p.actor.play('wave'); } }
  }
}

/* ---------- body language: arms and heads posed on top of whatever clip is playing ---------- */
const _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
/** the player with somebody in front of them: one arm round the neck, the gun past their ear */
export const clutch = (a, t) => { aim(a, 'UpperArmL', 'LowerArmL', 0.25, -0.12, 1, 1); aim(a, 'LowerArmL', 'WristL', -0.95, 0.12 + Math.sin(t * 3) * 0.03, 0.35, 1); aim(a, 'UpperArmR', 'LowerArmR', -0.55, -0.05, 0.85, 1); aim(a, 'LowerArmR', 'WristR', -0.05, 0.08, 1, 1); };
export function pose(p, t, dt, F) {
  if (p.kind === 'corner' && !p.dead) p.actor.self.value = 0.06 + U.uNight.value * 0.55;
  const a = p.actor, act = p.dead || p.stun > 0 || p.swing > 0 || p.waveT > 0 ? null : p.mask || p.lame ? null : p.doing; a.pk = act ? Math.min(1, (a.pk || 0) + dt * 6) : 0; const k = a.pk, w = Math.sin(t * 5 + p.born), j = Math.sin(t * 9 + p.born); a.root.rotation.z = 0;
  if (act) {
    if (act === 'hands') { arm(a, 1, [0.9, 0.25, 0.15], [0.1 + w * 0.05, 1, 0.1], k); arm(a, -1, [0.9, 0.25, 0.15], [0.1 - w * 0.05, 1, 0.1], k); } else if (act === 'give') { arm(a, -1, [0.15, -0.25, 1], [0, 0.1, 1], k); arm(a, 1, [0.9, 0.25, 0.15], [0.1, 1, 0.1], k); }
    else if (act === 'choke') { arm(a, 1, [0.4, -0.55, 0.55], [-0.55, 0.85, 0.15 + w * 0.06], k); arm(a, -1, [0.4, -0.55, 0.55], [-0.5, 0.85, 0.2 - w * 0.06], k); a.root.rotation.z = Math.sin(t * 3 + p.born) * 0.03; } else if (act === 'down') { arm(a, 1, [0.5, 0.6, 0.4], [-0.6, 0.6, 0.1], k); arm(a, -1, [0.5, 0.6, 0.4], [-0.6, 0.6, 0.1], k); } else if (act === 'drop') { arm(a, 1, [0.35, -0.9, 0.1], [0.1, -1, 0.1], k); arm(a, -1, [0.35, -0.9, 0.1], [0.1, -1, 0.1], k); }
    else if (act === 'phone') arm(a, -1, [0.55, -0.55, 0.45], [-0.2, 1, 0.05], k); else if (act === 'film') { arm(a, -1, [0.1, 0.1, 1], [-0.15, 0.7, 0.6], k); arm(a, 1, [0.1, 0.1, 1], [-0.15, 0.7, 0.6], k); }
    else if (act === 'cross') { arm(a, 1, [0.35, -0.9, 0.3], [-0.9, 0.2, 0.5], k); arm(a, -1, [0.35, -0.9, 0.35], [-0.9, 0.1, 0.55], k); } else if (act === 'finger') { arm(a, -1, [0.5, 0.05, 0.7], [0.05, 1, 0.1 + w * 0.12], k); }
    else if (act === 'hip') { const call = (t * 0.7 + p.born) % 5 < 1.6; arm(a, 1, [0.8, -0.6, -0.1], [-0.85, -0.4, 0.3], k); arm(a, -1, call ? [0.3, -0.35, 0.85] : [0.3, -0.95, 0.05], call ? [0, 1, 0.35 + j * 0.4] : [0.15, -0.95, 0.2], 0.85 * k); a.root.rotation.z = 0.04; } else if (act === 'smoke') { const puff = (t + p.born) % 4 < 1.1; arm(a, -1, puff ? [0.35, -0.5, 0.7] : [0.3, -0.95, 0.1], puff ? [-0.35, 0.9, 0.2] : [0.1, -0.8, 0.5], 0.75 * k); } else if (act === 'talk') arm(a, p.born % 2 < 1 ? 1 : -1, [0.35, -0.85, 0.35], [0.2 + w * 0.3, 0.15 + w * 0.25, 0.9], k * 0.9);
    else if (act === 'argue') { arm(a, -1, [0.3, -0.35, 0.8], [0.1, 0.25 + j * 0.35, 1], k); arm(a, 1, [0.5, -0.6, 0.5], [0.4, 0.3 - j * 0.4, 0.8], k); } else if (act === 'flex') { const m = Math.floor((t * 0.45 + p.born) % 3), u = j * 0.03; if (m === 0) { arm(a, 1, [1, 0.12 + u, 0.1], [-0.45, 1, 0.1], k); arm(a, -1, [1, 0.12 + u, 0.1], [-0.45, 1, 0.1], k); } else if (m === 1) { arm(a, 1, [0.75, -0.6, 0.45], [-0.8, -0.2 + u, 0.6], k); arm(a, -1, [0.75, -0.6, 0.45], [-0.8, -0.2 + u, 0.6], k); } else { arm(a, 1, [1, 0.35, 0.1], [0.5, 1, 0.1], k); arm(a, -1, [0.8, -0.35, 0.3], [-0.9, 0.6, 0.3], k); } a.root.rotation.z = Math.sin(t * 0.9 + p.born) * 0.04; } else if (act === 'dance') { arm(a, 1, [0.6, 0.35 + j * 0.3, 0.3], [0.1, 1, 0.3], k); arm(a, -1, [0.6, 0.35 - j * 0.3, 0.3], [0.1, 1, 0.3], k); a.root.rotation.z = j * 0.09; a.root.position.y += Math.abs(j) * 0.07; } else if (act === 'work') { const u = Math.max(0, Math.sin(t * 6 + p.born)); arm(a, -1, [0.25, -0.35 + u * 0.7, 0.9], [0, 0.2 + u, 1 - u * 0.5], k); arm(a, 1, [0.25, -0.6, 0.7], [-0.3, -0.1, 1], k); } else if (act === 'beg') arm(a, -1, [0.15, -0.35, 0.9], [0, 0.05 + w * 0.06, 1], k); else if (act === 'sell') { arm(a, -1, [0.55, -0.1, 0.6], [0.2 + w * 0.35, 1, 0.3], k * 0.9); arm(a, 1, [0.3, -0.8, 0.4], [0, 0, 1], k); }
    else if (act === 'sway') a.root.rotation.z = Math.sin(t * 1.7 + p.born) * 0.13;
  }
  // heads follow you as you pass
  a.lk = a.lk || 0; const want = p.eye && !p.dead && !(p.stun > 0) ? clamp(Math.atan2(Math.sin(Math.atan2(F.x - p.x, F.z - p.z) - p.h), Math.cos(Math.atan2(F.x - p.x, F.z - p.z) - p.h)), -1.15, 1.15) : 0; a.lk += (want - a.lk) * Math.min(1, dt * 5); if (Math.abs(a.lk) > 0.03 && !a.cut.head) { const b = a.bones.Head; b.parent.getWorldQuaternion(_q); _r.setFromAxisAngle(UP, a.lk); b.quaternion.premultiply(_q).premultiply(_r).premultiply(_q.invert()); }
}
