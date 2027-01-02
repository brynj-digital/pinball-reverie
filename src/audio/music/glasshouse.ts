import type { Song } from "../notation";

/**
 * GLASSHOUSE: "Nocturne for the Night Shift". F sharp minor, 116 bpm, in
 * three. The verse and chorus tunes are the table's own from its first chip
 * version, which had to fake the waltz in bars of four; everything round them
 * is new.
 *
 * Two moths. The first is the verse tune: a rocking third, two slow wingbeats
 * to the bar, then a flutter and a fall (F#, A, F# E F# C#). The second is the
 * chorus tune, which turns three to the bar (A, F# A C#). They take turns all
 * the way through the piece, and only in the last chorus do they fly together:
 * the verse tune is the horn line under the chorus.
 *
 * The swarm keeps the same bars but beats them in four groups of three, so the
 * waltz breaks into running triplets without the tunes having to change. The
 * century bloom sets the verse tune in F sharp major and ends on the long way
 * home through every chord of the key. The flutter that always dipped in the
 * minor turns upward there, for the first time.
 */
const song: Song = {
  title: "Nocturne for the Night Shift",
  bpm: 116,
  steps: 12,
  beat: 4,
  swing: 0.1,
  key: { tonic: 54, scale: [0, 2, 3, 5, 7, 8, 10] },
  chords: {
    "F#m9": "E3 A3 C#4 G#4",
    "F#m7": "F#3 A3 C#4 E4",
    "F#m": "F#3 A3 C#4 F#4",
    "F#m7/A": "E3 A3 C#4 F#4",
    "F#m11": "E3 A3 B3 F#4",
    Dmaj9: "F#3 A3 C#4 E4",
    D: "F#3 A3 D4 F#4",
    D69: "F#3 A3 B3 E4",
    Bm11: "D3 A3 E4 F#4",
    Bm7: "F#3 A3 B3 D4",
    B7: "A3 B3 D#4 F#4",
    "B/F#": "F#3 B3 D#4 F#4",
    E: "E3 G#3 B3 E4",
    E6: "E3 G#3 B3 C#4",
    E7: "E3 G#3 B3 D4",
    "E7/G#": "E3 G#3 B3 D4",
    "E/G#": "G#3 B3 E4 G#4",
    "E/D": "E3 G#3 B3 E4",
    "A/C#": "E3 A3 C#4 E4",
    "A/E": "E3 A3 C#4 E4",
    A69: "E3 B3 C#4 F#4",
    "A7/C#": "E3 G3 A3 C#4",
    "C#m7": "E3 G#3 B3 C#4",
    "G#m7b5": "F#3 G#3 B3 D4",
    "C#7sus": "F#3 G#3 B3 C#4",
    "C#7": "F3 G#3 B3 C#4",
    "C#7/E#": "F3 G#3 B3 C#4",
    "G/F#": "G3 B3 D4 G4",
    Gmaj9: "B3 D4 F#4 A4",
    // the century bloom, in the major
    "F#": "F#3 A#3 C#4 F#4",
    "F#add9": "F#3 A#3 C#4 G#4",
    "F#/A#": "F#3 A#3 C#4 F#4",
    "F#/C#": "F#3 A#3 C#4 F#4",
    Bmaj7: "F#3 B3 D#4 A#4",
    B: "F#3 B3 D#4 F#4",
    "D#m7": "F#3 A#3 C#4 D#4",
    "C#/E#": "G#3 C#4 F4 G#4",
    "C#/B": "G#3 C#4 F4 G#4",
    "A#m7": "F3 G#3 A#3 C#4",
    "G#m7": "F#3 G#3 B3 D#4",
  },
  echo: { steps: 4, feedback: 0.34, tone: 3800 },
  reverb: { secs: 1.5, tone: 6000 },
  gain: 0.62,
  tracks: {
    kick: { i: "kick", v: 0.54, drum: true },
    kick2: { i: "kickTight", v: 0.56, drum: true },
    snare: { i: "snare", v: 0.62, drum: true, rev: 0.16 },
    brush: { i: "snareSoft", v: 0.75, drum: true, rev: 0.12, pan: 0.1 },
    clap: { i: "clap", v: 0.5, drum: true, rev: 0.2, pan: -0.12 },
    rim: { i: "rim", v: 0.55, drum: true, rev: 0.25, pan: -0.3 },
    hat: { i: "hat", v: 0.95, drum: true, pan: 0.35 },
    open: { i: "hatOpen", v: 0.66, drum: true, pan: 0.35 },
    ride: { i: "ride", v: 0.62, drum: true, pan: -0.45 },
    crash: { i: "crash", v: 0.55, drum: true, pan: 0.15, rev: 0.1 },
    shaker: { i: "shaker", v: 0.8, drum: true, pan: -0.5 },
    tom: { i: "tom", v: 0.5, drum: true, n: 48, rev: 0.15 },
    riser: { i: "riser", v: 0.36, drum: true, rev: 0.2 },
    timp: { i: "timpani", v: 0.68, rev: 0.25, ring: true },
    bass: { i: "pizzBass", v: 0.5 },
    sub: { i: "sub", v: 0.2 },
    drive: { i: "synthBass", v: 0.46 },
    pizz: { i: "pizz", v: 0.58, pan: -0.3, rev: 0.22 },
    pluck: { i: "pizz", v: 0.64, pan: 0.45, rev: 0.25, echo: 0.2 },
    harp: { i: "harp", v: 0.48, pan: -0.55, echo: 0.2, rev: 0.2 },
    pad: { i: "strings", v: 0.28, rev: 0.3 },
    air: { i: "glass", v: 0.26, rev: 0.35 },
    choir: { i: "choir", v: 0.27, rev: 0.35 },
    cello: { i: "strings", v: 0.42, pan: -0.2, rev: 0.25 },
    high: { i: "strings", v: 0.24, pan: 0.25, rev: 0.35 },
    box: { i: "musicBox", v: 0.82, echo: 0.28, rev: 0.25, ring: true },
    drops: { i: "musicBox", v: 0.6, pan: 0.5, echo: 0.45, rev: 0.4, ring: true },
    lead: { i: "flute", v: 0.46, pan: 0.05, echo: 0.22, rev: 0.25 },
    moth: { i: "square", v: 0.38, pan: 0.35, echo: 0.28, rev: 0.2 },
    solo: { i: "square", v: 0.68, pan: -0.05, echo: 0.3, rev: 0.18 },
    vibes: { i: "vibes", v: 0.42, pan: 0.2, echo: 0.25, rev: 0.3 },
    bell: { i: "bell", v: 0.25, pan: 0.2, echo: 0.3, rev: 0.25, ring: true },
    horn: { i: "brass", v: 0.5, pan: -0.35, rev: 0.25 },
    chip: { i: "pulse", v: 0.17, pan: 0.5, echo: 0.3 },
    brass: { i: "brass", v: 0.34, pan: 0.4, rev: 0.2 },
    // layers that arrive as moths are gathered and blooms open
    second: { i: "flute", v: 0.36, pan: -0.4, echo: 0.25, rev: 0.3, from: 0.15 },
    wings: { i: "shaker", v: 0.7, drum: true, pan: 0.55, from: 0.3 },
    toms: { i: "tom", v: 0.4, drum: true, n: 48, pan: -0.2, rev: 0.2, from: 0.45 },
    arp: { i: "pulse", v: 0.15, pan: -0.55, echo: 0.3, from: 0.6 },
    glow: { i: "choir", v: 0.16, rev: 0.4, from: 0.8 },
  },

  sections: {
    // ── at the plunger: the clockwork is wound, the tune keeps asking ──
    ready: {
      bars: 8,
      chords: "F#m11 | Dmaj9 | Bm11 | C#7sus | F#m11 | Dmaj9 | G#m7b5 | C#7",
      parts: {
        rim: "(....o...o...)7 ....o...o.oo",
        shaker: "(............)4 (o.x.o.x.o.x.)3 o.x.o.x.oxox",
        kick: "(x...........)4 (x.......o...)3 x.....x...x.",
        pizz: "@(....x...x...)4 (....x...x.o.)3 ....x.x.x.xx",
        bass: `F#1:6 r | D2:6 r | B1:6 r | C#2:6 r | F#1:6 r:2 C#2:2 E2 | D2:6 r:2 A1:2 C#2 | G#1:6 r:2 B1:2 D2 | C#2:4 G#1:2 F1 G#1 C#2`,
        air: "@x-----------",
        box: "F#5:6 A5 | r:12 | D5:6 F#5 | r:12 | F#5:6 A5 | C#6:4 r:8 | D5:6 F#5 | G#5:4 r:8",
        drops: "r:12 | r:2 F#6:2 r:2 C#6:2 r:4 | r:12 | r:2 C#6:2 r:2 G#5:2 r:4 | r:12 | r:6 F#6:1 G#6 F#6 C#6 r:2 | r:12 | r:6 G#6:1 B6 G#6 F6 r:2",
      },
    },

    // ── A: the first moth, and the house asleep round it ──
    house: {
      bars: 8,
      v: 0.9,
      chords: "F#m11 | Dmaj9 | Bm11 | E7/G# | F#m7/A | Dmaj9 | C#7 | C#7/E#",
      parts: {
        kick: "x........... x.........x. x........... x.....o...x. x........... x.........x. x.....x..... x.........x.",
        brush: "(....o...x... ....o...x..o)3 ....o...x... ....x..oxoxx",
        hat: "(..x...x...x. ..x...x.o.x.)3 ..x...x...x. ..x...x.....",
        open: "(............)7 ..........x.",
        bass: `F#1:6 C#2:2 E2:4 | D2:6 A1:2 C#2 r | B1:6 F#1:2 A1:4 | G#1:6 B1:2 E2 r
          | A1:6 C#2:2 E2:4 | D2:6 F#2:2 E2 r | C#2:4 r:2 G#1:2 B1:4 | F1:4 r:2 G#1:2 B1 r`,
        pizz: "@(....x...x... ....x...x.o.)3 ....x...x... ....x.o.x...",
        air: "@x-----------",
        pluck: "r:12 | r:8 C#6:1 D6 C#6 A5 | r:12 | r:8 B5:1 C#6 B5 G#5 | r:12 | r:12 | r:12 | r:4 C#5:2 F5 G#5 B5",
        box: `F#5:6 A5 | F#5:2 E5 F#5 C#5:4 r:2 | D5:6 F#5 | D5:2 C#5 D5 B4:4 r:2
          | F#5:6 A5 | C#6:6 A5:2 F#5:4 | F5:6 C#5:4 B4:2 | C#5:4 r:8`,
        second: `r:4 C#5:4 E5 | r:6 A5:4 F#5:2 | r:4 B4:4 A4 | r:6 G#5:4 E5:2
          | r:4 C#5:4 E5 | r:6 E5:2 C#5 A4 | r:4 G#4:4 C#5 | r:6 B5:2 G#5 F5`,
        arp: "@a...a.a...a.",
        glow: "@x-----------",
      },
    },
    // the same tune, turning upward, with the harp awake
    house2: {
      bars: 8,
      v: 0.95,
      chords: "F#m11 | Dmaj9 | Bm7 | E7/G# | D69 | A/C# | G#m7b5 | C#7",
      parts: {
        crash: "x........... (............)7",
        kick: "(x.........x. x.....x.....)3 x.........x. x...x...x.x.",
        brush: "(....o...x..o ....o.o.x.oo)3 ....o...x..o ............",
        snare: "(............)7 ....o.x.xxxX",
        rim: "(....x....... ....x.....x.)3 ....x....... ............",
        hat: "(x.o.x.o.x.oo x.o.x.o.x.o.)4",
        open: "(............ ..........x.)3 (............)2",
        bass: `F#1:4 r:2 C#2:2 E2 F#2 | D2:4 r:2 A1:2 F#1 r | B1:4 r:2 F#1:2 B1 D2 | G#1:4 r:2 B1:2 E2 r
          | D2:4 r:2 F#2:2 E2 D2 | C#2:4 r:2 A1:2 E2 r | G#1:4 r:2 B1:2 D2 F#2 | C#2:2 r G#1 r B1 r`,
        pizz: "@(....x...x.x. ....x.x.x...)3 ....x...x.x. x...x.x.....",
        harp: "@(0.2.4.6.5.3. 7.5.3.2.3.5.)4",
        pad: "@x-----------",
        cello: "C#4:12 | C#4:8 A3:4 | F#3:12 | G#3:8 B3:4 | A3:12 | E3:8 A3:4 | B3:12 | B3:6 F3",
        box: `F#5:6 A5 | F#5:2 G#5 A5 C#6:4 r:2 | B5:6 A5 | F#5:2 G#5 F#5 E5:4 r:2
          | D6:6 C#6 | A5:2 B5 A5 E5:4 r:2 | D5:4 F#5 B5 | G#5:4 r:8`,
        pluck: "r:12 | r:12 | r:12 | r:8 G#5:1 A5 G#5 E5 | r:12 | r:8 E5:1 F#5 E5 C#5 | r:12 | r:4 G#5:1 B5 C#6 F6 C#6 B5 G#5 F5",
        second: `r:4 E5:4 C#5 | r:6 E6:4 C#6:2 | r:4 D5:4 F#5 | r:6 B5:4 G#5:2
          | r:4 A5:4 F#5 | r:6 C#6:4 A5:2 | r:12 | r:4 C#6:2 B5 G#5 B5`,
        wings: "xooxxooxxoxo",
        toms: "(............)3 ......h.m.l. (............)3 ........hhml",
        arp: "@a...a.a...a.",
        glow: "@x-----------",
      },
    },

    // ── B: in flower. The second moth, three to the bar ──
    flower: {
      bars: 8,
      chords: "F#m7 | A/C# | Dmaj9 | E | F#m7 | D69 | Bm11 | C#7sus C#7",
      parts: {
        crash: "x........... (............)7",
        kick: "(x.....x..... x.....x...x.)3 x.....x..... x.....x.x.x.",
        snare: "(........x... ....o...x..o)3 ........x... ....x..oxxxX",
        clap: "........x...",
        hat: "(x.xox.xox.xo)7 x.xox.x.x.x.",
        open: "(............ ..........x.)3 (............)2",
        bass: `F#1:4 r:2 F#2:2 E2 C#2 | C#2:4 r:2 A1:2 C#2 r | D2:4 r:2 D2:2 F#2 A2 | E2:4 r:2 B1:2 G#1 r
          | F#1:4 r:2 F#2:2 E2 C#2 | D2:4 r:2 A1:2 D2 r | B1:4 r:2 F#2:2 D2 B1 | C#2:4 r:2 F1:2 G#1 r`,
        sub: "F#1:10 r:2 | C#2:10 r:2 | D2:10 r:2 | E1:10 r:2 | F#1:10 r:2 | D2:10 r:2 | B1:10 r:2 | C#2:6 F1:4 r:2",
        pizz: "@....x.x.x.x.",
        pad: "@x-----------",
        harp: "@(7.6.5.4.5.6.)6 (4.5.6.7.6.5.)2",
        box: `A5:4 F#5:2 A5 C#6:4 | A5:2 F#5 E5:4 r | A5:4 F#5:2 A5 C#6:4 | B5:4 G#5:2 A5 B5:4
          | C#6:4 B5:2 C#6 E6:4 | D6:4 C#6:2 A5:4 r:2 | D5:4 F#5:2 A5 B5:4 | G#5:4 F#5:2 F5 r:4`,
        lead: `A5:4 F#5:2 A5 C#6:4~ | A5:2 F#5 E5:4 r | A5:4 F#5:2 A5 C#6:4~ | B5:4 G#5:2 A5 B5:4
          | C#6:4 B5:2 C#6 E6:4~ | D6:4 C#6:2 A5:4 r:2 | D5:4 F#5:2 A5 B5:4~ | G#5:4 F#5:2 F5 r:4`,
        moth: `r:12 | r:7 A5:1 B5 A5 E5 C#5 | r:12 | r:12 | A5:12~ | F#5:6~ r:3 F#5:1 G#5 A5 | r:12 | r:8 B5:1 C#6 B5 G#5`,
        second: `C#5:12 | r:12 | F#5:12 | E5:12 | r:12 | r:12 | r:4 D6:4 F#6 | r:12`,
        wings: "xooxxooxxoxo",
        toms: "(............ ......h...m.)3 ............ ......h.m.l.",
        arp: "@a...a.a...a.",
        glow: "@x-----------",
      },
    },
    flower2: {
      bars: 8,
      chords: "F#m7 | A/C# | D69 | E | A/C# | D69 | Bm11 C#m7 | F#m9",
      parts: {
        kick: "(x.....x..... x.....x...x.)3 x.....x..... x...........",
        snare: "(........x... ....o...x..o)3 ........x..o x...x...x...",
        clap: "(........x...)7 ............",
        hat: "(x.xox.xox.xo)7 x...........",
        open: "(............ ..........x.)4",
        ride: "(x...x.x.x...)7 x...........",
        bass: `F#1:4 r:2 F#2:2 A2 F#2 | C#2:4 r:2 E2:2 A1 r | D2:4 r:2 A1:2 D2 F#2 | E2:4 r:2 G#1:2 B1 r
          | C#2:4 r:2 E2:2 A2 E2 | D2:4 r:2 F#2:2 A1 r | B1:4 r:2 C#2:2 G#1 C#2 | F#1:4 r:8`,
        sub: "F#1:10 r:2 | C#2:10 r:2 | D2:10 r:2 | E1:10 r:2 | C#2:10 r:2 | D2:10 r:2 | B1:6 C#2:4 r:2 | F#1:8 r:4",
        pizz: "@(....x..xx.x. ....x.x.x.xx)3 ....x..xx.x. x...........",
        pad: "@x-----------",
        high: "C#5:12 | C#5:12 | D5:12 | B4:12 | E5:12 | F#5:12 | D5:6 E5 | C#5:12",
        harp: "@(4.5.7.5.6.7. 7.6.5.4.5.6.)3 4.5.7.5.6.7. 0.1.2.3.5.7.",
        // the first moth, looking in: its flutter, in the long notes of the tune
        box: `v60 r:8 F#6:1 E6 F#6 C#6 | r:12 | r:8 F#6:1 E6 F#6 B5 | r:8 G#6:1 F#6 G#6 E6
          | r:8 C#6:1 B5 C#6 A5 | r:8 F#6:1 E6 F#6 D6 | r:12 | v100 C#6:4 r:8`,
        lead: `v155 A5:4 F#5:2 A5 C#6:4~ | A5:2 F#5 E5:4 r | A5:4 F#5:2 A5 D6:4~ | C#6:4 B5:2 A5 B5:4
          | C#6:4 B5:2 C#6 E6:4~ | D6:4 C#6:2 B5 A5:4 | F#5:4 E5:2 C#5 B4 C#5 | F#5:8~ r:4`,
        moth: `C#5:12~ | r:6 C#6:1 D6 C#6 A5 E5:2 | F#5:12~ | E5:8~ r:4 | A5:12~ | F#5:12~ | D5:6 G#4 | r:4 C#5:1 E5 G#5 C#6 E6 C#6 G#5 E5`,
        second: `r:4 E5:4 A5 | r:12 | r:4 B5:4 A5 | r:4 E6:4 G#5 | r:12 | r:12 | r:12 | r:12`,
        wings: "xooxxooxxoxo",
        toms: "(............ ......h...m.)3 ............ ............",
        arp: "@(a...a.a...a.)7 ............",
        glow: "@x-----------",
      },
    },

    // ── condensation: nothing but the glass letting go of its water ──
    drips: {
      bars: 8,
      v: 0.8,
      chords: "F#m9 | F#m11 | Dmaj9 | Dmaj9 | Bm11 | G#m7b5 | C#7sus | C#7",
      parts: {
        moth: "v60 r:12 | r:12 | r:12 | r:12 | r:4 F#5:2 A5 B5:4~ | B5:4~ G#5:2 F#5 D5:4 | C#5:8~ r:4 | r:12",
        air: "@x-----------",
        // every fifth step, so no drop lands where the last one did
        drops: `r:2 C#6:3 r:2 G#6:3 r:2 | A5:3 r:2 E6:3 r:2 C#6 | r:3 F#6:3 r:2 C#6:3 r:1 | r:1 A5:3 r:2 E6:3 r
          | r:2 F#6:3 r:2 D6:3 r:2 | B5:3 r:2 G#6:3 r:2 D6 | r:3 F#6:3 r:2 C#6:3 r:1 | r:1 B5:3 r:2 G#6:3 r`,
        pluck: "r:12 | r:10 B4:2 | r:12 | r:6 C#5:2 r:4 | r:12 | r:10 D5:2 | r:4 B4:2 r:2 C#5:2 r | G#4:2 B4 C#5 F5 G#5 B5",
        bass: "F#1:10 r:2 | r:12 | D2:10 r:2 | r:8 A1:4 | B1:10 r:2 | G#1:10 r:2 | C#2:4 r:4 C#2:4 | C#2:4 B1 G#1",
        rim: "(x........... ............)3 x...x...x... x.x.x.x.xxxx",
        shaker: "(............)4 (o...o...o...)2 o.o.o.o.o.o. oxoxoxoxoxox",
        kick: "(............)6 x.....x..... x...x...x.x.",
        snare: "(............)7 ....oooxoxxX",
        choir: "r:12 | r:12 | r:12 | r:12 | [Bm11]:12 | [G#m7b5]:12 | [C#7sus]:12 | [C#7]:12",
        riser: "(............)6 x........... ............",
        glow: "@x-----------",
      },
    },

    // ── the vine: a riff that climbs, over the chord the key does not have. The
    // tune goes four to the bar across a band that keeps its three ──
    vine: {
      bars: 8,
      v: 1.02,
      swing: 0,
      chords: "F#m7 | B/F# | F#m7 | B/F# | D69 | E/D | C#m7 | C#7sus C#7",
      parts: {
        crash: "x........... (............)7",
        kick: "(x.....x..... x.....x....x)3 x.....x..... x.....x...xx",
        rim: "(....x...x... ....x...x.x.)4",
        brush: "(....x...x... ....x...x.oo)3 ....x...x... ............",
        snare: "(............)7 ....x...xxxX",
        hat: "(x.x.x.x.x.x.)3 x.x.x.x.xxoo",
        shaker: "..x...x...x.",
        bass: `F#1:4 F#1:3 r:1 E2:2 C#2:2 | F#1:4 F#1:3 r:1 D#2:2 B1:2 | F#1:4 F#1:3 r:1 E2:2 C#2:2 | F#1:4 F#1:3 r:1 B1:2 D#2:2
          | D2:4 D2:3 r:1 A1:2 F#1:2 | D2:4 D2:3 r:1 B1:2 G#1:2 | C#2:4 C#2:3 r:1 G#1:2 E1:2 | C#2:4 C#2:2 r:2 G#1:2 B1:2`,
        pizz: "@....1.2.3.2. ....1.3.2...",
        harp: "r:12 | r:6 F#4:1 B4 D#5 F#5 B5 F#5 | r:12 | r:12 | r:12 | r:6 E4:1 G#4 B4 E5 G#5 B5 | r:12 | r:12",
        cello: "A3:12 | B3:12 | A3:12 | B3:12 | A3:12 | B3:12 | G#3:12 | F#3:6 F3",
        moth: `F#4:3 A4 B4 C#5 | D#5:6~ C#5:3 B4 | r:12 | r:12 | D5:3 F#5 A5 C#6 | B5:6~ A5:3 G#5 | r:12 | r:12`,
        box: `r:12 | r:12 | F#5:3 A5 B5 C#6 | D#6:6 B5:3 r | r:12 | r:12 | E5:3 G#5 B5 C#6 | B5:3 F#5 F5 r`,
        lead: `r:12 | r:12 | F#5:3 A5 B5 C#6 | D#6:6~ B5:3 r | r:12 | r:12 | E5:3 G#5 B5 C#6 | B5:3 F#5 F5 r`,
        second: "r:12 | r:12 | C#5:6 F#5 | F#5:12 | r:12 | r:12 | G#5:6 E5 | C#6:3 B5 G#5 r",
        wings: "xooxxooxxoxo",
        toms: "(........h.m. ........m.l.)4",
        arp: "@a...a...a.a.",
        glow: "@x-----------",
      },
    },

    // ── the second moth alone. Its first bars run down the old swarm's chords ──
    solo: {
      bars: 8,
      v: 1.1,
      swing: 0,
      chords: "F#m7 | E6 | D69 | C#7 | F#m7 | E7 | Dmaj9 | C#7",
      parts: {
        chip: "@..a...a...a.",
        kick: "(x...x.....x. x.....x..x..)3 x...x.....x. x..x..x..x..",
        snare: "(........x..o ....o...x.oo)3 ........x..o ...x..x..xxX",
        hat: "(x.xxx.xxx.xx)7 x..x..x..x..",
        ride: "(x...x...x...)7 ............",
        bass: `F#1:3 r:2 C#2:1 r:2 E2:2 F#2 | E1:3 r:2 B1:1 r:2 G#1:2 B1 | D2:3 r:2 A1:1 r:2 F#1:2 A1 | C#2:3 r:2 G#1:1 r:2 F1:2 G#1
          | F#1:3 r:2 C#2:1 r:2 A1:2 F#2 | E2:3 r:2 B1:1 r:2 G#1:2 E1 | D2:3 r:2 A1:1 r:2 A2:2 F#2 | C#2:3 r:2 B1:1 r:2 G#1:2 F1`,
        pizz: "@....x...x.x.",
        harp: `F#4:1 A4 C#5 F#4 A4 C#5 F#4 A4 C#5 F#4 A4 C#5 | E4:1 G#4 B4 E4 G#4 B4 E4 G#4 B4 E4 G#4 B4
          | D4:1 F#4 A4 D4 F#4 A4 D4 F#4 A4 D4 F#4 A4 | C#4:1 F4 G#4 C#4 F4 G#4 F4 G#4 B4 F4 G#4 B4
          | F#4:1 A4 C#5 F#4 A4 C#5 F#4 A4 C#5 F#4 A4 C#5 | E4:1 G#4 B4 E4 G#4 B4 E4 G#4 B4 E4 G#4 B4
          | F#4:1 A4 C#5 F#4 A4 C#5 E4 F#4 A4 E4 F#4 A4 | C#4:1 F4 G#4 C#4 F4 G#4 F4 G#4 B4 G#4 B4 C#5`,
        pad: "@x-----------",
        solo: `C#5:1 E5 F#5 A5 /C#6:4~ B5:1 A5 F#5 A5 | /B5:6~ G#5:2 E5 r | A5:1 B5 A5 F#5 D5:2 F#5 A5:1 C#6 D6 C#6 | B5:2 G#5 F5 B4:4\\ r:2
          | F#5:1 G#5 A5 F#5 G#5 A5 B5 G#5 A5 B5 C#6 A5 | B5:1 C#6 D6 B5 /E6:6~ D6:2 | C#6:3 A5 F#5 E5 | F5:1 G#5 B5 C#6 B5:2 G#5 F5 r`,
        wings: "xooxooxooxoo",
        toms: "(............ ......h...m.)3 ............ .........hml",
        arp: "@....a...a.a.",
        glow: "@x-----------",
      },
    },
    // and then it finds the open window: up over the sill, with a D sharp in the air
    solo2: {
      bars: 8,
      v: 1.12,
      chords: "D69 | E6 | C#m7 | F#m7 | Bm7 | B7 | C#7sus | A7/C#",
      parts: {
        brass: "@(............ ............)2 (x.......x... ....x.......)2",
        ride: "x...x.oxx.o.",
        crash: "x........... (............)7",
        kick: "(x.......o... x.....x.....)3 x.......o... x...x...x.x.",
        snare: "(....o..x...o ..o.....x..o)3 ....o..x...o ....x.x.xxxX",
        hat: "..o.....x...",
        bass: `D2:4 F#2:3 ?F#2:1 A2:4 | E2:4 B1:3 ?B1:1 G#1:4 | C#2:4 E2:3 ?E2:1 G#1:4 | F#1:4 A1:3 ?A1:1 C#2:4
          | B1:4 D2:3 ?D2:1 F#2:4 | B1:4 D#2:3 ?D#2:1 A1:4 | C#2:4 G#1:3 ?G#1:1 F#1:4 | C#2:4 E2:2 C#2 A1:4`,
        pizz: "@x.......x... ....x.....xx",
        pad: "@x-----------",
        harp: "@(0.2.4.6.5.3.)8",
        high: "F#4:12 | G#4:12 | G#4:12 | A4:12 | B4:12 | B4:12 | B4:12 | A4:12",
        solo: `/D6:6~ B5:1 C#6 D6 C#6 B5:2 | G#5:2 B5 C#6 /E6:4~ r:2 | C#6:1 B5 G#5 B5 /C#6:6~ E6:2 | C#6:2 A5 F#5 E5:4~ r:2
          | D6:1 B5 F#5 D6 B5 F#5 D6 B5 F#5 /F#6:3~ | F#6:3 D#6 C#6:1 B5 A5 F#5 A5:2 | F#5:2 B5 C#6 /F#6:6~ | E6:2 C#6 A5 G5:4\\ r:2`,
        drops: "r:12 | r:10 E6:1 G#6 | r:12 | r:10 C#6:1 E6 | r:12 | r:12 | r:12 | r:10 C#6:1 E6",
        wings: "xooxxooxxoxo",
        toms: "(............ ......h...m.)3 ............ ......hhmmll",
        arp: "@a...a.a...a.",
        glow: "@x-----------",
      },
    },

    // ── the moon comes through: half time, the verse tune at half speed ──
    moon: {
      bars: 8,
      v: 0.82,
      chords: "Dmaj9 | E/D | C#m7 | F#m7 | Bm11 | A/C# | Gmaj9 | C#7sus C#7",
      parts: {
        crash: "x........... (............)7",
        kick: "(x........... ......x.....)3 x........... x.....x...xx",
        brush: "(............ x...........)3 ............ x...........",
        snare: "(............)7 ......oxoxxX",
        ride: "(x...x.o.x... x...x...x.o.)3 x...x.o.x... x...x...x...",
        bass: `D2:8 A1:4 | D2:8 B1:4 | C#2:8 G#1:4 | F#1:8 C#2:4 | B1:8 F#1:4 | C#2:8 E2:4 | G1:8 D2:4 | C#2:4 r:2 F1:4 G#1:2`,
        sub: "D2:12 | D2:12 | C#2:12 | F#1:12 | B1:12 | C#2:12 | G1:12 | C#2:6 F1",
        choir: "@x-----------",
        air: "@x-----------",
        harp: "@(0.1.2.3.4.5. 7.5.4.3.2.1.)4",
        lead: "A5:8~ C#6:4 | B5:6~ G#5:4 r:2 | G#5:8~ B5:4 | A5:6~ E5:4 r:2 | F#5:8~ A5:4 | C#6:6~ E6:4~ r:2 | /D6:6~ B5:4 A5:2 | G#5:6~ F5:4 r:2",
        cello: "A3:12 | B3:12 | G#3:8 B3:4 | A3:12 | F#3:12 | A3:8 C#4:4 | D4:12 | B3:6 G#3",
        drops: "r:12 | r:4 E6:2 G#6 B6 r | r:12 | r:6 A5:2 C#6 E6 | r:12 | r:4 E6:2 A6 C#6 r | r:12 | r:6 B5:1 C#6 F6 G#6 B6:2",
        timp: "D2:12 | r:12 | r:12 | r:12 | B1:12 | r:12 | G2:12 | C#2:6 C#2:1 C#2 C#2 C#2 C#2 C#2",
        riser: "(............)6 x........... ............",
        second: "r:12 | r:4 E6:4 B5 | r:12 | r:4 C#6:4 A5 | r:12 | r:4 E5:4 A5 | F#5:12 | r:12",
        arp: "@a.....a.....",
        glow: "@x-----------",
      },
    },

    // ── both at once: the verse tune in the horn, under the chorus ──
    bloom: {
      bars: 8,
      v: 1.05,
      chords: "Dmaj9 | A/E | F#m7 | E/G# | A69 | D69 | Bm11 | C#7sus C#7",
      parts: {
        crash: "x........... (............)7",
        kick: "(x.....x..... x.....x...x.)3 x.....x..... x.....x.x.x.",
        snare: "(........x..o ....x...x.o.)3 ........x..o ....x.x.xxxX",
        clap: "(........x... ....x...x...)4",
        hat: "x.xox.xox.xo",
        open: "(..........x. ............)4",
        ride: "x...x...x...",
        bass: `D2:4 r:2 D2:2 F#2 A2 | E2:4 r:2 C#2:2 E2 r | F#1:4 r:2 F#2:2 E2 C#2 | G#1:4 r:2 B1:2 E2 r
          | A1:4 r:2 A2:2 F#2 E2 | D2:4 r:2 A1:2 D2 r | B1:4 r:2 F#2:2 D2 B1 | C#2:4 r:2 F1:2 G#1 r`,
        sub: "D2:10 r:2 | E1:10 r:2 | F#1:10 r:2 | G#1:10 r:2 | A1:10 r:2 | D2:10 r:2 | B1:10 r:2 | C#2:6 F1:4 r:2",
        pizz: "@....x.x.x.x.",
        pad: "@x-----------",
        harp: "@012345676543",
        horn: "v125 F#4:6 A4 | F#4:2 E4 F#4 C#4:6 | C#4:6 F#4 | E4:2 D4 E4 B3:6 | E4:6 A4 | A4:2 G#4 A4 E4:6 | D4:6 F#4 | G#4:6 F4",
        moth: `F#4:6 A4 | F#4:2 E4 F#4 C#4:6 | C#4:6 F#4 | E4:2 D4 E4 B3:6 | E4:6 A4 | A4:2 G#4 A4 E4:6 | D4:6 F#4 | G#4:6 F4`,
        bell: `v200 A5:4 F#5:2 A5 C#6:4 | A5:2 F#5 E5:4 r | A5:4 F#5:2 C#6 E6:4 | D6:2 C#6 B5:4 G#5
          | v100 C#6:4 B5:2 C#6 E6:4 | D6:4 C#6:2 A5:4 r:2 | D5:4 F#5:2 A5 B5:4 | G#5:4 F#5:2 F5 r:4`,
        box: `r:12 | r:12 | r:12 | r:12
          | C#6:4 B5:2 C#6 E6:4 | D6:4 C#6:2 A5:4 r:2 | D5:4 F#5:2 A5 B5:4 | G#5:4 F#5:2 F5 r:4`,
        lead: `v150 A5:4 F#5:2 A5 C#6:4~ | A5:2 F#5 E5:4 r | A5:4 F#5:2 C#6 E6:4~ | D6:2 C#6 B5:4 G#5~
          | v100 C#6:4 B5:2 C#6 E6:4~ | D6:4 C#6:2 A5:4 r:2 | D5:4 F#5:2 A5 B5:4~ | G#5:4 F#5:2 F5 r:4`,
        second: "r:12 | r:6 C#6:2 E6 A5 | r:12 | r:12 | r:12 | r:6 F#6:2 D6 A5 | r:12 | r:6 B5:2 C#6 G#5",
        wings: "xooxxooxxoxo",
        toms: "(............ ......h...m.)3 ............ ......h.m.l.",
        arp: "@a...a.a...a.",
        glow: "@x-----------",
      },
    },
    bloom2: {
      bars: 8,
      v: 1.1,
      chords: "Dmaj9 | A/E | F#m7 | E7/G# | A69 | D69 | Bm11 C#m7 | Dmaj9",
      parts: {
        crash: "x........... (............)4 x........... (............)2",
        kick: "(x.....x..... x.....x...x.)3 x.....x..... x...........",
        snare: "(........x..o ....x...x.o.)3 ....x...x.xX x...........",
        clap: "(........x... ....x...x...)3 ........x... ............",
        hat: "(x.xox.xox.xo)7 x...........",
        open: "(..........x. ............)4",
        ride: "(x...x...x...)7 x...x...x...",
        tom: "(............)3 ......h.m.l. (............)2 ......hhmmll ............",
        bass: `D2:4 r:2 D2:2 F#2 A2 | E2:4 r:2 C#2:2 E2 r | F#1:4 r:2 F#2:2 A2 F#2 | G#1:4 r:2 B1:2 D2 r
          | A1:4 r:2 A2:2 F#2 E2 | D2:4 r:2 F#2:2 A2 r | B1:4 r:2 C#2:2 G#1 C#2 | D2:10 r:2`,
        sub: "D2:10 r:2 | E1:10 r:2 | F#1:10 r:2 | G#1:10 r:2 | A1:10 r:2 | D2:10 r:2 | B1:6 C#2:4 r:2 | D2:10 r:2",
        pizz: "@(....x..xx.x. ....x.x.x.xx)3 ....x..xx.x. x...........",
        pad: "@x-----------",
        high: "F#5:12 | E5:12 | E5:12 | D5:12 | E5:12 | F#5:12 | D5:6 E5 | C#5:12",
        harp: "@(012345676543 7.6.5.4.5.6.)3 012345676543 0.1.2.3.5.7.",
        horn: "v125 F#4:6 A4 | F#4:2 E4 F#4 C#4:6 | C#4:6 F#4 | D4:2 E4 D4 B3:6 | E4:6 A4 | F#4:6 A4 | D4:6 E4 | F#4:6 C#4",
        moth: `F#4:6 A4 | F#4:2 E4 F#4 C#4:6 | C#4:6 F#4 | D4:2 E4 D4 B3:6 | E4:6 A4 | F#4:6 A4 | D4:6 E4 | F#4:6 C#4`,
        // the bell alone, the flute a sixth below it; then everyone
        bell: `v380 A5:4 F#5:2 A5 C#6:4 | A5:2 F#5 E5:4 r | A5:4 C#6:2 A5 E6:4 | D6:4 B5:2 G#5 E5:4
          | v100 C#6:4 B5:2 C#6 E6:4 | F#6:6 D6:2 C#6 A5 | F#5:4 E5:2 C#5 B4 C#5 | F#5:8 r:4`,
        lead: `C#5:4 A4:2 C#5 E5:4~ | C#5:2 A4 C#5:4 r | C#5:4 E5:2 C#5 A5:4~ | G#5:4 D5:2 B4 G#4:4
          | C#6:4 B5:2 C#6 E6:4~ | /F#6:6~ D6:2 C#6 A5 | F#5:4 E5:2 C#5 B4 C#5 | F#5:8~ r:4`,
        box: `r:12 | r:12 | r:12 | r:12
          | C#6:4 B5:2 C#6 E6:4 | F#6:6 D6:2 C#6 A5 | F#5:4 E5:2 C#5 B4 C#5 | F#5:8 r:4`,
        wings: "xooxxooxxoxo",
        toms: "(............ ......h...m.)3 (............)2",
        arp: "@(a...a.a...a.)7 ............",
        glow: "@x-----------",
      },
    },
    // the lamps are left swinging: four bars to walk back to the verse
    hush: {
      bars: 4,
      v: 0.86,
      chords: "Bm11 | G#m7b5 | C#7sus | C#7",
      parts: {
        air: "@x-----------",
        kick: "(x...........)3 x.....x...x.",
        brush: "(....o...o...)3 ....o.o.xoxx",
        pizz: "@(....x...x...)3 ....x.x.x...",
        bass: "B1:6 F#1:2 D2:4 | G#1:6 D2:2 B1:4 | C#2:6 G#1:2 F#1:4 | C#2:4 B1:2 G#1 F1 r",
        box: "D5:6 F#5 | D5:2 C#5 D5 B4:4 r:2 | r:12 | r:12",
        drops: "r:12 | r:12 | C#6:2 D6 C#6 G#5:4 r:2 | r:6 F6:1 G#6 B6 G#6 r:2",
        harp: "r:12 | r:12 | r:12 | C#4:1 F4 G#4 B4 C#5 F5 G#5 F5 C#5 B4 G#4 F4",
        glow: "@x-----------",
      },
    },

    // ── LIGHTS OUT: the lamps tick, and one by one stop ticking ──
    lamps: {
      bars: 8,
      swing: 0,
      chords: "F#m | G/F# | F#m | G/F# | Dmaj9 | Bm11 | C#7sus | C#7",
      parts: {
        shaker: "(..o...o...o. ..o...o.o.oo)4",
        kick2: "(x.o.........)4 (x.o...o.....)3 x...x...x.x.",
        rim: "(......x..... ......x...x.)3 ......x..... ......x.x.xx",
        snare: "(............)7 ......oooxxX",
        pizz: "@0.1.0.1.0.1. 0.1.0.1.0... 0.1...1.0... 0.....1..... 0.1.0.1.0.1. 0.1.0.1.0... 0.1...1.0... 0.1.2.3.2.3.",
        pluck: "@.4.5.4.5.4.5 .4.5.4.5...5 .4.....5.... .4.........5 .4.5.4.5.4.5 .4.5.4.5...5 .4.....5.... .4.5.6.7.6.7",
        bass: "F#1:6 A1 | F#1:2 A1 F#1 D2:6 | F#1:6 A1 | F#1:2 A1 F#1 B1:6 | D2:6 F#2 | B1:2 D2 B1 F#1:6 | C#2:6 F#2 | C#2:2 E2 C#2 G#1 F1 r",
        drive: "v55 F#1:12 | F#1:12 | F#1:12 | F#1:12 | D2:12 | B1:12 | C#2:12 | C#2:6 F1",
        timp: "v70 F#2:12 | r:12 | F#2:12 | r:12 | D2:12 | r:12 | C#2:12 | C#2:4 (C#2:1)8",
        air: "@x-----------",
        // the pane to call: on the left, then on the right
        harp: "C#5:1 F#5 A5 C#6 r:8 | r:12 | A4:1 C#5 F#5 A5 r:8 | r:12 | A4:1 C#5 E5 A5 r:8 | r:12 | F#4:1 B4 C#5 G#5 r:8 | r:12",
        drops: "r:12 | D6:1 G6 B6 D7 r:8 | r:12 | B5:1 D6 G6 B6 r:8 | r:12 | D6:1 E6 A6 B6 r:8 | r:12 | F6:1 G#6 B6 C#7 r:8",
        high: "C#5:12 | D5:12 | C#5:12 | B4:12 | A4:12 | B4:12 | C#5:6 B4 | G#4:12",
        riser: "(............)7 x...........",
      },
    },

    // ── THE SWARM: the same bar in four threes, and every moth in the house ──
    swarm: {
      bars: 8,
      bpm: 132,
      swing: 0,
      chords: "F#m7 | E6 | D69 | C#7 | F#m7 | E6 | D69 | C#7",
      parts: {
        sub: "F#1:12 | E1:12 | D2:12 | C#2:12 | F#1:12 | E1:12 | D2:12 | C#2:12",
        crash: "x........... (............)3 x........... (............)3",
        kick2: "(x..x..x..x..)3 x..x..x..x.x (x..x..x..x..)3 x..x..x.xx.x",
        snare: "(...x.....x..)3 ...x.....x.o (...x.....x..)3 ...x.ox.xxxX",
        clap: "...x.....x..",
        hat: "x.xx.xx.xx.x",
        open: "..x..x..x..x",
        tom: "(............)3 ......h.hm.l (............)3 ......hhmmll",
        drive: `F#1:1 F#1 F#2 (r F#1 F#2)2 r E2 C#2 | E1:1 E1 E2 (r E1 E2)2 r D2 B1 | D2:1 D2 A2 (r D2 A2)2 r F#2 E2 | C#2:1 C#2 G#2 (r C#2 G#2)2 r B1 G#1
          | F#1:1 F#1 F#2 (r F#1 F#2)2 r E2 C#2 | E1:1 E1 E2 (r E1 E2)2 r D2 B1 | D2:1 D2 A2 (r D2 A2)2 r F#2 E2 | C#2:1 C#2 G#2 r C#2 F2 r B1 C#2 r G#1 F1`,
        pad: "@x-----------",
        box: `v48 F#5:1 A5 C#6 F#5 A5 C#6 A5 C#6 E6 A5 C#6 E6 | E5:1 G#5 B5 E5 G#5 B5 G#5 B5 C#6 G#5 B5 C#6
          | D5:1 F#5 A5 D5 F#5 A5 F#5 A5 B5 F#5 A5 B5 | C#5:1 F5 G#5 C#5 F5 G#5 F5 G#5 B5 F5 G#5 B5
          | A5:1 C#6 F#6 A5 C#6 F#6 C#6 E6 F#6 C#6 E6 F#6 | G#5:1 B5 E6 G#5 B5 E6 B5 C#6 E6 B5 C#6 E6
          | F#5:1 A5 D6 F#5 A5 D6 A5 B5 D6 A5 B5 D6 | F5:1 G#5 B5 G#5 B5 C#6 B5 C#6 F6 C#6 F6 G#6`,
        harp: "@0.1.2.3.2.1.",
        horn: "F#4:6 A4 | G#4:2 F#4 G#4 E4:6 | D4:6 F#4 | F4:2 G#4 F4 C#4:6 | F#4:6 A4 | B4:2 A4 B4 G#4:6 | A4:6 F#4 | G#4:2 B4 G#4 F4:6",
        solo: "v80 r:12 | r:12 | r:12 | r:12 | F#5:6~ A5~ | B5:2 A5 B5 G#5:6~ | A5:6~ F#5~ | G#5:2 B5 G#5 F5:6~",
        brass: "@(............)4 ..o..x..o..x ..o..x..o..x ..o..x..o..x ..o..x..x..X",
        wings: "xooxooxooxoo",
      },
    },
    swarm2: {
      bars: 8,
      bpm: 132,
      swing: 0,
      chords: "F#m7 | A/C# | Dmaj9 | E | F#m7 | D69 | Bm11 | C#7",
      parts: {
        sub: "F#1:12 | C#2:12 | D2:12 | E1:12 | F#1:12 | D2:12 | B1:12 | C#2:12",
        crash: "x........... (............)3 x........... (............)3",
        kick2: "(x..x..x..x..)3 x..x..x..x.x (x..x..x..x..)3 x..x..x.x.x.",
        snare: "(...x.....x..)3 ...x.....x.o (...x.....x..)3 ...x..x.xxxX",
        clap: "...x.....x..",
        hat: "x.xx.xx.xx.x",
        open: "..x..x..x..x",
        ride: "x..x..x..x..",
        drive: `F#1:1 F#1 F#2 (r F#1 F#2)2 r E2 C#2 | C#2:1 C#2 E2 (r C#2 E2)2 r A1 C#2 | D2:1 D2 F#2 (r D2 F#2)2 r A2 F#2 | E2:1 E2 B2 (r E2 B2)2 r G#1 B1
          | F#1:1 F#1 F#2 (r F#1 F#2)2 r E2 C#2 | D2:1 D2 F#2 (r D2 F#2)2 r A1 F#1 | B1:1 B1 F#2 (r B1 F#2)2 r D2 B1 | C#2:1 C#2 G#2 r C#2 F2 r B1 G#1 r F1 G#1`,
        pad: "@x-----------",
        box: `v60 A5:3 F#5 A5 C#6 | A5:3 F#5 E5:4 r:2 | A5:3 F#5 A5 C#6 | B5:3 G#5 A5 B5 | C#6:3 B5 C#6 E6 | D6:3 C#6 A5 F#5 | D5:3 F#5 A5 B5 | G#5:3 F5 C#5:2 r:4`,
        solo: `v70 /A5:3 F#5 A5 C#6 | A5:3 F#5 E5:4~ r:2 | /A5:3 F#5 A5 C#6 | B5:3 G#5 A5 B5 | /C#6:3 B5 C#6 E6 | D6:3 C#6 A5 F#5 | D5:3 F#5 A5 B5 | G#5:3 F5 C#5:2 r:4`,
        harp: "@012123234345",
        high: "C#5:12 | C#5:12 | E5:12 | B4:12 | C#5:12 | F#5:12 | D5:12 | C#5:12",
        horn: "C#4:6 E4 | E4:2 F#4 E4 C#4:6 | F#4:6 A4 | G#4:2 F#4 G#4 E4:6 | F#4:6 A4 | F#4:2 A4 F#4 D4:6 | D4:6 F#4 | F4:3 G#4 C#5:2 r:4",
        brass: "@(..o..x..o..x)7 X..X..X.....",
        drops: "r:12 | r:6 C#6:1 E6 A6 E6 C#6 A5 | r:12 | r:12 | r:12 | r:12 | r:12 | r:6 B5:1 C#6 F6 G#6 B6 C#7",
        wings: "xooxooxooxoo",
      },
    },

    // ── THE CENTURY BLOOM. In the dark, a bud ...
    bud: {
      bars: 4,
      bpm: 120,
      chords: "F#m | D | Bm7 | C#7sus C#7",
      parts: {
        crash: "x........... (............)3",
        kick2: "x........... x.....x..... x...x...x... x.x.x.x.xxxx",
        tom: "(h..m..h..m.. h..m..hhmmll)2",
        snare: "(............)2 ....oooooooo xxxxxxxxXXXX",
        timp: "F#2:6 F#2:2 F#2:4 | D2:6 D2:2 A2:4 | B1:6 B1:2 F#2:4 | C#2:4 (C#2:1)8",
        sub: "F#1:12 | D2:12 | B1:12 | C#2:12",
        choir: "@x-----------",
        pad: "@x-----------",
        harp: "@012321012321",
        horn: "F#4:6 A4 | F#4:2 E4 F#4 D4:6 | D4:6 F#4 | G#4:4 B4:2 C#5:6",
        brass: "C#4:6 F#4 | D4:6 A3 | B3:6 D4 | F#4:6 F4",
        riser: "(............)2 x........... ............",
      },
    },
    // ... opens: the verse tune in the major, with the chorus tune under it now
    century: {
      bars: 8,
      bpm: 120,
      chords: "F# | B | D#m7 | C#/E# | B | F#/A# | G#m7 | C#7sus C#7",
      parts: {
        crash: "x........... (............)3 x........... (............)3",
        kick: "(x.....x..... x.....x...x.)3 x.....x..... x.x.x.x.x.x.",
        snare: "(....x...x... ....x...x.oo)3 ....x...x... ....x.xxxxxX",
        clap: "....x...x...",
        hat: "x.xox.xox.xo",
        open: "(..........x. ......x...x.)4",
        ride: "x...x...x...",
        bass: `F#1:4 r:2 F#2:2 C#2 A#1 | B1:4 r:2 F#2:2 D#2 r | D#2:4 r:2 A#1:2 C#2 D#2 | F1:4 r:2 G#1:2 C#2 r
          | B1:4 r:2 F#2:2 D#2 B1 | A#1:4 r:2 C#2:2 F#2 r | G#1:4 r:2 D#2:2 B1 G#1 | C#2:4 r:2 F1:2 G#1 r`,
        sub: "F#1:10 r:2 | B1:10 r:2 | D#2:10 r:2 | F1:10 r:2 | B1:10 r:2 | A#1:10 r:2 | G#1:10 r:2 | C#2:6 F1:4 r:2",
        timp: "F#2:8 C#2:4 | B1:12 | D#2:12 | C#2:12 | B1:12 | F#2:12 | G#2:12 | C#2:4 (C#2:1)8",
        pad: "@x-----------",
        choir: "@x-----------",
        harp: "@012345676543",
        box: `F#5:6 A#5 | F#5:2 G#5 F#5 D#5:6 | F#5:6 C#6 | C#6:2 D#6 C#6 G#5:6 | D#6:6 B5 | C#6:2 D#6 C#6 A#5:6 | B5:4 A#5:2 G#5 F#5:4 | G#5:4 F#5:2 F5:4 r:2`,
        lead: `F#5:6~ A#5~ | F#5:2 G#5 F#5 D#5:6~ | F#5:6~ C#6~ | C#6:2 D#6 C#6 G#5:6~ | /D#6:6~ B5~ | C#6:2 D#6 C#6 A#5:6~ | B5:4 A#5:2 G#5 F#5:4 | G#5:4 F#5:2 F5:4 r:2`,
        high: "F#5:6 A#5 | F#5:2 G#5 F#5 D#5:6 | F#5:6 A#5 | G#5:12 | F#5:12 | F#5:12 | F#5:12 | F#5:6 F5",
        horn: `A#4:4 F#4:2 A#4 C#5:4 | B4:4 F#4:2 G#4 B4:4 | A#4:4 F#4:2 A#4 C#5:4 | G#4:4 F4:2 G#4 C#5:4
          | B4:4 F#4:2 B4 D#5:4 | C#5:4 A#4:2 F#4 A#4:4 | D#4:4 F#4:2 G#4 B4:4 | C#5:4 B4:2 G#4:4 r:2`,
        drops: "r:12 | r:6 B5:1 D#6 F#6 B6 F#6 D#6 | r:12 | r:6 C#6:1 F6 G#6 C#7 G#6 F6 | r:12 | r:6 A#5:1 C#6 F#6 A#6 F#6 C#6 | r:12 | r:12",
        wings: "xooxxooxxoxo",
      },
    },
    // and goes home the long way, through every chord of the key
    cadence: {
      bars: 8,
      bpm: 120,
      chords: "Bmaj7 C#/B | A#m7 D#m7 | G#m7 | F#/C# | C#7sus C#7 | F# | Bm7 C#7sus | F#",
      parts: {
        crash: "x........... ............ x........... x........... ............ x........... x.....x..... x...........",
        kick: "(x.....x...x.)4 x.x.x.x.x.x. x.....x...x. x.....x..... x...x.x.....",
        snare: "(....x...x..o)3 ....x...x.oo ooooxxxxXXXX ....x...x..o ...x.....x.x x...........",
        clap: "(....x...x...)4 (............)4",
        tom: "(............)3 ......hhmmll (............)2 ...h.....mll ............",
        ride: "(x...x...x...)6 x.....x..... x...........",
        hat: "(x.xox.xox.xo)4 x.x.x.x.x.x. x.xox.xox.xo x..x..x..x.. ............",
        bass: "B1:4 r:2 B1:4 r:2 | A#1:4 r:2 D#2:4 r:2 | G#1:4 r:2 D#2:2 G#2 D#2 | C#2:4 r:2 F#2:2 C#2 A#1 | C#2:2 C#2 C#2 C#2 B1 G#1 | F#1:4 r:2 C#2:2 F#2 C#2 | B1:6 C#2 | F#1:12",
        sub: "B1:12 | A#1:6 D#2 | G#1:12 | C#2:12 | C#2:12 | F#1:12 | B1:6 C#2 | F#1:12",
        timp: "B1:6 B1 | A#1:6 D#2 | G#2:8 D#2:4 | C#2:12 | (C#2:1)12 | F#2:6 C#2:2 F#2:4 | B1:6 C#2 | F#2:2 C#2 F#2:8",
        choir: "@x-----------",
        pad: "@x-----------",
        harp: "@(012345676543)7 0.1.2.3.4.5.",
        box: "D#6:6 F6 | C#6:4 F6:2 F#6:6 | D#6:4 B5:2 D#6 F#6:4 | C#6:4 A#5:2 C#6 F#6:4 | F#6:6 F6 | F#6:12 | F#6:6 G#6 | A#6:12",
        lead: "D#6:6~ F6~ | C#6:4 F6:2 F#6:6~ | D#6:4 B5:2 D#6 F#6:4~ | C#6:4 A#5:2 C#6 F#6:4~ | F#6:6~ =F6~ | F#6:12~ | F#6:6~ G#6~ | A#6:12~",
        high: "D#5:6 F5 | F5:6 F#5 | D#5:6 F#5 | F#5:12 | F#5:6 F5 | F#5:12 | F#5:6 G#5 | A#5:12",
        horn: "F#4:6 G#4 | F4:6 F#4 | B4:4 G#4:2 B4 D#5:4 | A#4:4 F#4:2 A#4 C#5:4 | B4:12 | A#4:4 F#4:2 A#4 C#5:4 | D5:6 B4 | C#5:12",
        brass: "B3:6 C#4 | C#4:6 D#4 | D#4:12 | F#4:12 | C#4:6 C#4 | C#4:12 | A4:6 G#4 | F#4:12",
        drops: "r:12 | r:12 | r:12 | r:12 | r:12 | F#5:1 A#5 C#6 F#6 A#6 C#7 A#6 F#6 C#6 A#5 F#5 C#6 | r:12 | F#5:1 A#5 C#6 F#6 A#6 C#7 r:6",
        bell: "r:12 | r:12 | r:12 | r:12 | r:12 | F#5:6 A#5 | A5:6 B5 | C#6:4 F#6:8",
      },
    },

    // ── the title, before anyone has touched the plunger: a box is opened ──
    title: {
      bars: 8,
      bpm: 104,
      chords: "F#m11 | Dmaj9 | Bm11 | E7/G# | D69 | A/C# | G#m7b5 | C#7",
      parts: {
        box: `F#5:6 A5 | F#5:2 E5 F#5 C#5:6 | D5:6 F#5 | D5:2 C#5 D5 B4:6
          | D6:6 C#6 | A5:2 B5 A5 E5:4 r:2 | D5:4 F#5 B5 | G#5:6 r`,
        air: "@x-----------",
        pizz: "@(............)4 (....x...x...)4",
        bass: "r:12 | r:12 | r:12 | r:12 | D2:10 r:2 | C#2:10 r:2 | G#1:10 r:2 | C#2:6 F1:4 r:2",
        harp: "r:12 | r:12 | r:12 | r:12 | r:12 | r:6 E4:1 A4 C#5 E5 A5 C#6 | r:12 | r:4 G#4:1 B4 C#5 F5 G#5 F5 C#5 B4",
        second: "r:12 | r:12 | r:12 | r:12 | A5:6 F#5 | r:6 C#6:4 A5:2 | B4:12 | r:4 C#5:2 F5 G#5:4",
      },
    },
    title2: {
      bars: 8,
      bpm: 98,
      chords: "Dmaj9 | A/C# | Bm11 | E | A/C# | D69 | Bm11 C#m7 | F#m11",
      parts: {
        pad: "@x-----------",
        pizz: "@(....x...x.x. ....x...x...)3 ....x...x... x...........",
        bass: "D2:6 r:2 A1:4 | C#2:6 r:2 E2:4 | B1:6 r:2 F#1:4 | E1:6 r:2 G#1:4 | C#2:6 r:2 A1:4 | D2:6 r:2 D2:4 | B1:6 C#2:4 r:2 | F#1:10 r:2",
        harp: "@(0.2.4.5.3.2.)7 0.1.2.3.4.5.",
        box: `A5:4 F#5:2 A5 C#6:4 | A5:2 F#5 E5:4 r | A5:4 F#5:2 A5 D6:4 | B5:4 G#5:2 A5 B5:4
          | C#6:4 B5:2 C#6 E6:4 | D6:4 C#6:2 B5 A5:4 | F#5:4 E5:2 C#5 B4 C#5 | F#5:10 r:2`,
        second: `C#5:12 | r:6 C#6:2 E6 A5 | F#5:12 | E5:12 | A5:12 | F#5:12 | D5:6 E5 | C#5:12`,
      },
    },
    // the spring runs down
    unwound: {
      bars: 2,
      bpm: 70,
      chords: "F#m11 | F#m11",
      parts: {
        air: "@x-----------",
        box: "F#5:6 A5 | F#5:2 E5 F#5 C#5:6",
        bass: "F#1:12 | F#1:12",
      },
    },

    // ── the first cold draught, and then the light: it ends in the major ──
    dawn: {
      bars: 6,
      bpm: 86,
      chords: "Dmaj9 | A/C# | Bm11 | G#m7b5 | C#7sus | F#add9",
      parts: {
        air: "@x-----------",
        pad: "@x-----------",
        vibes: "F#5:6 A5 | F#5:2 E5 F#5 C#5:6 | D5:6 F#5 | D5:2 C#5 D5 B4:6 | C#5:4 B4 G#4 | A#4:12",
        box: "r:12 | r:12 | r:12 | r:12 | r:12 | r:2 C#5:2 F#5 G#5 A#5 C#6",
        harp: "@(0.1.2.3.4.3.)5 0.1.2.3.4.5.",
        sub: "D2:10 r:2 | C#2:10 r:2 | B1:10 r:2 | G#1:10 r:2 | C#2:10 r:2 | F#1:12",
        timp: "r:12 | r:12 | r:12 | r:12 | r:12 | F#2:12",
      },
    },

    // ── signing the night book on the potting bench ──
    nightbook: {
      bars: 8,
      bpm: 108,
      chords: "Dmaj9 | E6 | C#m7 | F#m7 | Bm11 | E7 | A69 | C#7",
      parts: {
        kick: "x.........o.",
        rim: "....x...x...",
        shaker: "o.x.o.x.o.x.",
        pizz: "@(....x...x.x. ....x.x.x...)4",
        bass: `D2:4 r:2 A1:2 D2 r | E2:4 r:2 B1:2 G#1 r | C#2:4 r:2 G#1:2 B1 r | F#1:4 r:2 C#2:2 E2 r
          | B1:4 r:2 F#1:2 B1 r | E1:4 r:2 B1:2 E2 r | A1:4 r:2 E2:2 C#2 r | C#2:4 r:2 G#1:2 F1 r`,
        pad: "@x-----------",
        vibes: `r:4 F#5:4 A5 | G#5:6 E5:4 r:2 | r:4 E5:4 G#5 | F#5:6 C#5:4 r:2 | r:4 D5:4 F#5 | B4:2 D5 G#5 B5:4 r:2 | C#6:4 B5:2 A5 F#5:4 | G#5:8 r:4`,
        drops: "r:12 | r:12 | r:12 | r:6 C#6:1 E6 F#6 E6 r:2 | r:12 | r:12 | r:12 | r:4 F6:1 G#6 B6 G#6 F6 C#6 r:2",
      },
    },

    // ── stingers ──
    // the verse tune upside down: the moth lands
    lost: {
      bars: 2,
      bpm: 116,
      chords: "Bm11 | F#m7",
      parts: {
        box: "A5:6 F#5 | C#5:12",
        vibes: "A4:6 F#4 | C#5:12",
        cello: "D4:6 B3 | A3:12",
        bass: "B1:6 D2 | F#1:10 r:2",
        timp: "r:12 | F#2:12",
      },
    },
    caught: {
      bars: 1,
      chords: "E7 F#m7",
      parts: {
        box: "E5:1 G#5 B5 D6 E6 G#6 F#6:6",
        horn: "B3:4 D4:2 E4:4 r:2",
        brass: "G#4:4 B4:2 C#5:4 r:2",
        kick: "x.....x.....",
      },
    },
    // hits in the swarm's own threes, up to the major chord it never gets to
    jackpot: {
      bars: 2,
      chords: "Bm7 C#7 | F#",
      parts: {
        brass: "v190 ![F#3 B3 D4]:3 [F#3 B3 D4]:3 ![G#3 B3 F4]:3 [G#3 B3 F4]:2 r:1 | ![A#3 C#4 F#4]:8 r:4",
        horn: "v170 !F#4:3 B4 !G#4:3 B4:2 r:1 | !A#4:8~ r:4",
        box: "r:12 | v120 F#5:1 A#5 C#6 F#6 A#6 C#7 A#6 F#6 C#6:4",
        bell: "v160 B5:3 D6 C#6 F6 | F#6:12",
        timp: "v130 B1:6 C#2 | F#2:12",
        snare: "x..x..x..xxX X...........",
        crash: "............ X...........",
      },
    },
    // under the last of the bonus count, and up to the D that dawn opens on
    tally: {
      bars: 1,
      bpm: 86,
      chords: "G#m7b5 C#7",
      parts: {
        harp: "G#4:1 B4 D5 F#5 D5 B4 G#4 B4 C#5 F5 G#5 B5",
        pizz: "@x.....x.....",
        sub: "G#1:6 C#2",
      },
    },
    begin: {
      bars: 2,
      bpm: 116,
      chords: "Bm11 C#7sus | F#m7",
      parts: {
        box: "F#5:2 G#5 A5 B5 G#5 B5 | C#6:8 r:4",
        horn: "D4:2 E4 F#4 G#4:4 r:2 | A4:8 r:4",
        brass: "A3:6 B3 | C#4:8 r:4",
        harp: "r:12 | F#4:1 A4 C#5 E5 F#5 A5 C#6 A5 F#5 E5 C#5 A4",
        timp: "B1:6 C#2 | F#2:12",
        crash: "............ x...........",
      },
    },
  },
  states: {
    attract: { play: ["title", "title2", "unwound"], once: true, v: 0.72 },
    ready: { play: ["ready"], v: 0.74 },
    main: {
      play: ["house", "house2", "flower", "flower2", "drips", "vine", "solo", "solo2", "moon", "bloom", "bloom2", "hush"],
    },
    mode: { play: ["lamps"], v: 1.15 },
    multiball: { play: ["swarm", "swarm2"], v: 1.1 },
    wizard: { play: ["bud", "century", "cadence"], v: 0.96 },
    over: { play: ["dawn"], once: true, v: 0.9 },
    initials: { play: ["nightbook"], v: 0.9 },
  },
  stings: { lost: "lost", saved: "caught", jackpot: "jackpot", bonus: "tally", start: "begin" },
  fill: { brush: "oxxx", kick: "x...", tom: "h.ml" },
};

export default song;
