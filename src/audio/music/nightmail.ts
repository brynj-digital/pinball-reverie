import type { Song } from "../notation";

/**
 * THE NIGHT MAIL: "Racing the Dawn". E minor, 132 bpm in 12/8, so the
 * smallest step is the third of a beat and everything rolls.
 *
 * Three ideas, all from the table's first chip version:
 * - the WHISTLE: two notes, G falling to E. They never move while the chords
 *   pass underneath (E minor, C, A minor), like a whistle heard from a train.
 *   In THE CONNECTION the G becomes G sharp and the piece is home in E major.
 * - the CALL (chorus): that whistle, answered lower down the valley (D, B),
 *   then a gallop; the second time the answer comes from higher up (B, G).
 * - the RAILS (verse): E, B, E rocking up and down in the rhythm long-short-
 *   long. The harp plays it all night, and in the last chorus the strings
 *   sing it against the call.
 *
 * The wheels are two rims: a low one on the joint and two light ones running
 * into it, clickety-CLACK. Where the points are thrown (junction, cutting) the
 * bar changes from four threes to six twos.
 */

const song: Song = {
  title: "Racing the Dawn",
  bpm: 132,
  steps: 12,
  beat: 3,
  key: { tonic: 64, scale: [0, 2, 3, 5, 7, 8, 10] },
  chords: {
    Em: "E3 G3 B3 E4",
    Em7: "G3 B3 D4 E4",
    Em9: "G3 B3 D4 F#4",
    "Em/D": "G3 B3 D4 E4",
    Cmaj7: "G3 C4 E4 B4",
    Cadd9: "G3 C4 D4 E4",
    C: "G3 C4 E4 G4",
    "G/B": "G3 B3 D4 G4",
    G: "G3 B3 D4 G4",
    Gadd9: "A3 B3 D4 G4",
    "D/F#": "F#3 A3 D4 F#4",
    D: "F#3 A3 D4 F#4",
    Dadd9: "F#3 A3 D4 E4",
    D7: "F#3 A3 C4 D4",
    Dsus: "G3 A3 D4 G4",
    Am7: "G3 A3 C4 E4",
    "Am7/C": "G3 A3 C4 E4",
    Am9: "G3 C4 E4 B4",
    "A/C#": "A3 C#4 E4 A4",
    A7: "G3 A3 C#4 E4",
    "C#m7b5": "G3 B3 C#4 E4",
    Bm7: "F#3 A3 B3 D4",
    B7sus: "F#3 A3 B3 E4",
    B7: "F#3 A3 B3 D#4",
    Fmaj7: "F3 A3 C4 E4",
    F: "F3 A3 C4 F4",
    Flyd: "F3 A3 B3 E4",
    "F#m7b5": "F#3 A3 C4 E4",
    "A#dim7": "G3 A#3 C#4 E4",
    // the dawn
    E: "E3 G#3 B3 E4",
    "E/G#": "G#3 B3 E4 G#4",
    "B/D#": "F#3 B3 D#4 F#4",
    "C#m7": "G#3 B3 C#4 E4",
    A: "A3 C#4 E4 A4",
    B: "F#3 B3 D#4 F#4",
    Eadd9: "G#3 B3 E4 F#4",
  },
  echo: { steps: 2, feedback: 0.34, tone: 3200 },
  reverb: { secs: 1.5, tone: 5200 },
  gain: 0.58,
  tracks: {
    kick: { i: "kick", v: 0.54, drum: true },
    kick2: { i: "kickTight", v: 0.55, drum: true },
    brush: { i: "snareSoft", v: 0.68, drum: true, rev: 0.12, pan: 0.05 },
    snare: { i: "snare", v: 0.6, drum: true, rev: 0.14 },
    clap: { i: "clap", v: 0.42, drum: true, rev: 0.2, pan: -0.12 },
    tack: { i: "rim", v: 0.95, drum: true, n: 53, pan: -0.38, rev: 0.16 },
    tick: { i: "rim", v: 0.7, drum: true, n: 63, pan: 0.38, rev: 0.16 },
    chuff: { i: "chuff", v: 0.46, drum: true, n: 59, pan: -0.15, rev: 0.12 },
    hat: { i: "hat", v: 0.66, drum: true, pan: 0.42 },
    open: { i: "hatOpen", v: 0.52, drum: true, pan: 0.42 },
    ride: { i: "ride", v: 0.46, drum: true, pan: -0.5 },
    crash: { i: "crash", v: 0.48, drum: true, pan: -0.1, rev: 0.1 },
    shaker: { i: "shaker", v: 0.8, drum: true, pan: -0.55 },
    tom: { i: "tom", v: 0.5, drum: true, n: 48, rev: 0.15 },
    timp: { i: "timpani", v: 0.7, rev: 0.25, ring: true },
    bass: { i: "sub", v: 0.28 },
    thumb: { i: "thumbBass", v: 0.4 },
    pad: { i: "strings", v: 0.25, rev: 0.3 },
    choir: { i: "choir", v: 0.28, rev: 0.35 },
    air: { i: "glass", v: 0.24, rev: 0.35 },
    cello: { i: "strings", v: 0.4, rev: 0.25, pan: -0.3 },
    high: { i: "strings", v: 0.6, rev: 0.35, pan: 0.2 },
    harp: { i: "harp", v: 0.38, pan: -0.6, echo: 0.14, rev: 0.15 },
    keys: { i: "epiano", v: 0.2, pan: 0.5, rev: 0.12 },
    vibes: { i: "vibes", v: 0.5, pan: 0.25, echo: 0.25, rev: 0.25 },
    bell: { i: "bell", v: 0.36, pan: 0.5, echo: 0.3, rev: 0.25, ring: true },
    brass: { i: "brass", v: 0.38, pan: -0.45, rev: 0.18 },
    horn: { i: "brass", v: 0.44, pan: 0.42, rev: 0.22 },
    lead: { i: "cornet", v: 0.74, echo: 0.2, rev: 0.2 },
    lead2: { i: "cornet", v: 0.36, pan: -0.4, echo: 0.15, rev: 0.2 },
    flute: { i: "steamWhistle", v: 0.56, pan: 0.16, echo: 0.42, rev: 0.4 },
    chime: { i: "steamWhistle", v: 0.26, pan: -0.28, echo: 0.3, rev: 0.4 },
    solo: { i: "square", v: 1, pan: 0.06, echo: 0.3, rev: 0.16 },
    chip: { i: "pulse", v: 0.26, pan: 0.5, echo: 0.3 },
    hit: { i: "orchHit", v: 0.5, rev: 0.2 },
    riser: { i: "riser", v: 0.4, drum: true, rev: 0.2 },
    // one more layer for every station the train has passed
    second: { i: "strings", v: 0.42, pan: -0.38, rev: 0.3, from: 0.15 },
    jingle: { i: "shaker", v: 0.5, drum: true, n: 66, pan: 0.6, from: 0.15 },
    under: { i: "brass", v: 0.36, pan: 0.5, rev: 0.25, from: 0.33 },
    toms: { i: "tom", v: 0.42, drum: true, n: 48, pan: -0.2, rev: 0.2, from: 0.5 },
    arp: { i: "pulse", v: 0.17, pan: 0.55, echo: 0.25, from: 0.7 },
    spark: { i: "bell", v: 0.2, pan: -0.55, echo: 0.3, from: 0.7 },
    glow: { i: "choir", v: 0.17, rev: 0.4, from: 0.88 },
  },

  sections: {
    // ── Platform 1: steam up, doors shutting, the signal still at danger ──
    ready: {
      bars: 8,
      chords: "Em7 | Em9 | Cmaj7 | Cmaj7 | Am7 | Am7 | B7sus | B7",
      parts: {
        chuff: "X........... X........... X.....o..... X.....o..... X..o..x..o.. X..o..x..o.. X.ox.oX.ox.o XxxXxxXxxXxx",
        tick: "(............)4 (....xo....xo)4",
        tack: "(............)4 (x.....x.....)4",
        shaker: "(...o.....o..)4 (...o..o..o..)4",
        kick: "(............)4 x........... x........... x.....x..... x..x..x..x..",
        brush: "(............)6 ......o..o.o o..o.oo.ox.x",
        bass: `E1:9~ r:3 | E1:3 r:6 E1:2 r:1 | C2:9 r:3 | C2:3 r:6 G1:2 r:1
          | A1:3 r:3 E2:2 r:1 A1:3 | A1:3 r:3 E2:2 r:1 D2:3 | B1:3 r:2 B1:1 F#2:2 r:1 B1:3 | B1:2 r:1 B1:2 r:1 B1:2 r:1 B1:1 D#2 F#2`,
        air: "@x-----------",
        harp: "r:12 | r:6 E4:2 B4:1 E5:3 | r:12 | r:6 E4:2 G4:1 B4:3 | r:3 A3:2 E4:1 G4:3 B4 | r:3 A3:2 E4:1 B4:3 C5 | B3:2 F#4:1 A4:3 B3:2 F#4:1 B4:3 | B3:1 D#4 F#4 A4 B4 D#5 F#4 A4 B4 D#5 F#5 A5",
        flute: "G5:3 E5:7~ r:2 | r:12 | r:12 | r:12 | G5:3 E5:7~ r:2 | r:12 | r:12 | r:12",
        cello: "r:12 | r:12 | r:12 | r:12 | C4:12 | A3:12 | E4:12 | D#4:12",
        timp: "r:12 | r:12 | r:12 | r:12 | r:12 | r:12 | B1:3 r:9 | B1:6 (B1:1)6",
      },
    },

    // ── right away: the wheels, and two notes across the dark ──
    pull: {
      bars: 4,
      v: 0.9,
      chords: "Em7 | Cmaj7 | Am7 | B7sus B7",
      parts: {
        chuff: "(X..o..x..o..)3 X..o..x.xxxx",
        tack: "x.....x.....",
        tick: "....xo....xo",
        shaker: "x..x..x..x..",
        kick: "x........... x........... x.....x..... x.....x.xx.x",
        brush: "(............)2 ..o..o..o..o ..oX.oo.oXxX",
        bass: `E1:2 ?E1:1 E2:2 r:3 D2:1 E2:2 B1:1 | C2:2 ?C2:1 C2:2 r:3 G1:1 A1:2 C2:1
          | A1:2 ?A1:1 A2:2 r:3 G2:1 E2:2 C2:1 | B1:2 ?B1:1 F#2:2 r:1 B1:2 D#2:1 F#2:2 D#2:1`,
        harp: "@0.23.21.23.2",
        flute: "!G5:3 E5:9~ | r:12 | !G5:3 E5:9~ | r:6 F#5:6~",
        chime: "E5:3 B4:9 | r:12 | E5:3 C5:9 | r:6 D#5:6",
        cello: "r:12 | r:12 | C4:12 | E4:6 D#4:6",
        pad: "@x-----------",
        chip: "r:12 | r:9 {Cmaj7}:3 | r:12 | r:9 {B7}:3",
      },
    },

    // ── A: the rails ──
    rails: {
      bars: 8,
      v: 0.9,
      chords: "Em9 | Em/D | Cadd9 | G/B | Em9 | A/C# | Am7/C | Bm7",
      parts: {
        kick: "x....xx..... x....xx....x x....xx..... x....xx.x..x x....xx..... x....xx....x x....xx..... x....xx.....",
        brush: "(..oX.oo.oX.o)3 ..oX.oo.oXoo (..oX.oo.oX.o)3 ..oX.oo.xXxX",
        tack: "x.....x.....",
        tick: "....xo....xo",
        shaker: "(............)4 (xooxooxooxoo)4",
        bass: `E1:2 ?E1:1 E2:2 r:3 D2:1 E2:2 B1:1 | D2:2 ?D2:1 D2:2 r:3 A1:1 B1:2 D2:1 | C2:2 ?C2:1 C2:2 r:3 G1:1 A1:2 C2:1 | B1:2 ?B1:1 D2:2 r:3 D2:1 G2:2 F#2:1
          | E2:2 ?E2:1 E1:2 r:3 D2:1 E2:2 D2:1 | C#2:2 ?C#2:1 E2:2 r:3 A1:1 C#2:2 E2:1 | C2:2 ?C2:1 A1:2 r:3 E2:1 D2:2 C2:1 | B1:2 ?B1:1 F#2:2 r:3 B1:1 A1:2 F#1:1`,
        pad: "(r:12 |)4 [Em9]:12 | [A/C#]:12 | [Am7/C]:12 | [Bm7]:12",
        harp: "@0.23.21.23.2",
        keys: "(r:12 |)4 (r:5 [Em9]:2 r:4 [Em9]:1 |)1 (r:5 [A/C#]:2 r:4 [A/C#]:1 |)1 (r:5 [Am7/C]:2 r:4 [Am7/C]:1 |)1 r:5 [Bm7]:2 r:4 [Bm7]:1",
        lead: `E4:3 B4:3 E5:2 D5:1 B4:3 | E4:2 G4:1 B4:3 E5:2 F#5:1 G5:3~
          | E5:2 D5:1 C5:3 G4:2 C5:1 E5:3 | D5:2 B4:1 G4:3~ r:6
          | E4:3 B4:3 E5:2 D5:1 B4:3 | E4:2 A4:1 C#5:3 E5:2 F#5:1 G5:3~
          | A5:3 G5:2 E5:1 C5:3 D5:2 E5:1 | D5:2 B4:1 A4:2 /B4:3~ r:4`,
        flute: "r:12 | r:12 | r:12 | r:6 B5:2 G5:4~ | r:12 | r:12 | r:12 | r:6 F#5:2 D5:4~",
        second: "E4:6 F#4:6 | G4:6 B4:6 | G4:6 E4:6 | D4:6 B4:6 | F#4:9 D4:3 | E4:6 A4:6 | A4:6 C5:6 | F#4:6 A4:6",
        jingle: "..x..x..x..x",
        under: "r:12 | r:9 !D4:2 B3:1 | C4:3 r:9 | r:6 B3:2 D4:1 G4:3 | r:12 | r:9 !E4:2 C#4:1 | C4:3 r:9 | r:6 D4:2 F#4:1 A4:3",
        toms: "(............)3 ......h..mml (............)3 ......hhmmll",
        arp: "@a--a--a--a--",
        spark: "@4.67.65.67.6",
        glow: "@x-----------",
      },
    },

    // ── B: the call across the valley ──
    call: {
      bars: 8,
      chords: "Cadd9 | G/B | Em7 | Am7 D/F# | Cadd9 | G/B | Am7 D/F# | Em7",
      parts: {
        crash: "x........... (............)7",
        kick: "(x....xx....x)3 x....x..x..x (x....xx....x)2 x....x..x..x x....xx.....",
        snare: "(...X..o..X.o)3 ...X..o..XoX (...X..o..X.o)3 ...X..o.xXxX",
        hat: "x.ox.ox.ox.o",
        open: "..x..x..x..x",
        tack: "x.....x.....",
        bass: `C2:2 C2:1 G2:2 r:3 E2:1 D2:2 C2:1 | B1:2 B1:1 D2:2 r:3 G1:1 B1:2 D2:1 | E2:2 E2:1 B1:2 r:3 G1:1 E1:2 G1:1 | A1:2 A1:1 E2:2 r:1 F#1:2 F#1:1 A1:2 D2:1
          | C2:2 C2:1 G2:2 r:3 E2:1 D2:2 C2:1 | B1:2 B1:1 D2:2 r:3 D2:1 G2:2 D2:1 | A1:2 A1:1 E2:2 r:1 F#1:2 F#1:1 A1:2 B1:1 | E1:2 E1:1 B1:2 r:3 E2:1 D2:2 B1:1`,
        pad: "@x-----------",
        harp: "@3.21.23.21.2",
        lead: `/G5:3 E5:6~ D5:2 E5:1 | D5:3 B4:6~ A4:2 B4:1 | E5:2 D5:1 B4:2 A4:1 G4:3 B4:3 | A4:2 C5:1 D5:2 E5:1 F#5:3 r:3
          | /G5:3 E5:6~ D5:2 E5:1 | /B5:3 G5:6~ F#5:2 G5:1 | A5:2 G5:1 E5:3 F#5:2 E5:1 D5:3 | E5:7~ r:5`,
        flute: "G5:3 E5:6~ r:3 | D5:3 B4:6~ r:3 | r:12 | r:12 | G5:3 E5:6~ r:3 | B5:3 G5:6~ r:3 | r:12 | r:6 G5:2 E5:4~",
        horn: `r:3 E4:2 G4:1 C5:3 r:3 | r:3 D4:2 G4:1 B4:3 r:3 | G4:6 D4:6 | E4:6 D4:3 !D4:2 E4:1
          | r:3 E4:2 G4:1 C5:3 r:3 | r:3 D4:2 G4:1 D5:3 r:3 | C5:6 A4:6 | B4:9 r:3`,
        second: "C5:12 | B4:9 G4:3 | G4:6 B4:6 | C5:6 D5:6 | C5:12 | D5:9 B4:3 | C5:6 A4:6 | G4:12",
        jingle: "xxxxxxxxxxxx",
        under: "E4:9 G4:3 | D4:9 G4:3 | B3:6 D4:3 B3:3 | C4:6 A3:3 !A3:2 D4:1 | E4:9 G4:3 | D4:6 G4:6 | E4:6 D4:6 | B3:9 r:3",
        toms: "(............)3 ......h..mml (............)3 ......hhmmll",
        arp: "@a--a--a--a--",
        spark: "@7.65.67.65.6",
        glow: "@x-----------",
      },
    },

    // the rails again, out on the open line: the tune leans ahead of the beat
    // and the cellos have one of their own
    rails2: {
      bars: 8,
      v: 0.94,
      chords: "Em9 | Em/D | Cadd9 | G/B | Am7 | Em7 | Flyd | B7sus B7",
      parts: {
        crash: "x........... (............)7",
        kick: "(x....xx..x.. x....xx....x)3 x....xx..x.. x..x..x..x..",
        brush: "(..oX.oo.oX.o)3 ..oX.oo.oXoo (..oX.oo.oX.o)3 ..ox.ox.xxxX",
        ride: "x..x.ox..x.o",
        tack: "x.....x.....",
        tick: "....xo....xo",
        bass: `E1:2 ?E1:1 E2:2 r:3 G2:1 E2:2 D2:1 | D2:2 ?D2:1 D2:2 r:3 E2:1 D2:2 B1:1 | C2:2 ?C2:1 C2:2 r:3 E2:1 G2:2 C2:1 | B1:2 ?B1:1 B1:2 r:3 D2:1 B1:2 G1:1
          | A1:2 ?A1:1 A2:2 r:3 G2:1 E2:2 A1:1 | E1:2 ?E1:1 E2:2 r:3 D2:1 B1:2 G1:1 | F1:2 ?F1:1 F2:2 r:3 E2:1 C2:2 A1:1 | B1:2 r:1 B1:2 r:1 B1:2 r:1 B1:1 D#2 F#2`,
        pad: "@x-----------",
        harp: "@0.12.32.12.3",
        cello: "B3:6 D4:6 | G3:9 A3:3 | G3:6 C4:6 | D4:9 B3:3 | C4:6 E4:6 | D4:6 B3:6 | A3:12 | B3:6 D#4:6",
        lead: `E4:2 B4:3 E5:4~ D5:2 B4:1 | E4:2 B4:3 E5:3 F#5:1 G5:3~ | G5:2 E5:1 C5:3 E5:2 D5:1 C5:3 | D5:3 B4:3~ r:6
          | C5:2 A4:1 E5:3 C5:2 D5:1 E5:3 | B4:2 G4:1 D5:3 B4:2 C5:1 D5:3 | A4:2 B4:1 E5:3 F5:2 E5:1 B4:3 | E5:3 F#5:3 D#5:4~ r:2`,
        flute: "r:12 | r:12 | r:12 | r:6 B5:2 G5:4~ | r:12 | r:12 | r:12 | r:12",
        second: "E4:6 F#4:6 | B4:9 G4:3 | C5:6 G4:6 | G4:6 B4:6 | E4:6 G4:6 | G4:6 B4:6 | A4:6 E4:6 | A4:12",
        jingle: "xxxxxxxxxxxx",
        under: "r:12 | r:9 !D4:2 B3:1 | C4:3 r:9 | r:6 G4:2 D4:1 B3:3 | r:12 | r:9 !D4:2 B3:1 | A3:3 r:9 | r:12",
        toms: "(............)3 ......h..mml (............)3 h..h..m..mll",
        arp: "@a--a--a--a--",
        spark: "@4.67.65.67.6",
        glow: "@x-----------",
      },
    },

    // ── the gradient: the bass climbs a whole octave, the banking engine
    // shoving twice in every bar ──
    gradient: {
      bars: 8,
      v: 0.93,
      chords: "Am7 | G/B | Cmaj7 | Dadd9 | Em7 | D/F# | G | B7sus B7",
      parts: {
        kick: "x..x..x..x..",
        chuff: "(X.ox.ox.ox.o)4 (X.xx.xx.xx.x)3 XxxXxxXxxXxx",
        brush: "(...x.....x..)4 (..ox.oo.ox.o)2 x.xx.xx.xx.x ............",
        snare: "(............)7 xooxoxxoxXxX",
        tack: "x.....x.....",
        open: "(............)4 (..x..x..x..x)4",
        bass: `A1:2 A2:1 r:2 A2:1 r:2 A2:1 r:2 G2:1 | B1:2 B2:1 r:2 B2:1 r:2 G2:1 r:2 D2:1 | C2:2 C3:1 r:2 C3:1 r:2 B2:1 r:2 G2:1 | D2:2 D2:1 r:2 A2:1 r:2 F#2:1 r:2 D2:1
          | E2:2 E2:1 r:2 B1:1 r:2 E2:1 r:2 G2:1 | F#2:2 F#2:1 r:2 D2:1 r:2 F#2:1 r:2 A2:1 | G2:2 G2:1 r:2 D2:1 r:2 B2:1 r:2 G2:1 | B1:2 B1:1 r:2 B1:1 r:2 D#2:1 r:2 F#2:1`,
        lead: `A4:2 C5:1 E5:4~ r:5 | B4:2 D5:1 G5:4~ r:5 | C5:2 E5:1 G5:2 E5:1 B5:4~ r:2 | A5:2 F#5:1 D5:5~ r:4
          | E5:2 D5:1 E5:2 F#5:1 G5:3 r:3 | F#5:2 E5:1 F#5:2 G5:1 A5:3 r:3 | G5:2 F#5:1 G5:2 A5:1 B5:6~ | B5:3 A5:3 F#5:4~ r:2`,
        brass: `r:6 ![A3 C4 E4]:2 ![A3 C4 E4]:3 r:1 | r:6 ![B3 D4 G4]:2 ![B3 D4 G4]:3 r:1 | r:6 ![C4 E4 G4]:2 ![C4 E4 G4]:3 r:1 | r:6 ![D4 F#4 A4]:2 ![D4 F#4 A4]:3 r:1
          | r:9 ![B3 E4 G4]:3 | r:9 ![A3 D4 F#4]:3 | r:9 ![B3 D4 G4]:3 | ![B3 E4 F#4]:3 r:3 ![B3 D#4 A4]:4 r:2`,
        horn: "r:12 | r:12 | r:12 | r:12 | E4:9 G4:3 | F#4:9 A4:3 | G4:9 B4:3 | r:12",
        high: "v50 r:12 | r:12 | r:12 | r:12 | B4:12 | D5:12 | D5:12 | E5:6 D#5:6",
        pad: "@x-----------",
        harp: "(r:12 |)4 E4:1 G4 B4 D5 B4 G4 E5 D5 B4 G4 B4 D5 | F#4:1 A4 D5 F#5 D5 A4 F#5 D5 A4 F#4 A4 D5 | G4:1 B4 D5 G5 D5 B4 G5 D5 B4 G4 B4 D5 | F#4:1 B4 E5 F#5 E5 B4 D#5 F#5 A5 F#5 D#5 B4",
        riser: "(............)7 x...........",
        timp: "r:12 | r:12 | r:12 | r:12 | r:12 | r:12 | G2:6 D2:6 | B1:6 (B1:1)6",
        second: "r:6 E4:6 | r:6 G4:6 | r:6 B4:6 | r:6 A4:6 | G4:12 | A4:12 | B4:12 | A4:12",
        jingle: "xxxxxxxxxxxx",
        toms: "(............)4 (......h..m.l)3 h..h..m..lll",
        arp: "@a--a--a--a--",
        glow: "@x-----------",
      },
    },

    // the call over a bass that climbs in step, in two voices. While the
    // whistle falls D to B the cornet rises B to D, and the tune goes up with
    // the bass from there
    call2: {
      bars: 8,
      v: 1.03,
      chords: "Am7 | G/B | Cmaj7 | Dsus D | Em7 | G/B | Am7 D/F# | Em7",
      parts: {
        crash: "x........... (............)3 x........... (............)3",
        kick: "(x....xx....x)3 x....x..x..x (x....xx....x)3 x....x..x.xx",
        snare: "(...X..o..X.o)3 ...X.oo..XoX (...X..o..X.o)3 ...X..xxoXxX",
        clap: "...x.....x..",
        hat: "x.ox.ox.ox.o",
        open: "..x..x..x..x",
        chuff: "x.....x.....",
        bass: `A1:2 A1:1 E2:2 r:3 A1:1 C2:2 A1:1 | B1:2 B1:1 D2:2 r:3 G1:1 B1:2 D2:1 | C2:2 C2:1 G2:2 r:3 C2:1 E2:2 C2:1 | D2:2 D2:1 A1:2 r:3 D2:1 F#2:2 D2:1
          | E2:2 E2:1 B1:2 r:3 E2:1 G2:2 E2:1 | B1:2 B1:1 D2:2 r:3 D2:1 G2:2 D2:1 | A1:2 A1:1 E2:2 r:1 F#1:2 F#1:1 A1:2 B1:1 | E1:2 E1:1 B1:2 r:3 E2:1 D2:2 B1:1`,
        pad: "@x-----------",
        brass: "@.....x--x-X- ............",
        lead: `/G5:3 E5:6~ D5:2 E5:1 | B4:3 D5:6~ E5:2 D5:1 | E5:2 G5:1 B5:3~ G5:2 F#5:1 E5:3 | G5:2 F#5:1 D5:2 E5:1 F#5:3 r:3
          | /G5:3 E5:6~ D5:2 E5:1 | /B5:3 G5:6~ F#5:2 G5:1 | C6:2 B5:1 G5:3 A5:2 F#5:1 D5:3 | E5:7~ r:5`,
        lead2: `/E5:3 C5:6~ B4:2 C5:1 | G4:3 B4:6~ B4:2 B4:1 | B4:2 B4:1 E5:3~ E5:2 D5:1 B4:3 | D5:2 D5:1 A4:2 B4:1 D5:3 r:3
          | /E5:3 B4:6~ B4:2 B4:1 | /G5:3 D5:6~ D5:2 D5:1 | E5:2 G5:1 E5:3 D5:2 D5:1 A4:3 | B4:7~ r:5`,
        flute: "G5:3 E5:6~ r:3 | D5:3 B4:6~ r:3 | r:12 | r:12 | G5:3 E5:6~ r:3 | B5:3 G5:6~ r:3 | r:12 | r:6 !G5:2 E5:4~",
        bell: "r:12 | r:12 | r:12 | r:9 F#5:1 A5 D6 | r:12 | r:12 | r:12 | r:6 B5:1 E6 B5 G5 B5 E5",
        second: "C5:9 B4:3 | B4:9 G4:3 | G4:6 B4:6 | A4:6 A4:3 D5:3 | B4:12 | D5:9 B4:3 | C5:6 A4:6 | G4:12",
        jingle: "xxxxxxxxxxxx",
        under: "C4:9 E4:3 | D4:9 G4:3 | E4:6 G4:6 | G4:6 F#4:3 !A3:2 D4:1 | G4:9 E4:3 | D4:6 G4:6 | E4:6 D4:6 | B3:9 r:3",
        toms: "(............)3 ......h..mml (............)3 ......hhmmll",
        arp: "@a--a--a--a--",
        spark: "@7.65.67.65.6",
        glow: "@x-----------",
      },
    },

    // ── the moor: the wheels far off, the whistle on the wind ──
    moor: {
      bars: 8,
      v: 0.78,
      chords: "Em7 | Cadd9 | Am7 | Gadd9 | Em7 | C#m7b5 | Cmaj7 | B7sus",
      parts: {
        kick: "x..........x",
        tack: "......x.....",
        tick: "....oo......",
        ride: "x..o..x..o..",
        bass: `E1:9 B1:3 | C2:9 G1:3 | A1:9 E2:2 A1:1 | G1:9 D2:3 | E1:9 B1:2 E2:1 | C#2:9 G1:3 | C2:9 G1:2 C2:1 | B1:8 r:1 B1:1 A1 F#1`,
        choir: "@x-----------",
        cello: "B3:9 A3:3 | G3:12 | E3:6 G3:6 | B3:9 A3:3 | G3:9 B3:3 | B3:9 C#4:3 | C4:6 G3:6 | F#3:12",
        harp: "r:12 | r:6 G4:1 B4 C5 E5 B4 G4 | r:12 | r:6 D4:1 G4 A4 B4 D5 G5 | r:12 | r:6 G4:1 B4 C#5 E5 G5 E5 | r:12 | r:6 F#4:1 A4 B4 E5 F#5 B5",
        flute: `v135 G5:6~ r:3 D5:3 | E5:6~ r:3 C5:3 | C5:2 D5:1 E5:3 C5:3 A4:3 | B4:7~ r:5
          | G5:6~ r:3 D5:3 | E5:6~ r:3 B4:3 | C5:2 D5:1 E5:3 G5:3 E5:3 | F#5:8~ r:4`,
        keys: "@......x-----",
        second: "r:12 | r:12 | r:12 | D4:6 G4:6 | E4:6 F#4:6 | G4:12 | G4:6 E4:6 | E4:12",
        jingle: "..o..o..o..o",
        spark: "@...4..5..6..",
        glow: "@x-----------",
      },
    },

    // ── the points: a bar of four threes, a bar of six twos. No tune for four
    // bars, then the brass and the cornet take turns ──
    junction: {
      bars: 8,
      v: 0.95,
      chords: "Em7 | Em7 | A7 | A7 | Cmaj7 | D | Em7 | B7sus B7",
      parts: {
        crash: "x........... (............)7",
        kick2: "(x....xx..x.. x...x...x...)3 x....xx..x.. x.x.x.x.x.xx",
        clap: "(...x.....x.. ..x...x...x.)4",
        hat: "(x.ox.ox.ox.o x.x.x.x.x.x.)4",
        tack: "x.....x..... x.x.x.x.x.x.",
        tick: "....xo....xo ............",
        snare: "(............)7 xxxxxxxXxXxX",
        bass: `E1:2 G1:1 A1:2 B1:1 D2:2 B1:1 E2:3 | E2:2 D2 B1 A1 G1 G#1 | A1:2 B1:1 C#2:2 E2:1 G2:2 E2:1 A2:3 | A2:2 G2 E2 C#2 B1 G1
          | C2:2 E2:1 G2:2 B1:1 C2:2 E2:1 G2:3 | D2:2 D2 C2 A1 F#1 D2 | E1:2 G1:1 A1:2 B1:1 D2:2 B1:1 E2:3 | B1:2 B1 B1 B1 D#2 F#2`,
        brass: `r:9 ![B3 D4 E4]:3 | !E4:2 D4 B3 A3 G3 G#3 | r:9 ![A3 C#4 E4]:3 | !A4:2 G4 E4 C#4 B3 G3
          | ![G3 C4 E4]:2 [G3 C4 E4]:1 ![G3 C4 E4]:3 r:6 | r:12 | ![G3 B3 E4]:2 [G3 B3 E4]:1 ![G3 B3 E4]:3 r:6 | ![B3 E4 F#4]:2 [B3 E4 F#4] [B3 E4 F#4] ![B3 D#4 A4]:2 [B3 D#4 A4] [B3 D#4 A4]`,
        horn: `r:9 ![G4 B4]:3 | r:12 | r:9 ![G4 C#5]:3 | r:12 | r:12 | r:12 | r:12 | r:6 !B4:2 B4 B4`,
        keys: "@..x..x..x..x ..x...x...x.",
        lead: `r:12 | r:12 | r:12 | r:12 | r:6 E5:2 G5:1 B5:3~ | A5:2 F#5 E5 D5 F#5 A5 | r:6 G5:2 E5:4~ | r:12`,
        riser: "(............)7 x...........",
        second: "r:12 | r:12 | r:12 | r:12 | B4:12 | A4:12 | G4:12 | F#4:12",
        jingle: "xxxxxxxxxxxx x.x.x.x.x.x.",
        toms: "............ h.h.m.m.l.l.",
        arp: "@a--a--a--a-- a-a-a-a-a-a-",
        hit: "E3:3 r:9 | r:12 | A2:3 r:9 | r:12 | C3:3 r:9 | r:12 | E3:3 r:9 | B2:2 B2 B2 B2 B2 B2",
        chip: "r:12 | r:6 {Em7}:3 {Em7}:3 | r:12 | r:6 {A7}:3 {A7}:3 | r:12 | r:12 | r:12 | r:12",
      },
    },

    // ── the fireman's solo: eight bars on the rails, then over the top ──
    solo: {
      bars: 8,
      v: 0.96,
      chords: "Em9 | A7 | Cmaj7 | B7 | Em9 | G/B | Am9 | B7sus B7",
      parts: {
        crash: "x........... (............)7",
        kick: "(x....xx..... x....xx....x)3 x....xx..... x..x..x..x.x",
        brush: "(..oX.oo.oX.o)3 ..oX.oo.oXoo (..oX.oo.oX.o)3 ..ox.ox.xxxX",
        ride: "x..x.ox..x.o",
        open: "..x..x..x..x",
        bass: `E1:2 ?E1:1 E2:2 r:3 D2:1 E2:2 B1:1 | A1:2 ?A1:1 A2:2 r:3 G2:1 E2:2 C#2:1 | C2:2 ?C2:1 C2:2 r:3 G1:1 A1:2 C2:1 | B1:2 ?B1:1 D#2:2 r:3 B1:1 F#2:2 D#2:1
          | E2:2 ?E2:1 E1:2 r:3 G1:1 A1:2 B1:1 | B1:2 ?B1:1 D2:2 r:3 D2:1 G2:2 D2:1 | A1:2 ?A1:1 A2:2 r:3 G2:1 E2:2 C2:1 | B1:2 r:1 B1:2 r:1 B1:2 r:1 B1:1 D#2 F#2`,
        keys: "@..x--x--x--x",
        pad: "@x-----------",
        solo: `v112 r:2 B4:1 /E5:5~ D5:1 B4:2 D5:1 | E5:2 G5:1 /A5:5~ =G5:2 E5:2 | r:2 G5:1 /B5:5~ A5:1 G5:2 E5:1 | F#5:2 A5:1 /C6:3 B5:2 A5:1 F#5:3
          | G5:1 F#5 E5 F#5 E5 D5 E5 D5 B4 D5 B4 G4 | B4:1 D5 G5 B5 G5 D5 G5 B5 D6 B5:3~ | C6:2 B5:1 A5:2 G5:1 E5:2 G5:1 A5:3 | F#5:1 A5 F#5 D#5 B4 A4 B4 D#5 F#5 A5:3\\`,
        second: "E4:12 | E4:6 G4:6 | G4:12 | A4:12 | B4:12 | G4:6 B4:6 | G4:12 | A4:12",
        jingle: "xxxxxxxxxxxx",
        under: "r:6 B3:2 D4:1 E4:3 | r:12 | r:6 G3:2 C4:1 E4:3 | r:12 | r:6 B3:2 D4:1 E4:3 | r:12 | r:6 C4:2 E4:1 G4:3 | r:12",
        toms: "(............)3 ......h..mml (............)3 h..h..m..mll",
        arp: "@a--a--a--a--",
      },
    },
    solo2: {
      bars: 8,
      chords: "Cmaj7 | D | Bm7 | Em7 | Flyd | C | Am7 D/F# | B7sus B7",
      parts: {
        crash: "x........... (............)3 x........... (............)3",
        kick: "(x..x..x..x..)7 x..x..x..xxx",
        snare: "(..ox..o..x.o)3 ..ox..o..xox (..ox..o..x.o)3 x..x..x.xXxX",
        hat: "x.ox.ox.ox.o",
        open: "..x..x..x..x",
        bass: `C2:2 C2:1 r:2 C2:1 r:2 G1:1 r:2 C2:1 | D2:2 D2:1 r:2 D2:1 r:2 A1:1 r:2 D2:1 | B1:2 B1:1 r:2 B1:1 r:2 F#1:1 r:2 B1:1 | E1:2 E1:1 r:2 E2:1 r:2 D2:1 r:2 B1:1
          | F1:2 F1:1 r:2 F2:1 r:2 C2:1 r:2 A1:1 | C2:2 C2:1 r:2 G2:1 r:2 E2:1 r:2 C2:1 | A1:2 A1:1 r:2 E2:1 F#1:2 F#1:1 r:2 D2:1 | B1:2 B1:1 r:2 B1:1 r:2 D#2:1 r:2 F#2:1`,
        pad: "@x-----------",
        brass: "@x-.x-.......",
        solo: `v112 /E5:2 G5:1 B5:5~ A5:1 G5:2 E5:1 | F#5:2 A5:1 D6:5~ C6:1 A5:2 F#5:1 | /D6:2 B5:1 A5:2 F#5:1 D5 E5 F#5 A5:3 | G5:8~ r:4
          | A5:1 B5 C6 B5 A5 E5 F5:2 A5:1 B5:3~ | C6:2 B5:1 G5:3 E5:1 G5 B5 C6:3 | A4:1 C5 E5 G5 B5 G5 F#5 A5 D6 C6 A5 F#5 | E6:6~ =D#6:4\\ r:2`,
        high: "v50 E5:12 | D5:12 | D5:12 | B4:6 D5:6 | E5:12 | E5:12 | C5:6 D5:6 | E5:6 D#5:6",
        flute: "r:12 | r:12 | r:12 | r:6 !G5:2 E5:4~ | r:12 | r:12 | r:12 | r:12",
        jingle: "xxxxxxxxxxxx",
        toms: "(............)3 ......h..mml (............)3 h..h..m..mll",
        glow: "@x-----------",
        arp: "@a--a--a--a--",
        chip: "{Cmaj7}:6 {Cmaj7}:6 | {D}:6 {D}:6 | {Bm7}:6 {Bm7}:6 | {Em7}:3 {Em7} {Em7} {Em7} | {Flyd}:6 {Flyd}:6 | {C}:6 {C}:6 | {Am7}:6 {D}:6 | {B7sus}:6 {B7}:6",
      },
    },

    // ── the viaduct: no wheels to be heard, and the east going grey ──
    viaduct: {
      bars: 8,
      v: 0.78,
      chords: "Gadd9 | D/F# | Em7 | Cmaj7 | Am7 | G/B | Cadd9 | Dsus D",
      parts: {
        harp: "@012345654321",
        pad: "@x-----------",
        choir: "@x-----------",
        high: `D5:6 G5:6 | F#5:9 A5:3 | G5:6 E5:6 | E5:12 | C5:6 E5:6 | D5:6 G5:6 | E5:3 G5:3 B5:6 | A5:6 F#5:6`,
        cello: "v80 G3:12 | A3:12 | B3:12 | G3:12 | C4:12 | D4:12 | E4:6 G4:6 | G4:6 F#4:6",
        flute: "r:12 | r:12 | r:12 | r:6 G5:2 E5:4~ | r:12 | r:12 | r:12 | r:12",
        bass: "G1:12 | F#1:12 | E1:12 | C2:12 | A1:12 | B1:12 | C2:12 | D2:6 D2:3 D2",
        horn: "r:12 | r:12 | r:12 | r:12 | r:6 E4:2 G4:1 C5:3 | r:6 G4:2 B4:1 D5:3 | r:3 C5:3 B4 G4 | A4:12",
        timp: "r:12 | r:12 | r:12 | r:12 | A1:12 | r:12 | C2:6 C2:6 | D2:6 (D2:1)6",
        ride: "(............)4 (x.....x.....)2 x..x..x..x.. x..x..x..x..",
        snare: "(............)6 ......oooooo ooxooxoxxxXX",
        kick: "(............)6 x........... x..x..x..xxx",
        riser: "(............)7 x...........",
        glow: "@x-----------",
        spark: "@..4..5..6..7",
      },
    },

    // the last call: the strings sing the rails against it, and a turn into A
    // major holds the end off for four more bars
    call3: {
      bars: 12,
      v: 1.08,
      chords: "Cadd9 | G/B | Em7 | Am7 D/F# | Cadd9 | G/B | Am7 D/F# | Cadd9 | G/B | A/C# | Cadd9 D | Em7",
      parts: {
        crash: "x........... (............)3 x........... (............)3 x........... (............)3",
        kick: "(x....xx....x)3 x....x..x..x (x....xx....x)3 x....x..x.xx (x....xx....x)2 x....x..x..x x....xx.....",
        snare: "(...X..o..X.o)3 ...X.oo..XoX (...X..o..X.o)3 ...X..xxoXxX (...X..o..X.o)2 ...X..xx.XxX X...........",
        clap: "(...x.....x..)11 ............",
        hat: "x.ox.ox.ox.o",
        open: "(..x..x..x..x)11 ............",
        chuff: "x.....x.....",
        tom: "(............)7 ......hhmmll (............)2 ......h.mmll ............",
        bass: `C2:2 C2:1 G2:2 r:3 E2:1 D2:2 C2:1 | B1:2 B1:1 D2:2 r:3 G1:1 B1:2 D2:1 | E2:2 E2:1 B1:2 r:3 G1:1 E1:2 G1:1 | A1:2 A1:1 E2:2 r:1 F#1:2 F#1:1 A1:2 D2:1
          | C2:2 C2:1 G2:2 r:3 E2:1 D2:2 C2:1 | B1:2 B1:1 D2:2 r:3 D2:1 G2:2 D2:1 | A1:2 A1:1 E2:2 r:1 F#1:2 F#1:1 A1:2 B1:1 | C2:2 C2:1 E2:2 r:3 G2:1 E2:2 C2:1
          | B1:2 B1:1 D2:2 r:3 G2:1 D2:2 B1:1 | C#2:2 C#2:1 E2:2 r:3 A1:1 C#2:2 E2:1 | C2:2 C2:1 G1:2 r:1 D2:2 D2:1 A1:2 D2:1 | E1:2 E1:1 B1:2 r:1 E2:2 D2:1 B1:2 G1:1`,
        pad: "@x-----------",
        high: `C5:3 G4:3 C5:2 D5:1 G4:3 | G4:3 D5:3 G5:2 D5:1 B4:3 | E4:3 B4:3 E5:2 D5:1 B4:3 | C5:3 A4:3 D5:2 C5:1 A4:3
          | C5:3 G4:3 C5:2 D5:1 G4:3 | G4:3 D5:3 B4:2 D5:1 G5:3 | C5:3 E5:3 D5:2 C5:1 A4:3 | G4:3 C5:3 E5:2 G5:1 E5:3
          | D5:3 G5:3 D5:2 B4:1 G4:3 | A4:3 E5:3 C#5:2 E5:1 A4:3 | E5:3 C5:3 D5:2 A4:1 F#4:3 | E4:3 B4:3 E5:6`,
        horn: `E4:3 G4:6 r:3 | D4:3 G4:6 r:3 | G4:6 D4:6 | E4:6 D4:3 !D4:2 E4:1 | E4:3 G4:6 r:3 | D4:3 B4:6 r:3 | C5:6 A4:6 | G4:6 !E4:2 G4:1 C5:3
          | B4:9 G4:3 | A4:6 E4:6 | G4:6 F#4:6 | G4:6 E4:6`,
        lead: `/G5:3 E5:6~ D5:2 E5:1 | D5:3 B4:6~ A4:2 B4:1 | E5:2 D5:1 B4:2 A4:1 G4:3 B4:3 | A4:2 C5:1 D5:2 E5:1 F#5:3 r:3
          | /G5:3 E5:6~ D5:2 E5:1 | /B5:3 G5:6~ F#5:2 G5:1 | A5:2 G5:1 E5:3 F#5:2 E5:1 D5:3 | E5:7~ r:5
          | /B5:3 G5:6~ F#5:2 G5:1 | A5:2 G5:1 E5:3 C#5:2 D5:1 E5:3 | /G5:3 E5:3 F#5:2 E5:1 D5:3 | E5:7~ r:5`,
        lead2: `/E5:3 C5:6~ B4:2 C5:1 | B4:3 G4:6~ F#4:2 G4:1 | B4:2 B4:1 G4:2 F#4:1 E4:3 G4:3 | E4:2 A4:1 A4:2 C5:1 D5:3 r:3
          | /E5:3 C5:6~ B4:2 C5:1 | /G5:3 D5:6~ D5:2 D5:1 | E5:2 E5:1 C5:3 D5:2 C5:1 A4:3 | C5:7~ r:5
          | /G5:3 D5:6~ D5:2 D5:1 | E5:2 E5:1 C#5:3 A4:2 B4:1 C#5:3 | /E5:3 C5:3 D5:2 C5:1 A4:3 | B4:7~ r:5`,
        flute: `G5:3 E5:6~ r:3 | D5:3 B4:6~ r:3 | r:12 | r:12 | G5:3 E5:6~ r:3 | B5:3 G5:6~ r:3 | r:12 | r:6 !G5:2 E5:4~
          | B5:3 G5:6~ r:3 | r:12 | r:12 | r:6 !G5:2 E5:4~`,
        bell: "r:12 | r:12 | r:12 | r:9 F#5:1 A5 D6 | r:12 | r:12 | r:12 | r:6 G5:1 C6 E6 G6 E6 D6 | r:12 | r:12 | r:12 | r:12",
        second: "r:12 | r:12 | r:12 | r:12 | E4:12 | D4:12 | E4:6 D4:6 | E4:12 | D4:12 | E4:12 | G4:6 F#4:6 | G4:12",
        jingle: "xxxxxxxxxxxx",
        under: "C4:12 | B3:12 | B3:6 D4:6 | C4:6 A3:6 | C4:12 | D4:12 | C4:6 D4:6 | C4:12 | D4:12 | C#4:12 | E4:6 D4:6 | B3:12",
        toms: "(............)3 ......h..mml (............)3 ............ (............)3 ......hhmmll",
        arp: "@a--a--a--a--",
        spark: "@7.65.67.65.6",
        glow: "@x-----------",
        hit: "C3:3 r:9 | r:12 | r:12 | r:12 | C3:3 r:9 | r:12 | r:12 | r:12 | B2:3 r:9 | r:12 | r:12 | E3:3 r:9",
      },
    },

    // ── SIGNAL BOX: one bar is one set of points (1.6 s). Block bells, a lever
    // to the left, a lever to the right, and the train a semitone nearer ──
    levers: {
      bars: 8,
      bpm: 150,
      chords: "Em | F | F#m7b5 | G | Am7 | A#dim7 | B7sus | B7",
      parts: {
        kick2: "x.....x..... x.....x..... x.....x..... x.....x..... x.....x..... x.....x..... x..x..x..x.. x..x..x..x..",
        tack: "x..x..x..x..",
        tick: "(....xo....xo)6 (.xx.xx.xx.xx)2",
        shaker: "x.xx.xx.xx.x",
        bass: `v75 E1:2 r:3 E1:1 r:3 E1:2 B1:1 | F1:2 r:3 F1:1 r:3 F1:2 C2:1 | F#1:2 r:3 F#1:1 r:3 F#1:2 A1:1 | G1:2 r:3 G1:1 r:2 B1:1 D2:2 G#1:1
          | A1:2 r:3 A1:1 r:3 A1:2 E2:1 | A#1:2 r:3 A#1:1 r:2 C#2:1 E2:2 A#1:1 | B1:2 r:3 B1:1 r:3 B1:2 F#1:1 | B1:2 r:1 B1:2 r:1 B1:2 r:1 B1:1 D#2 F#2`,
        cello: "@x-xx-xx-xx-x",
        vibes: `G4:3 E4:5 B4:1 r:3 | A4:3 F4:5 C5:1 r:3 | C5:3 A4:3 F#4:2 A4:1 r:3 | B4:3 G4:3 D5:2 B4:1 r:3
          | C5:3 A4:5 E5:1 r:3 | C#5:3 A#4:3 E5:2 G5:1 r:3 | E5:3 B4:3 F#5:3 r:3 | D#5:3 F#5 A5 B5`,
        bell: "r:9 B5:1 r:1 B5:1 | r:9 A5:1 r:1 A5:1 | r:9 C6:1 r:1 C6:1 | r:9 B5:1 r:1 B5:1 | r:9 C6:1 r:1 C6:1 | r:9 C#6:1 r:1 C#6:1 | r:9 B5:1 r:1 B5:1 | r:9 B5:1 B5 B5",
        air: "@x-----------",
        timp: "E2:3 r:9 | r:12 | r:12 | G2:3 r:9 | r:12 | r:12 | B1:3 r:9 | B1:6 (B1:1)6",
        flute: "r:12 | r:12 | r:12 | r:6 G5:2 E5:4~ | r:12 | r:12 | r:12 | r:12",
      },
    },

    // ── DEPARTURE: the whole consist moving ──
    consist: {
      bars: 4,
      bpm: 140,
      chords: "Em7 | F | Em7 | B7",
      parts: {
        crash: "x........... ............ x........... ............",
        kick: "(x..x..x..x..)3 x..x..x..xxx",
        snare: "(..ox..o..x.o)3 x.xx.xx.xXxX",
        chuff: "XxxXxxXxxXxx",
        open: "..x..x..x..x",
        tack: "x.....x.....",
        bass: `E1:2 E1:1 r:2 E2:1 r:2 D2:1 r:2 B1:1 | F1:2 F1:1 r:2 F2:1 r:2 C2:1 r:2 A1:1 | E1:2 E1:1 r:2 E2:1 r:2 D2:1 r:2 G1:1 | B1:2 B1:1 r:2 B1:1 r:2 D#2:1 r:2 F#2:1`,
        pad: "@x-----------",
        lead: "!E5:2 E5:1 !G5:2 E5:1 D5:2 B4:1 E5:3 | !F5:2 F5:1 !A5:2 F5:1 C5:2 E5:1 F5:3 | !E5:2 E5:1 !G5:2 A5:1 B5:6~ | !A5:2 G5:1 F#5:3 D#5:2 E5:1 F#5:3",
        horn: "!B4:2 B4:1 !B4:2 B4:1 G4:2 G4:1 B4:3 | !C5:2 C5:1 !C5:2 A4:1 A4:2 C5:1 C5:3 | !B4:2 B4:1 !B4:2 D5:1 G4:6 | !F#4:2 B4:1 A4:3 F#4:2 B4:1 D#5:3",
        brass: "!E4:2 E4:1 !E4:2 E4:1 B3:2 B3:1 E4:3 | !F4:2 F4:1 !F4:2 F4:1 A3:2 A3:1 C4:3 | !E4:2 E4:1 !E4:2 E4:1 E4:6 | !D#4:2 D#4:1 D#4:3 B3:2 B3:1 B3:3",
        flute: "r:9 !G5:3 | r:12 | r:6 !G5:2 E5:4~ | r:12",
        timp: "E2:6 E2:6 | F2:6 F2:6 | E2:6 E2:6 | B1:6 (B1:1)6",
        arp: "@a--a--a--a--",
        hit: "E3:3 E3:6 E3:3 | F3:3 F3:6 F3:3 | E3:3 E3:9 | B2:3 B2:6 B2:3",
      },
    },
    // the whistle calls it as it always does, and the cornets answer upside down
    steam: {
      bars: 8,
      bpm: 140,
      chords: "Cadd9 | G/B | Em7 | Am7 B7 | Cadd9 | G/B | A7 | B7sus B7",
      parts: {
        crash: "x........... (............)3 x........... (............)3",
        kick: "(x..x..x..x..)7 x..x..x..xxx",
        snare: "(..ox..o..x.o)3 ..ox..o..XoX (..ox..o..x.o)3 x.xx.xx.xXxX",
        clap: "...x.....x..",
        chuff: "XooXooXooXoo",
        open: "..x..x..x..x",
        tom: "(............)3 ......h..mml (............)3 ......hhmmll",
        bass: `C2:2 C2:1 r:2 G1:1 r:2 C2:1 r:2 E2:1 | B1:2 B1:1 r:2 G1:1 r:2 B1:1 r:2 D2:1 | E2:2 E2:1 r:2 B1:1 r:2 G1:1 r:2 E1:1 | A1:2 A1:1 r:2 E2:1 B1:2 B1:1 r:2 D#2:1
          | C2:2 C2:1 r:2 G1:1 r:2 C2:1 r:2 E2:1 | B1:2 B1:1 r:2 D2:1 r:2 G2:1 r:2 D2:1 | A1:2 A1:1 r:2 C#2:1 r:2 E2:1 r:2 G2:1 | B1:2 B1:1 r:2 F#2:1 r:2 B1:1 r:2 D#2:1`,
        pad: "@x-----------",
        brass: "@x-.x-.X--... ............",
        lead: `/G5:3 E5:6~ D5:2 E5:1 | B4:3 D5:6~ E5:2 F#5:1 | G5:2 F#5:1 E5:2 D5:1 B4:3 E5:3 | C5:2 E5:1 A5:3 B5:2 A5:1 F#5:3
          | /E5:3 G5:6~ A5:2 G5:1 | /B5:3 G5:6~ F#5:2 G5:1 | A5:2 G5:1 E5:3 C#5:2 E5:1 G5:3 | /F#5:6~ D#5:3 r:3`,
        lead2: `/E5:3 C5:6~ B4:2 C5:1 | G4:3 B4:6~ B4:2 D5:1 | E5:2 D5:1 B4:2 B4:1 G4:3 B4:3 | A4:2 C5:1 E5:3 F#5:2 F#5:1 D#5:3
          | /C5:3 E5:6~ E5:2 E5:1 | /G5:3 D5:6~ D5:2 D5:1 | E5:2 E5:1 C#5:3 A4:2 C#5:1 E5:3 | /B4:6~ A4:3 r:3`,
        flute: "G5:3 E5:6~ r:3 | D5:3 B4:6~ r:3 | r:12 | r:12 | G5:3 E5:6~ r:3 | B5:3 G5:6~ r:3 | r:12 | r:12",
        high: "v50 C5:12 | D5:12 | B4:12 | C5:6 B4:6 | G5:12 | G5:12 | E5:12 | E5:6 D#5:6",
        arp: "@a-a-a-a-a-a-",
      },
    },
    cutting: {
      bars: 4,
      bpm: 140,
      chords: "Am7 | B7 | Cmaj7 | D7",
      parts: {
        crash: "x........... (............)3",
        kick: "x.x.x.x.x.x. x.x.x.x.x.x. x.x.x.x.x.x. x.x.x.x.xxxx",
        snare: "..x...x...x. ..x...x...x. ..x...x...x. ..x.x.x.xXxX",
        clap: "..x...x...x.",
        hat: "xxxxxxxxxxxx",
        tack: "x...x...x...",
        bass: "A1:2 A2 A1 G2 E2 C2 | B1:2 B2 B1 A2 F#2 D#2 | C2:2 C3 C2 B2 G2 E2 | D2:2 A2 D2 C3 A2 F#2",
        pad: "@x-----------",
        brass: "![A3 C4 E4]:2 r:2 ![A3 C4 E4]:2 r:2 ![A3 C4 E4]:2 r:2 | ![B3 D#4 F#4]:2 r ![B3 D#4 F#4] r ![B3 D#4 F#4] r | ![C4 E4 G4]:2 r ![C4 E4 G4] r ![C4 E4 G4] r | ![D4 F#4 A4]:2 r ![D4 F#4 A4] r ![D4 F#4 A4] r",
        lead: "A4:2 C5 E5 G5 E5 C5 | B4:2 D#5 F#5 A5 F#5 D#5 | C5:2 E5 G5 B5 G5 E5 | D5:2 F#5 A5 C6 A5 F#5",
        flute: "G5:4 E5:8~ | A5:4 F#5:8~ | B5:4 G5:8~ | C6:4 A5:8~",
        timp: "A1:4 A1 A1 | B1:4 B1 B1 | C2:4 C2 C2 | D2:4 D2 D2",
        arp: "@a-a-a-a-a-a-",
      },
    },

    // ── THE CONNECTION. Double time: kick and snare on every beat. The
    // whistle calls its two old notes over chords that keep rising ...
    hurtle: {
      bars: 4,
      bpm: 152,
      chords: "Em | Cmaj7 | D | B7sus B",
      parts: {
        crash: "x........... (............)3",
        kick: "(x..x..x..x..)3 x..x..x..xxx",
        snare: "(..x..x..x..x)2 ..x..x..x.xx xxxxxxxXxXxX",
        chuff: "XxxXxxXxxXxx",
        tack: "x.....x.....",
        open: "..x..x..x..x",
        bass: "(E1:2 E1:1)2 E2:2 E1:1 D2:2 B1:1 | (C2:2 C2:1)2 G2:2 C2:1 E2:2 C2:1 | (D2:2 D2:1)2 A2:2 D2:1 F#2:2 D2:1 | (B1:2 B1:1)2 (B1:1 B1 B1)2",
        pad: "@x-----------",
        choir: "@x-----------",
        flute: "!G5:3 E5:9~ | !G5:3 E5:9~ | !A5:3 F#5:9~ | r:6 !B5:6~",
        chime: "B4:3 B4:9 | E5:3 B4:9 | F#5:3 D5:9 | r:6 F#5:6",
        lead: "r:12 | r:6 E5:2 G5:1 B5:3 | r:6 F#5:2 A5:1 D6:3 | !E5:2 F#5:1 E5:3 D#5:2 F#5:1 B5:3",
        brass: "@X-.x-.X--.x.",
        timp: "E2:6 E2:6 | C2:6 C2:6 | D2:6 D2:6 | B1:6 (B1:1)6",
        riser: "(............)3 x...........",
        arp: "@a-a-a-a-a-a-",
        hit: "E3:12 | r:12 | r:12 | r:6 B2:2 B2:1 B2:3",
      },
    },
    // ... and the G turns to G sharp
    daybreak: {
      bars: 8,
      bpm: 152,
      chords: "E | B/D# | C#m7 | A B | E | E/G# | A B | E",
      parts: {
        crash: "x........... (............)3 x........... (............)3",
        kick: "(x..x..x..x..)7 x..x..x..xxx",
        snare: "(..x..x..x..x)3 ..x..x..xXxX (..x..x..x..x)3 ..x..xx.xXxX",
        clap: "...x.....x..",
        chuff: "XooXooXooXoo",
        open: "..x..x..x..x",
        tom: "(............)3 ......hhmmll (............)3 ......hhmmll",
        bass: `(E2:2 E1:1)2 B1:2 E1:1 G#1:2 E1:1 | (D#2:2 D#2:1)2 B1:2 D#2:1 F#2:2 D#2:1 | (C#2:2 C#2:1)2 G#1:2 C#2:1 E2:2 C#2:1 | (A1:2 A1:1)2 (B1:2 B1:1)2
          | (E2:2 E1:1)2 B1:2 E1:1 G#1:2 B1:1 | (G#1:2 G#1:1)2 B1:2 G#1:1 E2:2 G#1:1 | (A1:2 A1:1)2 (B1:2 B1:1)2 | (E2:2 E1:1)2 G#1:2 B1:1 E2:2 D2:1`,
        pad: "@x-----------",
        choir: "@x-----------",
        lead: `/G#5:3 E5:6~ D#5:2 E5:1 | D#5:3 B4:6~ A4:2 B4:1 | E5:2 D#5:1 B4:2 A4:1 G#4:3 B4:3 | A4:2 B4:1 C#5:2 E5:1 F#5:3 r:3
          | /G#5:3 E5:6~ D#5:2 E5:1 | /B5:3 G#5:6~ F#5:2 G#5:1 | A5:2 G#5:1 E5:3 F#5:2 E5:1 D#5:3 | E5:7~ r:5`,
        lead2: `/E5:3 B4:6~ B4:2 B4:1 | B4:3 F#4:6~ F#4:2 F#4:1 | C#5:2 B4:1 G#4:2 F#4:1 E4:3 G#4:3 | E4:2 G#4:1 A4:2 C#5:1 D#5:3 r:3
          | /E5:3 B4:6~ B4:2 B4:1 | /G#5:3 E5:6~ D#5:2 E5:1 | E5:2 E5:1 C#5:3 D#5:2 C#5:1 B4:3 | B4:7~ r:5`,
        flute: "!G#5:3 E5:6~ r:3 | D#5:3 B4:6~ r:3 | r:12 | r:12 | !G#5:3 E5:6~ r:3 | !B5:3 G#5:6~ r:3 | r:12 | r:6 !G#5:2 E5:4~",
        horn: `r:3 E4:2 G#4:1 B4:3 r:3 | r:3 D#4:2 F#4:1 B4:3 r:3 | G#4:6 E4:6 | E4:6 F#4:3 !F#4:2 A4:1
          | r:3 E4:2 G#4:1 B4:3 r:3 | r:3 E4:2 G#4:1 E5:3 r:3 | C#5:6 B4:6 | G#4:12`,
        bell: "r:12 | r:12 | r:12 | r:9 B5:1 D#6 F#6 | r:12 | r:12 | r:12 | (E5:1 G#5 B5 E6 B5 G#5)2",
        timp: "E2:6 B1:6 | r:12 | r:12 | A1:6 B1:6 | E2:6 B1:6 | r:12 | A1:6 B1:6 | E2:6 (E2:1)6",
        arp: "@a-a-a-a-a-a-",
        hit: "E3:12 | r:12 | r:12 | r:12 | E3:12 | r:12 | r:12 | r:12",
      },
    },
    // the old two notes once more each time, and each time they turn: once by
    // way of C and D, and then the long way round, through A minor and B
    arrival: {
      bars: 8,
      bpm: 152,
      chords: "C | D | E | C#m7 | Am7 | B7 | E | E",
      parts: {
        crash: "x........... ............ x........... ............ x........... ............ x........... ............",
        kick: "(x..x..x..x..)7 x..x..x..xxx",
        snare: "(..x..x..x..x)3 ..x..x..xXxX (..x..x..x..x)3 x.xx.xx.xXxX",
        clap: "...x.....x..",
        chuff: "XooXooXooXoo",
        open: "..x..x..x..x",
        tom: "(............)3 ......hhmmll (............)3 ......hhmmll",
        bass: `(C2:2 C2:1)2 G1:2 C2:1 E2:2 C2:1 | (D2:2 D2:1)2 A1:2 D2:1 F#2:2 D2:1 | (E2:2 E1:1)2 B1:2 E1:1 G#1:2 B1:1 | (C#2:2 C#2:1)2 G#1:2 C#2:1 E2:2 D2:1
          | (A1:2 A1:1)2 E2:2 A1:1 C2:2 A1:1 | (B1:2 B1:1)2 F#2:2 B1:1 D#2:2 F#2:1 | (E2:2 E1:1)2 B1:2 E1:1 G#1:2 B1:1 | (E2:2 E1:1)2 G#1:2 B1:1 E2:2 B1:1`,
        pad: "@x-----------",
        choir: "@x-----------",
        flute: "!G5:3 E5:9~ | !A5:3 F#5:9~ | !B5:3 G#5:9~ | r:12 | !G5:3 E5:9~ | !A5:3 F#5:9~ | !B5:3 E6:9~ | -:9 r:3",
        lead: `/G5:3 E5:6~ D5:2 E5:1 | /A5:3 F#5:6~ E5:2 F#5:1 | /B5:3 G#5:7~ r:2 | r:6 E5:2 F#5:1 G#5:3
          | /G5:3 E5:3 G5:2 A5:1 B5:3 | /A5:3 F#5:3 A5:2 B5:1 D#6:3 | B5:3 G#5:9~ | E5:8~ r:4`,
        lead2: `/E5:3 C5:6~ B4:2 C5:1 | /F#5:3 D5:6~ C#5:2 D5:1 | /G#5:3 E5:7~ r:2 | r:6 C#5:2 D#5:1 E5:3
          | /E5:3 C5:3 E5:2 E5:1 G5:3 | /F#5:3 D#5:3 F#5:2 F#5:1 A5:3 | G#5:3 E5:9~ | B4:8~ r:4`,
        horn: `E4:6 G4:6 | F#4:6 A4:6 | G#4:6 B4:6 | B4:3 G#4:3 E4:6 | E4:6 G4:6 | F#4:6 A4:6 | r:6 !B4:2 G#4:1 E4:3 | r:3 !E4:2 G#4:1 B4:6`,
        brass: "@x-.x-.X--... ............",
        high: "v50 C5:12 | D5:12 | E5:12 | E5:12 | C5:12 | D#5:12 | E5:12 | G#5:12",
        bell: "r:12 | r:12 | (E5:1 G#5 B5 E6 B5 G#5)2 | (E5:1 G#5 B5 E6 B5 G#5)2 | r:12 | r:12 | (E5:1 G#5 B5 E6 B5 G#5)2 | (E5:1 G#5 B5 E6 B5 G#5)2",
        timp: "C2:6 C2:6 | D2:6 D2:6 | E2:6 B1:6 | E2:12 | A1:6 A1:6 | B1:6 (B1:1)6 | E2:6 B1:6 | E2:6 (E2:1)6",
        arp: "@a-a-a-a-a-a-",
      },
    },

    // ── the title, before anyone has touched the plunger ──
    title: {
      bars: 8,
      bpm: 100,
      chords: "Cadd9 | G/B | Em7 | Am7 D/F# | Cadd9 | G/B | Am7 D/F# | Em7",
      parts: {
        flute: `G5:3 E5:6~ D5:2 E5:1 | D5:3 B4:7~ r:2 | E5:2 D5:1 B4:2 A4:1 G4:3 B4:3 | A4:2 C5:1 D5:2 E5:1 F#5:4 r:2
          | G5:3 E5:6~ D5:2 E5:1 | B5:3 G5:6~ F#5:2 G5:1 | A5:2 G5:1 E5:3 F#5:2 E5:1 D5:3 | E5:8~ r:4`,
        air: "@x-----------",
        pad: "(r:12 |)4 C4:12 | B3:12 | C4:6 D4:6 | B3:12",
        harp: "@0.12.32.12.3",
        bass: "r:12 | r:12 | r:12 | r:12 | C2:11 r:1 | B1:11 r:1 | A1:6 F#1:5 r:1 | E1:11 r:1",
        tack: "(............)4 (x.....x.....)4",
        tick: "(............)4 (....oo....oo)4",
      },
    },
    title2: {
      bars: 4,
      bpm: 100,
      chords: "Cadd9 | D | Em7 | Em9",
      parts: {
        pad: "@x-----------",
        air: "@x-----------",
        horn: "E4:2 G4:1 C5:6 r:3 | F#4:2 A4:1 D5:6 r:3 | r:12 | r:12",
        flute: "r:12 | r:12 | G5:3 E5:9~ | r:12",
        harp: "@0.12.32.12.3",
        bell: "r:12 | r:12 | r:12 | r:3 E5:2 B5:1 E6:6",
        bass: "C2:11 r:1 | D2:11 r:1 | E1:12 | -:9 r:3",
        tack: "x.....x..... x.....x..... x.....o..... o...........",
        tick: "....oo....oo ....oo....oo ....oo...... ............",
      },
    },

    // ── the tail lamp going away ──
    tail: {
      bars: 4,
      bpm: 96,
      chords: "Cadd9 | G/B | Am7 | Em7",
      parts: {
        pad: "@x-----------",
        air: "@x-----------",
        vibes: "G4:2 B4:1 E5:3 D5:2 B4:1 G4:3 | D5:3 B4:2 A4:1 G4:6 | C5:2 B4:1 G4:3 E4:3 G4:3 | E4:12",
        flute: "r:12 | r:12 | r:12 | v60 G5:3 E5:9~",
        bass: "C2:11 r:1 | B1:11 r:1 | A1:11 r:1 | E1:12",
        tack: "x.....x..... x.....x..... x.....o..... o...........",
        tick: "....oo....oo ....oo....oo ....oo...... ............",
      },
    },

    // ── signing the waybill ──
    waybill: {
      bars: 8,
      bpm: 120,
      chords: "Em9 | A7 | Cmaj7 | G/B | Em9 | A7 | Cmaj7 D | Em9",
      parts: {
        kick: "x....xx.....",
        brush: "(..ox..o..x.o)7 ..ox..o..xoo",
        tack: "x.....x.....",
        tick: "....xo....xo",
        bass: `E1:2 ?E1:1 B1:2 r:3 D2:1 E2:2 B1:1 | A1:2 ?A1:1 E2:2 r:3 E2:1 C#2:2 A1:1 | C2:2 ?C2:1 G1:2 r:3 G1:1 A1:2 C2:1 | B1:2 ?B1:1 D2:2 r:3 D2:1 G2:2 D2:1
          | E1:2 ?E1:1 B1:2 r:3 D2:1 E2:2 B1:1 | A1:2 ?A1:1 E2:2 r:3 E2:1 C#2:2 A1:1 | C2:2 ?C2:1 G1:2 r:1 D2:2 D2:1 A1:2 D2:1 | E1:2 ?E1:1 B1:2 r:7`,
        keys: "@x-..x--..x-.",
        pad: "@x-----------",
        vibes: `r:3 B4:2 D5:1 E5:3 D5:2 B4:1 | r:3 C#5:2 E5:1 G5:3 E5:3 | r:3 B4:2 C5:1 E5:3 D5:2 C5:1 | D5:3 B4:3 r:6
          | r:3 B4:2 D5:1 E5:3 G5:2 E5:1 | r:3 C#5:2 E5:1 A5:3 G5:3 | E5:2 D5:1 B4:3 A4:2 D5:1 F#5:3 | E5:6 r:6`,
        flute: "r:12 | r:12 | r:12 | r:6 v60 G5:2 E5:4~ | r:12 | r:12 | r:12 | r:6 v60 G5:2 E5:4~",
      },
    },

    // ── stingers ──
    // a whistle going past: it drops as it goes
    gone: {
      bars: 1,
      bpm: 112,
      chords: "Cmaj7 Em9",
      parts: {
        flute: "!G5:3 E5:9\\",
        chime: "E5:3 B4:9\\",
        vibes: "r:3 B4:2 G4:1 F#4:2 D4:1 E4:3",
        cello: "G3:6 E3:6",
        timp: "C2:6 E2:6",
        tack: "x.....x.....",
        tick: "....xo....oo",
      },
    },
    // the banking engine puts its shoulder to it
    shove: {
      bars: 1,
      chords: "D G",
      parts: {
        lead: "!A4:2 D5:1 F#5:3 !G5:2 A5:1 B5:3",
        brass: "![A3 D4 F#4]:2 [A3 D4 F#4]:1 [A3 D4 F#4]:3 ![B3 D4 G4]:5 r:1",
        bell: "r:6 G5:1 B5 D6 G6:3",
        chuff: "X.xx.xX..o..",
        kick: "x..x..x.....",
      },
    },
    // the whistle in iron, and it lands in the major
    mails: {
      bars: 1,
      chords: "A7 B7 E E",
      parts: {
        lead: "!G5:2 E5:1 !A5:3 !G#5:6~",
        horn: "!E4:2 C#4:1 !F#4:3 !E4:6",
        brass: "![G3 C#4]:2 [G3 C#4]:1 ![A3 D#4]:3 ![G#3 B3 E4]:6",
        bell: "r:6 E5:1 G#5 B5 E6 G#6 B5",
        timp: "A1:3 B1 E2:6",
        snare: "x.xx.xX.....",
        crash: "......X.....",
      },
    },
    // under the last of the count, and up to the C that tail opens on
    sorted: {
      bars: 1,
      bpm: 104,
      chords: "Am9 B7sus",
      parts: {
        harp: "A3:1 C4 E4 G4 B4 C5 B3 E4 F#4 B4 E5 F#5",
        vibes: "r:6 E5:2 F#5:1 B5:3",
        tick: "xxxxxxxxx...",
        bass: "A1:6 B1:5 r:1",
      },
    },
    rightAway: {
      bars: 1,
      bpm: 132,
      chords: "D/F# Em9",
      parts: {
        lead: "!A4:2 D5:1 F#5:3 !G5:2 E5:4~",
        horn: "!D4:2 F#4:1 A4:3 !B4:6",
        brass: "!A3:2 A3:1 D4:3 !G4:6",
        timp: "F#2:6 E2:6",
        crash: "......x.....",
        chuff: "x..x..X..o..",
        kick: "x..x..x.....",
      },
    },
  },

  states: {
    attract: { play: ["title", "title2"], once: true, v: 0.9 },
    ready: { play: ["ready"], v: 0.85 },
    main: {
      play: ["pull", "rails", "call", "rails2", "gradient", "call2", "moor", "junction", "solo", "solo2", "viaduct", "call3"],
    },
    mode: { play: ["levers"], v: 1.15 },
    multiball: { play: ["consist", "steam", "cutting"], v: 0.95 },
    wizard: { play: ["hurtle", "daybreak", "arrival"], from: 1, v: 0.9 },
    over: { play: ["tail"], once: true, v: 0.85 },
    initials: { play: ["waybill"], v: 0.85 },
  },
  stings: { lost: "gone", saved: "shove", jackpot: "mails", bonus: "sorted", start: "rightAway" },
  fill: { snare: "xxX", tom: "hml", kick: "x.x" },
};

// The bass is two instruments on one line, and both are dark: one that holds,
// for the weight, and a thumbed one that says where the notes begin. Where the
// wheels are out of hearing the first is alone.
for (const name of ["pull", "rails", "call", "rails2", "gradient", "call2", "junction", "solo", "solo2", "call3", "levers", "consist", "steam", "cutting", "hurtle", "daybreak", "arrival", "waybill"]) {
  const { parts } = song.sections[name];
  parts.thumb = parts.bass;
}

export default song;
