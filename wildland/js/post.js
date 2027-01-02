// From raw light to picture: occlusion, air, shafts of sun, temporal
// smoothing, exposure, glow and the final tone curve.
import { LIGHTING } from "./common.js";
import { HEAVENS } from "./sky.js";

const AO = `in vec2 vUv; out vec4 o; uniform sampler2D tDepth;
float lin(float z){ return uProj[3][2] / (z * 2.0 - 1.0 + uProj[2][2]); }
vec3 vp(vec2 uv, float z){ float d = lin(z); return vec3((uv * 2.0 - 1.0 + vec2(uProj[2][0], uProj[2][1])) * d / vec2(uProj[0][0], uProj[1][1]), -d); }
void main(){
  float z = textureLod(tDepth, vUv, 0.0).r; vec3 p = vp(vUv, z); vec2 e = uRes.zw; float fade = 1.0 - smoothstep(90.0, 300.0, -p.z); // far off, depth is too coarse for this
  if (z >= 1.0 || fade <= 0.0) { o = vec4(1.0); return; }
  float zr = textureLod(tDepth, vUv + vec2(e.x, 0.0), 0.0).r, zl = textureLod(tDepth, vUv - vec2(e.x, 0.0), 0.0).r, zu = textureLod(tDepth, vUv + vec2(0.0, e.y), 0.0).r, zd = textureLod(tDepth, vUv - vec2(0.0, e.y), 0.0).r;
  vec3 dx = abs(zr - z) < abs(zl - z) ? vp(vUv + vec2(e.x, 0.0), zr) - p : p - vp(vUv - vec2(e.x, 0.0), zl), dy = abs(zu - z) < abs(zd - z) ? vp(vUv + vec2(0.0, e.y), zu) - p : p - vp(vUv - vec2(0.0, e.y), zd);
  vec3 n = normalize(cross(dx, dy)); float R = clamp(-p.z * 0.045, 0.35, 5.0), px = R * uProj[1][1] * 0.5 / -p.z, r0 = ign(gl_FragCoord.xy), s = 0.0; px = min(px, 0.16);
  for (int i = 0; i < 10; i++) { float a = (float(i) + r0) * 2.399963, r = (float(i) + 0.3 + r0) / 10.3; vec2 uv = vUv + vec2(cos(a) * uRes.y / uRes.x, sin(a)) * r * px; vec3 v = vp(uv, textureLod(tDepth, uv, 0.0).r) - p; float l = dot(v, v); s += max(0.0, dot(v, n) - 0.03 * -p.z * 0.03 - 0.01) / (l + 0.02) * sq(sat(1.0 - l / (R * R * 1.6))) * R; }
  o = vec4(mix(1.0, pow(sat(1.0 - s * 0.16), 1.4), fade));
}`;

const SHAFTS = LIGHTING + `in vec2 vUv; out vec4 o; uniform sampler2D tDepth;
void main(){ float z = textureLod(tDepth, vUv, 0.0).r; vec3 p = worldAt(vUv, min(z, 0.99999)), d = p - uCam.xyz; float len = min(length(d), 150.0); d = normalize(d); float n = ign(gl_FragCoord.xy), s = 0.0, c = dot(d, uLight.xyz);
  const int N = 14; for (int i = 0; i < N; i++) { float t = (float(i) + n) / float(N); t *= t; vec3 q = uCam.xyz + d * len * t; float w = 2.0 * (float(i) + n) / float(N) / float(N) * len; float v = reach(q); float e = len * t; int k = e < uSplits.x ? 0 : e < uSplits.y ? 1 : 2; v *= cascade(k, q, n * 5.0, 0.0006, 1, 0.0006); s += v * w; }
  float g = 0.68, ph = (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * c, 1.5)); o = vec4(uLightCol.rgb * s * ph * (0.00045 + uMisc.z * 0.0035) * cloudShade(uCam.xyz), 1.0); }`;

const COMPOSE = LIGHTING + HEAVENS + `in vec2 vUv; out vec4 o; uniform sampler2D tColour, tDepth, tAO, tShafts;
void main(){ float z = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; vec3 p = worldAt(vUv, z);
  if (z >= 1.0) { o = vec4(heavens(normalize(p - uCam.xyz), vUv, true) + texture(tShafts, vUv).rgb, 1.0); return; }
  float ao = 0.0, ws = 0.0; for (int i = 0; i < 4; i++) { vec2 u = vUv + (vec2(i & 1, i >> 1) - 0.5) * 2.0 * uRes.zw; float w = 1.0 / (1e-5 + abs(textureLod(tDepth, u, 0.0).r - z)); ao += texture(tAO, u).r * w; ws += w; }
  vec4 c = texelFetch(tColour, ivec2(gl_FragCoord.xy), 0); o = vec4(addAir(c.rgb * (ao / ws), p, vUv) + texture(tShafts, vUv).rgb, c.a); }`;

const TAA = `in vec2 vUv; out vec4 o; uniform sampler2D tNow, tOld, tDepth; uniform float uReset;
vec3 yc(vec3 c){ return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25))); }
vec3 rgb(vec3 c){ float t = c.x - c.z; return vec3(t + c.y, c.x + c.z, t - c.y); }
vec3 cubic(vec2 uv){ vec2 s = uRes.xy, p = uv * s, c = floor(p - 0.5) + 0.5, f = p - c; vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2; vec2 a = (c - 1.0) / s, b = (c + w2 / w12) / s, d = (c + 2.0) / s;
  vec4 r = vec4(texture(tOld, vec2(b.x, a.y)).rgb, 1.0) * w12.x * w0.y + vec4(texture(tOld, vec2(a.x, b.y)).rgb, 1.0) * w0.x * w12.y + vec4(texture(tOld, b).rgb, 1.0) * w12.x * w12.y + vec4(texture(tOld, vec2(d.x, b.y)).rgb, 1.0) * w3.x * w12.y + vec4(texture(tOld, vec2(b.x, d.y)).rgb, 1.0) * w12.x * w3.y; return max(r.rgb / r.a, 0.0); }
uniform float uKey;
vec3 T(vec3 c){ return c / (1.0 + lum(c) * uKey); } vec3 U(vec3 c){ return c / max(1e-4, 1.0 - lum(c) * uKey); }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), s = ivec2(uRes.xy) - 1; vec3 m = vec3(0.0), m2 = vec3(0.0), now = vec3(0.0); float zn = 1.0, kept = 1.0; ivec2 best = p; float wt = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec2 q = clamp(p + ivec2(x, y), ivec2(0), s); vec4 r4 = texelFetch(tNow, q, 0); vec3 raw = r4.rgb; kept = min(kept, r4.a); vec3 c = yc(T(min(raw, vec3(2000.0)))); m += c; m2 += c * c; vec2 e = vec2(x, y) + uJitter.xy * uRes.xy * 0.5; float w = exp(-2.3 * dot(e, e)); now += c * w; wt += w; float z = texelFetch(tDepth, q, 0).r; if (z < zn) { zn = z; best = q; } }
  now /= wt; m /= 9.0; vec3 sd = sqrt(max(m2 / 9.0 - m * m, 0.0));
  vec3 w = worldAt((vec2(best) + 0.5) * uRes.zw, zn); vec4 q = uPrevViewProj * vec4(w, 1.0), n = uViewProjNJ * vec4(w, 1.0); vec2 mv = (q.xy / q.w - n.xy / n.w) * 0.5, uv = vUv + mv;
  float k = 0.07, seen = 1.0; vec3 r;
  if (uReset > 0.5 || any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) r = now; else { vec3 old = yc(T(cubic(uv))); vec3 c = m, e = sd * 1.3 + 0.0015, v = old - c, a = abs(v / e); float f = max(a.x, max(a.y, a.z)); if (f > 1.0) old = c + v / f; k = mix(0.07, 0.16, sat(length(mv * uRes.xy) * 0.06)); seen = min(texture(tOld, uv).a, 40.0) + 1.0; if (f > 1.0) seen = min(seen, 6.0); if (kept < 0.5) k = 0.7; r = mix(old, now, max(k, 1.0 / seen)); }
  o = vec4(max(U(rgb(r)), 0.0), seen);
}`;

const DOWN = `in vec2 vUv; out vec4 o; uniform sampler2D tSrc; uniform float uFirst;
void main(){ vec2 e = 1.0 / vec2(textureSize(tSrc, 0)); vec3 c = texture(tSrc, vUv).rgb * 0.25; float w = 0.25; if (uFirst > 0.0) { c = vec3(0.0); w = 0.0; }
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; vec2 d = vec2(cos(a), sin(a)) * ((i & 1) == 0 ? 1.0 : 1.9); vec3 s = texture(tSrc, vUv + d * e).rgb; float k = uFirst > 0.0 ? 1.0 / (1.0 + lum(s) * uFirst) : 0.09375; c += s * k; w += k; } o = vec4(c / w, 1.0); }`;
const UP = `in vec2 vUv; out vec4 o; uniform sampler2D tSrc; void main(){ vec2 e = 1.0 / vec2(textureSize(tSrc, 0)); vec3 c = texture(tSrc, vUv).rgb * 4.0; for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; c += texture(tSrc, vUv + vec2(cos(a), sin(a)) * e * 1.3).rgb * 1.5; } o = vec4(c / 16.0, 1.0); }`;
const METER = `in vec2 vUv; out vec4 o; uniform sampler2D tSrc; void main(){ float l = lum(texture(tSrc, vUv).rgb), w = mix(0.35, 1.0, exp(-dot(vUv - vec2(0.5, 0.45), vUv - vec2(0.5, 0.45)) * 5.0)) * (vUv.y > 0.5 ? 0.75 : 1.0); o = vec4(log2(max(l, 1e-5)) * w, w, 0.0, 1.0); }`;
const ADAPT = `in vec2 vUv; out vec4 o; uniform sampler2D tSrc, tOld; uniform float uRate; void main(){ vec2 a = textureLod(tSrc, vec2(0.5), 6.0).rg; float l = a.x / a.y; l = clamp(l, -8.5, 3.2); float old = texelFetch(tOld, ivec2(0), 0).r; if (isnan(old) || uRate >= 1.0) old = l; o = vec4(mix(old, l, uRate)); }`;

const FINAL = `in vec2 vUv; out vec4 o; uniform sampler2D tSrc, tGlow, tMeter; uniform float uFade, uSharp;
vec3 agx(vec3 v){ v = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104) * v;
  v = clamp(log2(max(v, 1e-10)), -12.47393, 4.026069); v = (v + 12.47393) / 16.5; vec3 x2 = v * v, x4 = x2 * x2; v = 15.5 * x4 * x2 - 40.14 * x4 * v + 31.96 * x4 - 6.868 * x2 * v + 0.4298 * x2 + 0.1191 * v - 0.00232;
  float l = lum(v); v = pow(max(v, 0.0), vec3(1.32, 1.31, 1.29)) * 1.06; l = lum(v); v = l + (v - l) * 1.2;
  return sat(mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116) * v); }
void main(){
  vec2 e = 1.0 / vec2(textureSize(tSrc, 0)); vec3 c = texture(tSrc, vUv).rgb;
  vec3 a = texture(tSrc, vUv + vec2(e.x, 0.0)).rgb, b = texture(tSrc, vUv - vec2(e.x, 0.0)).rgb, f = texture(tSrc, vUv + vec2(0.0, e.y)).rgb, g = texture(tSrc, vUv - vec2(0.0, e.y)).rgb;
  vec3 lo = min(c, min(min(a, b), min(f, g))), hi = max(c, max(max(a, b), max(f, g))); c = clamp(c + (c * 4.0 - a - b - f - g) * uSharp, lo * 0.9, hi * 1.1);
  c = mix(c, texture(tGlow, vUv).rgb, 0.045);
  float m = texelFetch(tMeter, ivec2(0), 0).r, key = exp2(-m * 0.86) * 0.205 * mix(1.0, 0.42, uMisc2.x); c *= key * 1.18;
  vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.42;
  if (uMisc2.y > uCam.y) c *= 1.1;
  c = mix(c, vec3(lum(c)) * vec3(0.80, 0.93, 1.22), uMisc2.x * 0.68); // eyes see little colour by moonlight
  c = agx(c); c += (ign(gl_FragCoord.xy) - 0.5) / 255.0; o = vec4(c * uFade, 1.0); }`;

export class Post {
  constructor(g, quality) {
    this.g = g;
    this.q = quality;
    this.p = { ao: g.quad("occlusion", AO), shafts: g.quad("sun shafts", SHAFTS), compose: g.quad("compose", COMPOSE), taa: g.quad("temporal", TAA), down: g.quad("glow down", DOWN), up: g.quad("glow up", UP), meter: g.quad("meter", METER), adapt: g.quad("adapt", ADAPT), final: g.quad("final", FINAL) };
    this.meter = g.texture({ w: 64, h: 64, fmt: "rg16f", mips: true }); this.meter.rt = g.target([this.meter]);
    this.ex = [0, 1].map(() => { const t = g.texture({ w: 1, h: 1, fmt: "r32f", linear: false }); t.rt = g.target([t]); return t; });
    this.fresh = true;
  }
  resize(w, h) {
    const g = this.g;
    if (this.all) g.free(...this.all);
    this.all = [];
    const tx = (a, b, fmt = "rgba16f") => { const t = g.texture({ w: Math.max(1, a | 0), h: Math.max(1, b | 0), fmt }); t.rt = g.target([t]); this.all.push(t.rt, t); return t; };
    this.w = w; this.h = h;
    this.colour = g.texture({ w, h, fmt: "rgba16f" }); this.depth = g.texture({ w, h, fmt: "depth", linear: false }); this.depth2 = g.texture({ w, h, fmt: "depth", linear: false });
    this.scene = g.target([this.colour], this.depth); this.depthCopy = g.target([], this.depth2);
    this.hdr = g.texture({ w, h, fmt: "rgba16f" }); this.hdrT = g.target([this.hdr]); this.hdrD = g.target([this.hdr], this.depth); this.depthOnly = g.target([], this.depth);
    this.all.push(this.scene, this.depthCopy, this.hdrT, this.hdrD, this.depthOnly, this.colour, this.depth, this.depth2, this.hdr);
    this.aoT = tx(w / 2, h / 2, "r8"); this.sh = tx(w / 2, h / 2);
    this.hist = [tx(w, h), tx(w, h)];
    this.glow = [];
    for (let i = 1; i <= 6; i++) this.glow.push([tx(w >> i, h >> i)]);
    this.reset = true;
  }
  copyDepth() {
    const gl = this.g.gl;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.depthOnly.f);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.depthCopy.f);
    gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  }
  lightWork(shared) {
    const g = this.g;
    g.blit(this.p.ao, this.aoT.rt, { tDepth: this.depth });
    if (this.q.shafts) g.blit(this.p.shafts, this.sh.rt, { ...shared, tDepth: this.depth });
  }
  compose(shared, sky) {
    this.g.blit(this.p.compose, this.hdrT, { ...shared, tColour: this.colour, tDepth: this.depth, tAO: this.aoT, tShafts: this.sh, tSky: sky.view, tClouds: sky.c1, tNoise2: sky.noise });
  }
  finish(frame, dt, fade, outW, outH, key) {
    const g = this.g, gl = g.gl, [old, now] = this.hist;
    g.blit(this.p.taa, now.rt, { tNow: this.hdr, tOld: old, tDepth: this.depth, uReset: this.reset ? 1 : 0, uKey: key });
    this.hist = [now, old];
    gl.disable(gl.BLEND);
    let src = now;
    this.glow.forEach(([t], i) => { g.blit(this.p.down, t.rt, { tSrc: src, uFirst: i === 0 ? key : 0 }); src = t; });
    for (let i = this.glow.length - 2; i >= 0; i--) {
      const [a] = this.glow[i], low = this.glow[i + 1][0];
      g.begin(a.rt);
      gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 0.55); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      g.use(this.p.up, { tSrc: low });
      gl.bindVertexArray(g.emptyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    }
    g.blit(this.p.meter, this.meter.rt, { tSrc: this.glow[2][0] });
    g.mipmap(this.meter);
    g.blit(this.p.adapt, this.ex[1].rt, { tSrc: this.meter, tOld: this.ex[0], uRate: this.fresh ? 1 : 1 - Math.exp(-dt * 1.3) });
    this.fresh = false;
    this.ex.reverse();
    g.blit(this.p.final, null, { tSrc: now, tGlow: this.glow[0][0], tMeter: this.ex[0], uFade: fade, uSharp: 0.14 }, outW, outH);
    this.reset = false;
  }
}
