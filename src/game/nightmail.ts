import type { MusicState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import type { DmdScene } from "../render/dmd/DmdScene";
import { SequenceScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/nightmail/rules.json";

/** Entry→exit (either direction) within this window counts as an Express run. */
const EXPRESS_PAIR_WINDOW = 3.5;
/** Points auto-return to MAIN this long after a mode ends (never mid-mode). */
const LANE_IDS = ["1", "2", "3", "4"] as const;

/** SIGNAL BOX: junction i is judged this long after the start, plus i times the
 * next. */
const BOX_FIRST_S = 2.2;
const BOX_EVERY_S = 1.6;

/** What the SIGNAL BOX scene draws from: the same numbers the rules judge by. */
export interface SignalBoxState {
  /** Seconds since the mode began; when the first junction is judged; and how
   * long between one and the next. */
  t: number;
  first: number;
  every: number;
  /** The road the points are set for, and when (on `t`) they last moved. */
  lever: "left" | "right";
  thrown: number;
  required: readonly ("left" | "right")[];
  /** One for each junction: null until the train has reached it. */
  results: readonly (boolean | null)[];
}

/** The display scene for each entry of rules.sorting.items, in order. */
const SORTING_SCENES = ["postcard", "letters", "parcel", "strongbox"] as const;

/** As the opening to DEPARTURE these two are cut short, and so is DEPARTURE. */
const LAST_WAGON_S = 1.1;
const AWAY_S = 1.9;
/** The strongbox stays open longer when there is a bonus in it too. */
const STRONGBOX_BONUS_S = 2.2;
/** How long the ticker says which road the points were thrown to. */
const ROAD_NEWS_S = 3.5;

/** DEPARTURE's three jackpot shots, and the one picture THE CONNECTION has. */
const JACKPOT_SCENES = ["express-jackpot", "branch-jackpot", "coupling-jackpot", "dawn-jackpot"] as const;

/**
 * The Night Mail ruleset (M12; design truth in the table's BRIEF.md),
 * values from the table's rules JSON:
 *
 * - THE POINTS: every signal-gantry lever (drop target) hit toggles the
 *   diverter MAIN ↔ BRANCH; the summit lamps show the road.
 * - EXPRESS RUN: full Main Line orbits (entry/exit pair); consecutive runs
 *   inside expressCombo.windowS escalate ×2 per step (capped).
 * - TIMETABLE: completing M-A-I-L advances one station (KETTLEBECK →
 *   TERMINUS); the bonus multiplier tracks the station and each completion
 *   lights the BANKER kickback. Letters lane-change on the flippers and
 *   persist across balls (Midway's proven pattern).
 * - EXCHANGE: spinner spins arm the mail-hook magnet; the snag pays
 *   snagPoints × the Express step and spots a Sorting Office rung.
 * - SORTING OFFICE: each scoop capture awards the next mailbag item
 *   (wrapping); the STRONGBOX spots a station and lights SIGNAL BOX; every
 *   capture lights the LOOP LINE (right-outlane subway to the turntable).
 * - SIGNAL BOX (video mode): the scoop holds the ball (holdScoop) while
 *   the flippers pull junction levers ahead of the train on the DMD; all
 *   junctions cleared couples a wagon. Timer-driven — sim-safe.
 * - COUPLING/DEPARTURE: a gantry bank completion lights LOCK; a lit siding
 *   arrival couples a wagon (persists across balls). wagonsRequired coupled
 *   = DEPARTURE: ×scoreFactor scoring with jackpots on the Express and the
 *   branch, the Points auto-toggling every jackpot, the turntable spinning.
 * - THE CONNECTION (wizard): TERMINUS + one DEPARTURE + one snag light the
 *   scoop; shooting it runs durationS of ×scoreFactor with Express jackpots.
 * - Combos and running modes die with the ball; stations, wagons, letters
 *   and lit saves persist across balls, reset per game.
 */
export class NightMailLogic implements TableLogic {
  private now = 0;
  // express pair
  private entryAt = -Infinity;
  private exitAt = -Infinity;
  private expressStep = 0;
  private lastExpressAt = -Infinity;
  // timetable
  private litLanes = new Set<string>();
  private skillUsed = false;
  private station = 0;
  private terminus = false;
  // points
  private blade: "main" | "branch" = "main";
  private thrownAt = -Infinity;
  // exchange
  private spins = 0;
  private exchangeLit = false;
  private snags = 0;
  // sorting ladder
  private sortIdx = 0;
  private signalBoxLit = false;
  // coupling
  private lockLit = false;
  private wagons = 0;
  private departures = 0;
  private departureUntil = -Infinity;
  private departureWasActive = false;
  // wizard
  private connectionReady = false;
  private connectionUntil = -Infinity;
  private connectionWasActive = false;
  // outlanes
  private bankerLit = false;
  private loopLit = false;
  // signal box video mode
  private sbActive = false;
  private sbStart = 0;
  private sbLever: "left" | "right" = "left";
  private sbRequired: ("left" | "right")[] = [];
  private sbResults: (boolean | null)[] = [];
  private sbCleared = 0;
  private sbPoints = 0;
  private box: SignalBoxState = {
    t: 0, first: BOX_FIRST_S, every: BOX_EVERY_S, lever: "left", thrown: -Infinity, required: [], results: [],
  };
  private departureStartTotal = 0;
  private connectionStartTotal = 0;
  /** The scenes a mode is opening with. A jackpot won meanwhile joins the end
   * of them: pushed alone it would rank below them and never be seen. */
  private opening: DmdScene[] = [];

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("sensor", ({ kind, id }) => {
      if (kind === "ramp-entry") this.expressEnd("entry");
      else if (kind === "ramp-exit") this.expressEnd("exit");
      else if (kind === "lane" && id === "branch") this.onBranch();
    });
    ctx.bus.on("hit", ({ kind }) => {
      // every signal lever pulled throws the points — the table's brain
      if (kind !== "target") return;
      this.blade = this.blade === "main" ? "branch" : "main";
      this.thrownAt = this.now;
      // priority 0: news, never in the way of an award or a mode's countdown
      if (!this.ctx.scoring.muted && !this.modeActive)
        this.ctx.push(this.ctx.scene("points", { caption: this.roadName() }), 0);
    });
    ctx.bus.on("spinnerTick", () => {
      if (this.exchangeLit || this.ctx.scoring.muted) return;
      this.spins++;
      if (this.spins >= rules.exchange.spinsToLight) {
        this.exchangeLit = true;
        this.ctx.sfx("lit");
        this.ctx.push(this.ctx.scene("exchange-lit", { caption: "EXCHANGE IS SET", sub: "CATCH THE MAILS" }), 1);
      }
    });
    ctx.bus.on("bankComplete", () => {
      if (this.ctx.scoring.muted) return;
      this.lockLit = true;
      this.ctx.push(
        this.ctx.scene("gantry", { caption: "LOCK IS LIT", value: this.ctx.scoring.payout(rules.points.bankComplete) }),
        1,
      );
    });
  }

  get departureActive(): boolean {
    return this.now < this.departureUntil;
  }

  get connectionActive(): boolean {
    return this.now < this.connectionUntil;
  }

  private get modeActive(): boolean {
    return this.departureActive || this.connectionActive;
  }

  /** What the music should be doing (polled by Game). */
  musicState(): MusicState {
    if (this.connectionActive) return "wizard";
    return this.departureActive ? "multiball" : this.sbActive ? "mode" : "main";
  }

  /** How far down the line the train is. */
  intensity(): number {
    return this.connectionReady ? 1 : (this.station / rules.timetable.stations.length) * 0.9;
  }

  modeRemaining(): number {
    return Math.max(0, Math.max(this.connectionUntil, this.departureUntil) - this.now);
  }

  update(dt: number): void {
    this.now += dt;
    if (this.sbActive) this.updateSignalBox();
    if (this.departureWasActive && !this.departureActive) {
      this.departureWasActive = false;
      if (!this.connectionActive) this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "departureEnd" });
      const over = this.ctx.scene("departure-over", {
        caption: "RIGHT AWAY",
        sub: "DEPARTURE TOTAL",
        value: this.ctx.scoring.total - this.departureStartTotal,
      });
      this.show(over, this.checkConnectionReady());
    }
    if (this.connectionWasActive && !this.connectionActive) {
      this.connectionWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "connectionEnd" });
      this.ctx.push(
        this.ctx.scene("connection-over", {
          caption: "THE MAILS GO THROUGH",
          sub: "CONNECTION TOTAL",
          value: this.ctx.scoring.total - this.connectionStartTotal,
        }),
        2,
      );
    }
  }

  endBall(): void {
    this.skillUsed = false;
    this.expressStep = 0;
    this.lastExpressAt = -Infinity;
    this.entryAt = this.exitAt = -Infinity;
    // timetable letters PERSIST across balls (brief §3); modes die
    if (this.sbActive) this.endSignalBox(true);
    if (this.departureActive) {
      this.departureUntil = -Infinity;
      this.departureWasActive = false;
      this.ctx.bus.emit("mode", { kind: "departureEnd" });
    }
    if (this.connectionActive) {
      this.connectionUntil = -Infinity;
      this.connectionWasActive = false;
      this.ctx.bus.emit("mode", { kind: "connectionEnd" });
    }
    this.ctx.scoring.eclipseFactor = 1;
  }

  resetGame(): void {
    this.endBall();
    this.litLanes.clear();
    this.station = 0;
    this.terminus = false;
    this.blade = "main";
    this.thrownAt = -Infinity;
    this.spins = 0;
    this.exchangeLit = false;
    this.snags = 0;
    this.sortIdx = 0;
    this.signalBoxLit = false;
    this.lockLit = false;
    this.wagons = 0;
    this.departures = 0;
    this.bankerLit = false;
    this.loopLit = false;
    this.connectionReady = false;
  }

  /** Two scenes due at once go up as one: pushed apart, only the second would
   * ever be seen. */
  private show(first: DmdScene, then: DmdScene | undefined): void {
    this.ctx.push(then ? new SequenceScene([first, then]) : first, 2);
  }

  /** The timetable, one station further on. */
  private stationScene(): DmdScene {
    return this.ctx.scene("board", {
      caption: rules.timetable.stations[this.station - 1],
      sub: `BONUS ×${this.ctx.scoring.multiplier}`,
      value: this.station,
    });
  }

  /** M-A-I-L lanes: all four advance the timetable + light the banker. */
  onRollover(id: string): void {
    const fresh = !this.litLanes.has(id);
    const news = this.spotLetter(id);
    if (news) this.ctx.push(news, 2);
    else if (fresh && !this.modeActive) {
      const marks = LANE_IDS.map((lane) => this.litLanes.has(lane));
      this.ctx.push(this.ctx.scene("mail", { marks, value: Number(id) }), 0);
    }
  }

  /** Returns what to show if that completes the set. */
  private spotLetter(id: string): DmdScene | undefined {
    this.litLanes.add(id);
    if (this.litLanes.size === 4) {
      this.litLanes.clear();
      const T = rules.timetable;
      this.station = Math.min(this.station + 1, T.stations.length);
      if (this.station === T.stations.length) this.terminus = true;
      this.ctx.scoring.multiplier = Math.min(this.station + 1, T.maxMultiplier);
      this.bankerLit = true;
      this.ctx.sfx("multiplier");
      const board = this.stationScene();
      const ready = this.checkConnectionReady();
      return ready ? new SequenceScene([board, ready]) : board;
    }
    return undefined;
  }

  /** THE SIGNAL: soft plunge peaking in the lane band. Once per ball. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "signal" || this.skillUsed) return;
    if (speed > rules.skill.maxSpeed) return;
    if (this.ctx.scoring.muted) return; // tilted
    this.skillUsed = true;
    const points = this.ctx.scoring.award(rules.skill.points, "THE SIGNAL");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    const clear = this.ctx.scene("signal", { caption: "THE SIGNAL", value: points });
    // spot one uncollected timetable letter (shared completion logic)
    const unlit = ["1", "2", "3", "4"].find((m) => !this.litLanes.has(m));
    this.show(clear, unlit ? this.spotLetter(unlit) : undefined);
  }

  /** Classic lane change: flippers rotate the collected letters. */
  onFlipper(side: "left" | "right"): void {
    if (this.sbActive) {
      if (side !== this.sbLever) this.box.thrown = this.now - this.sbStart;
      this.sbLever = side;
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
    if (id === "pmain") return this.blade === "main" ? 1 : 0;
    if (id === "pbranch") return this.blade === "branch" ? 1 : 0;
    if (id === "lock") return this.lockLit ? 1 : 0;
    if (id === "banker") return this.bankerLit ? 1 : 0;
    if (id === "loop") return this.loopLit ? 1 : 0;
    const n = Number(id.replace(/\D/g, ""));
    return n > 0 && n <= this.station ? 1 : 0;
  }

  kickerLit(id: string): boolean {
    if (id === "banker") return this.bankerLit;
    if (id === "loop") return this.loopLit;
    if (id === "siding") return this.lockLit || this.departureActive;
    return true; // sorting office + incline are always live
  }

  /** M12 hooks: the diverter/magnet/disc read their state from here. */
  diverterBlade(): "main" | "branch" {
    return this.blade;
  }

  magnetLit(): boolean {
    return this.exchangeLit;
  }

  discSpin(): number {
    return this.departureActive || this.connectionActive ? 7 : 0;
  }

  onCapture(id: string): void {
    if (id === "sorting") this.onSorting();
    else if (id === "incline") {
      if (this.ctx.scoring.muted) return;
      const points = this.ctx.scoring.award(rules.incline.points, "BANKING ENGINE");
      this.ctx.scoring.bonusUnits += rules.incline.bonusUnit;
      this.ctx.push(this.ctx.scene("incline", { caption: "BANKING ENGINE", value: points }));
    } else if (id === "hook") this.onSnag();
    else if (id === "siding") this.onSiding();
    else if (id === "banker") {
      this.bankerLit = false;
      this.ctx.push(this.ctx.scene("banker", { caption: "THE BANKER", sub: "SHOVES YOU CLEAR" }), 2);
    } else if (id === "loop") {
      this.loopLit = false;
      this.ctx.push(this.ctx.scene("loop", { caption: "LOOP LINE", sub: "BACK IN PLAY" }), 2);
    }
  }

  /** A ball tipped through the Points onto the exchange lane. */
  private onBranch(): void {
    if (this.ctx.scoring.muted) return;
    if (this.departureActive || this.connectionActive) {
      this.jackpot("BRANCH JACKPOT", "branch-jackpot");
      return;
    }
    this.ctx.sfx("combo");
    const points = this.ctx.scoring.award(rules.branch.points, "THE BRANCH");
    this.ctx.scoring.bonusUnits += rules.branch.bonusUnit;
    this.ctx.push(this.ctx.scene("branch", { caption: "THE BRANCH", value: points }), 1);
  }

  /** The mail hook snagged the ball at speed. */
  private onSnag(): void {
    this.exchangeLit = false;
    this.spins = 0;
    if (this.ctx.scoring.muted) return;
    this.snags++;
    const step = Math.max(1, this.expressStep);
    const points = rules.exchange.snagPoints * step;
    this.ctx.sfx("awardBig");
    const paid = this.ctx.scoring.award(points, step > 1 ? `SNAG X${step}` : "MAIL SNAGGED");
    this.ctx.scoring.bonusUnits += rules.exchange.bonusUnit;
    this.sortIdx = (this.sortIdx + 1) % rules.sorting.items.length; // spots a rung
    this.show(
      this.ctx.scene("exchange", { caption: step > 1 ? `ON THE FLY ×${step}` : "ON THE FLY", value: paid }),
      this.checkConnectionReady(),
    );
  }

  /** Sorting Office capture: wizard start > video mode > mailbag ladder. */
  private onSorting(): void {
    this.loopLit = true;
    if (this.ctx.scoring.muted) return;
    if (this.connectionReady && !this.connectionActive) {
      this.startConnection();
      return;
    }
    if (this.signalBoxLit && !this.sbActive) {
      this.startSignalBox();
      return;
    }
    const S = rules.sorting;
    const item = S.items[this.sortIdx];
    const picture = SORTING_SCENES[this.sortIdx];
    const strongbox = this.sortIdx === S.items.length - 1;
    this.sortIdx = (this.sortIdx + 1) % S.items.length;
    this.ctx.sfx("award");
    const points = this.ctx.scoring.award(item.points, item.name);
    this.ctx.scoring.bonusUnits += S.bonusUnit;
    let bonus: { sub?: string; loopS?: number } = {};
    let then: DmdScene | undefined;
    if (strongbox) {
      const T = rules.timetable;
      const before = this.ctx.scoring.multiplier;
      this.station = Math.min(this.station + 1, T.stations.length);
      if (this.station === T.stations.length) this.terminus = true;
      this.ctx.scoring.multiplier = Math.min(this.station + 1, T.maxMultiplier);
      if (this.ctx.scoring.multiplier > before)
        bonus = { sub: `BONUS ×${this.ctx.scoring.multiplier}`, loopS: STRONGBOX_BONUS_S };
      this.signalBoxLit = true;
      then = this.checkConnectionReady() ?? this.ctx.scene("box-lit", { caption: "SIGNAL BOX", sub: "IS LIT" });
    }
    this.show(this.ctx.scene(picture, { caption: item.name, value: points, ...bonus }), then);
  }

  /** A lit siding arrival: couple a wagon (or pay jackpot mid-DEPARTURE).
   * With the engine's physical locks (Game) the wagon PARKS visibly on the
   * siding berth and a fresh ball is served; the headless sims have no
   * lockBall and keep the virtual clunk-and-release. */
  private onSiding(): void {
    if (this.ctx.scoring.muted) return;
    if (this.departureActive) {
      this.jackpot("COUPLING JACKPOT", "coupling-jackpot");
      return;
    }
    this.lockLit = false;
    this.wagons++;
    if (this.wagons < rules.departure.wagonsRequired) {
      // berths sit on the siding apron beside the lane, stacked up-table
      const berth = { x: 0.15, y: 0.362 - 0.032 * (this.wagons - 1) };
      this.ctx.lockBall?.("siding", berth);
    }
    const last = this.wagons >= rules.departure.wagonsRequired;
    const coupled = this.ctx.scene("coupling", {
      caption: `WAGON ${this.wagons}`,
      sub: "COUPLED",
      loopS: last ? LAST_WAGON_S : undefined,
    });
    if (!last) this.ctx.push(coupled, 2);
    this.ctx.shake(0.003);
    if (last) this.startDeparture(coupled);
  }

  private expressEnd(end: "entry" | "exit"): void {
    const otherAt = end === "entry" ? this.exitAt : this.entryAt;
    if (this.now - otherAt < EXPRESS_PAIR_WINDOW) {
      this.entryAt = this.exitAt = -Infinity; // consume the pair
      this.onExpress();
    } else if (end === "entry") {
      this.entryAt = this.now;
    } else {
      this.exitAt = this.now;
    }
  }

  private onExpress(): void {
    if (this.departureActive || this.connectionActive) {
      this.jackpot(this.connectionActive ? "CONNECTION JACKPOT" : "EXPRESS JACKPOT", "express-jackpot");
      return;
    }
    const combo = rules.expressCombo;
    this.expressStep =
      this.now - this.lastExpressAt < combo.windowS
        ? Math.min(combo.maxStep, this.expressStep + 1)
        : 1;
    this.lastExpressAt = this.now;
    const factor = 2 ** (this.expressStep - 1);
    const points = rules.points.orbit * factor;
    const label = factor > 1 ? `EXPRESS X${factor}` : "EXPRESS RUN";
    const paid = this.ctx.scoring.award(points, label);
    if (paid > 0) {
      this.ctx.sfx("combo");
      this.ctx.push(
        this.ctx.scene("tunnel", { caption: factor > 1 ? `EXPRESS ×${factor}` : "EXPRESS RUN", value: paid }),
        1,
      );
    }
  }

  /** Mode jackpot: pays, and the Points throw themselves — the shot you
   * just made becomes the other shot (the DEPARTURE/CONNECTION mechanic). */
  private jackpot(label: string, picture: (typeof JACKPOT_SCENES)[number]): void {
    const value = this.connectionActive ? rules.connection.jackpot : rules.departure.jackpot;
    const points = this.ctx.scoring.award(value, label);
    this.blade = this.blade === "main" ? "branch" : "main";
    this.ctx.sfx("jackpot");
    const won = this.ctx.scene(this.connectionActive ? "dawn-jackpot" : picture, { caption: "JACKPOT", value: points });
    this.opening.push(won); // heard of no more if the opening is over
    this.ctx.push(won, 2); // turned away if it is not
  }

  /** A mode's opening scenes, ahead of everything but the SIGNAL BOX game. */
  private open(...scenes: DmdScene[]): void {
    this.opening = scenes;
    this.ctx.push(new SequenceScene(scenes), 3);
  }

  /** `first` is what coupled the last wagon, shown before the train pulls out. */
  private startDeparture(first: DmdScene): void {
    this.wagons = 0;
    this.departures++;
    this.departureStartTotal = this.ctx.scoring.total;
    this.departureUntil = this.now + rules.departure.durationS;
    this.departureWasActive = true;
    // the full consist departs (M12 3-ball multiball): the physically
    // parked wagons rejoin play; any shortfall (virtual couplings, e.g.
    // SIGNAL BOX wagons) is topped up with served extras. The headless
    // sims have neither seam and stay single-ball.
    const released = this.ctx.releaseLocks?.() ?? 0;
    if (released < 2) this.ctx.addBalls?.(2 - released, { x: 0.095, y: 0.375 }, { x: 0.5, y: 1.4 });
    this.ctx.scoring.eclipseFactor = rules.departure.scoreFactor;
    this.ctx.bus.emit("mode", { kind: "departureStart" });
    this.ctx.sfx("multiballStart");
    this.ctx.shake(0.006);
    const away = this.ctx.scene("departure", {
      caption: "DEPARTURE",
      sub: `ALL SCORES ×${rules.departure.scoreFactor}`,
      loopS: AWAY_S,
    });
    this.open(first, away);
  }

  /** Light THE CONNECTION if all is done, and return the scene that says so. */
  private checkConnectionReady(): DmdScene | undefined {
    if (
      !this.connectionReady &&
      !this.connectionActive &&
      this.terminus &&
      this.departures >= 1 &&
      this.snags >= 1
    ) {
      this.connectionReady = true;
      this.ctx.bus.emit("mode", { kind: "connectionReady" });
      this.ctx.sfx("lit");
      return this.ctx.scene("connection-ready", { caption: "DAWN TRAIN", sub: "SORTING IS LIT" });
    }
    return undefined;
  }

  private startConnection(): void {
    this.connectionReady = false;
    this.terminus = false;
    this.departures = 0;
    this.snags = 0;
    this.connectionStartTotal = this.ctx.scoring.total;
    this.connectionUntil = this.now + rules.connection.durationS;
    this.connectionWasActive = true;
    this.ctx.scoring.eclipseFactor = rules.connection.scoreFactor;
    this.ctx.bus.emit("mode", { kind: "connectionStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    this.open(
      this.ctx.scene("connection", {
        caption: "THE CONNECTION",
        sub: `ALL SCORES ×${rules.connection.scoreFactor}`,
      }),
    );
  }

  // ─────────────────── SIGNAL BOX (M12 video mode) ───────────────────
  // Timer-driven: junction i resolves at sbStart + BOX_FIRST_S + i × BOX_EVERY_S
  // (the first after the instructions have gone: the player must see the line
  // before it starts judging); the whole mode ends at rules.signalBox.durationS
  // regardless of the DMD, so the headless sims (no DotMatrix) release the
  // held ball on schedule.

  private startSignalBox(): void {
    this.signalBoxLit = false;
    this.sbActive = true;
    this.sbStart = this.now;
    this.sbLever = "left";
    this.sbCleared = 0;
    this.sbPoints = 0;
    this.box.thrown = -Infinity;
    const n = rules.signalBox.junctions;
    this.sbRequired = Array.from({ length: n }, () => (Math.random() < 0.5 ? "left" : "right"));
    this.sbResults = Array.from({ length: n }, () => null);
    this.ctx.holdScoop?.("sorting", true);
    this.ctx.sfx("modeStart");
    this.ctx.push(
      // pure display: the timers and outcomes are all below
      this.ctx.scene("box-game", {
        caption: "SIGNAL BOX",
        sub: "FLIPPERS SET THE ROAD",
        live: () => (this.sbActive ? this.boxState() : undefined),
      }),
      3,
    );
  }

  private boxState(): SignalBoxState {
    const { box } = this;
    box.t = this.now - this.sbStart;
    box.lever = this.sbLever;
    box.required = this.sbRequired;
    box.results = this.sbResults;
    return box;
  }

  private updateSignalBox(): void {
    const t = this.now - this.sbStart;
    for (let i = 0; i < this.sbRequired.length; i++) {
      if (this.sbResults[i] === null && t >= BOX_FIRST_S + i * BOX_EVERY_S) {
        const ok = this.sbLever === this.sbRequired[i];
        this.sbResults[i] = ok;
        if (ok) {
          this.sbCleared++;
          this.sbPoints += this.ctx.scoring.award(rules.signalBox.junctionValue, "JUNCTION CLEAR");
          this.ctx.sfx("hit");
        } else {
          this.ctx.sfx("miss");
        }
      }
    }
    if (t >= rules.signalBox.durationS) this.endSignalBox(false);
  }

  private endSignalBox(abandoned: boolean): void {
    this.sbActive = false;
    this.ctx.holdScoop?.("sorting", false);
    if (abandoned) return;
    const all = this.sbCleared === this.sbRequired.length;
    if (all && rules.signalBox.clearAllWagon) {
      this.lockLit = false;
      this.wagons++;
      const clear = this.ctx.scene("box-clear", {
        caption: "ALL SIGNALS CLEAR",
        sub: `WAGON ${this.wagons} COUPLED`,
        value: this.sbPoints,
        marks: this.sbResults,
      });
      if (this.wagons >= rules.departure.wagonsRequired) this.startDeparture(clear);
      else this.ctx.push(clear, 3);
    } else {
      this.ctx.push(
        this.ctx.scene("box-done", {
          caption: `${this.sbCleared || "NO"} ROAD${this.sbCleared === 1 ? "" : "S"} CLEAR`,
          value: this.sbPoints || undefined,
          marks: this.sbResults,
        }),
        3,
      );
    }
  }

  /** Live ticker for the score readout (DMD pass). */
  dmdStatus(): string | undefined {
    if (this.connectionActive) return `CONNECTION ${Math.ceil(this.connectionUntil - this.now)}`;
    if (this.connectionReady) return "SHOOT THE SORTING";
    if (this.departureActive) return `DEPARTURE ${Math.ceil(this.departureUntil - this.now)}`;
    if (this.now - this.thrownAt < ROAD_NEWS_S) return `ROAD SET  ${this.roadName()}`;
    const letters = ["M", "A", "I", "L"].map((c, i) => (this.litLanes.has(String(i + 1)) ? c : c.toLowerCase())).join("");
    return `${letters}  WAGONS ${this.wagons}/${rules.departure.wagonsRequired}`;
  }

  /** The running mode's countdown, for the display (same order as dmdStatus). */
  dmdMode(): DmdMode | undefined {
    if (this.connectionActive) {
      return {
        title: "CONNECTION",
        left: this.connectionUntil - this.now,
        total: rules.connection.durationS,
        value: this.ctx.scoring.payout(rules.connection.jackpot),
        label: this.road(),
      };
    }
    if (this.connectionReady) return undefined; // the ticker says where to shoot
    if (this.departureActive) {
      return {
        title: "DEPARTURE",
        left: this.departureUntil - this.now,
        total: rules.departure.durationS,
        value: this.ctx.scoring.payout(rules.departure.jackpot),
        label: this.road(),
      };
    }
    return undefined;
  }

  private roadName(): string {
    return this.blade === "main" ? "MAIN LINE" : "BRANCH";
  }

  /** The jackpot shot the points are set for: every jackpot throws them. */
  private road(): string {
    return this.blade === "main" ? "EXPRESS" : "BRANCH";
  }

  /** Both-flipper progress readout (DMD pass). */
  statusReport(): string[][] {
    const missing =
      `${this.terminus ? "" : "TERMINUS "}${this.departures >= 1 ? "" : "DEPART "}${this.snags >= 1 ? "" : "SNAG"}`.trim();
    return [
      [
        `STATION ${this.station} OF ${rules.timetable.stations.length}`,
        `MULTIPLIER X${this.ctx.scoring.multiplier}`,
      ],
      [
        `WAGONS ${this.wagons} OF ${rules.departure.wagonsRequired}`,
        this.lockLit ? "THE LOCK IS LIT" : "HIT THE GANTRY",
      ],
      this.connectionReady
        ? ["THE DAWN TRAIN WAITS", "SHOOT THE SORTING"]
        : ["FOR THE CONNECTION", missing || "READY SOON"],
    ];
  }
}
