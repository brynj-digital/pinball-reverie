import { chord, m, n, run, type Layer, type Palette } from "../sfx";

/**
 * Midnight Midway: the fair after dark. Klaxons, tin, rubber stamps, slide
 * whistles and a bell you can only ring by hitting it. When something goes
 * really well, whoever is standing nearby applauds.
 */

/** A handful of people clapping, none of them together, dying away. */
const applause = (at: number, v = 0.5): Layer[] =>
  [0, 0.06, 0.1, 0.17, 0.21, 0.28, 0.36, 0.41, 0.5, 0.61, 0.69, 0.82].map((t, k) => m("clap", v * (1 - k * 0.068), at + t, 0.84 + ((k * 5) % 7) * 0.06));

/** A dodgem: rubber skirt, a spark off the pole, and its own horn. */
const dodgem = (horn: Layer[], body = 1) => ({
  dyn: 0.35, vary: 25, gap: 0.04, chord: true,
  play: [m("thump", 0.8, 0, 1.05 * body), m("rubber", 0.5, 0.002, 0.8 * body), m("zap", 0.08, 0.01, 1.6), ...horn],
});

/** A shell bursting: the bang, then the crackle coming down. */
const burst = (at: number, v = 1): Layer[] => [
  m("whump", v, at, 0.9), m("crash", 0.5 * v, at), m("zap", 0.22 * v, at + 0.02, 0.7),
  ...[0.12, 0.17, 0.21, 0.28, 0.33, 0.41, 0.5, 0.62].map((t, k) => m("ratchet", (0.5 - k * 0.045) * v, at + t, 1.3 + (k % 3) * 0.25)),
];

const palette: Palette = {
  // five cars, five horns; the smallest is impatient and hoots twice
  bumper: dodgem([n("klaxon", 0, 0.38, 0.004, 0.11)]),
  "bumper:1": dodgem([n("klaxon", 0, 0.38, 0.004, 0.11)]),
  "bumper:2": dodgem([n("klaxon", 2, 0.36, 0.004, 0.1)], 1.06),
  "bumper:3": dodgem([n("klaxon", 4, 0.34, 0.004, 0.09)], 1.12),
  "bumper:4": dodgem([n("klaxon", 5, 0.3, 0.004, 0.05), n("klaxon", 5, 0.3, 0.085, 0.07)], 1.2),
  "bumper:5": dodgem([n("klaxon", -3, 0.34, 0.004, 0.14)], 0.88),
  sling: {
    dyn: 0.35, vary: 70, gap: 0.04, chord: true,
    play: [m("thump", 0.75, 0, 1.2), m("rubber", 0.85, 0.002, 0.9), m("plastic", 0.3, 0.008), n("pianola", -3, 0.2, 0, 0.07)],
  },
  // the ghost train's turnstile
  spinnerTick: { mech: true, vary: 60, gap: 0.018, play: [m("ratchet", 0.62, 0, 1.15), m("clack", 0.36, 0.003, 1.7)] },
  // the drop tower: a car lets go
  dropTarget: {
    dyn: 0.35, vary: 25, gap: 0.03,
    play: [m("knock", 0.8), m("clack", 0.3, 0.006), n("flute", 11, 0.24, 0.01, 0.17, -12), m("thump", 0.5, 0.17, 0.9)],
  },
  // and all three at once, to applause
  bank: {
    v: 0.74, rev: 0.15, duck: [0.55, 1],
    play: [m("clack", 0.5), n("flute", 16, 0.42, 0.02, 0.36, -19), m("whump", 0.7, 0.38), m("thump", 0.9, 0.38), ...chord("brass", [2, 4, 7], 0.34, 0.42, 0.34), ...applause(0.58)],
  },
  // hoisted back up
  bankReset: { mech: true, play: [0, 0.06, 0.115, 0.165, 0.21].map((t, k) => m("ratchet", 0.5, t, 0.75 + k * 0.1)).concat(m("knock", 0.55, 0.25, 0.9)) },
  // tickets: chunk, chunk, prize
  "scoop:booth": {
    rev: 0.1,
    play: [m("knock", 0.6), m("ratchet", 0.5, 0.1, 0.7), m("knock", 0.5, 0.13, 0.8), m("ratchet", 0.5, 0.28, 0.7), m("knock", 0.5, 0.31, 0.8), ...run("calliope", [7, 9, 11], 0.08, 0.3, 0.42)],
  },
  "kickout:booth": { mech: true, vary: 30, play: [m("thump", 1.05), m("coil", 0.5, 0.002), m("spring", 0.5, 0.01, 1.15)] },
  // a rubber stamp on the back of the hand
  kickback: { play: [m("rubber", 1, 0, 0.6), m("whump", 0.7, 0.002, 1.2), m("thump", 1.1), ...run("calliope", [4, 11], 0.07, 0.3, 0.02)] },
  tunnel: { rev: 0.4, play: [m("creak", 0.5, 0, 0.8), m("rumble", 0.5, 0.05, 0.9, 1)] },
  // somebody in there is going woo
  "tunnel:ghost": {
    v: 0.8, rev: 0.45,
    play: [m("creak", 0.5, 0, 0.8), m("rumble", 0.5, 0.05, 0.9, 1), n("organ", 1, 0.2, 0.1, 0.7, -2), n("organ", 4, 0.2, 0.1, 0.7, -2), n("flute", 7, 0.3, 0.15, 0.32, 5), n("flute", 10, 0.3, 0.46, 0.5, -7)],
  },
  // and somebody here has lost their nerve
  "tunnel:chicken": {
    rev: 0.12,
    play: [m("knock", 0.5), m("rumble", 0.3, 0.05, 1.1, 0.6), n("square", 4, 0.42, 0.02, 0.05, 3), n("square", 4, 0.42, 0.13, 0.05, 3), n("square", 5, 0.5, 0.24, 0.07, 5), n("square", 8, 0.5, 0.31, 0.17, -7)],
  },
  // clatter up the lift hill, then over the top
  "rampEnter:coaster": { gap: 0.3, play: [0, 0.07, 0.14, 0.21, 0.28].flatMap((t, k) => [m("ratchet", 0.85, t, 0.8 + k * 0.06), m("clack", 0.55, t, 0.8 + k * 0.05)]) },
  rampComplete: {
    rev: 0.15, duck: [0.7, 0.7],
    play: [n("flute", 16, 0.38, 0, 0.42, -16), m("whoosh", 0.3, 0.2, 1.1), m("clack", 0.3, 0.42, 0.8), ...run("calliope", [7, 9, 11, 14], 0.07, 0.32, 0.45)],
  },
  // the mallet lands and the weight goes up its wire
  "rampEnter:striker": { v: 0.78, gap: 0.3, play: [m("whump", 0.65, 0, 1.3), m("knock", 0.5, 0, 0.7), n("flute", 7, 0.3, 0.02, 0.5, 14)] },
  // every full plunge rides the chairlift, so it only squeaks
  "rampEnter:skyjump": { gap: 0.3, vary: 15, play: [m("clack", 0.3, 0, 0.8), m("motor", 0.12, 0.01, 1.5, 0.3), m("creak", 0.14, 0.05, 1.8), ...run("musicBox", [7, 11], 0.09, 0.22, 0.03)] },
  // the bell at the top of the High Striker
  special: {
    rev: 0.35, duck: [0.4, 1.4],
    play: [m("clang", 1, 0, 1.3), n("bell", 14, 0.7, 0, 1), n("bell", 18, 0.4, 0, 1), m("crash", 0.3), ...run("calliope", [7, 9, 11, 14, 16], 0.055, 0.3, 0.1), ...applause(0.46)],
  },
  // a fair swing gets a polite tinkle, a weak one gets the trombone
  hit: { rev: 0.15, play: [m("tink", 0.5, 0, 0.9), n("bell", 9, 0.36, 0, 0.3), ...chord("pianola", [4, 7], 0.3, 0.1, 0.25)] },
  miss: { rev: 0.1, play: [n("brass", 2, 0.5, 0, 0.17, -1), n("brass", 1, 0.5, 0.2, 0.42, -4), m("rubber", 0.5, 0.58, 0.6)] },

  award: { v: 1.1, rev: 0.12, play: [m("clack", 0.45, 0, 0.75), m("knock", 0.35, 0.02, 1.2), ...run("calliope", [4, 7, 11], 0.07, 0.36), ...chord("brass", [2, 4], 0.2, 0.14, 0.2)] },
  awardBig: {
    v: 0.86, rev: 0.18, duck: [0.55, 1],
    play: [n("timpani", 0, 0.6), ...run("calliope", [4, 7, 9, 11], 0.06, 0.36), ...chord("brass", [2, 4, 7], 0.34, 0.25, 0.34), n("bell", 14, 0.4, 0.25, 0.5), ...applause(0.42, 0.42)],
  },
  // the sky ride climbs the scale every time round
  combo: { rise: [7, 10], rev: 0.18, play: [...run("harp", [0, 2, 4], 0.045, 0.36), n("calliope", 7, 0.36, 0.13, 0.22), n("bell", 9, 0.3, 0.13, 0.3)] },
  letter: { chord: true, rev: 0.12, play: [m("plastic", 0.25), m("zap", 0.08, 0, 1.9), n("calliope", 9, 0.36, 0, 0.1), n("calliope", 11, 0.4, 0.07, 0.18)] },
  // the wheel goes round and clicks to a stop
  multiplier: {
    rev: 0.2, duck: [0.5, 1.1],
    play: [...run("calliope", [0, 2, 4, 7, 9, 11, 14], 0.055, 0.34), ...[0, 0.05, 0.11, 0.18, 0.26, 0.36].map((t) => m("ratchet", 0.4, t, 0.8)), ...chord("brass", [2, 4, 7], 0.3, 0.38, 0.4), m("crash", 0.3, 0.38)],
  },
  // all the bulbs come on
  lit: { rev: 0.25, duck: [0.5, 1], play: [m("zap", 0.25, 0, 1.4), m("clack", 0.4, 0, 0.7), ...run("musicBox", [7, 9, 11, 12, 14, 16, 18], 0.05, 0.42), ...chord("calliope", [4, 7, 9], 0.24, 0.34, 0.5), ...chord("brass", [0, 2], 0.26, 0.34, 0.5)] },
  skillShot: {
    v: 0.85, rev: 0.2, duck: [0.45, 1.2],
    play: [m("whump", 0.7, 0, 1.2), n("flute", 7, 0.42, 0.01, 0.28, 12), m("clang", 0.7, 0.3, 1.5), n("bell", 14, 0.6, 0.3, 0.8), ...chord("brass", [2, 4, 7], 0.32, 0.32, 0.4), ...applause(0.52)],
  },
  jackpot: {
    rev: 0.25, duck: [0.35, 1.5], sting: "jackpot",
    play: [n("orchHit", 0, 0.8), n("timpani", 0, 0.8), ...burst(0, 0.9)],
  },

  // step up, step up: a roll, and the mallet is in your hands
  modeStart: { v: 0.9, rev: 0.2, duck: [0.3, 1.1], play: [n("snareRoll", 1, 0.8, 0, 0.42), n("flute", 7, 0.3, 0.02, 0.4, 12), m("clang", 0.5, 0.44, 1.4), n("timpani", 0, 0.8, 0.44), ...chord("brass", [0, 4, 7], 0.34, 0.44, 0.4)] },
  // the steam runs out; the band brings its own drums
  modeEnd: { rev: 0.2, duck: [0.5, 1], play: [...run("calliope", [11, 9, 7], 0.1, 0.34), n("calliope", 4, 0.34, 0.3, 0.4, -5)] },
  // up goes the first rocket, and the whole sky answers
  wizardStart: {
    rev: 0.35, duck: [0.15, 2.2],
    play: [
      n("flute", 7, 0.5, 0, 0.5, 19), m("whoosh", 0.4, 0, 0.9), ...burst(0.52, 1), n("orchHit", 0, 0.9, 0.52), n("timpani", 0, 0.9, 0.52),
      ...chord("brass", [2, 4, 7], 0.34, 0.54, 0.9), ...chord("choir", [0, 2, 4, 7], 0.3, 0.54, 1.3), n("flute", 9, 0.28, 0.7, 0.3, 17), ...burst(1.02, 0.6), ...run("bell", [7, 9, 11, 14, 16, 18], 0.06, 0.4, 1.05),
    ],
  },
  // tickets counted out on the piano
  bonusTick: { rise: [15, 0.6], gap: 0.03, play: [m("ratchet", 0.35, 0, 1.2), n("pianola", 4, 0.42, 0, 0.1)] },

  // through the turnstile and in
  start: { rev: 0.1, sting: "start", play: [m("ratchet", 0.7, 0, 0.8), m("ratchet", 0.7, 0.07, 0.8), m("ratchet", 0.7, 0.14, 0.8), m("clack", 0.6, 0.2, 0.7), m("thump", 0.8, 0.2)] },
  // down the slide and out at the bottom
  drain: { rev: 0.15, duck: [0.45, 1.1], play: [m("whump", 0.5), n("flute", 14, 0.35, 0.02, 0.56, -22), m("rubber", 0.9, 0.58, 0.55), m("thump", 0.8, 0.58, 0.8)] },
  // the tannoy's closing chime, going flat
  tilt: { rev: 0.35, duck: [0.1, 1.9], play: [m("static", 0.35), n("bell", 9, 0.6, 0.02, 0.5, -1), n("bell", 7, 0.6, 0.3, 0.5, -2), n("bell", 4, 0.6, 0.6, 0.9, -5), m("whump", 0.8)] },
};

export default palette;
