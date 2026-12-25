import { PI, add, sub, mul, mix, nrm, cross, cone, ell, box, torus, cyl, half, U, I, S, inflate, sym, slab, along, lock, strip } from './sdf.mjs';
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR'];
export const PAR = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
const q2 = Math.SQRT1_2, D = [q2, -q2, 0], Q = [q2, q2, 0], ROT = [0, 0, -PI / 4];
const M = { matte: 0, metal: 1, glow: 2, hair: 3, skin: 4, cloth: 0 };
const ARMS = ['chest', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR'], LEGS = ['hips', 'spine', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR'], TOR = ['hips', 'spine', 'chest', 'neck', 'uaL', 'uaR', 'thL', 'thR'];

export function base(p) {
  p = { leg: .88, torso: .5, sh: .175, hip: .092, ua: .27, fa: .25, hs: 1, b: 1, limb: 1, waist: 1, fem: 0, hand: 1, ...p };
  const { b, limb: l } = p, hy = p.leg, ny = hy + p.torso, cy = hy + p.torso * .56;
  const J = { hips: [0, hy, 0], spine: [0, hy + p.torso * .24, 0], chest: [0, cy, 0], neck: [0, ny, -.012], head: [0, ny + .075 * p.hs, 0] };
  const sh = [p.sh, ny - .055, -.01], el = add(sh, mul(D, p.ua)), wr = add(el, mul(D, p.fa));
  const hp = [p.hip, hy - .02, 0], kn = [p.hip * 1.08, hy * .53, .012], an = [p.hip * 1.12, .085, -.015];
  Object.assign(J, { ua: sh, fa: el, ha: wr, th: hp, kn, ft: an });
  const A = (t, u = 0, f = 0) => add(add(add(sh, mul(D, p.ua * t)), mul(Q, u)), [0, 0, f]), F = (t, u = 0, f = 0) => add(add(add(el, mul(D, p.fa * t)), mul(Q, u)), [0, 0, f]);
  const s = b * .5 + .5;
  const torso = [
    ell([0, hy + .005, -.004], [.125 * (1 + p.fem * .1), .095, .092]), ell([0, hy + p.torso * .27, .002], [.105 * p.waist * s, .13, .078 * s * p.waist]),
    ell([0, cy + .035, -.008], [.142 * b, .155, .1 * s]), ell([.068 * b, cy + .07, .058 * s], [.078 * b, p.fem ? .06 : .052, .046 * s + p.fem * .014], [.1, .25, .12]),
    ell([.1 * b, cy + .01, -.036], [.058 * b, .13, .06 * s]), cone([0, ny - .005, -.028], add(sh, [-.03, .018, -.012]), .045 * s, .038 * b), ell([.055, hy - .035, -.05], [.075, .085, .066]),
  ];
  const abs = b > 1.05 ? [0, 1, 2].map(i => ell([.03 * b, hy + p.torso * (.17 + i * .125), .066 * s * p.waist + .006], [.031 * b, .027, .022])) : [];
  const arm = [
    ell(add(sh, [.012, -.004, 0]), [.062 * b * l, .07 * b * l, .064 * b * l], ROT), cone(A(.1), A(1), .046 * l * b, .034 * l), ell(A(.48, .004, .02), [.075, .034 * l * b, .034 * l * b], ROT), ell(A(.45, .004, -.022), [.085, .034 * l * b, .033 * l * b], ROT),
  ];
  const fore = [cone(F(-.02), F(1), .035 * l, .0245 * l), ell(F(.26, .006, .006), [.075, .042 * l * s, .04 * l * s], ROT)];
  const leg = [
    cone(hp, kn, .084 * l * s, .05 * l), ell(mix(hp, kn, .38).map((v, i) => v + [.006, 0, .026][i]), [.064 * l * s, .15, .056 * l]), ell(mix(hp, kn, .5).map((v, i) => v + [.004, 0, -.028][i]), [.055 * l * s, .14, .048 * l]),
    cone(kn, an, .047 * l, .03 * l), ell(mix(kn, an, .28).map((v, i) => v + [.006, 0, -.026][i]), [.05 * l, .105, .05 * l]), ell(add(kn, [0, .005, .022]), [.034 * l, .042, .028]),
  ];
  const foot = [cone(add(an, [0, -.035, -.022]), add(an, [.012, -.048, .11]), .038, .032), ell(add(an, [.012, -.058, .1]), [.044, .028, .06]), cone(an, add(an, [0, -.03, 0]), .034, .036)];
  const ny2 = cone([0, ny - .03, -.02], add(J.head, [0, .03, -.004]), .046 * (.6 + .4 * b), .043);
  const hs = p.hs, HC = add(J.head, [0, .092 * hs, .008]), H = (x, y, z) => add(HC, [x * hs, y * hs, z * hs]);
  const jaw = p.jaw || 1;
  const head = U(.035 * hs, ell(H(0, .03, -.012), [.092 * hs, .098 * hs, .108 * hs]), cone(H(.036 * jaw, -.05, .036), H(.008 * jaw, -.094, .068), .03 * hs, .016 * hs), cone(H(.05, -.02, .02), H(.03, -.075, .035), .035 * hs, .024 * hs), ell(H(0, -.045, .045), [.05 * hs, .05 * hs, .042 * hs]));
  const nose = cone(H(0, -.012, .096), H(0, -.034, .109), .005 * hs, .0085 * hs), ears = ell(H(.094, -.012, -.008), [.011 * hs, .03 * hs, .02 * hs], [.2, -.35, .1]);
  const headF = U(.012, head, nose, ears);
  const h = p.hand, fr = [0, 0, 0], K = (x, y, z) => add(add(add(wr, mul(D, x * h)), mul(Q, y * h)), [0, 0, z * h]);
  const fist = U(.012 * h, box(K(.052, -.004, 0), [.036 * h, .032 * h, .04 * h], .018 * h, ROT), ...[-.03, -.01, .01, .03].map(z => cone(K(.088, .02, z), K(.09, -.022, z), .0125 * h)), ...[-.03, -.01, .01, .03].map(z => cone(K(.09, -.024, z), K(.055, -.036, z), .0115 * h)), cone(K(.03, -.01, .042), K(.072, -.036, .034), .0135 * h, .0115 * h), cone(K(.072, -.036, .034), K(.082, -.042, .008), .0115 * h, .01 * h), cone(K(-.02, 0, 0), K(.02, 0, 0), .026 * h));
  const open = U(.012 * h, box(K(.05, 0, 0), [.04 * h, .017 * h, .038 * h], .014 * h, ROT), ...[-.032, -.011, .011, .032].map((z, i) => cone(K(.085, .002, z), K(.158 - Math.abs(i - 1.6) * .01, -.006 - i * .002, z * 1.45), .0105 * h, .0075 * h)), cone(K(.025, -.006, .034), K(.085, -.02, .078), .014 * h, .009 * h), cone(K(-.02, 0, 0), K(.02, 0, 0), .025 * h));
  const k = .035, T = U(k, ...torso, ...abs), ARM = U(.03, ...arm), FOR = U(.025, ...fore), LEG = U(k, ...leg), FT = U(.02, ...foot);
  return { p, J, A, F, K, H, HC, sh, el, wr, hp, kn, an, hy, cy, ny, T, ARM, FOR, LEG, FT, NECK: ny2, head: headF, skull: head, fist, open, UP: U(.035, T, ARM), ALLARM: U(.03, ARM, FOR), BODY: U(.03, T, ARM, FOR, ny2), hs };
}
const Y = (y0, y1) => slab(y0, y1);
const fold = (amp, f, ph = 0) => (x, y, z) => { const a = Math.atan2(z, x); return amp * Math.pow(Math.abs(Math.sin(y * f + Math.sin(a * 2 + ph) * 1.6 + a)), 1.5); };

class Build {
  constructor(p) { this.b = base(p); this.parts = []; this.chains = []; this.g = this.b; }
  sdf(c, f, o = {}) { this.parts.push({ c, f: o.nosym ? f : sym(f), cell: o.cell || .011, m: M[o.m || 'matte'], bones: o.bones || BONES, grp: o.grp || '', slot: o.slot || '', raw: o.raw }); return this; }
  loft(c, geo, o = {}) { this.parts.push({ c, geo, m: M[o.m || 'hair'], bone: o.bone || 'head', chain: o.chain, grp: o.grp || '', slot: o.slot || '', w: o.w }); return this; }
  chain(id, parent, pts, o = {}) { this.chains.push({ id, parent, pts, stiff: o.stiff ?? .15, grav: o.grav ?? 1, drag: o.drag ?? .9, wind: o.wind ?? 1 }); return id; }
  hands(c, o = {}) { const g = this.g; this.sdf(c, g.fist, { cell: .0072, bones: ['haL', 'haR'], grp: 'fist', m: o.m || 'skin', slot: o.slot }); this.sdf(c, g.open, { cell: .0066, bones: ['haL', 'haR'], grp: 'open', m: o.m || 'skin', slot: o.slot }); return this; }
  // cloth hanging from K top points; each column is a chain
  cape(c, id, parent, tops, down, n, o = {}) {
    const cols = tops.map((t, k) => { const d = typeof down === 'function' ? down(k / (tops.length - 1 || 1), t) : down; return Array.from({ length: n }, (_, i) => add(t, add(mul(d, i / (n - 1)), [0, 0, -(o.flare || 0) * Math.pow(i / (n - 1), 1.4)]))); });
    cols.forEach((pts, k) => this.chain(id + k, parent, pts, o));
    const sub_ = o.sub || 4, K = cols.length, R = (n - 1) * 3 + 1, rows = [], w = [];
    for (let i = 0; i < R; i++) { const r = [], ww = []; for (let j = 0; j <= (K - 1) * sub_; j++) { const u = j / sub_, a = Math.min(K - 2, u | 0), f = u - a, t = i / 3, s = Math.min(n - 2, t | 0), g = t - s; const P = (k) => mix(cols[k][s], cols[k][s + 1], g); let pt = mix(P(a), P(a + 1), f); if (o.hem) pt = add(pt, mul(mul(cols[a][n - 1], 1).map((v, q) => (q === 1 ? 1 : 0)), o.hem(u / (K - 1)) * Math.pow(i / (R - 1), 3))); if (o.ripple) pt = add(pt, [0, 0, Math.sin(u * PI * 2) * o.ripple * t / n]); r.push(pt); const tb = Math.max(0, t - .5), sb = Math.min(n - 2, tb | 0), gb = Math.min(1, tb - sb); ww.push([[id + a + '.' + sb, (1 - f) * (1 - gb)], [id + a + '.' + Math.min(n - 2, sb + 1), (1 - f) * gb], [id + (a + 1) + '.' + sb, f * (1 - gb)], [id + (a + 1) + '.' + Math.min(n - 2, sb + 1), f * gb]]); } rows.push(r); w.push(...ww); }
    const g = strip(rows, { th: o.th || .006 }); g.w = [...w, ...w]; this.loft(c, g, { m: o.m || 'matte', w: true, slot: o.slot }); return this;
  }
  ribbon(c, id, parent, pts, width, o = {}) {
    this.chain(id, parent, pts, o); const n = pts.length, R = (n - 1) * 3 + 1, rows = [], w = [], sd = o.side || [1, 0, 0];
    for (let i = 0; i < R; i++) { const t = i / 3, s = Math.min(n - 2, t | 0), c_ = mix(pts[s], pts[s + 1], t - s), wd = width * (o.taper ? o.taper(i / (R - 1)) : 1), tb = Math.max(0, t - .5), sb = Math.min(n - 2, tb | 0), gb = Math.min(1, tb - sb); rows.push([-1, -.4, .4, 1].map(k => add(add(c_, mul(sd, k * wd)), [0, 0, (1 - Math.abs(k)) * .008]))); for (let q = 0; q < 4; q++) w.push([[id + '.' + sb, 1 - gb], [id + '.' + Math.min(n - 2, sb + 1), gb]]); }
    const g = strip(rows, { th: o.th || .007 }); g.w = [...w, ...w]; this.loft(c, g, { m: o.m || 'matte', w: true, slot: o.slot }); return this;
  }
  // hair locks: [azimuth, elevation, dirAz, dirEl, length, width, bend]; angles in degrees, azimuth 0 = face front, 90 = left
  hair(c, list, o = {}) {
    const g = this.g, r = PI / 180, v = (a, e) => [Math.sin(a * r) * Math.cos(e * r), Math.sin(e * r), Math.cos(a * r) * Math.cos(e * r)];
    const all = o.mirror === false ? list : list.flatMap(q => q[0] === 0 && q[2] === 0 ? [q] : [q, [-q[0], q[1], -q[2], ...q.slice(3)]]);
    for (const [a, e, da, de, L, w, bend = .3] of all) {
      const n = v(a, e), root = g.H(n[0] * .084, .03 + n[1] * .09, -.012 + n[2] * .1), d = v(da, de), l = L * g.hs;
      const mid = add(root, mul(nrm(add(mul(n, bend + .001), d)), l * .45)), tip = add(root, mul(d, l));
      this.loft(c, lock([sub(root, mul(n, .02)), add(mid, mul(n, bend * l * .3)), tip], w * g.hs, o.th || .55, n, { n: 8 }), { m: 'hair', slot: o.slot || 'hair', grp: o.grp });
    } return this;
  }
  cap(c, line, o = {}) { const g = this.g; return this.sdf(c, I(.004, inflate(ell(g.H(0, .03, -.012), [.092 * g.hs, .098 * g.hs, .108 * g.hs]), (o.r || .009)), line(g)), { m: 'hair', slot: o.slot || 'hair', bones: ['head'], cell: .008 }); }
}
const hairline = (y = .062, back = -.06) => g => { const h = g.HC, s = g.hs; return (x, yy, z) => { const X = (x - h[0]) / s, Yy = (yy - h[1]) / s, Z = (z - h[2]) / s; const lim = Z > .02 ? y - Math.abs(X) * .35 : Z > -.03 ? -.02 + (Z + .03) * 1.3 : back; return (lim - Yy) * s; }; };
const skinHead = (B, c) => B.sdf(c, U(.012, B.g.head, B.g.NECK), { m: 'skin', bones: ['head', 'neck', 'chest'], cell: .0072, slot: 'skin' });
const belt = (g, y, h, r) => (x, yy, z) => Math.max(g.T(x, yy, z) - r, Math.abs(yy - y) - h);
const pants = (g, r, y0, o = {}) => { const f = fold(o.f ?? .008, o.fr ?? 34); return I(.012, inflate(U(.04, g.LEG, I(.01, g.T, Y(0, g.hy + .07))), (x, y, z) => r + (o.flare || 0) * Math.max(0, 1 - y / g.kn[1]) + f(x, y, z) * (y < g.hy - .1 ? 1 : .3)), Y(y0, g.hy + .075)); };
const boot = (g, y1, r, sole = .02) => U(.018, inflate(I(.005, U(.02, g.LEG, g.FT), Y(-1, y1)), r), box(add(g.an, [.008, -.079 + sole * .3, .042]), [.05 + r * .6, sole, .108 + r], .012));
const armSeg = (g, t0, t1, r) => I(.004, inflate(g.ALLARM, r), along(g.el, g.wr, t0, t1), half([-q2, q2, 0], 0 + 9)), upSeg = (g, t0, t1, r) => I(.004, inflate(U(.03, g.ARM), r), along(g.sh, g.el, t0, t1));

export const FIGHTERS = {
  ryn() {
    const B = new Build({ b: 1.02, hs: 1.06, leg: .9 }), g = B.g; skinHead(B, 0xf0b48c); B.hands(0x26323f, { m: 'matte' });
    B.sdf(0xf0b48c, I(.003, g.FOR, along(g.el, g.wr, .25, 1.1)), { m: 'skin', bones: ARMS, slot: 'skin' });
    B.sdf(0x26323f, I(.003, inflate(g.BODY, .004), Y(0, g.ny + .01)), { bones: TOR.concat(ARMS) });                         // undersuit
    const jk = inflate(U(.04, g.T, g.ARM), (x, y, z) => .017 + fold(.007, 40)(x, y, z));
    B.sdf(0xff5a36, S(.006, I(.008, jk, Y(g.hy + .1, g.ny + .05), along(g.sh, g.el, -9, .92)), (x, y, z) => Math.max(Math.abs(x) - (.028 + (y - g.hy - .1) * .16), -z + .01)), { slot: 'main' });
    B.sdf(0xfff1dc, I(.004, inflate(jk, .006), along(g.sh, g.el, .74, .96), half([-1, 0, 0], -.1)), { bones: ARMS });
    B.sdf(0xfff1dc, U(.01, torus([0, g.ny - .012, -.012], .078, .02, [.35, 0, 0], [1, .95])), { bones: ['chest', 'neck'] });
    B.sdf(0xfff1dc, pants(g, .024, g.kn[1] - .13, { f: .013, flare: .02 })); B.sdf(0x26323f, belt(g, g.hy + .085, .02, .024)); B.sdf(0xffc94a, box([0, g.hy + .085, .108], [.026, .022, .012], .005), { m: 'metal', bones: ['hips'] });
    B.sdf(0x26323f, I(.003, inflate(g.LEG, .005), Y(.1, g.kn[1] - .08)), { bones: LEGS }); B.sdf(0xff5a36, boot(g, .2, .012), { bones: LEGS, slot: 'main' }); B.sdf(0xfff1dc, box(add(g.an, [.008, -.078, .044]), [.058, .013, .122], .01), { bones: ['ftL', 'ftR'] });
    B.sdf(0x2fe0c8, ell(add(g.an, [.05, .05, -.03]), [.012, .05, .05], [.4, 0, 0]), { bones: ['knL', 'knR'], m: 'glow', slot: 'glow' });
    B.sdf(0x2fe0c8, U(.012, torus([0, g.ny + .012, -.006], .066, .024, [.18, 0, 0], [1, .95]), torus([0, g.ny + .035, -.01], .058, .02, [-.12, 0, 0])), { bones: ['chest', 'neck'], slot: 'scarf' });
    for (const s of [1, -1]) B.ribbon(0x2fe0c8, 'sc' + (s > 0 ? 'L' : 'R'), 'chest', Array.from({ length: 8 }, (_, i) => [s * (.045 + i * .012), g.ny + .015 - i * .07, -.075 - i * .06]), .048, { taper: t => .7 + t * .55, stiff: .02, grav: .35, wind: 1.6, slot: 'scarf' });
    B.cap(0x20304a, hairline(.066)); 
    B.hair(0x20304a, [[0, 38, -14, -8, .115, .032, .5], [22, 34, 30, -18, .13, .032, .5], [44, 26, 60, -34, .13, .03, .4], [70, 12, 96, -40, .13, .028, .3], [0, 70, -20, 38, .13, .042, .3], [30, 58, 52, 30, .16, .042, .3], [62, 42, 92, 14, .17, .04, .3], [100, 30, 124, 4, .19, .042, .3], [130, 16, 146, -14, .19, .042, .25], [160, 40, 166, 18, .23, .05, .25], [165, 4, 170, -28, .17, .044, .2], [150, -20, 160, -56, .13, .036, .2], [180, 62, 178, 34, .24, .052, .2]]);
    B.hair(0x2fe0c8, [[8, 50, 24, 4, .17, .024, .6], [120, 50, 140, 30, .22, .026, .4]], { mirror: false, slot: 'glow' });
    return B;
  },
  bram() {
    const B = new Build({ b: 1.62, limb: 1.42, hs: 1.02, sh: .27, leg: .92, torso: .6, hip: .118, ua: .33, fa: .31, hand: 1.55, waist: 1.25, jaw: 1.3 }), g = B.g; skinHead(B, 0x9a5f3c);
    B.sdf(0x9a5f3c, U(.03, g.T, g.ARM, g.NECK, I(.01, g.FOR, along(g.el, g.wr, -1, .4))), { m: 'skin', slot: 'skin', cell: .013 });
    // basalt gauntlets with glowing seams
    const rock = (x, y, z) => .012 * Math.sin(x * 47 + y * 21) * Math.sin(y * 39 - z * 33) + .008 * Math.sin(z * 71 + x * 31);
    B.sdf(0x3d4350, inflate(U(.02, cone(g.F(.22), g.F(1), .078, .112), torus(g.F(.25), .076, .022, [0, 0, PI / 4])), rock), { bones: ['faL', 'faR', 'haL', 'haR'], slot: 'main' });
    B.sdf(0xffa227, U(.004, ...[.45, .66, .87].map(t => torus(g.F(t), .081 + t * .027, .0085, [.15, 0, PI / 4]))), { m: 'glow', slot: 'glow', bones: ['faL', 'faR'] });
    B.sdf(0x3d4350, inflate(g.fist, rock), { grp: 'fist', bones: ['haL', 'haR'], slot: 'main' }); B.sdf(0x3d4350, inflate(g.open, .006), { grp: 'open', bones: ['haL', 'haR'], slot: 'main' });
    B.sdf(0x4d5566, U(.02, ell(add(g.sh, [.02, .045, 0]), [.1, .06, .1], ROT), ell(add(g.sh, [.055, 0, 0]), [.075, .055, .09], ROT)), { bones: ['uaL', 'uaR'], slot: 'main' });
    B.sdf(0xe8dcc0, U(.01, cone([.17, g.ny - .02, .12], [.0, g.hy + .28, .15], .017), cone([.17, g.ny - .02, -.09], [0, g.hy + .28, -.125], .017)), { bones: ['chest', 'spine'] });
    B.sdf(0x5b3a23, pants(g, .04, .2, { f: .02, flare: .03 }), { cell: .013 }); B.sdf(0xd8902f, belt(g, g.hy + .09, .045, .04), { slot: 'trim' }); B.sdf(0x3d4350, ell([0, g.hy + .09, .165], [.062, .055, .03]), { bones: ['hips'] }); B.sdf(0xffa227, ell([0, g.hy + .09, .19], [.028, .025, .016]), { bones: ['hips'], m: 'glow', slot: 'glow' });
    B.sdf(0x3a2a22, boot(g, .27, .026, .026), { bones: LEGS }); B.sdf(0xd8902f, I(.004, inflate(g.LEG, .036), Y(.225, .275)), { bones: LEGS, slot: 'trim' });
    B.cape(0xd8902f, 'lf', 'hips', [-.1, 0, .1].map(x => [x, g.hy + .06, .15 - Math.abs(x) * .3]), [0, -.42, .03], 5, { stiff: .06, slot: 'trim' }); B.cape(0xd8902f, 'lb', 'hips', [-.13, 0, .13].map(x => [x, g.hy + .06, -.13 + Math.abs(x) * .2]), [0, -.5, -.04], 5, { stiff: .06, slot: 'trim' });
    const hc = 0xd9d4cc; B.cap(hc, hairline(.068));
    B.hair(hc, [[0, 60, 180, 20, .2, .05, .5], [28, 50, 160, 14, .22, .05, .5], [60, 30, 150, 0, .2, .046, .4], [90, 12, 140, -20, .17, .04, .3], [180, 40, 180, 0, .22, .055, .3], [150, 14, 165, -40, .2, .05, .2], [180, -6, 180, -60, .2, .05, .2]]);
    // beard
    B.sdf(hc, S(.004, I(.004, inflate(g.skull, .012), (x, y, z) => Math.max(y - (g.HC[1] - .042 - (Math.abs(x) < .045 ? .016 : 0) + Math.max(0, .06 - z + g.HC[2]) * .5), -z + g.HC[2] - .005)), ell(g.H(0, -.052, .115), [.032, .011, .04])), { m: 'hair', slot: 'hair', bones: ['head'], cell: .007 });
    for (const [x, l] of [[0, .16], [.028, .13], [.055, .09]]) for (const s of x ? [1, -1] : [1]) B.loft(hc, lock([g.H(s * x, -.08, .05), g.H(s * x * 1.1, -.12, .11), g.H(s * x * .6, -.08 - l, .09)], .034, .7, [0, 0, 1]), { slot: 'hair' });
    return B;
  },
  vesper() {
    const B = new Build({ b: .84, limb: .82, hs: 1.04, sh: .145, leg: .97, torso: .48, fem: 1, waist: .82, hip: .09 }), g = B.g; skinHead(B, 0xd9c8ee); B.hands(0x3a2350, { m: 'matte' });
    B.sdf(0xd9c8ee, I(.003, g.ALLARM, along(g.sh, g.el, -.1, 1)), { m: 'skin', slot: 'skin', bones: ARMS });
    B.sdf(0x4a2b6b, S(.008, I(.006, inflate(U(.03, g.T, g.ARM), .007), Y(g.hy - .1, g.ny - .035), half([1, 0, 0], g.sh[0] + .012)), ell([0, g.ny - .02, .12], [.05, .085, .1])), { slot: 'main', bones: TOR });
    B.sdf(0xd9c8ee, I(.003, g.T, Y(g.cy, g.ny + .02)), { m: 'skin', slot: 'skin' });
    B.sdf(0x3a2350, armSeg(g, -.06, 1.05, .009), { bones: ARMS }); B.sdf(0xffd27a, U(0, armSeg(g, -.08, 0, .015), armSeg(g, .9, 1.0, .014)), { m: 'metal', bones: ARMS, slot: 'trim' });
    B.sdf(0x3a2350, I(.004, inflate(U(.03, g.LEG, g.T), .006), Y(.1, g.hy + .02)), { bones: LEGS }); B.sdf(0xffd27a, U(.004, belt(g, g.hy + .03, .009, .016), belt(g, g.hy + .06, .005, .014)), { m: 'metal', slot: 'trim' });
    B.sdf(0xefe6ff, boot(g, g.kn[1] - .03, .009, .012), { bones: LEGS }); B.sdf(0xffd27a, I(.003, inflate(g.LEG, .018), Y(g.kn[1] - .055, g.kn[1] - .025)), { m: 'metal', bones: LEGS, slot: 'trim' });
    // fur collar
    B.sdf(0xfff8ff, U(.02, ...Array.from({ length: 9 }, (_, i) => { const a = -PI / 2 + i / 8 * PI * 1.12 - .19; return ell([Math.cos(a) * .115, g.ny - .015 + Math.sin(a) * -.01, -.01 + Math.sin(a) * .1], [.046, .044, .046]); })), { bones: ['chest'], cell: .012 });
    // moth wings: four panels
    const wing = (id, s, y, out, dn, c, w) => B.cape(c, id, 'chest', [0, 1, 2, 3].map(k => [s * (.03 + k * w), g.ny - y - k * k * .008, -.085 - k * .012]), (k) => [s * out * (0.25 + k * .9), dn * (1 - k * .35), -.06], 6, { stiff: .16, grav: .3, wind: .7, drag: .86, th: .005, hem: k => Math.sin(k * PI * 3) * .035, slot: 'wing' });
    for (const s of [1, -1]) { wing(s > 0 ? 'wL' : 'wR', s, .05, .42, -.72, 0xb184ff, .032); wing(s > 0 ? 'vL' : 'vR', s, .09, .12, -1.0, 0x6d3fb0, .022); }
    B.cap(0xf4efff, hairline(.07)); const hc = 0xf4efff;
    B.hair(hc, [[6, 46, 24, -22, .15, .034, .7], [30, 40, 56, -40, .17, .034, .6], [56, 26, 76, -62, .2, .03, .4], [78, 8, 86, -78, .24, .026, .25], [40, 66, 130, -8, .15, .05, .6], [90, 40, 150, -34, .17, .05, .4], [140, 40, 170, -40, .18, .05, .4], [160, 0, 175, -70, .16, .05, .2], [120, 4, 140, -66, .16, .042, .2]]);
    B.ribbon(hc, 'pt', 'head', Array.from({ length: 9 }, (_, i) => add(g.H(0, .06, -.12), [0, .02 - i * .095, -.02 - Math.sin(i / 8 * 3) * .06])), .058, { taper: t => Math.sin(Math.min(1, t * 3 + .3) * PI / 2) * (1 - t * t * .85), th: .03, stiff: .05, grav: .7, m: 'hair', slot: 'hair' });
    B.sdf(0xffd27a, torus(g.H(0, .06, -.115), .024, .01, [PI / 2, 0, 0]), { m: 'metal', bones: ['head'], slot: 'trim' });
    for (const s of [1, -1]) { B.loft(0xffd27a, lock([g.H(s * .025, .11, .03), g.H(s * .05, .25, .06), g.H(s * .15, .27, .02), g.H(s * .18, .2, -.05)], .0075, .7, [0, 0, 1], { n: 14, shape: t => .7 + Math.pow(t, 2) * 1.5 * (1 - Math.pow(t, 9)) }), { m: 'glow', slot: 'glow' }); }
    return B;
  },
  cinder() {
    const B = new Build({ b: 1.14, limb: 1.06, hs: 1.05, sh: .175, leg: .9, torso: .49, fem: 1, waist: .92, hand: 1.25 }), g = B.g; skinHead(B, 0x7a4630);
    B.sdf(0x7a4630, I(.003, g.T, Y(g.hy + .1, g.ny)), { m: 'skin', slot: 'skin' });
    B.sdf(0xe8e4dc, I(.004, inflate(g.T, .007), Y(g.cy - .045, g.ny - .065)), { bones: TOR });
    const jk = inflate(U(.045, g.T, g.ALLARM), (x, y, z) => .028 + fold(.012, 32)(x, y, z));
    B.sdf(0x2b2f3a, S(.008, I(.01, jk, Y(g.cy - .07, g.ny + .04), along(g.el, g.wr, -9, .34)), (x, y, z) => Math.max(Math.abs(x) - (.075 + (y - g.cy) * .05), -z)), { slot: 'main', cell: .012 });
    B.sdf(0xffd21f, U(0, I(.003, inflate(jk, .005), along(g.sh, g.el, .5, .68), half([-1, 0, 0], -.1)), S(.004, I(.003, inflate(jk, .005), Y(g.cy - .02, g.cy + .018), along(g.sh, g.el, -9, .05)), (x, y, z) => Math.max(Math.abs(x) - (.08 + (y - g.cy) * .05), -z))), { slot: 'trim', bones: TOR.concat(ARMS) });
    B.sdf(0x2b2f3a, S(.01, torus([0, g.ny - .006, -.02], .095, .034, [.3, 0, 0], [1, .95]), box([0, g.ny, .12], [.05, .1, .08], .02)), { bones: ['chest'], slot: 'main' });
    // furnace gauntlets
    B.sdf(0xc4392b, U(.01, cone(g.F(.4), g.F(.98), .058, .074), torus(g.F(.4), .06, .014, [0, 0, PI / 4]), torus(g.F(.96), .072, .013, [0, 0, PI / 4])), { m: 'metal', bones: ['faL', 'faR'], slot: 'metal' });
    B.sdf(0xff8a1e, U(0, ...[-.028, .028].map(z => cone(g.F(.52, .062, z), g.F(.86, .076, z), .0095))), { m: 'glow', slot: 'glow', bones: ['faL', 'faR'] }); B.sdf(0x8b8f99, U(0, ...[-.03, .03].map(z => cone(g.F(.62, .05, z), g.F(.24, .1, z), .017, .021))), { m: 'metal', bones: ['faL', 'faR'] });
    B.hands(0xc4392b, { m: 'metal', slot: 'metal' });
    B.sdf(0x4a4438, pants(g, .026, .24, { f: .014, flare: .018 })); B.sdf(0xffd21f, I(.003, inflate(g.LEG, .046), Y(.33, .365)), { bones: LEGS, slot: 'trim' });
    for (const s of [1, -1]) B.ribbon(0xc4392b, 'su' + (s > 0 ? 'L' : 'R'), 'hips', Array.from({ length: 5 }, (_, i) => [s * (.1 + i * .012), g.hy + .07 - i * .075, -.085 - i * .008]), .018, { stiff: .05 });
    B.sdf(0x2b2f3a, belt(g, g.hy + .075, .024, .03)); B.sdf(0x8b8f99, box([0, g.hy + .075, .115], [.034, .028, .014], .006), { m: 'metal', bones: ['hips'] }); B.sdf(0x23252d, boot(g, .28, .018, .026), { bones: LEGS });
    const hc = 0xff7a1c; B.cap(0x3a1d16, hairline(.07), { r: .006 });
    B.hair(hc, [[0, 56, 0, 58, .15, .04, .4], [16, 62, 24, 62, .19, .042, .3], [38, 58, 60, 52, .17, .04, .3], [0, 82, 0, 84, .24, .05, .1], [30, 80, 90, 72, .22, .046, .1], [180, 70, 180, 56, .24, .05, .2], [150, 58, 140, 40, .19, .044, .2], [180, 44, 180, 22, .19, .046, .2]], { slot: 'glowhair' });
    B.sdf(0x23252d, U(.004, torus(g.H(0, .058, -.008), .102, .011, [.12, 0, 0], [.95, 1.08]), box(g.H(.036, .066, .1), [.03, .022, .014], .009, [-.2, .28, 0])), { bones: ['head'] }); B.sdf(0xffd21f, box(g.H(.037, .067, .112), [.022, .014, .006], .005, [-.2, .28, 0]), { m: 'glow', bones: ['head'], slot: 'glow' });
    return B;
  },
  toll() {
    const B = new Build({ b: 1.36, limb: 1.05, hs: 1, sh: .235, leg: .86, torso: .56, ua: .32, fa: .33, hand: 1.4, hip: .105 }), g = B.g, br = 0xc08a3e, dk = 0x3c2f2a;
    // bell head
    const H = g.H, bellR = y => .092 + .05 * Math.pow(Math.max(0, 1 - y / .2), 2.2) + .0 * y; const hb = g.HC[1] - .085;
    const bell = (x, y, z) => { const r = Math.hypot(x, z), h = y - hb; const R = h > .15 ? Math.sqrt(Math.max(0, .1 * .1 - (h - .15) ** 2)) * .97 : .097 + .055 * Math.pow(Math.max(0, 1 - h / .15), 2.4); return Math.max((r - R) * .8, -h, h - .25); };
    B.sdf(br, S(.004, bell, (x, y, z) => { const r = Math.hypot(x, z), h = y - hb; return Math.max(r - .118, h - .03); }, U(0, box([.045, hb + .115, .11], [.026, .008, .06], .006, [0, 0, .28]))), { m: 'metal', bones: ['head'], slot: 'main', cell: .008, raw: 1 });
    B.sdf(0x8a5c26, U(0, torus([0, hb + .012, 0], .15, .011), torus([0, hb + .165, 0], .1, .008), torus([0, hb + .275, 0], .026, .011, [PI / 2, 0, 0])), { m: 'metal', bones: ['head'], slot: 'trim', cell: .007 });
    B.sdf(0x7dffd8, U(.004, box([.045, hb + .115, .088], [.03, .012, .012], .006, [0, 0, .28]), ell([0, hb - .02, 0], [.035, .045, .035])), { m: 'glow', bones: ['head'], slot: 'glow', cell: .007 });
    B.sdf(dk, U(.02, cone([0, g.ny - .06, -.01], [0, hb + .03, 0], .045, .04), I(.004, g.T, Y(g.hy - .1, g.ny))), { bones: TOR.concat(['head']) });
    // chest: a second, larger bell
    B.sdf(br, U(.02, I(.01, inflate(U(.05, ell([0, g.cy + .05, 0], [.2, .17, .145]), ell([.11, g.cy + .08, .05], [.1, .09, .1])), .006), Y(g.cy - .075, 9)), torus([0, g.cy - .075, 0], .155, .017, null, [1.05, .8])), { m: 'metal', bones: ['chest'], slot: 'main' });
    B.sdf(0x7dffd8, U(0, ...[0, 1, 2].map(i => torus([0, g.cy + .06, .142 - i * .004], .022 + i * .021, .0045, [PI / 2, 0, 0]))), { m: 'glow', bones: ['chest'], slot: 'glow', cell: .006 });
    B.sdf(0x8a5c26, U(.01, ell(add(g.sh, [.03, .03, 0]), [.1, .078, .095], ROT), torus(add(g.sh, [.055, 0, 0]), .078, .013, [0, 0, PI / 4])), { m: 'metal', bones: ['uaL', 'uaR'], slot: 'trim' });
    B.sdf(dk, g.ALLARM, { bones: ARMS }); B.sdf(br, U(.01, cone(g.F(.08), g.F(.95), .045, .078), torus(g.F(.95), .078, .012, [0, 0, PI / 4])), { m: 'metal', bones: ['faL', 'faR'], slot: 'main' }); B.sdf(0x7dffd8, torus(g.F(.6), .066, .006, [0, 0, PI / 4]), { m: 'glow', bones: ['faL', 'faR'], slot: 'glow' }); B.hands(0x8a5c26, { m: 'metal', slot: 'trim' });
    B.sdf(dk, I(.003, U(.03, g.LEG, g.FT), Y(-1, g.hy)), { bones: LEGS });
    B.sdf(br, U(.01, cone(add(g.kn, [0, -.04, -.004]), add(g.an, [0, .02, 0]), .062, .086), torus(add(g.an, [0, .015, 0]), .084, .012), ell(add(g.kn, [0, .02, .02]), [.06, .07, .058])), { m: 'metal', bones: LEGS, slot: 'main' }); B.sdf(0x8a5c26, boot(g, .1, .016, .022), { m: 'metal', bones: ['ftL', 'ftR'], slot: 'trim' });
    B.sdf(0x8a5c26, belt(g, g.hy + .05, .028, .03), { m: 'metal', slot: 'trim' });
    for (const [i, a] of [-1.9, -1.2, 1.2, 1.9, 2.8, -2.8, .45, -.45].entries()) { const x = Math.sin(a) * .15, z = Math.cos(a) * .12; B.ribbon(0x7c2e3a, 'tb' + i, 'hips', Array.from({ length: 6 }, (_, k) => [x * (1 + k * .06), g.hy + .04 - k * .11, z * (1 + k * .06)]), .055, { side: nrm([z, 0, -x]), stiff: .06, slot: 'cloth' }); }
    return B;
  },
  abyssa() {
    const B = new Build({ b: .92, limb: .88, hs: 1.05, sh: .155, leg: .95, torso: .49, fem: 1, waist: .84 }), g = B.g, sk = 0x3aa6b8, dk = 0x12304f;
    skinHead(B, sk); B.hands(sk);
    B.sdf(sk, U(.03, g.T, g.ALLARM), { m: 'skin', slot: 'skin' }); B.sdf(0xd6f7ee, I(.003, inflate(g.T, .003), (x, y, z) => Math.max(Math.abs(x) - .06 - Math.sin((y - g.hy) * 7) * .02, -z), Y(g.hy, g.ny)), { m: 'skin', slot: 'skin2' });
    B.sdf(dk, S(.008, I(.006, inflate(g.T, .008), Y(g.hy - .2, g.ny - .05)), ell([0, g.hy + .19, .1], [.055, .1, .09]), ell([0, g.ny - .03, .11], [.045, .08, .07])), { slot: 'main', bones: TOR }); B.sdf(dk, I(.004, inflate(U(.03, g.LEG, g.FT), .007), Y(-1, g.hy - .04)), { slot: 'main', bones: LEGS });
    B.sdf(0x7dfcff, U(.003, ...[0, 1, 2, 3].map(i => ell(add(mix(g.hp, g.kn, .2 + i * .2), [.078 - i * .008, 0, .012]), [.012, .022, .02])), ...[0, 1, 2].map(i => ell(add(mix(g.kn, g.an, .2 + i * .22), [.047 - i * .004, 0, -.004]), [.011, .017, .016])), ...[.3, .55, .8].map(t => ell(g.A(t, .036, .012), [.014, .008, .012], ROT)), ...[.2, .45, .7].map(t => ell(g.F(t, .04 - t * .012, .008), [.013, .008, .011], ROT))), { m: 'glow', slot: 'glow', cell: .007 });
    B.sdf(dk, armSeg(g, .5, 1.05, .007), { slot: 'main', bones: ARMS });
    for (const s of [1, -1]) { const m = p => [p[0] * s, p[1], p[2]];
      B.loft(0xff5c8a, lock([m(g.F(.15, .02)), m(g.F(.1, .1)), m(g.F(-.5, .17))], .05, .16, [0, 0, 1]), { bone: s > 0 ? 'faL' : 'faR', slot: 'fin', m: 'matte' }); B.loft(0xff5c8a, lock([m(g.F(.55, .02)), m(g.F(.5, .09)), m(g.F(.1, .15))], .04, .16, [0, 0, 1]), { bone: s > 0 ? 'faL' : 'faR', slot: 'fin', m: 'matte' });
      B.loft(0xff5c8a, lock([m(add(mix(g.kn, g.an, .2), [0, 0, -.04])), m(add(g.kn, [.02, -.12, -.16])), m(add(g.kn, [.03, .02, -.24]))], .05, .16, [1, 0, 0]), { bone: s > 0 ? 'knL' : 'knR', slot: 'fin', m: 'matte' });
      B.loft(0xff5c8a, lock([g.H(s * .085, 0, -.01), g.H(s * .15, .03, -.04), g.H(s * .21, .07, -.12)], .05, .14, [0, 0, 1]), { slot: 'fin', m: 'matte' }); B.loft(0xff5c8a, lock([g.H(s * .085, -.02, -.02), g.H(s * .14, -.03, -.05), g.H(s * .17, -.05, -.13)], .04, .14, [0, 0, 1]), { slot: 'fin', m: 'matte' }); }
    // head crest + tentacle hair
    for (const [z, h, b] of [[.06, .13, 0], [.02, .19, -.05], [-.04, .22, -.13], [-.09, .18, -.2]]) B.loft(0xff5c8a, lock([g.H(0, .1, z), g.H(0, .12 + h * .5, z + .01), g.H(0, .08 + h, z + b)], .05, .22, [1, 0, 0]), { slot: 'fin', m: 'matte' });
    let ti = 0; for (const [x, y, z] of [[.05, .07, -.09], [-.05, .07, -.09], [.085, .03, -.05], [-.085, .03, -.05], [.03, 0, -.11], [-.03, 0, -.11]]) { const r = g.H(x, y, z); B.ribbon(0x1c4f78, 'tn' + ti++, 'head', Array.from({ length: 7 }, (_, i) => add(r, [x * i * .28, -i * .075, -.02 - i * .022])), .03, { taper: t => 1.05 - t * .8, th: .022, stiff: .07, grav: .4, wind: .8, m: 'hair', slot: 'hair' }); }
    B.cap(0x1c4f78, hairline(.075)); B.ribbon(0x1c4f78, 'lr', 'head', Array.from({ length: 6 }, (_, i) => { const t = i / 5; return g.H(0, .11 + Math.sin(t * 2.4) * .17, .07 + t * .2); }), .008, { th: .007, stiff: .3, grav: .15, m: 'hair', slot: 'hair' }); 
    { const e = g.H(0, .11 + Math.sin(2.4) * .17, .27), r = lock([add(e, [0, .032, 0]), e, add(e, [0, -.036, 0])], .032, 1, [0, 0, 1], { shape: t => Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)) }); r.w = r.P.map(() => [['lr.4', 1]]); B.loft(0xeaffb0, r, { m: 'glow', w: true, slot: 'glow' }); }
    return B;
  },
  pip() {
    const B = new Build({ b: .84, limb: .86, hs: 1.24, sh: .125, leg: .5, torso: .34, ua: .17, fa: .16, hip: .07, hand: 1.05 }), g = B.g; skinHead(B, 0xf7cfa8); B.hands(0xffffff, { m: 'matte' });
    // rain-slicker poncho
    const pon = U(.05, cone([0, g.ny - .01, -.01], [0, g.hy + .03, 0], .085, .175), inflate(g.ARM, .024), I(.02, inflate(g.FOR, .026), along(g.el, g.wr, -1, .62)));
    B.sdf(0xffc81e, S(.006, I(.01, inflate(pon, fold(.007, 30)), Y(g.hy - .015, g.ny + .01)), cone([0, g.hy - .1, 0], [0, g.hy + .06, 0], .15, .1)), { slot: 'main', bones: ['chest', 'spine', 'hips', 'uaL', 'uaR', 'faL', 'faR'] });
    B.sdf(0xffffff, U(0, ...[0, 1, 2].map(i => ell([0, g.hy + .085 + i * .075, .162 - i * .024], [.016, .016, .01]))), { bones: ['spine', 'chest'], m: 'glow', slot: 'trim', cell: .007 });
    B.sdf(0x2c4a8c, pants(g, .024, .15, { f: .008 })); B.sdf(0xf7cfa8, I(0, g.LEG, Y(.08, .2)), { m: 'skin', slot: 'skin', bones: LEGS }); B.sdf(0xff4f6d, boot(g, .165, .026, .02), { bones: LEGS, slot: 'boot' });
    // hood with long ears
    const h = g.hs, hood = S(.012, U(.05, ell(g.H(0, .035, -.03), [.122 * h, .125 * h, .128 * h]), cone(g.H(0, -.06, -.06), g.H(0, -.1, -.03), .085 * h, .09 * h)), ell(g.H(0, -.012, .12), [.083 * h, .088 * h, .15 * h]), inflate(g.skull, .004));
    B.sdf(0xffc81e, hood, { bones: ['head', 'neck'], slot: 'main', cell: .009 }); B.sdf(0xffffff, I(.004, inflate(hood, .006), torusBand(g, h)), { bones: ['head'], cell: .008, slot: 'trim' });
    let i = 0; for (const s of [1, -1]) { B.ribbon(0xffc81e, 'er' + i, 'head', Array.from({ length: 6 }, (_, k) => g.H(s * (.055 + k * .012), .13 + k * .062, -.05 - k * k * .004)), .036, { taper: t => .65 + Math.sin(t * PI) * .6 - t * .35, th: .02, stiff: .2, grav: .5, wind: .9, slot: 'main' }); B.ribbon(0xff8fa3, 'es' + i++, 'head', Array.from({ length: 6 }, (_, k) => g.H(s * (.055 + k * .012), .135 + k * .058, -.03 - k * k * .004)), .018, { taper: t => .6 + Math.sin(t * PI) * .6 - t * .4, th: .014, stiff: .2, grav: .5, wind: .9, slot: 'boot' }); }
    B.hair(0x5b3b8c, [[0, 34, -12, -22, .1, .032, .5], [20, 32, 30, -30, .1, .03, .5], [42, 24, 60, -44, .1, .026, .4]]);
    // thunder drum backpack
    B.sdf(0xff4f6d, U(.004, cyl([0, g.cy + .03, -.2], .115, .05, .015, [PI / 2, 0, 0])), { bones: ['chest'], slot: 'boot' }); B.sdf(0xfff3d6, cyl([0, g.cy + .03, -.254], .1, .006, .004, [PI / 2, 0, 0]), { bones: ['chest'] }); B.sdf(0x6ad7ff, U(0, torus([0, g.cy + .03, -.258], .07, .008, [PI / 2, 0, 0]), ell([0, g.cy + .03, -.26], [.03, .03, .008])), { bones: ['chest'], m: 'glow', slot: 'glow', cell: .007 });
    return B;
  },
  regent() {
    const B = new Build({ b: 1.02, limb: .92, hs: 1.02, sh: .19, leg: 1.04, torso: .55, ua: .32, fa: .31, waist: .82 }), g = B.g, dk = 0x15121f, gd = 0xe9b949;
    // porcelain mask, no face
    B.sdf(0x0b0912, U(.012, g.NECK, inflate(g.skull, -.004)), { bones: ['head', 'neck', 'chest'], cell: .0085 });
    B.sdf(0xf5efe2, I(.004, inflate(g.skull, .009), (x, y, z) => -(z - g.HC[2] - .018 - (y - g.HC[1]) * .12)), { bones: ['head'], cell: .0065, slot: 'mask' });
    B.sdf(gd, U(0, cone(g.H(0, .14, .075), g.H(0, -.09, .092), .0035), box(g.H(.04, .012, .098), [.026, .0035, .014], .003, [0, .3, .22])), { bones: ['head'], m: 'glow', slot: 'glow', cell: .006 });
    B.sdf(dk, S(.006, ell(g.H(0, .03, -.03), [.115, .13, .125]), ell(g.H(0, .01, .13), [.085, .11, .15])), { bones: ['head'], slot: 'main', cell: .0085 });
    for (const [x, h, w] of [[0, .3, .03], [.05, .24, .026], [.09, .16, .022]]) for (const s of x ? [1, -1] : [1]) B.loft(gd, lock([g.H(s * x, .1 - x * .4, .02), g.H(s * x * 1.5, .12 + h * .5, .01), g.H(s * x * 2.1, .1 + h, -.05)], w, .5, [0, 0, 1]), { m: 'metal', slot: 'trim' });
    B.sdf(dk, I(.004, inflate(U(.03, g.T, g.ALLARM), .009), Y(g.hy - .06, 9)), { slot: 'main' }); B.sdf(gd, U(.004, belt(g, g.hy + .07, .02, .022), belt(g, g.hy + .12, .006, .018), belt(g, g.cy + .045, .005, .017)), { m: 'metal', slot: 'trim' });
    B.sdf(gd, U(.012, ell(add(g.sh, [.01, .05, 0]), [.1, .032, .085], ROT), ell(add(g.sh, [.05, .02, 0]), [.09, .028, .075], ROT)), { m: 'metal', bones: ['uaL', 'uaR'], slot: 'trim' });
    for (const s of [1, -1]) B.loft(gd, lock([[s * (g.sh[0] - .02), g.sh[1] + .04, 0], [s * (g.sh[0] + .12), g.sh[1] + .08, 0], [s * (g.sh[0] + .2), g.sh[1] + .26, -.05]], .045, .4, [0, 0, 1]), { m: 'metal', bone: s > 0 ? 'uaL' : 'uaR', slot: 'trim' });
    B.sdf(0x6c1fa8, ell([0, g.cy + .055, .102], [.03, .04, .02]), { m: 'glow', bones: ['chest'], slot: 'glow', cell: .007 }); B.sdf(gd, torus([0, g.cy + .055, .1], .042, .006, [PI / 2 - .2, 0, 0], [.85, 1.1]), { m: 'metal', bones: ['chest'], slot: 'trim', cell: .007 });
    B.sdf(gd, armSeg(g, .55, 1.02, .017), { m: 'metal', bones: ARMS, slot: 'trim' }); B.hands(0xf5efe2, { m: 'matte', slot: 'mask' });
    B.sdf(dk, I(.004, inflate(U(.03, g.LEG, g.FT), .008), Y(-1, g.hy)), { bones: LEGS, slot: 'main' }); B.sdf(gd, I(.004, inflate(U(.02, g.LEG, g.FT), .016), Y(-1, g.kn[1] - .08)), { m: 'metal', bones: LEGS, slot: 'trim' });
    const ring = (id, n, y, r, L, c, o = {}) => { for (let i = 0; i < n; i++) { const a = (i + .5) / n * PI * 2 + PI, x = Math.sin(a) * r, z = Math.cos(a) * r * .8; if (Math.cos(a) > (o.front ?? .6)) continue; B.ribbon(c, id + i, 'hips', Array.from({ length: 6 }, (_, k) => [x * (1 + k * .13), y - k * L / 5, z * (1 + k * .13)]), o.w || .075, { side: nrm([z, 0, -x]), stiff: .05, taper: t => 1 + t * .5 - Math.pow(t, 6) * 1.2, slot: o.slot || 'main' }); } };
    ring('rb', 9, g.hy + .06, .135, .88, dk); ring('rc', 7, g.hy + .07, .155, .6, 0x4b1a6e, { slot: 'cloth', w: .05, front: .3 });
    B.cape(0x4b1a6e, 'cp', 'chest', [-.17, -.09, 0, .09, .17].map(x => [x, g.ny - .035 + (.03 - x * x), -.1 - (.03 - x * x)]), k => [(k - .5) * .5, -1.15, -.1], 7, { stiff: .03, grav: .5, wind: 1.1, slot: 'cloth', hem: k => Math.sin(k * PI * 5) * .06 });
    // clock halo behind the back
    const hc = [0, g.ny + .06, -.24]; B.sdf(gd, U(0, torus(hc, .34, .009, [PI / 2, 0, 0]), torus(hc, .27, .005, [PI / 2, 0, 0]), ...Array.from({ length: 7 }, (_, i) => { const a = i / 6 * PI - PI / 2; const d = [Math.cos(a), Math.sin(a), 0]; return cone(add(hc, mul(d, .29)), add(hc, mul(d, i % 3 ? .355 : .4)), .007, .004); })), { m: 'metal', bones: ['chest'], slot: 'trim', cell: .008 });
    B.sdf(0xb06bff, U(0, cone(hc, add(hc, [0, .24, 0]), .008, .003), cone(hc, add(hc, [.15, .06, 0]), .01, .004)), { m: 'glow', nosym: 1, bones: ['chest'], slot: 'glow', cell: .008 });
    return B;
  },
  monolith() {   // stone titan boss
    const B = new Build({ b: 1.9, limb: 1.6, hs: 1.0, sh: .33, leg: .74, torso: .72, hip: .15, ua: .38, fa: .42, hand: 2.3 }), g = B.g, st = 0x6f7b74, dk = 0x47524f, gl = 0xffb02e;
    const chip = f => inflate(f, (x, y, z) => .008 * Math.sin(x * 40 + z * 11) * Math.sin(y * 37) + .006 * Math.sin(z * 53 - y * 23));
    B.sdf(0x2f2a2c, U(.03, g.T, g.ARM, g.FOR, I(0, g.LEG, Y(.06, 3))), { cell: .018 });
    B.sdf(gl, U(.004, ell([0, g.cy + .08, .13], [.03, .16, .06]), ell([0, g.hy + .12, .1], [.02, .08, .05]), torus(g.F(0), .1, .018, [0, 0, PI / 4]), torus(g.A(.32), .125, .018, [0, 0, PI / 4]), torus(add(g.kn, [0, .16, 0]), .1, .016), torus(add(g.kn, [0, -.02, 0]), .085, .016)), { m: 'glow', slot: 'glow', cell: .013 });
    B.sdf(st, chip(U(.004, box([.155, g.cy + .13, .04], [.14, .11, .2], .03, [0, .1, .15]), box([.13, g.cy - .05, .045], [.115, .075, .17], .02, [0, .1, -.1]), box([.11, g.hy + .15, .03], [.1, .065, .15], .02), box([0, g.hy + .01, 0], [.24, .08, .17], .03), box([.12, g.cy + .1, -.12], [.12, .16, .07], .03))), { slot: 'main', bones: ['hips', 'spine', 'chest'], cell: .014 });
    B.sdf(dk, chip(U(.004, box(add(g.sh, [.06, .06, 0]), [.16, .1, .15], .04, ROT), box(g.A(.65), [.09, .085, .09], .02, ROT))), { bones: ['uaL', 'uaR'], slot: 'dark', cell: .014 }); B.sdf(st, chip(U(.004, box(g.F(.3), [.085, .1, .1], .025, ROT), box(g.F(.75), [.085, .13, .13], .03, ROT))), { bones: ['faL', 'faR'], slot: 'main', cell: .014 });
    B.sdf(dk, chip(g.fist), { grp: 'fist', bones: ['haL', 'haR'], slot: 'dark' }); B.sdf(dk, chip(g.open), { grp: 'open', bones: ['haL', 'haR'], slot: 'dark' });
    B.sdf(dk, chip(U(.004, box(mix(g.hp, g.kn, .5), [.135, .15, .15], .03))), { bones: ['thL', 'thR'], slot: 'dark', cell: .014 }); B.sdf(st, chip(U(.004, box(mix(g.kn, g.an, .45), [.13, .13, .14], .03), box(add(g.kn, [0, .03, .12]), [.08, .07, .05], .02))), { bones: ['knL', 'knR'], slot: 'main', cell: .014 }); B.sdf(dk, chip(box(add(g.an, [.01, -.03, .05]), [.11, .055, .17], .025)), { bones: ['ftL', 'ftR'], slot: 'dark', cell: .014 });
    B.sdf(st, chip(U(.004, box(g.H(0, .06, 0), [.12, .075, .12], .025), box(g.H(0, -.055, .03), [.095, .04, .1], .02))), { bones: ['head'], slot: 'main', cell: .011 }); B.sdf(gl, U(0, box(g.H(.045, .0, .1), [.032, .014, .02], .008, [0, 0, .3]), box(g.H(0, .0, 0), [.09, .03, .09], .01)), { bones: ['head'], m: 'glow', slot: 'glow', cell: .009 });
    for (const [x, z, h] of [[.18, -.12, .3], [.06, -.16, .42], [.28, -.06, .22]]) for (const s of [1, -1]) B.loft(0x7fc06a, lock([[s * x, g.ny - .12, z], [s * x * 1.1, g.ny + h * .4, z - .06], [s * x * 1.3, g.ny + h - .1, z - .1]], .075, .7, [0, 0, 1], { n: 5 }), { bone: 'chest', slot: 'moss', m: 'matte' });
    return B;
  },
};
function torusBand(g, h) { const c = g.H(0, -.012, 0); return (x, y, z) => { const d = Math.hypot((x - c[0]) / .083, (y - c[1]) / .088) * .085 * 1; return Math.max(d - .099 * h, -z + c[2] + .02); }; }
