import { CATALOGUE, type TableId } from "../table/catalogue";
import type { AudioEngine, MusicSource, TableSound } from "./AudioEngine";
import type { NoteCall, Song, TuneNote } from "./notation";
import type { Product } from "./prepare";
import Preparer from "./prepare.worker?worker";
import type { Palette, SfxName, SfxOpts } from "./sfx";

// one chunk for each table's music and one for its effects (Vite only: this
// module must stay out of the Node scripts)
const SONGS = import.meta.glob<Song>("./music/*.ts", { import: "default" });
const PALETTES = import.meta.glob<Palette>("./palettes/*.ts", { import: "default" });

/** A draft with no song of its own yet borrows one, to be played with. */
const STAND_IN: TableId = "moondial";

export async function loadSound(table: TableId): Promise<TableSound> {
  const id = CATALOGUE[table].draft && !SONGS[`./music/${table}.ts`] ? STAND_IN : table;
  const [song, palette] = await Promise.all([SONGS[`./music/${id}.ts`](), PALETTES[`./palettes/${id}.ts`]()]);
  return { song, palette };
}

/**
 * The game's side of its sound. The engine and the chosen table's music come
 * in chunks of their own once the game is on its way to the screen, and a
 * worker turns them into samples, so sound never holds up a frame. Until it
 * is ready, and for good if any of that fails, every call here does nothing.
 */
export class Sound {
  private engine?: AudioEngine;
  private volumes: [sfx: number, music: number] = [0, 0];

  /** `width` is the playfield's, in metres. */
  load(id: TableId, width: number): void {
    this.begin(id, width).catch((err: unknown) => console.warn("no sound for this table", err));
  }

  private async begin(id: TableId, width: number): Promise<void> {
    const worker = new Preparer();
    // heard from the start: a worker that is missing says so at once, and once
    const broken = new Promise<never>((_, reject) => {
      worker.onerror = (e) => reject(new Error(e.message || "the worker did not start"));
    });
    try {
      const chunks = Promise.all([import("./AudioEngine"), loadSound(id)]);
      const [{ AudioEngine }, sound] = await Promise.race([broken, chunks]);
      const engine = new AudioEngine();
      engine.width = width;
      engine.setVolumes(...this.volumes);
      this.engine = engine;
      const ready = new Promise<void>((done) => {
        worker.onmessage = ({ data }: MessageEvent<Product | null>) => {
          engine.take(data);
          if (!data) done();
        };
        worker.postMessage(engine.use(sound));
      });
      await Promise.race([broken, ready]);
    } finally {
      worker.terminate();
    }
  }

  setVolumes(sfx: number, music: number): void {
    this.volumes = [sfx, music];
    this.engine?.setVolumes(sfx, music);
  }

  sfx(name: SfxName, o?: SfxOpts): void {
    this.engine?.sfx(name, o);
  }

  note(n: NoteCall): void {
    this.engine?.note(n);
  }

  perform(tune: readonly TuneNote[], voice: string): void {
    this.engine?.perform(tune, voice);
  }

  beat(): number | undefined {
    return this.engine?.beat();
  }

  tuneAt(): number | undefined {
    return this.engine?.tuneAt();
  }

  update(phase: string, launched: boolean, tilted: boolean, paused: boolean, logic: MusicSource): void {
    this.engine?.update(phase, launched, tilted, paused, logic);
  }

  roll(speed: number, onMetal: boolean): void {
    this.engine?.roll(speed, onMetal);
  }
}
