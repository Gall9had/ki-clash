import { V3, Q4, clamp, smooth, lerp } from './util.js';
import * as THREE from 'three';
// Pose = flat numbers: root rot(3) root y(1) spine(3) chest(3) head(3) armL(x,y,z,elbow) armR legL(x,y,z,knee,foot) legR
const PI = Math.PI, N = 31;
const p = (o, hand) => { const a = new Float32Array(N); const put = (i, v) => v && v.forEach((q, k) => a[i + k] = q); put(0, o.r); a[3] = o.y || 0; put(4, o.s); put(7, o.c); put(10, o.h); put(13, o.aL); put(17, o.aR); put(21, o.lL); put(26, o.lR); a.hand = o.H || hand || 'fist'; a.o = o; return a; };
const flipA = v => v && [v[0], -v[1], -v[2], ...v.slice(3)], flipR = v => v && [v[0], -v[1], -v[2]];
const mir = a => { const o = a.o; return p({ ...o, r: flipR(o.r), s: flipR(o.s), c: flipR(o.c), h: flipR(o.h), aL: flipA(o.aR), aR: flipA(o.aL), lL: flipA(o.lR), lR: flipA(o.lL) }); };
const LEGF = { lL: [-.6, 0, .14, .85, .1], lR: [.35, -.2, -.16, .75, .5] };
export const POSE = {
  swift: p({ r: [.1, -.6, 0], s: [.1, .1, 0], c: [.08, .2, 0], h: [-.15, .35, 0], aL: [-1.05, 0, .25, -1.35], aR: [-.4, 0, -.35, -1.9], ...LEGF }),
  boxer: p({ r: [.12, -.45, 0], s: [.15, .05, 0], c: [.12, .12, 0], h: [-.15, .3, 0], aL: [-1.2, 0, .1, -1.75], aR: [-1.05, 0, -.12, -2.05], lL: [-.5, 0, .16, .9, 0], lR: [.2, -.2, -.2, .8, .4] }),
  heavy: p({ r: [.1, -.3, 0], s: [.12, 0, 0], c: [.15, .1, 0], h: [-.2, .2, 0], aL: [-.65, 0, .62, -1.15], aR: [-.5, 0, -.65, -1.2], lL: [-.45, .1, .3, .75, 0], lR: [.05, -.1, -.32, .6, .2] }),
  grace: p({ r: [.02, -.7, 0], s: [.0, .15, .04], c: [-.05, .25, .04], h: [-.02, .35, -.06], aL: [-1.25, 0, .3, -.45], aR: [-.1, 0, -.95, -1.5], lL: [-.15, 0, .05, .35, .7], lR: [.25, 0, -.03, .75, .8], H: 'open' }),
  float: p({ r: [0, 0, 0], s: [-.02, 0, 0], c: [-.05, 0, 0], h: [.1, 0, 0], aL: [-.15, 0, .5, -.5], aR: [-.15, 0, -.5, -.5], lL: [-.06, 0, .04, .16, .8], lR: [.12, 0, -.03, .4, .85], H: 'open' }),
  boost: p({ r: [1.28, 0, 0], s: [-.1, 0, 0], c: [-.12, 0, 0], h: [-.95, 0, 0], aL: [.45, 0, .22, -.25], aR: [.45, 0, -.22, -.25], lL: [.1, 0, .05, .25, .9], lR: [.0, 0, -.05, .65, .9] }),
  boostF: p({ r: [1.2, .15, 0], s: [-.1, 0, 0], c: [-.1, .2, 0], h: [-.9, 0, 0], aL: [.5, 0, .3, -.5], aR: [-2.9, 0, -.1, -.15], lL: [.1, 0, .05, .3, .9], lR: [-.6, 0, -.05, 1.5, .8] }),
  back: p({ r: [-.35, 0, 0], s: [.15, 0, 0], c: [.15, 0, 0], h: [.1, 0, 0], aL: [-1.1, 0, .35, -1.4], aR: [-1.1, 0, -.35, -1.4], lL: [-.6, 0, .1, .6, .6], lR: [-.3, 0, -.1, .9, .6] }),
  up: p({ r: [-.05, -.2, 0], s: [-.08, 0, 0], c: [-.1, 0, 0], h: [-.25, 0, 0], aL: [.25, 0, .4, -.5], aR: [.25, 0, -.4, -.5], lL: [-.2, 0, .05, .4, .9], lR: [-.75, 0, -.05, 1.5, .7] }),
  down: p({ r: [.3, 0, 0], s: [.1, 0, 0], c: [.05, 0, 0], h: [-.1, 0, 0], aL: [-.3, 0, 1.2, -.5], aR: [-.3, 0, -1.2, -.5], lL: [-1, 0, .1, 1.7, .4], lR: [-.3, 0, -.1, 1.1, .6] }),
  guard: p({ r: [.2, 0, 0], s: [.2, 0, 0], c: [.2, 0, 0], h: [.15, 0, 0], aL: [-1.45, .3, -.45, -2.1], aR: [-1.4, -.3, .5, -2.1], lL: [-1.05, 0, .1, 1.5, .4], lR: [-.5, 0, -.12, 1.2, .5] }),
  charge0: p({ r: [.15, 0, 0], y: -.1, s: [.2, 0, 0], c: [.2, 0, 0], h: [.2, 0, 0], aL: [-.35, 0, .55, -1.85], aR: [-.35, 0, -.55, -1.85], lL: [-.7, 0, .42, 1.25, -.2], lR: [-.7, 0, -.42, 1.25, -.2] }),
  charge1: p({ r: [-.1, 0, 0], y: -.06, s: [-.1, 0, 0], c: [-.25, 0, 0], h: [-.35, 0, 0], aL: [.1, 0, .75, -1.6], aR: [.1, 0, -.75, -1.6], lL: [-.6, 0, .45, 1.1, -.2], lR: [-.6, 0, -.45, 1.1, -.2] }),
  roar: p({ r: [-.25, 0, 0], s: [-.25, 0, 0], c: [-.4, 0, 0], h: [-.6, 0, 0], aL: [.1, 0, 1.25, -.7], aR: [.1, 0, -1.25, -.7], lL: [-.1, 0, .35, .35, .6], lR: [.05, 0, -.35, .5, .6], H: 'open' }),
  hurtA: p({ r: [-.4, .5, .1], s: [-.2, .2, 0], c: [-.25, .3, 0], h: [-.5, .5, .2], aL: [.35, 0, .8, -.7], aR: [.2, 0, -.9, -.6], lL: [.1, 0, .15, .6, .5], lR: [-.35, 0, -.12, .5, .4], H: 'open' }),
  hurtB: p({ r: [.55, -.2, 0], s: [.4, 0, 0], c: [.35, -.2, 0], h: [.3, -.3, 0], aL: [-.8, 0, .35, -.6], aR: [-.7, 0, -.35, -.6], lL: [-.75, 0, .12, .6, .6], lR: [-.55, 0, -.12, .8, .6], H: 'open' }),
  fly0: p({ r: [-1.35, 0, 0], s: [.25, 0, 0], c: [.2, 0, 0], h: [.25, 0, 0], aL: [-1.1, 0, .9, -.3], aR: [-1.1, 0, -.9, -.3], lL: [-.8, 0, .2, .3, .7], lR: [-.55, 0, -.2, .55, .7], H: 'open' }),
  stun: p({ r: [.35, 0, .1], y: -.05, s: [.3, 0, .1], c: [.3, 0, 0], h: [.55, 0, .2], aL: [-.1, 0, .15, -.3], aR: [0, 0, -.15, -.25], lL: [-.45, 0, .2, .9, .1], lR: [-.25, 0, -.2, .9, .1], H: 'open' }),
  ko: p({ r: [-1.45, .3, 0], s: [-.05, 0, .1], c: [-.05, 0, 0], h: [-.2, .5, 0], aL: [-.2, 0, 1.3, -.4], aR: [.1, 0, -1.0, -.8], lL: [-.15, 0, .25, .4, .7], lR: [-.55, 0, -.2, 1.0, .5], H: 'open' }),
  // strikes, right side
  coilR: p({ r: [.1, -.7, 0], s: [.1, -.3, 0], c: [.1, -.35, 0], h: [0, .9, 0], aL: [-1.3, 0, .2, -1.2], aR: [.5, 0, -.5, -2.2], lL: [-.7, 0, .12, .9, .1], lR: [.3, 0, -.15, .8, .5] }),
  crossR: p({ r: [.35, .5, 0], s: [.15, .35, 0], c: [.1, .45, 0], h: [-.35, -.9, 0], aL: [.3, 0, .5, -2.1], aR: [-1.62, 0, .32, -.02], lL: [-.95, 0, .1, 1.0, .1], lR: [.75, 0, -.12, .35, .7] }),
  hookR: p({ r: [.15, .95, .1], s: [.1, .4, 0], c: [0, .5, 0], h: [-.1, -1.2, 0], aL: [-.6, 0, .5, -2.0], aR: [-1.45, -.7, -.2, -1.25], lL: [-.8, 0, .12, 1.0, .1], lR: [.45, 0, -.2, .7, .6] }),
  bodyR: p({ r: [.55, .55, 0], y: -.12, s: [.25, .3, 0], c: [.1, .3, 0], h: [-.6, -.7, 0], aL: [-.8, 0, .3, -2.1], aR: [-1.0, 0, .25, -.55], lL: [-1.25, 0, .1, 1.45, .1], lR: [.4, 0, -.15, .8, .6] }),
  upperR: p({ r: [-.25, .6, 0], y: .15, s: [-.15, .25, 0], c: [-.25, .3, 0], h: [-.3, -.6, 0], aL: [.2, 0, .5, -1.9], aR: [-2.75, 0, .15, -.35], lL: [-.1, 0, .05, .25, .8], lR: [-1.1, 0, -.05, 1.75, .6] }),
  kickC: p({ r: [-.1, -.6, .1], s: [.1, -.2, 0], c: [.15, 0, 0], h: [0, .6, 0], aL: [-.9, 0, .5, -1.6], aR: [-.5, 0, -.7, -1.4], lL: [.1, 0, .05, .4, .6], lR: [-1.5, 0, -.2, 2.1, .6] }),
  roundR: p({ r: [-.35, 1.2, -.35], s: [.1, -.1, .1], c: [.1, -.2, .1], h: [.1, -.7, .25], aL: [-.5, 0, .9, -1.2], aR: [.7, 0, -.8, -.5], lL: [.15, 0, .05, .35, .5], lR: [-1.35, .1, -.75, .06, .9] }),
  sideR: p({ r: [-.75, .9, -.2], s: [.15, 0, 0], c: [.15, -.2, 0], h: [.35, -.6, 0], aL: [-.4, 0, .7, -1.7], aR: [.1, 0, -.6, -1.4], lL: [-.2, 0, .1, 1.5, .4], lR: [-1.15, 0, -.35, .0, -.1] }),
  kneeR: p({ r: [-.3, .35, 0], y: .05, s: [.3, .1, 0], c: [.25, .1, 0], h: [.1, -.3, 0], aL: [-1.2, 0, .5, -1.2], aR: [.5, 0, -.5, -1.0], lL: [.35, 0, .05, .4, .8], lR: [-1.85, 0, .05, 2.2, .8] }),
  axeU: p({ r: [-.35, .2, 0], y: .1, s: [.1, 0, 0], c: [.1, 0, 0], h: [.2, 0, 0], aL: [-.3, 0, 1.0, -.9], aR: [.2, 0, -1.0, -.9], lL: [.2, 0, .05, .3, .8], lR: [-2.75, 0, .05, .1, .2] }),
  axeD: p({ r: [.65, .2, 0], s: [.3, 0, 0], c: [.2, 0, 0], h: [-.4, 0, 0], aL: [.5, 0, .9, -.6], aR: [.7, 0, -.9, -.6], lL: [.35, 0, .05, .8, .8], lR: [-.95, 0, .03, .0, .3] }),
  hamU: p({ r: [-.4, 0, 0], y: .1, s: [-.25, 0, 0], c: [-.35, 0, 0], h: [.1, 0, 0], aL: [-3.0, 0, -.3, -.8], aR: [-3.0, 0, .3, -.8], lL: [.2, 0, .1, 1.2, .8], lR: [.35, 0, -.1, 1.4, .8] }),
  hamD: p({ r: [.85, 0, 0], s: [.45, 0, 0], c: [.3, 0, 0], h: [-.6, 0, 0], aL: [-.75, 0, -.28, -.1], aR: [-.75, 0, .28, -.1], lL: [-.3, 0, .15, .6, .7], lR: [.3, 0, -.15, .8, .7] }),
  smashC: p({ r: [.05, -1.1, 0], y: -.08, s: [.1, -.3, 0], c: [.05, -.4, 0], h: [0, 1.2, 0], aL: [-1.4, 0, .1, -.6], aR: [.85, 0, -.6, -1.9], lL: [-.95, 0, .15, 1.2, .1], lR: [.35, 0, -.2, 1.0, .5] }),
  smashR: p({ r: [.5, .75, 0], s: [.2, .4, 0], c: [.15, .5, 0], h: [-.5, -1.1, 0], aL: [.6, 0, .6, -1.6], aR: [-1.65, 0, .35, 0], lL: [-1.1, 0, .1, 1.15, .1], lR: [.95, 0, -.12, .15, .9] }),
  palms: p({ r: [.3, 0, 0], s: [.1, 0, 0], c: [.05, 0, 0], h: [-.3, 0, 0], aL: [-1.6, 0, -.18, -.08], aR: [-1.6, 0, .18, -.08], lL: [-.85, 0, .15, 1.0, .1], lR: [.65, 0, -.18, .4, .7], H: 'open' }),
  palmR: p({ r: [.15, .5, 0], s: [.05, .2, 0], c: [.05, .25, 0], h: [-.15, -.6, 0], aL: [-.3, 0, .5, -1.6], aR: [-1.58, 0, .18, -.05], ...LEGF, H: 'open' }),
  cup: p({ r: [.1, -.85, 0], y: -.1, s: [.15, -.25, 0], c: [.15, -.35, 0], h: [-.05, 1.2, 0], aL: [-.85, 0, -.75, -1.0], aR: [.25, 0, -.35, -1.55], lL: [-.85, 0, .22, 1.15, .1], lR: [.1, 0, -.28, .95, .3], H: 'open' }),
  sky: p({ r: [-.12, 0, 0], y: .05, s: [-.1, 0, 0], c: [-.15, 0, 0], h: [-.35, 0, 0], aL: [-2.95, 0, .3, -.15], aR: [-2.95, 0, -.3, -.15], lL: [-.1, 0, .1, .25, .8], lR: [-.45, 0, -.08, .95, .7], H: 'open' }),
  hurl: p({ r: [.7, 0, 0], s: [.35, 0, 0], c: [.25, 0, 0], h: [-.5, 0, 0], aL: [-1.3, 0, -.05, -.05], aR: [-1.3, 0, .05, -.05], lL: [-.6, 0, .1, .7, .6], lR: [.5, 0, -.1, .7, .8], H: 'open' }),
  cross: p({ r: [.1, 0, 0], s: [.1, 0, 0], c: [.15, 0, 0], h: [.15, 0, 0], aL: [-1.35, 0, -.65, -1.7], aR: [-1.35, 0, .65, -1.7], lL: [-.25, 0, .06, .5, .8], lR: [-.7, 0, -.06, 1.3, .7] }),
  burst: p({ r: [-.2, 0, 0], s: [-.2, 0, 0], c: [-.3, 0, 0], h: [-.2, 0, 0], aL: [-.35, 0, 1.55, -.15], aR: [-.35, 0, -1.55, -.15], lL: [.1, 0, .3, .5, .8], lR: [.2, 0, -.3, .8, .8], H: 'open' }),
  point: p({ r: [0, .4, 0], s: [0, .1, 0], c: [0, .1, 0], h: [0, -.5, 0], aL: [-.2, 0, .5, -1.8], aR: [-1.7, 0, .1, -.05], lL: [-.1, 0, .1, .2, .3], lR: [.1, 0, -.1, .3, .3], H: 'open' }),
  arms: p({ r: [0, .15, 0], s: [-.04, 0, 0], c: [-.08, 0, 0], h: [.12, -.1, 0], aL: [-.85, 0, -.35, -1.75], aR: [-.75, 0, .35, -1.75], lL: [-.05, 0, .12, .08, .1], lR: [.05, 0, -.14, .08, 0] }),
  stomp: p({ r: [-.15, 0, .15], s: [.1, 0, 0], c: [.1, 0, 0], h: [.1, 0, 0], aL: [-.5, 0, .9, -1.2], aR: [-.5, 0, -.9, -1.2], lL: [.05, 0, .1, .2, .1], lR: [-1.7, 0, -.1, 1.7, .1] }),
  slam: p({ r: [.7, 0, 0], y: -.32, s: [.4, 0, 0], c: [.3, 0, 0], h: [-.6, 0, 0], aL: [-.9, 0, .5, 0], aR: [-.9, 0, -.5, 0], lL: [-1.6, 0, .35, 2.0, -.3], lR: [-1.5, 0, -.35, 2.0, -.3] }),
};
for (const k of Object.keys(POSE)) if (/R$|^kickC|^axe|^smashC/.test(k)) POSE[k.replace(/R$/, '') + 'L'] = mir(POSE[k]); POSE.smashL = mir(POSE.smashR); POSE.smashCL = mir(POSE.smashC); POSE.kickCL = mir(POSE.kickC); POSE.axeUL = mir(POSE.axeU); POSE.axeDL = mir(POSE.axeD);
const add = (a, r) => { const o = { ...a.o, r: a.o.r.map((v, i) => v + r[i]) }; return p(o); };
const P = POSE, TAU = PI * 2;
// clips: [time, pose] keys. Hit times sit right on the snap.
const K = (d, ...k) => ({ d, k: k.map(([t, q]) => [t, typeof q === 'string' ? P[q] : q]) });
export const CLIP = {
  crossR: K(.3, [0, 'coilR'], [.055, 'crossR'], [.16, 'crossR'], [.3, 'swift']), crossL: K(.3, [0, 'coilL'], [.055, 'crossL'], [.16, 'crossL'], [.3, 'swift']),
  hookL: K(.32, [0, 'coilL'], [.06, 'hookL'], [.17, 'hookL'], [.32, 'swift']), hookR: K(.32, [0, 'coilR'], [.06, 'hookR'], [.17, 'hookR'], [.32, 'swift']),
  bodyR: K(.3, [0, 'coilR'], [.055, 'bodyR'], [.16, 'bodyR'], [.3, 'swift']), kneeR: K(.32, [0, 'kickC'], [.06, 'kneeR'], [.18, 'kneeR'], [.32, 'swift']), kneeL: K(.32, [0, 'kickCL'], [.06, 'kneeL'], [.18, 'kneeL'], [.32, 'swift']),
  roundR: K(.36, [0, 'kickC'], [.07, 'roundR'], [.2, 'roundR'], [.36, 'swift']), roundL: K(.36, [0, 'kickCL'], [.07, 'roundL'], [.2, 'roundL'], [.36, 'swift']),
  sideR: K(.34, [0, 'kickC'], [.065, 'sideR'], [.2, 'sideR'], [.34, 'swift']), sideL: K(.34, [0, 'kickCL'], [.065, 'sideL'], [.2, 'sideL'], [.34, 'swift']),
  spinR: K(.42, [0, add(P.kickC, [0, -.5, 0])], [.11, add(P.roundR, [0, TAU, 0])], [.24, add(P.roundR, [0, TAU + .3, 0])], [.42, add(P.swift, [0, TAU, 0])]),
  upperR: K(.45, [0, 'bodyR'], [.05, 'smashC'], [.12, 'upperR'], [.3, 'upperR'], [.45, 'up']), flip: K(.5, [0, 'kickC'], [.12, add(P.axeU, [-1.6, 0, 0])], [.3, add(P.kneeR, [-TAU + .8, 0, 0])], [.5, add(P.swift, [-TAU, 0, 0])]),
  axe: K(.45, [0, 'kickC'], [.07, 'axeU'], [.14, 'axeD'], [.32, 'axeD'], [.45, 'swift']), hammer: K(.48, [0, 'hamU'], [.09, 'hamU'], [.15, 'hamD'], [.34, 'hamD'], [.48, 'swift']),
  smash: K(.5, [0, 'smashC'], [.06, 'smashR'], [.3, 'smashR'], [.5, 'swift']), smashK: K(.5, [0, add(P.kickC, [0, -.8, 0])], [.08, add(P.sideR, [0, 0, 0])], [.32, 'sideR'], [.5, 'swift']),
  breaker: K(.5, [0, 'coilR'], [.07, 'palmR'], [.32, 'palmR'], [.5, 'swift']), blastR: K(.2, [0, 'palmR'], [.12, 'palmR'], [.2, 'swift']), blastL: K(.2, [0, 'palmL'], [.12, 'palmL'], [.2, 'swift']),
  roll: K(.38, [0, 'charge0'], [.19, add(P.guard, [-PI, 0, 0])], [.38, add(P.swift, [-TAU, 0, 0])]), twirl: K(.4, [0, 'cross'], [.4, add(P.burst, [0, TAU, 0])]),
  introA: K(1.5, [0, 'boostF'], [.45, 'boostF'], [.62, 'down'], [.9, 'point'], [1.3, 'point'], [1.5, 'swift']), introB: K(1.5, [0, 'boost'], [.45, 'up'], [.7, 'arms'], [1.5, 'arms']), introC: K(1.5, [0, 'charge0'], [.5, 'slam'], [.8, 'slam'], [1.1, 'charge1'], [1.5, 'heavy']),
  win: K(1.2, [0, 'swift'], [.3, 'arms'], [1.2, 'arms']), win2: K(1.2, [0, 'swift'], [.35, 'sky'], [1.2, 'sky']),
};
const ease = t => 1 - Math.pow(1 - t, 3);
export function sample(clip, t, out, loop) { const k = clip.k; if (loop) t %= clip.d; let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1] || a, u = ease(clamp((t - a[0]) / ((b[0] - a[0]) || 1), 0, 1)); for (let j = 0; j < N; j++) out[j] = a[1][j] + (b[1][j] - a[1][j]) * u; return u > .5 ? b[1].hand : a[1].hand; }

const e = new THREE.Euler(), q = new Q4(), A2D = { L: new Q4().setFromAxisAngle(new V3(0, 0, 1), -PI / 4), R: new Q4().setFromAxisAngle(new V3(0, 0, 1), PI / 4) }, A2Di = { L: A2D.L.clone().invert(), R: A2D.R.clone().invert() };
const setE = (b, x, y, z, o = 'XYZ') => b.quaternion.setFromEuler(e.set(x, y, z, o));
export class Animator {
  constructor(body) { this.b = body; this.cur = new Float32Array(N); this.from = new Float32Array(N); this.tgt = new Float32Array(N); this.t = 0; this.speed = 1; this.mix = 1; this.mixD = .1; this.name = ''; this.hand = 'fist'; this.set('swift', 0); this.cur.set(P.swift); this.look = { x: 0, y: 0 }; this.jit = 0; this.breath = Math.random() * 6; }
  snap() { this.from.set(this.cur); for (let i = 0; i < 3; i++) this.from[i] = ((this.from[i] + PI) % TAU + TAU) % TAU - PI; this.mix = 0; }
  set(pose, blend = .12) { if (this.name === pose) return; this.name = pose; this.clip = null; this.pose = P[pose]; this.snap(); this.mixD = blend; }
  play(clip, speed = 1, blend = .035) { this.name = 'c:' + clip; this.clip = CLIP[clip]; this.pose = null; this.t = 0; this.speed = speed; this.snap(); this.mixD = blend; return this.clip.d / speed; }
  get done() { return !this.clip || this.t >= this.clip.d; }
  update(dt, life = 1) {
    this.t += dt * this.speed; this.breath += dt; if (this.clip) this.hand = sample(this.clip, Math.min(this.t, this.clip.d), this.tgt); else { this.tgt.set(this.pose); this.hand = this.pose.hand; }
    this.mix = Math.min(1, this.mix + dt / Math.max(this.mixD, .001)); const m = ease(this.mix); for (let i = 0; i < N; i++) this.cur[i] = this.from[i] + (this.tgt[i] - this.from[i]) * m;
    this.apply(life);
  }
  apply(life = 1) {
    const c = this.cur, B = this.b.B, br = Math.sin(this.breath * 2.6) * life, br2 = Math.sin(this.breath * 2.6 - .7) * life, j = this.jit ? () => (Math.random() - .5) * this.jit : () => 0, D = this.b.def.armOut || 0;
    setE(B.hips, c[0] + j(), c[1] + j(), c[2] + j(), 'YXZ'); B.hips.position.y = this.b.hipY + c[3] + br * .012; setE(B.spine, c[4] + br * .02, c[5], c[6]); setE(B.chest, c[7] + br * .03 + j(), c[8], c[9]); setE(B.neck, c[10] * .35, c[11] * .35, c[12] * .3); setE(B.head, c[10] * .65 + this.look.x, c[11] * .65 + this.look.y, c[12] * .7);
    for (const [s, o, lo, g] of [['L', 13, 21, 1], ['R', 17, 26, -1]]) {
      setE(B['ua' + s], c[o] + br2 * .03, c[o + 1], c[o + 2] + g * (br2 * .03 + D)); B['ua' + s].quaternion.multiply(A2D[s]);
      setE(B['fa' + s], c[o + 3] + br2 * .04 + j(), 0, 0); B['fa' + s].quaternion.premultiply(A2Di[s]).multiply(A2D[s]);
      setE(B['th' + s], c[lo] + br * .015, c[lo + 1], c[lo + 2]); setE(B['kn' + s], c[lo + 3], 0, 0); setE(B['ft' + s], c[lo + 4], 0, 0);
    }
    this.b.hands(this.hand);
  }
}
