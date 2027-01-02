import type { Sampler } from "./Sampler";

/** Seconds between updates: the ear cannot follow faster, and it spares the frame loop. */
const PERIOD = 0.06;
/** A surface silent for this long is torn down, and its automation with it. */
const REST = 1.2;

interface Surface {
  src: AudioBufferSourceNode;
  tone: BiquadFilterNode;
  gain: GainNode;
  u: number;
  quietSince: number;
}

const RANGE = { rollWood: [380, 2600], rollMetal: [1400, 5200] } as const;
type Bed = keyof typeof RANGE;

/**
 * The ball rolling: one loop for the wooden playfield and one for wire and
 * ramps, faded and brightened by speed. Quiet enough that you would only
 * notice it if it stopped.
 */
export class Rolling {
  private surfaces: Partial<Record<Bed, Surface>> = {};
  private last = -1;

  constructor(
    private ctx: BaseAudioContext,
    private out: AudioNode,
    private sampler: Sampler,
  ) {}

  /** `speed` in metres a second; 0 for a ball that is held, still or gone. */
  update(now: number, speed: number, onMetal: boolean): void {
    // silence never waits: a pause asks for it once and then says no more
    if (speed > 0 && now - this.last < PERIOD) return;
    this.last = now;
    const u = Math.min(1, Math.max(0, (speed - 0.06) / 2.2));
    this.set("rollWood", now, onMetal ? 0 : u);
    this.set("rollMetal", now, onMetal ? u : 0);
  }

  /** Silence for good. */
  stop(): void {
    this.out.disconnect();
  }

  private set(bed: Bed, now: number, u: number): void {
    let s = this.surfaces[bed];
    if (!s) {
      if (u === 0) return;
      s = this.start(bed);
      if (!s) return;
      this.surfaces[bed] = s;
    }
    if (u > 0) s.quietSince = now;
    else if (s.u === 0 && now - s.quietSince > REST) {
      s.src.stop();
      s.gain.disconnect();
      delete this.surfaces[bed];
      return;
    }
    if (Math.abs(u - s.u) < 0.03 && (u > 0 || s.u === 0)) return;
    s.u = u;
    const [low, high] = RANGE[bed];
    s.gain.gain.setTargetAtTime(Math.sqrt(u) * 0.6, now, u ? 0.05 : 0.09);
    s.tone.frequency.setTargetAtTime(low + (high - low) * u, now, 0.08);
    s.src.playbackRate.setTargetAtTime(0.7 + 0.6 * u, now, 0.1);
  }

  private start(bed: Bed): Surface | undefined {
    const v = this.sampler.get(this.ctx, bed, 0);
    if (!v) return undefined;
    const src = this.ctx.createBufferSource();
    src.buffer = v.buffer;
    src.loop = true;
    const tone = this.ctx.createBiquadFilter();
    tone.type = "lowpass";
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(tone);
    tone.connect(gain);
    gain.connect(this.out);
    src.start();
    return { src, tone, gain, u: 0, quietSince: 0 };
  }
}
