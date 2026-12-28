// How often to draw. A phone gets hot and empties its battery mostly by drawing pictures nobody needs: more than 60 a second on
// a 120 Hz screen, a full-speed menu, a street where nothing is happening. The simulation itself does not care.
const now = () => performance.now();

export class Pace {
  constructor() { this.hz = 16.7; this.seen = []; this.n = 0; this.busyT = 0; this.low = false; this.hot = 0; this.cord = true; navigator.getBattery?.().then((b) => { const f = () => { this.low = !b.charging && b.level <= 0.2; this.cord = b.charging; }; b.addEventListener('levelchange', f); b.addEventListener('chargingchange', f); f(); }).catch(() => 0); }
  /** pictures a second worth drawing right now. 0 means the last one is still right */
  want(G) {
    const m = G.m, mode = G.save.set.power || 'auto'; if (m === 'pause') return 0; if (m === 'shop') return G.shop.busy ? (this.saver(G) ? 30 : 60) : 0; const top = this.saver(G) || (this.hot > now() && mode !== 'smooth') ? 30 : mode === 'smooth' ? 240 : G.pc?.on && this.cord ? 144 : 60, slow = G.pc?.on ? 60 : 30; if (m === 'title' || m === 'cine' || m === 'talk' || m === 'dead') return Math.min(slow, top); if (this.mode !== m) { this.mode = m; this.busyT = now(); } if (m === 'table') { if (G.tables.busy || G.tables.todo.length) this.busyT = now(); return now() - this.busyT > 1200 ? Math.min(30, top) : top; } if (m !== 'play') return top;
    const s = G.sim, P = s.player, I = G.input; if (G.pc?.live || I.id !== null || I.g || Object.keys(I.held).length || s.stars || G.hunt || G.errand || (G.foe && !G.foe.dead) || G.box?.hold > 0 || (P.car ? P.car.speed > 1 : Math.abs(P.vx) + Math.abs(P.vz) > 0.3) || s.bombs.length || s.slowT > 0) this.busyT = now(); return now() - this.busyT > 2500 ? Math.min(slow, top) : top;
  }
  saver(G) { const p = G.save.set.power || 'auto'; return p === 'saver' || (p === 'auto' && this.low); }
  /** the phone cannot keep up even at its lowest resolution: a steady 30 is smoother and cooler than a wobbling 38 */
  tired() { this.wait = Math.min(480e3, (this.wait || 30e3) * 2); this.hot = now() + this.wait; }
  /** called on every screen refresh; true when this one should be drawn. Rounds towards more pictures: a 90 Hz screen fights at 90, not 45. `gap` is then the time one picture is meant to last */
  tick(t, fps) {
    const d = t - (this.t ?? t); this.t = t; if (d > 2 && d < 60) { this.seen.push(d); if (this.seen.length > 40) { this.hz = this.seen.sort((a, b) => a - b)[6]; this.seen.length = 0; } }
    const every = Math.max(1, Math.ceil(1000 / fps / this.hz - 0.55)); this.gap = every * this.hz; if (++this.n < every) return false; this.n = 0; return true;
  }
}
