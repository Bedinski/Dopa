// Real estate: ten homes, six neighbourhoods with prices of their own, and nobody honest on either side of the table.
// Walk in, find out what is wrong with it, talk the price down, throw out whoever lives there, make it nice, sell it to somebody worse.
import * as THREE from 'three';
import * as City from './city.js';
import { STOCKS, line } from './hunch.js';
import { EXTRA, HOMES, QUIRKS, START } from './homes.js';
import { fitOut, plan, PROP, SIZE, STYLE } from './interior.js';
import { address, Hall } from './hall.js';
import { FACE } from './life.js';
import { randomLook } from './people.js';
import { BUYERS, EXCUSE, FEDS, NAMES, pitch, REALTORS, TENANTS } from './realtors.js';
import { HOODS, hoodOf } from './trade.js';
import { clamp, dist, makeRng, money, rnd } from './util.js';

const IDS = Object.keys(HOMES), TICK = 6, KEEP = 40, gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.2832 * rnd()), r50 = (v) => Math.max(50, Math.round(v / 50) * 50);
for (const k of IDS) address(HOMES[k]);
/** what each neighbourhood pays extra for */
export const TASTE = { docks: 'neon', old: 'cozy', park: 'cozy', mid: 'neon', centre: 'gold', beach: 'gold' };
const LIGHT = { bare: [0xffe2c0, 3, 0xd0c8d0, 0x6a5a50, 1.05, 1.0, 0x120e10], cozy: [0xffd2a0, 2.8, 0xd0b8b8, 0x6a5048, 0.95, 1.0, 0x140d0c], neon: [0xc0a0ff, 2.7, 0x9a80ff, 0x902a80, 1.7, 1.1, 0x08060f], gold: [0xffe4b8, 3.3, 0xe8d8c8, 0x7a4a44, 1.2, 1.04, 0x120a0a], sad: [0xd8d8b8, 2.3, 0xa0a898, 0x4a4438, 0.95, 0.98, 0x0c0c0a] };
export const NEWS = [["Shark bites a surfer off Ocean Strip. Buyers suddenly like it inland.", 'beach', -0.16], ["Billionaire buys three Ocean Strip houses to get a bigger lawn. Prices jump.", 'beach', 0.18], ["New subway stop opens Downtown, only nine years late. Rents jump.", 'centre', 0.15], ["Downtown tower leans two more degrees. Owners call it 'character'.", 'centre', -0.15], ["Sewer bursts under Old Town. Realtors call the smell 'historic'.", 'old', -0.14], ["Famous actor seen crying in an Old Town cafe. Rents up by lunch.", 'old', 0.17], ["Art gallery opens at the Docks. By Friday no fisherman can afford the Docks.", 'docks', 0.18], ["Docks landlord fined for renting out shipping containers as 'micro-lofts'.", 'docks', -0.14], ["Midtown gets a fourth juice bar. Landlords smell money.", 'mid', 0.14], ["Midtown loses power again. Mayor asks everybody to 'enjoy the candles'.", 'mid', -0.14], ["Sunset Park named best place to raise kids. Nobody asked the kids.", 'park', 0.12]];

export class Estate extends Hall {
  constructor(G) { super(G, 'home', 14); this.t = 0; this.id = null; this.fresh = 0; this.tab = 'For sale'; }
  get name() { return HOMES[this.id].n; }
  get open() { return this.G.save.story >= START; }
  get S() { const o = (this.G.save.estate ||= {}); o.px ||= {}; o.L ||= {}; o.n ||= 0; o.made ||= 0; for (const h in HOODS) o.px[h] ||= { x: gauss() * 0.12, h: [] }; return o; }
  of(id) { return (this.S.L[id] ||= this.list(id)); }
  /** where you wake up */
  get nest() { const id = this.G.save.estate?.home, h = HOMES[id]; return h && this.G.save.estate.L?.[id]?.own ? { x: h.x + h.out[0] * 1.6, z: h.z + h.out[1] * 1.6 } : null; }
  get mine() { return IDS.filter((k) => this.S.L[k]?.own); }
  home(id) { return HOMES[id]; }
  has(H, k) { return H.q.some((q) => q.k === k); }

  /* ---------- the market ---------- */
  index(h) { return Math.exp(this.S.px[h].x); }
  /** a home nobody owns yet, with everything the last people did to it */
  list(id, first = !this.S.n) {
    const wear = first && id === 'motel' ? 0.6 : +rnd.range(0.4, 0.95).toFixed(2), H = { who: first && id === 'motel' ? 'rocco' : rnd.pick(NAMES), wear, off: 1, q: [], style: 'bare', up: {}, seed: rnd.int(1, 9999), left: rnd.range(420, 900) }; if (HOMES[id].at && !first && rnd() < 0.3) H.style = rnd.pick(['cozy', 'neon', 'gold']); if (H.who === 'chad') H.coin = rnd.pick(Object.keys(STOCKS));
    const free = [0, 1, 2, 3, 4, 5].sort(() => rnd() - 0.5); let n = first && id === 'motel' ? 1 : wear > 0.75 ? 3 : wear > 0.55 ? 2 : 1 + (rnd() < 0.4); const pool = Object.keys(QUIRKS).filter((k) => QUIRKS[k].wild && !(k === 'gator' && H.who === 'gary')).sort(() => rnd() - 0.5); let wall = false, folk = false;
    if (H.who === 'mort') { const b = rnd.int(1, 3); for (let i = 0; i < b; i++) H.q.push({ k: 'body', s: free.pop(), i }); n = 1; } if (first && id === 'motel') H.q.push({ k: 'raccoons', s: free.pop() }, { k: 'hole', s: 'w' }); else for (const k of pool) { if (n <= 0) break; const Q = QUIRKS[k]; if ((k === 'body' && H.who === 'mort') || (Q.at === 'w' && wall) || (Q.folk && folk)) continue; H.q.push({ k, s: Q.at || free.pop(), i: 0 }); if (Q.at === 'w') wall = true; if (Q.folk) folk = true; n--; }
    for (let i = 0; i < Math.min(free.length, Math.round(wear * 4)); i++) H.q.push({ k: 'trash', s: free[i] }); return H;
  }
  /** what it would fetch today, as it stands */
  value(id, H = this.of(id)) {
    const h = HOMES[id]; let k = this.index(h.hood) * (1 - 0.5 * H.wear) * (1 + STYLE[H.style].up + (H.style === TASTE[h.hood] ? 0.07 : 0)); for (const u in H.up) k += EXTRA[u]?.up || 0; for (const q of H.q) k *= QUIRKS[q.k].k; return h.v * k;
  }
  /** clean, sound and empty: what it could be */
  best(id) { const h = HOMES[id]; return h.v * this.index(h.hood) * (1 + STYLE[TASTE[h.hood]].up + 0.07 + Object.values(EXTRA).reduce((a, e) => a + e.up, 0)); }
  price(id) { const H = this.of(id); return r50(this.value(id) * REALTORS[H.who].k * Math.max(0.3, H.off)); }
  off(id, k) { const H = this.of(id), was = this.price(id); H.off = Math.max(0.3, H.off * k); const d = was - this.price(id); if (d > 0) this.G.pop('Price cut', `-${money(d)}`, 'hot'); }
  deal(id) { const H = this.of(id), R = REALTORS[H.who]; H.deal = R.add; if (R.pay !== 1) this.off(id, R.pay); this.G.store(); }
  buy(id) {
    const G = this.G, H = this.of(id), p = this.price(id), S = this.S; if (H.own || !G.pay(p)) return false; H.own = 1; H.paid = p; H.spent = 0; S.n++; S.L[id] = H; const add = (k, n = 1) => { for (let i = 0; i < n; i++) { const s = QUIRKS[k].at || [0, 1, 2, 3, 4, 5].find((q) => !H.q.some((o) => o.s === q)); if (s !== undefined) H.q.push({ k, s, i }); } };
    if (H.deal === 'gator' && !this.has(H, 'gator')) add('gator'); if (H.deal === 'oils') add('oils', 3); if (H.deal === 'cult') { add('cult'); const c = H.q.find((q) => q.k === 'cult'); if (c) c.on = 1; } if (H.deal === 'hot') H.hot = 1; if (H.deal === 'coin' && G.hunch.open) { const k = H.coin, O = (G.hunch.S.own[k] ||= { n: 0, cost: 0 }); G.hunch.S.px[k].x = clamp(G.hunch.S.px[k].x + 0.42, -0.9, 0.9); O.n += p * 0.3 / G.hunch.quote(k); O.cost += p * 0.3; G.pop(`${STOCKS[k].n} shares`, money(p * 0.3), 'hot'); }
    G.respect(Math.round(4 + HOMES[id].v / 1500)); G.xp(20 + p / 200); G.audio.win(); G.bet('house'); G.store(); this.sign(); return true;
  }
  /** the seller leaves, and it is yours */
  moved(id) { const G = this.G, p = this.men.find((q) => q.sells); if (p) { p.sells = false; G.sim.removePed(p); } if (this.id === id) this.refit(); G.ui.big('Yours', HOMES[id].n, 'good', [], 2); G.tip('home1', 'Walk up to anything in here to deal with it. The board by the door is for the big repairs.', 6); }

  /* ---------- doors ---------- */
  place(add) {
    for (const id of IDS) { const h = HOMES[id]; add({ x: h.x, z: h.z, r: 3.2, r0: 1.1, h: 1.1, c: 0xff8f6b, id: `home-${id}`, home: id, act: () => this.door(id) }); }
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c8283a'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.fillRect(8, 8, 240, 112); g.fillStyle = '#c8283a'; g.font = '68px Anton, sans-serif'; g.textAlign = 'center'; g.fillText('FOR SALE', 128, 90, 226); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.BoxGeometry(1.15, 0.58, 0.05).translate(0, 1.5, 0), m = new THREE.InstancedMesh(b, new THREE.MeshStandardMaterial({ map, roughness: 0.7 }), IDS.length), q = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.8, 0.07).translate(0, 0.9, -0.05), new THREE.MeshStandardMaterial({ color: 0xf4f0e6 }), IDS.length); this.signs = [m, q]; for (const o of this.signs) { o.castShadow = true; o.frustumCulled = false; this.G.gfx.scene.add(o); this.G.outdoors.push(o); } this.sign();
  }
  sign() { if (!this.signs) return; const M = new THREE.Matrix4(); IDS.forEach((id, i) => { const h = HOMES[id], e = h.at[2] === 'E', s = this.G.save.estate?.L?.[id]?.own ? 0 : 1; M.makeRotationY(e ? Math.PI / 2 : 0).scale(new THREE.Vector3(s, s, s)); M.setPosition(h.x + (e ? 0.2 : 1.9), City.groundY(h.x, h.z), h.z + (e ? 1.9 : 0.2)); for (const o of this.signs) o.setMatrixAt(i, M); }); for (const o of this.signs) o.instanceMatrix.needsUpdate = true; }
  door(id) {
    const G = this.G, s = G.sim; if (!this.open || G.jobs.cur) return null; const h = HOMES[id], H = this.of(id), hot = s.stars && s.seen, go = () => { this.id = id; G.enter('home'); }; if (h.need && !h.need(G)) return { label: h.n, sub: h.why, no: true };
    if (!H.own) return { label: 'Look inside', sub: hot ? 'Not while the cops can see you' : `${h.n}, ${money(this.price(id))}`, no: hot, run: go }; if (H.rent) return { label: 'Knock', sub: `${H.rent.n} lives here`, run: () => { G.audio.clank(h.x, h.z, 0.3); G.ui.say(s.player, H.rent.t, 3); } };
    return { label: H.thief ? 'Somebody is inside' : 'Go home', sub: hot ? 'Not while the cops can see you' : H.thief ? h.n : this.S.home === id ? 'You live here' : h.n, no: hot, run: go };
  }
  exit() { const h = HOMES[this.id]; return { x: h.x + h.out[0], z: h.z + h.out[1] }; }

  /* ---------- the inside ---------- */
  build() {
    const id = this.id, h = HOMES[id], H = this.of(id), [w, d] = SIZE[h.size]; this.H = H; const st = H.wear > 0.6 ? 'sad' : H.style, [key, power, sky, ground, fill, exp, bg] = LIGHT[st], r = makeRng(H.seed); let P;
    return this.put(w, d, (k) => { P = this.P = fitOut(k, H); if (H.own) k.box(0.05, 1.5, 0.05, 0x6a4428, P.board[0] - 0.3, 0, P.board[1]).box(0.05, 1.5, 0.05, 0x6a4428, P.board[0] + 0.3, 0, P.board[1]).box(0.8, 0.6, 0.05, 0xf4efe4, P.board[0], 0.95, P.board[1]).box(0.8, 0.12, 0.06, 0xc8283a, P.board[0], 1.43, P.board[1]).box(0.5, 0.05, 0.06, 0x3a3e44, P.board[0], 1.25, P.board[1] + 0.005).box(0.6, 0.05, 0.06, 0x3a3e44, P.board[0], 1.12, P.board[1] + 0.005); return {}; }, { key, power, sky, ground, fill, exp, bg },
      (R) => { this.props = H.q.map((q) => { const [x, z] = this.pos(q), g = PROP[q.k === 'cult' ? 'shrine' : q.k](R, q.k === 'cult' ? x - 0.4 : x, z, r, q.i || 0); return { q, g, x: R.x + x, z: R.z + z }; }); });
  }
  pos(q) { const P = this.P || plan(...SIZE[HOMES[this.id].size]); return q.s === 'w' ? P.wall : q.s === 't' ? P.tub : P.slots[q.s] || P.slots[0]; }
  again() { this.folk(true); }
  /** whoever lives here right now */
  folk(again) {
    const H = this.H, s = this.G.sim; if (again) for (const p of this.men.slice()) if (p.of && !p.dead) { s.removePed(p); this.men.splice(this.men.indexOf(p), 1); } for (const q of H.q) { const Q = QUIRKS[q.k]; if (!Q.folk || this.R.brawl) continue; const [x, z] = this.pos(q); Q.folk.forEach(([a, b, h, o, dance], i) => { const px = clamp(x + a, -this.R.w / 2 + 0.5, this.R.w / 2 - 0.5), pz = clamp(z + b, -this.R.d / 2 + 0.6, this.R.d / 2 - 0.6); this.npc(px, pz, h, o, Q.look(i), { of: q, ...(dance ? { dance } : { still: true }) }); }); }
  }
  /** you walked in. Everybody takes their place */
  arrive() {
    const G = this.G, H = this.H, id = this.id, P = this.P; this.men = []; this.inT = 0; this.folk();
    if (!H.own) { const R = REALTORS[H.who], p = this.npc(1.5, P.D - 1.35, -0.5, R.outfit, { ...randomLook(), ...R.look, ...Object.values(FACE).flat().find(([q]) => q === R.star)?.[1] }, { sells: true, who: 'realtor', scale: H.who === 'twins' ? 1.12 : undefined }); this.hiT = 0.7; if (p) p.r = 0.4; G.tip('home0', 'Look around first. Everything wrong with the place makes it cheaper. Then talk to the seller.', 6); } else if (H.thief) this.fight(rnd.int(2, 3), 'thief'); else if (H.hot > 1) this.fight(3, 'owner'); else if (H.hot) H.hot = 2;
    if (H.own) H.seen = 1; this.S.L[id] = H;
  }
  fight(n, why, at) {
    super.brawl(n, why, { at, w: why === 'thief' && this.G.save.lvl > 2 ? 'pistol' : null, look: why === 'clowns' ? QUIRKS.clowns.look : why === 'owner' ? () => ({ ...randomLook(), top: 0xf4c86a, top2: 0xffffff }) : null, outfit: () => (why === 'clowns' ? 'loud' : why === 'owner' ? rnd.pick(['tee', 'loud', 'elder']) : 'beanie'),
      say: { thief: ['Shit! He lives here!', 'You said he was OUT!', 'Put the TV down! No, YOU put it down!'], owner: ['Who the hell is in my house?', 'We were on a CRUISE!', 'Is that my robe? Harold, he has my robe!'], squat: ['We live here, asshole!', 'I know my rights! Some of them!'], clowns: ['We paid for June!', 'You wanted a show?', 'This is for every birthday party!'], cook: ["That's two weeks of work, asshole!"] }[why] || ['Get out!'] });
  }
  /** nobody left standing */
  calm() {
    const G = this.G, H = this.H, R = this.R, why = R.brawl; const say = { thief: 'Nobody robs you at home', owner: 'Nobody left to say it isn\'t yours', squat: 'The place is empty', clowns: 'No more clowns' }[why]; if (why === 'thief') { H.thief = 0; G.loot(G.find(1)); G.respect(6); } if (why === 'owner') { H.hot = 0; G.respect(6); } this.peace('Quiet', say || 'Nobody left'); G.store();
  }
  leave() { if (this.R?.brawl === 'thief' && this.H.thief) this.H.thief = Math.min(this.H.thief, 30); super.leave(); this.props = this.party = null; }

  /* ---------- the yellow button indoors ---------- */
  act() {
    const G = this.G, s = G.sim, P = s.player, H = this.H, id = this.id, R = this.R; if (R.brawl) return null; const seller = this.men.find((p) => p.sells);
    const at = ([x, z]) => dist(P.x, P.z, R.x + x, R.z + z), L = []; for (const o of this.props) { const d = dist(P.x, P.z, o.x, o.z); if (d < 1.75 && !(o.q.told && !H.own)) L.push([d, () => this.touch(o)]); }
    if (seller) { const d = dist(P.x, P.z, seller.x, seller.z); if (d < 2.3) L.push([d - 0.6, () => ({ label: `Talk to ${REALTORS[H.who].n}`, sub: money(this.price(id)), run: () => { P.h = Math.atan2(seller.x - P.x, seller.z - P.z); pitch(this, id, seller).catch((e) => { console.error(e); G.ui.cine(false); G.scene.close(); G.mode('play'); }); } })]); }
    if (H.own) { let d = at(this.P.board); if (d < 1.3) L.push([d - 0.4, () => ({ label: 'Fix it up', sub: `Worth ${money(r50(this.value(id)))}`, run: () => this.fix() })]); d = at(this.P.bed) - 1.1; if (d < 1 && !G.jobs.cur) L.push([d, () => (s.dirty >= 1 ? { label: `Bank ${money(s.dirty)}`, sub: 'Hide it under the mattress. It stays yours', run: () => G.bankIt() } : { label: 'Sleep', sub: 'Heal up and skip six hours', run: () => G.sleep() })]); for (const k in H.up) { const E = EXTRA[k]; d = E.use ? at(E.at(this.P)) : 9; if (d < 1.5) L.push([d, () => E.use(this, id, H)]); } }
    L.sort((a, b) => a[0] - b[0]); for (const [, f] of L) { const o = f(); if (o) return o; } return null;
  }
  touch(b) { const G = this.G, id = this.id, H = this.H, Q = QUIRKS[b.q.k]; if (!H.own) return { label: Q.point, sub: 'Complain about it', run: () => this.complain(b) }; const go = Q.one?.(this, id, H, b.q); return go ? { ...go, run: () => { go.run(); G.store(); } } : { label: Q.n, sub: Q.sub?.(b.q) || 'What do you want to do?', run: () => this.choose(b.q) }; }
  /** pointing at things is half of haggling */
  complain(o) { const G = this.G, H = this.H, p = this.men.find((q) => q.sells), Q = QUIRKS[o.q.k]; o.q.told = 1; if (o.q.k === 'body' && H.deal === 'count') { G.ui.say(p, rnd.pick(['There he is! Ten percent off.', "Oh, that's a good one. Ten more.", "You've got the nose for it. Another ten."]), 2.6); this.off(this.id, 0.9); } else { if (p) G.ui.say(p, rnd.pick(EXCUSE[o.q.k]), 3); this.off(this.id, 1 - (Q.cut || 0.03)); } G.audio.click(); G.store(); }
  choose(q) { const G = this.G, Q = QUIRKS[q.k]; G.mode('pause'); G.audio.ui(); G.ui.sheet(Q.n, (b) => { G.ui.text(b, typeof Q.t === 'function' ? Q.t(q) : Q.t); for (const o of Q.acts(this, this.id, this.H, q)) if (o) G.ui.row(b, o.t, o.s, o.v, o.no ? null : () => { G.ui.close(); o.go(); G.store(); }, o.no ? 'no' : o.cls || ''); }, () => G.mode('play'), { cls: 'choose' }); }
  /** it is gone */
  drop(q) { const H = this.H, i = H.q.indexOf(q); if (i >= 0) H.q.splice(i, 1); if (q.k === 'trash' || q.k === 'oils') { const o = this.props?.find((p) => p.q === q); if (o) { o.g.visible = false; this.props.splice(this.props.indexOf(o), 1); this.G.fx.puffs(o.x, 0.3, o.z, 10, { r: 0.6, gr: 0.55, b: 0.45, s1: 1.8 }); } } else this.refit(); }

  /* ---------- fixing it up ---------- */
  spend(n) { if (!this.G.pay(n)) return false; this.H.spent += n; return true; }
  fix() { const G = this.G; G.mode('pause'); G.audio.ui(); G.ui.sheet('Fix it up', (b) => this.board(b), () => G.mode('play'), { cls: 'choose' }); }
  board(b) {
    const G = this.G, ui = G.ui, H = this.H, id = this.id, h = HOMES[id], v = h.v, now = this.value(id), junk = H.q.filter((q) => q.k === 'trash' || q.k === 'oils'), c = (n) => Math.max(20, Math.round(n / 10) * 10), done = () => { G.audio.win(); this.refit(); G.store(); }, gain = (f) => { const was = JSON.stringify(H); f(H); const g = this.value(id, H) - now; Object.assign(H, JSON.parse(was)); return g; }, up = (f) => `+${money(r50(gain(f)))} on the price`;
    const top = document.createElement('div'); top.className = 'worth'; top.innerHTML = `<b>${money(r50(now))}</b><span>today. You're in for ${money(H.paid + H.spent)}</span>`; b.append(top); const row = (t, s, cost, f) => ui.row(b, t, s, money(cost), G.funds < cost ? null : () => { if (this.spend(cost)) { f(); done(); } }, G.funds < cost ? 'no' : '');
    if (junk.length) row('Send in a cleaning crew', `They take all of it. ${up((q) => { q.q = q.q.filter((o) => !junk.some((j) => j.s === o.s && j.k === o.k)); })}`, c(junk.length * (15 + v * 0.008)), () => { H.q = H.q.filter((q) => !junk.includes(q)); }); if (H.wear > 0.02) { const all = c(H.wear * v * 0.34), half = G.funds < all && H.wear > 0.2; row(half ? 'Fix half of it' : 'Fix the walls and floors', up((q) => { q.wear = half ? q.wear / 2 : 0; }), half ? c(all / 2) : all, () => { H.wear = half ? +(H.wear / 2).toFixed(3) : 0; }); }
    ui.text(b, `Style. People in ${HOODS[h.hood][0]} go for ${STYLE[TASTE[h.hood]].n}.`); for (const k of ['cozy', 'neon', 'gold']) { const S = STYLE[k]; if (H.style === k) ui.row(b, S.n, S.sub, 'Yours', null, 'done'); else row(S.n, `${S.sub}. ${up((q) => { q.style = k; })}`, c(v * S.cost), () => { H.style = k; }); }
    ui.text(b, 'Extras'); for (const k in EXTRA) { const E = EXTRA[k], in_ = E.slot !== undefined && H.q.find((q) => q.s === E.slot); if (H.up[k]) ui.row(b, E.n, E.s, 'Yours', null, 'done'); else if (in_) ui.row(b, E.n, `${QUIRKS[in_.k].n} in the way`, money(c(v * E.cost)), null, 'no'); else row(E.n, `${E.s} ${up((q) => { q.up = { ...q.up, [k]: 1 }; })}`, c(v * E.cost), () => { H.up[k] = 1; }); }
    if (this.S.home !== id) ui.row(b, 'Live here', 'You wake up here from now on', 'Move in', () => { this.S.home = id; G.store(); }); else ui.row(b, 'You live here', 'You wake up here', '', null, 'done'); ui.text(b, 'Ready to sell or rent it out? Your phone has an app for that: Homes.');
  }

  /* ---------- selling and renting ---------- */
  quick(id) { return r50(this.value(id) * 0.86); }
  /** somebody wants it. Most of them want it for the wrong reasons */
  offer(id) {
    const H = this.of(id), bad = H.q.some((q) => ['grow', 'cook', 'body'].includes(q.k)), fed = bad && rnd() < 0.24, L = fed ? FEDS : BUYERS.filter((q) => (q.w ? this.has(H, q.w) : true)), fan = L.filter((q) => q.w), had = H.sale?.L.map((o) => o.n) || [], from = !fed && fan.length && rnd() < 0.4 ? fan : L, B = rnd.pick(from.filter((q) => !had.includes(q.n))) || rnd.pick(L); let v = this.value(id) * B.k * rnd.range(0.94, 1.08); if (B.w && B.w !== 'ghost') v /= Math.min(1, QUIRKS[B.w].k + 0.12); return { n: B.n, t: B.t, v: r50(v), left: rnd.range(110, 200), fed: fed ? 1 : 0, ask: 0 };
  }
  accept(id, o) {
    const G = this.G, H = this.of(id), S = this.S; if (o.fed) { H.sale = null; H.q = H.q.filter((q) => !['grow', 'cook', 'body'].includes(q.k)); G.ui.close(); G.pop('Undercover!', null, 'bad'); G.sim.setHeat(Math.max(G.sim.heat, 34)); G.ui.call(null, o.n, "I'm a cop, and you just tried to sell me evidence. We took it. The rest of us are on the way."); G.audio.star(3); G.store(); return 'fed'; }
    const got = o.v - (H.paid + H.spent); G.save.bank += o.v; S.made += got; S.n++; S.sold = (S.sold || 0) + 1; if (S.home === id) S.home = null; S.L[id] = this.list(id, false); S.L[id].off = 1.1; const px = S.px[HOMES[id].hood]; px.x -= 0.07; G.audio.cash(true); G.xp(40 + Math.max(0, got) / 100); if (got > 0) G.respect(Math.min(20, Math.round(3 + got / 1200))); G.bet('flip'); G.daily('flip'); this.sign(); G.pop(got >= 0 ? `Sold. You made ${money(got)}` : `Sold. You lost ${money(-got)}`, null, got >= 0 ? 'hot' : 'bad'); G.store(); return got;
  }
  /** push your luck */
  more(id, o) { const G = this.G, H = this.of(id); o.ask++; if (rnd() < 0.66 - o.ask * 0.13 + G.sim.rank * 0.03) { o.v = r50(o.v * rnd.range(1.05, 1.13)); o.t = rnd.pick(['Ugh. Fine.', "You're killing me. Fine.", 'My wife is going to scream. Okay.', "That's my last offer. Probably."]); G.audio.cash(); return true; } H.sale.L.splice(H.sale.L.indexOf(o), 1); G.audio.lose?.(); G.ui.tip?.('They walked away.', 2); return false; }
  /** how much a month of living there costs somebody, paid by the minute */
  rent(id, T) { return Math.max(5, Math.round(this.value(id) * 0.028 * T.pay)); }
  let(id, T) { const H = this.of(id); H.sale = null; H.rent = { n: T.n, t: T.ev[0], pay: this.rent(id, T), i: TENANTS.indexOf(T), next: rnd.range(200, 380) }; this.fresh = 0; this.G.store(); }
  /** three people who would like to live there */
  cast(id) { const H = this.of(id); H.want ||= [...TENANTS.keys()].sort(() => rnd() - 0.5).slice(0, 3); return H.want.map((i) => TENANTS[i]).filter(Boolean); }
  /** every minute: rent, tithes and whatever the squatters have in their pockets */
  collect() { let n = 0; for (const id of this.mine) { const H = this.of(id); if (H.rent) n += H.rent.pay; for (const q of H.q) if (q.on && QUIRKS[q.k].pay) n += Math.round(HOMES[id].v * QUIRKS[q.k].pay); } return n; }
  get income() { return this.open ? this.collect() : 0; }

  /* ---------- time goes by ---------- */
  saw(k, n = 1) { if (!this.open) return; const F = this.G.sim.room ? this.G.outside : this.G.sim.focus(), d = { kill: -0.004, boom: -0.007, wreck: -0.003 }[k]; if (d && F) { const p = this.S.px[hoodOf(F.x, F.z)]; if (p.x > -0.55) p.x += d * n; } }
  near(id) { const F = this.G.sim.focus(), h = HOMES[id]; return this.id === id && this.G.sim.room ? true : dist(F.x, F.z, h.x, h.z) < 9; }
  ring(id, text) { this.fresh++; this.G.badge(); this.G.ring(HOMES[id].n, text); }
  update(dt) {
    if (!this.open) return; const G = this.G; if (G.sim.room && G.sim.room === this.R) this.inside(dt); this.t += dt; if (this.t < TICK) return; const e = this.t; this.t = 0; const S = this.S; this.beat = (this.beat || 0) + 1;
    for (const h in S.px) { const P = S.px[h], own = G.turf.open ? G.turf.held(h) : 0; P.v = (P.v || 0) * 0.92 + gauss() * 0.0018; P.x = clamp(P.x + P.v + gauss() * 0.004 - (P.x - own * 0.03) * e / 700, -0.75, 0.8); if (this.beat % 3 === 0) { P.h.push(+this.index(h).toFixed(3)); if (P.h.length > KEEP) P.h.shift(); } } if (this.beat % 30 === 0 && rnd() < 0.7) { const [t, h, d] = rnd.pick(NEWS); S.px[h].x += d; G.hunch.open && G.hunch.post(t); }
    for (const id of IDS) { const H = S.L[id]; if (!H) { this.of(id); continue; } if (!H.own) { if ((H.left -= e) < 0 && !this.near(id)) { const w = H.who; do H.who = rnd.pick(NAMES); while (H.who === w); Object.assign(H, { off: 1, met: 0, hag: 0, gun: 0, deal: null, left: rnd.range(420, 900), coin: rnd.pick(Object.keys(STOCKS)) }); for (const q of H.q) q.told = 0; } continue; } this.live(id, H, e); }
  }
  /** a home you own, six seconds at a time */
  live(id, H, e) {
    const G = this.G, here = this.near(id); for (const q of H.q) if (q.on) QUIRKS[q.k].tick?.(this, id, H, q, e); if (H.up.farm) H.farm = Math.min(10, (H.farm || 0) + e / 60);
    if (H.sale) { for (const o of H.sale.L.slice()) if ((o.left -= e) < 0) H.sale.L.splice(H.sale.L.indexOf(o), 1); if ((H.sale.next -= e) < 0 && H.sale.L.length < 3) { const o = this.offer(id); H.sale.L.push(o); H.sale.next = rnd.range(35, 80); this.ring(id, `${o.n} offers ${money(o.v)}. "${o.t}"`); } }
    if (H.rent) { const R = H.rent, T = TENANTS[R.i]; if (R.bad) { if ((R.bad.left -= e) < 0) this.shrug(id); } else if ((R.next -= e) < 0) { R.next = rnd.range(240, 460); if (T.risk && rnd() < 0.3) { H.rent = null; this.ring(id, `${T.n}: gone out the window in a hurry. The cash under the floor stayed, ${money(R.pay * 8)}. It's yours now.`); G.save.bank += R.pay * 8; return; } R.bad = { t: rnd.pick(T.ev), v: Math.max(30, Math.round(HOMES[id].v * 0.012 / 10) * 10), left: 200 }; this.ring(id, R.bad.t); } H.wear = clamp(H.wear + T.rough * e / 60, 0, 0.9); }
    else if (H.thief) { if (!here && (H.thief -= e) <= 0) { H.thief = 0; const k = rnd.pick(Object.keys(H.up)); if (k) delete H.up[k]; H.wear = clamp(H.wear + 0.08, 0, 0.95); this.ring(id, k ? `Too late, they're gone. So is this: ${EXTRA[k].n.toLowerCase()}. They wrecked the place on the way out.` : 'They found nothing worth taking and broke things about it.'); } } else if (!here && !H.sale && !this.guard(H) && G.save.story > 2 && !G.jobs.cur && !this.mine.some((k) => this.of(k).thief) && rnd() < e / 2400) { H.thief = 170; this.ring(id, "It's your neighbor. Somebody just climbed in your window. Get over here before they clean you out."); }
  }
  guard(H) { return this.G.sim.tier > 4 || !!H.up.tank || H.q.some((q) => ['gator', 'ghost', 'clowns', 'cult', 'squat'].includes(q.k)); }
  /** the tenant had a problem. Pay, or let it be their problem */
  mend(id) { const G = this.G, H = this.of(id), B = H.rent?.bad; if (!B || !G.pay(B.v)) return; H.rent.bad = null; G.pop('Fixed', null, 'hot'); G.store(); }
  shrug(id) { const H = this.of(id), R = H.rent; if (!R?.bad) return; R.bad = null; H.wear = clamp(H.wear + 0.07, 0, 0.9); if (rnd() < 0.35) { H.rent = null; this.ring(id, `${R.n} moved out. They took the doors.`); } this.G.store(); }
  inside(dt) {
    const G = this.G, s = G.sim, R = this.R, H = this.H; this.inT += dt; for (const o of this.props) o.g.tick?.(s.t, dt); if (this.hiT > 0 && (this.hiT -= dt) <= 0) { const p = this.men.find((q) => q.sells); if (p) G.ui.say(p, H.met ? rnd.pick(REALTORS[H.who].back) : rnd.pick(["Come in! Don't touch the walls. They're still wet.", 'Mind the step. There used to be one.', "Take your time! Not too much, I've got another one at five."]), 3); }
    if (R.brawl) { if (this.won) this.calm(); return; } if (this.party) this.dance(dt); if ((this.chat = (this.chat ?? 3) - dt) < 0) { this.chat = rnd.range(6, 11); const p = rnd.pick(this.men.filter((q) => q.of && !q.dead)); if (p && !G.ui.talking()) G.ui.say(p, rnd.pick(QUIRKS[p.of.k].say), 2.8); }
  }
  /** everybody you know, for forty seconds */
  revel(id, H) {
    const G = this.G, cost = r50(150 + HOMES[id].v * 0.006); if (!G.pay(cost)) return; H.ball = G.save.stats.time + 600; const n = 5 + Object.keys(H.up).length; this.party = { t: 40, n }; const P = this.P; for (let i = 0; i < Math.min(8, n); i++) { const a = i / 8 * 6.28; this.npc(clamp(P.sofa[0] + 1.6 + Math.sin(a) * (1.4 + i % 2), -P.W + 1, P.W - 1), clamp(P.sofa[1] - 1 + Math.cos(a) * 1.5, -P.D + 1.2, P.D - 1.2), a, rnd.pick(['party', 'loud', 'jacket', 'tee', 'muscle', 'dress', 'punk']), randomLook(), { guest: true, dance: 0.8 + rnd() * 0.5 }); } G.audio.win(); G.respect(6 + Object.keys(H.up).length * 2); G.xp(60); G.bet('party'); H.wear = clamp(H.wear + 0.03, 0, 0.9);
    const L = G.drugs.list?.slice().sort((a, b) => G.trade.bag[b] - G.trade.bag[a]) || []; let sold = 0, v = 0; for (const k of L) while (sold < n && G.trade.bag[k] > 0) { v += G.trade.price(k, HOMES[id].hood) * 1.35; G.trade.bag[k]--; if (!G.trade.bag[k]) delete G.trade.bag[k]; sold++; } if (v) { G.earn(v); G.pop(`Guests bought ${sold}`, v, 'hot'); } else G.pop("They'll talk about this one", null, 'hot');
  }
  dance(dt) { const G = this.G, D = this.party; if ((D.say = (D.say ?? 1) - dt) < 0) { D.say = 3; const p = rnd.pick(this.men.filter((q) => q.guest)); if (p) G.ui.say(p, rnd.pick(['Whose house IS this?', "I threw up in something gold!", "There's a line for the bathroom and nobody's peeing!", 'This is the best night of my probation!', "I'm calling everybody!", 'I came for one drink. On Thursday.']), 2.4); } if ((D.t -= dt) > 0) return; this.party = null; for (const p of this.men.slice()) if (p.guest) { G.sim.removePed(p); this.men.splice(this.men.indexOf(p), 1); } }

  /* ---------- the app ---------- */
  get news() { return this.mine.reduce((n, id) => { const H = this.of(id); return n + (H.thief ? 1 : 0) + (H.sale?.L.length || 0) + (H.rent?.bad ? 1 : 0); }, 0); }
  route(id) { const G = this.G, h = HOMES[id]; G.way = { x: h.x, z: h.z, n: h.n }; G.plan(); G.ui.close(); G.pop('Route set', null, 'hot'); }
  trend(h) { const P = this.S.px[h], was = P.h[0] || this.index(h), k = this.index(h) / was - 1; return [k, `${k >= 0 ? '▲' : '▼'} ${Math.abs(k * 100).toFixed(0)}%`]; }
  app(b) {
    const G = this.G, ui = G.ui, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, T = el('div', 'tabs'), mine = this.mine; this.fresh = 0; for (const n of ['For sale', 'Yours', 'Prices']) { const q = el('button', this.tab === n ? 'on' : '', n === 'Yours' && mine.length ? `Yours (${mine.length})` : n); q.onclick = () => { this.tab = n; this.at = null; G.audio.ui(); ui.refresh(); document.querySelector('#sheet .scroll').scrollTop = 0; }; T.append(q); } b.append(T);
    if (this.tab === 'Prices') { ui.text(b, 'Shootings and explosions push prices down. Corners you hold push them up. Buy after the first, sell after the second.'); for (const h in HOODS) { const [k, t] = this.trend(h), P = this.S.px[h], r = ui.row(b, HOODS[h][0], `Likes ${STYLE[TASTE[h]].n}`, '', null, 'stk'), e = r.lastChild; e.append(line([...P.h, this.index(h)], { label: `${HOODS[h][0]} ${t}` })); const n = el('span', 'px'); n.append(el('b', '', `${Math.round(this.index(h) * 100)}`), el('i', k >= 0 ? 'up' : 'dn', t)); e.append(n); } return; }
    if (this.tab === 'Yours') { if (!mine.length) ui.text(b, 'You own nothing yet. Start with something small and horrible.'); if (this.S.sold) ui.text(b, `${this.S.sold} sold. ${this.S.made >= 0 ? `You are up ${money(this.S.made)}` : `You are down ${money(-this.S.made)}`} in total.`); for (const id of mine) this.card(b, id, el); return; }
    ui.text(b, 'Tap one to go and look. The worse it is, the cheaper it gets.'); for (const id of IDS.filter((k) => !this.of(k).own).sort((a, c) => HOMES[a].v - HOMES[c].v)) { const h = HOMES[id], H = this.of(id), lock = h.need && !h.need(G), p = this.price(id); ui.row(b, h.n, lock ? h.why : `${HOODS[h.hood][0]} ${this.trend(h.hood)[1]}. ${REALTORS[H.who].n}. "${h.t}"`, money(p), lock ? null : () => this.route(id), lock ? 'no' : G.funds < p ? 'dear' : ''); }
  }
  card(b, id, el) {
    const G = this.G, ui = G.ui, h = HOMES[id], H = this.of(id), v = r50(this.value(id)), put = H.paid + H.spent, d = el('div', 'bet home'), top = el('div', 'top'), q = el('p'), up = v - put; q.append(el('b', '', h.n), el('small', '', H.thief ? 'Somebody is inside right now!' : H.rent ? `${H.rent.n} pays ${money(H.rent.pay)} a minute` : H.sale ? (H.sale.L.length ? 'You have offers' : 'On the market. Wait for a call') : `${this.S.home === id ? 'You live here' : 'Empty'}${H.q.length ? `. ${QUIRKS[H.q[0].k].n} inside` : ''}`)); const r = el('div', 'odds'); r.append(el('b', '', money(v)), el('i', up >= 0 ? 'up' : 'dn', `${up >= 0 ? '▲' : '▼'} ${money(Math.abs(up))}`)); top.append(q, r); d.append(top);
    const yn = () => { const A = el('div', 'yn'); d.append(A); return (t, sub, cls, fn) => { const x = el('button', cls, t); x.append(el('small', '', sub)); x.onclick = () => { G.audio.click(); fn(); ui.refresh(); }; A.append(x); }; };
    if (H.sale) for (const o of H.sale.L) { d.append(el('p', 'say', `${o.n}: “${o.t}”`)); const a = yn(); a(`Sell for ${money(o.v)}`, o.v >= put ? `You make ${money(o.v - put)}` : `You lose ${money(put - o.v)}`, 'yes', () => this.accept(id, o)); a('Ask for more', 'They might walk away', '', () => this.more(id, o)); }
    if (H.rent?.bad) { d.append(el('p', 'say', `“${H.rent.bad.t}”`)); const a = yn(); a(`Fix it ${money(H.rent.bad.v)}`, 'They stay happy', G.funds < H.rent.bad.v ? 'dim' : 'yes', () => this.mend(id)); a('Not my problem', 'It gets worse', '', () => this.shrug(id)); }
    if (this.at === id) { ui.text(d, 'Who gets the keys?'); for (const t of this.cast(id)) ui.row(d, t.n, t.t, `${money(this.rent(id, t))}/min`, () => { this.let(id, t); this.at = null; }); }
    const a = yn(); a('Go', 'Set a route', '', () => this.route(id)); if (H.rent) a('Throw out', 'Gives you the place back', '', () => { H.rent = null; H.want = null; G.store(); }); else if (H.sale) a('Take it off', 'Stop selling', '', () => { H.sale = null; G.store(); }); else if (!H.thief) { a('Sell', 'Wait for offers', 'out', () => { H.sale = { L: [], next: rnd.range(8, 20) }; this.at = null; G.store(); }); if (this.S.home !== id) a('Rent out', this.at === id ? 'Pick somebody' : 'Money every minute', '', () => { this.at = this.at === id ? null : id; }); } if (H.sale) a(`Sell now ${money(this.quick(id))}`, 'Below value, right away', '', () => this.accept(id, { v: this.quick(id) })); b.append(d);
  }
  reset() { this.id = null; this.t = 0; this.fresh = 0; this.at = null; this.tab = 'For sale'; this.party = null; if (this.R) this.leave(); this.sign(); }
}
