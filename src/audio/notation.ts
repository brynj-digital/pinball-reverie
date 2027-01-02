/**
 * Songs as text.
 *
 * A song is a set of short SECTIONS; each section gives some TRACKS a part,
 * and each game state (ready, main, mode, multiball, ...) plays a list of
 * sections. `|` separates bars and every bar must add up, so a slip is caught
 * by `npm run songcheck` and not by ear.
 *
 * MELODIC PARTS: notes with a length in steps (a step is a sixteenth in 4/4).
 *
 *   A4:4          a note, four steps long; the length sticks until it changes
 *   r:2           a rest             -:4    a tie: holds the last note longer
 *   =B4:2         glide from the last note without striking again
 *   /A4  A4\      slide up into the note; fall off the end of it
 *   A4:8~         vibrato, after a short delay, as a player would
 *   !A4  ?A4      accent; ghost note
 *   [A3 C4 E4]:8  a chord            [Am9]:8    one named in `chords`
 *   {Am9}:8       the same chord as a tracker arpeggio: one voice, cycling
 *   v60           volume of the notes that follow, in percent
 *
 * GRID PARTS, for drum tracks: one character per step; spaces are ignored.
 *
 *   x X o .       hit, accent, ghost, nothing      h m l    high, mid, low tom
 *
 * CHORD PARTS begin with @ and play the section's own chords through a rhythm
 * that repeats for as long as the section lasts:
 *
 *   @x-------x--x---    x strikes the chord (X accent, o ghost), - holds it
 *   @0.1.2.1            digits pick one note of the voicing, past the top of
 *                       it an octave higher
 *   @a---a---           the chord as a tracker arpeggio
 *
 * ( ... )4 repeats what is inside, bar lines included: (x...|)4 is four bars.
 */
import type { InstrumentName } from "./bank";

export type MusicState = "attract" | "ready" | "main" | "mode" | "multiball" | "wizard" | "over" | "initials";
export const MUSIC_STATES: MusicState[] = [
  "attract", "ready", "main", "mode", "multiball", "wizard", "over", "initials",
];
export type Stinger = "lost" | "saved" | "jackpot" | "super" | "bonus" | "start";
export const STINGERS: Stinger[] = ["lost", "saved", "jackpot", "super", "bonus", "start"];

export interface Track {
  i: InstrumentName;
  /** Level, 0 to 1. */
  v: number;
  /** -1 left to 1 right. */
  pan?: number;
  /** Sends to the song's echo and reverb. */
  echo?: number;
  rev?: number;
  /** Lets every note ring out instead of stopping at its written length. */
  ring?: boolean;
  /** A grid part; `n` is the note it strikes (60, or 48 for toms). */
  drum?: boolean;
  n?: number;
  /** In `main` only: silent until the table's progress reaches this (0 to 1).
   * Give it something a player would notice, such as a second tune. */
  from?: number;
  /** In `main` and `wizard`: silent until the rules say this part is awake
   * (TableLogic.awake), and then from the next bar. For tracks that join in whatever order the player
   * brings them in, where `from` has one order only. */
  part?: string;
}

/**
 * A voice that plays what the ball does: table logic calls `ctx.note` with a
 * step of the scale, and the note lands on the next point of the voice's grid,
 * moved to a pitch that agrees with the music there (src/audio/voices.ts).
 */
export interface Voice extends Pick<Track, "i" | "v" | "pan" | "echo" | "rev" | "ring"> {
  /** Its register, an octave at least. Step 0 is the first tonic from `low`
   * up; steps that leave the register come back in an octave away. */
  low: string;
  high: string;
  /** Steps of the song between two points a note can land on (default half a
   * beat). Busy play may use the points halfway between. */
  grid?: number;
  /** Tracks that rest while this voice performs a tune (ctx.perform). */
  rests?: string[];
}

/** One note for a voice, from a table's rules. */
export interface NoteCall {
  /** A name from the song's `voices`. */
  voice: string;
  /** Steps up the scale: 0 the tonic, 7 the tonic above it. */
  degree: number;
  /** Where it happened, in metres across the table. */
  x?: number;
  /** How hard, 0 to 1. */
  v?: number;
}

/** One note of a recorded tune: `step` in sixteenths from its beginning. */
export interface TuneNote {
  step: number;
  degree: number;
}

export interface Section {
  bars: number;
  /** One or more chord names per bar, sharing it equally. */
  chords: string;
  parts: Record<string, string>;
  bpm?: number;
  swing?: number;
  /** Overall level (default 1): verses under choruses, a quiet bridge. */
  v?: number;
}

export interface StatePlan {
  play: string[];
  /** Play through once and rest. Otherwise loop from entry `from`. */
  once?: boolean;
  from?: number;
  /** Overall level of this state (default 1). */
  v?: number;
}

export interface Song {
  title: string;
  bpm: number;
  /** Steps in a bar and in a beat: 16/4 is 4/4, 12/4 is 3/4, 12/3 is 12/8. */
  steps: number;
  beat: number;
  /** Delay of every second step, as a fraction of a step. */
  swing?: number;
  /** Tonic (MIDI) and scale: effects that need a key take it from here. */
  key: { tonic: number; scale: number[] };
  /** Voicings, low to high. The name's root letter is its bass note. */
  chords: Record<string, string>;
  /** Tempo-locked stereo echo: delay in steps, regeneration, darkness. */
  echo: { steps: number; feedback: number; tone: number };
  reverb: { secs: number; tone: number };
  tracks: Record<string, Track>;
  /** What the player's shots play on, if the table has any (ctx.note). */
  voices?: Record<string, Voice>;
  sections: Record<string, Section>;
  /** A state left out falls back: wizard, multiball, mode, then main. */
  states: Partial<Record<MusicState, StatePlan>> & { main: StatePlan };
  /** Short phrases over the music. `lost`, `bonus` and `start` lead into
   * another state, so their sections set a bpm; the others take the tempo of
   * the music they interrupt. */
  stings: Partial<Record<Stinger, string>>;
  /** One beat of drums that leads into a change of state. */
  fill: Record<string, string>;
  /** Trim to bring the song to the house level (STYLE-GUIDE, Audio). */
  gain?: number;
}

export interface Note {
  /** Start and length in steps. */
  at: number;
  len: number;
  track: string;
  n: number;
  /** 0 to about 1.2. */
  v: number;
  slide?: boolean;
  fall?: boolean;
  vib?: boolean;
  /** Other notes of a tracker arpeggio, in semitones above `n`. */
  arp?: number[];
  /** Pitches glided to: [steps after the start, MIDI note]. */
  glide?: [number, number][];
}

export interface Harmony {
  at: number;
  name: string;
  /** The voicing. */
  notes: number[];
  /** Pitch class of the bass: the root, or the letter after a slash. */
  bass: number;
}

export interface Compiled {
  steps: number;
  notes: Note[];
  harmony: Harmony[];
}

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function pitch(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`"${name}" is not a note`);
  return LETTER[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12 * (Number(m[3]) + 1);
}

const voicing = (song: Song, text: string): number[] => {
  const notes = song.chords[text] ?? text;
  return notes.trim().split(/\s+/).map(pitch);
};

function bassOf(name: string): number {
  const m = /^([A-G])([#b]?)/.exec(name.split("/").pop()!);
  if (!m) throw new Error(`chord "${name}" has no bass letter`);
  return (LETTER[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12) % 12;
}

const expand = (text: string): string => {
  let out = text;
  for (let n = 0; n < 8 && out.includes("("); n++)
    out = out.replace(/\(([^()]*)\)(\d+)/g, (_, body: string, times: string) => `${body} `.repeat(Number(times)));
  return out;
};
const barsOf = (text: string): string[] =>
  expand(text)
    .split("|")
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

export function harmonyOf(song: Song, section: Section): Harmony[] {
  const out: Harmony[] = [];
  const bars = barsOf(section.chords);
  if (bars.length !== section.bars) throw new Error(`chords: ${bars.length} bars, expected ${section.bars}`);
  bars.forEach((bar, b) => {
    const names = bar.split(/\s+/);
    names.forEach((name, i) => {
      if (!song.chords[name]) throw new Error(`chord "${name}" has no voicing`);
      const at = b * song.steps + Math.round((i * song.steps) / names.length);
      out.push({ at, name, notes: voicing(song, name), bass: bassOf(name) });
    });
  });
  return out;
}

const LEVEL = { normal: 0.8, accent: 1.05, ghost: 0.42 };
const TOMS: Record<string, number> = { h: 5, m: 0, l: -5 };

function grid(song: Song, section: Section, track: string, text: string, out: Note[]): void {
  const cells = expand(text).replace(/[\s|]/g, "");
  const total = section.bars * song.steps;
  if (!cells.length || total % cells.length !== 0 || cells.length % song.steps !== 0)
    throw new Error(`${track}: ${cells.length} steps do not fit ${section.bars} bars of ${song.steps}`);
  const base = song.tracks[track].n ?? 60;
  for (let at = 0; at < total; at++) {
    const c = cells[at % cells.length];
    if (c === ".") continue;
    const low = c.toLowerCase();
    if (!"xo".includes(low) && !(low in TOMS)) throw new Error(`${track}: "${c}" is not a drum step`);
    const v = c === "o" ? LEVEL.ghost : c !== low ? LEVEL.accent : LEVEL.normal;
    out.push({ at, len: 1, track, n: base + (TOMS[low] ?? 0), v });
  }
}

function chordal(song: Song, section: Section, track: string, text: string, out: Note[]): void {
  const cells = expand(text.slice(1)).replace(/[\s|]/g, "");
  const total = section.bars * song.steps;
  if (!cells.length || total % cells.length !== 0)
    throw new Error(`${track}: a rhythm of ${cells.length} steps does not fit ${section.bars} bars`);
  const harmony = harmonyOf(song, section);
  let h = 0;
  for (let at = 0; at < total; at++) {
    while (h + 1 < harmony.length && harmony[h + 1].at <= at) h++;
    const c = cells[at % cells.length];
    if (c === "." || c === "-") continue;
    let len = 1;
    // hold to the next strike, but never past a change of chord
    const until = h + 1 < harmony.length ? harmony[h + 1].at : total;
    while (at + len < until && cells[(at + len) % cells.length] === "-") len++;
    const notes = harmony[h].notes;
    if (c >= "0" && c <= "9") {
      const k = Number(c);
      const n = notes[k % notes.length] + 12 * Math.floor(k / notes.length);
      out.push({ at, len, track, n, v: LEVEL.normal });
    } else if (c === "a") {
      out.push({ at, len, track, n: notes[0], v: LEVEL.normal, arp: notes.slice(1).map((n) => n - notes[0]) });
    } else if ("xXo".includes(c)) {
      const v = c === "X" ? LEVEL.accent : c === "o" ? LEVEL.ghost : LEVEL.normal;
      for (const n of notes) out.push({ at, len, track, n, v });
    } else throw new Error(`${track}: "${c}" is not a chord step`);
  }
}

const TOKEN = /(v\d+)|([/=!?]*)(\[[^\]]*\]|\{[^}]*\}|[A-G][#b]?\d|r|-)(?::(\d+))?([~\\]*)/g;

function melodic(song: Song, section: Section, track: string, text: string, out: Note[]): void {
  const bars = barsOf(text);
  if (bars.length !== section.bars) throw new Error(`${track}: ${bars.length} bars, expected ${section.bars}`);
  let len = 4;
  let vol = 1;
  let held: Note[] = [];
  bars.forEach((bar, b) => {
    let at = b * song.steps;
    const rest = bar.replace(TOKEN, "").trim();
    if (rest) throw new Error(`${track} bar ${b + 1}: cannot read "${rest}"`);
    for (const m of bar.matchAll(TOKEN)) {
      if (m[1]) {
        vol = Number(m[1].slice(1)) / 100;
        continue;
      }
      const [, , before, what, length, after] = m;
      if (length) len = Number(length);
      if (what === "r") held = [];
      else if (what === "-") for (const n of held) n.len += len;
      else if (before.includes("=")) {
        for (const n of held) {
          (n.glide ??= []).push([at - n.at, pitch(what)]);
          n.len += len;
          if (after.includes("~")) n.vib = true;
          if (after.includes("\\")) n.fall = true;
        }
        if (!held.length) throw new Error(`${track} bar ${b + 1}: nothing to glide from`);
      } else {
        const v = vol * (before.includes("!") ? LEVEL.accent : before.includes("?") ? LEVEL.ghost : LEVEL.normal);
        const note: Note = { at, len, track, n: 0, v };
        if (before.includes("/")) note.slide = true;
        if (after.includes("~")) note.vib = true;
        if (after.includes("\\")) note.fall = true;
        const inner = what.slice(1, -1);
        if (what[0] === "[") held = voicing(song, inner).map((n) => ({ ...note, n }));
        else if (what[0] === "{") {
          const ns = voicing(song, inner);
          held = [{ ...note, n: ns[0], arp: ns.slice(1).map((n) => n - ns[0]) }];
        } else held = [{ ...note, n: pitch(what) }];
        out.push(...held);
      }
      at += len;
    }
    const got = at - b * song.steps;
    if (got !== song.steps) throw new Error(`${track} bar ${b + 1}: ${got} steps, expected ${song.steps}`);
  });
}

/** Turn one section's text into notes, in time order. */
export function compile(song: Song, section: Section): Compiled {
  const notes: Note[] = [];
  for (const [track, text] of Object.entries(section.parts)) {
    const t = song.tracks[track];
    if (!t) throw new Error(`part for "${track}", which is not a track`);
    if (t.drum) grid(song, section, track, text, notes);
    else if (text.startsWith("@")) chordal(song, section, track, text, notes);
    else melodic(song, section, track, text, notes);
  }
  notes.sort((a, b) => a.at - b.at);
  return { steps: section.bars * song.steps, notes, harmony: harmonyOf(song, section) };
}
