import type { MusicState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/moondial/rules.json";

/** ALIGN THE SCOPE: seconds between judgements, and how far off still counts. */
const SCOPE_EVERY_S = 2.4;
const SCOPE_WINDOW = 2.5;

/** ALIGN THE SCOPE as the display sees it, asked for every frame. */
export interface ScopeState {
  /** Where the tube points: -10 to 10, true at 0. */
  offset: number;
  /** Whether there is still a star to judge. */
  open: boolean;
  results: readonly (boolean | null)[];
  /** Seconds into the mode. */
  t: number;
  every: number;
  window: number;
  /** Points won so far. */
  points: number;
}

/** The display scene for each entry of rules.telescope.sightings, in order. */
const SIGHTING_SCENES = ["comet", "meteors", "nebula", "supernova"];

/** Entry→exit (either direction) within this window counts as an orbit. */
const ORBIT_PAIR_WINDOW = 3.5;

/**
 * The Moondial ruleset (plan §8 M7), values from the table's rules JSON:
 *
 * - Orbit combos: consecutive orbits inside orbitCombo.windowS escalate the
 *   award ×2 per step (capped at maxStep).
 * - LUNAR ECLIPSE: complete the comet bank banksRequired times AND shoot
 *   orbitsRequired orbits to light it; the next orbit starts the mode —
 *   durationS seconds of ×scoreFactor scoring with orbitValue orbit jackpots.
 * - TELESCOPE: each scoop capture awards the next sighting in the telescope
 *   list (wrapping); the last sighting also spots one orbit toward lighting
 *   the eclipse. Progression persists across balls, resets per game.
 * - MOON LANES: light all three to raise the bonus multiplier (max ×5).
 * - THE GNOMON (differentiation pass): the centre post rises while the
 *   ball-saver is live and during the eclipse (diverterBlade below).
 * - FIRST LIGHT (skill shot): a soft plunge peaking in the lane band pays
 *   skill.points and spots one moon lane. Once per ball.
 * - Combos and any running eclipse end with the ball.
 *
 * Owns the table's DMD narration too (M10: per-table logic behind the
 * TableLogic seam — Game only runs the universal machine).
 */
export class MoondialLogic implements TableLogic {
  private now = 0;
  private entryAt = -Infinity;
  private exitAt = -Infinity;
  private orbitStep = 0;
  private lastOrbitAt = -Infinity;
  private banks = 0;
  private orbits = 0;
  private sightingIdx = 0;
  eclipseReady = false;
  private eclipseUntil = -Infinity;
  private eclipseWasActive = false;
  private litMoons = new Set<string>();
  private skillUsed = false;
  private scopeLit = false;
  private asActive = false;
  private asStart = 0;
  private asOffset = 0;
  private asDrift = 1;
  private asResults: (boolean | null)[] = [];
  private asPoints = 0;
  private scope = { offset: 0, results: this.asResults, t: 0, every: SCOPE_EVERY_S, window: SCOPE_WINDOW, open: true, points: 0 };
  private eclipseStartTotal = 0;

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("sensor", ({ kind }) => {
      if (kind === "ramp-entry") this.orbitEnd("entry");
      else if (kind === "ramp-exit") this.orbitEnd("exit");
      else if (kind === "kicker") this.onTelescope();
    });
    ctx.bus.on("bankComplete", () => {
      this.banks++;
      this.pushReady();
    });
    ctx.bus.on("score", ({ label, points }) => {
      if (label === "ECLIPSE ORBIT") ctx.push(ctx.scene("eclipse-orbit", { caption: label, value: points }), 2);
      else if (label.startsWith("ORBIT")) ctx.push(ctx.scene("orbit", { caption: label, value: points }), 1);
      else if (label === "BANK BONUS") ctx.push(ctx.scene("bank", { caption: "COMET BANK", value: points }));
    });
  }

  get eclipseActive(): boolean {
    return this.now < this.eclipseUntil;
  }

  /** Seconds of eclipse remaining (0 when inactive). */
  get eclipseRemaining(): number {
    return Math.max(0, this.eclipseUntil - this.now);
  }

  /** What the music should be doing (polled by Game). */
  musicState(): MusicState {
    return this.eclipseActive ? "wizard" : this.asActive ? "mode" : "main";
  }

  /** How near the eclipse is. */
  intensity(): number {
    const E = rules.eclipse;
    if (this.eclipseReady) return 1;
    return (Math.min(1, this.banks / E.banksRequired) + Math.min(1, this.orbits / E.orbitsRequired)) * 0.45;
  }

  modeRemaining(): number {
    return this.eclipseRemaining;
  }

  update(dt: number): void {
    this.now += dt;
    if (this.asActive) this.updateAlignScope(dt);
    if (this.eclipseWasActive && !this.eclipseActive) {
      this.eclipseWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "eclipseEnd" });
      this.ctx.push(
        this.ctx.scene("eclipse-over", {
          caption: "ECLIPSE OVER",
          sub: "ECLIPSE TOTAL",
          value: this.ctx.scoring.total - this.eclipseStartTotal,
        }),
        2,
      );
    }
  }

  /** Live ticker for the score readout (DMD pass). */
  dmdStatus(): string | undefined {
    if (this.eclipseActive) return `ECLIPSE ${Math.ceil(this.eclipseRemaining)}`;
    if (this.eclipseReady) return "SHOOT THE ORBIT";
    return `MOONS ${this.litMoons.size}/3`; // the display prints the multiplier itself
  }

  /** The eclipse's countdown, and what an orbit pays until it ends. */
  dmdMode(): DmdMode | undefined {
    if (!this.eclipseActive) return undefined;
    const { durationS, orbitValue } = rules.eclipse;
    const value = this.ctx.scoring.payout(orbitValue);
    return { title: "ECLIPSE", left: this.eclipseRemaining, total: durationS, value, label: "ORBIT" };
  }

  /** Both-flipper progress readout (DMD pass). */
  statusReport(): string[][] {
    const T = rules.telescope;
    return [
      [`MOONS ${this.litMoons.size}/3`, `MULTIPLIER X${this.ctx.scoring.multiplier}`],
      [
        `BANKS ${Math.min(this.banks, rules.eclipse.banksRequired)}/${rules.eclipse.banksRequired} ORBITS ${Math.min(this.orbits, rules.eclipse.orbitsRequired)}/${rules.eclipse.orbitsRequired}`,
        this.eclipseReady ? "ECLIPSE IS LIT" : "LIGHT THE ECLIPSE",
      ],
      ["NEXT SIGHTING", T.sightings[this.sightingIdx].name],
    ];
  }

  /** Ball drained: combos and any running eclipse die with it. */
  endBall(): void {
    if (this.asActive) this.endAlignScope(true);
    this.skillUsed = false;
    this.orbitStep = 0;
    this.lastOrbitAt = -Infinity;
    this.entryAt = this.exitAt = -Infinity;
    this.litMoons.clear();
    if (this.eclipseActive) {
      this.eclipseUntil = -Infinity;
      this.eclipseWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "eclipseEnd" });
    }
  }

  resetGame(): void {
    this.endBall();
    this.banks = 0;
    this.orbits = 0;
    this.sightingIdx = 0;
    this.scopeLit = false;
    this.eclipseReady = false;
  }

  /** Moon lanes: light all three to raise the bonus multiplier (max ×5). */
  onRollover(id: string): void {
    this.spotMoon(id);
  }

  private spotMoon(id: string): void {
    this.litMoons.add(id);
    if (this.litMoons.size === 3) {
      this.litMoons.clear();
      if (this.ctx.scoring.multiplier < 5) {
        this.ctx.scoring.multiplier++;
        this.ctx.sfx("multiplier");
        this.ctx.push(this.ctx.scene("moon", { caption: `MULTIPLIER ×${this.ctx.scoring.multiplier}` }), 2);
      }
    }
  }

  laneLit(id: string): number {
    return this.litMoons.has(id) ? 0.55 : 0;
  }

  lamp(): number {
    return 0;
  }

  kickerLit(): boolean {
    return true; // the telescope scoop is always live
  }

  /** Confirmed captures start the lit video mode (the hold is real now). */
  onCapture(id: string): void {
    if (id !== "telescope") return;
    if (this.scopeLit && !this.asActive && !this.ctx.scoring.muted) this.startAlignScope();
  }

  /** THE GNOMON rises while the saver is live and during the eclipse. */
  diverterBlade(id: string): string {
    if (id !== "gnomon") return "down";
    return (this.ctx.saverActive?.() ?? false) || this.eclipseActive ? "up" : "down";
  }

  /** FIRST LIGHT: soft plunge peaking in the lane band. Once per ball. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "firstlight" || this.skillUsed) return;
    if (speed > rules.skill.maxSpeed) return;
    if (this.ctx.scoring.muted) return; // tilted
    this.skillUsed = true;
    const points = this.ctx.scoring.award(rules.skill.points, "FIRST LIGHT");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    this.ctx.push(this.ctx.scene("first-light", { caption: "FIRST LIGHT", value: points }), 2);
    // spot one unlit moon lane (completion logic shared with onRollover)
    const unlit = ["1", "2", "3"].find((m) => !this.litMoons.has(m));
    if (unlit) this.spotMoon(unlit);
  }

  /** Telescope scoop capture: award the next sighting in the logbook. */
  private onTelescope(): void {
    if (this.ctx.scoring.muted) return; // tilted: no sighting, no progression
    // a lit scope consumes this capture for the video mode — which starts
    // from onCapture (AFTER the kicker actually holds; starting from the
    // raw sensor made beginExtendedHold a no-op on an idle kicker)
    if (this.scopeLit || this.asActive) return;
    const T = rules.telescope;
    const s = T.sightings[this.sightingIdx];
    const picture = SIGHTING_SCENES[this.sightingIdx] ?? "award";
    const spotted = T.lastSpotsOrbit && this.sightingIdx === T.sightings.length - 1;
    this.sightingIdx = (this.sightingIdx + 1) % T.sightings.length;
    if (this.sightingIdx === 0) this.scopeLit = true; // the log is full: align
    this.ctx.sfx(this.scopeLit ? "awardBig" : "award");
    const points = this.ctx.scoring.award(s.points, s.name);
    this.ctx.scoring.bonusUnits += T.bonusUnit;
    let ready: DmdScene | undefined;
    if (spotted && !this.eclipseReady && !this.eclipseActive) {
      this.orbits++;
      ready = this.checkReady();
    }
    this.ctx.bus.emit("telescope", { name: s.name, points, spotted });
    // the ball sits captive in the scoop while this plays — the one moment
    // the player is guaranteed to be watching the DMD
    const reveal = this.ctx.scene(picture, { caption: s.name, value: points });
    const then = ready ?? (spotted ? this.ctx.scene("orbit-spotted", { caption: "ORBIT SPOTTED" }) : undefined);
    this.ctx.push(then ? new SequenceScene([reveal, then]) : reveal, 2);
  }

  private orbitEnd(end: "entry" | "exit"): void {
    const otherAt = end === "entry" ? this.exitAt : this.entryAt;
    if (this.now - otherAt < ORBIT_PAIR_WINDOW) {
      this.entryAt = this.exitAt = -Infinity; // consume the pair
      this.onOrbit();
    } else if (end === "entry") {
      this.entryAt = this.now;
    } else {
      this.exitAt = this.now;
    }
  }

  private onOrbit(): void {
    if (this.eclipseActive) {
      this.ctx.sfx("jackpot");
      this.ctx.scoring.award(rules.eclipse.orbitValue, "ECLIPSE ORBIT");
      return;
    }
    const combo = rules.orbitCombo;
    this.orbitStep =
      this.now - this.lastOrbitAt < combo.windowS ? Math.min(combo.maxStep, this.orbitStep + 1) : 1;
    this.lastOrbitAt = this.now;
    const factor = 2 ** (this.orbitStep - 1);
    this.ctx.sfx("combo");
    this.ctx.scoring.award(rules.points.orbit * factor, factor > 1 ? `ORBIT ×${factor}` : "ORBIT");

    if (this.eclipseReady) {
      this.startEclipse();
    } else {
      this.orbits++;
      this.pushReady();
    }
  }

  private pushReady(): void {
    const ready = this.checkReady();
    if (ready) this.ctx.push(ready, 2);
  }

  /** Light the eclipse if all is ready, and return the scene that says so: a
   * scene pushed beside a more important one would never be seen. */
  private checkReady(): DmdScene | undefined {
    if (
      !this.eclipseReady &&
      !this.eclipseActive &&
      this.banks >= rules.eclipse.banksRequired &&
      this.orbits >= rules.eclipse.orbitsRequired
    ) {
      this.eclipseReady = true;
      this.ctx.bus.emit("mode", { kind: "eclipseReady" });
      this.ctx.sfx("lit");
      return this.ctx.scene("eclipse-lit", { caption: "ECLIPSE IS LIT", sub: "SHOOT THE ORBIT" });
    }
    return undefined;
  }

  // ─────────────── ALIGN THE SCOPE (DMD video mode) ───────────────
  // Timer-driven: star i judges at asStart + 2.4×(i + 1); the mode ends at
  // alignScope.durationS regardless of the DMD (the headless sims have no
  // DotMatrix, and an unclosed hold is a stuck ball).

  onFlipper(side: "left" | "right"): void {
    if (this.asActive) this.asOffset += side === "left" ? -3 : 3;
  }

  private startAlignScope(): void {
    this.scopeLit = false;
    this.asActive = true;
    this.asStart = this.now;
    this.asOffset = Math.random() < 0.5 ? -7 : 7;
    this.asDrift = (Math.random() < 0.5 ? -1 : 1) * (2.4 + Math.random() * 1.4);
    this.asResults = Array.from({ length: rules.alignScope.stars }, () => null);
    this.asPoints = 0;
    this.ctx.holdScoop?.("telescope", true);
    this.ctx.sfx("modeStart");
    this.ctx.push(
      // pure display: the timers and outcomes are all below
      this.ctx.scene("align-game", {
        caption: "ALIGN THE SCOPE",
        sub: "FLIPPERS NUDGE IT",
        live: () => (this.asActive ? this.scopeState() : undefined),
      }),
      3,
    );
  }

  private scopeState(): ScopeState {
    const { scope } = this;
    // once the last star is judged the picture holds where it was
    const open = this.asResults.includes(null);
    if (open || scope.open) scope.offset = this.asOffset;
    scope.open = open;
    scope.results = this.asResults;
    scope.t = this.now - this.asStart;
    scope.points = this.asPoints;
    return scope;
  }

  private updateAlignScope(dt: number): void {
    const t = this.now - this.asStart;
    // the tube drifts; it reverses now and then so holding one flipper
    // can't trivially pin it
    this.asOffset += this.asDrift * dt;
    if (Math.abs(this.asOffset) > 10) {
      this.asOffset = Math.sign(this.asOffset) * 10;
      this.asDrift = -this.asDrift;
    }
    for (let i = 0; i < this.asResults.length; i++) {
      if (this.asResults[i] === null && t >= SCOPE_EVERY_S * (i + 1)) {
        const ok = Math.abs(this.asOffset) <= SCOPE_WINDOW;
        this.asResults[i] = ok;
        if (ok) {
          this.asPoints += this.ctx.scoring.award(rules.alignScope.starValue, "STAR FIXED");
          this.ctx.sfx("hit");
        } else {
          this.ctx.sfx("miss");
        }
        this.asDrift = (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 1.6);
      }
    }
    if (t >= rules.alignScope.durationS) this.endAlignScope(false);
  }

  private endAlignScope(abandoned: boolean): void {
    this.asActive = false;
    this.ctx.holdScoop?.("telescope", false);
    if (abandoned) return;
    const fixed = this.asResults.filter(Boolean).length;
    const all = fixed === this.asResults.length;
    const plate = this.ctx.scene("stars", {
      caption: all ? "EVERY STAR FIXED" : `${fixed || "NO"} STAR${fixed === 1 ? "" : "S"} FIXED`,
      value: this.asPoints || undefined,
      marks: this.asResults,
    });
    let then: DmdScene | undefined;
    if (all && rules.alignScope.allSpotsOrbit) {
      if (!this.eclipseReady && !this.eclipseActive) {
        this.orbits++;
        then = this.checkReady();
      }
      then ??= this.ctx.scene("orbit-spotted", { caption: "ORBIT SPOTTED" });
    }
    this.ctx.push(then ? new SequenceScene([plate, then]) : plate, 3);
  }

  private startEclipse(): void {
    this.eclipseStartTotal = this.ctx.scoring.total;
    this.eclipseReady = false;
    this.banks = 0;
    this.orbits = 0;
    this.eclipseUntil = this.now + rules.eclipse.durationS;
    this.eclipseWasActive = true;
    this.ctx.scoring.eclipseFactor = rules.eclipse.scoreFactor;
    this.ctx.bus.emit("mode", { kind: "eclipseStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    this.ctx.push(this.ctx.scene("eclipse", { caption: "LUNAR ECLIPSE", sub: "ALL SCORES ×2" }), 3);
  }
}
