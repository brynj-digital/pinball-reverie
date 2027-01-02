import { BANK, type Instrument, type InstrumentName } from "./bank";
import { compile, type Compiled, type MusicState, type Note, type Song } from "./notation";
import type { Layer, SfxDef } from "./sfx";
import { noise, seed, type Sample } from "./synth";
import { degree, zoneFor } from "./theory";
import { octaveOf, registerOf } from "./voices";

/**
 * Everything that has to be worked out before a table can be heard: its
 * song parsed into notes, and every sample that song and its effects play.
 * The game runs this in a worker (prepare.worker.ts), so none of it is ever
 * in the way of a frame; the scripts call it directly. Pure and Node-safe.
 */

/** An instrument without its recipe: what the player needs to know of it. */
export type Voicing = Omit<Instrument, "make">;
export type Bank = Record<InstrumentName, Voicing>;

/** What to prepare for: plain data, so it can be posted to the worker. */
export interface Order {
  song: Song;
  /** The table's effects by name, defaults included. */
  effects: Record<string, SfxDef>;
}

/** One finished piece. They come in this order: bank, score, room, samples. */
export type Product =
  | { kind: "bank"; bank: Bank }
  | { kind: "section"; name: string; section: Compiled }
  | { kind: "room"; rate: number; data: Float32Array<ArrayBuffer>[] }
  | { kind: "sample"; key: string; sample: Sample };

/** The fill before a change of state is compiled as a section of this name. */
export const FILL = "(fill)";
/** Rate of the reverb's impulse; the player fits it to the real one. */
const ROOM_RATE = 48000;
/** Pitches whose samples are rendered whatever the song asks for. */
const ALWAYS: [InstrumentName, number][] = [["rollWood", 0], ["rollMetal", 0], ["crash", 60]];

/** The sections a game can reach, in the order it is likely to. */
export function reachable(song: Song): string[] {
  const order: MusicState[] = ["ready", "main", "attract", "mode", "multiball", "wizard", "over", "initials"];
  return [...new Set([...order.flatMap((s) => song.states[s]?.play ?? []), ...Object.values(song.stings)])];
}

/** The pitch whose sample a note plays from (arpeggios use their middle). */
const soundsAt = (note: Note): number => note.n + (note.arp ? note.arp[note.arp.length >> 1] : 0);

export function* prepare({ song, effects }: Order): Generator<Product> {
  yield {
    kind: "bank",
    bank: Object.fromEntries(Object.entries(BANK).map(([k, { make: _, ...rest }]) => [k, rest])) as Bank,
  };

  const jobs = new Map<string, () => Sample>();
  const want = (name: InstrumentName, note: number): void => {
    const inst = BANK[name];
    for (const zone of inst.foley ? inst.at : [zoneFor(inst, note)])
      jobs.set(`${name}@${zone}`, () => inst.make(zone));
  };
  const wantLayer = (l: Layer, def: SfxDef): void => {
    const note = degree(song, l.deg ?? 0);
    // an effect that follows the harmony can land a tone to either side, and
    // one that climbs goes up the scale
    const top = def.rise ? def.rise[0] : 0;
    for (let k = 0; k <= top; k += 2) want(l.i, fold(BANK[l.i], degree(song, (l.deg ?? 0) + k)));
    if (def.chord) for (const d of [-2, 2]) want(l.i, fold(BANK[l.i], note + d));
  };
  for (const [name, note] of ALWAYS) want(name, note);
  for (const def of Object.values(effects)) for (const l of [...def.play, ...(def.tune ?? [])]) wantLayer(l, def);

  for (const name of reachable(song)) {
    const section = compile(song, song.sections[name]);
    for (const n of section.notes) want(song.tracks[n.track].i, soundsAt(n));
    yield { kind: "section", name, section };
  }
  yield { kind: "section", name: FILL, section: fill(song) };
  for (const t of Object.keys(song.fill)) want(song.tracks[t].i, song.tracks[t].n ?? 60);
  // a voice may be asked for any note of its register, and for its octave when
  // it plays a tune back
  for (const v of Object.values(song.voices ?? {})) {
    const { low, high } = registerOf(song, v);
    for (let n = low; n <= high; n++) for (const k of [n, octaveOf(BANK[v.i], n) ?? n]) want(v.i, k);
  }
  yield { kind: "room", rate: ROOM_RATE, data: room(song.reverb.secs, song.reverb.tone) };
  for (const [key, make] of jobs) yield { kind: "sample", key, sample: make() };
}

/** Octave shifts that bring a note into an instrument's range. */
export function fold({ lo, hi }: Pick<Instrument, "lo" | "hi">, note: number): number {
  let n = note;
  while (n > hi) n -= 12;
  while (n < lo) n += 12;
  return n;
}

/** One bar that is silent but for its last beat, where the drums lead out. */
function fill(song: Song): Compiled {
  const pad = ".".repeat(song.steps - song.beat);
  const parts = Object.entries(song.fill).map(([t, text]) => [t, pad + text.replace(/\s/g, "")]);
  return compile(song, { bars: 1, chords: Object.keys(song.chords)[0], parts: Object.fromEntries(parts) });
}

/** A short stereo room: decaying noise that darkens as it fades. */
function room(secs: number, tone: number): Float32Array<ArrayBuffer>[] {
  const n = Math.round(secs * ROOM_RATE);
  seed(12345);
  return [0, 1].map(() => {
    const d = new Float32Array(n);
    const fall = Math.exp(-5.5 / n);
    const open = 1 - Math.exp((-2 * Math.PI * tone) / ROOM_RATE);
    const close = 1 - Math.exp((-2 * Math.PI * tone * 0.25) / ROOM_RATE);
    let level = 1;
    let y = 0;
    let energy = 0;
    for (let i = 0; i < n; i++) {
      y += (noise() - y) * (open + (close - open) * (i / n));
      d[i] = y * level * Math.min(1, i / (0.004 * ROOM_RATE));
      level *= fall;
      energy += d[i] * d[i];
    }
    const g = 1 / Math.sqrt(energy);
    for (let i = 0; i < n; i++) d[i] *= g;
    return d;
  });
}
