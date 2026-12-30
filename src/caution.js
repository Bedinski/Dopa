// A gun stays in your waistband until you mean it. The first press on somebody who has done nothing to you takes it out and points
// it at them, and that is already an event: they freeze, back off, run, or pull their own. From there it is your decision: talk,
// rob, let them go, or press again. Enemies are different. Them you just shoot.
import { rnd, dist, wrapA } from './util.js';
import { stranger, nerve, bolt, hide, draw, ring } from './nerve.js';

const REACH = 13;
/** who a first press is about: under the pointer or under the finger, or else whoever stands where you look */
function facing(s, I) {
  const P = s.player; if (P.hunt) return P.hunt; const a = I.auto ? P.h : I.aimAng, cone = I.cone ? 0.16 : I.auto ? 3.2 : 0.4; let b = null, bs = 1e9;
  for (const p of s.peds) { if (!stranger(s, p) || p.gone || p.kind === 'beat' || !p.room !== !s.room || p.out || p.lame || p.car || !s.inView(p.x, p.z, -0.3)) continue; const d = dist(p.x, p.z, P.x, P.z), o = Math.abs(wrapA(Math.atan2(p.x - P.x, p.z - P.z) - a)); if (d > REACH || o > cone) continue; const v = d * (0.5 + o) * (p === P.point ? 0.3 : 1); if (v < bs && s.los(P.x, P.z, p.x, p.z)) { bs = v; b = p; } } return b;
}
/** somebody looks into the barrel for the first time */
export function aimed(G, p) {
  const s = G.sim, L = G.life, P = s.player; if (p.kind === 'beat') return L.arrest(p); if (p.kind === 'thug') return L.turn(p); if (p.shop || p.lame || p.out) return; const n = nerve(s, p), D = dist(p.x, p.z, P.x, P.z); p.stirred = true; p.fx = P.x; p.fz = P.z;
  for (const q of s.peds) if (q !== p && stranger(s, q) && !q.shop && !q.room === !p.room && ['walk', 'idle', 'chat'].includes(q.state) && q.kind !== 'thug' && dist(q.x, q.z, P.x, P.z) < 9 && s.los(q.x, q.z, P.x, P.z)) { const u = rnd(); if (u < 0.3) { q.state = 'idle'; q.t = q.kept = 4; q.doing = 'film'; q.h = Math.atan2(P.x - q.x, P.z - q.z); } else if (u < 0.85) bolt(s, q, P.x, P.z, 7); }
  if (p.state === 'held' || p.state === 'flee') return; if (n === 'run' && D > 3.5) { s.ev('nerve', { p, k: 'shoved' }); return bolt(s, p, P.x, P.z, 12); } if (n === 'hide' && D > 5) return hide(s, p, P.x, P.z); if (n === 'call' && D > 9) return ring(s, p);
  L.stop(p); p.heldT = 0; P.preyT = 3; const grit = (n === 'fight' || n === 'armed') && rnd() < 0.75 - s.rank * 0.1; s.ev('nerve', { p, k: grit ? 'grit' : 'aim' }); if (grit) { p.mouthy = true; p.doing = 'cross'; }
  // the armed ones wait until you are not quite ready
  if (n === 'armed') L.after(rnd.range(1.6, 3), () => { if (p.dead || p.gone || p.state !== 'held' || p.lame || p.deal === 2 || rnd() > 0.6 - s.rank * 0.1) return; draw(s, p, 0.7); });
}
/** called every frame after the thumbs or the mouse have had their say, and before the city moves */
export function caution(G, I) {
  const s = G.sim, P = s.player, C = (G.trig ||= { on: false, ok: false, t: 0, o: null }), live = P.w !== 'fists' && P.w !== 'launcher' && !P.car && !P.dead && !P.host && !(s.rageT > 0) && !s.locked;
  { const o = P.point; if (o && (!live || !stranger(s, o) || o.gone || o.out || (o.lame && !P.pointL) || dist(o.x, o.z, P.x, P.z) > 17 || s.t > P.pointT)) P.point = null; else if (o?.state === 'held') { P.prey = o; P.preyT = Math.max(P.preyT || 0, 0.4); P.outT = Math.max(P.outT || 0, s.t + 1); } }
  // with somebody's gun on you the button is about them, never about whoever happens to stand closer
  const E = I.auto && !P.hunt && P.peril; if (live && I.fire && E && !stranger(s, E)) { P.point = null; if (P.prey && stranger(s, P.prey)) { P.prey = null; P.preyT = 0; } C.on = C.ok = true; if (!s.aimAssist(I.aimAng, 3.2, s.reach, false)) I.fire = I.aim = false; return; }
  if (!live || !I.fire) { C.on = C.ok = false; return; } const edge = !C.on; C.on = true; if (P.hunt ? !stranger(s, P.hunt) : !P.point && s.aimAssist(I.aimAng, I.auto ? 3.2 : I.cone ?? 0.3, s.reach, false)) { C.ok = true; return; }
  const o = facing(s, I); if (edge) { C.ok = s.out && (!o || o === P.point); C.o = o; C.t = 0; } else if (o && o !== C.o) { C.ok = false; C.o = o; C.t = 0; } if (o) { if (P.point !== o) { P.point = o; P.pointL = o.lame; P.prey = o; P.preyT = 1; G.audio.click(); G.buzz(12); aimed(G, o); G.tip('point', 'Your gun is on them. Pick what happens, or press again to shoot.', 6); } P.pointT = s.t + 9; }
  C.t += G.dt || 0.016; if (C.t > (s.t - (P.firedT ?? -99) < 4 ? 0.35 : 0.55)) C.ok = true; if (C.ok) return; I.fire = I.aim = false; P.outT = s.t + 6; P.aimT = Math.max(P.aimT || 0, 0.3);
}
