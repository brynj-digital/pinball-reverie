import { chord, m, n, run, type Palette } from "../sfx";

/**
 * The Night Mail: a railway at night. Iron on iron, steam, signal wire and
 * block bells, and over all of it the points, which you must always be able
 * to hear throw.
 */

/** A buffer struck: three of them, a minor third apart. */
const buffer = (r: number, deg: number) => ({
  dyn: 0.4, chord: true, vary: 25, gap: 0.03, rev: 0.14,
  play: [m("thump", 0.85), m("clang", 0.55, 0.001, r, 0.3), m("knock", 0.3, 0.002, r), m("spring", 0.12, 0.01, 1.4 * r), n("vibes", deg, 0.24, 0, 0.22)],
});
/** The engine's exhaust: one beat at each time given. */
const steam = (v: number, ...at: number[]) => at.map((t) => n("chuff", -3, v, t, 0.3));

const palette: Palette = {
  // ── iron ──
  bumper: buffer(1, 7),
  "bumper:1": buffer(0.84, 4),
  "bumper:2": buffer(1, 7),
  "bumper:3": buffer(1.19, 9),
  // buffer stops: sprung, and heavier than they look
  sling: {
    dyn: 0.35, vary: 60, gap: 0.04,
    play: [m("thump", 0.8, 0, 1.15), m("rubber", 0.6, 0.002), m("clang", 0.16, 0.003, 1.7, 0.09), m("spring", 0.14, 0.006, 1.2)],
  },
  // ka-CHUNK: lock off, blades across, lock home
  diverter: {
    rev: 0.2, duck: [0.72, 0.3],
    play: [
      m("clack", 1, 0, 0.8), m("ratchet", 0.5, 0.012, 0.7), m("creak", 0.12, 0.03, 1.6),
      m("clang", 1.05, 0.09, 0.68), m("thump", 1.45, 0.09, 0.85), m("knock", 1, 0.095, 0.7), m("stone", 0.5, 0.097, 0.7),
    ],
  },
  // the wire running over its pulleys: it comes thirty at a time, so each tick
  // is a small dry one with only a glint of the wire in it
  spinnerTick: { v: 0.8, mech: true, vary: 90, gap: 0.018, play: [m("ratchet", 0.88, 0, 0.8), m("plastic", 0.5, 0.002, 0.7), m("tink", 0.08, 0.001, 0.66, 0.07)] },
  // a signal lever over, and one stroke on the block bell
  dropTarget: {
    dyn: 0.35, chord: true, vary: 30, rev: 0.14,
    play: [m("clack", 0.8, 0, 0.8), m("knock", 0.7, 0.004), m("spring", 0.14, 0.02, 1.2), n("bell", 11, 0.34, 0.03, 0.4)],
  },
  // all three arms off: clear road
  bank: {
    rev: 0.22, duck: [0.55, 0.8],
    play: [m("clang", 0.5, 0, 0.8), ...run("bell", [11, 11, 11], 0.12, 0.34), ...chord("brass", [0, 4, 7], 0.3, 0.36, 0.12), ...chord("brass", [2, 4, 9], 0.34, 0.48, 0.45), n("bell", 14, 0.36, 0.48, 0.6)],
  },
  // the coupling drops on the hook
  lock: {
    v: 0.78,
    rev: 0.25, duck: [0.45, 1],
    play: [
      m("clang", 1.1, 0, 0.55), m("knock", 1, 0.002, 0.6), m("thump", 1.2), m("stone", 0.7, 0.003, 0.6),
      m("clang", 0.5, 0.13, 0.8), m("clang", 0.25, 0.22, 0.95), n("timpani", -7, 0.7, 0.02), ...chord("brass", [0, 4, 7], 0.3, 0.13, 0.5),
    ],
  },
  // the bearing takes the weight and goes on turning
  disc: { v: 0.75, gap: 1, play: [m("clack", 0.6, 0, 0.6), m("clang", 0.25, 0.01, 0.5, 0.4), m("rumble", 1, 0.03, 0.9, 2.2), m("motor", 0.25, 0.03, 0.6, 2)] },

  // ── the mails ──
  // a bag down the chute
  scoop: {
    rev: 0.12,
    play: [m("whoosh", 0.24, 0, 1.6), m("knock", 0.6, 0.03, 0.7), m("knock", 0.4, 0.1, 0.9), m("whump", 0.62, 0.16, 1.3), m("thump", 0.42, 0.165, 0.9), ...run("vibes", [7, 4], 0.09, 0.26, 0.16)],
  },
  // zip, and the pouch is in the net
  magnet: {
    rev: 0.16,
    play: [m("whoosh", 0.55, 0, 2.3), ...[0, 0.026, 0.05, 0.072, 0.092, 0.11].map((t, k) => m("ratchet", 0.34 + 0.05 * k, t, 1 + 0.09 * k)), m("clang", 0.5, 0.125, 1.25, 0.35), m("whump", 0.75, 0.13, 1.1), m("coil", 0.4, 0.13, 0.6)],
  },
  magnetFling: { play: [m("spring", 0.4, 0, 0.9), m("thump", 0.9), m("whoosh", 0.5, 0.01, 1.3), m("whump", 0.45, 0.02, 1.5)] },
  // a date stamp on the corner of an envelope
  letter: { chord: true, rev: 0.15, play: [m("stone", 0.4, 0, 1.1), m("clack", 0.2, 0.002, 1.3), n("bell", 9, 0.44, 0.005, 0.22), n("bell", 11, 0.52, 0.09, 0.4)] },
  award: { v: 0.85, rev: 0.16, chord: true, play: [m("whump", 0.4, 0, 1.5), m("stone", 0.35, 0, 0.9), ...run("vibes", [4, 7], 0.08, 0.34, 0.03), ...chord("bell", [9, 11], 0.3, 0.19, 0.4)] },
  awardBig: {
    v: 0.8,
    rev: 0.2, duck: [0.5, 0.9], chord: true,
    play: [...run("cornet", [4, 7], 0.09, 0.4, 0.06), ...chord("cornet", [7, 9], 0.36, 0.26, 0.4), ...chord("brass", [0, 2, 4], 0.3, 0.26, 0.4), ...run("bell", [11, 14], 0.07, 0.34, 0.26), m("crash", 0.25, 0.26)],
  },
  // the board turns over: flaps, then the next station
  multiplier: {
    v: 0.85,
    rev: 0.22, duck: [0.5, 1],
    play: [
      ...[0, 0.05, 0.096, 0.14, 0.182, 0.222, 0.26].map((t, k) => m("plastic", k % 2 ? 0.75 : 1, t, 0.8 + 0.05 * k)),
      m("clack", 0.5, 0.3, 0.8), n("bell", 7, 0.52, 0.3, 0.2), n("bell", 11, 0.52, 0.42, 0.2), n("bell", 14, 0.55, 0.54, 0.7), ...chord("brass", [0, 4, 7], 0.42, 0.54, 0.45),
    ],
  },

  // ── steam ──
  plungerPull: { mech: true, play: [m("ratchet", 0.75), m("ratchet", 0.6, 0.07, 1.1), m("creak", 0.18, 0, 1.4), m("hiss", 0.16, 0.02, 1.2)] },
  launch: { v: 0.8, mech: true, dyn: 0.5, play: [m("thump", 1), m("spring", 0.4, 0.004), m("clack", 0.35, 0.012, 0.9), m("hiss", 0.45, 0.01, 1.1), ...steam(0.8, 0.02, 0.24, 0.42)] },
  // the banker opens her regulator
  kickback: {
    v: 0.62,
    rev: 0.2, duck: [0.6, 0.6],
    play: [m("hiss", 1, 0, 0.85), m("thump", 1.1), m("whump", 0.7), ...steam(1, 0, 0.16, 0.3), ...chord("steamWhistle", [4, 7, 9], 0.24, 0.02, 0.28)],
  },
  // coupled on behind, and shoving: each beat comes sooner than the last
  lift: { v: 0.7, rev: 0.1, play: [m("clang", 0.55, 0, 0.8, 0.4), m("hiss", 0.3, 0.05), ...steam(0.9, 0.12, 0.38, 0.6, 0.79, 0.95, 1.08)] },
  // under the moor: a whistle going in at one end
  tunnel: { v: 0.78, rev: 0.45, play: [m("rumble", 0.9, 0, 1, 1.1), m("whoosh", 0.3, 0.1, 0.8), n("steamWhistle", 9, 0.28, 0.02, 0.2), n("steamWhistle", 7, 0.3, 0.22, 0.6, -3)] },
  // toot toot: faster trains call higher
  combo: { v: 0.72, rise: [5, 10], rev: 0.25, play: [...steam(0.6, 0, 0.13, 0.26), n("steamWhistle", 4, 0.36, 0, 0.09), n("steamWhistle", 7, 0.38, 0.13, 0.2)] },

  // ── the signalman ──
  // one clear note and the road is set
  lit: { rev: 0.25, duck: [0.6, 0.7], play: [m("clack", 0.5, 0, 0.8), m("clang", 0.2, 0.01, 1.3, 0.2), n("bell", 11, 0.42, 0.04, 0.2), n("bell", 14, 0.44, 0.2, 0.7), ...chord("glass", [0, 4], 0.18, 0.04, 0.7)] },
  // held at the signal: the arm drops and she is away
  skillShot: {
    v: 0.68,
    rev: 0.28, duck: [0.45, 1.1],
    play: [
      m("clack", 0.7, 0, 0.7), m("spring", 0.2, 0.01), m("clang", 0.5, 0.06, 0.9), ...run("bell", [4, 7, 9, 11, 14], 0.06, 0.38, 0.1),
      ...chord("steamWhistle", [4, 9], 0.38, 0.42, 0.14), ...chord("steamWhistle", [2, 7], 0.42, 0.58, 0.5), ...chord("brass", [0, 4, 7], 0.38, 0.42, 0.6), m("crash", 0.3, 0.42),
    ],
  },
  // call attention on the block bell, and the frame is yours
  modeStart: {
    rev: 0.25, duck: [0.3, 1.1],
    play: [m("clang", 0.8, 0, 0.65), m("thump", 0.9), n("timpani", -7, 0.7), ...run("bell", [11, 11, 11], 0.16, 0.44, 0.12), ...chord("brass", [0, 4, 7], 0.3, 0.62, 0.5), n("bell", 14, 0.4, 0.62, 0.6)],
  },
  modeEnd: { rev: 0.25, duck: [0.5, 0.9], play: [m("hiss", 0.5, 0, 0.8), m("clang", 0.35, 0.02, 0.6), n("steamWhistle", 9, 0.28, 0.06, 0.2), n("steamWhistle", 7, 0.3, 0.28, 0.6), n("timpani", -7, 0.5, 0.28)] },
  hit: { rev: 0.15, play: [m("clack", 0.7, 0, 0.8), m("clang", 0.3, 0.02, 0.9, 0.2), n("bell", 11, 0.42, 0.03, 0.14), n("bell", 14, 0.46, 0.14, 0.4)] },
  miss: { rev: 0.1, play: [m("clang", 0.5, 0, 0.5, 0.35), m("creak", 0.5, 0.02, 1.8), n("brass", 1, 0.4, 0.02, 0.14), n("brass", 0, 0.42, 0.17, 0.4, -1)] },
  tick: { play: [m("clack", 0.55, 0, 1.1), m("tink", 0.2, 0, 1.2, 0.1), n("bell", 11, 0.3, 0, 0.1)] },

  // ── the life of a ball ──
  drain: { rev: 0.18, duck: [0.45, 1.1], play: [m("whump", 0.7), m("clang", 0.3, 0.01, 0.5, 0.5), m("hiss", 0.45, 0.06, 0.7), ...run("vibes", [9, 7, 4, 2, 0], 0.11, 0.34, 0.04)] },
  saved: { rev: 0.2, duck: [0.5, 0.9], sting: "saved", play: [m("hiss", 0.7, 0, 1), m("thump", 0.8), ...steam(0.9, 0, 0.17)], tune: [...run("bell", [4, 7, 9, 11], 0.07, 0.42), ...chord("brass", [4, 7, 9], 0.3, 0.28, 0.4)] },
  jackpot: {
    rev: 0.25, duck: [0.35, 1.5], sting: "jackpot",
    play: [m("clang", 0.7, 0, 0.6), m("whump", 0.9), m("crash", 0.4), ...steam(0.8, 0, 0.1, 0.2)],
    tune: [...chord("brass", [2, 4, 7], 0.34, 0.16, 0.14), ...chord("brass", [4, 7, 9], 0.36, 0.32, 0.5), ...run("bell", [7, 9, 11, 14, 16, 18], 0.05, 0.4, 0.34)],
  },

  // ── the great occasions ──
  // right away: the whistle, two notes, the lower one held, and the wheels bite
  multiballStart: {
    v: 0.9,
    rev: 0.35, duck: [0.2, 1.8],
    play: [
      ...chord("steamWhistle", [4, 7, 9], 0.32, 0, 0.3), ...chord("steamWhistle", [2, 4, 7], 0.36, 0.34, 1),
      m("hiss", 0.6, 0, 0.8), m("clang", 0.8, 0, 0.6), n("timpani", -7, 0.9), n("timpani", -7, 0.9, 0.34), m("crash", 0.45, 0.34),
      ...steam(0.9, 0.34, 0.68, 0.96, 1.2, 1.4, 1.57), ...chord("brass", [0, 4, 7], 0.3, 0.34, 1),
    ],
  },
  // the other train answers
  wizardStart: {
    v: 0.9,
    rev: 0.4, duck: [0.15, 2.2],
    play: [
      n("orchHit", 0, 0.9), m("crash", 0.55), m("whump", 1, 0, 0.7), m("hiss", 0.6, 0, 0.7), n("timpani", -7, 1),
      ...chord("steamWhistle", [4, 9], 0.3, 0.02, 0.34), ...chord("steamWhistle", [0, 7], 0.32, 0.4, 0.5),
      ...chord("steamWhistle", [7, 11], 0.26, 0.95, 0.3), ...chord("steamWhistle", [4, 9], 0.28, 1.28, 0.7),
      n("timpani", -7, 0.7, 0.4), n("timpani", -7, 0.9, 0.95), ...chord("choir", [0, 4, 7], 0.34, 0.05, 1.9), ...chord("brass", [0, 4, 7], 0.3, 0.95, 1),
    ],
  },
  // brakes hard on, and the guard's whistle
  tilt: { v: 0.75, rev: 0.3, duck: [0.1, 1.9], play: [m("creak", 0.9, 0, 1.5), m("creak", 0.8, 0.12, 1.2), m("creak", 0.6, 0.3, 1.35), m("clang", 0.8, 0.55, 0.6), m("hiss", 0.7, 0.45, 0.7), n("flute", 18, 0.42, 0.05, 0.14), n("flute", 18, 0.5, 0.25, 0.75)] },
};

export default palette;
