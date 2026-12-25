// Sculpt -> skinned, quantised meshes. Usage: node build/meshgen.mjs [id...]
import fs from 'fs'; import zlib from 'zlib'; import { Worker, isMainThread, workerData } from 'worker_threads';
import { mesh, sub, dot, add, mul, len, U, sym } from './sdf.mjs'; import { MeshoptSimplifier as MS } from 'meshoptimizer/simplifier'; await MS.ready; import { FIGHTERS, BONES, PAR } from './fighters.mjs';
const here = new URL('.', import.meta.url).pathname, out = here + 'gen/'; fs.mkdirSync(out, { recursive: true });
if (isMainThread) { const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(FIGHTERS); let live = 0; const next = () => { while (live < 4 && ids.length) { live++; new Worker(new URL(import.meta.url), { workerData: ids.shift() }).on('exit', () => { live--; next(); }).on('error', e => { console.error(e); process.exitCode = 1; }); } }; next(); }
else build(workerData);
function build(id) {
  const B = FIGHTERS[id](), J = B.g.J, R = v => [-v[0], v[1], v[2]];
  const pos = { hips: J.hips, spine: J.spine, chest: J.chest, neck: J.neck, head: J.head }; for (const k of ['ua', 'fa', 'ha', 'th', 'kn', 'ft']) { pos[k + 'L'] = J[k]; pos[k + 'R'] = R(J[k]); }
  const names = [...BONES], par = [...PAR], P0 = BONES.map(b => pos[b]);
  const chains = B.chains.map(c => { const idx = []; for (let i = 0; i < c.pts.length - 1; i++) { idx.push(names.length); names.push(c.id + '.' + i); par.push(i ? names.length - 2 : BONES.indexOf(c.parent)); P0.push(c.pts[i]); } return { b: idx, tip: c.pts.at(-1).map(v => +v.toFixed(4)), stiff: c.stiff, grav: c.grav, drag: c.drag, wind: c.wind }; });
  const nm = Object.fromEntries(names.map((n, i) => [n, i])), hs = B.g.hs;
  const segs = { hips: [[add(pos.hips, [.06, -.03, 0]), add(pos.hips, [0, .06, 0])], [add(pos.hips, [-.06, -.03, 0]), add(pos.hips, [0, .06, 0])]], spine: [[add(pos.spine, [0, .01, 0]), add(pos.chest, [0, -.03, 0])]], chest: [[pos.chest, pos.neck], [add(pos.chest, [0, .1, 0]), add(pos.uaL, [-.05, 0, 0])], [add(pos.chest, [0, .1, 0]), add(pos.uaR, [.05, 0, 0])]], neck: [[pos.neck, pos.head]], head: [[add(pos.head, [0, .03, 0]), add(pos.head, [0, .14 * hs, 0])]] };
  for (const s of ['L', 'R']) { const d = mul(sub(pos['ha' + s], pos['fa' + s]), 1); segs['ua' + s] = [[pos['ua' + s], pos['fa' + s]]]; segs['fa' + s] = [[pos['fa' + s], pos['ha' + s]]]; segs['ha' + s] = [[add(pos['ha' + s], mul(d, .02)), add(pos['ha' + s], mul(d, .4))]]; segs['th' + s] = [[add(pos['th' + s], [0, -.04, 0]), pos['kn' + s]]]; segs['kn' + s] = [[pos['kn' + s], pos['ft' + s]]]; segs['ft' + s] = [[add(pos['ft' + s], [0, -.03, 0]), add(pos['ft' + s], [0, -.05, .12])]]; }
  const ds = (p, [a, b]) => { const ba = sub(b, a), pa = sub(p, a), h = Math.max(0, Math.min(1, dot(pa, ba) / dot(ba, ba))); return len(sub(pa, mul(ba, h))); };
  const body = sym(U(.02, B.g.BODY, B.g.LEG, B.g.FT, B.g.head)), solids = B.parts.filter(q => q.f && q.grp !== 'open' && q.m !== 2).map(q => q.f);
  const occ = p => { let d = 9; for (const f of solids) d = Math.min(d, f(...p)); return d; };
  const parts = [], VP = [], VN = [], VW = [], VC = []; const IDX = []; const parEpure = [];
  for (const q of B.parts) {
    let g = q.geo;
    if (!g) {
      let lo = [9, 9, 9], hi = [-9, -9, -9]; const e = .045; const top = J.head[1] + .6 * hs;
      for (let x = -1.1; x < 1.1; x += e) for (let y = -.05; y < top; y += e) for (let z = -.45; z < .45; z += e) if (q.f(x, y, z) < e * 1.1) { lo = [Math.min(lo[0], x), Math.min(lo[1], y), Math.min(lo[2], z)]; hi = [Math.max(hi[0], x), Math.max(hi[1], y), Math.max(hi[2], z)]; }
      if (lo[0] > hi[0]) { console.log(id, 'EMPTY part', q.slot, q.c.toString(16)); continue; }
      g = mesh(q.f, [lo.map(v => v - e), hi.map(v => v + e)], q.cell);
    }
    if (!q.geo) { // the sculpt grid is uniformly dense: keep detail only where the surface curves
      const [T] = MS.simplify(Uint32Array.from(g.T), Float32Array.from(g.P.flat()), 3, Math.floor(g.T.length * .4 / 3) * 3, .0035, ['LockBorder']); const m = new Map(), P = [], N = []; g = { T: Array.from(T, i => { if (!m.has(i)) { m.set(i, P.length); P.push(g.P[i]); N.push(g.N[i]); } return m.get(i); }), P, N };
    }
    const base = VP.length, i0 = IDX.length;
    g.P.forEach((p, i) => {
      let w; if (q.f) { w = q.bones.map(b => [nm[b], Math.min(...segs[b].map(s => ds(p, s)))]).filter(([b]) => { const n = names[b]; return !(n.endsWith('L') && p[0] < -.02) && !(n.endsWith('R') && p[0] > .02); }); const m = Math.min(...w.map(a => a[1])) + .012; w = w.map(([b, d]) => [b, Math.pow(m / (d + .012), 7)]); }
      else if (g.w) w = g.w[i].map(([n, v]) => [nm[n], v]); else w = [[nm[q.bone], 1]];
      w = w.sort((a, b) => b[1] - a[1]).slice(0, 4); const s = w.reduce((a, b) => a + b[1], 0); w = w.map(a => [a[0], a[1] / s]);
      const n = g.N[i]; let ao = 1; if (q.m !== 2) { let o = 0; for (const t of [.012, .03, .06, .1]) o += Math.max(0, t - occ(add(p, mul(n, t)))) / t * .3; ao = Math.max(0, 1 - o * (q.geo ? .55 : 1)); }
      VP.push(p); VN.push(n); VW.push(w); VC.push(ao);
    });
    for (const t of g.T) IDX.push(t + base); parts.push({ c: q.c, m: q.m, g: q.grp, s: q.slot, v0: base, v1: VP.length, i0, i1: IDX.length });
  }
  // face decal: grid of rays onto the head from the front
  const F = { P: [], N: [], T: [] }; const H = B.g.HC, n = 26, hf = sym(B.g.head);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = H[0] + (i / n - .5) * .2 * hs, y = H[1] + (.5 - j / n) * .2 * hs - .012 * hs; let z = H[2] + .2 * hs; for (let k = 0; k < 60; k++) { const d = hf(x, y, z); if (d < .0004) break; z -= d * .8; if (z < H[2]) { z = H[2]; break; } } F.P.push([x, y, z + .0022]); const e = .003; const g = [hf(x + e, y, z) - hf(x - e, y, z), hf(x, y + e, z) - hf(x, y - e, z), hf(x, y, z + e) - hf(x, y, z - e)]; F.N.push(mul(g, 1 / (len(g) || 1))); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; if ([a, a + 1, a + n + 1, a + n + 2].some(q => F.P[q][2] <= H[2] + .02)) continue; F.T.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const nv = VP.length, big = nv > 65535, bufs = [], push = b => bufs.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength));
  const Q = 14000; push(Int16Array.from(VP.flat().map(v => Math.round(v * Q)))); push(Int8Array.from(VN.flat().map(v => Math.round(v * 127)))); push(Uint8Array.from(VW.flatMap(w => [0, 1, 2, 3].map(i => w[i] ? w[i][0] : 0)))); push(Uint8Array.from(VW.flatMap(w => { const a = [0, 1, 2, 3].map(i => w[i] ? Math.round(w[i][1] * 255) : 0); a[0] += 255 - a.reduce((x, y) => x + y); return a; }))); push(Uint8Array.from(VC.map(v => Math.round(v * 255)))); push(Uint8Array.from({ length: (4 - (nv * 18) % 4) % 4 })); push(Uint32Array.from(IDX));
  push(Float32Array.from(F.P.flat())); push(Float32Array.from(F.N.flat())); push(Uint32Array.from(F.T));
  const head = { id, nv, ni: IDX.length, Q, names, par, pos: P0.map(p => p.map(v => +v.toFixed(4))), chains, parts, face: { nv: F.P.length, ni: F.T.length, n }, h: +(H[1] + .12 * hs).toFixed(3) };
  const hj = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (hj.length + 4) % 4) % 4, 32), L = Buffer.alloc(4); L.writeUInt32LE(hj.length + pad.length);
  const z = zlib.gzipSync(Buffer.concat([L, hj, pad, ...bufs]), { level: 9 }); fs.writeFileSync(out + id + '.bin', z);
  console.log(id.padEnd(9), 'verts', nv, 'tris', IDX.length / 3 | 0, 'bones', names.length, 'kb', z.length / 1024 | 0, 'h', head.h);
}
