// Everything that flies, burns, bleeds and stays behind: explosions, gunfire, blood, skid marks, debris, rain, markers and pickups.
// The pictures and how they move are in flip.js. What happens when is decided here.
import * as THREE from 'three';
import { patch, U, WORLD } from './gfx.js';
import { ring } from './textures.js';
import { dropGeo, RARE } from './drops.js';
import { Air, Marks, BOOK, FIRE, BLOOD, GLOW, WATER, BLAST, FACE, STREAK, AXIS, FLAT } from './flip.js';
import { mergeGeometries } from '../vendor/addons/utils/BufferGeometryUtils.js';
import { makeRng, TAU, clamp } from './util.js';

/** dice for whatever is only there to be looked at. The city has its own, so a fight goes the same way however it looks */
export const vis = makeRng(977);
const R = (a, b) => a + (b - a) * vis(), sin = Math.sin, cos = Math.cos;
/** the color of the dust you kick up */
const DUST = { road: [0.40, 0.38, 0.36], pave: [0.52, 0.49, 0.45], sand: [0.72, 0.58, 0.39], grass: [0.34, 0.29, 0.19], wood: [0.46, 0.36, 0.25], floor: [0.5, 0.48, 0.45], wall: [0.62, 0.58, 0.52] };
/** every gun flashes its own way: first picture and how many, size, light, smoke, and what it throws out: thick, long, color */
const GUN = { pistol: [0, 2, 1.25, 40, 0.8, 0.035, 0.1, 0xc99a3c], smg: [2, 2, 1.5, 44, 0.6, 0.032, 0.1, 0xb98a34], shotgun: [4, 2, 2.2, 85, 1.5, 0.06, 0.15, 0xa8281c], launcher: [4, 2, 2.5, 95, 2.6, 0, 0, 0] };
const BITS = 200, SKIDS = 640, _d = new THREE.Object3D(), _c = new THREE.Color();

export class Fx {
  constructor(scene, gfx) {
    const big = (gfx.q.tex || 0) > 512; this.scene = scene; this.gfx = gfx; this.air = new Air(scene, big ? 440 : 320, big ? 1100 : 760); this.marks = new Marks(scene, 48, big ? 720 : 480); this.bl = { material: this.marks.material };
    this.smoke = { add: (o) => this.whiff(o) }; this.fire = { add: (o) => this.gleam(o) }; this.pools = Array.from({ length: 64 }, () => ({ x: 0, z: 0, s: 0, t: -99 })); this.pi = 0; this.pins = Array.from({ length: 48 }, () => ({ c: null, end: 0 })); this.qi = 0;
    // bits: chips, shells, shards and bank notes. One box each, bent out of shape by a dice of its own
    { this.bits = Array.from({ length: BITS }, () => ({ t: 9, life: 0 })); this.bi = this.bitTop = 0; const J = this.bitJ = new THREE.InstancedBufferAttribute(new Float32Array(BITS * 2), 2), g = new THREE.BoxGeometry(1, 1, 1); g.setAttribute('aJ', J); const m = patch(new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.15 }), { name: 'bits', uniforms: { uT: this.air.u.uT }, vhead: 'attribute vec2 aJ; uniform float uT; varying float vHot; varying vec3 vB;\n', vert: [['#include <begin_vertex>', 'vec3 q_=sin(position*vec3(127.1,311.7,74.7)+float(gl_InstanceID)*vec3(1.7,2.3,3.1))*.5; vec3 transformed=position+q_*aJ.x*.55; vHot=clamp((aJ.y-uT)*1.1,0.,1.); vB=q_+position+float(gl_InstanceID)*.37;']], head: 'varying float vHot; varying vec3 vB;\n', frag: [['#include <emissivemap_fragment>', 'if(vHot>0.){ float h_=clamp(vHot*1.35-1.05+texture2D(uNoise,vB.xy*.31+vB.z*.23).r*1.2,0.,1.); diffuseColor.rgb*=1.-.8*vHot; totalEmissiveRadiance+=h_*h_*mix(vec3(1.3,.1,.004),vec3(3.4,1.,.12),h_); }']] });
      const M = this.bitM = new THREE.InstancedMesh(g, m, BITS); M.setColorAt(0, _c.set(0xffffff)); M.castShadow = true; M.frustumCulled = false; M.count = 0; M.visible = false; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(M); }
    // rubber on the road: a ring of quads that know when they were laid down
    { const g = this.sg = new THREE.BufferGeometry(), idx = []; this.sk = new Float32Array(SKIDS * 12); this.sa = new Float32Array(SKIDS * 16); for (let i = 0; i < SKIDS; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.setAttribute('position', new THREE.BufferAttribute(this.sk, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('a', new THREE.BufferAttribute(this.sa, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); this.si = this.skTop = 0; this.skEnd = 0; this.sr = [{ start: 0, count: 0 }, { start: 0, count: 0 }]; this.sLo = 1e9; this.sHi = -1; g.attributes.a.onUpload(() => { this.sLo = 1e9; this.sHi = -1; });
      const m = new THREE.ShaderMaterial({ uniforms: { uT: this.marks.u.uT, uNoise: U.uNoise }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute vec4 a; uniform float uT; varying vec4 v; varying vec2 w; void main(){ v=vec4(a.x*(1.-smoothstep(38.,55.,uT-a.y)),0.,a.zw); w=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D uNoise; varying vec4 v; varying vec2 w; void main(){ float x=abs(v.z*2.-1.), n=texture2D(uNoise,w*.55).r, f=texture2D(uNoise,vec2(v.z*.31+.2,v.w*.045)).r; float e=smoothstep(1.,.72,x)*(.62+.38*smoothstep(.25,.8,x)), g=.72+.28*smoothstep(-.4,.2,cos(v.z*31.4)); gl_FragColor=vec4(.013,.012,.012,v.x*e*g*clamp(.35+1.15*f,0.,1.2)*(.55+.8*n)); }' }), M = this.skM = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 1; M.visible = false; scene.add(M); }
    // rain: streaks that fall round and round above whoever you look at
    { const n = big ? 1000 : 700, p = new Float32Array(n * 12), e = new Float32Array(n * 8), ix = [], g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { const x = R(0, 60), y = R(0, 30), z = R(0, 60); for (let k = 0; k < 4; k++) { p.set([x, y, z], i * 12 + k * 3); e.set([k & 1 ? 1 : -1, k >> 1], i * 8 + k * 2); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 2)); g.setIndex(ix);
      this.ru = { uT: this.air.u.uT, uC: { value: new THREE.Vector3() }, uA: { value: 0 }, uW: { value: new THREE.Vector2() }, uSky: this.air.u.uSky, uCity: U.uCity, uNight: U.uNight }; const M = this.rain = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.ru, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec2 e; uniform float uT,uNight; uniform vec3 uC,uSky; uniform vec2 uW; uniform sampler2D uCity; varying vec3 v,vS; void main(){ vec3 p=position; float s=.8+.4*fract(p.x*7.3); p.y=mod(p.y-uT*27.*s,30.)-.6; p.xz=mod(p.xz-uC.xz,60.)+uC.xz-30.; vec3 q=p+vec3(.09,1.,-.05)*1.25*s; vec4 a=projectionMatrix*viewMatrix*vec4(p,1.), b=projectionMatrix*viewMatrix*vec4(q,1.); vec2 d=normalize((b.xy/b.w-a.xy/a.w)/uW); gl_Position=e.y>.5?b:a; gl_Position.xy+=vec2(-d.y,d.x)*uW*e.x*gl_Position.w; vec3 l=texture2D(uCity,p.xz/${WORLD.toFixed(1)}+.5).rgb; vS=uSky*1.1+vec3(.05,.06,.08)+l*l*2.2*uNight*exp(-p.y*.16); v=vec3(e,s); }`, fragmentShader: 'uniform float uA; varying vec3 v,vS; void main(){ float a=(1.-v.x*v.x)*v.y*(1.-v.y)*4.; gl_FragColor=vec4(vS,uA*a*.42*v.z); }' })); M.frustumCulled = false; M.renderOrder = 9; M.visible = false; scene.add(M); }
    this.shake = 0; this.time = 0; this.after = { p: 0, t: 1, T: 1, x: 0, y: 0, z: 0 }; this.lit = { p: 0, x: 0, y: 0, z: 0 }; this.F = new THREE.Vector3(); this.ground = () => 0; this.soil = () => 'road'; this.wall = null; this.drip = 0;
  }

  /* ---------- small helpers ---------- */
  /** a puff of smoke or dust, for everybody who just wants one */
  whiff(o) { const s0 = o.s0 ?? 1; this.air.add({ b: 'billow', x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, life: o.life, s0: s0 * 1.1, s1: (o.s1 ?? 2) * 1.2, a: (o.a ?? 1) * 0.9, r: o.r, gr: o.gr, bl: o.b, drag: o.drag || 0.6, g: o.g, rot: R(-0.6, 0.6), vr: R(-0.3, 0.3), fin: 0.12, fout: 0.3, wind: 0.6, floor: this.ground(o.x, o.z) }); }
  /** a soft light in the air */
  gleam(o) { this.air.add({ b: 'ball', kind: GLOW, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, life: o.life, s0: (o.s0 ?? 1) * 0.9, s1: (o.s1 ?? 1) * 0.9, a: (o.a ?? 1) * 0.5, r: o.r, gr: o.gr, bl: o.b, drag: o.drag, g: o.g, fout: 0.2 }); }
  /** dark smoke that rises. dark: 0 white steam, 1 burning rubber */
  fume(x, y, z, s0, s1, life, a, dark, vx = 0, vy = 2, vz = 0) { const c = 0.62 - 0.575 * dark; this.air.add({ b: 'billow', x, y, z, vx, vy, vz, life, s0, s1, a, r: c, gr: c * 0.97, bl: c * 0.94, drag: 0.7, rot: R(-0.7, 0.7), vr: R(-0.3, 0.3), fin: 0.14, fout: 0.3, wind: 1.1, floor: this.ground(x, z) }); }
  puffs(x, y, z, n, o = {}) { const D = DUST[this.soil(x, z)] || DUST.road, G = this.ground(x, z), m = Math.max(2, Math.round(n * 0.6)); for (let i = 0; i < m; i++) { const a = vis() * TAU, v = R(0.5, 2.2); this.air.add({ b: vis() < 0.5 ? 'billow' : 'wisp', x: x + sin(a) * 0.35, y: y + R(0, 0.25), z: z + cos(a) * 0.35, vx: sin(a) * v, vz: cos(a) * v, vy: R(0.2, 1.1), life: (o.life ?? 1.1) * R(0.7, 1.4), s0: (o.s0 ?? 0.6) * R(0.8, 1.3), s1: (o.s1 ?? 2.5) * R(0.8, 1.25), a: (o.a ?? 0.55) * 0.85, r: o.r ?? D[0], gr: o.gr ?? D[1], bl: o.b ?? D[2], drag: 2.4, rot: R(-1, 1), vr: R(-0.4, 0.4), fin: 0.08, fout: 0.25, wind: 0.5, floor: G }); } }
  /** glowing splinters that fall and jump once. dx, dz: where they are thrown */
  sparks(x, y, z, n, dx = 0, dz = 0, k = 1) {
    n = Math.min(30, Math.ceil(n * 0.9)); const G = this.ground(x, z) + 0.03; y = Math.max(y, G + 0.05); for (let i = 0; i < n; i++) { const h = vis(); this.air.add({ b: 'streak', kind: GLOW, face: STREAK, x, y, z, vx: dx * vis() * 1.3 + R(-4.5, 4.5), vy: R(0.5, 6.5), vz: dz * vis() * 1.3 + R(-4.5, 4.5), g: 13, wind: -1, floor: G, life: R(0.18, 0.7), s0: 0.12 * k, s1: 0.06, len: 0.055, r: 9, gr: 2.4 + 2.4 * h, bl: 0.25 + 0.9 * h, fout: 0.35 }); }
    this.air.add({ b: 'ball', kind: GLOW, x, y, z, life: 0.08, s0: 0.5 + n * 0.035, s1: 0.3, r: 3, gr: 1.7, bl: 0.7, a: 0.8, fout: 0 });
  }
  bit(o) { const i = this.bi, b = this.bits[i]; this.bi = (i + 1) % BITS; this.bitTop = Math.max(this.bitTop, i + 1); b.trail = b.flat = b.still = 0; b.hot = 0; b.j = 0.5; b.vx = b.vy = b.vz = 0; Object.assign(b, { t: 0, life: 2.5, g: 14, rx: vis() * 6, ry: vis() * 6, wx: R(-12, 12), wy: R(-12, 12), w: 0.12, h: 0.12, d: 0.12, next: 0 }, o); this.bitM.setColorAt(i, _c.set(o.c ?? 0x888888)); this.bitM.instanceColor.needsUpdate = true; this.bitJ.setXY(i, b.j, b.hot ? this.air.t + b.hot : 0); this.bitJ.needsUpdate = true; }
  debris(x, y, z, n, colors, sz = 0.16, sp = 5) { for (let i = 0; i < n; i++) this.bit({ x, y, z, vx: R(-sp, sp), vy: R(2, sp * 1.3), vz: R(-sp, sp), w: sz * R(0.4, 1.6), h: sz * R(0.15, 0.5), d: sz * R(0.4, 1.3), c: colors[Math.floor(vis() * colors.length)], j: 0.8, life: R(3.5, 7) }); }
  cash(x, y, z, n) { for (let i = 0; i < n; i++) this.bit({ x, y, z, vx: R(-3, 3), vy: R(3, 7), vz: R(-3, 3), g: 7, flat: 1, w: 0.32, h: 0.012, d: 0.15, c: vis() < 0.7 ? 0x5f8a55 : 0x9ab383, j: 0.12, wx: R(-7, 7), wy: R(-4, 4), life: R(2.4, 4) }); }
  /** a pane that is not one any more */
  glass(x, y, z, n = 18, sp = 4) { for (let i = 0; i < n; i++) this.bit({ x: x + R(-0.4, 0.4), y, z: z + R(-0.4, 0.4), vx: R(-sp, sp), vy: R(0.5, sp), vz: R(-sp, sp), w: R(0.03, 0.15), h: 0.012, d: R(0.03, 0.12), c: [0xbcd8dc, 0xe6f4f4, 0x8fb4ba][i % 3], j: 1.1, life: R(4, 8) }); for (let i = 0; i < n * 0.6; i++) this.air.add({ b: 'streak', kind: WATER, face: STREAK, x, y, z, vx: R(-sp, sp) * 1.2, vy: R(0.5, sp * 1.2), vz: R(-sp, sp) * 1.2, g: 13, wind: -1, floor: this.ground(x, z) + 0.02, life: R(0.3, 0.8), s0: 0.16, s1: 0.1, len: 0.02, r: 2.2, gr: 2.5, bl: 2.6 }); }
  /** the light of whatever burns nearby. The strongest one gets the only lamp there is, as long as nothing explodes */
  lamp(x, y, z, p) { p *= 0.25 + 0.75 * U.uNight.value; const d = (x - this.F.x) ** 2 + (z - this.F.z) ** 2, q = p / (30 + d); if (q > this.lit.p) { const l = this.lit; l.p = q; l.k = p; l.x = x; l.y = y; l.z = z; } }

  /* ---------- fire ---------- */
  /** something keeps burning here: `o` remembers when the next flame is due. s: height in meters, n: flames a second, wide: how far apart, vx, vz: it moves */
  flames(o, x, y, z, s, dt, n = 6, wide = 0, vx = 0, vz = 0) {
    this.lamp(x, y + 1.4, z, 70 + s * 50); o.fl = (o.fl || 0) + dt * n; while (o.fl > 0) { o.fl--; const a = vis() * TAU, r = Math.sqrt(vis()) * wide, h = s * (wide > 1 ? R(0.7, 1.55) * (1.25 - 0.55 * r / wide) : R(0.7, 1.15)), u = x + sin(a) * r, w = z + cos(a) * r; this.air.add({ b: 'flame', kind: FIRE, x: u, y: y + h * 0.31, z: w, vx, vz, vy: 0.25, life: R(0.7, 1.15), s0: h * 0.9, s1: h * 1.1, fps: R(17, 23), fin: 0.22, fout: 0.45, r: 0.05, gr: 0.045, bl: 0.04, rot: R(-0.1, 0.1) }); if (wide > 1 && vis() < 0.6) this.air.add({ b: 'ball', kind: GLOW, face: FLAT, x: u, y: this.ground(u, w) + 0.05, z: w, life: R(0.6, 1), s0: h * 1.6, s1: h * 2, fin: 0.4, fout: 0.4, r: 0.85, gr: 0.2, bl: 0.02, a: 0.6 });
      if (vis() < 0.55) this.air.add({ b: 'streak', kind: GLOW, face: STREAK, len: 0.07, x: u, y: y + h * 0.5, z: w, vx: vx + R(-0.6, 0.6), vy: R(1.2, 3.2), vz: vz + R(-0.6, 0.6), drag: 0.6, g: -0.6, wind: 1.6, life: R(0.7, 1.8), s0: 0.1, s1: 0.04, r: 7, gr: 2.1, bl: 0.3, fout: 0.3 }); }
  }
  /** a bottle bursts: burning fuel runs over the ground */
  splashFire(x, y, z, s) { for (let i = 0; i < 5; i++) { const a = (i + vis()) / 5 * TAU, q = s * R(0.55, 0.8); this.air.add({ b: [BOOK.boom[0] + 3, 22], kind: FIRE, x: x + sin(a) * s * 0.12, y: y + q * 0.3, z: z + cos(a) * s * 0.12, vx: i ? sin(a) * s * 0.9 : 0, vz: i ? cos(a) * s * 0.9 : 0, vy: i ? 0.4 : 1, drag: 3, life: R(0.5, 0.8), s0: q * 0.5, s1: q * 1.2, r: 0.06, gr: 0.055, bl: 0.05, rot: R(-0.6, 0.6), fout: 0.5 }); } this.sparks(x, y + 0.3, z, 14, 0, 0, 1.3); Object.assign(this.after, { p: 260, t: 0, T: 0.8, x, y: y + 1.6, z }); }
  /** fire breathed out along a */
  breath(x, y, z, a) { for (let i = 0; i < 9; i++) { const q = a + R(-0.26, 0.26), v = R(7, 14); this.air.add({ b: [BOOK.boom[0] + 2, 24], kind: FIRE, x, y, z, vx: sin(q) * v, vz: cos(q) * v, vy: R(-0.4, 1), drag: 1.2, wait: i * 0.02, life: R(0.4, 0.65), s0: 0.45, s1: R(1.8, 2.9), r: 0.07, gr: 0.06, bl: 0.055, rot: vis() * TAU, fout: 0.55 }); } this.lamp(x + sin(a) * 2, y, z + cos(a) * 2, 160); }
  /** a spark that jumps from one to the other */
  zap(x0, y0, z0, x1, y1, z1) { let x = x0, y = y0, z = z0; for (let i = 1; i <= 6; i++) { const k = i / 6, j = i < 6 ? 0.34 : 0, X = x0 + (x1 - x0) * k + R(-j, j), Y = y0 + (y1 - y0) * k + R(-j, j), Z = z0 + (z1 - z0) * k + R(-j, j), l = Math.hypot(X - x, Y - y, Z - z) || 0.1; for (const [w, a] of [[0.12, 1], [0.6, 0.14]]) this.air.add({ b: 'ball', kind: GLOW, face: AXIS, x, y, z, vx: X - x, vy: Y - y, vz: Z - z, len: 0.36, s0: l * 1.4, wind: w / l, life: 0.18, a, r: 3, gr: 5.5, bl: 11, fout: 0.1 }); x = X; y = Y; z = Z; } this.gleam({ x: x1, y: y1, z: z1, life: 0.16, s0: 1.4, s1: 0.5, r: 2, gr: 3.5, b: 7 }); }
  /** a rocket on its way: smoke behind it, fire at its tail. x0, z0: where it was a moment ago */
  rocket(r, x0, z0, dt) { const l = Math.hypot(r.x - x0, r.z - z0) || 1, dx = (r.x - x0) / l, dz = (r.z - z0) / l; for (let d = 0; d < l; d += 0.45) this.air.add({ b: 'billow', x: x0 + dx * d, y: r.y, z: z0 + dz * d, vx: R(-0.4, 0.4) - dx, vz: R(-0.4, 0.4) - dz, vy: R(0, 0.4), drag: 1.4, life: R(0.8, 1.5), s0: 0.32, s1: R(1.2, 1.9), a: 0.5, r: 0.58, gr: 0.57, bl: 0.56, rot: vis() * TAU, fin: 0.04, fout: 0.15, wind: 0.9 }); this.air.add({ b: [BOOK.muzzle[0] + Math.floor(vis() * 4), 1], kind: BLAST, face: AXIS, x: r.x, y: r.y, z: r.z, vx: -dx, vz: -dz, s0: 1.5, s1: 1.2, len: 0.4, life: Math.max(dt, 0.03), fout: 0.9 }); this.gleam({ x: r.x, y: r.y, z: r.z, vx: r.vx, vz: r.vz, life: 0.05, s0: 1.8, s1: 1.4, r: 5, gr: 2.6, b: 0.9 }); this.lamp(r.x, r.y, r.z, 120); }
  /** a flower of colored light over the roofs. c: red, green, blue */
  firework(x, y, z, c) { for (let i = 0; i < 46; i++) { const u = vis() * TAU, v = R(-1, 1), w = Math.sqrt(1 - v * v) * R(5.4, 7.4); this.air.add({ b: 'streak', kind: GLOW, face: STREAK, x, y, z, vx: sin(u) * w, vy: v * 6.6 + 1.4, vz: cos(u) * w, drag: 1.5, g: 3.2, life: R(0.8, 1.6), s0: 0.24, s1: 0.1, len: 0.09, r: c[0] * 8, gr: c[1] * 8, bl: c[2] * 8, fout: 0.35 }); } this.gleam({ x, y, z, life: 0.2, s0: 5, s1: 7, r: c[0] * 3 + 1, gr: c[1] * 3 + 1, b: c[2] * 3 + 1 }); this.gfx.flash(x, y, z, _c.setRGB(...c).getHex(), 160, 0.5); }
  /** something nobody wanted to see again */
  spill(x, y, z, dx, dz, c, n = 22) { for (let i = 0; i < n; i++) this.air.add({ b: 'bead', kind: WATER, face: STREAK, x, y, z, vx: dx * R(0.6, 3.4) + R(-0.4, 0.4), vz: dz * R(0.6, 3.4) + R(-0.4, 0.4), vy: R(-0.4, 1.6), g: 11, wait: vis() * 0.35, life: R(0.5, 0.65), s0: R(0.1, 0.24), len: 0.05, r: c[0], gr: c[1], bl: c[2], fout: 0.95 }); for (let i = 0; i < 4; i++) { const d = R(0.6, 2); this.marks.add({ b: 'drip', i, x: x + dx * d + R(-0.3, 0.3), y: this.ground(x, z) + 0.02, z: z + dz * d + R(-0.3, 0.3), s: R(0.7, 1.3), a: vis() * TAU, matte: 1, r: c[0] * 0.8, gr: c[1] * 0.8, bl: c[2] * 0.8, wait: 0.5 + vis() * 0.3, life: 40, k: 0.85 }); } }
  /** a soap bubble. They come with the wrong pills */
  bubble(x, y, z) { const s = R(0.3, 0.7); this.air.add({ b: 'ring', kind: GLOW, x, y, z, vy: R(0.8, 1.9), vx: R(-0.3, 0.3), vz: R(-0.3, 0.3), life: R(1.6, 3), s0: s, s1: s * 1.2, r: R(0.5, 1.2), gr: R(0.6, 1.3), bl: 1.4, a: 0.7, fin: 0.1, fout: 0.92 }); }
  scorch(x, z, y, s = 6) { this.marks.add({ b: 'scorch', i: Math.floor(vis() * 2), x, y: y + 0.02, z, s: s * 1.15, l: s * 1.15 * R(0.85, 1), a: vis() * TAU, matte: 1, r: 0.10, gr: 0.085, bl: 0.075, k: 0.9, life: 120 }); }
  /**
   * An explosion: a flash, a ball of fire that turns to smoke, dust running outward, glowing splinters, pieces that trail smoke, a black column that drifts off.
   * k: size, 0.7 a hand grenade, 1 a rocket, more a car. car: its color
   */
  boom(x, y, z, k = 1, car) {
    const A = this.air, D = DUST[this.soil(x, z)] || DUST.road, G = this.ground(x, z), big = k >= 1, s = 7.4 * k ** 0.8;
    A.add({ b: 'ball', kind: GLOW, x, y: y + 1.2, z, life: 0.11, s0: 6 * k, s1: 10 * k, r: 6, gr: 4.6, bl: 3.2, fout: 0 }); this.gfx.flash(x, y + 2.5, z, 0xffb070, 900 * k, 0.45); Object.assign(this.after, { p: 300 * k, t: 0, T: 1.5, x, y: y + 2.2, z });
    A.add({ b: 'boom', kind: FIRE, x, y: y + s * 0.31, z, life: R(1.35, 1.6), s0: s, fout: 0.75, r: 0.055, gr: 0.05, bl: 0.045, rot: R(-0.12, 0.12) });
    for (let i = 0; i < (big ? 3 : 1); i++) { const a = vis() * TAU, q = s * R(0.45, 0.68), r = R(0.6, 1.5) * k; A.add({ b: 'boom', kind: FIRE, x: x + sin(a) * r, y: y + q * 0.34 + i * 0.5 * k, z: z + cos(a) * r, vx: sin(a) * 1.6, vz: cos(a) * 1.6, vy: 0.5, drag: 1.5, wait: 0.03 + i * 0.05, life: R(1.0, 1.4), s0: q * 0.85, s1: q * 1.1, fout: 0.75, r: 0.05, gr: 0.045, bl: 0.04, rot: R(-0.7, 0.7) }); }
    // dust, driven outward along the ground
    A.add({ b: 'ring', lane: 1, face: FLAT, x, y: G + 0.12, z, life: 0.3, s0: 1.5, s1: 13 * k, a: 0.13, r: D[0], gr: D[1], bl: D[2], fout: 0 });
    { const n = Math.round(9 + 4 * k), o = vis(); for (let i = 0; i < n; i++) { const a = (i + o + R(-0.25, 0.25)) / n * TAU, v = R(8, 13) * k; A.add({ b: vis() < 0.6 ? 'billow' : 'wisp', x: x + sin(a) * 0.7, y: G + R(0.2, 0.55), z: z + cos(a) * 0.7, vx: sin(a) * v, vz: cos(a) * v, vy: R(0.1, 0.9), drag: 3.4, life: R(0.9, 1.7), s0: 0.8 * k, s1: R(2.4, 3.6) * k, a: R(0.45, 0.7), r: D[0], gr: D[1], bl: D[2], rot: vis() * TAU, fin: 0.04, fout: 0.2, wind: 0.8, floor: G }); } }
    // splinters first, embers after
    for (let i = 0; i < 24 * k; i++) { const a = vis() * TAU, v = R(4, 15) * k; A.add({ b: 'streak', kind: GLOW, face: STREAK, x, y: y + 0.7, z, vx: sin(a) * v, vz: cos(a) * v, vy: R(2, 12), g: 13, wind: -1, floor: G + 0.03, life: R(0.45, 1.3), s0: 0.26, s1: 0.09, len: 0.045, r: 10, gr: R(2.8, 5), bl: 0.7, fout: 0.4 }); }
    for (let i = 0; i < 12 * k; i++) { const a = vis() * TAU, v = R(0.5, 4); A.add({ b: 'streak', kind: GLOW, face: STREAK, x: x + sin(a), y: y + R(1, 2.6), z: z + cos(a), vx: sin(a) * v, vz: cos(a) * v, vy: R(2, 6), drag: 1.1, g: -0.5, wind: 1.8, wait: R(0.1, 0.5), life: R(1.2, 3), s0: R(0.09, 0.15), s1: 0.05, len: 0.09, r: 7, gr: 2, bl: 0.28, fout: 0.4 }); }
    // pieces with smoke behind them
    { const n = Math.round(6 * k) + (car === undefined ? 0 : 3); for (let i = 0; i < n; i++) { const a = vis() * TAU, v = R(3, 9) * k, q = R(0.12, car === undefined ? 0.24 : 0.42); this.bit({ x, y: y + 0.8, z, vx: sin(a) * v, vz: cos(a) * v, vy: R(6, 12), w: q, h: q * R(0.25, 0.8), d: q * R(0.6, 1.5), c: car !== undefined && i % 3 === 0 ? car : [0x1a1a1c, 0x2c2a29, 0x3a3532][i % 3], j: 0.9, hot: R(0.5, 1.8), trail: 1, life: R(6, 10) }); } }
    this.debris(x, y + 0.5, z, 8 * k, [0x1c1c1e, 0x343231, 0x4a4540], 0.13, 7); if (car !== undefined) this.glass(x, y + 1, z, 10, 7);
    // the column
    { const n = Math.round((big ? 7 : 4) * k), d = big ? 0.05 : 0.17; for (let i = 0; i < n; i++) A.add({ b: 'billow', x: x + R(-0.8, 0.8) * k, y: y + 1 * k + i * 0.25, z: z + R(-0.8, 0.8) * k, vx: R(-0.4, 0.4), vz: R(-0.4, 0.4), vy: R(2, 3.6), drag: 0.5, wait: 0.28 + i * 0.15, life: R(3.2, 5.4) * (big ? 1 : 0.8), s0: 2 * k, s1: R(4.4, 6.2) * k, a: 0.62, r: d, gr: d * 0.96, bl: d * 0.94, rot: vis() * TAU, vr: R(-0.2, 0.2), fin: 0.2, fout: 0.25, wind: 1.5, floor: G }); }
    this.scorch(x, z, G, 6.5 * k); this.shake = Math.min(1.4, this.shake + 0.9 * k);
  }

  /* ---------- guns ---------- */
  tracer(x0, y0, z0, x1, y1, z1, thin) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz) || 1, v = 190; if (l < 1.2) return; this.air.add({ b: 'streak', kind: GLOW, face: STREAK, x: x0, y: y0, z: z0, vx: dx / l * v, vy: dy / l * v, vz: dz / l * v, life: l / v + 0.012, s0: thin ? 0.13 : 0.19, len: 0.02, r: 11, gr: 6.4, bl: 2.4, fout: 1 });
    this.air.add({ b: 'streak', kind: GLOW, face: AXIS, x: x0, y: y0, z: z0, vx: dx, vy: dy, vz: dz, s0: l, len: 0.5, wind: 0.13 / l, life: thin ? 0.07 : 0.13, wait: 0.02, r: 1, gr: 0.72, bl: 0.45, a: thin ? 0.12 : 0.22, fout: 0 });
  }
  /** a: which way it points. Without that the flash is just a ball. w: the gun */
  muzzle(x, y, z, big, a, w) {
    const W = GUN[w] || GUN[big ? 'shotgun' : 'pistol'], A = this.air, s = W[2] * R(0.88, 1.15), dx = a === undefined ? 0 : sin(a), dz = a === undefined ? 0 : cos(a);
    if (a !== undefined) A.add({ b: [BOOK.muzzle[0] + W[0] + Math.floor(vis() * W[1]), 1], kind: BLAST, face: AXIS, x, y, z, vx: dx, vz: dz, s0: s * 0.9, s1: s * 1.12, len: 0.4, life: 0.06, heat: 1.02, fout: 0.45 }); else A.add({ b: 'burst', kind: BLAST, x, y, z, s0: s * 0.5, s1: s * 0.8, life: 0.06, fout: 0.4, rot: vis() * 6 });
    A.add({ b: 'ball', kind: GLOW, x: x + dx * 0.3, y, z: z + dz * 0.3, life: 0.075, s0: s * 1.25, s1: s * 0.8, r: 2.6, gr: 1.35, bl: 0.5, a: 0.8, fout: 0 }); this.gfx.flash(x + dx * 0.7, y + 0.35, z + dz * 0.7, 0xffb060, W[3], 0.06);
    if (w !== 'smg' || vis() < 0.5) A.add({ b: 'wisp', x: x + dx * 0.35, y, z: z + dz * 0.35, vx: dx * 2.4, vz: dz * 2.4, vy: R(0.3, 0.8), drag: 3, life: R(0.6, 1.1), s0: 0.22 * W[4] ** 0.5, s1: 1.05 * W[4], a: 0.2, r: 0.7, gr: 0.69, bl: 0.67, rot: vis() * TAU, vr: R(-0.6, 0.6), fin: 0.1, fout: 0.15, wind: 0.9 });
  }
  /** the empty shell jumps out to the right, rings on the ground and stays there for a while */
  shell(x, y, z, a, w) { const W = GUN[w]; if (!W?.[5]) return; const q = a - 1.4 + R(-0.35, 0.35), v = R(1.4, 2.8); this.bit({ x, y, z, vx: sin(q) * v, vz: cos(q) * v, vy: R(2, 3.4), w: W[5], h: W[5], d: W[6], c: W[7], j: 0.1, wx: R(-22, 22), wy: R(-14, 14), life: R(7, 10) }); }
  /** a bullet stops here. on: what it hit (wall, tree, sand, road...), nx, nz: which way that faces, none for the ground, hole: leave one */
  impact(x, y, z, on, nx = 0, nz = 0, k = 1) {
    const A = this.air, flat = !nx && !nz, D = on === 'tree' ? DUST.wood : DUST[on] || DUST.wall, G = this.ground(x, z), chip = on === 'tree' ? [0x6a4a2c, 0x8a6a44, 0x4a3320] : on === 'sand' ? [0xc8a878, 0xb09060] : on === 'grass' ? [0x4a5a2a, 0x5a4630] : [0x9a948a, 0xb8b0a4, 0x77716a];
    for (let i = 0; i < 2; i++) A.add({ b: i ? 'billow' : 'wisp', lane: 1, x: x + nx * 0.06, y: y + 0.03, z: z + nz * 0.06, vx: nx * R(1.5, 4) + R(-0.6, 0.6), vz: nz * R(1.5, 4) + R(-0.6, 0.6), vy: flat ? R(2, 4) : R(0.2, 1.2), drag: 4, life: R(0.45, 0.95) * k ** 0.5, s0: 0.2, s1: R(0.7, 1.2) * k, a: 0.6, r: D[0], gr: D[1], bl: D[2], rot: vis() * TAU, fin: 0.03, fout: 0.15, wind: 0.6 });
    const n = Math.round(R(1.5, 4) * k); for (let i = 0; i < n; i++) this.bit({ x: x + nx * 0.08, y, z: z + nz * 0.08, vx: nx * R(1, 4) + R(-1.4, 1.4), vz: nz * R(1, 4) + R(-1.4, 1.4), vy: R(1, 3.6), w: R(0.03, 0.09), h: R(0.02, 0.05), d: R(0.03, 0.08), c: chip[i % chip.length], j: 1, life: R(2, 4) });
    if (on !== 'sand' && on !== 'grass' && on !== 'tree' && vis() < 0.6) this.sparks(x + nx * 0.05, y, z + nz * 0.05, 3, nx * 5, nz * 5, 0.8);
    if (on === 'tree' || on === 'sand' || on === 'grass') return; const s = R(0.26, 0.38) * k ** 0.3, o = { b: 'hole', i: Math.floor(vis() * 2), s, l: s, a: R(-3, 3), matte: 1, r: D[0] * 1.05, gr: D[1] * 1.05, bl: D[2] * 1.05, life: 50, x: x + nx * 0.015, y: flat ? G + 0.02 : y, z: z + nz * 0.015 }; if (!flat) o.n = [nx, nz]; this.marks.add(o);
  }
  /** a bullet in a car door: a hole that drives along with it, bright splinters and flakes of paint. dx, dz: how the bullet flew */
  pang(c, x, y, z, dx, dz) {
    const m = c.model, s = sin(c.h), q = cos(c.h), rx = x - c.x, rz = z - c.z; let f = clamp(rx * s + rz * q, -m.hl, m.hl), l = clamp(rx * q - rz * s, -m.hw, m.hw), nf = 0, nl = 0; if (m.hl - Math.abs(f) < m.hw - Math.abs(l)) { nf = Math.sign(f); f = nf * m.hl; } else { nl = Math.sign(l) || 1; l = nl * m.hw; }
    const wx = s * nf + q * nl, wz = q * nf - s * nl, P = this.pins[this.qi], b = R(0.2, 0.3); this.sparks(x, y, z, 6, wx * 5 - dx * 2, wz * 5 - dz * 2); for (let i = 0; i < 2; i++) this.bit({ x, y, z, vx: wx * R(1, 3) + R(-1, 1), vz: wz * R(1, 3) + R(-1, 1), vy: R(1, 3), w: R(0.03, 0.07), h: 0.012, d: R(0.03, 0.07), c: c.color ?? 0x888888, j: 1, life: 3 });
    this.air.add({ b: 'wisp', lane: 1, x, y, z, vx: wx * 1.4, vz: wz * 1.4, vy: 0.5, drag: 3, life: 0.5, s0: 0.15, s1: 0.7, a: 0.35, r: 0.55, gr: 0.54, bl: 0.52, fout: 0.1 }); P.c = c; P.f = f - nf * 0.02; P.l = l - nl * 0.02; P.y = y - c.y; P.nf = nf; P.nl = nl; P.a = R(-3, 3); P.s = b; P.h = null; P.end = this.marks.t + 45; P.o ||= { b: 'punch', pin: 1, matte: 1, life: 45, r: 0.62, gr: 0.62, bl: 0.64, n: [0, 0] }; P.at = this.marks.add(this.pin(P)); this.qi = (this.qi + 1) % this.pins.length;
  }
  /** where a hole in a car is right now */
  pin(P) { const c = P.c, o = P.o, s = sin(c.h), q = cos(c.h); P.h = c.h; P.x = c.x; P.z = c.z; P.cy = c.y; o.x = c.x + s * P.f + q * P.l; o.z = c.z + q * P.f - s * P.l; o.y = c.y + P.y; o.n[0] = s * P.nf + q * P.nl; o.n[1] = q * P.nf - s * P.nl; o.s = o.l = P.s; o.a = P.a; return o; }

  /* ---------- blood ---------- */
  /** drops that fly, fall and leave a mark where they land. sp: how hard they are thrown, up: how high, s: size */
  drops(x, y, z, n, dx, dz, sp = 5, up = 4, s = 0.13, leave = 0.3) {
    const g = 13; for (let i = 0; i < n; i++) { const q = vis(), vx = dx * R(0.2, 1.6) * sp + R(-0.45, 0.45) * sp, vz = dz * R(0.2, 1.6) * sp + R(-0.45, 0.45) * sp, vy = R(0.1, 1) * up, S = s * R(0.25, 0.85), G = this.ground(x + vx * 0.4, z + vz * 0.4) + 0.02, t = Math.min(1.5, (vy + Math.sqrt(Math.max(0.01, vy * vy + 2 * g * (y - G)))) / g);
      this.air.add({ b: 'bead', kind: BLOOD, face: STREAK, x, y, z, vx, vy, vz, g, life: t, s0: S, s1: S * 0.7, len: 0.05, fout: 1, r: 1.2 }); if (q < leave) { const X = x + vx * t, Z = z + vz * t, v = Math.hypot(vx, vz), k = S * R(3.6, 7); if (v > 3 && q < leave * 0.6) this.splash(X, Z, vx / v, vz / v, k * R(1.6, 2.6), k * 1.1, t); else this.marks.add({ b: 'drip', i: q < leave * 0.8 ? 0 : 1, x: X, y: this.ground(X, Z) + 0.02, z: Z, s: k * 1.5, a: vis() * TAU, wait: t, life: R(45, 70), dry: 14 }); } }
  }
  /** a sheet of it, torn apart as it flies */
  spurt(x, y, z, dx, dy, dz, s, k = 1) { this.air.add({ b: 'spurt', kind: BLOOD, face: AXIS, x, y, z, vx: dx, vy: dy, vz: dz, s0: s * 0.8, s1: s * 1.15, len: 0.42, life: R(0.26, 0.36), a: k, fout: 0.55 }); }
  /** the fine part that hangs in the air for a moment */
  mist(x, y, z, dx, dz, s, a = 0.5) { this.air.add({ b: 'wisp', lane: 1, x, y, z, vx: dx * 4.5, vz: dz * 4.5, vy: 0.5, drag: 5, g: 1, life: R(0.4, 0.7), s0: s * 0.45, s1: s * 1.5, a, r: 0.21, gr: 0.008, bl: 0.01, rot: vis() * TAU, fin: 0.05, fout: 0.1, wind: 0.6 }); }
  /** spatter on the ground, thrown from x, z along dx, dz. len, wide: how far it reaches; wait: until it lands */
  splash(x, z, dx, dz, len, wide, wait = 0, k = 1) { const X = x + dx * len * 0.42, Z = z + dz * len * 0.42; this.marks.add({ b: 'spat', i: Math.floor(vis() * 5), x: X, y: this.ground(X, Z) + 0.02, z: Z, s: len, l: wide * (vis() < 0.5 ? 1 : -1), a: Math.atan2(dx, dz) + Math.PI / 2, wait, k, life: R(55, 80), dry: 16 }); }
  /** a wall behind whoever was hit catches the rest of it */
  stain(x, y, z, dx, dz, far = 2.6, k = 1) { const w = this.wall?.(x, z, dx, dz, far); if (!w || w.low < y + 0.2) return; const s = R(1, 1.7) * k * (1 + w.d * 0.15); this.marks.add({ b: 'runs', i: Math.floor(vis() * 2), x: w.x + w.nx * 0.02, y: y - s * 0.12, z: w.z + w.nz * 0.02, n: [w.nx, w.nz], a: 0, s, l: s, wait: w.d / 9, grow: 2.2, from: 0.86, life: R(60, 80), dry: 20 }); }
  splat(x, y, z, dx = 0, dz = 0) { this.spurt(x, y, z, dx, 0.25, dz || 0.01, 0.9); this.drops(x, y, z, 5, dx, dz, 3, 3, 0.1, 0.4); this.mist(x, y, z, dx, dz, 0.5, 0.4); }
  /** what somebody leaves who drags themselves along. a: the way they went, l: how long it is for its width */
  jet(x, z, s, a, l) { this.marks.add({ b: 'smear', i: Math.floor(vis() * 2), x, y: this.ground(x, z) + 0.02, z, s: s * 1.15, l: s * l * 1.35, a, life: R(50, 70), dry: 14, k: 0.95 }); }
  /** a stain or a puddle. y: null for the ground, grow: seconds until it has spread */
  blood(x, z, y, s, grow = 0.12, o = {}) {
    const pool = s > 1.5 || grow >= 0.5, Y = (y ?? this.ground(x, z)) + 0.02; if (s > 0.8) { const p = this.pools[this.pi]; this.pi = (this.pi + 1) % 64; p.x = x; p.z = z; p.s = s; p.t = this.marks.t; }
    if (pool) this.marks.add({ b: 'pool', i: Math.floor(vis() * 3), x, y: Y, z, s: s * 0.74, l: s * R(0.64, 0.86), a: vis() * TAU, grow: Math.max(grow * 1.3, 1.2), from: 0.1, life: R(75, 95), dry: 34, ...o }); else { const k = vis(); this.marks.add({ b: k < 0.45 ? 'drip' : k < 0.8 ? 'spat' : 'haze', i: Math.floor(vis() * 5), x, y: Y, z, s: s * 1.15, a: vis() * TAU, life: R(50, 70), dry: 16, ...o }); }
  }
  /** is there a puddle here to step in */
  wetAt(x, z) { const t = this.marks.t; for (const b of this.pools) if (t - b.t < 25 && Math.abs(b.x - x) < b.s * 0.45 && Math.abs(b.z - z) < b.s * 0.45) return true; return false; }
  /** a print. k: how much is left on the sole or the tire */
  track(x, z, s, a, l, tire, k = 1) { this.marks.add({ b: tire ? 'tread' : 'boot', x, y: this.ground(x, z) + 0.02, z, s: tire ? s : s * 1.5, l: tire ? s * l : s * 1.5 * 1.15, a, k, life: R(40, 55), dry: 8 }); }
  gore(x, y, z, dx = 0, dz = 0, k = 1) { this.spurt(x, y, z, dx, 0.2, dz || 0.01, 1.4 * k); this.drops(x, y, z, 12 * k, dx, dz, 5, 4.5, 0.14); this.mist(x, y, z, dx, dz, 0.9 * k); }

  /* ---------- cars ---------- */
  /** smoke, dust or spray off a wheel that does not grip. k: how badly */
  tyre(x, z, k) {
    const on = this.soil(x, z), wet = U.uWet.value > 0.5 && on !== 'sand', D = on === 'sand' || on === 'grass' ? DUST[on] : null, G = this.ground(x, z); if (wet) { this.air.add({ b: 'wisp', x, y: G + 0.3, z, vx: R(-1, 1), vz: R(-1, 1), vy: R(0.6, 1.4), life: R(0.4, 0.8), s0: 0.5, s1: 2.2, a: 0.3 * k, drag: 2, r: 0.7, gr: 0.75, bl: 0.8, rot: vis() * TAU, fin: 0.06, fout: 0.1, wind: 0.6, floor: G }); return; }
    this.air.add({ b: 'billow', x, y: G + 0.28, z, vx: R(-0.8, 0.8), vz: R(-0.8, 0.8), vy: R(0.25, 0.8), life: R(0.9, 1.9), s0: 0.55, s1: R(2.4, 3.8), a: (D ? 0.5 : 0.4) * k, drag: 1.4, r: D ? D[0] : 0.74, gr: D ? D[1] : 0.73, bl: D ? D[2] : 0.74, rot: vis() * TAU, vr: R(-0.4, 0.4), fin: 0.06, fout: 0.18, wind: 0.8, floor: G });
  }
  /** carry on the line from where this wheel was a moment ago */
  skid(c, k, x, z, y, w, a) {
    const P = (c.skidP ||= {}), l = (P[k] ||= [x, z, -9, 0]), dx = x - l[0], dz = z - l[1], d = Math.hypot(dx, dz), t = this.marks.t, ok = t - l[2] < 0.12; if (ok && d < 0.12) { l[2] = t; return; } const x0 = l[0], z0 = l[1], v0 = l[3], a0 = l[4] ?? 0; l[0] = x; l[1] = z; l[2] = t; l[3] = v0 + d; l[4] = a; if (!ok || d > 3) { l[4] = 0; return; }
    const px = -dz / d * w, pz = dx / d * w, i = this.si, p = this.sk, q = this.sa, j = i * 12, m = i * 16; this.si = (i + 1) % SKIDS; if (this.soil(x, z) === 'sand') a *= 0.45; p[j] = x0 + px; p[j + 1] = y; p[j + 2] = z0 + pz; p[j + 3] = x0 - px; p[j + 4] = y; p[j + 5] = z0 - pz; p[j + 6] = x - px; p[j + 7] = y; p[j + 8] = z - pz; p[j + 9] = x + px; p[j + 10] = y; p[j + 11] = z + pz;
    for (let e = 0; e < 4; e++) { q[m + e * 4] = e < 2 ? a0 : a; q[m + e * 4 + 1] = t; q[m + e * 4 + 2] = e === 1 || e === 2 ? 0 : 1; q[m + e * 4 + 3] = e < 2 ? v0 : l[3]; } this.skTop = Math.max(this.skTop, i + 1); this.skEnd = t + 55; this.sLo = Math.min(this.sLo, i); this.sHi = Math.max(this.sHi, i);
  }
  /** metal on metal. x, y, z: where, hit: how hard, colors: the paint, dx, dz: which way it is thrown */
  crunch(x, y, z, hit, colors, dx = 0, dz = 0) {
    this.sparks(x, y, z, Math.min(26, hit * 1.5), dx, dz); if (hit < 6) return; const D = DUST.road, n = Math.min(12, hit * 0.6); for (let i = 0; i < n; i++) this.bit({ x, y: y + R(-0.2, 0.4), z, vx: dx * vis() + R(-4, 4), vy: R(1.5, 5.5), vz: dz * vis() + R(-4, 4), w: R(0.06, 0.24), h: R(0.012, 0.05), d: R(0.05, 0.2), c: i % 3 ? colors[i % colors.length] : 0x1d1d1f, j: 0.9, life: R(5, 9) }); if (hit > 9) this.glass(x, y + 0.5, z, Math.min(16, hit), 4);
    for (let i = 0; i < 3; i++) this.air.add({ b: 'wisp', x: x + R(-0.5, 0.5), y, z: z + R(-0.5, 0.5), vx: dx * 0.3 + R(-1, 1), vz: dz * 0.3 + R(-1, 1), vy: R(0.3, 1.2), drag: 2, life: R(0.6, 1.2), s0: 0.4, s1: R(1.6, 2.6), a: 0.36, r: D[0], gr: D[1], bl: D[2], rot: vis() * TAU, fin: 0.05, fout: 0.15, wind: 0.8 });
  }
  /** one car, every step: what comes out of the exhaust, off the wheels and from under the hood. on: the engine runs, dead: seconds since it blew up */
  ride(c, dt, on, dead) {
    const F = this.F; if ((c.x - F.x) ** 2 + (c.z - F.z) ** 2 > 900) return; const m = c.model, s = sin(c.h), q = cos(c.h), v = c.speed || 0, y = c.y;
    if (dead !== undefined) { if (dead > 14) return; const k = clamp((14 - dead) / 5, 0.25, 1); this.flames(c, c.x, y + 0.45, c.z, 2.7 * k, dt, 6, m.hl * 0.45); c.fm = (c.fm || 0) + dt * 3.2 * k; if (c.fm > 1) { c.fm = 0; this.fume(c.x + R(-0.5, 0.5), y + 1.8, c.z + R(-0.5, 0.5), 1.3, R(4, 5.2), R(2.2, 3.4), 0.6, 1, 0, R(2.6, 3.6), 0); } return; }
    const k = c.hp / c.maxHp; if (k < 0.45) { const hx = c.x + s * m.hl * 0.66, hz = c.z + q * m.hl * 0.66; c.fm = (c.fm || 0) + dt * (k < 0.2 ? 10 : 8); if (c.fm > 1) { c.fm = 0; this.fume(hx + R(-0.2, 0.2), y + 0.95, hz + R(-0.2, 0.2), 0.5, k < 0.2 ? 3.2 : 2.3, R(1.1, 1.8), k < 0.2 ? 0.6 : 0.25, k < 0.2 ? 0.96 : 0.12, c.vx * 0.35, 2.2, c.vz * 0.35); } if (k < 0.2) this.flames(c, hx, y + 0.62, hz, 1.25, dt, 7, 0.35, c.vx * 0.92, c.vz * 0.92); }
    if (!on || c.air > 0.2) return; c.ex = (c.ex || 0) + dt; const bx = c.x - s * m.hl * 0.92, bz = c.z - q * m.hl * 0.92, G = this.ground(bx, bz);
    if (v > 3 && this.soil(bx, bz) === 'sand') { if (c.ex > 0.06) { c.ex = 0; const w = R(-1, 1) * m.hw * 0.9, D = DUST.sand; this.air.add({ b: 'billow', x: bx + q * w, y: G + 0.35, z: bz - s * w, vx: c.vx * 0.12, vz: c.vz * 0.12, vy: R(0.4, 1.2), drag: 1.3, life: R(0.8, 1.6), s0: 0.6, s1: R(2.2, 3.4), a: 0.4 * Math.min(1, v / 12), r: D[0], gr: D[1], bl: D[2], rot: vis() * TAU, fin: 0.06, fout: 0.15, wind: 0.9, floor: G }); } }
    else if (v > 6 && U.uWet.value > 0.5) { if (c.ex > 0.05) { c.ex = 0; for (const w of [m.hw * 0.75, -m.hw * 0.75]) this.air.add({ b: 'wisp', lane: 1, x: bx + q * w, y: G + 0.25, z: bz - s * w, vx: c.vx * 0.3, vz: c.vz * 0.3, vy: R(0.5, 1.3), drag: 2.6, life: R(0.35, 0.65), s0: 0.35, s1: R(1.1, 1.9), a: 0.24 * Math.min(1, v / 14), r: 0.62, gr: 0.68, bl: 0.74, rot: vis() * TAU, fin: 0.05, fout: 0.1, wind: 0.5, floor: G }); } }
    else if (v < 7 && c.ex > (c.thr > 0.5 ? 0.09 : 0.2)) { c.ex = 0; const w = m.hw * 0.55; this.air.add({ b: 'wisp', lane: 1, x: bx + q * w, y: G + 0.32, z: bz - s * w, vx: c.vx * 0.5 - s * 1.2, vz: c.vz * 0.5 - q * 1.2, vy: 0.25, drag: 2, life: R(0.5, 1), s0: 0.14, s1: R(0.6, 0.95), a: c.thr > 0.5 ? 0.24 : 0.13, r: 0.6, gr: 0.6, bl: 0.62, rot: vis() * TAU, fin: 0.1, fout: 0.1, wind: 0.8 }); }
  }
  /** blue flame out of both pipes */
  nitro(c, dt) { const s = sin(c.h), q = cos(c.h), x = c.x - s * c.model.hl, z = c.z - q * c.model.hl; for (const w of [0.4, -0.4]) { this.air.add({ b: 'spurt', kind: GLOW, face: AXIS, x: x + q * w, y: c.y + 0.42, z: z - s * w, vx: -s, vz: -q, len: 0.42, s0: R(1.1, 1.7), s1: 0.9, wind: 0.42, life: 0.05, r: 0.5, gr: 1.7, bl: 5, fout: 0.2 }); this.air.add({ b: 'ball', kind: GLOW, x: x + q * w - s * 0.25, y: c.y + 0.42, z: z - s * w - q * 0.25, vx: c.vx * 0.9, vz: c.vz * 0.9, life: 0.07, s0: 0.8, s1: 0.4, r: 1, gr: 2.2, bl: 5, a: 0.8, fout: 0 }); } this.lamp(x, c.y + 0.7, z, 60); }

  /* ---------- water ---------- */
  /** a broken hydrant, for as long as `o` lasts */
  geyser(o, x, z, dt) {
    const G = this.ground(x, z), A = this.air; o.w = (o.w || 0) + dt * 60; while (o.w > 1) { o.w--; const a = vis() * TAU, v = R(0.4, 2.2); A.add({ b: 'bead', kind: WATER, face: STREAK, x, y: G + 0.5, z, vx: sin(a) * v, vz: cos(a) * v, vy: R(7, 10.5), g: 13, floor: G + 0.02, life: R(1.1, 1.5), s0: R(0.1, 0.22), len: 0.05, a: 0.75, r: 0.8, gr: 0.9, bl: 1, fout: 1 });
      if (o.n = ((o.n || 0) + 1) % 4) continue; A.add({ b: 'spurt', kind: WATER, face: AXIS, x: x + R(-0.1, 0.1), y: G + 0.3, z: z + R(-0.1, 0.1), vx: R(-0.12, 0.12), vy: 1, vz: R(-0.12, 0.12), len: 0.42, s0: 3, s1: 4.4, wind: 0.5, life: 0.4, a: 0.8, r: 0.85, gr: 0.95, bl: 1, fout: 0.4 }); A.add({ b: 'wisp', lane: 1, x: x + R(-0.6, 0.6), y: G + R(0.6, 3), z: z + R(-0.6, 0.6), vy: 0.6, drag: 1, life: 0.9, s0: 0.8, s1: 2.4, a: 0.2, r: 0.8, gr: 0.85, bl: 0.9, rot: a, fin: 0.2, fout: 0.2, wind: 1.4 }); this.plop(x + sin(a) * R(0.8, 2.6), z + cos(a) * R(0.8, 2.6), 0.7); }
  }
  /** a drop lands on the ground: a ring that runs outward and a small crown */
  plop(x, z, s = 0.4, a = 0.5) { const y = this.ground(x, z) + 0.02; this.air.add({ b: 'ripple', kind: WATER, face: FLAT, x, y, z, s0: s * 0.25, s1: s, life: R(0.3, 0.5), a, r: 1, gr: 1.1, bl: 1.2, fout: 0.1 }); if (vis() < 0.5) this.air.add({ b: 'crown', kind: WATER, x, y: y + s * 0.2, z, s0: s * 0.8, life: 0.2, a: a * 1.1, r: 1, gr: 1.1, bl: 1.2, fout: 0.6 }); }

  /** a fish tank on its way across the floor */
  deluge(x, y, z) { for (let i = 0; i < 14; i++) { const a = vis() * TAU; this.air.add({ b: i % 2 ? 'burst' : 'spurt', kind: WATER, face: i % 2 ? FACE : AXIS, x: x + sin(a) * 0.4, y: y + R(0, 0.8), z: z + cos(a) * 0.4, vx: sin(a), vy: R(0, 0.4), vz: cos(a), len: 0.42, s0: 2, s1: R(3, 4.4), wait: vis() * 0.3, life: R(0.4, 0.6), a: 0.85, r: 0.8, gr: 0.95, bl: 1, fout: 0.4 }); } for (let i = 0; i < 26; i++) this.plop(x + R(-3, 3), z + R(-3, 3), R(0.5, 1.2), 0.6); }

  /* ---------- places ---------- */
  /** a place to go to: a thin line of light on the ground that breathes, and a haze above it */
  marker(color, r = 1.7, h = 3.2) {
    const m = new THREE.Group(), u = { c: { value: new THREE.Color(color) }, t: U.uTime, n: U.uNight }, g = new THREE.CylinderGeometry(r, r, h, 40, 1, true), f = new THREE.PlaneGeometry(r * 2.6, r * 2.6); g.translate(0, h / 2, 0); f.rotateX(-Math.PI / 2); f.translate(0, 0.06, 0); for (const [q, k] of [[g, 1], [f, 0]]) q.setAttribute('k', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(k), 1));
    const o = new THREE.Mesh(mergeGeometries([g, f]), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, vertexShader: MARK_VS, fragmentShader: MARK_FS })); o.renderOrder = 5; m.add(o); m.userData = { u, ring: o }; this.scene.add(m); return m;
  }

  /** dt: real seconds since the last picture, slow: how much slower the city runs than that */
  update(dt, focus, cam, slow = 1) {
    this.time += dt; const q = dt * slow, g = this.gfx, A = this.air; this.F.copy(focus); if (A.t > 7200) { A.rewind(3600, 3); this.marks.rewind(3600, 3); for (let i = 1; i < this.sa.length; i += 4) this.sa[i] -= 3600; this.skEnd -= 3600; this.sLo = 0; this.sHi = SKIDS - 1; for (const p of this.pools) p.t -= 3600; for (const p of this.pins) p.end -= 3600; }
    // what burns lights up the street, as long as there is no flash
    { const L = this.lit, a = this.after, l = g.flashes[0]; if (a.t < a.T) { a.t += q; this.lamp(a.x, a.y, a.z, a.p * (1 - a.t / a.T) ** 1.5); } if (L.p > 0) { const t = A.t, w = L.k * (0.72 + 0.18 * sin(t * 13.1) * sin(t * 7.3 + 1) + 0.14 * sin(t * 23.7 + L.x)); if (l.intensity < w) { l.position.set(L.x, L.y, L.z); l.color.setHex(0xff8436); l.intensity = w; l.userData.k = 9; } L.p = 0; } }
    if (g.rain > 0.05 && q) { this.drip += q * g.rain * (g.q.tex > 512 ? 150 : 90); while (this.drip > 1) { this.drip--; const x = focus.x + R(-13, 11), z = focus.z + R(-13, 11); this.plop(x, z, R(0.16, 0.42), 0.42); } }
    this.shed(q); for (const p of this.pins) if (p.c) { if (p.end < this.marks.t || p.c.gone) { if (p.c.gone) { this.marks.d[p.at + 16] = 0; this.marks.touch(1, p.at / this.marks.w - this.marks.lanes[1].at); } p.c = null; continue; } const c = p.c; if (c.x !== p.x || c.z !== p.z || c.h !== p.h || c.y !== p.cy) { this.marks.lay(p.at, this.pin(p)); this.marks.touch(1, p.at / this.marks.w - this.marks.lanes[1].at); } }
    if (this.skTop && this.marks.t > this.skEnd) this.skTop = this.si = 0; this.skM.visible = this.skTop > 0; this.sg.setDrawRange(0, this.skTop * 6); if (this.sHi >= 0) { const a = this.sg.attributes; for (const [k, r, w] of [['position', this.sr[0], 12], ['a', this.sr[1], 16]]) { r.start = this.sLo * w; r.count = (this.sHi - this.sLo + 1) * w; a[k].updateRanges.length = 0; a[k].updateRanges.push(r); a[k].needsUpdate = true; } }
    A.u.uBlood.value.copy(this.marks.material.color); if (A.mesh.visible || this.rain.visible || g.rain > 0.02) A.light(g); A.update(q); this.marks.update(q);
    this.ru.uC.value.copy(focus); this.ru.uA.value = g.rain; { const w = Math.max(1, g.H / 1000); this.ru.uW.value.set(w / g.W, w / g.H); } this.rain.visible = g.rain > 0.02; this.shake = Math.max(0, this.shake - dt * 1.9);
  }
  /** chips, shells and shards: they fall, jump, come to rest and are gone. Whatever lies still costs nothing */
  shed(dt) {
    const M = this.bitM; if (!this.bitTop) { M.visible = false; return; } let top = 0, moved = false; for (let i = 0; i < this.bitTop; i++) { const b = this.bits[i]; if (b.t > b.life) continue; top = i + 1; b.t += dt; const end = b.life - b.t; if (b.still && end > 0.5) continue; moved = true;
      if (!b.still && dt) { b.vy -= b.g * dt; if (b.flat) { const k = Math.exp(-2.2 * dt); b.vx *= k; b.vz *= k; b.vy = Math.max(b.vy, -1.7 - 0.6 * sin(b.t * 7 + i)); b.vx += sin(b.t * 5 + i) * dt * 3; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.ry += b.wy * dt; const G = this.ground(b.x, b.z) + Math.min(b.h, b.w) * 0.5 + 0.012; if (b.y < G) { b.y = G; if (b.vy < -1.6 && !b.flat) { b.vy *= -0.36; b.vx *= 0.62; b.vz *= 0.62; b.wx *= 0.6; b.wy *= 0.7; } else { b.vy = 0; const k = Math.exp(-9 * dt); b.vx *= k; b.vz *= k; b.wy *= k; b.wx = 0; b.rx = Math.round(b.rx / Math.PI) * Math.PI; if (Math.abs(b.vx) + Math.abs(b.vz) < 0.12) b.still = 1; } }
        if (b.trail && b.t < 1.5 && (b.next -= dt) < 0) { b.next = 0.055; this.air.add({ b: 'wisp', x: b.x, y: b.y, z: b.z, vx: b.vx * 0.12, vy: 0.4, vz: b.vz * 0.12, drag: 1.2, life: R(0.8, 1.4), s0: 0.32, s1: R(0.9, 1.4), a: 0.42 * (1 - b.t / 1.7), r: 0.16, gr: 0.15, bl: 0.14, rot: vis() * TAU, fin: 0.03, fout: 0.1, wind: 1.2 }); } }
      const f = end < 0 ? 0 : Math.min(1, end * 2.2); _d.position.set(b.x, b.y, b.z); _d.rotation.set(b.rx, b.ry, 0); _d.scale.set(b.w * f, b.h * f, b.d * f); _d.updateMatrix(); M.setMatrixAt(i, _d.matrix); }
    M.count = top; M.visible = top > 0; this.bitTop = top; if (!top) this.bi = 0; if (moved) M.instanceMatrix.needsUpdate = true;
  }
  /** the street swept clean, for a new place and for the tests */
  clear() { this.air.clear(); this.marks.clear(); this.skTop = this.si = 0; this.skEnd = 0; for (const b of this.bits) { b.t = 9; b.life = 0; } for (const p of this.pools) p.t = -99; for (const p of this.pins) p.c = null; this.after.t = this.after.T; this.lit.p = 0; }
  /** is anything still going on? */
  get busy() { return this.air.mesh.visible || this.marks.mesh.visible || this.skM.visible || this.bitM.visible; }
}

const MARK_VS = 'attribute float k; varying vec3 v; varying float f; void main(){ v=vec3(uv,k); vec4 p=modelViewMatrix*vec4(position,1.); f=abs(dot(normalize(normalMatrix*normal),normalize(p.xyz))); gl_Position=projectionMatrix*p; }';
const MARK_FS = /* glsl */`uniform vec3 c; uniform float t,n; varying vec3 v; varying float f; void main(){ float a, w=0.;
  if(v.z>.5){ a=pow(1.-v.y,2.6)*.30*(1.-f*.75)*(.8+.2*sin(v.x*50.+t*1.3)*sin(v.x*31.-t)); }
  else { vec2 p=(v.xy*2.-1.)*1.3; float d=length(p), g=atan(p.y,p.x)/6.2832, s=smoothstep(.03,.055,abs(fract(g*3.+t*.03)-.5)), e=1.-fract(t*.28), l=exp(-pow((d-1.)/.017,2.))*s; w=l; a=l*.95+exp(-pow((d-1.)/.10,2.))*.20+smoothstep(.35,1.,d)*step(d,1.)*.12+exp(-pow((d-e)/.035,2.))*.22*smoothstep(0.,.3,e)*smoothstep(1.,.8,e); }
  vec3 q=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.8); gl_FragColor=vec4(q*a*(1.05+.6*n+w*.8)+w*.14,a*.6); }`;

/* pickups */
const beams = {};
/** a soft pillar of light, taller the rarer */
export function lootBeam(r) {
  const b = beams[r] ||= (() => { const h = [0, 0, 2.2, 3.4, 5][r], g = new THREE.CylinderGeometry(0.1, 0.24, h, 14, 1, true); g.translate(0, h / 2 - 0.4, 0); return { g, m: new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(RARE[r]) }, t: U.uTime }, transparent: true, depthWrite: false, premultipliedAlpha: true, vertexShader: MARK_VS, fragmentShader: 'uniform vec3 c; uniform float t; varying vec3 v; varying float f; void main(){ float a=pow(1.-v.y,1.7)*smoothstep(0.,.16,v.y)*f*f*(.85+.15*sin(t*2.4-v.y*9.)); a*=.55; gl_FragColor=vec4(c*a*1.5+a*a*.35,a*.4); }' }) }; })(); const m = new THREE.Mesh(b.g, b.m); m.renderOrder = 6; return m;
}
const rings = {};
/** a flat ring of soft light on the ground. kind: see ring() in textures.js. Its color and opacity can be changed like those of any other basic material */
export function ringMat(kind, color = 0xffffff, opacity = 1, o = {}) { return new THREE.MeshBasicMaterial({ map: rings[kind] ||= ring(kind), color, opacity, transparent: true, depthWrite: false, ...o }); }
export function ringGeo(r) { const g = new THREE.PlaneGeometry(r * 2.5, r * 2.5); g.rotateX(-Math.PI / 2); return g; }
/** something to pick up. It lies where it fell; a slow glint runs over it so you notice it from up here */
let pmat; export function pickupMesh(kind) { pmat ||= patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, emissive: 0xffffff, emissiveIntensity: 0 }), { name: 'pick', vhead: 'attribute vec3 aStuff; varying vec3 vStuff;', vert: [['#include <color_vertex>', '#include <color_vertex>\n vStuff=aStuff;']], head: 'varying vec3 vStuff;', frag: [['#include <roughnessmap_fragment>', 'float roughnessFactor=vStuff.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=vStuff.y;'], ['#include <emissivemap_fragment>', 'float glint=pow(max(sin(uTime*1.7+(vWPos.x-vWPos.z)*2.2+vWPos.y*3.),0.),20.); totalEmissiveRadiance=diffuseColor.rgb*(.07+vStuff.z*1.1+glint*.7)+glint*vec3(.10,.09,.07);']] }); const m = new THREE.Mesh(dropGeo(kind), pmat); m.castShadow = true; m.scale.setScalar(1.35); return m; }
