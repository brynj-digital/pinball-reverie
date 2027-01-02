import { chord, m, n, run, type Palette } from "../sfx";

/**
 * Thunderhead: a storm-watch airship. No bumpers: the voices here are charge
 * (hums that climb and then let go), canvas and rope, and thunder that always
 * arrives a moment after its flash. Bells are left to other tables; the small
 * notes are a barograph needle touching glass.
 */
const arc = (r: number): ReturnType<typeof m>[] => [m("zap", 0.6, 0, r), m("coil", 0.9, 0.002, r), m("static", 0.2, 0.01, 1.4)];

const palette: Palette = {
  // the mooring line: it creaks as it is hauled in, and whips when it is let go
  plungerPull: { mech: true, play: [m("creak", 0.3, 0, 1), m("ratchet", 0.36), m("ratchet", 0.28, 0.07, 1.1)] },
  launch: { mech: true, dyn: 0.5, play: [m("thump", 1), m("rubber", 0.5, 0.003, 0.8), m("spring", 0.28, 0.004, 0.8), m("whoosh", 0.55, 0.03, 0.9), m("creak", 0.2, 0.08, 1.5)] },
  nudge: { mech: true, gap: 0.12, play: [m("whump", 0.45), m("knock", 0.3, 0.01, 0.8), m("creak", 0.2, 0.03, 0.9)] },

  // taut canvas
  sling: { v: 0.74, dyn: 0.35, vary: 60, gap: 0.04, play: [m("thump", 0.8, 0, 1.1), m("rubber", 0.85, 0.002, 0.7), m("whump", 0.25, 0.004, 1.9), m("zap", 0.14, 0.005, 1.5)] },
  // the vane turns the barograph drum: the needle ticks on the glass, and every
  // tick puts up the charge
  spinnerTick: { mech: true, vary: 40, gap: 0.018, rise: [10, 0.35], play: [m("ratchet", 0.45, 0, 1.1), m("tink", 0.2, 0.001, 2.2, 0.03), n("pulse", 7, 0.24, 0.002, 0.035)] },
  // a sandbag cut loose
  dropTarget: { v: 0.66, dyn: 0.35, chord: true, vary: 30, rev: 0.15, play: [m("knock", 0.7, 0, 0.8), m("rubber", 0.45, 0.01, 0.6), m("whump", 0.45, 0.06, 1.4), n("stab", 4, 0.24, 0.008, 0.14)] },
  // the third one goes, and the ropes run; its thunder is awardBig
  bank: { v: 0.8, rev: 0.2, play: [m("thump", 0.8), m("whoosh", 0.6, 0.02, 0.8), m("rubber", 0.5, 0.08, 0.6), m("rubber", 0.4, 0.16, 0.7), m("creak", 0.5, 0.1, 0.8)] },
  rollover: { v: 0.75, dyn: 0, chord: true, rev: 0.15, play: [m("plastic", 0.28), n("ping", 14, 0.32, 0.004, 0.22)] },
  letter: { v: 0.7, chord: true, rev: 0.22, play: [m("plastic", 0.25), m("zap", 0.08, 0, 2), n("ping", 11, 0.4, 0, 0.14), n("ping", 14, 0.46, 0.08, 0.5)] },

  // the cell takes hold and hums while it thinks: the siren's rising third
  magnet: { v: 0.62, rev: 0.25, duck: [0.6, 0.6], play: [...arc(0.8), m("motor", 0.6, 0.02, 1.5, 0.5), n("saw", 0, 0.3, 0.02, 0.5, 3), n("saw", 7, 0.14, 0.02, 0.5, 3)] },
  // and lets go: a rising zap
  magnetFling: { v: 0.78, rev: 0.25, play: [m("thump", 1), ...arc(1.2), m("whoosh", 0.7, 0.01, 1.2), n("saw", 7, 0.3, 0, 0.28, 19)] },
  "scoop:nacelle": { rev: 0.25, play: [m("clang", 0.5, 0, 0.8), m("creak", 0.3, 0.04, 0.8), m("motor", 0.4, 0.06, 1, 0.8), m("rubber", 0.4, 0.06, 0.6), n("ping", 7, 0.34, 0.24, 0.3), n("ping", 11, 0.38, 0.4, 0.6)] },
  kickout: { mech: true, vary: 30, play: [m("thump", 1.05), m("coil", 0.5, 0.002), m("hiss", 0.3, 0.01, 1.4), m("whoosh", 0.25, 0.02, 1.4)] },
  // STATIC: everything the hull had stored, all at once
  kickback: { rev: 0.25, play: [...arc(0.6), m("whump", 0.9, 0.004), m("thump", 1.1), m("static", 0.5, 0.03, 1.1), n("saw", 0, 0.28, 0.005, 0.3, 12)] },
  tunnel: { v: 0.74, rev: 0.35, play: [m("knock", 0.5, 0, 0.7), m("whoosh", 0.5, 0, 0.7), m("rumble", 0.8, 0.02, 0.8, 0.9), m("creak", 0.35, 0.12, 0.6)] },
  rampEnter: { vary: 10, gap: 0.3, rev: 0.15, play: [m("clack", 0.35, 0, 0.9), m("whoosh", 0.3, 0, 1.4), ...run("pulse", [0, 4, 7, 9], 0.045, 0.24, 0.01)] },
  rampComplete: { rev: 0.25, play: [m("whoosh", 0.4, 0, 1.1), ...run("saw", [4, 7, 9, 11], 0.055, 0.26, 0.02), ...chord("brass", [0, 4, 7], 0.28, 0.24, 0.4)] },
  // round the storm's rim: a third, and the next one starts higher
  combo: { rise: [6, 10], rev: 0.2, play: [m("whoosh", 0.35, 0, 1.3), n("saw", 7, 0.3, 0, 0.09), n("saw", 9, 0.32, 0.09, 0.24), ...chord("brass", [0, 2], 0.24, 0.09, 0.24)] },

  award: { rev: 0.2, play: [m("zap", 0.1, 0, 1.8), ...run("saw", [7, 11], 0.07, 0.28), n("ping", 14, 0.4, 0.07, 0.5)] },
  multiplier: { rev: 0.25, duck: [0.55, 0.8], play: [...run("pulse", [7, 9, 11, 14, 16], 0.055, 0.28), ...chord("brass", [2, 4, 7], 0.32, 0.28, 0.4), m("thunder", 0.35, 0.3, 1.4), m("crash", 0.25, 0.28)] },
  // the flash, then the thunder
  awardBig: { v: 0.5, rev: 0.4, duck: [0.35, 1.5], play: [m("zap", 0.9, 0, 0.9), m("crash", 0.3), m("thunder", 1.2, 0.07), ...chord("brass", [0, 4, 7], 0.36, 0.07, 0.5), n("timpani", 0, 0.6, 0.07)] },
  jackpot: {
    v: 0.85, rev: 0.35, duck: [0.25, 1.8],
    play: [m("zap", 0.9), m("thunder", 1.1, 0.03, 1.1), n("orchHit", 0, 1, 0.03), m("crash", 0.5, 0.03), n("timpani", 0, 0.9, 0.03)],
    sting: "jackpot",
    tune: [...chord("brass", [2, 4, 7], 0.36, 0.2, 0.14), ...chord("brass", [4, 7, 9], 0.38, 0.36, 0.6), ...run("saw", [7, 9, 11, 14], 0.06, 0.26, 0.36)],
  },
  // storm glass, tapped
  skillShot: {
    v: 0.72, rev: 0.35, duck: [0.5, 1.1],
    play: [m("tink", 0.5, 0, 0.8), ...chord("glass", [0, 4, 7, 9], 0.2, 0, 1), ...run("ping", [7, 9, 11, 14, 16, 18], 0.055, 0.42, 0.05), ...chord("brass", [0, 4, 7], 0.32, 0.4, 0.5), m("crash", 0.3, 0.4)],
  },
  bonusTick: { v: 0.55, rise: [15, 0.6], gap: 0.03, play: [m("ratchet", 0.3, 0, 1.2), n("ping", 7, 0.5, 0, 0.1)] },

  // a cell is charged: the hum climbs until it rings
  lit: { v: 0.62, rev: 0.3, duck: [0.5, 0.9], play: [n("saw", 0, 0.34, 0, 0.5, 12), m("static", 0.35, 0, 1.3), ...run("ping", [7, 11, 14], 0.08, 0.46, 0.4)] },
  modeStart: { v: 0.68, rev: 0.35, duck: [0.3, 1.1], play: [m("zap", 0.9, 0, 0.8), m("thunder", 1, 0.08), n("orchHit", 0, 0.8, 0.08), n("timpani", 0, 0.8, 0.08), n("klaxon", 0, 0.5, 0.3, 0.5, 3)] },
  // the storm moving off
  modeEnd: { v: 0.52, rev: 0.35, duck: [0.5, 0.9], play: [m("thunder", 0.6, 0.1, 0.75), ...run("ping", [14, 11, 9, 7], 0.1, 0.4)] },
  multiballStart: {
    rev: 0.3, duck: [0.25, 1.5],
    play: [
      m("zap", 0.9, 0, 0.8), m("thunder", 1.2, 0.05), n("orchHit", 0, 0.9, 0.05), n("klaxon", 0, 0.55, 0.1, 0.42, 3), n("klaxon", 0, 0.55, 0.56, 0.42, 3),
      n("orchHit", 0, 0.8, 0.56), n("timpani", 0, 0.9, 0.05), n("timpani", 0, 0.9, 0.56), m("riser", 0.35, 0, 2), m("crash", 0.5, 0.95), n("orchHit", 4, 0.9, 0.95),
    ],
  },
  // one last crack, cut off; then only the glass
  wizardStart: {
    rev: 0.45, duck: [0.04, 2],
    play: [
      m("zap", 0.9, 0, 0.7), m("thunder", 1.2, 0.03, 0.9, 0.6), n("orchHit", 0, 1, 0.03), n("timpani", 0, 1, 0.03), m("fall", 0.55, 0.1, 0.8),
      ...chord("glass", [4, 7, 11], 0.3, 0.55, 1.8), ...chord("choir", [0, 4, 7], 0.28, 0.7, 1.7), n("ping", 18, 0.4, 1, 0.9),
    ],
  },
  tick: { v: 0.6, play: [m("ratchet", 0.5), n("ping", 14, 0.5, 0, 0.1)] },
  // called it: the strike lands where you said
  hit: { v: 0.85, rev: 0.25, play: [m("zap", 0.5, 0, 1.2), m("thump", 0.6), n("saw", 7, 0.3, 0.02, 0.1), n("saw", 11, 0.32, 0.1, 0.3), n("ping", 14, 0.42, 0.1, 0.5)] },
  miss: { v: 0.62, rev: 0.25, play: [m("knock", 0.5, 0, 0.8), m("thunder", 0.55, 0.06, 1.3), n("square", 1, 0.42, 0, 0.12), n("square", 0, 0.42, 0.12, 0.24, -1)] },

  // the siren runs down
  drain: { v: 0.8, rev: 0.25, duck: [0.45, 1.2], play: [m("whump", 0.7), m("thunder", 0.5, 0.06, 0.7), n("saw", 9, 0.34, 0.02, 0.8, -15), n("klaxon", 7, 0.24, 0.02, 0.8, -15)] },
  saved: {
    rev: 0.2, duck: [0.5, 0.9],
    play: [m("thump", 0.7), m("whoosh", 0.45, 0, 1.2), m("zap", 0.3, 0, 1.3)],
    sting: "saved",
    tune: [...run("saw", [4, 7, 9, 11], 0.07, 0.3), ...chord("brass", [4, 7, 9], 0.32, 0.28, 0.4)],
  },
  // the storm horn, twice
  warning: { v: 0.75, rev: 0.35, duck: [0.45, 1], play: [n("klaxon", -3, 0.6, 0, 0.42, 5), n("klaxon", -3, 0.6, 0.48, 0.42, 5)] },
  tilt: { rev: 0.5, duck: [0.08, 2], play: [...arc(0.5), m("whump", 1.1, 0, 0.5), m("thunder", 1.2, 0.02, 0.7), m("creak", 0.9, 0.2, 0.5), m("fall", 0.5, 0.05), n("klaxon", 4, 0.4, 0.05, 1, -12)] },

  initialsTick: { v: 0.6, vary: 10, play: [m("ratchet", 0.4), n("ping", 7, 0.36, 0, 0.1)] },
  initialsConfirm: { v: 0.55, rev: 0.2, play: [m("knock", 0.5), n("ping", 7, 0.42, 0, 0.12), n("ping", 11, 0.46, 0.07, 0.35)] },
};

export default palette;
