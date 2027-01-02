import type { MusicState, PartState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/ghostlight/rules.json";

type SetName = "bare" | "hall" | "wood" | "ballroom";
type Side = "left" | "right";

/** The acts in order: what stands, and what to shoot in it. */
const ACTS = [
  { set: "hall", act: "ACT ONE", name: "THE HALL", todo: "CLIMB THE STAIRS", shot: "STAIRS" },
  { set: "wood", act: "ACT TWO", name: "THE WOOD", todo: "SHOOT THE HOLLOW TREE", shot: "TREE" },
  { set: "ballroom", act: "ACT THREE", name: "THE BALLROOM", todo: "GO RIGHT ROUND", shot: "TURNS" },
] as const;

/** THE GET OUT strikes the play from its last set to its first. */
const STRIKES = [
  { set: "ballroom", todo: "WALTZ IT OUT", status: "STRIKE: ONE TURN" },
  { set: "wood", todo: "SHOOT THE TREE", status: "STRIKE: TREE" },
  { set: "hall", todo: "STAIRS OR DOOR", status: "STRIKE: STAIRS" },
  { set: "bare", todo: "TOUCH THE LAMP", status: "TOUCH THE LAMP" },
] as const;

/** The house by tiers: the bonus multiplier is how far up it is open. */
const TIERS = ["CLOSED", "STALLS", "CIRCLE", "BALCONY", "THE GODS", "FULL HOUSE"];

const DUE = {
  call: "CURTAIN CALL", go: "GO", curtain: "CURTAIN", getOut: "THE GET OUT", double: "DOUBLE ACT", dry: "DRY",
} as const;

const LANE_IDS = ["1", "2", "3"] as const;
const LETTERS = "CUE";

/** Where the understudy comes up: the mouth of the star trap. */
const TRAP = { x: 0.385, y: 0.68 };
const TRAP_V = { x: 0, y: -0.6 };
/** A rider leaving the stairs above and beyond this has climbed them (m). */
const STAIR_TOP = { x: 0.375, y: 0.35 };
/** One who stepped on below this came in at the foot. */
const STAIR_FOOT = 0.6;

/** DRY: the line in two halves, the word that rhymes and the one that does not. */
const PROMPTS = [
  ["THE HOUR IS LATE,", "DO SHUT THE ...", "GATE", "DOOR"],
  ["I HEARD A KNOCK,", "OR WAS IT THE ...", "CLOCK", "CAT"],
  ["A GUEST IN BLUE,", "INVITED BY ...", "WHO", "AUNT"],
  ["THE LAMP BURNS LOW", "AND I MUST ...", "GO", "STAY"],
  ["THE STAIRS ARE STEEP,", "THE HOUSE ...", "ASLEEP", "AWAKE"],
  ["ONE DANCE, NO MORE,", "AND MIND THE ...", "FLOOR", "STEP"],
  ["AN OWL, I SWEAR,", "SAT ON THAT ...", "CHAIR", "SOFA"],
  ["THE TREES ARE TALL,", "THE PATH IS ...", "SMALL", "LONG"],
  ["YOUR HAT, YOUR COAT,", "YOU MISSED THE ...", "BOAT", "BUS"],
  ["NO NAME, NO CARD,", "THE DOOR IS ...", "BARRED", "OPEN"],
  ["I POURED THE TEA", "FOR YOU AND ...", "ME", "HIM"],
  ["I TOLD THE FOX", "TO MIND THE ...", "CLOCKS", "TIME"],
] as const;
/** The side the right word is on, prompt by prompt. */
const PROMPT_SIDES = "LRRLRLLRRLLR";
/** How much of a prompt's time the first half of its line gets. */
const HALF_LINE = 0.45;

/** How far a set hangs above the stage before it comes in (m). */
const FLY = 0.5;
/** The old set leaves in this share of a change; Scenery fades it likewise. */
const OUT_SHARE = 1 / 3;
/** Seconds the light takes to follow the scene from one end to the other. */
const FADE_S = 0.6;
const DARK: Record<SetName, number> = { bare: 0.35, hall: 0.15, wood: 0.4, ballroom: 0 };
const DARK_CHANGE = 0.55;
const DARK_GET_OUT = 0.5;

/** The last end of a way that a ball passed, and if it has been through the
 * middle since. */
interface Passed {
  end: string;
  middle: boolean;
}

/** What the desk has for the next ball, first things first. */
type Due = "call" | "getOut" | "curtain" | "go" | "double" | "dry" | "rung";

const approach = (from: number, to: number, by: number): number => (from < to ? Math.min(to, from + by) : Math.max(to, from - by));

/** How high a set hangs at `u` (0 to 1) of its way in: it drops, lands and
 * hops once. */
function flyIn(u: number): number {
  if (u < 0.75) return -FLY * (1 - (u / 0.75) ** 2);
  return -0.035 * Math.sin((Math.PI * (u - 0.75)) / 0.25);
}

/**
 * Ghost Light (table 11): a ball crew puts on a play in an empty theatre, and
 * the middle of the table is the stage. Design truth: the table's BRIEF.md.
 *
 * - THE SHOW runs bare stage, fly lines, STANDBY, the prompt desk for GO, an
 *   act, its main shots, STANDBY, the desk for CURTAIN, bare stage. It only
 *   moves forward, and a lost ball costs none of it.
 * - THE CROSSOVER: laps behind the scenery. Three bring on DOUBLE ACT, two
 *   balls and a jackpot that grows while it is not taken.
 * - C-U-E opens the house (bonus X), lowers the iron and works a fly line.
 * - THE GHOST LIGHT saves one ball from the pit; THE IRON shuts the outlane.
 * - THE DESK pays the calls when no cue waits; the last call lights DRY.
 * - THE GET OUT, after the third curtain: strike the sets from last to first
 *   and touch the lamp. The play then begins again, harder.
 */
export class GhostlightLogic implements TableLogic {
  private now = 0;

  // ── the show ──
  private set: SetName = "bare";
  private from: SetName = "bare";
  private changeAt = -Infinity;
  /** The act being readied or played; 3 once all are done. */
  private act = 0;
  private again = false;
  private lines = 0;
  private shots = 0;
  private knocks = 0;
  private watched = new Set<string>();
  private watchingPaid = false;
  /** When the red cue lamp came on; null while it is off. */
  private standbyAt: number | null = 0;
  private goUntil = -Infinity;
  private curtains = 0;

  // ── shots still on the way ──
  /** Balls that came on to the stairs at the foot and have not left them. */
  private climbers = 0;
  /** Where each ball is on its way round the bandstand, and the crossover. */
  private waltz = new Map<number, Passed>();
  private wing = new Map<number, Passed>();
  private lastTurn = "";
  private lapStep = 0;
  private lapAt = -Infinity;
  private intervalUntil = -Infinity;

  // ── saves ──
  private burning = true;
  /** Until here it does not go out, whatever it catches. */
  private steadyUntil = -Infinity;
  private touches = 0;
  private ironUntil = -Infinity;
  private doorUntil = -Infinity;

  // ── C-U-E and the desk ──
  private letters = new Set<string>();
  private skillUsed = false;
  private rung = 0;
  private dryLit = false;
  /** The desk keeps the ball until here. */
  private heldUntil = -Infinity;
  /** ... on an extended hold, which has to be closed. */
  private holdOpen = false;

  // ── DRY ──
  private dryOn = false;
  /** The prompt being asked; they come round in order, game after game. */
  private prompt = -1;
  private dryAsked = 0;
  private dryRight = 0;
  private dryUntil = 0;
  private dryStage: "intro" | "first" | "second" | "answered" = "intro";

  // ── DOUBLE ACT ──
  private laps: number = rules.doubleAct.lapsAtStart;
  private doubleOn = false;
  private doubleUntil = -Infinity;
  private jackpot: number = rules.doubleAct.jackpot;
  private jackpots = 0;
  private doubleStartTotal = 0;

  // ── THE GET OUT ──
  private getOutReady = false;
  private getOutOn = false;
  private getOutLeft = 0;
  private strikeIdx = 0;
  private strikeKnocks = 0;
  private getOutStartTotal = 0;

  // ── the picture ──
  private dark = DARK.bare;
  private lineAt: Record<string, number> = { "1": -Infinity, "2": -Infinity, "3": -Infinity };
  private trapAt = -Infinity;
  private down = new Set<string>();
  private parts: Record<string, PartState> = {};

  constructor(private ctx: TableLogicCtx) {
    const { bus } = ctx;
    bus.on("sensor", ({ kind, id, ballId = 0 }) => {
      if (kind === "ramp-entry" || kind === "ramp-exit") this.onWing(kind, ballId);
      else if (kind === "rollover") this.wing.delete(ballId); // it fell in on its way over
      else if (kind !== "lane") return;
      else if (id === "over") this.middle(this.wing, ballId);
      else if (id === "waltz-top") this.middle(this.waltz, ballId);
      else if (id === "waltz-l" || id === "waltz-r") this.onWaltz(id, ballId);
      else if (id === "door") this.onKnock();
      else if (id === "stagedoor") this.onStageDoor();
    });
    bus.on("surface", ({ from, to, x, y }) => {
      if (to === "stair" && y > STAIR_FOOT) this.climbers++;
      else if (from === "stair" && this.climbers > 0) {
        this.climbers--;
        if (y < STAIR_TOP.y && x > STAIR_TOP.x && this.set === "hall") this.mainShot(rules.show.shotPoints[0], "STAIRS CLIMBED");
      }
    });
    bus.on("hit", ({ kind, id }) => {
      if (kind === "target") this.down.add(id); // whether it counts or not
      if (this.ctx.scoring.muted) return;
      if (kind === "target") {
        this.lineAt[id] = this.now;
        const all = this.down.size === LANE_IDS.length;
        this.show(1, ...(all ? this.paid("ALL THREE ROPES", this.ctx.scoring.payout(rules.points.bankComplete)) : []), ...this.workLine());
      } else if (kind === "bumper") {
        if (id === "ghost") this.onLamp();
        else this.onWatcher(id);
      }
    });
    // every ball comes on with the lamp lit, one the saver gives back too
    bus.on("ballSpawn", () => this.relight());
    bus.on("bankComplete", () => {
      this.down.clear();
      this.ctx.sfx("bank");
    });
  }

  // ───────────────────────── read only ─────────────────────────

  get standing(): boolean {
    return this.set !== "bare";
  }
  get standby(): boolean {
    return this.standbyAt !== null;
  }
  get changing(): boolean {
    return this.now < this.changeAt + rules.show.changeS;
  }
  get doubleActive(): boolean {
    return this.doubleOn;
  }
  get doubleReady(): boolean {
    return this.laps >= rules.doubleAct.lapsNeeded;
  }
  get getOutActive(): boolean {
    return this.getOutOn;
  }
  get dryActive(): boolean {
    return this.dryOn;
  }
  get ironDown(): boolean {
    return this.getOutOn || this.now < this.ironUntil;
  }
  get interval(): boolean {
    return this.now < this.intervalUntil;
  }

  /** Fly lines the act being readied needs. While a set stands, the next one. */
  private get linesNeeded(): number {
    const { linesNeeded, linesNeededAgain } = rules.show;
    const act = this.standing ? this.act + 1 : this.act;
    return act >= ACTS.length ? linesNeededAgain[0] : (this.again ? linesNeededAgain : linesNeeded)[act];
  }
  private get shotsNeeded(): number {
    return (this.again ? rules.show.shotsNeededAgain : rules.show.shotsNeeded)[Math.min(this.act, ACTS.length - 1)];
  }
  /** Seconds in which the desk still pays the act bonus twice, ON CUE. */
  private get cueLeft(): number {
    return this.standbyAt === null ? 0 : this.standbyAt + rules.show.onCueS - this.now;
  }
  /** Three jackpots in DOUBLE ACT: the desk pays the curtain call. */
  private get callDue(): boolean {
    return this.doubleOn && this.jackpots >= rules.doubleAct.jackpotsForCall;
  }
  /** One award for every ball in the desk, in this order. */
  private get due(): Due {
    if (this.doubleOn) return this.callDue ? "call" : "rung";
    if (this.getOutOn || this.dryOn) return "rung";
    if (this.standby) return this.standing ? "curtain" : "go";
    if (this.getOutReady) return "getOut";
    // neither starts while DOUBLE ACT's second ball is still about
    if ((this.ctx.liveBalls?.() ?? 1) > 1) return "rung";
    return this.doubleReady ? "double" : this.dryLit ? "dry" : "rung";
  }

  musicState(): MusicState {
    if (this.getOutOn) return "wizard";
    return this.doubleOn ? "multiball" : this.dryOn ? "mode" : "main";
  }

  /** One player of the pit band for every curtain. */
  intensity(): number {
    return Math.min(1, this.getOutReady ? 1 : this.curtains * 0.3);
  }

  modeRemaining(): number {
    if (this.getOutOn) return this.getOutLeft;
    return this.doubleOn ? Math.max(0, this.doubleUntil - this.now) : 0;
  }

  dmdMode(): DmdMode | undefined {
    const pay = (n: number) => this.ctx.scoring.payout(n);
    if (this.dryOn) {
      const { introS, prompts, promptS, promptValue } = rules.dry;
      const left = Math.max(0, this.dryUntil - this.now) + (prompts - this.dryAsked + (this.dryStage === "first" ? 1 - HALF_LINE : 0)) * promptS;
      return { title: "DRY", left, total: introS + prompts * promptS, value: pay(promptValue), label: "PROMPT" };
    }
    if (this.getOutOn) {
      const { maxS, strikes, lockUp } = rules.getOut;
      const last = this.strikeIdx >= strikes.length;
      return { title: "THE GET OUT", left: this.getOutLeft, total: maxS, value: pay(last ? lockUp : strikes[this.strikeIdx]), label: last ? "LOCK UP" : "STRIKE" };
    }
    if (this.doubleOn)
      return { title: "DOUBLE ACT", left: this.modeRemaining(), total: this.doubleTime, value: pay(this.jackpot), label: "JACKPOT" };
    return undefined;
  }

  private get doubleTime(): number {
    return this.ctx.addBalls ? rules.doubleAct.capS : rules.doubleAct.oneBallS;
  }

  dmdStatus(): string {
    let cue = "";
    for (let i = 0; i < LETTERS.length; i++) cue += this.letters.has(LANE_IDS[i]) ? LETTERS[i] : LETTERS[i].toLowerCase();
    return `${cue} ${this.todo()}`;
  }

  /** The one thing to shoot next. */
  private todo(): string {
    if (this.dryOn) return "PROMPT THE ACTOR";
    if (this.getOutOn) return STRIKES[this.strikeIdx].status;
    if (this.doubleOn) return this.callDue ? "HIT THE DESK" : `JACKPOT: ${this.standing ? ACTS[this.act].shot : "LAPS"}`;
    const { due } = this;
    if (due === "curtain" && this.cueLeft > 0) return `DESK PAYS ×${rules.show.onCueFactor}: ${Math.ceil(this.cueLeft)}`;
    if (due === "curtain" || due === "go") return "HIT THE DESK";
    if (due === "getOut") return "DESK: THE GET OUT";
    // what else is on offer takes turns with the show
    if (this.now % 4 > 2) {
      if (due === "double") return "DESK: DOUBLE ACT";
      if (due === "dry") return "DESK: DRY";
      if (this.interval) return "LAPS PAY DOUBLE";
    }
    if (!this.standing) return `LINES ${this.lines}/${this.linesNeeded}`;
    return `${ACTS[this.act].shot} ${this.shots}/${this.shotsNeeded}`;
  }

  statusReport(): string[][] {
    const { multiplier } = this.ctx.scoring;
    const act = this.act < ACTS.length ? ACTS[this.act].name : "THE PLAY IS DONE";
    return [
      [act, this.todo()],
      [TIERS[multiplier - 1], `BONUS ×${multiplier}`],
      ["DOUBLE ACT", this.doubleReady ? "LIT AT THE DESK" : `LAPS ${this.laps} OF ${rules.doubleAct.lapsNeeded}`],
      ["AT THE DESK", this.due === "rung" ? rules.desk.rungs[this.rung].name : DUE[this.due]],
      ["THE GHOST LIGHT", this.burning ? "SAVES ONE BALL" : this.standing ? "OUT TILL THE CURTAIN" : `${rules.ghostLight.relightHits - this.touches} TOUCHES TO LIGHT`],
    ];
  }

  laneLit(id: string): number {
    return this.letters.has(id) ? 0.6 : 0;
  }

  lamp(id: string): number {
    const pulse = 0.6 + 0.4 * Math.sin(this.now * 7);
    switch (id) {
      case "standby": return this.standby ? 1 : 0;
      case "go": return this.now < this.goUntil ? 1 : 0;
      case "ghost": return this.burning ? 0.9 : 0;
      case "iron": return this.ironDown && !this.ironBlink ? 0.9 : 0;
      case "desk": return this.due === "rung" ? 0.25 : pulse;
      case "lap-l":
      case "lap-r": return this.interval || (this.doubleOn && !this.standing) ? pulse : 0.3;
    }
    const n = Number(id.slice(-1));
    if (id.startsWith("line-")) return !this.down.has(String(n)) && this.wantLines ? pulse : 0;
    if (id.startsWith("double-")) return this.doubleReady || this.doubleOn ? pulse : this.laps >= n ? 0.8 : 0;
    if (id.startsWith("tier-")) return this.ctx.scoring.multiplier >= n ? 0.8 : 0;
    return 0;
  }

  /** The stage is set, and its main shot is the one to take. */
  private get playing(): boolean {
    return !this.changing && !this.dryOn && !this.standby;
  }
  /** The stage is bare and waiting for its ropes. */
  private get wantLines(): boolean {
    if (this.getOutOn) return false;
    return this.doubleOn || (!this.standing && !this.standby && !this.getOutReady);
  }
  private get ironBlink(): boolean {
    const left = this.ironUntil - this.now;
    return !this.getOutOn && left > 0 && left < rules.iron.warnS && left % 0.4 < 0.2;
  }

  // ───────────────────────── what the machine asks ─────────────────────────

  scene(): string {
    return this.set;
  }

  diverterBlade(id: string): string {
    if (id === "iron") return this.ironDown ? "down" : "up";
    return this.now < this.doorUntil ? "open" : "shut";
  }

  kickerLit(id: string): boolean {
    return id !== "pit" || (this.burning && !this.ctx.scoring.muted);
  }

  darkness(): number {
    return this.dark;
  }

  part(id: string): PartState | undefined {
    return this.parts[id];
  }

  // ───────────────────────── the clock ─────────────────────────

  update(dt: number): void {
    this.now += dt;
    if (this.dryOn && this.ctx.scoring.muted) this.endDry(true); // tilted: nobody can answer
    if (this.dryOn) this.updateDry();
    if (this.holdOpen && !this.dryOn && this.now >= this.heldUntil) this.letGo();
    if (this.getOutOn && !this.changing && this.now >= this.heldUntil) {
      this.getOutLeft -= dt;
      if (this.getOutLeft <= 0) this.endGetOut(false);
    }
    if (this.doubleOn) this.updateDouble();
    this.ctx.scoring.eclipseFactor = this.factor;
    this.animate(dt);
  }

  /** Modes never stack: the doubled ones cannot run together. */
  private get factor(): number {
    return this.getOutOn ? rules.getOut.scoreFactor : this.doubleOn ? rules.doubleAct.scoreFactor : 1;
  }

  endBall(): void {
    if (this.dryOn) this.endDry(true);
    if (this.holdOpen) this.letGo();
    if (this.getOutOn) this.endGetOut(false, true);
    if (this.doubleOn) this.endDouble(true);
    this.heldUntil = -Infinity;
    this.skillUsed = false;
    this.relight();
    this.steadyUntil = this.ironUntil = this.doorUntil = this.goUntil = this.intervalUntil = this.lapAt = -Infinity;
    this.lapStep = 0;
    this.wing.clear();
    this.waltz.clear();
    this.climbers = 0;
    this.ctx.scoring.eclipseFactor = 1;
  }

  resetGame(): void {
    this.endBall();
    this.fly("bare");
    this.act = this.lines = this.shots = this.knocks = this.curtains = 0;
    this.again = this.watchingPaid = this.getOutReady = this.dryLit = false;
    this.watched.clear();
    this.letters.clear();
    this.lastTurn = "";
    this.rung = 0;
    this.laps = rules.doubleAct.lapsAtStart;
    this.standbyAt = this.now; // the first desk shot of a game is always GO
  }

  // ───────────────────────── the show ─────────────────────────

  /** Scenes due at the same moment play one after another: pushed separately,
   * only the last would be seen. */
  private show(prio: number, ...scenes: DmdScene[]): void {
    if (scenes.length) this.ctx.push(scenes.length > 1 ? new SequenceScene(scenes) : scenes[0], prio);
  }

  /** What was won and what it paid, and then, if there is more to say, that. */
  private paid(caption: string, value: number, then?: string): DmdScene[] {
    const won = this.ctx.scene("award", { caption, value });
    return then ? [won, this.ctx.scene("award", { caption: then })] : [won];
  }

  /** Change the set. The hardware follows `scene()`. */
  private fly(to: SetName): void {
    if (to === this.set) return;
    this.from = this.set;
    this.set = to;
    this.changeAt = this.now;
    this.ctx.sfx("special");
  }

  private lightStandby(todo: string): DmdScene {
    this.standbyAt = this.now;
    this.ctx.sfx("lit");
    this.ctx.bus.emit("mode", { kind: "standby" });
    return this.ctx.scene("award", { caption: "STANDBY", sub: todo });
  }

  /** One fly line, by hand or by a cue: the act being readied comes nearer. */
  private workLine(): DmdScene[] {
    const scenes: DmdScene[] = [];
    if (this.doubleOn) scenes.push(...this.buildJackpot());
    const needed = this.linesNeeded;
    if (this.getOutOn || this.lines >= needed) return scenes;
    this.lines++;
    const next = ACTS[(this.standing ? this.act + 1 : this.act) % ACTS.length];
    scenes.push(this.ctx.scene("award", { caption: `FLY LINE ${this.lines} OF ${needed}`, sub: `FOR ${next.name}` }));
    return [...scenes, ...this.readyAct()];
  }

  /** The bare stage has its lines: STANDBY, unless something else is on. */
  private readyAct(): DmdScene[] {
    const wait = this.standing || this.standby || this.getOutReady || this.getOutOn || this.doubleOn;
    return wait || this.lines < this.linesNeeded ? [] : [this.lightStandby("HIT THE PROMPT DESK")];
  }

  private go(): void {
    const { set, act, name, todo } = ACTS[this.act];
    this.standbyAt = null;
    this.goUntil = this.now + rules.show.cueHoldS;
    this.lines = this.shots = this.knocks = 0;
    this.watched.clear();
    this.watchingPaid = false;
    this.lastTurn = "";
    this.hold(rules.show.cueHoldS);
    this.fly(set);
    this.iron(rules.iron.goS);
    this.ctx.scoring.award(rules.show.goPoints, "GO");
    this.ctx.sfx("modeStart");
    this.ctx.bus.emit("mode", { kind: "go" });
    this.show(
      2,
      this.ctx.scene("award", { caption: "GO", sub: name, loopS: 1.6 }),
      this.ctx.scene("award", { caption: act, sub: todo, loopS: 1.6 }),
    );
  }

  private curtain(): void {
    const { actBonus, onCueFactor, cueHoldS } = rules.show;
    const onCue = this.cueLeft > 0;
    const points = this.ctx.scoring.award(actBonus[this.act] * (onCue ? onCueFactor : 1), onCue ? "ON CUE" : "CURTAIN");
    this.standbyAt = null;
    this.hold(cueHoldS);
    this.fly("bare");
    this.act++;
    this.curtains++;
    this.relight();
    this.intervalUntil = this.now + cueHoldS + rules.crossover.intervalS;
    this.ctx.sfx("awardBig");
    this.ctx.bus.emit("mode", { kind: "curtain" });
    const scenes = [
      this.ctx.scene("award", { caption: "CURTAIN", sub: onCue ? "ON CUE. DOUBLE" : ACTS[this.act - 1].name }),
      ...this.paid("ACT BONUS", points),
    ];
    if (this.act >= ACTS.length) {
      this.getOutReady = true;
      this.ctx.bus.emit("mode", { kind: "getOutReady" });
      scenes.push(this.ctx.scene("award", { caption: "THE GET OUT", sub: "LIT AT THE DESK" }));
    } else {
      scenes.push(this.ctx.scene("award", { caption: "THE INTERVAL", sub: "LAPS PAY DOUBLE" }), ...this.readyAct());
    }
    this.show(2, ...scenes);
  }

  /** The shot an act is played with, or whatever stands in for it. */
  private mainShot(points: number, caption: string): void {
    if (this.ctx.scoring.muted) return;
    if (this.getOutOn) return this.strike();
    if (this.doubleOn) return this.payJackpot();
    const paid = this.ctx.scoring.award(points, caption);
    this.ctx.scoring.bonusUnits += rules.show.shotUnits;
    this.ctx.sfx("rampComplete");
    if (this.standby) return this.show(2, ...this.paid(caption, paid, "HIT THE PROMPT DESK"));
    this.shots++;
    const left = this.shotsNeeded - this.shots;
    const scenes = this.paid(caption, paid, left > 0 ? `${left} MORE FOR CURTAIN` : undefined);
    if (left <= 0) scenes.push(this.lightStandby("DESK FOR CURTAIN"));
    this.show(2, ...scenes);
  }

  /** THE HALL: three knocks at the front door bring a guest in by themselves. */
  private onKnock(): void {
    if (this.set !== "hall" || this.ctx.scoring.muted) return;
    const points = this.ctx.scoring.award(rules.show.knockPoints, "KNOCK");
    this.ctx.sfx("hit");
    if (this.getOutOn) {
      if (++this.strikeKnocks >= rules.getOut.knocksToStrike) this.strike();
      return;
    }
    if (++this.knocks >= rules.show.knocksPerGuest) {
      this.knocks = 0;
      this.mainShot(rules.show.shotPoints[0], "A GUEST COMES IN");
    } else this.show(1, ...this.paid(`KNOCK ${this.knocks} OF ${rules.show.knocksPerGuest}`, points));
  }

  /** THE WOOD: the owl, the fox and the hare, each once. */
  private onWatcher(id: string): void {
    if (this.set !== "wood" || this.watchingPaid || this.getOutOn || this.doubleOn) return;
    this.watched.add(id);
    if (this.watched.size < 3) return;
    this.watchingPaid = true;
    this.mainShot(rules.show.watchingPoints, "ALL THREE WATCHING");
  }

  /** THE BALLROOM: in at one side of the bandstand, round it, and out at the
   * other. */
  private onWaltz(id: string, ball: number): void {
    if (!this.passed(this.waltz, id, ball) || this.set !== "ballroom") return;
    const partners = this.lastTurn !== "" && this.lastTurn !== id;
    this.lastTurn = id;
    if (partners) this.mainShot(rules.show.changePartners, "CHANGE PARTNERS");
    else this.mainShot(rules.show.shotPoints[2], "A FULL TURN");
  }

  /** THE CROSSOVER: up one wing, over the top and down the other. */
  private onWing(end: string, ball: number): void {
    if (this.passed(this.wing, end, ball) && !this.ctx.scoring.muted) this.onLap();
  }

  private middle(way: Map<number, Passed>, ball: number): void {
    const was = way.get(ball);
    if (was) was.middle = true;
  }

  /** This ball is at one end of a way. Did it come right through from the other? */
  private passed(way: Map<number, Passed>, end: string, ball: number): boolean {
    const was = way.get(ball);
    way.set(ball, { end, middle: false });
    return was !== undefined && was.middle && was.end !== end;
  }

  private onLap(): void {
    const { windowS, maxStep, intervalFactor } = rules.crossover;
    this.lapStep = this.now - this.lapAt <= windowS ? Math.min(maxStep, this.lapStep + 1) : 1;
    this.lapAt = this.now;
    if (this.doubleOn && !this.standing) return this.payJackpot();
    const worth = rules.points.orbit * 2 ** (this.lapStep - 1) * (this.interval ? intervalFactor : 1);
    const points = this.ctx.scoring.award(worth, "CROSSOVER");
    this.ctx.sfx(this.lapStep > 1 ? "combo" : "award");
    const caption = this.lapStep > 1 ? `CROSSOVER ×${2 ** (this.lapStep - 1)}` : "CROSSOVER";
    if (this.doubleOn) return this.show(2, ...this.paid(caption, points), ...this.buildJackpot());
    if (this.getOutOn || this.doubleReady) return this.show(1, ...this.paid(caption, points));
    this.laps++;
    const { lapsNeeded } = rules.doubleAct;
    this.show(2, ...this.paid(caption, points, this.doubleReady ? "DOUBLE ACT IS LIT" : `LAP ${this.laps} OF ${lapsNeeded}`));
    if (this.doubleReady) {
      this.ctx.sfx("lit");
      this.ctx.bus.emit("mode", { kind: "doubleReady" });
    }
  }

  // ───────────────────────── saves ─────────────────────────

  private onLamp(): void {
    if (this.set !== "bare") return;
    if (this.getOutOn) {
      if (this.strikeIdx === STRIKES.length - 1) this.endGetOut(true);
      return;
    }
    if (this.burning || ++this.touches < rules.ghostLight.relightHits) return;
    this.relight();
    this.ctx.sfx("lit");
    this.show(1, this.ctx.scene("award", { caption: "THE LAMP IS LIT", sub: "IT SAVES ONE BALL" }));
  }

  private relight(): void {
    this.burning = true;
    this.touches = 0;
  }

  private iron(seconds: number): void {
    this.ironUntil = Math.max(this.ironUntil, this.now + seconds);
  }

  private onStageDoor(): void {
    this.doorUntil = this.now + rules.stageDoor.openS;
    this.iron(rules.iron.ballStartS);
  }

  // ───────────────────────── C-U-E and the book ─────────────────────────

  onRollover(id: string): void {
    this.show(2, ...this.lightLetter(id));
  }

  private lightLetter(id: string): DmdScene[] {
    const { scoring } = this.ctx;
    this.letters.add(id);
    this.ctx.sfx("letter");
    if (this.letters.size < LANE_IDS.length) return [];
    this.letters.clear();
    if (scoring.multiplier < rules.cue.maxMultiplier) scoring.multiplier++;
    const points = scoring.award(rules.cue.points, "C-U-E");
    this.iron(rules.iron.cueS);
    this.lineAt[LANE_IDS.find((l) => !this.down.has(l)) ?? "1"] = this.now;
    this.ctx.sfx("multiplier");
    return [
      ...this.paid("C-U-E", points, "THE IRON IS DOWN"),
      this.ctx.scene("award", { caption: TIERS[scoring.multiplier - 1], sub: `BONUS ×${scoring.multiplier}` }),
      ...this.workLine(),
    ];
  }

  onFlipper(side: Side): void {
    if (this.dryOn) return this.answer(side);
    if (!this.letters.size) return;
    const by = side === "left" ? LANE_IDS.length - 1 : 1;
    this.letters = new Set([...this.letters].map((id) => LANE_IDS[(LANE_IDS.indexOf(id as "1") + by) % LANE_IDS.length]));
  }

  /** SIGN IN: the first time the ball reaches the book decides it. */
  onSkillShot(_id: string, speed: number): void {
    if (this.skillUsed || this.ctx.scoring.muted) return;
    this.skillUsed = true;
    if (speed > rules.skill.maxSpeed) return;
    const points = this.ctx.scoring.award(rules.skill.points, "SIGN IN");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    const unlit = LANE_IDS.find((l) => !this.letters.has(l)) ?? "1";
    this.show(2, this.ctx.scene("skill", { caption: "SIGNED IN", value: points }), ...this.lightLetter(unlit));
  }

  // ───────────────────────── the prompt desk ─────────────────────────

  onCapture(id: string): void {
    if (this.ctx.scoring.muted) return;
    if (id === "pit") this.onPit();
    else if (id === "hollow") {
      this.trapAt = this.now;
      this.ctx.sfx("tunnel");
      if (this.set === "wood") this.mainShot(rules.show.shotPoints[1], "HOLLOW TREE");
    } else if (id === "desk") this.onDesk();
  }

  private onPit(): void {
    this.trapAt = this.now;
    this.burning = this.now < this.steadyUntil;
    this.touches = 0;
    this.ctx.sfx("saved");
    const saved = this.ctx.scene("saved", { caption: "THE LAMP SAVED IT" });
    if (this.burning) this.show(2, saved);
    else this.show(2, saved, this.ctx.scene("award", { caption: "THE LAMP IS OUT", sub: "RELIT AT THE CURTAIN" }));
  }

  private onDesk(): void {
    this.heldUntil = this.now + rules.desk.holdS;
    switch (this.due) {
      case "call": return this.curtainCall();
      case "go": return this.go();
      case "curtain": return this.curtain();
      case "getOut": return this.startGetOut();
      case "double": return this.startDouble();
      case "dry": return this.startDry();
      case "rung": return this.payCall();
    }
  }

  /** The calls backstage, one after another. The last one lights DRY. */
  private payCall(): void {
    const { rungs, bonusUnit } = rules.desk;
    const { name, points } = rungs[this.rung];
    this.rung = (this.rung + 1) % rungs.length;
    const paid = this.ctx.scoring.award(points, name);
    this.ctx.scoring.bonusUnits += bonusUnit;
    this.ctx.sfx("award");
    const call = this.paid(name, paid);
    if (this.rung !== 0 || this.dryLit) return this.show(2, ...call);
    this.dryLit = true;
    this.show(2, ...call, this.ctx.scene("award", { caption: "DRY IS LIT", sub: "DESK TO PROMPT" }));
  }

  /** Keep the ball in the desk for so long from now. */
  private hold(seconds: number): void {
    this.heldUntil = this.now + seconds;
    this.holdOpen = true;
    this.ctx.holdScoop?.("desk", true);
  }

  private letGo(): void {
    this.holdOpen = false;
    this.ctx.holdScoop?.("desk", false);
  }

  // ───────────────────────── DRY ─────────────────────────

  private startDry(): void {
    this.dryLit = false;
    this.dryOn = true;
    this.dryAsked = this.dryRight = 0;
    this.dryStage = "intro";
    this.dryUntil = this.now + rules.dry.introS;
    this.hold(Infinity); // until the last prompt: see updateDry
    this.ctx.sfx("modeStart");
    this.ctx.bus.emit("mode", { kind: "dryStart" });
    this.show(3, this.ctx.scene("award", { caption: "AN ACTOR IS DRY", sub: "FLIP FOR THE RHYME", loopS: rules.dry.introS }));
  }

  private updateDry(): void {
    if (this.now < this.dryUntil) return;
    const { promptS, prompts } = rules.dry;
    if (this.dryStage === "first") {
      this.dryStage = "second";
      this.dryUntil = this.now + promptS * (1 - HALF_LINE);
      return this.showLine(1);
    }
    if (this.dryStage === "second") return this.judge(false);
    if (this.dryAsked >= prompts) return this.endDry();
    this.dryAsked++;
    this.prompt = (this.prompt + 1) % PROMPTS.length;
    this.dryStage = "first";
    this.dryUntil = this.now + promptS * HALF_LINE;
    this.showLine(0);
  }

  private showLine(half: 0 | 1): void {
    const line = PROMPTS[this.prompt];
    const [l, r] = PROMPT_SIDES[this.prompt] === "L" ? [line[2], line[3]] : [line[3], line[2]];
    this.show(3, this.ctx.scene("award", { caption: line[half], sub: `${l}  OR  ${r}`, loopS: rules.dry.promptS }));
  }

  private answer(side: Side): void {
    if (this.dryStage !== "first" && this.dryStage !== "second") return;
    this.judge((PROMPT_SIDES[this.prompt] === "L") === (side === "left"));
  }

  private judge(right: boolean): void {
    this.dryStage = "answered";
    this.dryUntil = this.now + rules.dry.answerS;
    const word = PROMPTS[this.prompt][2];
    if (right) {
      this.dryRight++;
      const points = this.ctx.scoring.award(rules.dry.promptValue, "PROMPT");
      this.ctx.sfx("hit");
      this.show(3, ...this.paid(word, points));
    } else {
      this.ctx.sfx("miss");
      this.show(3, this.ctx.scene("award", { caption: `... ${word}`, sub: "A COUGH IN THE STALLS" }));
    }
  }

  private endDry(quiet = false): void {
    const { prompts, promptValue, perfect } = rules.dry;
    this.dryOn = false;
    this.heldUntil = this.now;
    this.letGo();
    this.ctx.bus.emit("mode", { kind: "dryEnd" });
    if (quiet) return;
    const all = this.dryRight === prompts;
    if (all) this.ctx.scoring.award(perfect, "WORD PERFECT");
    this.ctx.sfx(all ? "awardBig" : "modeEnd");
    const value = this.ctx.scoring.payout(this.dryRight * promptValue + (all ? perfect : 0));
    this.show(3, ...this.paid(all ? "WORD PERFECT" : `${this.dryRight} OF ${prompts} PROMPTS`, value, "THE PLAY GOES ON"));
  }

  // ───────────────────────── DOUBLE ACT ─────────────────────────

  private startDouble(): void {
    this.laps = 0;
    this.doubleOn = true;
    this.doubleUntil = this.now + this.doubleTime;
    this.jackpot = rules.doubleAct.jackpot;
    this.jackpots = 0;
    this.doubleStartTotal = this.ctx.scoring.total;
    this.ctx.scoring.eclipseFactor = this.factor;
    this.relight();
    this.steadyUntil = this.now + rules.doubleAct.lampS;
    this.springTrap();
    this.ctx.sfx("multiballStart");
    this.ctx.bus.emit("mode", { kind: "doubleStart" });
    this.show(
      2,
      this.ctx.scene("award", { caption: "DOUBLE ACT", sub: "ALL SCORES ×2" }),
      this.ctx.scene("award", { caption: "LAPS AND ROPES", sub: "BUILD THE JACKPOT" }),
    );
  }

  private springTrap(): void {
    this.trapAt = this.now;
    this.ctx.addBalls?.(rules.doubleAct.balls, TRAP, TRAP_V);
  }

  /** One ball is the end of it, except while the lamp is steady: then a ball
   * lost by any way, or while the pit had its hands full, comes back. */
  private updateDouble(): void {
    // the understudy counts as soon as it is asked for
    const alone = this.ctx.addBalls !== undefined && (this.ctx.liveBalls?.() ?? 1) < 2;
    const steady = this.now < this.steadyUntil && !this.ctx.scoring.muted;
    if (this.now >= this.doubleUntil || (alone && !steady)) return this.endDouble();
    if (!alone) return;
    this.springTrap();
    this.ctx.sfx("saved");
    this.show(2, this.ctx.scene("saved", { caption: "THE LAMP SAVED IT" }));
  }

  private buildJackpot(): DmdScene[] {
    const { jackpotStep, maxJackpot } = rules.doubleAct;
    this.jackpot = Math.min(maxJackpot, this.jackpot + jackpotStep);
    return this.paid("JACKPOT GROWS", this.ctx.scoring.payout(this.jackpot));
  }

  private payJackpot(): void {
    const points = this.ctx.scoring.award(this.jackpot, "JACKPOT");
    this.ctx.scoring.bonusUnits += rules.show.shotUnits;
    this.jackpot = rules.doubleAct.jackpot;
    this.jackpots++;
    this.ctx.sfx("jackpot");
    const scenes = [this.ctx.scene("jackpot", { caption: "JACKPOT", value: points })];
    if (this.callDue) scenes.push(this.ctx.scene("award", { caption: "CURTAIN CALL", sub: "LIT AT THE DESK" }));
    this.show(3, ...scenes);
  }

  private curtainCall(): void {
    this.jackpots = 0;
    const points = this.ctx.scoring.award(rules.doubleAct.curtainCall, "CURTAIN CALL");
    this.ctx.sfx("superJackpot");
    this.show(3, this.ctx.scene("jackpot", { caption: "CURTAIN CALL", value: points }));
  }

  private endDouble(quiet = false): void {
    this.doubleOn = false;
    this.doubleUntil = -Infinity;
    this.ctx.scoring.eclipseFactor = this.factor;
    this.ctx.bus.emit("mode", { kind: "doubleEnd" });
    const next = this.readyAct(); // ropes worked in the meantime
    if (quiet) return;
    this.ctx.sfx("modeEnd");
    this.show(2, ...this.paid("DOUBLE ACT TOTAL", this.ctx.scoring.total - this.doubleStartTotal), ...next);
  }

  // ───────────────────────── THE GET OUT ─────────────────────────

  private startGetOut(): void {
    this.getOutReady = false;
    this.getOutOn = true;
    this.getOutLeft = rules.getOut.startS;
    this.strikeIdx = this.strikeKnocks = 0;
    this.getOutStartTotal = this.ctx.scoring.total;
    this.ctx.scoring.eclipseFactor = this.factor;
    this.relight();
    this.intervalUntil = -Infinity;
    this.goUntil = this.now + rules.show.cueHoldS;
    this.hold(rules.show.cueHoldS);
    this.fly(STRIKES[0].set);
    this.ctx.sfx("wizardStart");
    this.ctx.bus.emit("mode", { kind: "getOutStart" });
    this.show(
      3,
      this.ctx.scene("award", { caption: "THE GET OUT", sub: "ALL SCORES ×2", loopS: 1.6 }),
      this.ctx.scene("award", { caption: "STRIKE THE SETS", sub: STRIKES[0].todo, loopS: 1.6 }),
    );
  }

  private strike(): void {
    const { strikes, strikeS, maxS } = rules.getOut;
    const points = this.ctx.scoring.award(strikes[this.strikeIdx], "STRUCK");
    this.getOutLeft = Math.min(maxS, this.getOutLeft + strikeS);
    this.strikeIdx++;
    this.strikeKnocks = 0;
    const next = STRIKES[this.strikeIdx];
    this.fly(next.set);
    this.waltz.clear();
    this.ctx.sfx("jackpot");
    this.show(3, this.ctx.scene("jackpot", { caption: "STRUCK", value: points }), this.ctx.scene("award", { caption: "ON THE LORRY", sub: next.todo }));
  }

  /** Locked up, or the lorry has gone. Either way it is Act One again. */
  private endGetOut(locked: boolean, quiet = false): void {
    const points = locked ? this.ctx.scoring.award(rules.getOut.lockUp, "LOCK UP") : 0;
    this.getOutOn = false;
    this.ctx.scoring.eclipseFactor = this.factor;
    this.again = true;
    this.act = this.shots = this.knocks = 0;
    this.fly("bare");
    this.ctx.bus.emit("mode", { kind: "getOutEnd" });
    const scenes = [
      locked
        ? this.ctx.scene("jackpot", { caption: "LOCK UP", value: points })
        : this.ctx.scene("award", { caption: "THE LORRY HAS GONE" }),
      ...this.paid("GET OUT TOTAL", this.ctx.scoring.total - this.getOutStartTotal),
      ...this.readyAct(),
    ];
    if (quiet) return;
    this.ctx.sfx(locked ? "superJackpot" : "modeEnd");
    this.show(3, ...scenes);
  }

  // ───────────────────────── the picture ─────────────────────────

  private pose(id: string, alpha: number, dy = 0): PartState {
    const p = (this.parts[id] ??= {});
    p.alpha = alpha;
    p.dy = dy;
    return p;
  }

  private animate(dt: number): void {
    const u = this.changing ? (this.now - this.changeAt) / rules.show.changeS : 1;
    const arriving = Math.max(0, (u - OUT_SHARE) / (1 - OUT_SHARE));
    const leaving = Math.min(1, u / OUT_SHARE);
    for (const { set } of STRIKES) {
      const dy = u >= 1 ? 0 : set === this.set ? flyIn(arriving) : set === this.from ? -FLY * leaving ** 2 : 0;
      this.pose(`set-${set}`, 1, set === "bare" ? 0 : dy);
      if (set === "hall") this.pose("hall-stairs", 1, dy);
      if (set !== "bare") this.pose(`spikes-${set}`, u < 1 && set === this.set ? 0.75 + 0.25 * Math.sin(this.now * 20) : 0.12);
    }
    const target = this.changing ? DARK_CHANGE : this.getOutOn ? DARK_GET_OUT : DARK[this.set];
    this.dark = approach(this.dark, target, dt / FADE_S);

    this.pose("ghost-lamp", this.burning ? 1 : 0);
    this.pose("pit", this.burning ? 1 : 0);
    this.pose("house", 1).level = (this.ctx.scoring.multiplier - 1) / (rules.cue.maxMultiplier - 1);
    // the lid of the star trap spins while somebody comes up through it
    this.pose("trap", 1).angle = Math.PI * 2 * Math.min(1, (this.now - this.trapAt) / 0.9);
    // a counterweight runs up its rail as its line is worked, and sinks back
    for (const id of LANE_IDS) {
      const t = this.now - this.lineAt[id];
      this.pose(`line-${id}`, 1, t < 0.4 ? (-0.07 * t) / 0.4 : t < 2 ? (-0.07 * (2 - t)) / 1.6 : 0);
    }

    const pulse = 0.8 + 0.2 * Math.sin(this.now * 7);
    const aim = (id: string, on: boolean) => this.pose(`aim-${id}`, on ? pulse : 0);
    const still = !this.changing && !this.dryOn;
    const act = this.playing;
    this.pose("sign-standby", this.standby ? pulse : 0);
    this.pose("sign-go", this.now < this.goUntil ? 1 : 0);
    aim("desk", this.due !== "rung");
    aim("stairs", act && this.set === "hall");
    aim("hollow", act && this.set === "wood");
    for (const side of ["l", "r"]) {
      aim(`waltz-${side}`, act && this.set === "ballroom");
      aim(`lap-${side}`, still && (this.interval || (this.doubleOn && !this.standing)));
    }
    aim("ghost", act && this.getOutOn && this.set === "bare");
    for (const id of LANE_IDS) aim(`line-${id}`, still && this.wantLines && !this.down.has(id));
  }
}
