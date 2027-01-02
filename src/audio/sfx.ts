import type { InstrumentName } from "./bank";
import type { Stinger } from "./notation";

/**
 * Sound effects as layers of bank sounds: a mechanical layer (what the
 * machine did) and a musical one (what it meant), in the key of the song.
 * This file holds the names and the shared defaults; src/audio/palettes/<id>.ts
 * overrides them per table. Node-safe: table logic imports the names.
 */
export const SFX_NAMES = [
  // flippers and plunger
  "flipperUp", "flipperDown", "flipperHit", "plungerPull", "launch", "serve", "nudge",
  // what the ball hits
  "bumper", "sling", "dropTarget", "bankReset", "spinnerTick", "rollover", "wall", "rail",
  // what takes the ball somewhere
  "scoop", "kickout", "kickback", "tunnel", "rampEnter", "rampComplete", "lift", "magnet", "magnetFling",
  "diverter", "disc", "lock",
  // the life of a ball
  "drain", "saved", "ballLost", "start", "gameOver", "knocker", "tilt", "warning",
  // progress and pay
  "letter", "multiplier", "bank", "award", "awardBig", "combo", "skillShot", "jackpot", "superJackpot", "bonusTick",
  // modes
  "lit", "modeStart", "modeEnd", "multiballStart", "wizardStart", "tick", "hit", "miss",
  // the cabinet's own controls
  "initialsTick", "initialsConfirm", "menuMove", "menuConfirm",
  // a sound that only this table has; its palette says what it is
  "special",
  // older names, kept so nothing breaks
  "flipper", "target",
] as const;

export type SfxName = (typeof SFX_NAMES)[number];

export interface SfxOpts {
  /** Where it happened, in metres across the table: pans the sound. */
  x?: number;
  /** How hard, 0 to 1: louder and brighter. */
  v?: number;
  /** Which one: a palette may define `bumper:2` as well as `bumper`. */
  id?: string;
}

export interface Layer {
  i: InstrumentName;
  /** Seconds after the effect starts. */
  at?: number;
  v?: number;
  /** Playback rate, for the mechanical sounds. */
  r?: number;
  /** Pitch as a step of the song's scale: 0 tonic, 2 third, 4 fifth, 7 octave. */
  deg?: number;
  /** Length in seconds (held sounds need one; others are cut short by it). */
  d?: number;
  /** Pitch slides to this many semitones away over the length. */
  to?: number;
}

export interface SfxDef {
  play: Layer[];
  /** Mechanical sounds have their own bus. */
  mech?: boolean;
  v?: number;
  /** How much `v` in SfxOpts matters, 0 to 1. */
  dyn?: number;
  /** Random detune in cents either way, so repeats never sound stamped.
   * Mechanical layers only: layers with a `deg` stay in tune. */
  vary?: number;
  /** Repeats closer together than this many seconds are dropped. */
  gap?: number;
  /** Dips the music to this level for this long. */
  duck?: [level: number, secs: number];
  /** Repeats climb the scale: at most so many steps, resetting after a gap. */
  rise?: [steps: number, secs: number];
  /** Moves each note to the nearest tone of the chord now playing. */
  chord?: boolean;
  /** Reverb send. */
  rev?: number;
  /** The song's own phrase for this; `tune` plays instead if it has none. */
  sting?: Stinger;
  tune?: Layer[];
}

export type Palette = Partial<Record<SfxName | `${SfxName}:${string}`, SfxDef>>;

// ── shorthand, shared with the palettes ────────────────────────────────────

/** A machine sound. */
export const m = (i: InstrumentName, v = 1, at = 0, r = 1, d?: number): Layer => ({ i, v, at, r, d });
/** A note. */
export const n = (i: InstrumentName, deg: number, v = 0.5, at = 0, d = 0.25, to?: number): Layer => ({
  i, deg, v, at, d, to,
});
/** Notes one after another. */
export const run = (i: InstrumentName, degs: number[], step: number, v = 0.5, at = 0, d = step * 1.6): Layer[] =>
  degs.map((deg, k) => ({ i, deg, v, at: at + k * step, d: k === degs.length - 1 ? d * 2 : d }));
/** Notes together. */
export const chord = (i: InstrumentName, degs: number[], v = 0.35, at = 0, d = 0.4): Layer[] =>
  degs.map((deg) => ({ i, deg, v, at, d }));

const flip = [m("thump", 0.95), m("coil", 0.45, 0.002), m("plastic", 0.28, 0.006)];

/** What every table starts from. */
export const DEFAULTS: Record<SfxName, SfxDef> = {
  flipper: { mech: true, play: flip, vary: 40, gap: 0.02 },
  flipperUp: { mech: true, play: flip, vary: 40, gap: 0.02 },
  flipperDown: { mech: true, play: [m("knock", 0.3, 0, 1.25), m("plastic", 0.22, 0.004, 0.8)], vary: 50, gap: 0.02 },
  flipperHit: {
    mech: true,
    play: [m("thump", 1), m("coil", 0.4, 0.002), m("rubber", 0.5, 0.004), m("clack", 0.16, 0.006, 0.8)],
    vary: 40,
    gap: 0.02,
  },
  plungerPull: { mech: true, play: [m("creak", 0.14, 0, 1.6), m("ratchet", 0.4), m("ratchet", 0.3, 0.07, 1.1)] },
  launch: {
    mech: true,
    dyn: 0.5,
    play: [m("thump", 1), m("spring", 0.5, 0.004), m("clack", 0.35, 0.012, 0.9), m("whoosh", 0.3, 0.04, 1.2)],
  },
  serve: { mech: true, play: [m("knock", 0.4, 0.05), m("clack", 0.2, 0.13), m("clack", 0.12, 0.2, 1.1)] },
  nudge: { mech: true, play: [m("whump", 0.45), m("knock", 0.3, 0.01, 0.8), m("spring", 0.1, 0.03, 0.7)], gap: 0.12 },

  bumper: {
    dyn: 0.4,
    chord: true,
    vary: 15,
    gap: 0.03,
    rev: 0.12,
    play: [m("thump", 0.8, 0, 1.15), m("coil", 0.3, 0.002, 1.1), m("clack", 0.2, 0.004, 0.8), n("vibes", 7, 0.34, 0, 0.3)],
  },
  sling: {
    dyn: 0.35,
    vary: 70,
    gap: 0.04,
    play: [m("thump", 0.75, 0, 1.25), m("rubber", 0.75, 0.002), m("plastic", 0.3, 0.008), n("stab", 0, 0.16, 0, 0.1)],
  },
  dropTarget: {
    dyn: 0.35,
    chord: true,
    vary: 30,
    play: [m("knock", 0.8), m("clack", 0.3, 0.006), m("plastic", 0.4, 0.07, 0.8), n("bell", 9, 0.28, 0.01, 0.35)],
  },
  bankReset: { mech: true, play: [m("thump", 0.7), m("knock", 0.5, 0.03), m("knock", 0.4, 0.065, 1.1), m("knock", 0.32, 0.1, 1.2)] },
  spinnerTick: { mech: true, play: [m("ratchet", 0.9), m("plastic", 0.3, 0.003, 1.3)], vary: 90, gap: 0.018 },
  rollover: { dyn: 0, chord: true, vary: 8, play: [m("plastic", 0.28), n("musicBox", 11, 0.34, 0.005, 0.3)], rev: 0.12 },
  wall: { mech: true, dyn: 1, vary: 130, gap: 0.06, play: [m("knock", 0.7, 0, 0.85), m("plastic", 0.25, 0, 0.7)] },
  rail: { mech: true, dyn: 1, vary: 130, gap: 0.06, play: [m("clack", 0.5, 0, 0.8), m("tink", 0.12, 0, 0.7, 0.12)] },

  scoop: {
    rev: 0.15,
    play: [m("knock", 0.7), m("rubber", 0.4, 0.05, 0.8), ...run("vibes", [11, 9, 7, 4], 0.065, 0.3, 0.02)],
  },
  kickout: { mech: true, play: [m("thump", 1.05), m("coil", 0.5, 0.002), m("whoosh", 0.2, 0.02, 1.5)], vary: 30 },
  kickback: {
    rev: 0.1,
    play: [m("thump", 1.1), m("whump", 0.8, 0.005), m("whoosh", 0.3, 0.03, 1.2), ...chord("brass", [0, 4, 7], 0.3, 0.01, 0.22)],
  },
  tunnel: { rev: 0.25, play: [m("knock", 0.5), m("rumble", 0.5, 0.05, 1, 0.7), n("vibes", 7, 0.25, 0.03, 0.4, -5)] },
  rampEnter: { vary: 10, gap: 0.3, play: [m("clack", 0.35, 0, 0.9), ...run("harp", [7, 9, 11, 14], 0.045, 0.34)], rev: 0.15 },
  rampComplete: {
    rev: 0.2,
    play: [m("clack", 0.25), ...run("bell", [9, 11, 14, 16], 0.06, 0.36), ...chord("brass", [2, 4, 7], 0.2, 0.18, 0.3)],
  },
  lift: { play: [m("clack", 0.5), m("motor", 0.35, 0.05, 1, 0.9), m("ratchet", 0.3, 0.1), m("ratchet", 0.3, 0.25), m("ratchet", 0.3, 0.4)] },
  magnet: { play: [m("coil", 1, 0, 0.7), m("zap", 0.3), m("clack", 0.4, 0.02, 0.7), m("motor", 0.3, 0.02, 1.6, 0.4)] },
  magnetFling: { play: [m("thump", 0.9), m("zap", 0.35), m("whoosh", 0.5, 0.01, 1.3)] },
  diverter: { play: [m("knock", 0.9, 0, 0.8), m("clack", 0.5, 0.045), m("thump", 0.6, 0.05)], gap: 0.1 },
  disc: { mech: true, play: [m("rumble", 0.7, 0, 1.2, 0.8)], gap: 0.5 },
  lock: {
    rev: 0.2,
    duck: [0.55, 0.8],
    play: [m("clang", 0.55, 0, 0.8), m("thump", 0.9), ...chord("brass", [0, 4, 7], 0.3, 0.06, 0.5), n("timpani", 0, 0.6, 0.06)],
  },

  drain: {
    rev: 0.15,
    duck: [0.45, 1.1],
    play: [m("whump", 0.6), m("fall", 0.32, 0.02, 1.3), ...run("vibes", [9, 7, 5, 4, 2, 0], 0.085, 0.34, 0.04)],
  },
  saved: {
    rev: 0.2,
    duck: [0.5, 0.9],
    play: [m("thump", 0.7), m("whoosh", 0.35, 0, 1.3)],
    sting: "saved",
    tune: [...run("bell", [4, 7, 9, 11], 0.07, 0.42), ...chord("brass", [4, 7, 9], 0.3, 0.28, 0.4)],
  },
  ballLost: {
    rev: 0.2,
    duck: [0.4, 1.6],
    play: [],
    sting: "lost",
    tune: [...run("vibes", [7, 5, 4, 2], 0.16, 0.42), ...chord("strings", [-3, 0, 2], 0.26, 0.62, 0.9), n("timpani", 0, 0.6, 0.64)],
  },
  start: {
    rev: 0.2,
    play: [m("thump", 0.8), m("crash", 0.4, 0.3)],
    sting: "start",
    tune: [...run("bell", [0, 4, 7, 9], 0.075, 0.42), ...chord("brass", [0, 4, 7, 9], 0.3, 0.3, 0.5)],
  },
  gameOver: { rev: 0.25, duck: [0.6, 1.6], play: [n("timpani", 0, 0.8), ...chord("strings", [0, 2, 4], 0.22, 0, 1)], sting: "bonus" },
  // the real thing: a solenoid hitting the inside of the cabinet
  knocker: { mech: true, play: [m("knock", 1.5, 0, 0.72), m("thump", 1.3), m("stone", 0.7, 0.001, 0.9), m("knock", 0.4, 0.05, 0.8)] },
  tilt: {
    rev: 0.2,
    duck: [0.1, 1.5],
    play: [m("zap", 0.8, 0, 0.6), m("whump", 1, 0.02, 0.8), m("fall", 0.6, 0.05), n("klaxon", 0, 0.5, 0.02, 0.8, -12)],
  },
  warning: { duck: [0.6, 0.5], play: [n("klaxon", 4, 0.9, 0, 0.13), n("klaxon", 4, 0.9, 0.2, 0.13)] },

  letter: { chord: true, rev: 0.15, play: [m("plastic", 0.25), n("bell", 9, 0.4, 0, 0.3), n("bell", 11, 0.4, 0.075, 0.4)] },
  multiplier: {
    rev: 0.22,
    duck: [0.55, 0.8],
    play: [...run("bell", [7, 9, 11, 14, 16], 0.055, 0.4), ...chord("brass", [2, 4, 7], 0.28, 0.28, 0.35), m("crash", 0.25, 0.28)],
  },
  bank: {
    rev: 0.2,
    duck: [0.6, 0.6],
    play: [m("thump", 0.7), ...run("brass", [0, 2, 4], 0.08, 0.34), ...chord("brass", [2, 4, 7], 0.3, 0.24, 0.35), n("bell", 14, 0.35, 0.24)],
  },
  award: { rev: 0.15, play: [...run("bell", [7, 11], 0.07, 0.4), ...chord("vibes", [2, 4], 0.25, 0.07, 0.3)] },
  awardBig: {
    rev: 0.2,
    duck: [0.55, 0.9],
    play: [n("orchHit", 0, 0.45), ...run("bell", [7, 9, 11, 14], 0.06, 0.42, 0.06), ...chord("brass", [4, 7, 9], 0.28, 0.3, 0.35)],
  },
  combo: { rise: [7, 10], rev: 0.15, play: [...run("brass", [0, 2], 0.06, 0.34), n("bell", 9, 0.36, 0.06, 0.3)] },
  skillShot: {
    rev: 0.22,
    duck: [0.5, 1],
    play: [m("whoosh", 0.3, 0, 1.6), ...run("bell", [4, 7, 9, 11, 14, 16], 0.05, 0.42), ...chord("brass", [2, 4, 7], 0.32, 0.3, 0.5), m("crash", 0.35, 0.3)],
  },
  jackpot: {
    rev: 0.25,
    duck: [0.35, 1.5],
    play: [n("orchHit", 0, 0.9), m("crash", 0.5), m("thump", 0.9), n("timpani", 0, 0.8)],
    sting: "jackpot",
    tune: [
      ...chord("brass", [2, 4, 7], 0.34, 0.16, 0.14), ...chord("brass", [4, 7, 9], 0.36, 0.32, 0.5),
      ...run("bell", [7, 9, 11, 14, 16, 18], 0.05, 0.4, 0.34),
    ],
  },
  superJackpot: {
    rev: 0.3,
    duck: [0.25, 2.4],
    play: [n("orchHit", 0, 1), m("crash", 0.6), m("whump", 0.9), n("timpani", 0, 0.9), n("orchHit", 4, 0.7, 0.2), n("timpani", 0, 0.9, 0.4)],
    sting: "super",
    tune: [
      ...chord("brass", [0, 2, 4], 0.34, 0.2, 0.14), ...chord("brass", [2, 4, 7], 0.34, 0.4, 0.14),
      ...chord("brass", [4, 7, 9], 0.38, 0.6, 0.9), ...run("bell", [7, 9, 11, 14, 16, 18], 0.06, 0.42, 0.62),
    ],
  },
  bonusTick: { rise: [15, 0.6], gap: 0.03, play: [m("plastic", 0.25), n("musicBox", 4, 0.42, 0, 0.12)] },

  lit: { rev: 0.25, duck: [0.6, 0.7], play: [...run("bell", [4, 8, 11], 0.1, 0.42), ...chord("glass", [0, 4], 0.18, 0, 0.7)] },
  modeStart: {
    rev: 0.25,
    duck: [0.3, 1],
    play: [n("orchHit", 0, 0.8), m("crash", 0.45), n("timpani", 0, 0.7), ...run("brass", [0, 4, 7], 0.11, 0.36, 0.18)],
  },
  modeEnd: { rev: 0.25, duck: [0.5, 0.9], play: [m("fall", 0.3), ...run("vibes", [11, 9, 7, 4], 0.1, 0.36), n("timpani", 0, 0.5, 0.4)] },
  multiballStart: {
    rev: 0.25,
    duck: [0.25, 1.4],
    play: [
      n("orchHit", 0, 0.9), n("orchHit", 0, 0.7, 0.18), n("orchHit", 4, 0.8, 0.36), n("orchHit", 7, 0.9, 0.54),
      m("crash", 0.5, 0.54), m("riser", 0.35, 0, 2.6), n("timpani", 0, 0.8), n("timpani", 0, 0.8, 0.54),
    ],
  },
  wizardStart: {
    rev: 0.3,
    duck: [0.2, 2],
    play: [
      n("orchHit", 0, 1), m("crash", 0.6), m("whump", 0.8), n("timpani", 0, 0.9), n("timpani", 0, 0.5, 0.14), n("timpani", 0, 0.7, 0.28),
      ...chord("choir", [0, 4, 7, 9], 0.34, 0.05, 1.5), ...chord("brass", [4, 7, 9], 0.3, 0.42, 1),
    ],
  },
  tick: { play: [m("ratchet", 0.5), n("musicBox", 11, 0.4, 0, 0.1)] },
  hit: { rev: 0.15, play: [n("bell", 7, 0.42, 0, 0.15), n("bell", 11, 0.45, 0.08, 0.4), ...chord("vibes", [2, 4], 0.22, 0.08, 0.3)] },
  miss: { play: [m("knock", 0.5, 0, 0.8), n("square", 1, 0.45, 0, 0.12), n("square", 0, 0.45, 0.12, 0.22, -1)] },

  initialsTick: { play: [m("plastic", 0.35), n("musicBox", 7, 0.32, 0, 0.1)], vary: 10 },
  initialsConfirm: { rev: 0.15, play: [m("knock", 0.5), n("bell", 7, 0.4, 0, 0.12), n("bell", 11, 0.4, 0.07, 0.35)] },
  menuMove: { play: [m("plastic", 0.4), n("musicBox", 9, 0.28, 0, 0.1)], vary: 10 },
  menuConfirm: { rev: 0.15, play: [m("knock", 0.5), ...chord("vibes", [0, 4, 7], 0.3, 0, 0.35), n("bell", 11, 0.35, 0.06)] },

  special: { rev: 0.2, play: [...run("bell", [7, 11], 0.08, 0.4)] },
  target: { dyn: 0.3, vary: 40, play: [m("plastic", 0.6), m("knock", 0.6)] },
};
