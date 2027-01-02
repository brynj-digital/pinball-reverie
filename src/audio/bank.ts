import {
  Filter,
  type Mode,
  type Sample,
  decay,
  drive,
  finish,
  formant,
  hz,
  modal,
  noise,
  pluck,
  pulseAmp,
  read,
  sawAmp,
  seed,
  shot,
  sine,
  sustain,
  table,
  tilt,
} from "./synth";

/**
 * The shared instrument bank: every musical voice and every mechanical sound
 * the tables can use, as recipes for src/audio/synth.ts. Nothing here runs
 * until a table asks for it: prepare.ts renders only the pitches a table's
 * song and palette really play, in a worker, and the game gets the samples
 * and everything here but the recipes.
 *
 * `gain` levels the bank: at volume 1 every instrument is about as loud as
 * every other, so a song's track volumes can be read as a mix.
 */
export interface Instrument {
  /** Sampled pitches (MIDI); a note plays the nearest. Foley: take numbers. */
  at: number[];
  /** Lowest and highest note it may be asked for. */
  lo: number;
  hi: number;
  /** Follows the note's length. Otherwise it rings until it dies away. */
  held?: boolean;
  /** Release in seconds once the note ends (held, or cut short). */
  rel?: number;
  gain: number;
  /** A sound effect with takes rather than pitches. */
  foley?: boolean;
  make(n: number): Sample;
}

const LO = 22050;
const MID = 32000;
const HI = 44100;

const mono = (data: Float32Array, rate: number, root: number, fade = 0.012): Sample => {
  finish([data], rate, fade);
  return { data: [data], rate, root };
};

/** Pitch-dropping sine with a click on the front: kicks, toms, thuds. */
function drum(
  midi: number,
  secs: number,
  low: number,
  drop: [amount: number, secs: number][],
  ring: number,
  click: number,
  push: number,
): Sample {
  let phase = 0;
  const env = drop.map(([a, s]) => ({ a, k: decay(s, MID) }));
  let amp = 1;
  const ka = decay(ring, MID);
  let c = click;
  const kc = decay(0.0018, MID);
  return shot(midi, MID, secs, (t) => {
    let f = low;
    for (const e of env) {
      f += e.a;
      e.a *= e.k;
    }
    phase += f / MID;
    if (t > 0.012) amp *= ka;
    c *= kc;
    return drive(push * (sine(phase) * amp + noise() * c));
  });
}

/** Six clashing square waves, the classic cymbal source. */
function metal(rate: number, tune: number): () => number {
  const inc = [205.3, 304.4, 369.6, 522.7, 800, 1180].map((f) => (f * tune) / rate);
  const ph = inc.map((_, i) => i * 0.17);
  return () => {
    let s = 0;
    for (let i = 0; i < 6; i++) {
      ph[i] += inc[i];
      if (ph[i] >= 1) ph[i] -= 1;
      s += ph[i] < 0.5 ? 1 : -1;
    }
    return s / 6;
  };
}

function hat(ring: number, secs: number, n: number): Sample {
  seed(n);
  const m = metal(HI, 1.65);
  const hp = new Filter(HI, 7200, 0.9);
  let a = 1;
  const k = decay(ring, HI);
  return shot(60, HI, secs, () => {
    hp.step(m() * 0.8 + noise() * 0.7);
    a *= k;
    return hp.hp * a;
  });
}

function snare(midi: number, ring: number, tone: number, n: number): Sample {
  seed(n);
  const body = modal(1, MID, 0.3, [
    [186, 0.9 * tone, 0.07],
    [331, 0.6 * tone, 0.045],
    [512, 0.25 * tone, 0.03],
  ]);
  const hp = new Filter(MID, 1400, 0.8);
  const lp = new Filter(MID, 9000, 0.7);
  let a = 1;
  let b = 1;
  const ka = decay(ring, MID);
  const kb = decay(0.012, MID);
  return shot(midi, MID, 0.3, (_t, i) => {
    hp.step(noise());
    a *= ka;
    b *= kb;
    return drive(1.5 * (body[i] + lp.step(hp.hp) * (0.5 * a + 0.9 * b)));
  });
}

/** Filtered noise whose centre moves: `path(u)` gives [Hz, level], u 0 to 1. */
function sweep(midi: number, secs: number, q: number, rate: number, path: (u: number) => [number, number]): Sample {
  const f = new Filter(rate, 1000, q);
  let level = 0;
  return shot(midi, rate, secs, (_t, i) => {
    if (i % 32 === 0) {
      const [fc, l] = path(i / (secs * rate));
      f.set(fc, q);
      level = l;
    }
    f.step(noise());
    return f.bp * level;
  });
}

/** Steady filtered noise that loops: rolling, rumble, hum. */
function bed(secs: number, rate: number, make: () => (x: number, u: number) => number): Sample {
  const n = Math.round(secs * rate);
  const air = new Float32Array(n);
  for (let i = 0; i < n; i++) air[i] = noise();
  const fn = make();
  for (let i = 0; i < n; i++) fn(air[i], i / n); // one lap so the filters settle
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = fn(air[i], i / n);
  finish([out], rate, 0);
  return { data: [out], rate, root: 60, loop: [0, n] };
}

/** Struck object: modes scaled a little differently for each take. */
function struck(take: number, secs: number, rate: number, hit: number, modes: Mode[]): Sample {
  seed(97 * take + modes[0][0]);
  const bend = 1 + [0, 0.045, -0.06, 0.09][take % 4];
  const out = modal(
    1,
    rate,
    secs,
    modes.map(([f, a, d], i) => [f * bend * (1 + 0.012 * ((take * (i + 1)) % 3)), a, d]),
    0.4,
  );
  let c = hit;
  const k = decay(0.0014, rate);
  for (let i = 0; i < out.length && c > 1e-3; i++, c *= k) out[i] += noise() * c;
  return mono(out, rate, 60);
}

const TAKES = [0, 1, 2];
const foley = (gain: number, make: (take: number) => Sample, at = TAKES): Instrument => ({
  at,
  lo: 0,
  hi: 127,
  gain,
  foley: true,
  make,
});

const drumKit = (gain: number, make: (n: number) => Sample, at = [60]): Instrument => ({
  at,
  lo: at[0] - 8,
  hi: at[at.length - 1] + 8,
  gain,
  make,
});

const BEDS = {
  // the ball on the playfield: wood, heard through the cabinet
  rollWood: {
    ...foley(1, () => {
      seed(501);
      return bed(1.7, LO, () => {
        const lp = new Filter(LO, 520, 0.9);
        const body = new Filter(LO, 210, 2.2);
        return (x, u) => {
          body.step(x);
          const wobble = 1 + 0.25 * sine(u * 11) + 0.15 * sine(u * 27);
          return (lp.step(x) + body.bp * 0.8) * wobble;
        };
      });
    }, [0]),
    held: true,
  },
  rollMetal: {
    ...foley(1, () => {
      seed(502);
      return bed(1.3, MID, () => {
        const a = new Filter(MID, 1180, 14);
        const b = new Filter(MID, 2670, 18);
        const c = new Filter(MID, 4350, 12);
        return (x, u) => {
          a.step(x);
          b.step(x);
          c.step(x);
          return (a.bp + b.bp * 0.7 + c.bp * 0.5 + x * 0.05) * (1 + 0.35 * sine(u * 19));
        };
      });
    }, [0]),
    held: true,
  },
  rumble: {
    ...foley(1, () => {
      seed(503);
      return bed(1.2, LO, () => {
        const lp = new Filter(LO, 95, 1.6);
        return (x, u) => lp.step(x) * (1 + 0.4 * sine(u * 7));
      });
    }, [0]),
    held: true,
    rel: 0.15,
  },
  // an electric motor pulling: a hum with a whine on top
  motor: {
    ...foley(0.9, () => {
      const t = table(hz(43), LO, (h) => (h % 2 ? 1 : 0.5) / (1 + h * 0.35));
      return sustain(43, { rate: LO, attack: 0.08, loop: 0.6, voices: [0, 14], to: t, rise: 0.06, breath: [0.05, 1900] });
    }, [0]),
    held: true,
    rel: 0.12,
  },
} satisfies Record<string, Instrument>;

const SOUNDS = {
  // ── kit ──
  kick: drumKit(1, () => {
    seed(1);
    return drum(60, 0.36, 46, [[120, 0.026], [300, 0.005]], 0.085, 0.5, 1.9);
  }),
  kickTight: drumKit(1, () => {
    seed(2);
    return drum(60, 0.2, 56, [[130, 0.016], [420, 0.004]], 0.045, 0.7, 2.1);
  }),
  snare: drumKit(0.9, () => snare(60, 0.075, 1, 3)),
  snareSoft: drumKit(0.7, () => snare(60, 0.045, 0.7, 4)),
  clap: drumKit(0.9, () => {
    seed(5);
    const bp = new Filter(MID, 1250, 1.1);
    const hits = [0, 0.011, 0.021, 0.034];
    return shot(60, MID, 0.28, (t) => {
      let a = 0;
      for (let i = 0; i < 4; i++) {
        const u = t - hits[i];
        if (u >= 0) a += i < 3 ? Math.exp(-u / 0.0045) : 0.8 * Math.exp(-u / 0.055);
      }
      bp.step(noise());
      return bp.bp * a;
    });
  }),
  rim: drumKit(0.75, () =>
    struck(0, 0.09, MID, 0.5, [
      [1720, 1, 0.012],
      [2480, 0.7, 0.009],
      [480, 0.5, 0.014],
    ]),
  ),
  hat: drumKit(0.55, () => hat(0.022, 0.1, 7)),
  hatOpen: drumKit(0.5, () => hat(0.13, 0.5, 8)),
  ride: drumKit(0.5, () => {
    seed(9);
    const ring = modal(1, MID, 1.1, [
      [3140, 0.5, 0.3],
      [4270, 0.4, 0.26],
      [5480, 0.45, 0.22],
      [6890, 0.35, 0.16],
      [8120, 0.3, 0.12],
      [1060, 0.18, 0.2],
    ]);
    const hp = new Filter(MID, 6000, 0.7);
    let a = 1;
    const k = decay(0.16, MID);
    for (let i = 0; i < ring.length; i++) {
      hp.step(noise());
      a *= k;
      ring[i] += hp.hp * a * 0.5;
    }
    return mono(ring, MID, 60, 0.1);
  }),
  crash: drumKit(0.6, () => {
    seed(10);
    const rate = MID;
    const n = Math.round(1.7 * rate);
    const ring = modal(1, rate, 1.7, [
      [2410, 0.1, 0.4],
      [3470, 0.1, 0.36],
      [4630, 0.1, 0.33],
      [6010, 0.1, 0.28],
      [7720, 0.1, 0.22],
    ]);
    const data = [0, 1].map(() => {
      const out = new Float32Array(n);
      const hp = new Filter(rate, 3600, 0.7);
      let a = 1;
      let b = 1;
      const ka = decay(0.38, rate);
      const kb = decay(0.05, rate);
      for (let i = 0; i < n; i++) {
        hp.step(noise());
        a *= ka;
        b *= kb;
        out[i] = hp.hp * (a * 0.45 + b * 0.5) + ring[i];
      }
      return out;
    });
    finish(data, rate, 0.25);
    return { data, rate, root: 60 };
  }),
  tom: drumKit(
    0.95,
    (n) => {
      seed(11 + n);
      const f = hz(n);
      return drum(n, 0.42, f, [[f * 0.55, 0.05], [260, 0.004]], 0.12, 0.3, 1.5);
    },
    [43, 50],
  ),
  timpani: {
    at: [38, 45],
    lo: 33,
    hi: 52,
    gain: 1,
    make: (n) => {
      seed(12 + n);
      const out = modal(hz(n), LO, 1.5, [
        [1, 1, 0.42],
        [1.5, 0.55, 0.3],
        [1.98, 0.35, 0.24],
        [2.44, 0.2, 0.16],
        [3.1, 0.12, 0.08],
      ]);
      const lp = new Filter(LO, 700, 0.8);
      let a = 0.9;
      const k = decay(0.012, LO);
      for (let i = 0; i < 2600; i++, a *= k) out[i] += lp.step(noise()) * a;
      return mono(out, LO, n, 0.15);
    },
  },
  shaker: drumKit(0.45, () => {
    seed(13);
    const bp = new Filter(HI, 6800, 1.1);
    return shot(60, HI, 0.11, (t) => {
      bp.step(noise());
      return bp.bp * (t < 0.018 ? t / 0.018 : Math.exp(-(t - 0.018) / 0.022));
    });
  }),

  // ── bass ──
  slap: {
    at: [31, 37, 43],
    lo: 26,
    hi: 48,
    rel: 0.045,
    gain: 1,
    make: (n) => {
      seed(20 + n);
      const out = pluck(n, MID, 1.3, 0.34, 1.5);
      // the thumb: a fret click, and a fundamental the string model is shy of
      const snap = new Filter(MID, 1700, 1.3);
      const inc = hz(n) / MID;
      let c = 0.5;
      let a = 0.75;
      const kc = decay(0.005, MID);
      const ka = decay(0.34, MID);
      for (let i = 0; i < out.length; i++) {
        let y = out[i] + sine(i * inc) * a * Math.min(1, i / 200);
        a *= ka;
        if (c > 1e-3) {
          snap.step(noise());
          y += snap.bp * c;
          c *= kc;
        }
        out[i] = drive(1.25 * y);
      }
      return mono(out, MID, n, 0.08);
    },
  },
  sub: {
    at: [29, 36, 43],
    lo: 24,
    hi: 50,
    held: true,
    rel: 0.05,
    gain: 1,
    make: (n) =>
      sustain(n, {
        rate: LO,
        attack: 0.16,
        loop: 0.5,
        voices: [0],
        from: table(hz(n), LO, (h, f) => sawAmp(h) * tilt(f, 1400, 2)),
        to: table(hz(n), LO, (h) => [0, 1, 0.42, 0.2, 0.09, 0.04][h] ?? 0),
        move: 0.14,
        rise: 0.004,
      }),
  },
  synthBass: {
    at: [31, 37, 43],
    lo: 26,
    hi: 52,
    held: true,
    rel: 0.04,
    gain: 0.9,
    make: (n) => {
      const res = (h: number, f: number, fc: number) => sawAmp(h) * (tilt(f, fc, 2) + 0.8 * formant(f, fc, fc * 0.18));
      return sustain(n, {
        rate: MID,
        attack: 0.3,
        loop: 0.5,
        voices: [0, 7],
        from: table(hz(n), MID, (h, f) => res(h, f, 1400)),
        to: table(hz(n), MID, (h, f) => res(h, f, 360) + (h === 1 ? 0.5 : 0)),
        move: 0.2,
        rise: 0.003,
      });
    },
  },

  // ── keys, bells, strings that are struck or plucked ──
  epiano: {
    at: [45, 52, 59, 66, 73, 80],
    lo: 40,
    hi: 86,
    rel: 0.12,
    gain: 0.85,
    make: (n) => {
      const f = hz(n);
      let index = 1.5 * (1 - (n - 45) / 90);
      let tine = 0.22;
      let amp = 1;
      const ki = decay(0.28, MID);
      const kt = decay(0.06, MID);
      const ka = decay(0.62 * 2 ** ((60 - n) / 36), MID);
      const top = f * 14 < 12000 ? 14 : 7;
      return shot(n, MID, 1.9, (t) => {
        index *= ki;
        tine *= kt;
        amp *= ka;
        const m = sine(f * t) * index * 0.16;
        return amp * (sine(f * t + m + 1) + 0.22 * sine(2 * f * t)) + tine * sine(top * f * t) * 0.6;
      }, 0.1);
    },
  },
  bell: {
    at: [60, 67, 74, 81, 88],
    lo: 55,
    hi: 98,
    rel: 0.25,
    gain: 0.7,
    make: (n) => {
      const s = 2 ** ((72 - n) / 30);
      return mono(
        modal(hz(n), MID, 1.9 * Math.min(1, s), [
          [1, 1, 0.5 * s],
          [2.002, 0.55, 0.42 * s],
          [3.01, 0.3, 0.26 * s],
          [4.17, 0.3, 0.2 * s],
          [5.43, 0.18, 0.12 * s],
          [6.8, 0.12, 0.06 * s],
          [0.5, 0.12, 0.5 * s],
        ]),
        MID,
        n,
        0.15,
      );
    },
  },
  musicBox: {
    at: [67, 74, 81, 88],
    lo: 62,
    hi: 98,
    rel: 0.2,
    gain: 0.75,
    make: (n) => {
      seed(40 + n);
      const out = modal(hz(n), MID, 1.1, [
        [1, 1, 0.26],
        [2.0, 0.2, 0.18],
        [3.93, 0.28, 0.07],
        [6.27, 0.3, 0.035],
        [9.4, 0.15, 0.012],
      ]);
      for (let i = 0; i < 90; i++) out[i] += noise() * 0.35 * (1 - i / 90);
      return mono(out, MID, n, 0.1);
    },
  },
  vibes: {
    at: [55, 62, 69, 76, 83],
    lo: 50,
    hi: 90,
    rel: 0.18,
    gain: 0.75,
    make: (n) => {
      const out = modal(hz(n), MID, 1.9, [
        [1, 1, 0.6],
        [3.98, 0.32, 0.16],
        [9.9, 0.12, 0.03],
      ]);
      for (let i = 0; i < out.length; i++) out[i] *= 1 - 0.3 * (0.5 - 0.5 * Math.cos((i / MID) * 2 * Math.PI * 5.2));
      return mono(out, MID, n, 0.12);
    },
  },
  harp: {
    at: [50, 56, 62, 68, 74, 80],
    lo: 45,
    hi: 86,
    rel: 0.12,
    gain: 0.9,
    make: (n) => {
      seed(50 + n);
      return mono(pluck(n, MID, 1.3, 0.45, 1.7), MID, n, 0.1);
    },
  },

  // ── held voices ──
  organ: {
    at: [48, 55, 62, 69, 76],
    lo: 43,
    hi: 82,
    held: true,
    rel: 0.05,
    gain: 0.7,
    make: (n) => {
      const bars: Record<number, number> = { 1: 1, 2: 0.9, 3: 0.55, 4: 0.5, 6: 0.25, 8: 0.3, 10: 0.1, 12: 0.1 };
      return sustain(n, {
        rate: MID,
        attack: 0.05,
        loop: 0.55,
        voices: [-5, 5],
        from: table(hz(n), MID, (h) => (h === 6 || h === 12 ? 1 : (bars[h] ?? 0) * 0.6)),
        to: table(hz(n), MID, (h) => bars[h] ?? 0),
        move: 0.04,
        rise: 0.006,
      });
    },
  },
  calliope: {
    at: [60, 67, 74, 81, 88],
    lo: 55,
    hi: 96,
    held: true,
    rel: 0.05,
    gain: 0.75,
    make: (n) => {
      seed(60 + n);
      return sustain(n, {
        rate: MID,
        attack: 0.09,
        loop: 0.5,
        voices: [-6, 4],
        from: table(hz(n), MID, (h) => [0, 0.5, 1, 0.5, 0.2][h] ?? 0),
        to: table(hz(n), MID, (h) => [0, 1, 0.28, 0.16, 0.05, 0.04][h] ?? 0),
        move: 0.05,
        rise: 0.014,
        breath: [0.07, hz(n) * 2],
      });
    },
  },
  strings: {
    at: [43, 49, 55, 61, 67, 73, 79],
    lo: 40,
    hi: 84,
    held: true,
    rel: 0.28,
    gain: 0.8,
    make: (n) => {
      const body = (h: number, f: number) =>
        sawAmp(h) * tilt(f, 3600, 2) * (0.7 + 0.8 * formant(f, 480, 260) + 0.9 * formant(f, 1250, 500));
      return sustain(n, {
        rate: LO,
        attack: 0.34,
        loop: 1.35,
        voices: [-12, -5, 1, 7, 13],
        stereo: true,
        from: table(hz(n), LO, (h, f) => sawAmp(h) * tilt(f, 700, 1)),
        to: table(hz(n), LO, body),
        move: 0.3,
        rise: 0.11,
      });
    },
  },
  choir: {
    at: [48, 54, 60, 66, 72, 78],
    lo: 45,
    hi: 84,
    held: true,
    rel: 0.35,
    gain: 0.8,
    make: (n) => {
      seed(70 + n);
      const ah = (h: number, f: number) =>
        h ** -0.6 * (formant(f, 640, 150) + 0.6 * formant(f, 1120, 170) + 0.28 * formant(f, 2750, 300) + 0.06);
      const ooh = (h: number, f: number) => h ** -0.9 * (formant(f, 380, 130) + 0.25 * formant(f, 820, 140) + 0.03);
      return sustain(n, {
        rate: LO,
        attack: 0.34,
        loop: 1.45,
        voices: [-13, -4, 5, 12],
        stereo: true,
        from: table(hz(n), LO, ooh),
        to: table(hz(n), LO, ah),
        move: 0.32,
        rise: 0.15,
        breath: [0.02, 2400],
      });
    },
  },
  glass: {
    at: [55, 62, 69, 76, 83],
    lo: 50,
    hi: 88,
    held: true,
    rel: 0.5,
    gain: 0.75,
    make: (n) => {
      seed(80 + n);
      return sustain(n, {
        rate: LO,
        attack: 0.3,
        loop: 1.5,
        voices: [-5, 0, 6],
        stereo: true,
        from: table(hz(n), LO, (h) => (h === 1 ? 1 : 0)),
        to: table(hz(n), LO, (h) => [0, 1, 0.35, 0.05, 0.22, 0, 0.07][h] ?? 0),
        move: 0.3,
        rise: 0.16,
        breath: [0.02, 3400],
      });
    },
  },
  brass: {
    at: [45, 50, 55, 60, 65, 70, 75],
    lo: 40,
    hi: 80,
    held: true,
    rel: 0.07,
    gain: 0.85,
    make: (n) => {
      const horn = (fc: number) => (h: number, f: number) =>
        h ** -0.7 * tilt(f, fc, 2) * (1 + 0.9 * formant(f, 1350, 500));
      return sustain(n, {
        rate: MID,
        attack: 0.3,
        loop: 0.75,
        voices: [-7, 0, 8],
        from: table(hz(n), MID, horn(480)),
        to: table(hz(n), MID, horn(2300)),
        move: 0.13,
        flare: 0.9,
        rise: 0.022,
      });
    },
  },
  saw: {
    at: [55, 61, 67, 73, 79, 85],
    lo: 50,
    hi: 90,
    held: true,
    rel: 0.06,
    gain: 0.75,
    make: (n) =>
      sustain(n, {
        rate: HI,
        attack: 0.14,
        loop: 0.7,
        voices: [-8, 0, 9],
        from: table(hz(n), HI, (h, f) => sawAmp(h) * tilt(f, 9000, 2)),
        to: table(hz(n), HI, (h, f) => sawAmp(h) * tilt(f, 3800, 1)),
        move: 0.16,
        rise: 0.005,
      }),
  },
  // the singing lead: a saw with a throat
  sing: {
    at: [57, 62, 67, 72, 77, 82, 87],
    lo: 52,
    hi: 91,
    held: true,
    rel: 0.09,
    gain: 0.85,
    make: (n) => {
      const voice = (h: number, f: number) =>
        sawAmp(h) * tilt(f, 4200, 2) * (0.55 + formant(f, 900, 260) + 0.9 * formant(f, 2100, 420) + 0.4 * formant(f, 3300, 500));
      return sustain(n, {
        rate: MID,
        attack: 0.2,
        loop: 0.8,
        voices: [-5, 1, 6],
        from: table(hz(n), MID, (h, f) => sawAmp(h) * tilt(f, 1300, 1)),
        to: table(hz(n), MID, voice),
        move: 0.16,
        flare: 0.4,
        rise: 0.012,
      });
    },
  },
  square: {
    at: [55, 61, 67, 73, 79, 85],
    lo: 50,
    hi: 91,
    held: true,
    rel: 0.05,
    gain: 0.7,
    make: (n) =>
      sustain(n, {
        rate: MID,
        attack: 0.08,
        loop: 0.6,
        voices: [-4, 4],
        from: table(hz(n), MID, (h, f) => pulseAmp(0.25)(h) * tilt(f, 7000, 1)),
        to: table(hz(n), MID, (h, f) => pulseAmp(0.5)(h) * tilt(f, 5200, 1)),
        move: 0.07,
        rise: 0.004,
      }),
  },
  pulse: {
    at: [55, 61, 67, 73, 79, 85],
    lo: 50,
    hi: 93,
    held: true,
    rel: 0.05,
    gain: 0.7,
    make: (n) =>
      sustain(n, {
        rate: MID,
        attack: 0.08,
        loop: 0.6,
        voices: [-5, 5],
        from: table(hz(n), MID, pulseAmp(0.125)),
        to: table(hz(n), MID, (h, f) => pulseAmp(0.25)(h) * tilt(f, 6000, 1)),
        move: 0.07,
        rise: 0.004,
      }),
  },
  flute: {
    at: [60, 66, 72, 78, 84],
    lo: 55,
    hi: 96,
    held: true,
    rel: 0.1,
    gain: 0.8,
    make: (n) => {
      seed(90 + n);
      return sustain(n, {
        rate: MID,
        attack: 0.18,
        loop: 0.9,
        voices: [-3, 3],
        from: table(hz(n), MID, (h) => [0, 0.7, 0.6, 0.25, 0.1][h] ?? 0),
        to: table(hz(n), MID, (h) => [0, 1, 0.3, 0.13, 0.04, 0.02][h] ?? 0),
        move: 0.12,
        rise: 0.035,
        breath: [0.035, 2600],
      });
    },
  },

  // ── impacts and transitions ──
  orchHit: {
    at: [45, 52],
    lo: 40,
    hi: 60,
    rel: 0.1,
    gain: 1,
    make: (n) => {
      seed(100 + n);
      const rate = MID;
      const len = Math.round(0.85 * rate);
      // octaves and a fifth only, so it sits on a major or a minor chord
      const stack = [0, 7, 12, 19, 24].map((s) => ({
        t: table(hz(n + s), rate, (h, f) => sawAmp(h) * tilt(f, 5200, 1)),
        f: hz(n + s),
      }));
      const data = [0, 1].map((c) => {
        const out = new Float32Array(len);
        const lp = new Filter(rate, 6000, 0.8);
        let a = 1;
        let b = 0.8;
        const ka = decay(0.17, rate);
        const kb = decay(0.018, rate);
        const incs = stack.map((s, i) => (s.f * 2 ** (((i * 5 + 3) * (c ? -1 : 1)) / 1200)) / rate);
        const incs2 = stack.map((s, i) => (s.f * 2 ** (((i * 4 + 9) * (c ? 1 : -1)) / 1200)) / rate);
        for (let i = 0; i < len; i++) {
          if (i % 32 === 0) lp.set(900 + 5600 * a, 0.8);
          let y = 0;
          for (let k = 0; k < stack.length; k++)
            y += read(stack[k].t, i * incs[k] + k * 0.3) + read(stack[k].t, i * incs2[k] + k * 0.7);
          y = lp.step(y * 0.2 * a + noise() * b);
          a *= ka;
          b *= kb;
          out[i] = drive(1.4 * y) * Math.min(1, i / 60);
        }
        return out;
      });
      finish(data, rate, 0.1);
      return { data, rate, root: n };
    },
  },
  stab: {
    at: [45, 51, 57, 63],
    lo: 40,
    hi: 70,
    rel: 0.05,
    gain: 0.85,
    make: (n) => {
      const rate = MID;
      const f = hz(n);
      const t = table(f, rate, (h, x) => sawAmp(h) * tilt(x, 9000, 1));
      const lp = new Filter(rate, 5000, 1.8);
      let a = 1;
      const ka = decay(0.13, rate);
      let b = 1;
      const kb = decay(0.07, rate);
      return shot(n, rate, 0.6, (_s, i) => {
        if (i % 16 === 0) lp.set(420 + 5400 * b, 1.8);
        a *= ka;
        b *= kb;
        const p = i * (f / rate);
        return drive(1.3 * lp.step((read(t, p * 1.004) + read(t, p * 0.996 + 0.3) + 0.7 * read(t, p * 2.006 + 0.6)) * a));
      }, 0.06);
    },
  },
  riser: drumKit(0.7, () => {
    seed(110);
    return sweep(60, 1.8, 2.4, MID, (u) => [320 * 26 ** u, u * u * (u > 0.97 ? (1 - u) / 0.03 : 1)]);
  }),
  fall: drumKit(0.7, () => {
    seed(111);
    return sweep(60, 1.5, 1.6, MID, (u) => [9000 * 0.02 ** u, Math.exp(-u * 2.6) * Math.min(1, u * 60)]);
  }),

  // ── the machine ──
  // a solenoid pulling in: cabinet thud, plunger knock, a little coil
  thump: foley(1, (k) =>
    struck(k, 0.16, MID, 0.9, [
      [92, 1.5, 0.03],
      [176, 0.9, 0.02],
      [395, 0.5, 0.011],
      [1150, 0.22, 0.005],
    ]),
  ),
  coil: foley(0.7, (k) => {
    seed(200 + k);
    const t = table(100, MID, (h, f) => (h % 2 ? 1 : 0.7) * tilt(f, 1600, 1) + 0.3 * formant(f, 2300, 400));
    return shot(60, MID, 0.1, (s) => read(t, s * (96 + k * 5)) * Math.min(1, s / 0.002) * Math.exp(-s / 0.03) + noise() * 0.08 * Math.exp(-s / 0.01));
  }),
  knock: foley(0.9, (k) =>
    struck(k, 0.14, MID, 0.5, [
      [318, 1, 0.026],
      [690, 0.7, 0.016],
      [1240, 0.45, 0.01],
      [2150, 0.25, 0.005],
    ]),
  ),
  clack: foley(0.75, (k) =>
    struck(k, 0.16, HI, 0.5, [
      [1830, 1, 0.022],
      [2910, 0.7, 0.018],
      [4330, 0.5, 0.013],
      [6420, 0.35, 0.008],
      [760, 0.5, 0.012],
    ]),
  ),
  clang: foley(0.85, (k) =>
    struck(k, 0.9, MID, 0.6, [
      [287, 0.8, 0.22],
      [521, 0.9, 0.2],
      [893, 0.8, 0.16],
      [1427, 0.6, 0.12],
      [2213, 0.45, 0.08],
      [3361, 0.3, 0.05],
      [4870, 0.2, 0.03],
    ]),
  ),
  stone: foley(1, (k) =>
    struck(k, 0.14, MID, 0.8, [
      [236, 1, 0.014],
      [587, 0.8, 0.012],
      [1490, 0.5, 0.007],
      [3020, 0.3, 0.004],
    ]),
  ),
  plastic: foley(0.7, (k) =>
    struck(k, 0.07, HI, 0.5, [
      [1260, 1, 0.007],
      [2540, 0.7, 0.006],
      [5150, 0.4, 0.004],
    ]),
  ),
  tink: foley(0.7, (k) =>
    struck(k, 0.6, HI, 0.25, [
      [2093, 1, 0.14],
      [3190, 0.55, 0.11],
      [5480, 0.45, 0.07],
      [8040, 0.25, 0.035],
    ]),
  ),
  rubber: foley(1, (k) => {
    seed(230 + k);
    const lp = new Filter(MID, 1500, 1.1);
    let p = 0;
    return shot(60, MID, 0.12, (t) => {
      p += (165 + k * 12 + 260 * Math.exp(-t / 0.009)) / MID;
      return drive(1.6 * (sine(p) * Math.exp(-t / 0.024) + lp.step(noise()) * Math.exp(-t / 0.006)));
    });
  }),
  spring: foley(0.75, (k) => {
    seed(240 + k);
    let p = 0;
    let q = 0;
    return shot(60, MID, 0.42, (t) => {
      const e = Math.exp(-t / 0.1);
      p += (430 + k * 20 + 900 * Math.exp(-t / 0.03) + 110 * Math.sin(t * 190) * e) / MID;
      q += (1260 + 1500 * Math.exp(-t / 0.02)) / MID;
      return e * (sine(p) + 0.35 * sine(q) * Math.exp(-t / 0.05)) + noise() * 0.5 * Math.exp(-t / 0.002);
    });
  }),
  ratchet: foley(0.6, (k) =>
    struck(k, 0.05, HI, 0.6, [
      [2750, 1, 0.005],
      [4120, 0.6, 0.004],
      [930, 0.5, 0.006],
    ]),
  ),
  hiss: foley(0.6, (k) => {
    seed(250 + k);
    const hp = new Filter(MID, 3200, 0.7);
    return shot(60, MID, 0.6, (t) => {
      hp.step(noise());
      return hp.hp * Math.min(1, t / 0.01) * Math.exp(-t / 0.16);
    });
  }, [0]),
  whoosh: foley(0.75, (k) => {
    seed(260 + k);
    return sweep(60, 0.55, 1.5, MID, (u) => [500 + 3800 * Math.sin(Math.PI * u) ** 2, Math.sin(Math.PI * u) ** 2]);
  }, [0]),
  whump: foley(1, (k) => {
    seed(270 + k);
    const lp = new Filter(LO, 420, 0.9);
    let p = 0;
    return shot(60, LO, 0.4, (t) => {
      p += (48 + 70 * Math.exp(-t / 0.04)) / LO;
      return drive(1.7 * (sine(p) * Math.exp(-t / 0.09) + 1.4 * lp.step(noise()) * Math.exp(-t / 0.05)));
    });
  }, [0, 1]),
  creak: foley(0.8, (k) => {
    seed(280 + k);
    const a = new Filter(MID, 620, 7);
    const b = new Filter(MID, 1480, 9);
    const c = new Filter(MID, 2540, 8);
    let p = 0;
    return shot(60, MID, 0.55, (t) => {
      const u = t / 0.55;
      const before = p;
      p += (70 + 120 * Math.sin(Math.PI * u) + 14 * noise()) / MID;
      const x = Math.floor(p) !== Math.floor(before) ? 30 : 0; // stick, slip
      a.step(x);
      b.step(x);
      c.step(x);
      return (a.bp + b.bp * 0.8 + c.bp * 0.6) * Math.sin(Math.PI * u);
    });
  }, [0, 1]),
  zap: foley(0.7, (k) => {
    seed(290 + k);
    const hp = new Filter(MID, 1500, 1.5);
    let p = 0;
    let gate = 1;
    return shot(60, MID, 0.34, (t, i) => {
      if (i % 180 === 0) gate = 0.25 + 0.75 * Math.abs(noise());
      p += (240 + 2600 * Math.exp(-t / 0.05)) / MID;
      hp.step((p % 1) - 0.5 + noise() * 0.9 * gate);
      return hp.hp * Math.exp(-t / 0.085);
    });
  }, [0, 1]),
  static: foley(0.55, (k) => {
    seed(300 + k);
    const bp = new Filter(MID, 2300, 0.8);
    let gate = 1;
    return shot(60, MID, 0.7, (t, i) => {
      if (i % 260 === 0) gate = noise() > -0.2 ? Math.abs(noise()) : 0.08;
      bp.step(noise() * gate);
      return bp.bp * Math.min(1, t / 0.02) * Math.exp(-t / 0.3);
    });
  }, [0]),
  drip: foley(0.8, (k) => {
    let p = 0;
    return shot(60, MID, 0.16, (t) => {
      p += (620 + k * 130 + 1500 * (t / 0.16) ** 0.6) / MID;
      return sine(p) * Math.min(1, t / 0.002) * Math.exp(-t / 0.03);
    });
  }),
  klaxon: {
    at: [55, 62],
    lo: 48,
    hi: 70,
    held: true,
    rel: 0.05,
    gain: 0.7,
    make: (n) =>
      sustain(n, {
        rate: MID,
        attack: 0.07,
        loop: 0.4,
        voices: [0, 11],
        from: table(hz(n), MID, (h, f) => sawAmp(h) * tilt(f, 900, 1)),
        to: table(hz(n), MID, (h, f) => h ** -0.5 * (formant(f, 1100, 300) + 0.6 * formant(f, 2400, 400) + 0.1)),
        move: 0.06,
        rise: 0.012,
      }),
  },
  // a sonar ping: nearly a sine, and a long way off
  ping: {
    at: [74, 84],
    lo: 62,
    hi: 96,
    rel: 0.3,
    gain: 0.8,
    make: (n) =>
      mono(
        modal(hz(n), MID, 1.3, [
          [1, 1, 0.3],
          [2.01, 0.14, 0.12],
          [3.99, 0.05, 0.04],
        ]),
        MID,
        n,
        0.15,
      ),
  },

  // ── Tidebreaker ──
  // a hollow voice under water: the odd harmonics lead, an "oo" opens to "ah"
  siren: {
    at: [55, 61, 67, 73, 79, 85],
    lo: 50,
    hi: 90,
    held: true,
    rel: 0.16,
    gain: 0.85,
    make: (n) => {
      seed(310 + n);
      const hollow = (h: number) => (h % 2 ? 1 : 0.5) / h;
      return sustain(n, {
        rate: MID,
        attack: 0.28,
        loop: 0.9,
        voices: [-6, 0, 7],
        from: table(hz(n), MID, (h, f) => hollow(h) * tilt(f, 700, 2)),
        to: table(hz(n), MID, (h, f) =>
          hollow(h) * tilt(f, 4400, 2) * (0.6 + 1.1 * formant(f, 720, 240) + 1.6 * formant(f, 1500, 380) + 1.7 * formant(f, 2800, 550)),
        ),
        move: 0.2,
        rise: 0.026,
        breath: [0.022, 2200],
      });
    },
  },
  // something vast: a throat that opens and closes round a falling growl
  bellow: {
    at: [33, 38, 43],
    lo: 30,
    hi: 48,
    rel: 0.3,
    gain: 1,
    make: (n) => {
      seed(330 + n);
      const wave = table(hz(n), LO, (h) => h ** -0.8);
      const mouth = new Filter(LO, 200, 2.2);
      const chest = new Filter(LO, 150, 0.8);
      const secs = 2.1;
      let p = 0;
      let grit = 0;
      return shot(n, LO, secs, (t, i) => {
        const u = t / secs;
        const bend = 2.5 * Math.exp(-t / 0.16) - 2.5 * Math.max(0, u - 0.62) ** 1.5 * 4;
        p += (hz(n) * 2 ** (bend / 12)) / LO;
        if (i % 32 === 0) mouth.set(240 + 700 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 2, 2.2);
        if (i % 90 === 0) grit = noise();
        const growl = 1 - 0.38 * (0.5 - 0.5 * sine(t * (21 + 6 * u))) + 0.1 * grit;
        const x = (read(wave, p) + 0.6 * read(wave, p * 0.5) + 0.12 * noise()) * growl;
        chest.step(x);
        const env = Math.min(1, t / 0.12) * Math.min(1, (1 - u) / 0.45) ** 1.3;
        mouth.step(x);
        return drive(1.5 * (1.5 * mouth.bp + 0.4 * chest.lp)) * env;
      }, 0.15);
    },
  },
  // ── the fairground (Midnight Midway) ──
  // the oom of the oom-pah: round, and soft at the front like a real bell
  tuba: {
    at: [27, 32, 37, 42, 47],
    lo: 24,
    hi: 52,
    held: true,
    rel: 0.07,
    gain: 0.85,
    make: (n) =>
      sustain(n, {
        rate: LO,
        attack: 0.3,
        loop: 0.5,
        voices: [0],
        from: table(hz(n), LO, (h, f) => h ** -0.8 * tilt(f, 150, 1)),
        to: table(hz(n), LO, (h, f) => h ** -0.75 * tilt(f, 280, 2) * (1 + 0.5 * formant(f, 200, 80))),
        move: 0.12,
        flare: 0.7,
        rise: 0.016,
      }),
  },
  // the string bass next to the tuba: gut, a soft thumb, and a big box of air.
  // Hardly any of it is above 1 kHz
  gutBass: {
    at: [28, 32, 36, 40, 44, 48],
    lo: 26,
    hi: 52,
    rel: 0.06,
    gain: 1,
    make: (n) => {
      seed(140 + n);
      const out = pluck(n, LO, 1.3, 0.02, 1.1);
      const dark = new Filter(LO, 760, 0.6);
      const thumb = new Filter(LO, 150, 0.9);
      const f = hz(n) / LO;
      let low = 1;
      let wood = 1;
      let c = 0.5;
      const kl = decay(0.42, LO);
      const kw = decay(0.15, LO);
      const kc = decay(0.011, LO);
      for (let i = 0; i < out.length; i++) {
        // the note swells for a moment after the thumb has left it
        const swell = 1 - 0.75 * Math.exp(-i / (0.014 * LO));
        low *= kl;
        wood *= kw;
        c *= kc;
        const tone = swell * (sine(i * f) * 0.62 * low + sine(2 * i * f) * (0.16 * low + 0.3 * wood) + (sine(3 * i * f) * 0.24 + sine(4 * i * f) * 0.15) * wood);
        thumb.step(noise());
        dark.step(out[i]);
        out[i] = drive(1.05 * (tone + dark.lp * 0.7 + thumb.lp * c * 1.6));
      }
      return mono(out, LO, n, 0.1);
    },
  },
  // a fairground upright: three strings that have given up agreeing, and tacks
  // in the hammers
  pianola: {
    at: [45, 52, 59, 66, 73, 80, 87],
    lo: 40,
    hi: 91,
    rel: 0.07,
    gain: 1.3,
    make: (n) => {
      seed(120 + n);
      const long = 2 ** ((60 - n) / 26);
      const partials: Mode[] = [];
      for (const [cents, level] of [[-9, 0.8], [1, 1], [11, 0.75]])
        for (let h = 1; h <= 11; h++) {
          const struckAt = Math.abs(Math.sin(Math.PI * h * 0.13)) + 0.12;
          partials.push([
            h * Math.sqrt(1 + 0.0005 * h * h) * 2 ** (cents / 1200),
            (level * struckAt * tilt(h * hz(n), 2600, 1)) / h ** 0.62,
            (0.62 * long) / (1 + 0.24 * h),
          ]);
        }
      const out = modal(hz(n), MID, Math.min(1.3, 1.15 * Math.max(0.7, long)), partials);
      const tack = new Filter(MID, 3400, 1.4);
      let c = 0.9;
      const k = decay(0.0035, MID);
      for (let i = 0; i < 1400; i++, c *= k) {
        tack.step(noise());
        out[i] += tack.bp * c;
      }
      return mono(out, MID, n, 0.12);
    },
  },
  // a press roll on a side drum that lasts as long as it is asked to
  snareRoll: {
    at: [62],
    lo: 50,
    hi: 74,
    held: true,
    rel: 0.05,
    gain: 0.75,
    make: (n) => {
      const one = snare(60, 0.05, 0.75, 21).data[0];
      const strokes = 20;
      const gap = Math.round(MID / 23);
      const out = new Float32Array(strokes * gap);
      seed(22);
      for (let k = 0; k < strokes; k++) {
        const at = k * gap + Math.round((noise() + 1) * 90);
        const hit = (k % 2 ? 0.8 : 1) * (1 + 0.16 * noise());
        for (let i = 0; i < one.length; i++) out[(at + i) % out.length] += one[i] * hit;
      }
      finish([out], MID, 0);
      return { data: [out], rate: MID, root: n, loop: [0, out.length] };
    },
  },
  // ── the Night Mail ──
  // a steam whistle: a stopped pipe, so mostly odd harmonics, with the steam
  // heard round it and a chirp as it finds its note
  steamWhistle: {
    at: [62, 69, 76, 83, 90],
    lo: 57,
    hi: 93,
    held: true,
    rel: 0.16,
    gain: 0.75,
    make: (n) => {
      seed(310 + n);
      return sustain(n, {
        rate: MID,
        attack: 0.22,
        loop: 0.9,
        voices: [-7, 0, 6],
        from: table(hz(n), MID, (h) => [0, 0.45, 0.3, 0.7, 0.12, 0.3][h] ?? 0),
        to: table(hz(n), MID, (h) => [0, 1, 0.14, 0.4, 0.05, 0.16, 0.02, 0.06][h] ?? 0),
        move: 0.14,
        rise: 0.03,
        breath: [0.075, hz(n) * 2.6],
      });
    },
  },
  // one cornet, not a section: near enough a single voice, round, with an edge
  // that opens as the note speaks
  cornet: {
    at: [56, 61, 66, 71, 76, 81, 86],
    lo: 52,
    hi: 88,
    held: true,
    rel: 0.08,
    gain: 0.85,
    make: (n) => {
      const horn = (fc: number) => (h: number, f: number) =>
        h ** -0.5 * tilt(f, fc, 2) * (0.7 + 1.1 * formant(f, 1250, 420) + 0.5 * formant(f, 2600, 600));
      return sustain(n, {
        rate: MID,
        attack: 0.24,
        loop: 0.8,
        voices: [-3, 4],
        from: table(hz(n), MID, horn(620)),
        to: table(hz(n), MID, horn(2500)),
        move: 0.11,
        flare: 0.75,
        rise: 0.016,
        breath: [0.012, 2800],
      });
    },
  },
  // one beat of a steam engine's exhaust
  chuff: drumKit(0.9, () => {
    seed(320);
    const body = new Filter(MID, 480, 1.3);
    const steam = new Filter(MID, 1900, 0.8);
    let p = 0;
    return shot(60, MID, 0.34, (t) => {
      const x = noise();
      body.step(x);
      steam.step(x);
      p += (62 + 70 * Math.exp(-t / 0.02)) / MID;
      const rise = Math.min(1, t / 0.007);
      return drive(1.5 * rise * (body.bp * 1.5 * Math.exp(-t / 0.055) + steam.bp * 0.75 * Math.exp(-t / 0.075) + 0.5 * sine(p) * Math.exp(-t / 0.04)));
    }, 0.05);
  }),
  // the bass: a slack string under the flat of the thumb. Nothing clicks and
  // nothing rings; the second and third partials are there so that a telephone
  // can still hear which note it is
  thumbBass: {
    at: [28, 33, 38, 43, 48],
    lo: 26,
    hi: 52,
    rel: 0.06,
    gain: 1,
    make: (n) => {
      seed(330 + n);
      const out = modal(hz(n), LO, 1.5, [
        [1, 0.8, 0.8],
        [2, 0.72, 0.4],
        [3, 0.4, 0.24],
        [4, 0.25, 0.14],
        [5, 0.13, 0.09],
        [6, 0.06, 0.06],
      ]);
      const palm = new Filter(LO, 200, 0.8);
      let a = 0.5;
      const k = decay(0.016, LO);
      for (let i = 0; i < out.length; i++) {
        let y = out[i] * (1 - Math.exp(-i / (0.005 * LO)));
        if (a > 1e-3) y += palm.step(noise()) * a;
        a *= k;
        out[i] = drive(y);
      }
      return mono(out, LO, n, 0.15);
    },
  },
  // ── added for Small Hours ──
  // a double bass played with the fingers: the note blooms after the pluck,
  // and the body speaks more than the string
  upright: {
    at: [29, 34, 39, 44, 50],
    lo: 27,
    hi: 57,
    rel: 0.07,
    gain: 1,
    make: (n) => {
      seed(320 + n);
      const out = pluck(n, LO, 1.5, 0.06, 1.15);
      const body = new Filter(LO, 190, 1.1);
      const inc = hz(n) / LO;
      let a = 1;
      let b = 1;
      let d = 1;
      let c = 0.34;
      const ka = decay(0.5, LO);
      const kb = decay(0.32, LO);
      const kd = decay(0.17, LO);
      const kc = decay(0.009, LO);
      for (let i = 0; i < out.length; i++) {
        const bloom = 1 - Math.exp(-i / (0.016 * LO));
        a *= ka;
        b *= kb;
        d *= kd;
        c *= kc;
        const tone = bloom * (sine(i * inc) * a * 0.6 + sine(2 * i * inc) * b * 0.34 + (sine(3 * i * inc) * 0.2 + sine(4 * i * inc) * 0.1) * d);
        out[i] = drive(1.1 * (out[i] * 0.75 + tone + body.step(noise()) * c * 2));
      }
      return mono(out, LO, n, 0.1);
    },
  },
  // a tenor saxophone close to the microphone: dark at first, then reed
  tenor: {
    at: [55, 60, 64, 68, 72, 76, 80],
    lo: 50,
    hi: 84,
    held: true,
    rel: 0.1,
    gain: 0.85,
    make: (n) => {
      seed(330 + n);
      const reed = (fc: number, edge: number) => (h: number, f: number) =>
        h ** -0.62 *
        tilt(f, fc, 2) *
        (0.4 + 1.1 * formant(f, 540, 210) + 0.75 * edge * formant(f, 1280, 330) + 0.5 * edge * formant(f, 2550, 480));
      return sustain(n, {
        rate: MID,
        attack: 0.26,
        loop: 0.9,
        voices: [-4, 0, 5],
        from: table(hz(n), MID, reed(620, 0.2)),
        to: table(hz(n), MID, reed(3100, 1)),
        move: 0.15,
        flare: 0.45,
        rise: 0.03,
        breath: [0.055, 1900],
      });
    },
  },
  // wire brushes on a snare head: a tap (60) and a sweep (72)
  brush: drumKit(
    1,
    (n) => {
      seed(340 + n);
      const sweeping = n > 66;
      const bp = new Filter(HI, sweeping ? 4300 : 3300, 0.6);
      const hp = new Filter(HI, 1100, 0.7);
      return shot(n, HI, sweeping ? 0.34 : 0.13, (t) => {
        hp.step(noise());
        const y = bp.step(hp.hp) * 0.4 + bp.bp;
        return y * (sweeping ? Math.sin(Math.PI * Math.min(1, t / 0.33)) ** 1.6 : Math.min(1, t / 0.0015) * Math.exp(-t / 0.026));
      });
    },
    [60, 72],
  ),
  // ── the storm drains (The Sump) ──
  // a melodica: two free reeds and one pair of lungs. Hollow and nasal, soft on top
  melodica: {
    at: [53, 59, 65, 71, 77, 83],
    lo: 50,
    hi: 88,
    held: true,
    rel: 0.08,
    gain: 0.8,
    make: (n) => {
      seed(120 + n);
      const reed = (fc: number) => (h: number, f: number) =>
        pulseAmp(0.28)(h) * tilt(f, fc, 2) * (0.5 + 0.5 * formant(f, 760, 300) + 1.1 * formant(f, 1750, 480));
      return sustain(n, {
        rate: MID,
        attack: 0.2,
        loop: 0.8,
        voices: [-4, 3],
        from: table(hz(n), MID, reed(1100)),
        to: table(hz(n), MID, reed(3900)),
        move: 0.13,
        flare: 0.25,
        rise: 0.02,
        breath: [0.03, 2100],
      });
    },
  },
  // flat-wound strings under the side of the hand: all belly, no click
  dubBass: {
    at: [28, 33, 38, 43, 48],
    lo: 24,
    hi: 52,
    rel: 0.055,
    gain: 1,
    make: (n) => {
      seed(130 + n);
      const out = modal(hz(n), LO, 1.7, [
        [1, 0.85, 0.95],
        [2, 0.7, 0.5],
        [3, 0.4, 0.3],
        [4, 0.14, 0.13],
        [5, 0.06, 0.06],
      ]);
      const palm = new Filter(LO, 260, 0.8);
      let a = 0.5;
      const k = decay(0.014, LO);
      for (let i = 0; i < out.length; i++) {
        let y = out[i] * Math.min(1, i / 130);
        if (a > 1e-3) y += palm.step(noise()) * a;
        a *= k;
        out[i] = drive(0.95 * y);
      }
      return mono(out, LO, n, 0.15);
    },
  },
  // a length of iron pipe, struck: the overtones of a bar and not of a bell
  pipe: {
    at: [48, 55, 62, 69, 76, 83],
    lo: 44,
    hi: 90,
    rel: 0.2,
    gain: 0.75,
    make: (n) => {
      seed(140 + n);
      const s = 2 ** ((60 - n) / 36);
      const out = modal(hz(n), MID, 1.5 * Math.min(1, s), [
        [1, 1, 0.42 * s],
        [2.004, 0.2, 0.26 * s],
        [2.756, 0.34, 0.16 * s],
        [5.404, 0.26, 0.075 * s],
        [8.933, 0.16, 0.035 * s],
      ]);
      const hit = new Filter(MID, 2600, 1.2);
      let a = 0.5;
      const k = decay(0.003, MID);
      for (let i = 0; i < out.length && a > 1e-3; i++, a *= k) {
        hit.step(noise());
        out[i] += hit.bp * a;
      }
      return mono(out, MID, n, 0.15);
    },
  },
  // a section of strings plucked with the finger: short, round, a little wood
  pizz: {
    at: [50, 57, 64, 71, 78, 85],
    lo: 45,
    hi: 91,
    rel: 0.1,
    gain: 0.9,
    make: (n) => {
      seed(120 + n);
      const f = hz(n);
      const s = 2 ** ((62 - n) / 28);
      const modes: Mode[] = [];
      for (let h = 1; h <= 14; h++) {
        const body = 0.5 + formant(h * f, 290, 130) + 0.8 * formant(h * f, 560, 220) + 0.5 * formant(h * f, 1500, 600);
        const level = h ** -0.55 * body * Math.abs(Math.sin(Math.PI * h * 0.19));
        const secs = (0.24 * s) / (1 + 0.34 * (h - 1));
        // two players, never quite together
        modes.push([h * 0.9985, level * 0.6, secs], [h * 1.0015, level * 0.5, secs * 0.85]);
      }
      const out = modal(f, MID, 0.8 * Math.min(1.25, s), modes, 0.2);
      const wood = modal(1, MID, 0.1, [
        [215, 0.3, 0.016],
        [430, 0.22, 0.011],
      ]);
      const tip = new Filter(MID, 1100, 0.8);
      let c = 0.4;
      const k = decay(0.004, MID);
      for (let i = 0; i < wood.length; i++, c *= k) {
        tip.step(noise());
        out[i] += wood[i] + tip.bp * c;
      }
      return mono(out, MID, n, 0.08);
    },
  },
  // a double bass plucked low down the fingerboard: all body, no click
  pizzBass: {
    at: [31, 37, 43, 49],
    lo: 26,
    hi: 54,
    rel: 0.07,
    gain: 1,
    make: (n) => {
      seed(140 + n);
      const s = 2 ** ((36 - n) / 30);
      const out = modal(hz(n), LO, 1.5, [
        [1, 1, 0.42 * s],
        [2.001, 0.62, 0.3 * s],
        [3.004, 0.3, 0.2 * s],
        [4.01, 0.16, 0.12 * s],
        [5.02, 0.09, 0.07 * s],
        [6.03, 0.05, 0.05 * s],
      ]);
      const tip = new Filter(LO, 620, 0.9);
      let c = 0.28;
      const k = decay(0.007, LO);
      for (let i = 0; i < out.length; i++) {
        // the string takes a moment to speak
        let y = out[i] * (1 - Math.exp(-i / (0.0035 * LO)));
        if (c > 1e-3) {
          y += tip.step(noise()) * c;
          c *= k;
        }
        out[i] = drive(1.15 * y);
      }
      return mono(out, LO, n, 0.1);
    },
  },
  // a long wooden mountain horn: round, slow to speak, with its body below 1 kHz
  alphorn: {
    at: [47, 52, 57, 62, 67, 72, 77],
    lo: 43,
    hi: 81,
    held: true,
    rel: 0.16,
    gain: 0.85,
    make: (n) => {
      seed(310 + n);
      const bore = (fc: number) => (h: number, f: number) =>
        h ** -0.45 * tilt(f, fc, 2) * (1 + 0.9 * formant(f, 430, 210) + 0.5 * formant(f, 1050, 260));
      return sustain(n, {
        rate: LO,
        attack: 0.36,
        loop: 1,
        voices: [-5, 1, 6],
        from: table(hz(n), LO, bore(300)),
        to: table(hz(n), LO, bore(1600)),
        move: 0.2,
        flare: 0.45,
        rise: 0.045,
        breath: [0.012, 1100],
      });
    },
  },
  // wind over a ridge and through a cable: no pitch of its own, only higher
  // or lower. It swells in by itself and gusts twice before it comes round
  ridgeWind: {
    at: [59],
    lo: 47,
    hi: 71,
    held: true,
    rel: 0.9,
    gain: 0.9,
    make: (n) => {
      const secs = 6;
      const size = Math.round(secs * LO);
      const lead = Math.round(1.1 * LO);
      const data = [0, 1].map((side) => {
        seed(330 + side);
        const air = new Float32Array(size);
        for (let i = 0; i < size; i++) air[i] = noise();
        const body = new Filter(LO, 420, 0.9);
        const edge = new Filter(LO, 900, 5);
        const lap = new Float32Array(size);
        // the first lap only settles the filters
        for (let i = -size; i < size; i++) {
          const k = (i + size) % size;
          const u = k / size;
          const gust = 0.5 - 0.5 * Math.cos(2 * Math.PI * (2 * u + 0.11 * side) + 1.3 * Math.sin(2 * Math.PI * u));
          if (k % 32 === 0) {
            body.set(300 + 420 * gust, 0.9);
            edge.set(620 + 760 * gust + 90 * Math.sin(2 * Math.PI * 5 * u), 5);
          }
          body.step(air[k]);
          edge.step(air[k]);
          const y = (body.bp * 1.1 + edge.bp * (0.25 + 0.75 * gust)) * (0.34 + 0.66 * gust);
          if (i >= 0) lap[k] = y;
        }
        // in front of the loop, its own last second faded in
        const out = new Float32Array(lead + size);
        for (let i = 0; i < lead; i++) out[i] = lap[size - lead + i] * (0.5 - 0.5 * Math.cos((Math.PI * i) / lead));
        out.set(lap, lead);
        return out;
      });
      finish(data, LO, 0);
      return { data, rate: LO, root: n, loop: [lead, lead + size] };
    },
  },

  // ── Thunderhead's own ──
  // a snare in a big room with the door slammed on it at a fifth of a second
  gated: drumKit(0.85, () => {
    seed(310);
    const body = modal(1, MID, 0.28, [
      [176, 1, 0.1],
      [268, 0.55, 0.06],
      [421, 0.35, 0.035],
    ]);
    const hp = new Filter(MID, 620, 0.7);
    const lp = new Filter(MID, 8500, 0.7);
    let crack = 1;
    const k = decay(0.011, MID);
    return shot(60, MID, 0.28, (t, i) => {
      const door = t < 0.19 ? 1 : Math.exp(-(t - 0.19) / 0.011);
      crack *= k;
      hp.step(noise());
      return drive(1.6 * (0.6 * body[i] * door + lp.step(hp.hp) * (0.5 * door + 0.9 * crack)));
    });
  }),
  // a driven power chord, root, fifth and octave in one: the waveform of all
  // three repeats an octave below the root, so its table is built down there
  crunch: {
    at: [38, 44, 50],
    lo: 34,
    hi: 56,
    held: true,
    rel: 0.035,
    gain: 0.8,
    make: (n) => {
      const amp = (cab: number) => (h: number, f: number) =>
        (h === 1 ? 0.12 : h % 2 && h % 3 ? 0.35 : 1) * h ** -0.65 * tilt(f, cab, 2) * (0.6 + 0.6 * formant(f, 1100, 600));
      const s = sustain(n - 12, {
        rate: LO,
        attack: 0.16,
        loop: 0.7,
        voices: [-9, 0, 11],
        stereo: true,
        from: table(hz(n - 12), LO, amp(5200)),
        to: table(hz(n - 12), LO, amp(3000)),
        move: 0.14,
        rise: 0.003,
      });
      return { ...s, root: s.root + 12 };
    },
  },
  // the crack, then the roll going away across the sea
  thunder: foley(1, (k) => {
    seed(320 + k);
    const lp = new Filter(LO, 5000, 0.7);
    let swell = 0.5;
    let aim = 1;
    return shot(60, LO, 2, (t, i) => {
      if (i % 1700 === 0) aim = 0.3 + 0.9 * Math.abs(noise());
      if (i % 64 === 0) lp.set(170 + 5600 * Math.exp(-t / 0.05) + 620 * Math.exp(-t / 0.4), 0.7);
      swell += (aim - swell) * 0.0011;
      const roll = swell * Math.min(1, t / 0.07) * Math.exp(-t / 0.62) * (1 + 2.2 * Math.min(1, t / 0.5));
      return drive(2.4 * lp.step(noise()) * (1.1 * Math.exp(-t / 0.045) + roll));
    }, 0.3);
  }, [0, 1]),

  // ── The Orchestrion's own ──
  // a rosewood bar under a felt beater: short and round, with the twelfth and
  // the double octave gone again almost before they are heard
  woodBar: {
    at: [51, 58, 65, 72, 79, 86],
    lo: 46,
    hi: 91,
    rel: 0.12,
    gain: 0.9,
    make: (n) => {
      seed(350 + n);
      const s = 2 ** ((65 - n) / 24);
      const out = modal(hz(n), MID, 0.9 * Math.min(1.1, s), [
        [1, 1, 0.16 * s],
        [3.0, 0.22, 0.04 * s],
        [3.99, 0.3, 0.05 * s],
        [9.2, 0.1, 0.012],
      ]);
      const felt = new Filter(MID, 900, 0.8);
      let a = 0.7;
      const k = decay(0.004, MID);
      for (let i = 0; i < out.length && a > 1e-3; i++, a *= k) {
        felt.step(noise());
        out[i] += felt.lp * a;
      }
      return mono(out, MID, n, 0.08);
    },
  },
  // free reeds behind a shutter: slow to speak, hollow in the middle, and
  // beating a little, as two rows of reeds never agree
  reedBox: {
    at: [48, 54, 60, 66, 72, 78],
    lo: 45,
    hi: 82,
    held: true,
    rel: 0.06,
    gain: 0.75,
    make: (n) => {
      seed(360 + n);
      const reed = (fc: number) => (h: number, f: number) =>
        pulseAmp(0.19)(h) * tilt(f, fc, 2) * (0.45 + 0.6 * formant(f, 620, 260) + 0.8 * formant(f, 1450, 420));
      return sustain(n, {
        rate: MID,
        attack: 0.16,
        loop: 0.9,
        voices: [-5, 7],
        from: table(hz(n), MID, reed(800)),
        to: table(hz(n), MID, reed(2900)),
        move: 0.09,
        flare: 0.3,
        rise: 0.03,
        breath: [0.02, 1700],
      });
    },
  },
  ...BEDS,
} satisfies Record<string, Instrument>;

export type InstrumentName = keyof typeof SOUNDS;
export const BANK: Record<InstrumentName, Instrument> = SOUNDS;
