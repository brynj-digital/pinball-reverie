// Seeded random numbers and gradient noise. Pure functions, no browser APIs,
// so the land generator can run in a worker or in Node.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export function makeNoise(seed) {
  const r = rng(seed);
  const perm = new Uint8Array(512);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const gx = new Float32Array(256);
  const gy = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const a = (i / 256) * Math.PI * 2;
    gx[i] = Math.cos(a);
    gy[i] = Math.sin(a);
  }
  // Gradient noise, roughly -1 to 1.
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const X = xi & 255, Y = yi & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = perm[perm[X] + Y], b = perm[perm[X + 1] + Y];
    const c = perm[perm[X] + Y + 1], d = perm[perm[X + 1] + Y + 1];
    const n0 = gx[a] * fx + gy[a] * fy;
    const n1 = gx[b] * (fx - 1) + gy[b] * fy;
    const n2 = gx[c] * fx + gy[c] * (fy - 1);
    const n3 = gx[d] * (fx - 1) + gy[d] * (fy - 1);
    return (n0 + (n1 - n0) * u + (n2 + (n3 - n2) * u - (n0 + (n1 - n0) * u)) * v) * 1.5;
  }
  function fbm(x, y, oct, lac = 2.03, gain = 0.5) {
    let s = 0, a = 1, n = 0;
    for (let i = 0; i < oct; i++) {
      s += a * noise(x, y);
      n += a;
      a *= gain;
      const t = x * 0.8 - y * 0.6;
      y = (x * 0.6 + y * 0.8) * lac + 17.3;
      x = t * lac + 31.7;
    }
    return s / n;
  }
  // Sharp crests, 0 to 1.
  function ridged(x, y, oct, lac = 2.07, gain = 0.5) {
    let s = 0, a = 1, n = 0, w = 1;
    for (let i = 0; i < oct; i++) {
      let v = 1 - Math.abs(noise(x, y));
      v *= v * w;
      w = Math.min(1, v * 1.6);
      s += a * v;
      n += a;
      a *= gain;
      const t = x * 0.8 - y * 0.6;
      y = (x * 0.6 + y * 0.8) * lac + 11.9;
      x = t * lac + 5.1;
    }
    return s / n;
  }
  return { noise, fbm, ridged };
}

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
