import { chord, m, n, run, type Palette, type SfxDef } from "../sfx";

/**
 * Small Hours: a pirate transmitter on a roof. Aerial wire, warm valves, a
 * telephone, a record deck, and static wherever there is no music.
 */

// a guy wire struck by the ball, and the note the wire makes
const aerial = (deg: number, r: number) => ({
  v: 0.8, dyn: 0.4, chord: true, vary: 15, gap: 0.03, rev: 0.22,
  play: [m("thump", 0.85, 0, 1.1), m("tink", 0.5, 0.001, 0.8 * r), m("spring", 0.14, 0.006, 1.7 * r, 0.16), n("epiano", deg, 0.38, 0, 0.24)],
});
// one burst of a bell with two gongs
const ring = (at: number, v = 0.26) => [0, 0.042, 0.084, 0.126, 0.168, 0.21].map((t, k) => n("bell", k % 2 ? 11 : 9, v, at + t, 0.06));
// the handset off its cradle
const pickUp = (at: number) => [m("clack", 0.7, at, 0.85), m("plastic", 0.6, at + 0.035, 0.65), m("static", 0.16, at + 0.06, 1.2, 0.18)];
// somebody rings in, and the host picks up
const phone: SfxDef = { rev: 0.12, play: [m("knock", 0.55), ...ring(0.02), ...pickUp(0.32)] };
// the call sign's own notes, as the station plays them to itself
const CALL = [4, 6, 7, 12];

const palette: Palette = {
  // ── what the ball hits ──
  // three aerials on the roof: fifth, octave, third above
  bumper: aerial(7, 1),
  "bumper:1": aerial(4, 0.85),
  "bumper:2": aerial(7, 1),
  "bumper:3": aerial(9, 1.15),
  // rubber on a parapet, and a low string answering
  sling: {
    v: 0.82, dyn: 0.35, chord: true, vary: 60, gap: 0.04,
    play: [m("thump", 0.8, 0, 1.2), m("rubber", 0.7, 0.002, 0.95), m("plastic", 0.26, 0.008), n("upright", 0, 0.42, 0, 0.14)],
  },
  // tuning across the band: a detent, and a scrap of whatever was there
  spinnerTick: { mech: true, vary: 110, gap: 0.018, play: [m("ratchet", 0.9, 0, 1), m("plastic", 0.28, 0.002, 1.1), m("static", 0.22, 0, 1.1, 0.05)] },
  // a channel strip knocked down to nothing
  dropTarget: {
    dyn: 0.35, chord: true, vary: 25,
    play: [m("knock", 0.55, 0, 1.1), m("plastic", 0.75, 0.004, 0.75), m("clack", 0.3, 0.05, 1.1), n("epiano", 9, 0.34, 0.006, 0.2)],
  },
  // all three down, and the desk slides them up again on a chord
  bank: {
    v: 0.74, rev: 0.18, duck: [0.6, 0.7],
    play: [m("thump", 0.7), m("ratchet", 0.3, 0.02, 1.2), m("ratchet", 0.3, 0.08, 1.35), m("ratchet", 0.3, 0.14, 1.5), ...run("epiano", [0, 2, 4, 6], 0.07, 0.42), ...chord("brass", [6, 8, 11], 0.3, 0.3, 0.3)],
  },
  bankReset: { mech: true, play: [m("thump", 0.65), m("plastic", 0.5, 0.03, 0.8), m("plastic", 0.45, 0.07, 0.9), m("plastic", 0.4, 0.11, 1), m("clack", 0.3, 0.15, 0.9)] },
  rollover: { v: 0.72, dyn: 0, chord: true, vary: 8, rev: 0.12, play: [m("plastic", 0.3), n("epiano", 14, 0.34, 0.004, 0.16)] },
  // W, A, V, E: the letters hum up out of the set
  letter: { v: 0.85, chord: true, rev: 0.2, play: [m("plastic", 0.24), n("vibes", 11, 0.4, 0, 0.2), n("vibes", 13, 0.42, 0.075, 0.4), n("glass", 18, 0.14, 0.08, 0.35)] },

  // ── plunger and roof ──
  // up the fire escape
  launch: {
    mech: true, dyn: 0.5,
    play: [m("thump", 1), m("spring", 0.45, 0.004), m("clang", 0.16, 0.03, 1.5, 0.12), m("tink", 0.2, 0.09, 0.7), m("tink", 0.16, 0.15, 0.8), m("tink", 0.12, 0.2, 0.9), m("whoosh", 0.26, 0.04, 1.2)],
  },
  scoop: phone,
  "scoop:phone": phone,
  // a jack into the board: the click, the line opening, the caller's tone
  "scoop:switchboard": {
    rev: 0.08,
    play: [m("clack", 0.85), m("plastic", 0.6, 0.018, 1.3), m("thump", 0.5, 0.02, 1.3), m("zap", 0.12, 0.03, 1.5, 0.08), m("static", 0.16, 0.05, 1, 0.16), n("epiano", 4, 0.34, 0.07, 0.12), n("epiano", 8, 0.34, 0.16, 0.3)],
  },
  // on the hold line: the board lights and the line goes warm
  lock: {
    v: 0.52, rev: 0.15, duck: [0.55, 0.9],
    play: [m("clack", 0.9, 0, 0.8), m("plastic", 0.7, 0.02), m("thump", 0.9), ...chord("epiano", [0, 2, 4, 6, 8], 0.3, 0.06, 0.6), ...ring(0.26, 0.2), n("upright", 0, 0.5, 0.06, 0.4)],
  },
  // the phone back on its cradle, the door on its bar
  "kickout:phone": { mech: true, vary: 30, play: [m("thump", 1), m("coil", 0.45, 0.002), m("clack", 0.5, 0.02, 0.8), m("plastic", 0.4, 0.05, 0.7)] },
  "kickout:sidedoor": { mech: true, vary: 30, play: [m("thump", 1), m("knock", 0.6, 0.004, 0.7), m("creak", 0.14, 0.03, 1.5, 0.2), m("whoosh", 0.18, 0.02, 1.4)] },
  // the generator coughs the ball back up the lane
  kickback: {
    v: 0.66, rev: 0.12,
    play: [m("whump", 1, 0, 0.9), m("thump", 1), m("motor", 0.6, 0.02, 1.2, 0.5), m("zap", 0.22, 0.03, 0.7), m("knock", 0.5, 0.12, 0.7), m("knock", 0.4, 0.22, 0.75), n("upright", 0, 0.5, 0.02, 0.3, 5)],
  },
  // out of the side door and down the back stairs
  tunnel: {
    rev: 0.3,
    play: [m("creak", 0.24, 0, 1.3, 0.2), m("knock", 0.55, 0.1, 0.8), m("rumble", 0.35, 0.1, 1.1, 0.6), ...[0.24, 0.35, 0.46, 0.57].map((t, k) => m("knock", 0.36 - k * 0.05, t, 0.95 - k * 0.06)), n("vibes", 7, 0.24, 0.1, 0.5, -5)],
  },
  // the platter turning over, and the needle down on it
  disc: { gap: 1, play: [m("clack", 0.35, 0, 0.8), m("rumble", 0.5, 0.02, 0.7, 1.2), m("motor", 0.16, 0.02, 0.6, 1.2), m("static", 0.16, 0.08, 0.8, 0.5)] },
  // on to the aerial: a signal climbing the wire
  rampEnter: { v: 0.58, gap: 0.3, rev: 0.25, play: [m("tink", 0.45, 0, 0.8), m("spring", 0.1, 0.01, 1.4, 0.2), ...run("epiano", [4, 6, 8, 11], 0.055, 0.38), m("static", 0.1, 0, 1.4, 0.25)] },
  // off the top with nothing tuned in: it goes out, and not very far
  rampComplete: { rev: 0.35, play: [m("tink", 0.3), n("vibes", 11, 0.4, 0, 0.2), n("vibes", 13, 0.34, 0.09, 0.2), n("vibes", 11, 0.2, 0.3, 0.2), n("vibes", 13, 0.16, 0.39, 0.5)] },
  // SIGNAL BOOST: the same signal with the power behind it
  awardBig: {
    v: 0.64, rev: 0.3, duck: [0.5, 1.1],
    play: [m("whump", 0.7), m("zap", 0.24, 0, 0.8), m("riser", 0.2, 0, 2.6), ...run("vibes", [4, 6, 8, 11, 13], 0.055, 0.44), ...chord("brass", [6, 8, 11], 0.32, 0.28, 0.5), n("upright", 0, 0.5, 0.28, 0.5), ...run("bell", [11, 13], 0.12, 0.26, 0.42)],
  },

  // ── progress ──
  award: { v: 0.66, rev: 0.2, play: [m("clack", 0.2), ...run("epiano", [4, 8], 0.08, 0.44), n("vibes", 11, 0.4, 0.16, 0.5)] },
  // once round the roofs: every sweep starts a step higher
  combo: { rise: [7, 10], rev: 0.18, play: [m("whoosh", 0.16, 0, 1.6), ...run("brass", [0, 2], 0.07, 0.34), n("vibes", 11, 0.4, 0.07, 0.35)] },
  // TUNED IN: the static clears and there is a station under it
  lit: { v: 0.72, rev: 0.25, duck: [0.55, 1], play: [m("static", 0.36, 0, 1.5, 0.2), ...run("epiano", CALL, 0.08, 0.42, 0.12), ...chord("glass", [4, 8], 0.16, 0.42, 0.7)] },
  // another hour gone: the kitchen clock, then the chord a third brighter
  multiplier: {
    v: 0.5, rev: 0.25, duck: [0.5, 1],
    play: [m("ratchet", 0.5, 0, 0.8), m("ratchet", 0.5, 0.11, 0.9), n("bell", 11, 0.5, 0.22, 0.9), n("vibes", 4, 0.4, 0.22, 0.8), ...chord("epiano", [6, 8, 9, 11], 0.3, 0.22, 0.6), ...chord("brass", [6, 9, 11], 0.26, 0.24, 0.35), n("upright", 0, 0.5, 0.22, 0.5)],
  },
  // NIGHT OWLS: two of them, and the town lights coming on
  skillShot: {
    v: 0.76, rev: 0.35, duck: [0.4, 1.5],
    play: [n("flute", 2, 0.5, 0, 0.16), n("flute", 2, 0.5, 0.24, 0.1), n("flute", 2, 0.55, 0.36, 0.34, -2), n("flute", 4, 0.3, 0.62, 0.3, -2), ...run("vibes", [4, 6, 8, 11, 13, 15], 0.06, 0.4, 0.5), ...chord("brass", [6, 8, 11], 0.28, 0.86, 0.5), m("crash", 0.28, 0.86)],
  },
  bonusTick: { v: 0.85, rise: [15, 0.6], gap: 0.03, play: [m("plastic", 0.28), n("epiano", 4, 0.42, 0, 0.1)] },

  // ── the show ──
  // REQUEST SHOW: the needle goes down
  modeStart: {
    v: 0.5, rev: 0.2, duck: [0.3, 1.1],
    play: [m("clack", 0.6, 0, 0.75), m("static", 0.5, 0.06, 0.9, 0.4), m("thump", 0.8, 0.06, 0.8), ...run("epiano", [0, 2, 4, 6], 0.1, 0.44, 0.24), ...run("vibes", [4, 6, 8, 11], 0.1, 0.4, 0.29), n("upright", 0, 0.6, 0.24, 0.3), n("upright", 4, 0.6, 0.54, 0.3)],
  },
  // cued: the right side of the record
  hit: { v: 0.72, rev: 0.15, play: [m("clack", 0.4, 0, 0.9), n("bell", 8, 0.42, 0, 0.12), n("bell", 11, 0.46, 0.08, 0.4), ...chord("epiano", [6, 9], 0.3, 0.08, 0.35)] },
  // the wrong side, or somebody reaching for the dial
  miss: { play: [m("creak", 0.4, 0, 2.2, 0.1), m("static", 0.5, 0.03, 1.4, 0.2), n("square", 3, 0.42, 0.02, 0.1, -2), n("square", 1, 0.42, 0.14, 0.24, -5)] },
  tick: { v: 0.8, play: [m("ratchet", 0.55, 0, 0.9), n("epiano", 11, 0.4, 0, 0.09)] },
  // the record ends and runs round in the last groove
  modeEnd: { v: 0.76, rev: 0.25, duck: [0.5, 1], play: [...run("epiano", [11, 9, 8, 6, 4], 0.09, 0.4), n("upright", 0, 0.5, 0.45, 0.5), m("static", 0.24, 0.5, 0.8, 0.3), m("clack", 0.3, 0.8, 0.8)] },
  // ON AIR: the sign flickers, flickers, and stays on
  multiballStart: {
    rev: 0.25, duck: [0.15, 1.7],
    play: [
      m("zap", 0.5, 0, 1.3, 0.07), m("coil", 0.6), m("zap", 0.55, 0.19, 1.2, 0.09), m("coil", 0.6, 0.19), m("static", 0.4, 0.19, 1, 0.2),
      m("whump", 1, 0.48), m("crash", 0.55, 0.48), n("orchHit", 0, 0.9, 0.48), ...chord("brass", [0, 4, 7, 11], 0.38, 0.48, 0.22), ...chord("brass", [6, 9, 11, 13], 0.42, 0.78, 0.8),
      n("timpani", 0, 0.9, 0.48), n("timpani", 0, 0.9, 0.78), m("riser", 0.3, 0, 2.6),
    ],
  },
  // THE DAWN CHORUS: an open fifth with the light coming through it, and birds
  wizardStart: {
    rev: 0.4, duck: [0.12, 2.6],
    play: [
      n("timpani", 0, 1), m("whump", 0.9, 0, 0.8), m("riser", 0.4, 0, 1.6), ...[0.2, 0.3, 0.4, 0.5, 0.6].map((t, k) => n("timpani", 0, 0.3 + k * 0.1, t)),
      ...chord("choir", [0, 4, 7, 8, 11], 0.34, 0.05, 2), ...chord("strings", [7, 11, 14], 0.3, 0.3, 1.8), ...chord("brass", [0, 4, 7, 11], 0.34, 0.75, 1.1), m("crash", 0.6, 0.75), n("orchHit", 0, 0.8, 0.75),
      ...run("flute", [18, 19, 18, 21, 19], 0.07, 0.24, 1.05, 0.06), ...run("flute", [22, 21, 22], 0.08, 0.2, 1.6, 0.07),
    ],
  },
  // the stingers carry the tune of these two; this is the floor under them
  jackpot: {
    rev: 0.25, duck: [0.3, 1.7],
    play: [m("whump", 0.8), m("crash", 0.45), m("thump", 1), n("timpani", 0, 0.6)],
    sting: "jackpot",
    tune: [...chord("brass", [6, 8, 11], 0.36, 0.14, 0.14), ...chord("brass", [7, 9, 11, 13], 0.4, 0.34, 0.6), ...run("vibes", [4, 6, 8, 11, 13, 15], 0.055, 0.42, 0.36)],
  },
  superJackpot: {
    rev: 0.3, duck: [0.2, 2.1],
    play: [m("zap", 0.3, 0, 0.9), m("whump", 1), m("crash", 0.6), n("timpani", 0, 0.9), m("riser", 0.4, 0, 2.2), n("timpani", 0, 1, 0.9), m("crash", 0.5, 0.9)],
    sting: "super",
    tune: [
      ...run("epiano", [0, 2, 4, 6], 0.06, 0.44), ...run("vibes", [8, 11, 13, 15], 0.06, 0.44, 0.24), ...chord("brass", [0, 4, 7], 0.36, 0.3, 0.14),
      ...chord("brass", [2, 6, 9], 0.38, 0.55, 0.14), ...chord("brass", [4, 7, 11, 14], 0.42, 0.9, 1), ...run("bell", [7, 11, 14, 18], 0.07, 0.36, 0.92),
    ],
  },

  // ── trouble ──
  // dead air: the carrier with nothing on it, hunting
  warning: { v: 1.35, rev: 0.1, duck: [0.3, 1.3], play: [m("static", 0.95, 0, 1, 0.5), m("static", 0.65, 0.42, 0.7, 0.45), n("square", 11, 0.2, 0.08, 0.34, 3), n("square", 11, 0.18, 0.5, 0.36, -4)] },
  // somebody tunes away
  drain: { v: 0.82, rev: 0.2, duck: [0.4, 1.2], play: [m("whump", 0.65), m("static", 0.3, 0.02, 0.9, 0.35), ...run("epiano", [9, 8, 6, 4, 2, 1], 0.085, 0.42, 0.04), n("upright", 0, 0.55, 0.56, 0.5)] },
  ballLost: {
    rev: 0.2, duck: [0.35, 1.9],
    play: [m("static", 0.22, 0, 0.9, 0.3)],
    sting: "lost",
    tune: [...run("epiano", [9, 8, 6, 4], 0.16, 0.3), ...chord("epiano", [0, 2, 4, 5], 0.17, 0.66, 0.9), n("upright", 0, 0.4, 0.66, 0.8)],
  },
  // needle across the record, then the carrier falling off the air
  tilt: {
    duck: [0.04, 2.2],
    play: [m("creak", 0.7, 0, 2.6, 0.14), m("zap", 0.6, 0.02, 0.5), m("static", 1, 0, 2.2, 0.16), m("knock", 0.9, 0.17, 0.7), m("whump", 0.7, 0.17, 0.8), n("square", 14, 0.34, 0.25, 0.9, -24), m("static", 0.5, 0.3, 0.8, 0.5), m("clack", 0.6, 1.16, 0.7)],
  },

  // ── the cabinet's own controls: the desk ──
  initialsTick: { v: 0.78, vary: 10, play: [m("ratchet", 0.35, 0, 1.2), n("epiano", 7, 0.32, 0, 0.09)] },
  initialsConfirm: { v: 0.72, rev: 0.15, play: [m("clack", 0.5, 0, 0.85), n("epiano", 7, 0.42, 0, 0.12), n("vibes", 11, 0.42, 0.07, 0.35)] },
  menuMove: { v: 0.75, vary: 10, play: [m("ratchet", 0.4, 0, 1.1), n("epiano", 9, 0.3, 0, 0.09)] },
  menuConfirm: { v: 0.6, rev: 0.15, play: [m("clack", 0.5, 0, 0.8), ...chord("epiano", [0, 4, 6, 8], 0.3, 0, 0.35), n("vibes", 11, 0.36, 0.07, 0.4)] },
};

export default palette;
