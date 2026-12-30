// Baked flipbooks and the two things that show them: Air for whatever flies, Marks for whatever stays on the ground or on a wall.
// Each is one draw call. A picture is written down once, when it starts. After that the graphics chip moves it, ages it and ends it.
import * as THREE from 'three';
import { asset } from './util.js';
import { patch, U, WORLD } from './gfx.js';

/** first picture and number of pictures of every book, in the order tools/build-fx.py bakes them */
const shelf = (L) => { const o = {}; let at = 0; for (const [k, n] of L) { o[k] = [at, n]; at += n; } return o; };
export const BOOK = shelf([['boom', 29], ['billow', 28], ['wisp', 18], ['flame', 20], ['muzzle', 6], ['spurt', 12], ['burst', 10], ['crown', 6], ['ball', 1], ['streak', 1], ['ring', 1], ['ripple', 1], ['bead', 1]]);
export const MARK = shelf([['pool', 3], ['spat', 5], ['drip', 2], ['haze', 1], ['smear', 2], ['boot', 1], ['tread', 1], ['runs', 2], ['scorch', 2], ['hole', 2], ['punch', 1], ['star', 1]]);
/** how a picture is colored, and which way it faces */
export const SMOKE = 0, FIRE = 1, BLOOD = 2, GLOW = 3, WATER = 4, BLAST = 5, FACE = 0, STREAK = 1, AXIS = 2, FLAT = 3;

const PICS = {};
/** four grey pictures become the four channels of a stack of small ones */
async function stack(name, cols, small) {
  const B = await Promise.all([0, 1, 2, 3].map(async (c) => createImageBitmap(new Blob([await asset(`fx-${name}${c}${small ? '-s' : ''}.webp`)], { type: 'image/webp' })))), w = B[0].width, h = B[0].height, f = w / cols, n = Math.round(cols * h / f), out = new Uint8Array(n * f * f * 4), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  B.forEach((b, k) => { g.drawImage(b, 0, 0); b.close?.(); const d = g.getImageData(0, 0, w, h).data; for (let i = 0; i < n; i++) { const X = (i % cols) * f, Y = Math.floor(i / cols) * f; for (let y = 0; y < f; y++) for (let q = ((Y + y) * w + X) * 4, o = (i * f + y) * f * 4 + k, e = q + f * 4; q < e; q += 4, o += 4) out[o] = d[q]; } });
  const t = new THREE.DataArrayTexture(out, f, f, n); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** small: half the size in both directions, for phones */
export async function loadFlip(small, gl) { [PICS.air, PICS.mark] = await Promise.all([stack('air', 16, small), stack('mark', 8, small)]); PICS.air.anisotropy = 1; PICS.mark.anisotropy = 4; PICS.mark.wrapT = THREE.RepeatWrapping; for (const k in PICS) gl?.initTexture(PICS[k]); }

const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };

/** a list of quads on the graphics chip, `w` numbers each, written round and round. `lanes`: parts of it that fill up on their own, drawn one after the other */
class Reel {
  constructor(names, lanes) {
    const w = this.w = names.length * 4, n = this.n = lanes.reduce((a, b) => a + b, 0); this.d = new Float32Array(n * w); this.b = new THREE.InstancedInterleavedBuffer(this.d, w, 1).setUsage(THREE.DynamicDrawUsage); this.g = quad(); names.forEach((k, i) => this.g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4)));
    let at = 0; this.lanes = lanes.map((n) => { const l = { at, n, i: 0, top: 0, end: 0, lo: 1e9, hi: -1, a: 1e9, b: -1, r: { start: 0, count: 0 } }; at += n; return l; }); this.t = 0; this.b.onUpload(() => { for (const l of this.lanes) { l.a = 1e9; l.b = -1; } });
  }
  /** the next free place in a lane, for something that is over at `end`. Returns where its numbers start */
  take(k, end) { const l = this.lanes[k], i = l.i; l.i = (i + 1) % l.n; if (i >= l.top) l.top = i + 1; if (end > l.end) l.end = end; if (i < l.lo) l.lo = i; if (i > l.hi) l.hi = i; return (l.at + i) * this.w; }
  touch(k, i) { const l = this.lanes[k]; if (i < l.lo) l.lo = i; if (i > l.hi) l.hi = i; }
  /** send what is new, forget what is over. What was not drawn yet is sent again with the next lot. Says whether there is anything to draw */
  flush() {
    let n = 0; const R = this.b.updateRanges; R.length = 0; for (const l of this.lanes) { if (l.hi >= 0) { l.a = Math.min(l.a, l.lo); l.b = Math.max(l.b, l.hi); l.lo = 1e9; l.hi = -1; this.b.needsUpdate = true; } if (l.b >= 0) { l.r.start = (l.at + l.a) * this.w; l.r.count = (l.b - l.a + 1) * this.w; R.push(l.r); } if (l.top && this.t > l.end) { l.top = l.i = 0; } if (l.top) n = l.at + l.top; }
    this.g.instanceCount = n; return n > 0;
  }
  clear() { this.d.fill(0); for (const l of this.lanes) { l.top = l.i = 0; l.end = 0; l.lo = 0; l.hi = l.n - 1; } }
  /** after hours of play the clock starts over, so that it stays exact. `at`: where in a row the time of birth is */
  rewind(by, at) { for (let i = at; i < this.d.length; i += this.w) this.d[i] -= by; this.t -= by; for (const l of this.lanes) { l.end -= by; l.lo = 0; l.hi = l.n - 1; } }
}

const RAMP = /* glsl */`
vec3 ramp(float h){ return smoothstep(.04,.52,h)*vec3(2.5,.30,.018)+smoothstep(.34,.92,h)*vec3(3.6,1.62,.14)+smoothstep(.76,1.02,h)*vec3(2.4,3.,1.7); }
`;
/** smoke, fire, spray, sparks, flashes and rings. add() takes meters, seconds and the numbers explained there */
export class Air extends Reel {
  constructor(scene, slow, quick) {
    super(['iA', 'iB', 'iC', 'iD', 'iE', 'iF', 'iG'], [slow, quick]); this.d.fill(0);
    const V = () => new THREE.Vector3(), u = this.u = { tP: { value: PICS.air }, uT: { value: 0 }, uWind: { value: new THREE.Vector2(0.55, -0.35) }, uSun: { value: V() }, uSunD: { value: V() }, uSky: { value: V() }, uFlP: { value: V() }, uFlC: { value: V() }, uBlood: { value: new THREE.Color(0x8a0508) }, uCity: U.uCity, uNight: U.uNight };
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
attribute vec4 iA,iB,iC,iD,iE,iF,iG; uniform float uT,uNight; uniform vec2 uWind; uniform vec3 uSun,uSunD,uSky,uFlP,uFlC; uniform sampler2D uCity;
varying vec2 vUv; varying vec3 vO; flat varying vec4 vF,vC; flat varying vec3 vL,vA,vH;
void main(){
  gl_Position=vec4(2.,2.,2.,1.); float t=uT-iA.w, life=iB.w; if(t<0.||t>=life) return;
  float k=t/life, kind=floor(iE.w*.1), mode=iE.w-kind*10., dr=iF.x, gr=iF.y, fl=iF.w; vec3 p=iA.xyz, v=iB.xyz, q=v;
  if(mode!=2.){
    if(iG.w<0.){ float tl=(v.y+sqrt(max(v.y*v.y+2.*gr*(p.y-fl),0.)))/gr, a=min(t,tl); p+=v*a; p.y-=.5*gr*a*a; v.y-=gr*a; if(t>tl){ v=vec3(v.x*.55,-v.y*.36,v.z*.55); a=t-tl; p+=v*a; p.y=max(fl,p.y-.5*gr*a*a); v.y-=gr*a; } q=v; }
    else { float e=dr>0.?(1.-exp(-dr*t))/dr:t, w=dr>0.?(t-e)/dr:.5*t*t; p+=v*e; p.y-=gr*w; p.xz+=uWind*iG.w*(t-e); q=v*(dr>0.?exp(-dr*t):1.); q.y-=gr*e; }
  }
  float s=mix(iC.x,iC.y,1.-(1.-k)*(1.-k)), n=iE.y, dice=fract(iA.x*3.17+iA.z*5.31+iA.w*1.7), m=dice<.5?-1.:1., f=iE.z>0.?mod(t*iE.z+dice*n,n):k*(n-1.), f0=floor(f), r=iC.z+iC.w*t, cs=cos(r), sn=sin(r);
  vF=vec4(iE.x+f0,iE.x+(iE.z>0.?mod(f0+1.,n):min(f0+1.,n-1.)),n>1.?f-f0:0.,kind);
  vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]), To=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]), w; vec2 c=position.xy, sd=vec2(dot(uSunD,R),dot(uSunD,Y)); float bias=.08; vO=vec3(c,1e3); vUv=vec2(c.x+.5,.5-c.y);
  if(mode<.5){ vec2 o=mat2(cs,sn,-sn,cs)*vec2(c.x*m,c.y); w=p+(R*o.x+Y*o.y)*s; sd=vec2((cs*sd.x+sn*sd.y)*m,cs*sd.y-sn*sd.x); bias=.32*s; if(kind<1.5) vO=vec3(o,(p.y-fl)/s); else if(kind<3.5&&kind>2.5) bias=.55*s; }
  else if(mode<1.5){ float sp=length(q), len=max(s,min(sp*iG.z,sp*t+s)); vec3 d=q/max(sp,1e-3); w=p+d*(c.x-.5)*len+normalize(cross(d,To))*c.y*s; sd=vec2(0.,1.); }
  else if(mode<2.5){ vec3 d=normalize(v), e=normalize(cross(To,d)); w=p+d*(c.x+iG.z)*s+e*c.y*m*s*(iG.w>0.?iG.w:1.); sd=vec2(dot(uSunD,d),dot(uSunD,e)*m); bias=.25; }
  else { w=p+vec3(cs*c.x+sn*c.y,0.,sn*c.x-cs*c.y)*s; bias=.12; }
  vec4 a=projectionMatrix*viewMatrix*vec4(w,1.), b=projectionMatrix*viewMatrix*vec4(w+To*bias,1.); a.z=b.z/b.w*a.w; gl_Position=a;
  vC=vec4(iD.rgb,iD.w*clamp(k/max(iG.x,1e-4),0.,1.)*(1.-smoothstep(iG.y,1.001,k)));
  vec3 lm=texture2D(uCity,p.xz/${WORLD.toFixed(1)}+.5).rgb; lm*=lm*4.4*uNight; lm/=1.+.42*max(lm.r,max(lm.g,lm.b)); lm*=exp(-max(p.y-.5,0.)*.16)*.8; vec3 fd=uFlP-p; vA=uSky+lm+uFlC/(1.+dot(fd,fd)*.16); vL=uSun; vH=vec3(sd,iF.z);
}`,
      fragmentShader: /* glsl */`
precision highp sampler2DArray; uniform sampler2DArray tP; uniform vec3 uBlood; varying vec2 vUv; varying vec3 vO; flat varying vec4 vF,vC; flat varying vec3 vL,vA,vH;
${RAMP}
void main(){
  vec4 a=texture(tP,vec3(vUv,vF.x)); if(vF.z>.01) a=mix(a,texture(tP,vec3(vUv,vF.y)),vF.z); float kind=vF.w, al=vC.a; vec3 c=vec3(0.);
  if(kind<1.5){
    // a round puff that reaches into the ground fades out there instead of ending in a line
    if(vO.z<2.){ float y=vO.z+vO.y*.65+.76*sqrt(max(.17-dot(vO.xy,vO.xy),0.)); al*=smoothstep(-.02,.16,y); }
    float e=(1.-vC.a)*.4, d=clamp((a.a-e)/(1.-e),0.,1.)*al; vec2 s=(a.rg*2.-1.)*vH.xy*vec2(1.,1.35);
    if(kind>.5){ float h=a.r*1.3/max(a.a,.06); s.x=0.; c=ramp(min(h*vH.z,1.05))*a.a*al; d*=1.-.75*smoothstep(.35,.9,h*vH.z); }
    c+=vC.rgb*(max(a.b*.75+s.x+s.y,0.)*vL+a.b*vA)*d; al=d; }
  else if(kind<2.5){ float t=a.b; al*=a.a*(.55+.45*smoothstep(.02,.3,t)); vec3 n=vec3(a.rg*2.-1.,.6); float g=max(dot(normalize(n),vec3(vH.xy*.7,.7)),0.); c=(uBlood*vC.rgb*mix(1.1,.45,min(t*1.5,1.))*(vA*1.2+vL*g)+vL*.16*g*g*g*g*g*g*g*g*g*g*g*g*smoothstep(.1,.4,t))*al; }
  else if(kind<3.5){ float g=a.r; if(abs(vF.x-${BOOK.ball[0].toFixed(1)})<.5) g=pow(max(1.-2.*length(vUv-.5),0.),2.4); c=vC.rgb*g*al; al=0.; }
  else if(kind<4.5){ vec3 n=vec3(a.rg*2.-1.,.7); float g=max(dot(normalize(n),vec3(vH.xy*.7,.7)),0.); al*=a.a; c=vC.rgb*(vA*.8+vL*(.18+.4*g+1.2*g*g*g*g*g*g*g*g))*al; al*=.55; }
  else { c=ramp(min(a.r*vH.z,1.05))*min(a.a*1.8,1.)*al*vC.rgb; al*=a.a*.4; }
  if(max(al,max(c.r,c.g))<.002) discard; gl_FragColor=vec4(c,al);
}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.visible = false; scene.add(this.mesh);
  }
  /**
   * One flying picture. b: the book, or [first, count]; kind and face: see above; wait: starts later; fps: goes round instead of once through; s0, s1: size; rot, vr: turn;
   * r, gr, b_, a: color; heat; fin, fout: when it is all there and when it starts to go, as a share of its life; floor: the ground it fades into or bounces off;
   * len: seconds of its way a streak is long, or where on an axis the picture hangs; wind: how much it drifts, -1 bounces once
   */
  add(o) {
    const B = typeof o.b === 'string' ? BOOK[o.b] : o.b, L = o.life ?? 1, t = this.t + (o.wait || 0), kind = o.kind ?? SMOKE, j = this.take(o.lane ?? (kind < 2 ? 0 : 1), t + L), d = this.d, s0 = o.s0 ?? 1, a = o.a ?? 1;
    d[j] = o.x; d[j + 1] = o.y; d[j + 2] = o.z; d[j + 3] = t; d[j + 4] = o.vx || 0; d[j + 5] = o.vy || 0; d[j + 6] = o.vz || 0; d[j + 7] = L; d[j + 8] = s0; d[j + 9] = o.s1 ?? s0; d[j + 10] = o.rot || 0; d[j + 11] = o.vr || 0; d[j + 12] = o.r ?? 1; d[j + 13] = o.gr ?? 1; d[j + 14] = o.bl ?? 1; d[j + 15] = a;
    d[j + 16] = B[0]; d[j + 17] = B[1]; d[j + 18] = o.fps || 0; d[j + 19] = kind * 10 + (o.face || 0); d[j + 20] = o.drag || 0; d[j + 21] = o.g || 0; d[j + 22] = o.heat ?? 1; d[j + 23] = o.floor ?? -99; d[j + 24] = o.fin ?? 0; d[j + 25] = o.fout ?? 0.6; d[j + 26] = o.len || 0; d[j + 27] = o.wind || 0;
  }
  /** light for everything in the air: sun, sky and the one flash there is. The sky only tints smoke half as much as it does the street, or night dust turns purple */
  light(g) {
    const u = this.u, s = g.sun, l = g.flashes[0], h = g.hemi, k = s.intensity / Math.PI; u.uSun.value.set(s.color.r * k, s.color.g * k, s.color.b * k); u.uSunD.value.copy(g.sunDir); const q = h.intensity / Math.PI * 0.75, e = (g.scene.environmentIntensity || 0) * 0.42; u.uSky.value.set((h.color.r * 0.7 + h.groundColor.r * 0.3) * q + e, (h.color.g * 0.7 + h.groundColor.g * 0.3) * q + e, (h.color.b * 0.7 + h.groundColor.b * 0.3) * q + e * 1.1); const v = u.uSky.value, m = v.x * 0.3 + v.y * 0.5 + v.z * 0.2; v.set(v.x + (m - v.x) * 0.45, v.y + (m - v.y) * 0.45, v.z + (m - v.z) * 0.45);
    const f = l.intensity * 0.02; u.uFlP.value.copy(l.position); u.uFlC.value.set(l.color.r * f, l.color.g * f, l.color.b * f);
  }
  update(dt) { this.t += dt; this.u.uT.value = this.t; this.mesh.visible = this.flush(); }
}

/** what lies on the ground or sticks to a wall: blood, soot, holes, prints. Blood spreads, shines, dries and is gone */
export class Marks extends Reel {
  constructor(scene, fixed, n) {
    super(['mA', 'mB', 'mC', 'mD', 'mE'], [n, fixed]); const u = this.u = { tM: { value: PICS.mark }, uT: { value: 0 } };
    const m = this.material = patch(new THREE.MeshStandardMaterial({ color: 0x8a0508, transparent: true, roughness: 0.16, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), { name: 'marks', uniforms: u,
      vhead: 'attribute vec4 mA,mB,mC,mD,mE; uniform float uT; varying vec2 vQ; flat varying vec4 vM,vK; flat varying vec3 vTx,vTy;\n',
      vert: [['#include <beginnormal_vertex>', `vec3 objectNormal=normalize(cross(mB.xyz,mC.xyz)); float age=uT-mA.w; bool on=age>=0.&&age<mE.x;`], ['#include <begin_vertex>', `vec3 transformed=on?mA.xyz+mB.xyz*position.x+mC.xyz*position.y:vec3(0.,-999.,0.); vQ=vec2(position.x+.5,.5-position.y); float gw=mC.w>0.?clamp(age/mC.w,0.,1.):1.;
        vM=vec4(mB.w,mE.y,mix(mE.z,1.,sqrt(gw)),clamp((age-mC.w)/mE.w,0.,1.)); vK=vec4(mD.rgb,mD.w*(1.-smoothstep(mE.x-min(mE.x*.3,8.),mE.x,age))); vTx=normalize(normalMatrix*mB.xyz); vTy=normalize(normalMatrix*mC.xyz);`]],
      head: 'precision highp sampler2DArray; uniform sampler2DArray tM; varying vec2 vQ; flat varying vec4 vM,vK; flat varying vec3 vTx,vTy;\n',
      frag: [['#include <map_fragment>', `vec4 mk=texture(tM,vec3(vQ,vM.x)); float mth=0.,mcv=mk.a, dry=vM.w;
        if(vM.y<.5){ mth=mk.b-(1.-vM.z); mcv*=smoothstep(0.,.045,mth); float th=smoothstep(.0,.26,mth); dry=clamp(dry*1.35-th*.35,0.,1.); diffuseColor.rgb=diffuse*vK.rgb*mix(.60,.17,th)*mix(1.,.5,dry)+vec3(.006,.003,.002)*dry; diffuseColor.a=mcv*mix(.80,.97,th)*vK.a; }
        else { diffuseColor.rgb=vK.rgb*mk.b; diffuseColor.a=mcv*vK.a; }
        if(diffuseColor.a<.004) discard;`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor=vM.y<.5?mix(.17,.66,dry):.94;'],
      ['#include <normal_fragment_maps>', 'normal=normalize(normal*(vM.y<.5?1.4:.8)+(vTx*(mk.r*2.-1.)+vTy*(mk.g*2.-1.))*(vM.y<.5?1.1:1.5)); if(vM.y<.5){ float rim=1.-smoothstep(.02,.16,mth); normal=normalize(normal-vec3(dFdx(mth),dFdy(mth),0.)*7.*rim*(1.-dry)+(texture2D(uNoise,vWPos.xz*.9).rgb-.5)*.16); }'],
      ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n if(vM.y<.5){ float w_=1.-dry*.8; reflectedLight.directSpecular*=1.+1.6*w_; reflectedLight.indirectSpecular*=vec3(1.5,1.25,1.05)*(.7+.3*w_); }']] });
    this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; this.mesh.visible = false; scene.add(this.mesh);
  }
  /**
   * One stain. b: which picture; x, y, z: its middle; s, l: how wide and how long; a: which way its top points on the ground, or n: [x, z] the way a wall faces, with a as its turn there;
   * wait: when it gets there; grow, from: seconds until it has spread, and how much is there at once; matte: paint and holes instead of blood; dry: seconds until it is dry; k: strength
   */
  add(o) {
    const L = o.life ?? 60, t = this.t + (o.wait || 0), k = o.pin ? 1 : 0, j = this.take(k, t + L), d = this.d, B = MARK[o.b]; d[j + 3] = t; this.lay(j, o); d[j + 7] = B[0] + (o.i ?? 0) % B[1]; d[j + 11] = o.grow || 0; d[j + 12] = o.r ?? 1; d[j + 13] = o.gr ?? 1; d[j + 14] = o.bl ?? 1; d[j + 15] = o.k ?? 1; d[j + 16] = L; d[j + 17] = o.matte ? 1 : 0; d[j + 18] = o.from ?? 1; d[j + 19] = o.dry ?? 26; return j;
  }
  /** put it somewhere */
  lay(j, o) {
    const d = this.d, s = o.s ?? 1, l = o.l ?? s, c = Math.cos(o.a || 0), q = Math.sin(o.a || 0); d[j] = o.x; d[j + 1] = o.y; d[j + 2] = o.z;
    if (o.n) { const [nx, nz] = o.n; d[j + 4] = nz * c * s; d[j + 5] = q * s; d[j + 6] = -nx * c * s; d[j + 8] = -nz * q * l; d[j + 9] = c * l; d[j + 10] = nx * q * l; } else { d[j + 4] = -c * s; d[j + 5] = 0; d[j + 6] = q * s; d[j + 8] = q * l; d[j + 9] = 0; d[j + 10] = c * l; }
  }
  update(dt) { this.t += dt; this.u.uT.value = this.t; this.mesh.visible = this.flush(); }
}
