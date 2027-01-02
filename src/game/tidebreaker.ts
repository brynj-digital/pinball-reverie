import type { MusicState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/tidebreaker/rules.json";

/** SONAR SWEEP: seconds before the sweep sets off, and seconds it takes. */
const SONAR_LEAD_S = 1.6;
const SONAR_SWEEP_S = rules.sonar.durationS - 3;

/** SONAR SWEEP as the display sees it, asked for every frame. */
export interface SonarState {
  /** Seconds since the sweep set off (below 0 before that). */
  at: number;
  /** Seconds it takes to cross. */
  sweepS: number;
  /** Where the contacts lie, 0 to 1 along the sweep, in order. */
  contacts: readonly number[];
  results: readonly (boolean | null)[];
  /** How many seconds before the sweep reaches a contact a flip counts. */
  window: number;
  /** A flip made now is certain to catch the next contact. */
  open: boolean;
  /** The next contact has already been flipped for, in time. */
  caught: boolean;
  /** Seconds since the last flip. */
  pressed: number;
  /** Points won so far. */
  points: number;
}

/** The display scene for each entry of rules.diveBell.hauls, in order. */
const HAUL_SCENES = ["compass", "crate", "safe", "motherlode"];

/** Entry→exit (either direction) within this window counts as a Current loop. */
const CURRENT_PAIR_WINDOW = 3.5;

/**
 * The Tidebreaker ruleset (M10; design truth in the table's BRIEF.md),
 * values from the table's rules JSON:
 *
 * - THE CURRENT: full orbit loops; consecutive loops inside
 *   currentCombo.windowS escalate ×2 per step (capped at maxStep).
 * - DEPTH GAUGE: completing the D-I-V-E lanes advances one stage
 *   (100M → TRENCH FLOOR); the bonus multiplier tracks the stage and each
 *   completion lights the ESCAPE HATCH kickback (left outlane, one save).
 * - WINCH: a full ramp + habitrail trip (rail-out) pays winch points.
 * - DIVE BELL: each scoop capture awards the next salvage haul (wrapping);
 *   every capture lights the TRENCH GUTTER (right-outlane subway back to
 *   the hatch); the last haul feeds LEVIATHAN.
 * - TRENCH: the under-field subway from the trench mouth to the bell.
 * - LEVIATHAN: reach TRENCH FLOOR + cycle the airlock banksRequired times
 *   to light it; the next Current starts durationS seconds of ×scoreFactor
 *   scoring with currentValue Current jackpots.
 * - Combos and a running Leviathan die with the ball; depth, hauls and lit
 *   hatch/gutter persist across balls, reset per game.
 */
export class TidebreakerLogic implements TableLogic {
  private now = 0;
  private entryAt = -Infinity;
  private exitAt = -Infinity;
  private currentStep = 0;
  private lastCurrentAt = -Infinity;
  private litLanes = new Set<string>();
  private stage = 0; // depth gauge, 0..stages.length
  private trenchFloor = false;
  private banks = 0;
  private haulIdx = 0;
  private hatchLit = false;
  private gutterLit = false;
  leviathanReady = false;
  private leviathanUntil = -Infinity;
  private leviathanWasActive = false;
  private skillUsed = false;
  private sonarLit = false;
  private snActive = false;
  private snStart = 0;
  private snContacts: number[] = [];
  private snResults: (boolean | null)[] = [];
  private snLastPress = -Infinity;
  private snPoints = 0;
  /** Length of the latest frame: a contact is judged up to one frame late. */
  private snFrame = 0;
  /** When the sweep last ended, so that its result cannot hide a new haul. */
  private snEnd = -Infinity;
  private sonar = {
    at: 0, sweepS: SONAR_SWEEP_S, contacts: this.snContacts, results: this.snResults,
    window: rules.sonar.windowS, open: false, caught: false, pressed: Infinity, points: 0,
  };
  private leviathanStartTotal = 0;

  /** A haul only counts when the ramp was boarded at the mouth (both ends
   * of the winch circuit sit at ground height). */
  private winchFromMouth = false;

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("sensor", ({ kind }) => {
      if (kind === "ramp-entry") this.currentEnd("entry");
      else if (kind === "ramp-exit") this.currentEnd("exit");
    });
    // M11: the ramp ride is a surface event — boarded at the mouth (right,
    // x ≈ 0.349), paid when the habitrail drops it off at the left wall
    ctx.bus.on("surface", ({ from, to, x }) => {
      if (to === "winch") this.winchFromMouth = x > 0.25;
      else if (from === "winch") {
        if (x < 0.15 && this.winchFromMouth) this.onWinch();
        this.winchFromMouth = false;
      }
    });
    ctx.bus.on("bankComplete", () => {
      if (this.ctx.scoring.muted) return;
      this.banks++;
      const points = this.ctx.scoring.payout(rules.points.bankComplete);
      const cycled = this.ctx.scene("airlock", { caption: "AIRLOCK CYCLED", value: points });
      const ready = this.checkReady();
      if (ready) this.ctx.push(new SequenceScene([cycled, ready]), 2);
      else this.ctx.push(cycled);
    });
  }

  get leviathanActive(): boolean {
    return this.now < this.leviathanUntil;
  }

  /** What the music should be doing (polled by Game). */
  musicState(): MusicState {
    return this.leviathanActive ? "wizard" : this.snActive ? "mode" : "main";
  }

  /** How deep the dive is. */
  intensity(): number {
    return this.leviathanReady ? 1 : (this.stage / rules.depthGauge.stages.length) * 0.9;
  }

  modeRemaining(): number {
    return Math.max(0, this.leviathanUntil - this.now);
  }

  update(dt: number): void {
    this.now += dt;
    if (this.snActive) this.updateSonar(dt);
    if (this.leviathanWasActive && !this.leviathanActive) {
      this.leviathanWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "leviathanEnd" });
      this.ctx.push(
        this.ctx.scene("leviathan-over", {
          caption: "BACK TO THE DEEP",
          sub: "LEVIATHAN TOTAL",
          value: this.ctx.scoring.total - this.leviathanStartTotal,
        }),
        2,
      );
    }
  }

  endBall(): void {
    if (this.snActive) this.endSonar(true);
    this.skillUsed = false;
    this.currentStep = 0;
    this.lastCurrentAt = -Infinity;
    this.entryAt = this.exitAt = -Infinity;
    this.litLanes.clear();
    if (this.leviathanActive) {
      this.leviathanUntil = -Infinity;
      this.leviathanWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "leviathanEnd" });
    }
  }

  resetGame(): void {
    this.endBall();
    this.stage = 0;
    this.trenchFloor = false;
    this.banks = 0;
    this.haulIdx = 0;
    this.sonarLit = false;
    this.hatchLit = false;
    this.gutterLit = false;
    this.leviathanReady = false;
  }

  /** D-I-V-E lanes: all four advance the depth gauge + light the hatch. */
  onRollover(id: string): void {
    this.spotLane(id);
  }

  /** `first` is a scene this lane came with: pushed on its own, it would be
   * cut off by the gauge's. */
  private spotLane(id: string, first?: DmdScene): void {
    this.litLanes.add(id);
    if (this.litLanes.size === 4) {
      this.litLanes.clear();
      const G = rules.depthGauge;
      this.stage = Math.min(this.stage + 1, G.stages.length);
      if (this.stage === G.stages.length) this.trenchFloor = true;
      this.ctx.scoring.multiplier = Math.min(this.stage + 1, G.maxMultiplier);
      this.hatchLit = true;
      this.ctx.sfx("multiplier");
      const depth = this.ctx.scene("depth", {
        caption: G.stages[this.stage - 1],
        sub: `BONUS ×${this.ctx.scoring.multiplier}`,
        marks: G.stages.map((_, i) => i < this.stage),
      });
      const show = first ? [first, depth] : [depth];
      const ready = this.checkReady();
      if (ready) show.push(ready);
      this.ctx.push(new SequenceScene(show), 2);
    }
  }

  laneLit(id: string): number {
    return this.litLanes.has(id) ? 0.55 : 0;
  }

  /** SOUNDING: soft plunge peaking in the lane band. Once per ball. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "sounding" || this.skillUsed) return;
    if (speed > rules.skill.maxSpeed) return;
    if (this.ctx.scoring.muted) return; // tilted
    this.skillUsed = true;
    const points = this.ctx.scoring.award(rules.skill.points, "SOUNDING");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    const sounding = this.ctx.scene("sounding", { caption: "SOUNDING", value: points });
    this.ctx.push(sounding, 2);
    // spot one unlit D-I-V-E lane (completion logic shared with onRollover)
    const unlit = ["1", "2", "3", "4"].find((m) => !this.litLanes.has(m));
    if (unlit) this.spotLane(unlit, sounding);
  }

  /** Depth-gauge inserts g1..g5 lit up to the reached stage; the outlane
   * save inserts mirror their kickback/subway lit state. */
  lamp(id: string): number {
    if (id === "hatch") return this.hatchLit ? 1 : 0;
    if (id === "gutter") return this.gutterLit ? 1 : 0;
    const n = Number(id.replace(/\D/g, ""));
    return n > 0 && n <= this.stage ? 1 : 0;
  }

  kickerLit(id: string): boolean {
    if (id === "hatch") return this.hatchLit;
    if (id === "gutter") return this.gutterLit;
    return true; // dive bell + trench mouth are always live
  }

  /** Game confirmed a kicker/subway capture (awards live here, not on the
   * raw sensor, so a cooldown re-trigger can't double-award). */
  onCapture(id: string): void {
    if (id === "divebell" && this.sonarLit && !this.snActive && !this.ctx.scoring.muted) {
      this.startSonar();
      return;
    }
    if (id === "divebell") {
      if (this.snActive) return; // captures during the hold don't re-award
      this.onHaul();
      return;
    }
    if (id === "divebell") this.onHaul();
    else if (id === "trench") {
      if (this.ctx.scoring.muted) return;
      this.ctx.sfx("award");
      const points = this.ctx.scoring.award(rules.trench.points, "TRENCH RUN");
      this.ctx.scoring.bonusUnits += rules.trench.bonusUnit;
      this.ctx.push(this.ctx.scene("trench", { caption: "TRENCH RUN", value: points }));
    } else if (id === "hatch") {
      this.hatchLit = false;
      this.ctx.push(this.ctx.scene("hatch", { caption: "BALLAST", sub: "BLOWN" }), 2);
    } else if (id === "gutter") {
      this.gutterLit = false;
      this.ctx.push(this.ctx.scene("gutter", { caption: "TRENCH GUTTER", sub: "RIDING THE FLOW" }), 2);
    }
  }

  /** Dive bell capture: award the next salvage haul in the manifest. */
  private onHaul(): void {
    if (this.ctx.scoring.muted) return; // tilted: no haul, no progression
    const B = rules.diveBell;
    const haul = B.hauls[this.haulIdx];
    const picture = HAUL_SCENES[this.haulIdx] ?? "award";
    const last = B.lastSpotsLeviathan && this.haulIdx === B.hauls.length - 1;
    this.haulIdx = (this.haulIdx + 1) % B.hauls.length;
    if (this.haulIdx === 0) this.sonarLit = true; // the manifest is full: sweep
    this.ctx.sfx("award");
    const points = this.ctx.scoring.award(haul.points, haul.name);
    this.ctx.scoring.bonusUnits += B.bonusUnit;
    this.gutterLit = true;
    let ready: DmdScene | undefined;
    if (last && !this.leviathanReady && !this.leviathanActive) {
      this.banks++; // the motherlode counts as an airlock cycle
      ready = this.checkReady();
    }
    this.ctx.bus.emit("telescope", { name: haul.name, points, spotted: last });
    // the ball sits captive in the bell while this plays
    const reveal = this.ctx.scene(picture, { caption: haul.name, value: points });
    const then = ready ?? (last ? this.ctx.scene("stirs", { caption: "SOMETHING STIRS" }) : undefined);
    // the ball can drop straight back in while the sweep's result (3) is up
    const over = this.now - this.snEnd < 2 ? 3 : 2;
    this.ctx.push(then ? new SequenceScene([reveal, then]) : reveal, over);
  }

  /** Full winch ramp + habitrail trip completed (rail-out sensor). */
  private onWinch(): void {
    if (this.ctx.scoring.muted) return;
    this.ctx.sfx("rampComplete");
    const points = this.ctx.scoring.award(rules.winch.points, "WINCH HAUL");
    this.ctx.scoring.bonusUnits += rules.winch.bonusUnit;
    this.ctx.push(this.ctx.scene("winch", { caption: "WINCH HAUL", value: points }));
  }

  private currentEnd(end: "entry" | "exit"): void {
    const otherAt = end === "entry" ? this.exitAt : this.entryAt;
    if (this.now - otherAt < CURRENT_PAIR_WINDOW) {
      this.entryAt = this.exitAt = -Infinity; // consume the pair
      this.onCurrent();
    } else if (end === "entry") {
      this.entryAt = this.now;
    } else {
      this.exitAt = this.now;
    }
  }

  private onCurrent(): void {
    if (this.leviathanActive) {
      this.ctx.sfx("jackpot");
      const jackpot = this.ctx.scoring.award(rules.leviathan.currentValue, "LEVIATHAN CURRENT");
      this.ctx.push(this.ctx.scene("bite", { caption: "JACKPOT", value: jackpot }), 2);
      return;
    }
    const combo = rules.currentCombo;
    this.currentStep =
      this.now - this.lastCurrentAt < combo.windowS
        ? Math.min(combo.maxStep, this.currentStep + 1)
        : 1;
    this.lastCurrentAt = this.now;
    const factor = 2 ** (this.currentStep - 1);
    const points = rules.points.orbit * factor;
    const label = factor > 1 ? `CURRENT X${factor}` : "CURRENT";
    const paid = this.ctx.scoring.award(points, label);
    const wakes = this.leviathanReady;
    let ridden: DmdScene | undefined;
    if (paid > 0) {
      this.ctx.sfx("combo");
      const caption = factor > 1 ? `CURRENT ×${factor}` : "THE CURRENT";
      ridden = this.ctx.scene("current", { caption, value: paid, loopS: wakes ? 1.05 : undefined });
      if (!wakes) this.ctx.push(ridden, 1);
    }
    if (wakes) this.startLeviathan(ridden);
  }

  /** Light Leviathan if all is ready, and return the scene that says so: a
   * scene pushed beside a more important one would never be seen. */
  private checkReady(): DmdScene | undefined {
    if (
      !this.leviathanReady &&
      !this.leviathanActive &&
      this.trenchFloor &&
      this.banks >= rules.leviathan.banksRequired
    ) {
      this.leviathanReady = true;
      this.ctx.bus.emit("mode", { kind: "leviathanReady" });
      this.ctx.sfx("lit");
      return this.ctx.scene("lurks", { caption: "LEVIATHAN LURKS", sub: "SHOOT THE CURRENT" });
    }
    return undefined;
  }

  /** `first` is the Current that woke it: pushed on its own, its points would
   * never be seen. */
  private startLeviathan(first?: DmdScene): void {
    this.leviathanReady = false;
    this.banks = 0;
    this.trenchFloor = false;
    this.leviathanStartTotal = this.ctx.scoring.total;
    this.leviathanUntil = this.now + rules.leviathan.durationS;
    this.leviathanWasActive = true;
    this.ctx.scoring.eclipseFactor = rules.leviathan.scoreFactor;
    this.ctx.bus.emit("mode", { kind: "leviathanStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    const rises = this.ctx.scene("leviathan", {
      caption: "LEVIATHAN",
      sub: `ALL SCORES ×${rules.leviathan.scoreFactor}`,
      loopS: first ? 2.2 : undefined,
    });
    this.ctx.push(first ? new SequenceScene([first, rises]) : rises, 3);
  }

  /** Live ticker for the score readout (DMD pass). */
  dmdStatus(): string | undefined {
    if (this.leviathanActive) return `LEVIATHAN ${Math.ceil(this.leviathanUntil - this.now)}`;
    if (this.leviathanReady) return "SHOOT THE CURRENT";
    const letters = ["D", "I", "V", "E"].map((c, i) => (this.litLanes.has(String(i + 1)) ? c : c.toLowerCase())).join("");
    return `${this.litLanes.size ? letters : "SPELL DIVE"}  DEPTH ${this.stage}/5`;
  }

  /** The running mode's countdown, for the display (same order as dmdStatus). */
  dmdMode(): DmdMode | undefined {
    if (this.leviathanActive) {
      return {
        title: "LEVIATHAN",
        left: this.leviathanUntil - this.now,
        total: rules.leviathan.durationS,
        value: this.ctx.scoring.payout(rules.leviathan.currentValue),
        label: "CURRENT",
      };
    }
    return undefined;
  }

  /** Both-flipper progress readout (DMD pass). */
  statusReport(): string[][] {
    const B = rules.diveBell;
    return [
      [`DEPTH ${this.stage} OF 5`, `MULTIPLIER X${this.ctx.scoring.multiplier}`],
      [`AIRLOCKS ${this.banks}`, this.leviathanReady ? "LEVIATHAN IS LIT" : "WAKE LEVIATHAN"],
      ["NEXT HAUL", B.hauls[this.haulIdx].name],
    ];
  }

  // ─────────────── SONAR SWEEP (DMD video mode) ───────────────
  // The sweep crosses the scope in sweepS; contact i is "hit" when a
  // flipper press lands within windowS of the sweep passing it. Ends at
  // sonar.durationS regardless of the DMD (sim-safe).

  onFlipper(): void {
    if (this.snActive) this.snLastPress = this.now;
  }

  private startSonar(): void {
    this.sonarLit = false;
    this.snActive = true;
    this.snStart = this.now;
    this.snContacts = Array.from(
      { length: rules.sonar.pings },
      (_, i) => 0.18 + (i / rules.sonar.pings) * 0.62 + Math.random() * 0.12,
    );
    this.snResults = this.snContacts.map(() => null);
    this.snLastPress = -Infinity;
    this.snPoints = 0;
    this.ctx.holdScoop?.("divebell", true);
    this.ctx.sfx("modeStart");
    this.ctx.push(
      // pure display: the timers and outcomes are all below
      this.ctx.scene("sonar-game", {
        caption: "SONAR SWEEP",
        sub: "FLIP ON EACH CONTACT",
        live: () => (this.snActive ? this.sonarState() : undefined),
      }),
      3,
    );
  }

  private sonarState(): SonarState {
    const { sonar } = this;
    sonar.at = this.now - this.snStart - SONAR_LEAD_S;
    sonar.contacts = this.snContacts;
    sonar.results = this.snResults;
    sonar.pressed = this.now - this.snLastPress;
    sonar.points = this.snPoints;
    // how long until the next contact is judged, at the latest
    const next = this.snResults.indexOf(null);
    const due = next < 0 ? Infinity : this.snContacts[next] * SONAR_SWEEP_S - sonar.at + this.snFrame;
    sonar.open = due <= rules.sonar.windowS;
    sonar.caught = due + sonar.pressed <= rules.sonar.windowS;
    return sonar;
  }

  private updateSonar(dt: number): void {
    this.snFrame = dt;
    const t = this.now - this.snStart;
    const sweep = Math.min(1, Math.max(0, (t - SONAR_LEAD_S) / SONAR_SWEEP_S));
    this.snContacts.forEach((c, i) => {
      if (this.snResults[i] === null && sweep >= c) {
        const ok = this.now - this.snLastPress <= rules.sonar.windowS;
        this.snResults[i] = ok;
        if (ok) {
          this.snPoints += this.ctx.scoring.award(rules.sonar.pingValue, "CONTACT");
          this.ctx.sfx("hit");
        } else {
          this.ctx.sfx("miss");
        }
      }
    });
    if (t >= rules.sonar.durationS) this.endSonar(false);
  }

  private endSonar(abandoned: boolean): void {
    this.snActive = false;
    this.snEnd = this.now;
    this.ctx.holdScoop?.("divebell", false);
    if (abandoned) return;
    const hits = this.snResults.filter(Boolean).length;
    const all = hits === this.snResults.length;
    const found = this.ctx.scene("contacts", {
      caption: all ? "FULL CONTACT" : `${hits || "NO"} CONTACT${hits === 1 ? "" : "S"}`,
      value: this.snPoints || undefined,
      marks: this.snResults,
    });
    this.ctx.push(
      all ? new SequenceScene([found, this.ctx.scene("stirs", { caption: "THE TRENCH ANSWERS" })]) : found,
      3,
    );
  }
}
