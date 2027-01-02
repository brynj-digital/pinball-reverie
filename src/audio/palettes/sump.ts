import { chord, m, n, run, type Layer, type Palette } from "../sfx";

/**
 * The Sump: under the road after a storm. Cast iron, wet brick, steam and a
 * long way for the echo to go. What the ball hits is iron, what it earns rings
 * on a pipe, and anything small and high is a drip. The tonic is C below
 * middle C, so step 7 is middle C and step 14 the C of the tune.
 */

/** A street grating: cabinet thud, cast iron, one clear note off the bars. */
const grate = (r: number, deg: number) => ({
  v: 0.88, dyn: 0.4, chord: true, vary: 30, gap: 0.03, rev: 0.2,
  play: [m("thump", 0.85, 0, 0.9), m("clang", 0.46, 0.001, r, 0.16), n("pipe", deg, 0.5, 0, 0.28), m("drip", 0.12, 0.05, 1.2)],
});
/** One plate of the sluice dropping into its slot. */
const plate = (deg: number) => ({
  dyn: 0.35, chord: true, vary: 30, rev: 0.22,
  play: [m("knock", 0.75, 0, 0.8), m("clang", 0.34, 0.002, 1.35, 0.1), m("stone", 0.4, 0.07, 0.8), n("pipe", deg, 0.42, 0.006, 0.3), m("hiss", 0.16, 0.05, 1.3, 0.12)],
});
/** S, U, M, P: four drips into four depths of water. */
const drop = (deg: number, r: number) => ({
  v: 0.78, chord: true, vary: 8, rev: 0.35,
  play: [m("drip", 0.5, 0, r), m("drip", 0.24, 0.13, r * 1.25), n("ping", deg, 0.34, 0.015, 0.5), n("pipe", deg, 0.3, 0.015, 0.4)],
});
/** One stroke of the pumps. */
const stroke = (at: number, v = 1): Layer[] => [m("whump", 0.9 * v, at, 0.9), m("clang", 0.36 * v, at + 0.01, 0.62, 0.18), m("hiss", 0.2 * v, at + 0.1, 0.9, 0.12)];

/** A bat with a wet iron linkage: a shade more knock and coil than the stock one. */
const bat = [m("thump", 1), m("coil", 0.68, 0.002), m("knock", 0.42, 0.003, 0.9), m("plastic", 0.34, 0.006)];

const palette: Palette = {
  flipperUp: { mech: true, vary: 40, gap: 0.02, play: bat },
  flipperHit: { mech: true, vary: 40, gap: 0.02, play: [...bat, m("rubber", 0.5, 0.004), m("stone", 0.24, 0.006, 1.1)] },
  // up the shaft on a shove of air
  launch: { mech: true, dyn: 0.5, rev: 0.15, play: [m("thump", 1), m("spring", 0.5, 0.004), m("clang", 0.2, 0.012, 0.9, 0.12), m("whoosh", 0.46, 0.03, 0.9), m("hiss", 0.2, 0.04, 1.1, 0.2)] },
  serve: { mech: true, play: [m("knock", 0.5, 0.05, 0.85), m("stone", 0.3, 0.13), m("drip", 0.24, 0.2, 1.1)] },
  bumper: grate(0.8, 11),
  "bumper:1": grate(0.72, 11),
  "bumper:2": grate(0.86, 14),
  "bumper:3": grate(0.64, 9),
  // wet rubber against brick
  sling: {
    dyn: 0.35, vary: 60, gap: 0.04, rev: 0.1,
    play: [m("thump", 0.8, 0, 1.15), m("rubber", 0.75, 0.002, 0.9), m("stone", 0.35, 0.004, 0.9), n("stab", 0, 0.16, 0, 0.09)],
  },
  // the flow meter: a vane, and a whirr that joins up when it spins fast. It
  // comes thirty at a time, so one on its own is next to nothing
  spinnerTick: { mech: true, vary: 70, gap: 0.018, play: [m("ratchet", 0.34, 0, 0.9), m("motor", 0.17, 0, 2.4, 0.05), m("drip", 0.08, 0.002, 1.7)] },
  dropTarget: plate(14),
  "dropTarget:1": plate(16),
  "dropTarget:2": plate(14),
  "dropTarget:3": plate(11),
  // the plates wound back up on their chain
  bankReset: { mech: true, play: [m("thump", 0.7, 0, 0.85), m("ratchet", 0.4, 0.03, 0.8), m("ratchet", 0.4, 0.075, 0.85), m("ratchet", 0.4, 0.12, 0.9), m("knock", 0.6, 0.17, 0.75), m("clang", 0.16, 0.172, 1.2, 0.1)] },
  wall: { mech: true, dyn: 1, vary: 130, gap: 0.06, play: [m("stone", 0.6, 0, 0.8), m("knock", 0.5, 0, 0.75)] },
  rollover: { chord: true, vary: 20, rev: 0.25, play: [m("plastic", 0.2), m("drip", 0.34, 0, 0.9), n("ping", 11, 0.18, 0.01, 0.25)] },
  letter: drop(14, 1),
  "letter:1": drop(14, 0.85),
  "letter:2": drop(16, 0.95),
  "letter:3": drop(17, 1.05),
  "letter:4": drop(18, 1.15),

  // a wrench on a pipe, twice, and the pump takes the strain
  scoop: {
    v: 0.84, rev: 0.3, duck: [0.65, 0.9],
    play: [
      m("knock", 0.6), m("clang", 0.5, 0.02, 0.8, 0.25), n("pipe", 7, 0.6, 0.02, 0.5), m("clang", 0.4, 0.2, 0.9, 0.25), n("pipe", 11, 0.6, 0.2, 0.7),
      m("motor", 0.34, 0.3, 0.7, 0.7), m("whump", 0.45, 0.36, 1.3), m("whump", 0.4, 0.66, 1.3),
    ],
  },
  // the pump spits it back
  "kickout:pump": { mech: true, vary: 30, rev: 0.15, play: [m("thump", 1.05, 0, 0.9), m("whump", 0.5), m("hiss", 0.4, 0.01, 1, 0.16), m("clang", 0.24, 0.004, 0.7, 0.12)] },
  // out of the pipe with the last of the water
  "kickout:return": { mech: true, vary: 30, rev: 0.25, play: [m("whump", 0.7, 0, 1.2), m("whoosh", 0.5, 0, 1.4), m("drip", 0.3, 0.1, 0.9), m("drip", 0.2, 0.19, 1.2)] },
  // the grate slams back under the ball
  kickback: {
    rev: 0.25,
    play: [m("clang", 0.95, 0, 0.55, 0.45), m("thump", 1.1), m("knock", 0.8, 0.002, 0.6), m("whoosh", 0.3, 0.02, 1.3), n("pipe", 0, 0.5, 0, 0.5), n("pipe", 4, 0.4, 0, 0.5)],
  },
  // the return pipe: pressure builds, then the whole column goes up at once
  tunnel: {
    v: 0.7, rev: 0.4, duck: [0.7, 0.9],
    play: [
      m("clang", 0.4, 0, 0.7, 0.2), m("hiss", 0.5, 0, 0.7), { ...m("rumble", 0.8, 0.02, 0.9, 1), to: 9 }, m("whoosh", 0.8, 0.12, 0.6), m("whoosh", 0.45, 0.5, 0.9),
      n("flute", 7, 0.24, 0.1, 0.9, 12), m("drip", 0.2, 0.9, 1.1),
    ],
  },
  // the floodgate grinds along its track, and then the water finds it
  diverter: {
    gap: 0.1, rev: 0.28,
    play: [m("creak", 0.45, 0, 0.6), { ...m("rumble", 1, 0, 0.8, 0.6), to: -5 }, m("ratchet", 0.3, 0.12, 0.6), m("ratchet", 0.3, 0.24, 0.55), m("clang", 0.6, 0.36, 0.5, 0.35), m("whoosh", 0.5, 0.38, 0.6)],
  },

  // a valve wheel nobody has turned in years, and the steam behind it
  special: {
    v: 0.8, rev: 0.22, vary: 60,
    play: [m("knock", 0.6, 0, 1.2), m("creak", 0.8, 0, 1.35), m("creak", 0.5, 0.2, 1.7), m("hiss", 0.3, 0.28, 0.9, 0.26), n("pipe", 14, 0.5, 0.28, 0.4), n("pipe", 18, 0.35, 0.34, 0.4)],
  },
  bank: {
    v: 0.86, rev: 0.25, duck: [0.6, 0.6],
    play: [m("thump", 0.9), m("clang", 0.5, 0, 0.6, 0.3), ...run("pipe", [14, 11, 7], 0.08, 0.5), ...chord("brass", [0, 4, 9], 0.3, 0.24, 0.4), n("timpani", 0, 0.6, 0.24)],
  },
  // a red lamp comes on over the gate: two notes, and water waiting
  lit: {
    rev: 0.35, duck: [0.55, 0.9],
    play: [n("klaxon", 7, 0.22, 0.3, 0.16), n("klaxon", 9, 0.24, 0.5, 0.3), n("pipe", 14, 0.5, 0.3, 0.4), n("pipe", 16, 0.5, 0.5, 0.6), m("whoosh", 0.3, 0.3, 0.6), n("ping", 21, 0.3, 0.5, 0.6)],
  },
  // another rung of the pump house: it is running better already
  award: { v: 0.8, rev: 0.3, play: [n("pipe", 11, 0.5, 0.05, 0.2), n("pipe", 14, 0.5, 0.16, 0.5), ...chord("vibes", [9, 11], 0.24, 0.16, 0.4), m("drip", 0.26, 0.3, 1.2), m("motor", 0.2, 0, 1.3, 0.3)] },
  // the outflow pays: up the pipe and out into the air
  awardBig: {
    v: 0.8, rev: 0.35, duck: [0.35, 1.6],
    play: [
      n("orchHit", 0, 0.7), m("whoosh", 0.7, 0, 0.7), m("crash", 0.4, 0.5), n("timpani", 0, 0.8), ...run("pipe", [7, 9, 11, 14, 16, 18, 21], 0.07, 0.46, 0.04),
      ...chord("brass", [7, 9], 0.34, 0.1, 0.12), ...chord("brass", [7, 9, 11], 0.34, 0.3, 0.12), ...chord("brass", [7, 9, 11, 14], 0.36, 0.5, 0.8),
      n("timpani", 0, 0.8, 0.5), m("drip", 0.3, 1.1, 1), m("drip", 0.22, 1.28, 1.3),
    ],
  },
  // water level: the needle swings up and settles with a quiver
  multiplier: {
    v: 0.72, rev: 0.3, duck: [0.5, 1],
    play: [
      n("flute", 7, 0.34, 0, 0.42, 12), { ...m("rumble", 0.6, 0, 0.9, 0.45), to: 10 }, ...run("ping", [11, 14, 16, 18], 0.09, 0.4, 0.04), n("pipe", 21, 0.5, 0.42, 0.6),
      ...chord("brass", [4, 7, 9], 0.3, 0.42, 0.4), m("ratchet", 0.3, 0.44, 1.1), m("ratchet", 0.2, 0.52, 1.2), m("ratchet", 0.14, 0.6, 1.25),
    ],
  },
  // round the interceptor: each lap louder in the pipes
  combo: { v: 0.84, rise: [7, 10], rev: 0.28, play: [m("whoosh", 0.4, 0, 1.1), n("pipe", 11, 0.45, 0, 0.2), n("pipe", 14, 0.5, 0.1, 0.4), n("brass", 7, 0.3, 0.1, 0.25)] },
  // the reading: the needle ticks round and stops dead on the line
  skillShot: {
    rev: 0.35, duck: [0.45, 1.2],
    play: [
      m("ratchet", 0.5), m("ratchet", 0.45, 0.06, 1.05), m("ratchet", 0.45, 0.11, 1.1), m("ratchet", 0.45, 0.155, 1.15), m("ratchet", 0.45, 0.195, 1.2),
      ...run("pipe", [11, 14, 16, 18, 21], 0.05, 0.45, 0.05), ...chord("brass", [7, 9, 11, 14], 0.3, 0.32, 0.6), n("ping", 21, 0.4, 0.32, 0.8), m("crash", 0.28, 0.32),
    ],
  },

  // the trap door goes, and in you drop
  modeStart: {
    v: 0.78, rev: 0.35, duck: [0.25, 1.2],
    play: [m("clang", 0.8, 0, 0.5, 0.5), m("whump", 1, 0.02, 0.7), m("whoosh", 0.7, 0.02, 0.6), n("sub", -7, 0.9, 0, 0.8, -7), n("orchHit", 0, 0.6, 0.02), n("pipe", 7, 0.4, 0.3, 0.3), n("pipe", 9, 0.4, 0.4, 0.5)],
  },
  // the pumps run down
  modeEnd: {
    v: 0.8, rev: 0.35, duck: [0.6, 0.8],
    play: [{ ...m("motor", 0.3, 0, 1.2, 0.8), to: -14 }, m("hiss", 0.24, 0.05, 0.8), ...run("pipe", [18, 16, 14, 11], 0.12, 0.42), ...stroke(0.2, 0.6), ...stroke(0.56, 0.4)],
  },
  // high water: the siren, the pistons, and everything the city ever poured away
  wizardStart: {
    rev: 0.4, duck: [0.15, 2.2],
    play: [
      n("orchHit", 0, 1), m("crash", 0.55), { ...m("rumble", 1.2, 0, 0.7, 1.9), to: 8 }, n("klaxon", 4, 0.5, 0.1, 0.5, 3), n("klaxon", 4, 0.5, 0.75, 0.5, 3),
      ...stroke(0), ...stroke(0.36), ...stroke(0.72), ...stroke(1.08), ...chord("choir", [0, 4, 7, 9], 0.34, 0.05, 1.7), ...chord("brass", [0, 4, 7, 9], 0.3, 0.72, 1),
      n("timpani", 0, 0.9), m("riser", 0.3, 0.2, 1.2),
    ],
  },

  // everything down the plughole
  drain: {
    rev: 0.35, duck: [0.45, 1.1],
    play: [
      m("whump", 0.6, 0, 0.8), m("fall", 0.3, 0.02, 1.4), ...run("pipe", [14, 11, 9, 7, 4], 0.1, 0.42, 0.04), n("flute", 9, 0.22, 0.05, 0.6, -12),
      { ...m("drip", 0.4, 0.5, 0.8), d: 0.12, to: -9 }, { ...m("drip", 0.34, 0.62, 0.7), d: 0.12, to: -9 }, { ...m("drip", 0.3, 0.72, 0.6), d: 0.14, to: -9 },
    ],
  },
  // the pumps are on: the motor takes up the load and three strokes land, each
  // sooner than the last. Also the last word before a tilt. No siren: that
  // belongs to high water
  warning: {
    v: 0.46, rev: 0.2, duck: [0.55, 0.7],
    play: [{ ...m("motor", 0.4, 0, 0.8, 0.62), to: 12 }, ...stroke(0, 0.8), ...stroke(0.27, 0.9), ...stroke(0.46, 1)],
  },
  // a spanner dropped on stone in a very large room
  tilt: {
    rev: 0.6, duck: [0.1, 1.9],
    play: [
      m("clang", 1, 0, 1.1), m("stone", 0.8, 0.002), m("whump", 0.9, 0, 0.7), m("clang", 0.55, 0.24, 1.2), m("stone", 0.4, 0.24, 1.2), m("clang", 0.35, 0.41, 1.28), m("clang", 0.22, 0.52, 1.33),
      m("clang", 0.14, 0.59, 1.36), { ...m("motor", 0.5, 0, 1, 0.9), to: -18 },
    ],
  },

  // pressure test: in the green, and not
  hit: { v: 0.84, rev: 0.25, play: [m("ratchet", 0.4), n("pipe", 14, 0.5, 0, 0.14), n("pipe", 18, 0.55, 0.09, 0.5), n("ping", 21, 0.34, 0.09, 0.5), m("hiss", 0.2, 0.09, 1.3, 0.14)] },
  miss: { rev: 0.2, play: [m("knock", 0.5, 0, 0.8), m("hiss", 0.38, 0.01, 0.8, 0.3), n("klaxon", 1, 0.3, 0, 0.14), n("klaxon", 0, 0.3, 0.15, 0.24, -2)] },
  tick: { rev: 0.1, play: [m("ratchet", 0.5, 0, 0.8), m("whump", 0.4, 0, 1.4), n("pipe", 14, 0.4, 0, 0.12)] },
  bonusTick: { rise: [14, 0.6], gap: 0.03, play: [m("drip", 0.26, 0, 1.1), n("pipe", 7, 0.44, 0, 0.1)] },

  initialsTick: { vary: 10, play: [m("ratchet", 0.35, 0, 0.9), n("pipe", 11, 0.3, 0, 0.1)] },
  initialsConfirm: { rev: 0.25, play: [m("knock", 0.5, 0, 0.8), m("clang", 0.2, 0, 1, 0.1), n("pipe", 11, 0.45, 0, 0.14), n("pipe", 14, 0.45, 0.09, 0.4)] },
  menuMove: { vary: 20, play: [m("plastic", 0.35, 0, 0.8), m("drip", 0.34)] },
  menuConfirm: { rev: 0.25, play: [m("knock", 0.6, 0, 0.7), m("clang", 0.3, 0.005, 0.8, 0.2), ...chord("pipe", [7, 11, 14], 0.34, 0, 0.5)] },
  saved: {
    rev: 0.25, duck: [0.5, 0.9],
    play: [m("clang", 0.5, 0, 0.7, 0.3), m("thump", 0.8), m("whoosh", 0.3, 0, 0.9)],
    sting: "saved",
    tune: [...run("pipe", [7, 9, 11, 14], 0.08, 0.5), ...chord("brass", [7, 9, 11], 0.3, 0.34, 0.5)],
  },
};

export default palette;
