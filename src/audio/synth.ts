/**
 * Building blocks for the sampled instruments: band-limited wavetables,
 * filters, seeded noise and clean loops, in plain TypeScript with no browser
 * APIs, so the same code runs in the game and in `npm run songcheck`.
 *
 * Every sound is rendered once to a Float32Array (src/audio/bank.ts) and only
 * played back after that. Two rules keep the results clean:
 *  - a wavetable carries no harmonic that would alias when its sample is
 *    transposed up by the widest step the bank allows;
 *  - a looped sample holds a whole number of cycles of every partial, so the
 *    loop point is a continuation of the wave and not a splice.
 */

export interface Sample {
  /** One channel, or two for the wide sounds. */
  data: Float32Array[];
  rate: number;
  /** MIDI pitch the sample really sounds at (fractional: loops round it). */
  root: number;
  /** Loop start and end in samples. Absent: the sound dies away by itself. */
  loop?: [number, number];
}

export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
const toMidi = (f: number): number => 69 + 12 * Math.log2(f / 440);

// ── noise ──────────────────────────────────────────────────────────────────

// in an array, where the engine keeps it as a plain 32-bit integer
const rng = new Int32Array([1]);
/** Every sound seeds its own noise, so a render is the same on every machine. */
export function seed(n: number): void {
  rng[0] = (n * 2654435761) | 1;
}
/** White noise, -1 to 1 (xorshift). Never Math.random: the sims own that. */
export function noise(): number {
  let r = rng[0];
  r ^= r << 13;
  r ^= r >>> 17;
  r ^= r << 5;
  rng[0] = r;
  return r / 2147483648;
}

// ── wavetables ─────────────────────────────────────────────────────────────

const SIZE = 2048;
const MASK = SIZE - 1;
const SINE = new Float32Array(SIZE + 1);
for (let i = 0; i <= SIZE; i++) SINE[i] = Math.sin((i / SIZE) * Math.PI * 2);

/** Sine of a phase in cycles (any non-negative number). */
export function sine(phase: number): number {
  const p = phase * SIZE;
  const i = p | 0;
  return SINE[i & MASK] + (SINE[(i & MASK) + 1] - SINE[i & MASK]) * (p - i);
}

/** Read a one-cycle table at a phase in cycles. */
export function read(table: Float32Array, phase: number): number {
  const p = phase * SIZE;
  const i = p | 0;
  const k = i & MASK;
  return table[k] + (table[k + 1] - table[k]) * (p - i);
}

/** Widest upward transposition a sample is played at, as a ratio. */
const HEADROOM = 1.3;

/**
 * One cycle built from harmonic levels: `amp(h, f)` is the level of harmonic
 * `h`, which sounds at `f` Hz. Filters that do not move belong in here, where
 * they cost nothing per sample.
 */
export function table(
  f0: number,
  rate: number,
  amp: (h: number, f: number) => number,
  top = 15000,
): Float32Array {
  const out = new Float32Array(SIZE + 1);
  const half = SIZE / 2;
  const limit = Math.min(top, rate / 2 / HEADROOM);
  for (let h = 1; h * f0 < limit && h < SIZE / 4; h++) {
    const a = amp(h, h * f0);
    if (Math.abs(a) < 1e-4) continue;
    for (let i = 0, k = 0; i < half; i++, k = (k + h) & MASK) out[i] += a * SINE[k];
  }
  let peak = 1e-9;
  for (let i = 0; i < half; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0; i < half; i++) out[i] /= peak;
  // a sum of sines: the second half is the first one backwards, upside down
  for (let i = 1; i < half; i++) out[SIZE - i] = -out[i];
  return out;
}

export const sawAmp = (h: number): number => 1 / h;
export const pulseAmp =
  (duty: number) =>
  (h: number): number =>
    Math.sin(Math.PI * h * duty) / h;
/** Gentle lowpass tilt: unity below `fc`, `order` poles above it. */
export const tilt = (f: number, fc: number, order = 2): number =>
  1 / Math.sqrt(1 + (f / fc) ** (2 * order));
/** A resonance: 1 at the centre, falling away over `width` Hz. */
export const formant = (f: number, centre: number, width: number): number =>
  1 / (1 + ((f - centre) / width) ** 2);

// ── filters ────────────────────────────────────────────────────────────────

/** Two-pole state variable filter; `step` runs it, then read lp, bp or hp. */
export class Filter {
  lp = 0;
  bp = 0;
  hp = 0;
  private g = 0;
  private k = 1;
  private d = 1;
  private s1 = 0;
  private s2 = 0;

  constructor(
    private rate: number,
    fc: number,
    q = 0.707,
  ) {
    this.set(fc, q);
  }

  set(fc: number, q = 0.707): void {
    this.g = Math.tan(Math.PI * Math.min(0.45, fc / this.rate));
    this.k = 1 / q;
    this.d = 1 / (1 + this.g * (this.g + this.k));
  }

  step(x: number): number {
    const g = this.g;
    this.hp = (x - (g + this.k) * this.s1 - this.s2) * this.d;
    this.bp = g * this.hp + this.s1;
    this.s1 = g * this.hp + this.bp;
    this.lp = g * this.bp + this.s2;
    this.s2 = g * this.bp + this.lp;
    return this.lp;
  }
}

// ── shapes ─────────────────────────────────────────────────────────────────

/** Per-sample multiplier for an exponential decay that falls by 1/e in `s`. */
export const decay = (s: number, rate: number): number => Math.exp(-1 / (s * rate));

/** Soft clip: adds weight and keeps peaks inside ±1. */
export const drive = (x: number): number => (x > 3 ? 1 : x < -3 ? -1 : (x * (27 + x * x)) / (27 + 9 * x * x));

/** Peak-normalise. A one-shot (`fade` above 0) also gets a start of half a
 * millisecond and a faded end: hard enough for a drum, too soft to click. */
export function finish(data: Float32Array[], rate: number, fade = 0.012, level = 0.95): void {
  let peak = 1e-9;
  for (const ch of data) for (let i = 0; i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]));
  const g = level / peak;
  const n = data[0].length;
  const tail = Math.min(n, Math.round(fade * rate));
  const head = fade ? Math.round(0.0005 * rate) : 0;
  for (const ch of data) {
    for (let i = 0; i < n; i++) ch[i] *= g;
    for (let i = 0; i < head; i++) ch[i] *= (i + 0.5) / head;
    for (let i = 0; i < tail; i++) ch[n - 1 - i] *= i / tail;
  }
}

/** A one-shot: `fn(t, i)` is called for every sample. */
export function shot(
  midi: number,
  rate: number,
  secs: number,
  fn: (t: number, i: number) => number,
  fade = 0.012,
): Sample {
  const out = new Float32Array(Math.round(secs * rate));
  for (let i = 0; i < out.length; i++) out[i] = fn(i / rate, i);
  finish([out], rate, fade);
  return { data: [out], rate, root: midi };
}

/** Struck or plucked modes: [frequency ratio, level, decay seconds]. */
export type Mode = [ratio: number, level: number, secs: number];

/** Sum of decaying sines: bells, bars, drums, glass, wood. */
export function modal(f: number, rate: number, secs: number, modes: Mode[], phase = 0): Float32Array {
  const out = new Float32Array(Math.round(secs * rate));
  for (const [ratio, level, d] of modes) {
    const w = (2 * Math.PI * f * ratio) / rate;
    if (w > 2.6) continue; // would alias once transposed
    // a resonator recursion: two multiplies per sample instead of a sine
    const r = decay(d, rate);
    const c = 2 * r * Math.cos(w);
    const rr = r * r;
    let y1 = Math.sin(phase - w) / r;
    let y2 = Math.sin(phase - 2 * w) / rr;
    const n = Math.min(out.length, Math.ceil(d * 9 * rate));
    for (let i = 0; i < n; i++) {
      const y = c * y1 - rr * y2;
      y2 = y1;
      y1 = y;
      out[i] += y * level;
    }
  }
  return out;
}

export interface SustainOpts {
  rate: number;
  /** Seconds before the loop begins; anything that moves must settle in it. */
  attack: number;
  /** Loop length in seconds (rounded so the loop is whole cycles). */
  loop: number;
  /** Detune of each voice in cents; the second channel mirrors them. */
  voices: number[];
  stereo?: boolean;
  /** The held waveform, and the one the attack starts from. */
  to: Float32Array;
  from?: Float32Array;
  /** Seconds to get from one to the other, and how far it overshoots. */
  move?: number;
  flare?: number;
  /** Amplitude rise time in seconds. */
  rise: number;
  /** Breath: level and centre frequency of the noise under the tone. */
  breath?: [level: number, hz: number];
}

/**
 * A held tone: detuned voices of one wavetable with a waveform that changes
 * over the attack and a loop behind it. Voice frequencies are rounded to whole
 * cycles per loop, which is what makes the loop seamless.
 */
export function sustain(midi: number, o: SustainOpts): Sample {
  const f = hz(midi);
  const n = Math.round(o.loop * o.rate);
  const cycles = Math.max(1, Math.round((f * n) / o.rate));
  const start = Math.round(o.attack * o.rate);
  const total = start + n;
  const chans = o.stereo ? 2 : 1;
  const data: Float32Array[] = [];
  const ease = decay((o.move ?? 0.05) / 3, o.rate);
  for (let c = 0; c < chans; c++) {
    const out = new Float32Array(total);
    const from = o.from;
    o.voices.forEach((cents, v) => {
      const spread = Math.round(cycles * (2 ** ((c ? -cents : cents) / 1200) - 1));
      // `read` written out: these two loops are most of the work of a song
      const to = o.to;
      const inc = ((cycles + spread) / n) * SIZE;
      let p = ((v * 0.381966 + c * 0.25) % 1) * SIZE;
      let i = 0;
      if (from) {
        let b = 1; // 1 = attack, 0 = settled
        const end = ease ** start;
        const flare = (o.flare ?? 0) * 4;
        for (; i < start; i++) {
          const u = (b - end) / (1 - end);
          const k = p | 0;
          const x = p - k;
          const d = from[k] + (from[k + 1] - from[k]) * x;
          out[i] += d + (to[k] + (to[k + 1] - to[k]) * x - d) * (1 - u + flare * u * (1 - u));
          b *= ease;
          p += inc;
          if (p >= SIZE) p -= SIZE;
        }
      }
      for (; i < total; i++) {
        const k = p | 0;
        out[i] += to[k] + (to[k + 1] - to[k]) * (p - k);
        p += inc;
        if (p >= SIZE) p -= SIZE;
      }
    });
    if (o.breath) {
      // noise repeats with the loop; one silent lap settles the filter first
      const air = new Float32Array(n);
      for (let i = 0; i < n; i++) air[i] = noise();
      const bp = new Filter(o.rate, o.breath[1], 1.2);
      for (let i = 0; i < n; i++) bp.step(air[i]);
      const level = o.breath[0] * o.voices.length;
      for (let i = 0, k = (n - (start % n)) % n; i < total; i++) {
        bp.step(air[k]);
        out[i] += bp.bp * level;
        if (++k === n) k = 0;
      }
    }
    data.push(out);
  }
  finish(data, o.rate, 0);
  const rise = Math.max(1, Math.round(o.rise * o.rate));
  for (const ch of data)
    for (let i = 0; i < Math.min(rise, ch.length); i++) {
      const u = i / rise;
      ch[i] *= u * u * (3 - 2 * u);
    }
  return { data, rate: o.rate, root: toMidi((cycles * o.rate) / n), loop: [start, total] };
}

/**
 * Plucked string (Karplus-Strong): a burst of noise circulating in a delay
 * one period long, losing its top on every lap. The output is its own delay
 * line. `bright` 0 to 1, `ring` is the decay in seconds.
 */
export function pluck(midi: number, rate: number, secs: number, bright: number, ring: number): Float32Array {
  const f = hz(midi);
  const out = new Float32Array(Math.round(secs * rate));
  const period = rate / f - 0.5; // the averaging below adds the other half sample
  const n = Math.floor(period);
  const frac = period - n;
  const loss = 0.001 ** (1 / (ring * f));
  const c0 = loss * 0.5 * (1 - frac);
  const c1 = loss * 0.5;
  const c2 = loss * 0.5 * frac;
  const soft = new Filter(rate, 900 + bright * 7000, 0.6);
  const burst = new Float32Array(n);
  let mean = 0;
  for (let i = 0; i < n; i++) mean += burst[i] = soft.step(noise());
  mean /= n;
  const pick = Math.max(1, Math.round(n / 5)); // plucked a fifth of the way along
  for (let i = 0; i < out.length; i++) {
    let y = i < n ? burst[i] - mean - 0.8 * (burst[(i + n - pick) % n] - mean) : 0;
    const j = i - n;
    if (j >= 2) y += c0 * out[j] + c1 * out[j - 1] + c2 * out[j - 2];
    out[i] = y;
  }
  return out;
}
