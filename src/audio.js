// All sound is synthesised with Web Audio: engines, guns, sirens, rain and a small sequencer that plays the radio.
import { clamp } from './util.js';
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export const STATIONS = [
  { name: 'Neon 98.6', bpm: 104, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', bass: 'x.xxx.xxx.xxx.xx', arp: '0.1.2.1.3.2.1.2.', lead: 'square', pad: 0.05, cut: 700 },
  { name: 'Dockside Lo-Fi', bpm: 78, swing: 0.18, chords: [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 60, 64, 67]], kick: 'x......x..x.....', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.', bass: 'x.....x...x.....', arp: '..2.....3.1...0.', lead: 'triangle', pad: 0.075, cut: 420 },
  { name: 'Block FM', bpm: 92, swing: 0.1, chords: [[50, 53, 57], [50, 53, 57], [46, 50, 53], [45, 49, 52]], kick: 'x..x..x...x.....', snare: '....x.......x...', hat: 'xxx.xxx.xxxxxxx.', bass: 'x..x..x...x...x.', arp: '0...0..1....2...', lead: 'sawtooth', pad: 0.03, cut: 300 },
  { name: 'Radio off' },
];
const CLUB = { bpm: 124, chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]], kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bass: '..x...x...x..xx.', arp: '0..1..2.0..1..3.', lead: 'sawtooth', pad: 0.04, cut: 900 };

export class Audio {
  constructor() { this.sfxVol = 0.8; this.musicVol = 0.5; this.station = 0; this.L = { x: 0, z: 0 }; this.last = {}; }
  /** the world through a wall: only low sounds get in while you focus */
  tunnel(on) { if (!this.ac) return; const t = this.ac.currentTime, f = this.tn ||= (() => { const q = this.ac.createBiquadFilter(); q.type = 'lowpass'; q.connect(this.comp); return q; })(); f.frequency.cancelScheduledValues(t); if (on) { this.master.disconnect(); this.master.connect(f); f.frequency.setValueAtTime(9000, t); f.frequency.exponentialRampToValueAtTime(380, t + 0.15); clearTimeout(this.tnT); } else { f.frequency.setValueAtTime(380, t); f.frequency.exponentialRampToValueAtTime(9000, t + 0.3); this.tnT = setTimeout(() => { this.master.disconnect(); this.master.connect(this.comp); }, 350); } }
  /** the oldest joke there is */
  fart(x, z, k = 1) { this.fx(x, z, 0.7 * k, (o, t) => { const T = 0.3 + Math.random() * 0.5; for (let i = 0; i < T / 0.045; i++) this.tone(o, t + i * 0.045, 0.05, 'sawtooth', 95 + Math.sin(i * 1.7) * 22 - i * 2, 60, 0.5); this.noise(o, t, T, 'lowpass', 420, 160, 0.35); }); }
  thump() { this.fx(undefined, 0, 1, (o, t) => { this.tone(o, t, 0.14, 'sine', 74, 40, 1); this.tone(o, t + 0.17, 0.12, 'sine', 66, 36, 0.7); }); }
  /** must be called from a tap: browsers keep audio locked until then */
  unlock() {
    if (this.ac) { if (this.ac.state !== 'running') this.ac.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const ac = this.ac = new AC({ latencyHint: 'interactive' });
    const comp = this.comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ac.destination); this.master = ac.createGain(); this.master.connect(comp); this.sfx = ac.createGain(); this.sfx.connect(this.master); this.music = ac.createGain(); this.music.gain.value = 0;
    this.mf = ac.createBiquadFilter(); this.mf.type = 'lowpass'; this.mf.frequency.value = 9000; this.music.connect(this.mf); this.mf.connect(this.master); const dl = this.dl = ac.createDelay(1), fb = ac.createGain(); dl.delayTime.value = 0.29; fb.gain.value = 0.34; dl.connect(fb); fb.connect(dl); dl.connect(this.music);
    const n = ac.sampleRate * 2, b = this.nb = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // engine
    const e = this.eng = { g: ac.createGain(), f: ac.createBiquadFilter(), o: [] }; e.g.gain.value = 0; e.f.type = 'lowpass'; e.f.frequency.value = 400; for (const [t, k, v] of [['sawtooth', 1, 0.5], ['square', 0.5, 0.35], ['sawtooth', 1.505, 0.18]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = t; o.frequency.value = 40; g.gain.value = v; o.connect(g); g.connect(e.f); o.start(); e.o.push([o, k]); } e.f.connect(e.g); e.g.connect(this.sfx);
    this.skid = this.loop('bandpass', 1900, 3); this.wind = this.loop('lowpass', 420, 0.4); this.rainG = this.loop('highpass', 2600, 0.3); this.chop = this.loop('lowpass', 240, 1); const lf = ac.createOscillator(), lg = ac.createGain(); lf.type = 'sawtooth'; lf.frequency.value = 13; lg.gain.value = 0; this.chopL = lg; lf.connect(lg); lg.connect(this.chop.g.gain); lf.start();
    const s = this.sir = { o: ac.createOscillator(), g: ac.createGain(), f: ac.createBiquadFilter(), p: ac.createStereoPanner?.() }; s.o.type = 'square'; s.o.frequency.value = 700; s.f.type = 'bandpass'; s.f.frequency.value = 1100; s.f.Q.value = 0.8; s.g.gain.value = 0; s.o.connect(s.f); s.f.connect(s.g); if (s.p) { s.g.connect(s.p); s.p.connect(this.sfx); } else s.g.connect(this.sfx); s.o.start();
    this.step16 = 0; this.next = ac.currentTime + 0.1; this.setVol(); ac.resume?.();
  }
  setVol() { if (!this.ac) return; this.sfx.gain.value = this.sfxVol; }
  loop(type, f, q) { const ac = this.ac, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.nb; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.sfx); s.start(); return { g, f: fl }; }
  at(x, z, k = 1) { if (x === undefined) return [k, 0]; const dx = x - this.L.x, dz = z - this.L.z, d = Math.hypot(dx, dz); return [k / (1 + d * d * 0.0035), clamp((dx - dz) * 0.02, -0.8, 0.8)]; }
  gate(k, t) { const n = this.ac.currentTime; if (n - (this.last[k] || 0) < t) return false; this.last[k] = n; return true; }
  out(vol, pan) { const g = this.ac.createGain(); g.gain.value = vol; if (pan && this.ac.createStereoPanner) { const p = this.ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.sfx); } else g.connect(this.sfx); return g; }
  noise(dst, t, dur, type, f0, f1, vol, q = 0.8) { const ac = this.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f); f.connect(g); g.connect(dst); s.start(t, Math.random() * 1.5, dur + 0.02); }
  tone(dst, t, dur, type, f0, f1, vol, att = 0.002) { const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.03); }
  fx(x, z, k, f, gate = 0.03, key) { if (!this.ac || this.muted) return; const [v, p] = this.at(x, z, k); if (v < 0.012 || (key && !this.gate(key, gate))) return; f(this.out(v, p), this.ac.currentTime); }

  shot(s, x, z) { this.fx(x, z, s === 'hush' ? 0.4 : 0.75, (o, t) => { if (s === 'hush') { this.noise(o, t, 0.09, 'bandpass', 1500, 500, 0.9); this.tone(o, t, 0.03, 'triangle', 900, 300, 0.12); return; } if (s === 'rocket') { this.noise(o, t, 0.7, 'bandpass', 500, 2200, 0.9); return; } const [d, f, b] = { pistol: [0.2, 3200, 150], smg: [0.1, 4200, 190], shotgun: [0.42, 2200, 95] }[s] || [0.2, 3000, 150]; this.noise(o, t, d, 'lowpass', f, 300, 0.95); this.noise(o, t, 0.03, 'highpass', 3000, 3000, 0.5); this.tone(o, t, d * 0.7, 'triangle', b * 1.8, b * 0.4, 0.8); }, 0.04, 'shot'); }
  boom(x, z) { this.fx(x, z, 1.5, (o, t) => { this.noise(o, t, 1.5, 'lowpass', 1500, 50, 1); this.tone(o, t, 0.8, 'sine', 120, 26, 1.1); this.noise(o, t + 0.05, 0.5, 'bandpass', 2600, 500, 0.3); }, 0.08, 'boom'); }
  crash(x, z, k = 0.5) { this.fx(x, z, 0.35 + k * 0.7, (o, t) => { this.noise(o, t, 0.16 + k * 0.3, 'lowpass', 2600, 160, 0.9); this.tone(o, t, 0.16, 'triangle', 150, 48, 0.7); if (k > 0.35) for (let i = 0; i < 4; i++) this.tone(o, t + i * 0.035 + Math.random() * 0.03, 0.16, 'square', 1500 + Math.random() * 2600, 900, 0.05); if (k > 0.6) this.noise(o, t + 0.04, 0.6, 'highpass', 4200, 6500, 0.22); }, 0.07, 'crash'); }
  thud(x, z, k = 0.5) { this.fx(x, z, k, (o, t) => { this.tone(o, t, 0.18, 'sine', 110, 38, 0.9); this.noise(o, t, 0.12, 'lowpass', 600, 120, 0.6); }, 0.08, 'thud'); }
  clank(x, z, k = 0.5) { this.fx(x, z, k * 0.7, (o, t) => { for (const f of [820, 1370, 2210]) this.tone(o, t, 0.22, 'triangle', f * (0.9 + Math.random() * 0.2), f * 0.8, 0.2); this.noise(o, t, 0.08, 'bandpass', 1800, 700, 0.6); }, 0.05, 'clank'); }
  door(x, z) { this.fx(x, z, 0.5, (o, t) => { this.noise(o, t, 0.06, 'bandpass', 900, 500, 0.8); this.tone(o, t + 0.1, 0.12, 'sine', 130, 60, 0.9); this.noise(o, t + 0.1, 0.07, 'lowpass', 900, 200, 0.8); }); }
  horn(x, z) { this.fx(x, z, 0.35, (o, t) => { const k = 0.9 + Math.random() * 0.25; for (const f of [392, 494]) this.tone(o, t, 0.42, 'sawtooth', f * k, f * k, 0.22, 0.02); }, 0.6, 'horn'); }
  scream(x, z) { this.fx(x, z, 0.2, (o, t) => { const f = 520 + Math.random() * 400; this.tone(o, t, 0.4, 'sawtooth', f * 1.35, f * 0.8, 0.22, 0.03); this.tone(o, t, 0.4, 'triangle', f * 2.7, f * 1.7, 0.14, 0.03); }, 0.5, 'scream'); }
  gib(x, z) { this.fx(x, z, 1, (o, t) => { this.noise(o, t, 0.16, 'lowpass', 2600, 240, 1); this.tone(o, t, 0.2, 'sine', 150, 42, 0.9); for (let i = 0; i < 4; i++) this.noise(o, t + 0.06 + i * 0.05 + Math.random() * 0.03, 0.05, 'bandpass', 500 + Math.random() * 900, 260, 0.45); }, 0.07, 'gib'); }
  glass(x, z) { this.fx(x, z, 0.8, (o, t) => { this.noise(o, t, 0.25, 'highpass', 5200, 2600, 0.8); for (let i = 0; i < 5; i++) this.tone(o, t + i * 0.03, 0.12, 'triangle', 2600 + Math.random() * 2600, 1800, 0.16); }, 0.06, 'glass'); }
  bark(x, z) { this.fx(x, z, 0.75, (o, t) => { const k = 0.92 + Math.random() * 0.16; this.tone(o, t, 0.13, 'sawtooth', 330 * k, 150 * k, 0.5, 0.012); this.tone(o, t + 0.01, 0.1, 'square', 480 * k, 210 * k, 0.16, 0.01); this.noise(o, t, 0.12, 'bandpass', 1300, 500, 0.7, 1.4); }, 0.1, 'bark'); }
  punch(x, z) { this.fx(x, z, 0.8, (o, t) => { this.noise(o, t, 0.09, 'lowpass', 1500, 180, 0.9); this.tone(o, t, 0.11, 'sine', 190, 55, 0.9); }, 0.04, 'punch'); }
  swish() { this.fx(undefined, 0, 0.24, (o, t) => this.noise(o, t, 0.13, 'bandpass', 700, 2200, 0.8, 1.5)); }
  whoosh() { this.fx(undefined, 0, 0.5, (o, t) => this.noise(o, t, 0.7, 'bandpass', 350, 2600, 0.8, 1.2)); }
  step() { this.fx(undefined, 0, 0.13, (o, t) => this.noise(o, t, 0.05, 'lowpass', 900 + Math.random() * 500, 200, 0.9), 0.12, 'step'); }
  click() { this.fx(undefined, 0, 0.3, (o, t) => this.noise(o, t, 0.03, 'highpass', 2500, 2500, 0.7)); }
  ping(x, z) { this.fx(x, z, 0.35, (o, t) => this.tone(o, t, 0.12, 'triangle', 2400 + Math.random() * 1600, 1200, 0.4), 0.05, 'ping'); }
  notes(list, type, vol, gap, dur = 0.2) { if (!this.ac || this.muted) return; const o = this.out(vol, 0), t = this.ac.currentTime; list.forEach((m, i) => this.tone(o, t + i * gap, dur, type, mtof(m), mtof(m), 0.5, 0.005)); }
  /** a message on your phone */
  text() { this.notes([88, 95], 'sine', 0.2, 0.09, 0.09); }
  ui() { this.notes([76], 'triangle', 0.22, 0, 0.07); }
  cash(big) { this.notes(big ? [79, 83, 86, 91, 95] : [83, 88], 'triangle', 0.36, 0.055, 0.22); }
  star(n) { this.notes([62, 65, 62 + n * 2], 'square', 0.16, 0.09, 0.2); }
  loot(r) { this.notes([[76], [76, 81], [74, 79, 86], [71, 76, 83, 88], [64, 71, 76, 83, 88, 95]][r], 'triangle', 0.3, 0.07, 0.3 + r * 0.08); }
  win() { this.notes([64, 67, 71, 76, 79, 83, 88], 'square', 0.15, 0.09, 0.42); this.notes([40, 47, 52, 59, 64, 64, 64], 'sawtooth', 0.14, 0.09, 0.5); }
  lose() { this.notes([57, 56, 53, 45], 'sawtooth', 0.22, 0.19, 0.6); }
  tick(hi) { this.notes([hi ? 84 : 72], 'square', 0.16, 0, hi ? 0.4 : 0.12); }

  /* ---------- radio ---------- */
  sched(S, dt) {
    const ac = this.ac, now = ac.currentTime; if (this.S !== S) { this.S = S; this.step16 = 0; this.next = now + 0.06; } if (!S?.bpm) return; const sp = 60 / S.bpm / 4; if (this.next < now - 0.4) this.next = now + 0.05;
    while (this.next < now + 0.16) { const n = this.step16++, i = n % 16, bar = Math.floor(n / 16), t = this.next + (i % 2 ? (S.swing || 0) * sp : 0), ch = S.chords[bar % 4], M = this.music, fill = bar % 8 === 7; this.next += sp;
      if (S.kick[i] === 'x') { this.tone(M, t, 0.24, 'sine', 140, 42, 0.95); } if (S.snare[i] === 'x' || (fill && i > 12)) { this.noise(M, t, 0.16, 'bandpass', 1900, 1200, 0.5); this.tone(M, t, 0.09, 'triangle', 210, 120, 0.35); } if (S.hat[i] === 'x' && bar % 16 > 0) this.noise(M, t, i % 4 === 2 ? 0.07 : 0.03, 'highpass', 7500, 8500, 0.13);
      if (S.bass[i] === 'x' && bar % 16 > 1) this.voice(t, sp * 1.7, 'sawtooth', mtof(ch[0] - 24 + (i === 14 ? 12 : 0)), 0.3, S.cut);
      if (i === 0) for (const m of ch) for (const d of [-0.07, 0.07]) this.voice(t, sp * 15.5, 'sawtooth', mtof(m + d), S.pad, S.cut * 1.6, 0.25);
      const a = S.arp[i]; if (a !== '.' && bar % 8 > 3) { const m = ch[a % ch.length] + (a >= ch.length ? 24 : 12) + (bar % 16 > 11 && i > 7 ? 12 : 0); this.voice(t, sp * 2.4, S.lead, mtof(m), 0.085, 2600, 0.004, true); } }
    void dt;
  }
  voice(t, dur, type, f, vol, cut, att = 0.005, echo) { const ac = this.ac, o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.Q.value = 2; l.frequency.setValueAtTime(cut * 1.8, t); l.frequency.exponentialRampToValueAtTime(cut * 0.7, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.16); o.connect(l); l.connect(g); g.connect(this.music); if (echo) g.connect(this.dl); o.start(t); o.stop(t + dur * 1.5); }
  nextStation() { this.station = (this.station + 1) % STATIONS.length; if (this.ac) this.noise(this.sfx, this.ac.currentTime, 0.18, 'bandpass', 1200, 3000, 0.16); return STATIONS[this.station].name; }

  /** continuous layers, once per frame */
  update(dt, sim, gfx, mode) {
    if (!this.ac) return; const t = this.ac.currentTime; if (t >= this.ut && t - this.ut < 0.045) return; this.ut = t; const set = (p, v, k = 0.06) => p.setTargetAtTime(v, t, k), P = sim.player, c = P.car, live = mode === 'play'; this.L.x = P.x; this.L.z = P.z; const e = this.eng;
    if (c && live) { const v = Math.abs(c.vf || 0) / c.model.top, g = Math.min(4, Math.floor(v * 4.2)), rpm = 0.32 + (v * 4.2 - g) * 0.5 + g * 0.06 + (c.boost ? 0.35 : 0) + (c.thr > 0 ? 0.08 : 0), b = c.model.mass > 3 ? 40 : c.model.id === 'muscle' ? 52 : c.model.id === 'sport' ? 78 : 62; for (const [o, k] of e.o) set(o.frequency, b * k * (0.6 + rpm * 1.7), 0.05); set(e.f.frequency, 260 + rpm * 900 + Math.max(0, c.thr) * 700); set(e.g.gain, 0.09 + Math.max(0, c.thr) * 0.08); set(this.skid.g.gain, c.slide ? clamp(Math.abs(c.vl) / 30, 0.03, 0.2) : 0, 0.04); set(this.skid.f.frequency, 1500 + Math.abs(c.vl || 0) * 45); set(this.wind.g.gain, v * v * 0.1); } else { set(e.g.gain, 0); set(this.skid.g.gain, 0); set(this.wind.g.gain, 0.012); }
    let bd = 1e9, bc = null; if (live && !sim.room) for (const q of sim.cars) if (q.siren && !q.dead) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < bd) { bd = d; bc = q; } } const s = this.sir; if (bc) { const [v, p] = this.at(bc.x, bc.z, 0.1); set(s.g.gain, v); if (s.p) set(s.p.pan, p); const yelp = bd < 22, w = yelp ? (t * 3.2) % 1 : 0.5 - 0.5 * Math.cos(t * 1.7); set(s.o.frequency, 620 + w * 720, 0.03); } else set(s.g.gain, 0, 0.2);
    set(this.rainG.g.gain, sim.room ? 0 : gfx.rain * 0.055, 0.4); const h = live && sim.heli && !sim.room ? this.at(sim.heli.x, sim.heli.z, 0.5)[0] : 0; set(this.chop.g.gain, h * 0.6); set(this.chopL.gain, h * 0.6);
    const club = sim.room?.id === 'club', S = club ? CLUB : mode === 'title' ? STATIONS[0] : c ? STATIONS[this.station] : null; if (S) this.sched(S, dt); set(this.music.gain, S?.bpm && !this.muted ? this.musicVol * (mode === 'talk' ? 0.14 : mode === 'title' ? 0.3 : 0.36) : 0, S ? 0.1 : 0.25); set(this.mf.frequency, mode === 'pause' ? 500 : 9000, 0.1); this.sfx.gain.value = this.sfxVol * (live ? 1 : 0.5);
  }
}
