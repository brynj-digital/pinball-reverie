import { chord, m, n, run, type Palette } from "../sfx";

/**
 * Moondial: a night observatory. Brass and glass: clockwork, lenses, bells
 * with a lot of room round them. Nothing here is louder than it needs to be.
 */
const comet = (deg: number) => ({
  dyn: 0.4, chord: true, vary: 12, gap: 0.03, rev: 0.22,
  play: [m("thump", 0.75, 0, 1.1), m("coil", 0.25, 0.002), m("tink", 0.3, 0.003), n("bell", deg, 0.34, 0, 0.5), n("glass", deg + 7, 0.14, 0.01, 0.25)],
});

const palette: Palette = {
  // three domes, three notes of whatever chord the tune is on
  bumper: comet(7),
  "bumper:1": comet(7),
  "bumper:2": comet(9),
  "bumper:3": comet(11),
  // the lens wheel
  spinnerTick: { v: 0.76, mech: true, vary: 60, gap: 0.018, play: [m("ratchet", 0.64, 0, 1.2), m("tink", 0.22, 0.002, 1.5)] },
  // the comet bank: a tile falls, a spark goes up
  dropTarget: {
    dyn: 0.35, chord: true, vary: 20, rev: 0.2,
    play: [m("knock", 0.75), m("plastic", 0.35, 0.06, 0.8), n("musicBox", 14, 0.36, 0.008, 0.4), n("musicBox", 16, 0.26, 0.06, 0.4)],
  },
  // the telescope swings onto something, then hands the ball back
  "scoop:telescope": {
    rev: 0.3, duck: [0.65, 1],
    play: [m("knock", 0.6), m("motor", 0.22, 0.05, 1.3, 0.45), m("ratchet", 0.25, 0.1, 0.8), m("clack", 0.35, 0.5, 0.9), ...chord("glass", [0, 4, 8], 0.16, 0.5, 0.8)],
  },
  // a new light in the log: higher and wider than an ordinary award
  award: { rev: 0.3, play: [...run("musicBox", [7, 11, 14], 0.08, 0.4), ...chord("vibes", [2, 4], 0.22, 0.16, 0.4)] },
  // moon lanes
  letter: { chord: true, rev: 0.25, play: [m("plastic", 0.2), n("glass", 7, 0.2, 0, 0.5), n("bell", 11, 0.4, 0.02, 0.5), n("bell", 14, 0.34, 0.09, 0.5)] },
  // the gnomon: a stone finger rising between the flippers
  "diverter:gnomon": { play: [m("stone", 0.7, 0, 0.7), m("motor", 0.2, 0, 0.9, 0.3), m("knock", 0.5, 0.26, 0.7)], rev: 0.15 },
  // first light through the slit
  skillShot: {
    rev: 0.35, duck: [0.45, 1.2],
    play: [...chord("glass", [0, 4, 7, 9], 0.16, 0, 1.1), ...run("bell", [4, 7, 9, 11, 14, 16, 18], 0.06, 0.4, 0.05), ...chord("brass", [0, 2, 4, 7], 0.26, 0.42, 0.6), m("crash", 0.3, 0.42)],
  },
  // the sky goes dark
  wizardStart: {
    rev: 0.4, duck: [0.15, 2.2],
    play: [
      n("orchHit", 0, 1), m("whump", 1, 0, 0.7), m("crash", 0.55), n("timpani", 0, 1), n("timpani", 0, 0.5, 0.24), n("timpani", 0, 0.7, 0.48),
      ...chord("choir", [0, 2, 4, 7], 0.36, 0.05, 1.8), m("fall", 0.4, 0, 0.7), ...chord("brass", [0, 4, 7], 0.3, 0.48, 1),
    ],
  },
  tilt: {
    rev: 0.35, duck: [0.1, 1.5],
    play: [m("clang", 0.8, 0, 0.6), m("whump", 0.9, 0.01, 0.8), m("spring", 0.5, 0.02, 0.5), m("fall", 0.5, 0.05), m("ratchet", 0.4, 0.2, 0.7), m("ratchet", 0.35, 0.36, 0.6), m("ratchet", 0.3, 0.58, 0.5)],
  },
};

export default palette;
