import { chord, m, n, run, type Palette } from "../sfx";

/**
 * Tidebreaker: a salvage dive. Chain, hatch plate and pressure for what the
 * machine does; the sonar for what it means. A ping going up is good news,
 * one that slides down is trouble, and the bellow belongs to the Leviathan
 * alone, so that hearing it always means the same thing.
 */
const buoy = (deg: number) => ({
  dyn: 0.35, chord: true, vary: 10, gap: 0.03, rev: 0.3,
  play: [m("thump", 0.9, 0, 0.92), m("coil", 0.22, 0.002, 0.8), m("clang", 0.15, 0.002, 1.5, 0.09), n("ping", deg, 0.4, 0, 0.26)],
});
// a hatch bolt knocked home
const bolt = (deg: number) => ({
  dyn: 0.35, chord: true, vary: 25, rev: 0.22,
  play: [m("clang", 0.5, 0, 1.1, 0.28), m("knock", 0.8, 0.003, 0.8), m("thump", 0.4, 0.05, 1.2), n("bell", deg, 0.24, 0.006, 0.3)],
});
const lane = (deg: number) => ({
  chord: true, rev: 0.35,
  play: [m("plastic", 0.25, 0, 0.8), n("ping", deg, 0.36, 0, 0.4), n("glass", deg - 7, 0.16, 0, 0.45)],
});
const bubbles = (at: number, v = 0.3) => [m("drip", v, at, 0.7), m("drip", v * 0.8, at + 0.09, 0.95), m("drip", v * 0.65, at + 0.2, 1.3)];

const palette: Palette = {
  // three sonar buoys, each at its own range
  bumper: buoy(16),
  "bumper:1": buoy(14),
  "bumper:2": buoy(16),
  "bumper:3": buoy(18),
  // the hull flexing: a dull boom, rubber, a breath of pressure
  sling: { dyn: 0.35, vary: 60, gap: 0.04, play: [m("thump", 0.95, 0, 0.95), m("rubber", 0.6, 0.002, 0.8), m("clang", 0.14, 0, 0.7, 0.12), m("hiss", 0.28, 0.012, 1.7, 0.12)] },
  // the winch reel: a pawl on a heavy chain wheel
  spinnerTick: { v: 0.6, mech: true, vary: 70, gap: 0.018, play: [m("ratchet", 1, 0, 0.66), m("clack", 0.4, 0.003, 0.55), m("knock", 0.3, 0.001, 1.2)] },
  dropTarget: bolt(9),
  "dropTarget:1": bolt(7),
  "dropTarget:2": bolt(9),
  "dropTarget:3": bolt(11),
  "dropTarget:4": bolt(14),
  // the airlock cycles: the wheel spins, the door lands, the chamber floods
  bank: {
    v: 0.74,
    rev: 0.25, duck: [0.55, 0.9],
    play: [
      m("ratchet", 0.5, 0, 0.8), m("ratchet", 0.5, 0.06, 0.85), m("ratchet", 0.5, 0.12, 0.9), m("clang", 0.7, 0.2, 0.55, 0.7), m("whump", 0.7, 0.2, 0.9),
      m("hiss", 0.5, 0.26, 0.9), ...chord("brass", [0, 4, 7, 9], 0.28, 0.2, 0.55), n("ping", 18, 0.4, 0.34, 0.5),
    ],
  },
  bankReset: { mech: true, play: [m("thump", 0.7, 0.3, 0.9), m("clang", 0.25, 0.32, 1.2, 0.15), m("knock", 0.45, 0.35), m("knock", 0.35, 0.39, 1.1)] },
  rollover: { chord: true, vary: 8, rev: 0.25, play: [m("plastic", 0.3, 0, 0.8), n("ping", 11, 0.24, 0.004, 0.22)] },
  // D, I, V, E: four soundings, each a little higher
  letter: lane(18),
  "letter:1": lane(14),
  "letter:2": lane(16),
  "letter:3": lane(18),
  "letter:4": lane(21),

  // the bell's hatch: clunk, then the hiss of the lock, then bubbles
  "scoop:divebell": {
    rev: 0.28, duck: [0.65, 1],
    play: [m("clang", 0.75, 0, 0.55, 0.6), m("knock", 0.8, 0.004, 0.6), m("thump", 0.8, 0, 0.8), m("hiss", 0.6, 0.12, 0.85), ...bubbles(0.5)],
  },
  "kickout:divebell": { mech: true, vary: 20, play: [m("thump", 1.1, 0, 0.9), m("clang", 0.4, 0, 0.75, 0.3), m("hiss", 0.5, 0.01, 1.1), m("whoosh", 0.22, 0.02, 1.3)] },
  // emergency ballast: everything at once, then the rush to the surface
  kickback: {
    v: 0.63,
    rev: 0.28, duck: [0.55, 0.9],
    play: [
      m("whump", 1.2, 0, 0.85), m("thump", 1.1), m("hiss", 0.85, 0.005, 0.7), m("whoosh", 0.5, 0.05, 0.85), ...chord("brass", [-7, 0, 4], 0.3, 0.01, 0.35),
      n("ping", 14, 0.4, 0.14, 0.5, 7), ...bubbles(0.28),
    ],
  },
  // under the field: a plunge and a fading echo
  "tunnel:trench": { v: 0.7, rev: 0.4, play: [m("drip", 0.5, 0, 0.6), m("whump", 0.5, 0, 1.2), m("rumble", 0.65, 0.02, 0.8, 0.9), m("whoosh", 0.35, 0.04, 0.7), n("ping", 14, 0.35, 0.16, 0.7, -5)] },
  // the gutter that saves: the same plunge, but the ping comes back up
  "tunnel:gutter": {
    v: 0.78,
    rev: 0.4, duck: [0.65, 0.9],
    play: [m("drip", 0.5, 0, 0.6), m("whump", 0.6, 0, 1.1), m("rumble", 0.65, 0.02, 0.8, 1), m("whoosh", 0.45, 0.04, 0.8), n("ping", 11, 0.45, 0.2, 0.6, 7), n("ping", 18, 0.35, 0.62, 0.5)],
  },
  // the winch takes the strain ...
  "rampEnter:winch": {
    v: 0.78,
    gap: 0.3, rev: 0.18,
    play: [m("clang", 0.3, 0, 0.8, 0.2), m("motor", 0.4, 0.02, 0.8, 0.75), ...[0.05, 0.19, 0.31, 0.41, 0.5].map((at, k) => m("ratchet", 0.34, at, 0.66 + k * 0.05)), ...run("epiano", [0, 2, 4, 7], 0.1, 0.24, 0.05)],
  },
  // ... and the load comes over the rail: a figure that climbs, in the
  // haul's rhythm
  rampComplete: {
    v: 1.12,
    rev: 0.22, duck: [0.7, 0.7],
    play: [m("thump", 0.7), m("clang", 0.35, 0, 0.9, 0.3), n("brass", 4, 0.34, 0, 0.14), n("brass", 6, 0.36, 0.15, 0.09), n("brass", 8, 0.34, 0.25, 0.14), ...chord("brass", [4, 7, 9], 0.27, 0.4, 0.45), n("ping", 21, 0.34, 0.4, 0.5)],
  },

  award: { rev: 0.32, play: [n("ping", 14, 0.23, 0, 0.3), n("ping", 18, 0.25, 0.13, 0.5), ...chord("glass", [7, 9, 11], 0.15, 0.13, 0.6)] },
  awardBig: {
    v: 0.76,
    rev: 0.28, duck: [0.5, 1.1],
    play: [n("orchHit", 0, 0.5), m("crash", 0.3), ...run("ping", [14, 16, 18, 21], 0.08, 0.44, 0.06), ...chord("brass", [0, 4, 7, 9], 0.28, 0.38, 0.5), n("timpani", -7, 0.7, 0.38)],
  },
  // the Current: a rush of water that climbs each time round
  combo: { v: 0.74, rise: [7, 10], rev: 0.22, play: [m("whoosh", 0.42, 0, 0.9), n("brass", 0, 0.34, 0, 0.1), n("brass", 2, 0.34, 0.09, 0.28), n("ping", 11, 0.42, 0.09, 0.4)] },
  // one stage deeper: the floor drops and the gauge answers
  multiplier: {
    v: 0.54,
    rev: 0.35, duck: [0.45, 1.2],
    play: [n("sub", 0, 0.5, 0, 0.9, -12), m("whump", 0.6, 0, 0.8), ...run("ping", [14, 16, 18, 21], 0.13, 0.25), ...chord("choir", [0, 2, 4, 8], 0.24, 0.05, 0.9), ...chord("brass", [-7, 0, 4], 0.26, 0.52, 0.5)],
  },
  // SOUNDING: the lead goes down, the depth comes back
  skillShot: {
    v: 0.83,
    rev: 0.35, duck: [0.45, 1.3],
    play: [m("whoosh", 0.35, 0, 0.8), n("ping", 21, 0.5, 0, 0.45, -12), ...run("ping", [14, 16, 18, 21, 23], 0.08, 0.42, 0.46), ...chord("glass", [0, 4, 8], 0.18, 0.46, 0.9), ...chord("brass", [0, 4, 7, 9], 0.27, 0.86, 0.5), m("crash", 0.3, 0.86)],
  },
  jackpot: {
    v: 1.3,
    rev: 0.28, duck: [0.35, 1.5],
    play: [n("orchHit", 0, 0.9), m("crash", 0.5), m("whump", 1), m("clang", 0.5, 0, 0.5, 0.6), n("timpani", -7, 0.9)],
    sting: "jackpot",
    tune: [
      n("brass", 4, 0.36, 0.1, 0.16), n("brass", 6, 0.36, 0.29, 0.1), n("brass", 8, 0.34, 0.41, 0.16),
      ...chord("brass", [0, 4, 7, 9], 0.3, 0.6, 0.6), n("ping", 21, 0.45, 0.6, 0.6),
    ],
  },

  // SOMETHING STIRS: heard a long way off
  lit: { v: 0.86, rev: 0.6, duck: [0.45, 1.6], play: [n("ping", 21, 0.45, 0, 0.6), n("bellow", -7, 0.75, 0.3), n("timpani", -7, 0.5, 0.3), ...chord("choir", [0, 1, 4], 0.2, 0.3, 1.1)] },
  // SONAR SWEEP: the set warms up and sends one out
  modeStart: {
    v: 0.48,
    rev: 0.35, duck: [0.3, 1.2],
    play: [m("static", 0.4), m("knock", 0.6, 0, 0.7), n("sub", -7, 0.5, 0, 0.5), n("timpani", -7, 0.8), n("ping", 21, 0.7, 0.16, 0.9), n("ping", 21, 0.35, 0.62, 0.9), ...chord("choir", [0, 4, 8], 0.22, 0.1, 1)],
  },
  modeEnd: { v: 0.75, rev: 0.4, duck: [0.5, 1], play: [m("whump", 0.5, 0, 0.8), m("hiss", 0.35, 0.04, 0.8), ...run("ping", [18, 16, 14, 11], 0.13, 0.42), n("timpani", -7, 0.6, 0.4)] },
  hit: { rev: 0.35, play: [m("knock", 0.3), n("ping", 18, 0.25, 0, 0.12), n("ping", 21, 0.28, 0.11, 0.5), ...chord("glass", [7, 11], 0.18, 0.11, 0.5)] },
  miss: { rev: 0.25, play: [m("thump", 0.5, 0, 0.8), m("static", 0.22, 0, 1, 0.2), n("brass", 4, 0.34, 0, 0.13), n("brass", 0, 0.34, 0.13, 0.3, -2)] },
  tick: { rev: 0.15, play: [m("ratchet", 0.5, 0, 0.8), n("ping", 21, 0.24, 0, 0.09)] },
  // it was not a rock
  wizardStart: {
    rev: 0.42, duck: [0.12, 2.4],
    play: [
      n("bellow", -7, 1.15, 0.05), m("whump", 1.2, 0, 0.6), n("orchHit", 0, 0.9), n("timpani", -7, 1), n("timpani", -7, 0.6, 0.3), n("timpani", -7, 0.8, 0.6),
      m("crash", 0.55), m("creak", 0.5, 0.35, 0.5), ...chord("choir", [0, 4, 7, 9], 0.44, 0.1, 1.9), ...chord("brass", [-7, 0, 4], 0.34, 0.6, 1.2),
    ],
  },

  drain: { v: 0.8, rev: 0.3, duck: [0.45, 1.2], play: [m("whump", 0.55, 0, 0.8), n("ping", 16, 0.46, 0, 0.9, -12), m("whoosh", 0.3, 0.02, 0.6), m("drip", 0.4, 0.24, 0.55), m("drip", 0.36, 0.42, 0.5), m("drip", 0.32, 0.64, 0.44), n("sub", 0, 0.3, 0.1, 0.8, -7)] },
  saved: {
    rev: 0.22, duck: [0.5, 0.9],
    play: [m("whump", 0.7), m("hiss", 0.5, 0, 0.8), ...bubbles(0.1, 0.26)],
    sting: "saved",
    tune: [...run("ping", [11, 14, 16, 18], 0.08, 0.46), ...chord("brass", [0, 4, 9], 0.3, 0.32, 0.45)],
  },
  ballLost: {
    rev: 0.3, duck: [0.4, 1.6], play: [],
    sting: "lost",
    tune: [...run("ping", [14, 12, 10, 6], 0.18, 0.44), ...chord("choir", [-3, 0, 2], 0.26, 0.7, 1), n("timpani", -7, 0.7, 0.72)],
  },
  start: {
    rev: 0.25,
    play: [m("thump", 0.9), m("whoosh", 0.35, 0.1, 0.8), ...bubbles(0.9, 0.24)],
    sting: "start",
    tune: [n("ping", 21, 0.55, 0, 0.6), n("ping", 18, 0.45, 0.6, 0.7), ...chord("brass", [-7, 0, 4], 0.3, 0.6, 0.6)],
  },
  gameOver: { rev: 0.35, duck: [0.6, 1.6], play: [n("timpani", -7, 0.8), ...chord("choir", [0, 2, 4], 0.2, 0, 1)], sting: "bonus" },
  // down the shaft
  launch: { mech: true, dyn: 0.5, play: [m("thump", 1.05, 0, 0.95), m("spring", 0.45, 0.004, 0.85), m("clang", 0.2, 0.004, 1.1, 0.14), m("whoosh", 0.45, 0.04, 0.85), ...bubbles(0.34, 0.16)] },
  plungerPull: { mech: true, play: [m("creak", 0.16, 0, 1.3), m("ratchet", 0.45, 0, 0.75), m("ratchet", 0.34, 0.08, 0.8)] },
  warning: { v: 0.83, duck: [0.6, 0.6], rev: 0.2, play: [m("creak", 0.45, 0, 0.7), n("klaxon", 0, 0.85, 0, 0.15), n("klaxon", 0, 0.85, 0.24, 0.15)] },
  // the hull gives: three long groans and a plate letting go
  tilt: {
    v: 0.8,
    rev: 0.45, duck: [0.1, 2],
    play: [m("whump", 1.1, 0, 0.6), m("clang", 0.8, 0.02, 0.42), m("creak", 1.2, 0, 0.36), m("creak", 0.9, 0.5, 0.5), m("creak", 0.7, 0.95, 0.42), n("sub", 0, 0.8, 0, 1.2, -12), m("hiss", 0.5, 0.25, 0.6)],
  },

  // the tone climbs from the lowest ping there is, so it never has to fold back
  bonusTick: { rise: [15, 0.6], gap: 0.03, play: [m("plastic", 0.28, 0, 0.8), n("ping", 7, 0.26, 0, 0.11)] },
  initialsTick: { vary: 10, play: [m("ratchet", 0.5, 0, 0.7), n("ping", 14, 0.18, 0, 0.09)] },
  initialsConfirm: { v: 0.62, rev: 0.25, play: [m("clang", 0.3, 0, 1.1, 0.16), m("knock", 0.5), n("ping", 14, 0.42, 0, 0.1), n("ping", 18, 0.44, 0.08, 0.35)] },
  menuMove: { vary: 10, play: [m("ratchet", 0.5, 0, 0.7), n("ping", 16, 0.17, 0, 0.09)] },
  menuConfirm: { rev: 0.25, play: [m("knock", 0.6, 0, 0.8), m("hiss", 0.25, 0.02, 1.4), ...chord("glass", [7, 11], 0.2, 0, 0.45), n("ping", 21, 0.24, 0.06, 0.4)] },
};

export default palette;
