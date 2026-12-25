import * as THREE from 'three';
import { V3, clamp, lerp, rand, smooth } from './util.js';
import { LIGHT } from './model.js'; import { scene, sun, fx, GEO, explosion } from './gfx.js';
export const ARENA = 120, CEIL = 75;
const NO = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float f2(vec2 p){return n2(p)*.5+n2(p*2.03)*.27+n2(p*4.1)*.15+n2(p*8.3)*.08;} vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 g=vec2(x,y);vec2 o=vec2(h2(i+g),h2(i+g+19.7));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b-a);}`;
function worldMat(o = {}) {
  const U = THREE.UniformsUtils.clone(THREE.UniformsLib.lights); Object.assign(U, { uDir: LIGHT.dir, uSun: LIGHT.col, uShade: LIGHT.shade, uFogC: LIGHT.fogC, uFogR: LIGHT.fogR, t: LIGHT.time, a1: { value: new THREE.Color(o.a1 ?? 0xffffff) }, a2: { value: new THREE.Color(o.a2 ?? 0xffffff) }, a3: { value: new THREE.Color(o.a3 ?? 0xffffff) } });
  return new THREE.ShaderMaterial({ lights: true, uniforms: U, vertexColors: !!o.vc, side: o.side || THREE.FrontSide, defines: { [o.mode || 'PLAIN']: 1 }, vertexShader: `#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vN,vW,vC,vO; uniform float t; attribute float aS;
void main(){ vec3 transformed=position; vec3 objectNormal=normal; vC=vec3(1.);
#ifdef USE_COLOR
 vC=color;
#endif
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
 vO=position; mat4 mm=modelMatrix;
#ifdef USE_INSTANCING
 mm=modelMatrix*instanceMatrix;
#endif
 vec4 worldPosition=mm*vec4(transformed,1.);
#ifdef GRASS
 float w=position.y; vec2 q=worldPosition.xz*.045; float g=sin(q.x*3.+t*2.2+q.y*2.)*.5+sin(q.x*7.-t*3.1)*.25+.4; worldPosition.xz+=vec2(.8,.45)*g*w*w*.9; worldPosition.y-=abs(g)*w*w*.18; worldPosition.y-=(1.-smoothstep(2.,7.,distance(worldPosition.xyz,cameraPosition)))*position.y*1.6;
#endif
 vW=worldPosition.xyz; vN=normalize(mat3(mm)*objectNormal);
 vec3 transformedNormal=normalMatrix*objectNormal;
 #include <shadowmap_vertex>
 gl_Position=projectionMatrix*viewMatrix*worldPosition; }`, fragmentShader: `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 vN,vW,vC,vO; uniform float t; uniform vec3 uDir,uSun,uShade,uFogC,a1,a2,a3; uniform vec2 uFogR; ${NO}
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(dot(N,V)<0.) N=-N; vec3 c=vC; vec3 em=vec3(0.); float gl=0.; float d=distance(vW,cameraPosition); vec2 P=vW.xz;
#ifdef GRASS
 c=mix(a1,a2,smoothstep(0.,1.,vO.y)); c=mix(c,a3,smoothstep(.55,.7,n2(P*.03+3.))*.5*vO.y); N=vec3(0.,1.,0.);
#endif
#ifdef GROUND_GRASS
 float r=f2(P*.05); c=mix(a1,a1*1.13,step(.5,f2(P*.21))*.7); c=mix(c,mix(a1,a3,.5),smoothstep(.55,.7,n2(P*.03+3.))*.45); float cl=smoothstep(.82,.7,N.y+(f2(P*.6)-.5)*.12); float st=step(.5,fract(vW.y*.23+n2(P*.2)*.9)); c=mix(c,a2*(.82+.22*st),cl);
#endif
#ifdef CITYWATER
 vec2 q=P*.12; float w1=n2(q*3.+t*.5),w2=n2(q*5.-t*.4); N=normalize(vec3((w1-.5)*.22,1.,(w2-.5)*.22)); vec3 R=reflect(-V,N); float fr=pow(1.-max(dot(vec3(0.,1.,0.),V),0.),2.); float az=atan(R.x,R.z)*24.; float cellh=h2(vec2(floor(az),3.)); float win=step(.55,h2(floor(vec2(az*5.,R.y*70.))))*smoothstep(cellh*.6+.12,cellh*.3,R.y); vec3 neon=mix(a2,a3,step(.5,h2(vec2(floor(az),9.)))); c=mix(a1,a1*2.2+neon*win*1.1,.25+.75*fr); float ca=vor(q*2.6+vec2(w1,w2)*.6).y; c+=smoothstep(.07,.0,ca)*a2*.16*(1.-smoothstep(20.,90.,d)); em=c*.55; gl_FragColor=vec4(0.);
#endif
#ifdef LAVA
 vec2 vv=vor(P*.075+n2(P*.12)*.9); float ck=smoothstep(.13,.02,vv.y)*smoothstep(.35,.6,n2(P*.022+7.)+.12); c=mix(a1,a1*1.5,step(.52,f2(P*.24)))*(1.-.25*smoothstep(.2,.0,vv.y)); c=mix(c,a1*.8,smoothstep(.8,.6,N.y)); float pu=.75+.25*sin(t*1.7+P.x*.1); em=mix(a2,a3,smoothstep(.06,.0,vv.y))*ck*1.35*pu;
#endif
#ifdef LAVALAKE
 float w=f2(P*.03+t*.05+n2(P*.05-t*.08)); float s=smoothstep(.43,.47,w),s2=smoothstep(.56,.6,w); em=mix(a1*.5,mix(a2,a3,s2),s)*1.5; c=vec3(0.);
#endif
#ifdef DUNE
 float rp=sin(P.x*.9+P.y*.35+n2(P*.13)*7.)*.5+.5; c=mix(a1,a2,smoothstep(.45,.62,f2(P*.035)))*(.93+.09*smoothstep(.4,.6,rp)); c=mix(c,a3,smoothstep(.86,.7,N.y)*.5);
#endif
#ifdef CLOCK
 float r=length(P),an=atan(P.x,-P.y); float R1=smoothstep(.35,.0,abs(r-96.))+smoothstep(.3,.0,abs(r-90.))+smoothstep(.25,.0,abs(r-44.)); float seg=abs(fract(an/6.2831853*60.+.5)-.5)*r*.105; float tk=smoothstep(.16,.05,seg)*step(90.,r)*step(r,96.); float s12=abs(fract(an/6.2831853*12.+.5)-.5)*r*.52; tk+=smoothstep(.7,.5,s12)*step(68.,r)*step(r,86.); float pl=step(.5,f2(P*.09))*.12; c=a1*(.86+pl)*(1.-.35*smoothstep(.05,.0,vor(P*.05).y)); float gold=clamp(R1+tk,0.,1.); c=mix(c,a2,gold); em+=a2*gold*.35; float ha=abs(sin(an-t*.12))*r; float hb=step(0.,cos(an-t*.12))*step(r,82.)*smoothstep(1.3,1.,ha); em+=a3*hb*1.1; em+=a3*smoothstep(.02,.0,vor(P*.05).y)*.8;
#endif
#ifdef TOWER
 vec3 an=abs(N); vec2 q=an.x>an.z?vW.zy:vW.xy; vec2 id=floor(q*vec2(.42,.36)); vec2 f=fract(q*vec2(.42,.36)); float on=step(.62,h2(id+floor(vC.r*70.))); float wd=step(.14,f.x)*step(f.x,.86)*step(.24,f.y)*step(f.y,.78); vec3 wc=mix(a2,mix(a3,vec3(1.,.85,.6),.6),step(.55,h2(id*1.7+3.))); c=a1*(.75+.5*vC.r); if(an.y<.5) em=wc*wd*on*(.55+.6*h2(id+7.)); c=mix(c,c*.6,wd*step(an.y,.5));
#endif
#ifdef GLOW
 em=vC*2.2; c=vec3(0.);
#endif
 float sh=getShadowMask(); float nl=dot(N,uDir); float l=smoothstep(-.05,.12,nl-.05)*sh; vec3 k=c*mix(uShade*mix(.8,1.,smoothstep(-.4,.4,N.y)),uSun,l);
#ifdef CITYWATER
 k=c*mix(.55,1.,sh);
#endif
 k+=em; float fg=smoothstep(uFogR.x,uFogR.y,d); k=mix(k,uFogC,fg*(em.r+em.g+em.b>.6?.6:1.)); gl_FragColor=vec4(k,1.); }` });
}
function skyMat(s) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: LIGHT.time, top: { value: new THREE.Color(s.top) }, mid: { value: new THREE.Color(s.mid) }, hor: { value: new THREE.Color(s.hor) }, cl: { value: new THREE.Color(s.cloud) }, cs: { value: new THREE.Color(s.cloudS) }, sunC: { value: new THREE.Color(s.sunC) }, dir: { value: new V3(...s.sun).normalize() }, k: { value: new THREE.Vector4(s.cover ?? .5, s.stars || 0, s.sunR ?? .035, s.swirl || 0) } }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: `varying vec3 d; uniform float t; uniform vec3 top,mid,hor,cl,cs,sunC,dir; uniform vec4 k; ${NO} void main(){ vec3 D=normalize(d); float y=D.y; vec3 c=mix(hor,mid,smoothstep(-.02,.22,y)); c=mix(c,top,smoothstep(.18,.75,y)); float s=dot(D,dir); c+=sunC*(smoothstep(1.-k.z*k.z*.5-.0006,1.-k.z*k.z*.5,s)*2.2+pow(max(s,0.),18.)*.28+pow(max(s,0.),180.)*.5);
 if(k.y>0.){ vec2 q=vec2(atan(D.x,D.z)*30.,y*46.); vec2 i=floor(q); float r=h2(i); vec2 f=fract(q)-.5; float st=smoothstep(.12*r,.0,length(f+(vec2(h2(i+3.),h2(i+5.))-.5)*.6))*step(.72,r); c+=st*k.y*(.6+.4*sin(t*3.+r*60.)); }
 if(k.w>0.){ float a=atan(D.x,D.z),r=length(D.xz)/(y+1.25); float w=f2(vec2(a*2.+r*5.-t*.04,r*5.)); c=mix(c,cl,smoothstep(.5,.72,w)*k.w*smoothstep(-.3,.5,y)); c+=cs*smoothstep(.66,.7,w)*.5*k.w; }
 else if(y>-.03){ vec2 q=D.xz/(y+.16)*1.25; float w=f2(q+t*.012+n2(q*1.7)*.25); float w2=f2(q+dir.xz*.1+t*.012); float a=smoothstep(k.x,k.x+.045,w)*smoothstep(-.02,.12,y); float l=smoothstep(-.02,.05,w-w2+.02); c=mix(c,mix(cs,cl,l),a*.93); } gl_FragColor=vec4(c,1.); }` });
}
const inst = (g, m, n, f) => { const q = new THREE.InstancedMesh(g, m, n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); c.set(0xffffff); if (f(o, i, c) === false) o.scale.setScalar(0); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, c); } q.frustumCulled = false; return q; };
const terrain = (h, m, size = 460, seg = 150) => { const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const r = Math.hypot(x, z) / (size / 2), k = .55 + .45 * Math.min(1.4, r); x *= k; z *= k; p.setXYZ(i, x, h(x, z), z); } g.computeVertexNormals(); const q = new THREE.Mesh(g, m); q.receiveShadow = true; return q; };
const sn = (x, z) => Math.sin(x) * Math.cos(z);
const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const STAGES = [
  { id: 'skerry', name: 'SKERRY TERRACES', law: 'TAILWIND', lawTxt: 'Boosting costs no stamina', sky: { top: 0x1f6fd8, mid: 0x63b4f2, hor: 0xd6f1ff, cloud: 0xffffff, cloudS: 0xb7d2ee, sunC: 0xfff0c0, sun: [.5, .62, .45], cover: .5 }, sun: 0xfff6df, shade: 0x7f93cf, fog: [0xc4e6fb, 160, 900], rim: 0xffffff,
    h: (x, z) => { const r = Math.hypot(x, z); return 2.2 * sn(x * .045, z * .05 + 1) + 1.1 * sn(x * .11 + 2, z * .09) + 9 * smooth(95, 140, r) * (.6 + .4 * Math.sin(Math.atan2(z, x) * 5)) - smooth(146, 172, r) * 120; },
    build(g, S) {
      g.add(terrain(S.h, worldMat({ mode: 'GROUND_GRASS', a1: 0x64b82e, a2: 0xa8876a, a3: 0xe9d84a })));
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.09, 0, 0, .09, 0, 0, -.06, .5, .03, .06, .5, .03, 0, 1, .12]), 3)); b.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(15).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); b.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
      const gr = inst(b, worldMat({ mode: 'GRASS', a1: 0x4a9a26, a2: 0xa9e04a, a3: 0xffe75c, side: THREE.DoubleSide }), 26000, o => { const r = Math.sqrt(Math.random()) * 118, a = rand(6.28), x = Math.cos(a) * r, z = Math.sin(a) * r; o.position.set(x, S.h(x, z) - .05, z); o.rotation.y = rand(6.28); const s = rand(.6, 1.25); o.scale.set(s * 1.3, s, s); }); gr.receiveShadow = true; g.add(gr);
      const wm = worldMat({ vc: 1 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .3, r = rand(66, 112), x = Math.cos(a) * r, z = Math.sin(a) * r; S.pillar(x, z, rand(1.6, 2.6), rand(9, 17), 0xcfc6b4, wm); }
      // windmills
      S.spin = []; for (let i = 0; i < 6; i++) { const a = i * 1.047 + .6, r = 126, x = Math.cos(a) * r, z = Math.sin(a) * r, y = S.h(x, z), q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = -a - Math.PI / 2; const t = new THREE.Mesh(col(new THREE.CylinderGeometry(.9, 2.2, 34, 12).translate(0, 17, 0), 0xf6efe2), wm); t.castShadow = true; const hub = new THREE.Group(); hub.position.set(0, 34, 2.4); for (let k = 0; k < 5; k++) { const bl = new THREE.Mesh(col(new THREE.BoxGeometry(2.6, 15, .25).translate(.8, 8.5, 0), k % 2 ? 0xff6a4a : 0xfff4dd), wm); bl.rotation.z = k * 1.2566; hub.add(bl); } hub.add(new THREE.Mesh(col(new THREE.SphereGeometry(1.5, 12, 8), 0xffc94a), wm)); q.add(t, hub); g.add(q); S.spin.push(hub); }
      for (let i = 0; i < 16; i++) { const a = rand(6.28), r = rand(88, 124), x = Math.cos(a) * r, z = Math.sin(a) * r, y = S.h(x, z), q = new THREE.Group(); q.position.set(x, y, z); const s = rand(.8, 1.4); q.scale.setScalar(s); const t = new THREE.Mesh(col(new THREE.CylinderGeometry(.35, .6, 6, 8).translate(0, 3, 0), 0x7a5236), wm); q.add(t); for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(col(GEO.rock.clone(), k ? 0xff9ab8 : 0xffb8cc), wm); f.position.set(rand(-2, 2), rand(5, 8.5), rand(-2, 2)); f.scale.setScalar(rand(1.7, 2.9)); f.castShadow = true; q.add(f); } t.castShadow = true; g.add(q); }
      S.isles(g, wm, 14, 0x8fcf4a, 0xa8876a, [170, 420], [-40, 90]);
      g.add(S.cloudSea = cloudSea(0xffffff, 0xbfd8f2, -46));
    }, tick(S, dt) { for (const h of S.spin) h.rotation.z += dt * .9; }, amb: p => fx.p(5, p, Math.random() < .6 ? 0xffb8cc : 0xffffff, .13, .1, 3, { solid: 1, vx: 5, vz: 3, vy: -.8, spin: 3, fade: 5 }) },
  { id: 'lowtide', name: 'LOW TIDE CITY', law: 'LIVE WIRE', lawTxt: 'Ki refills faster', dark: 1, sky: { top: 0x070a24, mid: 0x1b1650, hor: 0x8a2f7e, cloud: 0x46307c, cloudS: 0x1d1848, sunC: 0xffd9f0, sun: [-.4, .5, -.6], cover: .52, stars: 1, sunR: .11 }, sun: 0xd8d4ff, shade: 0x5a4a9a, fog: [0x4a2468, 120, 720], rim: 0x7de8ff, dust: 0x9fd8ff, h: () => 0,
    build(g, S) {
      const w = new THREE.Mesh(new THREE.CircleGeometry(900, 64).rotateX(-Math.PI / 2), worldMat({ mode: 'CITYWATER', a1: 0x1a1c52, a2: 0x26d8ff, a3: 0xff4fa8 })); w.receiveShadow = true; g.add(w);
      const tm = worldMat({ mode: 'TOWER', a1: 0x2b2c66, a2: 0x40dcff, a3: 0xff5fae, vc: 0 });
      for (let i = 0; i < 15; i++) { const a = i / 15 * 6.28 + rand(-.12, .12), r = i % 2 ? rand(52, 74) : rand(86, 110); S.tower(Math.cos(a) * r, Math.sin(a) * r, rand(4.5, 7.5), rand(20, 46), tm); }
      const bx = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); const far = inst(bx, tm, 190, (o, i, c) => { const a = rand(6.28), r = rand(150, 480); o.position.set(Math.cos(a) * r, -1, Math.sin(a) * r); o.rotation.y = rand(1.57); o.scale.set(rand(14, 34), rand(30, 150) * (r < 260 ? .8 : 1.35), rand(14, 34)); c.setScalar(Math.random()); }); g.add(far);
      const gm = worldMat({ mode: 'GLOW', vc: 1 }); for (let i = 0; i < 26; i++) { const a = rand(6.28), r = rand(118, 170), h = rand(8, 36); const m = new THREE.Mesh(col(new THREE.BoxGeometry(rand(.5, 1), rand(8, 18), .4), [0x30d8ff, 0xff4fa8, 0xffc83a, 0x8a6bff][i % 4]), gm); m.position.set(Math.cos(a) * r, h, Math.sin(a) * r); m.lookAt(0, h, 0); g.add(m); }
      const br = worldMat({ vc: 1 }); for (let i = 0; i < 7; i++) { const q = new THREE.Mesh(col(new THREE.BoxGeometry(46, 1.6, 9), 0x4d4a80), br); const a = i / 7 * 6.28; q.position.set(Math.cos(a) * 135, 13 + (i % 3) * 3, Math.sin(a) * 135); q.rotation.set(rand(-.1, .1), -a + 1.57 + rand(-.2, .2), rand(-.16, .16)); g.add(q); }
    }, tick() { }, amb: p => fx.p(1, p, 0x7de8ff, .16, .16, 1, { vy: -26, hdr: .8, a: .5, fade: 0 }) },
  { id: 'caldera', name: 'EMBER CALDERA', law: 'HOT GROUND', lawTxt: 'Touching the ground burns', dark: 1, sky: { top: 0x1c0d1e, mid: 0x5a1c24, hor: 0xff7a35, cloud: 0x4c2630, cloudS: 0x22121c, sunC: 0xffa050, sun: [.6, .28, -.5], cover: .4, sunR: .06 }, sun: 0xffc48a, shade: 0x7a3f66, fog: [0xb0452c, 120, 760], rim: 0xffa860, dust: 0x6b5a5e, burn: 1,
    h: (x, z) => { const r = Math.hypot(x, z); return 1.6 * sn(x * .07, z * .06) + .9 * sn(x * .17 + 1, z * .15) + 15 * smooth(105, 150, r) * (.55 + .45 * Math.sin(Math.atan2(z, x) * 7 + 1)) - smooth(150, 175, r) * 50; },
    build(g, S) {
      g.add(terrain(S.h, worldMat({ mode: 'LAVA', a1: 0x3b3038, a2: 0xff4a10, a3: 0xffc040 }))); const l = new THREE.Mesh(new THREE.CircleGeometry(1100, 40).rotateX(-Math.PI / 2), worldMat({ mode: 'LAVALAKE', a1: 0xc02a0a, a2: 0xff5a14, a3: 0xffc548 })); l.position.y = -9; g.add(l);
      const wm = worldMat({ vc: 1 }); for (let i = 0; i < 16; i++) { const a = rand(6.28), r = rand(48, 108); S.pillar(Math.cos(a) * r, Math.sin(a) * r, rand(2, 3.8), rand(10, 26), 0x4b3d45, wm, 6); }
      for (let i = 0; i < 8; i++) { const a = i * .785 + .2, h = rand(110, 230), m = new THREE.Mesh(col(new THREE.CylinderGeometry(h * .16, h * .85, h, 9, 5), 0x3a2830), wm); const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) * rand(.9, 1.1)); m.geometry.computeVertexNormals(); m.position.set(Math.cos(a) * 560, h / 2 - 20, Math.sin(a) * 560); g.add(m); const c = new THREE.Mesh(col(new THREE.CylinderGeometry(h * .15, h * .15, 2, 9), 0xff6a20), worldMat({ mode: 'GLOW', vc: 1 })); c.position.set(m.position.x, h - 19, m.position.z); g.add(c); }
    }, tick() { }, amb: p => fx.p(5, p, 0xff8a30, .09, .03, 2.4, { vy: 4, vx: rand(-2, 2), vz: rand(-2, 2), hdr: 2.2, spin: 4 }) },
  { id: 'bells', name: 'THE BELL WASTES', law: 'RESONANCE', lawTxt: 'Smash attacks ring out a shockwave', sky: { top: 0x3a3f9a, mid: 0xd9628a, hor: 0xffce8a, cloud: 0xffe0c8, cloudS: 0xc46a8e, sunC: 0xfff0b8, sun: [-.55, .3, .5], cover: .53, sunR: .085 }, sun: 0xffe0b0, shade: 0x8a64a8, fog: [0xffbf94, 130, 820], rim: 0xffe8c0, dust: 0xf0c08a, ring: 1,
    h: (x, z) => { const r = Math.hypot(x, z); return 3.2 * Math.pow(Math.abs(Math.sin(x * .028 + Math.sin(z * .03) * .9)), 1.4) * 1.2 + 1.2 * sn(x * .06, z * .05) - 2 + smooth(100, 210, r) * 16 * (.6 + .4 * sn(x * .02, z * .025)); },
    build(g, S) {
      g.add(terrain(S.h, worldMat({ mode: 'DUNE', a1: 0xf0b268, a2: 0xf9ca80, a3: 0xc87850 }), 1200, 190)); const wm = worldMat({ vc: 1, side: THREE.DoubleSide });
      const prof = [[0, 1], [.22, .99], [.38, .92], [.45, .8], [.48, .5], [.56, .25], [.72, .08], [.86, 0], [.82, 0], [.66, .1], [.5, .28]].map(([x, y]) => new THREE.Vector2(x, y)); const bell = c => col(new THREE.LatheGeometry(prof, 28), c);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .4, r = i % 3 ? rand(58, 100) : rand(130, 210), s = i % 3 ? rand(11, 17) : rand(38, 60), x = Math.cos(a) * r, z = Math.sin(a) * r, m = new THREE.Mesh(bell(i % 2 ? 0x5fa08c : 0xb8864a), wm); m.scale.setScalar(s); m.position.set(x, S.h(x, z) - s * .16, z); m.rotation.set(rand(-.5, .5), rand(6), rand(-.5, .5)); m.castShadow = true; g.add(m); if (i % 3) S.cols.push({ x, z, r: s * .55, y0: -9, y1: S.h(x, z) + s * .8, solid: 1, bell: m }); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, m = new THREE.Mesh(col(new THREE.TorusGeometry(24, 1.5, 7, 20, 2.1), 0xf6ead2), wm), r = 165; m.position.set(Math.cos(a) * r, -3, Math.sin(a) * r); m.rotation.set(0, -a, .3); g.add(m); }
      for (let i = 0; i < 8; i++) { const a = rand(6.28), r = rand(40, 108); S.pillar(Math.cos(a) * r, Math.sin(a) * r, rand(1.2, 2), rand(8, 15), 0xd8a878, wm, 5); }
    }, tick() { }, amb: p => fx.p(0, p, 0xffd8a0, .07, .05, 2, { vx: 8, vz: 2, hdr: .9 }) },
  { id: 'second', name: 'THE LONG SECOND', law: 'OUT OF TIME', lawTxt: 'Echoes cost half', dark: 1, half: 1, sky: { top: 0x0a0620, mid: 0x24104a, hor: 0x5a2a86, cloud: 0x8a4fd0, cloudS: 0xffc860, sunC: 0xffe6a0, sun: [.3, .7, .5], stars: 1.4, sunR: .07, swirl: 1 }, sun: 0xffeccc, shade: 0x6a4fb0, fog: [0x2c1452, 200, 1100], rim: 0xffd98a, dust: 0xcab8ff, h: (x, z) => (Math.hypot(x, z) > 150 ? -200 : 0),
    build(g, S) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(136, 120, 9, 90, 1).translate(0, -4.5, 0), worldMat({ mode: 'CLOCK', a1: 0x7a6cae, a2: 0xffcf6a, a3: 0xb27bff })); d.receiveShadow = true; g.add(d); const wm = worldMat({ vc: 1 }), gm = worldMat({ mode: 'GLOW', vc: 1 }); S.spin = [];
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; S.pillar(Math.cos(a) * 112, Math.sin(a) * 112, 2.4, i % 3 ? 13 : 24, 0xe8d6a8, wm, 8); }
      const gear = (R, n, c) => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * 6.283, r = (i % 4 < 2) ? R : R * .86; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const h = new THREE.Path(); h.absarc(0, 0, R * .55, 0, 6.283, true); s.holes.push(h); return col(new THREE.ExtrudeGeometry(s, { depth: R * .14, bevelEnabled: false }), c); };
      for (let i = 0; i < 13; i++) { const a = rand(6.28), r = rand(190, 420), m = new THREE.Mesh(gear(rand(24, 70), 14, i % 2 ? 0xd9a441 : 0x7a5bb8), wm); m.position.set(Math.cos(a) * r, rand(-50, 150), Math.sin(a) * r); m.lookAt(0, 20, 0); m.userData.s = rand(-.25, .25); g.add(m); S.spin.push(m); }
      S.isles(g, wm, 26, 0xcdbcf2, 0x6a56a8, [150, 360], [-30, 120]); for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(col(new THREE.OctahedronGeometry(rand(1, 3)), i % 2 ? 0xb27bff : 0xffcf6a), gm); const a = rand(6.28), r = rand(130, 220); m.position.set(Math.cos(a) * r, rand(5, 70), Math.sin(a) * r); m.scale.y = 2.6; g.add(m); }
    }, tick(S, dt) { for (const m of S.spin) m.rotateZ(m.userData.s * dt); }, amb: p => fx.p(5, p, Math.random() < .5 ? 0xffcf6a : 0xb27bff, .1, .02, 3, { vy: .6, hdr: 1.8, spin: 1 }) },
];
function cloudSea(c1, c2, y) { const m = new THREE.Mesh(new THREE.CircleGeometry(1600, 60).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { t: LIGHT.time, a: { value: new THREE.Color(c1) }, b: { value: new THREE.Color(c2) }, f: LIGHT.fogC }, vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 w; uniform float t; uniform vec3 a,b,f; ${NO} void main(){ vec2 p=w.xz*.011; float n=f2(p+t*.02+n2(p*2.)*.4),m=f2(p+vec2(.05,.05)+t*.02+n2(p*2.)*.4); vec3 c=mix(b,a,smoothstep(-.03,.03,n-m+.01)); c=mix(c,f,smoothstep(300.,1300.,distance(w,cameraPosition))); gl_FragColor=vec4(c,1.); }` })); m.position.y = y; return m; }
export class Stage {
  constructor(i) {
    const D = this.D = STAGES[i]; this.i = i; this.id = D.id; this.name = D.name; this.h = D.h; this.g = new THREE.Group(); this.cols = []; this.craters = []; this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), skyMat(D.sky)); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.g.add(this.sky); D.build(this.g, this); this.g.visible = false; scene.add(this.g);
  }
  pillar(x, z, r, h, c, m, seg = 7) { const g = new THREE.CylinderGeometry(r * .72, r * 1.1, h, seg, 4).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), y = p.getY(i), b = p.getZ(i), n = 1 + .16 * Math.sin(y * 1.9 + a * 2.1) * Math.cos(b * 2.3 + y); p.setXYZ(i, a * n, y + h / 2 + (y > h * .4 ? Math.sin(a * 3 + b * 2) * .8 : 0), b * n); } g.computeVertexNormals(); const q = new THREE.Mesh(col(g, c), m), y = this.h(x, z); q.position.set(x, y - .8, z); q.rotation.y = rand(6); q.castShadow = q.receiveShadow = true; this.g.add(q); this.cols.push({ x, z, r: r * 1.05, y0: y - 1, y1: y + h, mesh: q, c }); }
  tower(x, z, w, h, m) { const k = Math.random(), g = col(new THREE.BoxGeometry(w * 2, h, w * 2).translate(0, h / 2, 0), 0xffffff); const a = g.attributes.color.array; a.fill(k); const mm = m.clone(); mm.vertexColors = true; mm.uniforms = m.uniforms; mm.needsUpdate = true; const q = new THREE.Mesh(g, mm); q.position.set(x, -.5, z); q.castShadow = q.receiveShadow = true; const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 1.3, 2, w * 1.3).translate(0, h + 1, 0), mm); cap.geometry = col(cap.geometry, 0x202020); q.add(cap); this.g.add(q); this.cols.push({ x, z, r: w * 1.12, y0: -1, y1: h, mesh: q, c: 0x55589a, tower: 1 }); }
  isles(g, m, n, top, rock, R, Y) { for (let i = 0; i < n; i++) { const a = rand(6.28), r = rand(...R), s = rand(6, 26), q = new THREE.Group(); q.position.set(Math.cos(a) * r, rand(...Y), Math.sin(a) * r); const t = new THREE.Mesh(col(new THREE.CylinderGeometry(s, s * .92, s * .22, 11), top), m), b = new THREE.Mesh(col(new THREE.ConeGeometry(s * .93, s * 1.5, 9, 3).rotateX(Math.PI), rock), m); const p = b.geometry.attributes.position; for (let k = 0; k < p.count; k++) { p.setX(k, p.getX(k) * rand(.8, 1.15)); p.setZ(k, p.getZ(k) * rand(.8, 1.15)); } b.geometry.computeVertexNormals(); b.position.y = -s * .85; q.add(t, b); q.userData.b = rand(6); g.add(q); (this.isle || (this.isle = [])).push(q); } }
  apply() {
    const D = this.D; for (const s of Stage.all) s.g.visible = s === this; Stage.cur = this; LIGHT.dir.value.set(...D.sky.sun).normalize(); if (LIGHT.dir.value.y < .55) { LIGHT.dir.value.y = .62; LIGHT.dir.value.normalize(); } LIGHT.col.value.set(D.sun); LIGHT.shade.value.set(D.shade); LIGHT.fogC.value.set(D.fog[0]); LIGHT.fogR.value.set(D.fog[1], D.fog[2]); LIGHT.rim.value.set(D.rim); }
  update(dt, focus, cam) {
    this.D.tick(this, dt); if (this.isle) for (const q of this.isle) q.position.y += Math.sin(LIGHT.time.value * .6 + q.userData.b) * dt * .5; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(LIGHT.dir.value, 120);
    this.ambT = (this.ambT || 0) + dt * 26; while (this.ambT > 1) { this.ambT--; this.D.amb(new V3(cam.x + rand(-26, 26), cam.y + rand(-8, 16), cam.z + rand(-26, 26))); }
    for (let i = this.craters.length - 1; i >= 0; i--) { const c = this.craters[i]; c.t += dt; if (c.t > 14) { this.g.remove(c.m); c.m.geometry.dispose(); this.craters.splice(i, 1); } else if (c.t > 12) c.m.position.y -= dt * .8; }
  }
  ground(x, z) { return this.h(x, z); }
  crater(x, z, r) { const D = this.D, y = this.h(x, z), n = Math.min(20, 8 + r * 1.6 | 0); this.rockM ||= worldMat({ vc: 1 }); const c = { skerry: 0x8a7054, lowtide: 0x6a6ab0, caldera: 0x5a464c, bells: 0xd89a60, second: 0x9a88d0 }[D.id]; const parts = []; const m = new THREE.InstancedMesh(col(GEO.rock.clone(), c), this.rockM, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rand(.3), R = r * rand(.8, 1.1), s = r * rand(.13, .3), X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R; o.position.set(X, this.h(X, Z) + s * .2, Z); o.rotation.set(rand(3), rand(3), rand(3)); o.scale.set(s, s * rand(1, 1.7), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.castShadow = true; m.frustumCulled = false; this.g.add(m); this.craters.push({ m, t: 0 }); if (this.craters.length > 9) { const q = this.craters.shift(); this.g.remove(q.m); q.m.geometry.dispose(); }
    const p = new V3(x, y + .4, z); fx.dust(p, 8 + r * 1.5 | 0, r * .8, D.dust || 0xd8cdb4, 6 + r * 2.2); fx.shards(p, c, 8 + r * 2 | 0, 12 + r * 1.6, .16 + r * .05); if (D.id === 'lowtide') for (let i = 0; i < 26; i++) { const a = rand(6.28); fx.p(1, p, 0xbff2ff, .5, .1, .8, { vx: Math.cos(a) * r * 2.4, vz: Math.sin(a) * r * 2.4, vy: rand(9, 22), g: 34, hdr: 1 }); } fx.ring(p, 0xffffff, r * 1.7, .3, 1); }
  // smashing through scenery; returns the thing hit
  collide(p, r, v) { for (const c of this.cols) { if (c.dead || p.y > c.y1 || p.y < c.y0 - 2) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d < c.r + r) { const sp = v.length(); if (sp > 26 && c.mesh) { this.shatter(c, p); return { broke: 1 }; } const k = (c.r + r) / (d || 1); p.x = c.x + dx * k; p.z = c.z + dz * k; return { solid: 1, bell: c.bell, sp, n: new V3(dx, 0, dz).normalize() }; } } return null; }
  shatter(c, p) { c.dead = 1; const h = c.y1 - c.y0, m = c.mesh; const P = new V3(c.x, 0, c.z); for (let i = 0; i < (c.tower ? 9 : 5); i++) { P.y = c.y0 + h * (i + .5) / 9; fx.dust(P, 4, c.r * 1.3, this.D.dust || 0xd8cdb4, 7); fx.shards(P, c.c, 5, 15, c.r * .16); } if (p) explosion(p, c.r * 1.0, 0xffb060, { life: .5 }); const ax = rand(-.5, .5), az = rand(-.5, .5); fx.mesh(m, 1.5, (u, dt) => { m.rotation.x += ax * u * dt * 2.4; m.rotation.z += az * u * dt * 2.4; m.position.y -= u * h * 1.7 * dt; }, { keep: 1 }); return c; }
  blast(p, r) { for (const c of this.cols) if (!c.dead && c.mesh && Math.hypot(p.x - c.x, p.z - c.z) < c.r + r * .8 && p.y < c.y1 + r) this.shatter(c); }
  dispose() { scene.remove(this.g); this.g.traverse(o => { if (o.geometry && !o.geometry.shared) o.geometry.dispose(); o.material?.dispose?.(); }); Stage.all.splice(Stage.all.indexOf(this), 1); }
}
Stage.all = []; Stage.cur = null;
export const getStage = i => { let s = Stage.all.find(q => q.i === i); if (!s) { s = new Stage(i); Stage.all.push(s); } return s; };
