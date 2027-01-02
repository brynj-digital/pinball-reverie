import { BookScene, fmtScore, type SceneBook, type SceneText } from "./book";
import { MessageScene, SequenceScene, type DmdScene } from "./DmdScene";
import { NO_SPRITE, type Dots, type Sprite } from "./Dots";
import { sharedScenes } from "./shared";
import { bakeSheet } from "./sheet";

/** A table's book and the text of its sprite sheet, both still on the way. */
export type BookLoad = [Promise<SceneBook>, Promise<string>];

/**
 * Finds scenes by name: the table's own book first, then the ones every table
 * shares, then plain words. Nothing waits for the book: until it is here (or
 * if it never comes) a table simply gets its words.
 */
export class SceneLibrary {
  private book: SceneBook | undefined;
  private sprites = new Map<string, Sprite>();
  private readonly art = (name: string): Sprite => this.sprites.get(name) ?? NO_SPRITE;

  load([book, sheet]: BookLoad, ready: () => void): void {
    Promise.all([book, sheet.then(bakeSheet)]).then(
      ([b, sprites]) => {
        this.sprites = sprites;
        this.book = b;
        ready();
      },
      (err: unknown) => console.error("display scenes failed to load, using words", err),
    );
  }

  /** Whether a picture exists for this name right now. */
  has(key: string): boolean {
    return !!(this.book?.scenes[key] ?? sharedScenes[key]);
  }

  scene(key: string, text: SceneText = {}): DmdScene {
    const def = this.book?.scenes[key] ?? sharedScenes[key];
    return def ? new BookScene(def, text, this.art) : wordsFor(text);
  }

  /** Scenes the table wants in its attract show. */
  get attract(): [key: string, text: SceneText][] {
    return this.book?.attract ?? [];
  }

  readonly ambient = (d: Dots, t: number, mode: string | undefined): void => {
    this.book?.ambient?.(d, t, this.art, mode);
  };
}

/** The same news without a picture. */
function wordsFor({ caption = "", sub = "", value, loopS, live }: SceneText): DmdScene {
  const points = value === undefined ? "" : fmtScore(value);
  if (live) return new LiveWords(live, caption, sub);
  const first = new MessageScene([[caption || sub || points, caption ? points || sub : ""]], loopS ?? 1.4);
  return sub && points ? new SequenceScene([first, new MessageScene([[sub]], 1)]) : first;
}

/** A video mode with no picture: its words, for as long as the rules run it. */
class LiveWords implements DmdScene {
  private card: string[];
  private words: MessageScene;

  constructor(
    private live: () => { caption?: string; sub?: string } | undefined,
    caption: string,
    sub: string,
  ) {
    this.card = [caption, sub];
    this.words = new MessageScene([this.card], 1e6);
  }

  update(...args: Parameters<DmdScene["update"]>): boolean {
    const now = this.live();
    if (!now) return true;
    this.card[0] = now.caption ?? this.card[0];
    this.card[1] = now.sub ?? this.card[1];
    return this.words.update(...args);
  }
}
