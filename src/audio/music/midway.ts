import type { Song } from "../notation";

/**
 * MIDNIGHT MIDWAY: "The Barker's Waltz-That-Isn't". C major, 158 bpm. The
 * tunes are the table's own from its first chip version.
 *
 * The HOOK is the chorus: four notes in the rhythm 3+3+2+2, a horn that
 * slides in with an answer, then a chromatic step up into the next go. The
 * park claps along on two and four. The WALK is the verse: a clown in shoes
 * that squeak, one wide step up and two long ones down, a ghost note above
 * every step. The old joke of the title is that this is a carousel waltz
 * squared off into four; the middle of the piece lets it go round in three, at
 * the same beat, with sixteen bars of waltz laid over twelve of the song's.
 *
 * The tuba has the oom of the oom-pah until the string bass takes it away.
 * Both are round: the top of this band belongs to the steam and the brass.
 */

const WALK = `E5:2 r:1 ?C6 !A5:2 r:1 ?E6 G5:2 r:1 ?C6 C5:2 r | F5:2 r:1 ?A5 !C6:4 A5:2 r:1 ?C6 D5:2 r
  | E5:2 r:1 ?C6 G5:2 r:1 ?E6 !C6:2 r:1 B5 C6 A5 G5 E5 | B5:2 r:1 ?D6 G5:2 r D5 r:6
  | E5:2 r:1 ?C6 !A5:2 r:1 ?E6 G5:2 r:1 ?C6 C5:2 r | F5:2 r:1 ?A5 C6:2 r:1 ?D6 !D#6:4 C6:2 r
  | B5:2 r:1 ?D6 A5:2 r:1 ?D6 G5:2 r:1 ?B5 F5:2 D#5 | E5:2 r:1 ?G5 C5:4 r:8`;

const HOOK = `/A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 B5:2 A5 r:4 A#5:1 B5 | !C6:3 G5 E5:2 G5 r:4 G5:1 G#5 | A5:6~ r:2 E5:4 r:2 G5:1 G#5
  | /A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 E6:2 D6:4 r:2 D6:1 C#6 | !C6:3 A5 G5:2 E5:4 r:2 A#4:1 B4 | C5:6~ r:10`;

const song: Song = {
  title: "The Barker's Waltz-That-Isn't",
  bpm: 158,
  steps: 16,
  beat: 4,
  key: { tonic: 60, scale: [0, 2, 4, 5, 7, 9, 11] },
  chords: {
    C6: "G3 C4 E4 A4",
    "C/E": "G3 C4 E4 G4",
    "C/G": "G3 C4 E4 G4",
    C9: "G3 Bb3 D4 E4",
    C9sus: "G3 Bb3 D4 F4",
    "C7/E": "G3 Bb3 C4 E4",
    "C#dim7": "G3 Bb3 C#4 E4",
    Dm7: "F3 A3 C4 D4",
    D9: "F#3 A3 C4 E4",
    D13: "F#3 C4 E4 B4",
    "D#dim7": "F#3 A3 C4 D#4",
    E7: "G#3 B3 D4 E4",
    "E7/G#": "E3 B3 D4 G#4",
    F6: "F3 A3 C4 D4",
    Fmaj9: "A3 C4 E4 G4",
    Fm6: "F3 Ab3 C4 D4",
    "F#dim7": "F#3 A3 C4 Eb4",
    G6: "B3 D4 E4 A4",
    G7: "F3 B3 D4 G4",
    G9: "F3 A3 B3 D4",
    G13: "F3 A3 B3 E4",
    G7sus: "F3 G3 C4 D4",
    Ab6: "C4 Eb4 F4 Bb4",
    Am7: "A3 C4 E4 G4",
    Am9: "G3 C4 E4 B4",
    A7: "G3 A3 C#4 E4",
    Bb6: "D4 F4 G4 C5",
  },
  echo: { steps: 3, feedback: 0.3, tone: 3800 },
  reverb: { secs: 1.1, tone: 6200 },
  gain: 0.625,
  tracks: {
    kick: { i: "kick", v: 0.62, drum: true },
    kick2: { i: "kickTight", v: 0.56, drum: true },
    snare: { i: "snare", v: 0.56, drum: true, rev: 0.12 },
    brush: { i: "snareSoft", v: 0.56, drum: true, rev: 0.1, pan: 0.08 },
    roll: { i: "snareRoll", v: 0.55, pan: 0.06, rev: 0.12 },
    clap: { i: "clap", v: 0.66, drum: true, rev: 0.22, pan: -0.14 },
    clap2: { i: "clap", v: 0.6, drum: true, rev: 0.3, pan: 0.5 },
    rim: { i: "rim", v: 0.5, drum: true, rev: 0.2, pan: 0.35 },
    hat: { i: "hat", v: 0.64, drum: true, pan: 0.38 },
    open: { i: "hatOpen", v: 0.5, drum: true, pan: 0.38 },
    ride: { i: "ride", v: 0.4, drum: true, pan: -0.45 },
    crash: { i: "crash", v: 0.62, drum: true, pan: -0.15, rev: 0.1 },
    tom: { i: "tom", v: 0.4, drum: true, n: 48, rev: 0.15 },
    timp: { i: "timpani", v: 0.66, rev: 0.25, ring: true },
    riser: { i: "riser", v: 0.36, drum: true, rev: 0.2 },

    bass: { i: "tuba", v: 0.65 },
    gut: { i: "gutBass", v: 0.6 },
    sub: { i: "sub", v: 0.24 },

    pah: { i: "brass", v: 0.37, pan: -0.55, rev: 0.12 },
    rag: { i: "pianola", v: 0.3, pan: 0.55, rev: 0.08 },
    organ: { i: "organ", v: 0.18, pan: -0.45, rev: 0.2 },
    pad: { i: "strings", v: 0.29, rev: 0.3 },
    choir: { i: "choir", v: 0.24, rev: 0.35 },
    harp: { i: "harp", v: 0.34, pan: -0.55, echo: 0.2, rev: 0.15 },
    hits: { i: "brass", v: 0.48, pan: -0.32, rev: 0.18 },

    lead: { i: "calliope", v: 0.56, echo: 0.26, rev: 0.2 },
    reed: { i: "square", v: 0.32, pan: 0.26, rev: 0.1 },
    leadBone: { i: "brass", v: 0.66, pan: 0.1, rev: 0.18, echo: 0.1 },
    lead2: { i: "calliope", v: 0.36, pan: -0.38, rev: 0.16 },
    solo: { i: "pianola", v: 0.9, pan: 0.05, echo: 0.16, rev: 0.12 },
    flute: { i: "flute", v: 0.55, echo: 0.3, rev: 0.3 },
    whistle: { i: "flute", v: 0.42, pan: 0.42, echo: 0.3, rev: 0.2 },
    horn: { i: "brass", v: 0.46, pan: 0.38, rev: 0.2 },
    high: { i: "strings", v: 0.24, pan: 0.4, rev: 0.35 },
    box: { i: "musicBox", v: 0.5, pan: 0.22, echo: 0.3, rev: 0.25, ring: true },
    bell: { i: "bell", v: 0.4, pan: 0.45, echo: 0.3, rev: 0.25, ring: true },

    // one of these arrives with each punch on the ride pass
    second: { i: "flute", v: 0.34, pan: -0.5, echo: 0.2, rev: 0.25, from: 0.15 },
    sixteen: { i: "shaker", v: 0.46, drum: true, pan: -0.5, from: 0.33 },
    toms: { i: "tom", v: 0.34, drum: true, n: 48, pan: -0.2, rev: 0.2, from: 0.33 },
    arp: { i: "pulse", v: 0.26, pan: 0.55, echo: 0.25, from: 0.5 },
    under: { i: "brass", v: 0.38, pan: 0.55, rev: 0.2, from: 0.7 },
    bulbs: { i: "musicBox", v: 0.3, pan: -0.5, echo: 0.3, from: 0.95 },
  },

  sections: {
    // ── at the plunger: on tiptoe, with a drum roll that keeps stopping ──
    ready: {
      bars: 8,
      chords: "C6 | C6 | Dm7 | G7 | C6 | C/E | D9 | G7sus G7",
      parts: {
        kick2: "x...............",
        rim: "(....x.......x...)7 ....x...........",
        hat: "(..o...o...o...o.)4 (..o.x.o...o.x.o.)4",
        bass: `C2:2 r:6 G1:2 r:6 | C2:2 r:6 G1:2 r B1:1 r C2 C#2 | D2:2 r:6 A1:2 r:6 | G1:2 r:6 B1:2 r G1:1 r A1 B1
          | C2:2 r:6 G1:2 r:6 | E2:2 r:6 C2:2 r C2:1 r C2 C#2 | D2:2 r:6 F#2:2 r:6 | G2:2 r F2 r D2 r B1 r`,
        rag: "@....x.......x...",
        lead: `v62 r:16 | r:12 G5:1 G#5 A5 r | r:16 | r:12 A5:1 A#5 B5 r | r:16 | r:12 C6:1 B5 C6 r | r:16 | r:16`,
        box: `r:16 | r:16 | r:16 | r:16 | C5:3 E5 G5:2 E5 r:6 | r:16 | F#5:3 A5 C6:2 A5 r:6 | r:16`,
        roll: `r:16 | r:16 | r:16 | v20 D4:4 v28 D4 v38 D4 r | r:16 | r:16 | v20 D4:4 v26 D4 v32 D4 v40 D4 | v48 D4 v60 D4 v76 D4 r`,
        clap2: "(................)4 (....o.......x...)3 ....x...x...X...",
      },
    },

    // ── the gates: the walk to the rhythm of the hook, and the first claps ──
    gate: {
      bars: 4,
      v: 0.95,
      chords: "C6 | Am7 | D9 | G13",
      parts: {
        crash: "x............... (................)2 x...............",
        kick: "(x..x..x.x.......)3 x...............",
        snare: "(X..X..X.X.......)3 X...............",
        clap: "(....x.......X...)3 ................",
        hits: "@(x-.x-.x.x-......)3 x-----------....",
        rag: "@(x..x..x.x.......)3 x...............",
        bass: `C2:2 r:1 C2:2 r:1 C2 r C2:2 r:4 G1:1 G#1 | A1:2 r:1 A1:2 r:1 A1 r A1:2 r:4 C2:1 C#2
          | D2:2 r:1 D2:2 r:1 D2 r D2:2 r:4 F1:1 F#1 | G1:12 r:4`,
        lead: `E5:2 r:1 A5:2 r:1 G5 r C5:2 r:4 F#5:1 G#5 | A5:2 r:1 G5:2 r:1 E5 r C5:2 r:4 E5:1 F5
          | F#5:2 r:1 A5:2 r:1 C6 r A5:2 r:4 A5:1 A#5 | !B5:12~ r:4`,
        reed: `E5:2 r:1 A5:2 r:1 G5 r C5:2 r:4 F#5:1 G#5 | A5:2 r:1 G5:2 r:1 E5 r C5:2 r:4 E5:1 F5
          | F#5:2 r:1 A5:2 r:1 C6 r A5:2 r:4 A5:1 A#5 | !B5:12~ r:4`,
        roll: "r:16 | r:16 | r:16 | v40 D4:4 v60 D4 v85 D4 r",
        whistle: "r:16 | r:16 | r:16 | r:12 G6:1 r E6 r",
        sixteen: "(xooxxooxxooxxoxo)3 xooxxooxxoox....",
        bulbs: "@(4...5...6...7...)3 7.6.5.4.7.6.....",
      },
    },

    // ── A: the walk, with the tuba under it ──
    verse: {
      bars: 8,
      v: 0.86,
      chords: "C6 | F6 | C/E | G7 | C6 | F6 F#dim7 | G9 | C6",
      parts: {
        kick2: "(x.........x.....)3 x.........x.x... (x.........x.....)3 x.....x.........",
        brush: "(....x..o....x.oo)3 ....x..o..oox.xo (....x..o....x.oo)3 ....x...x.x.xxoo",
        hat: "(..x...x...x...x.)3 ..x...x...x.x.x.",
        bass: `C2:3 r:5 G1:3 r:1 A1:2 G1 | F1:3 r:5 A1:3 r:1 C2:2 D2 | E2:3 r:5 C2:3 r:1 A1:2 F#1 | G1:3 r:5 F1:3 r:1 D2:2 B1
          | C2:3 r:5 E2:3 r:1 D2:2 C2 | F1:3 r:5 F#1:3 r:1 A1:2 F#1 | G1:3 r:1 D2:3 r:1 G1:2 A1 B1 D2 | C2:3 r:1 G1:3 r:1 C2:2 r:6`,
        pah: "@(....x.......x...)3 ....x.......x.x. (....x.......x...)3 ....x...x.......",
        rag: "@(....x.......x.o.)3 ....x.x......... (....x.......x.o.)3 ....x...x.......",
        organ: "@x---------------",
        lead: WALK,
        reed: WALK,
        horn: "r:16 | r:16 | r:16 | r:9 D4:1 D#4 E4 F4 F#4 G4:2 | r:16 | r:16 | r:16 | r:16",
        whistle: "r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:10 E6:1 D#6 E6 r G6:2",
        second: `E6:12 D6:4 | C6:12 A5:4 | C6:8 E6 | D6:6 r:10 | E6:12 D6:4 | C6:8 D#6 | D6:8 B5 | C6:6 r:10`,
        sixteen: "xooxxooxxooxxoxo",
        arp: "@a...a...a...a...",
        under: `G4:12 A4:4 | A4:12 F4:4 | G4:8 C5 | B4:6 r:10 | G4:12 A4:4 | A4:16 | B4:8 F4 | E4:6 r:10`,
        bulbs: "@4.5.6.7.6.5.4.5.",
      },
    },

    // ── A again: the trombone walks, the calliope finishes its sentences, and
    //    the oom-pah turns into a bounce ──
    verse2: {
      bars: 8,
      v: 0.94,
      chords: "C6 C#dim7 | Dm7 G7 | C/E Am7 | D9 G7 | C6 C7/E | F6 F#dim7 | C/G G9 | C6 C9",
      parts: {
        crash: "x............... (................)7",
        kick: "(x......x..x.....)3 x......x..x...x. (x......x..x.....)3 x......x..x.x...",
        snare: "(....x..o.o..x..o)3 ....x..o.o..x.oo (....x..o.o..x..o)3 ....x..o....xxoX",
        hat: "(x.x.x.x.x.x.x.x.)3 x.x.x.xoxox.x.x. (x.x.x.x.x.x.x.x.)3 x.x.x.x.x.x.....",
        open: "..............x.",
        gut: `C2:2 r:1 C3 r G2 r:2 C#2:2 r:1 G2 r E2 C#2 C#2 | D2:2 r:1 A2 r D2 r:2 G1:2 r:1 D2 r F2 F2 D#2
          | E2:2 r:1 C3 r G2 r:2 A1:2 r:1 A2 r G2 E2 C#2 | D2:2 r:1 A2 r F#2 r:2 G1:2 r:1 D2 r B1 D2 B1
          | C2:2 r:1 C3 r G2 r:2 E2:2 r:1 C3 r Bb2 G2 E2 | F2:2 r:1 C3 r A2 r:2 F#2:2 r:1 C3 r A2 F#2 F#2
          | G2:2 r:1 C3 r G2 r:2 G1:2 r:1 D2 r F2 D2 B1 | C2:2 r:1 C3 r G2 r:2 Bb1:2 r:1 C2 r D2 E2 E2`,
        sub: `C2:5 r:3 C#2:5 r:3 | D2:5 r:3 G1:5 r:3 | E2:5 r:3 A1:5 r:3 | D2:5 r:3 G1:5 r:3
          | C2:5 r:3 E2:5 r:3 | F2:5 r:3 F#2:5 r:3 | G2:5 r:3 G1:5 r:3 | C2:5 r:3 C2:5 r:3`,
        rag: "@..x...x...x...x.",
        organ: "@x---------------",
        leadBone: `E4:2 r:1 ?C5 !A4:2 r:1 ?E5 G4:4 C4:2 r | F4:2 r:1 ?A4 !C5:4 r:8 | E4:2 r:1 ?C5 !G4:4 r:8 | F#4:2 A4 !C5:3 A4:1 B4:2 G4 D4 r
          | E4:2 r:1 ?C5 !A4:2 r:1 ?E5 G4:2 G4:1 A4 Bb4:2 r | F4:2 r:1 ?C5 A4:4 !C5 A4:2 r | G4:2 r:1 ?C5 G4:2 C5 B4 r:1 ?D5 A4:2 G4 | C5:4 r:12`,
        lead: `r:16 | r:8 F5:2 r:1 ?A5 D5:2 r | r:8 !C6:2 r:1 ?E6 G5:2 r | r:12 B5:1 A#5 B5 D6
          | r:16 | r:12 C6:1 D#6 C6 A5 | r:16 | r:4 E6:1 D#6 E6:2 C6 r:4 G5:1 G#5`,
        second: `E5:8 G5 | A5:6 r:10 | G5:6 r:10 | F#5:8 F5 | E5:8 G5 | A5:16 | G5:8 D5 | E5:4 r:12`,
        sixteen: "xooxxooxxooxxoxo",
        toms: "(................)3 ........h.m.l... (................)3 ......h.h.m.l.l.",
        arp: "@a.a...a.a.a...a.",
        under: `r:16 | r:8 B3:8 | r:8 C4:8 | r:16 | r:16 | r:16 | E4:8 D4 | E4:4 r:12`,
        bulbs: "@4.5.6.7.6.5.4.5.",
      },
    },

    // ── B: the hook ──
    chorus: {
      bars: 8,
      chords: "Fmaj9 | G6 | C/E | Am7 | Fmaj9 | G6 E7/G# | Am7 G13 | C6",
      parts: {
        crash: "x............... (................)7",
        kick: "(x......x..x.....)3 x......x..x..x.. (x......x..x.....)3 x.......x.x.....",
        snare: "(....x.......x..o)3 ....x..o..o.x.oo (....x.......x..o)3 ....x...x.x.xxoX",
        clap: "(....x.......X...)7 ....x...X.......",
        hat: "x.x.x.x.x.x.x.x.",
        open: "..x...x...x...x.",
        gut: `F1:2 r:1 F2 r C2 F1 r A1:2 r:1 C2 r D2 C2 A1 | G1:2 r:1 G2 r D2 G1 r B1:2 r:1 D2 r G1 F#1 F1
          | E1:2 r:1 E2 r C2 E1 r G1:2 r:1 C2 r B1 A1 G#1 | A1:2 r:1 A2 r E2 A1 r C2:2 r:1 E2 r A1 G1 F#1
          | F1:2 r:1 F2 r C2 F1 r A1:2 r:1 C2 r F1 F1 F#1 | G1:2 r:1 G2 r D2 G1 r G#1:2 r:1 B1 r E2 D2 G#1
          | A1:2 r:1 A2 r E2 A1 r G1:2 r:1 D2 r F2 D2 B1 | C2:2 r:1 C3 r G2 C2 r E2:2 C2 r:4`,
        sub: `F1:6 r:2 A1:5 r:3 | G1:6 r:2 B1:5 r:3 | E1:6 r:2 G1:5 r:3 | A1:6 r:2 C2:5 r:3
          | F1:6 r:2 A1:5 r:3 | G1:6 r:2 G#1:5 r:3 | A1:6 r:2 G1:5 r:3 | C2:6 r:2 E2:2 C2 r:4`,
        pad: "@x---------------",
        hits: "@(x-.x-.x.x-......)3 x-----...x-..... (x-.x-.x.x-......)3 x-......x.x.....",
        rag: "@..x...x...x...x.",
        lead: HOOK,
        reed: HOOK,
        horn: `r:10 E5:1 D5 C5:2\\ r | r:10 G5:1 E5 D5:2\\ r | r:10 C5:1 B4 G4:2\\ r | r:8 C5:2 B4:1 A#4 A4:2 G4
          | r:10 A4:1 C5 E5:2\\ r | r:16 | r:16 | r:7 G4:1 A4 C5 E5:2\\ r:4`,
        whistle: `r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:12 G5:1 A#5 B5 D6`,
        second: `C6:10 r:6 | D6:10 r:6 | E6:10 r:6 | C6:6 D6:2 E6:8 | E6:10 r:6 | D6:8 E6 | E6:8 B5 | C6:8 r`,
        sixteen: "xooxxooxxooxxoxo",
        toms: "(................)3 ......h..m..l.l. (................)3 ........h.h.mmll",
        arp: "@a.a...a.a.a...a.",
        under: `E5:3 C5 A4:4 r:6 | D5:3 B4 A4:4 r:6 | E4:3 G4 C5:4 r:6 | E4:6 r:10
          | E5:3 C5 A4:4 r:6 | D5:3 B4 B4:2 G#4:4 r | E4:8 B4 | G4:8 r`,
        bulbs: "@7.6.5.4.7.6.5.4.",
      },
    },

    // ── C: a pickpocket works the crowd. Half time, swung, all elbows ──
    strut: {
      bars: 8,
      v: 0.9,
      swing: 0.3,
      chords: "Am7 | D9 | Am7 | E7 | F6 | F#dim7 | C/G A7 | D9 G7",
      parts: {
        crash: "x............... (................)7",
        kick: "(x.........x.....)3 x..x......x..... (x.........x.....)3 x.......x.......",
        snare: "(....o..oX....o.o)3 ....o..oX..o.oox (....o..oX....o.o)3 ....o..oX...xxoX",
        rim: "....x.......x...",
        hat: "x..ox..ox..ox..o",
        gut: `A1:3 A1:1 r:2 A2:1 r G1:2 r:1 ?G1 A1:2 C2 | D2:3 D2:1 r:2 C3:1 r A2:2 r:1 ?A2 F#2:2 D2
          | A1:3 A1:1 r:2 A2:1 r G2:2 r:1 ?E2 C2:2 F1 | E1:3 E1:1 r:2 E2:1 r B1:2 r:1 ?B1 D2:2 E2
          | F1:3 F1:1 r:2 F2:1 r C2:2 r:1 ?C2 D2:2 C2 | F#1:3 F#1:1 r:2 F#2:1 r C2:2 r:1 ?C2 A1:2 F#1
          | G1:3 G1:1 r:2 G2:1 r A1:2 r:1 ?A1 C#2:2 E2 | D2:3 D2:1 r:2 A2:1 r G1:2 r:6`,
        sub: `v72 A1:5 r:3 G1:5 r:3 | D2:5 r:3 A1:5 r:3 | A1:5 r:3 G1:5 r:3 | E1:5 r:3 B1:5 r:3
          | F1:5 r:3 C2:5 r:3 | F#1:5 r:3 C2:5 r:3 | G1:5 r:3 A1:5 r:3 | D2:5 r:3 G1:3 r:5`,
        rag: "@......x.......x.",
        organ: "@x-----------....",
        leadBone: `A3:2 r:1 E4 r:2 E4:1 r G4:2 E4:1 r C4:2 r | D4:2 r:1 F#4 r:2 F#4:1 r !A4:4~ r:4 | A3:2 r:1 E4 r:2 E4:1 r G4:2 A4:1 r C5:2 r | !B4:2 r:1 G#4 r:2 E4:1 r D4:2\ r:6
          | !C5:4~ A4:2 r:1 F4 A4:2 C5 D5 r | !D#5:4~ C5:2 r:1 A4 C5:4\ r:4 | !E5:4~ C5:2 r:1 G4 C#5:4 E5 | !F#5:4~ D5:2 r:1 A4 B4:4\ r:4`,
        whistle: `r:16 | r:12 E6:1 D#6 E6 r | r:16 | r:10 G#5:1 A5 A#5 B5 r:2 | r:16 | r:12 A5:1 C6 D#6 r | r:16 | r:12 B5:1 D6 r:2`,
        lead: "r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:14 G5:1 G#5",
        second: `E5:16 | F#5:8 E5 | E5:16 | D5:8 B4 | C5:16 | D#5:8 C5 | C5:8 C#5 | C5:8 B4:4 r`,
        sixteen: "x.oxx.oxx.oxx.ox",
        arp: "@a.....a.....a...",
        under: `r:16 | r:12 C4:4\\ | r:16 | r:12 B3:4\\ | r:16 | r:12 C4:4\\ | E4:8 E4 | C4:8 B3:2 r:6`,
        bulbs: "@4...7...6...5...",
      },
    },

    // ── B with the band out in front and the calliope showing off in the gaps ──
    chorus2: {
      bars: 8,
      v: 1.02,
      chords: "Fmaj9 | G6 | C/E | Am7 | Fmaj9 | G6 E7/G# | Am7 G13 | C6",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x......x..x.....)3 x......x..x..x.. (x......x..x.....)3 x...............",
        snare: "(....x.......x..o)3 ....x..o..o.x.oo (....x.......x..o)3 ....x...........",
        clap: "(....x.......X...)7 ....X...........",
        hat: "(x.x.x.x.x.x.x.x.)7 x...............",
        open: "(..x...x...x...x.)7 ................",
        gut: `F1:2 r:1 F2 r C2 F1 r A1:2 r:1 C2 r F2 E2 C2 | G1:2 r:1 G2 r D2 G1 r B1:2 r:1 D2 r F2 D2 F1
          | E1:2 r:1 E2 r G1 C2 r E2:2 r:1 C2 r G1 A1 G#1 | A1:2 r:1 A2 r E2 A1 r G1:2 r:1 A1 r C2 E2 F#1
          | F1:2 r:1 F2 r C2 F1 r A1:2 r:1 C2 r F2 E2 C2 | G1:2 r:1 G2 r D2 G1 r G#1:2 r:1 E2 r D2 B1 G#1
          | A1:2 r:1 A2 r E2 A1 r G1:2 r:1 D2 r F2 D2 B1 | C2:4 r:12`,
        sub: `F1:6 r:2 A1:5 r:3 | G1:6 r:2 B1:5 r:3 | E1:6 r:2 E1:5 r:3 | A1:6 r:2 G1:5 r:3
          | F1:6 r:2 A1:5 r:3 | G1:6 r:2 G#1:5 r:3 | A1:6 r:2 G1:5 r:3 | C2:6 r:10`,
        pad: "@x---------------",
        rag: "@(..x...x...x...x.)7 x...............",
        leadBone: `/A4:3 C5 A4:2 G4 r:4 A4:1 A#4 | B4:3 D5 B4:2 A4 r:4 A#4:1 B4 | !C5:3 G4 E4:2 G4 r:4 G4:1 G#4 | A4:6~ r:2 E4:4 r:2 G4:1 G#4
          | /A4:3 C5 A4:2 G4 r:4 A4:1 A#4 | B4:3 D5 E5:2 D5:4 r:2 D5:1 C#5 | !C5:3 A4 G4:2 E4:4 r:2 A#4:1 B4 | C5:6~ r:10`,
        lead: `r:10 C6:1 D6 D#6 E6 r:2 | r:10 D6:1 E6 F6 F#6 G6 r | r:10 E6:1 D#6 D6 C6 r:2 | r:8 E5:1 G5 A5 B5 C6:2 G5:1 G#5
          | /A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 E6:2 D6:4 r:2 D6:1 C#6 | !C6:3 A5 G5:2 E5:4 r:2 A#4:1 B4 | C5:6~ r:10`,
        horn: `r:16 | r:16 | r:16 | r:16 | r:10 E5:1 D5 C5:2\\ r | r:16 | r:16 | r:16`,
        lead2: `r:16 | r:16 | r:16 | r:16 | /E5:3 A5 E5:2 E5 r:6 | G5:3 B5 B5:2 B5:4 r | E5:3 E5 E5:2 B4:4 r | G4:6~ r:10`,
        high: `C5:16 | D5:16 | E5:8 G5 | C5:16 | E5:16 | D5:16 | C5:8 B4 | C5:16`,
        harp: `r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:8 G4:1 A4 C5 E5 G5 E5 C5 A4`,
        second: `C6:10 r:6 | D6:10 r:6 | E6:10 r:6 | C6:6 D6:2 E6:8 | E6:10 r:6 | D6:8 E6 | E6:8 B5 | C6:8 r`,
        sixteen: "(xooxxooxxooxxoxo)7 x...............",
        toms: "(................)3 ......h..m..l.l. (................)4",
        arp: "@(a.a...a.a.a...a.)7 a...............",
        under: `A4:3 E4 C4:4 r:6 | B4:3 G4 D4:4 r:6 | C4:3 E4 G4:4 r:6 | C4:6 r:10
          | A4:3 E4 C4:4 r:6 | B4:3 G4 E4:2 E4:4 r | C4:8 B3 | C4:8 r`,
        bulbs: "@(4.5.6.7.6.5.4.5.)7 7...............",
      },
    },

    // ── the waltz that is. A bar of it is twelve steps, so four of them fill
    //    three bars here ──
    waltz: {
      bars: 12,
      v: 0.84,
      chords: `C6 C6 C6 C/E | C/E C/E F6 F6 | F6 Dm7 Dm7 Dm7 | C/E C/E C/E Am7 | Am7 Am7 D13 D13 | D13 G7 G7 G7
        | Fmaj9 Fmaj9 Fmaj9 F#dim7 | F#dim7 F#dim7 C/G C/G | C/G A7 A7 A7 | Dm7 Dm7 Dm7 G7 | G7 G7 C6 C6 | C6 G7 G7 G7`,
      parts: {
        kick2: "(x............... ................ ................)4",
        brush: `(....o...x....... o...x.......o... x.......o...x...)3
          ....o...x....... o...x.......o... x...x...x.x.xxxx`,
        ride: "(x...o...o...x... o...o...x...o... o...x...o...o...)4",
        bass: `C2:4 r:8 E2:4 | r:8 F2:4 r | r:4 D2:4 r:8 | E2:4 r:8 A1:4 | r:8 D2:4 r | r:4 G1:4 r:8
          | F1:4 r:8 F#1:4 | r:8 G1:4 r | r:4 A1:4 r:8 | D2:4 r:8 G1:4 | r:8 C2:4 r | r:4 G1:4 A1 B1`,
        rag: "@....x...x...",
        pah: "@........o...",
        harp: "@0.2.3.4.3.2.",
        lead: `E5:4 A5 G5 C5~ | -:2 D5 E5:4 F5 C6 | A5:4 D5:8~ r:4 | G5:4 E6 C6 G5~ | -:2 F#5 G5:4 B5 A5 | F#5:4 G5:8~ r:4
          | A5:4 C6 A5 F#5~ | -:2 G#5 A5:4 G5 C6 | E6:4 C#6:6~ B5:2 C#6:4 | D6:4 C6 A5 F5 | D5 B4 C5:8~ | r:16`,
        box: `E6:4 A6 G6 C6 | r:2 D6 E6:4 F6 C7 | A6:4 D6:12 | G6:4 C7 E6 G6 | r:2 F#6 G6:4 B6 A6 | F#6:4 G6:12
          | A6:4 C7 A6 F#6 | r:2 G#6 A6:4 G6 C7 | E6:4 C#6:6 B5:2 C#6:4 | D6:4 C7 A6 F6 | D6 B5 C6:8 | r:16`,
        pad: `r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | [Fmaj9]:12 [F#dim7]:4 | -:8 [C/G]:8 | -:4 [A7]:12 | [Dm7]:12 [G7]:4 | -:8 [C6]:8 | -:4 [G7]:12`,
        high: `r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | C5:12 D#5:4 | -:8 E5 | -:4 E5:12 | F5:12 B4:4 | -:8 E5 | -:4 D5:12`,
        roll: "r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:4 v30 D4 v45 D4 v65 D4",
        second: `r:12 G5:4 | -:8 C6:8 | -:4 A5:12 | r:12 E5:4 | -:8 D6:8 | -:4 B5:12 | r:12 C6:4 | -:8 E5:8 | -:4 G5:12 | r:12 B5:4 | -:8 E5:8 | -:4 r:12`,
        sixteen: "....x...x....... x...x.......x... x.......x...x...",
        arp: "@..a...a...a.",
        under: `r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | E4:12 C4:4 | -:8 E4:8 | -:4 C#4:12 | C4:12 B3:4 | -:8 E4:8 | -:4 r:12`,
        bulbs: "@7.6.5.4.5.6.",
      },
    },

    // ── no tune: half the crowd keeps time and the other half cannot ──
    claps: {
      bars: 4,
      v: 0.92,
      chords: "C6 | C6 | D9 | G7",
      parts: {
        crash: "x............... (................)3",
        kick: "(x...x...x...x...)3 x...x...x...x.x.",
        clap: "(....X.......X.x.)3 ....X...X.......",
        clap2: "(x..x..x..x..x...)3 x..x..x..x......",
        rim: "(..x...x...x...x.)4",
        hat: "(................)2 (x.x.x.x.x.x.x.x.)2",
        tom: "(................)3 ........hhhmmmll",
        bass: `C2:2 r:1 C2 r D#2 E2 G2 r A2 r G2 r E2 D#2 E2 | C2:2 r:1 C2 r D#2 E2 G2 r C3 r A2 r G2 F#2 G2
          | D2:2 r:1 D2 r F2 F#2 A2 r C3 r A2 r F#2 F2 F#2 | G1:2 r:1 G1 r A#1 B1 D2 r F2 r D2 r B1 A1 G1`,
        rag: "@(................)2 ..x...x...x...x. ..x...x.........",
        solo: "r:16 | r:16 | r:16 | r:8 G4:1 A4 B4 C5 D5 E5 F5 F#5",
        roll: "r:16 | r:16 | r:16 | v30 D4:4 v45 D4 v60 D4 v80 D4",
        sixteen: "xooxxooxxooxxoxo",
        toms: "(..........h...m.)3 ................",
        arp: "@a...a.a....a.a..",
      },
    },

    // ── D: the pianola breaks loose, round the dominants over a walking bass ──
    solo: {
      bars: 8,
      v: 0.95,
      chords: "C6 | E7 | A7 | D9 | G7 | C6 A7 | D9 G7 | C6",
      parts: {
        crash: "x............... (................)7",
        kick: "(x......o..o.....)3 x......o..o..o.. (x......o..o.....)3 x.....x.........",
        snare: "(....x..o.o..x..o)3 ....x..o.o..x.oo (....x..o.o..x..o)3 ....x...x...xxoX",
        ride: "x...x.x.x...x.x.",
        hat: "....x.......x...",
        gut: `C2:3 ?C2:1 E2:3 ?E2:1 G2:3 ?G2:1 F2:4 | E2:3 ?E2:1 D2:3 ?D2:1 B1:3 ?B1:1 G#1:4 | A1:3 ?A1:1 C#2:3 ?C#2:1 E2:3 ?E2:1 D#2:3 ?D#2:1 | D2:3 ?D2:1 F#2:3 ?F#2:1 A2:3 ?A2:1 G#2:3 ?G#2:1
          | G2:3 ?G2:1 F2:3 ?F2:1 D2:3 ?D2:1 B1:4 | C2:3 ?C2:1 E2:3 ?E2:1 A1:3 ?A1:1 C#2:4 | D2:3 ?D2:1 F#2:3 ?F#2:1 G1:3 ?G1:1 B1:4 | C2:3 ?C2:1 G1:3 ?G1:1 C2:2 r:6`,
        sub: `C2:3 r:5 G2:3 r:5 | E2:3 r:5 B1:3 r:5 | A1:3 r:5 E2:3 r:5 | D2:3 r:5 A1:3 r:5
          | G1:3 r:5 D2:3 r:5 | C2:3 r:5 A1:3 r:5 | D2:3 r:5 G1:3 r:5 | C2:3 r:5 C2:2 r:6`,
        pah: "@..x...x...x...x.",
        organ: "@x---------------",
        solo: `E5:2 G5:1 A5 r C6 A5:2 G5:3 E5:1 F5 F#5 G5:2 | G#5:2 B5:1 D6 r C6 B5:2 G#5:3 E5:1 D5 D#5 E5:2 | C#6:2 A5:1 G5 r E5 G5:2 A5:1 A#5 A5 G5 E5:2 C#5 | F#5:1 A5 C6 E6 r !D6:3 C6:2 A5 r:4
          | [D5 F5]:2 [D#5 F#5]:1 [E5 G5] r [F5 G#5] [F#5 A5] r [G5 B5]:2 r [B4 D5] r | E6:1 D6 C6 A5 G5 E5 G5 A5 C#6 E6 G6 E6 C#6 A5 G5 E5
          | C6:3 A5 F#5:2 B5:3 G5 F5:2 | E5:1 G5 C6:2 r:1 A5 G5:2 !C6:3\\ r:5`,
        horn: "r:16 | r:16 | r:16 | r:12 C5:2 A4 | r:16 | r:16 | r:16 | r:12 E4:1 F4 F#4 G4",
        second: `r:16 | B5:16 | A5:16 | A5:8 r | r:16 | G5:8 A5 | F#5:8 F5 | E5:8 r`,
        sixteen: "xooxxooxxooxxoxo",
        toms: "(................)3 ........h.m.l... (................)4",
        arp: "@..a...a...a...a.",
        bulbs: "@..4...5...6...7.",
      },
    },
    // the calliope takes it from there, with the band stopping to listen
    solo2: {
      bars: 8,
      chords: "F6 | F#dim7 | C/G | A7 | D9 | G7 | C6 C#dim7 | Dm7 G7",
      parts: {
        crash: "(................)4 x............... (................)3",
        kick: "(x...............)3 x...........x.x. (x......x..x.....)3 x......x..x.x...",
        snare: "(X...............)3 X.......ooooxxxX (....x..o.o..x..o)3 ....x...x.x.xxxX",
        clap: "(............x...)4 (................)4",
        rim: "(x...x...x...x...)4 (................)4",
        hat: "(................)4 (x.x.x.x.x.x.x.x.)4",
        open: "(................)4 (..x...x...x...x.)4",
        gut: `F1:2 r:14 | F#1:2 r:14 | G1:2 r:14 | A1:2 r:10 A1:1 B1 C#2 C#2
          | D2:2 r:1 D2 r A1 D2 r F#2:2 r:1 A2 r F#2 D2 F#1 | G1:2 r:1 G2 r D2 G1 r B1:2 r:1 D2 r F2 D2 B1
          | C2:2 r:1 C3 r G2 C2 r C#2:2 r:1 G2 r E2 C#2 C#2 | D2:2 r:1 A2 r F2 D2 r G1:2 r:1 B1 r D2 F2 G2`,
        sub: `F1:4 r:12 | F#1:4 r:12 | G1:4 r:12 | A1:4 r:12 | D2:6 r:2 F#1:5 r:3 | G1:6 r:2 B1:5 r:3 | C2:6 r:2 C#2:5 r:3 | D2:6 r:2 G1:5 r:3`,
        hits: "@(x...............)4 (x--x--x-........)3 x--x--x-x-------",
        rag: "@(x...............)4 (..x...x...x...x.)4",
        pad: "@(................)4 (x---------------)4",
        lead: `C6:1 D6 C6 A5 r A5 C6 D6 !F6:2 D6:1 C6 r:4 | C6:1 D#6 C6 A5 r A5 C6 D#6 !F#6:2 D#6:1 C6 r:4
          | E6:1 D#6 E6 C6 r C6 E6 G6 !E6:2 C6:1 G5 r:4 | A5:1 C#6 E6 G6 r G6 E6 C#6 !A6:4~ r:4
          | !F#6:3 E6 D6:2 C6 A5:1 C6 D6 E6 D6:2 | !F6:3 D6 A5:2 B5 G5:1 B5 D6 F6 D6:2
          | !E6:3 G6 E6:2 E6 C#6:1 E6 G6:2 A#5 | !F6:3 D6 A5:2 B5:6~ r:2`,
        reed: `v80 r:16 | r:16 | r:16 | r:16
          | !F#6:3 E6 D6:2 C6 A5:1 C6 D6 E6 D6:2 | !F6:3 D6 A5:2 B5 G5:1 B5 D6 F6 D6:2
          | !E6:3 G6 E6:2 E6 C#6:1 E6 G6:2 A#5 | !F6:3 D6 A5:2 B5:6~ r:2`,
        second: `r:16 | r:16 | r:16 | r:16 | A5:16 | B5:16 | G5:16 | A5:8 D5`,
        sixteen: "(................)4 (xooxxooxxooxxoxo)4",
        toms: "(................)3 ........h.h.mmll (................)3 ......h..m..l.l.",
        arp: "@(................)4 (a.a...a.a.a...a.)4",
        under: `r:16 | r:16 | r:16 | r:16 | r:8 C4:2 D4 E4 F#4 | G4:8 F4 | E4:8 E4 | F4:8 F4`,
        bulbs: "@(................)4 (4.5.6.7.6.5.4.5.)4",
        horn: `r:16 | r:16 | r:16 | r:16 | r:12 A4:2 F#4 | r:12 G4:2 B4 | r:16 | r:16`,
      },
    },

    // ── E: the far, dark edge of the park; the tune comes over on the wind ──
    edge: {
      bars: 8,
      v: 0.78,
      chords: "Am9 | F6 | C/E | G6 | Fm6 | C/G | Ab6 Bb6 | C9sus C9",
      parts: {
        kick: "(x.........x.....)7 x...x...x.x.xxxx",
        rim: "(......x.......x.)7 ................",
        brush: "(........x.......)7 ................",
        ride: "(x...x.o.x...x.o.)7 x...x...x...x...",
        sub: `A1:10 E2:2 A1:4 | F1:10 C2:2 F1:4 | E1:10 G1:2 C2:4 | G1:10 D2:2 B1:4 | F1:10 C2:2 F1:4 | G1:10 C2:2 G1:4 | G#1:8 A#1 | C2:8 G1:4 C2`,
        bass: `v55 A1:10 E2:2 A1:4 | F1:10 C2:2 F1:4 | E1:10 G1:2 C2:4 | G1:10 D2:2 B1:4 | F1:10 C2:2 F1:4 | G1:10 C2:2 G1:4 | G#1:8 A#1 | C2:8 G1:4 C2`,
        choir: "@x---------------",
        pad: "@(................)4 (x---------------)4",
        harp: "@0.1.2.3.4.3.2.1.",
        flute: `/A5:8~ G5:4 E5 | F5:8~ r:4 C5 | E5 G5 E5 D5 | D5:12~ r:4
          | C5:4 D5 F5 G#5 | G5:8~ E5:4 C5 | D#5:4 G#5 F5 A#5 | C6:12~ r:4`,
        box: `r:16 | r:8 A5:2 C6 F6 r | r:16 | r:8 B5:2 D6 G6 r | r:16 | r:16 | r:16 | r:16`,
        high: `r:16 | r:16 | r:16 | r:16 | F4:8 G#4 | G4:16 | C5:8 D5 | F5:8 E5`,
        timp: "A2:4 r:12 | r:16 | r:16 | r:16 | F2:4 r:12 | r:16 | G#2:4 r A#2 r | C3:2 r:6 C3:1 C3 C3 C3 C3 C3 C3 C3",
        riser: "(................)7 x...............",
        roll: "r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | v24 D4:4 v36 D4 v55 D4 v80 D4",
        lead: "r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:14 G5:1 G#5",
        arp: "@a.....a.....a...",
        under: `r:16 | r:16 | r:16 | r:16 | C4:16 | C4:16 | D#4:8 F4 | G4:12 r:4`,
        bulbs: "@4...5...6...7...",
      },
    },

    // ── B for the last time: two tunes at once, and it climbs off the top ──
    chorus3: {
      bars: 8,
      v: 1.08,
      chords: "Fmaj9 | G6 | C/E | Am7 | F6 | G6 E7/G# | C6 Am7 | Dm7 G13",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x......x..x.....)3 x......x..x..x.. (x......x..x.....)3 x......x..x...x.",
        snare: "(....x.......x..o)3 ....x..o..o.x.oo (....x.......x..o)3 ....x..x..x.xxxX",
        clap: "(....x.......X...)7 ....x..x....X...",
        hat: "x.x.x.x.x.x.x.x.",
        open: "..x...x...x...x.",
        tom: "(................)3 ........h..m..l. (................)3 ......h..m..llll",
        gut: `F1:2 r:1 F2 r C2 F1 r A1:2 r:1 C2 r D2 C2 A1 | G1:2 r:1 G2 r D2 G1 r B1:2 r:1 D2 r G1 F#1 F1
          | E1:2 r:1 E2 r C2 E1 r G1:2 r:1 C2 r B1 A1 G#1 | A1:2 r:1 A2 r E2 A1 r C2:2 r:1 E2 r A1 G1 F#1
          | F1:2 r:1 F2 r C2 F1 r A1:2 r:1 C2 r F1 F1 F#1 | G1:2 r:1 G2 r D2 G1 r G#1:2 r:1 B1 r E2 D2 B1
          | C2:2 r:1 C3 r G2 C2 r A1:2 r:1 E2 r G2 E2 C#2 | D2:2 r:1 A2 r F2 D2 r G1:2 r:1 B1 r D2 F2 G1`,
        sub: `F1:6 r:2 A1:5 r:3 | G1:6 r:2 B1:5 r:3 | E1:6 r:2 G1:5 r:3 | A1:6 r:2 C2:5 r:3
          | F1:6 r:2 A1:5 r:3 | G1:6 r:2 G#1:5 r:3 | C2:6 r:2 A1:5 r:3 | D2:6 r:2 G1:5 r:3`,
        pad: "@x---------------",
        hits: "@(x-.x-.x.x-......)3 x-----...x-..... (x-.x-.x.x-......)3 x-.x-.x-x-.x-.x-",
        rag: "@..x...x...x...x.",
        lead: `/A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 B5:2 A5 r:4 A#5:1 B5 | !C6:3 G5 E5:2 G5 r:4 G5:1 G#5 | A5:6~ r:2 E5:4 r:2 G5:1 G#5
          | /A5:3 C6 E6:2 D6 r:4 A5:1 A#5 | B5:3 D6 E6:2 G#6:4 r:2 F6:1 F#6 | !G6:3 E6 C6:2 A5:4 r:2 B5:1 C6 | D6:3 A5 F6:2 E6:4~ r`,
        reed: `/A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 B5:2 A5 r:4 A#5:1 B5 | !C6:3 G5 E5:2 G5 r:4 G5:1 G#5 | A5:6~ r:2 E5:4 r:2 G5:1 G#5
          | /A5:3 C6 E6:2 D6 r:4 A5:1 A#5 | B5:3 D6 E6:2 G#5:4 r:2 F5:1 F#5 | !G5:3 E5 C5:2 A5:4 r:2 B5:1 C6 | D6:3 A5 F6:2 E6:4~ r`,
        lead2: `/E5:3 A5 E5:2 E5 r:6 | G5:3 B5 G5:2 E5 r:6 | !G5:3 E5 C5:2 E5 r:6 | E5:6~ r:2 C5:4 r
          | /E5:3 A5 C6:2 A5 r:6 | G5:3 B5 B5:2 E6:4 r | E6:3 C6 G5:2 E5:4 r | A5:3 F5 A5:2 B5:4~ r`,
        horn: `A4:8 C5:4 B4 | B4:8 G4:4 A4 | C5:8 G4:4 E4 | A4:8 C5:4 E5 | C5:8 A4:4 B4 | D5:8 E5 | E5:8 C5 | A4:6 D5:2 B4:8`,
        second: `C6:10 r:6 | D6:10 r:6 | E6:10 r:6 | C6:6 D6:2 E6:8 | D6:10 r:6 | D6:8 E6 | G6:8 E6 | F6:8 B5`,
        sixteen: "xooxxooxxooxxoxo",
        toms: "(..........h...m.)3 ......h..m..l.l.",
        arp: "@a-a-a-a-a-a-a-a-",
        under: `A4:3 E4 C4:4 r:6 | B4:3 G4 D4:4 r:6 | C4:3 E4 G4:4 r:6 | C4:6 r:10
          | A4:3 F4 C4:4 r:6 | B4:3 G4 E4:2 E4:4 r | C4:8 A3 | D4:8 B3`,
        bulbs: "@7.6.5.4.7.6.5.4.",
      },
    },
    // the bow: the hook taken up through A flat and B flat to land on home
    bow: {
      bars: 4,
      v: 1.04,
      chords: "Ab6 | Bb6 | C6 | C6",
      parts: {
        crash: "x............... ................ x............... ................",
        kick: "(x......x..x.....)2 x..x..x.x....... x.....x.........",
        snare: "(....x.......x..o)2 X..X..X.X...oxxX X.....X.........",
        clap: "(....x.......X...)2 ........x...X... ..........X.....",
        hat: "(x.x.x.x.x.x.x.x.)2 (................)2",
        open: "(..x...x...x...x.)2 (................)2",
        gut: `G#1:2 r:1 G#2 r D#2 G#1 r C2:2 r:1 D#2 r F2 D#2 A1 | A#1:2 r:1 A#2 r F2 A#1 r D2:2 r:1 F2 r G2 F2 B1
          | C2:2 r:1 C2:2 r:1 C2 r C2:2 r:6 | C2:2 r:4 G1:2 r:8`,
        sub: `G#1:6 r:2 C2:5 r:3 | A#1:6 r:2 D2:5 r:3 | C2:2 r:1 C2:2 r:1 C2 r C2:2 r:6 | C2:2 r:4 G1:2 r:8`,
        pad: "@(x---------------)2 x---------...... ................",
        choir: "@(x---------------)2 x---------...... ................",
        hits: "@(x-.x-.x.x-......)3 x-....x-........",
        rag: "@(..x...x...x...x.)2 x..x..x.x....... x.....x.........",
        lead: `/C6:3 D#6 C6:2 A#5 r:4 B5:1 C#6 | D6:3 F6 D6:2 C6 r:4 D6:1 D#6 | !E6:3 G6 E6:2 C6 r:6 | C6:2 r:4 G5:2 r:8`,
        reed: `/C6:3 D#6 C6:2 A#5 r:4 B5:1 C#6 | D6:3 F6 D6:2 C6 r:4 D6:1 D#6 | !E6:3 G5 E6:2 C6 r:6 | C6:2 r:4 G5:2 r:8`,
        lead2: `/G#5:3 C6 G#5:2 F5 r:6 | A#5:3 D6 A#5:2 G5 r:6 | !C6:3 E6 C6:2 G5 r:6 | E5:2 r:4 C5:2 r:8`,
        horn: `r:10 G#4:1 C5 D#5:2\\ r | r:10 A#4:1 D5 F5:2\\ r | r:10 C5:1 D5 E5:2\\ r | r:16`,
        whistle: `r:16 | r:16 | r:16 | r:14 B5:1 r`,
        second: `D#6:10 r:6 | F6:10 r:6 | G6:10 r:6 | r:16`,
        sixteen: "(xooxxooxxooxxoxo)2 x..x..x.x....... ................",
        toms: "(................)2 ..........hhmmll ................",
        arp: "@(a-a-a-a-a-a-a-a-)2 (................)2",
        under: `C5:3 A#4 G#4:4 r:6 | D5:3 C5 A#4:4 r:6 | G4:3 G4 G4:2 G4 r:6 | G4:2 r:4 E4:2 r:8`,
        bulbs: "@(7.6.5.4.7.6.5.4.)2 (................)2",
      },
    },

    // ── RING THE BELL: the bass climbs the tower a semitone at a time ──
    hammer: {
      bars: 8,
      chords: "C6 | C#dim7 | Dm7 | D#dim7 | C/E | F6 F#dim7 | G7sus | G7",
      parts: {
        kick2: "(x.....x.........)7 x.....x.x.x.x.x.",
        rim: "x...o...x...o...",
        hat: "..x...x...x...x.",
        bass: `C2:2 r:1 C2 r:4 C2:2 r G1 C2 | C#2:2 r:1 C#2 r:4 C#2:2 r G1 C#2 | D2:2 r:1 D2 r:4 D2:2 r A1 D2 | D#2:2 r:1 D#2 r:4 D#2:2 r A1 D#2
          | E2:2 r:1 E2 r:4 E2:2 r C2 E2 | F2:2 r:1 F2 r:4 F#2:2 r C2 F#2 | G2:2 r:1 G2 r:4 G2:2 r F2 D2 | G1:2 r:1 G1 r G1 r:2 G1:2 r:1 A1 r B1 D2 F2`,
        pad: "@x---------------",
        rag: "@..x...x...x...x.",
        lead: `E5:3 G5 E5:2 r:8 | E5:3 A#5 G5:2 r:8 | F5:3 A5 F5:2 r:8 | F#5:3 C6 A5:2 r:8
          | G5:3 C6 G5:2 r:8 | A5:3 D6 C6:2 D#6:4 r | F6:3 D6 C6:2 D6:4 r | !B5:3 D6 F6:2 G6:6~ r:2`,
        reed: `E5:3 G5 E5:2 r:8 | E5:3 A#5 G5:2 r:8 | F5:3 A5 F5:2 r:8 | F#5:3 C6 A5:2 r:8
          | G5:3 C6 G5:2 r:8 | A5:3 D6 C6:2 D#6:4 r | F6:3 D6 C6:2 D6:4 r | !B5:3 D6 F6:2 G5:6~ r:2`,
        roll: `r:8 v25 C4:4 v40 C4 | r:8 v28 C#4:4 v44 C#4 | r:8 v31 D4:4 v48 D4 | r:8 v34 D#4:4 v52 D#4 | r:8 v38 E4:4 v58 E4
          | r:8 v42 F#4:4 v64 F#4 | v36 G4:4 v44 G4 v52 G4 v60 G4 | v68 G4 v76 G4 v86 A4 v98 B4`,
        timp: "C3:4 r:12 | r:16 | D3:4 r:12 | r:16 | E3:4 r:12 | F2:8 F#2 | G2:4 r:12 | G2:2 r G2 r (G2:1)8",
        riser: "(................)6 x............... ................",
        bell: "r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:12 G6:2 B6",
      },
    },

    // ── FIREWORKS FINALE: the drums go twice as fast ──
    finale: {
      bars: 8,
      bpm: 172,
      chords: "Fmaj9 | G6 | C/E | Am7 | F6 | G6 E7/G# | Am7 D9 | G7sus G7",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x...x...x...x...)7 x...x...x.x.x.x.",
        snare: "(..x...x...x...x.)3 ..x...x...x.x.xx (..x...x...x...x.)3 ..x...x.x.xxxxxX",
        clap: "(....x.......X...)7 ....x...x...X...",
        hat: "xoxoxoxoxoxoxoxo",
        gut: `F1:2 C2:1 F1 r F2 C2 F1 r F1 C2 F2 r C2 A1 F1 | G1:2 D2:1 G1 r G2 D2 G1 r G1 D2 G2 r D2 B1 F1 | E1:2 C2:1 E1 r E2 C2 E1 r G1 C2 E2 r C2 A1 G#1 | A1:2 E2:1 A1 r A2 E2 A1 r A1 E2 A2 r G1 G1 F#1
          | F1:2 C2:1 F1 r F2 C2 F1 r F1 C2 F2 r C2 A1 F#1 | G1:2 D2:1 G1 r G2 D2 G1 r G#1 B1 E2 r D2 B1 G#1 | A1:2 E2:1 A1 r A2 E2 A1 r D2 F#2 A2 r F#2 D2 F#1 | G1:2 D2:1 G1 r G2 D2 G1 r G1 D2 G2 r F2 D2 B1`,
        sub: `F1:3 r:1 F1:3 r:1 A1:3 r:1 C2:3 r:1 | G1:3 r:1 G1:3 r:1 B1:3 r:1 D2:3 r:1 | E1:3 r:1 E1:3 r:1 G1:3 r:1 C2:3 r:1 | A1:3 r:1 A1:3 r:1 C2:3 r:1 G1:3 r:1
          | F1:3 r:1 F1:3 r:1 A1:3 r:1 C2:3 r:1 | G1:3 r:1 G1:3 r:1 G#1:3 r:1 B1:3 r:1 | A1:3 r:1 A1:3 r:1 D2:3 r:1 F#2:3 r:1 | G1:3 r:1 G1:3 r:1 G1:3 r:1 B1:3 r:1`,
        pad: "@x---------------",
        choir: "@x---------------",
        hits: "@(x-.x-.x.x-......)3 x-----...x-..... (x-.x-.x.x-......)3 x-.x-.x-x-.x-.x-",
        rag: "@..x...x...x...x.",
        lead: `/A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 B5:2 A5 r:4 A#5:1 B5 | !C6:3 G5 E5:2 G5 r:4 G5:1 G#5 | A5:6~ r:2 E6:4 r:2 G5:1 G#5
          | /A5:3 C6 E6:2 D6 r:4 A5:1 A#5 | B5:3 D6 E6:2 G#6:4 r:2 F6:1 F#6 | !G6:3 E6 C6:2 D6:4 F#6 | F6:3 D6 C6:2 B5:4 r`,
        reed: `/A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 B5:2 A5 r:4 A#5:1 B5 | !C6:3 G5 E5:2 G5 r:4 G5:1 G#5 | A5:6~ r:2 E6:4 r:2 G5:1 G#5
          | /A5:3 C6 E6:2 D6 r:4 A5:1 A#5 | B5:3 D6 E6:2 G#5:4 r:2 F5:1 F#5 | !G5:3 E5 C5:2 D5:4 F#5 | F5:3 D6 C6:2 B5:4 r`,
        leadBone: `/A4:3 C5 A4:2 G4 r:4 A4:1 A#4 | B4:3 D5 B4:2 A4 r:4 A#4:1 B4 | !C5:3 G4 E4:2 G4 r:4 G4:1 G#4 | A4:6~ r:2 E5:4 r:2 G4:1 G#4
          | /A4:3 C5 E5:2 D5 r:4 A4:1 A#4 | B4:3 D5 E5:2 D5:4 r:4 | !C5:3 C5 A4:2 F#4:4 A4 | C5:3 D5 C5:2 B4:4 r`,
        horn: `r:10 E5:1 D5 C5:2\\ r | r:10 G5:1 E5 D5:2\\ r | r:10 C5:1 B4 G4:2\\ r | r:16
          | r:10 A4:1 C5 D5:2\\ r | r:16 | r:16 | r:16`,
        second: `C6:10 r:6 | D6:10 r:6 | E6:10 r:6 | C6:6 D6:2 E6:8 | E6:10 r:6 | D6:8 E6 | C6:8 C6 | D6:8 B5`,
        timp: "F2:8 F2 | G2:16 | r:16 | A2:8 A2:4 A2 | F2:16 | G2:8 G#2 | A2:8 D2 | G2:8 (G2:1)8",
        arp: "@a-a-a-a-a-a-a-a-",
      },
    },
    // the walk at a gallop, twice as fast as anyone can
    galop: {
      bars: 8,
      bpm: 172,
      chords: "C6 F6 | C/E G7 | C6 F6 | G9 C6 | Am7 Dm7 | E7 Am7 | F6 F#dim7 | G7sus G7",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x.......x.....x.)7 x.......x.x.x.x.",
        snare: "(..x...x...x...x.)3 ..x...x...x.x.xx (..x...x...x...x.)3 ..x...x.x.xxxxxX",
        hat: "xoxoxoxoxoxoxoxo",
        clap: "(................)4 (....x.......X...)4",
        bass: `C2:3 r:1 G1:3 r:3 F1:2 C2:3 r:1 | E2:3 r:1 C2:3 r:3 G1:2 D2:3 r:1 | C2:3 r:1 G1:3 r:3 F1:2 C2:3 r:1 | G1:3 r:1 B1:3 r:3 C2:2 G1:3 r:1
          | A1:3 r:1 E2:3 r:3 D2:2 A1:3 r:1 | E2:3 r:1 B1:3 r:3 A1:2 E2:3 r:1 | F1:3 r:1 C2:3 r:3 F#1:2 C2:3 r:1 | G1:3 r:1 D2:3 r:3 G1:2 B1 D2`,
        sub: `C2:4 r:6 F1:4 r:2 | E2:4 r:6 G1:4 r:2 | C2:4 r:6 F1:4 r:2 | G1:4 r:6 C2:4 r:2 | A1:4 r:6 D2:4 r:2 | E2:4 r:6 A1:4 r:2 | F1:4 r:6 F#1:4 r:2 | G1:4 r:6 G1:4 r:2`,
        pah: "@..x...x...x...x.",
        rag: "@..x...x...x...x.",
        pad: "@(................)4 (x---------------)4",
        lead: `E5:2 A5 G5 C5 F5 C6 A5 D5 | G5 E6 C6 G5 B5 G5 D5 r | E5 A5 G5 C5 F5 A5 C6 D6 | B5 A5 G5 F5 E5 C5 r:4
          | A5:2 C6 A5 G5 F5 A5 D6 A5 | G#5 B5 E6 B5 C6 A5 E5 r | F5:2 A5 C6 A5 F#5 A5 C6 D#6 | D6:2 C6 D6 F6 !G6:4~ r`,
        reed: `E5:2 A5 G5 C5 F5 C6 A5 D5 | G5 E6 C6 G5 B5 G5 D5 r | E5 A5 G5 C5 F5 A5 C6 D6 | B5 A5 G5 F5 E5 C5 r:4
          | A5:2 C6 A5 G5 F5 A5 D6 A5 | G#5 B5 E6 B5 C6 A5 E5 r | F5:2 A5 C6 A5 F#5 A5 C6 D#6 | D6:2 C6 D6 F6 !G5:4~ r`,
        whistle: `r:16 | r:12 D6:1 C#6 D6 G6 | r:16 | r:12 G6:1 F#6 G6 r | r:16 | r:12 E6:1 D#6 E6 A6 | r:16 | r:16`,
        solo: `v70 C5:1 E5 G5 E5 C6 G5 E5 G5 F5 A5 C6 A5 F5 A5 D6 A5 | E5 G5 C6 G5 E6 C6 G5 C6 B5 D6 G5 B5 D5 r:3 | C5:1 E5 G5 E5 C6 G5 E5 G5 F5 A5 C6 A5 D6 C6 A5 C6 | B5 G5 A5 F5 G5 D5 F5 B4 C5 E5 G5 C6 r:4
          | r:16 | r:16 | r:16 | r:16`,
        horn: `r:16 | r:16 | r:16 | r:16 | C5:8 A4 | B4:8 C5 | A4:8 C5 | C5:8 B4:4 r`,
        timp: "r:16 | r:16 | r:16 | r:16 | A2:8 D2 | E2:8 A2 | F2:8 F#2 | G2:8 (G2:1)8",
        arp: "@a.a.a.a.a.a.a.a.",
      },
    },
    // everything in the sky at once: the hook in long notes over the gallop
    sky: {
      bars: 8,
      bpm: 172,
      v: 1.04,
      chords: "Ab6 | Bb6 | C6 | A7 | Dm7 | Fm6 | C/G | G7sus G7",
      parts: {
        crash: "x............... ................ x............... ................ x............... ................ x............... ................",
        kick: "(x...x...x...x...)7 x...x...x.x.x.x.",
        snare: "(..x...x...x...x.)3 ..x...x...x.x.xx (..x...x...x...x.)3 ..x.x.x.xxxxxxxX",
        hat: "xoxoxoxoxoxoxoxo",
        open: "..x...x...x...x.",
        tom: "(................)3 ........hhmmllll (................)4",
        gut: `G#1:2 D#2:1 G#1 r G#2 D#2 G#1 r G#1 C2 D#2 r F2 D#2 A1 | A#1:2 F2:1 A#1 r A#2 F2 A#1 r A#1 D2 F2 r G2 F2 B1 | C2:2 G2:1 C2 r C3 G2 C2 r C2 E2 G2 r E2 D2 B1 | A1:2 E2:1 A1 r A2 E2 A1 r A1 C#2 E2 r G2 E2 C#2
          | D2:2 A2:1 D2 r A2 F2 D2 r D2 F2 A2 r F2 D2 E1 | F1:2 C2:1 F1 r F2 C2 F1 r F1 G#1 C2 r D2 C2 F#1 | G1:2 C2:1 E2 r G2 E2 C2 r G1 C2 E2 r C2 A1 F#1 | G1:2 D2:1 G1 r G2 D2 G1 r G1 B1 D2 r E2 F2 F2`,
        sub: `G#1:7 r:1 C2:7 r:1 | A#1:7 r:1 D2:7 r:1 | C2:7 r:1 G1:7 r:1 | A1:7 r:1 C#2:7 r:1 | D2:7 r:1 A1:7 r:1 | F1:7 r:1 G#1:7 r:1 | G1:7 r:1 C2:7 r:1 | G1:7 r:1 B1:7 r:1`,
        pad: "@x---------------",
        choir: "@x---------------",
        hits: "@x-----x-----x---",
        rag: "@..x...x...x...x.",
        lead: `/C6:6~ D#6 C6:4 | /D6:6~ F6 D6:4 | !E6:6~ G6 E6:4 | C#6:10~ r:2 A5:4 | /D6:6~ F6 D6:4 | C6:6~ G#5 D6:4 | /E6:6~ G6 E6:4 | F6:6~ D6 B5:4`,
        reed: `/C6:6~ D#6 C6:4 | /D6:6~ F6 D6:4 | !E6:6~ G5 E6:4 | C#6:10~ r:2 A5:4 | /D6:6~ F6 D6:4 | C6:6~ G#5 D6:4 | /E6:6~ G5 E6:4 | F6:6~ D6 B5:4`,
        leadBone: `/C5:6~ D#5 C5:4 | /D5:6~ F5 D5:4 | !E5:6~ G5 E5:4 | C#5:10~ r:2 A4:4 | /D5:6~ F5 D5:4 | C5:6~ G#4 D5:4 | /E5:6~ G5 E5:4 | F5:6~ D5 B4:4`,
        high: `G#4:8 C5 | A#4:8 D5 | G4:8 C5 | E5:16 | A4:8 D5 | G#4:8 C5 | C5:16 | D5:8 B4`,
        bell: `r:12 C6:1 D#6 G#6 D#6 | r:12 D6:1 F6 A#6 F6 | r:12 E6:1 G6 C6 G6 | (A5:1 C#6 E6 C#6)4 | r:12 D6:1 F6 A6 F6 | r:12 C6:1 F6 G#6 F6 | r:12 E6:1 G6 C6 G6 | (B5:1 D6 F6 D6)4`,
        timp: "G#2:16 | A#2:16 | C3:16 | A2:8 A2:4 A2 | D3:16 | F2:16 | G2:16 | G2:8 (G2:1)8",
        arp: "@a-a-a-a-a-a-a-a-",
      },
    },

    // ── the fair from outside the gate, before it opens ──
    title: {
      bars: 8,
      bpm: 116,
      chords: "Fmaj9 | G6 | C/E | Am7 | Fmaj9 | G6 E7/G# | Am7 G13 | C6",
      parts: {
        box: `A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 B5:2 A5 r:4 A#5:1 B5 | C6:3 G5 E5:2 G5 r:4 G5:1 G#5 | A5:6 r:2 E5:4 r:2 G5:1 G#5
          | A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 E6:2 D6:4 r:2 D6:1 C#6 | C6:3 A5 G5:2 E5:4 r:2 A#4:1 B4 | C5:6 r:10`,
        lead: `v45 r:16 | r:16 | r:16 | r:16 | /A5:3 C6 A5:2 G5 r:4 A5:1 A#5 | B5:3 D6 E6:2 D6:4 r:2 D6:1 C#6 | !C6:3 A5 G5:2 E5:4 r:2 A#4:1 B4 | C5:6~ r:10`,
        bass: `F1:3 r:5 C2:3 r:5 | G1:3 r:5 D2:3 r:5 | E2:3 r:5 C2:3 r:5 | A1:3 r:5 G1:3 r:5 | F1:3 r:5 A1:3 r:5 | G1:3 r:5 G#1:3 r:5 | A1:3 r:5 G1:3 r:5 | C2:3 r:5 C2:2 r:6`,
        rag: "@....x.......x...",
        clap2: "(................)4 (....o.......x...)3 ....o...........",
        pad: "@(................)4 (x---------------)4",
        harp: "@(................)4 (0.1.2.3.4.3.2.1.)4",
      },
    },
    title2: {
      bars: 4,
      bpm: 116,
      chords: "Ab6 | Bb6 | C6 | C6",
      parts: {
        pad: "@(x---------------)3 x-------........",
        lead: `v50 /C6:3 D#6 C6:2 A#5 r:4 B5:1 C#6 | D6:3 F6 D6:2 C6 r:4 D6:1 D#6 | E6:3 G6 E6:2 C6 r:6 | C6:8~ r`,
        box: `C6:3 D#6 C6:2 A#5 r:4 B5:1 C#6 | D6:3 F6 D6:2 C6 r:4 D6:1 D#6 | E6:3 G6 E6:2 C6 r:4 G5:1 A5 | C6:4 G6 C7:8`,
        bass: `G#1:3 r:5 D#2:3 r:5 | A#1:3 r:5 F2:3 r:5 | C2:3 r:5 G1:3 r:5 | C2:8 r`,
        harp: "@(0.1.2.3.4.5.6.7.)3 ................",
        clap2: "(....o.......x...)3 ................",
      },
    },

    // ── the lamps go out, and the steam with them ──
    closing: {
      bars: 4,
      bpm: 84,
      chords: "Fmaj9 Fm6 | C/E A7 | Dm7 G7sus | C6",
      parts: {
        pad: "@x-------x-------",
        lead: `v62 A5:3 C6 A5:2 G#5:4~ F5 | G5:3 C6 G5:2 E5:4~ C#5 | D5:3 F5 D5:2 C5:4~ D5 | C5:8~ r:4 G4:4\\`,
        box: `r:16 | r:16 | r:16 | r:8 C5:2 E5 A5 D6`,
        bass: `F1:3 r:5 F1:3 r:5 | E1:3 r:5 A1:3 r:5 | D2:3 r:5 G1:3 r:5 | C2:10 r:6`,
        harp: "r:8 C4:2 D4 F4 G#4 | r:16 | r:8 F4:2 G4 C5 D5 | r:16",
      },
    },

    // ── signing the barker's book ──
    ledger: {
      bars: 8,
      bpm: 132,
      swing: 0.2,
      chords: "Fmaj9 | F#dim7 | C/G | A7 | D9 | G7 | C6 | G7sus G7",
      parts: {
        kick2: "x.....x...x.....",
        brush: "(....x..o....x..o)3 ....x..o..o.x.oo",
        hat: "x.o.x.o.x.o.x.o.",
        rim: "......x.......x.",
        bass: `F1:3 r:1 C2:3 r:1 A1:3 r:1 C2:3 r:1 | F#1:3 r:1 C2:3 r:1 A1:3 r:1 F#1:3 r:1 | G1:3 r:1 C2:3 r:1 E2:3 r:1 C2:3 r:1 | A1:3 r:1 E2:3 r:1 C#2:3 r:1 A1:3 r:1
          | D2:3 r:1 A1:3 r:1 F#1:3 r:1 A1:3 r:1 | G1:3 r:1 D2:3 r:1 B1:3 r:1 G1:3 r:1 | C2:3 r:1 G1:3 r:1 A1:3 r:1 B1:3 r:1 | G1:3 r:1 D2:3 r:1 G1:2 r:6`,
        rag: "@....x.......x...",
        organ: "@x---------------",
        solo: `A4:3 C5 E5:2 G5 r:6 | F#5:3 D#5 C5:2 A4 r:6 | G4:3 C5 E5:2 G5:4 r | A5:3 G5 E5:2 C#5 r:6
          | F#5:3 A5 C6:2 E5 r:6 | F5:3 D5 B4:2 G4 r:6 | C5:3 D#5:1 E5:2 G5 A5:4 r | G5:6 r:10`,
        whistle: `r:16 | r:16 | r:16 | r:12 A5:1 A#5 A5 r | r:16 | r:12 B5:1 C6 B5 r | r:16 | r:8 D6:1 C#6 D6:2 B5 r`,
      },
    },

    // ── stingers ──
    // the hook falls down the stairs; rim shot
    flop: {
      bars: 2,
      bpm: 158,
      chords: "Fmaj9 Fm6 | C6",
      parts: {
        lead: `/A5:3 C6 A5:2 G#5:4 r:2 G#5:1 F5 | G5:1 E5 F5 D5 E5:2 C5\ r:8`,
        leadBone: `C5:3 E5 C5:2 D5:2\ r:6 | r:4 G4:2\ E4:2\ r:8`,
        bass: `F1:3 r:5 F1:3 r:5 | C2:2 r G1 r C2 r:6`,
        rag: "@x.......x....... x.......x.......",
        snare: "................ ........x.x.....",
        tom: "................ .........h..l...",
        crash: "................ ..............x.",
      },
    },
    caught: {
      bars: 1,
      chords: "G13 C6",
      parts: {
        lead: "G5:1 A5 B5 D6 E6:2 D#6:1 E6 !G6:4~ C6:2 r",
        reed: "G5:1 A5 B5 D6 E6:2 D#6:1 E6 !G5:4~ C6:2 r",
        hits: "@x--x--..x-----..",
        bass: "G1:3 B1 r:2 C2:4 r",
        clap: "....x.......X...",
      },
    },
    jackpot: {
      bars: 2,
      chords: "Ab6 Bb6 | C6",
      parts: {
        lead: "!C6:3 D#6:3 C6:2 !D6:3 F6:3 D6:2 | !E6:3 G6:3 E6:2 C7:6~ r:2",
        leadBone: "!C5:3 D#5:3 C5:2 !D5:3 F5:3 D5:2 | !E5:3 G5:3 E5:2 G5:6~ r:2",
        hits: "@x-.x-.x.x-.x-.x. x-.x-.x.x-----..",
        bell: "r:16 | r:8 C6:1 E6 G6 C6 E6 G6 C6 E6",
        bass: "G#1:3 G#1:3 G#1:2 A#1:3 A#1:3 A#1:2 | C2:3 C2:3 C2:2 C2:6 r:2",
        timp: "G#2:8 A#2 | C3:8 C3",
        snare: "X..X..X.X..X..X. X..X..X.X.......",
        crash: "X............... ........X.......",
      },
    },
    // runs under the last of the bonus count and up to the chord both endings open on
    tally: {
      bars: 1,
      bpm: 100,
      chords: "Dm7 G13",
      parts: {
        solo: "D4:1 F4 A4 C5 D5 C5 A4 F4 F4 A4 B4 E5 A5 E5 B4 A4",
        bass: "D2:4 r G1 r",
        hat: "xoxoxoxoxoxoxoxo",
      },
    },
    // roll up, roll up
    rollup: {
      bars: 2,
      bpm: 158,
      chords: "D9 G13 | C6",
      parts: {
        roll: "v50 D4:4 v62 D4 v76 D4 v90 D4 | r:16",
        lead: "r:8 G5:2 A5:1 A#5 B5:2 D6 | !E6:3 D#6:1 E6:4~ G6:2 r:6",
        leadBone: "!F#4:3 A4:3 C5:2 B4:4 r:2 G4 | !C5:3 B4:1 C5:4~ E5:2 r:6",
        hits: "@x-.x-.x.x---.... x-.xx---x.......",
        bass: "D2:3 r:5 G1:3 r:1 G1:2 B1 | C2:3 r:1 C2 r:3 C2:2 r:6",
        clap: "................ ....x.......X...",
        crash: "................ X...............",
      },
    },
  },

  states: {
    attract: { play: ["title", "title2"], once: true, v: 0.9 },
    ready: { play: ["ready"], v: 1.15 },
    main: {
      play: ["gate", "verse", "verse2", "chorus", "strut", "chorus2", "waltz", "claps", "solo", "solo2", "edge", "chorus3", "bow"],
    },
    mode: { play: ["hammer"], v: 1.1 },
    wizard: { play: ["finale", "galop", "sky"], v: 0.84 },
    over: { play: ["closing"], once: true, v: 0.9 },
    initials: { play: ["ledger"], v: 0.85 },
  },
  stings: { lost: "flop", saved: "caught", jackpot: "jackpot", bonus: "tally", start: "rollup" },
  fill: { snare: "x.xX", tom: "hmml", clap: "x.x." },
};

export default song;
