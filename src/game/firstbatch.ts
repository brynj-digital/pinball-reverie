import type { MusicState, PartState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/firstbatch/rules.json";

type Side = "left" | "right";
type Zone = "raw" | "golden" | "burnt";

const BELTS = ["top", "line", "riser", "bench"] as const;
/** The riser leans this far uphill (rad); the master draws it lying flat. */
const RISER_ANGLE = -1.169;
/** The thermometer on the floor, foot to top (m). */
const GAUGE_M = 0.122;
/** Where the dough lies in the drawer, and how more of it tips out. */
const DRAWER = { x: 0.09, y: 0.466 };
const TIPPED = { x: 0.9, y: 0.09 };
/** The dozen drops from the roof on to the top belt. */
const ROOF = { x: 0.3, y: 0.05 };
const DROPPED = { x: -0.3, y: 0 };
/** A ball that leaves the step above here has left it at the top. */
const STEP_TOP_Y = 0.24;
/** Each line of the status has the display for this long (s). */
const PAGE_S = 3;

const LETTERS = ["D", "O", "U", "G", "H"];
/** How each take-out of the dough is greeted, in the order of rules.rise.balls. */
const PROVED = ["UNDERPROVED", "NICE RISE", "BEAUTIFUL", "OVERPROVED"];

const WANTS = ["loaves", "rings", "letters", "windows", "bell"] as const;
type Want = (typeof WANTS)[number];
type Tally = Record<Want, number>;
interface Order extends Partial<Tally> {
  points: number;
}
const ORDERS: Order[] = rules.orders;
const NOTHING: Tally = { loaves: 0, rings: 0, letters: 0, windows: 0, bell: 0 };

/** What an order still wants, in words: a shot each. */
const wantWords = (want: Want, n: number): string => {
  if (want === "loaves") return n === 1 ? "1 LOAF" : `${n} LOAVES`;
  if (want === "rings") return n === 1 ? "1 HOB HIT" : `${n} HOB HITS`;
  if (want === "bell") return "RING BELL";
  return n === 1 ? `1 ${want.slice(0, -1).toUpperCase()}` : `${n} ${want.toUpperCase()}`;
};
const ballWords = (n: number): string => `${n} BALLS`;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** One conveyor belt: how fast it runs, and how its picture lies. */
interface Run {
  speed: number;
  picture: PartState;
}

/**
 * The First Batch ruleset (table 12; design truth in the table's BRIEF.md),
 * values from the rules JSON:
 *
 * - THE BELTS run towards the side of the last flipper pressed: left takes the
 *   ball to the oven, right to the shop. The riser only climbs or stands still.
 * - HEAT: the four gas rings warm the oven, time and open windows cool it.
 * - BAKE: every ball in the oven is a loaf, raw, golden or burnt by the heat of
 *   that moment. Golden loaves climb a ladder and go on the rack.
 * - SELL: a ball through the shop sells the rack, double while STILL WARM, and
 *   fills the ORDERS from upstairs, each with an extra of its own.
 * - D-O-U-G-H: bonus multiplier, and lights the drawer.
 * - THE RISE: dough proves in the drawer while play goes on. The player picks
 *   the moment to take it out, for two, three or four balls.
 * - SMOKE ALARM: a burnt loaf sets every belt running fast until a window opens.
 * - EYES ON THE OVEN: every fifth golden loaf, a display game of three loaves.
 * - BAKER'S DOZEN (wizard): five orders, then the oven. Thirteen balls.
 * - Modes die with the ball; letters, rack, ladder, orders and dough stay.
 */
export class FirstBatchLogic implements TableLogic {
  private now = 0;
  /** The ball is on the field: it has been up the step since it was served. */
  private inPlay = false;
  /** A scoop has the ball until then. */
  private heldUntil = -Infinity;
  /** Scenes asked for since the last update, and how much they matter. */
  private due: { prio: number; scene: DmdScene }[] = [];

  // belts
  private side: Side = "right";
  private runs: Record<string, Run> = Object.fromEntries(
    BELTS.map((id) => [id, { speed: 0, picture: { angle: id === "riser" ? RISER_ANGLE : 0, scrollX: 0, alpha: 1 } }]),
  );

  // oven, rack and shop
  heat = rules.heat.start;
  private zoneWas: Zone = "golden";
  /** Golden loaves since the last EYES ON THE OVEN. */
  private rung = 0;
  rack = 0;
  /** Seconds the newest loaf is still warm. */
  private warmLeft = 0;
  private baked = { golden: 0, raw: 0, burnt: 0 };
  private alarmUntil = -Infinity;

  // orders
  orderIdx = 0;
  private got: Tally = { ...NOTHING };
  /** All five are done: the oven starts the wizard mode. */
  luckReady = false;
  private rounds = 0;

  // the rest of the table
  private letters = new Set<number>();
  /** As the targets stand: the machine closes them, not the rules. */
  private openWindows = new Set<string>();
  private runAt = -Infinity;
  private launchedAt = -Infinity;
  private skillUsed = false;
  /** Something other than the salt has been hit since the ball was served. */
  private touched = false;

  // the rise
  drawerLit = true;
  /** Golden loaves since the drawer was lit. */
  private loavesSinceLit = 0;
  proving = false;
  private proveS = 0;
  /** How far it had come at the last update. */
  private provedWas = 0;
  private tipAt = Infinity;
  private riseUntil = -Infinity;
  private riseOn = false;
  private jackpotLit = false;
  private jackpots = 0;
  /** More than one ball has been seen in the multiball now running. */
  private sawMany = false;
  /** The score when the mode now running began. */
  private totalBefore = 0;

  // eyes on the oven
  private eyesOn = false;
  private loaf = 0;
  private loafAt = 0;
  private judgedAt = -Infinity;
  /** What the display last told the player to do. */
  private called = "";
  private goodLoaves = 0;

  // baker's dozen
  private dozen: "off" | "intro" | "on" = "off";
  private dozenAt = 0;
  /** All thirteen have been out at once: the clock is running. */
  private full = false;
  private serveAt = 0;
  private replaceUntil = 0;
  private dozenUntil = 0;
  private sales = 0;
  private dozensSold = 0;
  private nextSaleAt = 0;

  /** What the moving parts of the picture are doing, kept up by `update`. */
  private pictures: Record<string, PartState> = {
    "arrow-left": { alpha: 0 },
    "arrow-right": { alpha: 1 },
    heat: { level: 0 },
    "band-hi": { dy: 0 },
    "band-lo": { dy: 0 },
    "oven-glow": { alpha: 0 },
    dough: { alpha: 0, level: 0 },
    smoke: { alpha: 0 },
  };

  constructor(private ctx: TableLogicCtx) {
    for (const id of BELTS) this.pictures[`belt-${id}`] = this.runs[id].picture;
    ctx.bus.on("ballSpawn", () => {
      this.side = "right";
      this.inPlay = false;
      this.touched = false;
      this.launchedAt = this.runAt = -Infinity;
    });
    ctx.bus.on("surface", ({ from, y }) => {
      if (from !== "step" || y > STEP_TOP_Y) return;
      this.launchedAt = this.now;
      this.enterPlay();
    });
    ctx.bus.on("hit", ({ kind, id }) => {
      this.enterPlay();
      this.touched = true;
      if (ctx.scoring.muted) return;
      if (kind === "bumper") this.onRing();
      else if (kind === "target") this.onWindow(id);
    });
    ctx.bus.on("bankComplete", () => this.onAllWindows());
    ctx.bus.on("spinnerTick", () => {
      if (this.warmLeft > 0) ctx.scoring.award(rules.points.spinnerTick * (rules.mixer.warmFactor - 1), "WARM MIXER");
    });
    ctx.bus.on("sensor", ({ kind, id }) => {
      if (kind === "drain" && this.live <= 1) this.inPlay = false; // on its way out: time stands still
      if (kind === "drain" || kind === "skill") return;
      this.enterPlay();
      this.touched = true;
      if (ctx.scoring.muted) return;
      if (kind === "ramp-entry") this.runAt = this.now;
      else if (kind === "ramp-exit") this.onBell("runAt");
      else if (kind === "lane" && id === "bell") this.onBell("launchedAt");
      else if (kind === "lane" && id === "shop") this.onShop();
    });
  }

  /** Balls in play; the simulators have one. */
  private get live(): number {
    return this.ctx.liveBalls?.() ?? 1;
  }
  get alarmOn(): boolean {
    return this.now < this.alarmUntil;
  }
  get riseActive(): boolean {
    return this.riseOn;
  }
  get eyesActive(): boolean {
    return this.eyesOn;
  }
  get dozenActive(): boolean {
    return this.dozen !== "off";
  }

  /** The golden band of the order now on the nail. */
  private get band(): number[] {
    return rules.heat.bands[Math.min(this.orderIdx, rules.heat.bands.length - 1)];
  }
  get zone(): Zone {
    const [lo, hi] = this.band;
    return this.heat < lo ? "raw" : this.heat > hi ? "burnt" : "golden";
  }

  update(dt: number): void {
    this.now += dt;
    if (this.ctx.scoring.muted) this.stopModes(); // tilted
    if (this.eyesOn) this.runEyes();
    if (this.dozen !== "off") this.runDozen();
    if (this.inPlay && !this.eyesOn && this.now >= this.heldUntil) this.passTime(dt);
    if (this.proving && !this.ctx.scoring.muted) this.prove();
    if (this.riseOn) this.runRise();
    if (this.alarmUntil > 0 && !this.alarmOn) this.smokeClears();
    this.ctx.scoring.eclipseFactor = this.dozen === "on" ? rules.dozen.scoreFactor : 1;
    this.sayZone();
    this.runBelts(dt);
    this.paint();
    this.flushScenes();
  }

  /** What time does to bread, while the ball is on the field and free. */
  private passTime(dt: number): void {
    if (!this.riseOn) this.heatBy(-rules.heat.coolPerS * dt);
    this.warmLeft = Math.max(0, this.warmLeft - dt);
    if (this.proving) this.proveS += dt;
  }

  /** The ball has come on to the field: show what is wanted upstairs. */
  private enterPlay(): void {
    if (this.inPlay) return;
    this.inPlay = true;
    if (!this.luckReady && this.dozen === "off") this.say(0, this.orderScene());
  }

  endBall(): void {
    this.stopModes();
    this.side = "right";
    this.inPlay = false;
    this.heldUntil = -Infinity;
    this.heat = rules.heat.start;
    this.warmLeft = 0;
    this.skillUsed = false;
    this.ctx.scoring.eclipseFactor = 1;
    this.due.length = 0;
  }

  /** Whatever is timed ends here without a word. The dough stays where it is. */
  private stopModes(): void {
    this.alarmUntil = -Infinity;
    this.tipAt = Infinity;
    this.riseOn = this.jackpotLit = false;
    if (this.eyesOn) this.endEyes();
    if (this.dozen !== "off") this.endDozen();
  }

  resetGame(): void {
    this.endBall();
    this.rung = this.rack = 0;
    this.baked = { golden: 0, raw: 0, burnt: 0 };
    this.orderIdx = this.rounds = 0;
    this.got = { ...NOTHING };
    this.luckReady = false;
    this.letters.clear();
    this.drawerLit = true;
    this.loavesSinceLit = 0;
    this.proving = false;
    this.zoneWas = this.zone;
  }

  // ─────────────── the display ───────────────

  /** Queue scenes for the end of this update. What is due at one moment plays
   * one after another, but only the news that matters most. */
  private say(prio: number, ...scenes: DmdScene[]): void {
    for (const scene of scenes) this.due.push({ prio, scene });
  }

  private flushScenes(): void {
    if (!this.due.length) return;
    const prio = Math.max(...this.due.map((d) => d.prio));
    const scenes = this.due.filter((d) => d.prio === prio).map((d) => d.scene);
    this.due.length = 0;
    this.ctx.push(scenes.length > 1 ? new SequenceScene(scenes) : scenes[0], prio);
  }

  private orderScene(): DmdScene {
    const wants = this.lacking().map(([want, n]) => wantWords(want, n));
    return this.ctx.scene("award", { caption: `ORDER ${this.orderIdx + 1}`, sub: wants.join(" ") });
  }

  /** The shot that helps most, a line at a time. */
  dmdStatus(): string | undefined {
    if (this.dozen !== "off") return "RIGHT SELLS: TO SHOP";
    if (this.eyesOn) return "FLIP WHEN GOLDEN";
    if (!this.inPlay && !this.skillUsed) return "PLUNGE SOFT FOR SALT";
    if (this.luckReady && !this.riseOn) return "LUCK LIT: SHOOT OVEN";
    if (this.warmLeft > 0 && this.rack > 0) return `WARM ${Math.ceil(this.warmLeft)}: SHOOT SHOP`;
    const pages = [this.nextShot()];
    for (const [want, n] of this.lacking()) pages.push(`ORDER ${this.orderIdx + 1}: ${wantWords(want, n)}`);
    if (this.proving) pages.push(`${ballWords(this.doughBalls())}: SHOOT DRAWER`);
    else if (this.drawerLit) pages.push("DRAWER LIT: SHOOT IT");
    else pages.push(`TOP LANES ${this.letterWord()}`);
    return pages[Math.floor(this.now / PAGE_S) % pages.length];
  }

  private nextShot(): string {
    const wanted = this.lacking().find(([want]) => want === "loaves")?.[1] ?? 0;
    if (this.rack > 0 && (this.rack >= wanted || this.rack === rules.oven.rackMax)) return `SELL ${this.rack}: SHOOT SHOP`;
    const heat = `HEAT ${Math.round(this.heat)}`;
    return { raw: `${heat}: HIT THE HOB`, golden: `${heat}: SHOOT OVEN`, burnt: `${heat}: OPEN WINDOW` }[this.zone];
  }

  /** D-O-U-G-H as the display shows it: small letters print unlit. */
  private letterWord(): string {
    return LETTERS.map((l, i) => (this.letters.has(i) ? l : l.toLowerCase())).join(" ");
  }

  dmdMode(): DmdMode | undefined {
    const { scoring } = this.ctx;
    if (this.dozen === "on") {
      const next = this.sales + 1;
      const luck = next === rules.dozen.luckAt;
      return {
        title: this.full ? "BAKER'S DOZEN" : `BALL ${this.live} OF ${rules.dozen.maxLive}`,
        left: this.full ? Math.max(0, this.dozenUntil - this.now) : rules.dozen.durationS,
        total: rules.dozen.durationS,
        value: scoring.payout(luck ? this.luckPoints() : rules.dozen.sale),
        label: luck ? "LUCK" : `SHOP ${next}`,
      };
    }
    if (this.riseOn) {
      const shot = this.jackpotLit ? "SHOP" : { raw: "HOB", golden: "OVEN", burnt: "WINDOW" }[this.zone];
      return {
        title: `RISE: ${shot}`,
        left: Math.max(0, this.riseUntil - this.now),
        total: rules.rise.durationS,
        value: scoring.payout(this.jackpotPoints()),
        label: "JACKPOT",
      };
    }
    if (this.alarmOn)
      return {
        title: "SMOKE ALARM",
        left: this.alarmUntil - this.now,
        total: rules.alarm.durationS,
        value: scoring.payout(rules.alarm.window),
        label: "WINDOW",
      };
    return undefined;
  }

  statusReport(): string[][] {
    if (this.dozen !== "off") return [["BAKER'S DOZEN", "SHOOT THE SHOP"]];
    const wants = this.lacking().map(([want, n]) => wantWords(want, n)).join(" ");
    const { golden, raw, burnt } = this.baked;
    return [
      this.luckReady ? ["ONE FOR LUCK", "SHOOT THE OVEN"] : [`ORDER ${this.orderIdx + 1} NEEDS`, wants],
      [`${wantWords("loaves", this.rack)} ON THE RACK`, `HEAT ${Math.round(this.heat)} OF 100`],
      [`GOLDEN ${golden}`, `RAW ${raw} BURNT ${burnt}`],
      this.proving
        ? ["DOUGH IN THE DRAWER", `${ballWords(this.doughBalls())} NOW`]
        : ["THE RISE", this.drawerLit ? "SHOOT THE DRAWER" : "SPELL D-O-U-G-H"],
    ];
  }

  // ─────────────── belts ───────────────

  onFlipper(side: Side): void {
    if (this.eyesOn) this.callLoaf();
    else this.side = side;
  }

  beltSpeed(id: string): number {
    return this.runs[id]?.speed ?? 0;
  }

  /** The speed this belt is on its way to (m/s). */
  private wanted(id: (typeof BELTS)[number]): number {
    if (this.ctx.scoring.muted) return 0;
    const speed = rules.belts[id] * (this.alarmOn ? rules.belts.alarmFactor : 1);
    if (this.side === "right") return speed;
    return id === "riser" ? 0 : -speed;
  }

  private runBelts(dt: number): void {
    const turn = rules.belts.easeMs2 * dt;
    for (const id of BELTS) {
      const run = this.runs[id];
      run.speed += clamp(this.wanted(id) - run.speed, -turn, turn);
      const { picture } = run;
      picture.alpha = Math.min(1, 0.35 + Math.abs(run.speed) * 4);
      // the chevrons point the way the belt runs, so the whole strip turns over
      if (id !== "riser" && run.speed !== 0) picture.angle = run.speed > 0 ? 0 : Math.PI;
      picture.scrollX! += Math.abs(run.speed) * dt;
    }
  }

  // ─────────────── heat and the oven ───────────────

  private heatBy(n: number): void {
    if (this.dozen === "off") this.heat = clamp(this.heat + n, 0, 100);
  }

  /** The heat has crossed into another band: say what to do about it. */
  private sayZone(): void {
    const { zone } = this;
    if (zone === this.zoneWas) return;
    this.zoneWas = zone;
    if (!this.inPlay || this.alarmOn || this.dozen !== "off") return;
    if (zone === "raw") this.say(0, this.ctx.scene("award", { caption: "TOO COOL", sub: "HIT THE HOB" }));
    else if (zone === "burnt") this.say(0, this.ctx.scene("award", { caption: "TOO HOT", sub: "OPEN A WINDOW" }));
    else this.say(0, this.ctx.scene("award", { caption: "GOLDEN HEAT", sub: "SHOOT THE OVEN" }));
  }

  private onRing(): void {
    this.heatBy(rules.heat.ring);
    this.fill("rings", 1);
  }

  /** Both stay shut while there are thirteen about, and the drawer while it
   * gives balls out. */
  kickerLit(id: string): boolean {
    return this.dozen === "off" && (id === "oven" || !this.riseOn);
  }

  onCapture(id: string): void {
    this.enterPlay();
    this.heldUntil = this.now + (id === "oven" ? rules.oven.holdS : rules.drawer.holdS);
    if (this.ctx.scoring.muted || this.eyesOn) return;
    if (id === "drawer") this.onDrawer();
    else if (this.luckReady && !this.riseOn) this.startDozen();
    else {
      if (this.proving) this.tipAt = Math.min(this.tipAt, this.now);
      this.bake();
    }
  }

  /** A ball in the oven is a loaf, and the heat decides what kind. */
  private bake(): void {
    const { zone } = this;
    this.heatBy(rules.heat.loaf);
    this.baked[zone]++;
    if (zone === "golden") this.bakeGolden();
    else if (zone === "raw") {
      const points = this.ctx.scoring.award(rules.oven.raw, "RAW LOAF");
      this.ctx.sfx("miss");
      this.say(2, this.ctx.scene("award", { caption: "RAW: TOO COOL", value: points }), this.ctx.scene("award", { caption: "HIT THE HOB" }));
    } else this.bakeBurnt();
  }

  private bakeGolden(): void {
    const { rungs } = rules.oven;
    this.rack = Math.min(rules.oven.rackMax, this.rack + 1);
    this.warmLeft = rules.sale.warmS;
    this.ctx.scoring.bonusUnits += rules.oven.goldenUnits;
    if (this.riseOn || this.tipAt <= this.now) this.jackpotLit = true;
    if (this.rung === rungs.length && !this.many()) {
      this.startEyes();
      return;
    }
    const R = rungs[Math.min(this.rung, rungs.length - 1)];
    this.rung = Math.min(rungs.length, this.rung + 1);
    const points = this.ctx.scoring.award(R.points, `GOLDEN ${R.name}`);
    this.ctx.sfx("award");
    this.say(2, this.ctx.scene("award", { caption: `GOLDEN ${R.name}`, value: points }));
    if (this.jackpotLit) this.say(2, this.ctx.scene("award", { caption: "JACKPOT LIT", sub: "SHOOT THE SHOP" }));
    else if (this.drawerLit && !this.proving && ++this.loavesSinceLit >= rules.rise.selfStartLoaf) this.startProve("oven");
    else this.say(2, this.ctx.scene("award", { caption: "STILL WARM", sub: "SHOOT THE SHOP" }));
  }

  private bakeBurnt(): void {
    const points = this.ctx.scoring.award(rules.oven.burnt, "BURNT LOAF");
    this.ctx.sfx("miss");
    this.say(2, this.ctx.scene("award", { caption: "BURNT: TOO HOT", value: points }));
    if (this.baked.burnt === rules.charcoal.burnt) {
      const charcoal = this.ctx.scoring.award(rules.charcoal.points, "CHARCOAL");
      this.ctx.sfx("awardBig");
      this.say(2, this.ctx.scene("award", { caption: "CHARCOAL", value: charcoal }));
    }
    if (this.many()) return;
    this.alarmUntil = this.now + rules.alarm.durationS;
    this.ctx.sfx("warning");
    this.say(2, this.ctx.scene("award", { caption: "SMOKE ALARM", sub: "OPEN A WINDOW" }));
  }

  /** More than one ball is about, or is about to be. */
  private many(): boolean {
    return this.riseOn || this.tipAt < Infinity || this.live > 1;
  }

  // ─────────────── windows and the smoke alarm ───────────────

  private onWindow(id: string): void {
    this.openWindows.add(id);
    if (this.alarmOn) {
      this.alarmUntil = -Infinity;
      this.heatBy(rules.alarm.heat);
      const points = this.ctx.scoring.award(rules.alarm.window, "ALARM STOPPED");
      this.ctx.sfx("awardBig");
      this.say(2, this.ctx.scene("award", { caption: "ALARM STOPPED", value: points }));
    } else if (this.dozen === "off") {
      this.heatBy(rules.heat.window);
      this.say(1, this.ctx.scene("award", { caption: "WINDOW OPEN", sub: `HEAT DOWN TO ${Math.round(this.heat)}` }));
    }
    this.fill("windows", 1);
  }

  private onAllWindows(): void {
    this.openWindows.clear();
    if (this.ctx.scoring.muted) return;
    // Scoring has paid this already
    this.say(2, this.ctx.scene("award", { caption: "ALL THREE WINDOWS", value: this.ctx.scoring.payout(rules.points.bankComplete) }));
    this.fill("windows", 3); // whichever were open before
  }

  /** Nobody opened a window in time. */
  private smokeClears(): void {
    this.alarmUntil = -Infinity;
    const [lo, hi] = this.band;
    this.heat = (lo + hi) / 2;
    this.zoneWas = this.zone;
    this.say(1, this.ctx.scene("award", { caption: "SMOKE CLEARS", sub: "SHOOT THE OVEN" }));
  }

  // ─────────────── the shop and the orders ───────────────

  private onShop(): void {
    if (this.dozen !== "off") {
      if (this.dozen === "on") this.sellOfDozen();
      return;
    }
    const { scoring } = this.ctx;
    const jackpot = this.riseOn && this.jackpotLit;
    if (jackpot) {
      const points = scoring.award(this.jackpotPoints(), "JACKPOT");
      this.jackpotLit = false;
      this.jackpots++;
      this.ctx.sfx("jackpot");
      this.say(3, this.ctx.scene("jackpot", { caption: "JACKPOT", value: points }));
    }
    if (this.rack === 0) {
      if (jackpot) return;
      const points = scoring.award(rules.sale.empty, "NOTHING TO SELL");
      if (!this.many()) this.say(1, this.ctx.scene("award", { caption: "BAKE FIRST", value: points }));
      return;
    }
    const sold = this.rack;
    const warm = this.warmLeft > 0;
    const points = scoring.award(sold * rules.sale.loaf * (warm ? rules.sale.warmFactor : 1), warm ? "SOLD WARM" : "SOLD");
    this.rack = 0;
    this.warmLeft = 0;
    this.ctx.sfx(warm ? "awardBig" : "award");
    const caption = `${warm ? "WARM: " : ""}${wantWords("loaves", sold)} SOLD`;
    this.say(2, this.ctx.scene("award", { caption, value: points }));
    this.fill("loaves", sold);
  }

  /** What the order on the nail still wants, loaves first. */
  private lacking(): [Want, number][] {
    const order = ORDERS[this.orderIdx];
    if (!order) return [];
    return WANTS.map((want): [Want, number] => [want, Math.max(0, (order[want] ?? 0) - this.got[want])]).filter(([, n]) => n > 0);
  }

  /** Something an order may have asked for. */
  private fill(want: Want, n: number): void {
    const order = ORDERS[this.orderIdx];
    if (!order || this.dozen !== "off") return;
    this.got[want] += n;
    if (this.lacking().length) return;
    const points = this.ctx.scoring.award(order.points * (this.rounds ? rules.ordersAgainFactor : 1), `ORDER ${this.orderIdx + 1}`);
    this.ctx.sfx("awardBig");
    this.say(2, this.ctx.scene("award", { caption: `ORDER ${this.orderIdx + 1} DONE`, value: points }));
    this.orderIdx++;
    this.got = { ...NOTHING };
    this.zoneWas = this.zone; // the band has moved, the heat has not
    if (ORDERS[this.orderIdx]) {
      this.say(2, this.orderScene());
      return;
    }
    this.luckReady = true;
    this.ctx.bus.emit("mode", { kind: "dozenReady" });
    this.ctx.sfx("lit");
    this.say(2, this.ctx.scene("award", { caption: "ONE FOR LUCK", sub: "SHOOT THE OVEN" }));
  }

  // ─────────────── letters, bell, salt ───────────────

  /** A ball over a letter already lit lights the nearest one that is not, the
   * left of two as near: every ball up there counts, except in the wizard mode. */
  onRollover(id: string): void {
    if (this.dozen !== "off") return;
    const at = Number(id) - 1;
    const unlit = LETTERS.map((_, i) => i).filter((i) => !this.letters.has(i));
    this.lightLetter(unlit.reduce((best, i) => (Math.abs(i - at) < Math.abs(best - at) ? i : best)));
  }

  private lightLetter(i: number): void {
    const { scoring } = this.ctx;
    this.letters.add(i);
    this.fill("letters", 1);
    if (this.letters.size < LETTERS.length) {
      this.say(1, this.ctx.scene("award", { caption: this.letterWord() }));
      return;
    }
    this.letters.clear();
    if (scoring.multiplier < rules.dough.maxMultiplier) scoring.multiplier++;
    const points = scoring.award(rules.dough.points, "D-O-U-G-H");
    this.drawerLit = true;
    this.loavesSinceLit = 0;
    this.ctx.sfx("multiplier");
    this.say(
      2,
      this.ctx.scene("award", { caption: "D-O-U-G-H", value: points }),
      this.ctx.scene("award", { caption: `BONUS ×${scoring.multiplier}`, sub: "DRAWER IS LIT" }),
    );
  }

  laneLit(id: string): number {
    return this.letters.has(Number(id) - 1) ? 0.8 : 0;
  }

  /** The bell rings for a ball up the run, or for a strong launch. */
  private onBell(since: "runAt" | "launchedAt"): void {
    const rung = this.now - this[since] < rules.bell.runS;
    this[since] = -Infinity;
    if (!rung) return;
    const points = this.ctx.scoring.award(rules.bell.points, "SHOP BELL");
    this.ctx.sfx("combo");
    this.say(1, this.ctx.scene("award", { caption: "SHOP BELL", value: points }));
    this.fill("bell", 1);
  }

  /** A PINCH OF SALT: a plunge soft enough to land on the sill, before the ball
   * has touched anything else. */
  onSkillShot(id: string, speed: number): void {
    if (id !== "pinch" || this.skillUsed || this.touched || this.ctx.scoring.muted) return;
    this.skillUsed = true;
    const { scoring } = this.ctx;
    if (speed > rules.skill.maxSpeed) {
      const points = scoring.award(rules.skill.tooSalty, "TOO SALTY");
      this.say(1, this.ctx.scene("award", { caption: "TOO SALTY", value: points }));
      return;
    }
    const points = scoring.award(rules.skill.points, "PINCH OF SALT");
    scoring.bonusUnits += rules.skill.bonusUnit;
    this.ctx.sfx("skillShot");
    this.say(2, this.ctx.scene("skill", { caption: "PINCH OF SALT", value: points }));
    this.lightLetter(LETTERS.findIndex((_, i) => !this.letters.has(i)));
  }

  // ─────────────── the drawer and THE RISE ───────────────

  private onDrawer(): void {
    if (this.proving) {
      // the ball that hit it has to be out of the way first
      if (this.tipAt === Infinity) this.tipAt = this.heldUntil + rules.rise.tipS;
      return;
    }
    if (this.drawerLit && !this.riseOn) {
      this.startProve("drawer");
      return;
    }
    const points = this.ctx.scoring.award(rules.drawer.empty, "EMPTY DRAWER");
    this.say(1, this.ctx.scene("award", { caption: "EMPTY DRAWER", value: points }));
  }

  /** Which of rules.rise.balls the dough has come to. */
  private proved(): number {
    const { niceS, beautifulS, overS } = rules.rise;
    return [niceS, beautifulS, overS].filter((s) => this.proveS >= s).length;
  }

  private doughBalls(): number {
    return rules.rise.balls[this.proved()];
  }

  /** The ball this scoop holds goes in the drawer as dough, and another is
   * served. Without locks (the simulators) the scoop just gives it back. */
  private startProve(scoop: "oven" | "drawer"): void {
    this.drawerLit = false;
    this.loavesSinceLit = 0;
    this.proving = true;
    this.proveS = 0;
    this.ctx.lockBall?.(scoop, DRAWER);
    this.ctx.bus.emit("mode", { kind: "proveStart" });
    this.ctx.sfx("modeStart");
    this.say(
      2,
      this.ctx.scene("award", { caption: "DOUGH IN DRAWER", sub: "LET IT RISE" }),
      this.ctx.scene("award", { caption: "WAIT FOR MORE", sub: "THEN SHOOT DRAWER" }),
    );
  }

  private prove(): void {
    const was = this.provedWas;
    const step = (this.provedWas = this.proved());
    if (this.now >= this.tipAt || step === 3) {
      this.tipOut();
      return;
    }
    if (step > was) {
      this.ctx.sfx("lit");
      this.say(1, this.ctx.scene("award", { caption: `${ballWords(this.doughBalls())} NOW`, sub: "SHOOT DRAWER OR OVEN" }));
    }
  }

  /** The dough comes out, and goes on as balls. */
  private tipOut(): void {
    const step = this.proved();
    const balls = rules.rise.balls[step];
    this.proving = false;
    this.provedWas = 0;
    this.tipAt = Infinity;
    this.ctx.releaseLocks?.();
    const more = balls - this.live;
    if (more > 0) this.ctx.addBalls?.(more, DRAWER, TIPPED);
    this.alarmUntil = -Infinity;
    this.riseOn = true;
    this.riseUntil = this.now + rules.rise.durationS;
    this.jackpots = 0;
    this.sawMany = false;
    this.totalBefore = this.ctx.scoring.total;
    this.ctx.bus.emit("mode", { kind: "riseStart" });
    this.ctx.sfx("multiballStart");
    this.ctx.shake(0.005);
    this.say(
      3,
      this.ctx.scene("award", { caption: PROVED[step], sub: `THE RISE: ${ballWords(balls)}` }),
      this.jackpotLit
        ? this.ctx.scene("award", { caption: "JACKPOT LIT", sub: "SHOOT THE SHOP" })
        : this.ctx.scene("award", { caption: "BAKE THEN SELL", sub: "FOR THE JACKPOT" }),
    );
  }

  private jackpotPoints(): number {
    return rules.rise.jackpot + this.jackpots * rules.rise.jackpotStep;
  }

  private runRise(): void {
    if (this.now < this.riseUntil && !this.downToOne()) return;
    this.riseOn = this.jackpotLit = false;
    this.ctx.bus.emit("mode", { kind: "riseEnd" });
    this.ctx.sfx("modeEnd");
    this.say(3, this.ctx.scene("award", { caption: "RISE TOTAL", value: this.ctx.scoring.total - this.totalBefore }));
  }

  /** There were more balls than this in the mode now running. */
  private downToOne(): boolean {
    if (this.live > 1) this.sawMany = true;
    return this.sawMany && this.live <= 1;
  }

  // ─────────────── EYES ON THE OVEN (display video mode) ───────────────
  // Three loaves brown one after another behind the glass. Press either flipper
  // while the one in front is golden. The timer ends it, never the display.

  private startEyes(): void {
    this.rung = 0;
    this.eyesOn = true;
    this.goodLoaves = 0;
    this.putIn(0, this.now + rules.eyes.introS);
    this.totalBefore = this.ctx.scoring.total;
    this.ctx.holdScoop?.("oven", true);
    this.ctx.bus.emit("mode", { kind: "eyesStart" });
    this.ctx.sfx("modeStart");
    this.say(3, this.ctx.scene("award", { caption: "EYES ON THE OVEN", sub: "FLIP WHEN GOLDEN", loopS: rules.eyes.introS }));
  }

  /** This loaf is the one in front from then on. */
  private putIn(loaf: number, at: number): void {
    this.loaf = loaf;
    this.loafAt = at;
    this.judgedAt = -Infinity;
    this.called = "";
  }

  /** Seconds the loaf in front has been in. */
  private get loafS(): number {
    return this.now - this.loafAt;
  }

  private runEyes(): void {
    const { eyes } = rules;
    if (this.judgedAt >= 0) {
      if (this.now - this.judgedAt < eyes.betweenS) return;
      if (this.loaf + 1 === eyes.golden.length) {
        this.finishEyes();
        return;
      }
      this.putIn(this.loaf + 1, this.now);
    }
    if (this.loafS < 0) return;
    const [from, to] = eyes.golden[this.loaf];
    if (this.loafS > to) {
      this.judge(false, "TOO LATE");
      return;
    }
    const call = this.loafS < from ? "WAIT" : "FLIP NOW";
    if (call === this.called) return;
    this.called = call;
    if (call === "WAIT") this.say(3, this.ctx.scene("award", { caption: `LOAF ${this.loaf + 1}`, sub: call, loopS: eyes.loafS }));
    else {
      this.ctx.sfx("tick");
      this.say(3, this.ctx.scene("award", { caption: "GOLDEN", sub: call, loopS: eyes.loafS }));
    }
  }

  private callLoaf(): void {
    if (this.judgedAt >= 0 || this.loafS < 0) return;
    const [from, to] = rules.eyes.golden[this.loaf];
    this.judge(this.loafS >= from && this.loafS <= to, this.loafS < from ? "TOO SOON" : "TOO LATE");
  }

  private judge(good: boolean, fault: string): void {
    this.judgedAt = this.now;
    this.ctx.sfx(good ? "hit" : "miss");
    if (!good) {
      this.say(3, this.ctx.scene("award", { caption: fault, loopS: rules.eyes.betweenS }));
      return;
    }
    this.goodLoaves++;
    const points = this.ctx.scoring.award(rules.eyes.loafValue, "TIMED LOAF");
    this.say(3, this.ctx.scene("award", { caption: "PERFECTLY BAKED", value: points, loopS: rules.eyes.betweenS }));
  }

  private finishEyes(): void {
    if (this.goodLoaves === rules.eyes.golden.length) {
      const points = this.ctx.scoring.award(rules.eyes.perfect, "ALL THREE GOLDEN");
      this.ctx.sfx("awardBig");
      this.say(3, this.ctx.scene("award", { caption: "ALL THREE GOLDEN", value: points }));
    }
    this.say(3, this.ctx.scene("award", { caption: "OVEN TOTAL", value: this.ctx.scoring.total - this.totalBefore }));
    this.endEyes();
  }

  private endEyes(): void {
    this.eyesOn = false;
    this.ctx.holdScoop?.("oven", false);
    this.ctx.bus.emit("mode", { kind: "eyesEnd" });
  }

  /** How brown the loaf in front is, on the scale of the gauge. */
  private browning(): number {
    const [lo, hi] = this.band;
    const [from, to] = rules.eyes.golden[Math.min(this.loaf, rules.eyes.golden.length - 1)];
    const s = clamp((this.judgedAt >= 0 ? this.judgedAt : this.now) - this.loafAt, 0, rules.eyes.loafS);
    if (s < from) return (s / from) * lo;
    return s < to ? lo + ((s - from) / (to - from)) * (hi - lo) : hi + ((s - to) / (rules.eyes.loafS - to)) * (100 - hi);
  }

  // ─────────────── BAKER'S DOZEN (wizard) ───────────────

  private startDozen(): void {
    this.luckReady = false;
    this.alarmUntil = -Infinity;
    this.tipAt = Infinity;
    this.dozen = "intro";
    this.heldUntil = this.dozenAt = this.now + rules.dozen.introS;
    this.ctx.holdScoop?.("oven", true);
    this.ctx.bus.emit("mode", { kind: "dozenStart" });
    this.ctx.sfx("wizardStart");
    this.ctx.shake(0.006);
    this.say(
      3,
      this.ctx.scene("award", { caption: "A DOZEN LOAVES", sub: "TWELVE", loopS: rules.dozen.introS * 0.55 }),
      this.ctx.scene("award", { caption: "AND ONE FOR LUCK", sub: "THIRTEEN", loopS: rules.dozen.introS * 0.45 }),
      this.ctx.scene("award", { caption: "BAKER'S DOZEN", sub: "KEEP THE BELTS RIGHT" }),
    );
  }

  private runDozen(): void {
    if (this.dozen === "intro") {
      if (this.now < this.dozenAt) return;
      this.dozen = "on";
      this.ctx.holdScoop?.("oven", false);
      if (this.proving) this.ctx.releaseLocks?.(); // whatever is in the drawer is one of them
      this.proving = false;
      this.full = false;
      this.serveAt = this.nextSaleAt = this.now;
      this.rack = this.sales = this.dozensSold = 0;
      this.sawMany = false;
      this.totalBefore = this.ctx.scoring.total;
    }
    this.serveDozen();
    const last = this.downToOne() && this.now >= this.replaceUntil;
    if (this.full && (last || this.now >= this.dozenUntil)) this.finishDozen();
  }

  /** One ball at a time from the roof until thirteen are out at once, which
   * starts the clock, and for a while after that whenever one is lost. */
  private serveDozen(): void {
    const { addBalls } = this.ctx;
    const { serveS, maxLive, fullByS, replaceS, durationS } = rules.dozen;
    const many = this.live >= maxLive;
    if (!this.full && (many || !addBalls || this.now >= this.dozenAt + fullByS)) {
      this.full = true;
      this.replaceUntil = this.now + replaceS;
      this.dozenUntil = this.now + durationS;
    }
    if (many) this.serveAt = this.now + serveS;
    if (this.now < this.serveAt || (this.full && this.now >= this.replaceUntil)) return;
    this.serveAt = this.now + serveS;
    addBalls?.(1, ROOF, DROPPED);
  }

  private luckPoints(): number {
    return this.dozensSold ? rules.dozen.luckAgain : rules.dozen.luck;
  }

  /** A ball through the shop: the till does one loaf at a time. */
  private sellOfDozen(): void {
    if (this.now < this.nextSaleAt) return;
    this.nextSaleAt = this.now + rules.dozen.saleGapS;
    this.sales++;
    if (this.sales < rules.dozen.luckAt) {
      const points = this.ctx.scoring.award(rules.dozen.sale, `LOAF ${this.sales} OF 13`);
      this.ctx.sfx("award");
      this.say(1, this.ctx.scene("award", { caption: `LOAF ${this.sales} OF 13`, value: points, loopS: 1 }));
      return;
    }
    const points = this.ctx.scoring.award(this.luckPoints(), "ONE FOR LUCK");
    this.sales = 0;
    this.dozensSold++;
    this.ctx.sfx("superJackpot");
    this.ctx.shake(0.006);
    this.say(3, this.ctx.scene("jackpot", { caption: "ONE FOR LUCK", value: points }));
  }

  private finishDozen(): void {
    this.endDozen();
    this.ctx.sfx("modeEnd");
    this.say(3, this.ctx.scene("award", { caption: "DOZEN TOTAL", value: this.ctx.scoring.total - this.totalBefore }), this.orderScene());
  }

  /** Orders begin again from the first. Balls still rolling stay in play. */
  private endDozen(): void {
    if (this.dozen === "intro") this.ctx.holdScoop?.("oven", false);
    this.dozen = "off";
    this.rounds++;
    this.orderIdx = 0;
    this.got = { ...NOTHING };
    this.heat = rules.heat.start;
    this.zoneWas = this.zone;
    this.ctx.bus.emit("mode", { kind: "dozenEnd" });
  }

  // ─────────────── lamps, picture and music ───────────────

  private blink(perS: number): number {
    return (this.now * perS) % 1 < 0.5 ? 1 : 0.1;
  }

  lamp(id: string): number {
    const [name, nth] = id.split("-");
    const n = Number(nth);
    const calm = this.dozen === "off" && !this.eyesOn;
    const wants = (want: Want): boolean => this.lacking().some(([w]) => w === want);
    switch (name) {
      case "belt": return nth === this.side ? 1 : 0;
      case "hob": return !calm ? 0 : this.zone === "raw" ? 1 : wants("rings") ? 0.6 : 0;
      case "window":
        if (!calm || this.openWindows.has(nth)) return 0;
        return this.alarmOn ? this.blink(4) : this.zone === "burnt" ? 1 : wants("windows") ? 0.7 : 0;
      case "drawer": return !calm || this.riseOn ? 0 : this.proving ? this.blink(this.proved() + 1) : this.drawerLit ? 0.8 : 0;
      case "oven": return calm && this.zone === "golden" && (this.riseOn || this.rack < rules.oven.rackMax) ? 1 : 0;
      case "luck": return this.luckReady && !this.riseOn ? this.blink(3) : 0;
      case "shop":
        if (this.dozen === "on" || this.jackpotLit) return this.blink(3);
        return !this.rack ? 0 : this.warmLeft > 0 ? this.blink(2) : 0.9;
      case "bell": return wants("bell") ? this.blink(2) : 0;
      case "alarm": return this.alarmOn ? this.blink(5) : 0;
      case "rack": return this.rack >= n ? 1 : 0;
      case "order": return n <= this.orderIdx ? 1 : n === this.orderIdx + 1 && calm ? 0.4 * this.blink(1) : 0;
      case "bonus": return this.ctx.scoring.multiplier >= n ? 1 : 0;
    }
    return 0;
  }

  part(id: string): PartState | undefined {
    return this.pictures[id];
  }

  private paint(): void {
    const P = this.pictures;
    P["arrow-left"].alpha = this.side === "left" ? 1 : 0;
    P["arrow-right"].alpha = this.side === "right" ? 1 : 0;
    const [lo, hi] = this.band;
    P["band-lo"].dy = (-lo / 100) * GAUGE_M;
    P["band-hi"].dy = (-hi / 100) * GAUGE_M;
    const shown = this.eyesOn ? this.browning() : this.heat;
    P.heat.level = shown / 100;
    P["oven-glow"].alpha = 0.1 + 0.9 * (shown / 100) * (shown > hi ? 0.75 + 0.25 * Math.sin(this.now * 20) : 1);
    P.dough.alpha = this.proving ? 1 : 0;
    P.dough.level = clamp(0.25 + (0.75 * this.proveS) / rules.rise.overS, 0, 1);
    P.smoke.alpha = this.alarmOn ? 0.18 + 0.1 * Math.sin(this.now * 3) : 0;
  }

  musicState(): MusicState {
    if (this.dozen !== "off") return "wizard";
    if (this.riseOn) return "multiball";
    return this.alarmOn || this.proving || this.eyesOn ? "mode" : "main";
  }

  intensity(): number {
    return this.heat / 100;
  }

  modeRemaining(): number {
    return this.dmdMode()?.left ?? 0;
  }
}
