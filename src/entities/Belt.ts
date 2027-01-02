import { Vec2 } from "planck";
import type { Ball } from "./Ball";
import type { BeltDef } from "../table/geometry";

/**
 * Conveyor belt (First Batch): a Disc in a straight line. A GROUND ball whose
 * centre is over the strip is coupled toward the belt's surface velocity,
 * which runs along its length, by a friction-like force: rate def.grip,
 * acceleration capped at def.maxAccel. Across the belt the surface stands
 * still, so there the ball only feels the grip. A parked belt (speed 0) is
 * plain field and exerts no force at all. No fixture: it is force and art.
 *
 * Speed comes from TableLogic.beltSpeed (polled per frame, signed m/s).
 * Forces run in applyForces() before each fixed step, as for Disc.
 */
export class Belt {
  /** Signed surface speed (m/s), set from TableLogic.beltSpeed. */
  speed = 0;
  private readonly ux: number;
  private readonly uy: number;

  constructor(readonly def: BeltDef) {
    this.ux = Math.cos(def.angle);
    this.uy = Math.sin(def.angle);
  }

  applyForces(balls: readonly Ball[]): void {
    if (this.speed === 0) return;
    for (const ball of balls) this.applyTo(ball);
  }

  private applyTo(ball: Ball): void {
    if (ball.height.transiting || ball.height.elevated) return;
    const { def, ux, uy } = this;
    const p = ball.body.getPosition();
    const dx = p.x - def.x;
    const dy = p.y - def.y;
    if (Math.abs(dx * ux + dy * uy) > def.hw || Math.abs(dy * ux - dx * uy) > def.hh) return;
    const v = ball.body.getLinearVelocity();
    let ax = (this.speed * ux - v.x) * def.grip;
    let ay = (this.speed * uy - v.y) * def.grip;
    const a = Math.hypot(ax, ay);
    if (a > def.maxAccel) {
      ax = (ax / a) * def.maxAccel;
      ay = (ay / a) * def.maxAccel;
    }
    const m = ball.body.getMass();
    ball.body.applyForceToCenter(new Vec2(ax * m, ay * m), true);
  }
}
