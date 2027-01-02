// Owns every part of the picture and draws one frame of it.
import { Gfx } from "./gl.js";
import { makeMaterials } from "./materials.js";
import { Terrain } from "./terrain.js";
import { Ground } from "./ground.js";
import { Sky, sunColour } from "./sky.js";
import { Post } from "./post.js";
import { mat4, perspective, lookDir, mul, invert, frustum, norm } from "./mat.js";

export const QUALITY = {
  low: { scale: 0.6, material: 512, cloudNoise: 48, cloudScale: 0.35, shadow: 1024, shafts: false, grass: 0.45, frames: 64, shadowTrees: 0.6 },
  medium: { scale: 0.8, material: 512, cloudNoise: 64, cloudScale: 0.45, shadow: 1536, shafts: true, grass: 0.65, frames: 96, shadowTrees: 0.8 },
  high: { scale: 1, material: 1024, cloudNoise: 96, cloudScale: 0.5, shadow: 2048, shafts: true, grass: 1, frames: 128, shadowTrees: 1 },
};

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export class Engine {
  constructor(canvas, world, quality) {
    this.canvas = canvas;
    this.world = world;
    this.q = quality;
    const g = (this.g = new Gfx(canvas));
    this.ground = new Ground(world, world.micro);
    this.mats = makeMaterials(g, quality.material);
    this.terrain = new Terrain(g, world, world.micro);
    this.sky = new Sky(g, this.mats.noise, this.terrain.height, this.terrain.grad, this.terrain.micro, quality);
    this.post = new Post(g, quality);
    this.parts = [];
    this.m = { view: mat4(), proj: mat4(), projJ: mat4(), vp: mat4(), vpNJ: mat4(), inv: mat4(), prev: mat4() };
    this.frame = 0;
    this.scale = quality.scale;
    this.drift = 0; this.gust = 0;
    this.fov = 62;
  }
  add(part) { this.parts.push(part); return part; }

  /** Runs the one-off work in small steps, so the page stays alive. */
  async build(report) {
    const g = this.g;
    await g.ready((f) => report("Compiling the light", 0.3 * f));
    const jobs = [() => this.terrain.prepare(), ...this.mats.steps, ...Array.from({ length: this.q.cloudNoise }, (_, i) => () => this.sky.bake(i))];
    for (const p of this.parts) if (p.jobs) jobs.push(...p.jobs(this));
    let last = performance.now();
    for (let i = 0; i < jobs.length; i++) {
      await jobs[i]();
      if (i % 3 === 2) await g.settled();
      if (g.gl.isContextLost()) return;
      if (performance.now() - last > 30) { report(i < 14 ? "Grinding rock and soil" : "Growing the trees", 0.3 + 0.7 * (i / jobs.length)); await new Promise((r) => setTimeout(r)); last = performance.now(); }
    }
  }
  resize(cssW, cssH, dpr) {
    const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
    const w = Math.max(64, Math.round(W * this.scale)), h = Math.max(64, Math.round(H * this.scale));
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    if (this.w === w && this.h === h) return;
    this.w = w; this.h = h;
    this.post.resize(w, h);
    this.sky.resize(w, h);
  }

  /** s: { eye, yaw, pitch, time, sun, moon, cloud, mist, haze, wind, water, fade } */
  render(s, dt) {
    const g = this.g, gl = g.gl, m = this.m, q = this.q;
    const eye = s.eye, cp = Math.cos(s.pitch), dir = [-Math.sin(s.yaw) * cp, Math.sin(s.pitch), -Math.cos(s.yaw) * cp];
    const near = Math.min(1.5, 0.12 + Math.max(0, s.above - 3) * 0.02);
    perspective(m.proj, (this.fov * Math.PI) / 180 * (s.zoom || 1), this.w / this.h, near, 70000);
    lookDir(m.view, eye, dir, [Math.sin(s.roll || 0) * Math.cos(s.yaw), 1, -Math.sin(s.roll || 0) * Math.sin(s.yaw)]);
    mul(m.vpNJ, m.proj, m.view);
    const jx = (halton((this.frame % 16) + 1, 2) - 0.5) * 2 / this.w, jy = (halton((this.frame % 16) + 1, 3) - 0.5) * 2 / this.h;
    m.projJ.set(m.proj); m.projJ[8] -= jx; m.projJ[9] -= jy;
    mul(m.vp, m.projJ, m.view);
    invert(m.inv, m.vp);
    if (this.frame === 0) m.prev.set(m.vpNJ);

    // Which light rules: the sun, or the moon once the sun is well down.
    const day = s.sun[1] > -0.045, L = day ? s.sun : s.moon;
    let light = [...L];
    if (light[1] < 0.02) light = norm([light[0], 0.02, light[2]]);
    const col = day ? sunColour(Math.max(s.sun[1], -0.03), s.haze).map((v) => v * Math.min(1, Math.max(0, (s.sun[1] + 0.045) / 0.05))) : [0.07, 0.088, 0.125].map((v) => v * s.moonlight * Math.min(1, Math.max(0, s.moon[1] * 8)) * Math.min(1, Math.max(0, (-0.045 - s.sun[1]) / 0.06)));
    const veil = 1 - Math.max(0, s.cloud - 0.72) * 2.2;
    for (let i = 0; i < 3; i++) col[i] *= veil;
    const night = Math.min(1, Math.max(0, (-s.sun[1] - 0.03) / 0.15));
    this.drift += dt * s.wind[2] * 9 * (s.rush || 1); this.gust += dt * (2.5 + s.wind[2] * 6);
    this.night = night; this.light = light; this.lightCol = col; this.eye = eye; this.dir = dir;

    for (const [k, v] of [["viewProj", m.vp], ["view", m.view], ["proj", m.projJ], ["invViewProj", m.inv], ["prevViewProj", m.prev], ["viewProjNJ", m.vpNJ]]) g.setFrame(k, v);
    g.setFrame("cam", [...eye, s.time]);
    g.setFrame("light", [...light, 1]); g.setFrame("lightCol", [...col, day ? 0 : 1]);
    g.setFrame("sun", [...s.sun, 0]); g.setFrame("moon", [...s.moon, s.moonlight]);
    g.setFrame("wind", [s.wind[0], s.wind[1], s.wind[2], this.gust]);
    g.setFrame("res", [this.w, this.h, 1 / this.w, 1 / this.h]);
    g.setFrame("misc", [this.frame, s.cloud, s.mist, s.haze]); g.setFrame("misc2", [night, s.water, s.sea, this.drift]);
    g.setFrame("jitter", [jx, jy, 0, 0]); g.setFrame("camDir", [...dir, 0]);
    this.planes = frustum(m.vpNJ);
    this.state = s;
    for (const p of this.parts) if (p.prepare) p.prepare(this, dt);
    g.upload();

    this.sky.update(light, s.haze);
    for (const p of this.parts) if (p.shadow) p.shadow(this);
    const shared = (this.shared = { ...this.sky.lights, tCol: this.mats.col, tNrm: this.mats.nrm, tNoise: this.mats.noise, tRipple: this.mats.ripple, ...(this.shadowMap ? { tShadow: this.shadowMap } : {}) });

    g.begin(this.post.scene);
    gl.colorMask(true, true, true, true);
    gl.depthMask(true);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    this.terrain.select(eye, this.planes);
    for (const p of this.parts) if (p.draw) p.draw(this, shared);
    gl.disable(gl.CULL_FACE);
    this.terrain.draw(eye, shared);

    this.post.lightWork(shared);
    this.sky.clouds(this.post.depth, this.frame);
    this.post.compose(shared, this.sky);
    this.post.copyDepth();
    g.begin(this.post.hdrD);
    gl.enable(gl.DEPTH_TEST);
    for (const p of this.parts) if (p.late) p.late(this, shared);
    gl.disable(gl.DEPTH_TEST);
    const bright = 0.06 / Math.max(0.004, (col[0] + col[1] + col[2]) * 0.1 * Math.max(0.15, light[1]) + 0.006 + Math.max(0, s.sun[1] + 0.1) * 0.5);
    this.post.finish(this.frame, dt, s.fade ?? 1, this.canvas.width, this.canvas.height, bright);
    m.prev.set(m.vpNJ);
    this.frame++;
  }
  /** Drop what earlier frames remember, after a jump to another place. */
  cut() { this.post.reset = true; this.sky.reset = true; }
}
