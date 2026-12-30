// What things indoors are made of. Rooms are put together from simple shapes; here the shapes get soft edges and a material (wood,
// cloth, plaster, metal, stone, carpet), and every room gets its own shadows under the furniture and light from its own lamps.
import * as THREE from 'three';
import { patch } from './gfx.js';
import { SURF, texOf } from './textures.js';
import { clamp } from './util.js';

export const KIND = { plain: 0, wood: 1, cloth: 2, wall: 3, metal: 4, stone: 5, carpet: 6 };
const LAMPS = 8, SIZE = 192, C = new THREE.Color(), H = {}, V = () => Array.from({ length: LAMPS }, () => new THREE.Vector3());
/** the room you are in: shadows on its floor, where it is, and its lamps as boxes that glow */
const R = { uFloor: { value: null }, uRoom: { value: new THREE.Vector4() }, uLampP: { value: V() }, uLampH: { value: V() }, uLampC: { value: V() }, uMatA: { value: null }, uMatB: { value: null } };

/** a color as it looks in a real room: less candy, no pure white */
export function tone(c, out = C) { out.set(c).getHSL(H, THREE.SRGBColorSpace); return out.setHSL(H.h, H.s < 0.3 ? H.s * 0.9 : 0.27 + (H.s - 0.3) * 0.42, Math.min(0.84, H.l * 0.95), THREE.SRGBColorSpace); }
/** what a thing is made of, going by its color and shape, when nobody said */
export function guess(c, w, h, d) {
  C.set(c).getHSL(H, THREE.SRGBColorSpace); const a = H.h * 360, { s, l } = H; if (h < 0.05 && w * d > 1) return KIND.carpet; if (s > 0.4 && a > 36 && a < 52 && l > 0.36) return KIND.metal;
  if (a > 10 && a < 46 && s > 0.12 && l > 0.07 && l < 0.62) return KIND.wood; return s < 0.17 && l < 0.74 && l > 0.1 ? KIND.metal : KIND.plain;
}

/** a box without razor edges. r: how round. puff: like a cushion, the light rolls over the whole side */
export function soft(w, h, d, r, puff = 0) {
  const a = [w / 2, h / 2, d / 2], P = [], N = [], v = (s, f, t = f) => { const q = [0, 1, 2].map((i) => s[i] * (a[i] - (i === f || i === t ? (f === t ? 0 : r * 0.293) : r))); P.push(...q); const n = [0, 0, 0]; if (f === t) n[f] = s[f]; else n[f] = n[t] = s[f] * 0.7071, n[t] = s[t] * 0.7071; for (let i = 0; i < 3; i++) n[i] += puff * (q[i] / a[i]) ** 3; const l = Math.hypot(...n); N.push(n[0] / l, n[1] / l, n[2] / l); };
  const quad = (A, B, D, E) => { const g = (q) => v(...q), x = P.length; g(A); g(B); g(D); g(A); g(D); g(E); const e = (i, j) => P[x + i * 3 + j] - P[x + j], u = [e(1, 0), e(1, 1), e(1, 2)], o = [e(2, 0), e(2, 1), e(2, 2)], c = [u[1] * o[2] - u[2] * o[1], u[2] * o[0] - u[0] * o[2], u[0] * o[1] - u[1] * o[0]]; if (c[0] * N[x] + c[1] * N[x + 1] + c[2] * N[x + 2] < 0) turn(x, 6); };
  const turn = (x, n) => { for (let k = 0; k < n; k += 3) for (let j = 0; j < 3; j++) { const i = x + k * 3 + 3 + j, q = i + 3; [P[i], P[q]] = [P[q], P[i]]; [N[i], N[q]] = [N[q], N[i]]; } };
  for (let f = 0; f < 3; f++) for (const s of [-1, 1]) { const o = (p, q) => { const k = [0, 0, 0]; k[f] = s; k[(f + 1) % 3] = p; k[(f + 2) % 3] = q; return [k, f]; }; quad(o(-1, -1), o(1, -1), o(1, 1), o(-1, 1)); }
  // each edge is two narrow strips, so that the light rolls around it
  for (let f = 0; f < 3; f++) { const t = (f + 1) % 3, e = (f + 2) % 3; for (const p of [-1, 1]) for (const q of [-1, 1]) { const k = (z) => { const o = [0, 0, 0]; o[f] = p; o[t] = q; o[e] = z; return o; }; quad([k(-1), f], [k(1), f], [k(1), f, t], [k(-1), f, t]); quad([k(-1), f, t], [k(1), f, t], [k(1), t], [k(-1), t]); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z], m = P.length, L = [[s, 0], [s, 0, 1], [s, 1], [s, 1, 2], [s, 2], [s, 2, 0]]; for (let i = 1; i < 5; i++) { v(...L[0]); v(...L[i]); v(...L[i + 1]); } if (x * y * z < 0) turn(m, 12); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}

let mat = null;
/** the one material of everything indoors. Each kind has a size, a strength, a roughness and a depth */
export function roomMat() {
  if (mat) return mat; R.uMatA.value = texOf(SURF.rooma, false); R.uMatB.value = texOf(SURF.roomb, false); const list = (L) => L.map((n) => n.toFixed(3)).join(',');
  return mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), { name: 'room', uniforms: R,
    vhead: 'attribute vec2 aKin; varying vec2 vKin; varying vec3 vWN;', vert: [['#include <color_vertex>', '#include <color_vertex>\n vKin=aKin; vWN=mat3(modelMatrix)*normal;']],
    head: `varying vec2 vKin; varying vec3 vWN; uniform sampler2D uMatA, uMatB, uFloor; uniform vec4 uRoom; uniform vec3 uLampP[${LAMPS}], uLampH[${LAMPS}], uLampC[${LAMPS}];
      const float K_SIZE[7]=float[7](${list([1, 0.62, 1.2, 0.34, 0.8, 0.42, 1.0])}), K_ALB[7]=float[7](${list([0, 1.15, 0.9, 0.95, 0.9, 1.1, 1.0])}), K_RGH[7]=float[7](${list([0.42, 0.5, 0.96, 0.93, 0.36, 0.2, 1])}), K_DEEP[7]=float[7](${list([0, 0.0016, 0.006, 0.004, 0.0008, 0, 0.007])});
      vec3 bump(vec3 p, vec3 n, float h){ vec3 a=dFdx(p), b=dFdy(p), r1=cross(b,n), r2=cross(n,a); float det=dot(a,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*n-g); }`,
    frag: [['#include <color_fragment>', `#include <color_fragment>
      int kind=int(vKin.x+.001); float mv=.5; vec3 an=abs(vWN);
      if(kind>0){ int ax=int(vKin.y+.5); vec2 q; if(an.y>an.x&&an.y>an.z) q=ax==2?vWPos.zx:vWPos.xz; else if(an.x>an.z) q=ax==1?vWPos.yz:vWPos.zy; else q=ax==1?vWPos.yx:vWPos.xy;
        q=q*K_SIZE[kind]+fract(vKin.x)*vec2(7.31,3.73); vec3 ma=texture2D(uMatA,q).rgb, mb=texture2D(uMatB,q).rgb; mv=kind==1?ma.r:kind==2?ma.g:kind==3?ma.b:kind==4?mb.r:kind==5?mb.g:mb.b; diffuseColor.rgb*=1.+(mv-.5)*2.*K_ALB[kind]; }`],
    ['#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(K_RGH[kind]+(.5-mv)*.5,.12,1.);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor=kind==4?.45:0.;'],
    ['#include <normal_fragment_maps>', 'if(K_DEEP[kind]>0.) normal=bump(-vViewPosition,normal,mv*K_DEEP[kind]);'],
    // shadows under and behind things, then the light of the lamps in this room
    ['#include <aomap_fragment>', `{ vec3 wn=inverseTransformDirection(normal,viewMatrix); float up=smoothstep(.6,.9,vWN.y), ao=1.; vec2 fl=(vWPos.xz-uRoom.xy)*uRoom.zw;
        if(vWPos.y<.12) ao=mix(1.,texture2D(uFloor,fl).r,up); vec2 c=vWPos.xz-uRoom.xy; float wall=(1.-up)*(step(c.x,.06)+step(c.y,.06)); ao*=1.-.42*min(wall,1.)*exp(-(c.x<.06?c.y:c.x)*2.2); ao*=1.-(1.-up)*.5*exp(-vWPos.y*4.5);
        reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; reflectedLight.directDiffuse*=.45+.55*ao;
        vec3 lamp=vec3(0.); for(int i=0;i<${LAMPS};i++){ vec3 L=clamp(vWPos,uLampP[i]-uLampH[i],uLampP[i]+uLampH[i])-vWPos; float d2=dot(L,L)+.04; lamp+=uLampC[i]*max(dot(wn,L)/sqrt(d2)*.7+.3,0.)/(.25+d2); }
        reflectedLight.directDiffuse+=lamp*diffuseColor.rgb*(.4+.6*ao); }`]] });
}

/** the shadows on the floor of a room, from everything that stands on it */
function floorShade(boxes, w, d) {
  const n = SIZE, a = new Float32Array(n * n), b = new Float32Array(n * n), px = n / w, pz = n / d; for (const [x, z, bw, bd, h] of boxes) { const x0 = clamp(Math.round((x - bw / 2 + w / 2) * px), 0, n), x1 = clamp(Math.round((x + bw / 2 + w / 2) * px), 0, n), z0 = clamp(Math.round((z - bd / 2 + d / 2) * pz), 0, n), z1 = clamp(Math.round((z + bd / 2 + d / 2) * pz), 0, n), k = clamp(h / 0.5, 0.25, 1); for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) if (a[j * n + i] < k) a[j * n + i] = k; }
  const blur = (s, t, r, step, line) => { for (let L = 0; L < n; L++) { let sum = 0; const at = (i) => (i < 0 ? 1 : i >= n ? 0 : s[L * line + i * step]); for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < n; i++) { t[L * line + i * step] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } } }; // past the two back walls it is dark, past the open sides it is not
  const out = new Uint8Array(n * n), near = (m) => { const q = Float32Array.from(a), rx = Math.max(1, Math.round(m * px)), rz = Math.max(1, Math.round(m * pz)); for (let i = 0; i < 2; i++) { blur(q, b, rx, 1, n); blur(b, q, rz, n, 1); } return q; }, t = near(0.09), s = near(0.42); for (let i = 0; i < n * n; i++) out[i] = 255 * (1 - 0.5 * t[i]) * (1 - 0.55 * s[i]);
  const tex = new THREE.DataTexture(out, n, n, THREE.RedFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; return tex;
}
/** the lamps of a room: everything that glows, near ones of one color taken together, the strongest eight */
function lamps(glow) {
  const L = []; for (const { c, k, x, y, z, w, h, d } of glow) { C.set(c); const area = w * h + h * d + w * d, p = Math.min(1.6, k) * Math.min(1.25, Math.sqrt(area)), n = { r: C.r, g: C.g, b: C.b, p, a: [x - w / 2, y - h / 2, z - d / 2], b2: [x + w / 2, y + h / 2, z + d / 2] };
    const m = L.find((q) => Math.abs(q.r - n.r) + Math.abs(q.g - n.g) + Math.abs(q.b - n.b) < 0.35 && [0, 1, 2].reduce((s, i) => s + Math.max(0, n.a[i] - q.b2[i], q.a[i] - n.b2[i]), 0) < 0.9); if (m) { for (let i = 0; i < 3; i++) { m.a[i] = Math.min(m.a[i], n.a[i]); m.b2[i] = Math.max(m.b2[i], n.b2[i]); } m.p = Math.min(1.9, Math.hypot(m.p, p)); } else L.push(n); }
  return L.sort((a, b) => b.p - a.p).slice(0, LAMPS);
}
/** hangs the shadows and lamps of a room on its mesh: they are put in place whenever it is drawn */
export function light(mesh, k, power = 1) {
  const tex = floorShade(k.stand, k.w, k.d), L = lamps(k.lamps); mesh.userData.floor = tex; mesh.onBeforeRender = () => { if (R.uFloor.value === tex) return; R.uFloor.value = tex; R.uRoom.value.set(k.x - k.w / 2, k.z - k.d / 2, 1 / k.w, 1 / k.d); for (let i = 0; i < LAMPS; i++) { const q = L[i], c = R.uLampC.value[i]; if (!q) { c.set(0, 0, 0); continue; } R.uLampP.value[i].set(...[0, 1, 2].map((j) => (q.a[j] + q.b2[j]) / 2)); R.uLampH.value[i].set(...[0, 1, 2].map((j) => (q.b2[j] - q.a[j]) / 2)); c.set(q.r, q.g, q.b).multiplyScalar(q.p * 1.7 * power); } };
  mesh.geometry.addEventListener('dispose', () => { tex.dispose(); if (R.uFloor.value === tex) R.uFloor.value = null; });
}
