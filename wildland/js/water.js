// Sea, lakes and rivers: one surface whose height comes from the water map.
import { GROUND, LIGHTING, WATER } from "./common.js";
import { HEAVENS } from "./sky.js";
import { SIZE, HALF, N, M } from "./worldgen.js";
import { boxVisible } from "./mat.js";

const LEAF = 24, TOP = 12, ROOT = LEAF * 2 ** TOP;

const WAVES = `
// Long swell: height in y, sideways motion in xz; slopes gathered in g.
vec3 swell(vec2 x, float t, float amp, out vec2 g){
  vec3 o = vec3(0.0); g = vec2(0.0); float base = atan(uWind.y, uWind.x);
  for (int i = 0; i < 6; i++) { float f = float(i), L = 46.0 * pow(0.62, f), k = 6.2831853 / L, a = base + (h11(uint(i) + 5u) - 0.5) * 1.7, A = L * 0.0105 * amp; vec2 d = vec2(cos(a), sin(a)); float p = dot(d, x) * k - sqrt(9.81 * k) * t + f * 1.7, s = sin(p), c = cos(p); o.y += A * s; o.xz += d * A * c * 0.85; g += d * A * k * c; }
  return o;
}`;

const VS = GROUND + WAVES + `uniform sampler2D tWater;` + WATER + `
in vec2 aPos; in vec4 aNode; out vec3 vPos; out vec4 vW; out vec2 vG;
void main(){
  float cs = aNode.z / 32.0; vec2 g = aPos * 32.0, xz = aNode.xy + aPos * aNode.z; float d = distance(vec3(xz.x, 0.0, xz.y), vec3(uCam.x, max(uCam.y, 0.0) * 0.5, uCam.z)); float m = smoothstep(0.7, 0.98, d / aNode.w); xz -= fract(g * 0.5) * 2.0 * cs * m;
  bool inside = all(lessThan(abs(xz), vec2(SIZE * 0.5 - 8.0))); float w = inside ? waterLevel(xz) : 0.0, h = inside ? baseHeight(xz) : -70.0, deep = w - h; float sea = 1.0 - smoothstep(0.3, 1.2, abs(w));
  float amp = mix(0.06 * smoothstep(0.5, 4.0, deep), smoothstep(0.2, 7.0, deep) * uMisc2.z, sea) * (1.0 - smoothstep(300.0, 1400.0, d)); vec2 sl; vec3 s = swell(xz, uCam.w, amp, sl);
  float surge = sea * (1.0 - smoothstep(0.5, 5.0, deep)) * 0.16 * uMisc2.z * sin(uCam.w * 0.62 + sin(xz.x * 0.02) * 2.0 + sin(xz.y * 0.017) * 2.0);
  vPos = vec3(xz.x + s.x, w + s.y + surge, xz.y + s.z); float far = max(0.0, d - 5000.0); vPos.y -= far * far / 12720000.0; vW = vec4(w, sea, amp, deep); vG = sl; gl_Position = uViewProj * vec4(vPos, 1.0);
}`;

// Every texture counts here: most graphics chips let one program read 16.
// So the sky borrows tNoise, and how wooded the land is rides in tFlow.a.
const FS = LIGHTING + HEAVENS.replaceAll("tNoise2", "tNoise") + GROUND + `
in vec3 vPos; in vec4 vW; in vec2 vG; out vec4 o; uniform sampler2D tColour, tDepthC, tRipple, tFlow, tShafts;
float lin(float z){ return uProj[3][2] / (z * 2.0 - 1.0 + uProj[2][2]); }
vec3 scene(vec2 uv, float z){ return addAir(textureLod(tColour, uv, 0.0).rgb, worldAt(uv, z), uv); }
vec4 mirror(vec3 P, vec3 R, float n){
  float t = 0.5 + distance(P, uCam.xyz) * 0.012, last = 0.0;
  for (int i = 0; i < 24; i++) { vec3 q = P + R * t * (0.85 + 0.3 * n); vec4 c = uViewProj * vec4(q, 1.0); if (c.w <= 0.1) break; vec2 s = c.xy / c.w * 0.5 + 0.5; if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0) break;
    float z = textureLod(tDepthC, s, 0.0).r, gap = c.w - lin(z); if (gap > 0.0 && z < 1.0) { if (gap > (t - last) * 1.6 + 0.6) { last = t; t *= 1.3; continue; }
      float a = last, b = t; for (int k = 0; k < 5; k++) { float m = (a + b) * 0.5; vec4 e = uViewProj * vec4(P + R * m, 1.0); vec2 v = e.xy / e.w * 0.5 + 0.5; if (e.w - lin(textureLod(tDepthC, v, 0.0).r) > 0.0) { b = m; s = v; } else a = m; }
      float hz = textureLod(tDepthC, s, 0.0).r; if (hz >= 1.0) break; vec2 e = smoothstep(vec2(0.0), vec2(0.07), s) * smoothstep(vec2(1.0), vec2(0.93), s); return vec4(scene(s, hz), e.x * e.y); }
    last = t; t *= 1.3; }
  return vec4(0.0);
}
// What the screen cannot show is found by following the land itself.
vec3 distant(vec3 P, vec3 R, vec2 uv, float n){
  float t = 14.0 + 10.0 * n; for (int i = 0; i < 30; i++) { vec3 q = P + R * t; if (any(greaterThan(abs(q.xz), vec2(SIZE * 0.5 - 8.0))) || q.y > 1020.0) break; vec2 u = mapUv(q.xz); float f = textureLod(tFlow, u, 0.0).a, h = texelFetch(tHeight, ivec2(u * 2048.0), 0).r + f * 11.0;
    if (q.y < h) { vec2 g = textureLod(tGrad, u, 2.0).rg; vec3 N = normalize(vec3(-g.x, 1.0, -g.y)), C = mix(mix(vec3(0.075, 0.1, 0.03), vec3(0.16, 0.15, 0.14), smoothstep(0.55, 0.95, length(g)) * (1.0 - f)), vec3(0.03, 0.05, 0.016), f); C = mix(C, vec3(0.75), smoothstep(560.0, 660.0, q.y) * (1.0 - smoothstep(0.8, 1.2, length(g)))); vec3 k = C / PI * (uLightCol.rgb * sat(dot(N, uLight.xyz)) * reach(q + vec3(0.0, 4.0, 0.0)) + skyLight(N) * 0.7); return addAir(k, uCam.xyz + R * (t + distance(P, uCam.xyz)), uv); } t *= 1.19; }
  vec3 c = skyAt(R) + nightSky(R) + stars(R); vec4 e = uViewProj * vec4(uCam.xyz + R * 30000.0, 1.0); vec2 s = e.xy / max(e.w, 0.1) * 0.5 + 0.5; vec2 k = smoothstep(vec2(0.0), vec2(0.12), s) * smoothstep(vec2(1.0), vec2(0.88), s); float in1 = e.w > 0.0 ? k.x * k.y : 0.0; vec4 cl = textureLod(tClouds, clamp(s, 0.001, 0.999), 0.0);
  float cov = uMisc.y * 0.5 * smoothstep(0.03, 0.3, R.y); return mix(mix(c, (uLightCol.rgb * 0.13 + skyLight(vec3(0.0, 1.0, 0.0)) * 0.32), cov), c * cl.a + cl.rgb, in1);
}
void main(){
  vec2 uv = gl_FragCoord.xy * uRes.zw; vec3 V = uCam.xyz - vPos; float d = length(V); V /= d; float n = ign(gl_FragCoord.xy), sea = vW.y; bool under = uMisc2.y > uCam.y;
  bool inside = all(lessThan(abs(vPos.xz), vec2(SIZE * 0.5 - 8.0))); float ground = inside ? groundHeight(vPos.xz, d) : -70.0, deep = vPos.y - ground; if (deep < -0.6 - d * 0.004) discard;
  vec4 fl = inside ? texture(tFlow, mapUv(vPos.xz)) : vec4(0.502, 0.502, 0.0, 1.0); vec2 f = (fl.rg - 0.502) * 2.0; float run = length(f) * (1.0 - sea), rapid = fl.b * (1.0 - sea), t = uCam.w;
  // Ripples: blown by the wind on open water, carried by the current in rivers.
  vec2 w = uWind.xy, g; vec2 x = vPos.xz; float calm = mix(0.35 + 0.65 * texture(tNoise, x / 260.0 + t * 0.002).r, 1.0, sea);
  vec2 still = texture(tRipple, x / 13.0 - w * t * 0.055).rg * 0.5 * (1.0 - smoothstep(60.0, 500.0, d) * 0.7) + texture(tRipple, mat2(0.8, 0.6, -0.6, 0.8) * x / 4.7 - w * t * 0.11).rg * 0.5 + texture(tRipple, mat2(0.28, 0.96, -0.96, 0.28) * x / 41.0 + w * t * 0.02).rg * 0.34 + texture(tRipple, mat2(0.6, -0.8, 0.8, 0.6) * x / 173.0 - w * t * 0.006).rg * 0.3; still *= 0.7 + 0.35 * texture(tNoise, mat2(0.92, 0.39, -0.39, 0.92) * x / 610.0 + w * t * 0.0015).r + 0.35 * texture(tNoise, mat2(0.3, -0.95, 0.95, 0.3) * x / 2330.0).r; float foamN;
  if (run > 0.04) { float sp = 1.4 + 3.4 * rapid, a = fract(t * 0.42), b = fract(t * 0.42 + 0.5), k = abs(a * 2.0 - 1.0); vec2 s = f * sp * 2.3; vec2 r0 = texture(tRipple, (x - s * a) / 4.6).rg + texture(tRipple, (x - s * a) / 1.9 + 0.4).rg * 0.7, r1 = texture(tRipple, (x - s * b) / 4.6 + 0.37).rg + texture(tRipple, (x - s * b) / 1.9 + 0.1).rg * 0.7; vec2 r = mix(r0, r1, k) * (0.6 + 1.5 * rapid); still = mix(still * 0.5, r, sat(run * 1.6)); foamN = mix(texture(tNoise, (x - s * a) / 5.1).r * 0.55 + texture(tNoise, (x - s * a) / 1.3).a * 0.45, texture(tNoise, (x - s * b) / 5.1 + 0.5).r * 0.55 + texture(tNoise, (x - s * b) / 1.3 + 0.5).a * 0.45, k); }
  else foamN = texture(tNoise, x / 6.0 - w * t * 0.02).r * 0.55 + texture(tNoise, x / 1.45 + w * t * 0.03).a * 0.45;
  g = vG + still * (0.26 + 0.34 * uWind.z) * calm * mix(0.62, 1.0, sea) * smoothstep(-0.05, 0.5, deep + 0.2); float flat1 = 1.0 / (1.0 + d * 0.0011); g *= mix(0.35, 1.0, flat1); vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  if (under) { float c = dot(-V, vec3(0.0, 1.0, 0.0)); vec3 T = refract(-V, -N, 1.33); vec3 murk = vec3(0.012, 0.05, 0.055) * (uLightCol.rgb * max(uLight.y, 0.0) * 0.3 + skyLight(vec3(0.0, 1.0, 0.0)) * 0.3); vec3 a = dot(T, T) > 0.0 ? heavens(normalize(T), uv, false) : murk; o = vec4(mix(murk, a, smoothstep(0.6, 0.75, c + (g.x + g.y) * 0.2)), 1.0); return; }
  // Light bent up from the bed, dimmed and tinted by the water it crosses.
  float z0 = textureLod(tDepthC, uv, 0.0).r, here = gl_FragCoord.z, span = lin(z0) - lin(here); vec2 off = N.xz * vec2(1.0, -1.0) * min(span, 3.0) * 0.16 / (1.0 + d * 0.16); off = (mat3(uView) * vec3(N.x, 0.0, N.z)).xy * min(span, 3.0) * 0.11 / (1.0 + d * 0.12); vec2 ru = clamp(uv + off, vec2(0.001), vec2(0.999)); float z1 = textureLod(tDepthC, ru, 0.0).r; if (z1 <= here) { ru = uv; z1 = z0; }
  vec3 bed = worldAt(ru, z1); float path = z1 >= 1.0 ? 400.0 : distance(bed, vPos); path = min(path, max(0.0, vPos.y - bed.y) * 6.0 + path * 0.2); vec3 sun = uLightCol.rgb * sunShadow(vPos, vec3(0.0, 1.0, 0.0), n, 3), sky = skyLight(vec3(0.0, 1.0, 0.0));
  vec3 eat = mix(vec3(0.38, 0.13, 0.16), vec3(0.36, 0.075, 0.055), sea), body = mix(vec3(0.012, 0.030, 0.021), vec3(0.008, 0.040, 0.048), sea); vec3 T = exp(-eat * path), under1 = body * (sun * max(uLight.y, 0.05) * 0.55 + sky * 0.42); vec3 col = textureLod(tColour, ru, 0.0).rgb * T + under1 * (1.0 - T);
  float crest = sat(vPos.y - vW.x) * sea; col += vec3(0.01, 0.07, 0.06) * sun * crest * pow(sat(dot(-V, uLight.xyz) * 0.5 + 0.5), 3.0) * 0.5;
  vec3 R = reflect(-V, normalize(vec3(N.x, 1.25, N.z))); R.y = abs(R.y) + 0.004; R = normalize(R); float F = 0.02 + 0.98 * pow(1.0 - sat(dot(N, V)), 5.0) / (1.0 + length(g) * 1.4); F *= mix(0.94, 0.72, sea * smoothstep(200.0, 4000.0, d));
  vec4 m = mirror(vPos, R, n); vec3 refl = m.a < 1.0 ? mix(distant(vPos, R, uv, n), m.rgb, m.a) : m.rgb; float shore = smoothstep(0.0, 0.07, min(span, deep + 0.05)); col = mix(col, refl, F * shore);
  float rough = mix(0.07, 0.24, smoothstep(20.0, 2500.0, d)); vec3 Ng = normalize(vec3(N.x * 1.15, 1.0, N.z * 1.15)); col += min(sun * ggx(Ng, V, uLight.xyz, rough), vec3(60.0)) * shore;
  // Foam: breaking on the shore, torn from crests, churned in rapids.
  float edge = 1.0 - smoothstep(0.0, mix(0.10, 0.85, sea), deep), wave = sea * (1.0 - smoothstep(0.2, 2.6, deep)) * smoothstep(0.55, 0.98, sin(deep * 3.1 + t * 0.62 + texture(tNoise, x / 60.0).r * 7.0) * 0.5 + 0.5); float fo = max(edge * mix(0.35, 0.9, sea), wave * 0.75); fo = max(fo, smoothstep(0.35, 1.0, (vPos.y - vW.x) / max(0.9 * vW.z, 0.05) * 0.7) * sea * smoothstep(0.35, 0.9, uMisc2.z) * 0.62); fo = max(fo, smoothstep(0.1, 0.75, rapid) * 1.15);
  // From afar the streaks merge, so let broader patches of clear water show between them.
  float afar = smoothstep(40.0, 260.0, d) * step(0.04, run); foamN += (texture(tNoise, x / 23.0 - f * t * 0.05).r - 0.5) * 1.1 * afar; if (run > 0.04) fo = min(fo, mix(0.84, 0.62, afar));
  fo = smoothstep(1.0 - fo, 1.25 - fo * 0.55, foamN + 0.12) * step(0.02, fo); fo *= smoothstep(-0.02, 0.05, deep); col = mix(col, vec3(0.72, 0.76, 0.78) / PI * (sun * (0.35 + 0.65 * sat(uLight.y * 1.3)) + sky), sat(fo) * 0.88);
  o = vec4(addAir(col, vPos, uv) + textureLod(tShafts, uv, 0.0).rgb, 1.0);
}`;

const MURK = LIGHTING + `in vec2 vUv; out vec4 o; uniform sampler2D tDepth, tRipple;
void main(){
  vec3 p = worldAt(vUv, textureLod(tDepth, vUv, 0.0).r), V = normalize(p - uCam.xyz); float d = min(distance(p, uCam.xyz), 220.0), top = uMisc2.y;
  if (V.y > 0.0) d = min(d, (top - uCam.y) / V.y); float dn = exp(-max(0.0, top - uCam.y) * 0.07);
  vec3 sky = (skyLight(vec3(0.0, 1.0, 0.0)) * 0.42 + uLightCol.rgb * max(uLight.y, 0.05) * 0.3) * mix(0.35, 1.5, sat(V.y * 0.6 + 0.5));
  // Sunbeams: light focused by the ripples above, followed down to each point.
  vec3 L = normalize(vec3(uLight.x, max(uLight.y, 0.15) * 1.6, uLight.z)); float s = 0.0, k = ign(gl_FragCoord.xy), far = min(d, 26.0);
  for (int i = 0; i < 8; i++) { float t = far * (float(i) + k) / 8.0; vec3 q = uCam.xyz + V * t; float h = top - q.y; vec2 c = q.xz + L.xz / L.y * h; s += pow(sat(texture(tRipple, c / 9.0 + uCam.w * 0.012).b * 1.4 - 0.25), 3.0) * exp(-t * 0.07 - h * 0.05); }
  vec3 beam = vec3(0.016, 0.05, 0.05) * uLightCol.rgb * s * far / 8.0 * 0.05 * (1.0 + 2.0 * pow(sat(dot(V, L)), 4.0));
  o = vec4(vec3(0.008, 0.040, 0.044) * sky * dn * (1.0 - exp(-d * 0.075)) + beam, exp(-d * 0.075));
}`;

export class Water {
  constructor(e) {
    this.e = e;
    const g = (this.g = e.g), w = e.world, grid = e.terrain.grid;
    this.prog = g.program("water", VS, FS, ["aPos", "aNode"]);
    this.murk = g.quad("underwater", MURK);
    this.mesh = g.mesh(grid.v, [2], grid.idx);
    this.nodes = new Float32Array(4 * 1500);
    this.buf = g.dynamicBuffer(this.nodes.length);
    g.instances(this.mesh, this.buf, [4]);
    // Which patches hold any water at all, and at what level.
    let n = SIZE / LEAF; const per = M / n, k = N / M;
    let lo = new Float32Array(n * n).fill(1e9), hi = new Float32Array(n * n).fill(-1e9);
    for (let z = 0; z < M; z++) for (let x = 0; x < M; x++) {
      const i = z * M + x;
      if (!w.flow[i * 4 + 3]) continue;
      let low = 1e9; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) low = Math.min(low, w.h[(z * k + b) * N + x * k + a]);
      if (w.water[i] < low - 0.6) continue;
      const c = ((z / per) | 0) * n + ((x / per) | 0); lo[c] = Math.min(lo[c], w.water[i]); hi[c] = Math.max(hi[c], w.water[i]);
    }
    this.pyr = [{ n, lo, hi }];
    while (n > 2) {
      const m = n / 2, a = new Float32Array(m * m).fill(1e9), b = new Float32Array(m * m).fill(-1e9);
      for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const c = (z >> 1) * m + (x >> 1); a[c] = Math.min(a[c], lo[z * n + x]); b[c] = Math.max(b[c], hi[z * n + x]); }
      n = m; lo = a; hi = b; this.pyr.push({ n, lo, hi });
    }
  }
  select(e) {
    let c = 0; const out = this.nodes, eye = e.eye, planes = e.planes;
    const visit = (l, x, z) => {
      const s = LEAF * 2 ** l; let lo = 0, hi = 0;
      if (l < this.pyr.length && x >= -HALF && z >= -HALF && x < HALF && z < HALF) { const p = this.pyr[l], i = Math.round((z + HALF) / s) * p.n + Math.round((x + HALF) / s); lo = p.lo[i]; hi = p.hi[i]; if (hi < lo) return; }
      else if (l >= this.pyr.length) hi = 500;
      if (!boxVisible(planes, x - 3, lo - 3 - (l > 7 ? 300 : 0), z - 3, x + s + 3, hi + 3, z + s + 3)) return;
      const range = s * 2.7, d = Math.hypot(Math.max(x - eye[0], 0, eye[0] - x - s), Math.max(lo - eye[1], 0, eye[1] - hi) * 0.5, Math.max(z - eye[2], 0, eye[2] - z - s));
      if (l > 0 && d < range / 2) { for (let k = 0; k < 4; k++) visit(l - 1, x + (k & 1) * s / 2, z + (k >> 1) * s / 2); return; }
      if (c < 1500) { out.set([x, z, s, range], c * 4); c++; }
    };
    visit(TOP, -ROOT / 2, -ROOT / 2);
    this.g.stream(this.buf, out, c * 4);
    return c;
  }
  late(e, shared) {
    const g = this.g, gl = g.gl, t = e.terrain, P = e.post, n = this.select(e);
    if (n) {
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      g.use(this.prog, { ...shared, ...t.maps, tWater: t.water, tFlow: t.flow, tColour: P.colour, tDepthC: P.depth2, tSky: e.sky.view, tClouds: e.sky.c1, tShafts: P.sh });
      g.draw(this.mesh, n);
    }
    if (e.state.water > e.eye[1]) {
      g.begin(P.hdrT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE);
      g.use(this.murk, { ...shared, tDepth: P.depth }); gl.bindVertexArray(g.emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    }
    if (e.stats) e.stats.water = n;
  }
}
