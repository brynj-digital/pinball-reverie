import type { MusicState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/thunderhead/rules.json";

/** Entry→exit (either direction) within this window counts as a Circuit. */
const CIRCUIT_PAIR_WINDOW = 3.5;
/** How long a shot has the display when the route's next leg follows it. */
const BRISK_S = 1.1;
/** What every doubled mode multiplies scores by, as the display puts it: the
 * modes share one factor (see `update`). */
const DOUBLED = `×${rules.ballast.scoreFactor}`;

const LANE_IDS = ["1", "2", "3", "4"] as const;

/** The storm route chain, in shot order after the opening cell fling. */
const ROUTE_STEPS = ["spine", "circuit", "nacelle"] as const;
type RouteStep = (typeof ROUTE_STEPS)[number];

/** The picture for each rung of the nacelle ladder, in order. */
const READING_SCENES = ["telltale", "barograph", "ceilometer", "storm-warning"];

/** What the display is shown of LIGHTNING WATCH, one object for the whole mode. */
export interface WatchState {
  /** The side to call right now; null while no call would count. */
  quadrant: "left" | "right" | null;
  /** How far that strike has charged: it lands at 1. */
  chargeT: number;
  results: readonly (boolean | null)[];
  sides: readonly ("left" | "right")[];
  /** Strikes judged so far, so also which one is charging or next. */
  strike: number;
  /** Seconds into the mode, and since the last strike was judged. */
  t: number;
  since: number;
  /** Seconds until the mode ends. */
  left: number;
  /** What the last call paid, and all of them together. */
  worth: number;
  points: number;
}

/**
 * The Thunderhead ruleset (table 9 GREY-BOX prototype; design truth in the
 * table's BRIEF.md), values from the rules JSON:
 *
 * - THE CIRCUIT: full orbit loops around the storm's rim, combo-stepped.
 * - G-A-L-E: completion steps the bonus multiplier (persistent letters,
 *   lane change) and feeds CHARGE.
 * - CHARGE CELLS: vane spins + lane completions build charge; at
 *   cellCharge a cell lights (alternating). A lit cell grabs a passing
 *   ground ball and flings it — toward the next STORM ROUTE shot when the
 *   route is running, outward otherwise (chaos with intent).
 * - STORM ROUTE: a cell fling opens spine → circuit → nacelle on a
 *   per-step timer; the full chain banks a STRIKE.
 * - BALLAST: dropping the bank sheds ballast — ballastS of ×2 with both
 *   outlane saves lit (STATIC kickback + KEEL subway).
 * - SPINE RUN: the rigging surface past the storm; pays on the airborne
 *   leave at the top, boarded-at-the-mouth guarded (M11 rules).
 * - THE NACELLE: instrument ladder (wrapping); the top lights LIGHTNING
 *   WATCH (video mode — call the strike quadrant with the flippers).
 * - SQUALL: strikesForSquall STRIKES → timed multiball, both cells run
 *   continuously, cell-fling jackpots, double at the spine.
 * - THE EYE (wizard): a squall + two routes + max bonus X light the
 *   nacelle — dead calm, everything ×2, the cells stand down.
 * - STORM GLASS: soft-plunge skill shot, pays and spots a lane.
 * - Combos, routes and running modes die with the ball; letters, charge,
 *   strikes and lit cells persist.
 */
export class ThunderheadLogic implements TableLogic {
  private now = 0;
  private entryAt = -Infinity;
  private exitAt = -Infinity;
  private circuitStep = 0;
  private lastCircuitAt = -Infinity;
  private litLanes = new Set<string>();
  private skillUsed = false;
  // charge + cells
  private charge = 0;
  private litCell: "cell1" | "cell2" | null = null;
  private nextCell: "cell1" | "cell2" = "cell1";
  // storm route
  private routeStep: RouteStep | null = null;
  private routeUntil = -Infinity;
  private routes = 0;
  private strikes = 0;
  // ballast
  private ballastUntil = -Infinity;
  /** STATIC starts lit each ball (classic kickback), consumed on fire,
   * relit (with the keel) by shedding ballast. */
  private staticLit = true;
  // spine
  private spineBoarded = false;
  // nacelle ladder
  private rungIdx = 0;
  private watchLit = false;
  // squall
  private squallUntil = -Infinity;
  private squallWasActive = false;
  private squalled = false;
  private squallStartTotal = 0;
  // the eye
  eyeReady = false;
  private eyeUntil = -Infinity;
  private eyeWasActive = false;
  private eyeStartTotal = 0;
  // lightning watch
  private lwActive = false;
  private lwStart = 0;
  private lwStrike = 0;
  private lwQuadrants: ("left" | "right")[] = [];
  private lwResults: (boolean | null)[] = [];
  private lwJudgedAt = -Infinity;
  private watch: WatchState = { quadrant: null, chargeT: 0, results: [], sides: [], strike: 0, t: 0, since: 0, left: 0, worth: 0, points: 0 };

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("sensor", ({ kind }) => {
      if (kind === "ramp-entry") this.circuitEnd("entry");
      else if (kind === "ramp-exit") this.circuitEnd("exit");
    });
    ctx.bus.on("spinnerTick", () => this.onSpin());
    ctx.bus.on("surface", ({ from, to, y }) => {
      if (to === "spine") this.spineBoarded = y > 0.55; // boarded at the mouth
      else if (from === "spine") {
        if (y < 0.32 && this.spineBoarded) this.onSpine();
        this.spineBoarded = false;
      }
    });
    ctx.bus.on("bankComplete", () => this.onBallast());
  }

  get ballastActive(): boolean {
    return this.now < this.ballastUntil;
  }
  get squallActive(): boolean {
    return this.now < this.squallUntil;
  }
  get eyeActive(): boolean {
    return this.now < this.eyeUntil;
  }

  /** What the music should be doing (polled by Game). */
  musicState(): MusicState {
    if (this.eyeActive) return "wizard";
    return this.squallActive ? "multiball" : this.lwActive ? "mode" : "main";
  }

  /** How close the storm is. */
  intensity(): number {
    if (this.eyeReady) return 1;
    const routes = Math.min(1, this.routes / rules.eye.routesRequired);
    return (routes + this.charge / rules.charge.cellCharge + (this.squalled ? 1 : 0)) * 0.3;
  }

  modeRemaining(): number {
    return Math.max(0, Math.max(this.eyeUntil, this.squallUntil) - this.now);
  }

  update(dt: number): void {
    this.now += dt;
    if (this.lwActive) this.updateLightning();
    // one combined factor: any doubled mode doubles, never stacks
    this.ctx.scoring.eclipseFactor =
      this.ballastActive || this.squallActive || this.eyeActive ? rules.ballast.scoreFactor : 1;
    if (this.routeStep && this.now > this.routeUntil) this.endRoute(false);
    if (this.squallWasActive && !this.squallActive) {
      this.squallWasActive = false;
      this.ctx.bus.emit("mode", { kind: "squallEnd" });
      this.ctx.push(
        this.ctx.scene("squall-over", {
          caption: "THE SQUALL PASSES",
          sub: "SQUALL TOTAL",
          value: this.ctx.scoring.total - this.squallStartTotal,
        }),
        2,
      );
    }
    if (this.eyeWasActive && !this.eyeActive) {
      this.eyeWasActive = false;
      this.ctx.bus.emit("mode", { kind: "eyeEnd" });
      this.ctx.push(
        this.ctx.scene("eye-over", {
          caption: "THE WALL CLOSES",
          sub: "EYE TOTAL",
          value: this.ctx.scoring.total - this.eyeStartTotal,
        }),
        2,
      );
    }
  }

  endBall(): void {
    if (this.lwActive) this.endLightning(true);
    this.skillUsed = false;
    this.staticLit = true;
    this.circuitStep = 0;
    this.lastCircuitAt = -Infinity;
    this.entryAt = this.exitAt = -Infinity;
    this.spineBoarded = false;
    this.ballastUntil = -Infinity;
    this.endRoute(true);
    if (this.squallActive) {
      this.squallUntil = -Infinity;
      this.squallWasActive = false;
      this.ctx.bus.emit("mode", { kind: "squallEnd" });
    }
    if (this.eyeActive) {
      this.eyeUntil = -Infinity;
      this.eyeWasActive = false;
      this.ctx.bus.emit("mode", { kind: "eyeEnd" });
    }
    this.ctx.scoring.eclipseFactor = 1;
  }

  resetGame(): void {
    this.endBall();
    this.litLanes.clear();
    this.charge = 0;
    this.litCell = null;
    this.nextCell = "cell1";
    this.routes = 0;
    this.strikes = 0;
    this.rungIdx = 0;
    this.watchLit = false;
    this.squalled = false;
    this.eyeReady = false;
  }

  /** Scenes due at the same moment play one after another: pushed separately,
   * only one of them would ever be seen. */
  private show(prio: number, ...scenes: (DmdScene | undefined)[]): void {
    const due = scenes.filter((scene) => scene !== undefined);
    if (due.length) this.ctx.push(due.length > 1 ? new SequenceScene(due) : due[0], prio);
  }

  /** G-A-L-E: completion steps the bonus X and adds charge. */
  onRollover(id: string): void {
    this.show(2, ...this.lightLane(id));
  }

  /** Light one lane; returns the scenes that say what came of it. */
  private lightLane(id: string): (DmdScene | undefined)[] {
    this.litLanes.add(id);
    if (this.litLanes.size !== 4) return [];
    this.litLanes.clear();
    if (this.ctx.scoring.multiplier < rules.gale.maxMultiplier) this.ctx.scoring.multiplier++;
    const points = this.ctx.scoring.award(rules.gale.points, "G-A-L-E");
    const charged = this.addCharge(rules.charge.laneCharge);
    this.ctx.sfx("multiplier");
    const flags = this.ctx.scene("gale", { caption: "G-A-L-E", sub: `BONUS ×${this.ctx.scoring.multiplier}`, value: points });
    return [flags, charged, this.checkEyeReady()];
  }

  onFlipper(side: "left" | "right"): void {
    if (this.lwActive) {
      this.lwCall(side);
      return;
    }
    if (this.litLanes.size === 0 || this.litLanes.size === 4) return;
    const shift = side === "left" ? -1 : 1;
    const next = new Set<string>();
    for (const id of this.litLanes) {
      const i = LANE_IDS.indexOf(id as (typeof LANE_IDS)[number]);
      next.add(LANE_IDS[(i + shift + LANE_IDS.length) % LANE_IDS.length]);
    }
    this.litLanes = next;
  }

  laneLit(id: string): number {
    return this.litLanes.has(id) ? 0.55 : 0;
  }

  lamp(id: string): number {
    if (id === "cell1" || id === "cell2") {
      if (this.eyeActive) return 0.3; // dead calm — the cells stand down
      if (this.squallActive) return 0.95;
      return this.litCell === id ? 0.9 : 0;
    }
    if (id === "static") return this.staticLit || this.ballastActive ? 0.9 : 0;
    if (id === "keel") return this.ballastActive ? 0.9 : 0;
    if (id === "nacelle")
      return this.eyeReady || this.watchLit ? 0.9 : this.routeStep === "nacelle" ? 0.7 : 0.25;
    return 0;
  }

  /** STATIC is lit per ball; both saves ride high while ballast is shed. */
  kickerLit(id: string): boolean {
    if (id === "static") return this.staticLit || this.ballastActive;
    if (id === "keel") return this.ballastActive;
    return true; // the nacelle is always live
  }

  /** THE CHARGE CELLS: lit by charge; both run through a squall; calm in the eye. */
  magnetLit(id: string): boolean {
    if (this.eyeActive) return false;
    if (this.squallActive) return true;
    return this.litCell === id;
  }

  /**
   * Directed fling: the storm delivers the ball to the BAT that makes the
   * next route shot (a straight line at the shot itself would cross the
   * spine rails — simcheck-found). Spine + nacelle are left-bat shots,
   * the circuit entry is the right bat's cross shot.
   */
  magnetFling(id: string): { x: number; y: number } | undefined {
    const cell = id === "cell1" ? { x: 0.2, y: 0.27 } : { x: 0.33, y: 0.255 };
    const bat =
      this.routeStep === "circuit" ? { x: 0.335, y: 0.9 } : { x: 0.185, y: 0.88 };
    if (this.routeStep) return { x: bat.x - cell.x, y: bat.y - cell.y };
    return undefined; // no route / squall chaos: the def's outward fling
  }

  /** STORM GLASS: soft plunge pays and spots a lane. Once per ball. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "stormglass" || this.skillUsed) return;
    if (speed > rules.skill.maxSpeed) return;
    if (this.ctx.scoring.muted) return;
    this.skillUsed = true;
    const points = this.ctx.scoring.award(rules.skill.points, "STORM GLASS");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    const glass = this.ctx.scene("storm-glass", { caption: "STORM GLASS", value: points });
    const unlit = LANE_IDS.find((l) => !this.litLanes.has(l));
    this.show(2, glass, ...(unlit ? this.lightLane(unlit) : []));
  }

  onCapture(id: string): void {
    if (this.ctx.scoring.muted) return;
    if (id === "nacelle") {
      if (this.lwActive) return;
      if (this.eyeReady && !this.eyeActive) {
        this.startEye();
        return;
      }
      if (this.routeStep === "nacelle") {
        this.bankStrike();
        return;
      }
      if (this.watchLit) {
        this.startLightning();
        return;
      }
      this.onNacelle();
    } else if (id === "cell1" || id === "cell2") {
      this.onCellGrab(id);
    } else if (id === "static") {
      this.staticLit = false;
      this.ctx.push(this.ctx.scene("static", { caption: "STATIC", sub: "BALL SAVED" }), 2);
    } else if (id === "keel") {
      this.ctx.push(this.ctx.scene("keel", { caption: "THE KEEL", sub: "THROUGH THE HULL" }), 2);
    }
  }

  /** A cell grabbed the ball (it flings on its own hold timer): score, and
   * open the storm route — the fling that follows aims at the spine mouth
   * via magnetFling. */
  private onCellGrab(id: string): void {
    if (this.squallActive) {
      const jackpot = this.ctx.scoring.award(rules.squall.jackpot, "CELL JACKPOT");
      this.ctx.sfx("jackpot");
      this.ctx.push(this.ctx.scene("cell-jackpot", { caption: "CELL JACKPOT", value: jackpot }), 2);
      return;
    }
    const points = this.ctx.scoring.award(rules.charge.flingPoints, "THE STORM TAKES IT");
    this.ctx.sfx("award");
    this.ctx.shake(0.004);
    const taken = this.ctx.scene("storm-takes", { caption: "THE STORM TAKES IT", value: points });
    let route: DmdScene | undefined;
    if (this.litCell === id) {
      this.litCell = null;
      if (!this.routeStep) route = this.startRoute();
    }
    this.show(2, taken, route);
  }

  /** Build charge; returns the scene that says a cell has lit, if one has. */
  private addCharge(n: number): DmdScene | undefined {
    if (this.litCell || this.squallActive || this.eyeActive) return undefined;
    this.charge += n;
    if (this.charge < rules.charge.cellCharge) return undefined;
    this.charge = 0;
    this.litCell = this.nextCell;
    this.nextCell = this.nextCell === "cell1" ? "cell2" : "cell1";
    this.ctx.sfx("lit");
    return this.ctx.scene("cell-charged", { caption: "CELL CHARGED", sub: "FEED IT THE BALL" });
  }

  private onSpin(): void {
    if (this.ctx.scoring.muted) return;
    this.show(2, this.addCharge(rules.charge.spinCharge));
    if (this.routeStep === "spine") {
      // a vane rip is not the spine — no route effect
    }
  }

  // ─────────────── the storm route ───────────────

  /** Open the route; returns the scene that says so. */
  private startRoute(): DmdScene {
    this.routeStep = "spine";
    this.routeUntil = this.now + rules.route.stepS;
    return this.ctx.scene("route-spine", { caption: "STORM ROUTE", sub: "RIDE THE SPINE", marks: this.routeMarks() });
  }

  /** The route's four shots as its lamps show them, cell first: done, next
   * (false) or still to come (null). */
  private routeMarks(): (boolean | null)[] {
    const at = this.routeStep ? ROUTE_STEPS.indexOf(this.routeStep) : -1;
    return [true, ...ROUTE_STEPS.map((_, i) => (i < at ? true : i === at ? false : null))];
  }

  /** Pay for the route's next shot, if that is what was made; returns the scene
   * that says where to go now. */
  private advanceRoute(expect: RouteStep, label: string): DmdScene | undefined {
    if (this.routeStep !== expect) return undefined;
    const i = ROUTE_STEPS.indexOf(expect);
    this.ctx.sfx("award");
    const points = this.ctx.scoring.award(rules.route.stepPoints, label);
    if (i + 1 < ROUTE_STEPS.length) {
      this.routeStep = ROUTE_STEPS[i + 1];
      this.routeUntil = this.now + rules.route.stepS;
      const text = { caption: "ROUTE HOLDS", value: points, marks: this.routeMarks() };
      return this.routeStep === "circuit"
        ? this.ctx.scene("route-circuit", { sub: "RIDE THE CIRCUIT", ...text })
        : this.ctx.scene("route-nacelle", { sub: "SHOOT THE NACELLE", ...text });
    }
    return undefined;
  }

  private endRoute(silent: boolean): void {
    if (!this.routeStep) return;
    if (!silent) this.ctx.push(this.ctx.scene("route-closed", { caption: "THE ROUTE CLOSES", marks: this.routeMarks() }), 1);
    this.routeStep = null;
    this.routeUntil = -Infinity;
  }

  private bankStrike(): void {
    this.endRoute(true);
    this.routes++;
    this.strikes++;
    const points = this.ctx.scoring.award(rules.route.strikePoints, "STRIKE BANKED");
    this.ctx.sfx("awardBig");
    this.ctx.shake(0.005);
    const strike = this.ctx.scene("strike", {
      caption: `STRIKE ${this.strikes}`,
      value: points,
      marks: Array.from({ length: rules.squall.strikesForSquall }, (_, i) => i < this.strikes),
    });
    if (this.strikes >= rules.squall.strikesForSquall && !this.squallActive) this.show(3, strike, ...this.startSquall());
    else this.show(2, strike, this.checkEyeReady());
  }

  // ─────────────── the field shots ───────────────

  private onSpine(): void {
    if (this.ctx.scoring.muted) return;
    const factor = this.squallActive ? rules.squall.spineFactor : 1;
    const points = this.ctx.scoring.award(
      rules.spine.points * factor,
      factor > 1 ? "SPINE JACKPOT" : "SPINE RUN",
    );
    this.ctx.scoring.bonusUnits += rules.spine.bonusUnit;
    this.ctx.sfx(factor > 1 ? "jackpot" : "rampComplete");
    const route = this.advanceRoute("spine", "ROUTE: THE SPINE");
    const shot =
      factor > 1
        ? this.ctx.scene("spine-jackpot", { caption: "SPINE JACKPOT", value: points })
        : this.ctx.scene("spine", { caption: "SPINE RUN", value: points, loopS: route && BRISK_S });
    this.show(factor > 1 || route ? 2 : 1, shot, route);
  }

  private onBallast(): void {
    this.staticLit = true;
    this.ballastUntil = this.now + rules.ballast.ballastS;
    this.ctx.sfx("awardBig");
    this.ctx.shake(0.005);
    const { muted } = this.ctx.scoring;
    this.ctx.push(
      this.ctx.scene("ballast", {
        caption: "BALLAST AWAY",
        sub: `ALL SCORES ${DOUBLED}`,
        // Scoring has just paid this, before the doubling starts
        value: muted ? undefined : this.ctx.scoring.payout(rules.points.bankComplete),
      }),
      2,
    );
  }

  private onNacelle(): void {
    const R = rules.nacelle.rungs[this.rungIdx];
    const picture = READING_SCENES[this.rungIdx] ?? "award";
    const topped = this.rungIdx === rules.nacelle.rungs.length - 1;
    this.rungIdx = (this.rungIdx + 1) % rules.nacelle.rungs.length;
    this.ctx.sfx("award");
    const points = this.ctx.scoring.award(R.points, R.name);
    this.ctx.scoring.bonusUnits += rules.nacelle.bonusUnit;
    if (topped) this.watchLit = true; // the glass is falling: watch the sky
    this.ctx.push(this.ctx.scene(picture, { caption: R.name, sub: topped ? "WATCH IS LIT" : undefined, value: points }), 2);
  }

  private circuitEnd(end: "entry" | "exit"): void {
    const otherAt = end === "entry" ? this.exitAt : this.entryAt;
    if (this.now - otherAt < CIRCUIT_PAIR_WINDOW) {
      this.entryAt = this.exitAt = -Infinity;
      this.onCircuit();
    } else if (end === "entry") {
      this.entryAt = this.now;
    } else {
      this.exitAt = this.now;
    }
  }

  private onCircuit(): void {
    if (this.ctx.scoring.muted) return;
    const combo = rules.circuitCombo;
    this.circuitStep =
      this.now - this.lastCircuitAt < combo.windowS
        ? Math.min(combo.maxStep, this.circuitStep + 1)
        : 1;
    this.lastCircuitAt = this.now;
    const factor = 2 ** (this.circuitStep - 1);
    this.ctx.sfx("combo");
    const label = factor > 1 ? `CIRCUIT ×${factor}` : "CIRCUIT";
    const points = this.ctx.scoring.award(rules.points.orbit * factor, label);
    const route = this.advanceRoute("circuit", "ROUTE: THE CIRCUIT");
    this.show(route ? 2 : 1, this.ctx.scene("circuit", { caption: label, value: points, loopS: route && BRISK_S }), route);
  }

  // ─────────────── squall + the eye ───────────────

  /** Start the multiball; returns the scenes that say so. */
  private startSquall(): (DmdScene | undefined)[] {
    this.strikes = 0;
    this.squalled = true;
    this.squallStartTotal = this.ctx.scoring.total;
    this.squallUntil = this.now + rules.squall.durationS;
    this.squallWasActive = true;
    this.endRoute(true);
    this.ctx.addBalls?.(rules.squall.balls);
    this.ctx.bus.emit("mode", { kind: "squallStart" });
    this.ctx.sfx("multiballStart");
    this.ctx.shake(0.006);
    return [this.ctx.scene("squall", { caption: "SQUALL", sub: `MULTIBALL ${DOUBLED}` }), this.checkEyeReady()];
  }

  /** Light the wizard mode if all is ready; returns the scene that says so. */
  private checkEyeReady(): DmdScene | undefined {
    if (
      !this.eyeReady &&
      !this.eyeActive &&
      this.squalled &&
      this.routes >= rules.eye.routesRequired &&
      this.ctx.scoring.multiplier >= rules.gale.maxMultiplier
    ) {
      this.eyeReady = true;
      this.ctx.bus.emit("mode", { kind: "eyeReady" });
      this.ctx.sfx("lit");
      return this.ctx.scene("eye-ready", { caption: "THE AIR GOES STILL", sub: "SHOOT THE NACELLE" });
    }
    return undefined;
  }

  private startEye(): void {
    this.eyeReady = false;
    this.squalled = false;
    this.routes = 0;
    this.eyeStartTotal = this.ctx.scoring.total;
    this.eyeUntil = this.now + rules.eye.durationS;
    this.eyeWasActive = true;
    this.ctx.bus.emit("mode", { kind: "eyeStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    this.ctx.push(this.ctx.scene("eye", { caption: "THE EYE", sub: `ALL SCORES ${DOUBLED}` }), 3);
  }

  // ─────────────── LIGHTNING WATCH (DMD video mode) ───────────────
  // Strikes charge in a quadrant (port/starboard); the call is the MATCHING
  // flipper before the charge lands. An uncalled strike judges as a miss.
  // Ends at lightning.durationS (sim-safe).

  private lwStrikeAt(i: number): number {
    return 1.6 + i * 2.6;
  }

  private lwCurrent(): "left" | "right" | null {
    const t = this.now - this.lwStart;
    if (this.lwStrike >= this.lwQuadrants.length) return null;
    const at = this.lwStrikeAt(this.lwStrike);
    return t >= at && t <= at + 2.0 ? this.lwQuadrants[this.lwStrike] : null;
  }

  private lwCall(side: "left" | "right"): void {
    const q = this.lwCurrent();
    if (q === null) return;
    const ok = side === q;
    this.lwResults[this.lwStrike] = ok;
    this.lwJudgedAt = this.now;
    if (ok) {
      this.watch.worth = this.ctx.scoring.award(rules.lightning.strikeValue, "CALLED IT");
      this.watch.points += this.watch.worth;
      this.ctx.sfx("hit");
    } else {
      this.ctx.sfx("miss");
    }
    this.lwStrike++;
  }

  private startLightning(): void {
    this.watchLit = false;
    this.lwActive = true;
    this.lwStart = this.now;
    this.lwStrike = 0;
    this.lwQuadrants = Array.from({ length: rules.lightning.strikes }, (_, i) =>
      i % 2 === 0 ? "right" : "left",
    );
    this.lwResults = Array.from({ length: rules.lightning.strikes }, () => null);
    this.lwJudgedAt = -Infinity;
    this.watch.points = 0;
    this.ctx.holdScoop?.("nacelle", true);
    this.ctx.sfx("modeStart");
    this.ctx.push(
      // pure display: the timers and outcomes are all below
      this.ctx.scene("watch-game", {
        caption: "LIGHTNING WATCH",
        sub: "FLIP ON THE LIT SIDE",
        live: () => (this.lwActive ? this.watchState() : undefined),
      }),
      3,
    );
  }

  private watchState(): WatchState {
    const { watch } = this;
    const t = this.now - this.lwStart;
    watch.quadrant = this.lwCurrent();
    watch.chargeT = Math.max(0, Math.min(1, (t - this.lwStrikeAt(this.lwStrike)) / 2.0));
    watch.results = this.lwResults;
    watch.sides = this.lwQuadrants;
    watch.strike = this.lwStrike;
    watch.t = t;
    watch.since = this.now - this.lwJudgedAt;
    watch.left = rules.lightning.durationS - t;
    return watch;
  }

  private updateLightning(): void {
    const t = this.now - this.lwStart;
    if (this.lwStrike < this.lwResults.length && t > this.lwStrikeAt(this.lwStrike) + 2.0) {
      this.lwResults[this.lwStrike] = false;
      this.lwJudgedAt = this.now;
      this.ctx.sfx("miss");
      this.lwStrike++;
    }
    if (t >= rules.lightning.durationS) this.endLightning(false);
  }

  private endLightning(abandoned: boolean): void {
    this.lwActive = false;
    this.ctx.holdScoop?.("nacelle", false);
    if (abandoned) return;
    const called = this.lwResults.filter(Boolean).length;
    const value = this.watch.points || undefined;
    if (called === this.lwResults.length) {
      const perfect = this.ctx.scene("watch-perfect", { caption: "PERFECT WATCH", sub: "STRIKE BANKED", value });
      this.strikes++;
      const squall = this.strikes >= rules.squall.strikesForSquall && !this.squallActive;
      this.show(3, perfect, ...(squall ? this.startSquall() : []));
    } else {
      const caption = `CALLED ${called || "NONE"} OF ${this.lwResults.length}`;
      this.ctx.push(this.ctx.scene("watch-log", { caption, value, marks: this.lwResults }), 3);
    }
  }

  // ─────────────── status (DMD pass) ───────────────

  /** Live ticker for the score readout. */
  dmdStatus(): string | undefined {
    if (this.eyeActive) return `THE EYE ${Math.ceil(this.eyeUntil - this.now)}`;
    if (this.eyeReady) return "SHOOT THE NACELLE";
    if (this.squallActive) return `SQUALL ${Math.ceil(this.squallUntil - this.now)}`;
    if (this.routeStep)
      return `ROUTE  ${this.routeStep.toUpperCase()} ${Math.ceil(this.routeUntil - this.now)}`;
    const strikes = `STRIKES ${this.strikes}/${rules.squall.strikesForSquall}`;
    if (!this.litLanes.size) return strikes;
    const letters = ["G", "A", "L", "E"]
      .map((c, i) => (this.litLanes.has(String(i + 1)) ? c : c.toLowerCase()))
      .join("");
    return `${letters}  ${strikes}`;
  }

  /** What is running out, for the display's countdown (same order as
   * dmdStatus), with the shot to make and what it pays. */
  dmdMode(): DmdMode | undefined {
    const { scoring } = this.ctx;
    if (this.eyeActive) {
      return {
        title: "THE EYE",
        left: this.eyeUntil - this.now,
        total: rules.eye.durationS,
        value: scoring.payout(rules.spine.points),
        label: "SPINE",
      };
    }
    if (this.eyeReady) return undefined; // the ticker says where to shoot
    if (this.squallActive) {
      return {
        title: "SQUALL",
        left: this.squallUntil - this.now,
        total: rules.squall.durationS,
        value: scoring.payout(rules.squall.jackpot),
        label: "CELLS",
      };
    }
    if (this.routeStep) {
      const last = this.routeStep === "nacelle";
      return {
        title: "STORM ROUTE",
        left: this.routeUntil - this.now,
        total: rules.route.stepS,
        value: scoring.payout(last ? rules.route.strikePoints : rules.route.stepPoints),
        label: this.routeStep.toUpperCase(),
      };
    }
    if (this.ballastActive) {
      return {
        title: "BALLAST AWAY",
        left: this.ballastUntil - this.now,
        total: rules.ballast.ballastS,
        value: scoring.payout(rules.spine.points),
        label: "SPINE",
      };
    }
    return undefined;
  }

  /** Both-flipper progress readout. */
  statusReport(): string[][] {
    const missing =
      `${this.squalled ? "" : "SQUALL "}${this.routes >= rules.eye.routesRequired ? "" : "ROUTES "}${this.ctx.scoring.multiplier >= rules.gale.maxMultiplier ? "" : "MAX X"}`.trim();
    return [
      [
        `CHARGE ${this.litCell ? "CELL LIT" : `${this.charge} OF ${rules.charge.cellCharge}`}`,
        `MULTIPLIER X${this.ctx.scoring.multiplier}`,
      ],
      [
        `STRIKES ${this.strikes} OF ${rules.squall.strikesForSquall}`,
        `ROUTES RUN ${this.routes}`,
      ],
      this.eyeReady
        ? ["THE AIR IS STILL", "SHOOT THE NACELLE"]
        : ["FOR THE EYE", missing || "READY SOON"],
    ];
  }
}
