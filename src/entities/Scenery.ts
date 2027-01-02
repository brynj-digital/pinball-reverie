import type { Body } from "planck";
import type { PhysicsWorld } from "../core/PhysicsWorld";
import type { Ball } from "./Ball";
import type { Bumper } from "./Bumper";
import type { Slingshot } from "./Slingshot";
import { BALL_RADIUS, type Pt, type SceneryDef } from "../table/geometry";
import { surfaceHeightNear, type Surface } from "../table/Surfaces";

/** A solid outline a piece must not land on a ball with. */
export interface Outline {
  pts: readonly Pt[];
  radius: number;
  /** Its inside counts too: a ball in there would be shut in. */
  closed: boolean;
}

/** One thing that flies in and out as a whole: a wall, a sensor, a bumper, a
 * sling, or a ramp together with its rails. */
export interface SceneryPiece {
  set: string;
  /** Ids of its walls and the name of its surface, for the renderers. */
  names: string[];
  body: Body;
  outlines: Outline[];
  surface?: Surface;
}

/** A hair more than touching, so the solver never finds an overlap. */
const MARGIN = 0.002;
/** Share of a change in which the old set's picture leaves. */
const OUT = 1 / 3;

/** Is a ball at (x, y) on, in or within reach of this outline? */
export function reaches(o: Outline, x: number, y: number, r = BALL_RADIUS + MARGIN): boolean {
  const n = o.pts.length;
  const reach = o.radius + r;
  let inside = false;
  for (let i = 0; i < (o.closed ? n : Math.max(1, n - 1)); i++) {
    const a = o.pts[i];
    const b = o.pts[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const u = len2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2)) : 0;
    if (Math.hypot(x - a.x - dx * u, y - a.y - dy * u) < reach) return true;
    if (o.closed && a.y > y !== b.y > y && x < a.x + (dx * (y - a.y)) / dy) inside = !inside;
  }
  return inside;
}

/**
 * Scenery (Ghost Light): sets of walls, ramps, sensors, bumpers and slings,
 * one of which stands at a time. TableLogic.scene is polled every frame; when
 * it changes, the old set goes at once and the new one lands def.changeS
 * later. Two things wait for the ball: a piece does not land while one is
 * within reach of it, and a ramp is not taken from under one that rides it.
 *
 * A piece has a body of its own, and flying out makes that body inactive, so
 * nothing outside this file has to ask whether a wall or a sensor is there: a
 * sensor that lands on a ball even reports it, like one it rolls into. Call
 * update() between steps, never from a contact.
 */
export class Scenery {
  private readonly pieces: SceneryPiece[];
  private target: string;
  /** Left to go until the new set lands; 0 or less once it has. */
  private wait = 0;
  /** What is not there just now: ids of walls, names of surfaces. */
  readonly absent = new Set<string>();
  /**
   * How far down each set is, for its picture: 0 flown out, 1 landed. The old
   * set is out of the ball's way at once, but its picture takes the first
   * third of the change to leave, and the new one comes down in the rest.
   */
  readonly presence: Record<string, number> = {};

  constructor(
    private physics: PhysicsWorld,
    readonly def: SceneryDef,
    pieces: readonly SceneryPiece[],
    bumpers: readonly Bumper[] = [],
    slings: readonly Slingshot[] = [],
  ) {
    this.pieces = [
      ...pieces,
      ...bumpers.flatMap(({ def: d, body }) =>
        d.set ? [{ set: d.set, names: [], body, outlines: [{ pts: [d], radius: d.r, closed: false }] }] : []),
      ...slings.flatMap(({ def: d, body }) =>
        d.set ? [{ set: d.set, names: [], body, outlines: [{ pts: d.verts, radius: 0, closed: true }] }] : []),
    ];
    for (const p of this.pieces)
      if (!def.sets.includes(p.set)) throw new Error(`scenery set "${p.set}" is not declared by the table's SceneryDef`);
    for (const set of def.sets)
      if (!this.pieces.some((p) => p.set === set)) throw new Error(`scenery set "${set}" has no pieces`);
    if (def.initial && !def.sets.includes(def.initial)) throw new Error(`scenery starts with unknown set "${def.initial}"`);
    this.target = def.initial;
    for (const p of this.pieces) this.place(p, p.set === def.initial);
    for (const set of def.sets) this.presence[set] = set === def.initial ? 1 : 0;
  }

  /** The set that stands, or is on its way; "" for the bare stage. */
  get scene(): string {
    return this.target;
  }

  /**
   * Ask for a set by name, "" for the bare stage. Anything else is ignored,
   * as an unknown diverter blade is. Safe to call every frame.
   */
  update(dt: number, scene: string | undefined, balls: readonly Ball[]): void {
    if (scene !== undefined && scene !== this.target && (scene === "" || this.def.sets.includes(scene))) {
      this.target = scene;
      this.wait = this.def.changeS;
    } else if (this.wait > 0) this.wait -= dt;
    for (const p of this.pieces) {
      const due = p.set === this.target;
      if (p.body.isActive() === due) continue;
      if (due ? this.wait <= 0 && !balls.some((b) => blocks(p, b)) : !balls.some((b) => p.surface && b.height.support === p.surface))
        this.place(p, due);
    }
    for (const set of this.def.sets) this.presence[set] = this.picture(set, dt);
  }

  private picture(set: string, dt: number): number {
    const was = this.presence[set];
    if (set === this.target) {
      if (this.wait <= 0) return 1;
      return Math.max(was, 1 - this.wait / (this.def.changeS * (1 - OUT)));
    }
    // not before the last ball is off its ramp
    return was === 0 || this.pieces.some((p) => p.set === set && p.body.isActive()) ? was : Math.max(0, was - dt / (this.def.changeS * OUT));
  }

  private place(p: SceneryPiece, there: boolean): void {
    p.body.setActive(there);
    if (p.surface) p.surface.absent = !there;
    for (const name of p.names) {
      if (there) this.absent.delete(name);
      else this.absent.add(name);
    }
    this.physics.staticsChanged();
  }
}

/** Would this piece land on the ball? Its height is not asked: a ball passing
 * overhead is soon gone, and one dropping in would be missed. */
function blocks(p: SceneryPiece, ball: Ball): boolean {
  const { x, y } = ball.body.getPosition();
  return (
    p.outlines.some((o) => reaches(o, x, y)) ||
    (p.surface !== undefined && surfaceHeightNear(p.surface, x, y, BALL_RADIUS) !== null)
  );
}
