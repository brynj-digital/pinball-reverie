// The walker: gravity, slopes, trunks and boulders, swimming, and flight.
import { HALF } from "./worldgen.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const EYE = 1.7, EDGE = HALF * 1.25, CEILING = 1320;

export class Player {
  constructor(ground, flora) {
    this.ground = ground; this.flora = flora;
    this.pos = [0, 0, 0]; this.vel = [0, 0, 0];
    this.yaw = 0; this.pitch = 0; this.roll = 0;
    this.flying = false; this.swimming = false; this.grounded = true;
    this.stride = 0; this.bob = 0; this.sway = 0; this.dip = 0; this.eyeY = null;
    this.calm = false;          // no head bob or leaning
    this.onStep = () => {}; this.onSplash = () => {}; this.onLand = () => {};
  }
  /** Stand (or float) at a place. */
  place(x, z, above = 0) {
    const g = this.ground.height(x, z), w = this.ground.waterAt(x, z);
    this.pos = [x, Math.max(g, w > g ? w - 1.35 : g) + above, z]; this.vel = [0, 0, 0]; this.eyeY = null; this.dip = 0;
    this.swimming = w - g > 1.3 && above < 1; this.grounded = !this.swimming;
    if (above > 3) this.flying = true;
  }
  /** What is underfoot, counting the tops of boulders. */
  floor(x, z, feet) {
    let y = this.ground.height(x, z);
    for (const [sx, sy, sz, r, h] of this.flora.solids(x, z, 4)) {
      if (h > 20) continue;
      const q = ((x - sx) ** 2 + (z - sz) ** 2) / (r * r); if (q >= 1) continue;
      const top = sy + h * Math.sqrt(1 - q); if (top > y && top < feet + 0.55) y = top;
    }
    return y;
  }
  /** Push out of trunks and the sides of boulders. */
  collide() {
    const p = this.pos, me = 0.32;
    for (const [sx, sy, sz, r, h] of this.flora.solids(p[0], p[2], 4)) {
      if (p[1] > sy + h || p[1] + EYE < sy) continue;
      const dx = p[0] - sx, dz = p[2] - sz, d = Math.hypot(dx, dz) || 1e-3;
      if (h < 20) { if (d >= r) continue; if (sy + h * Math.sqrt(1 - (d / r) ** 2) < p[1] + 0.55) continue; }
      const gap = r + (h > 20 ? me : 0) - d; if (gap <= 0) continue;
      p[0] += dx / d * gap; p[2] += dz / d * gap;
      const into = (this.vel[0] * dx + this.vel[2] * dz) / d; if (into < 0) { this.vel[0] -= into * dx / d; this.vel[2] -= into * dz / d; }
    }
  }
  /** i: { x, y (strafe, forward: -1 to 1), up, down, run, jump } */
  update(dt, i) {
    dt = Math.min(dt, 0.1);
    for (let n = Math.ceil(dt * 90), k = 0; k < n; k++) this.step(dt / n, i, k === 0);
    const p = this.pos, want = p[1] + EYE;
    // The eye follows the feet loosely, so small bumps and stones do not jolt it.
    if (this.eyeY === null || this.flying || this.swimming || Math.abs(want - this.eyeY) > 1.6) this.eyeY = this.eyeY === null || Math.abs(want - this.eyeY) > 1.6 ? want : want + (this.eyeY - want) * Math.exp(-dt * 20);
    else this.eyeY = want + (this.eyeY - want) * Math.exp(-dt * 16);
    this.dip *= Math.exp(-dt * 9);
  }
  step(dt, i, first) {
    const p = this.pos, v = this.vel, G = this.ground, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    let fx = -sy * i.y + cy * i.x, fz = -cy * i.y - sy * i.x; const len = Math.hypot(fx, fz), push = Math.min(1, len); if (len > 1) { fx /= len; fz /= len; }
    const water = G.waterAt(p[0], p[2]), bed = G.height(p[0], p[2]);
    if (this.flying) {
      const speed = i.run ? 150 : 32, cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const wish = [(-sy * cp * i.y + cy * i.x) * speed, (sp * i.y + (i.up ? 1 : 0) - (i.down ? 1 : 0)) * speed * (i.up || i.down ? 0.6 : 1), (-cy * cp * i.y - sy * i.x) * speed];
      const k = 1 - Math.exp(-dt * 2.6); for (let a = 0; a < 3; a++) { v[a] += (wish[a] - v[a]) * k; p[a] += v[a] * dt; }
      const low = Math.max(G.height(p[0], p[2]), G.waterAt(p[0], p[2])) + 0.4 - (EYE - 1.2); if (p[1] < low) { p[1] = low; if (v[1] < 0) v[1] = 0; }
      if (p[1] > CEILING) { p[1] = CEILING; v[1] = Math.min(0, v[1]); }
      this.swimming = false; this.grounded = false; this.fence(); return;
    }
    const was = this.swimming; this.swimming = water - bed > 1.25 && p[1] < water - (was ? 0.95 : 1.15);
    if (this.swimming) {
      if (!was && v[1] < -3) this.onSplash(Math.min(1, -v[1] / 12), true);
      const speed = i.run ? 3.4 : 1.7, sp = Math.sin(this.pitch), dive = p[1] + EYE < water - 0.5 || sp < -0.35 ? sp : 0, cp = Math.sqrt(1 - dive * dive);
      const ease = 1 - Math.exp(-dt * 2.4); v[0] += (fx * speed * cp - v[0]) * ease; v[2] += (fz * speed * cp - v[2]) * ease;
      const under = p[1] + EYE < water - 0.5, lift = under ? 0.25 : clamp((water - 1.4 - p[1]) * 3, -1.2, 1.2);
      const wy = i.down || dive ? dive * i.y * speed - (i.down ? 1.6 : 0) + (i.up ? 1.6 : 0) : i.up && under ? 1.8 : lift;
      v[1] += (wy - v[1]) * (1 - Math.exp(-dt * 3.2));
      for (let a = 0; a < 3; a++) p[a] += v[a] * dt;
      const low = G.height(p[0], p[2]) + 0.1; if (p[1] + 0.9 < low) p[1] = low - 0.9; // face down, close to the bed
      this.stride += Math.hypot(v[0], v[2]) * dt; if (this.stride > 1.5 && !under) { this.stride = 0; this.onSplash(0.16, false); }
      this.grounded = false; this.collide(); this.fence(); return;
    }
    // On foot.
    const [gx, gz] = G.grad(p[0], p[2]), steep = Math.hypot(gx, gz), deep = clamp((water - p[1]) / 1.2, 0, 1);
    let speed = (i.run ? 7.2 : 2.7) * (1 - 0.6 * deep);
    const rise = (fx * gx + fz * gz) / Math.max(len, 1e-3); if (rise > 0) speed /= 1 + rise * (i.run ? 1.1 : 0.7); else speed *= 1 + Math.max(rise, -0.6) * 0.25;
    const grip = this.grounded ? (steep > 1.6 ? 3 : 11) : 1.1, k = 1 - Math.exp(-dt * grip);
    if (this.grounded || push > 0) { v[0] += (fx * speed - v[0]) * k; v[2] += (fz * speed - v[2]) * k; }
    if (this.grounded && steep > 1.75) { const s = Math.min(1, (steep - 1.75) * 1.6) * 9 * dt; v[0] -= gx / steep * s * 2.4; v[2] -= gz / steep * s * 2.4; }
    if (this.grounded && i.jump && first) { v[1] = 4.9; this.grounded = false; }
    v[1] = Math.max(-60, v[1] - 13.5 * dt);
    const x0 = p[0], z0 = p[2]; p[0] += v[0] * dt; p[2] += v[2] * dt; p[1] += v[1] * dt;
    this.collide(); this.fence();
    const f = this.floor(p[0], p[2], this.grounded ? p[1] + 0.2 : p[1]), stick = this.grounded ? 0.45 : 0;
    if (p[1] <= f + stick && v[1] <= 0.01) {
      if (!this.grounded) { const hit = -v[1]; if (hit > 2.2) { this.dip = Math.min(0.5, hit * 0.035); this.onLand(Math.min(1, hit / 12)); } }
      this.grounded = true; p[1] = f; v[1] = 0;
    } else { if (p[1] < f) p[1] = f; if (this.grounded) v[1] = Math.max(v[1], -0.5); this.grounded = false; }
    if (this.grounded) {
      const d = Math.hypot(p[0] - x0, p[2] - z0), pace = i.run ? 2.35 : 1.45, before = Math.floor(this.stride / pace); this.stride += d; this.bob += d / pace * Math.PI;
      if (Math.floor(this.stride / pace) !== before && d > 1e-4) this.onStep(i.run ? 1 : 0.55, water > p[1] + 0.02);
      this.sway += (Math.min(1, d / dt / 3) - this.sway) * (1 - Math.exp(-dt * 6));
    } else this.sway *= Math.exp(-dt * 6);
  }
  fence() {
    const p = this.pos, r = Math.hypot(p[0], p[2]); if (r <= EDGE) return;
    p[0] *= EDGE / r; p[2] *= EDGE / r;
  }
  /** Where the eye is, with the small movements of walking. */
  eye() {
    const p = this.pos, b = this.calm ? 0 : this.sway, s = Math.sin(this.bob), c = Math.abs(Math.sin(this.bob)) - 0.6;
    return [p[0] + Math.cos(this.yaw) * s * 0.022 * b, this.eyeY + c * 0.045 * b - this.dip, p[2] - Math.sin(this.yaw) * s * 0.022 * b];
  }
}
