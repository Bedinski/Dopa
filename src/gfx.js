// Renderer, shared material patch, time of day and the post stack.
import * as THREE from 'three';
import { EXRLoader } from '../vendor/addons/loaders/EXRLoader.js';
import { asset, clamp, lerp, damp, FOV } from './util.js';

export const WORLD = 512, LAMP = 2.6; // metres covered by the baked map of lamp light (rgb, square roots) and open sky (a), and what full brightness stands for

const px = (r, g, b, a = 255) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };

// Uniforms every patched material shares. Updating one value here updates the whole city.
export const U = {
  uNight: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 }, uCity: { value: px(0, 0, 0) }, uNoise: { value: px(128, 128, 128) }, uGrime: { value: px(0, 0, 128) },
  uFocusS: { value: new THREE.Vector2() }, uFocusD: { value: 1 }, uCut: { value: 0 }, uWin: { value: new THREE.Vector4(0, 0, 1, 0) }, uResY: { value: 1 }, uCloud: { value: 0.3 }, uLit: { value: 0.5 },
};

const FRAG_HEAD = /* glsl */`
varying vec3 vWPos; varying float vVDepth;
uniform float uNight, uWet, uTime, uFocusD, uCut, uResY, uCloud, uLit; uniform vec4 uWin; uniform vec2 uFocusS; uniform sampler2D uCity, uNoise, uGrime;
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec4 cityMap(vec2 xz){ return texture2D(uCity, xz/${WORLD.toFixed(1)}+.5); }
vec3 cityLight(vec2 xz){ vec3 c=cityMap(xz).rgb; return c*c*${LAMP.toFixed(1)}; }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
`;
const CUT = /* glsl */`
  if(uWin.w>.01 && vVDepth<uWin.z-2.2 && vWPos.y>1.3){ vec2 wd=(gl_FragCoord.xy-uWin.xy)/uResY; wd.y*=.8; if(smoothstep(.65,1.,length(wd)/(.17*uWin.w))<ign(gl_FragCoord.xy)+.001) discard; }
  if(uCut>.01 && vVDepth<uFocusD-2.2 && vWPos.y>1.3){
    vec2 cd=(gl_FragCoord.xy-uFocusS)/uResY; cd.y*=.8; float cr=length(cd);
    if(smoothstep(.7,1.,cr/(.3*uCut))<ign(gl_FragCoord.xy)+.001) discard;
  }
`;
// Three things every surface knows without an extra light: how much sky it sees between the houses, clouds drifting over the sun, and
// at night the lamps and signs round it. Which way a lamp stands is read from the slope of the light on the ground, so people are lit from one side.
const LIT = (h) => /* glsl */`
  if(uCloud>.01){ float cs=1.-smoothstep(.42,.68,texture2D(uNoise,vWPos.xz*.0032+uTime*.0016).r)*uCloud; reflectedLight.directDiffuse*=cs; reflectedLight.directSpecular*=cs; }
  { vec4 cm=cityMap(vWPos.xz); float sky=mix(1.,mix(.2,.45,uNight)+mix(.8,.55,uNight)*cm.a,exp(-max(vWPos.y-.4,0.)*.16)); reflectedLight.indirectDiffuse*=sky; reflectedLight.indirectSpecular*=.35+.65*sky;
  if(uNight>.004){ vec3 lm=cm.rgb*cm.rgb*${LAMP.toFixed(1)}*uNight; float l0=lum(lm)+.02, hf=exp(-max(vWPos.y-.5,0.)*${h});
    vec2 gr=vec2(lum(cityLight(vWPos.xz+vec2(1.6,0.))),lum(cityLight(vWPos.xz+vec2(0.,1.6))))*uNight+.02; gr=clamp((gr-l0)/l0,-1.,1.);
    vec3 Lw=normalize(vec3(gr.x*3.4,1.,gr.y*3.4)), Lv=(viewMatrix*vec4(Lw,0.)).xyz, Hv=normalize(Lv+geometryViewDir); float nl=max(dot(geometryNormal,Lv),0.), sh=2./(material.roughness*material.roughness*material.roughness*material.roughness+.004)-2.;
    reflectedLight.directDiffuse+=lm*hf*diffuseColor.rgb*(.16+.84*nl)*(1.-metalnessFactor*.8);
    reflectedLight.directSpecular+=lm*hf*material.specularColor*nl*pow(max(dot(geometryNormal,Hv),0.),min(sh,400.))*(min(sh,400.)+8.)*.04; } }
`;

/** Patch a standard/physical material. opts: cut, height, frag:[[marker,code]], vert:[[marker,code]], head, vhead, uniforms */
export function patch(mat, o = {}) {
  const key = JSON.stringify([o.name || '', !!o.cut, o.height || 0.16]);
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying float vVDepth;\n' + (o.vhead || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp_=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp_=instanceMatrix*wp_;
        #endif
        vWPos=(modelMatrix*wp_).xyz; vVDepth=-mvPosition.z; }`);
    for (const [m, c] of o.vert || []) s.vertexShader = s.vertexShader.replace(m, c);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD + (o.head || ''));
    if (o.cut) s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', CUT);
    for (const [m, c] of o.frag || []) s.fragmentShader = s.fragmentShader.replace(m, c);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LIT((o.height || 0.16).toFixed(3)));
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

/* ---------- time of day ---------- */
const C = (h) => new THREE.Color(h);
// hour, sun colour, sun power, elevation, sky, ground, hemi power, env power, exposure, grade tint, night
const KEYS = [
  [0, C(0xa4b8e4), 1.8, 0.95, C(0x64769a), C(0x46444a), 2.1, 0.55, 1.6, C(0xf2f0f4), 1],
  [4.8, C(0xa4b8e4), 1.8, 0.9, C(0x64769a), C(0x46444a), 2.1, 0.55, 1.6, C(0xf2f0f4), 1],
  [6.2, C(0xffa56e), 2.2, 0.36, C(0x7e92bc), C(0x4e443e), 0.6, 0.42, 1.2, C(0xffeadc), 0.5],
  [8, C(0xffd9ac), 5, 0.62, C(0x9dbbe2), C(0x8a7c68), 0.66, 0.5, 1.16, C(0xfff8ee), 0],
  [13, C(0xfff0da), 6.6, 1.0, C(0xa4c2ea), C(0x968a74), 0.66, 0.5, 1.04, C(0xffffff), 0],
  [16.5, C(0xffd298), 6.4, 0.66, C(0x9cb8e2), C(0x907c62), 0.66, 0.5, 1.1, C(0xfff8ec), 0],
  [18.4, C(0xffa05c), 5.2, 0.38, C(0x8a9ecc), C(0x745844), 0.66, 0.46, 1.14, C(0xffeede), 0.2],
  [19.6, C(0xff6e48), 1.8, 0.32, C(0x5e6ea2), C(0x40363c), 1.0, 0.44, 1.3, C(0xf8e8e4), 0.7],
  [20.8, C(0xa0b2e2), 1.6, 0.8, C(0x64769c), C(0x46444a), 2.0, 0.55, 1.58, C(0xf0eef6), 1],
  [24, C(0xa4b8e4), 1.8, 0.95, C(0x64769a), C(0x46444a), 2.1, 0.55, 1.6, C(0xf2f0f4), 1],
];

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const quadGeo = new THREE.BufferGeometry();
quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
quadGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));

export class Gfx {
  constructor(canvas, quality) {
    this.q = quality;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    { const S = r.shadowMap, draw = S.render, B = this.bodies = []; S.render = (...a) => { const W = this.scene.userData.casters || []; for (const m of W) m.visible = true; for (const m of B) { m.userData.full = m.geometry; m.geometry = m.userData.low; } draw.apply(S, a); for (const m of B) m.geometry = m.userData.full; for (const m of W) m.visible = false; }; } // people cast the shadow of their light mesh, and walls have a mesh that is only a shadow
    r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.maxAniso = Math.min(8, r.capabilities.getMaxAnisotropy());
    this.scene = new THREE.Scene(); this.scene.background = C(0x0d1c26); this.scene.updateMatrixWorld = function (force) { for (const c of this.children) if (c.visible) c.updateMatrixWorld(force); }; // the scene itself never moves, and nobody looks at what is switched off
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 4, 320);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true;
    const sh = this.sun.shadow; sh.mapSize.set(quality.shadow, quality.shadow); sh.bias = -0.0006; sh.normalBias = 0.05; sh.radius = 1.6;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    // two pooled point lights: explosions and muzzle flashes
    this.flashes = [0].map(() => { const l = new THREE.PointLight(0xffaa55, 0, 26, 1.6); l.position.y = -50; this.scene.add(l); return l; });
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.hour = 16.4; this.dayLength = 720; this.rain = 0; this.rainTarget = 0; this.rainTimer = 150;
    this.scale = 1; this.tilt = 1; this.tint = C(0xffffff); this.exposure = 1; this.damage = 0; this.slow = 0; this.avg = 16; this.settle = 0;
    this.sunDir = new THREE.Vector3(); this._v = new THREE.Vector3(); this._w = new THREE.Vector3(); this._p = new THREE.Vector3();
    this.buildPost(); this.resize();
  }

  async loadEnv() {
    const pm = new THREE.PMREMGenerator(this.renderer), L = new EXRLoader();
    const load = async (f) => { const d = L.parse(await asset(f)), t = new THREE.DataTexture(d.data, d.width, d.height, d.format, d.type); t.colorSpace = THREE.LinearSRGBColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.mapping = THREE.EquirectangularReflectionMapping; const e = pm.fromEquirectangular(t).texture; t.dispose(); return e; };
    [this.envDay, this.envNight] = await Promise.all([load('sunset.exr'), load('night.exr')]);
    pm.dispose(); this.scene.environment = this.envDay; this.scene.environmentRotation.y = 2.2;
  }

  flash(x, y, z, color, power, life = 0.12) {
    const l = this.flashes.reduce((a, b) => (a.intensity < b.intensity ? a : b));
    l.position.set(x, y, z); l.color.set(color); l.intensity = power; l.userData.k = 3 / life;
  }

  /* ---------- post ---------- */
  buildPost() {
    const mk = (fs, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...extra });
    const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() });
    this.quad = new THREE.Mesh(quadGeo); this.quad.frustumCulled = false; this.qScene = new THREE.Scene(); this.qScene.add(this.quad); this.qCam = new THREE.Camera();
    this.mAO = mk(/* glsl */`
      varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uPx; uniform vec4 uProj; uniform vec2 uNF; uniform float uScale;
      float vz(vec2 u){ float d=texture2D(tDepth,u).x; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
      vec3 vp(vec2 u){ u=(floor(u/uPx)+.5)*uPx; float z=vz(u); return vec3((u*2.-1.)*uProj.xy*z,-z); }
      void main(){
        vec2 o0=vUv+uPx*.25; vec3 p=vp(o0); if(-p.z>uNF.y*.98){ gl_FragColor=vec4(1.); return; }
        vec3 r=vp(o0+vec2(uPx.x,0.)),l=vp(o0-vec2(uPx.x,0.)),t=vp(o0+vec2(0.,uPx.y)),b=vp(o0-vec2(0.,uPx.y));
        vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b;
        vec3 n=normalize(cross(dx,dy)); float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853, o=0.;
        float R=1.9*uScale/-p.z;
        for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.; a+=2.399963; vec2 u=vUv+vec2(cos(a),sin(a))*f*R*vec2(uPx.x/uPx.y,1.);
          vec3 v=vp(u)-p; float d=length(v)+1e-4; o+=max(0.,dot(n,v)/d-.12)*smoothstep(2.6,.6,d); }
        gl_FragColor=vec4(vec3(clamp(1.-o/12.*2.1,0.,1.)),1.);
      }`, { tDepth: T(), uPx: V2(), uProj: { value: new THREE.Vector4() }, uNF: V2(), uScale: { value: 1 } });
    this.mDown = mk(/* glsl */`
      varying vec2 vUv; uniform sampler2D t; uniform vec2 uPx; uniform float uThr;
      vec3 s(vec2 o){ vec3 c=min(texture2D(t,vUv+o*uPx).rgb,vec3(24.)); if(uThr>0.){ float m=max(c.r,max(c.g,c.b)); c*=max(0.,m-uThr)/max(m,1e-3); } return c; }
      void main(){ gl_FragColor=vec4((s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25,1.); }`, { t: T(), uPx: V2(), uThr: { value: 0 } });
    this.mUp = mk(/* glsl */`
      varying vec2 vUv; uniform sampler2D t; uniform vec2 uPx; uniform float uK;
      void main(){ vec3 c=texture2D(t,vUv).rgb*4.; vec2 p=uPx; 
        c+=(texture2D(t,vUv+vec2(p.x,0.)).rgb+texture2D(t,vUv-vec2(p.x,0.)).rgb+texture2D(t,vUv+vec2(0.,p.y)).rgb+texture2D(t,vUv-vec2(0.,p.y)).rgb)*2.;
        c+=texture2D(t,vUv+p).rgb+texture2D(t,vUv-p).rgb+texture2D(t,vUv+vec2(p.x,-p.y)).rgb+texture2D(t,vUv+vec2(-p.x,p.y)).rgb;
        gl_FragColor=vec4(c/16.*uK,1.); }`, { t: T(), uPx: V2(), uK: { value: 1 } }, { blending: THREE.AdditiveBlending });
    this.mFinal = mk(/* glsl */`
      varying vec2 vUv; uniform sampler2D tC,tB,tA,tS; uniform vec2 uPx,uPxA; uniform float uExp,uAO,uTilt,uTime,uDmg,uSlow,uBloom; uniform vec2 uLook; uniform vec3 uTint,uTrip,uEye,uW0,uW1,uW2,uWf; uniform vec4 uWk;
      // AgX (Troy Sobotka, fitted by Benjamin Wrensch): bright colours go pale the way they do on film, instead of turning into poster paint
      vec3 film(vec3 v){ const mat3 a=mat3(.842479,.0423282,.0423757,.0784336,.8784686,.0784336,.0792237,.0791661,.879143); const mat3 b=mat3(1.196879,-.0528969,-.0529716,-.0980209,1.1519031,-.0980435,-.0990297,-.0989612,1.1510737);
        v=clamp((log2(max(a*v,1e-7))+12.47393)/16.5,0.,1.); vec3 q=v*v, w=q*q; v=15.5*w*q-40.14*w*v+31.96*w-6.868*q*v+.4298*q+.1191*v-.00232; v=pow(max(v,0.),vec3(uLook.x)); float l=dot(v,vec3(.2126,.7152,.0722)); v=b*(vec3(l)+(v-l)*uLook.y); return pow(clamp(v,0.,1.),vec3(2.2)); }
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){
        vec2 c=vUv-.5, uv=vUv;
        // drugs: x lets the colours drift, y closes in, z splits them a little. Nothing moves that should stand still
        vec3 col=texture2D(tC,uv).rgb;
        if(uTrip.z>0.){ vec2 q=c*uTrip.z*.014; col.r=texture2D(tC,uv+q).r; col.b=texture2D(tC,uv-q).b; }
        // light unsharp keeps the asphalt and brick crisp
        vec3 nb=(texture2D(tC,uv+vec2(uPx.x,0.)).rgb+texture2D(tC,uv-vec2(uPx.x,0.)).rgb+texture2D(tC,uv+vec2(0.,uPx.y)).rgb+texture2D(tC,uv-vec2(0.,uPx.y)).rgb)*.25;
        col=max(col+clamp(col-nb,-.25,.25)*.22,0.);
        if(uAO>0.){ float a=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) a+=texture2D(tA,vUv+vec2(float(x),float(y))*uPxA*1.3).r; col*=mix(1.,a/9.,uAO); }
        // tilt-shift: miniature depth of field at the top and bottom of frame
        float ts=smoothstep(.34,.7,abs(c.y+.02))*uTilt*.7; if(ts>.004){ vec3 sf=(texture2D(tS,vUv+uPx*vec2(3.,1.)).rgb+texture2D(tS,vUv+uPx*vec2(-1.,3.)).rgb+texture2D(tS,vUv+uPx*vec2(-3.,-1.)).rgb+texture2D(tS,vUv+uPx*vec2(1.,-3.)).rgb)*.25; col=mix(col,sf,ts); }
        col+=texture2D(tB,vUv).rgb*uBloom;
        col*=uExp*mix(vec3(1.),uTint,.75); col*=1.-dot(c,c)*.7;
        col=film(col);
        // shadows lean to blue-green, highlights to straw, and black is never quite black
        float l=dot(col,vec3(.2126,.7152,.0722)), s0=sqrt(l); col=mix(vec3(l),col,1.-uSlow*.45); col*=mix(vec3(.9,1.,1.1),vec3(1.035,1.,.94),smoothstep(.05,.75,s0)); col+=vec3(.0016,.0022,.003)*(1.-s0);
        if(uTrip.x>0.){ float a=uTrip.x*1.25*sin(uTime*.8+vUv.x*3.+vUv.y*2.); const vec3 k=vec3(.57735); col=max(col*cos(a)+cross(k,col)*sin(a)+k*dot(k,col)*(1.-cos(a)),0.); }
        if(uTrip.y>0.) col*=1.-uTrip.y*smoothstep(.12,.6,length(c))*(.93+.07*sin(uTime*1.4));
        // a trip: inside the ring the city wears three other colours, and a comic book has ink and flat paint
        if(uWk.x>0.){ float r=length((vUv-uWf.xy)/uPx)*uPx.y, m=smoothstep(uWf.z,uWf.z-.05,r);
          if(m>0.){ float ink=0.; if(uWk.y>0.){ const vec3 w=vec3(.2126,.7152,.0722); vec2 o=uPx*1.5; vec3 a=texture2D(tC,vUv+vec2(o.x,0.)).rgb,b=texture2D(tC,vUv-vec2(o.x,0.)).rgb,d=texture2D(tC,vUv+vec2(0.,o.y)).rgb,e=texture2D(tC,vUv-vec2(0.,o.y)).rgb, f=texture2D(tC,vUv).rgb; float av=dot(a+b+d+e,w)*.25; col*=(av+.004)/(dot(f,w)+.004); ink=smoothstep(.6,1.3,(length(a-b)+length(d-e))/(av+.12)); }
            float L=dot(col,vec3(.2126,.7152,.0722)), s=sqrt(L), hi=max(col.r,max(col.g,col.b)), sa=(hi-min(col.r,min(col.g,col.b)))/(hi+.03);
            // grey things take the new colours, colourful things get louder
            vec3 g=s<.5?mix(uW0,uW1,s*2.):mix(uW1,uW2,s*2.-1.), q=max(mix(mix(vec3(L),col,1.4),g,uWk.x*(1.-.72*smoothstep(.4,.8,sa))),0.);
            if(uWk.z>0.){ vec3 st=floor(sqrt(min(q,1.))*7.+.5)/7.; q=mix(q,st*st,uWk.z); }
            q=mix(q,vec3(.02,.015,.03),ink*uWk.y);
            col=mix(col,q,m); }
          col+=uW2*smoothstep(.03,0.,abs(r-uWf.z))*.7; }
        // focus: everything away from the person you are looking at goes dark and grey
        if(uEye.z>0.){ float r=length((vUv-uEye.xy)/uPx)*min(uPx.x,uPx.y); col=mix(col,vec3(.05,.06,.1)*(l+.05),smoothstep(.3,.62,r)*uEye.z); }
        col=mix(col,vec3(.62,.02,.05)*(l+.25),uDmg*smoothstep(.2,.75,length(c)));
        col=mix(col*12.92,1.055*pow(max(col,1e-5),vec3(1./2.4))-.055,step(.0031308,col));
        col+=(h(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.022;
        gl_FragColor=vec4(col,1.);
      }`, { tC: T(), tB: T(), tA: T(), tS: T(), uPx: V2(), uPxA: V2(), uExp: { value: 1 }, uAO: { value: 1 }, uTilt: { value: 1 }, uTime: U.uTime, uDmg: { value: 0 }, uSlow: { value: 0 }, uBloom: { value: 0.12 }, uLook: { value: new THREE.Vector2(1.32, 1.12) }, uTint: { value: this.tint }, uTrip: { value: new THREE.Vector3() }, uW0: { value: new THREE.Color() }, uW1: { value: new THREE.Color() }, uW2: { value: new THREE.Color() }, uWf: { value: new THREE.Vector3(0.5, 0.5, 0) }, uWk: { value: new THREE.Vector4() }, uEye: { value: this.eye = new THREE.Vector3(0.5, 0.5, 0) } });
  }

  /** 32 bits a pixel instead of 64 where the GPU can draw to it: half the memory traffic, and the final grain hides the difference */
  format() {
    if (this.fmt) return this.fmt; const g = this.renderer.getContext(), wide = { type: THREE.HalfFloatType }; this.fmt = wide; if (!this.renderer.extensions.has('EXT_color_buffer_float')) return wide;
    const most = g.getInternalformatParameter(g.RENDERBUFFER, g.R11F_G11F_B10F, g.SAMPLES), t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.R11F_G11F_B10F, 4, 4); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE && most?.[0] >= 4) this.fmt = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat }; g.deleteFramebuffer(f); g.deleteTexture(t); this.renderer.resetState(); return this.fmt;
  }

  resize() {
    const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), pr = Math.min(devicePixelRatio || 1, this.q.dpr) * this.scale;
    this.renderer.setPixelRatio(1); this.renderer.setSize(Math.max(2, Math.round(w * pr)), Math.max(2, Math.round(h * pr)), false);
    const W = this.W = this.renderer.domElement.width, H = this.H = this.renderer.domElement.height;
    this.rts?.forEach((t) => t.dispose()); this.depthTex?.dispose();
    const opt = { ...this.format(), minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };
    this.depthTex = this.q.ao ? new THREE.DepthTexture(W, H, THREE.UnsignedIntType) : null; // only ambient occlusion reads depth
    this.main = new THREE.WebGLRenderTarget(W, H, { ...opt, depthBuffer: true, samples: this.q.msaa, resolveDepthBuffer: !!this.depthTex, ...(this.depthTex ? { depthTexture: this.depthTex } : {}) });
    this.ao = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.soft = new THREE.WebGLRenderTarget(W >> 1, H >> 1, opt);
    this.bl = []; for (let i = 0; i < 5; i++) this.bl.push(new THREE.WebGLRenderTarget(Math.max(1, W >> (i + 2)), Math.max(1, H >> (i + 2)), opt));
    this.rts = [this.main, this.ao, this.soft, ...this.bl];
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  pass(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.qScene, this.qCam); }

  render() {
    const r = this.renderer, set = this.set, cam = set ? set.cam : this.camera, ao = this.q.ao && !set; r.info.reset();
    U.uResY.value = this.H;
    r.autoClear = true; r.setRenderTarget(this.main); r.render(set ? set.scene : this.scene, cam); r.autoClear = false;
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    if (ao) {
      const u = this.mAO.uniforms; u.tDepth.value = this.depthTex; u.uPx.value.set(1 / this.W, 1 / this.H); u.uProj.value.set(tan * cam.aspect, tan, 0, 0); u.uNF.value.set(cam.near, cam.far); u.uScale.value = 1 / (2 * tan);
      this.pass(this.mAO, this.ao);
    }
    const glow = this.q.glow !== false || !!set, soft = this.q.tilt && !set && this.tilt > 0.01, d = this.mDown.uniforms; if (glow || soft) { d.t.value = this.main.texture; d.uPx.value.set(1 / this.W, 1 / this.H); d.uThr.value = 0; this.pass(this.mDown, this.soft); }
    if (glow) { d.uThr.value = 1.15; let src = this.soft; // glow starts from the soft copy, at a quarter of the size
    for (let i = 0; i < 5; i++) { d.t.value = src.texture; d.uPx.value.set(1 / src.width, 1 / src.height); this.pass(this.mDown, this.bl[i]); src = this.bl[i]; d.uThr.value = 0; }
    const up = this.mUp.uniforms;
    for (let i = 4; i > 0; i--) { up.t.value = this.bl[i].texture; up.uPx.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); this.pass(this.mUp, this.bl[i - 1]); } }
    const f = this.mFinal.uniforms; f.tC.value = this.main.texture; f.tB.value = this.bl[0].texture; f.tA.value = this.ao.texture; f.tS.value = this.soft.texture;
    f.uPx.value.set(1 / this.W, 1 / this.H); f.uPxA.value.set(1 / this.ao.width, 1 / this.ao.height); f.uAO.value = ao ? 0.85 : 0; f.uTilt.value = soft ? 0.9 * this.tilt : 0;
    f.uExp.value = set ? set.exposure : this.exposure; f.uDmg.value = this.damage; f.uSlow.value = this.slow; f.uBloom.value = glow ? lerp(0.07, 0.15, U.uNight.value) : 0;
    this.pass(this.mFinal, null);
  }

  /** build every shader now, so the first explosion or nightfall does not stutter */
  warm() { this.renderer.setRenderTarget(this.main); this.renderer.compile(this.scene, this.camera); this.renderer.setRenderTarget(null); }

  /** advance clock + weather, and place the shadow camera around the focus point */
  update(dt, focus) {
    this.hour = (this.hour + dt * 24 / this.dayLength * (this.hour > 21 || this.hour < 5 ? 1.7 : 1)) % 24; U.uTime.value += dt;
    let i = 0; while (KEYS[i + 1][0] < this.hour) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = (this.hour - a[0]) / (b[0] - a[0]);
    this.rainTimer -= dt; if (this.rainTimer < 0) { this.rainTarget = this.rainTarget ? 0 : 1; this.rainTimer = this.rainTarget ? 70 + Math.random() * 60 : 170 + Math.random() * 160; }
    this.rain = damp(this.rain, this.rainTarget, 0.35, dt);
    U.uWet.value = this.rainTarget ? damp(U.uWet.value, 1, 0.16, dt) : damp(U.uWet.value, 0.12 * lerp(a[10], b[10], t), 0.03, dt);
    this.sun.color.copy(a[1]).lerp(b[1], t); this.sun.intensity = lerp(a[2], b[2], t) * (1 - this.rain * 0.55);
    this.hemi.color.copy(a[4]).lerp(b[4], t); this.hemi.groundColor.copy(a[5]).lerp(b[5], t); this.hemi.intensity = lerp(a[6], b[6], t) * (1 + this.rain * 0.25);
    this.scene.environmentIntensity = lerp(a[7], b[7], t); this.exposure = lerp(a[8], b[8], t) * 1.16; this.tint.copy(a[9]).lerp(b[9], t);
    U.uNight.value = clamp(lerp(a[10], b[10], t) + this.rain * 0.2, 0, 1); U.uCloud.value = 0.3 * (1 - U.uNight.value) + this.rain * 0.2;
    U.uLit.value = this.hour < 5 ? 0.28 : this.hour > 22 ? 0.42 : 0.62;
    const env = U.uNight.value > 0.6 ? this.envNight : this.envDay; if (env && this.scene.environment !== env) this.scene.environment = env;
    const el = lerp(a[3], b[3], t), az = lerp(-0.5, 0.95, clamp((this.hour - 6) / 14, 0, 1));
    this.sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    this.background ||= this.scene.background.clone();
    if (this.indoor) { // lamplit room: a steep warm key, soft fill, no weather
      const L = this.indoor; this.sun.color.set(L.key); this.sun.intensity = L.power; this.sunDir.set(0.42, 0.86, 0.3).normalize(); this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.fill; this.exposure = L.exp ?? 1; this.tint.set(0xffffff); this.scene.environment = this.envDay; this.scene.environmentIntensity = 0.35; U.uCloud.value = 0; U.uNight.value = 0; this.scene.background.set(L.bg);
    } else this.scene.background.copy(this.background);
    const S = this.shadowSpan || 52, sc = this.sun.shadow.camera;
    if (sc.right !== S) { sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix(); }
    // snap to shadow texels so edges do not crawl while driving
    const tx = (2 * S) / this.q.shadow, right = this._v.set(0, 1, 0).cross(this.sunDir).normalize(), upv = this._w.crossVectors(this.sunDir, right);
    const u = focus.dot(right), v = focus.dot(upv), p = this._p.copy(focus).addScaledVector(right, Math.round(u / tx) * tx - u).addScaledVector(upv, Math.round(v / tx) * tx - v);
    this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(this.sunDir, 130);
    for (const l of this.flashes) if (l.intensity > 0.01) l.intensity *= Math.exp(-(l.userData.k || 20) * dt); else l.intensity = 0;
  }

  /**
   * Hold 60 frames a second by trading resolution, then ambient occlusion. A step down that buys nothing is undone, because
   * then the limit is the phone's own cap or its processor. A step up is tried now and then, less often each time it fails.
   */
  adapt(ms, gap = 16.7) {
    if (ms > 250) return; const par = Math.max(19, gap * 1.14); if (Math.abs(par - (this.par || 0)) > 3) { this.par = par; this.goal = par; this.avg = gap; this.settle = 0; this.trial = null; this.dud = 0; } this.avg = lerp(this.avg, Math.min(ms, 60), 0.05); if (++this.settle < 90) return;
    if (this.avg < (this.goal ||= par) * 0.6) this.goal = par; const s = this.scale, was = this.trial, late = this.avg > this.goal; this.trial = null;
    if (was?.up && late) { this.wait = Math.min(7200, (this.wait || 900) * 2); this.fit(was.s); return; }
    if (was && !was.up && late && this.avg > was.avg * 0.94 && ++this.dud >= 3) { this.goal = this.avg * 1.12; this.dud = 0; if (this.avg > 25 && gap < 25) this.onTired?.(); this.fit(Math.min(1, was.top)); return; }
    if (was && !was.up && this.avg <= was.avg * 0.94) this.dud = 0;
    if (late && s > 0.55) { this.trial = { s, avg: this.avg, top: was && !was.up ? was.top : s }; this.dud ||= 0; this.fit(Math.max(0.55, s - 0.12)); } else if (late && this.q.ao) { this.q.ao = false; this.settle = 0; this.resize(); } else if (late && this.avg > 25 && gap < 25) { this.settle = 0; this.onTired?.(); } else if (!late && s < 1 && this.settle > (this.wait || this.brisk || 900)) { this.trial = { s, up: true }; this.fit(Math.min(1, s + 0.12)); }
  }
  fit(s) { this.settle = 0; this.scale = s; this.resize(); }
}
