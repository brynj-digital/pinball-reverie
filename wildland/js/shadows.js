// Sun shadows near the eye, in four maps that each cover a wider circle.
import { mat4, ortho, lookDir, mul, frustum, add, dot, cross, norm } from "./mat.js";

const SPLITS = [13, 46, 150, 480], BACK = [150, 190, 300, 620];

export class Shadows {
  constructor(engine) {
    this.e = engine;
    const g = engine.g, n = (this.n = engine.q.shadow);
    engine.shadowMap = g.texture({ w: n, h: n, d: 4, target: "array", fmt: "depth", compare: true });
    this.t = [0, 1, 2, 3].map((i) => g.target([], [engine.shadowMap, i]));
    this.mats = [mat4(), mat4(), mat4(), mat4()];
    this.planes = [[], [], [], []];
    this.centres = [[], [], [], []];
    this.radii = [0, 0, 0, 0];
    this.casters = [];
  }
  prepare(e) {
    const g = e.g, L = e.light, tv = Math.tan((e.fov * Math.PI) / 360), t2 = tv * tv * (1 + (e.w / e.h) ** 2);
    g.setFrame("splits", SPLITS);
    const up = Math.abs(L[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0];
    const fz = L, fx = norm(cross(up, fz)), fy = cross(fz, fx);
    this.right = fx; this.up = fy;
    let near = 0.1;
    for (let i = 0; i < 4; i++) {
      // Wide maps change slowly, so draw them less often.
      const far = SPLITS[i] * 1.08;
      const due = i < 2 || e.frame < 4 || e.frame % (i === 2 ? 2 : 4) === i - 2 || this.force;
      this.due ??= []; this.due[i] = due;
      if (due) {
        const c = Math.min(far, ((near + far) / 2) * (1 + t2)), r = Math.ceil(Math.sqrt((far - c) ** 2 + far * far * t2) * 1.02 + (i > 1 ? 6 : 1));
        let p = add(e.eye, e.dir, c);
        const tx = (2 * r) / this.n, a = Math.round(dot(p, fx) / tx) * tx, b = Math.round(dot(p, fy) / tx) * tx, d = dot(p, fz);
        p = add(add([fz[0] * d, fz[1] * d, fz[2] * d], fx, a), fy, b);
        const view = lookDir(mat4(), add(p, L, BACK[i]), [-L[0], -L[1], -L[2]], up), proj = ortho(mat4(), -r, r, -r, r, 0, BACK[i] + r + 40);
        mul(this.mats[i], proj, view);
        this.planes[i] = frustum(this.mats[i]);
        this.centres[i] = p; this.radii[i] = r;
      }
      g.setFrame("shadowMat", this.mats[i], i * 16);
      near = SPLITS[i];
    }
    this.force = false;
  }
  shadow(e) {
    const g = e.g, gl = g.gl;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    for (let i = 0; i < 4; i++) {
      if (!this.due[i]) continue;
      g.begin(this.t[i]);
      gl.clearBufferfv(gl.DEPTH, 0, [1]);
      for (const c of this.casters) c.cast(e, this, i);
    }
  }
}
