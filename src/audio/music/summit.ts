import type { Song } from "../notation";

/**
 * SUMMIT: "Thin Air". B minor, 76 bpm: the slowest and widest song of the set,
 * written in thirty-seconds so that a slow beat can still have fast things in
 * it. The valley and cable tunes are the table's own from its first chip
 * version (then in A minor); everything round them is new.
 *
 * Two ideas run through every section. The CALL is the valley's rising fifth
 * (B to F sharp) and the two quick notes that answer it, each after a rest.
 * The CABLE is the climb: a note a beat and then a long one just before the
 * third (F# A B, G B D, A D F#), over an arpeggio that gains one chord tone
 * with every beat.
 *
 * The harmony stays cold on purpose: fourths, fifths, seconds and a pedal B,
 * with the thirds left to the tune. The choir and the full warm chords belong
 * to the aurora, which plays the CABLE again in D major. LAST CAR UP plays it
 * at the same tempo with everything twice as fine.
 */

/** Holds a chord for the whole bar. */
const HOLD = "@x-------------------------------";
/** The car on its cable: four steps up, and every beat starts one higher. */
const CLIMB = "@0.1.2.3.1.2.3.4.2.3.4.5.3.4.5.6.";
/** The same staircase seen from the top. */
const DESCEND = "@7.6.5.4.6.5.4.3.5.4.3.2.4.3.2.1.";

const song: Song = {
  title: "Thin Air",
  bpm: 76,
  steps: 32,
  beat: 8,
  key: { tonic: 59, scale: [0, 2, 3, 5, 7, 8, 10] },
  chords: {
    B5: "F#3 B3 F#4 B4",
    Bsus2: "F#3 B3 C#4 F#4",
    "Gmaj7/B": "G3 B3 D4 F#4",
    "A/B": "F#3 A3 C#4 E4",
    Bm: "F#3 B3 D4 F#4",
    Bm7: "F#3 A3 D4 F#4",
    Bm9: "A3 D4 F#4 C#5",
    "Bm7/D": "F#3 A3 B3 F#4",
    "C/B": "G3 C4 E4 G4",
    Cmaj7: "G3 B3 E4 G4",
    "A/C#": "E3 A3 E4 A4",
    D: "F#3 A3 D4 A4",
    Dadd9: "F#3 A3 D4 E4",
    Dmaj9: "F#3 C#4 E4 A4",
    Dmaj7: "F#3 A3 C#4 F#4",
    "D/F#": "A3 D4 F#4 A4",
    Em7: "G3 B3 D4 E4",
    Em9: "G3 B3 D4 F#4",
    "F#sus": "F#3 B3 C#4 F#4",
    "F#m7": "E3 A3 C#4 F#4",
    "F#7": "F#3 A#3 C#4 E4",
    "F#7/A#": "F#3 C#4 E4 F#4",
    G: "G3 B3 D4 G4",
    Gmaj7: "G3 B3 D4 F#4",
    Gmaj9: "F#3 B3 D4 A4",
    Gadd9: "G3 B3 D4 A4",
    Glyd: "F#3 B3 C#4 F#4",
    G6: "G3 B3 D4 E4",
    Gm6: "G3 A#3 D4 E4",
    A: "E3 A3 C#4 E4",
    Aadd9: "E3 A3 C#4 B4",
  },
  echo: { steps: 6, feedback: 0.4, tone: 3300 },
  reverb: { secs: 2.1, tone: 5400 },
  gain: 0.6,
  tracks: {
    kick: { i: "kick", v: 0.58, drum: true },
    tight: { i: "kickTight", v: 0.6, drum: true },
    brush: { i: "snareSoft", v: 0.66, drum: true, rev: 0.22 },
    snare: { i: "snare", v: 0.58, drum: true, rev: 0.16 },
    big: { i: "snare", v: 0.74, drum: true, n: 57, rev: 0.5 },
    clap: { i: "clap", v: 0.46, drum: true, rev: 0.4, pan: -0.15 },
    boom: { i: "tom", v: 0.45, drum: true, n: 38, rev: 0.35 },
    tom: { i: "tom", v: 0.52, drum: true, n: 46, rev: 0.25, pan: 0.15 },
    rim: { i: "rim", v: 0.58, drum: true, rev: 0.35, pan: 0.35, echo: 0.25 },
    hat: { i: "hat", v: 0.7, drum: true, pan: 0.4 },
    open: { i: "hatOpen", v: 0.54, drum: true, pan: 0.4 },
    ride: { i: "ride", v: 0.62, drum: true, pan: -0.45 },
    crash: { i: "crash", v: 0.62, drum: true, pan: -0.1, rev: 0.25 },
    shaker: { i: "shaker", v: 0.78, drum: true, pan: -0.5 },
    timp: { i: "timpani", v: 0.7, rev: 0.35, ring: true },
    riser: { i: "riser", v: 0.36, drum: true, rev: 0.25 },
    wind: { i: "ridgeWind", v: 0.46 },
    sub: { i: "sub", v: 0.38 },
    bass: { i: "slap", v: 0.4 },
    drive: { i: "synthBass", v: 0.42 },
    pad: { i: "strings", v: 0.19, rev: 0.35 },
    cello: { i: "strings", v: 0.26, rev: 0.3, pan: -0.3 },
    high: { i: "strings", v: 0.24, rev: 0.4, pan: 0.25 },
    choir: { i: "choir", v: 0.3, rev: 0.4 },
    car: { i: "harp", v: 0.42, pan: -0.55, echo: 0.25, rev: 0.2 },
    chip: { i: "pulse", v: 0.14, pan: 0.6, echo: 0.35 },
    keys: { i: "epiano", v: 0.22, pan: 0.45, rev: 0.2 },
    bell: { i: "bell", v: 0.38, pan: 0.5, echo: 0.4, rev: 0.35, ring: true },
    vibes: { i: "vibes", v: 0.5, pan: 0.2, echo: 0.3, rev: 0.3 },
    ice: { i: "glass", v: 0.4, pan: 0.3, echo: 0.3, rev: 0.4 },
    lead: { i: "alphorn", v: 0.8, echo: 0.2, rev: 0.3 },
    lead2: { i: "alphorn", v: 0.42, pan: -0.45, rev: 0.35 },
    far: { i: "alphorn", v: 0.4, pan: -0.25, echo: 0.5, rev: 0.7 },
    flute: { i: "flute", v: 0.95, pan: 0.05, echo: 0.3, rev: 0.35 },
    solo: { i: "square", v: 1, pan: 0.12, echo: 0.35, rev: 0.2 },
    brass: { i: "brass", v: 0.3, pan: -0.4, rev: 0.25 },
    // layers that arrive as the aurora gets closer
    second: { i: "alphorn", v: 0.5, pan: 0.5, echo: 0.2, rev: 0.4, from: 0.1 },
    descant: { i: "flute", v: 0.34, pan: -0.4, echo: 0.3, rev: 0.4, from: 0.3 },
    toms: { i: "tom", v: 0.42, drum: true, n: 46, pan: -0.25, rev: 0.25, from: 0.3 },
    fine: { i: "shaker", v: 0.38, drum: true, pan: 0.55, from: 0.4 },
    spark: { i: "pulse", v: 0.13, pan: -0.6, echo: 0.3, from: 0.6 },
    glow: { i: "choir", v: 0.17, rev: 0.45, from: 0.9 },
  },

  sections: {
    // ── at the plunger: the valley station, the cable humming, the car not in yet ──
    ready: {
      bars: 8,
      chords: "Bsus2 | Gmaj7/B | A/B | F#sus | Bsus2 | Gmaj7 | Em9 | F#sus F#7",
      parts: {
        wind: "v60 B3:32 | -:32 | -:32 | -:32 | v42 B3:32 | -:32 | -:32 | -:32",
        rim: "(........ x....... ........ x.......)7 ........ x....... ....x... x..x..x.",
        shaker: "(........ ........ ........ ........)4 (x.o.o.x. o.x.o.o. x.o.o.x. o.x.o.o.)4",
        kick: "(x.....x. ........ ........ ........)4 (x.....x. ........ ....x... ........)3 x.....x. ........ x...x... x.x.x.x.",
        sub: `B1:4 r:2 B1:2 r:24 | B1:4 r:2 B1:2 r:24 | B1:4 r:2 B1:2 r:24 | F#1:4 r:2 F#1:2 r:16 F#1:4 A1
          | B1:4 r:2 B1:2 r:8 B1:8 F#1:4 A1 | G1:4 r:2 G1:2 r:8 G1:8 D2:4 B1 | E1:4 r:2 E1:2 r:8 E1:8 G1:4 B1 | F#1:4 r:2 F#1:2 r:8 F#1:6 r:2 A#1:4 C#2`,
        pad: HOLD,
        car: "@(................................)4 (0.....2.....3...1.....2.....3...)2 0.1.2.3.1.2.3.4.2.3.4.5.3.4.5.6. 0.1.2.3.1.2.3.4.2.3.4.5.3.4.5.6.",
        bell: `r:8 B4:4 F#5:20 | r:32 | r:16 E5:4 F#5 E5:8 | C#5:16 r
          | r:8 B4:4 F#5:20 | r:32 | r:16 D5:4 E5 F#5:8 | C#5:8 E5 F#5 A#5`,
      },
    },

    // ── A: the valley. The horn calls across it over a pedal that will not move ──
    valley: {
      bars: 8,
      v: 0.9,
      chords: "Bsus2 | Gmaj7/B | A/B | Bm7 | Bsus2 | Gmaj9 | Em9 | F#sus",
      parts: {
        wind: "v42 B3:32 | -:32 | -:32 | -:32 | -:32 | -:32 | -:32 | -:32",
        kick: "(x....... ........ ....x... ........ x....... ....x... ........ ........)3 x....... ........ ....x... ........ x....... ....x... ........ ..x.x...",
        rim: "(........ ........ ........ x.......)3 ........ ........ ......x. x...x...",
        shaker: "x.o.o.x. o.x.o.o. x.o.o.x. o.x.o.o.",
        brush: "(........ ........ ........ ........)4 (........ ......o. ........ x.....o.)3 ........ ......o. ....o.o. x.xxxxXX",
        hat: "(........ ........ ........ ........)4 (x...o... x...o.o. x...o... x...o.o.)4",
        tom: "(........ ........ ........ ........)7 ........ ........ ........ h..m..l.",
        riser: "(........ ........ ........ ........)7 ........ ......x. ........ ........",
        sub: `B1:20 r:2 B1:2 r:4 F#1:2 A1 | B1:14 r:2 B1:4 r:4 D2:4 C#2 | B1:20 r:2 B1:2 r:4 F#1:2 A1 | B1:12 r:4 A1:4 F#1 A1 B1
          | B1:20 r:2 B1:2 r:4 A1:4 | G1:14 r:2 G1:4 r:4 D2:4 G1 | E1:20 r:4 E1:2 F#1 G1:4 | F#1:14 r:2 F#1:4 r:4 C#2:4 F#1`,
        pad: HOLD,
        car: "@(0.....2.....3...1.....2.....3...)4 (0...2.3.1...2.3.0...2.3.1...3.2.)4",
        lead: `v105 B3:12 F#4:20~ | r:8 E4:4 F#4 D4:16~ | r:8 C#4:4 D4 E4:8 C#4 | B3:20~ r:12
          | B3:12 F#4:20~ | r:8 A4:4 B4:12~ A4:8 | r:8 F#4:4 E4 D4:8 E4 | F#4:20~ r:12`,
        ice: `r:32 | r:32 | r:32 | r:16 B4:4 C#5 F#5:8 | -:12 r:20 | r:32 | r:32 | r:20 C#5:4 E5 F#5`,
        bell: `r:32 | B5:4 F#5 r:24 | A5:4 E5 r:24 | r:32 | r:32 | D6:4 B5 r:24 | B5:4 G5 r:24 | r:32`,
        second: `r:32 | r:32 | r:32 | r:20 F#3:4 A3 D4 | r:16 C#4:16 | B3:16 D4 | r:16 G3:8 B3 | C#4:16 B3`,
        toms: "(........ ........ ........ ....h.m.)3 ........ ........ ....h... m...l...",
        fine: "ooxoooxo ooxoooxo ooxoooxo ooxoooxo",
        spark: "@....4.5.....6.5.....4.5.....7.6.",
        glow: HOLD,
      },
    },
    // the call again, with a road under it: the bass climbs B, C sharp, D, E
    valley2: {
      bars: 8,
      v: 0.95,
      chords: "Bm9 | A/C# | Dmaj7 | Em7 | G6 | F#m7 | Gadd9 | A",
      parts: {
        crash: "x....... ........ ........ ........ (........ ........ ........ ........)7",
        kick: "(x....... ......x. ....x... ........)3 x....... ......x. ....x... ..x..... (x....... ......x. ....x... ........)3 x....... x....... ....x.x. ..x.....",
        brush: "(........ X.....o. ..o..... X.....oo)3 ........ X.....o. ..o..o.. X...oxox (........ X.....o. ..o..... X.....oo)3 ........ X.....o. ..o.x... x.xxxxXX",
        hat: "(x.o.x.o. x.o.xoo. x.o.x.o. x.o.x.o.)3 x.o.x.o. x.o.xoo. x.oox.oo x.o.....",
        open: "(........ ........ ........ ........)3 ........ ........ ........ ....x...",
        sub: `B1:10 r:4 F#1:2 B1:4 r:2 D2:2 B1:4 A1 | C#2:10 r:4 A1:2 C#2:4 r:2 E2:2 C#2:4 A1 | D2:10 r:4 A1:2 D2:4 r:2 F#2:2 D2:4 C#2 | E2:10 r:4 B1:2 E2:4 r:2 D2:2 B1:4 A1
          | G1:10 r:4 D2:2 G1:4 r:2 B1:2 D2:4 G1 | F#1:10 r:4 C#2:2 F#1:4 r:2 A1:2 C#2:4 F#1 | G1:10 r:4 D2:2 G2:4 r:2 F#2:2 D2:4 B1 | A1:10 r:4 E2:2 A1:4 r:4 A1:2 B1 C#2:4`,
        bass: `B1:10 r:4 F#2:2 B2:4 r:2 D2:2 B1:4 A1 | C#2:10 r:4 A1:2 C#2:4 r:2 E2:2 C#2:4 A1 | D2:10 r:4 A1:2 D2:4 r:2 F#2:2 D2:4 C#2 | E2:10 r:4 B1:2 E2:4 r:2 D2:2 B1:4 A1
          | G1:10 r:4 D2:2 G2:4 r:2 B1:2 D2:4 G1 | F#1:10 r:4 C#2:2 F#2:4 r:2 A1:2 C#2:4 F#1 | G1:10 r:4 D2:2 G2:4 r:2 F#2:2 D2:4 B1 | A1:10 r:4 E2:2 A2:4 r:4 A1:2 B1 C#2:4`,
        pad: HOLD,
        keys: "@......x-----x---......x-----o---",
        car: "@(0...1.2.....3.2.....1.2.....3...)4 (0.2.1.3.2.3.1.2.0.2.1.3.2.3.4.3.)4",
        cello: `F#3:16 A3 | E3:16 A3 | A3:16 F#3 | G3:16 B3 | B3:16 D4 | A3:16 C#4 | D4:16 B3 | C#4:16 E4`,
        lead: `v125 B3:12 F#4:20~ | r:8 E4:4 F#4 A4:16~ | r:8 G4:4 A4 F#4:16~ | E4:20~ r:12
          | D4:12 /B4:20~ | r:8 A4:4 B4 C#5:16~ | r:8 B4:4 C#5 D5:8 B4 | C#5:20~ r:12`,
        ice: `r:32 | r:32 | r:32 | r:16 E5:4 F#5 B5:8 | -:12 r:20 | r:32 | r:32 | r:16 E5:4 C#5 A5:8`,
        second: `r:32 | C#4:8 r:24 | A3:8 r:16 D4:4 E4 | G4:12 F#4:4 E4:8 D4 | B3:20 r:12 | E4:8 r:16 E4:8 | D4:8 r:8 G4:16 | E4:16 G4:8 E4`,
        descant: `F#5:16 A5 | E5:16 C#5 | F#5:16 A5 | G5:20 r:12 | B5:16 G5 | A5:16 E5 | G5:16 F#5 | E5:20 r:12`,
        toms: "(........ ........ ......h. ....m...)3 ........ ........ ....h.h. m.m.l.l.",
        fine: "ooxoooxo ooxoooxo ooxoooxo ooxoooxo",
        spark: "@....4.5.....6.5.....4.5.....7.6.",
        glow: HOLD,
      },
    },

    // ── B: the cable takes the weight. Half-time drums with a mountain round them ──
    climb: {
      bars: 8,
      chords: "Bm7 | Gadd9 | D/F# | Aadd9 | Bm7 | Gadd9 | Em7 | F#sus F#7",
      parts: {
        crash: "x....... ........ ........ ........ (........ ........ ........ ........)7",
        kick: "(x.....x. ........ ......x. ..x.....)3 x.....x. ........ ......x. ..x...x.",
        big: "(........ ........ X....... ........)7 ........ ........ X....... ........",
        clap: "........ ........ x....... ........",
        boom: "........ ........ x....... ........",
        snare: "(........ ........ ........ ......oo)3 ........ ........ ......o. ..o.x.xx (........ ........ ........ ......oo)3 ........ ........ ....x.x. xxxxXXXX",
        hat: "(x.o.x.o. x.o.x.o. o.o.x.o. x.o.x.o.)3 x.o.x.o. x.o.x.o. o.o.x.oo x.x.....",
        open: "(........ ........ ........ ........)3 ........ ........ ........ ....x...",
        sub: `B1:12 r:2 B1:2 r:4 B1:4 D2 F#2 | G1:12 r:2 G1:2 r:4 G1:4 B1 D2 | F#1:12 r:2 F#1:2 r:4 F#1:4 A1 D2 | A1:12 r:2 A1:2 r:4 E2:4 C#2 A1
          | B1:12 r:2 B1:2 r:4 F#2:4 D2 B1 | G1:12 r:2 G1:2 r:4 D2:4 B1 G1 | E1:12 r:2 E1:2 r:4 G1:4 B1 D2 | F#1:12 r:4 F#1:4 A#1 C#2 E2`,
        drive: `B1:12 r:2 B1:2 r:4 B1:4 D2 F#2 | G1:12 r:2 G1:2 r:4 G1:4 B1 D2 | F#1:12 r:2 F#1:2 r:4 F#1:4 A1 D2 | A1:12 r:2 A1:2 r:4 E2:4 C#2 A1
          | B1:12 r:2 B1:2 r:4 F#2:4 D2 B1 | G1:12 r:2 G1:2 r:4 D2:4 B1 G1 | E1:12 r:2 E1:2 r:4 G1:4 B1 D2 | F#1:12 r:4 F#1:4 A#1 C#2 E2`,
        timp: "B2:32 | r:32 | r:32 | r:24 A2:4 A2 | B2:32 | r:32 | r:32 | F#2:16 F#2:2 F#2 F#2 F#2 F#2 F#2 F#2 F#2",
        pad: "@x-------------X-----------------",
        car: CLIMB,
        chip: CLIMB,
        lead: `v110 F#4:8 A4:6 B4:18~ | G4:8 B4:6 D5:18~ | A4:8 D5:6 /F#5:18~ | E5:8 C#5:6 A4:10~ r:8
          | F#4:8 A4:6 B4:18~ | G4:8 B4:6 D5:10~ B4:4 D5 | E5:8 D5:6 B4:10 G4:8 | F#4:20~ r:12`,
        bell: `F#5:8 A5:6 B5:18 | G5:8 B5:6 D6:18 | A5:8 D6:6 F#6:18 | E6:8 C#6:6 A5:18
          | F#5:8 A5:6 B5:18 | G5:8 B5:6 D6:10 B5:4 D6 | r:32 | r:20 C#6:4 E6 F#6`,
        second: `r:16 D4:4 F#4 A4:8 | r:16 B3:4 D4 F#4:8 | r:16 F#4:4 A4 D5:8 | C#5:12 r:4 E4:4 F#4 E4:8
          | D4:16 F#4:4 A4 F#4:8 | D4:16 B3:4 D4 G4:8 | G4:16 D4:8 B3 | C#4:20 r:12`,
        descant: `r:16 F#5:16 | r:16 B5:16 | r:16 A5:16 | r:24 E5:4 F#5 | r:16 D5:4 F#5 A5:8 | G5:16 B5:4 A5 F#5:8 | G5:20 r:12 | r:32`,
        toms: "(........ ....h... ........ ....m.l.)3 ........ h...m... ........ h.h.m.l.",
        fine: "xoooxooo xoooxooo xoooxooo xoooxooo",
        spark: "@7.6.5.4.7.6.5.4.7.6.5.4.7.6.5.4.",
        glow: HOLD,
      },
    },

    // ── C: looking down. The bass steps D, C sharp, C, B and the staircase turns over ──
    traverse: {
      bars: 8,
      v: 0.84,
      chords: "Dmaj9 | A/C# | Cmaj7 | Gmaj7/B | Em9 | D/F# | G6 A | F#sus F#7",
      parts: {
        kick: "(x....... ........ x....... ........)7 x....... ........ x....... ..x.x.x.",
        rim: "(........ ....x... ........ ......x.)3 ........ ....x... ......x. ..x.....",
        ride: "(x.....x. ....x... ..x..... x.....x.)7 x.....x. ....x... x...x... x...x...",
        brush: "(........ ........ x....... ........)3 ........ ........ x....... ......oo (........ ........ x....... ........)3 ........ ........ x...o.o. o.o.xxxX",
        sub: `D2:18 r:2 A1:4 D2:8 | C#2:18 r:2 E2:4 C#2:8 | C2:18 r:2 G1:4 C2:8 | B1:18 r:2 D2:4 G1:8
          | E1:18 r:2 B1:4 E2:8 | F#1:18 r:2 A1:4 D2:8 | G1:14 r:2 A1:10 r:2 C#2:4 | F#1:14 r:2 F#1:8 A#1:4 C#2`,
        pad: HOLD,
        car: DESCEND,
        keys: "@x-----..x---..x---------..x-....",
        cello: `A3:16 F#3 | E3:16 A3 | G3:16 B3 | D4:16 B3 | G3:16 B3 | A3:16 D4 | B3:16 C#4 | C#4:16 A#3`,
        flute: `F#5:20~ G5:4 F#5 D5 | E5:20~ r:12 | r:8 E5:4 F#5 G5:16~ | D5:12 B4:12~ r:8
          | r:8 B4:4 D5 F#5:16~ | A5:20~ F#5:4 E5 D5 | G5:8 F#5 E5:16~ | C#5:20~ r:12`,
        ice: `F#5:20 r:12 | E5:20 r:12 | r:16 G5:16 | D5:12 B4:12 r:8 | r:16 F#5:16 | A5:20 r:12 | D5:16 E5 | C#5:20 r:12`,
        bell: `r:32 | r:20 A5:4 C#6 E6 | r:32 | r:24 D6:4 F#6 | r:32 | r:32 | r:32 | r:20 E6:4 C#6 A#5`,
        second: `r:16 A3:16 | C#4:20 E4:12 | B3:16 E4 | F#4:12 D4:12 r:8 | r:16 G3:4 B3 E4:8 | D4:20 r:12 | D4:16 C#4 | C#4:12 B3:4 A#3:8 r`,
        toms: "(........ ......h. ........ ..m...l.)3 ........ ......h. ......m. ..l.l.l.",
        fine: "ooxoooxo ooxoooxo ooxoooxo ooxoooxo",
        spark: "@....4.5.....6.5.....4.5.....7.6.",
        glow: HOLD,
      },
    },

    // the climb in two voices, over chords a step further from home
    climb2: {
      bars: 8,
      v: 1.02,
      chords: "Gmaj9 | Em7 | D/F# | A/C# | Bm7 | Gadd9 | Em9 A | F#sus",
      parts: {
        crash: "x....... ........ ........ ........ (........ ........ ........ ........)3 x....... ........ ........ ........ (........ ........ ........ ........)3",
        kick: "(x.....x. ........ ......x. ..x.....)3 x.....x. ........ ......x. ..x...x. (x.....x. ........ ......x. ..x.....)3 x....... ........ ........ ........",
        big: "(........ ........ X....... ........)7 ........ ........ ........ ........",
        clap: "(........ ........ x....... ........)7 ........ ........ ........ ........",
        boom: "(........ ........ x....... ........)7 x....... ........ ........ ........",
        snare: "(........ ......o. ........ ......oo)3 ........ ......o. ......o. x.x.xxXX (........ ......o. ........ ......oo)3 ........ ........ ........ ........",
        hat: "(x.o.x.o. x.o.x.o. o.o.x.o. x.o.x.o.)7 x....... ........ ........ ........",
        open: "(........ ........ ........ ....x...)7 ........ ........ ........ ........",
        ride: "(x...x... x...x... x...x... x...x...)7 x....... ........ ........ ........",
        sub: `G1:12 r:2 G1:2 r:4 G1:4 B1 D2 | E1:12 r:2 E1:2 r:4 E2:4 D2 B1 | F#1:12 r:2 F#1:2 r:4 A1:4 D2 F#2 | C#2:12 r:2 C#2:2 r:4 E2:4 C#2 A1
          | B1:12 r:2 B1:2 r:4 D2:4 C#2 A1 | G1:12 r:2 G1:2 r:4 B1:4 D2 G2 | E1:12 r:2 E1:2 A1:8 C#2:4 E2 | F#1:24 r:8`,
        drive: `G1:12 r:2 G1:2 r:4 G1:4 B1 D2 | E1:12 r:2 E1:2 r:4 E2:4 D2 B1 | F#1:12 r:2 F#1:2 r:4 A1:4 D2 F#2 | C#2:12 r:2 C#2:2 r:4 E2:4 C#2 A1
          | B1:12 r:2 B1:2 r:4 D2:4 C#2 A1 | G1:12 r:2 G1:2 r:4 B1:4 D2 G2 | E1:12 r:2 E1:2 A1:8 C#2:4 E2 | F#1:16 r`,
        timp: "G2:32 | r:32 | r:32 | r:24 A2:4 A2 | B2:32 | r:32 | r:16 A2:16 | F#2:32",
        pad: "@x-------------X-----------------",
        car: CLIMB,
        chip: CLIMB,
        high: `D5:32 | B4:32 | A4:16 D5 | E5:32 | F#5:32 | D5:16 B4 | B4:16 A4 | B4:20 r:12`,
        lead: `F#4:8 A4:6 B4:18~ | G4:8 B4:6 D5:18~ | A4:8 D5:6 /F#5:18~ | E5:8 C#5:6 A4:10~ r:8
          | F#4:8 A4:6 B4:6 D5:12~ | D5:8 E5:6 /G5:18~ | F#5:8 E5:6 C#5:10 B4:8 | C#5:20~ r:12`,
        lead2: `D4:8 F#4:6 F#4:18 | E4:8 G4:6 B4:18 | F#4:8 A4:6 A4:18 | A4:8 E4:6 E4:10 r:8
          | D4:8 F#4:6 F#4:6 A4:12 | B4:8 B4:6 B4:18 | B4:8 G4:6 E4:10 E4:8 | F#4:20 r:12`,
        bell: `r:20 D6:4 F#6 A6 | r:20 B5:4 D6 F#6 | r:20 A5:4 D6 F#6 | r:20 A5:4 C#6 E6 | r:32 | r:20 D6:4 G6 B6 | r:32 | r:32`,
        second: `r:16 B3:4 D4 F#4:8 | r:16 E4:4 F#4 G4:8 | r:16 D4:4 F#4 A4:8 | C#4:16 E4:4 C#4 A3:8 | r:16 F#4:16 | r:16 G4:4 F#4 D4:8 | B3:16 C#4 | B3:20 r:12`,
        descant: `r:16 F#5:4 A5 D6:8 | r:16 G5:16 | r:16 A5:16 | r:24 A5:4 B5 | r:16 F#5:4 A5 D6:8 | B5:32 | B5:16 A5 | F#5:20 r:12`,
        toms: "(........ ....h... ........ ....m.l.)3 ........ h...m... ........ h.h.m.l. (........ ....h... ........ ....m.l.)3 ........ ........ ........ ........",
        fine: "(xoooxooo xoooxooo xoooxooo xoooxooo)7 x....... ........ ........ ........",
        spark: "@7.6.5.4.7.6.5.4.7.6.5.4.7.6.5.4.",
        glow: HOLD,
      },
    },

    // ── D: the ridge. Wind, one low string and a cable ticking; then the call
    // from a long way off ──
    ridge: {
      bars: 8,
      v: 0.84,
      chords: "B5 | B5 | Glyd | Glyd | Em9 | Gmaj9 | F#sus | F#7",
      parts: {
        wind: "!B3:32 | -:32 | v120 C#4:32 | -:32 | v90 B3:32 | -:32 | v75 F#3:32 | -:32",
        cello: `v75 F#3:32 | v85 B3:24 F#3:8 | v90 C#4:32 | v85 B3:24 C#4:8 | v95 B3:32 | D4:32 | C#4:32 | A#3:24 r:8`,
        ice: `r:32 | r:16 F#5:4 B5:12~ | -:8 r:8 F#5:16 | C#5:24 r:8 | r:32 | r:32 | r:16 B4:4 C#5 F#5:8 | E5:12 r:20`,
        bell: `r:16 B4:16 | r:32 | r:8 D5:4 C#5:20 | r:16 F#5:16 | r:32 | r:24 D6:4 B5 | r:32 | r:20 A#5:4 C#6 E6`,
        sub: `v85 B1:32~ | -:24 r:8 | G1:32~ | -:24 r:8 | E1:24 r:4 G1 | G1:24 r:4 D2 | F#1:24 r:4 C#2 | F#1:12 r:4 F#1:4 r F#1 r`,
        pad: "@(................................)2 (o-------------------------------)2 (x-------------------------------)4",
        far: `r:32 | r:32 | r:32 | r:32 | E4:12 B4:20~ | r:8 A4:4 B4 F#4:16~ | r:8 B3:4 C#4 F#4:16~ | -:12 r:20`,
        car: "@(0...........3...........2.......)2 (0.......2...........3...4.......)2 (0...1...2...3...4...3...2...1...)2 0.1.2.3.1.2.3.4.2.3.4.5.3.4.5.6. 0.1.2.3.1.2.3.4.2.3.4.5.3.4.5.6.",
        rim: "(........ x....... ........ x.......)8",
        kick: "(........ ........ ........ ........)2 (x....... ........ ........ ........)2 (x.....x. ........ ........ ........)3 x...x... x...x... x.x.x.x. x.x.....",
        timp: "v70 B2:32 | r:32 | v70 G2:32 | r:32 | E2:32 | G2:32 | F#2:16 F#2 | F#2:8 F#2:4 F#2 F#2:2 F#2 F#2 F#2 F#2 F#2 F#2 F#2",
        snare: "(........ ........ ........ ........)7 ........ ........ o.o.o.o. oxxxxXXX",
        riser: "(........ ........ ........ ........)7 ........ ......x. ........ ........",
        glow: "@(................................)4 (x-------------------------------)4",
      },
    },

    // ── E: the solo. A whistle with the whole valley under it ──
    solo: {
      bars: 8,
      v: 0.98,
      chords: "Bm7 | A | Gadd9 | D/F# | Em7 | Bm7/D | Cmaj7 | F#7",
      parts: {
        crash: "x....... ........ ........ ........ (........ ........ ........ ........)7",
        kick: "(x....... ......x. ..x..... ........)3 x....... ......x. ..x..... ....x.x. (x....... ......x. ..x..... ........)3 x....... ......x. x.....x. x.......",
        snare: "(........ X.....o. ...o.... X.....oo)3 ........ X.....o. ...o.o.. X...o.xx (........ X.....o. ...o.... X.....oo)3 ........ X.....o. X...x.x. x.xxxxXX",
        hat: "(x.o.xoo. x.o.x.o. x.o.xoo. x.o.x...)7 x.o.xoo. x.o.x.o. x.o.x.o. x.o.....",
        open: "(........ ........ ........ ....x...)7 ........ ........ ........ ........",
        sub: `B1:4 r:2 B1 r:4 A1:2 B1 r D2 r:4 B1:2 F#1 A1:4 | A1:4 r:2 A1 r:4 G1:2 A1 r C#2 r:4 E2:2 C#2 A1:4 | G1:4 r:2 G1 r:4 F#1:2 G1 r B1 r:4 D2:2 B1 G1:4 | F#1:4 r:2 F#1 r:4 E1:2 F#1 r A1 r:4 D2:2 A1 F#1:4
          | E1:4 r:2 E1 r:4 D2:2 E2 r B1 r:4 G1:2 B1 D2:4 | D2:4 r:2 D2 r:4 C#2:2 D2 r F#2 r:4 D2:2 B1 F#1:4 | C2:4 r:2 C2 r:4 B1:2 C2 r E2 r:4 G1:2 B1 C2:4 | F#1:4 r:2 F#1 r:4 E2:2 F#2 r C#2 r A#1 F#1 A#1 C#2:4`,
        bass: `B1:4 r:2 B1 r:4 A1:2 B1 r D2 r:4 B2:2 F#2 A2:4 | A1:4 r:2 A1 r:4 G1:2 A1 r C#2 r:4 E2:2 C#2 A1:4 | G1:4 r:2 G1 r:4 F#1:2 G1 r B1 r:4 D2:2 B1 G1:4 | F#1:4 r:2 F#1 r:4 E1:2 F#1 r A1 r:4 D2:2 A1 F#1:4
          | E1:4 r:2 E1 r:4 D2:2 E2 r B1 r:4 G1:2 B1 D2:4 | D2:4 r:2 D2 r:4 C#2:2 D2 r F#2 r:4 D2:2 B1 F#1:4 | C2:4 r:2 C2 r:4 B1:2 C2 r E2 r:4 G1:2 B1 C2:4 | F#1:4 r:2 F#1 r:4 E2:2 F#2 r C#2 r A#1 F#1 A#1 C#2:4`,
        pad: "@o-----------o-----..o-----------",
        keys: "@....o---..o-....o---..o-..x-....",
        car: "@......2.....3.........2.....3.4.",
        solo: `v127 r:4 B4:2 D5 /F#5:10~ E5:2 F#5:1 E5 D5:2 B4:4 D5:2 E5 | E5:6~ F#5:1 E5 C#5:2 A4 B4 C#5 /E5:8~ r:4 F#5:2 A5 | /B5:10~ A5:2 G5 F#5 /D5:8~ r:2 D5 E5 F#5 | A5:6~ G5:2 F#5 E5 D5 E5 F#5:12~ r:4
          | (E5:1 G5 B5 G5)2 (E5:1 G5 B5 D6)2 B5:8~ A5:2 G5 E5 D5 | (F#5:1 A5 B5 A5)2 F#5:2 A5 B5 D6 /F#6:10~ r:6 | E6:6~ D6:2 B5 G5 E5 G5 B5:8~ C6:2 B5 G5 E5 | F#5:2 A#5 C#6 E6 F#6:8~ E6:2 C#6 A#5 F#5 r:8`,
        second: `F#4:16 D4 | E4:16 C#4 | D4:16 B3 | A3:16 D4 | G4:16 F#4:8 E4 | F#4:16 D4 | E4:16 G4 | F#4:20 r:12`,
        toms: "(........ ......h. ........ ......m.)3 ........ ......h. ......m. ..m.l.l.",
        fine: "ooxoooxo ooxoooxo ooxoooxo ooxoooxo",
        spark: "@....4.5.....6.5.....4.5.....7.6.",
        glow: HOLD,
      },
    },
    // the call comes back whole, the whistle plays in its silences, and the
    // drums count twice as fine: a taste of the last car
    path: {
      bars: 8,
      chords: "Bsus2 | Gmaj7 | F#m7 | Bm7 | Bsus2 | Gmaj9 | Em9 | F#sus F#7",
      parts: {
        crash: "x....... ........ ........ ........ (........ ........ ........ ........)3 x....... ........ ........ ........ (........ ........ ........ ........)3",
        kick: "(x....... ..x..... x....... ..x.....)7 x....... ..x..... x...x... x.x.x.x.",
        snare: "(....x... ....x..o ....x... ....x...)3 ....x... ....x..o ....x... ....x.xx (....x... ....x..o ....x... ....x...)3 ....x... ....x..o x.x.x.x. xxxxXXXX",
        hat: "(x.o.x.o. x.o.x.o. x.o.x.o. x.o.x.o.)3 x.o.x.o. x.o.x.o. x.o.x.o. xoxoxo..",
        open: "(........ ......x. ........ ......x.)7 ........ ......x. ........ ........",
        sub: `(B1:3 r B1:2 B1:3 r:1 D2:2 B1)2 | (G1:3 r G1:2 G1:3 r:1 B1:2 D2)2 | (A1:3 r A1:2 A1:3 r:1 C#2:2 E2)2 | B1:3 r B1:2 B1:3 r:1 D2:2 B1 B1:3 r A1:2 F#1:3 r:1 A1:4
          | (B1:3 r B1:2 B1:3 r:1 D2:2 F#2)2 | (G1:3 r G1:2 G1:3 r:1 D2:2 B1)2 | (E1:3 r E1:2 E1:3 r:1 G1:2 B1)2 | F#1:3 r F#1:2 F#1:3 r:1 A#1:2 C#2 F#1:4 F#1 A#1 C#2`,
        drive: `(B1:3 r B1:2 B1:3 r:1 D2:2 B1)2 | (G1:3 r G1:2 G1:3 r:1 B1:2 D2)2 | (A1:3 r A1:2 A1:3 r:1 C#2:2 E2)2 | B1:3 r B1:2 B1:3 r:1 D2:2 B1 B1:3 r A1:2 F#1:3 r:1 A1:4
          | (B1:3 r B1:2 B1:3 r:1 D2:2 F#2)2 | (G1:3 r G1:2 G1:3 r:1 D2:2 B1)2 | (E1:3 r E1:2 E1:3 r:1 G1:2 B1)2 | F#1:3 r F#1:2 F#1:3 r:1 A#1:2 C#2 F#1:4 F#1 A#1 C#2`,
        pad: "@x-------o-------x-------o-------",
        chip: "@0.1.2.3.4.3.2.1.0.1.2.3.4.3.2.1.",
        lead: `B3:12 F#4:20~ | r:8 E4:4 F#4 D4:16~ | r:8 C#4:4 D4 E4:8 C#4 | B3:20~ r:12
          | B3:12 F#4:20~ | r:8 A4:4 B4:12~ A4:8 | r:8 F#4:4 E4 D4:8 E4 | F#4:20~ r:12`,
        solo: `v120 r:20 F#5:2 A5 B5 A5 F#5 E5 | D5:2 G5 B5 D6 r:24 | C#6:2 A5 F#5 E5 r:24 | r:12 B4:2 D5 F#5 A5 B5:4 D6 C#6:2 A5
          | B5:8~ r:12 F#5:2 A5 B5 C#6 D6 C#6 | B5:4 G5 r:24 | r:24 G5:2 A5 B5 D6 | C#6:6 B5:2 F#5:4 C#5 r:4 A#4:2 C#5 E5 F#5 A#5 C#6`,
        high: `F#5:32 | D5:32 | C#5:32 | D5:32 | F#5:32 | D5:32 | B4:32 | B4:16 A#4`,
        second: `F#3:16 B3 | D4:16 B3 | C#4:16 A3 | F#3:20 r:12 | F#3:16 B3 | D4:16 F#4 | G3:16 B3 | C#4:16 A#3`,
        toms: "(........ ..h..... ........ ..m...l.)3 ........ ..h..... h.h.m.m. l.l.....",
        fine: "xoooxooo xoooxooo xoooxooo xoooxooo",
        spark: "@7.6.5.4.7.6.5.4.7.6.5.4.7.6.5.4.",
        glow: HOLD,
      },
    },

    // the last climb goes past the top of the others, and for once comes home
    climb3: {
      bars: 8,
      v: 1.1,
      chords: "Bm7 | Gadd9 | D/F# | A/C# | Bm7 | Gadd9 | Em7 F#7 | Bsus2",
      parts: {
        crash: "x....... ........ ........ ........ (........ ........ ........ ........)3 x....... ........ ........ ........ (........ ........ ........ ........)2 x....... ........ ........ ........",
        kick: "(x.....x. ........ ......x. ..x.....)3 x.....x. ........ ......x. ..x...x. (x.....x. ........ ......x. ..x.....)2 x.....x. ........ x.....x. ..x..... x....... ........ ........ ........",
        big: "(........ ........ X....... ........)7 ........ ........ ........ ........",
        clap: "(........ ........ x....... ........)7 ........ ........ ........ ........",
        boom: "(........ ........ x....... ........)7 x....... ........ ........ ........",
        snare: "(........ ......o. ........ ....o.oo)3 ........ ......o. ......o. x.x.xxXX (........ ......o. ........ ....o.oo)2 ........ ......o. ....x.x. xxxxXXXX ........ ........ ........ ........",
        tom: "(........ ........ ........ ........)3 ........ ........ ........ h.h.m.l. (........ ........ ........ ........)3 ........ ........ ........ l.......",
        hat: "(x.o.x.o. x.o.x.o. o.oox.oo x.o.x.oo)7 x....... ........ ........ ........",
        open: "(....x... ....x... ....x... ....x...)7 ........ ........ ........ ........",
        sub: `B1:12 r:2 B1 r:4 B1 D2 F#2 | G1:12 r:2 G1 r:4 G1 B1 D2 | F#1:12 r:2 F#1 r:4 A1 D2 F#2 | C#2:12 r:2 C#2 r:4 E2 C#2 A1
          | B1:12 r:2 B1 r:4 F#2 D2 B1 | G1:12 r:2 G1 r:4 D2 B1 G1 | E1:12 r:2 E1 F#1:8 A#1:4 C#2 | B1:28 r:4`,
        drive: `B1:12 r:2 B1 r:4 B1 D2 F#2 | G1:12 r:2 G1 r:4 G1 B1 D2 | F#1:12 r:2 F#1 r:4 A1 D2 F#2 | C#2:12 r:2 C#2 r:4 E2 C#2 A1
          | B1:12 r:2 B1 r:4 F#2 D2 B1 | G1:12 r:2 G1 r:4 D2 B1 G1 | E1:12 r:2 E1 F#1:8 A#1:4 C#2 | B1:20 r:12`,
        timp: "B2:32 | r:32 | r:32 | r:24 A2:4 A2 | B2:32 | r:32 | E2:16 F#2:2 F#2 F#2 F#2 F#2 F#2 F#2 F#2 | B2:32",
        pad: "@x-------------X-----------------",
        car: CLIMB,
        chip: CLIMB,
        cello: `D4:14 F#4:18 | D4:14 B3:18 | D4:14 A3:18 | C#4:16 E4 | D4:14 F#4:18 | G4:14 D4:18 | B3:16 C#4 | B3:28 r:4`,
        high: `F#5:32 | D5:32 | A5:32 | E5:32 | F#5:32 | B5:32 | G5:16 E5 | F#5:28 r:4`,
        lead: `v115 F#4:8 A4:6 B4:18~ | G4:8 B4:6 D5:18~ | A4:8 D5:6 /F#5:18~ | E5:8 C#5:6 A4:10~ r:8
          | B4:8 D5:6 /F#5:18~ | D5:8 F#5:6 /G5:18~ | G5:8 F#5:4 E5 C#5:8 E5 | B4:20~ r:12`,
        lead2: `D4:8 F#4:6 F#4:18 | D4:8 G4:6 B4:18 | F#4:8 A4:6 A4:18 | A4:8 E4:6 E4:10 r:8
          | F#4:8 B4:6 D5:18 | B4:8 D5:6 D5:18 | B4:8 B4:4 G4 A#4:8 A#4 | F#4:20 r:12`,
        bell: `F#5:8 A5:6 B5:18 | G5:8 B5:6 D6:18 | A5:8 D6:6 F#6:18 | E6:8 C#6:6 A5:18
          | r:20 B5:4 D6 F#6 | r:20 D6:4 G6 B6 | r:32 | B5:4 F#5 C#6 F#6 B6:16`,
        second: `r:16 D4:4 F#4 A4:8 | r:16 B3:4 D4 F#4:8 | r:16 F#4:4 A4 D5:8 | C#5:12 r:4 E4:4 F#4 E4:8
          | r:16 B3:4 D4 F#4:8 | r:16 G4:4 F#4 D4:8 | G4:16 F#4:8 E4 | B3:28 r:4`,
        descant: `r:16 F#5:16 | r:16 B5:16 | r:16 A5:16 | r:24 E5:4 F#5 | r:16 F#5:4 A5 B5:8 | B5:16 D6 | B5:16 C#6 | B5:20 r:12`,
        toms: "(........ ....h... ........ ....m.l.)3 ........ h...m... ........ h.h.m.l. (........ ....h... ........ ....m.l.)3 ........ ........ ........ ........",
        fine: "(xoooxooo xoooxooo xoooxooo xoooxooo)7 x....... ........ ........ ........",
        spark: "@7.6.5.4.7.6.5.4.7.6.5.4.7.6.5.4.",
        glow: HOLD,
      },
    },

    // ── the cornice goes, or the cable jumps: the call falls instead of rising ──
    slab: {
      bars: 8,
      chords: "Bm | C/B | Bm7 | C/B | Em7 | Cmaj7 | F#sus | F#7",
      parts: {
        crash: "x....... ........ ........ ........ (........ ........ ........ ........)3 x....... ........ ........ ........ (........ ........ ........ ........)3",
        tight: "(x..x..x. ..x..x.. x..x..x. ..x..x..)7 x..x..x. ..x..x.. x.x.x.x. x.x.xxxx",
        big: "(........ x....... ........ x.......)7 ........ x....... ....x... x...x.x.",
        tom: "(........ ........ ..h..m.. l..l..l.)3 h..h..m. .m..l..l h.h.m.m. l.l.llll",
        hat: "x.o.x.o. x.o.x.o. x.o.x.o. x.o.x.o.",
        wind: "v72 D4:32 | -:32 | E4:32 | -:32 | D4:32 | -:32 | F#4:32 | -:32",
        sub: `(B1:6 B1 B1:4)2 | (B1:6 B1 B1:4)2 | (B1:6 B1 B1:4)2 | (B1:6 B1 B1:4)2 | (E1:6 E1 E1:4)2 | (C2:6 C2 C2:4)2 | (F#1:6 F#1 F#1:4)2 | F#1:6 F#1 F#1:4 A#1:6 C#2 E2:4`,
        drive: `(B1:2 r:4)2 B1:2 r (B1:2 r:4)2 B1:2 r | (B1:2 r:4)2 B1:2 r (B1:2 r:4)2 C2:2 r | (B1:2 r:4)2 B1:2 r (B1:2 r:4)2 B1:2 r | (B1:2 r:4)2 B1:2 r (B1:2 r:4)2 C2:2 D2
          | (E1:2 r:4)2 E1:2 r (E1:2 r:4)2 E1:2 r | (C2:2 r:4)2 C2:2 r (C2:2 r:4)2 C2:2 r | (F#1:2 r:4)2 F#1:2 r (F#1:2 r:4)2 F#1:2 r | (F#1:2 r:4)2 F#1:2 r (A#1:2 r:4)2 C#2:2 E2`,
        pad: HOLD,
        car: "@7.6.5.4.3.2.1.0.7.6.5.4.3.2.1.0.",
        chip: "@a.a.a.a.a.a.a.a.a.a.a.a.a.a.a.a.",
        timp: "B2:16 B2:8 B2 | r:32 | B2:16 B2:8 B2 | r:32 | E2:16 E2:8 E2 | C3:32 | F#2:16 F#2 | F#2:8 F#2:4 F#2 F#2:2 F#2 F#2 F#2 F#2 F#2 F#2 F#2",
        lead: `!F#4:6 F#4:2 B3:16~ r:8 | !G4:6 G4:2 C4:16~ r:8 | !F#4:6 F#4:2 B4:8 A4 F#4 | G4:12 E4:4 C4:8~ r
          | !B4:6 B4:2 E4:16~ r:8 | !B4:6 C5:2 G4:16~ r:8 | F#4:8 B4 C#5 E5 | F#5:16~ E5:4 C#5 A#4:8`,
        lead2: `!B3:6 B3:2 F#3:16 r:8 | !C4:6 C4:2 G3:16 r:8 | !B3:6 B3:2 D4:8 D4 B3 | C4:12 C4:4 G3:8 r
          | !G4:6 G4:2 B3:16 r:8 | !G4:6 G4:2 E4:16 r:8 | C#4:8 F#4 F#4 B4 | A#4:16 A#4:4 F#4 E4:8`,
      },
    },

    // ── LAST CAR UP: the same road at the same speed, and twice as much going by ──
    lastcar: {
      bars: 8,
      chords: "Bm7 Gadd9 | D/F# A | Bm7 Gadd9 | Em9 F#7 | Gadd9 A | Bm7 D/F# | Em7 Cmaj7 | F#sus F#7",
      parts: {
        crash: "x....... ........ ........ ........ (........ ........ ........ ........)3 x....... ........ ........ ........ (........ ........ ........ ........)3",
        tight: "(x....... ..x..... x....... ..x.....)7 x....... ..x..... x.x.x.x. x.x.x.x.",
        kick: "x....... ........ x....... ........",
        snare: "(....X... ....X..o ....X..o ....X...)3 ....X... ....X..o ....X... ..x.X.xx (....X... ....X..o ....X..o ....X...)3 ....X... ....X... x.x.x.x. xxxxXXXX",
        clap: "....x... ....x... ....x... ....x...",
        hat: "(x.x.x.x. x.x.x.x. x.x.x.x. x.x.x.x.)3 xoxoxoxo xoxoxoxo xoxoxoxo xoxo....",
        open: "..x...x. ..x...x. ..x...x. ..x...x.",
        tom: "(........ ........ ........ ........)3 ........ ........ ........ h.h.m.l. (........ ........ ........ ........)3 ........ ........ h.h.m.m. llllllll",
        sub: `B1:3 r B1:2 B1:3 r:1 D2:2 F#2 G1:3 r G1:2 G1:3 r:1 B1:2 D2 | F#1:3 r F#1:2 F#1:3 r:1 A1:2 D2 A1:3 r A1:2 A1:3 r:1 C#2:2 E2 | B1:3 r B1:2 B1:3 r:1 D2:2 F#2 G1:3 r G1:2 G1:3 r:1 B1:2 D2 | E1:3 r E1:2 E1:3 r:1 G1:2 B1 F#1:3 r F#1:2 F#1:3 r:1 A#1:2 C#2
          | G1:3 r G1:2 G1:3 r:1 B1:2 D2 A1:3 r A1:2 A1:3 r:1 C#2:2 E2 | B1:3 r B1:2 B1:3 r:1 D2:2 F#2 F#1:3 r F#1:2 F#1:3 r:1 A1:2 D2 | E1:3 r E1:2 E1:3 r:1 G1:2 B1 C2:3 r C2:2 C2:3 r:1 E2:2 G2 | F#1:3 r F#1:2 F#1:3 r:1 C#2:2 F#2 F#1:4 F#1 A#1 C#2`,
        drive: `B1:2 r B1 B1 B1 r D2 F#2 G1 r G1 G1 G1 r B1 D2 | F#1:2 r F#1 F#1 F#1 r A1 D2 A1 r A1 A1 A1 r C#2 E2 | B1:2 r B1 B1 B1 r D2 F#2 G1 r G1 G1 G1 r B1 D2 | E1:2 r E1 E1 E1 r G1 B1 F#1 r F#1 F#1 F#1 r A#1 C#2
          | G1:2 r G1 G1 G1 r B1 D2 A1 r A1 A1 A1 r C#2 E2 | B1:2 r B1 B1 B1 r D2 F#2 F#1 r F#1 F#1 F#1 r A1 D2 | E1:2 r E1 E1 E1 r G1 B1 C2 r C2 C2 C2 r E2 G2 | F#1:2 r F#1 F#1 F#1 r C#2 F#2 F#1:4 F#1 A#1 C#2`,
        pad: "@x---------------",
        car: "@0123123423453456",
        brass: "@......X-..........X-....X-......",
        lead: `F#4:4 A4:3 B4:9~ G4:4 B4:3 D5:9~ | A4:4 D5:3 /F#5:9~ E5:4 C#5:3 A4:5 r:4 | F#4:4 A4:3 B4:9~ G4:4 B4:3 D5:9~ | E5:4 D5:3 B4:5 G4:4 F#4:12~ r:4
          | B4:4 D5:3 /G5:9~ C#5:4 E5:3 /A5:9~ | F#5:6 E5:2 D5:8~ r:4 A4 D5 F#5 | G5:6 F#5:2 E5:8~ r:4 B4 E5 G5 | F#5:12~ r:4 F#5:2 E5 C#5 A#4 C#5 E5 F#5:4`,
        bell: `F#5:4 A5:3 B5:9 G5:4 B5:3 D6:9 | A5:4 D6:3 F#6:9 E6:4 C#6:3 A5:9 | F#5:4 A5:3 B5:9 G5:4 B5:3 D6:9 | r:32
          | B5:4 D6:3 G6:9 C#6:4 E6:3 A6:9 | r:32 | r:32 | F#6:2 C#6 B5 F#5 F#6 C#6 B5 F#5 F#6 E6 C#6 A#5 F#6 E6 C#6 A#5`,
        high: `F#5:16 D5 | A5:16 E5 | F#5:16 D5 | B5:16 A#5 | B5:16 A5 | D5:16 F#5 | B5:16 G5 | F#5:16 A#5`,
      },
    },

    // ── THE AURORA: the cable tune in D major, with the thirds let in at last ──
    aurora: {
      bars: 8,
      chords: "Dadd9 | G | D/F# | Em7 A | Bm7 | Gadd9 | Em7 Gm6 | Dadd9",
      parts: {
        crash: "x....... ........ ........ ........ (........ ........ ........ ........)3 x....... ........ ........ ........ (........ ........ ........ ........)2 x....... ........ ........ ........",
        kick: "(x.....x. ........ ......x. ..x.....)3 x.....x. ........ x.....x. ..x...x. (x.....x. ........ ......x. ..x.....)2 x.....x. ........ x....... x.x.x.x. x.....x. ........ ......x. ..x.....",
        big: "........ ........ X....... ........",
        clap: "........ ........ x....... ........",
        boom: "........ ........ x....... ........",
        snare: "(........ ......o. ........ ....o.oo)3 ........ ......o. ......o. x.x.xxXX (........ ......o. ........ ....o.oo)2 ........ ......o. ....x.x. xxxxXXXX ........ ......o. ........ ....o.oo",
        tom: "(........ ........ ........ h.m.l...)3 ........ ........ ........ h.h.m.l.",
        ride: "x...x.x. x...x.x. x...x.x. x...x.x.",
        fine: "xoxoxoxo xoxoxoxo xoxoxoxo xoxoxoxo",
        sub: `D2:12 r:2 D2 A1:8 B1:4 C#2 | G1:12 r:2 G1 D2:8 B1:4 A1 | F#1:12 r:2 F#1 A1:8 D2:4 F#2 | E1:12 r:2 E1 A1:8 C#2:4 E2
          | B1:12 r:2 B1 F#2:8 D2:4 A1 | G1:12 r:2 G1 D2:8 B1:4 D2 | E1:14 r:2 G1:12 A1:4 | D2:12 r:2 D2 A1:8 F#1:4 A1`,
        timp: "D2:32 | r:32 | r:32 | r:16 A2:16 | B2:32 | r:32 | r:16 G2:2 G2 G2 G2 A2 A2 A2 A2 | D2:32",
        choir: HOLD,
        pad: HOLD,
        car: "@0.1.2.3.4.5.6.7.6.5.4.3.4.5.6.7.",
        chip: "@4567654345676543",
        high: `F#5:32 | D5:32 | A5:32 | G5:16 E5 | F#5:32 | A5:32 | B5:16 D5 | A5:32`,
        cello: `A3:14 D4:18 | B3:14 G3:18 | A3:14 D4:18 | B3:16 C#4 | D4:14 F#4:18 | D4:14 B3:18 | G3:16 A#3 | A3:32`,
        lead: `F#4:8 A4:6 B4:18~ | G4:8 B4:6 D5:18~ | A4:8 D5:6 /F#5:18~ | G5:8 F#5:6 E5:10~ r:8
          | D5:8 F#5:6 /A5:18~ | G5:8 F#5:6 D5:18~ | B4:8 E5 D5 E5 | F#5:24~ r:8`,
        lead2: `D4:8 F#4:6 F#4:18 | D4:8 G4:6 B4:18 | F#4:8 A4:6 D5:18 | B4:8 D5:6 C#5:10 r:8
          | B4:8 D5:6 F#5:18 | B4:8 A4:6 B4:18 | G4:8 B4 A#4 A#4 | A4:24 r:8`,
        ice: `r:16 F#5:4 A5 D6:8 | r:16 B5:4 D6 B5:8 | r:16 D6:16 | r:16 E5:4 A5 C#6:8 | r:16 D6:16 | r:16 A5:4 B5 D6:8 | r:16 A#5:8 G5 | r:16 F#5:4 A5 D6:8`,
        bell: `F#6:4 r:28 | G6:4 r:28 | A6:4 r:28 | r:32 | F#6:4 r:28 | D6:4 r:28 | r:32 | A5:2 D6 F#6 A6 F#6 D6 A5 F#5 A5 D6 F#6 A6 F#6 D6 A5 F#5`,
      },
    },
    // its last light: the thirty seconds run out somewhere in here
    afterglow: {
      bars: 2,
      chords: "Gadd9 | A",
      parts: {
        kick: "x....... ........ x....... ........ x....... ........ x....... x.x.x.x.",
        big: "........ ........ x....... ........ ........ ........ x....... ....xxXX",
        ride: "x...x.x. x...x.x. x...x.x. x...x.x.",
        sub: "G1:14 r:2 D2:8 B1 | A1:14 r:2 E2:8 C#2:4 A1",
        choir: HOLD,
        pad: HOLD,
        car: "@0.1.2.3.4.5.6.7.6.5.4.3.4.5.6.7.",
        high: "B5:32 | A5:32",
        ice: "D6:16 B5 | C#6:16 E6",
        lead: "B4:8 D5:6 /F#5:18~ | E5:8 F#5:6 E5:10~ r:8",
        lead2: "G4:8 B4:6 B4:18 | C#5:8 C#5:6 C#5:10 r:8",
      },
    },

    // ── the title, before anyone has bought a ticket ──
    title: {
      bars: 8,
      chords: "Bsus2 | Gmaj7/B | A/B | Bm7 | Bsus2 | Gmaj9 | Em9 | F#sus",
      parts: {
        wind: "v85 B3:32 | -:32 | -:32 | -:32 | v48 B3:32 | -:32 | -:32 | -:32",
        // one stroke of the station bell, and a low string that walks up to
        // the valley: nobody should take the first bars for silence
        bell: "v110 B5:32 | r:32 | r:32 | r:32 | r:32 | r:32 | r:32 | r:32",
        cello: "v125 [B2 F#3]:32 | v130 [B2 G3]:32 | v100 A3:32 | A3:20 F#3:12 | r:32 | r:32 | r:32 | r:32",
        vibes: `v145 B4:12 F#5:20 | r:8 E5:4 F#5 D5:16 | v125 r:8 C#5:4 D5 E5:8 C#5 | B4:20 r:12
          | v110 B4:12 F#5:20 | r:8 A5:4 B5:12 A5:8 | r:8 F#5:4 E5 D5:8 E5 | F#5:20 r:12`,
        far: "r:32 | r:32 | r:32 | r:16 F#4:16~ | -:8 r:24 | r:32 | r:32 | r:16 C#4:16~",
        pad: "@(................................)2 (o-------------------------------)2 (x-------------------------------)4",
        car: "@(................................)4 (0.....2.....3...1.....2.....3...)4",
        sub: "r:32 | r:32 | v70 B1:28 r:4 | v80 B1:28 r:4 | v100 B1:28 r:4 | G1:28 r:4 | E1:28 r:4 | F#1:28 r:4",
      },
    },
    title2: {
      bars: 4,
      chords: "Gmaj9 | D/F# | Em7 A | Bsus2",
      parts: {
        wind: "v48 B3:32 | -:32 | -:32 | -:32",
        pad: HOLD,
        vibes: "F#5:8 A5:6 B5:18 | A5:8 D6:6 F#5:18 | G5:8 F#5 E5 C#5 | B4:32",
        far: "r:32 | r:32 | r:32 | B3:12 F#4:20~",
        car: "@(0.1.2.3.1.2.3.4.2.3.4.5.3.4.5.6.)3 0...1...2...3...4...5...6...7...",
        sub: "G1:28 r:4 | F#1:28 r:4 | E1:14 r:2 A1:12 r:4 | B1:32",
      },
    },

    // ── the lights of the valley go out one at a time ──
    dusk: {
      bars: 4,
      chords: "Em9 | D/F# | Gmaj9 | Bsus2",
      parts: {
        wind: "v48 B3:32 | -:32 | -:32 | -:32",
        pad: HOLD,
        lead: "B4:12 E4:20~ | r:8 F#4:4 E4 D4:16~ | r:8 B3:4 C#4 D4:8 A3 | B3:28 r:4",
        vibes: "r:32 | r:32 | r:32 | r:12 F#5:4 B5 C#6:12",
        sub: "E1:28 r:4 | F#1:28 r:4 | G1:28 r:4 | B1:32",
        timp: "r:32 | r:32 | r:32 | B2:32",
      },
    },

    // ── signing the station's log: a stove, a pencil, a window ──
    logbook: {
      bars: 8,
      chords: "Dmaj9 | A/C# | Bm7 | Gmaj9 | Dmaj9 | A/C# | Em7 | A",
      parts: {
        kick: "x....... ......x. ....x... ........",
        rim: "........ x....... ........ x.......",
        shaker: "x.o.o.x. o.x.o.o. x.o.o.x. o.x.o.o.",
        sub: `D2:12 r:4 A1:4 r D2 r | C#2:12 r:4 A1:4 r E2 r | B1:12 r:4 F#1:4 r A1 r | G1:12 r:4 D2:4 r B1 r
          | D2:12 r:4 A1:4 r D2 r | C#2:12 r:4 A1:4 r C#2 r | E1:12 r:4 B1:4 r D2 r | A1:12 r:4 E2:4 C#2 B1 A1`,
        keys: "@x-----x---..x---x-----x---..x---",
        pad: HOLD,
        vibes: `r:8 A4:4 C#5 E5:12 F#5:4 | E5:20 r:12 | r:8 F#4:4 A4 D5:12 E5:4 | D5:20 r:12
          | r:8 A4:4 C#5 E5:12 F#5:4 | A5:16 E5:8 r | G5:8 F#5 D5 B4 | C#5:20 r:12`,
        bell: `r:32 | r:20 E6:4 C#6 A5 | r:32 | r:20 D6:4 B5 A5 | r:32 | r:24 C#6:4 E6 | r:32 | r:20 A5:4 C#6 E6`,
      },
    },

    // ── stingers ──
    // the ball drops back to the valley: the fifth, falling
    fell: {
      bars: 1,
      bpm: 100,
      chords: "Cmaj7 Bsus2",
      parts: {
        vibes: "G5:4 E5 B4 G4 F#4:16",
        lead: "r:4 E4:12 B3:16~",
        cello: "C4:16 B3",
        timp: "r:16 B2:16",
      },
    },
    // the canvas holds
    held: {
      bars: 1,
      chords: "Gmaj9 Bsus2",
      parts: {
        lead: "!B3:6 D4:2 /F#4:20~ r:4",
        bell: "r:8 F#5:2 B5 C#6 F#6 B6:16",
        brass: "[F#3 B3 D4]:8 [F#3 B3 C#4]:16 r:8",
        kick: "x.....x. ........ ........ ........",
      },
    },
    // three notes of the cable, landing in D
    flag: {
      bars: 1,
      chords: "G A D D",
      parts: {
        lead: "v120 !G4:6 G4:2 !A4:6 A4:2 !D5:14~ r:2",
        lead2: "v125 !D4:6 D4:2 !E4:6 E4:2 !A4:14 r:2",
        brass: "v125 ![B3 D4 G4]:6 [B3 D4 G4]:2 ![C#4 E4 A4]:6 [C#4 E4 A4]:2 ![D4 F#4 A4]:14 r:2",
        bell: "v120 r:16 D6:2 F#6 A6 F#6 D6 A5 F#5 D5",
        timp: "G2:8 A2 D3:16",
        snare: "x...xx.x x...x.xx X....... ........",
        crash: "........ ........ X....... ........",
      },
    },
    // under the last of the count, and down to the E that dusk opens on
    tally: {
      bars: 1,
      bpm: 92,
      chords: "Gmaj7 D/F#",
      parts: {
        car: "G3:2 B3 D4 F#4 B4 F#4 D4 B3 A3 D4 F#4 A4 D5 A4 F#4 D4",
        vibes: "B4:4 D5 F#5:8 A5:8 F#5",
        sub: "G1:14 r:2 F#1:14 r:2",
        shaker: "x.o.x.o. x.o.x.o. x.o.x.o. x.o.x.o.",
      },
    },
    // two strokes of the station bell and the call
    begin: {
      bars: 1,
      bpm: 100,
      chords: "A Bsus2",
      parts: {
        bell: "E6:4 E6 r:8 F#6:16",
        lead: "r:8 B3:8 !F#4:14~ r:2",
        lead2: "r:8 F#3:8 !C#4:14 r:2",
        timp: "A2:8 A2:4 A2 B2:16",
        crash: "........ ........ x....... ........",
      },
    },
  },

  states: {
    attract: { play: ["title", "title2"], once: true, v: 1 },
    ready: { play: ["ready"], v: 1.1 },
    main: { play: ["valley", "climb", "valley2", "traverse", "climb2", "ridge", "solo", "path", "climb3"] },
    mode: { play: ["slab"] },
    multiball: { play: ["lastcar"] },
    wizard: { play: ["aurora", "afterglow"] },
    over: { play: ["dusk"], once: true, v: 0.95 },
    initials: { play: ["logbook"], v: 0.95 },
  },
  stings: { lost: "fell", saved: "held", jackpot: "flag", bonus: "tally", start: "begin" },
  fill: { snare: "x.x.xxXX", tom: "h.h.m.l.", kick: "x...x..." },
};

export default song;
