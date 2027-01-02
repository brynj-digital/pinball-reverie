import type { TuneNote } from "../audio/notation";
import rules from "../../design/tables/orchestrion/rules.json";

/**
 * The Orchestrion's arranger: it turns what the ball knocked into the barrel
 * into a tune. The rhythm is the barrel's own and never changes; the order and
 * the notes are the player's. Pure: no clock and no random numbers, so it is
 * the same in the simulations, with the sound off and every time it is asked.
 */

export type Section = "pipes" | "bells" | "drums" | "keys" | "reeds";

/** One pin in the barrel: the step of the scale it sounds, and who put it in. */
export interface Pin {
  degree: number;
  from: Section;
}

export interface BarrelNote extends TuneNote {
  /** Which pin it is (two notes may share one in a tune that was filled up). */
  pin: number;
}

/** The five notes of the scale that agree with one another: do re mi so la. */
const FIVE = rules.notes.pipes;
const SLOTS = rules.barrel.slots;
const PINS = rules.barrel.pins;
/** The highest note, counted in steps of the five: the top bell. */
const TOP = 9;
/** Places in the five that rest on a question, and on the answer. */
const QUESTION = [1, 3];
const FIFTH = [3];
const HOME = [0];

const toFive = (degree: number): number => Math.floor(degree / 7) * 5 + FIVE.indexOf(((degree % 7) + 7) % 7);
const toDegree = (five: number): number => Math.floor(five / 5) * 7 + FIVE[five % 5];

/** The nearest step to `five` that is one of `places`, the lower of two. */
function nearest(five: number, places: readonly number[], not = -1): number {
  for (let far = 0; far <= TOP; far++)
    for (const s of [five - far, five + far]) if (s >= 0 && s <= TOP && s !== not && places.includes(s % 5)) return s;
  return five;
}

export interface Wanted {
  /** Repeat the finished bars until all four are full. */
  whole?: boolean;
  /** Leave the last note on the 5th, so that the tune wants to go round. */
  open?: boolean;
}

/**
 * The tune in the barrel, slot by slot. A leap of more than four steps changes
 * octave towards the note before it, a third equal note in a row moves to its
 * neighbour, slot 8 asks and slot 16 answers. It never leaves a note out.
 */
export function arrange(pins: readonly Pin[], { whole = false, open = false }: Wanted = {}): BarrelNote[] {
  if (!pins.length) return [];
  const bars = Math.max(1, Math.floor(pins.length / 4));
  const again = Math.min(pins.length, bars * 4);
  const count = whole ? PINS : pins.length;
  const out: number[] = [];
  const notes: BarrelNote[] = [];
  for (let i = 0; i < count; i++) {
    const pin = i < pins.length ? i : i % again;
    const [before, earlier] = [out[i - 1], out[i - 2]];
    let five = toFive(pins[pin].degree);
    if (before !== undefined) {
      if (five - before > 4) five -= 5;
      else if (before - five > 4) five += 5;
      if (five === before && before === earlier) five += five >= 5 ? -1 : 1;
      if (i === PINS / 2 - 1) five = nearest(before, QUESTION, before === earlier ? before : -1);
      if (i === PINS - 1) five = nearest(before, open ? FIFTH : HOME);
    }
    out.push(five);
    notes.push({ step: SLOTS[i], degree: toDegree(five), pin });
  }
  return notes;
}

/** As the barrel sounds while it is being filled: the pins there are, and the
 * last slot, which comes home from the start. That keeps the turn four bars
 * long, with silence where nobody has written anything yet. */
export function asItTurns(pins: readonly Pin[]): TuneNote[] {
  const notes: TuneNote[] = arrange(pins);
  if (notes.length && notes.length < PINS) notes.push({ step: SLOTS[PINS - 1], degree: notes[notes.length - 1].degree >= 4 ? 7 : 0 });
  return notes;
}

/** Sixteenths in one turn of the barrel. */
export const TURN = 64;

/** Twice through for THE PERFORMANCE: once left open, once home. */
export function twice(pins: readonly Pin[]): TuneNote[] {
  return [
    ...arrange(pins, { whole: true, open: true }),
    ...arrange(pins, { whole: true }).map((n) => ({ ...n, step: n.step + TURN })),
  ];
}

const NAMES = ["DO", "RE", "MI", "FA", "SO", "LA", "TI"];

/** A step of the scale in words: LOW DO to HIGH LA. */
export const nameOf = (degree: number): string => `${degree >= 7 ? "HIGH" : "LOW"} ${NAMES[degree % 7]}`;
