// Keyboard and mouse. WASD moves and drives, the mouse aims at whatever is under it, and every other key does the one thing the
// screen says next to it. The same city, the same rules: this only fills in the frame of input that touch.js would have, sizes
// the interface for a big screen, and lets the keyboard walk through every menu. Touch the screen and it all steps aside.
import * as THREE from 'three';
import { clamp, dist, view, S2 } from './util.js';

const $ = (q) => document.querySelector(q), _v = new THREE.Vector3(), now = () => performance.now();
/** what every key does: name for the list, first key, second key. The first one can be changed */
export const KEYS = {
  up: ['Up, or gas', 'KeyW', 'ArrowUp'], down: ['Down, or brake', 'KeyS', 'ArrowDown'], left: ['Left', 'KeyA', 'ArrowLeft'], right: ['Right', 'KeyD', 'ArrowRight'],
  dash: ['Sprint, or boost', 'ShiftLeft', 'ShiftRight'], roll: ['Dodge, or handbrake', 'Space'], use: ['Do what the sign says', 'KeyE'], car: ['Get in, get out', 'KeyF'],
  rob: ['Rob', 'KeyR'], threat: ['Threaten, warn, check', 'KeyT'], grab: ['Grab', 'KeyC'], leg: ['Kneecap, hurt', 'KeyV'], exec: ['Execute', 'KeyX'], free: ['Let go', 'KeyZ'],
  toss: ['Throw', 'KeyG'], rage: ['Rampage', 'KeyQ'], drugs: ['Pockets', 'KeyH'], phone: ['Phone', 'Tab', 'KeyP'], bag: ['Bag', 'KeyI'], map: ['Map and settings', 'KeyM'], goals: ['What to do', 'KeyJ'], radio: ['Next station', 'KeyN'], near: ['Camera', 'KeyB'],
};
/** which key belongs to which button of the arc round a person */
export const ARCKEY = { car: 'car', trunk: 'car', rob: 'rob', threat: 'threat', warn: 'threat', slap: 'threat', check: 'threat', grab: 'grab', ko: 'leg', leg: 'leg', snap: 'leg', hurt: 'leg', exec: 'exec', finish: 'exec', blow: 'exec', bust: 'exec', free: 'free', spare: 'free', go: 'free' };
export const GUNS = ['fists', 'pistol', 'smg', 'shotgun', 'launcher'];
const NAMES = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', Tab: 'Tab', Enter: 'Enter', Backspace: 'Back', CapsLock: 'Caps', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', fire: 'Click', eye: 'Right click', Backquote: '`', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']' };
/** the same advice for people with a mouse */
export const HINTS = {
  move: 'WASD to walk. Aim with the mouse, click to hit or shoot.', tap: 'F takes a car. The other keys show up next to what they do.', gun: 'Click to shoot, or keep it held. The wheel changes guns.', car: 'W is gas, S is brake, A and D steer. Hold Shift to boost.', drive: 'W is gas, S is brake, A and D steer.', drift: 'Hold Space in a corner to slide. Drifts and near misses refill your boost.',
  duck: 'Containers stop bullets. Shoot, dodge with Space, move.', rage: 'Press Q: faster, harder, tougher, and free bullets for seven seconds.', flick: 'Space dodges. Do it as the red line lights up.', ankle: 'Press Space to roll free.', toss: 'Hold G to pick a spot. Let go to throw.', dope: 'Press H for your pockets. Take it, or throw it at somebody.', eyes: "Click the part you want to hit. You won't see the others coming.",
  cover: 'You are in cover. Click to lean out and shoot. Move to leave it.', point: 'Your gun is on them. Pick a key, or click again to shoot.', fists: 'Watch the arm. Step back or press Space when it swings, then hit.',
  dial: 'Click when the needle crosses the gold.', sniper: 'Sniper! Walk towards the red line to hide behind them.', street: 'People want what you carry. Stand still and press E to sell.', street2: 'Not sure about somebody? Press T to check them before you sell. Cops are bad liars.', sting: 'That was a cop. Next time press T first and listen to the answer.', stick: 'Hand it over with E, or shoot first. Drop them and you keep everything.', order: 'Somebody wants a delivery. Press Tab and open Burner.', lvl: 'Level up! Press Tab whenever you like and pick a skill.', loot: 'Loot picks itself up, and you wear the best automatically. Press I to see it.', siege: "They won't shoot while you hold somebody. Press E to negotiate and name your price.",
};
const SWAP = [[/Press and hold (on )?a spot,? (then|and) let go/g, 'Hold G, aim, let go'], [/then press and hold a spot/g, 'then hold G to throw it'], [/Press and hold a spot\. Let go to throw/g, 'Hold G to aim it. Let go to throw'], [/\bTap yourself\b/g, 'Press H'], [/tap CHECK/g, 'press T'], [/Tap CHECK/g, 'Press T'], [/\bTap\b/g, 'Click'], [/\btap\b/g, 'click'], [/\btaps\b/g, 'clicks'], [/another phone/g, 'another device'], [/the other phone/g, 'the other device']];

export class PC {
  constructor(G) {
    this.G = G; this.fine = matchMedia('(any-pointer:fine)').matches; this.desk = matchMedia('(pointer:fine) and (hover:hover)').matches; this.on = false; this.held = new Set(); this.hit = new Set(); this.mx = innerWidth / 2; this.my = innerHeight / 2; this.lmb = this.rmb = false; this.click = 0; this.turn = 0; this.rev = 0; this.seen = -1e9; this.hot = null; this.at = -1; this.showT = 0;
    addEventListener('keydown', (e) => this.key(e)); addEventListener('keyup', (e) => { this.held.delete(e.code); if (e.key === 'Meta') this.held.clear(); });
    addEventListener('pointermove', (e) => { if (!this.mouse(e)) return; this.mx = e.clientX; this.my = e.clientY; this.seen = now(); document.documentElement.classList.remove('kb'); }, true);
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.use(false); else if (this.mouse(e)) { this.mx = e.clientX; this.my = e.clientY; } }, true);
    addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') return; setTimeout(() => { const a = document.activeElement; if (a?.tagName === 'BUTTON' && !document.documentElement.classList.contains('kb')) a.blur(); }); }, true);
    // mouse events, because a second button pressed while the first is down is not a new pointer
    addEventListener('mousedown', (e) => { if (!this.on) return; const k = e.target.closest?.('#btns p')?.dataset.k; if (e.button === 1 || k || e.target.id === 'zone') e.preventDefault(); if (this.G.m !== 'play') return; if (k) { if (k === 'fire') this.shot = true; else if (k === 'eye') this.turn = 1; else this.hit.add(this.bind(k)); } else if (e.target.id === 'zone') this.press(e.button); }); addEventListener('mouseup', (e) => this.free(e.button));
    addEventListener('wheel', (e) => this.wheel(e), { passive: false }); addEventListener('blur', () => { this.clear(); if (this.on && G.m === 'play' && !G.test) G.menu(); });
    navigator.keyboard?.getLayoutMap?.().then((m) => { this.map = m; this.rev++; }).catch(() => 0); document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) navigator.keyboard?.lock?.(['Escape']).catch(() => 0); G.ui.open && G.ui.refresh(); });
    if (this.desk) this.use(true);
  }
  mouse(e) { if (e.pointerType !== 'mouse' || !this.fine) return false; this.use(true); return true; }
  /** hand the game over to the keyboard, or back to the thumbs */
  use(on) { if (this.on === on) return; this.on = on; this.clear(); document.documentElement.classList.toggle('pc', on); this.G.input?.release(); this.rev++; this.fit(); this.G.ui.refit(); if (this.G.sim) this.G.quality(); }
  /** one size for everything: a 4K screen shows the same interface as a laptop, only sharper */
  fit() { const S = this.G.save?.set || {}; view.s = this.on ? clamp(Math.min(innerWidth / 1400, innerHeight / 830), 1, 4) * [0.85, 1, 1.18][S.ui ?? 1] : 1; if (view.s < 1 && innerHeight < 900) view.s = 1; document.documentElement.style.setProperty('--s', view.s.toFixed(4)); if (this.on) this.cursor(); }
  /** a real mouse pointer, so it never lags behind your hand */
  cursor() {
    const n = clamp(Math.round(38 * view.s), 32, 96), pic = (c, k) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 40 40"><g fill="none" stroke-linecap="round"><g stroke="#14100f" stroke-width="5.500" opacity=".75">${k}</g><g stroke="${c}" stroke-width="2.600">${k}</g></g><circle cx="20" cy="20" r="2.600" fill="${c}" stroke="#14100f"/></svg>`)}") ${n >> 1} ${n >> 1}, crosshair`, st = document.documentElement.style;
    st.setProperty('--cur', pic('#fff', '<path d="M20 5v7M20 28v7M5 20h7M28 20h7"/>')); st.setProperty('--curf', pic('#ff4a36', '<path d="M20 5v7M20 28v7M5 20h7M28 20h7"/><circle cx="20" cy="20" r="11"/>'));
  }
  clear() { this.held.clear(); this.hit.clear(); this.lmb = this.rmb = false; this.click = this.turn = 0; this.aimT = null; }
  /** the words on screen, for whoever has no glass to tap */
  words(t) { if (!this.on || !t) return t; for (const [a, b] of SWAP) t = t.replace(a, b); return t; }

  /* ---------- keys and their names ---------- */
  bind(k) { return this.G.save.set.keys?.[k] || KEYS[k]?.[1]; }
  is(k) { return this.held.has(this.bind(k)) || (!!KEYS[k][2] && this.held.has(KEYS[k][2])); }
  /** pressed since the last frame, however briefly */
  tapped(k) { return this.hit.has(this.bind(k)) || (!!KEYS[k][2] && this.hit.has(KEYS[k][2])); }
  name(k) { const c = KEYS[k] ? this.bind(k) : k; return NAMES[c] || this.map?.get(c)?.toUpperCase() || c.replace(/^(Key|Digit|Numpad)/, ''); }
  /** give an action a new key. Whatever had it before gets the old one, so nothing is ever left without */
  rebind(k, code) { const S = this.G.save.set, was = this.bind(k), K = (S.keys = { ...S.keys }); for (const q in KEYS) if (q !== k && this.bind(q) === code) K[q] = was; K[k] = code; for (const q in K) if (K[q] === KEYS[q][1]) delete K[q]; this.rev++; this.G.store(); }

  key(e) {
    if (!e.code || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return; const G = this.G, T = e.target, typing = T.tagName === 'TEXTAREA' || (T.tagName === 'INPUT' && T.type !== 'range'); if (typing && e.code !== 'Escape') return; if (/^(F\d+|Meta|Control|Alt|Audio|Media)/.test(e.code)) return; if (!G.input) return;
    if (!this.on) { if (!this.fine && !['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) return; this.use(true); } this.seen = now(); G.audio.ac && G.audio.unlock();
    if (this.ask) { e.preventDefault(); if (e.code !== 'Escape' && !/^Digit[1-5]$/.test(e.code)) this.rebind(this.ask, e.code); this.ask = null; G.audio.ui(); G.ui.refresh(); return; }
    e.preventDefault(); if (G.m !== 'play') { this.menu(e); return; } this.held.add(e.code); if (e.repeat) return; this.hit.add(e.code);
    if (e.code === 'Escape') { this.hit.clear(); if (G.eye.on) G.eye.stop(); else G.menu(); return; } const f = { phone: () => G.phone(), bag: () => G.phone('Bag'), map: () => G.menu(), goals: () => G.turf.fight || G.track.sheet(), drugs: () => G.drugs.sheet() || G.pop('Your pockets are empty', null, 'bad') }; for (const k in f) if (this.tapped(k)) { this.hit.clear(); this.held.clear(); G.eye.stop(); f[k](); return; }
    if (this.tapped('near')) { const T2 = G.save.set; T2.zoom = ((T2.zoom || 0) + 1) % 3; G.pop(`Camera: ${['normal', 'far', 'close'][T2.zoom]}`); } if (this.tapped('radio') && G.sim.player.car) G.audio.nextStation(); const n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code); if (n) this.wield(GUNS[n[1] - 1]);
  }
  /** the mouse on the street. Input.js asks first, so a click never also counts as a finger */
  down(e) { return this.on && e.pointerType === 'mouse'; }
  press(b) { this.seen = now(); if (b === 0) { if (!this.lmb) this.click = now(); this.lmb = true; this.shot = true; } else if (b === 2 && !this.rmb) { this.rmb = true; this.rt = now(); this.turn = 1; } else if (b === 1) this.hit.add(this.bind('rage')); }
  free(b) { if (b === 0) this.lmb = false; else if (b === 2 && this.rmb) { this.rmb = false; if (now() - this.rt > 260) this.turn = -1; } }
  wheel(e) {
    if (e.ctrlKey) return e.preventDefault(); if (!this.on) return; const G = this.G, q = e.target.closest?.('.cats,.have,.tabs'); if (q) { q.scrollLeft += e.deltaY + e.deltaX; return; } if (G.shop.on && e.target.closest?.('.view')) { G.shop.stage.to[2] = clamp(G.shop.stage.to[2] * (e.deltaY > 0 ? 1.12 : 0.89), 0.5, 1.5); G.shop.stage.live = 0.6; return; }
    if (G.m === 'table' && !e.target.closest?.('.help')) { if (now() - (this.wt || 0) > 90) { this.wt = now(); G.tables.betE.classList.contains('off') || G.tables.busy || G.tables.step(e.deltaY < 0 ? 1 : -1); } return; }
    if (G.m !== 'play' || Math.abs(e.deltaY) < 1 || now() - (this.wt || 0) < 90) return; this.wt = now(); this.seen = now(); const L = this.owned; this.wield(L[(L.indexOf(G.sim.player.w) + (e.deltaY > 0 ? 1 : -1) + L.length) % L.length]);
  }
  get owned() { const g = this.G.sim.player.guns; return GUNS.filter((k) => k === 'fists' || g[k] > 0); }
  /** pick a gun, and show the others for a moment */
  wield(k) { const G = this.G, P = G.sim.player; if (P.dead || G.eye.on) return; this.showT = 2; if (k !== 'fists' && !(P.guns[k] > 0)) { G.audio.click(); return; } if (P.w !== k) { P.w = k; P.aimT = 0; G.audio.click(); } G.pin = k; }

  /* ---------- one frame of play ---------- */
  /** true while somebody is at the keyboard, so the picture stays quick */
  get live() { return this.on && (this.held.size > 0 || this.lmb || this.rmb || now() - this.seen < 2500); }
  /** the spot in the city under the pointer, at the height bullets fly */
  spot(y = 1.1) { const cam = this.G.gfx.camera; _v.set(this.mx / innerWidth * 2 - 1, 1 - this.my / innerHeight * 2, 0.5).unproject(cam).sub(cam.position); const k = (y - cam.position.y) / _v.y; return { x: cam.position.x + _v.x * k, z: cam.position.z + _v.z * k }; }
  /** who is under the pointer. Enemies are easier to hit than strangers */
  over() {
    const G = this.G, s = G.sim, P = s.player, cam = G.gfx.camera, px = innerHeight / (G.cam.H || 20); let b = null, bd = 1; const at = (o, up, r, foe) => { _v.set(o.x, (o.y || 0) + up, o.z).project(cam); const dx = ((_v.x + 1) / 2 * innerWidth - this.mx) / (r * px), dy = ((1 - _v.y) / 2 * innerHeight - this.my) / ((r + 0.35) * px), d = Math.hypot(dx, dy) * (foe ? 0.7 : 1); if (d < bd) { bd = d; b = { o, foe }; } };
    if (s.room && !s.live && !s.room.shop) return null; for (const p of s.peds) if (!p.dead && !p.gone && !p.room === !s.room && p !== P.host && p.role !== 'crew' && p.role !== 'npc' && p.role !== 'host' && s.inView(p.x, p.z, 0.5)) { const foe = s.isFoe(p); at(p, 0.95, foe ? 0.95 : 0.6, foe); }
    if (!s.room) for (const c of s.cars) if (!c.dead && c !== P.car && (c.target || (c.role === 'cop' && c.crew && s.stars > 1)) && s.inView(c.x, c.z, 2)) at(c, 0.7, c.model.hl * 0.8, true); return b;
  }
  /** fill in the frame: called right after input.poll(), which has nothing to say while no finger is down */
  poll(I) {
    const G = this.G, s = G.sim, P = s.player, H = this.hit, E = G.eye; this.showT = Math.max(0, this.showT - (G.dt || 0.016)); I.stickMode = true; I.dash = false; I.cone = undefined; if (G.m !== 'play') { this.clear(); return; }
    const x = this.is('right') - this.is('left'), y = this.is('down') - this.is('up'), l = Math.hypot(x, y); this.hot = this.over(); const foe = !!this.hot?.foe; if (foe !== this.red) { this.red = foe; document.documentElement.classList.toggle('foe', foe); }
    // the streets run corner to corner, so two keys together point exactly along one
    if (P.car && G.save.set.drive !== 'point') { I.stickMode = false; I.mag = 0; I.thr = -y; I.steer = -x; if (y > 0 && P.car.vf < -0.5) I.steer = -x; } else if (l) { I.mag = 1; I.wx = (x + y) / l * S2; I.wz = (y - x) / l * S2; I.run = true; }
    I.hb = !!P.car && this.is('roll'); I.boost = !!P.car && this.is('dash'); I.dash = !P.car && this.is('dash') && !this.lmb; I.roll = !P.car && this.tapped('roll'); I.enter = this.tapped('car'); I.use = I.use || this.tapped('use'); I.rage = this.tapped('rage'); I.swap = false;
    const T = this.spot((P.y || 0) + 1.1), F = s.focus(); I.auto = false; I.aimAng = Math.atan2(T.x - F.x, T.z - F.z); const main = E.on ? null : G.heist.main, arc = G.ui.arcNow || [];
    if (this.shot || this.lmb) { if (E.on) { if (this.shot) I.tap = { x: this.mx, y: this.my }; } else if (main) { if (this.shot && main[1].startsWith('k:')) I.pick = main[1].slice(2); } else { I.fire = true; I.hold = this.lmb; I.up = P.w === 'launcher' && !!this.shot; } } this.shot = false;
    if (G.heist.H?.dial && this.tapped('roll')) { I.pick = 'dial'; I.roll = false; }
    if (!E.on && !main?.[1]?.includes('dial')) for (const k of arc) if (k !== 'car' && k !== 'trunk' && this.tapped(ARCKEY[k])) { I.pick = k; break; }
    if (this.turn > 0 && !E.on) { if (this.hot?.foe && E.can(this.hot.o)) G.foe = this.hot.o; if (E.ready()) I.eye = true; else if (P.w === 'fists' || !G.foe) G.audio.click(); else { G.audio.click(); if (E.k < 0.3) G.pop('Focus is still filling', null, 'bad'); } } else if (E.on && (this.turn || this.tapped('roll') || this.tapped('car'))) I.eye = true; this.turn = 0;
    if (G.input.lob && !E.on) { const p = { x: this.mx, y: this.my }; if (this.is('toss')) { I.lob = { ...p, k: 1 }; this.aimT = p; } else if (this.aimT) { I.toss = this.tapped('toss') || this.aimT ? p : null; this.aimT = null; } } else { this.aimT = null; if (this.tapped('toss') && !G.toss.left) { G.audio.click(); G.pop('Nothing to throw', null, 'bad'); } } H.clear();
  }
  /** where thumbs get help, a mouse gets precision: what you point at is what you hit, and nothing shoots by itself */
  assist(I) {
    const G = this.G, s = G.sim, P = s.player, h = this.hot; s.only = false; P.hunt = null; G.hunt = G.errand = null; if (P.dead || s.locked) return; const best = () => ['smg', 'pistol', 'shotgun'].find((g) => P.guns[g] > 0);
    if (P.w !== 'fists' && !(P.guns[P.w] > 0) && !(s.rageT > 0)) { const g = best(); G.pin = null; P.w = g || 'fists'; this.showT = 2; } if (!I.fire) return;
    if (h?.foe && P.w === 'fists' && G.pin !== 'fists' && best() && h.o.role !== 'ped' && dist(P.x, P.z, h.o.x, h.o.z) > 2.6 && !(s.shy && h.o.role === 'cop')) { P.w = best(); this.showT = 2; }
    if (h && s.los(P.x, P.z, h.o.x, h.o.z) && (P.w !== 'fists' || dist(P.x, P.z, h.o.x, h.o.z) < 3.2)) { P.hunt = h.o; I.auto = true; } else { s.only = true; I.cone = 0.11; }
  }
  /** the camera looks a little further the way you point */
  lean(wide, tall) { if (!this.on || this.G.m !== 'play' || this.G.eye.on) return [0, 0]; const f = (v) => Math.sign(v) * Math.max(0, Math.abs(clamp(v, -1, 1)) - 0.12) / 0.88, k = this.G.sim.player.car ? 0.06 : 0.16; return [f(this.mx / innerWidth * 2 - 1) * wide * k, f(this.my / innerHeight * 2 - 1) * tall * k * 1.2]; }

  /* ---------- menus ---------- */
  /** the screen on top right now */
  get root() { const on = (q) => { const e = $(q); return e?.classList.contains('on') ? e : null; }, B = on('#big'); if (B && B.querySelector('button')) return B; return on('#cine') || on('#dlg') || on('#mini') || on('#table') || on('#lab') || (this.G.ui.open ? $('#sheet') : null) || on('#shop') || (this.G.m === 'title' ? $('#title') : null); }
  items(R) { return [...R.querySelectorAll('button,input,textarea')].filter((e) => !e.disabled && e.offsetWidth > 0 && getComputedStyle(e).visibility !== 'hidden'); }
  press1(e) { if (!e) return; if (e.onpointerdown) e.onpointerdown(new PointerEvent('pointerdown', { cancelable: true })); else e.click(); }
  menu(e) {
    const G = this.G, R = this.root, c = e.code, ok = c === 'Enter' || c === 'NumpadEnter' || c === 'Space' || c === this.bind('use'), n = /^(?:Digit|Numpad)([1-9])$/.exec(c), id = R?.id; if (!R) return; const cur = R.contains(document.activeElement) && document.activeElement !== document.body ? document.activeElement : null, kb = document.documentElement.classList;
    if (id === 'cine') { if (c === 'Escape') { if (!e.repeat) G.ui.onSkip?.(); return; } if (n && G.ui.choose) { if (G.ui.opts[n[1] - 1]) G.ui.choose?.(n[1] - 1); return; } if (ok && !G.ui.choose) { if (!e.repeat) G.ui.say1?.(); return; } }
    if (id === 'dlg') { if ((ok || c === 'Escape') && !e.repeat) G.ui.advance(); return; }
    if (c === 'Escape' || (c === this.bind('phone') && id === 'sheet') || (c === this.bind('map') && id === 'sheet') || (c === this.bind('goals') && id === 'sheet')) { if (e.repeat) return; if (id === 'big') return; if (id === 'title') return; if (id === 'sheet') { const b = $('#sheet .bk'); if (c === 'Escape' && !b.hidden) b.click(); else G.ui.close(); } else if (id === 'table' && $('#table .help.on')) G.tables.help(false); else if (id === 'mini') $('#mini .x')?.click(); else R.querySelector('.x')?.click(); return; }
    if (id === 'mini') { if (n) { const L = R.querySelectorAll('.holes button'); this.press1(L[[7, 8, 9, 4, 5, 6, 1, 2, 3].indexOf(+n[1])]); if (L.length) return; } if (ok && !e.repeat && !cur) return this.press1(R.querySelector('.go')); }
    if (id === 'table') { if (n && !e.repeat) return $('#table .acts').children[n[1] - 1]?.click(); if (ok && !cur && !e.repeat) { if (G.tables.busy) { G.tables.speed = 4; return; } const A = $('#table .acts'); return (A.querySelector('.go:not(:disabled)') || A.querySelector('button:not(:disabled)'))?.click(); } if (c === 'Minus' || c === 'Equal' || c === 'NumpadAdd' || c === 'NumpadSubtract') { if (!G.tables.busy && !G.tables.betE.classList.contains('off')) G.tables.step(/Equal|Add/.test(c) ? 1 : -1); return; } }
    if (id === 'big' && n) return R.querySelectorAll('button')[n[1] - 1]?.click(); const L = this.items(R); if (!L.length) return;
    if (ok) { if (e.repeat) return; const t = cur || (id === 'big' || id === 'title' ? L[0] : null); if (!t) return; if (t.tagName === 'INPUT') return; const i = L.indexOf(t); this.at = i; this.press1(t); requestAnimationFrame(() => { const R2 = this.root; if (!R2 || R2.id !== id || R2.contains(document.activeElement)) return; if (!kb.contains('kb')) return; const L2 = this.items(R2); L2[clamp(i, 0, L2.length - 1)]?.focus({ preventScroll: true }); }); return; }
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c] || (c === this.bind('up') ? [0, -1] : c === this.bind('down') ? [0, 1] : c === this.bind('left') ? [-1, 0] : c === this.bind('right') ? [1, 0] : c === 'Tab' ? [0, e.shiftKey ? -1 : 1] : null); if (!d) { if (id === 'sheet' && (c === 'PageDown' || c === 'PageUp')) $('#sheet .scroll').scrollTop += (c === 'PageDown' ? 1 : -1) * 400; return; } kb.add('kb');
    if (cur?.type === 'range' && d[0]) { cur.value = +cur.value + d[0] * 5; cur.dispatchEvent(new Event('input')); return; } let t = null; if (!cur) { const body = L.filter((q) => !q.closest('header') && !q.classList.contains('skip')); t = body[0] || L[0]; } else { const a = cur.getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2; let bs = 1e9; for (const q of L) { if (q === cur) continue; const r = q.getBoundingClientRect(), dx = (r.left + r.right) / 2 - ax, dy = (r.top + r.bottom) / 2 - ay, m = dx * d[0] + dy * d[1]; if (m < 6) continue; const gap = d[0] ? Math.max(0, Math.abs(dy) - (a.height + r.height) / 2 + 4) : Math.max(0, Math.abs(dx) - (a.width + r.width) / 2 + 4), k = m + gap * 3 + (d[0] ? Math.abs(dy) : Math.abs(dx)) * 0.25; if (k < bs) { bs = k; t = q; } } }
    if (t) { t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); G.audio.ui(); }
  }

  /* ---------- settings ---------- */
  full() { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => this.G.ui.tip("Your browser won't allow it here. Try F11.", 4)); }
  /** the list of keys. Pick one, press another */
  sheet() {
    const G = this.G, ui = G.ui; ui.sheet('Keys', (b) => {
      const g = document.createElement('div'); g.className = 'keys'; b.append(g); const add = (k, n, c, fn) => { const q = document.createElement('button'); q.className = 'row' + (this.ask === k && fn ? ' ask' : ''); const t = document.createElement('b'), e = document.createElement('kbd'); t.textContent = n; e.textContent = this.ask === k && fn ? 'Press a key' : c; q.append(t, e); if (fn) q.onclick = fn; else q.disabled = true; g.append(q); };
      add('fire', 'Hit, or shoot', 'Click'); add('eye', 'Focus: slow time, pick a part', 'Right click'); add('w', 'Change gun', 'Wheel, 1 to 5'); for (const k in KEYS) add(k, KEYS[k][0], this.name(k), () => { this.ask = k; G.audio.ui(); ui.refresh(); }); ui.row(b, 'Put them all back', '', '', () => { delete G.save.set.keys; this.rev++; G.store(); G.audio.ui(); });
    }, () => { this.ask = null; G.mode('play'); }, { cls: 'big', back: () => { this.ask = null; ui.onClose = null; G.menu(); } });
  }
  /** the rows only a computer needs, in place of the ones about thumbs */
  rows(b) {
    const G = this.G, T = G.save.set, ui = G.ui; ui.row(b, 'Keys', 'See them all, or change them', '›', () => { ui.build = null; this.sheet(); }); ui.row(b, 'Driving', T.drive === 'point' ? 'WASD points where you want to go' : 'W gas, S brake, A and D steer', T.drive === 'point' ? 'Point' : 'Steer', () => { T.drive = T.drive === 'point' ? 'steer' : 'point'; }); if (document.fullscreenEnabled) ui.row(b, 'Full screen', '', document.fullscreenElement ? 'On' : 'Off', () => this.full()); ui.row(b, 'Interface size', '', ['Small', 'Normal', 'Large'][T.ui ?? 1], () => { T.ui = ((T.ui ?? 1) + 1) % 3; this.fit(); ui.refit(); });
  }
}
