import type { Instrument } from "./bank";
import { pitch, type Harmony, type Song, type Voice } from "./notation";

/**
 * The ear behind `ctx.note` and `ctx.perform`: which pitch a step of the scale
 * becomes so that it agrees with the music at the moment it sounds. Pure and
 * Node-safe; the Sequencer knows what is sounding and when.
 *
 * Two rules, and `npm run songcheck` holds every voice to them:
 *  - on a strong beat a note is a tone of the chord, elsewhere one of the
 *    scale the chord is in;
 *  - it is never a semitone away from anything sounding with it, in any octave
 *    (a major seventh above something is fine). That leaves out just the tones
 *    musicians avoid: F over Am7, C over Cmaj7. Only a tune may brush past
 *    one, between beats and on its way from one neighbour to the other.
 */

/** A semitone apart, or that and some octaves. */
export const rubs = (a: number, b: number): boolean => Math.abs(a - b) % 12 === 1;

/** Sets of pitch classes are twelve bits, so that a choice allocates nothing. */
const bit = (n: number): number => 1 << (((n % 12) + 12) % 12);
export const has = (tones: number, n: number): boolean => (tones & bit(n)) !== 0;

export function chordTones({ notes, bass }: Harmony): number {
  let set = bit(bass);
  for (const n of notes) set |= bit(n);
  return set;
}

/** The song's scale as the chord bends it: over E7 in A minor the G gives way
 * to the chord's G sharp. */
export function scaleTones({ key }: Song, chord: number): number {
  let scale = 0;
  for (const s of key.scale) scale |= bit(key.tonic + s);
  const foreign = chord & ~scale;
  let set = scale | chord;
  for (let n = 0; n < 12; n++) if (!has(chord, n) && (has(foreign, n + 1) || has(foreign, n - 1))) set &= ~bit(n);
  return set;
}

export interface Register {
  low: number;
  high: number;
  /** The tonic that step 0 stands for. */
  tonic: number;
}
export function registerOf(song: Song, voice: Voice): Register {
  const low = pitch(voice.low);
  return { low, high: pitch(voice.high), tonic: low + ((((song.key.tonic - low) % 12) + 12) % 12) };
}

/** The pitch a step of the scale asks for, inside the register. */
export function askedFor(song: Song, { low, high, tonic }: Register, degree: number): number {
  const { scale } = song.key;
  const k = Math.round(degree);
  const octave = Math.floor(k / scale.length);
  const n = tonic + scale[k - octave * scale.length] + 12 * octave;
  return n > high ? n - 12 * Math.ceil((n - high) / 12) : n < low ? n + 12 * Math.ceil((low - n) / 12) : n;
}

/** Semitones that going the wrong way is worth. */
const WRONG_WAY = 5;

/**
 * The tone nearest to `asked` out of `tones` that rubs against nothing
 * `sounding`. After `last` it goes up if the steps go up and down if they go
 * down (`way`), and it never repeats `last`: pass none to allow that. A note
 * that joins others in a chord stays a third or more from each (`chord`).
 */
export function choose(
  asked: number,
  { low, high }: Register,
  tones: number,
  sounding: readonly number[],
  last?: number,
  way = 0,
  chord?: readonly number[],
): number | undefined {
  let best: number | undefined;
  let least = Infinity;
  for (let n = low; n <= high; n++) {
    if (!has(tones, n) || n === last) continue;
    const far = Math.abs(n - asked) + (last !== undefined && way && Math.sign(n - last) !== way ? WRONG_WAY : 0);
    if (far >= least) continue;
    let clear = true;
    for (const s of sounding) if (rubs(n, s)) clear = false;
    if (chord) for (const c of chord) if (Math.abs(c - n) < 3) clear = false;
    if (clear) {
      best = n;
      least = far;
    }
  }
  return best;
}

/** Steps between two strong beats: every second beat, or the first of a bar
 * with an odd number of them. */
export const strongEvery = ({ steps, beat }: Song): number => ((steps / beat) % 2 === 0 ? 2 * beat : steps);

/** Steps between the points a voice's notes land on. */
export const gridOf = (song: Song, voice: Voice): number => voice.grid ?? Math.max(1, Math.floor(song.beat / 2));

/** The note that doubles another an octave away, if the instrument has one. */
export function octaveOf({ lo, hi }: Pick<Instrument, "lo" | "hi">, n: number): number | undefined {
  return n + 12 <= hi ? n + 12 : n - 12 >= lo ? n - 12 : undefined;
}
