// Simple controls: one thumb moves, the game does the rest. It picks the gun, shoots back, dodges and drifts.
import { dist, wrapA } from './util.js';

export const simple = (G) => G.save.set.ctl !== 'full';
/** plain-language help for people playing with the simple controls */
export const TIPS = {
  gun: 'You shoot back by yourself. Just keep moving. Hold FIRE to start trouble.', car: 'Point the stick where you want to go. Hold BOOST to go faster.', drift: 'Turn hard and the car drifts by itself. Drifts and near misses refill BOOST.', duck: 'Containers stop bullets. Keep moving.', rage: 'Tap RAMPAGE for seven seconds of mayhem.',
};
const ARMS = (P) => ['smg', 'shotgun', 'pistol'].filter((g) => P.guns[g] > 0);

/** the right gun for the distance */
function pick(G, f) {
  const P = G.sim.player; if (G.pin && (G.pin === 'fists' || P.guns[G.pin] > 0)) { P.w = G.pin; return; } G.pin = null; const have = ARMS(P); if (!have.length) { P.w = 'fists'; return; }
  const d = f ? dist(P.x, P.z, f.x, f.z) : 20; if (!f && have.includes(P.w)) return; const near = d < (P.w === 'shotgun' ? 9 : 7); P.w = near && have.includes('shotgun') ? 'shotgun' : have.find((g) => g !== 'shotgun') || have[0];
}
export function assist(G, I) {
  const s = G.sim, P = s.player, S = G.save.set, on = simple(G); s.only = false; if (P.dead || s.locked) return; const T = G.foe, f = T && !T.dead && !T.gone && T !== P.car && (T.role !== 'cop' || s.stars > 1 || (G.jobs.cur && s.busting > 0.25)) ? T : null, D = f ? dist(P.x, P.z, f.x, f.z) : 99;
  const shoot = () => { s.only = true; I.fire = I.auto = true; I.aimAng = Math.atan2(f.x - P.x, f.z - P.z); };
  if (!on) { if (S.auto && f && !I.fire && !I.hold && !P.car && !s.room && !['fists', 'launcher'].includes(P.w)) shoot(); return; }
  if (I.swap && !P.car) { const L = ['fists', 'pistol', 'smg', 'shotgun', 'launcher'].filter((g) => g === 'fists' || P.guns[g] > 0); G.pin = L[(L.indexOf(P.w) + 1) % L.length]; G.audio.click(); } I.swap = false; pick(G, f);
  if (s.rage >= 1 && P.hp < P.maxHp * 0.35 && f) s.rampage();
  if (P.car) {
    const c = P.car, a = I.mag > 0.4 ? Math.abs(wrapA(Math.atan2(I.wx, I.wz) - c.h)) : 0; if (c.vf > (c.hb ? 8 : 12) && a > (c.hb ? 0.45 : 0.85) && a < 2.5) I.hb = true;
    if (f && !['fists', 'launcher'].includes(P.w) && (G.jobs.cur || s.stars > 1 || s.t - (s.hurtT || -9) < 4)) shoot(); return;
  }
  if (s.room || I.hold || !f) return;
  if (P.w === 'fists') { if (D < 2.3) shoot(); } else if (P.w !== 'launcher') shoot();
  if (I.mag > 0.5 && f.w !== 'fists' && s.t - (s.hurtT || -9) < 0.2 && s.t - (G.dodge || -9) > 3.5) { G.dodge = s.t; I.roll = true; }
}
