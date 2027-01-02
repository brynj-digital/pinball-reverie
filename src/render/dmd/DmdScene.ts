import { Pace, fmtScore, type DmdMode } from "./book";
import type { Cut } from "./cuts";
import type { DotMatrix } from "./DotMatrix";
import { DMD_COLS, DMD_ROWS, SLAM_S, STYLE, clamp01, fit, lineFor, ramp, titleFor, widthOf, type Dots, type TextStyle } from "./Dots";
import { prize } from "./shared";

export { fmtScore } from "./book";

/**
 * A playable DMD sequence (plan §5b). update() draws into the DotMatrix and
 * returns true when finished; idle scenes never finish. A table's own scenes
 * come from its book (book.ts); this file has the readout and the plain words.
 */
export interface DmdScene {
  /** How the scene takes the panel, and how it gives it back. */
  readonly enter?: Cut;
  readonly exit?: Cut;
  update(dt: number, dmd: DotMatrix): boolean;
  /** Force a full redraw (called when an interrupting scene ends). */
  invalidate?(): void;
}

// ─────────────── the score ───────────────

const SCORE_SIZES = [STYLE.score, STYLE.points, STYLE.small, STYLE.tiny];
const MODE_SCORE_SIZES = [STYLE.points, STYLE.bold, STYLE.small, STYLE.tiny];
/** Points landing: one sweep of light, and no second one until it is over. */
const SWEEP_S = 0.4;
/** Pictures a second while nothing but the backdrop moves. */
const QUIET_FPS = 12;
/** In a mode's last seconds the countdown pounds. */
const URGENT_S = 5;

/**
 * Idle scene during play: the score as big as it fits, the ball, the bonus
 * multiplier and the table's status line; while a timed mode runs, the mode's
 * name, its countdown and a draining bar, with the score still there.
 */
export class ScoreScene implements DmdScene {
  private t = 0;
  private sweepAt = -1;
  private pace = new Pace();
  private lastScore = -1;
  private lastBall = -1;
  private lastMult = -1;
  private lastFactor = -1;
  private lastStatus = "";
  private lastTitle = "";
  private lastLeft = -1;
  private digits = "0";
  /** The ambient picture, kept while only the light on the digits moves. */
  private backdrop = new Uint8Array(DMD_COLS * DMD_ROWS);
  private backdropAt = -1;

  constructor(
    /** `mult` is the bonus multiplier; `factor` multiplies every score now. */
    private read: () => { score: number; ball: number; mult: number; factor: number },
    private status: () => string | undefined = () => undefined,
    private mode: () => DmdMode | undefined = () => undefined,
    private ambient: (d: Dots, t: number, mode: string | undefined) => void = () => {},
  ) {}

  invalidate(): void {
    this.pace.hurry();
  }

  update(dt: number, dmd: DotMatrix): boolean {
    this.t += dt;
    const s = this.read();
    const status = this.status() ?? "";
    const mode = this.mode();
    const title = mode?.title ?? "";
    const left = mode ? Math.ceil(mode.left) : -1;
    if (s.score !== this.lastScore) {
      if (s.score > this.lastScore && this.lastScore >= 0 && this.t - this.sweepAt > SWEEP_S) this.sweepAt = this.t;
      this.digits = fmtScore(s.score);
    }
    if (
      s.score !== this.lastScore || s.ball !== this.lastBall || s.mult !== this.lastMult ||
      s.factor !== this.lastFactor || status !== this.lastStatus || title !== this.lastTitle || left !== this.lastLeft
    ) this.pace.hurry();
    this.lastScore = s.score;
    this.lastBall = s.ball;
    this.lastMult = s.mult;
    this.lastFactor = s.factor;
    this.lastStatus = status;
    this.lastTitle = title;
    this.lastLeft = left;

    const sweeping = this.sweepAt >= 0 && this.t - this.sweepAt < SWEEP_S;
    const urgent = !!mode && mode.left <= URGENT_S;
    if (!this.pace.due(dt, dmd, sweeping || urgent ? 30 : QUIET_FPS)) return false;
    dmd.clear();
    if (this.backdropAt < 0 || this.t - this.backdropAt > 1 / QUIET_FPS - 0.004) {
      this.ambient(dmd, this.t, mode?.title);
      this.backdrop.set(dmd.grid);
      this.backdropAt = this.t;
    } else dmd.grid.set(this.backdrop);
    if (mode) this.drawMode(dmd, mode, left, s.ball, s.factor);
    else {
      const size = fit(this.digits, 126, SCORE_SIZES);
      const y = 1 + Math.floor((16 - size.font.h) / 2);
      dmd.printC(this.digits, 64, y, size);
      this.shine(dmd, 64, y, size);
      drawBalls(dmd, 1, 19, s.ball);
      dmd.print(BALLS[Math.min(s.ball, BALLS.length - 1)], 15, 19, STYLE.tiny);
      if (s.factor > 1) dmd.printC(`SCORES ×${s.factor}`, 67, 19, STYLE.tiny);
      if (s.mult > 1) dmd.printR(`BONUS ×${s.mult}`, 127, 19, STYLE.tiny);
      if (status) dmd.printC(status, 64, 25, fit(status, 128, STATUS_SIZES));
    }
    return false;
  }

  private shine(d: Dots, cx: number, y: number, size: TextStyle): void {
    if (this.sweepAt >= 0) d.shine(this.digits, cx, y, size, (this.t - this.sweepAt) / SWEEP_S);
  }

  /** Name and score on the left, seconds on the right, the bar under both, and
   * along the foot the balls and what the big shot pays. */
  private drawMode(d: Dots, mode: DmdMode, left: number, ball: number, times: number): void {
    const urgent = mode.left <= URGENT_S;
    const beat = mode.left - Math.floor(mode.left); // 1 at each new second, falling
    const factor = times > 1 ? `×${times}` : "";
    const name = fit(mode.title, factor ? 94 - widthOf(factor, STYLE.bold) : 98, TITLE_SIZES);
    const next = d.print(mode.title, 1, Math.floor((9 - name.font.h) / 2), name);
    if (factor) d.print(factor, next + 3, 0, this.t % 1 < 0.5 ? FACTOR_HOT : STYLE.boldDim);
    const size = fit(this.digits, 98, MODE_SCORE_SIZES);
    const y = 10 + Math.floor((12 - size.font.h) / 2);
    d.print(this.digits, 1, y, size);
    this.shine(d, 1 + widthOf(this.digits, size) / 2, y, size);
    const secs = SECONDS[Math.min(99, Math.max(0, left))];
    if (urgent && beat > 0.6) d.printZoom(secs, 114, 10, STYLE.score, 1 + (beat - 0.6) * 0.9, 15);
    else d.printC(secs, 114, 2, STYLE.score);
    // the bar: a lit tube that drains to the left, its end glowing (a comma of
    // the score may hang to row 22, and the line below keeps row 26 clear)
    const len = 128 * clamp01(mode.left / (mode.total || 1));
    const hot = urgent && beat > 0.5 ? 4 : 0;
    d.rect(0, 23, 128, 3, 2 + hot);
    d.rect(0, 23, len, 3, 9 + hot);
    d.rect(0, 23, len, 1, 12 + hot);
    d.rect(len - 1, 23, 1, 3, 15);
    d.rect(0, 26, 128, 6, 0);
    drawBalls(d, 1, 28, ball);
    if (mode.value) {
      const worth = mode.label ? `${mode.label} ${fmtScore(mode.value)}` : fmtScore(mode.value);
      d.printR(worth, 127, 27, STYLE.tiny);
    }
  }
}

/** Three lamps, one a ball: spent, in play, to come. */
function drawBalls(d: Dots, x: number, y: number, ball: number): void {
  d.rect(x - 1, y - 1, 13, 5, 0);
  for (let i = 1; i <= 3; i++) d.disc(x + i * 4 - 2.5, y + 1.5, 1, i === ball ? 15 : i < ball ? 3 : 7);
}

const BALLS = ["BALL", "BALL 1", "BALL 2", "BALL 3"];
const STATUS_SIZES = [STYLE.small, STYLE.tiny];
const TITLE_SIZES = [STYLE.bold, STYLE.small, STYLE.tiny];
const FACTOR_HOT = { ...STYLE.bold, shade: 15 };
const SECONDS = Array.from({ length: 100 }, (_, i) => String(i));

// ─────────────── words ───────────────

const isNumber = (s: string): boolean => /^[\d,]+$/.test(s);

/**
 * A card of one or two lines, each as big as it fits, `t` seconds after it
 * went up. `loud` adds turning rays and a ring of bulbs.
 */
export function drawCard(d: Dots, first: string, second: string, t: number, loud: boolean): void {
  if (loud) {
    d.rays(64, 16, 12, t * 0.7, 4 * ramp(t, 0.1, 0.4), 6);
    d.marquee(t, 11);
  } else d.glow(64, 16, 74, 3 * ramp(t, 0, 0.3));
  const room = loud ? 122 : 126;
  if (!second || isNumber(second)) {
    prize(d, first, second, t, 64, room);
    return;
  }
  const title = titleFor(first, room);
  const under = lineFor(second, room);
  const gap = Math.floor((32 - title.font.h - under.font.h) / 3);
  const y = gap * 2 + title.font.h;
  d.slam(first, 64, gap, title, t);
  d.enter(second, 64, y, under, t - 0.18, "rise", 0.012);
  d.shine(second, 64, y, under, ramp(t, 0.6, 1.1));
  d.shake(t - SLAM_S);
}

/** One or more pages of centred text; finite. */
export class MessageScene implements DmdScene {
  private t = 0;
  private page = 0;
  private pace = new Pace();

  constructor(
    private pages: string[][],
    private perPage = 1.4,
    /** The moments that matter: rays, bulbs, a flash on the way in. */
    private loud = false,
  ) {}

  get enter(): Cut {
    return this.loud ? "flash" : "wipe";
  }

  invalidate(): void {
    this.pace.hurry();
  }

  update(dt: number, dmd: DotMatrix): boolean {
    this.t += dt;
    const page = Math.floor(this.t / this.perPage);
    if (page >= this.pages.length) return true;
    if (page !== this.page) {
      this.page = page;
      dmd.cut("push-left");
      this.pace.hurry();
    }
    if (this.pace.due(dt, dmd)) {
      dmd.clear();
      drawCard(dmd, this.pages[page][0] ?? "", this.pages[page][1] ?? "", this.t - page * this.perPage, this.loud);
    }
    return false;
  }
}

/** Play scenes back to back; finishes when the last one does. */
export class SequenceScene implements DmdScene {
  private i = 0;

  constructor(private scenes: DmdScene[]) {}

  get enter(): Cut | undefined {
    return this.scenes[0]?.enter;
  }

  get exit(): Cut | undefined {
    return this.scenes[this.scenes.length - 1]?.exit;
  }

  invalidate(): void {
    this.scenes[this.i]?.invalidate?.();
  }

  update(dt: number, dmd: DotMatrix): boolean {
    while (this.i < this.scenes.length) {
      if (!this.scenes[this.i].update(dt, dmd)) return false;
      this.i++;
      if (this.i < this.scenes.length) dmd.cut(this.scenes[this.i].enter ?? "wipe");
    }
    return true;
  }
}
