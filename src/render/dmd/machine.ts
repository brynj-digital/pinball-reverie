import { Pace, fmtScore, type SceneText } from "./book";
import type { Cut } from "./cuts";
import { drawCard, type DmdScene } from "./DmdScene";
import type { DotMatrix } from "./DotMatrix";
import { SLAM_S, STYLE, clamp01, ease, fit, lerp, lineFor, numberFor, ramp, titleFor, widthOf, type Dots } from "./Dots";
import { firework } from "./shared";

/**
 * The machine's own sequences: the ones with state or sound of their own.
 * Simple shared moments (ball, saved, tilt, game over) are in shared.ts.
 */

/**
 * End-of-game match sequence (M12): the classic free-game lottery. A drum of
 * two-digit multiples of ten spins, slows and stops on `final`; matching the
 * player's last two score digits wins. Purely ceremonial in a coinless
 * machine: the payoff is the knocker moment (Game plays it via onSettle).
 */
export class MatchScene implements DmdScene {
  /** Spin phase length (s); total duration = SPIN + hold. */
  private static readonly SPIN = 2.2;
  /** Numbers that pass the window before the drum stops. */
  private static readonly TURNS = 22;

  static duration(win: boolean): number {
    return MatchScene.SPIN + (win ? 2.4 : 1.2);
  }

  readonly enter: Cut = "push-up";
  private t = 0;
  private settled = false;
  private pace = new Pace();
  private yours: string;

  constructor(
    playerDigits: number,
    private final: number,
    private win: boolean,
    private onSettle?: () => void,
  ) {
    this.yours = TWO[playerDigits % 100];
  }

  private number(i: number): string {
    return TWO[i >= MatchScene.TURNS ? this.final : ((i * 3 + 7) % 10) * 10];
  }

  update(dt: number, dmd: DotMatrix): boolean {
    this.t += dt;
    const { t } = this;
    if (t >= MatchScene.duration(this.win)) return true;
    const after = t - MatchScene.SPIN;
    if (after >= 0 && !this.settled) {
      this.settled = true;
      this.onSettle?.();
    }
    if (!this.pace.due(dt, dmd)) return false;
    dmd.clear();
    const won = this.win && after >= 0;
    if (won) {
      dmd.rays(108, 16, 12, t * 2, 8, 4);
      for (let i = 0; i < 6; i++) firework(dmd, after - i * 0.3, 10 + ((i * 37) % 80), 8 + ((i * 5) % 9), i * 50);
    }
    // the drum turns behind a window: a small kick past the number, then home
    const u = clamp01(t / MatchScene.SPIN);
    const at = (2 * u - u * u) * MatchScene.TURNS;
    const settle = after >= 0 ? 0.25 * Math.exp(-after * 9) * Math.cos(after * 26) : 0;
    const i = Math.floor(at);
    const part = at - i + settle;
    dmd.rect(92, 1, 34, 30, 0);
    for (let k = -1; k <= 1; k++) dmd.printC(this.number(i + k), 109, 8 + (k - part) * 20, STYLE.score);
    if (after < 0) for (let y = 0; y < 30; y++) dmd.line(92, 1 + y, 125, 1 + y, 1);
    dmd.rect(90, 0, 38, 2, 0);
    dmd.rect(90, 30, 38, 2, 0);
    dmd.box(91, 1, 36, 30, won && Math.floor(t * 10) % 2 ? 15 : 9);
    dmd.box(90, 0, 38, 32, 4);
    dmd.plot(91, 16, 15);
    dmd.plot(126, 16, 15);
    if (won) {
      dmd.slam("FREE", 45, 2, STYLE.title, after);
      dmd.slam("GAME", 45, 17, STYLE.title, after - 0.15);
      dmd.flash(15 * (1 - ramp(after, 0, 0.15)));
      dmd.shake(after - 0.28, 3);
    } else {
      dmd.enter("MATCH", 45, 2, STYLE.title, t);
      dmd.print("YOURS", 9, 20, STYLE.bold);
      dmd.print(this.yours, 52, 18, STYLE.points);
      if (after >= 0) dmd.shake(after, 1.5, 0.2);
    }
    return false;
  }
}

const TWO = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0"));

/**
 * End-of-ball bonus (DMD pass): the units race up in the score's own numerals
 * with a lamp lit along the foot for each pip, the multiplier flies out of
 * the glass, and the product bursts.
 */
export class BonusScene implements DmdScene {
  readonly enter: Cut = "push-up";
  readonly exit: Cut = "flash";
  private t = 0;
  private ticked = -1;
  private tickAt = -1;
  private pace = new Pace();
  private readonly countS: number;
  private readonly multAt: number;
  private readonly slamAt: number;
  private readonly totalS: number;
  private readonly sum: string;
  private readonly totalText: string;
  private readonly multText: string;

  constructor(
    private units: number,
    mult: number,
    total: number,
    private onTick?: () => void,
  ) {
    this.countS = Math.min(1.5, Math.max(0.5, units * 0.012));
    this.multAt = mult > 1 ? 0.4 + this.countS + 0.2 : Infinity;
    this.slamAt = 0.4 + this.countS + (mult > 1 ? 0.7 : 0.25);
    this.totalS = BonusScene.duration(units, mult);
    this.multText = `×${mult}`;
    this.sum = mult > 1 ? `${fmtScore(units)} ${this.multText}` : "BONUS";
    this.totalText = fmtScore(total);
  }

  static duration(units: number, mult: number): number {
    const countS = Math.min(1.5, Math.max(0.5, units * 0.012));
    return 0.4 + countS + (mult > 1 ? 0.7 : 0) + 1.3;
  }

  update(dt: number, dmd: DotMatrix): boolean {
    this.t += dt;
    const { t } = this;
    if (t >= this.totalS) return true;
    const count = clamp01((t - 0.4) / this.countS);
    // pip roughly every counted 6%: audible ticking without sfx spam
    const tick = Math.floor(count * 16);
    if (tick !== this.ticked && count > 0 && count < 1) {
      this.ticked = tick;
      this.tickAt = t;
      this.onTick?.();
    }
    if (!this.pace.due(dt, dmd)) return false;
    dmd.clear();
    if (t < this.slamAt) this.drawCount(dmd, count, tick);
    else this.drawTotal(dmd, t - this.slamAt);
    return false;
  }

  private drawCount(d: Dots, count: number, tick: number): void {
    const { t } = this;
    // the word shrinks as it climbs out of the way of the numerals
    const up = ramp(t, 0.32, 0.44);
    const word = up < 0.3 ? STYLE.title : up < 0.8 ? STYLE.bold : STYLE.small;
    const wordY = lerp(9, 0, ease.inOut(up));
    d.rays(64, 16, 12, t * 1.5, 6 * (1 - ramp(t, 0.44, 0.75)), 4);
    if (t < 0.4) {
      d.enter("BONUS", 64, wordY, word, t, "drop", 0.015);
      return;
    }
    const shown = fmtScore(Math.round(this.units * count));
    const size = numberFor(shown, 126);
    const kick = Math.max(0, 1 - (t - this.tickAt) / 0.07);
    const m = t - this.multAt;
    const beat = ramp(m, 0, 0.12);
    d.streaks(t, 21, 26, -Math.PI / 2, 110, 12, 3 + 5 * count);
    d.glow(64, 16, 60, 3 + 5 * count);
    d.printC("BONUS", 64, wordY, word);
    d.printC(shown, 64, 9 - kick * 1.5 + Math.floor((16 - size.font.h) / 2), size);
    for (let i = 0; i < 16; i++) {
      const on = i <= tick && count > 0;
      d.disc(4 + i * 8, 29, on ? 2 : 1, on ? (i === tick ? 15 : 11) : 3);
    }
    if (kick > 0 && count < 1) d.sparks(4 + tick * 8, 27, t - this.tickAt, tick * 31, 10, 50, 90, 0.3);
    if (m > 0) {
      d.fade(lerp(1, 0.35, beat));
      d.punch(this.multText, 64, 16, STYLE.title, 2.1, m);
      d.shake(m - 0.12, 5, 0.3);
    }
  }

  private drawTotal(d: Dots, u: number): void {
    const size = numberFor(this.totalText, 126);
    d.rays(64, 14, 14, u * 2.2, 8 * (1 - ramp(u, 0.7, 1.3)), 4);
    d.glow(64, 14, 80, 12 * (1 - ramp(u, 0, 0.35)));
    for (let i = 0; i < 4; i++) d.sparks(22 + i * 28, 14, u - i * 0.1, i * 71, 22, 95, 70, 1);
    const y = 2 + Math.floor((16 - size.font.h) / 2);
    const thump = 1 + 0.35 * Math.exp(-u * 12);
    if (thump > 1.03) d.printZoom(this.totalText, 64, y + size.font.h / 2, size, thump, u < 0.08 ? 15 : -1);
    else d.printC(this.totalText, 64, y, size);
    d.shine(this.totalText, 64, y, size, ramp(u, 0.35, 0.85));
    d.enter(this.sum, 64, 21, fit(this.sum, 126, SUMS), u - 0.1, "rise", 0.012);
    d.shake(u, 4, 0.3);
  }
}

const SUMS = [STYLE.bold, STYLE.small, STYLE.tiny];

/** The both-flippers progress report: pages of a headline and a detail. */
export class ReportScene implements DmdScene {
  readonly enter: Cut = "blinds";
  private t = 0;
  private page = 0;
  private pace = new Pace();

  constructor(
    private pages: string[][],
    private perPage = 1.8,
  ) {}

  update(dt: number, dmd: DotMatrix): boolean {
    this.t += dt;
    const page = Math.floor(this.t / this.perPage);
    if (page >= this.pages.length) return true;
    if (page !== this.page) {
      this.page = page;
      dmd.cut("push-up");
    }
    if (!this.pace.due(dt, dmd)) return false;
    const t = this.t - page * this.perPage;
    const [a, b = ""] = this.pages[page];
    dmd.clear();
    dmd.rect(0, 0, 128, 7, 6);
    dmd.print("REPORT", 2, 1, STYLE.tiny);
    for (let i = 0; i < this.pages.length; i++) dmd.rect(124 - (this.pages.length - 1 - i) * 5, 2, 3, 3, i === page ? 15 : 2);
    const top = lineFor(a, 126);
    const y = b ? 9 + Math.floor((11 - top.font.h) / 2) : 15;
    dmd.enter(a, 64, y, top, t - 0.05, "type", 0.015);
    dmd.shine(a, 64, y, top, ramp(t, 0.7, 1.1));
    const under = lineFor(b, 126);
    const y2 = 21 + Math.floor((11 - under.font.h) / 2);
    dmd.enter(b, 64, y2, under, t - 0.25, "type", 0.015);
    dmd.shine(b, 64, y2, under, ramp(t, 0.9, 1.3));
    return false;
  }
}

// ─────────────── attract ───────────────

interface Page {
  dur: number;
  enter: Cut;
  draw?: (d: DotMatrix, t: number) => void;
  /** Or a scene to play; one shorter than the page holds its last picture. */
  scene?: DmdScene;
}

/** What the attract show needs to know, asked afresh each time round. */
export interface AttractInfo {
  title: string;
  /** Every table's name: more than one adds the page that says so (flippers
   * browse the tables in attract). */
  tables: string[];
  /** Per-table rules-teaser cards (TableSpec.attractTips). */
  tips: string[][];
  top: () => { initials: string; score: number }[];
  /** How to start a game, two lines: polled, since the touch overlay can be
   * switched on and off from the settings while attract is running. */
  startHint: () => [string, string];
  /** A scene by name, when there is a picture for it. */
  scene: (key: string, text: SceneText) => DmdScene | undefined;
  /** The table's own scenes to show off. */
  showOff: () => [key: string, text: SceneText][];
}

/**
 * Attract-mode show reel: title, how to play, the table's own scenes, rules
 * teasers and the high-score table. Never finishes.
 */
export class AttractScene implements DmdScene {
  private t = 0;
  private i = -1;
  private pages: Page[] = [];
  private pace = new Pace();
  private stale = false;

  constructor(private info: AttractInfo) {}

  /** Coming back to attract starts the show again from the title. */
  invalidate(): void {
    this.stale = true;
  }

  private card(a: string, b: string, loud = false): Page {
    return { dur: 2.4, enter: "push-left", draw: (d, t) => drawCard(d, a, b, t, loud) };
  }

  private build(): Page[] {
    const { info } = this;
    const pages: Page[] = [];
    const title = info.scene("title", { caption: info.title });
    if (title) pages.push({ dur: 4, enter: "iris", scene: title });
    else
      pages.push({
        dur: 3,
        enter: "iris",
        draw: (d, t) => {
          const style = titleFor(info.title, 122);
          const y = 4 + Math.floor((13 - style.font.h) / 2);
          d.rays(64, 11, 14, t * 0.4, 6, 4);
          d.marquee(t, 9);
          d.enter(info.title, 64, y, style, t, "drop", 0.04);
          d.enter("PINBALL REVERIE", 64, 23, STYLE.tiny, t - 0.7, "type");
          d.shine(info.title, 64, y, style, ramp(t, 1, 1.6));
          d.shine(info.title, 64, y, style, ramp(t, 2, 2.6));
        },
      });
    const start = info.startHint();
    pages.push({ ...this.card(start[0], start[1], true), dur: 2.6 });
    if (info.tables.length > 1) {
      const n = String(info.tables.length);
      pages.push({
        dur: 0.7 + info.tables.length * 0.36,
        enter: "push-left",
        draw: (d, t) => {
          d.streaks(t, 31, 16, Math.PI, 50, 14, 6);
          d.glow(17, 16, 30, 5);
          d.punch(n, 17, 16, STYLE.score, 1.8, t);
          d.shake(t - SLAM_S);
          d.enter("TABLES", 82, 0, STYLE.title, t - 0.2);
          // their names roll past beneath, pausing for each to be read
          const at = Math.max(0, t - 0.5) / 0.36;
          const i = Math.floor(at);
          const roll = ease.inOut(ramp(at - i, 0.65, 1));
          for (let k = 0; k < 2; k++) {
            const name = info.tables[(i + k) % info.tables.length];
            const style = lineFor(name, 88);
            if (t > 0.5) d.printC(name, 82, 15 + Math.floor((9 - style.font.h) / 2) + (k - roll) * 11, style);
          }
          d.rect(36, 25, 92, 7, 0);
          d.rect(36, 13, 92, 1, 0);
          d.enter("FLIPPERS TO BROWSE", 82, 26, STYLE.tiny, t - 0.6, "type", 0.02);
        },
      });
    }
    for (const [key, text] of info.showOff().slice(0, 4)) {
      const scene = info.scene(key, text);
      if (scene) pages.push({ dur: text.loopS ?? 2.4, enter: scene.enter ?? "wipe", scene });
    }
    for (const tip of info.tips) pages.push(this.card(tip[0], tip[1] ?? ""));
    pages.push(this.scores());
    return pages;
  }

  /** The board: a header that stays and five places rolling past beneath. */
  private scores(): Page {
    const list = this.info.top().slice(0, 5);
    const rows = list.map((e, i) => [String(i + 1), e.initials, fmtScore(e.score)] as const);
    return {
      dur: list.length > 3 ? 4.4 : 3.2,
      enter: "push-up",
      draw: (d, t) => {
        if (!rows.length) return drawCard(d, "HIGH SCORES", "BE THE FIRST", t, false);
        const roll = (rows.length - 3) * 8 * ease.inOut(ramp(t, 1.9, 2.9));
        rows.forEach(([place, initials, score], i) => {
          const y = 9 + i * 8 - Math.max(0, roll);
          const u = ease.out(ramp(t, 0.15 + i * 0.12, 0.45 + i * 0.12));
          const x = lerp(132, 0, u);
          const style = i ? STYLE.small : TOP;
          d.print(place, x + 2, y, STYLE.smallDim);
          d.print(initials, x + 13, y, style);
          d.printR(score, x + 126, y, style);
          const light = ramp(t, 0.9 + i * 0.1, 1.4 + i * 0.1);
          d.shine(initials, 13 + widthOf(initials, style) / 2, y, style, light);
          d.shine(score, 126 - widthOf(score, style) / 2, y, style, light);
        });
        d.rect(0, 0, 128, 8, 0);
        d.rect(0, 0, 128, 7, 7);
        d.printC("HIGH SCORES", 64, 1, STYLE.tiny);
      },
    };
  }

  update(dt: number, dmd: DotMatrix): boolean {
    this.t += dt;
    const over = this.i >= 0 && this.t >= this.pages[this.i].dur;
    if (this.stale || this.i < 0 || over) {
      const first = this.i < 0;
      const next = this.stale || first ? 0 : (this.i + 1) % this.pages.length;
      if (next === 0) this.pages = this.build();
      this.i = next;
      this.t = 0;
      this.stale = false;
      this.pace.hurry();
      // coming in from another scene, the queue has already started a cut
      if (over && !dmd.cutting) dmd.cut(this.pages[next].enter);
    }
    const page = this.pages[this.i];
    if (page.scene) page.scene.update(dt, dmd);
    else if (this.pace.due(dt, dmd)) {
      dmd.clear();
      page.draw?.(dmd, this.t);
    }
    return false;
  }
}

const TOP = { font: STYLE.small.font, shade: 15 };

/**
 * High-score initials entry: flippers cycle the letter, plunger/start
 * confirms it. Game owns the entry state; this renders it. Never finishes:
 * Game leaves the phase when the third letter confirms.
 */
export class InitialsScene implements DmdScene {
  private t = 0;
  private pace = new Pace();
  private last = "";
  private changedAt = -1;

  constructor(private read: () => { letters: string[]; slot: number; score: number }) {}

  invalidate(): void {
    this.pace.hurry();
  }

  update(dt: number, dmd: DotMatrix): boolean {
    this.t += dt;
    const { t } = this;
    const s = this.read();
    const now = `${s.letters.join("")}${s.slot}`;
    if (now !== this.last) {
      this.last = now;
      this.changedAt = t;
      this.pace.hurry();
    }
    if (!this.pace.due(dt, dmd)) return false;
    dmd.clear();
    dmd.stars(t, 9, 22, -5, 0, 5);
    dmd.printC("ENTER INITIALS", 64, 0, STYLE.small);
    for (let i = 0; i < 3; i++) {
      const cx = 36 + i * 28;
      const on = i === s.slot;
      const ch = s.letters[i];
      const pulse = 0.5 + 0.5 * Math.sin(t * 9);
      if (on) {
        const pop = 1 + 0.35 * Math.max(0, 1 - (t - this.changedAt) / 0.12);
        dmd.glow(cx, 16, 18, 4 + 3 * pulse);
        if (ch !== " ") dmd.printZoom(ch, cx, 16, STYLE.title, pop);
        // arrows: the flippers turn the letter either way
        for (let k = 0; k < 4; k++) {
          dmd.rect(cx - 9 - k - pulse, 16 - (3 - k), 1, (3 - k) * 2 + 1, 13);
          dmd.rect(cx + 9 + k + pulse, 16 - (3 - k), 1, (3 - k) * 2 + 1, 13);
        }
        dmd.rect(cx - 5, 23, 10, 1, 15);
      } else {
        if (ch !== " ") dmd.printC(ch, cx, 10, i < s.slot ? STYLE.title : WAITING);
        dmd.rect(cx - 5, 23, 10, 1, i < s.slot ? 9 : 4);
      }
    }
    // the footer takes turns: together the hints and the score are too wide
    const page = Math.floor(t / 1.6) % 3;
    dmd.printC(page === 0 ? "FLIPPERS·PLUNGER" : page === 1 ? "OR TYPE A-Z" : fmtScore(s.score), 64, 25, STYLE.smallDim);
    return false;
  }
}

const WAITING = { font: STYLE.title.font, shade: 6 };
