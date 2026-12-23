// Touch input: a floating stick on the left, held or tapped buttons on the right. Pointer events, so a mouse works too.
import { clamp } from './util.js';
const S = Math.SQRT1_2;

export class Input {
  constructor(zone, stick, buttons) {
    this.zone = zone; this.stick = stick; this.knob = stick.firstElementChild; this.held = {}; this.tapped = {}; this.id = null; this.sx = 0; this.sy = 0; this.enabled = false; this.R = 56;
    this.I = { stick: true, stickMode: true, auto: true, wx: 0, wz: 0, mag: 0, run: false, aimAng: 0, thr: 0, steer: 0 };
    zone.addEventListener('pointerdown', (e) => { if (this.id !== null || !this.enabled) return; e.preventDefault(); this.id = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } this.ox = e.clientX; this.oy = e.clientY; stick.style.transform = `translate(${this.ox}px,${this.oy}px)`; stick.classList.add('on'); this.move(e); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === this.id) this.move(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, (e) => { if (e.pointerId === this.id) this.release(); });
    buttons.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-act]'); if (!b || !this.enabled) return; e.preventDefault(); const a = b.dataset.act; this.held[a] = e.pointerId; this.tapped[a] = true; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) buttons.addEventListener(t, (e) => { for (const a in this.held) if (this.held[a] === e.pointerId) delete this.held[a]; e.target.closest?.('[data-act]')?.classList.remove('down'); });
    addEventListener('blur', () => this.clear()); addEventListener('contextmenu', (e) => e.preventDefault());
    for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  }
  move(e) { let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const d = Math.hypot(dx, dy), R = this.R; if (d > R * 1.35) { const k = 1 - R * 1.35 / d; this.ox += dx * k; this.oy += dy * k; this.stick.style.transform = `translate(${this.ox}px,${this.oy}px)`; dx = e.clientX - this.ox; dy = e.clientY - this.oy; } const m = Math.min(1, Math.hypot(dx, dy) / R), a = Math.atan2(dy, dx); this.sx = Math.cos(a) * m; this.sy = Math.sin(a) * m; this.knob.style.transform = `translate(${this.sx * R * 0.72}px,${this.sy * R * 0.72}px)`; }
  release() { this.id = null; this.sx = this.sy = 0; this.stick.classList.remove('on'); }
  clear() { this.release(); this.held = {}; this.tapped = {}; document.querySelectorAll('.down').forEach((b) => b.classList.remove('down')); }
  /** read the current frame of input in world space; taps are consumed */
  poll(heading) {
    const I = this.I, T = this.tapped, H = this.held, y = this.sy / 0.86, m = clamp((Math.hypot(this.sx, this.sy) - 0.14) / 0.8, 0, 1), l = Math.hypot(this.sx, y) || 1; I.mag = m; I.wx = (this.sx + y) / l * S * (m ? 1 : 0); I.wz = (y - this.sx) / l * S * (m ? 1 : 0); I.run = m > 0.92; I.aimAng = m > 0 ? Math.atan2(I.wx, I.wz) : heading;
    I.fire = !!(H.fire || T.fire); I.roll = !!T.roll; I.enter = !!T.car; I.hb = !!H.drift; I.boost = !!H.boost; I.gas = I.rev = false; I.use = !!T.use; I.swap = !!T.swap; this.tapped = {}; return I;
  }
}
