// What you can do to somebody who has their hands up: scare them, cripple them, take them along, or end it there. The choices
// sit in an arc around the big button, and the same arc works on the street, in a shop and with a hostage in your arm.
import { rnd, dist } from './util.js';
import { speak } from './moment.js';
import { MUG, NERVE } from './talk.js';
import { bolt } from './nerve.js';

export const ARC = {
  car: ['Steal', 'car', 'drive'], rob: ['Rob', 'rob', 'rob'], threat: ['Threaten', 'threat', 'th'], grab: ['Grab', 'grab', 'th'], warn: ['Warn', 'warn', 'th'], slap: ['Slap', 'fists', 'th'], leg: ['Kneecap', 'leg', 'th'], snap: ['Break leg', 'leg', 'th'],
  check: ['Check', 'eye', 'th'], bust: ['Cop!', 'badge', 'ex'],
  spare: ['Spare', 'mercy', 'th'], go: ['Let go', 'mercy', 'th'],
  exec: ['Execute', 'skull', 'ex'], finish: ['Finish', 'skull', 'ex'], hurt: ['Hurt', 'fists', 'th'], free: ['Let go', 'exit', 'th'], trunk: ['Trunk', 'car', 'drive'], ko: ['Knock out', 'fists', 'th'], blow: ['Blow it', 'boom', 'ex'],
};

export class Mug {
  constructor(G) { this.G = G; this.fear = 0; }
  get armed() { return this.G.sim.player.w !== 'fists' && this.G.sim.player.w !== 'launcher'; }
  /** who is afraid of you right now, because of what they saw you do */
  get dread() { return this.G.life.t < this.fear ? 0.3 : 1; }
  /** the arc for the person in front of you, nearest the thumb first */
  list(p, car) {
    if (!p || (this.G.sim.player.peril && p !== this.G.sim.player.peril)) return []; const G = this.G, held = p.deal || p.mouthy, gun = this.armed, H = G.hostage; if (p.lame) return [car && 'car', p.role === 'ped' && !p.robbed && 'rob', p.bleed > 0 && 'spare', gun ? 'exec' : 'finish'].filter(Boolean); if (p.quit && !p.out) return [!p.robbed && 'rob', 'go', H.can(p) && 'grab', gun ? 'exec' : 'finish'].filter(Boolean); if (p.out) return [car && 'car', !p.robbed && 'rob', gun ? 'exec' : 'finish'].filter(Boolean);
    const s = G.sim, far = dist(p.x, p.z, s.player.x, s.player.z) > 3; if (!held) return far ? [p.robbed ? 'threat' : 'rob', !p.robbed && 'threat', gun && 'leg'].filter(Boolean) :
      [car && 'car', p.robbed || p.kind === 'beat' ? 'threat' : 'rob', !car && !p.robbed && p.kind !== 'beat' && !p.shop && 'threat', H.can(p) && 'grab'].filter(Boolean);
    return [!p.warned && (gun ? 'warn' : 'slap'), !p.kneed && (gun ? 'leg' : 'snap'), !far && H.can(p) && 'grab', gun ? 'exec' : 'finish'].filter(Boolean);
  }
  act(k) {
    const G = this.G, L = G.life, p = L.mark; if (k === 'rob' && (p?.out || p?.lame)) { if (!p.robbed) { G.audio.swish(); L.pay(p, 1.2, true); p.doing = null; } return; } if (k === 'rob') return L.rob(); if (k === 'threat') return L.threaten(); if (!p || p.dead || p.gone) return; if (k === 'grab') return G.hostage.grab(p); if (k === 'spare' || k === 'go') return this.mercy(p, k);
    if (k === 'warn' || k === 'slap') this.warn(p, k === 'warn'); else if (k === 'leg' || k === 'snap') this.leg(p, k === 'leg'); else if (k === 'exec' || k === 'finish') this.exec(p, k === 'exec');
  }
  /** square up and pull the trigger once. Returns the heading */
  fire(p, up) {
    const s = this.G.sim, P = s.player, a = Math.atan2(p.x - P.x, p.z - P.z); P.h = a; P.prey = p; P.preyT = 2; P.aimT = 0.6; P.shot = 0.25; if (P.guns[P.w] !== undefined && P.guns[P.w] > 0) P.guns[P.w]--; const x = P.x + Math.sin(a) * 0.75, z = P.z + Math.cos(a) * 0.75;
    s.audio?.shot(P.w === 'shotgun' ? 'shotgun' : P.w === 'smg' ? 'smg' : 'pistol', x, z); s.fx.muzzle(x, P.y + (up ? 2.2 : 1.45), z, false, a, P.w); s.fx.shake = Math.max(s.fx.shake, 0.22); this.G.buzz(25); return a;
  }
  hit(p) { const s = this.G.sim, P = s.player, a = Math.atan2(p.x - P.x, p.z - P.z); P.h = a; P.swing = 0.34; P.actor.play(rnd() < 0.5 ? 'punchL' : 'punchR', { force: true, speed: 2.1, fade: 0.05 }); s.audio?.punch(p.x, p.z); this.G.buzz(20); return a; }
  /** everybody else on the street hears it */
  noise(p, R) { const G = this.G, s = G.sim; for (const q of s.peds) if (q !== p && q.role === 'ped' && !q.dead && !q.shop && q.state !== 'held' && dist(q.x, q.z, p.x, p.z) < R) { q.state = 'flee'; q.t = rnd.range(5, 9); q.fx = p.x; q.fz = p.z; q.doing = null; q.pin = false; } }

  /** a shot past the ear: they rarely argue with that, and a few suddenly remember the other wallet */
  warn(p, gun) {
    const G = this.G, L = G.life, s = G.sim, paid = p.deal === 2; p.warned = true; if (gun) { this.fire(p, true); this.noise(p, 15); s.crime(3); G.daily('warn'); } else { const a = this.hit(p); G.gore.hit(p.x, p.y + 1.6, p.z, Math.sin(a), Math.cos(a), 0.5); s.crime(1); } if (!p.shop) L.me(gun ? 'warn' : 'push'); G.heist?.scared(p, 0.5); p.mouthy = false; L.stop(p); p.actor.play('hit', { force: true, fade: 0.05, speed: 1.6 }); if (p.shop && G.heist.squeeze(p)) return;
    if (!paid) { p.deal = 1; p.turnK = 0.5; L.after(0.8, () => L.answer(p, L.tough(p) * (gun ? 0.12 : 0.35), gun ? 1.7 : 1.35)); return; }
    this.hold(p, 3.6); L.after(0.75, () => {
      if (L.gone(p)) return; const u = rnd(); if (u < 0.6) { G.ui.say(p, speak(this.G, MUG.stash), 2.4); L.pay(p, 0.9, true); G.kit.spoils(p.x, p.z, 'street', 0.25); } else if (u < 0.85 && L.stash(p)) G.ui.say(p, speak(this.G, MUG.map), 2.6); else G.ui.say(p, speak(this.G, MUG.empty), 2.4);
    });
  }
  /** they will not be running anywhere */
  leg(p, gun) {
    const G = this.G, L = G.life, s = G.sim, paid = p.deal === 2, P = s.player; p.kneed = p.warned = true; p.mouthy = false; L.stop(p); if (p.kind === 'thug') { L.turn(p); } const a = gun ? this.fire(p) : this.hit(p), dx = Math.sin(a), dz = Math.cos(a);
    G.gore.spray(p.x, p.y + 0.6, p.z, gun ? 26 : 8, dx, dz, 4, 4, 0.28); G.gore.streaks(p.x, p.z, gun ? 4 : 1, dx, dz, 4); s.audio?.scream(p.x, p.z); if (gun) { s.audio?.gib(p.x, p.z); this.noise(p, 17); } p.actor.bld.value = Math.max(p.actor.bld.value, 0.3); p.hp = Math.min(p.hp, 24); p.killer = P; p.bleed = gun ? 0.7 : 0; if (gun && P.w === 'shotgun') { G.gore.sever(p, rnd() < 0.5 ? 'legL' : 'legR', dx, dz, 5); p.bleed = 1.6; } s.crime(gun ? 8 : 4);
    if (p.role !== 'ped') return void s.floor(p); s.floor(p); p.state = 'held'; p.doing = null; G.heist?.scared(p, 0.6); if (p.shop && G.heist.squeeze(p)) return; p.deal = 2; L.after(0.5, () => { if (p.dead || p.gone) return; G.ui.say(p, speak(this.G, MUG.leg), 2.4); L.pay(p, paid ? 0.8 : 2.2, true); G.kit.spoils(p.x, p.z, 'street', 0.3); }); this.hold(p, 4.5);
  }
  /** and that is that. Nobody nearby says no to you for a while */
  exec(p, gun) {
    const G = this.G, L = G.life, s = G.sim, P = s.player, a = gun ? this.fire(p) : this.hit(p), dx = Math.sin(a), dz = Math.cos(a), was = p.robbed; p.god = false; p.last = { t: s.t, kind: gun ? 'gun' : 'fists', exec: gun, dx, dz }; p.deal = null; p.mouthy = false; s.slowmo(0.55, 0.22); p.hp = 0; s.killPed(p, P); this.fear = L.t + 60; this.noise(p, 22); G.heist?.scared(p, 1); s.crime(6); G.save.stats.execs = (G.save.stats.execs || 0) + 1; if (!was && !p.shop) s.drop('cash', p.x, p.z, Math.round(rnd.int(20, 50) * (1 + G.save.lvl * 0.12))); L.mark = null; L.me('exec'); G.buzz([40, 30, 80]);
  }
  /** you could have, and you did not. They remember that, and so does everybody watching */
  mercy(p, k) {
    const G = this.G, L = G.life, s = G.sim; G.audio.click(); L.mark = null; s.player.point = null; p.bleed = 0; p.spared = true; G.xp(6); G.respect(1); G.save.stats.spared = (G.save.stats.spared || 0) + 1; if (!s.stars) s.heat = Math.max(0, s.heat - 4); if (s.caller && !s.stars) { s.caller = null; s.callT = s.t + 12; } G.ui.say(p, speak(G, NERVE[k === 'go' ? 'letgo' : 'spared']), 2.6); if (rnd() < 0.25) L.after(1.4, () => p.dead || p.gone || (L.stash(p) && L.say(p, 'snitch', 1))); if (k === 'go') { p.quit = false; bolt(s, p, s.player.x, s.player.z, 16); }
  }
  /** they stay put a little longer in case you are not finished */
  hold(p, secs) { const L = this.G.life, id = (p.holdId = (p.holdId || 0) + 1); L.after(secs, () => { if (p.holdId !== id || p.dead || p.gone || p.role !== 'ped' || p.state !== 'held' || p.shop) return; if (p.lame) { p.state = 'flee'; p.t = 40; p.deal = null; return; } if (p.robbed && p.deal === 2 && L.grudge(p)) return; L.flee(p); if (rnd() < 0.5) L.after(0.6, () => p.dead || L.say(p, 'after', 1)); }); }
}
