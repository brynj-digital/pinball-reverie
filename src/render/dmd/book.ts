import type { Cut } from "./cuts";
import type { DmdScene } from "./DmdScene";
import type { DotMatrix } from "./DotMatrix";
import type { Dots, Sprite } from "./Dots";

/**
 * A table's book of scenes: `src/render/dmd/scenes/<table>.ts` exports one as
 * its default. A scene is a plain function of time that draws the whole panel
 * from black. It shows what the rules decided and decides nothing itself, and
 * it must run in Node (no DOM, no Vite imports): simcheck plays every scene.
 */

/** What a table's rules hand over with a scene's name. */
export interface SceneText {
  /** The headline: what just happened. */
  caption?: string;
  /** A second line: what to do next, or a count. */
  sub?: string;
  /** Points, shown in big numerals. */
  value?: number;
  /** Which of a set are done, in order: letters, lamps, shots of a game. */
  marks?: readonly (boolean | null)[];
  /** Play for this many seconds instead of the scene's own length. */
  loopS?: number;
  /**
   * State for a scene the player is playing (video modes), read every frame.
   * The scene runs until this returns undefined; the rules own every timer.
   * A table with no picture for it shows the `caption` and `sub` in here, if
   * there are any, as they change.
   */
  live?: () => object | undefined;
}

/** A timed mode the player is in the middle of (`TableLogic.dmdMode`). */
export interface DmdMode {
  title: string;
  /** Seconds left, and how many it started with. */
  left: number;
  total: number;
  /** What the mode's big shot pays, if one number says it, and that shot's
   * name in a word of up to eight letters (JACKPOT). */
  value?: number;
  label?: string;
}

/** Everything a scene gets to draw from. One object, reused each frame. */
export interface Shot {
  /** Seconds since the scene began. */
  t: number;
  /** Seconds it will run (0 for a live scene, which cannot know). */
  dur: number;
  caption: string;
  sub: string;
  /** Points, ready to print ("" when there are none). */
  points: string;
  value: number;
  marks: readonly (boolean | null)[];
  /** The latest answer from `SceneText.live`. */
  live: object | undefined;
  /** A sprite from the table's sheet (an empty one if it is not there). */
  art: (name: string) => Sprite;
}

export interface SceneDef {
  /** Seconds it runs unless the rules say otherwise. */
  durS: number;
  /** How it takes the panel. Default "wipe". */
  enter?: Cut;
  /** How it gives the panel back. Default "wipe". */
  exit?: Cut;
  /** Pictures a second. Leave it out: the default is 30, and 60 for as long
   * as something slams. A game the player is steering wants 60. */
  fps?: number;
  draw(d: Dots, s: Shot): void;
}

export interface SceneBook {
  scenes: Record<string, SceneDef>;
  /**
   * What lives behind the score, `t` seconds in. Keep it at level 4 or lower
   * and slow. `mode` is the running mode's title, if any.
   */
  ambient?(d: Dots, t: number, art: Shot["art"], mode: string | undefined): void;
  /** Scenes for the attract show, with words to show off in. */
  attract?: [key: string, text: SceneText][];
}

/** Thousands commas, without the cost of toLocaleString inside a frame. */
export function fmtScore(n: number): string {
  const digits = String(Math.round(Math.abs(n)));
  let out = "";
  for (let i = 0; i < digits.length; i++) {
    if (i && (digits.length - i) % 3 === 0) out += ",";
    out += digits[i];
  }
  return n < 0 ? `-${out}` : out;
}

/** Holds a scene to so many pictures a second on any screen. */
export class Pace {
  private since = 1;

  /**
   * Whether a picture is due this frame: thirty a second, and sixty while the
   * last one had something flying at the panel (`Dots.rush`).
   */
  due(dt: number, d: Dots, fps = d.rush ? 60 : 30): boolean {
    this.since += dt;
    // 4 ms of slack, so a 60 Hz screen does not drop every other frame
    if (this.since < 1 / fps - 0.004) return false;
    this.since = Math.min(0, this.since - 1 / fps);
    return true;
  }

  /** Draw on the next frame whatever the pace. */
  hurry(): void {
    this.since = 1;
  }
}

/** Plays one scene from a book. */
export class BookScene implements DmdScene {
  readonly enter: Cut;
  readonly exit: Cut;
  private pace = new Pace();
  private shot: Shot;

  constructor(
    private def: SceneDef,
    private text: SceneText,
    art: Shot["art"],
  ) {
    this.enter = def.enter ?? "wipe";
    this.exit = def.exit ?? "wipe";
    this.shot = {
      t: 0,
      dur: text.live ? 0 : (text.loopS ?? def.durS),
      caption: text.caption ?? "",
      sub: text.sub ?? "",
      points: text.value === undefined ? "" : fmtScore(text.value),
      value: text.value ?? 0,
      marks: text.marks ?? [],
      live: undefined,
      art,
    };
  }

  invalidate(): void {
    this.pace.hurry();
  }

  update(dt: number, dmd: DotMatrix): boolean {
    const s = this.shot;
    s.t += dt;
    if (this.text.live) {
      s.live = this.text.live();
      if (!s.live) return true;
    } else if (s.t >= s.dur) return true;
    if (this.pace.due(dt, dmd, this.def.fps)) {
      dmd.clear();
      this.def.draw(dmd, s);
    }
    return false;
  }
}
