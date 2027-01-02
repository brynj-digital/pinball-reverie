// Ground and bark textures, worked out on the graphics chip at load. Each
// layer is first written as colour plus height, then given normals and
// occlusion from that height.
import { NOISE } from "./common.js";
import { rng, makeNoise } from "./noise.js";

export const LAYERS = ["turf", "litter", "soil", "rock", "scree", "sand", "snow", "barkSpruce", "barkPine", "barkOak", "barkBirch"];
const RELIEF = [1.0, 1.2, 0.9, 2.6, 2.4, 0.5, 0.35, 1.7, 2.2, 2.6, 0.5];

const PAINT = NOISE + `
in vec2 vUv; out vec4 o; uniform int uLayer;
vec4 turf(vec2 p){
  float a = fbmT(p * 6.0, 6, 5, 1), b = fbmT(p * 24.0, 24, 4, 9);
  float blades = 0.0;
  for (int k = 0; k < 4; k++) {
    float t = float(k) * 0.9 + 0.3; vec2 d = vec2(cos(t), sin(t));
    vec2 q = k < 2 ? p * 96.0 : p.yx * 96.0;
    q += 2.2 * vec2(fbmT(p * 14.0, 14, 3, 20 + k), fbmT(p * 14.0, 14, 3, 30 + k));
    float n = gn(vec2(q.x * 2.0, q.y * 0.375), ivec2(192, 36), 40 + k);
    blades = max(blades, smoothstep(0.05, 0.6, n) * (0.5 + 0.5 * gn(p * 16.0, 16, 60 + k)));
  }
  float h = 0.35 + 0.35 * a + 0.5 * blades + 0.12 * b;
  vec3 c = mix(vec3(0.050, 0.042, 0.022), vec3(0.085, 0.115, 0.030), smoothstep(0.2, 0.75, h + 0.15 * b));
  c = mix(c, vec3(0.20, 0.17, 0.075), smoothstep(0.55, 0.95, blades + b * 0.5) * 0.45);
  return vec4(c, h);
}
vec4 litter(vec2 p){
  vec3 c = vec3(0.045, 0.031, 0.019) * (1.0 + 0.6 * fbmT(p * 20.0, 20, 4, 3)); float h = 0.25 + 0.2 * fbmT(p * 8.0, 8, 4, 2);
  for (int k = 0; k < 6; k++) {
    int per = 20 + k * 7; vec2 q = p * float(per) + float(k) * 0.37; ivec2 i = ivec2(floor(q)); vec2 f = fract(q);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 r = r3(i + ivec2(x, y), per, 70 + k), r2 = r3(i + ivec2(x, y), per, 170 + k);
      vec2 d = f - vec2(x, y) - r.xy; float a = r.z * 6.283; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
      float w = k < 2 ? 0.16 + 0.1 * r2.y : 0.05 + 0.1 * r2.y * r2.y, len = 0.34 + 0.16 * r2.x;
      float t = d.x / len; float e = w * (1.0 - t * t) * (1.0 - 0.3 * t) - abs(d.y);
      if (abs(t) < 1.0 && e > 0.0) {
        float lh = 0.3 + 0.09 * float(k) + 0.12 * r2.z + 0.25 * t * (r2.x - 0.5) + 0.3 * abs(d.y) ;
        if (lh > h) { h = lh; vec3 leaf = mix(vec3(0.105, 0.062, 0.032), vec3(0.19, 0.125, 0.062), r2.z); leaf = mix(leaf, vec3(0.085, 0.05, 0.028), step(0.62, r2.y)); leaf = mix(leaf, vec3(0.10, 0.12, 0.035), step(0.93, r2.x)); c = leaf * (0.75 + 0.35 * smoothstep(0.0, 0.02, abs(d.y))) * (0.85 + 0.3 * r.x); }
      }
    }
  }
  float moss = smoothstep(0.12, 0.4, fbmT(p * 4.0, 4, 5, 90));
  c = mix(c, vec3(0.055, 0.082, 0.018) * (0.7 + 0.6 * fbmT(p * 60.0, 60, 2, 91)), moss * 0.7);
  return vec4(c, h + moss * 0.08);
}
vec4 stones(vec2 p, int s, out float id){
  float h = 0.0; id = 0.0;
  for (int k = 0; k < 4; k++) { int per = 8 + k * 8 + k * k * 3; vec4 w = cell(p * float(per) + 0.13 * vec2(fbmT(p * 16.0, 16, 2, s), fbmT(p * 16.0, 16, 2, s + 5)), per, s + 10 * k, 0.95);
    float e = w.y - w.x; float keep = step(0.25 + 0.1 * float(k == 3 ? 0 : 1), w.z); float v = (1.0 - exp(-e * 5.0)) * (0.95 - 0.19 * float(k)) * (0.75 + 0.25 * w.w) * keep;
    if (v > h) { h = v; id = w.w + float(k) * 0.37; } }
  return vec4(h);
}
vec4 soil(vec2 p){
  float id; float st = stones(p, 300, id).x; float f = fbmT(p * 5.0, 5, 6, 310);
  float peb = smoothstep(0.5, 0.8, st + f * 0.5) * 0.7;
  vec3 c = mix(vec3(0.085, 0.060, 0.038), vec3(0.14, 0.105, 0.068), sat(0.5 + f * 1.4)); c = mix(c, vec3(0.17, 0.155, 0.135) * (0.7 + 0.5 * fract(id * 7.3)), peb);
  return vec4(c, 0.4 + f * 0.5 + peb * 0.25);
}
// Broken stone: every cell is a flat face tilted its own way. Returns the
// height, how far the nearest joint is, and a number for the face.
vec3 facet(vec2 q, ivec2 per, int s, float tilt){
  ivec2 i = ivec2(floor(q)); vec2 f = fract(q); float a = 9.0, b = 9.0; vec3 best = vec3(0.0); vec2 at = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 r = r3(i + ivec2(x, y), per, s); vec2 d = f - vec2(x, y) - 0.1 - 0.8 * r.xy; float l = max(abs(d.x + d.y * 0.35), abs(d.y * 0.9 - d.x * 0.25)) * 0.6 + length(d) * 0.4;
    if (l < a) { b = a; a = l; best = r3(i + ivec2(x, y), per, s + 1); at = d; } else b = min(b, l);
  }
  return vec3(0.5 * best.z + dot(at, best.xy - 0.5) * tilt, b - a, best.z);
}
vec4 rock(vec2 p){
  vec2 w = vec2(fbmT(p * 4.0, 4, 5, 400), fbmT(p * 4.0, 4, 5, 410)); float big = fbmT(p * 3.0, 3, 6, 420), fine = fbmT(p * 40.0, 40, 5, 460);
  vec3 a1 = facet(p * vec2(4.0, 5.0) + w * 0.55, ivec2(4, 5), 440, 1.1), a2 = facet(p * vec2(11.0, 14.0) + w * 1.1 + a1.z * 3.0, ivec2(11, 14), 450, 1.0), a3 = facet(p * vec2(31.0, 37.0) + w * 2.2 + a2.z * 3.0, ivec2(31, 37), 455, 1.0);
  float crack = mix(1.0, smoothstep(0.0, 0.07, a1.y), step(0.3, a1.z)), crack2 = mix(1.0, smoothstep(0.0, 0.11, a2.y), step(0.45, a2.z));
  float worn = smoothstep(-0.25, 0.3, fbmT(p * 5.0, 5, 3, 465));
  float h = 0.16 + 0.34 * a1.x + 0.19 * a2.x * mix(0.5, 1.0, worn) + 0.075 * a3.x * worn + 0.42 * big + 0.13 * fine; h *= mix(0.80, 1.0, crack) * mix(0.92, 1.0, crack2);
  vec3 a = mix(vec3(0.128, 0.125, 0.120), vec3(0.232, 0.222, 0.205), sat(0.45 + big * 0.8 + 0.35 * (a1.z - 0.5) + 0.25 * (a2.z - 0.5)));
  a = mix(a, vec3(0.235, 0.19, 0.142), smoothstep(0.1, 0.5, fbmT(p * 4.0, 4, 5, 470)) * 0.45);
  a *= mix(0.55, 1.0, crack) * mix(0.8, 1.0, crack2) * (0.9 + 0.55 * fine);
  float lich = smoothstep(0.2, 0.34, fbmT(p * 11.0, 11, 5, 480)); a = mix(a, vec3(0.27, 0.27, 0.19), lich * 0.35);
  return vec4(a, h);
}
vec4 scree(vec2 p){
  float id; float st = stones(p, 500, id).x; float f = fbmT(p * 40.0, 40, 4, 510);
  vec3 c = mix(vec3(0.15, 0.148, 0.142), vec3(0.265, 0.25, 0.225), fract(id * 5.7)); c = mix(c, vec3(0.19, 0.14, 0.105), step(0.8, fract(id * 11.3)) * 0.6);
  c *= mix(0.22, 1.0, smoothstep(0.05, 0.5, st)) * (0.9 + 0.4 * f);
  return vec4(c, st * 0.95 + f * 0.04);
}
vec4 sandy(vec2 p){
  float w = fbmT(p * 3.0, 3, 4, 600); float r = sin((p.y * 11.0 + w * 2.6) * 6.2831853); r = pow(r * 0.5 + 0.5, 1.5);
  float g = gn(p * 220.0, 220, 610) * 0.5 + gn(p * 440.0, 440, 611) * 0.5; float peb = smoothstep(0.86, 1.0, 1.0 - cell(p * 17.0, 17, 620, 1.0).x * 1.6) * step(0.75, cell(p * 17.0, 17, 620, 1.0).z);
  vec3 c = mix(vec3(0.36, 0.285, 0.185), vec3(0.475, 0.395, 0.275), sat(0.5 + w + 0.2 * r)) * (0.9 + 0.3 * g); c = mix(c, vec3(0.5, 0.46, 0.4) * (0.6 + 0.5 * w), peb);
  return vec4(c, 0.3 + 0.28 * r + 0.07 * g + 0.25 * peb + 0.3 * w);
}
vec4 snowy(vec2 p){ float f = fbmT(p * 4.0, 4, 6, 700); float g = gn(p * 300.0, 300, 710); return vec4(vec3(0.80, 0.83, 0.87) * (0.95 + 0.08 * f + 0.04 * g), 0.5 + 0.5 * f + 0.04 * g); }
vec4 barkS(vec2 p){ vec2 w = 0.25 * vec2(fbmT(p * 8.0, 8, 3, 800), fbmT(p * 8.0, 8, 3, 801)); vec4 c = cell(p * vec2(12.0, 16.0) + w * 3.0, ivec2(12, 16), 810, 1.0); float e = smoothstep(0.0, 0.3, c.y - c.x); float f = fbmT(p * vec2(30.0, 14.0), ivec2(30, 14), 4, 820);
  return vec4(mix(vec3(0.05, 0.038, 0.03), mix(vec3(0.135, 0.1, 0.08), vec3(0.17, 0.145, 0.125), c.z), e) * (1.0 + 0.7 * f), e * (0.6 + 0.4 * c.z) + f * 0.2); }
vec4 barkP(vec2 p){ vec2 w = 0.3 * vec2(fbmT(p * 5.0, 5, 4, 830), fbmT(p * 5.0, 5, 4, 831)); vec4 c = cell(p * vec2(7.0, 5.0) + w * 2.5, ivec2(7, 5), 840, 1.0); float e = smoothstep(0.03, 0.4, c.y - c.x); float f = fbmT(p * 30.0, 30, 4, 850);
  return vec4(mix(vec3(0.062, 0.04, 0.029), mix(vec3(0.19, 0.108, 0.066), vec3(0.24, 0.15, 0.1), c.z), e) * (1.0 + 0.6 * f), e * 0.8 + 0.2 * f + 0.1 * c.z); }
vec4 barkO(vec2 p){ vec2 w = 0.5 * vec2(fbmT(p * 6.0, 6, 4, 860), fbmT(p * 6.0, 6, 3, 861)); vec4 k = cell(vec2(p.x * 23.0, p.y * 6.0) + w * 2.6, ivec2(23, 6), 870, 1.0), k2 = cell(vec2(p.x * 40.0, p.y * 17.0) + w * 5.0, ivec2(40, 17), 871, 1.0); float f = fbmT(p * vec2(48.0, 24.0), ivec2(48, 24), 4, 880), b = fbmT(p * vec2(9.0, 3.0), ivec2(9, 3), 4, 885); float h = smoothstep(0.0, 0.6, k.y - k.x + b * 0.25) * (0.7 + 0.3 * smoothstep(0.0, 0.4, k2.y - k2.x)) + 0.25 * f;
  vec3 c = mix(vec3(0.05, 0.041, 0.033), mix(vec3(0.098, 0.083, 0.067), vec3(0.128, 0.112, 0.093), k.z), sat(h * 1.15)) * (1.0 + 0.7 * f + 0.4 * b); c = mix(c, vec3(0.085, 0.105, 0.04), smoothstep(0.1, 0.45, fbmT(p * 4.0, 4, 4, 890)) * 0.5 * sat(h)); return vec4(c, h); }
vec4 barkB(vec2 p){ float f = fbmT(p * vec2(4.0, 20.0), ivec2(4, 20), 5, 900); float l = 0.0;
  for (int k = 0; k < 2; k++) { int per = k == 0 ? 6 : 14; vec2 q = p * vec2(float(per), float(per) * 4.0); ivec2 i = ivec2(floor(q)); vec2 g = fract(q); vec3 r = r3(i, ivec2(per, per * 4), 910 + k); float w = 0.2 + 0.28 * r.x; vec2 d = g - vec2(0.5); l = max(l, step(0.55, r.z) * smoothstep(0.22, 0.05, abs(d.y) + 0.06 * f) * smoothstep(w, w * 0.7, abs(d.x))); }
  float scar = smoothstep(0.30, 0.42, fbmT(p * vec2(3.0, 5.0), ivec2(3, 5), 4, 930));
  vec3 c = vec3(0.60, 0.575, 0.52) * (0.92 + 0.25 * f); c = mix(c, vec3(0.06, 0.05, 0.045), sat(l * 0.9 + scar)); return vec4(c, 0.6 + 0.2 * f - 0.3 * l + 0.25 * scar * f); }
void main(){ vec2 p = vUv;
  if (uLayer == 0) o = turf(p); else if (uLayer == 1) o = litter(p); else if (uLayer == 2) o = soil(p); else if (uLayer == 3) o = rock(p);
  else if (uLayer == 4) o = scree(p); else if (uLayer == 5) o = sandy(p); else if (uLayer == 6) o = snowy(p); else if (uLayer == 7) o = barkS(p);
  else if (uLayer == 8) o = barkP(p); else if (uLayer == 9) o = barkO(p); else o = barkB(p);
}`;

const FINISH = `
in vec2 vUv; layout(location = 0) out vec4 oCol; layout(location = 1) out vec4 oNrm;
uniform sampler2D tSrc; uniform float uRelief;
float H(ivec2 p){ ivec2 s = textureSize(tSrc, 0); return texelFetch(tSrc, (p + s) % s, 0).a; }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); int s = textureSize(tSrc, 0).x; float k = float(s) / 512.0; int e = max(1, s / 512);
  float gx = (H(p + ivec2(e, 0)) - H(p - ivec2(e, 0))) + 0.5 * (H(p + ivec2(e, e)) - H(p + ivec2(-e, e)) + H(p + ivec2(e, -e)) - H(p - ivec2(e, e)));
  float gy = (H(p + ivec2(0, e)) - H(p - ivec2(0, e))) + 0.5 * (H(p + ivec2(e, e)) - H(p + ivec2(e, -e)) + H(p + ivec2(-e, e)) - H(p - ivec2(e, e)));
  float h = H(p), ao = 0.0;
  for (int i = 0; i < 16; i++) { float a = float(i) * 2.4, r = (2.0 + float(i) * 1.3) * k; ao += max(0.0, H(p + ivec2(vec2(cos(a), sin(a)) * r)) - h) ; }
  vec3 n = normalize(vec3(-vec2(gx, gy) * uRelief * 1.6, 1.0));
  oCol = vec4(sqrt(sat(texelFetch(tSrc, p, 0).rgb)), sat(h));
  oNrm = vec4(n.xy * 0.5 + 0.5, sat(1.0 - ao / 16.0 * (1.2 + uRelief)), 1.0);
}`;

/** General purpose tiling noise: r smooth, g billowy, b cells, a fine. */
const MIXED = NOISE + `
in vec2 vUv; out vec4 o;
void main(){ o = vec4(0.5 + 0.75 * fbmT(vUv * 5.0, 5, 6, 1), ridgeT(vUv * 4.0, 4, 5, 20), cell(vUv * 9.0, 9, 40, 1.0).x, 0.5 + 0.7 * fbmT(vUv * 32.0, 32, 3, 60)); }`;

/** Slopes of a tiling patch of open water, as the sum of many small waves. */
const RIPPLES = `
in vec2 vUv; out vec4 o;
void main(){
  vec2 g = vec2(0.0); float h = 0.0;
  for (int i = 0; i < 56; i++) {
    float f = float(i); float a = (h11(uint(i) + 7u) - 0.5) * 3.9; float k = 2.0 + floor(pow(h11(uint(i) + 91u), 1.9) * 42.0);
    vec2 d = floor(vec2(cos(a), sin(a)) * k + 0.5); float l = max(length(d), 1.0); float amp = pow(l, -1.45);
    float ph = dot(d, vUv) * 2.0 * PI + h11(uint(i) + 300u) * 6.283;
    float s = sin(ph); float e = exp(s * 1.2 - 1.2);
    h += amp * e; g += amp * e * 1.2 * cos(ph) * d;
  }
  o = vec4(g * 0.16, h * 0.4, 1.0);
}`;

export function makeMaterials(g, size) {
  const gl = g.gl;
  const paint = g.quad("ground paint", PAINT), finish = g.quad("ground finish", FINISH);
  const mixed = g.quad("mixed noise", MIXED), ripples = g.quad("ripples", RIPPLES);
  const col = g.texture({ w: size, h: size, d: LAYERS.length, target: "array", fmt: "rgba8", mips: true, wrap: true, aniso: 8 });
  const nrm = g.texture({ w: size, h: size, d: LAYERS.length, target: "array", fmt: "rgba8", mips: true, wrap: true, aniso: 4 });
  const noise = g.texture({ w: 256, h: 256, fmt: "rgba8", mips: true, wrap: true });
  const ripple = g.texture({ w: 512, h: 512, fmt: "rgba16f", mips: true, wrap: true, aniso: 8 });
  return {
    col, nrm, noise, ripple,
    steps: LAYERS.map((_, i) => () => {
      if (i === 0) {
        g.blit(mixed, g.target([noise])); g.mipmap(noise);
        g.blit(ripples, g.target([ripple])); g.mipmap(ripple);
      }
      const tmp = g.texture({ w: size, h: size, fmt: "rgba16f", linear: false, wrap: true });
      const t0 = g.target([tmp]), t1 = g.target([[col, i], [nrm, i]]);
      g.blit(paint, t0, { uLayer: i });
      g.blit(finish, t1, { tSrc: tmp, uRelief: RELIEF[i] });
      g.free(t0, t1, tmp);
      if (i === LAYERS.length - 1) { g.mipmap(col); g.mipmap(nrm); }
      gl.flush();
    }),
  };
}

/** A tiling patch of small bumps, kept on the CPU too so that feet, trunks
 * and stones rest on exactly the ground that is drawn. */
export function makeMicro(seed) {
  const n = 256, { noise } = makeNoise(seed + 99), d = new Float32Array(n * n);
  const r = rng(seed + 5);
  const o = r() * 50;
  const tile = (x, y, per) => {
    // Blend four offset copies so that the edges meet.
    const s = per / n, u = x / n, v = y / n, a = x * s, b = y * s;
    return noise(a + o, b) * (1 - u) * (1 - v) + noise(a - per + o, b) * u * (1 - v) + noise(a + o, b - per) * (1 - u) * v + noise(a - per + o, b - per) * u * v;
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = tile(x, y, 11), b = tile(x, y, 27), c = tile(x, y, 61);
    d[y * n + x] = a * 0.9 + (0.5 - Math.abs(b)) * 0.7 + c * 0.3 - 0.2;
  }
  return d;
}
