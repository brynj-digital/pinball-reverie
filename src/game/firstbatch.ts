import type { PartState, TableLogic, TableLogicCtx } from "./TableLogic";
import rules from "../../design/tables/firstbatch/rules.json";

const BELTS = ["top", "line", "riser", "bench"] as const;
/** The riser leans this far uphill (rad); the master draws it lying flat. */
const RISER_ANGLE = -1.169;

const HIDDEN: PartState = { alpha: 0 };

/** One conveyor belt: how fast it runs, and how far it has run. */
interface Run {
  speed: number;
  picture: PartState;
}

/** The First Batch ruleset (table 12; design truth in the table's BRIEF.md). */
export class FirstBatchLogic implements TableLogic {
  /** The side of the last flipper pressed: every belt runs that way. */
  private side: "left" | "right" = "right";
  private runs: Record<string, Run> = Object.fromEntries(
    BELTS.map((id) => [id, { speed: 0, picture: { angle: 0, scrollX: 0, alpha: 1 } }]),
  );

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("ballSpawn", () => (this.side = "right"));
  }

  update(dt: number): void {
    this.runBelts(dt);
  }

  private runBelts(dt: number): void {
    for (const id of BELTS) {
      const run = this.runs[id];
      const turn = rules.belts.easeMs2 * dt;
      run.speed += Math.max(-turn, Math.min(turn, this.wanted(id) - run.speed));
      const { picture } = run;
      picture.alpha = Math.min(1, 0.35 + Math.abs(run.speed) * 4);
      if (id === "riser") picture.angle = RISER_ANGLE;
      // the chevrons point the way the belt runs, so the whole strip turns over
      else if (run.speed !== 0) picture.angle = run.speed > 0 ? 0 : Math.PI;
      picture.scrollX! += Math.abs(run.speed) * dt;
    }
  }

  /** The speed this belt is on its way to (m/s). */
  private wanted(id: (typeof BELTS)[number]): number {
    if (this.ctx.scoring.muted) return 0; // tilted
    if (this.side === "right") return rules.belts[id];
    return id === "riser" ? 0 : -rules.belts[id];
  }

  beltSpeed(id: string): number {
    return this.runs[id]?.speed ?? 0;
  }

  onFlipper(side: "left" | "right"): void {
    this.side = side;
  }

  part(id: string): PartState | undefined {
    if (id === "smoke" || id === "dough" || id === "oven-glow") return HIDDEN;
    if (id.startsWith("arrow-")) return id === `arrow-${this.side}` ? undefined : HIDDEN;
    return this.runs[id.slice("belt-".length)]?.picture;
  }

  endBall(): void {
    this.side = "right";
  }

  resetGame(): void {
    this.endBall();
  }

  onRollover(): void {}

  laneLit(): number {
    return 0;
  }

  lamp(id: string): number {
    return id === `belt-${this.side}` ? 1 : 0;
  }

  kickerLit(): boolean {
    return true;
  }
}
