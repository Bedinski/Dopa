// Simple controls: one thumb moves, the game does the rest. It picks the gun, shoots back, saves you when it gets tight and
// drifts. Tapping the city itself works in both modes: tap somebody to go for them, a car to take it, the ground to run there.
// Hold still on an enemy to throw something at them (toss.js).
import { stranger } from './nerve.js';
import { dist, view, wrapA } from './util.js';

export const simple = (G) => G.save.set.ctl !== 'full';
/** plain-language help for people playing with the simple controls */
export const TIPS = {
  gun: 'Tap somebody to shoot at them. Let go of the stick next to a car or a corner to take cover.', fists: 'Watch the arm. Step back when it swings, then hit.', car: 'Point the stick where you want to go. Hold BOOST to go faster.', drift: 'Turn hard and the car drifts by itself. Drifts and near misses refill BOOST.', duck: 'Containers stop bullets. Keep moving.', rage: 'Tap RAMPAGE for seven seconds of mayhem.',
};
const ARMS = (P) => ['smg', 'shotgun', 'pistol'].filter((g) => P.guns[g] > 0);

const soft = (G, f) => !!f && f.role === 'ped' && f.w === 'fists' && f.state === 'fight' && !(G.pin && G.pin !== 'fists') && !(G.sim.rageT > 0) && !G.sim.player.car;
/** the right gun for the distance */
function pick(G, f) {
  // somebody with bare hands gets bare hands back. Shooting them is a decision, so that takes a tap on the gun first
  const P = G.sim.player; if (soft(G, f)) { P.w = 'fists'; return; } if (G.pin && (G.pin === 'fists' || P.guns[G.pin] > 0)) { P.w = G.pin; return; } G.pin = null; const have = ARMS(P); if (!have.length) { P.w = 'fists'; return; }
  const d = f ? dist(P.x, P.z, f.x, f.z) : 20; if (!f && have.includes(P.w)) return; const near = d < (P.w === 'shotgun' ? 9 : 7); P.w = near && have.includes('shotgun') ? 'shotgun' : have.find((g) => g !== 'shotgun') || have[0];
}

/* ---------- tapping the city ---------- */
/** what is under the finger: people first, enemies before strangers, then cars, then the ground */
export function under(G, x, y, self) {
  const s = G.sim, P = s.player, cam = G.gfx.camera, v = cam.position.clone(), W = view.w, H = view.h; x /= view.s; y /= view.s; let best = null, bd = 1;
  const at = (o, up, rx, ry, k, kind) => { v.set(o.x, (o.y || 0) + up, o.z).project(cam); const dx = ((v.x + 1) / 2 * W - x) / rx, dy = ((1 - v.y) / 2 * H - y) / ry, d = Math.hypot(dx, dy) * k; if (d < bd) { bd = d; best = { kind, o }; } }, px = H / (G.cam.H || 26);
  if (!s.room || s.room.shop || s.room.brawl) { for (const p of s.peds) if (!p.dead && !p.room === !s.room && p.role !== 'crew' && p.role !== 'host' && s.inView(p.x, p.z, 1)) { const foe = s.isFoe(p); at(p, 0.95, foe ? 40 : 28, foe ? 52 : 40, foe ? 0.6 : 0.8, foe ? 'foe' : 'who'); } if (!s.room) for (const c of s.cars) if (!c.dead && c !== P.car && s.inView(c.x, c.z, 2)) at(c, 0.7, Math.max(26, c.model.hl * px * 0.8), Math.max(26, c.model.hl * px * 0.7), 1, (c.role === 'cop' && s.stars > 1) || c.target ? 'foe' : 'car'); }
  { const D = G.dog; if (D?.save && D.root.visible) at({ x: D.x, y: D.y, z: D.z }, 0.6, 30, 30, 0.9, 'dog'); } if (self && !P.dead) at(P.car || P, 0.9, 24, 38, 1.15, 'me'); if (best) return best; v.set(x / W * 2 - 1, 1 - y / H * 2, 0.5).unproject(cam).sub(cam.position); const k = (P.y - cam.position.y) / v.y; return { kind: 'ground', o: { x: cam.position.x + v.x * k, z: cam.position.z + v.z * k } };
}
function tapped(G, I) {
  const s = G.sim, P = s.player, { kind, o } = under(G, I.tap.x, I.tap.y, G.drugs.full); G.errand = null; if (kind === 'me') return void G.drugs.sheet(); if (o.high && o.role !== 'ped') { G.hunt = o; G.huntT = s.t; return; }
  if (kind === 'foe') { G.hunt = o; G.huntT = s.t; G.lockT = 0.6; G.audio.click(); return; }
  if (kind === 'dog') return G.dog.pet(); if (P.car) return; if (kind === 'ground') { G.hunt = null; if (I.mag < 0.1) G.errand = { kind, x: o.x, z: o.z, t: s.t }; return; }
  // a second tap on somebody you already picked starts the trouble. With a gun it only points, and the tap after that shoots
  if (kind === 'who' && (o.role === 'ped' || o.cool || o.tame) && (G.picked === o || G.life.mark === o) && s.t - (G.pickT || -9) < 12) { if (P.w !== 'fists' && P.w !== 'launcher' && P.point !== o && stranger(s, o)) { G.show = o; G.pickT = s.t; return; } G.hunt = o; G.huntT = s.t; G.picked = null; G.audio.click(); return; }
  if (kind === 'who') { G.picked = o; G.pickT = s.t; } if (kind === 'car' && o.mode === 'rail') o.halt = s.t + 6; G.hunt = null; G.errand = { kind, o, t: s.t }; G.audio.click();
}
/** walk there by yourself, sidestepping whatever is in the way. Touching the stick takes over again */
function walk(G, I) {
  const s = G.sim, P = s.player, E = G.errand, o = E.o, T = o || E, D = dist(P.x, P.z, T.x, T.z); if (I.mag > 0.1 || P.car || P.dead || P.fly || s.locked || o?.gone || o?.dead || s.t - E.t > 9 || (E.kind === 'who' && o.state === 'flee')) { G.errand = null; return; }
  if (E.kind === 'car' ? s.carDist(o, P.x, P.z) < 1.5 : D < (E.kind === 'who' ? 1.9 : 0.6)) { G.errand = null; if (E.kind === 'car') { if (!o.locked && !(o.fuse > 0)) s.enterCar(o); } else if (o) P.h = Math.atan2(o.x - P.x, o.z - P.z); return; }
  if ((E.ct = (E.ct ?? 0.35) - G.dt) <= 0) { const got = Math.hypot(P.x - (E.px ?? 1e9), P.z - (E.pz ?? 1e9)); E.ct = 0.35; if (got < 0.5) { E.side = E.side ? -E.side : 1; E.st = 0.5 + (E.n = (E.n || 0) + 1) * 0.2; if (E.n > 6) { G.errand = null; return; } } E.px = P.x; E.pz = P.z; } E.st = Math.max(0, (E.st || 0) - G.dt);
  const [gx, gz] = s.room ? (s.guide ? s.guide(P, T.x, T.z) : [T.x, T.z]) : s.paths.to(P, T.x, T.z), a = Math.atan2(gx - P.x, gz - P.z) + (E.st > 0 ? E.side * 1.25 : 0); I.wx = Math.sin(a); I.wz = Math.cos(a); I.mag = D < 1.4 && E.kind === 'ground' ? 0.5 : 1; I.run = D > 4;
}
/** the person you picked stays picked until they drop, get away, or you tap the ground */
function chase(G, I) {
  const s = G.sim, P = s.player, h = G.hunt; P.hunt = null; if (!h) return null; const D = dist(P.x, P.z, h.x, h.z), arm = P.w !== 'fists', reach = arm ? s.reach * 0.8 : 14, see = s.inView(h.x, h.z, 2) && s.los(P.x, P.z, h.x, h.z);
  if (h.dead || h.gone || h === P.car || P.dead || (s.room && !s.live) || s.locked) { G.hunt = null; return null; } if (see && D < reach) G.huntT = s.t; else if (s.t - G.huntT > 2.5) { G.hunt = null; return null; } P.hunt = h; const close = arm ? 9 : 1.7;
  if (!P.car && I.mag < 0.1 && (D > close || !see) && !I.hold && !P.cov && !(arm && P.peril)) { const [gx, gz] = s.room ? (s.guide ? s.guide(P, h.x, h.z) : [h.x, h.z]) : s.paths.to(P, h.x, h.z), L = dist(P.x, P.z, gx, gz) || 1; I.wx = (gx - P.x) / L; I.wz = (gz - P.z) / L; I.mag = 1; I.run = true; } return see ? h : null;
}

/** from behind cover one tap is one go: out, shoot, and down again when the magazine is empty, when it hurts, or when it takes too long */
function peek(G, H) {
  const P = G.sim.player; let K = G.peek; if (!K || K.o !== H || K.c !== P.cov) K = G.peek = { o: H, c: P.cov, t: 0, hp: P.hp }; if (P.loadT > 0) { if (K.t > 0.3) G.hunt = null; return false; } K.t += G.dt || 0.016; if (K.t < 2.6 && P.hp > K.hp - P.maxHp * 0.17) return true; G.hunt = G.peek = null; return false;
}
export function assist(G, I) {
  const s = G.sim, P = s.player, S = G.save.set, on = simple(G); s.only = false; P.hunt = null; if (P.dead || s.locked) { G.hunt = G.errand = null; return; }
  if (I.tap) tapped(G, I); if (G.show) { const o = G.show; G.show = null; P.hunt = o; I.fire = I.auto = true; I.aimAng = Math.atan2(o.x - P.x, o.z - P.z); return; } if (I.quick && !P.car && (!s.room || s.live) && P.w !== 'fists' && P.w !== 'launcher') { const t = s.aimAssist(I.aimAng, 3.2, s.reach); if (t && t !== P.point) { G.hunt = t; G.huntT = s.t; } } if (G.errand) walk(G, I); if (s.room && !s.live) { G.hunt = null; if (I.swap && on) I.swap = false; return; }
  const H = chase(G, I), T = H || G.foe, f = T && !T.dead && !T.gone && T !== P.car && (T === H || T.role !== 'cop' || s.stars > 1 || (G.jobs.cur && s.busting > 0.25)) ? T : null, D = f ? dist(P.x, P.z, f.x, f.z) : 99;
  const shoot = () => { s.only = f !== H; I.fire = I.auto = true; I.aimAng = Math.atan2(f.x - P.x, f.z - P.z); }, far = P.w === 'fists' ? 2.3 : 99;
  if (!on) { if (f && !(s.shy && !H && f.role === 'cop') && !I.fire && !I.hold && P.w !== 'launcher' && D < far && (!P.cov || !H || peek(G, H)) && (H || (S.auto && !P.car && P.w !== 'fists'))) shoot(); return; }
  if (I.swap && !P.car) { const L = ['fists', 'pistol', 'smg', 'shotgun', 'launcher'].filter((g) => g === 'fists' || P.guns[g] > 0); G.pin = L[(L.indexOf(P.w) + 1) % L.length]; G.audio.click(); } I.swap = false; pick(G, f);
  if (s.rage >= 1 && P.hp < P.maxHp * 0.35 && f) s.rampage();
  if (P.car) {
    const c = P.car, a = I.mag > 0.4 ? Math.abs(wrapA(Math.atan2(I.wx, I.wz) - c.h)) : 0; if (c.vf > (c.hb ? 8 : 12) && a > (c.hb ? 0.45 : 0.85) && a < 2.5) I.hb = true;
    if (f && !['fists', 'launcher'].includes(P.w) && (H || G.jobs.cur || s.stars > 1 || s.t - (s.hurtT || -9) < 4)) shoot(); return;
  }
  if (!H) G.peek = null; if (I.hold || !H || P.w === 'launcher') return; if (P.cov && !peek(G, H)) return; if (P.w !== 'fists' || D < 2.3) shoot();
  // you dodge with a flick; the game only steps in when it is going badly
  if (P.hp < P.maxHp * 0.6 && I.mag > 0.5 && f.w !== 'fists' && s.t - (s.hurtT || -9) < 0.2 && s.t - (G.dodge || -9) > 3) { G.dodge = s.t; I.roll = I.saved = true; }
}
