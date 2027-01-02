// The land surface: a quadtree of patches that are finer close to the eye and
// slide smoothly from one level of detail to the next.
import { SIZE, N, HALF, CELL } from "./worldgen.js";
import { GROUND, LIGHTING, MEADOW, WATER } from "./common.js";
import { boxVisible } from "./mat.js";

const LEAF = 24, GRID = 32, LEVELS = 9;

const GRADIENT = `in vec2 vUv; out vec4 o; uniform sampler2D tHeight;
float H(ivec2 p){ return texelFetch(tHeight, clamp(p, ivec2(0), ivec2(2047)), 0).r; }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); o = vec4((H(p + ivec2(1, 0)) - H(p - ivec2(1, 0))) / 6.0, (H(p + ivec2(0, 1)) - H(p - ivec2(0, 1))) / 6.0, 0.0, 1.0); }`;

export const TERRAIN_VS = GROUND + `
in vec2 aPos; in vec4 aNode; uniform vec3 uEye; out vec3 vPos;
void main(){
  float cs = aNode.z / ${GRID}.0; vec2 g = aPos * ${GRID}.0, xz = aNode.xy + aPos * aNode.z;
  float d = distance(vec3(xz.x, baseHeight(xz), xz.y), uEye);
  float m = smoothstep(0.7, 0.98, d / aNode.w);
  xz -= fract(g * 0.5) * 2.0 * cs * m;
  vPos = vec3(xz.x, groundHeight(xz, d), xz.y);
  gl_Position = uViewProj * vec4(vPos, 1.0);
}`;

const TERRAIN_FS = LIGHTING + MEADOW + `
in vec3 vPos; out vec4 oCol;
uniform sampler2D tGrad, tAux, tWater, tRipple, tMicro; uniform sampler2DArray tCol, tNrm;` + WATER + `
float gMix; vec3 gC; vec3 gN; float gH, gW;
void lay(int id, float w, vec2 p, float scale, vec2 dx, vec2 dy, float far){
  if (w < 0.015) return;
  vec4 c = vec4(0.0), n = vec4(0.0);
  if (far < 0.99) { vec2 s = p / scale; c = textureGrad(tCol, vec3(s, id), dx / scale, dy / scale) * (1.0 - far); n = textureGrad(tNrm, vec3(s, id), dx / scale, dy / scale) * (1.0 - far); }
  if (far > 0.01) { float k = scale * 4.3; vec2 s = mat2(0.8, 0.6, -0.6, 0.8) * p / k; c += textureGrad(tCol, vec3(s, id), dx / k, dy / k) * far; n += textureGrad(tNrm, vec3(s, id), dx / k, dy / k) * far; }
  float q = pow(w * (0.25 + c.a), 2.0) * (w > 0.99 ? 4.0 : 1.0); gC += c.rgb * c.rgb * q; gN += vec3((n.xy * 2.0 - 1.0), n.z) * q; gH += c.a * q; gW += q;
}
void main(){
  vec2 uv = mapUv(vPos.xz); vec2 g = texture(tGrad, uv).rg; vec3 N = normalize(vec3(-g.x, 1.0, -g.y)), V = uCam.xyz - vPos; float d = length(V); V /= d;
  vec4 veg = texture(tVeg, uv), aux = texture(tAux, uv); float y = vPos.y;
  vec4 nA = texture(tNoise, vPos.xz / 61.0), nB = texture(tNoise, vPos.xz / 9.3), nC = texture(tNoise, vPos.xz / 420.0);
  float detail = (nA.r - 0.5) * 0.9 + (nB.r - 0.5) * 0.5; float slope = length(g);
  float micro = 1.0 - smoothstep(60.0, 260.0, d);
  float rk = smoothstep(0.62, 0.98, slope + detail * 0.42 + smoothstep(330.0, 560.0, y) * 0.16);
  float snow = smoothstep(-50.0, 110.0, y - 520.0 + (nC.r - 0.5) * 190.0 + detail * 90.0 + g.y * 70.0); snow *= 1.0 - smoothstep(mix(0.72, 1.12, snow * smoothstep(480.0, 760.0, y)), mix(1.1, 2.3, snow * smoothstep(480.0, 760.0, y)), slope + detail * 0.42);
  float sand = (1.0 - smoothstep(2.2, 4.6, y + detail * 2.0)) * (1.0 - rk);
  float scree = smoothstep(0.45, 0.72, slope + detail * 0.4) * smoothstep(220.0, 430.0, y + nC.g * 90.0) * (1.0 - rk) * 0.9; scree = max(scree, smoothstep(0.25, 0.75, aux.a + detail * 0.5)); scree *= 1.0 - sand;
  float forest = smoothstep(0.18, 0.62, veg.g + detail * 0.3) * (1.0 - sand) * (1.0 - scree);
  float high = smoothstep(330.0, 500.0, y + detail * 70.0);
  float soil = smoothstep(0.62, 0.74, nA.g * 0.55 + nB.g * 0.4 + high * 0.22 + smoothstep(0.35, 0.8, slope) * 0.22) * (1.0 - sand) * (1.0 - scree);
  float wl = -999.0; if (aux.g < 0.35 || y < 4.0) wl = waterLevel(vPos.xz); float over = y - wl;
  if (over < 0.0) { float deep = sat(-over * 0.6); scree = max(scree, step(1.5, wl) * deep); sand = max(sand, step(wl, 1.5)); forest = 0.0; soil = 0.0; }
  float turf = sat(1.0 - max(max(sand, scree), max(forest, soil)));
  float flatW = (1.0 - rk) * (1.0 - snow);
  vec2 p = vPos.xz + (nB.rg - 0.5) * 0.5, dx = dFdx(vPos.xz), dy = dFdy(vPos.xz); float far = smoothstep(9.0, 46.0, d);
  gC = vec3(0.0); gN = vec3(0.0); gH = 0.0; gW = 1e-6; float rough = 0.95;
  vec3 C = vec3(0.1), T = vec3(0.0, 0.0, 1.0); vec3 tint = meadow(vPos.xz, veg, y);
  if (flatW > 0.01) {
    lay(0, turf, p, 2.6, dx, dy, far); lay(1, forest, p, 3.1, dx, dy, far); lay(2, soil, p, 3.7, dx, dy, far); lay(4, scree, p, 2.7, dx, dy, far); lay(5, sand, p, 4.1, dx, dy, far * 0.7);
    C = gC / gW; T = gN / gW;
    // From a distance the turf takes the colour of the blades standing on it.
    float gl = turf * veg.r * (1.0 - soil * 0.5); vec3 blades = tint * 1.02; C = mix(C, blades * (0.55 + 0.9 * lum(C) / 0.09 * 0.5), gl * mix(0.35, 0.9, smoothstep(8.0, 70.0, d)));
    C = mix(C, mix(vec3(0.028, 0.04, 0.014), vec3(0.04, 0.058, 0.016), nA.r), forest * smoothstep(120.0, 900.0, d) * 0.8);
  }
  N = normalize(vec3(N.xz + T.xy * mix(0.95, 0.5, far) * vec2(1.0), N.y).xzy);
  float ao = mix(1.0, T.z, flatW * (1.0 - far * 0.6));
  if (rk > 0.01) {
    vec3 M = normalize(vec3(-g.x, 1.0, -g.y)), w = pow(abs(M), vec3(5.0)); w /= w.x + w.y + w.z; vec3 col = vec3(0.0), nn = vec3(0.0); float a = 0.0, hh = 0.0;
    vec3 q = vPos + vec3(0.0, (nA.r - 0.5) * 5.0, 0.0), qx = dFdx(vPos), qy = dFdy(vPos); float fr = smoothstep(14.0, 70.0, d);
    for (int i = 0; i < 3; i++) {
      if (w[i] < 0.06) continue; vec2 s = i == 0 ? q.zy : i == 1 ? q.xz : q.xy, sx = i == 0 ? qx.zy : i == 1 ? qx.xz : qx.xy, sy = i == 0 ? qy.zy : i == 1 ? qy.xz : qy.xy;
      vec4 c1 = textureGrad(tCol, vec3(s / 7.3, 3.0), sx / 7.3, sy / 7.3), n1 = textureGrad(tNrm, vec3(s / 7.3, 3.0), sx / 7.3, sy / 7.3), c2 = textureGrad(tCol, vec3(s / 41.0, 3.0), sx / 41.0, sy / 41.0), n2 = textureGrad(tNrm, vec3(s / 41.0, 3.0), sx / 41.0, sy / 41.0);
      vec3 cc = mix(c1.rgb * c1.rgb * (0.5 + 2.9 * lum(c2.rgb * c2.rgb)), c2.rgb * c2.rgb, fr); vec2 t = (n1.xy * 2.0 - 1.0) * (1.0 - fr * 0.8) + (n2.xy * 2.0 - 1.0) * 0.95;
      col += cc * w[i]; a += n1.z * n2.z * w[i]; hh += c1.a * w[i]; nn += (i == 0 ? vec3(0.0, t.y, t.x) : i == 1 ? vec3(t.x, 0.0, t.y) : vec3(t.x, t.y, 0.0)) * w[i];
    }
    float band = textureLod(tNoise, vec2(y / 210.0 + nC.r * 1.3 + nA.r * 0.12, 0.37 + nC.g * 0.1), 2.5).r; col *= mix(vec3(0.78, 0.80, 0.84), vec3(1.16, 1.07, 0.96), smoothstep(0.25, 0.75, band));
    col = mix(col, mix(vec3(0.05, 0.062, 0.022), tint, 0.5), smoothstep(0.55, 0.85, M.y * 0.72 + nB.r * 0.55 - high * 0.5) * 0.65 * smoothstep(3.0, 9.0, y)); // moss on ledges
    float k = smoothstep(0.3, 0.7, rk + (hh - 0.5) * 0.7); C = mix(C, col, k); N = normalize(mix(N, normalize(M + nn * 1.05), k)); ao = mix(ao, a, k); rough = mix(rough, 0.82, k);
  }
  if (snow > 0.01) {
    float k = smoothstep(0.3, 0.7, snow + (nB.r - 0.5) * 0.5 + (0.45 - lum(C) * 2.2) * 0.5 * (1.0 - snow)); vec2 s = vPos.xz / 5.3; vec4 c = texture(tCol, vec3(s, 6.0)), n = texture(tNrm, vec3(s, 6.0)); vec3 M = normalize(vec3(-g.x, 1.25, -g.y));
    C = mix(C, c.rgb * c.rgb, k); N = normalize(mix(N, normalize(M + vec3(n.x - 0.5, 0.0, n.y - 0.5) * (1.0 - far) * 0.9 + vec3(nA.r - 0.5, 0.0, nA.a - 0.5) * 0.35), k)); ao = mix(ao, 1.0, k); rough = mix(rough, 0.62, k);
  }
  // Damp margins, and light bent through the water above.
  float damp = (1.0 - smoothstep(0.05, 0.55 + 0.35 * detail, over)) * step(-900.0, wl); C *= mix(1.0, 0.46, damp); rough = mix(rough, 0.34, damp * step(0.0, over));
  float noise = ign(gl_FragCoord.xy); vec3 L = uLight.xyz; float nl = sat(dot(N, L)); float sh = nl > 0.0 ? sunShadow(vPos, normalize(vec3(-g.x, 1.0, -g.y)), noise, 6) : 0.0;
  // Trees beyond the shadow maps still darken the ground beneath them.
  sh *= 1.0 - smoothstep(uSplits.z, uSplits.w, d) * veg.g * 0.8;
  vec3 sun = uLightCol.rgb * sh;
  if (over < 0.0) { float w = -over; vec2 c = vPos.xz + L.xz * w; float a = texture(tRipple, c / 5.0 + uCam.w * 0.021).b + texture(tRipple, c.yx / 4.1 - uCam.w * 0.018).b; sun *= mix(1.0, 0.35 + 2.6 * pow(sat(1.25 - abs(a - 0.62) * 3.2), 5.0), sat(w * 2.5) * exp(-w * 0.25)); }
  float open = mix(1.0, aux.r, 0.9) * mix(1.0, 0.52, veg.g * (1.0 - smoothstep(0.0, 0.2, snow)));
  vec3 amb = skyLight(N) * open * ao;
  vec3 col = C / PI * (sun * nl + amb) + sun * ggx(N, V, L, rough) * (1.0 - rough * 0.55) + skyLight(reflect(-V, N)) / PI * open * 0.04 * damp;
  // Light bounced from sunlit slopes opposite.
  col += C / PI * uLightCol.rgb * max(uLight.y, 0.0) * 0.035 * (1.0 - aux.r) ;
  oCol = vec4(col, 1.0);
}`;

export class Terrain {
  constructor(g, world, micro) {
    this.g = g;
    this.height = g.texture({ w: N, h: N, fmt: "r32f", linear: false, data: world.h });
    this.micro = g.texture({ w: 256, h: 256, fmt: "r16f", data: micro, wrap: true });
    this.grad = g.texture({ w: N, h: N, fmt: "rg16f", mips: true, aniso: 4 });
    this.water = g.texture({ w: 1024, h: 1024, fmt: "r32f", linear: false, data: world.water });
    const flow = world.flow.slice(); for (let i = 3; i < flow.length; i += 4) flow[i] = world.veg[i - 2]; // spare channel: forest, for the water
    this.flow = g.texture({ w: 1024, h: 1024, fmt: "rgba8", data: flow });
    this.veg = g.texture({ w: 1024, h: 1024, fmt: "rgba8", data: world.veg, mips: true });
    this.aux = g.texture({ w: 1024, h: 1024, fmt: "rgba8", data: world.aux, mips: true });
    this.pGrad = g.quad("slopes", GRADIENT);
    this.prog = g.program("terrain", TERRAIN_VS, TERRAIN_FS, ["aPos", "aNode"]);
    const v = new Float32Array((GRID + 1) ** 2 * 2), idx = new Uint16Array(GRID * GRID * 6);
    for (let y = 0, i = 0; y <= GRID; y++) for (let x = 0; x <= GRID; x++) { v[i++] = x / GRID; v[i++] = y / GRID; }
    for (let y = 0, i = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      const a = y * (GRID + 1) + x, b = a + 1, c = a + GRID + 1, d = c + 1;
      if ((x + y) & 1) { idx.set([a, c, b, b, c, d], i); } else { idx.set([a, c, d, a, d, b], i); }
      i += 6;
    }
    this.grid = { v, idx };
    this.mesh = g.mesh(v, [2], idx);
    this.nodes = new Float32Array(4 * 2048);
    this.buf = g.dynamicBuffer(this.nodes.length);
    g.instances(this.mesh, this.buf, [4]);
    // Lowest and highest point of every node, for culling.
    let n = SIZE / LEAF;
    const per = LEAF / CELL;
    let lo = new Float32Array(n * n).fill(1e9), hi = new Float32Array(n * n).fill(-1e9);
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const c = ((z / per) | 0) * n + ((x / per) | 0), h = world.h[z * N + x];
      if (h < lo[c]) lo[c] = h;
      if (h > hi[c]) hi[c] = h;
    }
    this.pyr = [{ n, lo, hi }];
    while (n > 1) {
      const m = n / 2, a = new Float32Array(m * m).fill(1e9), b = new Float32Array(m * m).fill(-1e9);
      for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
        const c = (z >> 1) * m + (x >> 1);
        a[c] = Math.min(a[c], lo[z * n + x]); b[c] = Math.max(b[c], hi[z * n + x]);
      }
      n = m; lo = a; hi = b;
      this.pyr.push({ n, lo, hi });
    }
    this.range = Array.from({ length: LEVELS }, (_, l) => LEAF * 2 ** l * 2.7);
  }
  prepare() {
    this.grad.rt = this.g.target([this.grad]);
    this.g.blit(this.pGrad, this.grad.rt, { tHeight: this.height });
    this.g.mipmap(this.grad);
  }
  select(eye, planes) {
    let c = 0;
    const out = this.nodes, { pyr, range } = this;
    const visit = (l, ix, iz) => {
      const p = pyr[l];
      if (!p) return;
      const s = LEAF * 2 ** l, x = ix * s - HALF, z = iz * s - HALF, lo = p.lo[iz * p.n + ix] - 2, hi = p.hi[iz * p.n + ix] + 3;
      if (!boxVisible(planes, x, lo, z, x + s, hi, z + s)) return;
      if (l > 0) {
        const dx = Math.max(x - eye[0], 0, eye[0] - x - s), dy = Math.max(lo - eye[1], 0, eye[1] - hi), dz = Math.max(z - eye[2], 0, eye[2] - z - s);
        if (dx * dx + dy * dy + dz * dz < range[l - 1] ** 2) {
          for (let k = 0; k < 4; k++) visit(l - 1, ix * 2 + (k & 1), iz * 2 + (k >> 1));
          return;
        }
      }
      if (c >= 2048) return;
      out[c * 4] = x; out[c * 4 + 1] = z; out[c * 4 + 2] = s; out[c * 4 + 3] = range[l];
      c++;
    };
    visit(pyr.length - 1, 0, 0);
    this.count = c;
    this.g.stream(this.buf, out, c * 4);
  }
  get maps() { return { tHeight: this.height, tGrad: this.grad, tMicro: this.micro }; }
  draw(eye, shared) {
    const g = this.g;
    g.use(this.prog, { ...shared, ...this.maps, tVeg: this.veg, tAux: this.aux, tWater: this.water, uEye: eye });
    g.draw(this.mesh, this.count);
  }
}
