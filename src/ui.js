// HUD, minimap, dialogue, menus. Plain DOM over the canvas.
import * as City from './city.js';
import { WEAPONS } from './sim.js';
import { clamp, money, TAU } from './util.js';
const $ = (s) => document.querySelector(s);
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.700 7.300.8-5.400 5 1.500 7.200L12 17.900l-6.500 3.600L7 14.300l-5.400-5 7.300-.8z"/></svg>';
const ICON = {
  fists: '<path d="M5 11V8a2 2 0 014 0V6.500a2 2 0 014 0V7a2 2 0 014 0v2a1.800 1.800 0 013.500 0V14a7 7 0 01-7 7h-1.500a7 7 0 01-7-7z"/><path d="M9 8v3M13 7v4M17 9v2M5 13h6a2 2 0 010 4H9"/>',
  gun: '<path class="f" d="M2 6h19v2h1v3h-9l-1.200 3H9.500l-2 6H3l2.300-9H3a1 1 0 01-1-1z"/>', roll: '<path d="M20 12a8 8 0 11-2.500-5.800M20 3v4.500h-4.500"/>', swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
  car: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.200"/><path d="M3.500 10.500L10 11.500M20.500 10.500L14 11.500M12 14.200V21"/>', exit: '<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>', drift: '<path d="M7 21c0-7 6-7 6-18M14 21c0-7 6-7 6-18M3 20c0-3 1-5 2-7"/>', boost: '<path class="f" d="M13.500 1.500L4 14h6.500L9 22.500 20 9.500h-7z"/>',
};
const btn = (cls, act, icon, label) => `<button class="${cls}" data-act="${act}"><svg viewBox="0 0 24 24">${ICON[icon]}</svg>${label}</button>`;
const K = { O: '#8d6f5c', G: '#8d6f5c', M: '#7f8489', W: '#7f8489', A: '#7f8489', B: '#d69a86', D: '#69788c', P: '#b9a98f', K: '#5f8a4c', I: '#8a7a68', J: '#8a7a68', C: '#8a7a68' };

import { RARITY, xpFor } from './loot.js';
export class UI {
  constructor() {
    this.c = {}; this.mapEl = $('#map canvas'); this.mctx = this.mapEl.getContext('2d'); $('#stars').innerHTML = '<b></b>' + STAR.repeat(5); this.starEls = [...document.querySelectorAll('#stars svg')]; this.faces = {}; this.base = this.drawBase();
    $('#sheet .x').onclick = () => this.close(); $('#sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') this.close(); }); $('#dlg').addEventListener('pointerdown', () => this.advance());
  }
  set(k, el, prop, v) { if (this.c[k] === v) return false; this.c[k] = v; el[prop] = v; return true; }
  mode(m) { document.body.className = m; }

  /* ---------- map ---------- */
  drawBase() {
    const S = 560, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), X = (v) => v + 240; g.fillStyle = '#2a5560'; g.fillRect(0, 0, S, S); g.fillStyle = '#d9bf8e'; g.fillRect(X(217), X(-226), 45, 471); g.fillStyle = '#a9aca9'; g.fillRect(X(-226), X(-226), 443, 471); g.fillRect(X(217), X(-8), 90, 16); g.fillStyle = '#33363c'; g.fillRect(X(-217), X(-217), 434, 434);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { g.fillStyle = K[City.kindAt(City.cellC(i), City.cellC(j))] || '#777'; g.fillRect(X(City.cellC(i) - 22), X(City.cellC(j) - 22), 44, 44); } return c;
  }
  /** plot the city turned 45 degrees so "up" on the map is "up" on screen */
  paint(g, w, h, cx, cz, k, G, big) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2a5560'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.scale(k, k); g.rotate(Math.PI / 4); g.translate(-cx, -cz); g.drawImage(this.base, -240, -240);
    const s = 1 / k; if (G.route?.length) { g.strokeStyle = '#f5bd2b'; g.lineWidth = (big ? 5 : 8) * s; g.lineJoin = 'round'; g.beginPath(); G.route.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); }
    const dot = (x, z, r, col, t, ring) => { g.save(); g.translate(x, z); g.rotate(-Math.PI / 4); if (!big) { const a = (x - cx - (z - cz)) * Math.SQRT1_2, b = (x - cx + z - cz) * Math.SQRT1_2, L = Math.hypot(a, b), m = w / 2 / k - r * s * 1.1; if (L > m) { if (!ring) { g.restore(); return; } g.translate(a * (m / L - 1), b * (m / L - 1)); } } g.beginPath(); g.arc(0, 0, r * s, 0, TAU); g.fillStyle = col; g.fill(); g.lineWidth = 2.5 * s; g.strokeStyle = '#14100f'; g.stroke(); if (t) { g.fillStyle = '#14100f'; g.font = `400 ${r * 1.25 * s}px Anton,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, r * 0.06 * s); } g.restore(); };
    for (const b of G.blips()) dot(b.x, b.z, big ? (b.ring ? 32 : 25) : b.ring ? 13 : 9, b.c, b.t, b.ring); for (const c of G.sim.cars) if (c.siren && !c.dead) dot(c.x, c.z, big ? 14 : 8, Math.floor(G.sim.t * 4) % 2 ? '#ff4a3a' : '#5b9bff'); for (const p of G.sim.pickups) if (p.kind === 'item' && p.n.r > 1) dot(p.x, p.z, big ? 14 : 7, RARITY[p.n.r].c); for (const p of G.sim.peds) if (!p.dead && (p.mark || p.role === 'crew')) dot(p.x, p.z, 7, p.role === 'crew' ? '#8fd077' : '#ff5a46', '', p.role !== 'crew'); for (const c of G.sim.cars) if (!c.dead && c.mark) dot(c.x, c.z, 9, c.mark === true ? '#ff5a46' : c.mark, '', true);
    const F = G.sim.room ? G.outside : G.sim.focus(), P = G.sim.player; g.save(); g.translate(F.x, F.z); g.rotate(Math.PI - (P.car ? P.car.h : P.h)); g.scale(big ? s * 2 : s, big ? s * 2 : s); g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#14100f'; g.stroke(); g.restore();
  }

  /* ---------- HUD ---------- */
  layout(kind, weapon, near, armed) { // which buttons are on screen
    const key = [kind, weapon, near, armed].join(); if (this.c.lay === key) return; this.c.lay = key; const el = $('#btns');
    el.innerHTML = kind === 'car' ? btn('a boost', 'boost', 'boost', 'Boost') + btn('b', 'drift', 'drift', 'Drift') + btn('c', 'car', 'exit', 'Get out') + (armed ? btn('d fire', 'fire', 'gun', 'Fire') : '') : kind === 'foot' ? btn('a fire', 'fire', weapon === 'fists' ? 'fists' : 'gun', weapon === 'fists' ? 'Punch' : 'Fire') + btn('b', 'roll', 'roll', 'Roll') + (near ? btn('c drive', 'car', 'car', near) : '') + (armed ? btn('d', 'swap', 'swap', '<span id="am"></span>') : '') : '';
  }
  hud(G, dt) {
    const s = G.sim, P = s.player, c = this.c; this.shown = this.shown === undefined ? s.dirty : Math.abs(this.shown - s.dirty) < 2 ? s.dirty : this.shown + (s.dirty - this.shown) * Math.min(1, dt * 9); const d = $('#dirty'); this.set('dirty', d, 'textContent', money(this.shown)); if (s.dirty > (this.pd ?? 0) + 5) { d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump'); } this.pd = s.dirty; this.set('bank', $('#bank'), 'textContent', money(G.save.bank) + ' banked');
    if (c.st !== s.stars) { c.st = s.stars; this.starEls.forEach((e, i) => e.classList.toggle('on', i >= 5 - s.stars)); $('#stars b').textContent = s.stars ? '×' + G.mult() : ''; } this.set('evc', $('#stars'), 'className', s.stars && !s.seen ? 'evade' : '');
    this.set('hp', $('#bars .hp u').style, 'transform', `scaleX(${clamp(P.hp / P.maxHp, 0, 1).toFixed(2)})`); this.set('ar', $('#bars .ar u').style, 'transform', `scaleX(${clamp(P.armor / 100, 0, 1).toFixed(2)})`); this.set('arv', $('#bars .ar').style, 'visibility', P.armor > 0 ? '' : 'hidden');
    this.set('xp', $('#bars .xp u').style, 'transform', `scaleX(${clamp(G.save.xp / xpFor(G.save.lvl), 0, 1).toFixed(2)})`); const bust = s.busting > 0.06, ev = s.stars && s.evade > 0.01, m = $('#meter'); this.set('mc', m, 'className', bust ? 'on bust' : ev ? 'on' : ''); if (bust || ev) { this.set('mt', m.firstElementChild, 'textContent', bust ? 'Arrest' : 'Losing them'); this.set('mv', m.querySelector('u').style, 'transform', `scaleX(${(bust ? s.busting : s.evade).toFixed(2)})`); }
    const car = P.car ? null : s.room ? null : s.nearCar(), owner = car && (car.role === 'traffic' || car.role === 'cop' || (car.role === 'parked')); this.layout(P.car ? 'car' : 'foot', P.w, car ? (owner ? 'Steal' : 'Drive') : '', P.car ? P.w !== 'fists' && P.w !== 'launcher' : Object.keys(P.guns).length > 1);
    if (P.car) { const b = $('#btns .boost'); if (b) { b.style.setProperty('--n', s.nitro.toFixed(2)); b.classList.toggle('dim', s.nitro < 0.06); } } else { const a = $('#am'); if (a) this.setText(a, P.w === 'fists' ? 'Fists' : WEAPONS[P.w].name + ' ' + P.guns[P.w]); }
    this.mt = (this.mt || 0) - dt; if (this.mt <= 0) { this.mt = 0.05; const F = s.room ? G.outside : s.focus(); this.paint(this.mctx, 224, 224, F.x, F.z, P.car ? 0.95 : 1.25, G); this.set('dis', $('#district'), 'textContent', s.room ? G.roomName() : City.districtAt(F.x, F.z)); }
  }
  setText(el, t) { if (el.textContent !== t) el.textContent = t; }
  use(a) { const el = $('#use'), k = a ? a.label + '|' + (a.sub || '') + (a.no ? 1 : 0) : ''; if (this.c.use === k) return; this.c.use = k; el.className = a ? 'on' + (a.no ? ' no' : '') : ''; if (a) { el.textContent = a.label; if (a.sub) { const s = document.createElement('small'); s.textContent = a.sub; el.append(s); } } }
  /** a contact in your ear. Never pauses, never needs a tap. */
  call(id, name, text) { const el = $('#call'); el.querySelector('img').src = this.faces[id] || ''; el.querySelector('b').textContent = name; el.querySelector('span').textContent = text; el.className = 'on'; clearTimeout(this.ct); this.ct = setTimeout(() => (el.className = ''), 2200 + text.length * 42); }
  /** a line of street talk over somebody's head */
  say(p, t, secs = 2.6) { this.sp = p; this.st = secs; const el = $('#say'); el.textContent = t; el.className = 'on'; }
  sayAt(cam, dt) { if (!this.sp) return; this.st -= dt; const p = this.sp, el = $('#say'); if (this.st <= 0 || p.dead || p.gone || p.state === 'flee') { this.sp = null; el.className = ''; return; } const v = cam.position.clone().set(p.x, (p.y || 0) + 2.5, p.z).project(cam), w = el.offsetWidth / 2 + 8; el.style.transform = `translate(${clamp((v.x * 0.5 + 0.5) * innerWidth, w, innerWidth - w).toFixed(1)}px,${((0.5 - v.y * 0.5) * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; }
  objective(t) { this.set('obj', $('#obj span'), 'innerHTML', t || ''); }
  timer(v) { const el = $('#timer'); this.set('tm', el, 'textContent', v == null ? '' : `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`); this.set('tml', el, 'className', v != null && v < 10 ? 'low' : ''); }
  foe(name, k) { this.set('fo', $('#foe'), 'className', name ? 'on' : ''); if (name) { this.set('fn', $('#foe span'), 'textContent', name); this.set('fk', $('#foe u').style, 'transform', `scaleX(${clamp(k, 0, 1).toFixed(2)})`); } }
  tip(t, s = 4.5) { const el = $('#tip'); el.textContent = t; el.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => el.classList.remove('on'), s * 1000); }
  pop(t, n, cls = '') { const el = $('#pops'), d = document.createElement('div'); d.className = cls; d.textContent = t; if (cls.startsWith('#')) { d.className = 'loot'; d.style.color = cls; } if (n) { const b = document.createElement('b'); b.textContent = typeof n === 'number' ? '+' + money(n) : n; d.append(b); } el.append(d); while (el.children.length > 4) el.firstChild.remove(); setTimeout(() => d.remove(), 1500); }
  arrow(G, cam, T) { // chevron at the screen edge pointing to an off-screen target
    const el = $('#arrow'); if (!T || G.sim.room) { el.style.display = 'none'; return; } const w = innerWidth, h = innerHeight, v = cam.position.clone().set(T.x, 1, T.z).project(cam), F = G.sim.focus(), far = Math.hypot(T.x - F.x, T.z - F.z) > 60, x = far ? w / 2 + (T.x - F.x - T.z + F.z) * 1e3 : (v.x * 0.5 + 0.5) * w, y = far ? h / 2 + (T.x - F.x + T.z - F.z) * 820 : (0.5 - v.y * 0.5) * h, L = 34, R = w - 34, Tp = Math.min(h * 0.32, 232), B = h - Math.min(h * 0.32, 250); if (x > L && x < R && y > Tp - 40 && y < h - 30) { el.style.display = 'none'; return; }
    const cx = w / 2, cy = (Tp + B) / 2, dx = x - cx, dy = y - cy, k = Math.min((R - cx) / Math.abs(dx || 1), (B - cy) / Math.abs(dy || 1)); el.style.display = 'block'; el.style.transform = `translate(${cx + dx * k}px,${cy + dy * k}px)`; el.firstElementChild.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`; this.setText(el.lastElementChild, Math.round(Math.hypot(T.x - F.x, T.z - F.z)) + ' m');
  }

  /* ---------- dialogue ---------- */
  talk(who, lines, done) { this.q = { who, lines, i: -1, done }; $('#dlg').classList.add('on'); this.advance(true); }
  advance(force) { const q = this.q; if (!q || (!force && performance.now() - this.qt < 160)) return; if (!force && this.typing) { clearInterval(this.typing); this.typing = 0; $('#dlg p').textContent = q.lines[q.i]; this.qt = performance.now(); return; } this.qt = performance.now(); if (++q.i >= q.lines.length) { this.q = null; $('#dlg').classList.remove('on'); q.done?.(); return; } $('#dlg b').textContent = q.who.name; $('#dlg img').src = this.faces[q.who.id] || ''; const p = $('#dlg p'), t = q.lines[q.i]; let n = 0; p.textContent = ''; clearInterval(this.typing); this.typing = setInterval(() => { n += 2; p.textContent = t.slice(0, n); if (n >= t.length) { clearInterval(this.typing); this.typing = 0; } }, 22); }

  /* ---------- sheets ---------- */
  sheet(title, build, onClose) { this.build = build; this.onClose = onClose; $('#sheet h2').textContent = title; this.refresh(); $('#sheet .scroll').scrollTop = 0; $('#sheet').classList.add('on'); }
  refresh() { const s = $('#sheet .scroll'); s.replaceChildren(); this.build?.(s); }
  close() { if (!$('#sheet').classList.contains('on')) return; $('#sheet').classList.remove('on'); this.build = null; const f = this.onClose; this.onClose = null; f?.(); }
  get open() { return $('#sheet').classList.contains('on'); }
  row(to, name, sub, val, fn, cls = '') { const b = document.createElement('button'); b.className = 'row ' + cls; const l = document.createElement('span'), t = document.createElement('b'), s = document.createElement('small'), e = document.createElement('em'); t.textContent = name; s.textContent = sub || ''; l.append(t); if (sub) l.append(s); e.textContent = val ?? ''; b.append(l, e); if (fn) b.onclick = () => { fn(); if (this.build) this.refresh(); }; to.append(b); return b; }
  slider(to, name, v, fn) { const d = document.createElement('label'); d.className = 'row'; const b = document.createElement('b'), i = document.createElement('input'); b.textContent = name; i.type = 'range'; i.min = 0; i.max = 100; i.value = v * 100; i.style.touchAction = 'none'; i.oninput = () => fn(i.value / 100); d.append(b, i); to.append(d); }
  text(to, t) { const p = document.createElement('p'); p.textContent = t; to.append(p); }
  big(t, sub, cls, btns = [], secs = 2.6) { const el = $('#big'); clearTimeout(this.bt); el.className = 'on ' + cls; const b = el.querySelector('b'); b.textContent = t; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; el.querySelector('span').textContent = sub || ''; const d = el.querySelector('div'); d.replaceChildren(...btns.map(([l, f, alt]) => { const q = document.createElement('button'); q.className = 'btn' + (alt ? ' alt' : ''); q.textContent = l; q.onclick = () => { this.unbig(); f(); }; return q; })); if (!btns.length) this.bt = setTimeout(() => this.unbig(), secs * 1000); }
  unbig() { $('#big').className = ''; }
  fade(on) { $('#fade').classList.toggle('on', on); return new Promise((r) => setTimeout(r, 300)); }
  progress(k) { $('#load u').style.transform = `scaleX(${k})`; }
}
