import type { MusicState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/summit/rules.json";

/** HOLD THE CABLE: when the first gust hits, and how far apart they come. */
const GUST_FIRST_S = 1.6;
const GUST_EVERY_S = 2.6;

/** HOLD THE CABLE as the display sees it, asked for every frame. */
export interface CableState {
  /** Seconds into the mode. */
  t: number;
  first: number;
  every: number;
  /** Seconds each gust can be answered for. */
  window: number;
  /** Where each gust blows from, in order, and what came of it. */
  dirs: readonly ("left" | "right")[];
  results: readonly (boolean | null)[];
  /** The next gust to be judged. */
  next: number;
  /** Where the gust that can be answered now blows from, if there is one. */
  gust: "left" | "right" | null;
  /** When the last one was judged, in seconds into the mode. */
  judgedAt: number;
  /** Points won so far. */
  points: number;
}

/** Entry→exit (either direction) within this window counts as a Ridge Run. */
const RIDGE_PAIR_WINDOW = 3.5;

const LANE_IDS = ["1", "2", "3", "4"] as const;
const INSTRUMENTS = ["baro", "thermo", "anemo"] as const;
/** The display scene and the full name of each instrument, in that order. */
const READ_SCENES = ["baro", "thermo", "anemo"];
const READ_NAMES = ["BAROMETER", "THERMOMETER", "ANEMOMETER"];
/** The display scene for each rung of the bothy ladder, in order. */
const BOTHY_SCENES = ["shelter", "brew", "resupply", "log"];
/** What the display says of any doubled mode: `update` has one factor for all. */
const ALL_SCORES = `ALL SCORES ×${rules.lastCar.scoreFactor}`;
/** Seconds for an instrument's scene when it follows another award: shorter
 * than on its own, with half a second still to read its points. */
const READ_AFTER_S = 1.15;

/**
 * The Summit ruleset (M15; design truth in the table's BRIEF.md):
 *
 * - THE RIDGE RUN: full orbit loops, combo-stepped; anemometer spins
 *   accumulate WIND — at galeSpins the cable car closes for galeS (the
 *   hazard you farmed for points).
 * - P-E-A-K: completion lights a free cable-car ride + the WINDBREAK.
 * - THE TERRACE: the cable car lands the ball on the platform; rolling
 *   the three INSTRUMENT pads (across any number of visits) makes a
 *   FORECAST — the bonus-X step and aurora progress.
 * - THE LAUNCH: leaving the terrace through the east opening above the
 *   gutter line pays; a dribble out the gutter is safe and unpaid.
 * - THE CORNICE: bank completion runs an avalanche (doubled scoring); a
 *   terrace leave during the slide pays the SNOW JACKPOT.
 * - THE BOTHY: scoop ladder (wrapping); the top rung spots an instrument
 *   and lights the GALLERY subway.
 * - LAST CAR UP: ridesRequired lit rides start a timed multiball —
 *   ride jackpots, SUMMIT JACKPOT on a mid-mode LAUNCH. (Virtual locks;
 *   the physical dock berths were the brief's cut line.)
 * - THE AURORA (wizard): forecasts + a multiball + a snow jackpot light
 *   the Bothy; doubled scores, gale-proof car.
 * - LAST CAR (skill shot): soft plunge pays and spots an instrument.
 */
export class SummitLogic implements TableLogic {
  private now = 0;
  private entryAt = -Infinity;
  private exitAt = -Infinity;
  private ridgeStep = 0;
  private lastRidgeAt = -Infinity;
  private litLanes = new Set<string>();
  private reads = new Set<string>();
  private forecasts = 0;
  private carLit = false;
  private windbreakLit = false;
  private galleryLit = false;
  private skillUsed = false;
  private wind = 0;
  private galeUntil = -Infinity;
  private avalancheUntil = -Infinity;
  private snowJackpoted = false;
  private rungIdx = 0;
  private litRides = 0;
  private lastCarUntil = -Infinity;
  private lastCarWasActive = false;
  private multiballed = false;
  auroraReady = false;
  private auroraUntil = -Infinity;
  private auroraWasActive = false;
  private cableLit = false;
  private ctActive = false;
  private ctStart = 0;
  private ctGust = 0;
  private ctDirs: ("left" | "right")[] = [];
  private ctResults: (boolean | null)[] = [];
  private ctJudgedAt = 0;
  private ctPoints = 0;
  private cable: CableState = {
    t: 0, first: GUST_FIRST_S, every: GUST_EVERY_S, window: rules.cable.windowS,
    dirs: this.ctDirs, results: this.ctResults, next: 0, gust: null, judgedAt: 0, points: 0,
  };
  private lastCarStartTotal = 0;
  private auroraStartTotal = 0;

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("sensor", ({ kind, id }) => {
      if (kind === "ramp-entry") this.ridgeEnd("entry");
      else if (kind === "ramp-exit") this.ridgeEnd("exit");
      else if (kind === "lane" && id && (INSTRUMENTS as readonly string[]).includes(id))
        this.onPad(id);
    });
    ctx.bus.on("spinnerTick", () => this.onSpin());
    ctx.bus.on("surface", ({ from, x, y }) => {
      if (from === "terrace") this.onTerraceLeave(x, y);
    });
    ctx.bus.on("bankComplete", () => this.onCornice());
  }

  get galeActive(): boolean {
    return this.now < this.galeUntil;
  }
  get avalancheActive(): boolean {
    return this.now < this.avalancheUntil;
  }
  get lastCarActive(): boolean {
    return this.now < this.lastCarUntil;
  }
  get auroraActive(): boolean {
    return this.now < this.auroraUntil;
  }

  /** What the music should be doing (polled by Game). */
  musicState(): MusicState {
    if (this.auroraActive) return "wizard";
    if (this.lastCarActive) return "multiball";
    return this.avalancheActive || this.ctActive ? "mode" : "main";
  }

  /** How much of the night's work is done. */
  intensity(): number {
    if (this.auroraReady) return 1;
    const done = Math.min(1, this.forecasts / rules.aurora.forecastsRequired);
    return (done + (this.multiballed ? 1 : 0) + (this.snowJackpoted ? 1 : 0)) * 0.3;
  }

  modeRemaining(): number {
    const until = Math.max(this.auroraUntil, this.lastCarUntil, this.avalancheUntil);
    return Math.max(0, until - this.now);
  }

  update(dt: number): void {
    this.now += dt;
    if (this.ctActive) this.updateCable();
    // one combined score factor: any doubled mode doubles, never stacks
    this.ctx.scoring.eclipseFactor =
      this.avalancheActive || this.lastCarActive || this.auroraActive
        ? rules.lastCar.scoreFactor
        : 1;
    if (this.lastCarWasActive && !this.lastCarActive) {
      this.lastCarWasActive = false;
      this.ctx.bus.emit("mode", { kind: "lastCarEnd" });
      this.ctx.push(
        this.ctx.scene("last-car-over", {
          caption: "THE CAR IS DOCKED",
          sub: "LAST CAR TOTAL",
          value: this.ctx.scoring.total - this.lastCarStartTotal,
        }),
        2,
      );
    }
    if (this.auroraWasActive && !this.auroraActive) {
      this.auroraWasActive = false;
      this.ctx.bus.emit("mode", { kind: "auroraEnd" });
      this.ctx.push(
        this.ctx.scene("aurora-over", {
          caption: "DAWN ON THE RIDGE",
          sub: "AURORA TOTAL",
          value: this.ctx.scoring.total - this.auroraStartTotal,
        }),
        2,
      );
    }
  }

  endBall(): void {
    if (this.ctActive) this.endCable(true);
    this.skillUsed = false;
    this.ridgeStep = 0;
    this.lastRidgeAt = -Infinity;
    this.entryAt = this.exitAt = -Infinity;
    this.avalancheUntil = -Infinity;
    this.galeUntil = -Infinity;
    this.wind = 0;
    if (this.lastCarActive) {
      this.lastCarUntil = -Infinity;
      this.lastCarWasActive = false;
      this.ctx.bus.emit("mode", { kind: "lastCarEnd" });
    }
    if (this.auroraActive) {
      this.auroraUntil = -Infinity;
      this.auroraWasActive = false;
      this.ctx.bus.emit("mode", { kind: "auroraEnd" });
    }
    this.ctx.scoring.eclipseFactor = 1;
  }

  resetGame(): void {
    this.endBall();
    this.litLanes.clear();
    this.reads.clear();
    this.forecasts = 0;
    this.carLit = false;
    this.windbreakLit = false;
    this.galleryLit = false;
    this.rungIdx = 0;
    this.cableLit = false;
    this.litRides = 0;
    this.multiballed = false;
    this.snowJackpoted = false;
    this.auroraReady = false;
  }

  /** P-E-A-K: completion lights a free ride + the windbreak. */
  onRollover(id: string): void {
    this.litLanes.add(id);
    if (this.litLanes.size === 4) {
      this.litLanes.clear();
      this.carLit = true;
      this.windbreakLit = true;
      const points = this.ctx.scoring.award(rules.peakLanes.points, "P-E-A-K");
      this.ctx.sfx("awardBig");
      this.ctx.push(this.ctx.scene("peak", { caption: "THE CAR RIDES FREE", value: points }), 2);
    }
  }

  onFlipper(side: "left" | "right"): void {
    if (this.ctActive) {
      this.ctPress(side);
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
    if ((INSTRUMENTS as readonly string[]).includes(id))
      return this.auroraActive ? 0.95 : this.reads.has(id) ? 0.8 : 0;
    if (id === "car") return this.galeActive ? 0 : this.carLit ? 0.9 : 0.35;
    if (id === "windbreak") return this.windbreakLit ? 0.8 : 0;
    if (id === "gallery") return this.galleryLit ? 0.8 : 0;
    return 0;
  }

  /** The car closes in a gale (unless the aurora is running); saves gate. */
  kickerLit(id: string): boolean {
    if (id === "car") return this.auroraActive || !this.galeActive;
    if (id === "windbreak") return this.windbreakLit;
    if (id === "gallery") return this.galleryLit;
    return true; // the bothy is always live
  }

  /** LAST CAR: soft plunge pays and spots an instrument. Once per ball. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "lastcar" || this.skillUsed) return;
    if (speed > rules.skill.maxSpeed) return;
    if (this.ctx.scoring.muted) return;
    this.skillUsed = true;
    const points = this.ctx.scoring.award(rules.skill.points, "LAST CAR");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    const caught = this.ctx.scene("last-car", { caption: "LAST CAR", value: points });
    const unread = INSTRUMENTS.find((i) => !this.reads.has(i));
    this.ctx.push(inTurn(caught, unread && this.onInstrument(unread, READ_AFTER_S)), 2);
  }

  onCapture(id: string): void {
    if (this.ctx.scoring.muted) return;
    if (id === "bothy") {
      if (this.ctActive) return;
      if (this.cableLit && !this.auroraReady) this.startCable();
      else this.onBothy();
    } else if (id === "windbreak") {
      this.windbreakLit = false;
      this.ctx.push(this.ctx.scene("windbreak", { caption: "WINDBREAK", sub: "BALL SAVED" }), 2);
    } else if (id === "gallery") {
      this.galleryLit = false;
      this.ctx.push(this.ctx.scene("gallery", { caption: "THE GALLERY", sub: "THROUGH THE ROCK" }), 2);
    } else if (id === "car") this.onRide();
  }

  private onRide(): void {
    if (this.lastCarActive) {
      const points = this.ctx.scoring.award(rules.lastCar.jackpot, "RIDE JACKPOT");
      this.ctx.sfx("jackpot");
      this.ctx.push(this.ctx.scene("ride-jackpot", { caption: "RIDE JACKPOT", value: points }), 2);
      return;
    }
    if (this.carLit) {
      this.carLit = false;
      this.litRides++;
      if (this.litRides >= rules.lastCar.ridesRequired) this.startLastCar();
      else {
        const { ridesRequired } = rules.lastCar;
        this.ctx.push(
          this.ctx.scene("car-banked", {
            caption: `CAR ${this.litRides} OF ${ridesRequired}`,
            marks: Array.from({ length: ridesRequired }, (_, i) => i < this.litRides),
          }),
          1,
        );
      }
      return;
    }
    this.ctx.push(this.ctx.scene("car", { caption: "GOING UP" }), 1);
  }

  /** The ball rolled over an instrument pad. */
  private onPad(id: string): void {
    const before = this.forecasts;
    const scene = this.onInstrument(id);
    if (scene) this.ctx.push(scene, this.forecasts > before ? 2 : 1);
  }

  /** Read an instrument, and return the scene that says so: whoever asked may
   * have a scene of their own to show first, and then wants this one brief. */
  private onInstrument(id: string, loopS?: number): DmdScene | undefined {
    if (this.ctx.scoring.muted) return undefined;
    if (this.reads.has(id)) return undefined;
    this.reads.add(id);
    const points = this.ctx.scoring.award(rules.instruments.readPoints, `${id.toUpperCase()} READ`);
    this.ctx.sfx("special", { id });
    if (this.reads.size === INSTRUMENTS.length) {
      this.reads.clear();
      this.forecasts++;
      if (this.ctx.scoring.multiplier < rules.instruments.maxMultiplier)
        this.ctx.scoring.multiplier++;
      this.ctx.sfx("multiplier");
      const forecast = this.ctx.scene("forecast", { caption: `FORECAST ×${this.ctx.scoring.multiplier}`, value: points });
      return inTurn(forecast, this.checkReady());
    }
    const i = (INSTRUMENTS as readonly string[]).indexOf(id);
    return this.ctx.scene(READ_SCENES[i], { caption: READ_NAMES[i], value: points, loopS });
  }

  /** Leaving the terrace: the launch, the dribble, or the snow jackpot. */
  private onTerraceLeave(x: number, y: number): void {
    if (this.ctx.scoring.muted) return;
    const launched = x >= rules.launch.eastX && y < rules.launch.gutterY;
    let snow: DmdScene | undefined;
    let ready: DmdScene | undefined;
    if (this.avalancheActive && !this.snowJackpoted) {
      this.snowJackpoted = true;
      const points = this.ctx.scoring.award(rules.cornice.snowJackpot, "SNOW JACKPOT");
      this.ctx.sfx("jackpot");
      snow = this.ctx.scene("snow-jackpot", { caption: "SNOW JACKPOT", value: points, loopS: launched ? 1.6 : undefined });
      ready = this.checkReady();
    }
    let launch: DmdScene | undefined;
    if (launched) {
      const label = this.lastCarActive ? "SUMMIT JACKPOT" : "THE LAUNCH";
      const pts = this.lastCarActive ? rules.lastCar.summitJackpot : rules.launch.points;
      this.ctx.sfx(this.lastCarActive ? "jackpot" : "rampComplete");
      const points = this.ctx.scoring.award(pts, label);
      this.ctx.shake(0.003);
      launch = this.lastCarActive
        ? this.ctx.scene("summit-jackpot", { caption: label, value: points })
        : this.ctx.scene("launch", { caption: label, value: points, loopS: snow && 1.5 });
    }
    const scene = inTurn(snow, launch, ready);
    if (scene) this.ctx.push(scene, 2);
  }

  private onSpin(): void {
    if (this.ctx.scoring.muted || this.galeActive) return;
    this.wind++;
    if (this.wind >= rules.wind.galeSpins) {
      this.wind = 0;
      this.galeUntil = this.now + rules.wind.galeS;
      this.ctx.sfx("warning");
      this.ctx.push(this.ctx.scene("gale", { caption: "GALE", sub: "CAR CLOSED" }), 2);
    }
  }

  private onCornice(): void {
    this.avalancheUntil = this.now + rules.cornice.avalancheS;
    this.ctx.sfx("awardBig");
    this.ctx.shake(0.005);
    this.ctx.push(this.ctx.scene("avalanche", { caption: "AVALANCHE", sub: ALL_SCORES }), 2);
  }

  private onBothy(): void {
    if (this.auroraReady && !this.auroraActive) {
      this.startAurora();
      return;
    }
    const R = rules.bothy.rungs[this.rungIdx];
    const picture = BOTHY_SCENES[this.rungIdx];
    const topped = this.rungIdx === rules.bothy.rungs.length - 1;
    this.rungIdx = (this.rungIdx + 1) % rules.bothy.rungs.length;
    this.ctx.sfx("award");
    const points = this.ctx.scoring.award(R.points, R.name);
    this.ctx.scoring.bonusUnits += rules.bothy.bonusUnit;
    let read: DmdScene | undefined;
    if (topped) {
      this.galleryLit = true;
      this.cableLit = true; // THE LOG is full: the wind test is on

      const unread = INSTRUMENTS.find((i) => !this.reads.has(i));
      if (unread) read = this.onInstrument(unread, READ_AFTER_S);
    }
    this.ctx.push(inTurn(this.ctx.scene(picture, { caption: R.name, value: points }), read), 2);
  }

  private startLastCar(): void {
    this.litRides = 0;
    this.multiballed = true;
    this.lastCarStartTotal = this.ctx.scoring.total;
    this.lastCarUntil = this.now + rules.lastCar.durationS;
    this.lastCarWasActive = true;
    this.ctx.addBalls?.(rules.lastCar.balls);
    this.ctx.bus.emit("mode", { kind: "lastCarStart" });
    this.ctx.sfx("multiballStart");
    this.ctx.shake(0.005);
    const start = this.ctx.scene("last-car-up", { caption: "LAST CAR UP", sub: ALL_SCORES });
    this.ctx.push(inTurn(start, this.checkReady()), 3);
  }

  /** Light the aurora if all is ready, and return the scene that says so. */
  private checkReady(): DmdScene | undefined {
    if (
      !this.auroraReady &&
      !this.auroraActive &&
      this.forecasts >= rules.aurora.forecastsRequired &&
      this.multiballed &&
      this.snowJackpoted
    ) {
      this.auroraReady = true;
      this.ctx.bus.emit("mode", { kind: "auroraReady" });
      this.ctx.sfx("lit");
      return this.ctx.scene("aurora-ready", { caption: "THE SKY IS MOVING", sub: "SHOOT THE BOTHY" });
    }
    return undefined;
  }

  private startAurora(): void {
    this.auroraReady = false;
    this.forecasts = 0;
    this.multiballed = false;
    this.snowJackpoted = false;
    this.auroraStartTotal = this.ctx.scoring.total;
    this.auroraUntil = this.now + rules.aurora.durationS;
    this.auroraWasActive = true;
    this.ctx.bus.emit("mode", { kind: "auroraStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    this.ctx.push(this.ctx.scene("aurora", { caption: "THE AURORA", sub: ALL_SCORES }), 3);
  }

  private ridgeEnd(end: "entry" | "exit"): void {
    const otherAt = end === "entry" ? this.exitAt : this.entryAt;
    if (this.now - otherAt < RIDGE_PAIR_WINDOW) {
      this.entryAt = this.exitAt = -Infinity;
      this.onRidge();
    } else if (end === "entry") {
      this.entryAt = this.now;
    } else {
      this.exitAt = this.now;
    }
  }

  private onRidge(): void {
    const combo = rules.ridgeCombo;
    this.ridgeStep =
      this.now - this.lastRidgeAt < combo.windowS ? Math.min(combo.maxStep, this.ridgeStep + 1) : 1;
    this.lastRidgeAt = this.now;
    const factor = 2 ** (this.ridgeStep - 1);
    this.ctx.sfx("combo");
    const label = factor > 1 ? `RIDGE RUN ×${factor}` : "RIDGE RUN";
    const points = this.ctx.scoring.award(rules.points.orbit * factor, label);
    if (points) this.ctx.push(this.ctx.scene("ridge", { caption: label, value: points }), 1);
  }

  /** Live ticker for the score readout (DMD pass). */
  dmdStatus(): string | undefined {
    if (this.auroraActive) return `AURORA ${Math.ceil(this.auroraUntil - this.now)}`;
    if (this.auroraReady) return "SHOOT THE BOTHY";
    if (this.lastCarActive) return `LAST CAR ${Math.ceil(this.lastCarUntil - this.now)}`;
    if (this.galeActive) return "GALE  CAR CLOSED";
    const letters = ["P", "E", "A", "K"].map((c, i) => (this.litLanes.has(String(i + 1)) ? c : c.toLowerCase())).join("");
    return `${letters}  FORECAST ${this.reads.size}/${INSTRUMENTS.length}`;
  }

  /** The running mode's countdown, for the display (same order as dmdStatus),
   * with the shot that pays most while it lasts. */
  dmdMode(): DmdMode | undefined {
    const launch = this.lastCarActive ? rules.lastCar.summitJackpot : rules.launch.points;
    const label = this.lastCarActive ? "SUMMIT" : "LAUNCH";
    const value = this.ctx.scoring.payout(launch);
    if (this.auroraActive)
      return { title: "THE AURORA", left: this.auroraUntil - this.now, total: rules.aurora.durationS, value, label };
    if (this.auroraReady) return undefined; // the ticker says where to shoot
    if (this.lastCarActive)
      return { title: "LAST CAR UP", left: this.lastCarUntil - this.now, total: rules.lastCar.durationS, value, label };
    if (this.avalancheActive) {
      const { avalancheS, snowJackpot } = rules.cornice;
      const mode = { title: "AVALANCHE", left: this.avalancheUntil - this.now, total: avalancheS };
      // the snow jackpot pays once; after that the launch is the one to shoot
      if (this.snowJackpoted) return { ...mode, value, label };
      return { ...mode, value: this.ctx.scoring.payout(snowJackpot), label: "SNOW" };
    }
    return undefined;
  }

  /** Both-flipper progress readout (DMD pass). */
  statusReport(): string[][] {
    return [
      [`FORECASTS ${this.forecasts}`, `MULTIPLIER X${this.ctx.scoring.multiplier}`],
      [`CARS BANKED ${this.litRides} OF ${rules.lastCar.ridesRequired}`, this.carLit ? "THE CAR RIDES FREE" : "COMPLETE P-E-A-K"],
      [
        this.auroraReady ? "THE SKY IS MOVING" : "FOR THE AURORA",
        this.auroraReady
          ? "SHOOT THE BOTHY"
          : `${this.multiballed ? "" : "MULTIBALL "}${this.snowJackpoted ? "" : "SNOW JACKPOT"}` || "FORECASTS",
      ],
    ];
  }

  // ─────────────── HOLD THE CABLE (DMD video mode) ───────────────
  // Gusts hit the car from alternating sides; the counter-press is the
  // OPPOSITE flipper inside cable.windowS. An unanswered gust judges as a
  // miss. Ends at cable.durationS (sim-safe).

  private ctGustAt(i: number): number {
    return GUST_FIRST_S + i * GUST_EVERY_S;
  }

  private ctCurrentGust(): "left" | "right" | null {
    const t = this.now - this.ctStart;
    if (this.ctGust >= this.ctDirs.length) return null;
    const at = this.ctGustAt(this.ctGust);
    return t >= at && t <= at + rules.cable.windowS ? this.ctDirs[this.ctGust] : null;
  }

  private ctPress(side: "left" | "right"): void {
    const gust = this.ctCurrentGust();
    if (gust === null) return;
    const ok = side !== gust;
    this.ctResults[this.ctGust] = ok;
    this.ctJudgedAt = this.now - this.ctStart;
    if (ok) {
      this.ctPoints += this.ctx.scoring.award(rules.cable.gustValue, "HELD ON");
      this.ctx.sfx("hit");
    } else {
      this.ctx.sfx("miss");
    }
    this.ctGust++;
  }

  private startCable(): void {
    this.cableLit = false;
    this.ctActive = true;
    this.ctStart = this.now;
    this.ctGust = 0;
    this.ctDirs = Array.from({ length: rules.cable.gusts }, (_, i) =>
      i % 2 === 0 ? "left" : "right",
    );
    this.ctResults = Array.from({ length: rules.cable.gusts }, () => null);
    this.ctJudgedAt = 0;
    this.ctPoints = 0;
    this.ctx.holdScoop?.("bothy", true);
    this.ctx.sfx("modeStart");
    this.ctx.push(
      // pure display: the timers and outcomes are all here
      this.ctx.scene("cable-game", {
        caption: "HOLD THE CABLE",
        sub: "PUSH THE CAR BACK",
        live: () => (this.ctActive ? this.cableState() : undefined),
      }),
      3,
    );
  }

  private cableState(): CableState {
    const { cable } = this;
    cable.t = this.now - this.ctStart;
    cable.dirs = this.ctDirs;
    cable.results = this.ctResults;
    cable.next = this.ctGust;
    cable.gust = this.ctCurrentGust();
    cable.judgedAt = this.ctJudgedAt;
    cable.points = this.ctPoints;
    return cable;
  }

  private updateCable(): void {
    const t = this.now - this.ctStart;
    if (
      this.ctGust < this.ctResults.length &&
      t > this.ctGustAt(this.ctGust) + rules.cable.windowS
    ) {
      this.ctResults[this.ctGust] = false;
      this.ctJudgedAt = t;
      this.ctx.sfx("miss");
      this.ctGust++;
    }
    if (t >= rules.cable.durationS) this.endCable(false);
  }

  private endCable(abandoned: boolean): void {
    this.ctActive = false;
    this.ctx.holdScoop?.("bothy", false);
    if (abandoned) return;
    const held = this.ctResults.filter(Boolean).length;
    const all = held === this.ctResults.length;
    const result = this.ctx.scene("cable-held", {
      caption: all ? "NEVER LET GO" : `HELD ${held} OF ${this.ctResults.length}`,
      value: this.ctPoints || undefined,
      marks: this.ctResults,
      loopS: all ? 1.6 : undefined,
    });
    const unread = all ? INSTRUMENTS.find((i) => !this.reads.has(i)) : undefined;
    this.ctx.push(inTurn(result, unread && this.onInstrument(unread, READ_AFTER_S)), 3);
  }
}

/** Scenes due at the same moment, played one after the other: of two that are
 * pushed together only one is ever seen. */
function inTurn(first: DmdScene, ...rest: (DmdScene | undefined)[]): DmdScene;
function inTurn(...scenes: (DmdScene | undefined)[]): DmdScene | undefined;
function inTurn(...scenes: (DmdScene | undefined)[]): DmdScene | undefined {
  const due = scenes.filter((scene) => scene !== undefined);
  return due.length > 1 ? new SequenceScene(due) : due[0];
}
