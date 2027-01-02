import type { MusicState, PartState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import rules from "../../design/tables/sandglass/rules.json";

/** An end of the glass. Each has its own pair of bats, drain and pan. */
type End = "noon" | "night";
const GOODS = ["glass", "water", "copper"] as const;
/** What noon makes and midnight buys, each by one shot at either end. */
type Good = (typeof GOODS)[number];

/** N-O-O-N by rollover: the two Os have a twin at the other end. The last N is
 * the neck itself, which is a lip sensor and not a rollover. */
const LETTER_OF: Record<string, number> = { "1": 0, "2": 1, "5": 1, "3": 2, "6": 2 };
const NECK_LETTER = 3;
const LETTERS = ["N", "O", "O", "N"];

/** The shot that makes each good, and the one that sells it. */
const MADE_AT: Record<Good, string> = { glass: "KILN", water: "WELL", copper: "ROAD" };
const SOLD_AT: Record<Good, string> = { glass: "LAMPS", water: "URN", copper: "BELL" };
const BUYER: Record<Good, string> = { glass: "THE LAMPWRIGHT", water: "THE TEA SELLER", copper: "THE BELLFOUNDER" };

/** Where MARKET NIGHT's extra balls come from: the neck, for the left bat, and
 * the urn, for the right one. */
const STALLS = [
  { at: { x: 0.262, y: 0.64 }, v: { x: -0.1, y: -0.5 } },
  { at: { x: 0.15, y: 0.47 }, v: { x: 0.3, y: -0.4 } },
];
const CUPS = ["LEFT", "MIDDLE", "RIGHT"];
/** The cup game from its first card to its last. */
const CUPS_S = rules.cups.rounds.reduce((s, r) => s + r.showS + r.swaps * r.swapS + r.pickS + rules.cups.resultS, rules.cups.introS);
/** How long each line of a changing readout stays up. */
const LINE_S = 2.4;
/** And about how long a scene of ours has the display. */
const SCENE_S = 1.5;
/** Height of the painted gauge (m), and of the sand that its marks stand for. */
const GAUGE_H = 0.22;
/** How fast the falling thread of sand runs (m/s). */
const STREAM_SPEED = 0.14;

const none = (): Record<Good, number> => ({ glass: 0, water: 0, copper: 0 });
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/**
 * The Sandglass (table 10; design truth in the table's BRIEF.md), values from
 * the rules JSON:
 *
 * - SAND IS TIME: everything hit at noon adds grains; at midnight one grain a
 *   second runs out.
 * - THE TURN: with enough sand, a ball that reaches the pivot turns the whole
 *   glass over. Gravity eases from 1 to -nightGravity while the ball is held.
 *   From ball two the first turn of a game is free (THE FIRST SHIFT).
 * - THREE WAYS HOME: the sand runs out, a shot back through the neck (HOME), or
 *   the far drain. The first two complete a day, and days are the bonus X.
 * - THE PAN: catches a lost ball, free round every turn, for grains at midnight.
 * - GOODS: made at noon, sold at midnight on a ladder that starts again every
 *   night. All three buyers served is MARKET NIGHT, a multiball.
 * - THE WELL's ladder lights THE CUP GAME (video mode) at the urn.
 * - N-O-O-N pays, adds sand and lights THE AWNING, the outlane's kickback.
 * - THE LONG DAY (wizard): days, a market and a cup game; then every trip
 *   through the neck against gravity turns the glass.
 * - Running modes die with the ball; letters, goods, sales, days and the well's
 *   ladder keep from ball to ball.
 */
export class SandglassLogic implements TableLogic {
  private now = 0;
  // the glass: where it is going to (or stands), and how it is getting there
  private end: End = "noon";
  private from = 1;
  private turnAt = -Infinity;
  private easeS = 1;
  /** A ball is held still somewhere until then: no sand runs. */
  private heldUntil = -Infinity;
  /** The same for the pivot, where the whole town holds its breath. */
  private breathUntil = -Infinity;
  /** A ball has been down to this end since the glass stood this way up. */
  private been = false;
  /** The side of the neck each ball was last seen on, by ball. */
  private lips = new Map<number, End>();
  /** And the last ball to come that way: the one the pivot catches next. */
  private lastLip: End = "noon";
  /** The end of the road each ball was last seen at. */
  private roads = new Map<number, End>();
  // sand
  private sand = 0;
  private spent = 0;
  private ticks = 0;
  // balls and turns
  private ball = 0;
  private newBall = true;
  private turns = 0;
  private days = 0;
  // the pan
  private panUntil = -Infinity;
  private panSpent = false;
  // letters and the awning
  private letters = [false, false, false, false];
  private awningLit = true;
  private skillSeen = false;
  // goods
  private held = new Set<Good>();
  private sales = none();
  private rung = 0;
  private wellRung = 0;
  private wellAt = -Infinity;
  private urnAt = -Infinity;
  // market night
  private marketUntil = -Infinity;
  private market = false;
  private marketTotal = 0;
  private marketsHeld = 0;
  private stall = 0;
  /** Buyers still to pay a jackpot; empty, the neck pays the super. */
  private wanted = new Set<Good>();
  // the cup game
  private cupLit = false;
  private cups = false;
  private cupsUntil = 0;
  /** What is still to happen in it, and when. */
  private cupCues: { at: number; run: () => void }[] = [];
  /** The cup to pick, while the question stands. */
  private answer: number | null = null;
  private cupsWon = 0;
  private seed = 1;
  // the long day: what it still needs, and how it is going
  private daysDone = 0;
  private marketDone = false;
  private cupsDone = false;
  private long = false;
  private longUntil = -Infinity;
  private longTotal = 0;
  private crossings = 0;
  private movedAt = 0;
  private warned = 0;
  // what is lit at the neck, what of it the display has not said yet, and
  // when it will have finished with everything else
  private neckLit = "";
  private unsaid = "";
  private quietAt = -Infinity;
  private parts: Record<string, Required<Pick<PartState, "alpha" | "dy" | "angle" | "level" | "scrollY">>> = {};

  constructor(private ctx: TableLogicCtx) {
    for (const id of ["sand-noon", "sand-night", "stream", "gauge", "price", "gear", "bats-night", "bats-noon"])
      this.parts[id] = { alpha: 1, dy: 0, angle: 0, level: 1, scrollY: 0 };
    ctx.bus.on("ballSpawn", () => this.onServe());
    ctx.bus.on("launch", () => (this.quietAt = this.now));
    ctx.bus.on("sensor", ({ kind, id, ballId }) => {
      if (kind === "lane") this.onLane(id, ballId ?? 0);
      else if (kind === "target") this.onLamp();
      else if (kind === "rollover" && id === "1") this.onRoad(ballId ?? 0);
    });
    ctx.bus.on("spinnerTick", () => {
      if (this.earning && ++this.ticks % rules.sand.ticksPerGrain === 0) this.earn(1);
    });
    ctx.bus.on("hit", ({ kind }) => {
      if (kind === "bumper") this.earn(rules.sand.bumper);
      else if (kind === "target") this.earn(rules.sand.target);
    });
    ctx.bus.on("bankComplete", () => this.onKiln());
  }

  // ─────────────── the glass ───────────────

  /** Which way is down, polled by the engine. */
  gravity(): number {
    const to = this.end === "noon" ? 1 : -rules.turn.nightGravity;
    const u = clamp01((this.now - this.turnAt) / this.easeS);
    return this.from + (to - this.from) * u * u * (3 - 2 * u);
  }

  /** The caps change as a turn begins, so they follow where the glass is
   * going, not where gravity still points. */
  diverterBlade(): string {
    return this.end;
  }

  private get turning(): boolean {
    return this.now < this.turnAt + this.easeS || this.now < this.breathUntil;
  }

  /** How far over the glass is: 0 at noon, 1 at midnight. */
  private get over(): number {
    return clamp01((1 - this.gravity()) / (1 + rules.turn.nightGravity));
  }

  private turnTo(end: End, easeS: number, holdS = 0): void {
    this.from = this.gravity();
    this.end = end;
    this.turnAt = this.now;
    this.easeS = easeS;
    this.breathUntil = this.now + holdS;
    this.panUntil = this.now + Math.max(easeS, holdS) + rules.pan.freeS;
    this.panSpent = false;
    this.been = false;
    if (end === "night") {
      this.spent = 0;
      this.rung = 0;
    }
  }

  /** Straight back to noon, as the engine serves every ball. */
  private upright(): void {
    this.end = "noon";
    this.from = 1;
    this.turnAt = this.breathUntil = this.heldUntil = this.panUntil = -Infinity;
    this.been = false;
    this.lips.clear();
    this.roads.clear();
  }

  private get firstShift(): boolean {
    return this.turns === 0 && this.ball >= rules.turn.freeFromBall;
  }

  private get price(): number {
    const list = rules.turn.price;
    return list[Math.min(this.turns, list.length - 1)];
  }

  private get turnLit(): boolean {
    if (this.end !== "noon" || this.turning || this.long || this.ctx.scoring.muted) return false;
    if (this.firstShift) return true;
    return this.been && !this.ctx.saverActive?.() && (this.sand >= this.price || this.longReady);
  }

  private get homeLit(): boolean {
    if (this.end !== "night" || this.turning || this.long || this.market || this.cups || this.ctx.scoring.muted) return false;
    return this.been && (this.sand <= rules.home.litBelow || this.longReady);
  }

  /** A ball reached the pivot with the turn lit. */
  private onTurn(): void {
    if (this.longReady) {
      this.startLong("night");
      return;
    }
    if (this.firstShift) this.sand = Math.max(this.sand, rules.turn.freeGrains);
    this.turns++;
    const byHand = this.lastLip === "noon"; // up off the bats, not down from the far end
    const points = this.ctx.scoring.award(byHand ? rules.turn.byHand : rules.turn.byFall, "TURN");
    this.turnTo("night", rules.turn.easeS, rules.turn.holdS);
    this.ctx.sfx("lift");
    this.show(
      3,
      this.ctx.scene("award", { caption: byHand ? "TURNED BY HAND" : "THE GLASS TURNS", value: points, loopS: 1.2 }),
      this.ctx.scene("award", { caption: "UP IS DOWN", sub: "YOUR BATS ARE UP TOP", loopS: 1.8 }),
    );
  }

  private onHome(): void {
    if (this.longReady) {
      this.startLong("noon");
      return;
    }
    const grains = Math.ceil(this.sand);
    const points = this.ctx.scoring.award(rules.home.points + rules.home.perSecond * grains, "LAST GRAINS");
    this.turnTo("noon", rules.turn.easeS, rules.turn.holdS);
    this.sand = 0;
    this.ctx.sfx("lift");
    const home = this.ctx.scene("award", { caption: "HOME: LAST GRAINS", value: points, loopS: 1.4 });
    this.show(3, home, ...this.completeDay());
  }

  private onSandOut(): void {
    this.sand = 0;
    this.turnTo("noon", rules.turn.easeS);
    this.ctx.sfx("modeEnd");
    this.show(2, this.ctx.scene("award", { caption: "THE SAND IS OUT", sub: "FALLING HOME", loopS: 1.2 }), ...this.completeDay());
  }

  private completeDay(): DmdScene[] {
    if (this.ctx.scoring.muted) return [];
    this.days++;
    this.daysDone++;
    this.ctx.scoring.multiplier = this.dayMultiplier;
    this.ctx.sfx("multiplier");
    const day = this.ctx.scene("award", { caption: `DAY ${this.days} DONE`, sub: `ALL SCORES ×${this.dayMultiplier}` });
    return [day, ...this.sayLongReady()];
  }

  private get dayMultiplier(): number {
    return Math.min(rules.days.maxMultiplier, this.days + 1);
  }

  // ─────────────── sand ───────────────

  /** Only noon makes sand, and only while the glass stands still. */
  private get earning(): boolean {
    return this.end === "noon" && !this.turning && !this.long && !this.ctx.scoring.muted;
  }

  private earn(grains: number): void {
    if (this.earning) this.addSand(grains);
  }

  private addSand(grains: number): void {
    this.sand = Math.min(rules.sand.cap, this.sand + grains);
  }

  private get sandRuns(): boolean {
    return this.end === "night" && !this.turning && this.now >= this.heldUntil && !this.market && !this.cups && !this.long;
  }

  // ─────────────── the field ───────────────

  private onServe(): void {
    this.stopModes();
    const late = this.end === "night";
    this.upright();
    if (this.newBall) {
      this.newBall = false;
      this.ball++;
      this.sand = Math.max(rules.sand.start, Math.min(rules.sand.carryMax, this.sand));
    } else if (late) this.sand = Math.min(rules.sand.carryMax, this.sand);
    this.ctx.scoring.multiplier = this.dayMultiplier;
    this.quietAt = Infinity; // the machine has the display until the launch
  }

  /** Running modes die with the ball, and are not there for the next one. */
  private stopModes(): void {
    if (this.cups) this.stopCups();
    if (this.market) this.endMarket();
    if (this.long) this.endLong();
  }

  private onLane(id: string | undefined, ball: number): void {
    if (id === "roadnoon" || id === "roadnight") {
      const at: End = id === "roadnoon" ? "noon" : "night";
      this.roads.set(ball, at);
      if (at === this.end) this.been = true;
      return;
    }
    const lip: End = id === "lipnoon" ? "noon" : "night";
    const from = this.lips.get(ball);
    this.lips.set(ball, lip);
    this.lastLip = lip;
    if (lip === "noon") this.show(2, ...this.letter(NECK_LETTER));
    if (lip === this.end) this.been = true;
    // up through the neck, as the ball sees it: off the bats and out at the far side
    else if (from === this.end && !this.turning) this.onCrossing();
  }

  /** The ball passed the letter in the middle of the road. */
  private onRoad(ball: number): void {
    const from = this.roads.get(ball);
    this.roads.delete(ball);
    this.lips.delete(ball);
    if (from !== this.end || this.turning || this.ctx.scoring.muted) return;
    const points = this.ctx.scoring.award(rules.points.orbit, "THE ROAD");
    if (this.end === "night") {
      this.trade("copper", points);
      return;
    }
    this.earn(rules.sand.road);
    this.make("copper", points);
  }

  private onKiln(): void {
    if (this.ctx.scoring.muted) return;
    this.earn(rules.sand.bank);
    this.make("glass", this.ctx.scoring.payout(rules.points.bankComplete));
  }

  private onLamp(): void {
    if (this.ctx.scoring.muted) return;
    const points = this.ctx.scoring.award(rules.points.target, "LAMP");
    this.ctx.sfx("target");
    this.trade("glass", points);
  }

  onRollover(id: string): void {
    this.show(2, ...this.letter(LETTER_OF[id]));
  }

  private letter(i: number): DmdScene[] {
    if (this.ctx.scoring.muted || this.letters[i]) return [];
    this.letters[i] = true;
    if (!this.letters.every(Boolean)) {
      this.ctx.sfx("letter");
      return [];
    }
    this.letters.fill(false);
    this.awningLit = true;
    this.addSand(rules.sand.noon);
    const points = this.ctx.scoring.award(rules.noon.points, "N-O-O-N");
    this.ctx.sfx("awardBig");
    return [
      this.ctx.scene("award", { caption: "N-O-O-N", value: points, loopS: 1.2 }),
      this.ctx.scene("award", { caption: `${rules.sand.noon} MORE GRAINS`, sub: "THE AWNING IS LIT" }),
    ];
  }

  onFlipper(side: "left" | "right"): void {
    if (this.cups) {
      if (this.answer !== null) this.pick(side === "left" ? 0 : 2);
      return;
    }
    const { letters } = this;
    if (side === "left") letters.push(letters.shift()!);
    else letters.unshift(letters.pop()!);
  }

  onSkillShot(id: string, speed: number): void {
    if (id !== "measure" || this.skillSeen || this.ctx.scoring.muted) return;
    this.skillSeen = true; // a hard plunge has had its chance too
    if (speed > rules.skill.maxSpeed) return;
    const points = this.ctx.scoring.award(rules.skill.points, "A FAIR MEASURE");
    this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
    this.addSand(rules.skill.grains);
    this.ctx.sfx("skillShot");
    this.show(2, this.ctx.scene("skill", { caption: "A FAIR MEASURE", value: points }));
  }

  kickerLit(id: string): boolean {
    if (id === "catchnoon") return this.panLit("noon");
    if (id === "catchnight") return this.panLit("night");
    if (this.ctx.scoring.muted) return false; // tilted: nothing catches
    switch (id) {
      case "pivotup":
        return this.turnLit;
      case "pivotdown":
        return this.homeLit;
      case "awning":
        return this.awningLit && this.end === "noon";
      case "well":
        return this.end === "noon" && !this.turning && !this.long && this.now >= this.wellAt;
      case "urn":
        if (this.end !== "night" || this.turning || this.long) return false;
        if (this.market) return this.wanted.has("water");
        return this.held.has("water") || this.cupLit || this.now >= this.urnAt;
    }
    return false;
  }

  onCapture(id: string): void {
    if (this.ctx.scoring.muted) return;
    if (id === "pivotup") this.onTurn();
    else if (id === "pivotdown") this.onHome();
    else if (id === "catchnoon") this.onPan("noon");
    else if (id === "catchnight") this.onPan("night");
    else if (id === "well") this.onWell();
    else if (id === "urn") this.onUrn();
    else if (id === "awning") {
      this.awningLit = false;
      this.show(2, this.ctx.scene("award", { caption: "THE AWNING", sub: "BALL SAVED" }));
    }
  }

  // ─────────────── the pan ───────────────

  private get panFree(): boolean {
    if (this.long) return true;
    if (this.marketPanFree) return true;
    return !this.panSpent && this.now < this.panUntil;
  }

  private panLit(end: End): boolean {
    // behind the bats that sleep a ball could lie for ever: sweep it up, tilted or not
    if (end !== this.end) return true;
    if (this.ctx.scoring.muted) return false;
    return this.panFree || (end === "night" && this.sand >= rules.pan.cost);
  }

  private onPan(end: End): void {
    if (end !== this.end) return;
    this.ctx.sfx("saved");
    if (this.panFree) {
      if (!this.long && !this.market) this.panSpent = true;
      this.show(2, this.ctx.scene("award", { caption: "THE PAN", sub: "ON THE HOUSE" }));
      return;
    }
    this.sand -= rules.pan.cost;
    this.spent += rules.pan.cost;
    this.show(2, this.ctx.scene("award", { caption: "THE PAN", sub: `THAT COST ${rules.pan.cost} GRAINS` }));
  }

  // ─────────────── goods and buyers ───────────────

  private onWell(): void {
    const { rungs } = rules.well;
    const R = rungs[this.wellRung];
    const top = this.wellRung === rungs.length - 1;
    this.wellRung = (this.wellRung + 1) % rungs.length;
    this.wellAt = this.now + rules.well.holdS + rules.well.refillS;
    const points = this.ctx.scoring.award(R.points, R.name);
    this.ctx.scoring.bonusUnits += rules.well.bonusUnit;
    this.earn(rules.sand.well);
    if (top) this.cupLit = true;
    const lit = top && this.ctx.scene("award", { caption: "THE CUP GAME IS LIT", sub: "AT THE MIDNIGHT URN" });
    this.make("water", points, `THE WELL: ${R.name}`, lit || undefined);
  }

  /** A good is made, unless one is in hand already: you carry one of each. */
  private make(good: Good, points: number, caption?: string, after?: DmdScene): void {
    const fresh = !this.held.has(good);
    this.held.add(good);
    this.ctx.sfx("award");
    const title = caption ?? (good === "glass" ? "THE KILN: GLASS" : "THE ROAD: COPPER");
    this.show(
      2,
      this.ctx.scene("award", { caption: title, value: points, loopS: 1.2 }),
      fresh ? this.ctx.scene("award", { caption: `${good.toUpperCase()} TO SELL`, sub: `${SOLD_AT[good]}, AT MIDNIGHT` }) : undefined,
      after,
    );
  }

  /** A buyer was visited at midnight. `points` is what the shot itself paid. */
  private trade(good: Good, points: number): void {
    if (this.end !== "night") return;
    if (this.market) {
      this.onMarketBuyer(good);
      return;
    }
    if (this.long || !this.held.delete(good)) {
      if (good === "copper") this.show(1, this.ctx.scene("award", { caption: "THE BELL", value: points }));
      return;
    }
    this.sales[good]++;
    const { ladder } = rules.sales;
    const paid = this.ctx.scoring.award(ladder[Math.min(this.rung, ladder.length - 1)], BUYER[good]);
    this.rung++;
    this.addSand(rules.sand.sale);
    this.ctx.sfx("awardBig");
    const sold = this.ctx.scene("award", { caption: BUYER[good], value: paid, loopS: 1.4 });
    const need = this.missing;
    if (need.length) {
      const left = need.length === 1 ? `${SOLD_AT[need[0]]} FOR A MARKET` : `${GOODS.length - need.length} OF ${GOODS.length} FOR A MARKET`;
      this.show(2, sold, this.ctx.scene("award", { caption: `${rules.sand.sale} MORE GRAINS`, sub: left }));
    } else this.startMarket(sold);
  }

  /** Goods still to be sold before the next market: one of each more each time. */
  private get missing(): Good[] {
    return GOODS.filter((good) => this.sales[good] <= this.marketsHeld);
  }

  private onUrn(): void {
    this.heldUntil = this.now + rules.urn.holdS;
    this.urnAt = this.heldUntil + rules.urn.refillS;
    const sale = !this.market && this.held.has("water");
    if (this.market || sale) this.trade("water", 0);
    else if (!this.cupLit) {
      const points = this.ctx.scoring.award(rules.urn.points, "TEA");
      this.ctx.sfx("award");
      this.show(2, this.ctx.scene("award", { caption: "A GLASS OF TEA", value: points }));
    }
    if (this.cupLit && !this.market) this.startCups(sale ? rules.cups.saleS : 0);
  }

  // ─────────────── MARKET NIGHT ───────────────

  private startMarket(sold: DmdScene): void {
    this.sales = none();
    this.marketsHeld++;
    this.marketDone = true;
    this.market = true;
    this.marketUntil = this.now + rules.market.durationS;
    this.stall = 0;
    this.marketTotal = this.ctx.scoring.total;
    this.wanted = new Set(GOODS);
    this.ctx.bus.emit("mode", { kind: "marketStart" });
    this.ctx.sfx("multiballStart");
    this.show(
      3,
      sold,
      this.ctx.scene("jackpot", { caption: "MARKET NIGHT", sub: "THE SAND STANDS STILL" }),
      this.ctx.scene("award", { caption: "LAMPS, URN AND BELL", sub: "PAY A JACKPOT EACH" }),
    );
  }

  private onMarketBuyer(good: Good): void {
    if (!this.wanted.delete(good)) return;
    const points = this.ctx.scoring.award(rules.market.jackpot, "MARKET JACKPOT");
    this.ctx.sfx("jackpot");
    this.show(
      2,
      this.ctx.scene("jackpot", { caption: `${SOLD_AT[good]} JACKPOT`, value: points, loopS: 1.4 }),
      this.wanted.size ? undefined : this.ctx.scene("award", { caption: "SUPER IS LIT", sub: "SHOOT THE NECK" }),
    );
  }

  private updateMarket(): void {
    // the rules are not told when an extra ball is lost: count them. In the
    // sims nobody serves any, and one ball plays the market out.
    const live = this.ctx.addBalls ? (this.ctx.liveBalls?.() ?? 1) : Infinity;
    // the pan carries one ball at a time: while it is free, what slips past is made good
    if (this.marketPanFree && live <= rules.market.balls) {
      const { at, v } = STALLS[this.stall++ % STALLS.length];
      this.ctx.addBalls!(1, at, v);
    } else if (this.now >= this.marketUntil || live <= 1) this.endMarket();
  }

  private get marketPanFree(): boolean {
    return this.market && !this.ctx.scoring.muted && this.now < this.marketUntil - rules.market.durationS + rules.market.freePanS;
  }

  private endMarket(): void {
    this.market = false;
    this.sand = Math.max(this.sand, rules.market.sandAfter);
    this.ctx.scoring.eclipseFactor = 1;
    this.ctx.bus.emit("mode", { kind: "marketEnd" });
    this.show(
      2,
      this.ctx.scene("award", { caption: "THE MARKET CLOSES", sub: "THE SAND RUNS AGAIN", loopS: 1.2 }),
      this.ctx.scene("award", { caption: "MARKET TOTAL", value: this.ctx.scoring.total - this.marketTotal }),
      ...this.sayLongReady(),
    );
  }

  /** A ball went through the neck off the bats. */
  private onCrossing(): void {
    if (this.ctx.scoring.muted) return;
    if (this.long) this.onLongCrossing();
    else if (this.market && !this.wanted.size) {
      this.wanted = new Set(GOODS);
      const points = this.ctx.scoring.award(rules.market.super, "SUPER JACKPOT");
      this.ctx.sfx("superJackpot");
      this.show(3, this.ctx.scene("jackpot", { caption: "SUPER JACKPOT", value: points }));
    }
  }

  // ─────────────── THE CUP GAME (video mode) ───────────────
  // A bead goes under one of three cups and the cups change places. Left
  // flipper picks the left cup, right the right one, and neither the middle.
  // A list of cues on the rules' own clock: it ends with no display and no input.

  private random(n: number): number {
    this.seed = (Math.imul(this.seed, 1103515245) + 12345) >>> 0;
    return Math.floor((this.seed / 2 ** 32) * n);
  }

  /** `afterS`: how long a sale just made keeps the display first. */
  private startCups(afterS: number): void {
    this.cupLit = false;
    this.cups = true;
    this.cupsWon = 0;
    this.seed ^= Math.floor(this.now * 120); // another game every time, yet the same in a replay
    this.cupCues = [];
    let at = this.now + afterS;
    const cue = (run: () => void, lastsS: number): void => {
      this.cupCues.push({ at, run });
      at += lastsS;
    };
    cue(() => this.cupCard("THE CUP GAME", "FOLLOW THE BEAD"), rules.cups.introS);
    for (const round of rules.cups.rounds) {
      let bead = this.random(CUPS.length);
      const first = bead;
      cue(() => this.cupCard("THE BEAD IS UNDER", `THE ${CUPS[first]} CUP`), round.showS);
      for (let i = 0; i < round.swaps; i++) {
        const stays = this.random(CUPS.length);
        const [a, b] = [0, 1, 2].filter((c) => c !== stays);
        if (bead !== stays) bead = a + b - bead;
        cue(() => this.cupCard("NOW THEY SWAP:", `${CUPS[a]} AND ${CUPS[b]}`), round.swapS);
      }
      cue(() => {
        this.answer = bead;
        this.cupCard("WHICH CUP? FLIP!", "MIDDLE: DO NOT FLIP");
      }, round.pickS);
      cue(() => {
        if (this.answer !== null) this.pick(1);
      }, rules.cups.resultS);
    }
    cue(() => this.endCups(), 0);
    this.cupsUntil = at;
    this.ctx.holdScoop?.("urn", true);
    this.ctx.bus.emit("mode", { kind: "cupsStart" });
    this.ctx.sfx("modeStart");
  }

  private cupCard(caption: string, sub: string): void {
    // longer than any cue, so that the panel never falls back to the score
    this.show(3, this.ctx.scene("award", { caption, sub, loopS: 3 }));
  }

  private pick(cup: number): void {
    const won = cup === this.answer;
    const where = `IT WAS THE ${CUPS[this.answer!]}`;
    this.answer = null;
    this.ctx.sfx(won ? "hit" : "miss");
    if (!won) {
      this.cupCard("ONLY TEA", where);
      return;
    }
    this.cupsWon++;
    const points = this.ctx.scoring.award(rules.cups.roundValue, "THE BEAD");
    this.show(3, this.ctx.scene("award", { caption: "THE BEAD!", value: points, loopS: 3 }));
  }

  private updateCups(): void {
    if (this.ctx.scoring.muted) this.stopCups(); // tilted: nobody can answer
    while (this.cupCues.length && this.cupCues[0].at <= this.now) this.cupCues.shift()!.run();
  }

  private stopCups(): void {
    this.cups = false;
    this.cupCues = [];
    this.answer = null;
    this.ctx.holdScoop?.("urn", false);
    this.ctx.bus.emit("mode", { kind: "cupsEnd" });
  }

  private endCups(): void {
    this.stopCups();
    this.cupsDone = true;
    this.urnAt = this.now + rules.urn.refillS;
    const total = this.ctx.scoring.payout(rules.cups.roundValue * this.cupsWon);
    const caption = `FOUND ${this.cupsWon || "NONE"} OF ${rules.cups.rounds.length}`;
    this.show(3, this.ctx.scene("award", { caption, sub: "MIND THE TEA", value: total || undefined }), ...this.sayLongReady());
  }

  // ─────────────── THE LONG DAY (wizard mode) ───────────────

  private get longReady(): boolean {
    return !this.long && this.daysDone >= rules.longDay.days && this.marketDone && this.cupsDone;
  }

  /** The scene for the moment the last condition is met: all three ways to
   * meet one ask here. */
  private sayLongReady(): DmdScene[] {
    if (!this.longReady) return [];
    this.ctx.bus.emit("mode", { kind: "longDayReady" });
    this.ctx.sfx("lit");
    return [this.ctx.scene("award", { caption: "THE GLASS IS LOOSE", sub: "SHOOT THE NECK" })];
  }

  /** Nobody is holding the glass any more: this turn goes to `end`. */
  private startLong(end: End): void {
    this.turns++;
    this.turnTo(end, rules.turn.easeS, rules.turn.holdS);
    this.long = true;
    this.daysDone = 0;
    this.marketDone = this.cupsDone = false;
    this.longUntil = this.breathUntil + rules.longDay.durationS;
    this.longTotal = this.ctx.scoring.total;
    this.crossings = 0;
    this.movedAt = this.breathUntil;
    this.warned = 0;
    this.ctx.bus.emit("mode", { kind: "longDayStart" });
    this.ctx.sfx("wizardStart");
    this.show(
      3,
      this.ctx.scene("jackpot", { caption: "THE LONG DAY", sub: "THE GLASS IS LOOSE" }),
      this.ctx.scene("award", { caption: "THROUGH THE NECK", sub: "TURNS IT EVERY TIME" }),
    );
  }

  private onLongCrossing(): void {
    const L = rules.longDay;
    this.crossings++;
    this.longUntil = Math.min(this.now + L.maxS, this.longUntil + L.addS);
    this.flip(L.easeS);
    const points = this.ctx.scoring.award(L.jackpot + L.jackpotStep * (this.crossings - 1), "CROSSING");
    const crossing = this.ctx.scene("jackpot", { caption: `CROSSING ${this.crossings}`, value: points, loopS: 1.3 });
    if (this.crossings % L.fullDayAt) {
      this.ctx.sfx("jackpot");
      this.show(2, crossing);
      return;
    }
    const full = this.ctx.scoring.award(L.fullDay, "A FULL DAY");
    this.ctx.sfx("superJackpot");
    this.show(3, crossing, this.ctx.scene("jackpot", { caption: "A FULL DAY", value: full }));
  }

  private flip(easeS: number): void {
    this.turnTo(this.end === "noon" ? "night" : "noon", easeS);
    this.movedAt = this.now;
    this.warned = 0;
  }

  private updateLong(): void {
    const L = rules.longDay;
    if (this.now >= this.longUntil) {
      this.endLong();
      return;
    }
    const idle = this.now - this.movedAt;
    if (idle >= L.selfTurnS) {
      this.ctx.sfx("lift");
      this.flip(L.selfEaseS);
    } else if (idle > L.selfTurnS - L.warnS + this.warned) {
      this.warned++;
      this.ctx.sfx("warning");
      if (this.warned === 1) this.show(2, this.ctx.scene("award", { caption: "IT IS TIPPING", sub: "THE GLASS WILL TURN" }));
    }
  }

  /** The glass comes to rest with noon at the bottom. */
  private endLong(): void {
    this.long = false;
    this.sand = 0;
    this.ctx.scoring.eclipseFactor = 1;
    if (this.end === "night") this.turnTo("noon", rules.turn.easeS);
    this.ctx.bus.emit("mode", { kind: "longDayEnd" });
    this.ctx.sfx("modeEnd");
    this.show(
      3,
      this.ctx.scene("award", { caption: "THE LONG DAY ENDS", sub: `${this.crossings} CROSSINGS`, loopS: 1.4 }),
      this.ctx.scene("award", { caption: "LONG DAY TOTAL", value: this.ctx.scoring.total - this.longTotal }),
    );
  }

  // ─────────────── the clock ───────────────

  update(dt: number): void {
    this.now += dt;
    if (this.cups) this.updateCups();
    if (this.market) this.updateMarket();
    if (this.long) this.updateLong();
    this.ctx.scoring.eclipseFactor = this.market ? rules.market.scoreFactor : this.long ? rules.longDay.scoreFactor : 1;
    if (this.sandRuns) {
      this.sand -= dt;
      this.spent += dt;
      if (this.sand <= 0) this.onSandOut();
    }
    this.sayLit();
    this.moveParts(dt);
  }

  /** What lights at the neck is heard at once, and said as soon as the
   * display has done with whatever lit it. */
  private sayLit(): void {
    const lit = this.turnLit ? "TURN" : this.homeLit ? "HOME" : "";
    if (lit !== this.neckLit) {
      this.neckLit = this.unsaid = lit;
      if (lit) this.ctx.sfx("lit");
    }
    if (!this.unsaid || this.now < this.quietAt) return;
    this.unsaid = "";
    if (this.firstShift) this.show(2, this.ctx.scene("award", { caption: "YOUR FIRST SHIFT", sub: "THE NECK TURNS IT ALL" }));
    else this.show(1, this.ctx.scene("award", { caption: `${lit} IS LIT`, sub: "SHOOT THE NECK" }));
  }

  endBall(): void {
    this.stopModes();
    this.upright();
    this.newBall = true;
    this.skillSeen = false;
    this.awningLit = true;
    this.wellAt = this.urnAt = -Infinity;
    this.ctx.scoring.eclipseFactor = 1;
  }

  resetGame(): void {
    this.endBall();
    this.sand = this.spent = this.ticks = 0;
    this.ball = this.turns = this.days = 0;
    this.letters.fill(false);
    this.held.clear();
    this.sales = none();
    this.wellRung = 0;
    this.marketsHeld = 0;
    this.cupLit = false;
    this.daysDone = 0;
    this.marketDone = this.cupsDone = false;
  }

  /** Scenes due at the same moment play one after another: pushed separately,
   * only one of them would ever be seen. */
  private show(prio: number, ...scenes: (DmdScene | undefined)[]): void {
    const due = scenes.filter((scene) => scene !== undefined);
    if (!due.length) return;
    this.quietAt = this.now + SCENE_S * due.length;
    this.ctx.push(due.length > 1 ? new SequenceScene(due) : due[0], prio);
  }

  // ─────────────── lamps and moving parts ───────────────

  laneLit(id: string): number {
    if (this.now < this.breathUntil) return 0;
    return this.letters[LETTER_OF[id]] ? 0.9 : 0;
  }

  /** One end is lit at a time, so the lamps say which way up the table is. At
   * the pivot everything goes out but the pivot. */
  lamp(id: string): number {
    if (this.now < this.breathUntil) return id === "pivot" ? 1 : 0;
    const blink = this.now % 0.5 < 0.28 ? 1 : 0.15;
    const pulse = 0.55 + 0.35 * Math.sin(this.now * 5);
    const { end, market } = this;
    const noon = end === "noon";
    if (id.startsWith("day")) return this.dayMultiplier >= Number(id.slice(3)) ? 0.8 : 0;
    /** A buyer's lamp: a jackpot, a sale in hand, or only a shot. */
    const buyer = (good: Good): number => {
      if (noon || this.long) return 0;
      if (market) return this.wanted.has(good) ? blink : 0;
      return this.held.has(good) ? pulse : 0.12;
    };
    const maker = (good: Good): number => (!noon || this.long ? 0 : this.held.has(good) ? 0.12 : pulse);
    switch (id) {
      case "pivot":
        return this.turnLit || this.homeLit ? pulse : 0;
      case "turn":
        return (this.long && noon) || this.turnLit ? blink : 0;
      case "turnhome":
        return (this.long && !noon) || this.homeLit || (market && !this.wanted.size) ? blink : 0;
      case "kiln":
        return maker("glass");
      case "well":
        return this.now < this.wellAt ? 0 : maker("water");
      case "roadnoon":
        return maker("copper");
      case "lampwright":
        return buyer("glass");
      case "urn":
        return this.cupLit && !noon && !market ? blink : buyer("water");
      case "roadnight":
        return buyer("copper");
      case "awning":
        return noon && this.awningLit ? 0.9 : 0;
      case "pannoon":
        return this.end === "noon" && this.panLit("noon") ? 0.9 : 0;
      case "pannight":
        return this.end === "night" && this.panLit("night") ? 0.9 : 0;
      case "neck":
        return noon && this.letters[NECK_LETTER] ? 0.9 : 0;
      case "necknight":
        return !noon && this.letters[NECK_LETTER] ? 0.9 : 0;
      case "glass":
      case "water":
      case "copper":
        return noon && this.held.has(id) ? 0.9 : 0;
      case "glassnight":
      case "waternight":
      case "coppernight":
        return !noon && this.held.has(id.slice(0, -5) as Good) ? 0.9 : 0;
    }
    return 0;
  }

  part(id: string): PartState | undefined {
    return this.parts[id];
  }

  private moveParts(dt: number): void {
    const P = this.parts;
    const g = this.gravity();
    const { over } = this;
    const stock = this.sand / rules.sand.cap;
    // the heap lies on the floor at noon and hangs from the neck at midnight;
    // it changes over while nothing weighs anything
    P["sand-noon"].level = g >= 0 ? stock : -stock;
    P["sand-noon"].alpha = clamp01(Math.abs(g) * 3);
    P["sand-night"].level = -clamp01(this.spent / rules.sand.cap);
    P["sand-night"].alpha = clamp01(over * 2 - 1);
    P.stream.alpha = this.sandRuns ? 1 : 0;
    P.stream.scrollY -= STREAM_SPEED * dt;
    P.gauge.level = stock;
    const mark = this.end === "noon" ? this.price : rules.home.litBelow;
    P.price.dy = (-GAUGE_H * mark) / rules.sand.cap;
    P.gear.angle = Math.PI * over;
    // the bats that are yours now, from the middle of a turn until the ball is there
    const since = this.now - this.turnAt;
    const last = Math.max(this.turnAt + this.easeS, this.breathUntil) + 0.8 - this.now;
    const sign = this.long ? 0 : clamp01((since - 0.5) * 4) * clamp01(last * 4);
    P["bats-night"].alpha = this.end === "night" ? sign : 0;
    P["bats-noon"].alpha = this.end === "noon" ? sign : 0;
  }

  /** Midnight is darker, and the held breath darker still. */
  darkness(): number {
    const { over } = this;
    const breath = this.now < this.breathUntil ? 0.3 * Math.sin(Math.PI * clamp01((this.now - this.turnAt) / (this.breathUntil - this.turnAt))) : 0;
    return 0.25 * over + breath;
  }

  // ─────────────── music ───────────────

  musicState(): MusicState {
    return this.long ? "wizard" : this.market ? "multiball" : this.cups ? "mode" : "main";
  }

  /** The stock of sand: the band fills up at noon and goes home at midnight. */
  intensity(): number {
    return this.sand / rules.sand.cap;
  }

  awake(part: string): boolean {
    return part === this.end;
  }

  /** Down an octave and back as gravity lets go and takes hold again. */
  musicBend(): number {
    if (!this.turning) return 0;
    const g = this.gravity();
    return -1200 * (1 - Math.abs(g < 0 ? g / rules.turn.nightGravity : g));
  }

  modeRemaining(): number {
    if (this.cups) return Math.max(0, this.cupsUntil - this.now);
    if (this.market) return Math.max(0, this.marketUntil - this.now);
    if (this.long) return Math.max(0, this.longUntil - this.now);
    return this.sandRuns ? this.sand : 0;
  }

  // ─────────────── words ───────────────

  /** One of several lines, each for a moment. */
  private inTurn<T>(lines: T[]): T {
    return lines[Math.floor(this.now / LINE_S) % lines.length];
  }

  /** What to shoot next at noon. Midnight has a clock of its own (dmdMode). */
  dmdStatus(): string | undefined {
    if (this.turning) return this.end === "night" ? "BATS ARE UP TOP" : "COMING HOME";
    if (this.end === "night") return undefined;
    if (this.turnLit)
      return this.inTurn(["SHOOT THE NECK", this.longReady ? "THE GLASS IS LOOSE" : this.firstShift ? "IT TURNS THE GLASS" : "TURN IS LIT"]);
    // the saver keeps it dark
    if (this.longReady || this.sand >= this.price) return "TURN LIGHTS SOON";
    const sand = `SAND ${Math.floor(this.sand)}`;
    const makes = GOODS.filter((good) => !this.held.has(good)).map((good) => `${MADE_AT[good]} MAKES ${good.toUpperCase()}`);
    // not launched yet: the one shot that is there to be had
    const first = this.skillSeen || this.been ? [] : ["SOFT PLUNGE FOR SAND"];
    return this.inTurn([`${sand}  TURN AT ${this.price}`, makes[0] ?? "HIT ANYTHING: SAND", ...first]);
  }

  dmdMode(): DmdMode | undefined {
    const { scoring } = this.ctx;
    if (this.cups) {
      const left = this.cupsUntil - this.now;
      return { title: "THE CUP GAME", left, total: CUPS_S, value: scoring.payout(rules.cups.roundValue), label: "A BEAD" };
    }
    if (this.long) {
      const { jackpot, jackpotStep, maxS } = rules.longDay;
      const value = scoring.payout(jackpot + jackpotStep * this.crossings);
      return { title: "THE LONG DAY", left: Math.min(maxS, this.longUntil - this.now), total: maxS, value, label: "NECK" };
    }
    if (this.market) {
      const next = GOODS.find((good) => this.wanted.has(good));
      return {
        title: "MARKET NIGHT",
        left: this.marketUntil - this.now,
        total: rules.market.durationS,
        value: scoring.payout(next ? rules.market.jackpot : rules.market.super),
        label: next ? SOLD_AT[next] : "NECK",
      };
    }
    if (this.end === "noon" || this.turning) return undefined;
    const clock = { left: this.sand, total: rules.sand.cap };
    if (this.longReady) return { title: this.inTurn(["SHOOT THE NECK", "GLASS IS LOOSE"]), ...clock };
    // everything there is to shoot for, one after another
    const shots: { title: string; value: number; label: string }[] = [];
    if (this.sand <= rules.home.litBelow)
      shots.push({ title: "HOME IS LIT", value: rules.home.points + rules.home.perSecond * Math.ceil(this.sand), label: "NECK" });
    const good = GOODS.find((g) => this.held.has(g));
    const { ladder } = rules.sales;
    if (good) shots.push({ title: `SELL ${good.toUpperCase()}`, value: ladder[Math.min(this.rung, ladder.length - 1)], label: SOLD_AT[good] });
    else if (this.cupLit) shots.push({ title: "THE CUP GAME", value: rules.cups.roundValue, label: "URN" });
    else if (!shots.length) shots.push({ title: "MIDNIGHT", value: rules.urn.points, label: "URN" });
    if (!this.panFree && this.sand >= rules.pan.cost) shots.push({ ...shots[0], title: `PAN COSTS ${rules.pan.cost}` });
    const shot = this.inTurn(shots);
    return { ...shot, ...clock, value: scoring.payout(shot.value) };
  }

  statusReport(): string[][] {
    const list = (goods: readonly Good[], words: (g: Good) => string, otherwise: string): string =>
      goods.length ? goods.map(words).join(" ") : otherwise;
    const sand = `SAND ${Math.floor(this.sand)} OF ${rules.sand.cap}`;
    const held = GOODS.filter((good) => this.held.has(good));
    const todo = [
      this.daysDone >= rules.longDay.days ? "" : `${rules.longDay.days - this.daysDone} DAYS`,
      this.marketDone ? "" : "MARKET",
      this.cupsDone ? "" : "CUPS",
    ].filter(Boolean);
    return [
      [sand, this.end === "noon" ? `TURN AT ${this.price}` : `HOME AT ${rules.home.litBelow}`],
      ["YOU CARRY", list(held, (g) => g.toUpperCase(), "NOTHING YET")],
      ["FOR A MARKET SELL", list(this.missing, (g) => g.toUpperCase(), "READY")],
      [LETTERS.map((c, i) => (this.letters[i] ? c : c.toLowerCase())).join(" "), this.awningLit ? "AWNING IS LIT" : "LIGHTS THE AWNING"],
      ["FOR THE LONG DAY", todo.join(", ") || "SHOOT THE NECK"],
    ];
  }
}
