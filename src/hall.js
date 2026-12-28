// A room that only exists while you are in it: homes, the clothes shop, the car showroom and the businesses you own.
// It goes up when you open the door and comes down behind you, so a city full of interiors costs nothing to walk past.
import * as City from './city.js';
import { gang } from './jobs.js';
import { randomLook } from './people.js';
import { raise } from './rooms.js';
import { hoodOf } from './trade.js';
import { clamp, rnd } from './util.js';

const { cellC } = City;
/** at: [block, block, side, how far along]. Adds x, z, the way out and the neighborhood */
export function address(h) { const [i, j, s, t] = h.at; h.x = cellC(i) + (s === 'S' ? t : 20.8); h.z = cellC(j) + (s === 'S' ? 20.8 : t); h.out = s === 'S' ? [0, 1.2] : [1.2, 0]; h.hood = hoodOf(cellC(i), cellC(j)); return h; }

export class Hall {
  constructor(G, key, slot) { this.G = G; this.key = key; this.slot = slot; this.men = []; this.R = null; }
  /** draw(kit) fills it, after(room) may add things that move. Whatever they make solid is taken away again with the room */
  put(w, d, draw, light, after) {
    const G = this.G, n = City.colliders.length; this.strike(); const R = this.R = raise(G.gfx.scene, this.key, this.slot, w, d, draw, light); G.rooms[this.key] = R; R.near = w > 13 ? 0.86 : w > 10 ? 0.7 : 0.6; after?.(R);
    const L = City.colliders.splice(n), st = G.sim.stat; this.clear(R); for (const c of L) st.box(c, c.x0 - 2.5, c.z0 - 2.5, c.x1 + 2.5, c.z1 + 2.5); return R;
  }
  clear(R) { this.G.sim.stat.wipe(R.x0 - 6, R.z0 - 6, R.x1 + 6, R.z1 + 6); }
  strike() { const R = this.R; if (!R) return; R.group.removeFromParent(); R.group.traverse((o) => { if (!o.keep) o.geometry?.dispose(); }); this.clear(R); delete this.G.rooms[this.key]; this.R = null; }
  /** same people, same place to stand, new room around you */
  refit() {
    const G = this.G, s = G.sim, P = s.player, was = this.R; if (!was || s.room !== was) return; const R = this.build(); s.room = City.ROOM.cur = R; R.brawl = was.brawl; R.war = was.war; R.group.visible = true; G.gfx.indoor = R.light; for (const p of s.peds) if (p.room === was) p.room = R; s.unwall(P); this.again?.(); G.fx.puffs(P.x, 0.4, P.z, 8, { r: 0.85, gr: 0.8, b: 0.72, s1: 2 }); G.gfx.sun.shadow.needsUpdate = true;
  }
  npc(x, z, h, outfit, look, o = {}) { const s = this.G.sim, R = this.R; s.freeActor(); const p = s.addPed({ x: R.x + x, z: R.z + z, y: 0, role: 'npc', outfit, look, home: h, h, keep: true, god: true, room: R, ...o }); if (p) this.men.push(p); return p; }
  /** a fight inside your own four walls. o: { at, look(i), outfit(), say, w } */
  brawl(n, why, o = {}) {
    const G = this.G, s = G.sim, R = this.R, c = o.at || [R.w / 2 - 2, -0.5]; R.brawl = why; R.war = s.live = true; for (let i = 0; i < n; i++) { s.freeActor(); const p = s.addPed(gang({ x: R.x + clamp(c[0] + (i - 1) * 1.1, -R.w / 2 + 0.8, R.w / 2 - 0.8), z: R.z + clamp(c[1] + (i % 2) * 0.9, -R.d / 2 + 1.4, R.d / 2 - 1), h: 0.6, y: 0, keep: true, room: R, grp: 'house', cool: false, w: o.w && !i ? o.w : 'fists', hp: 26 + G.save.lvl * 3, outfit: o.outfit?.(i) || 'beanie', look: o.look?.(i) || { ...randomLook(), top: 0x1c1e22, top2: 0x1c1e22, pants: 0x2a2c30 } })); if (p) { p.house = true; this.men.push(p); } }
    G.audio.star?.(2); const p = this.men.at(-1); if (p && o.say) G.ui.say(p, rnd.pick(o.say), 2.6);
  }
  /** true in the moment the last one drops */
  get won() { return !!this.R?.brawl && !this.men.some((p) => p.house && !p.dead && !p.gone && p.role === 'gang'); }
  peace(title, text) { const G = this.G; this.R.brawl = null; G.sim.live = false; G.xp(40); G.ui.big(title, text, 'good', [], 2); G.audio.win(); }
  leave() { const G = this.G; for (const p of G.sim.peds.slice()) if (p.house || (p.room && p.room === this.R && p.dead)) G.sim.removePed(p); G.sim.live = false; this.men = []; this.strike(); }
}
