/** A table that turns over is seen with the ball well back in the window: held
 * in the middle of the table, it will fall to either pair of flippers, and the
 * player has to see them before it does. */
export const BALL_BACK = -0.3;

/**
 * Vertical scroll following the ball, clamped to the table (plan §3).
 * Pure data + math; the renderer derives its transform from (y, viewH).
 */
export class Camera {
  /** Top edge of the visible window, in table metres. */
  y = 0;
  /** Decaying shake offsets (metres) the renderer adds to its transform. */
  shakeX = 0;
  shakeY = 0;

  private shakeMag = 0;

  constructor(
    readonly tableW: number,
    readonly tableH: number,
    public viewH: number,
  ) {}

  /** Kick the shake (nudges, big hits, tilt). Magnitude in metres. */
  shake(magnitude: number): void {
    this.shakeMag = Math.min(0.015, this.shakeMag + magnitude);
  }

  /** `down` is the table's gravity, 1 as built to -1 reversed: the ball's
   * place in the window moves over with it, so that the view ahead of a ball
   * falling up is the same as ahead of one falling down. `place` is how far
   * that is past the middle of the window, as a share of its height. */
  follow(targetY: number, dt: number, down = 1, place = 0.05): void {
    const maxY = Math.max(0, this.tableH - this.viewH);
    // a table may hang by less than its full weight: half is as good as all
    const way = Math.max(-1, Math.min(1, down * 2));
    const desired = Math.min(maxY, Math.max(0, targetY - this.viewH * (0.5 + place * way)));
    this.y += (desired - this.y) * Math.min(1, dt * 8);

    this.shakeMag *= Math.exp(-dt * 9);
    if (this.shakeMag < 0.0003) this.shakeMag = 0;
    this.shakeX = (Math.random() * 2 - 1) * this.shakeMag;
    this.shakeY = (Math.random() * 2 - 1) * this.shakeMag;
  }
}
