import type { InstrumentName } from "./bank";
import type { Bank } from "./prepare";
import type { Sample } from "./synth";
import { zoneFor } from "./theory";

export interface Voice {
  buffer: AudioBuffer;
  /** Playback rate that gives the asked note. */
  rate: number;
  loop?: [start: number, end: number];
}

/**
 * Holds the samples a table plays (rendered by prepare.ts) and hands them out
 * as audio buffers. A sound that is not ready yet is simply not played.
 */
export class Sampler {
  private samples = new Map<string, Sample>();
  private buffers = new Map<string, { buffer: AudioBuffer; root: number; loop?: [number, number] }>();

  constructor(readonly bank: Bank) {}

  add(key: string, sample: Sample): void {
    this.samples.set(key, sample);
  }

  /** `take` picks between the takes of a sound effect. */
  get(ctx: BaseAudioContext, name: InstrumentName, note: number, take = 0): Voice | undefined {
    const inst = this.bank[name];
    const key = `${name}@${inst.foley ? inst.at[take % inst.at.length] : zoneFor(inst, note)}`;
    let b = this.buffers.get(key);
    if (!b) {
      const s = this.samples.get(key);
      if (!s) return undefined;
      const buffer = ctx.createBuffer(s.data.length, s.data[0].length, s.rate);
      s.data.forEach((ch, i) => buffer.getChannelData(i).set(ch));
      b = { buffer, root: s.root, loop: s.loop && [s.loop[0] / s.rate, s.loop[1] / s.rate] };
      this.buffers.set(key, b);
      this.samples.delete(key); // the buffer owns the sound now
    }
    return { buffer: b.buffer, rate: inst.foley ? 1 : 2 ** ((note - b.root) / 12), loop: b.loop };
  }
}
