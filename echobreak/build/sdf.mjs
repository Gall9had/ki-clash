// Signed-distance modelling kit: every fighter is sculpted here in code, meshed with surface nets, then skinned.
export const PI = Math.PI;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), nrm = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
// primitives return f(x,y,z)
export const cone = (a, b, r1, r2 = r1) => { const ba = sub(b, a), l2 = dot(ba, ba) || 1e-9; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2]; const h = clamp((px * ba[0] + py * ba[1] + pz * ba[2]) / l2, 0, 1); return Math.hypot(px - ba[0] * h, py - ba[1] * h, pz - ba[2] * h) - (r1 + (r2 - r1) * h); }; };
const rotInv = r => { if (!r) return null; const [a, b, c] = r, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  // R = Rx Ry Rz ; inverse = transpose
  const R = [cb * cc, -cb * sc, sb, ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb, sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb];
  return (x, y, z) => [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z]; };
export const ell = (c, r, rot) => { const q = rotInv(rot); if (typeof r === 'number') r = [r, r, r]; return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; if (q) [x, y, z] = q(x, y, z); const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1; }; };
export const box = (c, h, rd = .01, rot) => { const q = rotInv(rot); return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; if (q) [x, y, z] = q(x, y, z); const a = Math.abs(x) - h[0] + rd, b = Math.abs(y) - h[1] + rd, d = Math.abs(z) - h[2] + rd; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - rd; }; };
export const torus = (c, R, r, rot, sq = [1, 1]) => { const q = rotInv(rot); return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; if (q) [x, y, z] = q(x, y, z); const d = Math.hypot(x / sq[0], z / sq[1]) - R; return Math.hypot(d * Math.min(...sq), y) - r; }; };
export const cyl = (c, r, h, rd = .005, rot) => { const q = rotInv(rot); return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; if (q) [x, y, z] = q(x, y, z); const a = Math.hypot(x, z) - r + rd, b = Math.abs(y) - h + rd; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - rd; }; };
export const half = (n, d) => { n = nrm(n); return (x, y, z) => n[0] * x + n[1] * y + n[2] * z - d; };   // keeps the side where n·p < d
export const U = (k, ...fs) => { fs = fs.flat(); return (x, y, z) => { let d = 1e9; for (let i = 0; i < fs.length; i++) d = smin(d, fs[i](x, y, z), k); return d; }; };
export const I = (k, ...fs) => (x, y, z) => { let d = -1e9; for (const f of fs) d = smax(d, f(x, y, z), k); return d; };
export const S = (k, a, ...bs) => (x, y, z) => { let d = a(x, y, z); for (const b of bs) d = smax(d, -b(x, y, z), k); return d; };
export const inflate = (f, r) => (x, y, z) => f(x, y, z) - (typeof r === 'function' ? r(x, y, z) : r);
export const sym = f => (x, y, z) => f(Math.abs(x), y, z);
export const slab = (y0, y1) => (x, y) => Math.max(y0 - y, y - y1);
export const along = (a, b, t0, t1) => { const d = sub(b, a), L = len(d), n = mul(d, 1 / L); return (x, y, z) => { const t = (x - a[0]) * n[0] + (y - a[1]) * n[1] + (z - a[2]) * n[2]; return Math.max(t0 * L - t, t - t1 * L); }; };

// ---- surface nets ----
export function mesh(f, bb, cell) {
  const n = [0, 1, 2].map(i => Math.ceil((bb[1][i] - bb[0][i]) / cell) + 2), [nx, ny, nz] = n, o = bb[0].map(v => v - cell * .5);
  const D = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  // coarse pass skips empty space
  const st = 4, big = cell * st * .9 * Math.sqrt(3); D.fill(1);
  for (let k = 0; k < nz; k += st) for (let j = 0; j < ny; j += st) for (let i = 0; i < nx; i += st) {
    const c = f(o[0] + (i + 1.5) * cell, o[1] + (j + 1.5) * cell, o[2] + (k + 1.5) * cell);
    const far = Math.abs(c) > big * 1.6;
    for (let kk = k; kk < Math.min(nz, k + st); kk++) for (let jj = j; jj < Math.min(ny, j + st); jj++) for (let ii = i; ii < Math.min(nx, i + st); ii++) D[id(ii, jj, kk)] = far ? c : f(o[0] + ii * cell, o[1] + jj * cell, o[2] + kk * cell);
  }
  const vi = new Int32Array(D.length).fill(-1), P = [], T = [];
  const cs = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], es = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = cs.map(c => D[id(i + c[0], j + c[1], k + c[2])]); let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
    let s = [0, 0, 0], c = 0; for (const [a, b] of es) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); s = add(s, mix(cs[a], cs[b], t)); c++; }
    s = mul(s, 1 / c); let p = [o[0] + (i + s[0]) * cell, o[1] + (j + s[1]) * cell, o[2] + (k + s[2]) * cell];
    for (let it = 0; it < 2; it++) { const d = f(...p), g = grad(f, p, cell * .3); p = sub(p, mul(g, clamp(d, -cell * .5, cell * .5))); }
    vi[id(i, j, k)] = P.length; P.push(p);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) T.push(a, c, b, a, d, c); else T.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[id(i, j, k)] < 0;
    if (s !== D[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !s);
    if (s !== D[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !s);
    if (s !== D[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !s);
  }
  return { P, T, N: P.map(p => grad(f, p, cell * .6)) };
}
export function grad(f, p, e) { return nrm([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]); }

// ---- swept blade: hair locks, horns, fins. Diamond cross-section along a curve, so edges stay crisp ----
const bez = (p, t) => { let q = p.map(v => v); while (q.length > 1) q = q.slice(1).map((v, i) => mix(q[i], v, t)); return q[0]; };
export function lock(pts, w, th = .5, up = [0, 0, 1], o = {}) {
  const n = o.n || 9, P = [], N = [], T = [], sh = o.shape || (t => Math.pow(1 - t, .75) * (0.72 + .55 * Math.sin(Math.min(1, t * 2.2) * PI * .5) * (1 - t * .3)));
  const sec = [[1, 0], [.45, .85], [0, 1], [-.45, .85], [-1, 0], [-.45, -.7], [0, -.8], [.45, -.7]], m = sec.length;
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = bez(pts, t), d = nrm(sub(bez(pts, Math.min(1, t + .02)), bez(pts, Math.max(0, t - .02))));
    const sd = nrm(cross(up, d)), u = nrm(cross(d, sd)), r = w * Math.max(sh(t), .004);
    for (const [a, b] of sec) { P.push(add(p, add(mul(sd, a * r), mul(u, b * r * th)))); N.push(nrm(add(mul(sd, a * th), mul(u, b)))); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; T.push(a, b, a + m, b, b + m, a + m); }
  return { P, N, T, along: P.map((_, i) => ((i / m) | 0) / n) };
}
// ---- cloth strip: width(t), follows a chain ----
export function strip(rows, o = {}) {   // rows: [[p...across], ...] a grid of points, double-sided with thickness
  const h = o.th || .008, R = rows.length, C = rows[0].length, P = [], N = [], T = [], al = [];
  const g = (i, j) => rows[clamp(i, 0, R - 1)][clamp(j, 0, C - 1)];
  for (const s of [1, -1]) for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const n = nrm(cross(sub(g(i + 1, j), g(i - 1, j)), sub(g(i, j + 1), g(i, j - 1)))); const e = (j === 0 || j === C - 1 || i === R - 1) ? .15 : 1; P.push(add(rows[i][j], mul(n, s * h * e))); N.push(mul(n, s)); al.push(i / (R - 1)); }
  for (let s = 0; s < 2; s++) for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = s * R * C + i * C + j; if (!s) T.push(a, a + C, a + 1, a + 1, a + C, a + C + 1); else T.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); }
  return { P, N, T, along: al };
}
