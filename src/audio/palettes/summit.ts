import { chord, m, n, run, type Palette } from "../sfx";

/**
 * Summit: a weather station at the top of a cable car. Stone, wind, canvas,
 * glass instruments and one electric motor a long way from help. The musical
 * half is built on fifths (steps 0, 4, 8 and their octaves), as the song is;
 * only what belongs to the aurora is allowed a warm third.
 */

/** A cairn: one big stone, the one under it shifting, and a dry note. */
const rock = (r: number, deg: number) => ({
  v: 1.1, dyn: 0.4, chord: true, vary: 40, gap: 0.03, rev: 0.2,
  play: [m("thump", 0.85, 0, 1.05), m("stone", 1.1, 0.001, r), m("stone", 0.35, 0.05, r * 1.7), n("vibes", deg, 0.36, 0, 0.2)],
});

/** A knuckle on the glass of one instrument. */
const dial = (r: number, deg: number, v: number) => ({
  v, rev: 0.3,
  play: [m("tink", 0.75, 0, r), m("plastic", 0.3, 0.002, 0.8), n("musicBox", deg, 0.5, 0, 0.6), n("glass", deg, 0.22, 0.02, 0.5)],
});

const palette: Palette = {
  bumper: rock(1, 7),
  "bumper:1": rock(0.8, 4),
  "bumper:2": rock(1, 7),
  "bumper:3": rock(1.22, 11),
  // a taut rope let go
  sling: {
    dyn: 0.35, vary: 60, gap: 0.04,
    play: [m("thump", 0.78, 0, 1.2), m("rubber", 0.7, 0.002, 0.9), m("clack", 0.2, 0.004, 1.3), n("harp", 0, 0.34, 0, 0.12)],
  },
  wall: { mech: true, dyn: 1, vary: 130, gap: 0.06, play: [m("knock", 0.55, 0, 0.8), m("stone", 0.45, 0, 1.1)] },
  rail: { mech: true, dyn: 1, vary: 110, gap: 0.06, play: [m("clack", 0.45, 0, 0.75), m("clang", 0.12, 0, 1.5, 0.1)] },

  // the plunger lets go of the cable: a whip of wind
  launch: {
    v: 0.66, mech: true, dyn: 0.5, rev: 0.25,
    play: [m("thump", 1), m("spring", 0.4, 0.004, 0.8), m("whoosh", 0.9, 0.01, 1.5), m("whoosh", 0.6, 0.14, 0.9), m("clack", 0.25, 0.012, 0.9)],
  },
  // the anemometer's cups: the longer they spin, the higher they whirr
  spinnerTick: {
    v: 0.72, mech: true, vary: 50, gap: 0.018, rise: [10, 0.45],
    play: [m("ratchet", 0.72, 0, 1.4), m("whoosh", 0.16, 0, 2.6), n("flute", 7, 0.14, 0, 0.06)],
  },
  // a block of the cornice comes away
  dropTarget: {
    v: 1.2, dyn: 0.35, chord: true, vary: 40, rev: 0.2,
    play: [m("stone", 0.85, 0, 1.2), m("knock", 0.5, 0.004), m("hiss", 0.22, 0.02, 1.3, 0.1), n("bell", 11, 0.24, 0.01, 0.3)],
  },
  // and then all of it: one deep crump, and the long slide after
  bank: {
    v: 0.8, rev: 0.35, duck: [0.45, 1.3],
    play: [
      m("whump", 1, 0, 0.7), m("thump", 1, 0, 0.8), m("stone", 1.3, 0.005, 0.55), m("rubber", 0.6, 0, 0.4), m("rumble", 0.6, 0.05, 1, 1),
      m("hiss", 0.7, 0.08, 0.45), m("stone", 0.9, 0.17, 0.7), m("whump", 0.5, 0.3, 0.9), m("stone", 0.7, 0.32, 0.6), m("stone", 0.5, 0.45, 0.85), m("stone", 0.3, 0.62, 1),
    ],
  },
  // the targets come back up once the snow has gone past
  bankReset: { mech: true, play: [m("knock", 0.45, 0.62), m("knock", 0.4, 0.68, 1.1), m("knock", 0.32, 0.74, 1.2), m("thump", 0.4, 0.74)] },
  rollover: { dyn: 0, chord: true, vary: 20, rev: 0.15, play: [m("stone", 0.2, 0, 1.9), n("musicBox", 11, 0.3, 0.004, 0.25)] },

  // the bothy door, unlatched against the wind, and the stove behind it
  "scoop:bothy": {
    v: 0.67, rev: 0.15, duck: [0.65, 0.9],
    play: [m("clack", 0.6, 0, 0.8), m("creak", 0.5, 0.05, 0.9), m("whoosh", 0.5, 0.05, 0.8), m("knock", 1, 0.42, 0.7), ...chord("epiano", [0, 4, 9], 0.26, 0.46, 0.6)],
  },
  "kickout:bothy": { mech: true, vary: 30, play: [m("clack", 0.4, 0, 0.8), m("thump", 1.05), m("coil", 0.4, 0.002), m("whoosh", 0.35, 0.02, 1.3), m("knock", 0.5, 0.16, 0.7)] },
  // the cable car: the motor takes the load, the cable sings up a fifth, a pylon goes by
  lift: {
    v: 0.75, rev: 0.25, duck: [0.7, 1.2],
    play: [
      m("clack", 0.7, 0, 0.7), m("clang", 0.22, 0.02, 0.8, 0.3), m("motor", 0.55, 0.06, 0.95, 1.5),
      n("glass", 7, 0.3, 0.12, 1.3, 7), n("glass", 11, 0.16, 0.5, 0.9), m("ratchet", 0.4, 0.78, 0.8), m("clack", 0.3, 0.8, 0.9),
    ],
  },
  // the windbreak: canvas filling with a snap
  kickback: {
    v: 0.9, rev: 0.2, duck: [0.65, 0.6],
    play: [m("thump", 1.1), m("clap", 0.8, 0, 0.7), m("rubber", 0.9, 0, 0.5), m("whump", 0.9, 0.002, 1.1), m("whoosh", 0.6, 0.02), ...chord("alphorn", [0, 4], 0.3, 0.04, 0.3)],
  },
  // the gallery through the rock
  tunnel: { v: 0.85, rev: 0.5, play: [m("stone", 0.7, 0, 0.8), m("whoosh", 0.5, 0.02, 0.7), m("rumble", 0.55, 0.04, 0.8, 0.9), m("drip", 0.22, 0.5, 0.7), n("vibes", 4, 0.28, 0.05, 0.4)] },

  // a knuckle on the glass of each instrument: one fifth on top of another
  special: dial(1, 11, 0.75),
  "special:baro": dial(0.82, 7, 0.7),
  "special:thermo": dial(1, 11, 0.75),
  "special:anemo": dial(1.24, 15, 0.7),
  // the forecast: all three at once, ringing
  multiplier: {
    v: 0.76, rev: 0.35, duck: [0.5, 1],
    play: [
      m("tink", 0.6, 0, 0.82), m("tink", 0.5, 0.06, 1), m("tink", 0.45, 0.12, 1.24),
      n("bell", 7, 0.42, 0, 0.9), n("bell", 11, 0.42, 0.06, 0.9), n("bell", 15, 0.42, 0.12, 1), n("bell", 18, 0.32, 0.24, 1),
      ...chord("glass", [7, 11, 15], 0.2, 0.05, 0.9), ...chord("alphorn", [0, 4, 7], 0.28, 0.24, 0.5),
    ],
  },

  // down off the platform's iron deck, or onto it
  rampEnter: { gap: 0.3, vary: 20, rev: 0.25, play: [m("clang", 0.35, 0, 1.25, 0.25), m("clack", 0.45, 0, 0.8), ...run("harp", [7, 11, 15], 0.06, 0.34, 0.02)] },
  // THE LAUNCH: a whip of wind off the edge of the terrace
  rampComplete: {
    v: 0.7, rev: 0.35, duck: [0.55, 1],
    play: [
      m("clap", 0.5, 0, 1.5), m("whoosh", 1, 0, 1.7), m("whoosh", 0.8, 0.1, 0.7), ...run("harp", [4, 7, 8, 11, 14, 15], 0.045, 0.42, 0.04),
      ...chord("alphorn", [0, 4, 8], 0.34, 0.32, 0.6), n("bell", 18, 0.34, 0.32, 0.6),
    ],
  },
  // wind tearing along the ridge, a step higher each time round
  combo: { v: 0.75, rise: [7, 10], rev: 0.25, play: [m("whoosh", 0.45, 0, 1.3), ...run("alphorn", [0, 4], 0.09, 0.42), n("bell", 11, 0.38, 0.09, 0.4)] },
  letter: { chord: true, rev: 0.3, play: [m("tink", 0.25, 0, 0.9), n("vibes", 11, 0.42, 0, 0.35), n("bell", 14, 0.3, 0.08, 0.4)] },

  award: { v: 0.8, rev: 0.25, duck: [0.7, 0.6], play: [...run("vibes", [4, 7, 11], 0.09, 0.42), ...chord("epiano", [0, 4, 9], 0.26, 0.18, 0.5)] },
  // three strides up the mountain
  awardBig: {
    v: 0.68, rev: 0.35, duck: [0.5, 1.1],
    play: [...run("alphorn", [0, 4, 7], 0.13, 0.5), ...chord("alphorn", [4, 8, 11], 0.26, 0.42, 0.6), ...run("bell", [7, 11, 15, 18], 0.07, 0.4, 0.3), n("timpani", 0, 0.6, 0.39)],
  },
  // the last car is ringing its bell and somebody just makes it
  skillShot: {
    rev: 0.35, duck: [0.45, 1.3],
    play: [
      n("bell", 14, 0.5, 0, 0.3), n("bell", 14, 0.5, 0.15, 0.3), m("clang", 0.2, 0, 1.7, 0.2), m("clang", 0.2, 0.15, 1.7, 0.2), m("whoosh", 0.5, 0.1, 1.1),
      ...run("harp", [4, 7, 8, 11, 14, 15, 18], 0.045, 0.4, 0.3), ...chord("alphorn", [0, 4, 7], 0.36, 0.6, 0.7), m("crash", 0.3, 0.6),
    ],
  },
  jackpot: {
    v: 1.35, rev: 0.3, duck: [0.35, 1.5],
    play: [n("orchHit", -2, 0.85), m("crash", 0.5), m("thump", 0.9), n("timpani", -2, 0.8)],
    sting: "jackpot",
    tune: [
      ...chord("alphorn", [-2, 0, 2], 0.4, 0, 0.22), ...chord("alphorn", [-1, 1, 3], 0.4, 0.26, 0.22), ...chord("alphorn", [2, 4, 6], 0.44, 0.52, 0.8),
      ...run("bell", [9, 11, 13, 16], 0.06, 0.42, 0.52),
    ],
  },

  // the wind closes the car, or the cabinet has been leant on
  warning: { v: 0.57, rev: 0.3, duck: [0.5, 0.9], play: [m("whoosh", 0.95, 0, 0.6), m("whoosh", 0.7, 0.3, 0.75), n("klaxon", 0, 0.3, 0.05, 0.42), n("klaxon", 4, 0.2, 0.05, 0.42)] },
  // a cable lets go of its pylon
  tilt: {
    v: 0.93, rev: 0.45, duck: [0.1, 1.9],
    play: [m("spring", 1.1, 0, 0.4), m("clang", 0.75, 0, 0.7), n("harp", -7, 0.8, 0, 0.9, -5), m("spring", 0.65, 0.18, 0.5), m("spring", 0.4, 0.42, 0.42), m("whoosh", 0.6, 0.05, 0.6), m("whump", 0.8)],
  },

  // HOLD THE CABLE: a gust takes up the slack
  modeStart: {
    v: 0.76, rev: 0.3, duck: [0.3, 1.1],
    play: [n("orchHit", 0, 0.75), m("spring", 0.55, 0, 0.45), m("creak", 0.6, 0.1, 0.6), m("whoosh", 0.8, 0.05, 0.6), n("timpani", 0, 0.8), ...run("alphorn", [4, 0], 0.22, 0.5, 0.2, 0.2), n("timpani", 0, 0.7, 0.42)],
  },
  hit: { rev: 0.2, play: [m("clack", 0.5, 0, 0.7), m("creak", 0.3, 0.02, 1.2), n("bell", 7, 0.42, 0, 0.15), n("bell", 11, 0.45, 0.08, 0.4), ...chord("alphorn", [0, 4], 0.26, 0.08, 0.25)] },
  miss: { v: 0.75, rev: 0.2, play: [m("spring", 0.6, 0, 0.7), m("whoosh", 0.5, 0, 1), n("alphorn", 1, 0.45, 0, 0.16), n("alphorn", 0, 0.45, 0.17, 0.3, -2)] },
  modeEnd: { rev: 0.3, duck: [0.5, 0.9], play: [m("fall", 0.35), ...run("vibes", [11, 8, 7, 4], 0.11, 0.4), n("timpani", 0, 0.5, 0.44)] },
  // LAST CAR UP: the handbell, the motor, and away
  multiballStart: {
    v: 0.94, rev: 0.3, duck: [0.25, 1.4],
    play: [
      n("orchHit", 0, 0.9), n("timpani", 0, 0.8), m("motor", 0.5, 0.05, 1, 1.3),
      n("bell", 14, 0.5, 0, 0.14), n("bell", 14, 0.5, 0.13, 0.14), n("bell", 14, 0.5, 0.26, 0.14), n("bell", 14, 0.5, 0.39, 0.5),
      n("orchHit", 4, 0.8, 0.39), n("orchHit", 7, 0.9, 0.59), m("crash", 0.55, 0.59), m("whoosh", 0.7, 0.45, 0.8), n("timpani", 0, 0.8, 0.59),
    ],
  },
  // the sky is moving: the first warm chord of the night
  lit: { v: 0.8, rev: 0.45, duck: [0.45, 1.5], play: [...chord("choir", [2, 4, 6, 9], 0.26, 0, 1.3), ...run("bell", [9, 11, 13, 16, 18], 0.1, 0.36, 0.1), n("glass", 11, 0.2, 0, 1.2, 3)] },
  wizardStart: {
    v: 0.93, rev: 0.45, duck: [0.15, 2.2],
    play: [
      n("orchHit", 2, 1), m("whump", 1, 0, 0.6), m("crash", 0.6), n("timpani", 2, 1), n("timpani", 2, 0.5, 0.24), n("timpani", 2, 0.8, 0.48),
      ...chord("choir", [2, 4, 6, 8, 11], 0.34, 0.05, 1.9), ...chord("alphorn", [2, 4, 6], 0.36, 0.48, 1.2), ...run("bell", [9, 11, 13, 16, 18], 0.08, 0.36, 0.5), m("whoosh", 0.6, 0, 0.5),
    ],
  },

  drain: { v: 0.87, rev: 0.25, duck: [0.45, 1.1], play: [m("whump", 0.65), m("whoosh", 0.6, 0.02, 0.6), m("fall", 0.25, 0.02, 1.1), ...run("vibes", [11, 8, 7, 4, 1, 0], 0.085, 0.38, 0.04)] },
  saved: {
    rev: 0.25, duck: [0.5, 0.9],
    play: [m("thump", 0.7), m("clap", 0.6, 0, 0.7), m("rubber", 0.6, 0, 0.5), m("whoosh", 0.5, 0, 1.2)],
    sting: "saved",
    tune: [...run("alphorn", [0, 4], 0.16, 0.5), ...run("bell", [11, 14, 15, 18], 0.07, 0.42, 0.18)],
  },
  // the motor is switched on and the station bell rung
  start: {
    rev: 0.25,
    play: [m("clack", 0.7, 0, 0.7), m("thump", 0.8), m("motor", 0.4, 0.05, 0.9, 1.1)],
    sting: "start",
    tune: [n("bell", 10, 0.42, 0, 0.2), n("bell", 10, 0.42, 0.15, 0.3), ...chord("alphorn", [0, 4, 8], 0.38, 0.6, 0.8)],
  },
  gameOver: { rev: 0.3, duck: [0.6, 1.6], play: [m("knock", 0.9, 0, 0.6), m("whoosh", 0.4, 0, 0.6), n("timpani", 0, 0.7)], sting: "bonus", tune: [...chord("alphorn", [0, 4, 8], 0.34, 0.1, 1)] },
  // entries in the station's log: a pencil, and a light to read by
  bonusTick: { rise: [15, 0.6], gap: 0.03, play: [m("ratchet", 0.28, 0, 1.5), n("musicBox", 4, 0.44, 0, 0.12)] },
  initialsTick: { vary: 20, play: [m("hiss", 0.3, 0, 1.8, 0.05), m("plastic", 0.25), n("musicBox", 7, 0.32, 0, 0.1)] },
  initialsConfirm: { rev: 0.2, play: [m("knock", 0.5), n("bell", 7, 0.42, 0, 0.12), n("bell", 11, 0.42, 0.07, 0.4)] },
};

export default palette;
