import type { Instrument } from "./bank";
import type { MusicState, Song, StatePlan } from "./notation";

/** Small questions that both the player and the preparation (prepare.ts) ask. */

/** MIDI note of a scale step above the song's tonic. */
export function degree(song: Song, deg: number): number {
  const { tonic, scale } = song.key;
  const k = Math.round(deg);
  const oct = Math.floor(k / scale.length);
  return tonic + scale[k - oct * scale.length] + 12 * oct;
}

/** The sampled pitch a note plays from. */
export function zoneFor(inst: Pick<Instrument, "at">, note: number): number {
  let best = inst.at[0];
  for (const a of inst.at) if (Math.abs(a - note) < Math.abs(best - note)) best = a;
  return best;
}

/** The plan a state plays, falling back to a simpler state's. */
export function planFor(song: Song, state: MusicState): StatePlan | undefined {
  const s = song.states;
  switch (state) {
    case "wizard":
      return s.wizard ?? s.multiball ?? s.mode ?? s.main;
    case "multiball":
      return s.multiball ?? s.mode ?? s.main;
    case "mode":
      return s.mode ?? s.main;
    default:
      return s[state];
  }
}
