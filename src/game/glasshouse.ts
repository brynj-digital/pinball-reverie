import type { MusicState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/glasshouse/rules.json";

/** Entry→exit (either direction) within this window counts as a Gallery. */
const GALLERY_PAIR_WINDOW = 3.5;

const LANE_IDS = ["1", "2", "3", "4"] as const;
const POLLEN_IDS = ["pol1", "pol2", "pol3", "pol4"] as const;
const LAMP_IDS = ["lampA", "lampB", "lampC"] as const;
/** The picture for each rung of the orchid's ladder; the top one opens LIGHTS
 * OUT, which shows it. */
const RUNG_SCENES = ["seedling", "bud", "corsage"];

/** LIGHTS OUT as the display sees it: one object, filled in every frame. */
export interface PaneState {
  /** Which pane is being called, from 0, and what became of each. */
  cue: number;
  results: (boolean | null)[];
  /** Seconds into this cue, and how long it lasts. */
  t: number;
  every: number;
  /** Where the moon is. */
  side: "left" | "right";
  /** What is called now: this is what will be judged. */
  call: "left" | "right" | null;
  /** What was called before that, and how long ago it changed. */
  was: "left" | "right" | null;
  moved: number;
}

/**
 * The Glasshouse ruleset (M14; design truth in the table's BRIEF.md):
 *
 * - THE GALLERY: full orbit loops, combo-stepped like the lineup.
 * - M-O-T-H lanes: completion pays and resets the lamp wander clock.
 *   Letters persist across balls; lane change on the flippers.
 * - POLLEN COUNT: roll all FOUR return lanes (the widebody's double
 *   inlanes) → bonus multiplier step, THE MISTER lit, and a fresh
 *   cross-pollination window.
 * - THE LAMPS (phototaxis): one maintenance lamp lit at a time, wandering
 *   on a timer; hits at the lit lamp pay double and bank a moth.
 *   mothsForSwarm moths light SWARM at the Orchid.
 * - THE VINE RUN: the lineup's only LATERAL surface — a completed
 *   west→east ride pays CANOPY; landing inside a fresh pollen window pays
 *   CROSS-POLLINATION.
 * - BLOOM bank (5 targets): each completion opens a bloom; five = FULL
 *   BED (wizard qualifier).
 * - THE ORCHID: scoop ladder (wrapping); the top rung starts LIGHTS OUT
 *   (video mode — call the moonlit pane; holdScoop + TIMER, sim-safe).
 *   Every capture lights the COLD FRAME subway.
 * - SWARM: banked moths release as a timed multiball frenzy; lit-lamp
 *   hits pay jackpots (the jackpot keeps wandering).
 * - THE CENTURY BLOOM (wizard): FULL BED + a swarm + a cross-pollination;
 *   every lamp lit at once, scores doubled.
 * - NIGHT SHIFT: skill shot — soft plunge pays and banks a moth.
 */
export class GlasshouseLogic implements TableLogic {
  private now = 0;
  private entryAt = -Infinity;
  private exitAt = -Infinity;
  private galleryStep = 0;
  private lastGalleryAt = -Infinity;
  private litLanes = new Set<string>();
  private pollen = new Set<string>();
  private pollenFreshUntil = -Infinity;
  private lampIdx = 0;
  private lampWanderAt = 0;
  private moths = 0;
  private swarmReady = false;
  private swarmUntil = -Infinity;
  private swarmWasActive = false;
  private swarmed = false;
  private blooms = 0;
  private crossPollinated = false;
  private rungIdx = 0;
  private misterLit = false;
  private coldframeLit = false;
  private skillUsed = false;
  private vineFromMouth = false;
  centuryReady = false;
  private centuryUntil = -Infinity;
  private centuryWasActive = false;
  private swarmStartTotal = 0;
  private centuryStartTotal = 0;
  // LIGHTS OUT video mode (timer-driven; the scene is pure display)
  private loActive = false;
  private loCue = 0;
  private loCueAt = 0;
  private loHits = 0;
  private loCall: "left" | "right" | null = null;
  private loResults: (boolean | null)[] = [];
  private loPoints = 0;
  private panes: PaneState = {
    cue: 0, results: this.loResults, t: 0, every: rules.lightsOut.cueS, side: "left", call: null, was: null, moved: 0,
  };
  private loMovedAt = 0;

  constructor(private ctx: TableLogicCtx) {
    ctx.bus.on("sensor", ({ kind, id }) => {
      if (kind === "ramp-entry") this.galleryEnd("entry");
      else if (kind === "ramp-exit") this.galleryEnd("exit");
      else if (kind === "lane" && id?.startsWith("pol")) this.onPollen(id);
      else if (kind === "lane" && id?.startsWith("lamp")) this.onLampZone(id);
    });
    // the lamp zones are sensor-lane-mothA/B/C; map zone id -> lamp id
    ctx.bus.on("sensor", ({ kind, id }) => {
      if (kind === "lane" && (id === "mothA" || id === "mothB" || id === "mothC"))
        this.onLampZone("lamp" + id.slice(4));
    });
    ctx.bus.on("surface", ({ from, to, x }) => {
      if (to === "vine") this.vineFromMouth = x < 0.32;
      else if (from === "vine") {
        if (x > 0.52 && this.vineFromMouth) this.onVine();
        this.vineFromMouth = false;
      }
    });
    ctx.bus.on("bankComplete", () => this.onBloom());
  }

  get swarmActive(): boolean {
    return this.now < this.swarmUntil;
  }
  get centuryActive(): boolean {
    return this.now < this.centuryUntil;
  }

  /** What the music should be doing (polled by Game). */
  musicState(): MusicState {
    if (this.centuryActive) return "wizard";
    return this.swarmActive ? "multiball" : this.loActive ? "mode" : "main";
  }

  /** Blooms open and moths gathered. */
  intensity(): number {
    if (this.centuryReady) return 1;
    const swarm = this.swarmed ? 1 : this.moths / rules.lamps.mothsForSwarm;
    return (Math.min(1, this.blooms / rules.bloom.blooms) + Math.min(1, swarm)) * 0.45;
  }

  modeRemaining(): number {
    return Math.max(0, Math.max(this.centuryUntil, this.swarmUntil) - this.now);
  }

  update(dt: number): void {
    this.now += dt;
    // the lit lamp wanders (phototaxis) — paused during the wizard
    if (!this.centuryActive && this.now - this.lampWanderAt > rules.lamps.wanderS) {
      this.lampWanderAt = this.now;
      this.lampIdx = (this.lampIdx + 1) % LAMP_IDS.length;
    }
    if (this.swarmWasActive && !this.swarmActive) {
      this.swarmWasActive = false;
      if (!this.centuryActive) this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "swarmEnd" });
      this.ctx.push(
        this.ctx.scene("swarm-over", {
          caption: "SWARM SETTLES",
          sub: "SWARM TOTAL",
          value: this.ctx.scoring.total - this.swarmStartTotal,
        }),
        2,
      );
    }
    if (this.centuryWasActive && !this.centuryActive) {
      this.centuryWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "centuryEnd" });
      this.ctx.push(
        this.ctx.scene("century-over", {
          caption: "THE FLOWER CLOSES",
          sub: "CENTURY TOTAL",
          value: this.ctx.scoring.total - this.centuryStartTotal,
        }),
        2,
      );
    }
    // LIGHTS OUT cues run on a timer the logic owns (sims have no DMD)
    if (this.loActive && this.now - this.loCueAt > rules.lightsOut.cueS) this.loAdvance();
  }

  endBall(): void {
    this.skillUsed = false;
    this.galleryStep = 0;
    this.lastGalleryAt = -Infinity;
    this.entryAt = this.exitAt = -Infinity;
    this.pollenFreshUntil = -Infinity;
    this.vineFromMouth = false;
    if (this.loActive) this.loFinish(true); // releases the held scoop
    if (this.swarmActive) {
      this.swarmUntil = -Infinity;
      this.swarmWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "swarmEnd" });
    }
    if (this.centuryActive) {
      this.centuryUntil = -Infinity;
      this.centuryWasActive = false;
      this.ctx.scoring.eclipseFactor = 1;
      this.ctx.bus.emit("mode", { kind: "centuryEnd" });
    }
  }

  resetGame(): void {
    this.endBall();
    this.litLanes.clear();
    this.pollen.clear();
    this.moths = 0;
    this.blooms = 0;
    this.rungIdx = 0;
    this.swarmReady = false;
    this.swarmed = false;
    this.crossPollinated = false;
    this.misterLit = false;
    this.coldframeLit = false;
    this.centuryReady = false;
    this.lampIdx = 0;
  }

  /** M-O-T-H: completion pays and resets the wander clock. */
  onRollover(id: string): void {
    this.litLanes.add(id);
    if (this.litLanes.size === 4) {
      this.litLanes.clear();
      const points = this.ctx.scoring.award(rules.mothLanes.points, "M-O-T-H");
      this.lampWanderAt = this.now; // the moths regroup on the lit lamp
      this.ctx.sfx("awardBig");
      this.ctx.push(this.ctx.scene("moth", { caption: "M-O-T-H", value: points }), 2);
    }
  }

  /** LIGHTS OUT cue call rides the flippers; else classic lane change. */
  onFlipper(side: "left" | "right"): void {
    if (this.loActive) {
      this.loTurn(side);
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
    if (id.startsWith("lamp")) {
      if (this.centuryActive) return 0.95; // the whole house ablaze
      return LAMP_IDS[this.lampIdx] === id ? 0.85 : 0;
    }
    if (id === "mister") return this.misterLit ? 0.8 : 0;
    if (id === "coldframe") return this.coldframeLit ? 0.8 : 0;
    return 0;
  }

  kickerLit(id: string): boolean {
    if (id === "mister") return this.misterLit;
    if (id === "coldframe") return this.coldframeLit;
    return true; // the orchid is always live
  }

  /** NIGHT SHIFT: soft plunge peaking in the lane band. Once per ball. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "nightshift" || this.skillUsed) return;
    if (speed > rules.skill.maxSpeed) return;
    if (this.ctx.scoring.muted) return;
    this.skillUsed = true;
    const points = this.ctx.scoring.award(rules.skill.points, "NIGHT SHIFT");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    const swarmLit = this.countMoth();
    const passes = this.ctx.scene("night-shift", {
      caption: "NIGHT SHIFT",
      sub: this.swarmReady ? "" : this.mothCount(),
      value: points,
    });
    this.show(passes, swarmLit, 2);
  }

  onCapture(id: string): void {
    if (this.ctx.scoring.muted) return;
    if (id === "orchid") this.onOrchid();
    else if (id === "mister") {
      this.misterLit = false;
      this.ctx.push(this.ctx.scene("mister", { caption: "THE MISTER", sub: "BALL SAVED" }), 2);
    } else if (id === "coldframe") {
      this.coldframeLit = false;
      this.ctx.push(this.ctx.scene("coldframe", { caption: "COLD FRAME", sub: "ROUND THE BACK" }), 2);
    }
  }

  /** POLLEN COUNT: all four return lanes → multiplier + mister + window. */
  private onPollen(id: string): void {
    if (this.ctx.scoring.muted) return;
    this.pollen.add(id);
    if (this.pollen.size === POLLEN_IDS.length) {
      this.pollen.clear();
      if (this.ctx.scoring.multiplier < rules.pollen.maxMultiplier) this.ctx.scoring.multiplier++;
      this.misterLit = true;
      this.pollenFreshUntil = this.now + rules.pollen.freshS;
      this.ctx.sfx("multiplier");
      this.ctx.push(this.ctx.scene("pollen", { caption: "POLLEN COUNT", sub: `×${this.ctx.scoring.multiplier}` }), 2);
    }
  }

  /** A lamp zone hit: double at the lit lamp, and a moth banked. */
  private onLampZone(lampId: string): void {
    if (this.ctx.scoring.muted) return;
    const lit = this.centuryActive || LAMP_IDS[this.lampIdx] === lampId;
    if (!lit) {
      this.ctx.scoring.award(rules.lamps.points / 2, "DARK BED");
      return;
    }
    if (this.swarmActive) {
      const points = this.ctx.scoring.award(rules.swarm.jackpot, "SWARM JACKPOT");
      this.ctx.sfx("jackpot");
      this.ctx.push(this.ctx.scene("swarm-jackpot", { caption: "SWARM JACKPOT", value: points }), 2);
      return;
    }
    const points = this.ctx.scoring.award(rules.lamps.points * 2, "PHOTOTAXIS");
    this.ctx.sfx("award");
    const swarmLit = this.countMoth();
    const landed = this.ctx.scene("phototaxis", {
      caption: "PHOTOTAXIS",
      sub: this.swarmReady ? "" : this.mothCount(),
      value: points,
      marks: this.mothMarks(),
    });
    this.show(landed, swarmLit, swarmLit ? 2 : 1);
  }

  /** Count a moth in, and return the scene that says so, if there is news: a
   * scene pushed beside another would never be seen (see `show`). */
  private bankMoth(): DmdScene | undefined {
    this.moths++;
    if (this.moths >= rules.lamps.mothsForSwarm && !this.swarmReady && !this.swarmActive) {
      this.swarmReady = true;
      return this.ctx.scene("swarm-lit", { caption: "SWARM IS LIT", sub: "SHOOT THE ORCHID" });
    }
    if (this.swarmReady) return undefined;
    return this.ctx.scene("moth-count", { caption: this.mothCount(), marks: this.mothMarks() });
  }

  /** The same for a scene that gives the count itself: only a swarm that this
   * moth lights needs a picture of its own. */
  private countMoth(): DmdScene | undefined {
    const waiting = this.swarmReady;
    const news = this.bankMoth();
    return !waiting && this.swarmReady ? news : undefined;
  }

  private mothCount(): string {
    const { mothsForSwarm } = rules.lamps;
    return `MOTH ${Math.min(this.moths, mothsForSwarm)} OF ${mothsForSwarm}`;
  }

  private mothMarks(): boolean[] {
    return Array.from({ length: rules.lamps.mothsForSwarm }, (_, i) => i < this.moths);
  }

  /** Two scenes due at the same moment play one after the other. */
  private show(first: DmdScene, then: DmdScene | undefined, prio: number): void {
    this.ctx.push(then ? new SequenceScene([first, then]) : first, prio);
  }

  /** A completed west→east vine ride. */
  private onVine(): void {
    if (this.ctx.scoring.muted) return;
    if (this.now < this.pollenFreshUntil) {
      this.crossPollinated = true;
      this.pollenFreshUntil = -Infinity;
      this.ctx.sfx("awardBig");
      const points = this.ctx.scoring.award(rules.vine.crossPoints, "CROSS-POLLINATION");
      this.ctx.shake(0.004);
      const carried = this.ctx.scene("cross-pollination", { caption: "CROSS-POLLINATION", value: points });
      this.show(carried, this.checkReady(), 2);
    } else {
      this.ctx.sfx("rampComplete");
      const points = this.ctx.scoring.award(rules.vine.canopyPoints, "CANOPY");
      this.ctx.push(this.ctx.scene("canopy", { caption: "CANOPY", value: points }), 1);
    }
  }

  /** The 5-bank: a bloom opens; five = FULL BED. */
  private onBloom(): void {
    if (this.blooms < rules.bloom.blooms) this.blooms++;
    const { blooms } = rules.bloom;
    const full = this.blooms === blooms;
    // Scoring awards it, unless the machine is tilted
    const value = this.ctx.scoring.muted ? undefined : this.ctx.scoring.payout(rules.points.bankComplete);
    const opened = full
      ? this.ctx.scene("full-bed", { caption: "FULL BED", value })
      : this.ctx.scene("bloom", {
          caption: `BLOOM ${this.blooms} OF ${blooms}`,
          value,
          marks: Array.from({ length: blooms }, (_, i) => i < this.blooms),
        });
    this.show(opened, full ? this.checkReady() : undefined, 2);
  }

  private onOrchid(): void {
    this.coldframeLit = true;
    if (this.centuryReady && !this.centuryActive) {
      this.startCentury();
      return;
    }
    if (this.swarmReady) {
      this.startSwarm();
      return;
    }
    const R = rules.orchid.rungs[this.rungIdx];
    const topped = this.rungIdx === rules.orchid.rungs.length - 1;
    this.rungIdx = (this.rungIdx + 1) % rules.orchid.rungs.length;
    this.ctx.sfx("award");
    const points = this.ctx.scoring.award(R.points, R.name);
    this.ctx.scoring.bonusUnits += rules.orchid.bonusUnit;
    if (topped) this.startLightsOut(points);
    else this.ctx.push(this.ctx.scene(RUNG_SCENES[this.rungIdx - 1], { caption: R.name, value: points }), 2);
  }

  // ── LIGHTS OUT (video mode; TIMER-driven, the sims have no DMD) ──
  /** `points` is what the top rung paid: the same picture shows both. */
  private startLightsOut(points: number): void {
    this.loActive = true;
    this.loCue = 0;
    this.loHits = 0;
    this.loCall = null;
    this.loPoints = 0;
    this.loResults = Array.from({ length: rules.lightsOut.cues }, () => null);
    this.panes.was = null;
    this.loMovedAt = -Infinity;
    this.loCueAt = this.now;
    this.ctx.holdScoop?.("orchid", true);
    this.ctx.sfx("modeStart");
    this.ctx.push(
      // pure display: the timer and the outcomes are all below
      this.ctx.scene("lights-out-game", {
        caption: "LIGHTS OUT",
        sub: "CALL THE MOONLIT PANE",
        value: points,
        live: () => (this.loActive ? this.paneState() : undefined),
      }),
      3,
    );
  }

  private paneState(): PaneState {
    const { panes } = this;
    panes.cue = this.loCue;
    panes.results = this.loResults;
    panes.t = this.now - this.loCueAt;
    panes.side = this.loSide();
    panes.call = this.loCall;
    panes.moved = this.now - this.loMovedAt;
    return panes;
  }

  /** The moonlit pane alternates deterministically. */
  private loSide(): "left" | "right" {
    return this.loCue % 2 === 0 ? "left" : "right";
  }

  /** Change the call, and note when, so that the moth can be seen to fly. */
  private loTurn(call: "left" | "right" | null): void {
    if (call === this.loCall) return;
    this.panes.was = this.loCall;
    this.loCall = call;
    this.loMovedAt = this.now;
  }

  private loAdvance(): void {
    // a correct call pays
    const hit = this.loCall === this.loSide();
    this.loResults[this.loCue] = hit;
    if (hit) {
      this.loHits++;
      this.loPoints += this.ctx.scoring.award(rules.lightsOut.cuePoints, "MOONLIT PANE");
      this.ctx.sfx("hit");
    } else this.ctx.sfx("miss");
    this.loTurn(null);
    this.loCue++;
    this.loCueAt = this.now;
    if (this.loCue >= rules.lightsOut.cues) this.loFinish(false);
  }

  private loFinish(abandoned: boolean): void {
    if (!this.loActive) return;
    this.loActive = false;
    this.ctx.holdScoop?.("orchid", false);
    const all = this.loHits === rules.lightsOut.cues;
    const joins = all && rules.lightsOut.perfectMoth ? this.bankMoth() : undefined;
    if (abandoned) return;
    const tally = this.ctx.scene("panes", {
      caption: all ? "EVERY PANE CALLED" : `${this.loHits || "NO"} PANE${this.loHits === 1 ? "" : "S"} CALLED`,
      value: this.loPoints || undefined,
      marks: this.loResults,
    });
    this.show(tally, joins, 3); // as high as the game it follows
  }

  private startSwarm(): void {
    this.swarmReady = false;
    this.swarmed = true;
    this.moths = 0;
    this.swarmStartTotal = this.ctx.scoring.total;
    this.swarmUntil = this.now + rules.swarm.durationS;
    this.swarmWasActive = true;
    this.ctx.scoring.eclipseFactor = rules.swarm.scoreFactor;
    this.ctx.addBalls?.(rules.swarm.balls);
    this.ctx.bus.emit("mode", { kind: "swarmStart" });
    this.ctx.sfx("multiballStart");
    this.ctx.shake(0.005);
    const flies = this.ctx.scene("swarm", { caption: "THE SWARM", sub: `ALL SCORES ×${rules.swarm.scoreFactor}` });
    this.show(flies, this.checkReady(), 3);
  }

  /** Light the century if all is ready, and return the scene that says so. */
  private checkReady(): DmdScene | undefined {
    if (
      !this.centuryReady &&
      !this.centuryActive &&
      this.blooms >= rules.bloom.blooms &&
      this.swarmed &&
      this.crossPollinated
    ) {
      this.centuryReady = true;
      this.ctx.bus.emit("mode", { kind: "centuryReady" });
      this.ctx.sfx("lit");
      return this.ctx.scene("century-lit", { caption: "CENTURY IS LIT", sub: "SHOOT THE ORCHID" });
    }
    return undefined;
  }

  private startCentury(): void {
    this.centuryReady = false;
    this.blooms = 0;
    this.swarmed = false;
    this.crossPollinated = false;
    this.centuryStartTotal = this.ctx.scoring.total;
    this.centuryUntil = this.now + rules.century.durationS;
    this.centuryWasActive = true;
    this.ctx.scoring.eclipseFactor = rules.century.scoreFactor;
    this.ctx.bus.emit("mode", { kind: "centuryStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    this.ctx.push(this.ctx.scene("century", { caption: "CENTURY BLOOM", sub: `ALL SCORES ×${rules.century.scoreFactor}` }), 3);
  }

  private galleryEnd(end: "entry" | "exit"): void {
    const otherAt = end === "entry" ? this.exitAt : this.entryAt;
    if (this.now - otherAt < GALLERY_PAIR_WINDOW) {
      this.entryAt = this.exitAt = -Infinity;
      this.onGallery();
    } else if (end === "entry") {
      this.entryAt = this.now;
    } else {
      this.exitAt = this.now;
    }
  }

  private onGallery(): void {
    const combo = rules.galleryCombo;
    this.galleryStep =
      this.now - this.lastGalleryAt < combo.windowS
        ? Math.min(combo.maxStep, this.galleryStep + 1)
        : 1;
    this.lastGalleryAt = this.now;
    const factor = 2 ** (this.galleryStep - 1);
    this.ctx.sfx("combo");
    const caption = factor > 1 ? `GALLERY ×${factor}` : "THE GALLERY";
    const points = this.ctx.scoring.award(rules.points.orbit * factor, caption);
    if (!this.ctx.scoring.muted) this.ctx.push(this.ctx.scene("gallery", { caption, value: points }), 1);
  }

  /** Live ticker for the score readout (DMD pass). */
  dmdStatus(): string | undefined {
    if (this.centuryActive) return `CENTURY ${Math.ceil(this.centuryUntil - this.now)}`;
    if (this.centuryReady) return "SHOOT THE ORCHID";
    if (this.swarmActive) return `THE SWARM ${Math.ceil(this.swarmUntil - this.now)}`;
    const letters = ["M", "O", "T", "H"].map((c, i) => (this.litLanes.has(String(i + 1)) ? c : c.toLowerCase())).join("");
    return `${letters}  BLOOMS ${this.blooms}/${rules.bloom.blooms}`;
  }

  /** The running mode's countdown, for the display (same order as dmdStatus). */
  dmdMode(): DmdMode | undefined {
    if (this.centuryActive) {
      // every lamp is lit, and pays the jackpot if the swarm is still out
      const lamp = this.swarmActive ? rules.swarm.jackpot : rules.lamps.points * 2;
      return {
        title: "CENTURY BLOOM",
        left: this.centuryUntil - this.now,
        total: rules.century.durationS,
        value: this.ctx.scoring.payout(lamp),
        label: "ANY LAMP",
      };
    }
    if (this.centuryReady) return undefined; // the ticker says where to shoot
    if (this.swarmActive) {
      return {
        title: "THE SWARM",
        left: this.swarmUntil - this.now,
        total: rules.swarm.durationS,
        value: this.ctx.scoring.payout(rules.swarm.jackpot),
        label: "LIT LAMP",
      };
    }
    return undefined;
  }

  /** Both-flipper progress readout (DMD pass). */
  statusReport(): string[][] {
    const missing =
      `${this.blooms >= rules.bloom.blooms ? "" : "FULL BED "}${this.swarmed ? "" : "SWARM "}${this.crossPollinated ? "" : "POLLEN"}`.trim();
    return [
      [`BLOOMS ${this.blooms} OF ${rules.bloom.blooms}`, `MULTIPLIER X${this.ctx.scoring.multiplier}`],
      [
        this.swarmed ? "THE SWARM HAS FLOWN" : "RAISE THE SWARM",
        this.crossPollinated ? "POLLEN CARRIED" : "RIDE VINE TO CANOPY",
      ],
      this.centuryReady
        ? ["THE CENTURY BLOOM", "SHOOT THE ORCHID"]
        : ["FOR THE CENTURY", missing || "READY SOON"],
    ];
  }
}
