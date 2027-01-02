// The air: scattered sunlight (after Hillaire 2020), the haze between you and
// the mountains, volumetric clouds and their shadows, stars and the moon.
import { GROUND, LIGHTING, NOISE } from "./common.js";

const AIR = `
#define RG 6360.0
#define RT 6460.0
const vec3 RAY = vec3(5.802, 13.558, 33.1) * 1e-3;
const float MIE_S = 3.996e-3, MIE_A = 4.4e-3;
const vec3 OZO = vec3(0.650, 1.881, 0.085) * 1e-3;
void medium(float h, out vec3 ray, out float mie, out vec3 ext){
  float r = exp(-h / 8.0), m = exp(-h / 1.2) * uMisc.w, o = max(0.0, 1.0 - abs(h - 25.0) / 15.0);
  ray = RAY * r; mie = MIE_S * m; ext = ray + (MIE_S + MIE_A * 0.35) * m + OZO * o;
}
float toTop(float r, float mu, float R){ float d = r * r * (mu * mu - 1.0) + R * R; return max(0.0, -r * mu + sqrt(max(d, 0.0))); }
float toGround(float r, float mu){ float d = r * r * (mu * mu - 1.0) + RG * RG; if (d < 0.0 || mu > 0.0) return -1.0; return -r * mu - sqrt(d); }
vec2 transUv(float r, float mu){
  float H = sqrt(RT * RT - RG * RG), rho = sqrt(max(r * r - RG * RG, 0.0)), d = toTop(r, mu, RT);
  float a = RT - r, b = rho + H; return vec2((d - a) / (b - a), rho / H);
}
float phaseR(float c){ return 3.0 / (16.0 * PI) * (1.0 + c * c); }
float hg(float c, float g){ float g2 = g * g; return (1.0 - g2) / (4.0 * PI * pow(1.0 + g2 - 2.0 * g * c, 1.5)); }
float phaseM(float c){ return mix(hg(c, 0.8), hg(c, 0.2), 0.35); }
`;
const SUN_E = 20;

/** Looks up the sky in a direction. */
export const SKYFN = `
uniform sampler2D tSky;
vec3 skyAt(vec3 d){
  float r = 6360.0 + max(uCam.y, 2.0) * 0.001 + 0.0005;
  float cb = sqrt(r * r - 6360.0 * 6360.0) / r, beta = acos(cb), zh = PI - beta, vz = acos(clamp(d.y, -1.0, 1.0)), v;
  if (vz < zh) { float c = sqrt(max(0.0, 1.0 - vz / zh)); v = (1.0 - c) * 0.5; } else v = sqrt(max(0.0, (vz - zh) / beta)) * 0.5 + 0.5;
  vec2 a = normalize(d.xz + 1e-5), s = normalize(uSun.xz + 1e-5);
  float u = sqrt(sat(0.5 - 0.5 * dot(a, s)));
  v = v < 0.5 ? min(v, 0.5 - 0.6 / 128.0) : max(v, 0.5 + 0.6 / 128.0);
  return texture(tSky, vec2(u * (191.0 / 192.0) + 0.5 / 192.0, v)).rgb;
}
vec3 nightSky(vec3 d){
  float n = uMisc2.x; if (n <= 0.0) return vec3(0.0);
  float up = sat(d.y * 1.2 + 0.1);
  vec3 c = mix(vec3(0.0085, 0.0115, 0.019), vec3(0.0035, 0.0056, 0.0125), up);
  float m = sat(dot(d, uMoon.xyz)); c += vec3(0.011, 0.014, 0.02) * pow(m, 9.0) * uMoon.w + vec3(0.03, 0.035, 0.045) * pow(m, 180.0) * uMoon.w;
  return c * n;
}`;

const TRANS = AIR + `in vec2 vUv; out vec4 o;
void main(){ float H = sqrt(RT * RT - RG * RG), rho = H * vUv.y, r = sqrt(rho * rho + RG * RG), a = RT - r, b = rho + H, d = a + vUv.x * (b - a);
  float mu = d == 0.0 ? 1.0 : clamp((H * H - rho * rho - d * d) / (2.0 * r * d), -1.0, 1.0); vec3 t = vec3(0.0);
  for (int i = 0; i < 40; i++) { float s = (float(i) + 0.5) / 40.0 * d; vec3 ray, e; float m; medium(sqrt(r * r + s * s + 2.0 * r * s * mu) - RG, ray, m, e); t += e; }
  o = vec4(exp(-t * d / 40.0), 1.0); }`;

const MULTI = AIR + `in vec2 vUv; out vec4 o; uniform sampler2D tTrans;
void main(){ float mus = vUv.x * 2.0 - 1.0, r = RG + 0.01 + vUv.y * (RT - RG - 0.02); vec3 sun = vec3(sqrt(1.0 - mus * mus), mus, 0.0), L = vec3(0.0), F = vec3(0.0);
  for (int i = 0; i < 64; i++) { float a = float(i) * 2.399963, y = 1.0 - 2.0 * (float(i) + 0.5) / 64.0, q = sqrt(1.0 - y * y); vec3 d = vec3(cos(a) * q, y, sin(a) * q);
    float g = toGround(r, y), len = g > 0.0 ? g : toTop(r, y, RT); vec3 T = vec3(1.0);
    for (int k = 0; k < 20; k++) { float s = (float(k) + 0.5) / 20.0 * len; vec3 p = vec3(0.0, r, 0.0) + d * s; float pr = length(p); vec3 ray, e; float m; medium(pr - RG, ray, m, e);
      vec3 st = exp(-e * len / 20.0), sc = ray + m, sunT = texture(tTrans, transUv(pr, dot(p / pr, sun))).rgb * (toGround(pr, dot(p / pr, sun)) > 0.0 ? 0.0 : 1.0);
      vec3 in1 = (1.0 - st) / max(e, 1e-7); L += T * sc * sunT * in1 / (4.0 * PI); F += T * sc * in1; T *= st; }
    if (g > 0.0) { vec3 p = vec3(0.0, r, 0.0) + d * g; float c = dot(normalize(p), sun); L += T * texture(tTrans, transUv(RG, c)).rgb * sat(c) * 0.2 / PI; } }
  L /= 64.0; F /= 64.0; o = vec4(L / (1.0 - F), 1.0); }`;

const SCATTER = AIR + `uniform sampler2D tTrans, tMulti;
vec3 inscatter(vec3 p, vec3 sun, float cs, float shade, out vec3 ext){
  float r = length(p), h = max(r - RG, 0.0), c = dot(p / r, sun); vec3 ray; float m; medium(h, ray, m, ext);
  vec3 T = texture(tTrans, transUv(r, c)).rgb * smoothstep(-0.004, 0.004, c + sqrt(max(0.0, 1.0 - RG * RG / (r * r))));
  vec3 ms = texture(tMulti, vec2(c * 0.5 + 0.5, h / (RT - RG))).rgb;
  return (T * shade * (ray * phaseR(cs) + m * phaseM(cs)) + ms * (ray + m)) * ${SUN_E}.0;
}`;

const SKYVIEW = SCATTER + `in vec2 vUv; out vec4 o;
void main(){ float r = RG + max(uCam.y, 2.0) * 0.001 + 0.0005, cb = sqrt(r * r - RG * RG) / r, beta = acos(cb), zh = PI - beta, vz; vec2 uv = vec2((vUv.x - 0.5 / 192.0) * (192.0 / 191.0), vUv.y);
  if (uv.y < 0.5) { float c = 1.0 - 2.0 * uv.y; vz = zh * (1.0 - c * c); } else { float c = 2.0 * uv.y - 1.0; vz = zh + beta * c * c; }
  float ca = 1.0 - 2.0 * uv.x * uv.x, sa = sqrt(max(0.0, 1.0 - ca * ca)); vec3 d = vec3(sin(vz) * ca, cos(vz), sin(vz) * sa);
  float se = uSun.y; vec3 sun = vec3(sqrt(max(0.0, 1.0 - se * se)), se, 0.0); float cs = dot(d, sun), g = toGround(r, d.y), len = g > 0.0 ? g : toTop(r, d.y, RT); vec3 T = vec3(1.0), L = vec3(0.0);
  for (int i = 0; i < 36; i++) { float a = float(i) / 36.0, b = float(i + 1) / 36.0; a *= a; b *= b; float s = (a + (b - a) * 0.3) * len, ds = (b - a) * len; vec3 e, S = inscatter(vec3(0.0, r, 0.0) + d * s, sun, cs, 1.0, e), st = exp(-e * ds); L += T * S * (1.0 - st) / max(e, 1e-7); T *= st; }
  o = vec4(L, 1.0); }`;

// Haze between the eye and each depth, with valley mist and the shadows that
// mountains throw through it.
const VOLUME = SCATTER + GROUND + `
in vec2 vUv; out vec4 o; uniform float uSlice; uniform sampler2D tReach, tCloudShadow, tIrr;
void main(){
  float w = uSlice / 31.0, far = w * w * 14000.0; vec3 dir = normalize(worldAt(vUv, 1.0) - uCam.xyz); int n = 4 + int(uSlice * 0.6);
  vec3 T = vec3(1.0), L = vec3(0.0); float cs = dot(dir, uSun.xyz), cl = dot(dir, uLight.xyz);
  vec3 amb = texture(tIrr, vec2(0.5, 0.02)).rgb / PI;
  float j = ign(gl_FragCoord.xy + uSlice * 7.0);
  for (int i = 0; i < n; i++) {
    float a = float(i) / float(n), b = float(i + 1) / float(n); a *= a; b *= b; float s = mix(a, b, j) * far, ds = (b - a) * far; vec3 p = uCam.xyz + dir * s;
    float lit = smoothstep(-20.0, 40.0, p.y - texture(tReach, p.xz / SIZE + 0.5).r);
    vec3 e, S = inscatter(vec3(0.0, RG + max(p.y, 1.0) * 0.001, 0.0), uSun.xyz, cs, mix(0.35, 1.0, lit), e);
    // A little more haze than real air, so that a 6 km island feels wide.
    S *= 2.1; e *= 2.1;
    float g = max(textureLod(tHeight, p.xz / SIZE + 0.5, 0.0).r, 0.0), low = exp(-max(p.y - g * 0.75, 0.0) / 26.0) * exp(-max(p.y, 0.0) / 190.0);
    float m = uMisc.z * low * 9.0;
    S += m * (amb * 1.0 + uLightCol.rgb * lit * mix(hg(cl, 0.72), 0.08, 0.45) * 0.85); e += m;
    vec3 st = exp(-e * ds * 0.001); L += T * S * (1.0 - st) / max(e, 1e-7); T *= st;
  }
  o = vec4(L, dot(T, vec3(0.333)));
}`;

// Light falling on a surface from the whole sky, by direction.
const IRRADIANCE = SKYFN + `
in vec2 vUv; out vec4 o;
void main(){
  float th = vUv.y * PI, ph = (vUv.x - 0.5) * 2.0 * PI; vec3 n = vec3(sin(th) * cos(ph), cos(th), sin(th) * sin(ph));
  vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0.0, 1.0, 0.0)) : cross(n, vec3(1.0, 0.0, 0.0))), b = cross(n, t), s = vec3(0.0);
  vec3 ground = (uLightCol.rgb * max(uLight.y, 0.0) + skyAt(vec3(0.0, 1.0, 0.0)) * PI) * vec3(0.085, 0.09, 0.055) / PI;
  float cov = uMisc.y; vec3 cloud = (uLightCol.rgb * (0.12 + 0.25 * max(uLight.y, 0.0)) + skyAt(vec3(0.0, 1.0, 0.0)) * 1.4) * 0.6;
  for (int i = 0; i < 72; i++) { float u = (float(i) + 0.5) / 72.0, a = float(i) * 2.399963, r = sqrt(u); vec3 d = t * cos(a) * r + b * sin(a) * r + n * sqrt(1.0 - u);
    if (d.y > 0.0) { vec3 k = min(skyAt(d), vec3(30.0)) + nightSky(d); s += mix(k, cloud, cov * 0.62 * smoothstep(0.0, 0.25, d.y)); } else s += ground; }
  o = vec4(s / 72.0 * PI, 1.0);
}`;

const REACH = GROUND + `in vec2 vUv; out vec4 o;
void main(){ vec2 xz = (vUv - 0.5) * SIZE, d = normalize(uLight.xz + 1e-5); float k = uLight.y / max(length(uLight.xz), 1e-3), s = -100.0, t = 10.0 + 6.0 * h21(gl_FragCoord.xy);
  for (int i = 0; i < 84; i++) { vec2 p = xz + d * t; if (any(greaterThan(abs(p), vec2(SIZE * 0.5)))) break; float h = i < 20 ? baseHeight(p) : texelFetch(tHeight, clamp(ivec2((p / SIZE + 0.5) * 2048.0), ivec2(0), ivec2(2047)), 0).r; s = max(s, h - t * k); if (1000.0 - t * k < s) break; t = t * 1.045 + 5.0; }
  o = vec4(s); }`;

const SHAPE = NOISE + `in vec2 vUv; out vec4 o; uniform float uZ; uniform int uPer;
float g3(vec3 p, int per, int s){ ivec3 i = ivec3(floor(p)); vec3 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); float v[8];
  for (int k = 0; k < 8; k++) { ivec3 c = ivec3(k & 1, (k >> 1) & 1, k >> 2); uvec3 h = pcg(uvec3((i + c) % per) + uvec3(s * 131)); vec3 d = normalize(vec3(h) / 2147483647.5 - 1.0); v[k] = dot(d, f - vec3(c)); }
  return mix(mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y), mix(mix(v[4], v[5], u.x), mix(v[6], v[7], u.x), u.y), u.z); }
float w3(vec3 p, int per, int s){ ivec3 i = ivec3(floor(p)); vec3 f = fract(p); float m = 1.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec3 c = ivec3(x, y, z); vec3 h = vec3(pcg(uvec3((i + c + per) % per) + uvec3(s * 57))) / 4294967295.0; vec3 d = vec3(c) + h - f; m = min(m, dot(d, d)); }
  return 1.0 - sqrt(m); }
void main(){ vec3 p = vec3(vUv, uZ); float a = 0.0, k = 1.0; int per = uPer; for (int i = 0; i < 4; i++) { a += k * g3(p * float(per), per, i); k *= 0.5; per *= 2; }
  float w1 = w3(p * float(uPer), uPer, 11), w2 = w3(p * float(uPer * 2), uPer * 2, 12), w4 = w3(p * float(uPer * 4), uPer * 4, 13);
  float wf = w1 * 0.625 + w2 * 0.25 + w4 * 0.125, pn = sat(0.5 + a * 0.9); o = vec4(sat((pn - (1.0 - wf) * 0.0) * 0.45 + wf * 0.62), w1, w2, w4); }`;

const WEATHER = NOISE + `in vec2 vUv; out vec4 o;
void main(){ float a = fbmT(vUv * 5.0, 5, 5, 3), b = fbmT(vUv * 3.0, 3, 3, 40), c = cell(vUv * 9.0, 9, 9, 1.0).x; o = vec4(sat(0.5 + a * 0.95 + (0.45 - c) * 0.35), sat(0.5 + b * 1.2), sat(0.5 + fbmT(vUv * 14.0, 14, 4, 77)), 1.0); }`;

export const CLOUD_BASE = 1500, CLOUD_TOP = 2900;
const CLOUD = `
uniform sampler3D tShape; uniform sampler2D tWeather;
#define CB 1500.0
#define CT 2900.0
float cloudDensity(vec3 p, float alt, float lod){
  float h = (alt - CB) / (CT - CB); if (h < 0.0 || h > 1.0) return 0.0;
  vec2 q = p.xz + uWind.xy * uMisc2.w;
  vec4 w = textureLod(tWeather, q / 26000.0, 0.0);
  float cov = sat((w.r - 0.5) * 1.5 - 0.18 + uMisc.y * 1.12), top = mix(0.38, 1.0, w.g * w.g);
  float shape = smoothstep(0.0, 0.07, h) * (1.0 - smoothstep(top * 0.55, top, h));
  cov *= shape; if (cov < 0.02) return 0.0;
  vec3 s = vec3(q.x, alt * 1.15 - uWind.w * 0.25, q.y) + vec3(uWind.x, 0.0, uWind.y) * h * 420.0;
  vec4 n = textureLod(tShape, s / 5200.0, lod);
  float b = sat((n.r - (1.0 - cov)) / max(cov, 0.05));
  if (b <= 0.0) return 0.0;
  if (lod < 2.5) { vec4 d = textureLod(tShape, s / 1130.0, lod); float e = d.g * 0.5 + d.b * 0.33 + d.a * 0.17; b = sat((b - mix(1.0 - e, e, sat(h * 6.0)) * 0.34 * (1.0 - b)) / 0.9); }
  return b * mix(0.5, 1.15, h);
}`;

const CLOUDS = AIR + SKYFN + CLOUD + `in vec2 vUv; out vec4 o; uniform sampler2D tIrr, tDepth; uniform vec2 uOff;
void main(){
  vec2 uv = vUv + uOff; vec3 d = normalize(worldAt(uv, 1.0) - uCam.xyz); o = vec4(0.0, 0.0, 0.0, 1.0);
  // Skip what the land hides, allowing for the coarse grid.
  vec2 e = 1.5 / vec2(textureSize(tDepth, 0)) * 4.0; float far = 0.0; for (int i = 0; i < 4; i++) far = max(far, textureLod(tDepth, uv + (vec2(i & 1, i >> 1) - 0.5) * e * 2.0, 0.0).r);
  if (far < 1.0 || d.y < -0.015) return;
  float a = (1.0 - d.y * d.y) / (2.0 * 6360000.0), y = uCam.y;
  float t0 = 2.0 * (CB - y) / (d.y + sqrt(max(d.y * d.y + 4.0 * a * (CB - y), 0.0))), t1 = 2.0 * (CT - y) / (d.y + sqrt(max(d.y * d.y + 4.0 * a * (CT - y), 0.0)));
  if (t0 > 60000.0) return; t1 = min(t1, t0 + 9000.0);
  int N = int(mix(44.0, 30.0, sat(d.y * 2.0))); float ds = (t1 - t0) / float(N), t = t0 + ds * ign(gl_FragCoord.xy), T = 1.0, dist = 0.0, wsum = 0.0; vec3 L = vec3(0.0);
  float c = dot(d, uLight.xyz); vec3 up = texture(tIrr, vec2(0.5, 0.02)).rgb / PI, dn = texture(tIrr, vec2(0.5, 0.98)).rgb / PI; float lod = clamp(log2(ds / 160.0), 0.0, 2.0);
  for (int i = 0; i < N && T > 0.02; i++, t += ds) {
    vec3 p = uCam.xyz + d * t; float alt = p.y + a * t * t, den = cloudDensity(p, alt, lod); if (den <= 0.002) continue;
    float tau = 0.0, st = 38.0, lt = 0.0; for (int k = 0; k < 5; k++) { lt += st; vec3 q = p + uLight.xyz * lt; tau += cloudDensity(q, alt + uLight.y * lt, lod + 0.5 * float(k)) * st; st *= 1.75; }
    tau *= 0.030; float h = (alt - CB) / (CT - CB); vec3 S = vec3(0.0); float ka = 1.0, kb = 1.0, kg = 1.0;
    for (int k = 0; k < 3; k++) { S += uLightCol.rgb * kb * exp(-tau * ka) * mix(hg(c, 0.78 * kg), hg(c, -0.22 * kg), 0.42); ka *= 0.32; kb *= 0.58; kg *= 0.5; }
    S *= 1.55 * mix(1.0, 1.0 - exp(-den * 9.0), 0.45);
    S += mix(dn * 1.1 + up * 0.28, up * 1.05, smoothstep(0.0, 0.85, h)) * (0.45 + 0.4 * h);
    float sg = den * 0.030, tr = exp(-sg * ds); L += T * S * (1.0 - tr); dist += t * T * (1.0 - tr); wsum += T * (1.0 - tr); T *= tr;
  }
  if (wsum > 0.0) { float f = exp(-max(dist / wsum - 2500.0, 0.0) / 19000.0); vec3 k = skyAt(normalize(vec3(d.x, max(d.y, 0.01), d.z))) + nightSky(d); L = mix(k * (1.0 - T), L, f); }
  o = vec4(L, T);
}`;

// Fills in a finer picture from one traced pixel in four per frame.
const CLOUD_MERGE = `in vec2 vUv; out vec4 o; uniform sampler2D tNow, tOld; uniform float uReset; uniform vec2 uCell;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 now = texture(tNow, vUv);
  vec3 w = worldAt(vUv, 1.0); vec4 q = uPrevViewProj * vec4(uCam.xyz + normalize(w - uCam.xyz) * 50000.0, 1.0); vec2 u = q.xy / q.w * 0.5 + 0.5;
  bool mine = (p.x & 1) == int(uCell.x) && (p.y & 1) == int(uCell.y); vec4 here = mine ? texelFetch(tNow, p / 2, 0) : now;
  if (uReset > 0.5 || any(lessThan(u, vec2(0.0))) || any(greaterThan(u, vec2(1.0)))) { o = now; return; }
  vec4 old = texture(tOld, u), lo = vec4(1e9), hi = vec4(-1e9); ivec2 s = textureSize(tNow, 0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec4 c = texelFetch(tNow, clamp(p / 2 + ivec2(x, y), ivec2(0), s - 1), 0); lo = min(lo, c); hi = max(hi, c); }
  vec4 pad = (hi - lo) * 0.3 + 0.01; old = clamp(old, lo - pad, hi + pad); o = mix(old, here, mine ? 0.22 : 0.03);
}`;

const CLOUD_SHADOW = CLOUD + `in vec2 vUv; out vec4 o;
void main(){ vec2 xz = uCam.xz + (vUv - 0.5) * 12000.0; vec3 L = uLight.xyz; float k = 1.0 / max(L.y, 0.12), t = 0.0; for (int i = 0; i < 7; i++) { float h = (float(i) + 0.5) / 7.0 * (CT - CB); t += cloudDensity(vec3(xz.x + L.x * k * h, 0.0, xz.y + L.z * k * h), CB + h, 1.0); }
  o = vec4(mix(0.07, 1.0, exp(-t * (CT - CB) / 7.0 * min(k, 2.0) * 0.011))); }`;

/** Everything beyond the land, for the compose pass. */
export const HEAVENS = SKYFN + `
uniform sampler2D tClouds, tNoise2;
vec3 stars(vec3 d){
  float n = uMisc2.x; if (n < 0.05 || d.y < 0.0) return vec3(0.0);
  float a = uCam.w * 0.00002; d.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * d.xz;
  vec3 q = abs(d); vec2 p; float f; if (q.y > q.x && q.y > q.z) { p = d.xz / q.y; f = 1.0; } else if (q.x > q.z) { p = d.zy / q.x; f = 9.0; } else { p = d.xy / q.z; f = 17.0; }
  p *= 120.0; vec4 h = h24(floor(p) + f * 977.0); vec2 c = fract(p) - 0.5 - (h.xy - 0.5) * 0.7; float s = pow(h.z, 46.0) * 1.0 + step(0.86, h.z) * 0.011;
  float tw = 0.8 + 0.2 * sin(uCam.w * (2.0 + 5.0 * h.w) + h.x * 40.0);
  float band = exp(-sq(dot(d, normalize(vec3(0.5, 0.35, -0.8)))) * 14.0);
  vec3 milky = vec3(0.0042, 0.0045, 0.006) * band * (0.4 + texture(tNoise2, d.xz / (1.2 + d.y)).g);
  return (s * exp(-dot(c, c) * 90.0) * mix(vec3(1.0, 0.82, 0.66), vec3(0.75, 0.86, 1.0), h.w) * tw + milky) * smoothstep(0.0, 0.2, d.y) * n;
}
vec3 heavens(vec3 d, vec2 uv, bool disc){
  vec3 c = skyAt(d) + nightSky(d) + stars(d);
  if (disc && d.y > -0.01) {
    float m = dot(d, uSun.xyz), r = acos(clamp(m, -1.0, 1.0)); float limb = smoothstep(0.0066, 0.0056, r);
    c += limb * min(uLightCol.rgb * (1.0 - uLightCol.a) * 260.0, vec3(900.0)) * (0.55 + 0.45 * sqrt(max(0.0, 1.0 - sq(r / 0.0066))));
    float mr = acos(clamp(dot(d, uMoon.xyz), -1.0, 1.0));
    if (mr < 0.012 && uMoon.w > 0.0) {
      vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), uMoon.xyz)), y = cross(uMoon.xyz, x); vec2 k = vec2(dot(d, x), dot(d, y)) / 0.0105; float q = dot(k, k);
      if (q < 1.0) { vec3 n = vec3(k, sqrt(1.0 - q)); float lit = sat(dot(n, normalize(vec3(0.55, 0.25, 0.75))) * 1.3), sea = texture(tNoise2, k * 0.17 + 0.31).r; c = mix(c, vec3(0.5, 0.49, 0.46) * lit * mix(0.5, 1.1, smoothstep(0.35, 0.6, sea)) * (0.25 + 0.75 * uMisc2.x), smoothstep(1.0, 0.9, q)); }
    }
  }
  if (d.y > 0.02) { // high thin cloud
    vec2 p = (uCam.xz + d.xz / d.y * 7500.0) / 30000.0 + uWind.xy * uMisc2.w / 90000.0; vec2 w = uWind.xy; p = vec2(dot(p, w) * 0.35, dot(p, vec2(-w.y, w.x)));
    float n = texture(tNoise2, p * 1.3).r * 0.6 + texture(tNoise2, p * 4.1 + 0.3).r * 0.3 + texture(tNoise2, p * vec2(7.0, 15.0)).a * 0.12; float a = smoothstep(0.5, 0.85, n + uMisc.y * 0.12) * 0.42 * smoothstep(0.02, 0.25, d.y);
    float g = dot(d, uLight.xyz); c = mix(c, uLightCol.rgb * (0.055 + 0.16 * pow(sat(g), 12.0)) + c * 0.8, a);
  }
  vec4 k = texture(tClouds, uv); return c * k.a + k.rgb;
}`;

export class Sky {
  constructor(g, noise, height, grad, micro, quality) {
    this.g = g;
    this.q = quality;
    const tx = (w, h, fmt = "rgba16f", extra = {}) => { const t = g.texture({ w, h, fmt, ...extra }); t.rt = g.target([t]); return t; };
    this.tx = tx;
    this.trans = tx(256, 64); this.multi = tx(32, 32); this.view = tx(192, 128); this.irr = tx(32, 16, "rgba16f", { wrapS: true });
    this.air = g.texture({ w: 32, h: 32, d: 32, target: "3d", fmt: "rgba16f" });
    this.airT = Array.from({ length: 32 }, (_, i) => g.target([[this.air, i]]));
    this.reach = tx(1024, 1024, "r16f");
    this.shadow = tx(256, 256, "r8");
    this.weather = tx(512, 512, "rgba8", { wrap: true });
    const n = quality.cloudNoise;
    this.shape = g.texture({ w: n, h: n, d: n, target: "3d", fmt: "rgba8", mips: true, wrap: true });
    this.noise = noise;
    this.ground = { tHeight: height, tGrad: grad, tMicro: micro };
    this.p = {
      trans: g.quad("transmittance", TRANS), multi: g.quad("multiple scattering", MULTI), view: g.quad("sky view", SKYVIEW), volume: g.quad("air volume", VOLUME),
      irr: g.quad("irradiance", IRRADIANCE), reach: g.quad("mountain shadow", REACH), shape: g.quad("cloud shape", SHAPE), weather: g.quad("weather", WEATHER),
      clouds: g.quad("clouds", CLOUDS), merge: g.quad("cloud merge", CLOUD_MERGE), cshadow: g.quad("cloud shadow", CLOUD_SHADOW),
    };
    this.last = [9, 9, 9];
    this.haze = -1;
  }
  bake(slice) {
    const g = this.g, n = this.shape.d;
    const t = g.target([[this.shape, slice]]);
    g.blit(this.p.shape, t, { uZ: (slice + 0.5) / n, uPer: 4 });
    g.free(t);
    if (slice === n - 1) { g.mipmap(this.shape); g.blit(this.p.weather, this.weather.rt); }
  }
  resize(w, h) {
    const g = this.g;
    if (this.c0) g.free(this.c0.rt, this.c0, this.c1.rt, this.c1, this.c2.rt, this.c2);
    const k = this.q.cloudScale, a = Math.ceil(w * k / 2) , b = Math.ceil(h * k / 2);
    this.c0 = this.tx(a, b); this.c1 = this.tx(a * 2, b * 2); this.c2 = this.tx(a * 2, b * 2);
    this.reset = true;
  }
  /** Small tables that depend on the sun and on where the eye is. */
  update(light, haze) {
    const g = this.g, p = this.p;
    if (haze !== this.haze) { this.haze = haze; g.blit(p.trans, this.trans.rt); g.blit(p.multi, this.multi.rt, { tTrans: this.trans }); }
    const base = { tTrans: this.trans, tMulti: this.multi };
    g.blit(p.view, this.view.rt, base);
    g.blit(p.cshadow, this.shadow.rt, { tShape: this.shape, tWeather: this.weather });
    g.blit(p.irr, this.irr.rt, { tSky: this.view });
    const turn = Math.hypot(light[0] - this.last[0], light[1] - this.last[1], light[2] - this.last[2]);
    if (turn > 0.0035) { this.last = [...light]; g.blit(p.reach, this.reach.rt, this.ground); }
    for (let i = 0; i < 32; i++) g.blit(p.volume, this.airT[i], { ...base, ...this.ground, uSlice: i, tReach: this.reach, tCloudShadow: this.shadow, tIrr: this.irr });
  }
  clouds(depth, frame) {
    const g = this.g, c = [[0, 0], [1, 1], [1, 0], [0, 1]][frame & 3];
    g.blit(this.p.clouds, this.c0.rt, { tShape: this.shape, tWeather: this.weather, tSky: this.view, tIrr: this.irr, tDepth: depth, uOff: [(c[0] - 0.5) * 0.5 / this.c0.w, (c[1] - 0.5) * 0.5 / this.c0.h] });
    g.blit(this.p.merge, this.c2.rt, { tNow: this.c0, tOld: this.c1, uReset: this.reset ? 1 : 0, uCell: c });
    this.reset = false;
    [this.c1, this.c2] = [this.c2, this.c1];
  }
  get lights() { return { tReach: this.reach, tCloudShadow: this.shadow, tIrr: this.irr, tAir: this.air }; }
}

/** Colour of sunlight after its path through the air, for the CPU. */
export function sunColour(elev, haze) {
  const ray = [5.802e-3, 13.558e-3, 33.1e-3], ozo = [0.65e-3, 1.881e-3, 0.085e-3], R = 6360, r = R + 0.1, T = 6460;
  const mu = elev, len = -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + T * T)), n = 60, t = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const a = (i / n) ** 2, b = ((i + 1) / n) ** 2, s = ((a + b) / 2) * len, ds = (b - a) * len;
    const h = Math.max(0, Math.sqrt(r * r + s * s + 2 * r * s * mu) - R);
    const o = Math.max(0, 1 - Math.abs(h - 25) / 15), m = (3.996e-3 + 4.4e-3 * 0.35) * haze * Math.exp(-h / 1.2), e = Math.exp(-h / 8);
    for (let k = 0; k < 3; k++) t[k] += (ray[k] * e + m + ozo[k] * o) * ds;
  }
  return t.map((v) => Math.exp(-v) * SUN_E);
}
