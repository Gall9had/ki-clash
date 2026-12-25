import * as THREE from 'three';
import { V3, Q4, clamp, damp, hexCss } from './util.js';
export const LIGHT = { dir: { value: new V3(.45, .8, .4).normalize() }, col: { value: new THREE.Color(1, .97, .9) }, shade: { value: new THREE.Color(.52, .5, .78) }, rim: { value: new THREE.Color(1, 1, 1) }, fogC: { value: new THREE.Color(.6, .8, 1) }, fogR: { value: new THREE.Vector2(200, 1200) }, time: { value: 0 }, amb: { value: 1 } };

const VS = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
attribute vec4 aCol; attribute vec2 aMat; varying vec3 vN, vW, vC; varying vec2 vM; varying vec3 vL; varying vec2 vUv2; uniform vec3 uStretch;
#ifdef OUTLINE
uniform float uLine;
#endif
#ifdef FACE
attribute vec2 uv2f;
#endif
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  vL = position;
  #include <skinning_vertex>
  vec3 transformedNormal = normalMatrix * objectNormal;
  vec4 worldPosition = modelMatrix * vec4(transformed,1.);
  vN = normalize(mat3(modelMatrix)*objectNormal);
  #ifdef OUTLINE
    float d = distance(worldPosition.xyz, cameraPosition);
    worldPosition.xyz += vN * uLine * clamp(d*.00155,.0035,.05);
  #endif
  vW = worldPosition.xyz; vC = aCol.rgb; vM = aMat;
  #ifdef FACE
  vUv2 = uv2f;
  #endif
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
  #ifdef FACE
  gl_Position.z -= .0004*gl_Position.w*0.; 
  #endif
}`;
const FS = /* glsl */`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 uDir, uSun, uShade, uRim, uFogC, uFlash, uGlowC, uInk; uniform vec2 uFogR; uniform float uTime, uFlashA, uGlow, uGhost, uAmb, uAwk, uAlpha; varying vec3 vN, vW, vC, vL; varying vec2 vM; varying vec2 vUv2;
#ifdef FACE
uniform sampler2D uFace;
#endif
vec3 fogit(vec3 c){ float d=distance(vW,cameraPosition); return mix(c,uFogC,smoothstep(uFogR.x,uFogR.y,d)*.85); }
void main(){
  vec3 V=normalize(cameraPosition-vW), N=normalize(vN);
  #ifdef OUTLINE
    if(uGhost>0.) discard; gl_FragColor=vec4(fogit(mix(vC*.16,uInk,.45)),uAlpha); if(vM.x>1.5&&vM.x<2.5) gl_FragColor.rgb=vC*.5;
  #include <colorspace_fragment>
  return;
  #endif
  vec3 alb=vC; float ao=vM.y, m=vM.x;
  #ifdef FACE
    vec4 t=texture2D(uFace,vUv2); if(t.a<.02) discard; alb=t.rgb; ao=1.; m=4.;
  #endif
  if(uGhost>0.){ float f=pow(1.-abs(dot(N,V)),1.6); float sl=.75+.25*sin(vW.y*70.-uTime*14.); vec3 g=mix(uGlowC*(.55+.45*step(.35,dot(N,uDir))),vec3(1.),smoothstep(.45,.6,f))*(.8+f*.7)*sl; gl_FragColor=vec4(g,uGhost*(.8+f*.2));
  #include <colorspace_fragment>
  return; }
  float sh=getShadowMask();
  float nl=dot(N,uDir); float a=clamp((ao-.35)*1.7,0.,1.);
  float lit=smoothstep(-.02,.035,nl-.06-(1.-a)*.55)*mix(1.,sh,.92);
  float deep=smoothstep(-.03,.03,nl*.5+.5-.23-(1.-a)*.3);
  vec3 skinSh=mix(uShade,vec3(.86,.5,.5),.5), S=(m>3.5)?skinSh:uShade;
  vec3 c=alb*mix(S*mix(.72,1.,deep),uSun,lit);
  vec3 H=normalize(uDir+V); float nh=max(dot(N,H),0.), fr=1.-max(dot(N,V),0.);
  if(m>.5&&m<1.5){ float b=smoothstep(.0,.05,sin((reflect(-V,N).y)*6.+1.)*.5+.1); c=mix(c*.62,c*1.25+.05,b*.65+.2*lit); c+=smoothstep(.93,.95,nh)*vec3(1.,.95,.85)*.9*lit; }
  else if(m>2.5&&m<3.5){ float band=smoothstep(.90,.915,pow(nh,1.)*(1.-.04*sin(vL.x*190.)))*lit; c+=(alb*.6+.12)*band*.55; }
  else if(m<3.5) c+=smoothstep(.965,.975,nh)*lit*.05;
  float r=smoothstep(.62,.7,fr*(.55+.45*nl+.25*N.y))*(.35+.65*lit); c+=r*uRim*mix(alb,vec3(1.),.35)*.55;
  if(m>1.5&&m<2.5){ float p=.85+.15*sin(uTime*5.+vL.y*9.); c=mix(alb,vec3(1.),.18)*(1.15+uGlow*1.5)*p; }
  c*=uAmb;
  c+=uGlowC*uAwk*(pow(fr,2.2)*1.1+.05);
  c=mix(c,uFlash,uFlashA);
  #ifdef FACE
  gl_FragColor=vec4(fogit(c),t.a*uAlpha);
  #else
  gl_FragColor=vec4(fogit(c),uAlpha);
  #endif
  #include <colorspace_fragment>
}`;
const shared = () => Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights), { uDir: LIGHT.dir, uSun: LIGHT.col, uShade: LIGHT.shade, uRim: LIGHT.rim, uFogC: LIGHT.fogC, uFogR: LIGHT.fogR, uTime: LIGHT.time, uAmb: LIGHT.amb });
export function toonMat(own, defs = {}, o = {}) { return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, lights: true, defines: defs, uniforms: Object.assign(shared(), own), ...o }); }

// ---------------- decode ----------------
const cache = {};
export async function loadModel(id) {
  if (cache[id]) return cache[id];
  return cache[id] = (async () => {
    const el = globalThis.MODEL_DATA && MODEL_DATA[id]; let raw;
    if (el) { const s = atob(el), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); raw = u; } else raw = new Uint8Array(await (await fetch('build/gen/' + id + '.bin')).arrayBuffer());
    const buf = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const L = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, L))); let o = 4 + L; const nv = h.nv;
    const take = (T, n) => { const a = new T(buf, o, n); o += a.byteLength; return a; };
    const P = take(Int16Array, nv * 3), pos = new Float32Array(nv * 3); for (let i = 0; i < pos.length; i++) pos[i] = P[i] / h.Q;
    const nor = take(Int8Array, nv * 3), si = take(Uint8Array, nv * 4), sw = take(Uint8Array, nv * 4), ao = take(Uint8Array, nv); while (o % 4) o++; const idx = take(Uint32Array, h.ni);
    const F = h.face, fp = take(Float32Array, F.nv * 3), fn = take(Float32Array, F.nv * 3), fi = take(Uint32Array, F.ni);
    return { h, pos, nor, si, sw, ao, idx, fp, fn, fi };
  })();
}
// ---------------- faces: drawn, not modelled, so expressions can swap instantly ----------------
export function paintFace(st, ex) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); if (!st) return c;
  const S = (st.size || 1) * 1.16, ink = st.ink || '#1a1016', cy = 262; x.lineCap = 'round'; x.lineJoin = 'round';
  const skinD = st.shade || 'rgba(120,40,40,.55)';
  for (const s of [-1, 1]) {
    x.save(); x.translate(256 + s * (st.gap || 92), cy); x.scale(s, 1);           // drawn for the right-hand side: +x is outward
    const w = 50 * S, up = (st.up || 26) * S, dn = (st.dn || 20) * S, sl = st.slant ?? 10;
    if (st.mark) st.mark(x, s, ex);
    if (ex === 'pain' || ex === 'calm') { x.strokeStyle = ink; x.lineWidth = 9; x.beginPath(); if (ex === 'pain') { x.moveTo(w * .8, -14); x.lineTo(-w * .7, 4); x.lineTo(w * .8, 18); } else { x.moveTo(-w * .85, 2); x.quadraticCurveTo(0, 20, w * .95, -4); } x.stroke(); }
    else {
      const k = ex === 'shout' ? 1.12 : 1, eye = new Path2D(); eye.moveTo(-w * .86, dn * .55); eye.quadraticCurveTo(-w * .5, -up * .62 * k, w * .15, -up * k - sl * .3); eye.quadraticCurveTo(w * .8, -up * .8 - sl, w, -sl * .9); eye.quadraticCurveTo(w * .75, dn * .9, w * .1, dn * k); eye.quadraticCurveTo(-w * .5, dn, -w * .86, dn * .55);
      x.fillStyle = st.sclera || '#fff'; x.fill(eye); x.save(); x.clip(eye);
      x.fillStyle = 'rgba(60,50,110,.35)'; x.fillRect(-w, -up * 1.4, w * 2, up * .85);
      const ix = -w * .04 + (st.iris?.x || 0), iy = -3, r = (st.iris?.r || 20) * S * (ex === 'shout' ? .82 : 1);
      if (!st.blank) { const g = x.createLinearGradient(0, iy - r, 0, iy + r); g.addColorStop(0, st.eyeD); g.addColorStop(.55, st.eye); g.addColorStop(1, st.eyeL); x.fillStyle = g; x.beginPath(); x.ellipse(ix, iy, r * .82, r * 1.12, 0, 0, 7); x.fill(); x.strokeStyle = ink; x.lineWidth = 3; x.stroke(); x.fillStyle = ink; x.beginPath(); x.ellipse(ix, iy, st.slit ? r * .17 : r * .34, r * (st.slit ? .85 : .5), 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ix - s * r * .3, iy - r * .48, r * .24, r * .3, 0, 0, 7); x.fill(); x.beginPath(); x.arc(ix + s * r * .3, iy + r * .5, r * .12, 0, 7); x.fill(); }
      x.restore();
      x.strokeStyle = ink; x.lineWidth = st.lash ? 11 : 9; x.beginPath(); x.moveTo(-w * .9, dn * .5); x.quadraticCurveTo(-w * .5, -up * .66 * k, w * .15, -up * k - sl * .3); x.quadraticCurveTo(w * .8, -up * .8 - sl, w * 1.04, -sl * .9); x.stroke();
      if (st.lash) { x.lineWidth = 7; x.beginPath(); x.moveTo(w * .85, -up * .6 - sl); x.lineTo(w * 1.32, -up * .95 - sl); x.moveTo(w, -sl); x.lineTo(w * 1.35, -up * .4 - sl); x.stroke(); }
      x.lineWidth = 4; x.beginPath(); x.moveTo(w * .85, dn * .5); x.quadraticCurveTo(w * .5, dn, w * .05, dn); x.stroke();
    }
    if (st.brow !== null) { const a = ex === 'shout' ? 15 : ex === 'pain' ? -5 : ex === 'calm' ? 0 : st.browA ?? 9, by = -up - (ex === 'shout' ? 15 : 23), bw = st.browW || 12; x.fillStyle = st.brow || ink; x.beginPath(); x.moveTo(-w * .95, by + a + bw * .5); x.quadraticCurveTo(w * .1, by - 7 - bw * .6, w * 1.2, by - a * 1.0 - 2); x.quadraticCurveTo(w * .2, by + bw * .6, -w * .85, by + a + bw * 1.5); x.closePath(); x.fill(); }
    x.restore();
  }
  // nose + mouth
  if (!st.noNose) { x.strokeStyle = skinD; x.lineWidth = 5; x.beginPath(); x.moveTo(250, 326); x.quadraticCurveTo(262, 336, 270, 326); x.stroke(); }
  if (!st.noMouth) {
    const my = st.mouthY || 378; x.strokeStyle = ink; x.lineWidth = 6;
    if (ex === 'shout') { x.fillStyle = '#5a1420'; x.beginPath(); x.moveTo(214, my - 8); x.quadraticCurveTo(256, my - 20, 298, my - 8); x.quadraticCurveTo(290, my + 40, 256, my + 42); x.quadraticCurveTo(222, my + 40, 214, my - 8); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(222, my - 7); x.quadraticCurveTo(256, my - 16, 290, my - 7); x.lineTo(286, my + 4); x.quadraticCurveTo(256, my - 2, 226, my + 4); x.fill(); x.fillStyle = '#d8606a'; x.beginPath(); x.ellipse(256, my + 31, 20, 9, 0, 0, 7); x.fill(); }
    else if (ex === 'pain') { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(222, my - 2); x.quadraticCurveTo(256, my - 14, 292, my); x.quadraticCurveTo(290, my + 18, 256, my + 14); x.quadraticCurveTo(222, my + 20, 222, my - 2); x.fill(); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(224, my + 6); x.lineTo(290, my + 6); x.stroke(); }
    else { x.beginPath(); x.moveTo(226, my + (ex === 'calm' ? -2 : 3)); x.quadraticCurveTo(256, my + (ex === 'calm' ? 8 : -3), 288, my + (st.smirk ? -10 : 1)); x.stroke(); }
    if (st.lip) { x.fillStyle = st.lip; x.beginPath(); x.ellipse(256, my + 10, 16, 5, 0, 0, 7); x.fill(); }
  }
  return c;
}
const faceTex = new Map(); const FACES = ['base', 'shout', 'pain', 'calm'];
function facesFor(key, st) { if (!faceTex.has(key)) { const o = {}; for (const e of FACES) { const t = new THREE.CanvasTexture(paintFace(st, e)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; o[e] = t; } faceTex.set(key, o); } return faceTex.get(key); }

// ---------------- a posed, cel-shaded, cloth-simulated body ----------------
export class Body {
  constructor(data, def, pal = 0) {
    this.def = def; this.d = data; const h = data.h, nv = h.nv; this.names = h.names; this.root = new THREE.Group(); this.scale = def.scale || 1;
    this.bones = h.names.map((n, i) => { const b = new THREE.Bone(); b.name = n; const p = h.pos[i], q = h.par[i] >= 0 ? h.pos[h.par[i]] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); return b; });
    h.par.forEach((p, i) => p >= 0 && this.bones[p].add(this.bones[i]));
    this.B = Object.fromEntries(h.names.map((n, i) => [n, this.bones[i]])); this.hipY = h.pos[0][1]; this.rig = new THREE.Group(); this.rig.add(this.bones[0]); this.root.add(this.rig); this.root.updateMatrixWorld(true);
    this.skel = new THREE.Skeleton(this.bones); this.rig.scale.setScalar(this.scale); this.root.updateMatrixWorld(true); // scale after binding, or it cancels out
    const A = (a, n, norm) => new THREE.BufferAttribute(a, n, norm); this.col = new Uint8Array(nv * 4); this.mat = new Float32Array(nv * 2);
    const mk = grp => { const g = new THREE.BufferGeometry(); const list = []; for (const p of h.parts) if (!p.g || p.g === grp) list.push(data.idx.subarray(p.i0, p.i1)); const I = new Uint32Array(list.reduce((a, b) => a + b.length, 0)); let o = 0; for (const l of list) { I.set(l, o); o += l.length; } g.setIndex(A(I, 1)); return g; };
    this.geo = { fist: mk('fist'), open: mk('open') }; const at = { position: A(data.pos, 3), normal: A(data.nor, 3, true), skinIndex: A(data.si, 4), skinWeight: A(data.sw, 4, true), aCol: this.aCol = A(this.col, 4, true), aMat: this.aMat = A(this.mat, 2) };
    for (const g of [this.geo.fist, this.geo.open]) { for (const k in at) g.setAttribute(k, at[k]); g.boundingSphere = new THREE.Sphere(new V3(0, .9, 0), 6); }
    const U = this.u = { uFlash: { value: new THREE.Color(1, 1, 1) }, uFlashA: { value: 0 }, uGlow: { value: 0 }, uGlowC: { value: new THREE.Color(def.color) }, uGhost: { value: 0 }, uAwk: { value: 0 }, uAlpha: { value: 1 }, uInk: { value: new THREE.Color(.06, .03, .1) }, uLine: { value: 1 }, uStretch: { value: new V3() } };
    this.matl = toonMat(U); this.ink = toonMat(U, { OUTLINE: 1 }, { side: THREE.BackSide });
    const sk = (g, m) => { const s = new THREE.SkinnedMesh(g, m); s.bind(this.skel, new THREE.Matrix4()); s.frustumCulled = false; this.root.add(s); return s; };
    this.mesh = sk(this.geo.fist, this.matl); this.mesh.castShadow = this.mesh.receiveShadow = true; this.line = sk(this.geo.fist, this.ink); this.line.receiveShadow = true;
    this.faces = facesFor(def.id, def.face);
    if (def.face) { const g = new THREE.BufferGeometry(), n = h.face.n, uv = new Float32Array(h.face.nv * 2), si = new Uint8Array(h.face.nv * 4), sw = new Float32Array(h.face.nv * 4); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = j * (n + 1) + i; uv[k * 2] = i / n; uv[k * 2 + 1] = 1 - j / n; si[k * 4] = 4; sw[k * 4] = 1; } g.setAttribute('position', A(data.fp, 3)); g.setAttribute('normal', A(data.fn, 3)); g.setAttribute('uv2f', A(uv, 2)); g.setAttribute('skinIndex', A(si, 4)); g.setAttribute('skinWeight', A(sw, 4)); g.setIndex(A(data.fi, 1)); g.boundingSphere = this.geo.fist.boundingSphere;
      this.fu = { ...U, uFace: { value: this.faces.base } }; this.faceMesh = sk(g, toonMat(this.fu, { FACE: 1 }, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); this.faceMesh.receiveShadow = true; this.faceMesh.renderOrder = 1; }
    this.palette(def.pals?.[pal] || {});
    this.chains = h.chains.map(c => ({ ...c, P: null })); this.first = true;
  }
  palette(p, awk) {
    const c = new THREE.Color(); this.pal = p; for (const q of this.d.h.parts) { let hx = q.c, m = q.m; if (p[q.s] !== undefined) hx = p[q.s]; if (q.s === 'glowhair') m = awk ? 2 : 3; if (awk && awk[q.s] !== undefined) { hx = awk[q.s]; } if (awk && q.s === 'hair' && awk.hair !== undefined) m = 3; c.setHex(hx, THREE.SRGBColorSpace); for (let i = q.v0; i < q.v1; i++) { this.col[i * 4] = c.r * 255; this.col[i * 4 + 1] = c.g * 255; this.col[i * 4 + 2] = c.b * 255; this.col[i * 4 + 3] = 255; this.mat[i * 2] = m; this.mat[i * 2 + 1] = this.d.ao[i] / 255; } }
    this.aCol.needsUpdate = this.aMat.needsUpdate = true;
  }
  face(e) { if (this.fu && this.ex !== e) { this.ex = e; this.fu.uFace.value = this.faces[e] || this.faces.base; } }
  hands(h) { const g = this.geo[h]; if (g && this.mesh.geometry !== g) { this.mesh.geometry = g; this.line.geometry = g; } }
  ghost(col, a) { this.u.uGhost.value = a; this.u.uGlowC.value.set(col); this.matl.transparent = true;  this.line.visible = false; if (this.faceMesh) this.faceMesh.visible = false; this.mesh.castShadow = false; }
  // verlet cloth / hair / ears on the hanging bones
  sim(dt, wind) {
    if (!this.chains.length) return; const W = this._w || (this._w = { a: new V3(), b: new V3(), c: new V3(), q: new Q4(), q2: new Q4(), m: new V3() }), sc = this.scale; dt = Math.min(dt, .033); this.root.updateMatrixWorld(true);
    const col = [['chest', 0, .06, -.0, .15], ['hips', 0, 0, 0, .15], ['head', 0, .11, 0, .115], ['thL', 0, -.12, 0, .1], ['thR', 0, -.12, 0, .1], ['thL', 0, -.3, 0, .085], ['thR', 0, -.3, 0, .085]].map(([b, x, y, z, r], i) => { const v = (this._cv || (this._cv = Array.from({ length: 7 }, () => new V3())))[i].set(x, y, z).applyMatrix4(this.B[b].matrixWorld); v.r = r * sc * (this.def.bulk || 1); return v; });
    for (const c of this.chains) {
      const n = c.b.length, h = this.d.h, par = this.bones[h.par[c.b[0]]];
      if (!c.P) { c.L = []; c.R = []; c.P = []; c.V = []; for (let i = 0; i <= n; i++) { const p = i < n ? h.pos[c.b[i]] : c.tip; c.R.push(new V3(...p).sub(new V3(...h.pos[h.par[c.b[0]]]))); if (i) c.L.push(c.R[i].distanceTo(c.R[i - 1]) * sc); c.P.push(new V3()); c.V.push(new V3()); } }
      const fresh = this.first; const pm = par.matrixWorld;
      for (let i = 0; i <= n; i++) {
        const t = W.a.copy(c.R[i]).applyMatrix4(pm), p = c.P[i]; if (fresh) { p.copy(t); c.V[i].copy(t); continue; }
        if (i === 0) { p.copy(t); c.V[0].copy(t); continue; }
        W.b.copy(p).sub(c.V[i]).multiplyScalar(Math.pow(c.drag, dt * 60)); if (W.b.lengthSq() > 9) W.b.setLength(3); c.V[i].copy(p); p.add(W.b); p.y -= 9 * c.grav * dt * dt * 1.6; p.addScaledVector(wind, dt * dt * 9 * c.wind * (.7 + .5 * Math.sin(LIGHT.time.value * 5 + i * .9 + c.b[0])));
        const st = 1 - Math.pow(1 - clamp(c.stiff * (1.25 - i / n * .75), 0, .95), dt * 60); p.lerp(t, st);
        for (const s of col) { W.m.copy(p).sub(s); const l = W.m.length(); if (l < s.r && l > 1e-4) p.addScaledVector(W.m, (s.r - l) / l); }
        W.b.copy(p).sub(c.P[i - 1]); const l = W.b.length() || 1e-4; p.copy(c.P[i - 1]).addScaledVector(W.b, c.L[i - 1] / l);
      }
      // aim bones
      let pq = par.getWorldQuaternion(W.q);
      for (let i = 0; i < n; i++) { const b = this.bones[c.b[i]]; W.a.copy(c.R[i + 1]).sub(c.R[i]).normalize(); W.b.copy(c.P[i + 1]).sub(c.P[i]).normalize().applyQuaternion(W.q2.copy(pq).invert()); b.quaternion.setFromUnitVectors(W.a, W.b); pq.multiply(b.quaternion); }
    }
    this.first = false;
  }
  dispose() { this.geo.fist.dispose(); this.geo.open.dispose(); this.matl.dispose(); this.ink.dispose(); this.skel.dispose(); this.root.parent?.remove(this.root); }
}
