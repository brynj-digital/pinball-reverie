import { chord, m, n, run, type Layer, type Palette } from "../sfx";

/**
 * Glasshouse: a botanic garden at night. Panes, vents, stems, paper and
 * filaments: small bright sounds, each with a thud of iron under it. The
 * lanterns, the M-O-T-H lanes and the five stems of the bloom are tuned along
 * the chord of the moment, so a good run down the table is a tune of its own.
 */
const lantern = (deg: number) => ({
  dyn: 0.45, chord: true, vary: 15, gap: 0.03, rev: 0.22,
  play: [m("thump", 0.66, 0, 1.15), m("tink", 0.46, 0.002), n("glass", deg, 0.17, 0, 0.3), n("musicBox", deg + 7, 0.24, 0.005, 0.3)],
});
const sling = (deg: number) => ({
  dyn: 0.35, chord: true, vary: 60, gap: 0.04,
  play: [m("thump", 0.72, 0, 1.25), m("rubber", 0.6, 0.002), m("plastic", 0.22, 0.008), n("pizz", deg, 0.4, 0.002, 0.14)],
});
// a stem snaps upright, and a petal answers it
const stem = (deg: number) => ({
  dyn: 0.35, chord: true, vary: 20, rev: 0.2,
  play: [m("knock", 0.5, 0, 1.3), m("rubber", 0.45, 0, 1.5), m("plastic", 0.4, 0.004, 1.2), n("pizz", deg, 0.42, 0.004, 0.2), n("musicBox", deg + 7, 0.3, 0.06, 0.3)],
});
const lane = (deg: number) => ({ dyn: 0, chord: true, vary: 8, rev: 0.12, play: [m("plastic", 0.28), n("musicBox", deg, 0.32, 0.005, 0.25)] });
const moth = (deg: number) => ({
  chord: true, rev: 0.25,
  play: [m("tink", 0.2), n("musicBox", deg, 0.34, 0, 0.1), n("musicBox", deg + 2, 0.27, 0.05, 0.1), n("musicBox", deg, 0.3, 0.1, 0.4)],
});
/** Wingbeats: quicker and louder as they come. */
const wings = (beats: number, secs: number, v: number, at = 0): Layer[] =>
  Array.from({ length: beats }, (_, k) => m("shaker", v * (0.35 + (0.65 * k) / beats), at + secs * (1 - (1 - k / beats) ** 1.5), 1 + 0.25 * (k % 2)));

const palette: Palette = {
  // the lanterns: a pane rings in each
  bumper: lantern(7),
  "bumper:1": lantern(7),
  "bumper:2": lantern(9),
  "bumper:3": lantern(11),
  sling: sling(4),
  "sling:left": sling(4),
  "sling:right": sling(7),
  // a roof vent flapping: a slat, and the thin edge of its catch on top, which
  // is what carries through the music
  spinnerTick: { mech: true, vary: 80, gap: 0.018, play: [m("plastic", 0.36, 0, 0.7), m("rubber", 0.1, 0.002, 1.5), m("clack", 0.38, 0.002, 1.9)] },
  dropTarget: stem(7),
  "dropTarget:1": stem(7),
  "dropTarget:2": stem(9),
  "dropTarget:3": stem(11),
  "dropTarget:4": stem(13),
  "dropTarget:5": stem(14),
  // all five up: the flower unfurls
  bank: {
    chord: true, rev: 0.3, duck: [0.6, 0.8],
    play: [m("thump", 0.7), ...run("harp", [7, 9, 11, 14, 16], 0.055, 0.44), ...run("musicBox", [14, 16, 18, 21], 0.055, 0.34, 0.16), ...chord("choir", [7, 9, 11], 0.2, 0.1, 0.6), n("timpani", 0, 0.45, 0.27)],
  },
  rollover: lane(11),
  "rollover:1": lane(14),
  "rollover:2": lane(16),
  "rollover:3": lane(18),
  "rollover:4": lane(20),
  letter: moth(16),
  "letter:1": moth(14),
  "letter:2": moth(16),
  "letter:3": moth(18),
  "letter:4": moth(20),

  // a seed dropped in a paper packet, and the packet folded over
  "scoop:orchid": {
    rev: 0.2, chord: true,
    play: [m("thump", 0.5), m("plastic", 0.5, 0.01, 1.2), ...[0.05, 0.1, 0.14, 0.22, 0.26].map((t, k) => m("hiss", 0.2, t, 2.2 + k * 0.15)), m("plastic", 0.3, 0.3, 0.8), ...chord("glass", [0, 4, 7], 0.16, 0.22, 0.7)],
  },
  // the mister: a hiss of spray flicks the ball back
  kickback: { rev: 0.2, chord: true, play: [m("hiss", 1, 0, 1.3), m("hiss", 0.6, 0.12, 1.6), m("thump", 1.05), ...run("musicBox", [14, 18], 0.06, 0.36, 0.02)] },
  // under the cold frame: the lid, the draught, the far side
  tunnel: { rev: 0.3, play: [m("knock", 0.55, 0, 0.8), m("creak", 0.14, 0.03, 1.5), m("whoosh", 0.4, 0.05, 0.9), m("rumble", 0.35, 0.05, 1.2, 0.8), m("tink", 0.25, 0.75, 0.9)] },
  "rampEnter:vine": { gap: 0.3, rev: 0.25, chord: true, play: [m("creak", 0.16, 0, 1.8), ...run("harp", [4, 7, 9, 11, 14], 0.045, 0.4)] },
  // over the canopy and down through the leaves
  rampComplete: {
    rev: 0.28, chord: true,
    play: [...wings(7, 0.3, 0.3), ...run("musicBox", [21, 18, 16, 14], 0.06, 0.4), ...run("harp", [9, 11, 14], 0.06, 0.34, 0.2), n("pizz", 0, 0.45, 0.32)],
  },
  combo: { rise: [7, 10], rev: 0.2, chord: true, play: [m("tink", 0.2), ...run("harp", [7, 9], 0.06, 0.42), n("musicBox", 14, 0.4, 0.12, 0.3)] },

  // a lamp is hit while it is lit: the filament warms, and its hum climbs a fifth
  award: { rev: 0.25, chord: true, play: [n("glass", 4, 0.2, 0, 0.3, 7), n("glass", 0, 0.13, 0, 0.3, 7), m("tink", 0.18, 0.02, 1.2), ...run("musicBox", [14, 18], 0.07, 0.3, 0.2)] },
  awardBig: {
    rev: 0.28, chord: true, duck: [0.5, 1],
    play: [n("timpani", 0, 0.55), m("thump", 0.6), ...run("harp", [4, 7, 9, 11, 14, 16], 0.045, 0.38), ...chord("brass", [4, 7, 9], 0.34, 0.28, 0.5), ...run("musicBox", [18, 21, 23], 0.06, 0.36, 0.28)],
  },
  // every lamp at once: the same hum, longer and wider
  lit: { rev: 0.3, duck: [0.5, 1.1], play: [n("glass", 0, 0.2, 0, 0.8, 7), n("glass", 7, 0.12, 0, 0.8, 7), n("timpani", 0, 0.45, 0.75), ...run("musicBox", [14, 18, 21], 0.09, 0.36, 0.5)] },
  // a puff of pollen, and everything downwind of it
  multiplier: {
    rev: 0.28, chord: true, duck: [0.55, 0.8],
    play: [m("hiss", 0.35, 0, 1.9), m("thump", 0.6), ...run("musicBox", [11, 14, 16, 18, 21], 0.06, 0.42, 0.02), ...chord("harp", [7, 9, 11], 0.3, 0.32, 0.6)],
  },
  // clocking on: the night shift's own bell
  skillShot: {
    rev: 0.32, chord: true, duck: [0.45, 1.1],
    play: [m("whoosh", 0.25, 0, 1.5), ...run("musicBox", [11, 14, 16, 18, 21, 23], 0.055, 0.4), ...chord("brass", [4, 7, 9], 0.28, 0.34, 0.5), n("bell", 14, 0.36, 0.34, 0.8), n("timpani", 0, 0.5, 0.34)],
  },
  jackpot: {
    rev: 0.25, duck: [0.35, 1.5],
    play: [m("thump", 1), m("crash", 0.5), n("orchHit", 0, 0.9), n("timpani", 0, 0.85), ...wings(9, 0.5, 0.4)],
    sting: "jackpot",
    tune: [...chord("brass", [2, 4, 7], 0.34, 0.16, 0.14), ...chord("brass", [4, 7, 9], 0.36, 0.34, 0.5), ...run("musicBox", [14, 16, 18, 21, 23], 0.05, 0.42, 0.34)],
  },

  // LIGHTS OUT: three relays drop, and the hum goes down with them
  modeStart: {
    rev: 0.3, duck: [0.3, 1.1],
    play: [
      m("clack", 0.7, 0, 0.6), m("knock", 0.6, 0, 0.8), m("clack", 0.6, 0.2, 0.55), m("knock", 0.5, 0.2, 0.75), m("clack", 0.7, 0.4, 0.5), m("whump", 0.7, 0.41, 0.8),
      n("glass", 7, 0.34, 0, 0.75, -12), n("timpani", 0, 0.8, 0.42), n("musicBox", 21, 0.34, 0.75, 0.6),
    ],
  },
  modeEnd: { rev: 0.3, duck: [0.55, 0.9], play: [...wings(6, 0.45, 0.25), ...run("musicBox", [18, 16, 14, 11], 0.11, 0.4), n("pizz", 0, 0.5, 0.44, 0.4), n("timpani", 0, 0.45, 0.44)] },
  // the right pane takes the moon; the wrong one is only a bulb going
  hit: { rev: 0.25, chord: true, play: [m("tink", 0.3), ...run("musicBox", [14, 18], 0.08, 0.44), ...chord("glass", [7, 11], 0.2, 0.08, 0.5)] },
  miss: { rev: 0.15, play: [m("tink", 0.35, 0, 0.55), m("zap", 0.3), m("knock", 0.4, 0, 0.8), n("glass", 3, 0.42, 0.02, 0.35, -5)] },
  // the last seconds fall off the ironwork
  tick: { rev: 0.15, play: [m("drip", 0.5), n("musicBox", 18, 0.34, 0, 0.08)] },
  multiballStart: {
    rev: 0.28, duck: [0.25, 1.4],
    play: [
      ...wings(18, 0.95, 0.75), m("riser", 0.3, 0, 1.9), m("thump", 1), n("timpani", 0, 0.8), n("orchHit", 0, 0.6),
      n("orchHit", 0, 0.5, 0.34), n("orchHit", 4, 0.6, 0.68), n("orchHit", 7, 0.85, 1.02), n("timpani", 0, 0.9, 1.02), m("crash", 0.5, 1.02),
    ],
  },
  wizardStart: {
    rev: 0.45, duck: [0.15, 2.4],
    play: [
      m("whump", 0.9), m("thump", 0.9), ...run("harp", [0, 2, 4, 7, 9, 11, 14, 16], 0.05, 0.42), ...chord("choir", [0, 4, 7, 9], 0.36, 0.2, 1.8),
      n("timpani", 0, 1, 0.4), n("timpani", 0, 0.5, 0.64), n("timpani", 0, 0.7, 0.88), m("crash", 0.55, 0.4), ...chord("brass", [0, 4, 7], 0.34, 0.4, 1.1), ...run("musicBox", [14, 18, 21, 25], 0.12, 0.36, 0.5),
    ],
  },

  // the first cold draught of the morning
  drain: { rev: 0.25, duck: [0.45, 1.1], play: [m("whump", 0.6), m("whoosh", 0.6, 0, 0.6), m("hiss", 0.25, 0.08, 0.6), ...run("musicBox", [18, 16, 14, 11, 9], 0.095, 0.36, 0.05), n("pizz", 0, 0.5, 0.55, 0.3)] },
  saved: { rev: 0.25, duck: [0.5, 0.9], play: [m("thump", 0.7), m("hiss", 0.5, 0, 1.5)], sting: "saved", tune: run("musicBox", [11, 14, 16, 18, 21], 0.065, 0.44) },
  // the panes shiver in their putty
  nudge: { mech: true, gap: 0.12, play: [m("whump", 0.45), m("knock", 0.3, 0.01, 0.8), m("tink", 0.14, 0.03, 1.3), m("tink", 0.1, 0.07, 1.1)] },
  warning: {
    duck: [0.6, 0.5], rev: 0.15,
    play: [...[0, 0.06, 0.12, 0.18].map((t, k) => m("tink", 0.45 - k * 0.05, t, 0.7 + 0.12 * (k % 2))), m("knock", 0.7), m("knock", 0.6, 0.18), n("square", 4, 0.38, 0, 0.14), n("square", 5, 0.38, 0.18, 0.18)],
  },
  // one pane cracks, all the way across. It does not fall
  tilt: { rev: 0.35, duck: [0.1, 1.6], play: [m("knock", 1), m("tink", 1, 0, 0.6), m("crash", 0.35, 0.01, 1.8), ...[0.08, 0.14, 0.23, 0.31, 0.44, 0.6].map((t, k) => m("tink", 0.5 - k * 0.06, t, 0.8 + ((k * 7) % 5) * 0.17)), m("whump", 0.9), n("glass", 1, 0.3, 0.05, 1, -12)] },

  // the cabinet's own controls: a fingertip on a string
  initialsTick: { vary: 10, play: [m("plastic", 0.3), n("pizz", 7, 0.4, 0, 0.12)] },
  initialsConfirm: { rev: 0.2, play: [m("knock", 0.4), n("pizz", 7, 0.44, 0, 0.15), n("musicBox", 14, 0.4, 0.07, 0.35)] },
  menuMove: { vary: 10, play: [m("plastic", 0.35), n("pizz", 9, 0.38, 0, 0.12)] },
  menuConfirm: { rev: 0.2, play: [m("knock", 0.45), ...chord("harp", [0, 4, 7], 0.34, 0, 0.5), n("musicBox", 18, 0.36, 0.06, 0.4)] },
};

export default palette;
