import type { MusicState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/midway/rules.json";

/** What RING THE BELL is doing, for its scene to draw. The logic owns every
 * timer and outcome; the scene reads this and decides nothing. */
export interface BellState {
  /** Seconds since the mode began. The first `lead` are for instructions. */
  t: number;
  lead: number;
  /** Seconds each swing may wait before it is lost. */
  every: number;
  /** Where the puck is now, 0 (the pad) to 1 (the bell), and the two heights
   * a swing is judged against. */
  power: number;
  /** How fast it is moving, in power a second, up or down. */
  speed: number;
  strong: number;
  ding: number;
  /** One per swing: null to come, 0 missed, 1 fair, 2 strong, 3 ding. */
  results: readonly (number | null)[];
  /** For each swing judged: the height, the moment and the points. */
  heights: readonly number[];
  moments: readonly number[];
  paid: readonly number[];
}

/** RING THE BELL: seconds before the puck moves, seconds allowed for each
 * swing, how fast the puck swings (radians a second), and the lowest powers
 * that count as STRONG and as a DING. */
const BELL_LEAD_S = 1.6;
const BELL_EVERY_S = 2.6;
const BELL_RATE = 2.6;
const BELL_STRONG = 0.6;
const BELL_DING = 0.88;

/** A picture for each prize on the booth's list, in the same order. */
const PRIZE_SCENES = ["paper-hat", "goldfish", "teddy-bear", "giant-panda"];

/** Entry→exit (either direction) within this window counts as a Sky Ride loop. */
const SKYRIDE_PAIR_WINDOW = 3.5;
/** A striker swing older than this can't claim a WEAK on roll-back. */
const SWING_WINDOW = 3;

/**
 * The Midnight Midway ruleset (design truth in the table's BRIEF.md),
 * values from the table's rules JSON:
 *
 * - SKY RIDE: full orbit loops; consecutive loops inside skyRideCombo.windowS
 *   escalate ×2 per step; a passChain-deep chain punches the ride pass.
 * - P-A-R-K: completing the lanes loads a ferris-wheel gondola and lights
 *   the HAND STAMP kickback (left outlane, one save).
 * - FERRIS WHEEL: gondolas (P-A-R-K completions, striker DINGs, the PANDA)
 *   fill the ring; a full wheel turns — bonus multiplier steps, ring resets.
 * - COASTER: a full circuit (drop-off sensor) pays coaster points and
 *   punches the pass; during FIREWORKS it pays the jackpot instead.
 * - HIGH STRIKER: the mallet's shot. Timing gates a→b grade the swing
 *   (DING / STRONG / FAIR); a roll-back without reaching b is WEAK. DING
 *   loads a gondola; STRONG or better punches the pass.
 * - GHOST TRAIN: the under-field subway; each transit punches the pass.
 * - DROP TOWER: bank complete lights the PRIZE BOOTH and punches the pass.
 * - PRIZE BOOTH: each lit capture awards the next prize (wrapping); every
 *   capture lights the CHICKEN EXIT (right-outlane subway to the queue).
 * - FIREWORKS FINALE: punch all five rides to light the booth for the
 *   finale; shooting it starts durationS of ×scoreFactor scoring with
 *   coasterJackpot circuits.
 * - Combos, a live swing and a running finale die with the ball; gondolas,
 *   wheel turns, pass punches, collected P-A-R-K letters and lit states
 *   persist, reset per game.
 * - LANE CHANGE: any main-flipper press rotates the collected letters
 *   across the four lanes (left ← / right →), so one repeatable feed —
 *   the striker drop-off or a dying Sky Ride loop — can finish the set.
 */
export class MidwayLogic implements TableLogic {
  private now = 0;
  private entryAt = -Infinity;
  private exitAt = -Infinity;
  private comboStep = 0;
  private lastLoopAt = -Infinity;
  private litLanes = new Set<string>();
  private gondolas = 0;
  private wheelTurns = 0;
  private skillUsed = false;
  private bellLit = false;
  private bgActive = false;
  private bgStart = 0;
  private bgResults: (number | null)[] = [];
  private bgSwing = 0;
  // for the display: how each swing went, and gondola news held until the end
  private bgHeights: number[] = [];
  private bgMoments: number[] = [];
  private bgPaid: number[] = [];
  private bgNews: DmdScene | undefined;
  private bgNewsTurned = false;
  private bellState: BellState | undefined;
  private finaleStartTotal = 0;
  private prizeIdx = 0;
  private boothLit = false;
  private chickenLit = false;
  private stampLit = false;
  /** The ghost train's turnstile. CLOSED at ball start; relightSpins turnstile
   * spins open it for one ride, then a ride closes it again — so the dark ride
   * only ever takes the ball when the player has opted in (it used to be
   * always-on, which walled the top half off). */
  private ghostLit = false;
  private turnstileSpins = 0;
  private pass = new Set<string>();
  fireworksReady = false;
  private fireworksUntil = -Infinity;
  private fireworksWasActive = false;
  // striker swing state
  private swingActive = false;
  private swingScored = false;
  private aAt = -Infinity;

  /** Rides only count when boarded at the mouth (both coaster ends sit at
   * ground height, so a stray can attach at the drop-off too). */
  private coasterFromMouth = false;

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("sensor", ({ kind, id }) => {
      if (kind === "ramp-entry") this.loopEnd("entry");
      else if (kind === "ramp-exit") this.loopEnd("exit");
      else if (kind === "lane") {
        if (id === "striker-a") this.onStrikerA();
        else if (id === "striker-b") this.onStrikerB();
      } else if (kind === "spinner") this.onTurnstile();
    });
    // M11: rides are surface events — the ball genuinely boards and leaves
    ctx.bus.on("surface", ({ from, to, x }) => {
      if (to === "striker") this.onSwingStart();
      else if (from === "striker") {
        // rolled back out over the mallet (the bell end exits airborne
        // far left; the mouth sits over the bat at x ≈ 0.47)
        if (x > 0.35) this.onSwingBack();
        else this.swingReset();
      } else if (to === "coaster") {
        this.coasterFromMouth = x < 0.3;
      } else if (from === "coaster") {
        if (x > 0.35 && this.coasterFromMouth) this.onCoaster();
        this.coasterFromMouth = false;
      }
    });
    ctx.bus.on("bankComplete", () => {
      if (this.ctx.scoring.muted) return;
      this.boothLit = true;
      const pass = this.punch("tower");
      this.show(2, [
        this.ctx.scene("tower", { caption: "TOWER DROPPED", value: this.ctx.scoring.payout(rules.points.bankComplete) }),
        // a full pass has its own word for the booth
        ...(this.fireworksReady ? [] : [this.ctx.scene("booth-lit", { caption: "PRIZE BOOTH LIT" })]),
        ...pass,
      ]);
    });
  }

  /** Scenes due at one moment play back to back: pushed one by one, only the
   * most important would be seen. */
  private show(priority: number, scenes: DmdScene[]): void {
    if (scenes.length) this.ctx.push(scenes.length > 1 ? new SequenceScene(scenes) : scenes[0], priority);
  }

  get fireworksActive(): boolean {
    return this.now < this.fireworksUntil;
  }

  /** What the music should be doing (polled by Game). */
  musicState(): MusicState {
    return this.fireworksActive ? "wizard" : this.bgActive ? "mode" : "main";
  }

  /** Rides punched on the pass. */
  intensity(): number {
    return this.fireworksReady ? 1 : (this.pass.size / rules.ridePass.rides.length) * 0.9;
  }

  modeRemaining(): number {
    return Math.max(0, this.fireworksUntil - this.now);
  }

  update(dt: number): void {
    this.now += dt;
    if (this.bgActive) this.updateBellGame();
    if (this.fireworksWasActive && !this.fireworksActive) {
      this.fireworksWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "fireworksEnd" });
      this.ctx.push(
        this.ctx.scene("smoke-clears", {
          caption: "THE SMOKE CLEARS",
          sub: "FINALE TOTAL",
          value: this.ctx.scoring.total - this.finaleStartTotal,
        }),
        2,
      );
    }
  }

  endBall(): void {
    if (this.bgActive) this.endBellGame(true);
    this.skillUsed = false;
    this.comboStep = 0;
    this.lastLoopAt = -Infinity;
    this.entryAt = this.exitAt = -Infinity;
    // collected letters survive the drain — the lanes are the table's
    // hardest real estate, and losing them per ball made P-A-R-K a fantasy
    this.swingActive = false;
    this.swingScored = false;
    this.aAt = -Infinity;
    // the next ball starts with the dark ride CLOSED — the turnstile must be
    // spun to open it, so the ghost never takes the ball uninvited
    this.ghostLit = false;
    this.turnstileSpins = 0;
    if (this.fireworksActive) {
      this.fireworksUntil = -Infinity;
      this.fireworksWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "fireworksEnd" });
    }
  }

  resetGame(): void {
    this.endBall();
    this.litLanes.clear();
    this.gondolas = 0;
    this.wheelTurns = 0;
    this.prizeIdx = 0;
    this.bellLit = false;
    this.boothLit = false;
    this.chickenLit = false;
    this.stampLit = false;
    this.pass.clear();
    this.fireworksReady = false;
  }

  /** P-A-R-K lanes: all four load a gondola + light the hand stamp. */
  onRollover(id: string): void {
    this.litLanes.add(id);
    if (this.litLanes.size === 4) {
      this.litLanes.clear();
      this.stampLit = true;
      this.ctx.sfx("awardBig");
      const news = this.loadGondola("P-A-R-K");
      this.show(this.gondolas ? 1 : 2, [news]);
    }
  }

  laneLit(id: string): number {
    return this.litLanes.has(id) ? 0.55 : 0;
  }

  /** Lane change: a flipper press rotates the collected letters across the
   * lanes, so the player can line an unlit lane up under a repeatable feed. */
  onFlipper(side: "left" | "right"): void {
    if (this.bgActive) {
      this.bgSwingNow();
      return;
    }
    if (this.litLanes.size === 0 || this.litLanes.size === 4) return;
    const ids = ["1", "2", "3", "4"];
    const shift = side === "right" ? 1 : ids.length - 1;
    const rotated = new Set<string>();
    for (const id of this.litLanes) rotated.add(ids[(ids.indexOf(id) + shift) % ids.length]);
    this.litLanes = rotated;
  }

  /** Gondola inserts g1..g5 lit while loaded on the current ring; the
   * outlane save inserts mirror their kickback/subway lit state. */
  lamp(id: string): number {
    if (id === "stamp") return this.stampLit ? 1 : 0;
    if (id === "chicken") return this.chickenLit ? 1 : 0;
    if (id === "ghost") return this.ghostLit ? 1 : 0;
    const n = Number(id.replace(/\D/g, ""));
    return n > 0 && n <= this.gondolas ? 1 : 0;
  }

  kickerLit(id: string): boolean {
    if (id === "booth") return this.boothLit || this.fireworksReady;
    if (id === "stamp") return this.stampLit;
    if (id === "chicken") return this.chickenLit;
    if (id === "ghost") return this.ghostLit; // gated by the turnstile light
    return true;
  }

  /** Turnstile spins re-open the dark ride once its light has been spent. */
  private onTurnstile(): void {
    if (this.ghostLit) return;
    if (++this.turnstileSpins >= rules.ghostTrain.relightSpins) {
      this.ghostLit = true;
      this.turnstileSpins = 0;
    }
  }

  /** Game confirmed a kicker/subway capture (awards live here, not on the
   * raw sensor, so a cooldown re-trigger can't double-award). */
  onCapture(id: string): void {
    if (id === "booth" && this.bellLit && !this.bgActive && !this.ctx.scoring.muted) {
      this.startBellGame();
      return;
    }
    if (id === "booth" && this.bgActive) return;
    if (id === "booth") this.onBooth();
    else if (id === "ghost") {
      // the ride is spent; the turnstile must be spun to re-open it
      this.ghostLit = false;
      this.turnstileSpins = 0;
      if (this.ctx.scoring.muted) return;
      this.ctx.sfx("award");
      const points = this.ctx.scoring.award(rules.ghostTrain.points, "GHOST TRAIN");
      this.ctx.scoring.bonusUnits += rules.ghostTrain.bonusUnit;
      const pass = this.punch("ghost");
      this.show(pass.length > 1 ? 2 : 1, [this.ctx.scene("ghost-train", { caption: "GHOST TRAIN", value: points }), ...pass]);
    } else if (id === "stamp") {
      this.stampLit = false;
      this.ctx.push(this.ctx.scene("hand-stamp", { caption: "HAND STAMP", sub: "BACK IN THE PARK" }), 2);
    } else if (id === "chicken") {
      this.chickenLit = false;
      this.ctx.push(this.ctx.scene("chicken-exit", { caption: "CHICKEN EXIT", sub: "BACK TO THE QUEUE" }), 2);
    }
  }

  /** Prize booth capture: the finale if it's lit, else the next prize. */
  private onBooth(): void {
    if (this.ctx.scoring.muted) return; // tilted: no prizes, no progression
    if (this.fireworksReady) {
      this.startFireworks();
      return;
    }
    this.boothLit = false;
    const B = rules.prizeBooth;
    const prize = B.prizes[this.prizeIdx];
    const picture = PRIZE_SCENES[this.prizeIdx];
    const last = this.prizeIdx === B.prizes.length - 1;
    this.prizeIdx = (this.prizeIdx + 1) % B.prizes.length;
    if (this.prizeIdx === 0) this.bellLit = true; // every prize won: swing
    this.ctx.sfx("award");
    const points = this.ctx.scoring.award(prize.points, prize.name);
    this.ctx.scoring.bonusUnits += B.bonusUnit;
    this.chickenLit = true;
    this.ctx.bus.emit("telescope", { name: prize.name, points, spotted: last });
    // the ball sits captive under the canopy while this plays
    const scenes = [this.ctx.scene(picture, { caption: prize.name, value: points })];
    if (last && B.lastLoadsGondola) scenes.push(this.loadGondola(prize.name));
    this.show(2, scenes);
  }

  /** Full coaster circuit (drop-off sensor into the right inlane). */
  private onCoaster(): void {
    if (this.ctx.scoring.muted) return;
    const jackpot = this.fireworksActive;
    const worth = jackpot ? rules.fireworks.coasterJackpot : rules.coaster.points;
    this.ctx.sfx(jackpot ? "jackpot" : "rampComplete");
    const points = this.ctx.scoring.award(worth, jackpot ? "COASTER JACKPOT" : "COASTER");
    this.ctx.scoring.bonusUnits += rules.coaster.bonusUnit;
    const pass = this.punch("coaster");
    const ride = jackpot
      ? this.ctx.scene("coaster-jackpot", { caption: "JACKPOT", value: points })
      : this.ctx.scene("coaster", { caption: "COASTER", value: points });
    this.show(jackpot || pass.length > 1 ? 2 : 1, [ride, ...pass]);
  }

  // ── the high striker ──

  private onSwingStart(): void {
    this.swingActive = true;
    this.swingScored = false;
    this.aAt = -Infinity;
  }

  private onStrikerA(): void {
    // first upward crossing only — the roll-back re-cross must not re-arm
    if (this.swingActive && this.aAt === -Infinity) this.aAt = this.now;
  }

  private onStrikerB(): void {
    if (!this.swingActive || this.swingScored || this.aAt === -Infinity) return;
    this.swingScored = true;
    const dt = this.now - this.aAt;
    const S = rules.striker;
    const tier =
      dt < S.dingS ? "DING" : dt < S.strongS ? "STRONG" : "FAIR";
    const worth = tier === "DING" ? S.points.ding : tier === "STRONG" ? S.points.strong : S.points.fair;
    if (this.ctx.scoring.muted) return;
    const points = this.ctx.scoring.award(worth, tier === "DING" ? "DING!" : `${tier} SWING`);
    this.ctx.scoring.bonusUnits += S.bonusUnit;
    this.ctx.sfx(tier === "DING" ? "special" : tier === "STRONG" ? "award" : "hit");
    this.ctx.bus.emit("mode", { kind: `striker${tier}` });
    const pass = tier === "FAIR" ? [] : this.punch("striker");
    const swing =
      tier === "DING"
        ? this.ctx.scene("striker-ding", { caption: "DING!", value: points })
        : tier === "STRONG"
          ? this.ctx.scene("striker-strong", { caption: "STRONG!", value: points })
          : this.ctx.scene("striker-fair", { caption: "FAIR SWING", value: points });
    this.show(2, [swing, ...(tier === "DING" ? [this.loadGondola("DING")] : []), ...pass]);
  }

  /** Roll-back out of the striker lane: a swing that never rang anything. */
  private onSwingBack(): void {
    if (this.swingActive && !this.swingScored && this.now - this.aAt < SWING_WINDOW) {
      if (!this.ctx.scoring.muted) {
        this.ctx.sfx("miss");
        const points = this.ctx.scoring.award(rules.striker.points.weak, "WEAK SWING");
        this.ctx.push(this.ctx.scene("striker-weak", { caption: "WEAK SWING", sub: "PUT YOUR BACK IN IT", value: points }));
      }
    }
    this.swingReset();
  }

  private swingReset(): void {
    this.swingActive = false;
    this.swingScored = false;
    this.aAt = -Infinity;
  }

  // ── the ferris wheel ──

  /** TEST YOUR STRENGTH: soft plunge peaking in the lane band. Once per
   * ball; pays and loads a gondola. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "strength" || this.skillUsed) return;
    if (speed > rules.skill.maxSpeed) return;
    if (this.ctx.scoring.muted) return; // tilted
    this.skillUsed = true;
    const points = this.ctx.scoring.award(rules.skill.points, "TEST YOUR STRENGTH");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    this.show(2, [
      this.ctx.scene("test-your-strength", { caption: "TEST YOUR STRENGTH", value: points }),
      this.loadGondola("SKILL SHOT"),
    ]);
  }

  /** One more gondola on the ring, or the wheel turns. Returns the scene that
   * says so, for the caller to show after its own. */
  private loadGondola(source: string): DmdScene {
    this.gondolas++;
    const W = rules.ferrisWheel;
    if (this.gondolas < W.gondolas) {
      return this.ctx.scene("gondola", {
        caption: source,
        sub: `GONDOLA ${this.gondolas} OF ${W.gondolas}`,
        marks: Array.from({ length: W.gondolas }, (_, i) => i < this.gondolas),
      });
    }
    this.gondolas = 0;
    this.wheelTurns++;
    this.ctx.scoring.multiplier = Math.min(this.wheelTurns + 1, W.maxMultiplier);
    this.ctx.sfx("multiplier");
    return this.ctx.scene("wheel-turns", { caption: "WHEEL TURNS", sub: `×${this.ctx.scoring.multiplier}` });
  }

  // ── the sky ride ──

  private loopEnd(end: "entry" | "exit"): void {
    const otherAt = end === "entry" ? this.exitAt : this.entryAt;
    if (this.now - otherAt < SKYRIDE_PAIR_WINDOW) {
      this.entryAt = this.exitAt = -Infinity; // consume the pair
      this.onSkyRide();
    } else if (end === "entry") {
      this.entryAt = this.now;
    } else {
      this.exitAt = this.now;
    }
  }

  private onSkyRide(): void {
    const combo = rules.skyRideCombo;
    this.comboStep =
      this.now - this.lastLoopAt < combo.windowS ? Math.min(combo.maxStep, this.comboStep + 1) : 1;
    this.lastLoopAt = this.now;
    const pass = this.comboStep >= combo.passChain ? this.punch("skyride") : [];
    const completes = pass.length > 1; // the punch, and the perfect day it makes
    const factor = 2 ** (this.comboStep - 1);
    const label = factor > 1 ? `SKY RIDE X${factor}` : "SKY RIDE";
    const points = this.ctx.scoring.award(rules.points.orbit * factor, label);
    if (points > 0) {
      this.ctx.sfx("combo");
      pass.unshift(this.ctx.scene("sky-ride", { caption: factor > 1 ? `SKY RIDE ×${factor}` : label, value: points }));
    }
    this.show(completes ? 2 : 1, pass);
  }

  // ── the ride pass + fireworks finale ──

  /** Returns the scenes this earns, for the caller to show after its own. */
  private punch(ride: string): DmdScene[] {
    if (this.pass.has(ride) || this.fireworksReady || this.fireworksActive) return [];
    const { rides } = rules.ridePass;
    // for the picture: null to come, false punched before, true punched now
    const marks = rides.map((r) => (r === ride ? true : this.pass.has(r) ? false : null));
    this.pass.add(ride);
    const scenes = [this.ctx.scene("ride-pass", { caption: "RIDE PASS", sub: `${this.pass.size} OF ${rides.length} PUNCHED`, marks })];
    if (this.pass.size >= rides.length) {
      this.fireworksReady = true;
      this.ctx.bus.emit("mode", { kind: "fireworksReady" });
      this.ctx.sfx("lit");
      scenes.push(this.ctx.scene("perfect-day", { caption: "A PERFECT DAY", sub: "SHOOT THE PRIZE BOOTH" }));
    }
    return scenes;
  }

  private startFireworks(): void {
    this.fireworksReady = false;
    this.pass.clear();
    this.finaleStartTotal = this.ctx.scoring.total;
    this.fireworksUntil = this.now + rules.fireworks.durationS;
    this.fireworksWasActive = true;
    this.ctx.scoring.eclipseFactor = rules.fireworks.scoreFactor;
    this.ctx.bus.emit("mode", { kind: "fireworksStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    this.ctx.push(
      this.ctx.scene("fireworks", { caption: "FIREWORKS FINALE", sub: `ALL SCORES ×${rules.fireworks.scoreFactor}` }),
      3,
    );
  }

  /** Live ticker for the score readout (DMD pass). */
  dmdStatus(): string | undefined {
    if (this.fireworksActive) return `FINALE ${Math.ceil(this.fireworksUntil - this.now)}`;
    // whatever is waiting at the booth takes turns with the two counts
    if (this.now % 6 < 2.5) {
      if (this.fireworksReady) return "SHOOT THE PRIZE BOOTH";
      if (this.boothLit) return this.bellLit ? "BOOTH RINGS THE BELL" : "PRIZE BOOTH IS LIT";
    }
    const letters = ["P", "A", "R", "K"].map((c, i) => (this.litLanes.has(String(i + 1)) ? c : c.toLowerCase())).join("");
    return `${letters}  WHEEL ${this.gondolas}/${rules.ferrisWheel.gondolas}`;
  }

  /** The running mode's countdown, for the display (same order as dmdStatus). */
  dmdMode(): DmdMode | undefined {
    if (this.fireworksActive) {
      return {
        title: "FIREWORKS",
        left: this.fireworksUntil - this.now,
        total: rules.fireworks.durationS,
        value: this.ctx.scoring.payout(rules.fireworks.coasterJackpot),
        label: "COASTER",
      };
    }
    return undefined;
  }

  /** Both-flipper progress readout (DMD pass). */
  statusReport(): string[][] {
    return [
      [`WHEEL ${this.gondolas} OF ${rules.ferrisWheel.gondolas}`, `MULTIPLIER X${this.ctx.scoring.multiplier}`],
      ["RIDE THE PARK", "PUNCH ALL FIVE"],
      ["NEXT PRIZE", rules.prizeBooth.prizes[this.prizeIdx].name],
    ];
  }

  // ─────────────── RING THE BELL (DMD video mode) ───────────────
  // The power meter oscillates; a flipper press takes the swing at the
  // meter's current height (BELL_DING, BELL_STRONG, else FAIR); an unswung
  // window judges as a miss. Ends at bellGame.durationS (sim-safe).

  private bgPower(): number {
    const t = this.now - this.bgStart - BELL_LEAD_S;
    return t < 0 ? 0 : Math.abs(Math.sin(t * BELL_RATE));
  }

  private bgSwingNow(): void {
    if (this.bgSwing >= this.bgResults.length || this.bgResults[this.bgSwing] !== null) return;
    const p = this.bgPower();
    const tier = p >= BELL_DING ? 3 : p >= BELL_STRONG ? 2 : 1;
    this.bgResults[this.bgSwing] = tier;
    let points: number;
    if (tier === 3) {
      points = this.ctx.scoring.award(rules.bellGame.dingValue, "DING");
      this.ctx.sfx("special");
      if (rules.bellGame.dingLoadsGondola) this.holdNews(this.loadGondola("BELL GAME"));
    } else if (tier === 2) {
      points = this.ctx.scoring.award(Math.floor(rules.bellGame.dingValue / 2), "STRONG");
      this.ctx.sfx("award");
    } else {
      points = this.ctx.scoring.award(Math.floor(rules.bellGame.dingValue / 5), "FAIR");
      this.ctx.sfx("hit");
    }
    this.noteSwing(p, points);
    this.bgSwing++;
  }

  /** Remember how the current swing went, for the picture. */
  private noteSwing(height: number, points: number): void {
    this.bgHeights[this.bgSwing] = height;
    this.bgMoments[this.bgSwing] = this.now - this.bgStart;
    this.bgPaid[this.bgSwing] = points;
  }

  /** Gondola news waits until the game gives the panel back. The last counts,
   * unless the wheel turned. */
  private holdNews(scene: DmdScene): void {
    if (this.bgNewsTurned) return;
    this.bgNews = scene;
    this.bgNewsTurned = this.gondolas === 0;
  }

  private startBellGame(): void {
    this.bellLit = false;
    this.bgActive = true;
    this.bgStart = this.now;
    this.bgSwing = 0;
    this.bgResults = Array.from({ length: rules.bellGame.swings }, () => null);
    this.bgHeights = [];
    this.bgMoments = [];
    this.bgPaid = [];
    this.bgNews = undefined;
    this.bgNewsTurned = false;
    const state: BellState = {
      t: 0, lead: BELL_LEAD_S, every: BELL_EVERY_S, power: 0, speed: 0, strong: BELL_STRONG, ding: BELL_DING,
      results: this.bgResults, heights: this.bgHeights, moments: this.bgMoments, paid: this.bgPaid,
    };
    this.bellState = state;
    this.ctx.holdScoop?.("booth", true);
    this.ctx.sfx("modeStart");
    this.ctx.push(
      // pure display: the timers and outcomes are all here
      this.ctx.scene("bell-game", {
        caption: "RING THE BELL",
        sub: "FLIP AT THE BELL",
        live: () => {
          if (!this.bgActive || this.bellState !== state) return undefined;
          state.t = this.now - this.bgStart;
          state.power = this.bgPower();
          const swing = (state.t - BELL_LEAD_S) * BELL_RATE;
          state.speed = swing < 0 ? 0 : BELL_RATE * Math.cos(swing) * Math.sign(Math.sin(swing));
          return state;
        },
      }),
      3,
    );
  }

  private updateBellGame(): void {
    const t = this.now - this.bgStart;
    // letting a swing's window lapse judges it as a miss
    const windowEnd = BELL_LEAD_S + (this.bgSwing + 1) * BELL_EVERY_S;
    if (this.bgSwing < this.bgResults.length && t >= windowEnd) {
      this.bgResults[this.bgSwing] = 0;
      this.noteSwing(0, 0);
      this.ctx.sfx("miss");
      this.bgSwing++;
    }
    if (t >= rules.bellGame.durationS) this.endBellGame(false);
  }

  private endBellGame(abandoned: boolean): void {
    this.bgActive = false;
    this.ctx.holdScoop?.("booth", false);
    if (abandoned) return;
    const dings = this.bgResults.filter((r) => r === 3).length;
    const all = dings === this.bgResults.length;
    const points = this.bgPaid.reduce((sum, n) => sum + n, 0);
    const result = this.ctx.scene("bell-result", {
      caption: all ? "EVERY SWING RANG" : `${dings || "NO"} DING${dings === 1 ? "" : "S"}`,
      sub: all ? "THE WHOLE FAIR HEARD" : "",
      value: points || undefined,
      marks: this.bgResults.map((r) => r === 3),
    });
    this.show(3, this.bgNews ? [result, this.bgNews] : [result]);
  }
}
