// Gulls by the sea, rooks over the fields, buzzards on the heights, and
// butterflies among the flowers. One small shape, drawn many times.
import { LIGHTING } from "./common.js";
import { rng } from "./noise.js";

const VS = `
in vec4 aAt, aHow; // place and heading; bank, flap, size, kind
out vec3 vN, vPos; out float vAlong; flat out float vKind;
const int N = 33;
// x across, y up, z along (forward is negative), then how far out on the wing.
vec4 V(int i){
  vec4 nose = vec4(0.0, 0.0, -0.36, 0.0), tail = vec4(0.0, 0.01, 0.30, 0.0), top = vec4(0.0, 0.065, -0.08, 0.0), low = vec4(0.0, -0.07, -0.08, 0.0), l = vec4(-0.075, 0.0, -0.08, 0.0), r = vec4(0.075, 0.0, -0.08, 0.0);
  vec4 body[18] = vec4[18](nose, l, top, nose, top, r, nose, low, l, nose, r, low, tail, top, l, tail, r, top); if (i < 18) return body[i];
  if (i < 21) return i == 18 ? vec4(0.0, 0.0, 0.16, 0.0) : i == 19 ? vec4(-0.10, 0.0, 0.42, 0.0) : vec4(0.10, 0.0, 0.42, 0.0);
  i -= 21; float s = i < 6 ? -1.0 : 1.0; i = i % 6; // one broad inner panel, and a pointed outer one
  vec3 a = vec3(0.04, -0.17, 0.0), b = vec3(0.04, 0.10, 0.0), c = vec3(0.34, -0.20, 0.5), d = vec3(0.34, 0.06, 0.5), e = vec3(0.66, 0.02, 1.0); vec3 p = i == 0 ? a : i == 1 ? b : i == 2 ? c : i == 3 ? c : i == 4 ? b : d;
  return vec4(s * p.x, 0.02, p.y, p.z);
}
vec4 tip(int i){ i -= 33; float s = i < 3 ? -1.0 : 1.0; i = i % 3; return i == 0 ? vec4(s * 0.34, 0.02, -0.20, 0.5) : i == 1 ? vec4(s * 0.34, 0.02, 0.06, 0.5) : vec4(s * 0.68, 0.02, 0.0, 1.0); }
vec3 at(vec4 v, float chord){
  float s = sign(v.x), up = aHow.y; vec3 p = v.xyz;
  if (v.w > 0.0) { p.z = mix(p.z, p.z * chord, 1.0); float a = up, b = up * 0.45 - 0.12, in1 = min(v.w, 0.5) * 2.0, out1 = max(v.w - 0.5, 0.0) * 2.0; p.x = s * (0.04 + 0.30 * cos(a) * in1 + 0.34 * cos(b) * out1); p.y = 0.02 + 0.30 * sin(a) * in1 + 0.34 * sin(b) * out1; }
  return p;
}
void main(){
  int i = gl_VertexID, t = i - i % 3; bool fly = aHow.w > 2.5; float chord = fly ? 2.6 : aHow.w > 1.5 ? 1.45 : 1.0; vec3 q[3]; float along = 0.0;
  for (int k = 0; k < 3; k++) { vec4 v = t + k < 33 ? V(t + k) : tip(t + k); q[k] = at(v, chord); if (fly && v.w == 0.0) q[k] *= vec3(0.5, 0.5, 0.7); if (t + k == i) along = v.w; }
  vec3 p = q[i % 3], n = normalize(cross(q[1] - q[0], q[2] - q[0]) + 1e-5); float cb = cos(aHow.x), sb = sin(aHow.x), cy = cos(aAt.w), sy = sin(aAt.w);
  mat3 R = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy) * mat3(cb, sb, 0.0, -sb, cb, 0.0, 0.0, 0.0, 1.0);
  vPos = aAt.xyz + R * p * aHow.z; vN = R * n; vAlong = along; vKind = aHow.w; gl_Position = uViewProj * vec4(vPos, 1.0);
}`;

const FS = LIGHTING + `
in vec3 vN, vPos; in float vAlong; flat in float vKind; out vec4 o;
void main(){
  vec3 N = normalize(vN), V = normalize(uCam.xyz - vPos), L = uLight.xyz; if (dot(N, V) < 0.0) N = -N; float k = fract(vKind);
  vec3 c = vKind < 1.0 ? mix(vec3(0.72, 0.72, 0.7), mix(vec3(0.3, 0.32, 0.35), vec3(0.03), smoothstep(0.86, 0.95, vAlong)), smoothstep(0.02, 0.2, vAlong)) : vKind < 2.0 ? vec3(0.018, 0.018, 0.024) : vKind < 3.0 ? mix(vec3(0.10, 0.062, 0.035), vec3(0.24, 0.19, 0.14), smoothstep(0.3, 0.6, vAlong) * smoothstep(0.95, 0.8, vAlong)) : vAlong < 0.01 ? vec3(0.03, 0.025, 0.02) : k < 0.3 ? vec3(0.75, 0.74, 0.62) : k < 0.55 ? vec3(0.16, 0.28, 0.7) : k < 0.8 ? vec3(0.72, 0.28, 0.04) : vec3(0.8, 0.68, 0.1);
  if (vKind > 3.0) c *= mix(1.0, 0.12, smoothstep(0.8, 0.92, vAlong));
  float sh = sunShadow(vPos, N, ign(gl_FragCoord.xy), 3), nl = dot(N, L), lit = sat(nl) + sat(-nl) * 0.35 + 0.1;
  o = vec4(c / PI * (uLightCol.rgb * sh * lit + skyLight(N)), 0.0); // no alpha: a moving thing, which the temporal pass must not smear
}`;

const KIND = [{ size: 1.45, speed: 9, r: [14, 60], n: 14 }, { size: 1.05, speed: 10, r: [6, 40], n: 22 }, { size: 1.5, speed: 9, r: [30, 70], n: 3 }];
const FLOCKS = 5, FLIES = 9, LEAVE = 850;

export class Birds {
  constructor(e) {
    const g = (this.g = e.g); this.e = e; this.r = rng(e.world.seed + 400); this.prog = g.program("birds", VS, FS, ["aAt", "aHow"]);
    this.most = FLOCKS * 22 + FLIES; this.data = new Float32Array(this.most * 8); this.buf = g.dynamicBuffer(this.data.length);
    const gl = g.gl; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    this.flocks = Array.from({ length: FLOCKS }, () => null); this.flies = Array.from({ length: FLIES }, () => null); this.count = 0;
  }
  settle(x, z, near) {
    const r = this.r, a = r() * 6.28, d = (near ? 90 : 420) + r() * 380, cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, h = this.e.ground.base(cx, cz);
    const kind = h < 5 ? 0 : h > 330 || (h > 120 && r() < 0.4) ? 2 : 1, K = KIND[kind];
    return { kind, x: cx, z: cz, turn: r() * 6.28, way: r() < 0.5 ? -1 : 1, wide: kind === 1 ? 120 + r() * 130 : 30 + r() * 70, up: (kind === 2 ? 70 : kind === 1 ? 24 : 16) + r() * 40, base: Math.max(0, h), birds: Array.from({ length: kind === 2 ? 2 + Math.floor(r() * 2) : Math.round(K.n * (0.5 + r() * 0.5)) }, () => ({ a: r() * 6.28, r: K.r[0] + r() * (K.r[1] - K.r[0]), y: (r() - 0.5) * 16, s: 0.85 + r() * 0.3, p: r() * 6.28, f: 0.9 + r() * 0.2, k: r() })) };
  }
  prepare(e, dt) {
    const [x, y, z] = e.eye, T = e.state.time, D = this.data, G = e.ground; let n = 0;
    const put = (px, py, pz, yaw, bank, flap, size, kind) => { D.set([px, py, pz, yaw, bank, flap, size, kind], n * 8); n++; };
    if (e.night < 0.5) for (let i = 0; i < FLOCKS; i++) {
      let f = this.flocks[i]; if (!f || Math.hypot(f.x - x, f.z - z) > LEAVE) { f = this.flocks[i] = this.settle(x, z, !f || Math.hypot(f.x - x, f.z - z) > 2500); }
      const K = KIND[f.kind], w = K.speed / f.wide * 0.55 * f.way, at = (b, t) => {
        const c = f.turn + t * w, u = b.a + t * K.speed / b.r * 0.5 * f.way, wob = Math.sin(t * 0.31 * b.f + b.p) * 6;
        return [f.x + Math.cos(c) * f.wide + Math.cos(u) * (b.r + wob), f.base + f.up + b.y + Math.sin(t * 0.23 * b.f + b.p) * 5, f.z + Math.sin(c) * f.wide + Math.sin(u) * (b.r + wob)];
      };
      for (const b of f.birds) {
        const p = at(b, T), q = at(b, T + 0.25), s = at(b, T + 0.5), h0 = Math.atan2(-(q[0] - p[0]), -(q[2] - p[2])), h1 = Math.atan2(-(s[0] - q[0]), -(s[2] - q[2])); let d = h1 - h0; d -= Math.round(d / 6.2832) * 6.2832;
        p[1] = Math.max(p[1], G.base(p[0], p[2]) + 9, 4); const lazy = Math.sin(T * 0.5 * b.f + b.p * 3), beat = f.kind === 2 ? 0 : f.kind === 1 ? 1 : Math.max(0, Math.min(1, lazy * 2 + 0.7));
        put(...p, h0, Math.max(-0.9, Math.min(0.9, d * 2.2)), 0.16 + (f.kind === 2 ? 0.1 : 0) + Math.sin(T * (f.kind === 1 ? 21 : 15) * b.f + b.p) * 0.6 * beat, K.size * b.s, f.kind + b.k * 0.9);
      }
    }
    // Butterflies keep to sunny grass close by.
    if (e.night < 0.05 && e.state.above < 30 && e.state.sun[1] > 0.2) for (let i = 0; i < FLIES; i++) {
      let b = this.flies[i]; if (!b || Math.hypot(b.x - x, b.z - z) > 17) { const a = this.r() * 6.28, d = 4 + this.r() * 11; b = this.flies[i] = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, p: this.r() * 60, k: this.r(), s: 0.075 + this.r() * 0.035 }; b.ok = G.veg[G.cellOf(b.x, b.z) * 4] > 130 && G.base(b.x, b.z) < 330 && G.waterAt(b.x, b.z) < G.base(b.x, b.z); }
      if (!b.ok) continue; const t = T + b.p, px = b.x + Math.sin(t * 0.7) * 1.5 + Math.sin(t * 2.3) * 0.4, pz = b.z + Math.cos(t * 0.53) * 1.6 + Math.sin(t * 1.9 + 1) * 0.4, vx = 1.05 * Math.cos(t * 0.7) + 0.92 * Math.cos(t * 2.3), vz = -0.85 * Math.sin(t * 0.53) + 0.76 * Math.cos(t * 1.9 + 1);
      put(px, G.height(px, pz) + 0.55 + 0.28 * Math.sin(t * 1.3) + 0.1 * Math.sin(t * 5.1), pz, Math.atan2(-vx, -vz), 0, 0.35 + Math.sin(T * 27 + b.p) * 0.95, b.s, 3 + b.k * 0.99);
    }
    this.count = n; if (n) this.g.stream(this.buf, D, n * 8);
  }
  draw(e, shared) {
    if (!this.count) return; const g = this.g, gl = g.gl; gl.disable(gl.CULL_FACE);
    g.use(this.prog, shared); gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 39, this.count); gl.bindVertexArray(null);
  }
}
