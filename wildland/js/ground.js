// The ground as the CPU sees it: what the player walks on and plants stand in.
import { SIZE, N, M, HALF, CELL } from "./worldgen.js";

export class Ground {
  constructor(world, micro) {
    this.h = world.h; this.water = world.water; this.flow = world.flow; this.veg = world.veg; this.aux = world.aux; this.micro = micro;
  }
  base(x, z) {
    const px = (x / SIZE + 0.5) * N - 0.5, pz = (z / SIZE + 0.5) * N - 0.5;
    const ix = Math.min(N - 2, Math.max(0, Math.floor(px))), iz = Math.min(N - 2, Math.max(0, Math.floor(pz)));
    const fx = Math.min(1, Math.max(0, px - ix)), fz = Math.min(1, Math.max(0, pz - iz)), i = iz * N + ix, h = this.h;
    return (h[i] * (1 - fx) + h[i + 1] * fx) * (1 - fz) + (h[i + N] * (1 - fx) + h[i + N + 1] * fx) * fz;
  }
  grad(x, z) {
    const e = CELL;
    return [(this.base(x + e, z) - this.base(x - e, z)) / (2 * e), (this.base(x, z + e) - this.base(x, z - e)) / (2 * e)];
  }
  bump(x, z, scale) {
    const n = 256, m = this.micro;
    let px = (x / scale) * n - 0.5, pz = (z / scale) * n - 0.5;
    const fx = px - Math.floor(px), fz = pz - Math.floor(pz);
    const x0 = Math.floor(px) & 255, z0 = Math.floor(pz) & 255, x1 = (x0 + 1) & 255, z1 = (z0 + 1) & 255;
    return (m[z0 * n + x0] * (1 - fx) + m[z0 * n + x1] * fx) * (1 - fz) + (m[z1 * n + x0] * (1 - fx) + m[z1 * n + x1] * fx) * fz;
  }
  height(x, z) {
    const [gx, gz] = this.grad(x, z);
    const t = Math.min(1, Math.max(0, (Math.hypot(gx, gz) - 0.62) / 0.43)), r = t * t * (3 - 2 * t);
    return this.base(x, z) + this.bump(x, z, 48) * (0.1 + 0.24 * r) + this.bump(x, z, 211) * r * 1.5;
  }
  cellOf(x, z) {
    const a = Math.min(M - 1, Math.max(0, ((x + HALF) / SIZE * M) | 0)), b = Math.min(M - 1, Math.max(0, ((z + HALF) / SIZE * M) | 0));
    return b * M + a;
  }
  waterAt(x, z) {
    if (Math.abs(x) > HALF - 8 || Math.abs(z) > HALF - 8) return 0;
    const px = (x / SIZE + 0.5) * M - 0.5, pz = (z / SIZE + 0.5) * M - 0.5;
    const ix = Math.floor(px), iz = Math.floor(pz), fx = px - ix, fz = pz - iz, i = iz * M + ix, w = this.water;
    return (w[i] * (1 - fx) + w[i + 1] * fx) * (1 - fz) + (w[i + M] * (1 - fx) + w[i + M + 1] * fx) * fz;
  }
}
