// Grass, blade by blade. Blades have no stored positions: each works out its
// own place, height and lean from its number, so a whole meadow costs nothing
// to keep and the same blade is always in the same spot.
import { GROUND, LIGHTING, MEADOW, WATER } from "./common.js";
import { LEAFLIGHT } from "./flora.js";
import { boxVisible } from "./mat.js";

const VS = GROUND + MEADOW + `
in vec3 aV; uniform vec4 uTile; uniform vec2 uFade; uniform sampler2D tWater;` + WATER + `
out vec3 vPos, vN; out vec3 vC; out float vT;
void main(){
  float id = aV.x, t = aV.y, side = aV.z; vec2 o = h22(uTile.xy * 1.7 + 311.0), r = fract(o + vec2(0.7548776662, 0.5698402910) * (id + 1.0)); vec2 xz = uTile.xy + r * uTile.z;
  vec4 h = h24(xz * 731.0 + 4000.0); vec2 uv = xz / SIZE + 0.5; vec4 veg = textureLod(tVeg, uv, 0.0); vec2 g = textureLod(tGrad, uv, 0.0).rg; float d = distance(vec3(xz.x, uCam.y, xz.y), uCam.xyz);
  vec4 n = textureLod(tNoise, xz / 23.0, 0.0), n2 = textureLod(tNoise, xz / 61.0, 0.0);
  float keep = veg.r * (1.0 - smoothstep(0.55, 0.9, length(g) + (n2.r - 0.5) * 0.5)) * mix(1.0, 0.32, smoothstep(0.2, 0.75, veg.g));
  keep *= mix(1.0, 0.25, smoothstep(0.62, 0.74, n2.g * 0.55 + n.g * 0.35));
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vPos = vec3(0.0); vN = vec3(0.0, 1.0, 0.0); vC = vec3(0.0); vT = t;
  float edge = 1.0 - smoothstep(uFade.x, uFade.y, d + (h.w - 0.5) * (uFade.y - uFade.x) * 0.6);
  if (h.x > keep * 1.15 || edge <= 0.0) return;
  float y = groundHeight(xz, d); if (y < waterLevel(xz) + 0.04) return;
  // Blades grow in tufts that share a height and a lean.
  vec2 cp = floor(xz / 0.42 + (h.yz - 0.5) * 0.9); vec4 c = h24(cp + 9000.0);
  float tall = mix(0.16, 0.5, sat(n.r * 1.5 - 0.3)) * mix(0.62, 1.4, c.x * c.x) * (0.68 + 0.55 * h.y) * mix(0.7, 1.0, keep) * mix(0.55, 1.0, veg.b) * (1.0 - 0.45 * smoothstep(250.0, 450.0, y)); tall *= edge * uTile.w;
  float a = (c.y + (h.z - 0.5) * 0.55) * 6.2831853; vec2 f = vec2(cos(a), sin(a)); float lean = 0.22 + 0.6 * h.w * h.w + 0.25 * c.z;
  vec2 w = windAt(xz); float fl = sin(uCam.w * (2.6 + h.y * 1.6) + h.x * 6.28 + dot(xz, vec2(0.6))) * 0.11 * length(w);
  vec2 push = f * lean * 0.62 + w * 0.72 + f.yx * vec2(-1.0, 1.0) * fl;
  // Bow away from whoever walks through.
  vec2 away = xz - uCam.xz; float near = length(away); push += away / max(near, 0.05) * 0.9 * (1.0 - smoothstep(0.15, 0.75, near)) * step(uCam.y - y, 2.6);
  float b = min(length(push), 1.25); push *= b / max(length(push), 1e-3); vec3 p = vec3(xz.x, y - 0.02, xz.y); vec2 tip = push * tall * t * t; float rise = tall * (t - 0.34 * b * b * t * t);
  vec3 eye = normalize(uCam.xyz - p); vec2 s = vec2(-f.y, f.x); float wid = max(0.0042 + 0.0034 * h.z, d * 0.00105) * (1.0 - t * t * 0.92);
  // Turn edge-on blades a little towards the eye, so that none vanish.
  vec2 es = normalize(vec2(-eye.z, eye.x) + 1e-4); s = normalize(mix(s, es * sign(dot(s, es) + 1e-4), 0.45));
  vPos = p + vec3(tip.x + s.x * side * wid, rise, tip.y + s.y * side * wid);
  vec3 tan = normalize(vec3(push.x * 2.0 * t, 1.0 - 0.68 * b * b * t, push.y * 2.0 * t)), nn = normalize(cross(vec3(s.x, 0.0, s.y), tan)); if (dot(nn, eye) < 0.0) nn = -nn;
  vec3 gn = normalize(vec3(-g.x, 1.0, -g.y)); vN = normalize(mix(nn + vec3(s.x, 0.0, s.y) * side * 0.55, gn, mix(0.45, 0.85, smoothstep(8.0, 50.0, d))));
  vec3 m = meadow(xz, veg, y); float straw = step(0.93, h.y + 0.05 * c.w); m = mix(m, vec3(0.26, 0.215, 0.095), straw * 0.75); m = mix(m, m * vec3(0.72, 0.9, 0.85), c.w * 0.5); vC = m * mix(0.8, 1.2, h.x / max(keep, 0.05)); gl_Position = uViewProj * vec4(vPos, 1.0);
}`;
const FS = LIGHTING + LEAFLIGHT + `in vec3 vPos, vN, vC; in float vT; out vec4 o; uniform sampler2D tVeg;
void main(){ vec3 V = normalize(uCam.xyz - vPos); float n = ign(gl_FragCoord.xy), sh = sunShadow(vPos, vec3(0.0, 1.0, 0.0), n, 3), f = texture(tVeg, mapUv(vPos.xz)).g; float s = mix(0.42, 1.0, smoothstep(0.0, 0.75, vT)); vec3 c = vC * mix(0.72, 1.32, vT); o = vec4(leafLight(c, normalize(vN), V, vPos, s, 0.75, sh * mix(0.6, 1.0, vT), mix(1.0, 0.55, f)), 1.0); }`;

const BLADES = 2600;

export class Grass {
  constructor(e) {
    this.e = e;
    const g = (this.g = e.g);
    this.prog = g.program("grass", VS, FS, ["aV"]);
    const make = (segs) => {
      const per = segs * 2 + 1, v = new Float32Array(BLADES * per * 3), idx = new Uint32Array(BLADES * (segs * 2 - 1) * 3);
      let o = 0, i = 0;
      for (let b = 0; b < BLADES; b++) {
        const f = b * per;
        for (let s = 0; s < segs; s++) { const t = Math.pow(s / segs, 0.9); v.set([b, t, -1, b, t, 1], o); o += 6; if (s) { idx.set([f + s * 2 - 2, f + s * 2 - 1, f + s * 2, f + s * 2, f + s * 2 - 1, f + s * 2 + 1], i); i += 6; } }
        v.set([b, 1, 0], o); o += 3; idx.set([f + segs * 2 - 2, f + segs * 2 - 1, f + segs * 2], i); i += 3;
      }
      const m = g.mesh(v, [3], idx);
      m.per = (segs * 2 - 1) * 3;
      return m;
    };
    this.lod = [make(4), make(2), make(1)];
  }
  draw(e, shared) {
    const g = this.g, q = e.q.grass, t = e.terrain, [ex, ey, ez] = e.eye;
    if (e.state.above > 260) return;
    g.use(this.prog, { ...shared, ...t.maps, tVeg: t.veg, tWater: t.water });
    let blades = 0;
    const ring = (size, r0, r1, density, tall, lod) => {
      for (let iz = Math.floor((ez - r1) / size); iz <= Math.floor((ez + r1) / size); iz++) for (let ix = Math.floor((ex - r1) / size); ix <= Math.floor((ex + r1) / size); ix++) {
        const x = ix * size, z = iz * size, dx = Math.max(x - ex, 0, ex - x - size), dz = Math.max(z - ez, 0, ez - z - size), d = Math.hypot(dx, dz);
        if (d > r1) continue;
        const o = e.ground.cellOf(x + size / 2, z + size / 2), o2 = e.ground.cellOf(x, z), o3 = e.ground.cellOf(x + size, z + size);
        if (e.ground.veg[o * 4] + e.ground.veg[o2 * 4] + e.ground.veg[o3 * 4] < 12) continue;
        const c = e.ground.base(x + size / 2, z + size / 2), s = size * 1.1;
        if (!boxVisible(e.planes, x - 0.5, c - s, z - 0.5, x + size + 0.5, c + s + 1, z + size + 0.5)) continue;
        const far = Math.hypot(Math.max(Math.abs(x + size / 2 - ex) - 0, 0), Math.abs(z + size / 2 - ez));
        const k = Math.min(BLADES, Math.round(density(far) * size * size * q)), m = this.lod[lod(far)];
        g.set({ uTile: [x, z, size, tall], uFade: [r1 * 0.78, r1] });
        g.draw(m, 1, 0, k * m.per);
        blades += k;
      }
    };
    // Close by: many fine blades. Further out: fewer, wider ones.
    ring(6, 0, 46 + 14 * q, (d) => 72 * Math.min(1, Math.pow(11 / Math.max(d, 11), 1.15)), 1, (d) => (d < 11 ? 0 : d < 28 ? 1 : 2));
    ring(24, 40, 100 + 70 * q, (d) => 4.5 * Math.min(1, Math.pow(60 / Math.max(d, 60), 0.9)), 1.12, () => 2);
    if (e.stats) e.stats.blades = blades;
  }
}
