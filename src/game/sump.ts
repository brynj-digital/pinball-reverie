import type { MusicState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/sump/rules.json";

/** What the PRESSURE TEST scene draws from, read every frame while it runs. */
export interface PressureState {
  /** Where the needle stands, 0 to 1. */
  needle: number;
  /** Safe from here to here, both ends included. */
  greenLo: number;
  greenHi: number;
  /** One for each gauge, in order: null until it is judged. */
  results: readonly (boolean | null)[];
  /** Where the needle stood when each was judged. */
  stops: readonly number[];
  /** Seconds into the mode, and when the latest gauge was judged. */
  t: number;
  judgedAt: number;
  /** When the needle begins to move, and when the hatch lets go. */
  start: number;
  ends: number;
  /** Seconds left to stop this one, and the most there can be. */
  left: number;
  every: number;
  /** Points won so far. */
  points: number;
}

/** The needle rests this long, while the instructions are up. */
const PT_START_S = 1.6;
/** Then a gauge is lost every time this runs out. */
const PT_EVERY_S = 2.6;

/** The display scene for each entry of rules.pump.rungs, in order. */
const RUNG_SCENES = ["gauge", "grease", "overhaul", "master-valve"];

/** Entry→exit (either direction) within this window counts as an Outflow. */
const OUTFLOW_PAIR_WINDOW = 3.5;

const LANE_IDS = ["1", "2", "3", "4"] as const;

/**
 * The Sump ruleset (M13; design truth in the table's BRIEF.md), values from
 * the table's rules JSON:
 *
 * - THE OUTFLOW: full orbit loops; consecutive loops inside
 *   outflowCombo.windowS escalate ×2 per step (capped at maxStep).
 * - WATER LEVEL: completing the S-U-M-P lanes raises the level (1..5); the
 *   bonus multiplier tracks it, each completion lights THE GRATE kickback.
 *   Letters persist across balls; lane change on the flippers.
 * - THE FLOODGATE: a SLUICE completion lights the gate. While lit, the
 *   diverter routes a centre drain INTO the sump chamber — SUMP PLAY
 *   begins instead of a ball loss (the structural thesis of the table).
 * - SUMP PLAY: chamber scoring runs at ×waterLevel; sumpPlay.valveHits on
 *   the manifold light the RETURN PIPE; riding it pays the outflow ladder
 *   and returns the ball to the left inlane. After pumpS the pumps spool
 *   (warning); at floodS the return lights FREE — the escape is offered,
 *   never forced (the chamber gap stays a real drain).
 * - PUMP HOUSE: scoop ladder (wrapping); the top rung spots a valve in the
 *   next sump play.
 * - HIGH WATER (wizard): level 5 + two outflow rides + the ladder top
 *   light the Pump House; the mode locks the gate open and doubles scores.
 * - THE READING: skill shot — soft plunge pays and spots a lane.
 * - Combos, sump play and a running High Water die with the ball; the
 *   level, letters, ladder and lit gate/grate persist across balls.
 */
export class SumpLogic implements TableLogic {
  private now = 0;
  private entryAt = -Infinity;
  private exitAt = -Infinity;
  private outflowStep = 0;
  private lastOutflowAt = -Infinity;
  private litLanes = new Set<string>();
  private stage = 0; // water level, 0..stages.length
  private gateLit = false;
  private grateLit = false;
  private skillUsed = false;
  private pressureLit = false;
  private ptActive = false;
  private ptStart = 0;
  private ptGauge = 0;
  private ptResults: (boolean | null)[] = [];
  /** The display's view of the test, one object reused. */
  private readonly pressure = {
    needle: 0, greenLo: rules.pressureTest.greenLo, greenHi: rules.pressureTest.greenHi,
    results: this.ptResults as readonly (boolean | null)[], stops: [] as number[],
    t: 0, judgedAt: 0, start: PT_START_S, ends: rules.pressureTest.durationS, left: 0, every: PT_EVERY_S, points: 0,
  };
  private highWaterStartTotal = 0;
  // sump play
  private inChamber = false;
  private chamberT = 0;
  private valveCount = 0;
  private returnLit = false;
  private pumpsWarned = false;
  private spotValveNext = false;
  // progression
  private outflowIdx = 0;
  private outflowRides = 0;
  private rungIdx = 0;
  private ladderTopped = false;
  highWaterReady = false;
  private highWaterUntil = -Infinity;
  private highWaterWasActive = false;

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("sensor", ({ kind, id }) => {
      if (kind === "ramp-entry") this.outflowEnd("entry");
      else if (kind === "ramp-exit") this.outflowEnd("exit");
      else if (kind === "lane" && id === "descent") this.onDescent();
      else if (kind === "target" && id === "valves") this.onValve();
    });
    ctx.bus.on("bankComplete", () => {
      if (this.gateLit) {
        if (!ctx.scoring.muted)
          ctx.push(ctx.scene("sluice", { caption: "SLUICE DOWN", value: ctx.scoring.payout(rules.points.bankComplete) }));
        return;
      }
      this.gateLit = true;
      this.ctx.sfx("lit");
      this.ctx.push(this.ctx.scene("floodgate", { caption: "FLOODGATE OPEN", sub: "SHOOT THE DRAIN" }), 2);
    });
  }

  /** Put up what one event brought about, in order: pushed one by one, only the
   * last would ever be seen. */
  private show(scenes: (DmdScene | undefined)[]): void {
    const due = scenes.filter((scene) => scene !== undefined);
    if (due.length) this.ctx.push(due.length > 1 ? new SequenceScene(due) : due[0], 2);
  }

  get highWaterActive(): boolean {
    return this.now < this.highWaterUntil;
  }

  /** What the music should be doing (polled by Game). */
  musicState(): MusicState {
    return this.highWaterActive ? "wizard" : this.inChamber || this.ptActive ? "mode" : "main";
  }

  /** How high the water is. */
  intensity(): number {
    return this.highWaterReady ? 1 : (this.stage / rules.waterLevel.stages.length) * 0.9;
  }

  modeRemaining(): number {
    return Math.max(0, this.highWaterUntil - this.now);
  }

  update(dt: number): void {
    this.now += dt;
    if (this.ptActive) this.updatePressureTest();
    if (this.highWaterWasActive && !this.highWaterActive) {
      this.highWaterWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "highWaterEnd" });
      this.ctx.push(
        this.ctx.scene("pumps-win", {
          caption: "THE PUMPS WIN",
          sub: "HIGH WATER TOTAL",
          value: this.ctx.scoring.total - this.highWaterStartTotal,
        }),
        2,
      );
      // the water table wins in the end: the mode drains the level back
      this.stage = 1;
      this.ctx.scoring.multiplier = 2;
    }
    if (this.inChamber && !this.highWaterActive) {
      this.chamberT += dt;
      const S = rules.sumpPlay;
      if (!this.pumpsWarned && this.chamberT > S.pumpS) {
        this.pumpsWarned = true;
        this.ctx.sfx("warning");
        this.ctx.push(this.ctx.scene("pumps", { caption: "THE PUMPS ARE ON" }), 2);
      }
      if (this.chamberT > S.floodS && !this.returnLit) {
        // flooding: the escape is offered free — never forced
        this.returnLit = true;
        this.ctx.push(this.ctx.scene("flooding", { caption: "CHAMBER FLOODING", sub: "RETURN PIPE OPEN" }), 2);
      }
    }
  }

  endBall(): void {
    if (this.ptActive) this.endPressureTest(true);
    this.skillUsed = false;
    this.outflowStep = 0;
    this.lastOutflowAt = -Infinity;
    this.entryAt = this.exitAt = -Infinity;
    this.exitChamber();
    if (this.highWaterActive) {
      this.highWaterUntil = -Infinity;
      this.highWaterWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "highWaterEnd" });
    }
  }

  resetGame(): void {
    this.endBall();
    this.litLanes.clear();
    this.stage = 0;
    this.gateLit = false;
    this.grateLit = false;
    this.outflowIdx = 0;
    this.outflowRides = 0;
    this.rungIdx = 0;
    this.pressureLit = false;
    this.ladderTopped = false;
    this.spotValveNext = false;
    this.highWaterReady = false;
  }

  /** S-U-M-P lanes: all four raise the water level + light the grate. */
  onRollover(id: string): void {
    this.show(this.spotLane(id));
  }

  /** Light a letter; the scenes are for what it completes. */
  private spotLane(id: string): (DmdScene | undefined)[] {
    this.litLanes.add(id);
    if (this.litLanes.size < 4) return [];
    this.litLanes.clear();
    const W = rules.waterLevel;
    this.stage = Math.min(this.stage + 1, W.stages.length);
    this.ctx.scoring.multiplier = Math.min(this.stage + 1, W.maxMultiplier);
    if (W.litsGrate) this.grateLit = true;
    this.ctx.sfx("multiplier");
    const text = { caption: W.stages[this.stage - 1], sub: `BONUS ×${this.ctx.scoring.multiplier}` };
    const climb = this.stage === W.stages.length
      ? this.ctx.scene("high-mark", text)
      : this.ctx.scene("level", { ...text, marks: W.stages.map((_, i) => i < this.stage) });
    return [climb, this.checkReady()];
  }

  /** Classic lane change: flippers rotate the collected letters. */
  onFlipper(side: "left" | "right"): void {
    if (this.ptActive) {
      this.ptLockNow();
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

  /** Gauge inserts g1..g5 to the level; gate/grate/return mirror lit state. */
  lamp(id: string): number {
    if (id.startsWith("g") && id.length === 2) {
      const n = Number(id[1]);
      return n <= this.stage ? 0.8 : 0;
    }
    if (id === "gate") return this.gateLit || this.highWaterActive ? 0.9 : 0;
    if (id === "grate") return this.grateLit ? 0.8 : 0;
    if (id === "return") return this.returnLit ? 0.9 : 0;
    return 0;
  }

  kickerLit(id: string): boolean {
    if (id === "grate") return this.grateLit;
    if (id === "return") return this.returnLit;
    return true; // the pump scoop is always live
  }

  /** THE FLOODGATE: open while lit and for the whole of High Water. */
  diverterBlade(id: string): string {
    if (id !== "floodgate") return "shut";
    return this.gateLit || this.highWaterActive ? "open" : "shut";
  }

  /** THE READING: soft plunge peaking in the lane band. Once per ball. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "reading" || this.skillUsed) return;
    if (speed > rules.skill.maxSpeed) return;
    if (this.ctx.scoring.muted) return; // tilted
    this.skillUsed = true;
    const points = this.ctx.scoring.award(rules.skill.points, "THE READING");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    const reading = this.ctx.scene("reading", { caption: "THE READING", value: points });
    const unlit = LANE_IDS.find((m) => !this.litLanes.has(m));
    this.show([reading, ...(unlit ? this.spotLane(unlit) : [])]);
  }

  /** Kicker/subway captures: the pump ladder, the grate, the return ride. */
  onCapture(id: string): void {
    if (this.ctx.scoring.muted) return;
    if (id === "pump" && this.pressureLit && !this.ptActive && !this.highWaterReady) {
      this.startPressureTest();
      return;
    }
    if (id === "pump" && this.ptActive) return;
    if (id === "pump") this.onPump();
    else if (id === "grate") {
      this.grateLit = false;
      this.ctx.push(this.ctx.scene("grate", { caption: "THE GRATE", sub: "BALL SAVED" }), 2);
    } else if (id === "return") this.onOutflowRide();
  }

  private onPump(): void {
    if (this.highWaterReady && !this.highWaterActive) {
      this.startHighWater();
      return;
    }
    const R = rules.pump.rungs[this.rungIdx];
    const picture = RUNG_SCENES[this.rungIdx] ?? "award";
    const topped = this.rungIdx === rules.pump.rungs.length - 1;
    this.rungIdx = (this.rungIdx + 1) % rules.pump.rungs.length;
    this.ctx.sfx("award");
    const points = this.ctx.scoring.award(R.points, R.name);
    this.ctx.scoring.bonusUnits += rules.pump.bonusUnit;
    let ready: DmdScene | undefined;
    if (topped) {
      this.ladderTopped = true;
      this.spotValveNext = true;
      this.pressureLit = true; // the master valve wants a PRESSURE TEST
      ready = this.checkReady();
    }
    const sub = topped ? "PRESSURE TEST LIT" : undefined;
    this.show([this.ctx.scene(picture, { caption: R.name, value: points, sub }), ready]);
  }

  /** The gated descent fired: SUMP PLAY begins (the drain that wasn't). */
  private onDescent(): void {
    if (this.inChamber) return; // already down (chamber rattle re-fires)
    if (!this.gateLit && !this.highWaterActive) return; // shut gate: a real drain
    if (!this.highWaterActive) this.gateLit = false; // consume the light
    this.inChamber = true;
    this.chamberT = 0;
    this.pumpsWarned = false;
    this.valveCount = this.spotValveNext ? 1 : 0;
    this.spotValveNext = false;
    this.returnLit = false;
    const level = Math.max(1, this.stage);
    if (!this.highWaterActive) this.ctx.scoring.eclipseFactor = level;
    const points = this.ctx.scoring.award(rules.floodgate.descentPoints, "SUMP PLAY");
    this.ctx.sfx("modeStart");
    this.ctx.shake(0.004);
    const factor = this.ctx.scoring.eclipseFactor;
    const sub = factor > 1 ? `SCORES ×${factor}` : "HIT THE VALVES";
    this.ctx.push(this.ctx.scene("sump-play", { caption: "SUMP PLAY", sub, value: points }), 2);
    this.ctx.bus.emit("mode", { kind: "sumpPlayStart" });
  }

  private onValve(): void {
    if (!this.inChamber || this.ctx.scoring.muted) return;
    if (this.returnLit) {
      this.ctx.sfx("special");
      this.ctx.scoring.award(rules.sumpPlay.valvePoints, "VALVE");
      return;
    }
    this.valveCount++;
    const points = this.ctx.scoring.award(rules.sumpPlay.valvePoints, `VALVE ${this.valveCount}`);
    this.ctx.sfx("special");
    if (this.valveCount >= rules.sumpPlay.valveHits) {
      this.returnLit = true;
      this.ctx.push(this.ctx.scene("outflow-open", { caption: "OUTFLOW OPEN", sub: "RIDE THE PIPE", value: points }), 2);
    } else {
      const H = rules.sumpPlay.valveHits;
      this.ctx.push(
        this.ctx.scene("valve", {
          caption: `VALVE ${this.valveCount} OF ${H}`,
          value: points,
          marks: Array.from({ length: H }, (_, i) => i < this.valveCount),
        }),
        1,
      );
    }
  }

  /** The return pipe took the ball home: the outflow pays. */
  private onOutflowRide(): void {
    const L = rules.sumpPlay.outflowLadder;
    const points = this.ctx.scoring.award(L[Math.min(this.outflowIdx, L.length - 1)], "OUTFLOW");
    this.outflowIdx = Math.min(this.outflowIdx + 1, L.length - 1);
    this.outflowRides++;
    this.exitChamber();
    // the gate re-lights at "half price": the sluice walls stay down, one
    // fresh completion is not required — carried as a free relight
    this.gateLit = true;
    this.ctx.sfx("awardBig");
    this.show([this.ctx.scene("return", { caption: "OUTFLOW", value: points }), this.checkReady()]);
  }

  private exitChamber(): void {
    this.inChamber = false;
    this.chamberT = 0;
    this.valveCount = 0;
    this.returnLit = false;
    this.pumpsWarned = false;
    if (!this.highWaterActive) this.ctx.scoring.eclipseFactor = 1;
  }

  private outflowEnd(end: "entry" | "exit"): void {
    const otherAt = end === "entry" ? this.exitAt : this.entryAt;
    if (this.now - otherAt < OUTFLOW_PAIR_WINDOW) {
      this.entryAt = this.exitAt = -Infinity;
      this.onOutflow();
    } else if (end === "entry") {
      this.entryAt = this.now;
    } else {
      this.exitAt = this.now;
    }
  }

  private onOutflow(): void {
    const combo = rules.outflowCombo;
    this.outflowStep =
      this.now - this.lastOutflowAt < combo.windowS
        ? Math.min(combo.maxStep, this.outflowStep + 1)
        : 1;
    this.lastOutflowAt = this.now;
    const factor = 2 ** (this.outflowStep - 1);
    this.ctx.sfx("combo");
    const caption = factor > 1 ? `OUTFLOW ×${factor}` : "THE OUTFLOW";
    const points = this.ctx.scoring.award(rules.points.orbit * factor, caption);
    if (points) this.ctx.push(this.ctx.scene("outflow", { caption, value: points }));
  }

  /** Light HIGH WATER if all is ready, and return the scene that says so. */
  private checkReady(): DmdScene | undefined {
    if (
      !this.highWaterReady &&
      !this.highWaterActive &&
      this.stage >= rules.waterLevel.stages.length &&
      this.outflowRides >= rules.highWater.outflowsRequired &&
      this.ladderTopped
    ) {
      this.highWaterReady = true;
      this.ctx.bus.emit("mode", { kind: "highWaterReady" });
      this.ctx.sfx("lit");
      return this.ctx.scene("high-water-lit", { caption: "HIGH WATER IS LIT", sub: "SHOOT THE PUMP HOUSE" });
    }
    return undefined;
  }

  private startHighWater(): void {
    this.highWaterReady = false;
    this.outflowRides = 0;
    this.ladderTopped = false;
    this.highWaterStartTotal = this.ctx.scoring.total;
    this.highWaterUntil = this.now + rules.highWater.durationS;
    this.highWaterWasActive = true;
    this.ctx.scoring.eclipseFactor = rules.highWater.scoreFactor;
    this.ctx.bus.emit("mode", { kind: "highWaterStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    this.ctx.push(this.ctx.scene("high-water", { caption: "HIGH WATER", sub: `ALL SCORES ×${rules.highWater.scoreFactor}` }), 3);
  }

  /** Live ticker for the score readout (DMD pass). */
  dmdStatus(): string | undefined {
    if (this.highWaterActive) return `HIGH WATER ${Math.ceil(this.highWaterUntil - this.now)}`;
    if (this.inChamber) return `SUMP PLAY  VALVES ${this.valveCount}/${rules.sumpPlay.valveHits}`;
    const letters = ["S", "U", "M", "P"].map((c, i) => (this.litLanes.has(String(i + 1)) ? c : c.toLowerCase())).join("");
    return `${letters}  LVL ${this.stage}/5${this.gateLit ? "  GATE" : ""}`;
  }

  /** The running mode's countdown, for the display (same order as dmdStatus). */
  dmdMode(): DmdMode | undefined {
    if (!this.highWaterActive) return undefined;
    // the next shot on the way round: down the drain, the valves, the pipe home
    const L = rules.sumpPlay.outflowLadder;
    const [label, worth] = !this.inChamber
      ? ["DRAIN", rules.floodgate.descentPoints]
      : this.returnLit
        ? ["OUTFLOW", L[Math.min(this.outflowIdx, L.length - 1)]]
        : ["VALVE", rules.sumpPlay.valvePoints];
    return {
      title: "HIGH WATER",
      left: this.highWaterUntil - this.now,
      total: rules.highWater.durationS,
      value: this.ctx.scoring.payout(worth),
      label,
    };
  }

  /** Both-flipper progress readout (DMD pass). */
  statusReport(): string[][] {
    return [
      [`WATER LEVEL ${this.stage} OF 5`, `MULTIPLIER X${this.ctx.scoring.multiplier}`],
      [this.gateLit ? "FLOODGATE OPEN" : "DROP THE SLUICE", `OUTFLOWS ${this.outflowRides}`],
      ["NEXT PUMP RUNG", rules.pump.rungs[this.rungIdx].name],
    ];
  }

  // ─────────────── PRESSURE TEST (DMD video mode) ───────────────
  // The needle sweeps 0..1 and back; a flipper press locks the gauge:
  // inside the safe arc scores. An unswung window judges as a miss. Ends
  // at pressureTest.durationS (sim-safe).

  private ptNeedle(): number {
    const t = this.now - this.ptStart - PT_START_S;
    if (t < 0) return 0;
    const u = (t * 0.7) % 2;
    return u < 1 ? u : 2 - u;
  }

  private ptLockNow(): void {
    if (this.ptGauge >= this.ptResults.length || this.ptResults[this.ptGauge] !== null) return;
    const n = this.ptNeedle();
    const ok = n >= rules.pressureTest.greenLo && n <= rules.pressureTest.greenHi;
    this.judge(ok, n);
    if (ok) {
      this.pressure.points += this.ctx.scoring.award(rules.pressureTest.gaugeValue, "IN THE GREEN");
      this.ctx.sfx("hit");
    } else {
      this.ctx.sfx("miss");
    }
    this.ptGauge++;
  }

  private judge(ok: boolean, needle: number): void {
    this.ptResults[this.ptGauge] = ok;
    this.pressure.stops[this.ptGauge] = needle;
    this.pressure.judgedAt = this.now - this.ptStart;
  }

  /** What the scene shows is what a press would be judged on. */
  private pressureState(): PressureState {
    const p = this.pressure;
    p.t = this.now - this.ptStart;
    // once the last gauge is judged the needle stays where it was stopped
    const open = this.ptGauge < this.ptResults.length;
    p.needle = open ? this.ptNeedle() : p.stops[p.stops.length - 1];
    p.left = open ? PT_START_S + (this.ptGauge + 1) * PT_EVERY_S - p.t : 0;
    return p;
  }

  private startPressureTest(): void {
    this.pressureLit = false;
    this.ptActive = true;
    this.ptStart = this.now;
    this.ptGauge = 0;
    this.ptResults = Array.from({ length: rules.pressureTest.gauges }, () => null);
    this.ctx.holdScoop?.("pump", true);
    this.ctx.sfx("modeStart");
    Object.assign(this.pressure, { results: this.ptResults, stops: this.ptResults.map(() => 0), judgedAt: 0, points: 0 });
    this.ctx.push(
      this.ctx.scene("pressure-game", {
        caption: "PRESSURE TEST",
        sub: "FLIP IN THE SAFE ZONE",
        live: () => (this.ptActive ? this.pressureState() : undefined),
      }),
      3,
    );
  }

  private updatePressureTest(): void {
    const t = this.now - this.ptStart;
    const windowEnd = PT_START_S + (this.ptGauge + 1) * PT_EVERY_S;
    if (this.ptGauge < this.ptResults.length && t >= windowEnd) {
      this.judge(false, this.ptNeedle());
      this.ctx.sfx("miss");
      this.ptGauge++;
    }
    if (t >= rules.pressureTest.durationS) this.endPressureTest(false);
  }

  private endPressureTest(abandoned: boolean): void {
    this.ptActive = false;
    this.ctx.holdScoop?.("pump", false);
    if (abandoned) return;
    const greens = this.ptResults.filter(Boolean).length;
    const all = greens === this.ptResults.length;
    if (all) this.spotValveNext = true;
    const marks = this.ptResults;
    const caption = all ? "ALL GAUGES SAFE" : `${greens || "NO"} GAUGE${greens === 1 ? "" : "S"} SAFE`;
    const verdict = this.ctx.scene("gauges", { caption, value: this.pressure.points || undefined, marks });
    this.ctx.push(all ? new SequenceScene([verdict, this.ctx.scene("valve-spotted", { caption: "VALVE SPOTTED" })]) : verdict, 3);
  }
}
