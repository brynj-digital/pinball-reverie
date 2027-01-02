/**
 * Gaps in the oldest browsers the build targets (vite.config.ts). Import this
 * before anything else: a missing method throws inside the first frame, and
 * the loop never asks for a second one.
 */
if (typeof CanvasRenderingContext2D !== "undefined") {
  // Safari before 16, Chrome before 99. The game only passes one radius.
  CanvasRenderingContext2D.prototype.roundRect ??= function (
    this: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius?: unknown,
  ): void {
    const r = Math.min(typeof radius === "number" ? radius : 0, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  } as CanvasRenderingContext2D["roundRect"];
}

export {};
