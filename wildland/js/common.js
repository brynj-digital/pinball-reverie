// Shader code shared by every program.
export const COMMON = `
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DArray;
precision highp sampler2DArrayShadow;
#define PI 3.14159265
#define SIZE 6144.0
layout(std140) uniform Frame {
  mat4 uViewProj; mat4 uView; mat4 uProj; mat4 uInvViewProj; mat4 uPrevViewProj; mat4 uViewProjNJ;
  mat4 uShadowMat[4];
  vec4 uCam;      // position, time in seconds
  vec4 uLight;    // direction to the sun or moon, whichever lights the land; w: strength 0 to 1
  vec4 uLightCol; // its illuminance; w: 1 when it is the moon
  vec4 uSun;      // true sun direction
  vec4 uMoon;
  vec4 uWind;     // direction xz, strength, travelled distance
  vec4 uRes;      // size in pixels and its inverse
  vec4 uSplits;   // shadow cascade ranges
  vec4 uMisc;     // frame index, cloud cover, mist, haze
  vec4 uMisc2;    // night 0 to 1, water level over the camera (or -999), sea state, cloud drift
  vec4 uJitter;
  vec4 uCamDir;
};
float sat(float x){ return clamp(x, 0.0, 1.0); }
vec3 sat(vec3 x){ return clamp(x, 0.0, 1.0); }
float sq(float x){ return x * x; }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
uint hashu(uint x){ x = x * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return (x >> 22u) ^ x; }
float h11(uint n){ return float(hashu(n)) / 4294967295.0; }
float h21(vec2 p){ uvec2 q = uvec2(ivec2(floor(p))); return h11(q.x + hashu(q.y)); }
vec2 h22(vec2 p){ uvec2 q = uvec2(ivec2(floor(p))); uint a = hashu(q.x + hashu(q.y)); return vec2(a, hashu(a)) / 4294967295.0; }
vec4 h24(vec2 p){ uvec2 q = uvec2(ivec2(floor(p))); uint a = hashu(q.x + hashu(q.y)), b = hashu(a), c = hashu(b); return vec4(a, b, c, hashu(c)) / 4294967295.0; }
// Interleaved gradient noise, shifted each frame so the temporal pass averages it out.
float ign(vec2 p){ p += 5.588238 * mod(uMisc.x, 64.0); return fract(52.9829189 * fract(0.06711056 * p.x + 0.00583715 * p.y)); }
vec3 worldAt(vec2 uv, float depth){ vec4 p = uInvViewProj * vec4(vec3(uv, depth) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
`;

/** Height of the ground. The same sums are done on the CPU in ground.js. */
export const WATER = `
float waterLevel(vec2 xz){
  vec2 p = (xz / SIZE + 0.5) * 1024.0 - 0.5, i = floor(p), f = p - i; ivec2 a = clamp(ivec2(i), ivec2(0), ivec2(1022));
  return mix(mix(texelFetch(tWater, a, 0).r, texelFetch(tWater, a + ivec2(1, 0), 0).r, f.x), mix(texelFetch(tWater, a + ivec2(0, 1), 0).r, texelFetch(tWater, a + ivec2(1, 1), 0).r, f.x), f.y);
}`;
export const GROUND = `
uniform sampler2D tHeight, tGrad, tMicro;
float baseHeight(vec2 xz){
  vec2 p = (xz / SIZE + 0.5) * 2048.0 - 0.5;
  vec2 i = floor(p), f = p - i;
  ivec2 a = clamp(ivec2(i), ivec2(0), ivec2(2046));
  float h00 = texelFetch(tHeight, a, 0).r, h10 = texelFetch(tHeight, a + ivec2(1, 0), 0).r;
  float h01 = texelFetch(tHeight, a + ivec2(0, 1), 0).r, h11 = texelFetch(tHeight, a + ivec2(1, 1), 0).r;
  return mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y);
}
float rocky(vec2 g){ return smoothstep(0.62, 1.05, length(g)); }
float groundHeight(vec2 xz, float dist){
  float h = baseHeight(xz);
  float fade = 1.0 - smoothstep(160.0, 420.0, dist);
  if (fade > 0.0) {
    vec2 g = textureLod(tGrad, xz / SIZE + 0.5, 0.0).rg;
    float r = rocky(g);
    h += (textureLod(tMicro, xz / 48.0, 0.0).r * mix(0.1, 0.34, r) + textureLod(tMicro, xz / 211.0, 0.0).r * r * 1.5) * fade;
  }
  return h;
}`;

/** Sun, sky light, shadow and air, used by everything solid. */
export const LIGHTING = `
uniform sampler2DArrayShadow tShadow;
uniform sampler2D tReach, tCloudShadow, tIrr; // one level each, so read with textureLod: some drivers refuse gradients in loops
uniform sampler3D tAir;
vec2 mapUv(vec2 xz){ return xz / SIZE + 0.5; }
float cloudShade(vec3 p){
  vec2 q = p.xz + uLight.xz / max(uLight.y, 0.12) * (1500.0 - p.y);
  return textureLod(tCloudShadow, (q - uCam.xz) / 12000.0 + 0.5, 0.0).r;
}
// Shadow of the mountains, from the precomputed height each place must rise
// above to see the sun.
float reach(vec3 p){
  float s = textureLod(tReach, mapUv(p.xz), 0.0).r;
  return smoothstep(-2.5, 9.0, p.y - s + 1.5);
}
float cascade(int c, vec3 p, float rot, float bias, int taps, float radius){
  vec4 q = uShadowMat[c] * vec4(p, 1.0);
  q.xyz = q.xyz * 0.5 + 0.5;
  if (any(greaterThan(abs(q.xy - 0.5), vec2(0.495))) || q.z > 1.0) return 1.0;
  float s = 0.0;
  for (int i = 0; i < taps; i++) {
    float a = (float(i) + rot) * 2.399963, r = sqrt((float(i) + 0.5) / float(taps)) * radius;
    s += texture(tShadow, vec4(q.xy + vec2(cos(a), sin(a)) * r, float(c), q.z - bias));
  }
  return s / float(taps);
}
float sunShadow(vec3 p, vec3 n, float noise, int taps){
  float s = reach(p) * cloudShade(p);
  if (s < 0.01) return 0.0;
  float d = distance(p, uCam.xyz);
  float j = d * (0.94 + noise * 0.12);
  float rot = noise * 6.0;
  if (j < uSplits.x) s *= cascade(0, p + n * 0.02, rot, 0.00014, taps, 0.0011);
  else if (j < uSplits.y) s *= cascade(1, p + n * 0.06, rot, 0.0002, taps, 0.0008);
  else if (j < uSplits.z) s *= cascade(2, p + n * 0.25, rot, 0.0006, taps, 0.0008);
  else if (j < uSplits.w) s *= mix(cascade(3, p + n * 0.8, rot, 0.0009, taps, 0.0008), 1.0, smoothstep(uSplits.w * 0.8, uSplits.w, d));
  return s;
}
vec3 skyLight(vec3 n){ return textureLod(tIrr, vec2(atan(n.z, n.x) / (2.0 * PI) + 0.5, acos(clamp(n.y, -1.0, 1.0)) / PI), 0.0).rgb; }
#define AIR_FAR 14000.0
vec3 addAir(vec3 c, vec3 p, vec2 uv){
  float d = distance(p, uCam.xyz);
  float w = sqrt(sat(d / AIR_FAR));
  vec2 j = vec2(ign(gl_FragCoord.xy), ign(gl_FragCoord.yx + 31.0)) - 0.5; // blurs the coarse table
  vec4 a = textureLod(tAir, vec3(uv + j * sat(d / 300.0) * 0.045, w * (31.0 / 32.0) + 0.5 / 32.0), 0.0);
  float near = sat(w * 32.0);
  // Beyond the table the air simply goes on, out to the horizon.
  if (d > AIR_FAR) { float t = pow(a.a, d / AIR_FAR); a.rgb *= (1.0 - t) / max(1.0 - a.a, 1e-3); a.a = t; }
  return c * mix(1.0, a.a, near) + a.rgb * near;
}
float ggx(vec3 n, vec3 v, vec3 l, float rough){
  vec3 h = normalize(v + l);
  float a = rough * rough, a2 = a * a;
  float nh = sat(dot(n, h)), nl = sat(dot(n, l)), nv = sat(dot(n, v)) + 1e-4;
  float d = a2 / (PI * sq(nh * nh * (a2 - 1.0) + 1.0) + 1e-6);
  float k = a * 0.5;
  float vis = 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));
  return d * vis * (0.04 + 0.96 * pow(1.0 - sat(dot(h, v)), 5.0)) * nl;
}`;

/** Colour of living grass at a place, shared by the blades and the turf
 * under them so that the two meet without a seam. */
export const MEADOW = `
uniform sampler2D tVeg, tNoise;
vec3 meadow(vec2 xz, vec4 veg, float height){
  vec4 n = texture(tNoise, xz / 190.0), m = texture(tNoise, xz / 37.0);
  float dry = sat(0.62 - veg.b * 0.75 + (n.r - 0.5) * 1.5 + (m.r - 0.5) * 0.7 + smoothstep(140.0, 430.0, height) * 0.5);
  vec3 c = mix(vec3(0.052, 0.098, 0.021), vec3(0.098, 0.138, 0.03), sat(n.g * 1.1 + (m.g - 0.5) * 0.5));
  c = mix(c, vec3(0.205, 0.178, 0.068), dry * 0.72);
  return c * (0.82 + 0.36 * m.r);
}
vec2 windAt(vec2 xz){
  vec2 w = uWind.xy;
  float g = textureLod(tNoise, xz / 170.0 - w * uWind.w / 170.0, 0.0).r;
  float f = textureLod(tNoise, xz / 31.0 - w * uWind.w / 62.0, 0.0).g;
  return w * uWind.z * (0.25 + 1.5 * g * g + 0.35 * f);
}`;

export const NOISE = `
// Every function here repeats after "per" cells, which may differ by axis.
uvec3 pcg(uvec3 v){ v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 r3(ivec2 p, ivec2 per, int s){ p = ((p % per) + per) % per; return vec3(pcg(uvec3(p, s))) / 4294967295.0; }
vec3 r3(ivec2 p, int per, int s){ return r3(p, ivec2(per), s); }
float gn(vec2 p, ivec2 per, int s){
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float v[4];
  for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); float a = r3(i + o, per, s).x * 6.2831853; v[k] = dot(vec2(cos(a), sin(a)), f - vec2(o)); }
  return mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y) * 1.5;
}
float gn(vec2 p, int per, int s){ return gn(p, ivec2(per), s); }
float fbmT(vec2 p, ivec2 per, int oct, int s){ float a = 0.5, r = 0.0; for (int i = 0; i < oct; i++) { r += a * gn(p, per, s + i); p *= 2.0; per *= 2; a *= 0.5; } return r; }
float fbmT(vec2 p, int per, int oct, int s){ return fbmT(p, ivec2(per), oct, s); }
float ridgeT(vec2 p, int per, int oct, int s){ float a = 0.5, r = 0.0; for (int i = 0; i < oct; i++) { float n = 1.0 - abs(gn(p, per, s + i)); r += a * n * n; p *= 2.0; per *= 2; a *= 0.5; } return r; }
// x: nearest, y: second nearest, zw: random values of the nearest cell.
vec4 cell(vec2 p, ivec2 per, int s, float jit){
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p); vec4 r = vec4(9.0, 9.0, 0.0, 0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 h = r3(i + ivec2(x, y), per, s);
    vec2 d = vec2(x, y) + 0.5 + (h.xy - 0.5) * jit - f; float l = length(d);
    if (l < r.x) { r.y = r.x; r.x = l; r.zw = h.zx; } else if (l < r.y) r.y = l;
  }
  return r;
}
vec4 cell(vec2 p, int per, int s, float jit){ return cell(p, ivec2(per), s, jit); }`;
