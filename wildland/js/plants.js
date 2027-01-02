// Grows every plant and stone as geometry. Leaves are modelled one by one on
// a twig, photographed once onto a card, and the cards hung on branches.
import { rng, makeNoise, lerp, clamp, smooth } from "./noise.js";
import { add, cross, norm, dot } from "./mat.js";

const V = (x, y, z) => [x, y, z];
const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function around(v, axis, a) {
  const c = Math.cos(a), s = Math.sin(a), d = dot(v, axis) * (1 - c), k = cross(axis, v);
  return [v[0] * c + k[0] * s + axis[0] * d, v[1] * c + k[1] * s + axis[1] * d, v[2] * c + k[2] * s + axis[2] * d];
}
const perp = (d) => norm(Math.abs(d[1]) < 0.9 ? cross(d, [0, 1, 0]) : cross(d, [1, 0, 0]));

// ---------------------------------------------------------------------------
// Leaf sprays, drawn to cards. Vertices: position, normal, colour, shade uv.
class Spray {
  constructor(seed) { this.v = []; this.i = []; this.r = rng(seed); this.sum = [0, 0, 0]; this.n = 0; }
  push(p, n, c, u, w) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], u, w); return this.v.length / 11 - 1; }
  /** One leaf: folded along its midrib and curling at the tip. */
  leaf(at, dir, face, len, width, col, profile, curl = 0.25, seg = 7) {
    const side = norm(cross(dir, face)), up = norm(cross(side, dir));
    let prev = null;
    this.sum = add(this.sum, col); this.n++;
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, w = width * profile(t), bend = curl * t * t * len;
      const c = add(add(at, dir, len * t), up, -bend);
      const nm = norm(add(up, dir, curl * 1.6 * t));
      const l = add(add(c, side, -w), up, w * 0.28), r = add(add(c, side, w), up, w * 0.28);
      const ids = [this.push(l, norm(add(nm, side, 0.42)), col, 0, t), this.push(c, nm, col, 0.5, t), this.push(r, norm(add(nm, side, -0.42)), col, 1, t)];
      if (prev) for (const q of [0, 1]) this.i.push(prev[q], prev[q + 1], ids[q], ids[q], prev[q + 1], ids[q + 1]);
      prev = ids;
    }
  }
  needle(at, dir, len, w, col, n) {
    const s = scale(norm(cross(dir, n)), w), e = add(at, dir, len), a = this.push(add(at, s, -1), n, col, 0.5, 0.1), b = this.push(add(at, s), n, col, 0.5, 0.1), c = this.push(add(e, s, 0.35), n, scale(col, 1.25), 0.5, 1), d = this.push(add(e, s, -0.35), n, scale(col, 1.25), 0.5, 1);
    this.i.push(a, b, c, a, c, d); this.sum = add(this.sum, col); this.n++;
  }
  stem(a, b, w0, w1, col) {
    const d = norm(add(b, a, -1)), s = norm(cross(d, [0, 0, 1]));
    const ids = [[a, w0], [b, w1]].map(([p, w]) => [this.push(add(p, s, -w), norm(add(scale(s, -0.8), [0, 0, 1], 0.5)), col, 0.5, 0.5), this.push(add(p, [0, 0, 1], w), [0, 0, 1], col, 0.5, 0.5), this.push(add(p, s, w), norm(add(scale(s, 0.8), [0, 0, 1], 0.5)), col, 0.5, 0.5)]);
    for (const q of [0, 1]) this.i.push(ids[0][q], ids[0][q + 1], ids[1][q], ids[1][q], ids[0][q + 1], ids[1][q + 1]);
  }
  average() { return scale(this.sum, 1 / Math.max(1, this.n)); }
}
const ovate = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8) * (1 - 0.25 * t) + 0.02;
const lobed = (t) => (Math.sin(Math.PI * Math.pow(t, 1.15)) * 0.72 + 0.1) * (1 + 0.34 * Math.sin(t * 27)) * (t > 0.99 ? 0.2 : 1);

function broadSpray(seed, { nodes, per, len, width, col, warm, profile, droop, twigs, seg }) {
  const s = new Spray(seed), r = s.r, bark = V(0.09, 0.068, 0.045);
  const room = (p, l) => Math.min(1, (0.985 - Math.max(Math.abs(p[0]), Math.abs(p[1]))) / l);
  const leafAt = (p, d, sd) => {
    const ld = norm(add(around(d, [0, 0, 1], sd * (0.65 + r() * 0.6)), V(0, -droop * 0.5, (r() - 0.35) * 1.1)));
    const face = norm(V((r() - 0.5) * 1.2, 0.3 + (r() - 0.5) * 1.0, 0.75)), sz = 0.7 + 0.5 * r(), f = room(p, len * sz);
    if (f > 0.35) s.leaf(p, ld, face, len * sz * f, width * sz * f, scale(mix3(col, warm, r() * r()), 0.66 + 0.6 * r()), profile, 0.1 + 0.5 * r(), seg);
  };
  for (let t = 0; t < twigs; t++) {
    const a = (t / (twigs - 1) - 0.5) * 2.5 + (r() - 0.5) * 0.3, L = (1.15 + 0.6 * r()) * (1 - 0.16 * Math.abs(a));
    let p = V(0, -0.94, 0), d = norm(V(Math.sin(a) * 0.95, Math.cos(a), (r() - 0.5) * 0.6));
    for (let k = 0; k < nodes; k++) {
      const q = add(p, d, L / nodes);
      if (room(q, 0.02) <= 0) break;
      s.stem(p, q, 0.011 * (1 - k / nodes) + 0.003, 0.011 * (1 - (k + 1) / nodes) + 0.003, bark);
      p = q;
      d = norm(add(d, V((r() - 0.5) * 0.3, -droop * 0.1, (r() - 0.5) * 0.3)));
      if (k < 1) continue;
      for (const sd of [-1, 1]) {
        let e = norm(add(around(d, [0, 0, 1], sd * (0.6 + r() * 0.5)), V(0, -droop * 0.25, (r() - 0.5) * 0.9))), c = p; const l2 = (0.34 + 0.2 * r()) * (1 - 0.45 * k / nodes);
        for (let m = 0; m < per; m++) {
          const n = add(c, e, l2 / per);
          if (room(n, 0.02) <= 0) break;
          s.stem(c, n, 0.004, 0.003, bark);
          c = n; e = norm(add(e, V((r() - 0.5) * 0.4, -droop * 0.15, (r() - 0.5) * 0.4)));
          leafAt(c, e, m & 1 ? 1 : -1);
          if (m === per - 1) { leafAt(c, e, 0); leafAt(c, e, m & 1 ? -1 : 1); }
        }
      }
      leafAt(p, d, r() < 0.5 ? 1 : -1);
    }
  }
  return s;
}

function spruceBough(seed) {
  const s = new Spray(seed), r = s.r, bark = V(0.11, 0.075, 0.045), g = V(0.026, 0.052, 0.021), tip = V(0.05, 0.088, 0.03);
  const twig = (a, d, L, w) => {
    const n = Math.ceil(L / 0.0125);
    s.stem(a, add(a, d, L), w, w * 0.4, bark);
    for (let k = 0; k < n; k++) {
      const t = k / n, p = add(a, d, L * t);
      for (const sd of [-1, 1, 0]) {
        const nd = sd === 0 ? norm(add(around(d, [0, 0, 1], (r() - 0.5) * 0.8), V(0, 0, 0.5))) : norm(add(around(d, [0, 0, 1], sd * (0.75 + r() * 0.3)), V(0, 0, r() * 0.5)));
        s.needle(p, nd, 0.05 * (1 - 0.35 * t) * (0.75 + 0.5 * r()), 0.0046, scale(mix3(g, tip, smooth(0.45, 1, t) * 0.9 * r() + 0.1 * r()), 0.75 + 0.5 * r()), norm(V(sd * 0.55, 0.15, 0.8)));
      }
    }
  };
  twig(V(0, -0.98, 0), V(0, 1, 0), 1.9, 0.014);
  for (let k = 0; k < 15; k++) {
    const t = (k + 0.5 * r()) / 15, y = -0.86 + 1.62 * t, L = (0.84 * Math.pow(1 - t, 0.75) + 0.08) * Math.min(1, 0.55 + t * 4) * (0.62 + 0.5 * r());
    for (const sd of [-1, 1]) {
      const d = norm(V(sd, 0.72 + 0.35 * t + (r() - 0.5) * 0.2, (r() - 0.5) * 0.25)), a = V(0, y + (sd > 0 ? 0.03 : 0), 0.01);
      twig(a, d, L, 0.007);
      const m = Math.floor(L / 0.15);
      for (let q = 1; q < m; q++) for (const e of [-1, 1]) {
        const p = add(a, d, (L * q) / m), l2 = 0.3 * L * (1 - q / m) + 0.06;
        twig(p, norm(add(around(d, [0, 0, 1], e * 0.7), V(0, 0, (r() - 0.5) * 0.3))), l2, 0.004);
      }
    }
  }
  return s;
}

function pineTuft(seed) {
  const s = new Spray(seed), r = s.r, bark = V(0.17, 0.095, 0.055), g = V(0.05, 0.084, 0.04), y = V(0.085, 0.115, 0.042);
  const base = V(0, -0.72, 0);
  for (let t = 0; t < 11; t++) {
    const a = (t / 10 - 0.5) * 3.1 + (r() - 0.5) * 0.3, L = 0.62 + 0.5 * r() * (1 - Math.abs(a) * 0.2), d = norm(V(Math.sin(a), Math.cos(a) * 0.9 + 0.1, (r() - 0.5) * 0.8)), e = add(base, d, L);
    s.stem(base, e, 0.016, 0.007, bark);
    for (let k = 0; k < 120; k++) {
      const u = 0.42 + 0.58 * Math.sqrt(k / 120), p = add(base, d, L * u), q = norm(add(around(around(d, [0, 0, 1], (r() - 0.5) * 2.1), [1, 0, 0], (r() - 0.5) * 1.6), d, 0.6));
      const len = Math.min(0.3 * (0.75 + 0.45 * r()), 0.97 - Math.max(Math.abs(p[0]), Math.abs(p[1])));
      if (len > 0.05) s.needle(p, q, len, 0.0048, scale(mix3(g, y, r() * r()), 0.7 + 0.55 * r()), norm(V(q[0] * 0.5, q[1] * 0.4 + 0.25, 0.7)));
    }
  }
  return s;
}

function fernFrond(seed) {
  const s = new Spray(seed), r = s.r, g = V(0.075, 0.138, 0.026), y = V(0.125, 0.175, 0.035);
  s.stem(V(0, -1, 0), V(0, 0.95, 0), 0.018, 0.004, V(0.11, 0.12, 0.04));
  for (let k = 0; k < 23; k++) {
    const t = k / 23, yy = -0.72 + 1.66 * t, L = 0.66 * Math.pow(Math.sin(Math.PI * Math.pow(0.14 + t * 0.86, 0.72)), 0.9) + 0.02;
    for (const sd of [-1, 1]) {
      const d = norm(V(sd, 0.34 + 0.3 * t, 0)), a = V(0, yy, 0), c = mix3(g, y, t * 0.6 + r() * 0.3);
      s.stem(a, add(a, d, L), 0.006, 0.002, V(0.1, 0.13, 0.04));
      const m = Math.max(3, Math.round(L / 0.03));
      for (let q = 0; q < m; q++) for (const e of [-1, 1]) {
        const u = (q + 0.4) / m;
        s.leaf(add(a, d, L * u), norm(add(around(d, [0, 0, 1], e * 1.25), d, 0.25)), norm(V(0, 0.15, 1)), 0.052 * (1 - u * 0.7) * (0.75 + 0.5 * L), 0.0165 * (1 - u * 0.4), scale(c, 0.8 + 0.35 * r()), ovate, 0.2, 3);
      }
    }
  }
  return s;
}

export const SPRAYS = { oak: 0, birch: 1, spruce: 2, pine: 3, fern: 4, bush: 5 };
export function makeSprays(seed) {
  return [
    broadSpray(seed + 1, { twigs: 5, nodes: 7, per: 3, seg: 9, len: 0.2, width: 0.062, col: V(0.06, 0.108, 0.02), warm: V(0.12, 0.158, 0.03), profile: lobed, droop: 0.5 }),
    broadSpray(seed + 2, { twigs: 5, nodes: 8, per: 4, seg: 4, len: 0.125, width: 0.045, col: V(0.09, 0.145, 0.028), warm: V(0.19, 0.205, 0.04), profile: ovate, droop: 0.9 }),
    spruceBough(seed + 3), pineTuft(seed + 4), fernFrond(seed + 5),
    broadSpray(seed + 6, { twigs: 6, nodes: 8, per: 3, seg: 4, len: 0.155, width: 0.056, col: V(0.058, 0.105, 0.022), warm: V(0.115, 0.155, 0.035), profile: ovate, droop: 0.2 }),
  ];
}

// ---------------------------------------------------------------------------
// Solid plants. Vertices: position, normal, uv, [layer, shade, flex, phase].
export class Build {
  constructor(seed) { this.v = []; this.wood = []; this.leaf = []; this.r = rng(seed); this.n = 0; }
  push(p, n, u, w, a, b, c, d) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], u, w, a, b, c, d); return this.n++; }
  tube(pts, rad, sides, layer, flex, phase, shade = 1, uvLen = 0.9) {
    let x = perp(norm(add(pts[1], pts[0], -1))), prev = -1, run = 0;
    const around1 = Math.max(1, Math.round((rad[0] * 6.283) / uvLen));
    for (let k = 0; k < pts.length; k++) {
      const d = norm(k === 0 ? add(pts[1], pts[0], -1) : k === pts.length - 1 ? add(pts[k], pts[k - 1], -1) : add(pts[k + 1], pts[k - 1], -1));
      x = norm(add(x, d, -dot(x, d)));
      const y = cross(d, x);
      if (k) run += Math.hypot(...add(pts[k], pts[k - 1], -1));
      const first = this.n, f = Array.isArray(flex) ? lerp(flex[0], flex[1], k / (pts.length - 1)) : flex;
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2, n = add(scale(x, Math.cos(a)), y, Math.sin(a));
        this.push(add(pts[k], n, rad[k]), n, (s / sides) * around1, run / uvLen, layer, shade * (k === 0 && flex !== 0 ? 0.7 : 1), f, phase);
      }
      if (prev >= 0) for (let s = 0; s < sides; s++) this.wood.push(prev + s, first + s, prev + s + 1, prev + s + 1, first + s, first + s + 1);
      prev = first;
    }
  }
  /** A strip of card that can bend along its length. */
  strip(pts, side, widths, normals, layer, shades, flex, phase, v0 = 0, v1 = 1) {
    let prev = -1;
    for (let k = 0; k < pts.length; k++) {
      const t = k / (pts.length - 1), a = this.push(add(pts[k], side, -widths[k]), normals[k], 0, lerp(v0, v1, t), layer, shades[k], flex[k], phase);
      this.push(add(pts[k], side, widths[k]), normals[k], 1, lerp(v0, v1, t), layer, shades[k], flex[k], phase);
      if (prev >= 0) this.leaf.push(prev, prev + 1, a, a, prev + 1, a + 1);
      prev = a;
    }
  }
  card(at, up, side, size, n, layer, shade, flex, phase) {
    this.strip([add(at, up, -size * 0.08), add(at, up, size * 0.92)], side, [size / 2, size / 2], [n, n], layer, [shade * 0.82, shade], [flex * 0.6, flex], phase);
  }
  done() {
    const idx = new Uint32Array(this.wood.length + this.leaf.length);
    idx.set(this.wood); idx.set(this.leaf, this.wood.length);
    return { v: new Float32Array(this.v), idx, wood: this.wood.length, leaf: this.leaf.length };
  }
}

const BARK = { spruce: 7, pine: 8, oak: 9, birch: 10 };

function spruce(seed, lod) {
  const b = new Build(seed), r = b.r, H = 17 + r() * 3, lean = (r() - 0.5) * 0.3;
  const pts = [], rad = [], n = lod ? 4 : 12;
  for (let k = 0; k <= n; k++) { const t = k / n; pts.push(V(lean * t * t, H * t - 0.4, 0)); rad.push(0.27 * Math.pow(1 - t, 0.85) + 0.012 + (k === 0 ? 0.09 : 0)); }
  b.tube(pts, rad, lod ? 5 : 9, BARK.spruce, 0, 0, 0.75);
  const levels = lod ? 20 : 40, R = 2.75 + r() * 0.6, y0 = 1.1 + r() * 0.9;
  let turn = r() * 6;
  for (let k = 0; k < levels; k++) {
    const t = Math.pow(k / levels, 0.92), y = lerp(y0, H - 0.5, t), count = (lod ? 5 : 6) - (t > 0.75 ? 1 : 0) - (t > 0.92 ? 1 : 0);
    const reach = R * Math.pow(1 - t, 0.82) * (t < 0.08 ? 0.65 + t * 4.4 : 1) + 0.22;
    for (let q = 0; q < count; q++) {
      turn += 2.399963 + (r() - 0.5) * 0.35;
      if (!lod && t < 0.3 && r() < 0.12) continue;
      const L = reach * (0.78 + 0.4 * r()), out = V(Math.cos(turn), 0, Math.sin(turn)), rise = lerp(-0.34, 0.5, Math.pow(t, 1.3)) + (r() - 0.5) * 0.16;
      const base = V(lean * t * t, y + (r() - 0.5) * 0.25, 0), segs = lod ? 2 : 3, p = [], w = [], nm = [], sh = [], fl = [];
      const side = V(-out[2], 0, out[0]), roll = (r() - 0.5) * 0.7, sd = norm(add(scale(side, Math.cos(roll)), V(0, 1, 0), Math.sin(roll)));
      for (let s = 0; s <= segs; s++) {
        const u = s / segs, drop = rise * u - 0.3 * u * u * (1 - t) + 0.24 * u * u * u;
        p.push(add(add(base, out, L * u), V(0, 1, 0), L * drop));
        w.push((lod ? 0.46 : 0.36) * L * (1 - 0.1 * u) + 0.08);
        nm.push(norm(add(scale(out, 0.35 + 0.55 * u), V(0, 1, 0), 0.75)));
        sh.push(lerp(0.3, 1, Math.pow(u, 0.7)) * lerp(0.72, 1, t)); fl.push(0.05 + 0.5 * u * u);
      }
      b.strip(p, sd, w, nm, SPRAYS.spruce, sh, fl, r() * 6.28);
      if (!lod) { // hanging growth under each bough gives it depth
        const p2 = p.map((x, i) => add(x, V(0, -1, 0), 0.05 + 0.1 * L * (i / segs))), s2 = norm(add(V(0, -1, 0), side, 0.75 * (r() < 0.5 ? -1 : 1)));
        b.strip(p2, s2, w.map((x) => x * 0.72), nm.map((x) => norm(add(x, V(0, -0.25, 0)))), SPRAYS.spruce, sh.map((x) => x * 0.72), fl, r() * 6.28);
      }
    }
  }
  const top = V(lean, H - 0.9, 0);
  for (const a of [0, 1.57]) b.card(top, V(0, 1, 0), V(Math.cos(a), 0, Math.sin(a)), 1.25, V(0, 1, 0), SPRAYS.spruce, 1, 0.3, 0);
  return { ...b.done(), height: H + 0.6, radius: R + 0.5, trunk: 0.3 };
}

/** A branching habit shared by the oak, the birch and the pine. */
function spreading(seed, lod, o) {
  const b = new Build(seed), r = b.r, tips = [];
  const grow = (p0, d0, L, rad0, depth, phase) => {
    const segs = lod ? Math.max(1, 3 - depth) : [9, 5, 2, 2][depth];
    let d = d0; const pts = [p0], rad = [rad0]; let p = p0;
    for (let k = 1; k <= segs; k++) {
      const t = k / segs;
      d = norm(add(add(d, V((r() - 0.5), (r() - 0.5) * 0.6, (r() - 0.5)), o.wander * (depth === 0 ? 0.35 : 1)), V(0, 1, 0), (depth === 0 ? o.upTrunk : depth === 1 ? o.up : -o.hang) / segs));
      p = add(p, d, L / segs); pts.push(p); rad.push(Math.max(rad0 * Math.pow(1 - t * (depth === 0 ? o.taper : 0.78), 0.9), 0.006));
    }
    if (depth === 0) rad[0] *= 1.38;
    if (!(lod && depth >= 2)) b.tube(pts, rad, lod ? (depth ? 3 : 6) : [10, 5, 3, 3][depth], o.bark, depth === 0 ? 0 : [0.02 * depth, 0.09 * depth * depth], phase, depth ? 0.8 : 1, depth === 0 ? o.barkLen : o.barkLen * 0.7);
    if (depth >= o.depth) { tips.push([p, d, pts[Math.max(0, pts.length - 2)], phase]); return; }
    const n = o.kids[depth], t0 = depth === 0 ? o.bare : 0.28; let turn = r() * 6.28;
    for (let k = 0; k < n; k++) {
      const t = lerp(t0, 1, (k + 0.35 + 0.5 * r()) / n), f = t * segs, i = Math.min(segs - 1, f | 0), q = mix3(pts[i], pts[i + 1], f - i), rr = lerp(rad[i], rad[i + 1], f - i);
      turn += 2.399963 + (r() - 0.5) * 0.6;
      const dd = norm(add(pts[i + 1], pts[i], -1)), tilt = lerp(o.angle[depth], o.angle[depth] * 0.55, t) + (r() - 0.5) * 0.3, axis = around(perp(dd), dd, turn);
      const len = depth === 0 ? o.reach * o.crown((t - t0) / (1 - t0)) * (0.82 + 0.36 * r()) : L * (o.ratio * (1.15 - 0.55 * t)) * (0.8 + 0.4 * r());
      grow(q, around(dd, axis, tilt), len, Math.min(rr * 0.72, len * o.girth), depth + 1, r() * 6.28);
    }
    tips.push([p, d, pts[pts.length - 2], phase]);
  };
  grow(V(0, -0.35, 0), norm(V((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12)), o.trunk * (0.9 + 0.2 * r()), o.girth0, 0, 0);
  // Crown centre and size, so that leaves can be lit as one soft mass.
  let lo = 1e9, hi = -1e9, R = 0; for (const [p] of tips) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); R = Math.max(R, Math.hypot(p[0], p[2])); }
  const mid = V(0, lerp(lo, hi, 0.42), 0), hh = Math.max((hi - lo) * 0.6, 1);
  const keep = lod ? o.lodKeep : 1, size = o.size * (lod ? o.lodSize : 1);
  for (const [p, d, q, phase] of tips) {
    if (r() > keep) continue;
    for (let k = 0; k < (lod ? 1 : o.cards); k++) {
      const c = k === 0 ? p : mix3(p, q, 0.25 + 0.7 * r()), e = V((c[0] - mid[0]) / R, (c[1] - mid[1]) / hh, (c[2] - mid[2]) / R), l = Math.hypot(...e);
      const n = norm(add(norm(add(e, V(0, 0.28, 0))), V(r() - 0.5, r() - 0.5, r() - 0.5), 0.35));
      const up = norm(add(add(scale(d, 0.55), V(r() - 0.5, (r() - 0.5) * 0.8, r() - 0.5), 1.1), V(0, 1, 0), o.lift)), sd = around(perp(up), up, r() * 6.28);
      const s = size * (0.75 + 0.5 * r());
      b.card(add(c, up, -s * 0.34), up, sd, s, n, o.layer, lerp(0.34, 1, smooth(0.25, 1.0, l)) * lerp(0.78, 1, clamp(0.5 + e[1] * 0.6)), 0.28 + 0.2 * r(), phase + r());
      b.card(add(c, up, -s * 0.34), up, around(sd, up, 1.57 + (r() - 0.5) * 0.5), s, n, o.layer, lerp(0.34, 1, smooth(0.25, 1.0, l)), 0.28, phase + r());
    }
  }
  return { ...b.done(), height: hi + size * 0.55, radius: R + size * 0.5, trunk: o.girth0 };
}

const OAK = { trunk: 8.2, girth0: 0.43, girth: 0.043, taper: 0.62, bare: 0.3, depth: 3, kids: [9, 6, 4], angle: [1.28, 0.85, 0.75], ratio: 0.5, reach: 5.7, crown: (t) => 1.02 - 0.38 * t * t, wander: 0.5, upTrunk: 0.25, up: 0.42, hang: 0.05, size: 1.22, cards: 2, lift: 0.25, lodKeep: 0.5, lodSize: 1.85, bark: BARK.oak, barkLen: 1.5, layer: SPRAYS.oak };
const BIRCH = { trunk: 13.2, girth0: 0.17, girth: 0.021, taper: 0.9, bare: 0.24, depth: 2, kids: [25, 7], angle: [0.92, 0.7], ratio: 0.42, reach: 3.1, crown: (t) => 0.55 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)) - 0.55 * t * t, wander: 0.3, upTrunk: 0.5, up: 0.42, hang: 0.75, size: 0.9, cards: 2, lift: -0.75, lodKeep: 0.62, lodSize: 1.75, bark: BARK.birch, barkLen: 1.1, layer: SPRAYS.birch };
const PINE = { trunk: 15.6, girth0: 0.31, girth: 0.03, taper: 0.8, bare: 0.5, depth: 2, kids: [17, 6], angle: [1.22, 0.75], ratio: 0.46, reach: 3.7, crown: (t) => 1.0 - 0.52 * t * t, wander: 0.5, upTrunk: 0.35, up: 0.5, hang: -0.3, size: 1.55, cards: 1, lift: 0.85, lodKeep: 0.6, lodSize: 1.42, bark: BARK.pine, barkLen: 1.3, layer: SPRAYS.pine };

export const KINDS = ["spruce", "pine", "oak", "birch"];
export const VARIANTS = 2;
export function makeTree(kind, variant, lod, seed) {
  const s = seed * 31 + kind * 101 + variant * 977 + 5;
  return kind === 0 ? spruce(s, lod) : spreading(s, lod, [null, PINE, OAK, BIRCH][kind]);
}

export function makeBush(seed, lod) {
  const b = new Build(seed), r = b.r, n = lod ? 16 : 46;
  for (let k = 0; k < n; k++) {
    const a = k * 2.399963, q = Math.sqrt((k + 0.5) / n), h = Math.sqrt(Math.max(0, 1 - q * q)) * 1.25 * (0.65 + 0.5 * r()), p = V(Math.cos(a) * q * 0.95, h * 0.72, Math.sin(a) * q * 0.95);
    const nn = norm(add(V(p[0], p[1] * 0.9 + 0.25, p[2]), V(r() - 0.5, r() - 0.5, r() - 0.5), 0.4)), up = norm(add(nn, V(0, 1, 0), 0.5)), s = (lod ? 1.25 : 0.82) * (0.8 + 0.4 * r()), sd = around(perp(up), up, r() * 6.28);
    b.card(add(p, up, -s * 0.45), up, sd, s, nn, SPRAYS.bush, lerp(0.35, 1, clamp(p[1] * 0.9 + q * 0.4)), 0.16, r() * 6);
    if (!lod && k % 6 === 0) b.tube([V(p[0] * 0.15, -0.15, p[2] * 0.15), add(scale(p, 0.55), V(0, 0.08, 0)), p], [0.022, 0.014, 0.006], 4, BARK.oak, 0.03, 0, 0.5);
  }
  return b.done();
}
export function makeFern(seed) {
  const b = new Build(seed), r = b.r;
  for (let k = 0; k < 11; k++) {
    const a = k * 2.399963 + r() * 0.3, out = V(Math.cos(a), 0, Math.sin(a)), L = 0.72 + 0.35 * r(), st = 1.1 - 0.5 * (k / 11) + (k > 8 ? 0.35 : 0), p = [], n = [], w = [], sh = [], fl = [];
    for (let s = 0; s <= 5; s++) { const t = s / 5, an = st - t * t * 1.35; p.push(s === 0 ? V(0, -0.03, 0) : add(p[s - 1], norm(add(scale(out, Math.cos(an)), V(0, 1, 0), Math.sin(an))), L / 5)); n.push(norm(add(scale(out, -Math.sin(an)), V(0, 1, 0), Math.max(0.2, Math.cos(an))))); w.push(0.24 * L * 1.05); sh.push(lerp(0.35, 1, t)); fl.push(0.25 * t); }
    b.strip(p, V(-out[2], 0, out[0]), w, n, SPRAYS.fern, sh, fl, r() * 6);
  }
  return b.done();
}

// Plain coloured parts use layers below zero; see PALETTE in flora.js.
const INK = { stem: -1, white: -2, yolk: -3, red: -4, blue: -5, pink: -6, brown: -7, reed: -8, violet: -9 };
function stalk(b, from, to, w, ink, flex) {
  const mid = add(mix3(from, to, 0.5), V((b.r() - 0.5) * 0.05, 0, (b.r() - 0.5) * 0.05)), a = b.r() * 3.14;
  for (const q of [a, a + 1.57]) b.strip([from, mid, to], V(Math.cos(q), 0, Math.sin(q)), [w, w * 0.8, w * 0.6], [V(0, 1, 0), V(0, 1, 0), V(0, 1, 0)], ink, [0.4, 0.8, 1], [0, flex * 0.4, flex], 1);
}
function petals(b, at, up, n, len, wid, cup, ink, flex) {
  const x = perp(up), a0 = b.r() * 6;
  for (let k = 0; k < n; k++) {
    const o = around(x, up, a0 + (k / n) * 6.283), s = cross(up, o), p = [add(at, o, len * 0.12), add(add(at, o, len * 0.62), up, cup * len * 0.45), add(add(at, o, len), up, cup * len)], m = norm(add(up, o, -cup * 0.6));
    b.strip(p, s, [wid * 0.3, wid * 0.5, wid * 0.16], [m, m, m], ink, [0.7, 1, 1.05], [flex, flex, flex], 1);
  }
}
/** Clumps of wild flowers: daisies, poppies, bells, clover heads, lupins. */
export function makeFlower(type, seed) {
  const b = new Build(seed), r = b.r, n = [7, 4, 6, 7, 3][type];
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + r(), q = 0.06 + 0.17 * Math.sqrt(k / n), h = [0.27, 0.38, 0.3, 0.19, 0.55][type] * (0.75 + 0.5 * r()), base = V(Math.cos(a) * q, -0.02, Math.sin(a) * q), lean = V((r() - 0.5) * 0.25, 1, (r() - 0.5) * 0.25), top = add(base, lean, h);
    stalk(b, base, top, 0.0028, INK.stem, 0.25);
    const up = norm(add(lean, V(r() - 0.5, 0, r() - 0.5), 0.5));
    if (type === 0) { petals(b, top, up, 11, 0.023, 0.011, 0.1, INK.white, 0.25); petals(b, add(top, up, 0.003), up, 5, 0.009, 0.011, 0.25, INK.yolk, 0.25); }
    else if (type === 1) { petals(b, top, up, 4, 0.04, 0.052, 0.55, INK.red, 0.25); petals(b, add(top, up, 0.004), up, 4, 0.01, 0.01, 0.3, INK.brown, 0.25); }
    else if (type === 2) for (let m = 0; m < 5; m++) { const c = add(top, lean, -0.028 * m), o = V(Math.cos(m * 2.4 + a), -0.5, Math.sin(m * 2.4 + a)); petals(b, add(c, o, 0.014), norm(o), 5, 0.02, 0.011, 0.9, INK.blue, 0.25); }
    else if (type === 3) { petals(b, top, up, 9, 0.016, 0.008, 0.9, INK.pink, 0.25); petals(b, add(top, up, -0.002), up, 9, 0.019, 0.008, 0.25, INK.pink, 0.25); }
    else for (let m = 0; m < 17; m++) { const t = m / 17, c = add(top, lean, -0.2 * (1 - t)), o = V(Math.cos(m * 2.4), 0.25, Math.sin(m * 2.4)); petals(b, add(c, o, 0.02 * (1 - t * 0.7)), norm(o), 3, 0.021 * (1 - t * 0.5), 0.015, 0.6, t > 0.8 ? INK.pink : INK.violet, 0.25); }
    for (let m = 0; m < 3; m++) { const c = r() * 6.28, o = V(Math.cos(c), 0.9, Math.sin(c)); b.strip([base, add(base, o, 0.06), add(add(base, o, 0.1), V(0, -0.02, 0))], V(-o[2], 0, o[0]), [0.004, 0.009, 0.001], [V(0, 1, 0), V(0, 1, 0), V(0, 1, 0)], INK.stem, [0.4, 0.9, 1], [0, 0.05, 0.12], 2); }
  }
  return b.done();
}
export function makeReeds(seed) {
  const b = new Build(seed), r = b.r;
  for (let k = 0; k < 30; k++) {
    const a = k * 2.4, q = 0.42 * Math.sqrt(k / 30), h = 1.15 + 0.85 * r(), base = V(Math.cos(a) * q, -0.25, Math.sin(a) * q), o = norm(V(Math.cos(a) + r() - 0.5, 0, Math.sin(a) + r() - 0.5)), p = [], lean = 0.1 + 0.28 * r();
    for (let s = 0; s <= 4; s++) { const t = s / 4; p.push(add(add(base, V(0, 1, 0), h * (t - 0.12 * lean * t * t)), o, h * lean * t * t)); }
    b.strip(p, V(-o[2], 0, o[0]), [0.011, 0.013, 0.011, 0.007, 0.001], p.map(() => norm(add(V(0, 0.8, 0), o, 0.5))), INK.reed, [0.25, 0.6, 0.9, 1, 1.1], [0, 0.05, 0.15, 0.35, 0.6], r() * 6);
    if (k % 6 === 2) { const t = add(base, V(0, 1, 0), h * 1.02); b.tube([base, t, add(t, V(0, 0.14, 0))], [0.005, 0.005, 0.003], 4, INK.reed, [0, 0.4], 0, 0.9); b.tube([add(t, V(0, -0.2, 0)), add(t, V(0, -0.19, 0)), add(t, V(0, -0.02, 0)), t], [0.004, 0.016, 0.016, 0.004], 7, INK.brown, 0.38, 0, 1); }
  }
  return b.done();
}

/** Boulders: a sphere worn, cracked and cut by flat faces. */
export function makeRock(seed, detail) {
  const r = rng(seed), { fbm, ridged } = makeNoise(seed), P = (1 + Math.sqrt(5)) / 2;
  let v = [[-1, P, 0], [1, P, 0], [-1, -P, 0], [1, -P, 0], [0, -1, P], [0, 1, P], [0, -1, -P], [0, 1, -P], [P, 0, -1], [P, 0, 1], [-P, 0, -1], [-P, 0, 1]].map(norm);
  let f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let d = 0; d < detail; d++) {
    const mid = new Map(), g = [], m = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; if (!mid.has(k)) { mid.set(k, v.length); v.push(norm(mix3(v[a], v[b], 0.5))); } return mid.get(k); };
    for (let i = 0; i < f.length; i += 3) { const a = m(f[i], f[i + 1]), b = m(f[i + 1], f[i + 2]), c = m(f[i + 2], f[i]); g.push(f[i], a, c, f[i + 1], b, a, f[i + 2], c, b, a, b, c); }
    f = g;
  }
  const cuts = Array.from({ length: 9 }, () => [norm(V(r() - 0.5, (r() - 0.35) * 0.9, r() - 0.5)), 0.52 + 0.36 * r()]), sq = V(0.9 + 0.5 * r(), 0.62 + 0.3 * r(), 0.8 + 0.4 * r()), o = r() * 40;
  const p = v.map((n) => {
    let k = 1 + 0.3 * fbm(n[0] * 1.3 + o, n[2] * 1.3 + n[1] * 1.7, 3);
    for (const [c, d] of cuts) { const q = dot(n, c); if (q * k > d) k = lerp(k, d / q, 0.88); }
    k += 0.11 * (ridged(n[0] * 2.3 + n[1] + o, n[2] * 2.3 - n[1] * 1.3, 4) - 0.5) + 0.035 * fbm(n[0] * 7 + n[1] * 3, n[2] * 7 + o, 3);
    return V(n[0] * k * sq[0], n[1] * k * sq[1], n[2] * k * sq[2]);
  });
  const nm = p.map(() => V(0, 0, 0));
  for (let i = 0; i < f.length; i += 3) { const c = cross(add(p[f[i + 1]], p[f[i]], -1), add(p[f[i + 2]], p[f[i]], -1)); for (let k = 0; k < 3; k++) nm[f[i + k]] = add(nm[f[i + k]], c); }
  const out = []; p.forEach((q, i) => { const n = norm(nm[i]); out.push(...q, ...n, 0, 0, 3, clamp(0.62 + q[1] * 0.6, 0.3, 1), 0, 0); });
  return { v: new Float32Array(out), idx: new Uint32Array(f), wood: f.length, leaf: 0 };
}
