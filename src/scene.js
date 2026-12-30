// Cutscenes and face-to-face talks: a small film set with its own lights and camera, in front of a soft picture of wherever you are standing.
import * as THREE from 'three';
import { U } from './gfx.js';
import { look } from './city.js';
import { getCast, hasCast, Star } from './cast.js';
import { clamp, damp, lerp, rnd } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** key, fill sky, fill ground, two edge lights: one mood per place */
const LIGHT = {
  threads: [0xffe0d0, 0xc090a8, 0x4a2838, 0xff7ad0, 0xffcf6a], motors: [0xfff0dc, 0xa8b8d0, 0x3a3a44, 0xff5a4a, 0x5fb0ff],
  biz: [0xfff0dc, 0xb0b8c8, 0x4a4238, 0xffb05a, 0x7fd0ff],
  home: [0xffd8b0, 0xb09080, 0x4a3028, 0xff8f5a, 0x70b8ff],
  noodle: [0xffd0a0, 0xc07850, 0x4a2018, 0xff4a30, 0xffb060], club: [0xffc8dc, 0x7050a0, 0x201030, 0xff2f86, 0x2fd0ff], chop: [0xffd8a8, 0x7088a0, 0x3a2a1a, 0xff8a30, 0x60b0ff], day: [0xffe2bc, 0x9fc4e8, 0x6a5040, 0xfff0d8, 0x9fd0ff], night: [0xffc8a0, 0x4a5a90, 0x2a1a30, 0xff4f9a, 0x35b8ff], wreck: [0xffb080, 0x505a80, 0x30140c, 0xff5020, 0x4a80ff],
};
// width and height of the picture around the head (metres), how far round the camera stands, how far above the middle the face sits
const SHOTS = { close: [0.3, 0.35, 0.38, 0.12], mid: [0.42, 0.46, 0.48, 0.12], wide: [0.62, 0.66, 0.6, 0.1], tight: [0.235, 0.28, 0.3, 0.1], low: [0.52, 0.6, 0.34, 0.1, -0.3] };

// gap between your eyes, how far each leans in, head tilt, who does what with their hands, how the camera frames it
const DUO = {
  near: { gap: 0.17, up: 0.03, lean: [0.02, 0.04], tip: 0.05, her: 'neck', him: 'waist', mood: ['dreamy', 'smirk'], size: 0.4, width: 0.44, yaw: 1.5, lift: 0.08, sway: 0.004, spin: 0 },
  kiss: { gap: 0.03, up: 0.012, lean: [0.03, 0.04], tip: 0.36, her: 'neck', him: 'waist', mood: ['kiss', 'kiss'], size: 0.34, width: 0.38, yaw: 1.56, lift: 0.06, sway: 0.003, spin: 0.04 },
  dance: { gap: 0.16, up: 0.05, lean: [0.03, 0.04], tip: 0.1, her: 'neck', him: 'waist', mood: ['melt', 'warm'], size: 0.44, width: 0.5, yaw: 1.4, lift: 0.08, sway: 0.022, spin: 0.26 },
};
export class Scene {
  constructor(G) {
    this.G = G; this.on = false; this.t = 0; const s = this.scene = new THREE.Scene(), c = this.cam = new THREE.PerspectiveCamera(27, 1, 0.05, 30); this.exposure = 1.22; s.add(c); this.stars = {}; this.aim = V(0, 1, 0);
    this.key = new THREE.DirectionalLight(0xffffff, 2.7); this.key.castShadow = true; const sh = this.key.shadow; sh.mapSize.set(1024, 1024); Object.assign(sh.camera, { left: -0.55, right: 0.55, top: 0.55, bottom: -0.55, near: 0.5, far: 5 }); sh.bias = -0.0008; sh.normalBias = 0.006; sh.radius = 4;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 0.9); this.rims = [1, 2].map(() => new THREE.DirectionalLight(0xffffff, 2.4)); s.add(this.key, this.key.target, this.hemi, ...this.rims.flatMap((l) => [l, l.target]));
    this.back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ depthWrite: false, depthTest: false })); this.back.renderOrder = -10; this.back.position.z = -9; c.add(this.back); this.pics = {};
  }
  /* ---------- pictures of the world, thrown out of focus ---------- */
  /** at: {x,z,h} looking along h from eye height, or {room} */
  picture(key, at) {
    const G = this.G, g = G.gfx, r = g.renderer, asp = Math.max(0.75, innerWidth / innerHeight), w = 384, h = Math.round(w / asp); const T = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); const P = (this.pics[key] ||= { a: T(), b: T() }); if (P.a.height !== h) { P.a.setSize(w, h); P.b.setSize(w, h); }
    const rt = (this.raw ||= new THREE.WebGLRenderTarget(w * 2, h * 2, { type: THREE.HalfFloatType })); rt.setSize(w * 2, h * 2); const R = at.room ? G.rooms[at.room] : null, in0 = g.indoor, rooms = Object.values(G.rooms).filter((q) => q.group), vis = rooms.map((q) => q.group.visible), out = G.outdoors.map((o) => o.visible), hid = [], hide = (o) => { if (o?.visible) { o.visible = false; hid.push(o); } };
    if (R) { rooms.forEach((q) => (q.group.visible = q === R)); G.outdoors.forEach((o) => (o.visible = false)); g.indoor = R.light; } for (const p of [G.sim.player, ...G.sim.peds]) if ((at.hide || []).includes(p) || Math.hypot(p.x - at.x, p.z - at.z) < 2.6) hide(p.actor.root); for (const o of [G.halo, G.star, G.lockM, G.aimM, G.life?.ring, ...G.places.map((p) => p.mk)]) hide(o);
    const cam = (this.eye ||= new THREE.PerspectiveCamera(44, 1, 0.3, 170)); cam.aspect = w / h; cam.updateProjectionMatrix(); const y = (R ? 0 : at.y || 0) + (at.up || 1.55); cam.position.set(at.x, y, at.z); cam.lookAt(at.x + Math.sin(at.h) * 10, y + (at.tilt ?? 0.5), at.z + Math.cos(at.h) * 10); cam.updateMatrixWorld(); const cut = U.uCut.value, sp = g.shadowSpan; U.uCut.value = U.uWin.value.w = 0; g.shadowSpan = R ? 12 : 40; g.update(0, V(at.x + Math.sin(at.h) * 12, 1, at.z + Math.cos(at.h) * 12)); if (!R) look(at.x + Math.sin(at.h) * 70, at.z + Math.cos(at.h) * 70, 80, 80, g.sunDir); const bg = g.scene.background.clone(); if (!R) g.scene.background.copy(g.hemi.color).multiplyScalar(lerp(0.9, 0.12, U.uNight.value));
    r.autoClear = true; r.setRenderTarget(rt); r.render(g.scene, cam); r.autoClear = false; let src = rt, dst = P.a; const d = g.mDown.uniforms; d.uThr.value = 0; for (const k of at.sharp ? [0.5] : [0.5, 1.5, 2.5, 3.5, 4.5, 3.5]) { d.t.value = src.texture; d.uPx.value.set(k / w, k / h); g.pass(g.mDown, dst); src = dst; dst = dst === P.a ? P.b : P.a; } P.map = src.texture; P.k = g.exposure * (at.k || 1) / this.exposure * 0.92; P.asp = asp; P.env = g.scene.environment;
    g.scene.background.copy(bg); U.uCut.value = cut; g.shadowSpan = sp; if (R) { rooms.forEach((q, i) => (q.group.visible = vis[i])); G.outdoors.forEach((o, i) => (o.visible = out[i])); g.indoor = in0; } for (const o of hid) o.visible = true; r.setRenderTarget(null); return P;
  }
  /* ---------- the set ---------- */
  light(k) { const L = LIGHT[k] || LIGHT.day; this.mood = L; this.key.color.set(L[0]); this.hemi.color.set(L[1]); this.hemi.groundColor.set(L[2]); this.rims[0].color.set(L[3]); this.rims[1].color.set(L[4]); this.key.intensity = k === 'day' ? 3.1 : k === 'night' || k === 'club' || k === 'wreck' ? 4.3 : 3.3; this.hemi.intensity = k === 'day' ? 1.1 : k === 'night' || k === 'club' ? 1.35 : 0.95; this.rims[0].intensity = k === 'day' ? 1.8 : 3; this.rims[1].intensity = k === 'day' ? 1.5 : 2.4; }
  /** put people on their marks: `you` faces +z, `me` faces back */
  /** who: an actor from the street, a name from who.js or { outfit, look } */
  async star(slot, who, most = 6000) { const P = this.G.people, c = P.card(who); if (!c) return null; if (this.stars[slot]?.id === c.id) return this.stars[slot]; if (!hasCast(c.key)) await Promise.race([getCast(c.key), wait(most)]).catch(() => null); if (!hasCast(c.key)) return null; this.stars[slot]?.dispose(); const S = this.stars[slot] = new Star(P, c); S.root.rotation.y = slot === 'me' ? Math.PI : 0; S.root.position.z = slot === 'me' ? 1.2 : 0; S.root.visible = false; this.scene.add(S.root); return S; }
  /** point the camera at someone */
  shot(slot, kind = 'close', pic) {
    const S = this.stars[slot]; if (!S) { this.on = false; return; } for (const k in this.stars) this.stars[k].root.visible = k === slot; const P = this.pics[pic || slot]; if (P?.map) { this.back.visible = true; this.back.material.map = P.map; this.back.material.color.setScalar(P.k); this.back.material.needsUpdate = true; this.pic = P; if (P.env) { this.scene.environment = P.env; this.scene.environmentIntensity = 0.5; } } else this.back.visible = false;
    this.cur = { S, slot, K: SHOTS[kind] || SHOTS.close, t: 0, side: 1, drift: rnd() < 0.5 ? 1 : -1 }; this.on = true; const m = slot === 'me' ? -1 : 1, h = S.head[1] + 0.05, z = S.root.position.z; this.key.position.set(1.15, h + 0.75, z + m * 1.25); this.key.target.position.set(0, h - 0.06, z); this.rims[0].position.set(-1.4, h + 0.5, z - m * 1.1); this.rims[1].position.set(1.5, h + 0.2, z - m * 1.2); for (const l of this.rims) l.target.position.set(0, h, z); this.update(0);
  }
  /** both of you in one picture, seen from the side. kind: 'near' (about to), 'kiss', 'dance' */
  duo(kind, pic = 'you') {
    const A = this.stars.you, B = this.stars.me; if (!A || !B) return; const D = DUO[kind] || DUO.near, P = this.pics[pic]; A.root.visible = B.root.visible = true; if (P?.map) { this.back.visible = true; this.back.material.map = P.map; this.back.material.color.setScalar(P.k); this.back.material.needsUpdate = true; this.pic = P; if (P.env) { this.scene.environment = P.env; this.scene.environmentIntensity = 0.5; } }
    const same = this.cur?.duo; this.cur = { duo: true, D, t: same ? this.cur.t : 0, S: A, slot: 'you', gap: same ? this.cur.gap : D.gap + 0.12, turn: same ? this.cur.turn : 0, K: SHOTS.mid, drift: 1 }; this.on = true; A.pose = D.her; B.pose = D.him; A.mood = D.mood[0]; B.mood = D.mood[1]; A.tip = D.tip; B.tip = D.tip; A.lean = D.lean[0]; B.lean = D.lean[1]; if (!same) { A.root.position.set(0, 0, -0.2); A.root.rotation.y = 0; B.root.position.set(0, 0, 0.2); B.root.rotation.y = Math.PI; A.update(0); B.update(0); } const h = A.head[1] + 0.05, z = D.gap / 2; this.key.position.set(1.5, h + 0.7, z + 0.5); this.key.target.position.set(0, h - 0.06, z); this.rims[0].position.set(-1.3, h + 0.5, z - 1.1); this.rims[1].position.set(-1.1, h + 0.35, z + 1.3); for (const l of this.rims) l.target.position.set(0, h, z); this.update(0);
  }
  /** let go of each other */
  apart() { for (const k in this.stars) { const S = this.stars[k]; S.tip = S.lean = 0; S.pose = 'stand'; S.root.rotation.y = k === 'me' ? Math.PI : 0; S.root.position.set(0, 0, k === 'me' ? 1.2 : 0); } }
  two(dt) {
    const C = this.cur, D = C.D, A = this.stars.you, B = this.stars.me, cam = this.cam, asp = innerWidth / innerHeight, T = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), wide = asp > 1.1; C.gap = damp(C.gap, D.gap, 3.2, dt || 0); C.turn += dt * D.spin; const s = Math.sin(this.t * 1.15) * D.sway; const a = C.turn, c = V(Math.sin(a), 0, Math.cos(a)), mid = C.gap / 2;
    const e = A.eyes, f = B.eyes, by = dt ? 1 - Math.exp(-dt * 14) : 1; for (const [Q, q, m] of [[A, e, -mid], [B, f, mid]]) { Q.root.position.x += (c.x * m + s - q.x) * by; Q.root.position.z += (c.z * m - q.z) * by; } B.root.position.y += (e.y - f.y + D.up) * by; A.root.rotation.y = a; B.root.rotation.y = a + Math.PI; const hy = A.head[1] + 0.06, H = Math.max(D.size * (wide ? 1.05 : 1), D.width / asp) * (1 - 0.1 * (1 - Math.exp(-C.t * 0.25))), d = H / 2 / T, w = D.yaw + a + 0.06 * Math.sin(C.t * 0.3); const up = D.lift * H * (wide ? 0.5 : 1); cam.position.set(Math.sin(w) * d, hy + 0.03 - up * 0.6, Math.cos(w) * d); this.aim.set(0, hy - up, 0); cam.up.set(0, 1, 0); cam.lookAt(this.aim); cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const k = this.key.position; k.set(Math.sin(w - 0.6) * 1.7, hy + 0.7, Math.cos(w - 0.6) * 1.7); this.key.target.position.set(0, hy - 0.06, 0); this.rims[0].position.set(Math.sin(w + 2.5) * 1.6, hy + 0.5, Math.cos(w + 2.5) * 1.6); this.rims[1].position.set(Math.sin(w - 2.4) * 1.6, hy + 0.35, Math.cos(w - 2.4) * 1.6); for (const l of this.rims) l.target.position.set(0, hy, 0);
    const P = this.pic; if (P) { const Q = 9, vh = 2 * Q * T * 1.12, vw = Math.max(vh * P.asp, vh * asp); this.back.scale.set(vw, vw / P.asp, 1); this.back.position.set(-0.12 * Math.sin(C.t * 0.3), 0, -Q); }
  }
  /** a small portrait of somebody, for the phone */
  async portrait(who, size = 160) {
    const P = this.G.people, card = P.card(who); if (!card || !await getCast(card.key).catch(() => null)) return null; const G = this.G, r = G.gfx.renderer, S = new Star(P, card); const sc = (this.booth ||= (() => { const q = new THREE.Scene(), k = new THREE.DirectionalLight(0xffe8d4, 2.5), l = new THREE.DirectionalLight(0xe8ecf4, 2), h = new THREE.HemisphereLight(0xc0c4cc, 0x463c34, 1.3); k.position.set(1, 2.4, 1.6); l.position.set(-1.4, 1.9, -1); q.add(k, l, h); q.background = new THREE.Color(0x2c3136); return q; })()); sc.environment = G.gfx.scene.environment; sc.environmentIntensity = 0.5; sc.add(S.root); S.soft = true; S.mood = 'warm'; S.play('idle'); for (let i = 0; i < 24; i++) { S.blink = 9; S.sac = 9; S.gaze = { x: 0.1, y: 0 }; S.update(0.05); }
    const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 10), y = S.at.y + 0.05; cam.position.set(S.at.x + 0.2, y + 0.02, S.at.z + 0.84); cam.lookAt(S.at.x, y - 0.03, S.at.z); const t = new THREE.WebGLRenderTarget(size * 2, size * 2), old = r.getRenderTarget(), ac = r.autoClear, tm = r.toneMapping, cs = r.outputColorSpace; r.autoClear = true; r.setRenderTarget(t); r.render(sc, cam); const px = new Uint8Array(size * size * 16); r.readRenderTargetPixels(t, 0, 0, size * 2, size * 2, px); r.setRenderTarget(old); r.autoClear = ac; r.toneMapping = tm; r.outputColorSpace = cs; t.dispose(); S.dispose();
    const a = document.createElement('canvas'); a.width = a.height = size * 2; const g = a.getContext('2d'), im = g.createImageData(size * 2, size * 2), w = size * 2; for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) { const s = ((w - 1 - i) * w + j) * 4, d = (i * w + j) * 4; for (let q = 0; q < 3; q++) { const v = px[s + q] / 255 * 1.15; im.data[d + q] = 255 * Math.pow(Math.min(1, v), 1 / 2.2); } im.data[d + 3] = 255; } g.putImageData(im, 0, 0); const b = document.createElement('canvas'); b.width = b.height = size; const h = b.getContext('2d'); h.imageSmoothingQuality = 'high'; h.drawImage(a, 0, 0, size, size); return b.toDataURL('image/webp', 0.82);
  }
  update(dt) {
    const C = this.cur; if (!C) return; this.t += dt; C.t += dt; for (const k in this.stars) if (this.stars[k].root.visible) this.stars[k].update(dt); if (C.duo) return this.two(dt); const [w, hh, yaw, lift, dy = 0] = C.K, S = C.S, cam = this.cam, asp = innerWidth / innerHeight, m = C.slot === 'me' ? -1 : 1, T = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), wide = asp > 1.1, H = Math.max(hh * (wide ? 1.05 : 1), w / asp) * (1 - 0.07 * (1 - Math.exp(-C.t * 0.28))), d = H / 2 / T, a = yaw + C.drift * 0.05 * Math.sin(C.t * 0.21), x = Math.sin(a) * d, z = Math.cos(a) * d * m;
    const O = S.at, hy = O.y + 0.055, j = Math.sin(this.t * 0.9) * 0.0022, up = lift * H * (wide ? 0.55 : 1), sx = wide && this.ask ? H * asp * 0.17 * m : 0; cam.position.set(O.x + x + j, hy + 0.02 + dy, O.z + z); this.aim.set(O.x, hy - up, O.z); cam.position.y -= up * 0.6; cam.up.set(0, 1, 0); cam.lookAt(this.aim); this.sx = damp(this.sx || 0, sx, 5, dt || 1); cam.translateX(-this.sx * m * -1); cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const P = this.pic; if (P) { const D = 9, vh = 2 * D * T * 1.12, vw = Math.max(vh * P.asp, vh * asp); this.back.scale.set(vw, vw / P.asp, 1); this.back.position.set(-C.drift * 0.12 * Math.sin(C.t * 0.21) - this.sx * 0.4, 0, -D); }
  }
  close() { this.on = false; this.cur = null; for (const k in this.stars) { if (k !== 'me') { this.stars[k].dispose(); delete this.stars[k]; } else this.stars[k].root.visible = false; } }
}

/** whoever stands there is who you see. o.as: how somebody looks who is not there */
const whoIs = (o) => o.npc?.actor || o.as || o.who;
/** One conversation. Scripts are plain async functions: await D.say(...), await D.ask([...]). */
export class Talk {
  constructor(G) { this.G = G; this.S = G.scene; this.ui = G.ui; this.skip = false; this.kind = null; }
  /** o: {who: 'lou' or any name of who.js, name, npc, place: 'noodle'|'club'|'chop'|null, me} */
  async open(o) {
    const G = this.G, S = this.S, P = G.sim.player; this.o = o; G.mode('cine'); G.ui.cine(true); G.audio.ui(); G.zoom = o.npc ? { x: (o.npc.x + P.x) / 2, z: (o.npc.z + P.z) / 2 } : null; const t0 = performance.now(); let ok = false; try { if (G.fast) throw 0; const [a, b] = await Promise.all([o.who ? S.star('you', whoIs(o), 2600) : 1, S.star('me', P.actor, 2600)]); ok = !!(a && b); } catch { ok = false; }
    if (!G.fast) await wait(Math.max(0, (o.npc ? 520 : 0) - (performance.now() - t0))); this.live = false; if (ok) this.light(o); return this;
  }
  /** both of them are there: from here on it is a close-up */
  light(o) {
    const G = this.G, S = this.S, P = G.sim.player; this.live = true; this.last = null; if (S.stars.you && o.who) { S.stars.you.soft = o.soft; } this.set(o); S.stars.me.blood(P.actor.bld.value > 0.15 ? clamp(P.actor.bld.value * 1.2, 0.3, 1) : 0);
  }
  /** a slow connection: the picture arrives in the middle of the talk and takes over */
  async late() { const o = this.o; const P = this.G.people, me = this.G.sim.player.actor, c = o.who && P.card(whoIs(o)); if (this.live || this.G.fast || !c || !hasCast(c.key) || !hasCast(me.outfit)) return; const [a, b] = await Promise.all([this.S.star('you', whoIs(o)), this.S.star('me', me)]).catch(() => []); if (a && b && this.G.m === 'cine') this.light(o); }
  /** the Skip button: jump to the next decision, or the end */
  hurry() { this.skip = true; this.ui.say1?.(true); }
  /** photograph both directions of the conversation */
  set(o) {
    const G = this.G, S = this.S, P = G.sim.player, R = G.sim.room, n = o.npc, room = o.room || R?.id; let h; if (n && !R) h = Math.atan2(n.x - P.x, n.z - P.z); else h = -2.356;
    if (room) { const Q = G.rooms[room], c = n ? { x: n.x, z: n.z } : { x: Q.x + (o.dx || 0), z: Q.z + (o.dz || 0) }; const at = (a) => ({ room, x: c.x - Math.sin(a) * 1.6, z: c.z - Math.cos(a) * 1.6, h: a, hide: [n, P], tilt: -0.2 }); S.picture('you', at(-2.356 + 0.42)); S.picture('me', at(-2.356 - 0.5)); S.light(room); } else { const c = o.at || n || P, y = P.y || 0; S.picture('you', { x: c.x, z: c.z, y, h, hide: [n, P] }); S.picture('me', { x: P.x, z: P.z, y, h: h + Math.PI, hide: [n, P] }); S.light(o.light || (o.place === 'chop' ? 'chop' : U.uNight.value > 0.45 ? 'night' : 'day')); }
  }
  /** say a line. who: 'you' | 'me'. o: {mood, pose, shot} */
  async say(who, text, o = {}) {
    if (this.skip) { if (who === 'you') this.missed = text; return; } this.missed = null; if (!this.live) await this.late(); const S = this.S, st = S.stars[who], name = who === 'me' ? 'You' : this.o.name; S.ask = false; if (this.live && st) { st.mood = o.mood || 'flat'; st.pose = o.pose || (o.keep ? st.pose : 'stand'); const k = o.shot || (this.last === who ? rnd.pick(['close', 'mid']) : 'mid'); if (!o.still && (this.last !== who || o.shot || this.n > 1)) { S.shot(who, k, o.pic); this.n = 0; } this.n = (this.n || 0) + 1; this.last = who; st.speak(0.35 + text.length * 0.042, text); } await this.ui.line(name, text, who === 'me' ? '#d9b872' : this.o.c || '#fff', this.live || who === 'me' ? null : this.o.face || this.ui.faces[this.o.who]); if (st) st.talkT = 0;
  }
  /** opts: [{t, tag, no, go}] go returns nothing, or 'again' to ask once more */
  async ask(opts, o = {}) {
    for (;;) {
      this.skip = false; const S = this.S, y = S.stars.you; S.ask = true; if (this.missed) { this.ui.put(this.o.name, this.missed, this.o.c || '#fff'); this.missed = null; } if (this.live && y) { y.mood = o.mood || y.mood; if (this.last !== 'you') { S.shot('you', 'mid'); this.last = 'you'; } } const L = opts.filter((q) => q && !q.used), i = await this.ui.pick(L), c = L[i]; S.ask = false; this.G.audio.click(); if (c.say !== false) await this.say('me', c.say || c.t, { mood: c.mood || 'smirk', shot: 'close' }); const r = await c.go?.(this); if (r !== 'again') return i; c.used = true;
    }
  }
  /** cut to somebody else, somewhere else */
  async recast(id, name, c, at) { this.o = { who: id, name, c }; if (!this.live) return; const S = this.S, s = await S.star('you', id); if (!s) { this.live = false; S.close(); return; } this.last = null; const R = this.G.rooms[at.room]; S.picture('you', { room: at.room, x: R.x + at.dx + 1.2, z: R.z + at.dz + 1.2, h: -2.356 + 0.42, tilt: -0.2 }); S.light(at.room); }
  /** somebody else steps into the same picture */
  async swap(o) { this.o = { ...this.o, npc: null, as: null, ...o }; if (!this.live) return true; const s = await this.S.star('you', whoIs(this.o)); if (!s) return false; s.soft = this.o.soft; this.last = null; return true; }
  async end() { const G = this.G; G.ui.cine(false); this.S.close(); G.zoom = null; if (this.live) G.cam.H *= 0.62; G.snapped = true; G.mode('play'); }
}
