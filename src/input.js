// Touch input. The first finger moves, anywhere. A tap means "that one", a flick means "dodge", and a second finger dragged
// anywhere aims by hand, and a finger held still picks a spot to throw at. Buttons are only for what the screen cannot say. Keys and a mouse are in pc.js.
import { clamp, UP } from './util.js';
const S = Math.SQRT1_2;
/** a drag on the glass as a compass heading in the city */
const heading = (x, y) => Math.atan2(x + y / UP, y / UP - x);

/** when the finger really moved, not when a busy phone got round to telling us */
const when = (e) => { const n = performance.now(), d = n - e.timeStamp; return d >= 0 && d < 2000 ? e.timeStamp : n; };

export class Input {
  constructor(zone, stick, buttons) {
    this.zone = zone; this.stick = stick; this.knob = stick.firstElementChild; this.held = {}; this.tapped = {}; this.id = null; this.sx = 0; this.sy = 0; this.enabled = false; this.R = 56; this.lob = 0; this.lb = null; this.duo = this.seen = -1e9; this.last = 0;
    this.pad = stick.cloneNode(true); this.pad.id = 'aim'; stick.after(this.pad); this.padK = this.pad.firstElementChild;
    this.I = { stick: true, stickMode: true, auto: true, wx: 0, wz: 0, mag: 0, run: false, aimAng: 0, thr: 0, steer: 0 };
    zone.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.pc?.down(e)) return; if (this.eye) { e.preventDefault(); this.tap = { x: e.clientX, y: e.clientY }; return; } const now = when(e), side = this.left ? e.clientX : innerWidth - e.clientX;
      if (this.wide && side < 190 && innerHeight - e.clientY < 230) return; // a missed tap near the buttons never does anything
      // two-thumb players who lift the moving thumb for a moment still aim with the other one
      const aims = this.id !== null || (this.wide ? now - this.duo < 9000 && now - this.seen < 1600 && Math.abs(e.clientX - this.last) > innerWidth * 0.45 : side < innerWidth * 0.4);
      e.preventDefault(); try { zone.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
      if (!aims) { this.id = e.pointerId; this.ox = e.clientX; this.oy = e.clientY; this.s = { x: e.clientX, y: e.clientY, t: now, far: 0 }; stick.style.transform = `translate(${this.ox}px,${this.oy}px)`; stick.classList.add('on'); this.move(e); } else if (!this.g) { this.g = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now, far: 0, aim: false }; if (this.id !== null) this.duo = now; }
    });
    zone.addEventListener('pointermove', (e) => { if (this.lb?.id === e.pointerId && this.held1(e)) return; if (e.pointerId === this.id) { this.s.far = Math.max(this.s.far, Math.hypot(e.clientX - this.s.x, e.clientY - this.s.y)); this.move(e); } else if (this.g?.id === e.pointerId) this.aim(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, (e) => { if (this.lb?.id === e.pointerId) { const L = this.lb; this.lb = null; if (t === 'pointerup' && this.full(L) >= 1) this.out = { x: L.x, y: L.y }; if (this.g?.id === L.id) this.g = null; else this.release(); return; } if (e.pointerId === this.id) { this.seen = when(e); this.last = this.ox; if (t === 'pointerup') this.gesture(this.s, e); this.release(); } else if (this.g?.id === e.pointerId) { const g = this.g; this.g = null; this.pad.classList.remove('on'); if (g.aim) this.up = t !== 'pointercancel'; else if (t === 'pointerup') this.gesture(g, e); } });
    buttons.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-act]'); if (!b || !this.enabled) return; e.preventDefault(); const a = b.dataset.act; this.held[a] = e.pointerId; this.tapped[a] = true; if (a === 'fire') { this.fb = b; this.fx = e.clientX; this.fy = e.clientY; this.ft = when(e); this.ax = this.ay = 0; } b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } });
    // dragging the fire button aims by hand as well
    buttons.addEventListener('pointermove', (e) => { if (this.held.fire !== e.pointerId) return; const dx = e.clientX - this.fx, dy = e.clientY - this.fy, d = Math.hypot(dx, dy); if (d < 15 && !this.ax && !this.ay) return; if (d > 6) { this.ax = dx / d; this.ay = dy / d; } if (d > 60) { this.fx = e.clientX - this.ax * 60; this.fy = e.clientY - this.ay * 60; } this.fb.classList.add('aim'); this.fb.style.setProperty('--x', this.ax * 26 + 'px'); this.fb.style.setProperty('--y', this.ay * 26 + 'px'); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) buttons.addEventListener(t, (e) => { for (const a in this.held) if (this.held[a] === e.pointerId) { delete this.held[a]; if (a === 'fire') { this.up = t !== 'pointercancel'; if (this.up && !this.ax && !this.ay && when(e) - this.ft < 260) this.quick = true; this.fb?.classList.remove('aim'); } } e.target.closest?.('[data-act]')?.classList.remove('down'); });
    addEventListener('blur', () => this.clear()); addEventListener('contextmenu', (e) => e.preventDefault());
    for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  }
  move(e) { let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const d = Math.hypot(dx, dy), R = this.R; if (d > R * 1.35) { const k = 1 - R * 1.35 / d; this.ox += dx * k; this.oy += dy * k; this.stick.style.transform = `translate(${this.ox}px,${this.oy}px)`; dx = e.clientX - this.ox; dy = e.clientY - this.oy; } const m = Math.min(1, Math.hypot(dx, dy) / R), a = Math.atan2(dy, dx); this.sx = Math.cos(a) * m; this.sy = Math.sin(a) * m; this.knob.style.transform = `translate(${this.sx * R * 0.72}px,${this.sy * R * 0.72}px)`; }
  /** short and still is a tap, short and fast is a flick */
  gesture(s, e) { const dt = when(e) - s.t, dx = e.clientX - s.x, dy = e.clientY - s.y; if (dt < 260 && Math.max(s.far, Math.hypot(dx, dy)) < 12) this.tap = { x: e.clientX, y: e.clientY }; else if (dt < 280 && Math.hypot(dx, dy) > 34) this.flick = heading(dx, dy); }
  /** the second finger: once it has rested or travelled a little it becomes an aiming stick wherever it is */
  aim(e) {
    const g = this.g, dx = e.clientX - g.x, dy = e.clientY - g.y, d = Math.hypot(dx, dy); g.far = Math.max(g.far, d); if (!g.aim && (performance.now() - g.t < 170 || d < 16)) return;
    if (!g.aim) { g.aim = true; this.pad.style.transform = `translate(${g.x}px,${g.y}px)`; this.pad.classList.add('on'); } if (d > 6) { this.ax = dx / d; this.ay = dy / d; } if (d > 60) { g.x = e.clientX - this.ax * 60; g.y = e.clientY - this.ay * 60; this.pad.style.transform = `translate(${g.x}px,${g.y}px)`; } const k = Math.min(1, d / 56) * 40; this.padK.style.transform = `translate(${this.ax * k}px,${this.ay * k}px)`;
  }
  /** how long a finger has rested on its spot, 1 when it is ready to throw */
  full(L) { return Math.min(1, (performance.now() - L.t) / 260); }
  /** a finger that moves before the ring is full only wanted to walk or aim; after that it drags the target about */
  held1(e) { const L = this.lb; if (this.full(L) < 1 && Math.hypot(e.clientX - L.x0, e.clientY - L.y0) > 14) { this.lb = null; if (e.pointerId === this.id) this.stick.classList.add('on'); return false; } L.x = e.clientX; L.y = e.clientY; return true; }
  /** the game liked the spot under the first finger */
  grip() { if (this.id === null || this.lb) return; const s = this.s; this.lb = { id: this.id, x: s.x, y: s.y, x0: s.x, y0: s.y, t: performance.now() }; this.sx = this.sy = 0; this.stick.classList.remove('on'); }
  release() { this.id = null; this.sx = this.sy = 0; this.stick.classList.remove('on'); }
  clear() { this.release(); this.held = {}; this.tapped = {}; this.ax = this.ay = 0; this.up = this.quick = false; this.g = this.tap = this.flick = this.lb = this.out = null; this.pad.classList.remove('on'); this.fb?.classList.remove('aim'); document.querySelectorAll('.down').forEach((b) => b.classList.remove('down')); }
  /** read the current frame of input in world space; taps are consumed */
  poll(h) {
    const I = this.I, T = this.tapped, H = this.held, y = this.sy / UP, m = clamp((Math.hypot(this.sx, this.sy) - 0.14) / 0.8, 0, 1), l = Math.hypot(this.sx, y) || 1, hand = !!this.g?.aim; I.mag = m; I.wx = (this.sx + y) / l * S * (m ? 1 : 0); I.wz = (y - this.sx) / l * S * (m ? 1 : 0); I.run = m > 0.92; const drag = !!(this.ax || this.ay) && (H.fire || hand || this.up); I.auto = !drag; I.aimAng = drag ? heading(this.ax, this.ay) : m > 0 ? Math.atan2(I.wx, I.wz) : h; I.up = !!this.up; I.hold = !!(H.fire || hand); this.up = false; if (!I.hold) this.ax = this.ay = 0;
    { const n = performance.now(), g = this.g, s = this.s; I.press = null; if (this.lob && !this.lb) { if (g && !g.aim && g.far < 12 && n - g.t > 330) this.lb = { id: g.id, x: g.x, y: g.y, x0: g.x, y0: g.y, t: n }; else if (this.lob > 1 && this.id !== null && !s.asked && s.far < 12 && n - s.t > 190) { s.asked = true; I.press = { x: s.x, y: s.y }; } } I.lob = this.lb ? { x: this.lb.x, y: this.lb.y, k: this.full(this.lb) } : null; I.toss = this.out || null; this.out = null; }
    I.tap = this.tap || null; I.flick = this.flick ?? null; I.quick = !!this.quick; I.saved = false; this.tap = this.flick = null; this.quick = false;
    I.fire = !!(H.fire || T.fire || hand); I.roll = !!T.roll || I.flick !== null; I.enter = !!T.car; I.hb = !!H.drift; I.boost = !!H.boost; I.gas = I.rev = false; I.use = !!T.use; I.swap = !!T.swap; I.rage = !!T.rage; I.eye = !!T.eye; I.pick = Object.keys(T).find((k) => k.startsWith('k:'))?.slice(2) || null; this.tapped = {}; return I;
  }
}
