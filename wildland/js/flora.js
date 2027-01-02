// Puts plants and stones into the world: near ones as full geometry, distant
// trees as small pictures taken of them from every side when the world loads.
import { LIGHTING, MEADOW, WATER } from "./common.js";
import { makeSprays, makeTree, makeBush, makeFern, makeFlower, makeReeds, makeRock, KINDS, VARIANTS } from "./plants.js";
import { hash2, makeNoise, smooth, clamp } from "./noise.js";
import { HALF, SIZE, M } from "./worldgen.js";
import { mat4, ortho, lookDir, mul, boxVisible, add, cross, norm } from "./mat.js";

const LAYOUT = [3, 3, 2, 4];
const ATTR = ["aPos", "aNrm", "aUv", "aData", "iA", "iB"];

const SPRAY_VS = `in vec3 aPos; in vec3 aNrm; in vec3 aCol; in vec2 aUv; out vec3 vN, vC; out vec2 vUv; out float vZ; void main(){ vN = aNrm; vC = aCol; vUv = aUv; vZ = aPos.z; gl_Position = vec4(aPos.xy, -aPos.z * 0.5, 1.0); }`;
const SPRAY_FS = `in vec3 vN, vC; in vec2 vUv; in float vZ; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b;
void main(){ float m = abs(vUv.x - 0.5) * 2.0; vec3 c = vC * mix(1.35, 1.0, smoothstep(0.0, 0.14, m)); float v = fract(vUv.y * 7.0 - m * 1.1); c *= 1.0 + 0.2 * smoothstep(0.12, 0.0, abs(v - 0.5)) * step(0.05, m); c *= 0.82 + 0.3 * vUv.y;
  vec3 n = normalize(vN); if (n.z < 0.0) n = -n; a = vec4(c, 1.0); b = vec4(n.xy * 0.5 + 0.5, sat(0.72 + vZ * 0.8), 1.0); }`;
// Halves the picture, weighting by coverage so that edges keep leaf colour.
const SPRAY_DOWN = `in vec2 vUv; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; uniform sampler2D tA, tB; uniform vec3 uAvg;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy) * 2; vec3 c = vec3(0.0), n = vec3(0.0); float w = 0.0; for (int i = 0; i < 4; i++) { ivec2 q = p + ivec2(i & 1, i >> 1); vec4 s = texelFetch(tA, q, 0); c += s.rgb * s.a; n += texelFetch(tB, q, 0).rgb * s.a; w += s.a; }
  a = vec4(sqrt(w > 0.0 ? mix(uAvg, c / w, min(1.0, w)) : uAvg), w * 0.25); b = vec4(w > 0.0 ? n / w : vec3(0.5, 0.5, 0.7), 1.0); }`;

const PLACE = MEADOW + `
in vec3 aPos; in vec3 aNrm; in vec2 aUv; in vec4 aData; in vec4 iA; in vec4 iB;
uniform int uCascade; uniform vec2 uSway; uniform float uRange;
out vec3 vPos, vN, vObj; out vec2 vUv; flat out float vLayer, vFade; out float vShade, vTint;
void main(){
  float s = iA.w, c = cos(iB.x), q = sin(iB.x), d = distance(iA.xyz, uCam.xyz);
  if (uRange > 0.0) s *= 1.0 - smoothstep(uRange * 0.72, uRange, d);
  vec3 p = aPos * s, n = aNrm; p.xz = mat2(c, q, -q, c) * p.xz; n.xz = mat2(c, q, -q, c) * n.xz;
  vec2 w = windAt(iA.xz); float t = uCam.w, ph = aData.w + iA.x * 0.7;
  p.xz += w * uSway.x * p.y * p.y + w * aData.z * uSway.y * s * (0.55 + 0.45 * sin(t * 2.3 + ph)) ;
  p.y += aData.z * uSway.y * s * length(w) * 0.35 * sin(t * 3.4 + ph * 1.7) - dot(w, w) * uSway.x * p.y * 0.12;
  vPos = iA.xyz + p; vN = n; vUv = aUv; vLayer = aData.x; vShade = aData.y; vTint = iB.y; vFade = iB.z; vObj = aPos * s;
  gl_Position = uCascade < 0 ? uViewProj * vec4(vPos, 1.0) : uShadowMat[uCascade] * vec4(vPos, 1.0);
}`;
const FADE = `if (vFade < 1.0 && vFade > -1.0) { float k = ign(gl_FragCoord.xy); if (vFade >= 0.0 ? k > vFade : k < -vFade) discard; }`;

export const LEAFLIGHT = `
vec3 leafLight(vec3 C, vec3 N, vec3 V, vec3 P, float shade, float through, float sh, float open){
  vec3 L = uLight.xyz; float nl = dot(N, L), wrap = sat((nl + 0.3) / 1.3); wrap *= mix(0.55, 1.0, shade);
  float back = pow(sat(dot(-V, L) * 0.5 + 0.5), 5.0) * 0.9 + 0.22 * sat(-nl);
  vec3 sun = uLightCol.rgb * sh, amb = skyLight(normalize(N + vec3(0.0, 0.35, 0.0))) * open * shade * mix(1.0, shade, 0.6) + uLightCol.rgb * max(uLight.y, 0.0) * 0.03 * open * (1.0 - N.y * 0.5);
  vec3 glow = C * vec3(1.35, 1.25, 0.45) * sqrt(C * 9.0);
  return C / PI * (sun * wrap + amb) + glow / PI * sun * back * through * shade + sun * ggx(N, V, L, 0.52) * 0.28 * shade;
}`;

const WOOD_FS = LIGHTING + `
in vec3 vPos, vN, vObj; in vec2 vUv; flat in float vLayer, vFade; in float vShade, vTint; out vec4 o; uniform sampler2DArray tCol, tNrm; uniform sampler2D tVeg;
void main(){ ${FADE}
  vec3 N = normalize(vN), c = texture(tCol, vec3(vUv, vLayer)).rgb, n = texture(tNrm, vec3(vUv, vLayer)).rgb; c *= c; float d = distance(vPos, uCam.xyz);
  vec3 dp = dFdx(vPos), dq = dFdy(vPos); vec2 du = dFdx(vUv), dv = dFdy(vUv); vec3 T = normalize(dp * dv.y - dq * du.y + 1e-6), B = normalize(cross(N, T));
  float flip = sign(du.x * dv.y - du.y * dv.x); N = normalize(N + (T * (n.x * 2.0 - 1.0) * flip + B * (n.y * 2.0 - 1.0)) * 0.9 * (1.0 - smoothstep(20.0, 90.0, d)));
  if (vLayer == 8.0) c = mix(c * vec3(0.55, 0.62, 0.72), c, smoothstep(2.0, 9.0, vObj.y));
  c = mix(c, vec3(0.06, 0.085, 0.022), smoothstep(1.1, 0.0, vObj.y + (c.r - 0.1) * 3.0) * 0.6);
  vec3 V = normalize(uCam.xyz - vPos), L = uLight.xyz; float nl = sat(dot(N, L)), sh = nl > 0.0 ? sunShadow(vPos, normalize(vN), ign(gl_FragCoord.xy), 5) : 0.0, open = mix(0.9, 0.5, texture(tVeg, mapUv(vPos.xz)).g);
  o = vec4(c / PI * (uLightCol.rgb * nl * sh + skyLight(N) * open * n.z * vShade) + uLightCol.rgb * sh * ggx(N, V, L, 0.8) * 0.4, 1.0); }`;

const LEAF_FS = LIGHTING + LEAFLIGHT + `
in vec3 vPos, vN, vObj; in vec2 vUv; flat in float vLayer, vFade; in float vShade, vTint; out vec4 o; uniform sampler2DArray tLeaf, tLeafN; uniform sampler2D tVeg;
const vec3 INK[9] = vec3[9](vec3(0.07, 0.115, 0.025), vec3(0.78, 0.77, 0.72), vec3(0.72, 0.42, 0.02), vec3(0.62, 0.035, 0.014), vec3(0.16, 0.19, 0.62), vec3(0.58, 0.22, 0.42), vec3(0.055, 0.03, 0.016), vec3(0.10, 0.145, 0.04), vec3(0.28, 0.12, 0.5));
void main(){ ${FADE}
  vec3 N = normalize(vN), V = normalize(uCam.xyz - vPos), C; float through = 1.0, shade = vShade;
  if (vLayer >= 0.0) {
    vec2 e = vec2(textureSize(tLeaf, 0).xy), dx = dFdx(vUv) * e, dy = dFdy(vUv) * e; float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); vec4 c = texture(tLeaf, vec3(vUv, vLayer));
    if (c.a * (1.0 + 0.12 * min(lod, 3.0)) < mix(0.42, 0.04 + 0.92 * ign(gl_FragCoord.yx + 17.0), sat(lod * 0.45))) discard;
    vec3 n = texture(tLeafN, vec3(vUv, vLayer)).rgb; C = c.rgb * c.rgb; vec3 p = dFdx(vPos), q = dFdy(vPos); vec2 du = dFdx(vUv), dv = dFdy(vUv); vec3 T = normalize((p * dv.y - q * du.y) * sign(du.x * dv.y - du.y * dv.x) + 1e-6), G = normalize(cross(p, q)); if (dot(G, V) < 0.0) G = -G; vec3 B = normalize(cross(G, T)); B *= sign(dot(B, (q * du.x - p * dv.x) * sign(du.x * dv.y - du.y * dv.x)));
    vec2 m = n.xy * 2.0 - 1.0; vec3 K = normalize(T * m.x + B * m.y + G * 0.8); N = normalize(N * 1.1 + K * 0.75 * (1.0 - smoothstep(15.0, 110.0, distance(vPos, uCam.xyz)) * 0.6)); shade *= n.z;
    vec3 warm = C * vec3(1.27, 1.04, 0.8), cool = C * vec3(0.86, 0.97, 0.96); C = mix(cool, warm, vTint) * (0.86 + 0.28 * fract(vTint * 7.0));
  } else { C = INK[int(-vLayer) - 1] * (0.82 + 0.36 * fract(vTint * 5.0)); through = 0.8; if (dot(N, V) < 0.0) N = normalize(N + V * 0.5); }
  float sh = sunShadow(vPos, N, ign(gl_FragCoord.xy), 4), open = mix(1.0, 0.55, texture(tVeg, mapUv(vPos.xz)).g * (1.0 - smoothstep(1.0, 11.0, vObj.y)));
  o = vec4(leafLight(C, N, V, vPos, shade, through, sh, open), 1.0); }`;

const LEAF_SHADOW = `in vec3 vPos, vN, vObj; in vec2 vUv; flat in float vLayer, vFade; in float vShade, vTint; uniform sampler2DArray tLeaf; void main(){ if (vLayer >= 0.0 && vLayer < 6.5 && texture(tLeaf, vec3(vUv, vLayer)).a < 0.4) discard; }`;

const STONE_FS = LIGHTING + MEADOW + `
in vec3 vPos, vN, vObj; in vec2 vUv; flat in float vLayer, vFade; in float vShade, vTint; out vec4 o; uniform sampler2DArray tCol, tNrm; uniform sampler2D tWater;` + WATER + `
void main(){ vec3 N = normalize(vN), w = pow(abs(N), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vObj + vTint * 17.0, c = vec3(0.0), nn = vec3(0.0); float a = 0.0, k = 3.3;
  for (int i = 0; i < 3; i++) { if (w[i] < 0.03) continue; vec2 s = (i == 0 ? q.zy : i == 1 ? q.xz : q.xy) / k; vec4 t = texture(tCol, vec3(s, 3.0)), m = texture(tNrm, vec3(s, 3.0)); c += t.rgb * t.rgb * w[i]; a += m.z * w[i]; vec2 b = m.xy * 2.0 - 1.0; nn += (i == 0 ? vec3(0.0, b.y, b.x) : i == 1 ? vec3(b.x, 0.0, b.y) : vec3(b.x, b.y, 0.0)) * w[i]; }
  c *= mix(vec3(0.85, 0.87, 0.9), vec3(1.15, 1.06, 0.95), fract(vTint * 3.7)); vec4 veg = texture(tVeg, mapUv(vPos.xz)); vec3 M = normalize(N + nn * 0.95); float y = vPos.y;
  float moss = smoothstep(0.35, 0.8, N.y + nn.x * 0.3 + (texture(tNoise, vPos.xz / 2.3 + vPos.y * 0.2).r - 0.5) * 1.3) * sat(veg.b * 0.5 + veg.g * 0.8) * (1.0 - smoothstep(280.0, 420.0, y)); c = mix(c, mix(vec3(0.05, 0.075, 0.016), vec3(0.095, 0.115, 0.03), a), moss * 0.85); M = normalize(mix(M, N, moss * 0.5));
  float snow = smoothstep(470.0, 590.0, y) * smoothstep(0.45, 0.75, N.y); c = mix(c, vec3(0.8, 0.83, 0.87), snow);
  float wl = waterLevel(vPos.xz), damp = 1.0 - smoothstep(0.02, 0.3, y - wl); c *= mix(1.0, 0.45, damp); vec3 V = normalize(uCam.xyz - vPos), L = uLight.xyz; float nl = sat(dot(M, L)), sh = nl > 0.0 ? sunShadow(vPos, N, ign(gl_FragCoord.xy), 5) : 0.0, open = mix(1.0, 0.5, veg.g) * mix(vShade, 1.0, 0.25) * a;
  o = vec4(c / PI * (uLightCol.rgb * nl * sh + skyLight(M) * open) + uLightCol.rgb * sh * ggx(M, V, L, mix(0.82, 0.3, damp)) * 0.6, 1.0); }`;

// --- distant trees ---------------------------------------------------------
const OCT = `
vec2 octEnc(vec3 d){ d.y = max(d.y, 0.0); d /= abs(d.x) + d.y + abs(d.z); return vec2(d.x + d.z, d.x - d.z); }
vec3 octDec(vec2 e){ vec3 d = vec3((e.x + e.y) * 0.5, 0.0, (e.x - e.y) * 0.5); d.y = 1.0 - abs(d.x) - abs(d.z); return normalize(d); }`;
const FRAMES = 8;

const SNAP_VS = `in vec3 aPos; in vec3 aNrm; in vec2 aUv; in vec4 aData; uniform mat4 uVP; out vec3 vN; out vec2 vUv; flat out float vLayer; out float vShade; out float vY; void main(){ vN = aNrm; vUv = aUv; vLayer = aData.x; vShade = aData.y; vY = aPos.y; gl_Position = uVP * vec4(aPos, 1.0); }`;
const SNAP_FS = `in vec3 vN; in vec2 vUv; flat in float vLayer; in float vShade, vY; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b; uniform sampler2DArray tLeaf, tLeafN, tCol;
void main(){ vec3 c; float s = vShade; if (vLayer < 6.5) { vec4 t = texture(tLeaf, vec3(vUv, vLayer)); if (t.a < 0.3) discard; c = t.rgb; s *= texture(tLeafN, vec3(vUv, vLayer)).b; } else { c = texture(tCol, vec3(vUv, vLayer)).rgb; if (vLayer == 8.0) c *= mix(0.78, 1.0, smoothstep(2.0, 9.0, vY)); } a = vec4(c, 1.0); b = vec4(normalize(vN) * 0.5 + 0.5, s); }`;

const FAR_VS = OCT + `
uniform sampler2D tTrees; uniform int uBase, uCascade; uniform vec2 uNear; uniform vec4 uSize[8]; // centre height, half size
out vec2 vUv; flat out vec4 vF; flat out vec2 vC; flat out float vLayer, vTint, vFade; out vec3 vPos; flat out float vScale;
void main(){
  int i = uBase + gl_InstanceID; ivec2 p = ivec2((i & 511) * 2, i >> 9); vec4 A = texelFetch(tTrees, p, 0), B = texelFetch(tTrees, p + ivec2(1, 0), 0);
  float layer = B.y; vec4 z = uSize[int(layer)]; vec3 c = A.xyz + vec3(0.0, z.x * A.w, 0.0), v = uCascade < 0 ? uCam.xyz - c : uLight.xyz; float d = length(v); v /= d;
  vFade = uCascade < 0 ? smoothstep(uNear.x, uNear.y, distance(A.xyz, uCam.xyz)) : 1.0;
  vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), v)), u = cross(v, r); vec2 q = vec2((gl_VertexID == 1 || gl_VertexID == 2 || gl_VertexID == 4) ? 1.0 : -1.0, (gl_VertexID == 2 || gl_VertexID >= 4) ? 1.0 : -1.0);
  float cr = cos(B.x), sr = sin(B.x); vec3 o = v; o.xz = mat2(cr, -sr, sr, cr) * o.xz; vec2 e = (octEnc(o) * 0.5 + 0.5) * ${FRAMES - 1}.0; vec2 b = min(floor(e), ${FRAMES - 2}.0);
  vF = vec4(b, e - b); vC = vec2(cr, sr); vLayer = layer; vTint = B.z; vUv = q * 0.5 + 0.5; vScale = A.w; vPos = c + (r * q.x + u * q.y) * z.y * A.w + v * z.y * A.w * 0.15;
  gl_Position = vFade <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : uCascade < 0 ? uViewProj * vec4(vPos, 1.0) : uShadowMat[uCascade] * vec4(vPos, 1.0);
}`;
const FAR_IN = `in vec2 vUv; flat in vec4 vF; flat in vec2 vC; flat in float vLayer, vTint, vFade; in vec3 vPos; flat in float vScale; uniform sampler2DArray tFar, tFarN;
vec3 frameUv(float n){ vec2 f = vF.xy + step(vec2(fract(n * 7.13), n), vF.zw); return vec3((f + clamp(vUv, 0.01, 0.99)) / ${FRAMES}.0, vLayer); }`;
const FAR_FS = LIGHTING + LEAFLIGHT + FAR_IN + `out vec4 o; uniform sampler2D tVeg;
void main(){ float k = ign(gl_FragCoord.xy); if (vFade < 1.0 && k > vFade) discard; vec3 u = frameUv(fract(k * 3.7 + 0.21)); vec2 e = vec2(textureSize(tFar, 0).xy), dx = dFdx(vUv) * e / ${FRAMES}.0, dy = dFdy(vUv) * e / ${FRAMES}.0; float lod = clamp(0.5 * log2(max(dot(dx, dx), dot(dy, dy))), 0.0, 3.0);
  vec4 c = textureLod(tFar, u, lod); if (c.a * (1.0 + 0.1 * lod) < mix(0.4, 0.05 + 0.9 * ign(gl_FragCoord.yx + 17.0), sat(0.35 + lod * 0.4))) discard; vec4 n = textureLod(tFarN, u, lod); vec3 N = n.xyz * 2.0 - 1.0; N.xz = mat2(vC.x, vC.y, -vC.y, vC.x) * N.xz; N = normalize(N); vec3 C = c.rgb * c.rgb; C = mix(C * vec3(0.86, 0.97, 0.96), C * vec3(1.27, 1.04, 0.8), vTint) * (0.86 + 0.28 * fract(vTint * 7.0));
  vec3 V = normalize(uCam.xyz - vPos); float d = distance(vPos, uCam.xyz); float sh = sunShadow(vPos + uLight.xyz * 1.5, N, k, 3); float y = vUv.y; float crowd = texture(tVeg, mapUv(vPos.xz)).g; float low = mix(1.0, smoothstep(-0.1, 0.75, y), crowd * 0.75 * smoothstep(60.0, 300.0, d)); o = vec4(leafLight(C, N, V, vPos, n.a * low, 0.75, sh * mix(1.0, low, 0.5), 1.0), 1.0); }`;
const FAR_SHADOW = FAR_IN + `void main(){ if (texture(tFar, vec3((vF.xy + step(0.5, vF.zw) + clamp(vUv, 0.01, 0.99)) / ${FRAMES}.0, vLayer)).a < 0.42) discard; }`;

const CELLM = 128, NEAR1 = 30, NEAR2 = 105;

export class Flora {
  constructor(e) {
    this.e = e;
    const g = (this.g = e.g), seed = e.world.seed;
    this.noise = makeNoise(seed + 71);
    const L = (this.leafSize = 512);
    this.leaf = g.texture({ w: L, h: L, d: 6, target: "array", fmt: "rgba8", mips: true, maxLevel: 6, aniso: 4 });
    this.leafN = g.texture({ w: L, h: L, d: 6, target: "array", fmt: "rgba8", mips: true, maxLevel: 6 });
    const F = e.q.frames * FRAMES, n = KINDS.length * VARIANTS;
    this.far = g.texture({ w: F, h: F, d: n, target: "array", fmt: "rgba8", mips: true, maxLevel: 3 });
    this.farN = g.texture({ w: F, h: F, d: n, target: "array", fmt: "rgba8", mips: true, maxLevel: 3 });
    this.p = {
      spray: g.program("leaf spray", SPRAY_VS, SPRAY_FS, ["aPos", "aNrm", "aCol", "aUv"]), sprayDown: g.quad("leaf card", SPRAY_DOWN),
      wood: g.program("bark", PLACE, WOOD_FS, ATTR), leaf: g.program("leaves", PLACE, LEAF_FS, ATTR), stone: g.program("stone", PLACE, STONE_FS, ATTR), shade: g.program("plant shadow", PLACE, LEAF_SHADOW, ATTR),
      snap: g.program("tree portrait", SNAP_VS, SNAP_FS, ATTR.slice(0, 4)), far: g.program("far trees", FAR_VS, FAR_FS), farShade: g.program("far tree shadow", FAR_VS, FAR_SHADOW),
    };
    this.sizes = new Float32Array(32);
    this.layForest();
  }
  /** A mesh with room for its instances. */
  plant(m, max = 512) {
    const g = this.g, mesh = g.mesh(m.v, LAYOUT, m.idx);
    mesh.wood = m.wood; mesh.leaf = m.leaf; mesh.max = max; mesh.data = new Float32Array(max * 8); mesh.buf = g.dynamicBuffer(max * 8);
    g.instances(mesh, mesh.buf, [4, 4]);
    mesh.n = 0; mesh.parts = [0, 0, 0, 0];
    return mesh;
  }
  put(mesh, x, y, z, s, rot, tint, fade) {
    if (mesh.n >= mesh.max) return;
    const d = mesh.data, o = mesh.n++ * 8;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = s; d[o + 4] = rot; d[o + 5] = tint; d[o + 6] = fade; d[o + 7] = 0;
  }
  drawPart(mesh, from, count, wood) {
    const gl = this.g.gl;
    if (!count || !(wood ? mesh.wood : mesh.leaf)) return;
    gl.bindVertexArray(mesh.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, from * 32);
    gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, from * 32 + 16);
    gl.drawElementsInstanced(gl.TRIANGLES, wood ? mesh.wood : mesh.leaf, gl.UNSIGNED_INT, wood ? 0 : mesh.wood * 4, count);
  }

  layForest() {
    const { trees } = this.e.world, gr = this.e.ground, n = trees.length / 4, C = SIZE / CELLM;
    const bins = Array.from({ length: C * C }, () => []);
    for (let i = 0; i < n; i++) bins[Math.floor((trees[i * 4 + 1] + HALF) / CELLM) * C + Math.floor((trees[i * 4] + HALF) / CELLM)].push(i);
    const W = 1024, H = Math.max(1, Math.ceil(n / 512)), d = new Float32Array(W * H * 4);
    this.cells = []; this.cellAt = new Array(C * C); this.trees = d; this.treeCount = n;
    let k = 0;
    for (let b = 0; b < bins.length; b++) {
      const list = bins[b];
      if (!list.length) continue;
      list.sort((p, q) => hash2(p, 1) - hash2(q, 1)); // any prefix is an even sample
      const c = { start: k, n: list.length, x: (b % C) * CELLM - HALF, z: ((b / C) | 0) * CELLM - HALF, lo: 1e9, hi: -1e9 };
      for (const i of list) {
        const x = trees[i * 4], z = trees[i * 4 + 1], y = gr.height(x, z) - 0.12, o = k++ * 8;
        c.lo = Math.min(c.lo, y); c.hi = Math.max(c.hi, y);
        d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = trees[i * 4 + 2];
        d[o + 4] = hash2(i, 3) * 6.283; d[o + 5] = trees[i * 4 + 3] * VARIANTS + (hash2(i, 4) < 0.5 ? 0 : 1); d[o + 6] = clamp(0.5 + (hash2(i, 5) - 0.5) * 0.9 + this.noise.fbm(x * 0.006, z * 0.006, 2) * 0.5); d[o + 7] = 0;
      }
      this.cells.push(c); this.cellAt[b] = c;
    }
    this.treeTex = this.g.texture({ w: W, h: H, fmt: "rgba32f", linear: false, data: d });
  }

  jobs() {
    const g = this.g, gl = g.gl, seed = this.e.world.seed, out = [];
    let sprays, big, bigT, depth;
    const L = this.leafSize;
    out.push(() => {
      sprays = makeSprays(seed);
      big = [0, 1].map(() => g.texture({ w: L * 2, h: L * 2, fmt: "rgba16f", linear: false })); depth = g.texture({ w: L * 2, h: L * 2, fmt: "depth24", linear: false }); bigT = g.target(big, depth);
    });
    for (let i = 0; i < 6; i++) out.push(() => {
      const s = sprays[i], m = g.mesh(new Float32Array(s.v), [3, 3, 3, 2], new Uint32Array(s.i));
      g.begin(bigT); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.5, 0.7, 0]); gl.clearBufferfv(gl.DEPTH, 0, [1]);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); g.use(this.p.spray); g.draw(m);
      const t = g.target([[this.leaf, i], [this.leafN, i]]);
      g.blit(this.p.sprayDown, t, { tA: big[0], tB: big[1], uAvg: s.average().map((v) => v * 0.9) });
      g.free(t); gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.vb);
      if (i === 5) { g.mipmap(this.leaf); g.mipmap(this.leafN); g.free(bigT, ...big, depth); }
    });
    this.meshes = [[], []];
    const F = this.e.q.frames; let shot;
    for (let k = 0; k < KINDS.length; k++) for (let v = 0; v < VARIANTS; v++) out.push(() => {
      const i = k * VARIANTS + v, a = makeTree(k, v, 0, seed), b = makeTree(k, v, 1, seed);
      const A = (this.meshes[0][i] = this.plant(a, 400)); this.meshes[1][i] = this.plant(b, 3000);
      const cy = a.height * 0.5 - 0.2, R = Math.max(a.height * 0.5 + 0.5, a.radius) * 1.03; this.sizes.set([cy, R, a.radius, a.trunk], i * 4);
      shot ??= g.texture({ w: F * FRAMES, h: F * FRAMES, fmt: "depth24", linear: false });
      const t = g.target([[this.far, i], [this.farN, i]], shot), vp = mat4(), view = mat4(), proj = mat4();
      g.begin(t); const avg = [[0.15, 0.21, 0.13], [0.2, 0.26, 0.17], [0.24, 0.31, 0.13], [0.3, 0.37, 0.15]][k];
      gl.clearBufferfv(gl.COLOR, 0, [...avg, 0]); gl.clearBufferfv(gl.COLOR, 1, [0.5, 0.75, 0.5, 0.7]); gl.clearBufferfv(gl.DEPTH, 0, [1]); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      g.use(this.p.snap, { tLeaf: this.leaf, tLeafN: this.leafN, tCol: this.e.mats.col });
      for (let y = 0; y < FRAMES; y++) for (let x = 0; x < FRAMES; x++) {
        const ex = (x / (FRAMES - 1)) * 2 - 1, ey = (y / (FRAMES - 1)) * 2 - 1, d = [(ex + ey) / 2, 0, (ex - ey) / 2]; d[1] = 1 - Math.abs(d[0]) - Math.abs(d[2]); const dir = norm(d);
        lookDir(view, add([0, cy, 0], dir, R * 2), [-dir[0], -dir[1], -dir[2]]); ortho(proj, -R, R, -R, R, 0, R * 4); mul(vp, proj, view);
        gl.viewport(x * F, y * F, F, F); g.set({ uVP: vp }); g.draw(A);
      }
      g.free(t);
      if (i === KINDS.length * VARIANTS - 1) { g.mipmap(this.far); g.mipmap(this.farN); g.free(shot); }
    });
    out.push(() => this.layCover());
    return out;
  }

  /** Everything smaller than a tree, sown cell by cell around the player. */
  layCover() {
    const e = this.e, gr = e.ground, seed = e.world.seed, N = this.noise, veg = gr.veg, aux = gr.aux, lush = 0.5 + 0.5 * e.q.grass;
    const rocks = [0, 1, 2, 3].map((i) => this.plant(makeRock(seed * 7 + i, 3), 700)), pebbles = [0, 1].map((i) => this.plant(makeRock(seed * 7 + 9 + i, 1), 4000));
    const bush = [0, 1].map((i) => this.plant(makeBush(seed + i, 0), 400)), ferns = [0, 1].map((i) => this.plant(makeFern(seed + i), 1600)), reeds = [this.plant(makeReeds(seed), 900)];
    const flowers = [0, 1, 2, 3, 4].map((i) => this.plant(makeFlower(i, seed + i), 2200));
    const site = (x, z) => { const o = gr.cellOf(x, z) * 4; return { grass: veg[o] / 255, forest: veg[o + 1] / 255, moist: veg[o + 2] / 255, gravel: aux[o + 3] / 255, shore: aux[o + 1] / 255 * 60 }; };
    const slopeAt = (x, z) => Math.hypot(...gr.grad(x, z));
    const group = (o) => ({ cache: new Map(), ...o });
    this.groups = [
      group({ name: "rocks", cell: 48, range: 330, meshes: rocks, stone: true, cast: true, solid: true, sway: [0, 0], sow: (x0, z0, c, r, put) => {
        for (let k = 0; k < 26; k++) {
          const x = x0 + r() * c, z = z0 + r() * c, s = site(x, z), y = gr.base(x, z), q = r(), size = r(), sl = slopeAt(x, z);
          const want = 0.035 * s.grass + 0.4 * s.gravel + 0.55 * smooth(0.5, 0.75, sl) * (1 - smooth(1.0, 1.2, sl)) + (y > 1 && y < 4 ? 0.12 : 0) + 0.05 * s.forest + smooth(300, 460, y) * 0.18;
          if (q > want || y < -2.5) continue;
          put((r() * 4) | 0, x, gr.height(x, z) - 0.12, z, 0.35 + 1.9 * size ** 4 + 0.6 * size, r() * 6.28, r());
        } } }),
      group({ name: "pebbles", cell: 16, range: 52, meshes: pebbles, stone: true, sway: [0, 0], sow: (x0, z0, c, r, put) => {
        for (let k = 0; k < 120; k++) {
          const x = x0 + r() * c, z = z0 + r() * c, s = site(x, z), y = gr.base(x, z), q = r();
          if (q > 0.9 * s.gravel + 0.02 + 0.4 * smooth(0.5, 0.8, slopeAt(x, z)) + (y > 0.2 && y < 3.5 ? 0.22 : 0)) continue;
          put((r() * 2) | 0, x, gr.height(x, z) - 0.02, z, 0.05 + 0.2 * r() ** 3, r() * 6.28, r());
        } } }),
      group({ name: "bushes", cell: 32, range: 190, meshes: bush, cast: true, sway: [0.03, 0.9], sow: (x0, z0, c, r, put) => {
        for (let k = 0; k < 44; k++) {
          const x = x0 + r() * c, z = z0 + r() * c, s = site(x, z), q = r(), p = N.fbm(x * 0.021, z * 0.021 + 7, 2);
          const edge = s.forest * (1 - s.forest) * 4;
          if (q > (edge * 0.5 + 0.10 * s.forest + 0.05 * s.grass) * smooth(-0.1, 0.3, p) * 1.6 || slopeAt(x, z) > 0.85) continue;
          const y = gr.height(x, z); if (y < 3 || y > 430 || y < gr.waterAt(x, z) + 0.2) continue;
          put((r() * 2) | 0, x, y - 0.08, z, 0.6 + 1.05 * r() * r(), r() * 6.28, 0.2 + 0.7 * r());
        } } }),
      group({ name: "ferns", cell: 16, range: 78, meshes: ferns, cast: true, sway: [0.05, 0.8], sow: (x0, z0, c, r, put) => {
        const n = Math.round(70 * lush);
        for (let k = 0; k < n; k++) {
          const x = x0 + r() * c, z = z0 + r() * c, s = site(x, z), q = r(), p = N.fbm(x * 0.045 + 3, z * 0.045, 2);
          if (q > smooth(0.25, 0.7, s.forest) * smooth(-0.12, 0.22, p) * (0.35 + 0.8 * s.moist) || slopeAt(x, z) > 0.9) continue;
          const y = gr.height(x, z); if (y < gr.waterAt(x, z) + 0.1 || y > 400) continue;
          put((r() * 2) | 0, x, y, z, 0.6 + 0.65 * r(), r() * 6.28, 0.15 + 0.7 * r());
        } } }),
      group({ name: "flowers", cell: 12, range: 44, meshes: flowers, sway: [0.5, 0.5], sow: (x0, z0, c, r, put) => {
        const n = Math.round(150 * lush);
        for (let k = 0; k < n; k++) {
          const x = x0 + r() * c, z = z0 + r() * c, s = site(x, z), q = r(), a = N.fbm(x * 0.03 + 11, z * 0.03, 3), t = N.fbm(x * 0.017 + 40, z * 0.017, 2), u = r();
          if (q > s.grass * (1 - s.forest * 0.9) * smooth(0.02, 0.34, a) * 0.95 + 0.012 * s.grass || slopeAt(x, z) > 0.7) continue;
          const y = gr.height(x, z); if (y < 3.2 || y < gr.waterAt(x, z) + 0.12) continue;
          const type = y > 260 ? (u < 0.5 ? 2 : 3) : t > 0.22 ? (u < 0.75 ? 1 : 0) : t > 0.02 ? (u < 0.7 ? 0 : 3) : t > -0.18 ? (u < 0.55 ? 3 : u < 0.8 ? 2 : 0) : u < 0.5 ? 4 : 2;
          put(type, x, y, z, (0.8 + 0.5 * r()) * (type === 1 ? 0.9 : 1.1), r() * 6.28, r());
        } } }),
      group({ name: "reeds", cell: 24, range: 130, meshes: reeds, sway: [0.09, 0.5], sow: (x0, z0, c, r, put) => {
        for (let k = 0; k < 200; k++) {
          const x = x0 + r() * c, z = z0 + r() * c, q = r(), w = gr.waterAt(x, z); if (w < 2) continue;
          const y = gr.height(x, z), d = w - y; if (d < -0.22 || d > 0.5) continue;
          const o = gr.cellOf(x, z) * 4; if (gr.flow[o + 2] > 40 || q > smooth(0.0, 0.22, N.fbm(x * 0.02 + 5, z * 0.02 + 90, 2)) || slopeAt(x, z) > 0.42) continue;
          put(0, x, y, z, 0.7 + 0.45 * r(), r() * 6.28, r());
        } } }),
    ];
    this.e.stats = {};
  }
  cellFor(gp, ix, iz) {
    const key = ix * 100003 + iz;
    let c = gp.cache.get(key);
    if (c) { c.used = this.e.frame; return c; }
    if (this.budget <= 0) return null;
    this.budget--;
    let a = (Math.imul(ix, 73856093) ^ Math.imul(iz, 19349663) ^ this.e.world.seed * 83492791 ^ gp.cell * 7 + gp.range) >>> 0;
    const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const list = []; let lo = 1e9, hi = -1e9;
    gp.sow(ix * gp.cell, iz * gp.cell, gp.cell, r, (m, x, y, z, s, rot, tint) => { list.push(m, x, y, z, s, rot, tint); lo = Math.min(lo, y); hi = Math.max(hi, y + s * 2.5); });
    c = { list: Float32Array.from(list), lo: lo - 1, hi: hi + 0.5, used: this.e.frame, x: ix * gp.cell, z: iz * gp.cell };
    gp.cache.set(key, c);
    if (gp.cache.size > 1600) for (const [k, v] of gp.cache) if (v.used < this.e.frame - 400) gp.cache.delete(k);
    return c;
  }

  prepare(e) {
    const [ex, ey, ez] = e.eye, planes = e.planes, C = SIZE / CELLM, D = this.trees, sh = e.shadows;
    for (const set of this.meshes) for (const m of set) m.n = 0;
    // Near trees: once for the eye, then once for each of the two near shadow maps.
    const near = (this.near ??= []); near.length = 0;
    const r = NEAR2 + 12;
    for (let iz = Math.floor((ez - r + HALF) / CELLM); iz <= Math.floor((ez + r + HALF) / CELLM); iz++) for (let ix = Math.floor((ex - r + HALF) / CELLM); ix <= Math.floor((ex + r + HALF) / CELLM); ix++) {
      if (ix < 0 || iz < 0 || ix >= C || iz >= C) continue;
      const c = this.cellAt[iz * C + ix];
      if (c) for (let i = c.start; i < c.start + c.n; i++) { const o = i * 8, d = Math.hypot(D[o] - ex, D[o + 1] - ey, D[o + 2] - ez); if (d < r) near.push(o, d); }
    }
    const inside = (p, x, y, z, rad) => { for (const q of p) if (q[0] * x + q[1] * y + q[2] * z + q[3] < -rad) return false; return true; };
    const mark = (k) => { for (const set of this.meshes) for (const m of set) m.parts[k] = m.n; };
    for (let i = 0; i < near.length; i += 2) {
      const o = near[i], d = near[i + 1], s = D[o + 3], k = D[o + 5], h = this.sizes[k * 4], R = this.sizes[k * 4 + 1] * s;
      if (!inside(planes, D[o], D[o + 1] + h * s, D[o + 2], R + 1)) continue;
      const a = clamp((d - NEAR1) / 7), b = clamp((d - NEAR2) / 10);
      if (a < 1) this.put(this.meshes[0][k], D[o], D[o + 1], D[o + 2], s, D[o + 4], D[o + 6], a <= 0 ? 1 : 1 - a);
      if (a > 0 && b < 1) this.put(this.meshes[1][k], D[o], D[o + 1], D[o + 2], s, D[o + 4], D[o + 6], a < 1 ? -(1 - a) : b > 0 ? 1 - b : 1);
    }
    mark(1);
    for (let c = 0; c < 2; c++) {
      const set = this.meshes[c];
      for (let i = 0; i < near.length; i += 2) {
        const o = near[i], s = D[o + 3], k = D[o + 5], R = this.sizes[k * 4 + 1] * s;
        if (inside(sh.planes[c], D[o], D[o + 1] + this.sizes[k * 4] * s, D[o + 2], R)) this.put(set[k], D[o], D[o + 1], D[o + 2], s, D[o + 4], D[o + 6], 1);
      }
      mark(2 + c);
    }
    for (const set of this.meshes) for (const m of set) if (m.n) this.g.stream(m.buf, m.data, m.n * 8);

    // Cover.
    this.budget = e.frame < 3 || this.fill ? 1e9 : 10;
    this.fill = false;
    let count = 0;
    for (const gp of this.groups) {
      for (const m of gp.meshes) m.n = 0;
      const R = gp.range * (gp.stone ? 1 : 0.6 + 0.4 * e.q.grass), c = gp.cell; gp.reach = R;
      const x0 = Math.floor((ex - R) / c), x1 = Math.floor((ex + R) / c), z0 = Math.floor((ez - R) / c), z1 = Math.floor((ez + R) / c);
      const near = [];
      for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
        const dx = Math.max(ix * c - ex, 0, ex - (ix + 1) * c), dz = Math.max(iz * c - ez, 0, ez - (iz + 1) * c), d = Math.hypot(dx, dz);
        if (d > R) continue;
        const q = this.cellFor(gp, ix, iz);
        if (!q || !q.list.length) continue;
        if (gp.cast && d < 34) near.push(q);
        if (!boxVisible(planes, q.x - 1, q.lo, q.z - 1, q.x + c + 1, q.hi, q.z + c + 1)) continue;
        const l = q.list;
        for (let i = 0; i < l.length; i += 7) this.put(gp.meshes[l[i]], l[i + 1], l[i + 2], l[i + 3], l[i + 4], l[i + 5], l[i + 6], 1);
      }
      for (const m of gp.meshes) m.parts[1] = m.n;
      for (const q of near) { const l = q.list; for (let i = 0; i < l.length; i += 7) if (Math.abs(l[i + 1] - ex) < 48 && Math.abs(l[i + 3] - ez) < 48) this.put(gp.meshes[l[i]], l[i + 1], l[i + 2], l[i + 3], l[i + 4], l[i + 5], l[i + 6], 1); }
      for (const m of gp.meshes) { m.parts[2] = m.n; count += m.n; if (m.n) this.g.stream(m.buf, m.data, m.n * 8); }
    }
    if (e.stats) { e.stats.near = near.length / 2; e.stats.cover = count; }
  }

  bindFar(prog, cascade, extra) {
    this.g.use(prog, { ...extra, tTrees: this.treeTex, tFar: this.far, tFarN: this.farN, uSize: this.sizes, uCascade: cascade, uNear: [NEAR2, NEAR2 + 10] });
  }
  drawFar(prog, planes, eye, limit) {
    const gl = this.g.gl, base = prog.u.uBase.loc;
    gl.bindVertexArray(this.g.emptyVao);
    let n = 0;
    for (const c of this.cells) {
      const dx = Math.max(c.x - eye[0], 0, eye[0] - c.x - CELLM), dz = Math.max(c.z - eye[2], 0, eye[2] - c.z - CELLM), d = Math.hypot(dx, dz);
      if (d > limit || !boxVisible(planes, c.x - 6, c.lo, c.z - 6, c.x + CELLM + 6, c.hi + 26, c.z + CELLM + 6)) continue;
      const k = Math.ceil(c.n * clamp(2400 / Math.max(d, 1), 0.4, 1));
      gl.uniform1i(base, c.start);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, k);
      n += k;
    }
    return n;
  }
  cast(e, sh, c) {
    const g = this.g, p = this.p;
    if (c < 2) {
      g.use(p.shade, { tLeaf: this.leaf, tVeg: e.terrain.veg, tNoise: e.mats.noise, uCascade: c, uSway: [0.0016, 0.55], uRange: 0 });
      for (const m of this.meshes[c]) { const a = m.parts[1 + c], n = m.parts[2 + c] - a; this.drawPart(m, a, n, true); this.drawPart(m, a, n, false); }
      for (const gp of this.groups) if (gp.cast) { g.set({ uSway: gp.sway, uRange: gp.reach }); for (const m of gp.meshes) { const a = m.parts[1], n = m.parts[2] - a; this.drawPart(m, a, n, true); this.drawPart(m, a, n, false); } }
    } else {
      this.bindFar(p.farShade, c, {});
      this.drawFar(p.farShade, sh.planes[c], sh.centres[c], sh.radii[c] * 1.5 + 200);
    }
  }
  draw(e, shared) {
    const g = this.g, gl = g.gl, p = this.p, base = { ...shared, tVeg: e.terrain.veg, tLeaf: this.leaf, tLeafN: this.leafN, uCascade: -1, uSway: [0.0016, 0.55], uRange: 0 };
    gl.disable(gl.CULL_FACE);
    g.use(p.wood, base);
    for (const set of this.meshes) for (const m of set) this.drawPart(m, 0, m.parts[1], true);
    for (const gp of this.groups) if (!gp.stone) { g.set({ uSway: gp.sway, uRange: gp.reach }); for (const m of gp.meshes) this.drawPart(m, 0, m.parts[1], true); }
    g.use(p.stone, { ...base, tWater: e.terrain.water, uSway: [0, 0] });
    for (const gp of this.groups) if (gp.stone) { g.set({ uRange: gp.reach }); for (const m of gp.meshes) this.drawPart(m, 0, m.parts[1], true); }
    g.use(p.leaf, base);
    for (const set of this.meshes) for (const m of set) this.drawPart(m, 0, m.parts[1], false);
    for (const gp of this.groups) if (!gp.stone) { g.set({ uSway: gp.sway, uRange: gp.reach }); for (const m of gp.meshes) this.drawPart(m, 0, m.parts[1], false); }
    this.bindFar(p.far, -1, { ...shared, tVeg: e.terrain.veg });
    const n = this.drawFar(p.far, e.planes, e.eye, 9000);
    if (e.stats) e.stats.far = n;
  }
  /** Trunks and boulders near a point, for walking into. */
  *solids(x, z, r) {
    const C = SIZE / CELLM, D = this.trees;
    for (let iz = Math.floor((z - r + HALF) / CELLM); iz <= Math.floor((z + r + HALF) / CELLM); iz++) for (let ix = Math.floor((x - r + HALF) / CELLM); ix <= Math.floor((x + r + HALF) / CELLM); ix++) {
      const c = ix >= 0 && iz >= 0 && ix < C && iz < C ? this.cellAt[iz * C + ix] : null;
      if (c) for (let i = c.start; i < c.start + c.n; i++) { const o = i * 8; if (Math.abs(D[o] - x) < r && Math.abs(D[o + 2] - z) < r) yield [D[o], D[o + 1], D[o + 2], this.sizes[D[o + 5] * 4 + 3] * D[o + 3] + 0.05, 30]; }
    }
    const gp = this.groups[0];
    for (let iz = Math.floor((z - r) / gp.cell); iz <= Math.floor((z + r) / gp.cell); iz++) for (let ix = Math.floor((x - r) / gp.cell); ix <= Math.floor((x + r) / gp.cell); ix++) {
      const c = gp.cache.get(ix * 100003 + iz);
      if (c) for (let i = 0; i < c.list.length; i += 7) { const l = c.list; if (Math.abs(l[i + 1] - x) < r + 2 && Math.abs(l[i + 3] - z) < r + 2) yield [l[i + 1], l[i + 2], l[i + 3], l[i + 4] * 0.92, l[i + 4] * 0.6]; }
    }
  }
}
