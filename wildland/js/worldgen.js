// Builds the island. Nothing here is drawn by hand: land is uplifted, worn
// down by its own rivers, given lakes, and then planted according to height,
// slope and water. Pure and deterministic for a given seed.
import { sunAt } from "./sun.js";
import { rng, hash2, makeNoise, clamp, lerp, smooth } from "./noise.js";

export const SIZE = 6144; // metres along one side
export const N = 2048; // height samples along one side
export const CELL = SIZE / N; // 3 m
export const HALF = SIZE / 2;
export const M = 1024; // resolution of the water and planting maps
export const SEA_FLOOR = -70;

const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DZ = [0, 1, 1, 1, 0, -1, -1, -1];
const DL = [1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2];

/** Sends every land cell downhill to the sea, filling hollows on the way
 * (a priority flood with a bucket queue). `order` lists land cells so that a
 * cell always comes after the one it drains into. */
function route(h, n, cell, jitter, seed, out) {
  const total = n * n;
  const { order, rcv, fill, next, state } = out;
  state.fill(0);
  let top = 0;
  for (let i = 0; i < total; i++) if (h[i] > top) top = h[i];
  const step = 0.05;
  const buckets = Math.ceil((top + 60) / step) + 8;
  const head = new Int32Array(buckets).fill(-1);
  const eps = 0.0008 * cell;
  const last = n - 1;
  for (let z = 0, i = 0; z < n; z++) {
    for (let x = 0; x < n; x++, i++) {
      const edge = x === 0 || z === 0 || x === last || z === last;
      if (h[i] > 0 && !edge) continue;
      fill[i] = Math.max(h[i], 0);
      rcv[i] = i;
      state[i] = 2;
    }
  }
  let count = 0;
  // Cells on the shore start the flood.
  for (let z = 1, i; z < last; z++) {
    i = z * n + 1;
    for (let x = 1; x < last; x++, i++) {
      if (state[i]) continue;
      for (let k = 0; k < 8; k++) {
        const nb = i + DX[k] + DZ[k] * n;
        if (state[nb] === 2) {
          fill[i] = h[i];
          state[i] = 1;
          const b = (fill[i] / step) | 0;
          next[i] = head[b];
          head[b] = i;
          break;
        }
      }
    }
  }
  for (let b = 0; b < buckets; b++) {
    while (head[b] >= 0) {
      const c = head[b];
      head[b] = next[c];
      state[c] = 2;
      order[count++] = c;
      let best = -1, bestS = -1e9;
      const fc = fill[c];
      for (let k = 0; k < 8; k++) {
        const nb = c + DX[k] + DZ[k] * n;
        const st = state[nb];
        if (st === 2) {
          let s = (fc - fill[nb]) / DL[k];
          if (jitter) s *= 1 - jitter * hash2(c, nb, seed);
          if (s > bestS) { bestS = s; best = nb; }
        } else if (st === 0) {
          const f = h[nb] > fc + eps ? h[nb] : fc + eps;
          fill[nb] = f;
          state[nb] = 1;
          let q = (f / step) | 0;
          if (q < b) q = b;
          next[nb] = head[q];
          head[q] = nb;
        }
      }
      rcv[c] = best < 0 ? c : best;
    }
  }
  return count;
}

const routeBuffers = (n) => ({
  order: new Int32Array(n * n),
  rcv: new Int32Array(n * n),
  next: new Int32Array(n * n),
  fill: new Float32Array(n * n),
  state: new Uint8Array(n * n),
});

/** One pass of river erosion against uplift (the stream power law, solved
 * implicitly from the coast upwards), then the steepest slope rock can hold. */
function erodeStep(h, n, cell, uplift, talus, k, buf, area, seed) {
  const count = route(h, n, cell, 0.45, seed, buf);
  const { order, rcv } = buf;
  const a0 = cell * cell;
  area.fill(a0);
  for (let i = count - 1; i >= 0; i--) {
    const c = order[i];
    if (rcv[c] !== c) area[rcv[c]] += area[c];
  }
  for (let i = 0; i < count; i++) {
    const c = order[i], r = rcv[c];
    if (r === c) continue;
    const d = r - c;
    const diag = d === 1 || d === -1 || d === n || d === -n ? cell : cell * Math.SQRT2;
    const hr = Math.max(h[r], 0);
    const F = (k * Math.sqrt(area[c])) / diag;
    let v = (h[c] + uplift[c] + F * hr) / (1 + F);
    const lim = hr + talus[c] * diag;
    if (v > lim) v = lim;
    h[c] = v;
  }
}

function diffuse(h, n, amount, tmp, weight) {
  tmp.set(h);
  for (let z = 1; z < n - 1; z++) {
    for (let x = 1, i = z * n + 1; x < n - 1; x++, i++) {
      if (h[i] <= 0) continue;
      const lap = (tmp[i - 1] + tmp[i + 1] + tmp[i - n] + tmp[i + n]) * 0.25 - tmp[i];
      h[i] = tmp[i] + lap * amount * (weight ? weight[i] : 1);
    }
  }
}

/** Doubles the resolution with a smooth (quadratic B-spline) filter. */
function upsample(src, n) {
  const m = n * 2;
  const out = new Float32Array(m * m);
  const row = new Float32Array(m * n);
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const c = src[z * n + x], l = src[z * n + Math.max(0, x - 1)], r = src[z * n + Math.min(n - 1, x + 1)];
      row[z * m + x * 2] = c * 0.75 + l * 0.25;
      row[z * m + x * 2 + 1] = c * 0.75 + r * 0.25;
    }
  }
  for (let z = 0; z < n; z++) {
    const a = Math.max(0, z - 1) * m, b = z * m, c = Math.min(n - 1, z + 1) * m;
    for (let x = 0; x < m; x++) {
      out[z * 2 * m + x] = row[b + x] * 0.75 + row[a + x] * 0.25;
      out[(z * 2 + 1) * m + x] = row[b + x] * 0.75 + row[c + x] * 0.25;
    }
  }
  return out;
}

/** Rain drops that run downhill, cutting gullies and dropping silt. */
function droplets(h, n, cell, count, rand, life) {
  const R = 2;
  const bo = [], bw = [];
  let ws = 0;
  for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, z);
    if (d < R + 0.5) { bo.push(z * n + x); bw.push(R + 0.5 - d); ws += R + 0.5 - d; }
  }
  const L = bo.length;
  const off = Int32Array.from(bo), wei = Float32Array.from(bw, (w) => w / ws);
  const inv = 1 / cell;
  for (let d = 0; d < count; d++) {
    let px = 6 + rand() * (n - 12), pz = 6 + rand() * (n - 12);
    if (h[(pz | 0) * n + (px | 0)] <= 0.5) continue;
    let dx = 0, dz = 0, speed = 1, water = 1, sed = 0;
    for (let s = 0; s < life; s++) {
      const ix = px | 0, iz = pz | 0, i = iz * n + ix;
      const u = px - ix, v = pz - iz;
      const a = h[i], b = h[i + 1], c = h[i + n], e = h[i + n + 1];
      const gx = ((b - a) * (1 - v) + (e - c) * v) * inv;
      const gz = ((c - a) * (1 - u) + (e - b) * u) * inv;
      const h0 = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + e * u * v;
      dx = dx * 0.08 - gx * 0.92;
      dz = dz * 0.08 - gz * 0.92;
      const len = Math.hypot(dx, dz);
      if (len < 1e-6) break;
      dx /= len; dz /= len;
      px += dx; pz += dz;
      if (px < 6 || pz < 6 || px > n - 7 || pz > n - 7) break;
      const jx = px | 0, jz = pz | 0, j = jz * n + jx, p = px - jx, q = pz - jz;
      const h1 = h[j] * (1 - p) * (1 - q) + h[j + 1] * p * (1 - q) + h[j + n] * (1 - p) * q + h[j + n + 1] * p * q;
      const dh = (h1 - h0) * inv;
      const cap = Math.max(-dh, 0.008) * speed * water * 3.2;
      if (sed > cap || dh > 0) {
        const amt = dh > 0 ? Math.min(dh, sed) : (sed - cap) * 0.3;
        sed -= amt;
        const m = amt * cell;
        h[i] += m * (1 - u) * (1 - v);
        h[i + 1] += m * u * (1 - v);
        h[i + n] += m * (1 - u) * v;
        h[i + n + 1] += m * u * v;
      } else {
        const amt = Math.min((cap - sed) * 0.28, -dh);
        sed += amt;
        const m = amt * cell;
        for (let k = 0; k < L; k++) h[i + off[k]] -= m * wei[k];
      }
      speed = Math.sqrt(Math.max(0.01, speed * speed - dh * 4));
      if (speed > 6) speed = 6;
      water *= 0.985;
      if (h1 <= 0) break;
    }
  }
}

/** Shade a height field for the loading picture and the map. */
export function hillshade(h, n, w, water, waterN) {
  const out = new Uint8ClampedArray(w * w * 4);
  const s = n / w, cell = SIZE / w;
  for (let z = 0; z < w; z++) for (let x = 0; x < w; x++) {
    const at = (a, b) => h[Math.min(n - 1, Math.max(0, Math.round((b + 0.5) * s - 0.5))) * n + Math.min(n - 1, Math.max(0, Math.round((a + 0.5) * s - 0.5)))];
    const c = at(x, z);
    const gx = (at(x + 1, z) - at(x - 1, z)) / (2 * cell), gz = (at(x, z + 1) - at(x, z - 1)) / (2 * cell);
    const len = Math.sqrt(gx * gx + gz * gz + 1);
    const l = clamp((gx * 0.6 + gz * 0.6 + 0.75) / len / 1.1);
    let r, g, b;
    const wet = water ? water[Math.min(waterN - 1, ((z + 0.5) * waterN / w) | 0) * waterN + Math.min(waterN - 1, ((x + 0.5) * waterN / w) | 0)] > c + 0.05 : false;
    if (c <= 0 || wet) {
      const d = wet && c > 0 ? 0.35 : clamp(-c / 45);
      r = lerp(104, 30, d); g = lerp(160, 74, d); b = lerp(166, 98, d);
    } else {
      const t = c / 900;
      const slope = 1 - 1 / len;
      const k = smooth(0.06, 0.3, slope + t * 0.1);
      r = lerp(lerp(122, 112, t * 3), 142, k); g = lerp(lerp(138, 118, t * 3), 136, k); b = lerp(lerp(86, 82, t * 3), 124, k);
      const sn = smooth(0.62, 0.76, t) * (1 - smooth(0.2, 0.45, slope));
      r = lerp(r, 244, sn); g = lerp(g, 246, sn); b = lerp(b, 248, sn);
      const q = 0.32 + 0.95 * l;
      r *= q; g *= q; b *= q;
    }
    const o = (z * w + x) * 4;
    out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = 255;
  }
  return out;
}

function islandShape(n, seed, noise, rand) {
  const { fbm, ridged } = noise;
  const h = new Float32Array(n * n), up = new Float32Array(n * n), talus = new Float32Array(n * n);
  const ang = rand() * Math.PI * 2;
  const cx = Math.cos(ang) * 0.2, cz = Math.sin(ang) * 0.2;
  const ang2 = ang + Math.PI * (0.75 + rand() * 0.5);
  const c2x = Math.cos(ang2) * 0.5, c2z = Math.sin(ang2) * 0.5;
  const ra = ang + Math.PI / 2 + (rand() - 0.5) * 0.9; // direction the main range runs
  const rc = Math.cos(ra), rs = Math.sin(ra);
  const o = rand() * 90;
  for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) {
    const x = ((k + 0.5) / n) * 2 - 1, z = ((j + 0.5) / n) * 2 - 1;
    const wx = x + 0.16 * fbm(x * 1.6 + o, z * 1.6, 4), wz = z + 0.16 * fbm(x * 1.6, z * 1.6 + o + 7, 4);
    const d = Math.hypot(wx, wz);
    let land = 0.72 - d + 0.37 * fbm(wx * 1.5 + 40 + o, wz * 1.5, 5, 2.05, 0.55);
    land -= smooth(0.74, 1.02, Math.hypot(x, z) * 0.55 + Math.max(Math.abs(x), Math.abs(z)) * 0.5) * 1.2;
    const ax = (wx - cx) * rc + (wz - cz) * rs, az = -(wx - cx) * rs + (wz - cz) * rc;
    const main = Math.exp(-(ax * ax) / 0.17 - (az * az) / 0.03);
    const second = Math.exp(-((wx - c2x) ** 2 + (wz - c2z) ** 2) / 0.022) * 0.34;
    const broken = 0.55 + 0.75 * ridged(wx * 2.1 + o, wz * 2.1 - o, 3);
    const hills = 0.5 + 0.5 * fbm(wx * 3 + 9, wz * 3 + o, 3);
    const shore = smooth(0, 0.3, land);
    const mount = clamp((main + second) * broken, 0, 1.15);
    up[i] = land > 0 ? shore * (1.1 + 3.4 * hills * hills + 21 * mount) + 0.25 : 0;
    talus[i] = 0.46 + 0.4 * clamp(0.5 + fbm(wx * 4 + 70, wz * 4, 3)) + 0.3 * mount;
    h[i] = land > 0 ? 0.5 + land * 18 + 3 * fbm(wx * 9, wz * 9 + o, 4) : land * 200;
    if (land > 0 && h[i] <= 0) h[i] = 0.3;
  }
  return { h, up, talus };
}

/** Distance in cells to the nearest true cell (two pass chamfer). */
function distanceTo(mask, n, want) {
  const d = new Float32Array(n * n);
  for (let i = 0; i < d.length; i++) d[i] = (mask[i] ? 1 : 0) === want ? 0 : 1e6;
  for (let z = 0; z < n; z++) for (let x = 0, i = z * n; x < n; x++, i++) {
    let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + 1);
    if (z > 0) {
      v = Math.min(v, d[i - n] + 1);
      if (x > 0) v = Math.min(v, d[i - n - 1] + 1.414);
      if (x < n - 1) v = Math.min(v, d[i - n + 1] + 1.414);
    }
    d[i] = v;
  }
  for (let z = n - 1; z >= 0; z--) for (let x = n - 1, i = z * n + x; x >= 0; x--, i--) {
    let v = d[i];
    if (x < n - 1) v = Math.min(v, d[i + 1] + 1);
    if (z < n - 1) {
      v = Math.min(v, d[i + n] + 1);
      if (x > 0) v = Math.min(v, d[i + n - 1] + 1.414);
      if (x < n - 1) v = Math.min(v, d[i + n + 1] + 1.414);
    }
    d[i] = v;
  }
  return d;
}

function carveLakes(h, n, area, rand, noise) {
  const cell = SIZE / n;
  const spots = [];
  for (let z = 20; z < n - 20; z += 3) for (let x = 20; x < n - 20; x += 3) {
    const i = z * n + x;
    if (h[i] < 13 || h[i] > 320 || area[i] < 5e5) continue;
    const wx = (x + 0.5) * cell - HALF, wz = (z + 0.5) * cell - HALF;
    let low = 1e9;
    for (let a = 0; a < 8; a++) low = Math.min(low, h[clampI(z + Math.round(Math.sin(a * 0.785) * 320 / cell), n) * n + clampI(x + Math.round(Math.cos(a * 0.785) * 320 / cell), n)]);
    if (low <= 1) continue;
    const drop = h[i] - low;
    spots.push({ x, z, wx, wz, h: h[i], score: Math.log(area[i]) - drop * 0.05 + rand() * 1.5 });
  }
  spots.sort((a, b) => b.score - a.score);
  const lakes = [];
  for (const s of spots) {
    if (lakes.length >= 6) break;
    if (lakes.some((l) => Math.hypot(l.wx - s.wx, l.wz - s.wz) < 850)) continue;
    const first = lakes.length === 0;
    const R = first ? 300 + rand() * 60 : 110 + rand() * 170;
    const level = s.h;
    const depth = Math.min(first ? 26 : 9 + rand() * 14, level - 3);
    const turn = rand() * 9;
    const reach = Math.ceil((R * 2.1) / cell);
    const stretch = 1 + rand() * 0.7, sa = rand() * Math.PI, sc = Math.cos(sa), ss = Math.sin(sa);
    for (let z = Math.max(1, s.z - reach); z <= Math.min(n - 2, s.z + reach); z++) for (let x = Math.max(1, s.x - reach); x <= Math.min(n - 2, s.x + reach); x++) {
      const i = z * n + x;
      if (h[i] <= 0) continue;
      const ux = (x - s.x) * cell, uz = (z - s.z) * cell;
      const ex = (ux * sc + uz * ss) / stretch, ez = (-ux * ss + uz * sc) * Math.sqrt(stretch);
      let r = Math.hypot(ex, ez) / R;
      r *= 1 + 0.45 * noise.fbm(ux / R * 1.3 + turn, uz / R * 1.3 - turn, 4);
      if (r > 1.9) continue;
      const bowl = r < 1 ? level - depth * Math.pow(1 - r * r, 0.75) : level + (r - 1) * 5;
      h[i] = lerp(bowl, h[i], smooth(0.97, 1.8, r));
    }
    lakes.push({ wx: s.wx, wz: s.wz, R, level });
  }
  return lakes;
}
const clampI = (v, n) => (v < 0 ? 0 : v >= n ? n - 1 : v);

/** Follows the drainage from every river mouth upstream and lays down smooth
 * courses, each with a width, a surface level and a direction of flow. */
function traceRivers(buf, count, area, h, lakeAt, n, minArea) {
  const { order, rcv, fill } = buf;
  const main = new Int32Array(n * n).fill(-1); // largest feeder of each cell
  const side = [];
  for (let i = count - 1; i >= 0; i--) {
    const c = order[i];
    if (area[c] < minArea) continue;
    const r = rcv[c];
    if (r === c) continue;
    if (main[r] < 0) main[r] = c;
    else if (area[c] > area[main[r]]) { side.push(main[r]); main[r] = c; }
    else side.push(c);
  }
  const starts = side.slice();
  for (let i = 0; i < count; i++) {
    const c = order[i];
    if (area[c] >= minArea && h[rcv[c]] <= 0) starts.push(c);
  }
  // Largest first, so a tributary always finds the level of its parent.
  starts.sort((a, b) => area[b] - area[a]);
  const level = new Map();
  const rivers = [];
  for (const s of starts) {
    const cells = [];
    for (let c = s; c >= 0 && area[c] >= minArea; c = main[c]) {
      cells.push(c);
      if (cells.length > 9000) break;
    }
    if (cells.length < 14) continue;
    const r0 = rcv[s];
    const joins = h[r0] > 0;
    let wl = joins ? level.get(r0) ?? fill[r0] - 0.6 : 0;
    const list = joins ? [r0, ...cells] : [r0, ...cells];
    const pts = list.map((c, k) => {
      const lake = lakeAt[c];
      const a = Math.max(area[c], minArea);
      const w = clamp(3.4 * Math.sqrt(a / 1e6) + 4.6, 6.5, 24);
      const want = lake > 0 ? lake : fill[c] - clamp(w * 0.07, 0.5, 1.3);
      if (k > 0 || !joins) wl = Math.max(wl, h[c] <= 0 ? 0 : want);
      level.set(c, wl);
      return { x: c % n, z: (c / n) | 0, w, wl, lake: lake > 0 };
    });
    // Ease the course and the gradient.
    for (let pass = 0; pass < 7; pass++) {
      let px = pts[0].x, pz = pts[0].z, pl = pts[0].wl;
      for (let k = 1; k < pts.length - 1; k++) {
        const q = pts[k], nx = pts[k + 1];
        const x = (px + q.x * 2 + nx.x) / 4, z = (pz + q.z * 2 + nx.z) / 4;
        const l = q.lake ? q.wl : (pl + q.wl * 2 + nx.wl) / 4;
        px = q.x; pz = q.z; pl = q.wl;
        q.x = x; q.z = z; q.wl = l;
      }
    }
    const len = pts.length;
    for (let k = Math.max(0, len - 40); k < len; k++) pts[k].w *= lerp(1, 0.55, (k - (len - 40)) / 40);
    rivers.push(pts);
  }
  return rivers;
}

function carveRivers(h, n, rivers, lakeLevel) {
  const cell = SIZE / n;
  const dist = new Float32Array(n * n).fill(1e9);
  const lev = new Float32Array(n * n), wid = new Float32Array(n * n);
  const fx = new Float32Array(n * n), fz = new Float32Array(n * n), steep = new Float32Array(n * n);
  for (const pts of rivers) {
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      const L = Math.hypot(b.x - a.x, b.z - a.z);
      if (L < 1e-4) continue;
      const k0 = Math.max(0, k - 3), k1 = Math.min(pts.length - 1, k + 4);
      let run = 0;
      for (let q = k0; q < k1; q++) run += Math.hypot(pts[q + 1].x - pts[q].x, pts[q + 1].z - pts[q].z) * cell;
      const grad = (pts[k1].wl - pts[k0].wl) / Math.max(run, 1);
      const reach = (a.w * 0.5 + 16) / cell + 1;
      const x0 = Math.max(1, Math.floor(Math.min(a.x, b.x) - reach)), x1 = Math.min(n - 2, Math.ceil(Math.max(a.x, b.x) + reach));
      const z0 = Math.max(1, Math.floor(Math.min(a.z, b.z) - reach)), z1 = Math.min(n - 2, Math.ceil(Math.max(a.z, b.z) + reach));
      const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L);
        const d = Math.hypot(x - a.x - dx * L * t, z - a.z - dz * L * t) * cell;
        const i = z * n + x;
        const w = lerp(a.w, b.w, t);
        if (d - w * 0.5 < dist[i]) {
          dist[i] = d - w * 0.5;
          lev[i] = lerp(a.wl, b.wl, t);
          wid[i] = w;
          // Points run upstream, so water moves from b to a.
          fx[i] = -dx; fz[i] = -dz;
          steep[i] = grad;
        }
      }
    }
  }
  for (let i = 0; i < h.length; i++) {
    const d = dist[i];
    if (d > 15 || h[i] <= -3) continue;
    const w = wid[i], wl = lev[i];
    if (lakeLevel[i] > 0 && lakeLevel[i] - h[i] > 1.2) continue;
    const depth = clamp(w * 0.085, 0.6, 1.7);
    if (d <= 0) {
      const t = clamp(1 + d / (w * 0.5)); // 0 in midstream, 1 at the edge
      h[i] = wl - depth * (1 - t * t * t);
    } else {
      const bank = wl + 0.18 + d * 0.11;
      h[i] = lerp(bank, h[i], smooth(0.5, 14, d));
    }
  }
  return { dist, lev, fx, fz, steep };
}

export function generate(seed, report = () => {}) {
  const t0 = Date.now();
  const rand = rng(seed * 7919 + 13);
  const noise = makeNoise(seed);
  const log = [];
  const mark = (s) => log.push([s, Date.now() - t0]);

  // 1. Uplift and river erosion, coarse to fine.
  let n = 256;
  let { h, up, talus } = islandShape(n, seed, noise, rand);
  let buf = routeBuffers(n), area = new Float32Array(n * n), tmp = new Float32Array(n * n);
  report({ stage: "Raising the land", at: 0.02, h, n });
  for (let i = 0; i < 90; i++) {
    erodeStep(h, n, SIZE / n, up, talus, 0.1, buf, area, seed + i);
    if (i % 3 === 0) report({ stage: i < 30 ? "Raising the land" : "Rivers cutting the valleys", at: 0.02 + 0.2 * (i / 90), h, n });
  }
  mark("erode 256");
  for (const its of [26, 9]) {
    h = upsample(h, n); up = upsample(up, n); talus = upsample(talus, n);
    n *= 2;
    const s = SIZE / n;
    for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) {
      if (h[i] > 0) h[i] = Math.max(0.2, h[i] + (h[i] * 0.02 + 1) * noise.fbm(k * s * 0.011, j * s * 0.011, 3));
    }
    buf = routeBuffers(n); area = new Float32Array(n * n); tmp = new Float32Array(n * n);
    for (let i = 0; i < its; i++) {
      erodeStep(h, n, s, up, talus, 0.1, buf, area, seed + i * 3 + n);
      if (i % 2 === 0) report({ stage: "Rivers cutting the valleys", at: n === 512 ? 0.22 + 0.14 * (i / its) : 0.36 + 0.14 * (i / its), h, n });
    }
    mark("erode " + n);
  }

  // 2. Fix the overall relief, keep valley floors broad, round the low hills.
  {
    const sorted = Float32Array.from({ length: 20000 }, (_, i) => h[(i * 2654435761 % h.length + h.length) % h.length | 0]).sort();
    const top = Math.max(sorted[sorted.length - 6], 50);
    const peak = 860 + rand() * 160;
    for (let i = 0; i < h.length; i++) if (h[i] > 0) {
      const t = h[i] / top;
      h[i] = peak * Math.pow(t, 1.3) * (t > 1 ? 1 / Math.pow(t, 0.5) : 1) + 34 * (1 - Math.exp(-t * 16));
    }
  }
  const soft = new Float32Array(n * n);
  for (let i = 0; i < h.length; i++) soft[i] = 1 - smooth(40, 300, h[i]) * 0.88;
  for (let i = 0; i < 20; i++) diffuse(h, n, 0.55, tmp, soft);
  const lakes = carveLakes(h, n, area, rand, noise);
  report({ stage: "Scooping out the lakes", at: 0.52, h, n });
  mark("lakes");

  // 3. Full resolution: crags, then rain.
  h = upsample(h, n);
  n *= 2;
  const cell = CELL;
  {
    const src = h.slice();
    for (let j = 1; j < n - 1; j++) for (let k = 1, i = j * n + 1; k < n - 1; k++, i++) {
      const c = src[i];
      if (c <= 0) continue;
      const gx = (src[i + 1] - src[i - 1]) / (2 * cell), gz = (src[i + n] - src[i - n]) / (2 * cell);
      const g = Math.sqrt(gx * gx + gz * gz);
      const x = k * cell, z = j * cell;
      const crag = smooth(0.35, 1.0, g) * smooth(20, 200, c);
      let v = c + noise.fbm(x * 0.0052, z * 0.0052, 4) * lerp(1.6, 5, smooth(40, 300, c)) * smooth(0, 14, c);
      if (crag > 0.01) v += (noise.ridged(x * 0.0115 + gx * 0.4, z * 0.0115 + gz * 0.4, 5) - 0.42) * 38 * crag;
      h[i] = Math.max(v, 0.15);
    }
  }
  report({ stage: "Rain on the mountains", at: 0.58, h, n });
  mark("crags");
  for (let i = 0; i < 6; i++) {
    droplets(h, n, cell, 110000, rand, 46);
    report({ stage: "Rain on the mountains", at: 0.58 + 0.1 * (i / 6), h, n });
  }
  // Frost takes the tops off spikes and razor edges too thin for the grid.
  {
    const t = new Float32Array(h);
    for (let pass = 0; pass < 5; pass++) {
      for (let j = 1; j < n - 1; j++) for (let k = 1, i = j * n + 1; k < n - 1; k++, i++) {
        const c = h[i]; if (c < 20) continue;
        const near = (h[i - 1] + h[i + 1] + h[i - n] + h[i + n]) * 0.25, most = near + 0.55 + 0.35 * (((k * 7919) ^ (j * 104729)) & 7) / 7;
        t[i] = c > most ? c + (most - c) * 0.8 : c;
      }
      h.set(t);
    }
  }
  mark("rain");

  // 4. Sea bed and beaches.
  {
    const land = new Uint8Array(n * n);
    for (let i = 0; i < land.length; i++) land[i] = h[i] > 0 ? 1 : 0;
    const d = distanceTo(land, n, 1);
    for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) {
      if (!land[i]) {
        const m = d[i] * cell;
        const rough = 1 + 0.5 * noise.fbm(k * 0.02, j * 0.02, 3);
        h[i] = Math.max(SEA_FLOOR, -0.15 - m * 0.05 * rough - Math.pow(m / 62, 2) * rough);
      } else if (h[i] < 7) {
        h[i] = 7 * Math.pow(h[i] / 7, 1.7) + 0.02;
      }
    }
    const t2 = new Float32Array(h);
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 1; j < n - 1; j++) for (let k = 1, i = j * n + 1; k < n - 1; k++, i++) {
        if (h[i] > 5 || h[i] < -12) continue;
        t2[i] = h[i] * 0.4 + (h[i - 1] + h[i + 1] + h[i - n] + h[i + n]) * 0.15;
      }
      h.set(t2);
    }
  }

  // 5. Water: where hollows fill, and where enough land drains to keep a river.
  report({ stage: "Filling lakes and rivers", at: 0.7, h, n });
  buf = routeBuffers(n);
  area = new Float32Array(n * n);
  let count = route(h, n, cell, 0.15, seed, buf);
  const lakeLevel = new Float32Array(n * n);
  {
    const seen = new Uint8Array(n * n), stack = new Int32Array(n * n);
    for (let s = 0; s < h.length; s++) {
      if (seen[s] || h[s] <= 0 || buf.fill[s] - h[s] < 0.05) continue;
      let sp = 0, size = 0, deep = 0, lev = 1e9;
      stack[sp++] = s; seen[s] = 1;
      const members = [];
      while (sp) {
        const c = stack[--sp];
        members.push(c); size++;
        deep = Math.max(deep, buf.fill[c] - h[c]);
        lev = Math.min(lev, buf.fill[c]);
        for (let k = 0; k < 8; k++) {
          const nb = c + DX[k] + DZ[k] * n;
          if (!seen[nb] && h[nb] > 0 && buf.fill[nb] - h[nb] >= 0.05) { seen[nb] = 1; stack[sp++] = nb; }
        }
      }
      if (size > 260 && deep > 1.1) for (const c of members) lakeLevel[c] = lev;
      else for (const c of members) h[c] = buf.fill[c];
    }
  }
  area.fill(cell * cell);
  for (let i = count - 1; i >= 0; i--) { const c = buf.order[i]; if (buf.rcv[c] !== c) area[buf.rcv[c]] += area[c]; }
  const rivers = traceRivers(buf, count, area, h, lakeLevel, n, 3.2e5);
  const riv = carveRivers(h, n, rivers, lakeLevel);
  mark("rivers");
  report({ stage: "Filling lakes and rivers", at: 0.76, h, n });

  // 6. Water surface at half resolution, spread a little under its banks so
  // that the shoreline is always the line where land rises through it.
  const water = new Float32Array(M * M), flow = new Uint8Array(M * M * 4);
  {
    const DRY = -1000;
    const s = n / M;
    for (let z = 0; z < M; z++) for (let x = 0; x < M; x++) {
      const o = z * M + x;
      let best = DRY, rd = 1e9, ri = -1, low = 1e9;
      for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) {
        const i = (z * s + b) * n + x * s + a;
        if (lakeLevel[i] > best) best = lakeLevel[i];
        if (riv.dist[i] < rd) { rd = riv.dist[i]; ri = i; }
        low = Math.min(low, h[i]);
      }
      if (best <= 0) best = DRY;
      let fx = 0, fz = 0, foam = 0;
      if (rd < 7) {
        const lake = best > 0 && best - low > 1.2;
        if (!lake) best = riv.lev[ri];
        const q = lake ? 0.15 : 1 - smooth(3, 7, rd);
        fx = riv.fx[ri] * q; fz = riv.fz[ri] * q;
        foam = lake ? 0 : clamp(riv.steep[ri] * 2.6);
      }
      if (low < 0.9 && best < 0.01) best = Math.max(best, 0);
      water[o] = best;
      flow[o * 4] = 127.5 + fx * 127; flow[o * 4 + 1] = 127.5 + fz * 127;
      flow[o * 4 + 2] = foam * 255;
      flow[o * 4 + 3] = best === DRY ? 0 : 255;
    }
    for (let pass = 0; pass < 3; pass++) {
      const src = water.slice();
      for (let z = 1; z < M - 1; z++) for (let x = 1, o = z * M + 1; x < M - 1; x++, o++) {
        if (src[o] !== DRY) continue;
        let m = DRY, from = -1;
        for (let k = 0; k < 8; k++) { const nb = o + DX[k] + DZ[k] * M; if (src[nb] > m) { m = src[nb]; from = nb; } }
        if (from < 0) continue;
        water[o] = m;
        flow[o * 4] = flow[from * 4]; flow[o * 4 + 1] = flow[from * 4 + 1]; flow[o * 4 + 2] = flow[from * 4 + 2];
        flow[o * 4 + 3] = pass < 2 ? 255 : 120;
      }
    }
    // Dry ground keeps a value just below the surface, so that
    // interpolation never lifts water above it.
    for (let z = 0; z < M; z++) for (let x = 0; x < M; x++) {
      const o = z * M + x;
      if (water[o] !== DRY) continue;
      let low = 1e9;
      for (let b = -2; b <= 3; b++) for (let a = -2; a <= 3; a++) low = Math.min(low, h[clampI(z * s + b, n) * n + clampI(x * s + a, n)]);
      water[o] = low - 3;
    }
  }
  mark("water");

  // 7. Open sky seen from each place: valleys and gullies are darker.
  const K = 512;
  const sky = new Float32Array(K * K);
  {
    const s = n / K, c = SIZE / K;
    const lo = new Float32Array(K * K);
    for (let z = 0; z < K; z++) for (let x = 0; x < K; x++) {
      let a = 0;
      for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) a += h[(z * s + j) * n + x * s + i];
      lo[z * K + x] = Math.max(a / (s * s), 0);
    }
    const steps = [1, 2, 3, 5, 8, 13, 21, 34, 55];
    for (let z = 0; z < K; z++) for (let x = 0; x < K; x++) {
      const h0 = lo[z * K + x];
      let sum = 0;
      for (let k = 0; k < 8; k++) {
        let t = 0;
        for (const st of steps) {
          const px = x + Math.round(DX[k] * st / DL[k]), pz = z + Math.round(DZ[k] * st / DL[k]);
          if (px < 0 || pz < 0 || px >= K || pz >= K) break;
          const g = (lo[pz * K + px] - h0) / (st * c);
          if (g > t) t = g;
        }
        sum += 1 - t / Math.sqrt(1 + t * t);
      }
      sky[z * K + x] = sum / 8;
    }
  }
  mark("sky view");

  // 8. What grows where.
  report({ stage: "Sowing grass and forest", at: 0.84, h, n });
  const veg = new Uint8Array(M * M * 4), aux = new Uint8Array(M * M * 4);
  const s = n / M;
  const wetMask = new Uint8Array(M * M);
  for (let z = 0; z < M; z++) for (let x = 0; x < M; x++) { const o = z * M + x; wetMask[o] = water[o] > h[z * s * n + x * s] ? 1 : 0; }
  const shore = distanceTo(wetMask, M, 1);
  const SNOW = 590;
  for (let z = 0; z < M; z++) for (let x = 0; x < M; x++) {
    const o = z * M + x, i = Math.min(n - 2, Math.max(1, z * s)) * n + Math.min(n - 2, Math.max(1, x * s));
    const c = h[i];
    const gx = (h[i + 1] - h[i - 1]) / (2 * cell), gz = (h[i + n] - h[i - n]) / (2 * cell);
    const g = Math.sqrt(gx * gx + gz * gz);
    const wx = x * 6, wz = z * 6;
    const sd = shore[o] * 6; // metres to water
    const sv = sky[(z >> 1) * K + (x >> 1)];
    const n1 = noise.fbm(wx * 0.0021 + 50, wz * 0.0021, 4), n2 = noise.fbm(wx * 0.011, wz * 0.011 + 30, 3), n3 = noise.fbm(wx * 0.004 + 9, wz * 0.004 + 71, 3);
    const moist = clamp(0.75 - sd / 420 + n1 * 0.5 + (1 - sv) * 0.8);
    const dry = c > 0.05 && !wetMask[o] ? 1 : 0;
    const soil = 1 - smooth(0.62, 0.95, g + n2 * 0.18);
    const beach = smooth(2.2, 4.4, c + n2 * 1.6);
    const high = 1 - smooth(SNOW - 190, SNOW - 50, c + n1 * 90);
    const grass = dry * soil * beach * high * smooth(0, 7, sd + (c > 8 ? 4 : 0));
    const treeline = 1 - smooth(380, 500, c + n1 * 120 + n2 * 40);
    let forest = smooth(-0.2, 0.06, n1 + n3 * 0.55 + n2 * 0.18 + (moist - 0.5) * 0.3 + smooth(60, 240, c) * 0.16);
    forest *= treeline * (1 - smooth(0.82, 1.12, g)) * smooth(5, 11, c) * dry * smooth(7, 16, sd);
    const clearing = smooth(0.24, 0.42, noise.fbm(wx * 0.0062 + 20, wz * 0.0062 + 20, 2));
    forest *= 1 - clearing;
    veg[o * 4] = grass * 255;
    veg[o * 4 + 1] = forest * 255;
    veg[o * 4 + 2] = moist * 255;
    veg[o * 4 + 3] = clamp(0.5 + n3 * 1.1) * 255;
    aux[o * 4] = sv * 255;
    aux[o * 4 + 1] = clamp(sd / 60) * 255; // distance to water, 0 to 60 m
    aux[o * 4 + 2] = clamp(0.5 + n2 * 0.9) * 255;
    const ri = z * s * n + x * s;
    aux[o * 4 + 3] = (c > 1 ? 1 - smooth(1, 9, riv.dist[ri] + n2 * 5) : 0) * 255; // river gravel
  }
  mark("planting map");

  // 9. Trees: x, z, scale, kind. Kinds: 0 spruce, 1 pine, 2 oak, 3 birch.
  const trees = [];
  {
    const step = 5.2, cells = Math.floor(SIZE / step);
    for (let j = 1; j < cells - 1; j++) for (let k = 1; k < cells - 1; k++) {
      const px = (k + 0.1 + 0.8 * hash2(k, j, seed + 1)) * step, pz = (j + 0.1 + 0.8 * hash2(k, j, seed + 2)) * step;
      const o = ((pz / 6) | 0) * M + ((px / 6) | 0);
      const f = veg[o * 4 + 1] / 255, moist = veg[o * 4 + 2] / 255;
      const pick = hash2(k, j, seed + 3);
      const i = ((pz / cell) | 0) * n + ((px / cell) | 0);
      const c = h[i];
      if (c < 3.5 || c > 600) continue;
      // Lone trees out in the meadows and on the crags.
      const lone = veg[o * 4] / 255 > 0.4 && c < 420 ? 0.0045 : 0;
      if (pick > f * 0.8 + lone) continue;
      if (riv.dist[i] < 2.5 || wetMask[o]) continue;
      const alt = c + 110 * (noise.fbm(px * 0.0016, pz * 0.0016 + 44, 3));
      const r = hash2(k, j, seed + 4);
      const conifer = smooth(70, 190, alt);
      const patch = noise.fbm(px * 0.0045 + 13, pz * 0.0045, 2);
      let kind;
      if (r < conifer) kind = patch + (hash2(k, j, seed + 5) - 0.5) * 0.5 > 0.08 && alt < 330 ? 1 : 0;
      else kind = patch * 0.9 + (moist - 0.55) * 0.5 + (hash2(k, j, seed + 5) - 0.5) * 0.55 > 0.07 ? 3 : 2;
      let size = 0.7 + 0.55 * Math.pow(hash2(k, j, seed + 6), 1.3);
      if (f < 0.5) size *= 0.78 + hash2(k, j, seed + 7) * 0.35;
      size *= 1 - 0.5 * smooth(300, 520, c);
      trees.push(px - HALF, pz - HALF, size, kind);
    }
  }
  mark("trees");

  // 10. A good first view: near water, open ground, mountains ahead.
  report({ stage: "Finding a place to stand", at: 0.93, h, n });
  const spawn = findView(h, n, water, veg, shore, rand);
  const rivers2 = rivers.map((r) => r.filter((_, i) => i % 6 === 0).map((p) => [Math.round((p.x + 0.5) * cell - HALF), Math.round((p.z + 0.5) * cell - HALF)]));
  let peakI = 0;
  for (let i = 0; i < h.length; i++) if (h[i] > h[peakI]) peakI = i;
  mark("done");
  return {
    seed, h, water, flow, veg, aux, trees: Float32Array.from(trees), spawn, lakes, rivers: rivers2, log,
    peak: { x: (peakI % n + 0.5) * cell - HALF, z: (((peakI / n) | 0) + 0.5) * cell - HALF, h: h[peakI] },
  };
}

function findView(h, n, water, veg, shore, rand) {
  const H = (x, z) => h[clampI(((z + HALF) / CELL) | 0, n) * n + clampI(((x + HALF) / CELL) | 0, n)];
  const O = (x, z) => clampI(((z + HALF) / 6) | 0, M) * M + clampI(((x + HALF) / 6) | 0, M);
  let best = { x: 0, z: 0, yaw: 0, score: -1e9 };
  for (let t = 0; t < 7000; t++) {
    const x = (rand() - 0.5) * SIZE * 0.85, z = (rand() - 0.5) * SIZE * 0.85;
    const y = H(x, z), o = O(x, z);
    if (y < 4 || y > 190) continue;
    const sd = shore[o] * 6;
    if (sd < 14 || sd > 85 || veg[o * 4] < 190 || veg[o * 4 + 1] > 50) continue;
    const slope = Math.hypot(H(x + 6, z) - H(x - 6, z), H(x, z + 6) - H(x, z - 6)) / 12;
    if (slope > 0.26) continue;
    for (let a = 0; a < 20; a++) {
      const yaw = (a / 20) * Math.PI * 2, dx = -Math.sin(yaw), dz = -Math.cos(yaw);
      let hor = -1, wet = 0, woods = 0, blocked = 0, far = 0;
      for (let d = 12; d < 3400; d *= 1.09) {
        const px = x + dx * d, pz = z + dz * d;
        if (Math.abs(px) > HALF || Math.abs(pz) > HALF) break;
        const py = H(px, pz), q = O(px, pz);
        const wl = water[q], top = Math.max(py, wl) + (d > 20 && veg[q * 4 + 1] > 100 ? 11 : 0);
        const e = (top - y - 1.7) / d;
        if (d < 60 && veg[q * 4 + 1] > 70) woods++;
        if (wl > py && e > hor - 0.01 && d < 700 && wl > 2) wet += 1;
        if (e > hor) { hor = e; far = d; if (d < 150) blocked = e; }
      }
      const ideal = 1 - Math.abs(hor - 0.3) / 0.3;
      const score = ideal * 7 + Math.min(wet, 13) * 0.6 - woods * 0.7 - Math.max(0, blocked) * 24 + Math.min(far, 2000) / 600;
      if (score > best.score) best = { x, z, yaw, score, hor, far, wet };
    }
  }
  // The hour when most of what lies ahead is in sunshine, sun to one side.
  const seen = [];
  for (let a = -5; a <= 5; a++) {
    const yaw = best.yaw + a * 0.1, dx = -Math.sin(yaw), dz = -Math.cos(yaw), y = H(best.x, best.z) + 1.7; let hor = -1;
    for (let d = 8; d < 3600; d *= 1.06) { const px = best.x + dx * d, pz = best.z + dz * d; if (Math.abs(px) > HALF - 20 || Math.abs(pz) > HALF - 20) break; const e = (H(px, pz) - y) / d; if (e > hor) { hor = e; seen.push([px, pz, H(px, pz)]); } }
  }
  let top = -1e9;
  for (let hour = 6.5; hour <= 18.75; hour += 0.25) {
    const s = sunAt(hour), flat = Math.hypot(s[0], s[2]), k = s[1] / flat, ux = s[0] / flat, uz = s[2] / flat; let lit = 0;
    for (const [px, pz, py] of seen) {
      const gx = (H(px + 9, pz) - H(px - 9, pz)) / 18, gz = (H(px, pz + 9) - H(px, pz - 9)) / 18, nl = (s[1] - gx * s[0] - gz * s[2]) / Math.sqrt(1 + gx * gx + gz * gz); let clear = nl > 0;
      for (let d = 30; clear && d < 2600; d *= 1.16) if (H(px + ux * d, pz + uz * d) > py + 6 + d * k) clear = false;
      if (clear) lit += Math.min(nl, 0.7);
    }
    const ahead = ux * -Math.sin(best.yaw) + uz * -Math.cos(best.yaw), score = lit / seen.length * 3 - Math.abs(s[1] - 0.36) * 0.9 - Math.max(0, ahead - 0.3) * 0.8 - Math.max(0, -0.85 - ahead) * 2;
    if (score > top) { top = score; best.hour = hour; }
  }
  return best;
}
