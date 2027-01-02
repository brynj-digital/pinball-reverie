import type { MusicState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import type { Cut } from "../render/dmd/cuts";
import { fmtScore, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/smallhours/rules.json";

/** Entry→exit (either direction) within this window counts as a City Sweep. */
const SWEEP_PAIR_WINDOW = 3.5;
const LANE_IDS = ["1", "2", "3", "4"] as const;

/** REQUEST SHOW: seconds to the first needle drop, and between them. The first
 * leaves time to read the instructions. */
const REQUEST_FIRST_S = 2.2;
const REQUEST_EVERY_S = 1.6;
/** What each rung of the phone ladder looks like on the display. */
const PHONE_SCENES = ["request", "shoutout", "dedication", "bside"];
/** Seconds on the display for a scene that shares its moment with another: each
 * can still be read, and the pair runs little longer than one of them. */
const PAIRED_S = { hour: 1.2, caller: 0.95, played: 1.2, onAir: 1.75, showOver: 1.65, chorusReady: 1.6 };

/**
 * The scenes on the display now, and the ones waiting behind them. Awards come
 * in bursts here (a launch tunes the dial and then finishes the sweep, a ride
 * falls through the lanes), and a scene pushed over another is the only one of
 * the two that can be read.
 */
class Reel implements DmdScene {
  exit: Cut | undefined;
  private scenes: DmdScene[] = [];
  private seen: number;

  constructor(private clock: () => number) {
    this.seen = clock();
  }

  get enter(): Cut | undefined {
    return this.scenes[0]?.enter;
  }

  /** False once it is over, or something else has taken the panel from it. */
  get playing(): boolean {
    return this.scenes.length > 0 && this.clock() - this.seen < 0.25;
  }

  /** At most two wait, so a run of jackpots never falls far behind the ball. */
  add(scene: DmdScene): void {
    if (this.scenes.length > 2) this.scenes.splice(1, 1);
    this.scenes.push(scene);
  }

  invalidate(): void {
    this.scenes[0]?.invalidate?.();
  }

  update(...[dt, dmd]: Parameters<DmdScene["update"]>): boolean {
    this.seen = this.clock();
    while (this.scenes.length) {
      if (!this.scenes[0].update(dt, dmd)) return false;
      this.exit = this.scenes[0].exit;
      this.scenes.shift();
      if (this.scenes.length) dmd.cut(this.scenes[0].enter ?? "wipe");
    }
    return true;
  }
}

/** REQUEST SHOW as the display sees it, asked for every frame. */
export interface RequestState {
  /** Seconds into the mode. */
  t: number;
  /** When the first request is judged, and how far apart they are. */
  first: number;
  every: number;
  /** The side that is cued right now, and how long it has been. */
  lever: "left" | "right";
  flipped: number;
  required: readonly ("left" | "right")[];
  /** Per request: null until the needle drops on it. */
  results: readonly (boolean | null)[];
  /** What the right ones have paid so far. */
  points: number;
}

/**
 * The Small Hours ruleset (design truth in the table's BRIEF.md), values
 * from the table's rules JSON:
 *
 * - THE CLOCK: completing W-A-V-E advances one hour (1 AM → 5 AM); the
 *   bonus multiplier tracks the hour and each completion lights the
 *   GENERATOR kickback. Letters lane-change on the flippers and persist
 *   across balls (the proven pattern).
 * - CITY SWEEP: full orbits (entry/exit pair); consecutive sweeps inside
 *   sweepCombo.windowS escalate ×2 per step (capped).
 * - THE DIAL: spinner spins tune the transmitter; TUNED arms one Signal
 *   Boost on the Aerial Run and starts the record deck's slow drift.
 * - AERIAL RUN: a completed ride (boarded at the mouth, released at the
 *   mast) pays SIGNAL; a TUNED ride pays SIGNAL BOOST × the Sweep step,
 *   consumes the light, and spots a Phone rung.
 * - THE PHONE: each capture awards the next request (wrapping); the
 *   MYSTERY B-SIDE advances the Clock and lights REQUEST SHOW; every
 *   capture lights the SIDE DOOR (right-outlane subway to the left inlane).
 * - REQUEST SHOW (video mode): the scoop holds the ball (holdScoop) while
 *   the flippers cue SIDE A / SIDE B ahead of the needle on the DMD; all
 *   five right puts a caller on the line. Timer-driven — sim-safe.
 * - ON AIR: fader bank completion lights CALLER; a lit switchboard capture
 *   puts a caller ON HOLD (physical lock, persists across balls).
 *   callersRequired on the line = ON AIR: ×scoreFactor scoring with
 *   jackpots on the Aerial Run and the City Sweep — the OTHER shot within
 *   segueS of a jackpot pays the PERFECT SEGUE bonus; lit switchboard
 *   arrivals mid-mode pay CALLER JACKPOT.
 * - DEAD AIR: score nothing for warnS (armed by the first score of the
 *   ball) and the static rolls in; every drainS after, a slice of the
 *   listeners (bonus units) tunes out. Suspended while REQUEST SHOW
 *   legitimately holds the ball.
 * - THE DAWN CHORUS (wizard): 5 AM + one ON AIR + one boost light the
 *   Phone; shooting it runs durationS of ×scoreFactor with both jackpot
 *   shots live and the segue still paying.
 * - Combos and running modes die with the ball; hours, letters, callers
 *   and lit saves persist across balls, reset per game.
 */
export class SmallHoursLogic implements TableLogic {
  private now = 0;
  // sweep pair
  private entryAt = -Infinity;
  private exitAt = -Infinity;
  private sweepStep = 0;
  private lastSweepAt = -Infinity;
  // clock
  private litLanes = new Set<string>();
  private hour = 0;
  private dawn = false;
  // dial
  private spins = 0;
  private tuned = false;
  private boosts = 0;
  private skillUsed = false;
  // aerial run
  private boarded = false;
  // phone ladder
  private phoneIdx = 0;
  private requestShowLit = false;
  // callers / ON AIR
  private callerLit = false;
  private callers = 0;
  private onAirs = 0;
  private onAirUntil = -Infinity;
  private onAirWasActive = false;
  // perfect segue
  private lastJackpotShot: "aerial" | "sweep" | null = null;
  private lastJackpotAt = -Infinity;
  // wizard
  private chorusReady = false;
  private chorusUntil = -Infinity;
  private chorusWasActive = false;
  // outlanes
  private generatorLit = false;
  private sidedoorLit = false;
  private onAirStartTotal = 0;
  private chorusStartTotal = 0;
  // request show video mode
  private rsActive = false;
  private rsStart = 0;
  private rsLever: "left" | "right" = "left";
  private rsRequired: ("left" | "right")[] = [];
  private rsResults: (boolean | null)[] = [];
  private rsCleared = 0;
  private rsPoints = 0;
  private rsFlippedAt = 0;
  /** One object, handed to the display every frame while the mode runs. */
  private readonly request: RequestState = {
    t: 0, first: REQUEST_FIRST_S, every: REQUEST_EVERY_S, lever: "left", flipped: 0, required: [], results: [], points: 0,
  };
  // dead air
  private daArmed = false;
  private daLastScoreAt = 0;
  private daWarned = false;
  private daNextLossAt = 0;
  private reel: Reel | undefined;

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("sensor", ({ kind }) => {
      if (kind === "ramp-entry") this.sweepEnd("entry");
      else if (kind === "ramp-exit") this.sweepEnd("exit");
    });
    // the aerial run is a surface: award on leave-at-the-mast, guarded by
    // boarded-at-the-mouth (the M11 convention)
    ctx.bus.on("surface", ({ from, to, y }) => {
      if (to === "aerial" && y > 0.55) this.boarded = true;
      else if (from === "aerial") {
        if (this.boarded && y < 0.3) this.onAerial();
        this.boarded = false;
      }
    });
    ctx.bus.on("spinnerTick", () => {
      if (this.tuned || this.ctx.scoring.muted) return;
      this.spins++;
      if (this.spins >= rules.dial.spinsToTune) {
        this.tuned = true;
        this.ctx.sfx("lit");
        this.show(1, this.ctx.scene("tuned", { caption: "TUNED IN", sub: "RIDE THE AERIAL" }));
      }
    });
    ctx.bus.on("bankComplete", () => {
      if (this.ctx.scoring.muted) return;
      this.callerLit = true;
      this.show(1, this.ctx.scene("faders", { caption: "FADERS UP", sub: "CALLER IS LIT" }));
    });
    // dead air runs on the score clock: any points reset (and arm) it
    ctx.bus.on("score", () => {
      this.daArmed = true;
      this.daLastScoreAt = this.now;
      this.daWarned = false;
    });
  }

  get onAirActive(): boolean {
    return this.now < this.onAirUntil;
  }

  get chorusActive(): boolean {
    return this.now < this.chorusUntil;
  }

  /** What the music should be doing (polled by Game). */
  musicState(): MusicState {
    if (this.chorusActive) return "wizard";
    return this.onAirActive ? "multiball" : this.rsActive ? "mode" : "main";
  }

  /** How near the dawn is. */
  intensity(): number {
    return this.chorusReady ? 1 : (this.hour / rules.clock.hours.length) * 0.9;
  }

  modeRemaining(): number {
    return Math.max(0, Math.max(this.chorusUntil, this.onAirUntil) - this.now);
  }

  /** The record deck drives the music: in dead air it runs down, in cents. */
  musicBend(): number {
    return this.daWarned ? -90 : 0;
  }

  update(dt: number): void {
    this.now += dt;
    if (this.rsActive) this.updateRequestShow();
    this.updateDeadAir();
    if (this.onAirWasActive && !this.onAirActive) {
      this.onAirWasActive = false;
      if (!this.chorusActive) this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "onairEnd" });
      const ready = this.checkChorusReady();
      const over = this.ctx.scene("show-over", {
        caption: "THAT IS THE SHOW",
        sub: "ON AIR TOTAL",
        value: this.ctx.scoring.total - this.onAirStartTotal,
        loopS: ready && PAIRED_S.showOver,
      });
      this.show(2, over, ready);
    }
    if (this.chorusWasActive && !this.chorusActive) {
      this.chorusWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "chorusEnd" });
      this.show(
        2,
        this.ctx.scene("chorus-over", {
          caption: "THE CITY WOKE",
          sub: "DAWN CHORUS TOTAL",
          value: this.ctx.scoring.total - this.chorusStartTotal,
        }),
      );
    }
  }

  endBall(): void {
    this.reel = undefined;
    this.skillUsed = false;
    this.sweepStep = 0;
    this.lastSweepAt = -Infinity;
    this.entryAt = this.exitAt = -Infinity;
    this.boarded = false;
    this.daArmed = false;
    this.daWarned = false;
    // clock hours and letters PERSIST across balls (brief §3); modes die
    if (this.rsActive) this.endRequestShow(true);
    if (this.onAirActive) {
      this.onAirUntil = -Infinity;
      this.onAirWasActive = false;
      this.ctx.bus.emit("mode", { kind: "onairEnd" });
    }
    if (this.chorusActive) {
      this.chorusUntil = -Infinity;
      this.chorusWasActive = false;
      this.ctx.bus.emit("mode", { kind: "chorusEnd" });
    }
    this.ctx.scoring.eclipseFactor = 1;
  }

  resetGame(): void {
    this.endBall();
    this.litLanes.clear();
    this.hour = 0;
    this.dawn = false;
    this.spins = 0;
    this.tuned = false;
    this.boosts = 0;
    this.phoneIdx = 0;
    this.requestShowLit = false;
    this.callerLit = false;
    this.callers = 0;
    this.onAirs = 0;
    this.lastJackpotShot = null;
    this.lastJackpotAt = -Infinity;
    this.generatorLit = false;
    this.sidedoorLit = false;
    this.chorusReady = false;
  }

  /** W-A-V-E lanes: all four advance the clock + light the generator. */
  onRollover(id: string): void {
    this.litLanes.add(id);
    if (this.litLanes.size === 4) {
      this.litLanes.clear();
      const C = rules.clock;
      this.hour = Math.min(this.hour + 1, C.hours.length);
      if (this.hour === C.hours.length) this.dawn = true;
      this.ctx.scoring.multiplier = Math.min(this.hour + 1, C.maxMultiplier);
      this.generatorLit = true;
      this.ctx.sfx("multiplier");
      const ready = this.checkChorusReady();
      const hour = this.ctx.scene("hour", {
        caption: `${C.hours[this.hour - 1]} ×${this.ctx.scoring.multiplier}`,
        sub: this.dawn ? "DAWN IS NEAR" : "KICKBACK LIT",
        marks: C.hours.map((_, i) => i < this.hour),
        loopS: ready && PAIRED_S.hour,
      });
      this.show(2, hour, ready);
    }
  }

  /** Put scenes on the display in the order they came, behind any of this
   * table's that is still playing. Only a mode (priority 3) does not wait. */
  private show(priority: number, ...scenes: (DmdScene | undefined)[]): void {
    if (priority > 2 || !this.reel?.playing) this.reel = new Reel(() => this.now);
    for (const scene of scenes) if (scene) this.reel.add(scene);
    this.ctx.push(this.reel, priority);
  }

  /** Classic lane change: flippers rotate the collected letters. */
  onFlipper(side: "left" | "right"): void {
    if (this.rsActive) {
      if (this.rsLever !== side) this.rsFlippedAt = this.now;
      this.rsLever = side;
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
    if (id === "tuned") return this.tuned ? 1 : 0;
    if (id === "onair") return this.onAirActive || this.chorusActive ? 1 : 0;
    if (id === "caller") return this.callerLit ? 1 : 0;
    if (id === "hold1") return this.callers >= 1 ? 1 : 0;
    if (id === "hold2") return this.callers >= 2 ? 1 : 0;
    if (id === "generator") return this.generatorLit ? 1 : 0;
    if (id === "sidedoor") return this.sidedoorLit ? 1 : 0;
    const n = Number(id.replace(/\D/g, ""));
    return n > 0 && n <= this.hour ? 1 : 0;
  }

  kickerLit(id: string): boolean {
    if (id === "generator") return this.generatorLit;
    if (id === "sidedoor") return this.sidedoorLit;
    if (id === "switchboard") return this.callerLit || this.onAirActive;
    return true; // the phone is always live
  }

  /** M12 hook: the record deck reads its spin from here. */
  discSpin(): number {
    if (this.onAirActive || this.chorusActive) return 7;
    return this.tuned ? 2.5 : 0; // the record drifts while TUNED
  }

  onCapture(id: string): void {
    if (id === "phone") this.onPhone();
    else if (id === "switchboard") this.onSwitchboard();
    else if (id === "generator") {
      this.generatorLit = false;
      this.show(2, this.ctx.scene("generator", { caption: "GENERATOR", sub: "KICKS IN" }));
    } else if (id === "sidedoor") {
      this.sidedoorLit = false;
      this.show(2, this.ctx.scene("side-door", { caption: "THE SIDE DOOR", sub: "OUT ON THE LEFT" }));
    }
  }

  /** While TUNED the studio monitors are up: sling kicks run hotter. */
  slingBoost(): number {
    return this.tuned ? rules.dial.slingBoost : 1;
  }

  /** NIGHT OWLS: soft plunge peaking in the lane band. Once per ball. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "nightowls" || this.skillUsed) return;
    if (speed > rules.skill.maxSpeed) return;
    if (this.ctx.scoring.muted) return; // tilted
    this.skillUsed = true;
    const points = this.ctx.scoring.award(rules.skill.points, "NIGHT OWLS");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    this.show(2, this.ctx.scene("night-owls", { caption: "NIGHT OWLS", value: points }));
  }

  /** A completed Aerial Run ride: SIGNAL, or the tuned SIGNAL BOOST. */
  private onAerial(): void {
    if (this.ctx.scoring.muted) return;
    if (this.onAirActive || this.chorusActive) {
      this.jackpot("AERIAL JACKPOT", "aerial");
      return;
    }
    if (this.tuned) {
      this.tuned = false;
      this.spins = 0;
      this.boosts++;
      const step = Math.max(1, this.sweepStep);
      const points = rules.dial.boostPoints * step;
      this.ctx.sfx("awardBig");
      const paid = this.ctx.scoring.award(points, step > 1 ? `BOOST X${step}` : "SIGNAL BOOST");
      this.ctx.scoring.bonusUnits += rules.dial.bonusUnit;
      this.phoneIdx = (this.phoneIdx + 1) % rules.phone.items.length; // spots a rung
      const boost = this.ctx.scene("signal-boost", { caption: step > 1 ? `BOOST ×${step}` : "SIGNAL BOOST", value: paid });
      this.show(2, boost, this.checkChorusReady());
      return;
    }
    this.ctx.sfx("rampComplete");
    const points = this.ctx.scoring.award(rules.aerial.points, "AERIAL RUN");
    this.ctx.scoring.bonusUnits += rules.aerial.bonusUnit;
    this.show(1, this.ctx.scene("aerial", { caption: "AERIAL RUN", value: points }));
  }

  /** Phone capture: wizard start > video mode > the request ladder. */
  private onPhone(): void {
    this.sidedoorLit = true;
    if (this.ctx.scoring.muted) return;
    if (this.chorusReady && !this.chorusActive) {
      this.startChorus();
      return;
    }
    if (this.requestShowLit && !this.rsActive) {
      this.startRequestShow();
      return;
    }
    const P = rules.phone;
    const item = P.items[this.phoneIdx];
    const picture = PHONE_SCENES[this.phoneIdx] ?? "request";
    const bside = this.phoneIdx === P.items.length - 1;
    this.phoneIdx = (this.phoneIdx + 1) % P.items.length;
    this.ctx.sfx("award");
    const points = this.ctx.scoring.award(item.points, item.name);
    this.ctx.scoring.bonusUnits += P.bonusUnit;
    let next: DmdScene | undefined;
    if (bside) {
      const C = rules.clock;
      this.hour = Math.min(this.hour + 1, C.hours.length);
      if (this.hour === C.hours.length) this.dawn = true;
      this.ctx.scoring.multiplier = Math.min(this.hour + 1, C.maxMultiplier);
      this.requestShowLit = true;
      // the chorus comes first at the phone, so it is the one to announce
      next = this.checkChorusReady() ?? this.ctx.scene("request-lit", { caption: "REQUEST SHOW", sub: "PHONE IS LIT" });
    }
    this.show(2, this.ctx.scene(picture, { caption: item.name, value: points }), next);
  }

  /** A lit switchboard arrival: a caller on hold (or CALLER JACKPOT).
   * With the engine's physical locks (Game) the caller PARKS visibly on
   * the hold line and a fresh ball is served; the headless sims have no
   * lockBall and keep the virtual clunk-and-release. */
  private onSwitchboard(): void {
    if (this.ctx.scoring.muted) return;
    if (this.onAirActive) {
      this.jackpot("CALLER JACKPOT", null);
      return;
    }
    this.callerLit = false;
    this.callers++;
    if (this.callers < rules.onAir.callersRequired) {
      // the hold line: berths stacked up-table beside the switchboard
      const berth = { x: 0.132, y: 0.335 - 0.03 * (this.callers - 1) };
      this.ctx.lockBall?.("switchboard", berth);
    }
    const full = this.callers >= rules.onAir.callersRequired;
    const caller = this.ctx.scene("caller", {
      caption: `CALLER ${this.callers}`,
      sub: "ON HOLD",
      marks: Array.from({ length: rules.onAir.callersRequired }, (_, i) => i < this.callers),
      loopS: full ? PAIRED_S.caller : undefined,
    });
    this.ctx.shake(0.003);
    if (full) this.startOnAir(caller);
    else this.show(2, caller);
  }

  private sweepEnd(end: "entry" | "exit"): void {
    const otherAt = end === "entry" ? this.exitAt : this.entryAt;
    if (this.now - otherAt < SWEEP_PAIR_WINDOW) {
      this.entryAt = this.exitAt = -Infinity; // consume the pair
      this.onSweep();
    } else if (end === "entry") {
      this.entryAt = this.now;
    } else {
      this.exitAt = this.now;
    }
  }

  private onSweep(): void {
    if (this.onAirActive || this.chorusActive) {
      this.jackpot("SWEEP JACKPOT", "sweep");
      return;
    }
    const combo = rules.sweepCombo;
    this.sweepStep =
      this.now - this.lastSweepAt < combo.windowS ? Math.min(combo.maxStep, this.sweepStep + 1) : 1;
    this.lastSweepAt = this.now;
    const factor = 2 ** (this.sweepStep - 1);
    const points = rules.points.orbit * factor;
    const label = factor > 1 ? `SWEEP X${factor}` : "CITY SWEEP";
    const paid = this.ctx.scoring.award(points, label);
    if (paid > 0) {
      this.ctx.sfx("combo");
      this.show(1, this.ctx.scene("sweep", { caption: factor > 1 ? `SWEEP ×${factor}` : "CITY SWEEP", value: paid }));
    }
  }

  /** Mode jackpot; the OTHER shot inside the segue window doubles up —
   * a clean segue is the whole craft of the small hours. */
  private jackpot(label: string, shot: "aerial" | "sweep" | null): void {
    const value = this.chorusActive ? rules.dawnChorus.jackpot : rules.onAir.jackpot;
    const paid = this.ctx.scoring.award(value, label);
    this.ctx.sfx("jackpot");
    let segue = false;
    let bonus = 0;
    if (shot) {
      segue =
        this.lastJackpotShot !== null &&
        this.lastJackpotShot !== shot &&
        this.now - this.lastJackpotAt < rules.onAir.segueS;
      this.lastJackpotShot = shot;
      this.lastJackpotAt = this.now;
      if (segue) {
        bonus = this.ctx.scoring.award(rules.onAir.segueBonus, "PERFECT SEGUE");
        this.ctx.sfx("superJackpot");
      }
    }
    // one scene for the shot, so a segue shows both of its awards together
    if (segue) this.show(2, this.ctx.scene("segue", { caption: "PERFECT SEGUE", value: paid + bonus }));
    else if (shot === "aerial") this.show(2, this.ctx.scene("aerial-jackpot", { caption: label, value: paid }));
    else if (shot === "sweep") this.show(2, this.ctx.scene("sweep-jackpot", { caption: label, value: paid }));
    else this.show(2, this.ctx.scene("caller-jackpot", { caption: label, value: paid }));
  }

  /** `cause` is the scene for whatever filled the last line: it plays first. */
  private startOnAir(cause: DmdScene): void {
    this.callers = 0;
    this.onAirs++;
    this.onAirStartTotal = this.ctx.scoring.total;
    this.onAirUntil = this.now + rules.onAir.durationS;
    this.onAirWasActive = true;
    this.lastJackpotShot = null;
    // the callers rejoin the show (M12 3-ball multiball): physically parked
    // holds release; any shortfall (virtual callers from the REQUEST SHOW)
    // tops up with served extras. The headless sims have neither seam and
    // stay single-ball.
    const released = this.ctx.releaseLocks?.() ?? 0;
    if (released < 2) this.ctx.addBalls?.(2 - released, { x: 0.132, y: 0.4 }, { x: 0.5, y: 1.2 });
    this.ctx.scoring.eclipseFactor = rules.onAir.scoreFactor;
    this.ctx.bus.emit("mode", { kind: "onairStart" });
    this.ctx.sfx("multiballStart");
    this.ctx.shake(0.006);
    const sign = this.ctx.scene("on-air", {
      caption: "ON AIR",
      sub: `ALL SCORES ×${rules.onAir.scoreFactor}`,
      loopS: PAIRED_S.onAir,
    });
    this.show(3, cause, sign);
  }

  /** Lights THE DAWN CHORUS when all three parts are in. Returns its scene, to
   * be shown after whatever brought the last one. */
  private checkChorusReady(): DmdScene | undefined {
    if (
      !this.chorusReady &&
      !this.chorusActive &&
      this.dawn &&
      this.onAirs >= 1 &&
      this.boosts >= 1
    ) {
      this.chorusReady = true;
      this.ctx.bus.emit("mode", { kind: "chorusReady" });
      this.ctx.sfx("lit");
      return this.ctx.scene("chorus-ready", { caption: "DAWN BREAKS", sub: "ANSWER THE PHONE", loopS: PAIRED_S.chorusReady });
    }
    return undefined;
  }

  private startChorus(): void {
    this.chorusReady = false;
    this.dawn = false;
    this.onAirs = 0;
    this.boosts = 0;
    this.chorusStartTotal = this.ctx.scoring.total;
    this.chorusUntil = this.now + rules.dawnChorus.durationS;
    this.chorusWasActive = true;
    this.lastJackpotShot = null;
    this.ctx.scoring.eclipseFactor = rules.dawnChorus.scoreFactor;
    this.ctx.bus.emit("mode", { kind: "chorusStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    this.show(3, this.ctx.scene("chorus", { caption: "DAWN CHORUS", sub: `ALL SCORES ×${rules.dawnChorus.scoreFactor}` }));
  }

  // ─────────────────── DEAD AIR ───────────────────
  // Runs on the score clock: armed by the first score of the ball, reset by
  // every score event, suspended while the REQUEST SHOW legitimately holds
  // the ball. Warn at warnS; every drainS after, listeners tune out.

  private updateDeadAir(): void {
    if (!this.daArmed || this.rsActive) return;
    const idle = this.now - this.daLastScoreAt;
    const DA = rules.deadAir;
    if (!this.daWarned && idle >= DA.warnS) {
      this.daWarned = true;
      this.daNextLossAt = this.daLastScoreAt + DA.warnS + DA.drainS;
      this.ctx.sfx("warning");
      this.show(2, this.ctx.scene("dead-air", { caption: "DEAD AIR", sub: "SAY SOMETHING" }));
    }
    if (this.daWarned && this.now >= this.daNextLossAt) {
      this.daNextLossAt += DA.drainS;
      const loss = Math.floor(this.ctx.scoring.bonusUnits * DA.lossFraction);
      if (loss > 0) {
        this.ctx.scoring.bonusUnits -= loss;
        this.ctx.sfx("miss");
        this.show(1, this.ctx.scene("tuned-out", { caption: `${fmtScore(loss)} LISTENERS`, sub: "TUNED OUT" }));
      }
    }
  }

  // ─────────────────── REQUEST SHOW (video mode) ───────────────────
  // Timer-driven: request i resolves at rsStart + REQUEST_FIRST_S +
  // i×REQUEST_EVERY_S, on whichever side is cued at that moment (the picture
  // lands the needle then); the whole mode ends at rules.requestShow.durationS
  // regardless of the DMD, so the headless sims (no DotMatrix) release
  // the held ball on schedule.

  private startRequestShow(): void {
    this.requestShowLit = false;
    this.rsActive = true;
    this.rsStart = this.now;
    this.rsLever = "left";
    this.rsCleared = 0;
    const n = rules.requestShow.requests;
    this.rsRequired = Array.from({ length: n }, () => (Math.random() < 0.5 ? "left" : "right"));
    this.rsResults = Array.from({ length: n }, () => null);
    this.ctx.holdScoop?.("phone", true);
    this.ctx.sfx("modeStart");
    this.rsPoints = 0;
    this.rsFlippedAt = this.now - 1;
    this.show(
      3,
      // pure display: the timers and outcomes are all below
      this.ctx.scene("request-game", {
        caption: "REQUEST SHOW",
        sub: "FLIPPERS CUE A AND B",
        live: () => (this.rsActive ? this.requestState() : undefined),
      }),
    );
  }

  private requestState(): RequestState {
    const { request } = this;
    request.t = this.now - this.rsStart;
    request.lever = this.rsLever;
    request.flipped = this.now - this.rsFlippedAt;
    request.required = this.rsRequired;
    request.results = this.rsResults;
    request.points = this.rsPoints;
    return request;
  }

  private updateRequestShow(): void {
    const t = this.now - this.rsStart;
    for (let i = 0; i < this.rsRequired.length; i++) {
      if (this.rsResults[i] === null && t >= REQUEST_FIRST_S + i * REQUEST_EVERY_S) {
        const ok = this.rsLever === this.rsRequired[i];
        this.rsResults[i] = ok;
        if (ok) {
          this.rsCleared++;
          this.rsPoints += this.ctx.scoring.award(rules.requestShow.requestValue, "RIGHT SIDE");
          this.ctx.sfx("hit");
        } else {
          this.ctx.sfx("miss");
        }
      }
    }
    if (t >= rules.requestShow.durationS) this.endRequestShow(false);
  }

  private endRequestShow(abandoned: boolean): void {
    this.rsActive = false;
    this.ctx.holdScoop?.("phone", false);
    if (abandoned) return;
    const all = this.rsCleared === this.rsRequired.length;
    const joins = all && rules.requestShow.clearAllCaller;
    const full = joins && this.callers + 1 >= rules.onAir.callersRequired;
    const played = this.ctx.scene("played", {
      caption: all ? "EVERY CUE CLEAN" : this.rsCleared ? `${this.rsCleared} PLAYED RIGHT` : "NONE RIGHT",
      sub: joins && !full ? "CALLER ON HOLD" : "",
      value: this.rsPoints || undefined,
      marks: this.rsResults,
      loopS: full ? PAIRED_S.played : undefined,
    });
    if (joins) {
      this.callerLit = false;
      this.callers++;
    }
    if (full) this.startOnAir(played);
    else this.show(3, played);
  }

  /** Live ticker for the score readout (DMD pass). */
  dmdStatus(): string | undefined {
    if (this.chorusActive) return `DAWN CHORUS ${Math.ceil(this.chorusUntil - this.now)}`;
    if (this.chorusReady) return "START AT THE PHONE";
    if (this.onAirActive) return `ON AIR ${Math.ceil(this.onAirUntil - this.now)}`;
    const letters = ["W", "A", "V", "E"].map((c, i) => (this.litLanes.has(String(i + 1)) ? c : c.toLowerCase())).join("");
    return `${letters}  CALLERS ${this.callers}/${rules.onAir.callersRequired}`;
  }

  /** While a segue is on, the shot that completes it. */
  private segueShot(): string | undefined {
    if (!this.lastJackpotShot || this.now - this.lastJackpotAt >= rules.onAir.segueS) return undefined;
    return this.lastJackpotShot === "aerial" ? "SWEEP" : "AERIAL";
  }

  /** The running mode's countdown, for the display (same order as dmdStatus).
   * For as long as a segue is on it names that shot and both its awards. */
  dmdMode(): DmdMode | undefined {
    const segue = this.segueShot();
    const bonus = segue ? this.ctx.scoring.payout(rules.onAir.segueBonus) : 0;
    if (this.chorusActive) {
      return {
        title: "DAWN CHORUS",
        left: this.chorusUntil - this.now,
        total: rules.dawnChorus.durationS,
        value: this.ctx.scoring.payout(rules.dawnChorus.jackpot) + bonus,
        label: segue ?? "JACKPOT",
      };
    }
    if (this.chorusReady) return undefined; // the ticker says where to shoot
    if (this.onAirActive) {
      return {
        title: "ON AIR",
        left: this.onAirUntil - this.now,
        total: rules.onAir.durationS,
        value: this.ctx.scoring.payout(rules.onAir.jackpot) + bonus,
        label: segue ?? "JACKPOT",
      };
    }
    return undefined;
  }

  /** Both-flipper progress readout (DMD pass). */
  statusReport(): string[][] {
    const missing =
      `${this.dawn ? "" : "5 AM "}${this.onAirs >= 1 ? "" : "ON AIR "}${this.boosts >= 1 ? "" : "BOOST"}`.trim();
    return [
      [
        `THE CLOCK  ${this.hour === 0 ? "MIDNIGHT" : rules.clock.hours[this.hour - 1]}`,
        `MULTIPLIER X${this.ctx.scoring.multiplier}`,
      ],
      [
        `CALLERS ${this.callers} OF ${rules.onAir.callersRequired}`,
        this.callerLit ? "CALLER IS LIT" : "DROP THE FADERS",
      ],
      this.chorusReady
        ? ["THE SKY IS PALING", "START AT THE PHONE"]
        : ["FOR THE DAWN CHORUS", missing || "READY SOON"],
    ];
  }
}
