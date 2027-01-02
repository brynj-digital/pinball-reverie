import { chord, m, n, run, type Layer, type Palette, type SfxDef } from "../sfx";

/**
 * The Orchestrion: a machine made of felt, leather, brass and pear wood, with
 * a wind trunk under the floor. Every shot already has its note (ctx.note), so
 * whatever the ball hits makes only the noise of the works: a pallet, a puff
 * of air, a hinge. The tunes are kept for what the player has earned.
 */

/** A kettle under a felt-covered striker. */
const kettle = (r: number): SfxDef => ({
  dyn: 0.4, vary: 30, gap: 0.03,
  play: [m("thump", 0.8, 0, r), m("rubber", 0.3, 0.002, 0.7 * r), m("knock", 0.2, 0.004, 0.8)],
});

/** Slats of a swell shutter falling one after another: each of the three
 * shutters has its share of a run of ten. */
const slats = (from: number): SfxDef => ({
  gap: 0.1, mech: true,
  play: Array.from({ length: 4 }, (_, k) => m("clack", 0.5 - 0.03 * (from + k), (from + k) * 0.022, 0.72 + 0.03 * (from + k))),
});

/** Four people doing their best. */
const clapping = (secs: number): Layer[] =>
  [0.31, 0.37, 0.43, 0.29].flatMap((gap, who) =>
    Array.from({ length: Math.floor(secs / gap) }, (_, k) => m("clap", 0.2 - (0.12 * k * gap) / secs, who * 0.07 + k * gap, 0.8 + 0.09 * who)),
  );

/** Two taps on the edge of the stand. */
const baton = [m("clack", 0.55, 0, 1.45), m("clack", 0.6, 0.2, 1.45)];

const palette: Palette = {
  bumper: kettle(1),
  "bumper:1": kettle(0.82),
  "bumper:2": kettle(1),
  "bumper:3": kettle(1.25),
  // the ribs of the bellows: leather, and the breath it squeezes out
  sling: { dyn: 0.35, vary: 70, gap: 0.04, play: [m("thump", 0.6, 0, 0.9), m("rubber", 0.6, 0.002, 0.7), m("hiss", 0.35, 0.01, 0.8, 0.16)] },
  "sling:snare": { dyn: 0.35, vary: 40, gap: 0.04, play: [m("thump", 0.5, 0, 1.3), m("snareSoft", 0.8), m("rim", 0.2)] },
  dropTarget: { dyn: 0.3, vary: 30, play: [m("knock", 0.55, 0, 1.2), m("clack", 0.3, 0.006), m("plastic", 0.3, 0.07, 0.8)] },
  bankReset: { mech: true, play: [m("ratchet", 0.4), m("knock", 0.4, 0.05), m("knock", 0.36, 0.1, 1.1), m("knock", 0.3, 0.15, 1.2)] },
  // a pallet opens and the pipe takes its wind
  rollover: { dyn: 0, vary: 40, play: [m("plastic", 0.35, 0, 0.9), m("hiss", 0.28, 0.01, 1.5, 0.12)] },
  letter: { dyn: 0, vary: 20, play: [m("plastic", 0.35, 0, 0.9), m("hiss", 0.28, 0.01, 1.5, 0.12), m("tink", 0.3, 0.03, 1.1)] },
  // the governor: two brass balls and a worn cog
  spinnerTick: { mech: true, vary: 50, gap: 0.02, rise: [8, 0.5], play: [m("ratchet", 0.7, 0, 1.2), m("whoosh", 0.12, 0, 2.2)] },

  "scoop:console": { rev: 0.1, play: [m("knock", 0.7, 0, 0.8), m("creak", 0.3, 0.06, 1.1), m("clack", 0.4, 0.3, 0.8), m("hiss", 0.4, 0.34, 0.7, 0.5)] },
  scoop: { rev: 0.1, play: [m("knock", 0.6), m("creak", 0.25, 0.04, 1.3), m("clack", 0.45, 0.2, 0.9), m("hiss", 0.3, 0.22, 1, 0.3)] },
  kickout: { mech: true, vary: 30, play: [m("thump", 0.9), m("clack", 0.4, 0.004, 0.8), m("hiss", 0.45, 0.01, 1, 0.2)] },
  // the pedal: all the wind at once, and the biggest pipe there is
  kickback: {
    rev: 0.2, duck: [0.65, 0.6],
    play: [m("thump", 1), m("whump", 0.7, 0.005), m("hiss", 0.6, 0.02, 0.7, 0.3), ...chord("alphorn", [0, 4], 0.42, 0.02, 0.45)],
  },
  // down the wind trunk, which is a long wooden box
  tunnel: {
    rev: 0.35,
    play: [m("knock", 0.6, 0, 0.7), m("rumble", 0.55, 0.05, 1.3, 0.55), m("knock", 0.35, 0.2, 0.8), m("knock", 0.3, 0.36, 0.9), m("whoosh", 0.3, 0.1, 0.8)],
  },
  "diverter:loosekey": { gap: 0.1, play: [m("spring", 0.6, 0, 0.9), m("knock", 0.9, 0.03, 0.7), m("clack", 0.4, 0.07, 0.8)] },
  "diverter:swell1": slats(0),
  "diverter:swell2": slats(3),
  "diverter:swell3": slats(6),
  // a ball behind its shutter, and the reeds let down
  lock: {
    rev: 0.2, duck: [0.65, 0.7],
    play: [m("knock", 0.8, 0, 0.7), m("clack", 0.5, 0.12, 0.8), m("hiss", 0.4, 0.14, 0.7, 0.4), ...chord("reedBox", [0, 4, 7], 0.3, 0.14, 0.6)],
  },

  special: { play: baton },
  "special:baton": { play: [m("clack", 0.6, 0, 1.45)] },
  // a breath in, deeper the more there is in there already
  "special:bellows": { dyn: 0.5, vary: 30, gap: 0.05, play: [m("whoosh", 0.55, 0.02, 0.8), m("creak", 0.2, 0, 1.2)] },
  "special:windLow": {
    rev: 0.2, duck: [0.6, 1],
    play: [n("reedBox", 7, 0.34, 0, 1.1, -3), n("reedBox", 4, 0.34, 0.03, 1.1, -3), n("reedBox", 0, 0.3, 0.06, 1.1, -3), m("hiss", 0.4, 0.2, 0.6, 0.9), m("creak", 0.3, 0.7, 0.8)],
  },
  "special:swell": { rev: 0.2, play: [m("whoosh", 0.6, 0, 0.7), ...chord("reedBox", [0, 4, 7], 0.24, 0.1, 0.5)] },
  // one brass pin, always under its note
  "special:pin": { vary: 30, play: [m("tink", 0.22, 0, 1.5), m("plastic", 0.14, 0.002, 1.4)] },
  "special:pallet": { vary: 20, play: [m("plastic", 0.4, 0, 1.1)] },
  "special:gull": { rev: 0.35, play: [n("flute", 16, 0.34, 0, 0.2, -5), n("flute", 16, 0.3, 0.26, 0.16, -5), n("flute", 15, 0.24, 0.46, 0.3, -6)] },

  // the five who wake up, each with the instrument in hand
  awardBig: { rev: 0.25, duck: [0.55, 0.9], play: [...run("musicBox", [7, 9, 11, 14], 0.07, 0.5), ...chord("brass", [0, 4, 7], 0.28, 0.28, 0.45)] },
  "awardBig:pipes": { rev: 0.3, duck: [0.5, 1.2], play: [...run("flute", [4, 7, 9, 11, 14], 0.09, 0.4), ...chord("alphorn", [0, 4, 7], 0.3, 0.4, 0.8)] },
  "awardBig:bells": { rev: 0.3, duck: [0.5, 1.2], play: [...run("bell", [14, 11, 9, 7, 11, 14], 0.08, 0.42), ...chord("bell", [7, 11, 16], 0.34, 0.5, 0.9)] },
  "awardBig:drums": {
    rev: 0.25, duck: [0.5, 1.2],
    play: [n("timpani", 0, 0.8), n("timpani", 0, 0.5, 0.15), n("timpani", 0, 0.6, 0.3), n("timpani", 4, 0.8, 0.45), n("timpani", 0, 1, 0.65), m("snareSoft", 0.5, 0.45), m("snareSoft", 0.6, 0.55), m("crash", 0.35, 0.65)],
  },
  "awardBig:keys": { rev: 0.25, duck: [0.5, 1.2], play: [...run("woodBar", [0, 1, 2, 4, 5, 7, 9, 11, 14], 0.055, 0.55), ...chord("woodBar", [7, 11, 14], 0.45, 0.56, 0.5)] },
  "awardBig:reeds": { rev: 0.25, duck: [0.5, 1.2], play: [n("reedBox", 0, 0.36, 0, 1.1), n("reedBox", 4, 0.34, 0.14, 0.96), n("reedBox", 7, 0.32, 0.28, 0.82), n("reedBox", 9, 0.3, 0.42, 0.9), m("hiss", 0.35, 0, 0.7, 0.4)] },

  multiplier: {
    rev: 0.25, duck: [0.55, 0.8],
    play: [...run("flute", [7, 8, 9, 11, 12], 0.06, 0.36), ...chord("brass", [2, 4, 7], 0.28, 0.32, 0.4), n("bell", 14, 0.36, 0.32, 0.6)],
  },
  rampComplete: { rev: 0.3, duck: [0.7, 0.5], play: [m("whoosh", 0.5, 0, 1.4), ...chord("flute", [7, 9, 11], 0.24, 0.1, 0.4)] },
  skillShot: {
    rev: 0.25, duck: [0.5, 1],
    play: [m("hiss", 0.4, 0, 1, 0.2), ...run("flute", [0, 4, 7, 11], 0.07, 0.4), ...chord("flute", [7, 9, 11, 14], 0.24, 0.3, 0.7), n("bell", 14, 0.4, 0.3, 0.8)],
  },
  // a coin in the slot
  award: { rev: 0.2, play: [m("tink", 0.6, 0, 1.3), m("tink", 0.4, 0.09, 1.1), m("ratchet", 0.3, 0.16), ...run("musicBox", [7, 11, 14], 0.07, 0.45, 0.22)] },
  lit: { rev: 0.25, duck: [0.6, 0.7], play: [...run("bell", [4, 7, 11], 0.1, 0.4), ...chord("reedBox", [0, 4], 0.2, 0, 0.6)] },
  hit: { rev: 0.2, play: [m("tink", 0.3, 0, 1.2), n("bell", 14, 0.3, 0.02, 0.4)] },
  "hit:beat": { rev: 0.1, play: [m("clack", 0.4, 0, 1.2), n("woodBar", 7, 0.6, 0, 0.2)] },
  "miss:beat": { play: [m("creak", 0.4, 0, 1.5), m("knock", 0.4, 0, 0.7)] },

  modeStart: { rev: 0.25, duck: [0.4, 1], play: [...baton, n("timpani", 0, 0.7, 0.42), ...chord("brass", [0, 4, 7], 0.3, 0.42, 0.5)] },
  "modeStart:keepTime": { play: baton },
  modeEnd: { rev: 0.25, play: clapping(1.6) },
  multiballStart: {
    rev: 0.25, duck: [0.3, 1.3],
    play: [
      n("snareRoll", 0, 0.4, 0, 0.5), n("timpani", 0, 0.8), ...chord("brass", [0, 4, 7], 0.34, 0.5, 0.2), ...chord("brass", [2, 4, 9], 0.36, 0.72, 0.6),
      n("timpani", 0, 0.9, 0.72), m("crash", 0.45, 0.72),
    ],
  },
  // two taps, and nobody breathes: the tune has the hall to itself
  wizardStart: { duck: [0.4, 0.5], play: baton },
  "superJackpot:lastChord": { rev: 0.35, duck: [0.25, 2], play: [n("orchHit", 0, 0.9), m("crash", 0.6), m("whump", 0.8), n("timpani", 0, 0.9), ...clapping(2.4).map((c) => ({ ...c, at: c.at! + 0.8 }))], sting: "super" },
  start: { rev: 0.2, play: [m("tink", 0.6, 0, 1.3), m("tink", 0.4, 0.1, 1.1), m("ratchet", 0.5, 0.2), m("ratchet", 0.4, 0.3)], sting: "start" },
};

export default palette;
