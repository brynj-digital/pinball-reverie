import type { Song } from "../notation";

/**
 * THE ORCHESTRION: "Merrow Sands". E flat major, 108 bpm, for people in coats.
 *
 * The song leaves a hole where its tune should be, and the player fills it:
 * the barrel plays there, between E flat 4 and E flat 6. Three things keep
 * the hole open.
 *
 *  - Every chord holds all five of the notes the ball can put in the barrel
 *    (E flat, F, G, B flat, C), so no note of the tune is ever moved to suit
 *    the harmony. Only the bass travels: E flat, C, A flat, B flat, G, F, and
 *    once D flat, which is as far from the sea as this band goes. Nobody may
 *    hold a D, and A flat belongs to the bass.
 *  - The barrel turns in four bars and its rhythm rests from the third beat of
 *    the first, third and fourth. The horns answer there.
 *  - The machine's own old tune (`old`, on the musical box) is heard until the
 *    barrel has something to say. It never finds its last note. Only THE LAST
 *    CHORD finishes it.
 *
 * Five tracks wait for their section to wake. Each is told from the others by
 * its place: reeds on the beat, bells off it, the wooden bars running between,
 * the big pipes holding, the drums marching.
 */
const song: Song = {
  title: "Merrow Sands",
  bpm: 108,
  steps: 16,
  beat: 4,
  key: { tonic: 51, scale: [0, 2, 4, 5, 7, 9, 11] },
  chords: {
    Eb69: "G3 Bb3 C4 F4",
    Cm11: "G3 Bb3 Eb4 F4",
    Abmaj13: "C3 G3 Bb3 Eb4 F4",
    Bb13sus: "G3 C4 Eb4 F4",
    "Eb69/G": "Bb3 C4 Eb4 F4",
    F11: "G3 Bb3 C4 Eb4",
    Db69: "F3 Bb3 C4 Eb4 G4",
    // the stingers may have a leading note
    Bb7: "Ab3 D4 F4",
    Eb: "G3 Bb3 Eb4",
  },
  echo: { steps: 6, feedback: 0.25, tone: 2600 },
  reverb: { secs: 1.5, tone: 4200 },
  gain: 0.96,
  tracks: {
    boot: { i: "kick", v: 0.4, drum: true },
    tap: { i: "brush", v: 0.5, drum: true, pan: 0.2 },
    sweep: { i: "brush", v: 0.28, drum: true, n: 72, pan: -0.25 },
    crash: { i: "crash", v: 0.3, drum: true, pan: -0.2, rev: 0.2 },
    clock: { i: "rim", v: 0.35, drum: true, pan: 0.35, rev: 0.35 },
    bass: { i: "upright", v: 0.44 },
    pizz: { i: "pizz", v: 0.4, pan: 0.4, rev: 0.2 },
    harp: { i: "harp", v: 0.34, pan: -0.45, rev: 0.25 },
    pad: { i: "strings", v: 0.13, rev: 0.3 },
    horns: { i: "brass", v: 0.32, pan: -0.3, rev: 0.22 },
    old: { i: "musicBox", v: 0.6, pan: 0.15, echo: 0.15, rev: 0.3 },
    glint: { i: "musicBox", v: 0.2, pan: 0.5, echo: 0.3, rev: 0.3 },
    wind: { i: "ridgeWind", v: 0.22, rev: 0.2 },
    // everybody, for TUTTI and THE PERFORMANCE
    tuba: { i: "tuba", v: 0.3 },
    high: { i: "strings", v: 0.2, pan: 0.2, rev: 0.35 },
    // one for each of the five who sleep
    bourdon: { i: "alphorn", v: 0.28, pan: -0.5, rev: 0.25, part: "pipes" },
    chimes: { i: "bell", v: 0.16, pan: 0.55, rev: 0.25, part: "bells" },
    timp: { i: "timpani", v: 0.42, rev: 0.25, ring: true, part: "drums" },
    march: { i: "snareSoft", v: 0.4, drum: true, rev: 0.15, part: "drums" },
    bars: { i: "woodBar", v: 0.3, pan: 0.3, rev: 0.12, part: "keys" },
    pump: { i: "reedBox", v: 0.15, pan: -0.2, rev: 0.15, part: "reeds" },
  },

  voices: {
    pipes: { i: "flute", v: 0.44, low: "Eb4", high: "Eb6", grid: 2, pan: -0.15, echo: 0.1, rev: 0.25, rests: ["old"] },
    bells: { i: "bell", v: 0.82, low: "Eb4", high: "Eb6", grid: 2, pan: 0.15, echo: 0.1, rev: 0.25, rests: ["old"] },
    reeds: { i: "reedBox", v: 0.82, low: "Eb3", high: "Eb5", grid: 2, pan: -0.1, echo: 0.08, rev: 0.2, rests: ["old"] },
    keys: { i: "woodBar", v: 0.8, low: "Eb4", high: "Eb6", grid: 1, pan: -0.2, rev: 0.15 },
    drums: { i: "timpani", v: 0.5, low: "Eb2", high: "Eb3", grid: 2, rev: 0.2 },
    box: { i: "musicBox", v: 0.64, low: "Eb4", high: "Eb6", grid: 1, echo: 0.15, rev: 0.25, rests: ["old"] },
  },

  sections: {
    // ── the closed hall: wind in the trunk, a clock, and somebody's old tune ──
    hall: {
      bars: 8,
      v: 1.5,
      chords: "Eb69 | Cm11 | Abmaj13 | Bb13sus | Eb69 | Cm11 | Abmaj13 | Bb13sus",
      parts: {
        wind: "v60 Eb4:16 | -:16 | v100 G4:16 | -:16 | v60 Eb4:16 | -:16 | v100 G4:16 | -:16",
        clock: "x.......o.......",
        old: "(r:16 |)4 C5:4 Bb4:2 G4 Bb4:8 | C5:6 Eb5:2 F5:4 C5 | Eb5:4 C5:2 Bb4 G4:8 | F4:2 G4 Bb4:12",
        pad: "(r:16 |)4 v50 [Eb69]:16 | [Cm11]:16 | [Abmaj13]:16 | [Bb13sus]:16",
      },
    },

    // ── on the saddle: the pulse, the bass, and room for the tune ──
    ready: {
      bars: 4,
      chords: "Eb69 | Cm11 | Abmaj13 | Bb13sus Eb69",
      parts: {
        tap: "x...x..xx...x..x",
        bass: "Eb2:4 r:4 Bb1:4 r | C2:4 r G1 r | Ab1:4 r Eb2 r | Bb1:4 r Eb2 r",
        pizz: "@....x.......x...",
        glint: "r:16 | r:16 | r:16 | r:12 Bb6:2 r",
      },
    },

    // ── the doors open: two beats in a bar, and the old tune ──
    doors: {
      bars: 8,
      v: 0.92,
      chords: "Eb69 | Cm11 | Abmaj13 | Bb13sus Cm11 | Eb69 | Cm11 | F11 | Bb13sus Eb69",
      parts: {
        boot: "(x...............)3 x.........x..... (x...............)3 x.........x.x...",
        tap: "(....x..o....x..o)3 ....x..o....x.oo (....x..o....x..o)3 ....x.xo....xxxx",
        sweep: "x.......x.......",
        bass: `Eb2:4 r Bb1 r:2 ?Bb1 | C2:4 r G1 r:2 ?G1 | Ab1:4 r Eb2 r:2 ?C2 | Bb1:4 r C2 r:2 ?G1
          | Eb2:4 r Bb1 r:2 ?G1 | C2:4 r G1 r:2 ?G1 | F1:4 r C2 r:2 ?G1 | Bb1:4 r Eb2:2 r Bb1 G1`,
        pizz: "@....x.......x...",
        horns: "r:10 Eb3:2 F3 G3 | r:16 | r:10 C3:2 Eb3 F3 | r:12 Bb2:2 C3 | r:10 G3:2 F3 Eb3 | r:16 | r:10 C3:2 Eb3 G3 | r:12 v70 Bb2:2 r",
        old: "C5:4 Bb4:2 G4 Bb4:8 | C5:6 Eb5:2 F5:4 C5 | Eb5:4 C5:2 Bb4 G4:8 | F4:2 G4 Bb4:12 | (r:16 |)4",
        bourdon: "G3:16 | Eb3:16 | C3:8 Eb3 | F3:8 G3 | Bb3:16 | G3:16 | F3:10 G3:6 | F3:8 Eb3",
        chimes: "r:6 [G5 Bb5]:2 r:6 [G5 Bb5]:2 | r:6 [Eb5 G5]:2 r:6 [Eb5 G5]:2 | r:6 [F5 C6]:2 r:6 [F5 C6]:2 | r:6 [F5 Bb5]:2 r:6 [G5 Bb5]:2 | r:6 [G5 Bb5]:2 r:6 [Bb5 Eb6]:2 | r:6 [Eb5 G5]:2 r:6 [G5 Bb5]:2 | r:6 [F5 C6]:2 r:6 [C5 F5]:2 | r:6 [F5 Bb5]:2 r:8",
        timp: "Eb2:4 r:8 Bb1:4 | C2:4 r:12 | Ab2:4 r:8 Ab2:4 | Bb1:4 r:4 C2:4 r | Eb2:4 r:8 Bb1:4 | C2:4 r:12 | F2:4 r:8 C2:4 | Bb1:4 r Eb2:2 Eb2 Bb1:4",
        march: "(o...x..o..o.x...)3 o...x..oo.o.x.oo",
        bars: "@0.1.2.1.3.1.2.1.",
        pump: "@x-..x-..x-..x-..",
      },
    },

    // ── out along the front: the same two beats with a skip in them ──
    front: {
      bars: 8,
      chords: "Abmaj13 | Eb69/G | F11 | Bb13sus Eb69 | Abmaj13 | Eb69/G | Cm11 F11 | Bb13sus",
      parts: {
        boot: "(x.........x.....)7 x.....x...x.x...",
        tap: "x...x..xx...x..x",
        sweep: "x...x...x...x...",
        bass: `Ab1:4 r:2 ?Ab1:1 Bb1 C2:4 Eb2 | G1:4 r:2 ?G1:1 Ab1 Bb1:4 Eb2 | F1:4 r:2 ?F1:1 G1 C2:4 Eb2 | Bb1:4 r:2 ?Bb1:1 C2 Eb2:4 Bb1
          | Ab1:4 r:2 ?Ab1:1 Bb1 C2:4 Eb2 | G1:4 r:2 ?G1:1 Bb1 Eb2:4 G2 | C2:4 r:2 ?G1:1 C2 F2:4 C2 | Bb1:4 r:2 ?F1:1 Bb1 F2:4 C2`,
        pizz: "@....x.......x.x.",
        horns: "r:10 C3:2 Eb3 G3 | F3:6 r:10 | r:10 G3:2 Bb3 G3 | F3:2 r:10 Eb3:2 F3 | r:10 G3:2 Eb3 C3 | Bb2:6 r:10 | r:10 C3:2 F3 G3 | F3:2 r:8 F3:2 Eb3 C3",
        old: "(r:16 |)4 Eb5:4 C5:2 Bb4 C5:8 | Bb4:6 G4:2 F4:4 G4 | C5:4 Bb4:2 G4 F4:4 G4 | Bb4:12 r:4",
        glint: "r:16 | r:16 | r:12 C7:2 Bb6 | r:16 | r:16 | r:16 | r:12 F6:2 G6 | Bb6:4 r:12",
        bourdon: "C4:12 Bb3:4 | -:16 | G3:16 | F3:8 G3 | Eb3:16 | G3:16 | Eb3:8 G3 | F3:16",
        chimes: "r:2 [G5 C6]:2 r:6 [G5 C6]:2 r:4 | r:2 [G5 Bb5]:2 r:6 [G5 Bb5]:2 r:4 | r:2 [F5 C6]:2 r:6 [Eb5 G5]:2 r:4 | r:2 [F5 Bb5]:2 r:6 [G5 Bb5]:2 r:4 | r:2 [C6 Eb6]:2 r:6 [G5 C6]:2 r:4 | r:2 [Bb5 Eb6]:2 r:6 [G5 Bb5]:2 r:4 | r:2 [G5 Bb5]:2 r:6 [F5 C6]:2 r:4 | r:2 [F5 Bb5]:2 r:2 [F5 Bb5]:2 r:8",
        timp: "Ab2:4 r:8 Eb2:4 | G2:4 r:8 Eb2:4 | F2:4 r:8 C2:4 | Bb1:4 r Eb2 r | Ab2:4 r:8 Eb2:4 | G2:4 r:12 | C2:4 r F2 r | Bb1:2 Bb1 r:4 Bb1:2 Bb1 Bb1 Bb1",
        march: "(o..ox..o..o.x..o)3 o..ox..o.oo.x.oo",
        bars: "@0121 3121 0121 3212",
        pump: "@x-..x-..x-..x-x-",
      },
    },

    // ── the shelter: a harp, a long bass, and nobody else ──
    shelter: {
      bars: 8,
      v: 0.78,
      chords: "Cm11 | Eb69/G | Abmaj13 | Bb13sus Eb69 | Cm11 | Eb69/G | Db69 | Bb13sus Eb69",
      parts: {
        sweep: "x...............",
        bass: "C2:14 ?G1:2 | G1:14 ?Bb1:2 | Ab1:14 ?Eb2:2 | Bb1:8 Eb2 | C2:14 ?G1:2 | G1:14 ?Bb1:2 | Db2:14 ?Ab1:2 | Bb1:8 Eb2:6 r:2",
        harp: "@0.1.2.3.4.3.2.1.",
        pad: "@x---------------",
        glint: "r:16 | r:10 Bb6:2 G6:4 | r:16 | r:16 | r:16 | r:10 C7:2 Bb6:4 | r:16 | r:16",
        bourdon: "G3:16 | Bb3:16 | C4:12 Bb3:4 | C4:8 Bb3 | Eb3:16 | G3:16 | F3:16 | F3:8 G3",
        chimes: "r:12 [Eb6 G6]:4 | r:16 | r:12 [C6 F6]:4 | r:16 | r:12 [Eb6 G6]:4 | r:16 | r:12 [Eb6 F6]:4 | r:16",
        timp: "C2:4 r:12 | r:16 | Ab2:4 r:12 | r:12 Bb1:2 Bb1 | C2:4 r:12 | r:16 | Db2:4 r:12 | Bb1:4 r Eb2 r",
        march: "....o.......o.oo",
        bars: "@..0.1.2...0.1.3.",
        pump: "@x---....x---....",
      },
    },

    // ── the promenade: the bass walks ──
    promenade: {
      bars: 8,
      v: 0.98,
      chords: "Eb69 | Cm11 | Abmaj13 | Bb13sus Cm11 | Abmaj13 | Eb69/G | F11 | Bb13sus Eb69",
      parts: {
        boot: "x...............",
        tap: "x..xx..xx..xx..x",
        sweep: "x...x...x...x...",
        bass: `Eb2:4 G2 Bb2 G2 | C2:4 Eb2 G2 Eb2 | Ab1:4 C2 Eb2 C2 | Bb1:4 F2 C2 Bb1
          | Ab1:4 Bb1 C2 Ab1 | G1:4 Bb1 Eb2 G2 | F2:4 Eb2 C2 F1 | Bb1:4 F2 Eb2 r`,
        pizz: "@....x..x....x..x",
        pad: "v60 [Eb69]:16 | [Cm11]:16 | [Abmaj13]:16 | [Bb13sus]:8 [Cm11] | [Abmaj13]:16 | [Eb69/G]:16 | [F11]:16 | [Bb13sus]:8 [Eb69]",
        horns: "r:10 G3:2 Bb3 G3 | r:2 v70 Eb3:2 G3 r:10 | v100 r:10 Eb3:2 G3 Eb3 | r:12 C3:2 F3 | r:10 C3:2 Eb3 F3 | r:2 v70 G3:2 Bb3 r:10 | v100 r:10 G3:2 F3 C3 | r:10 Bb2:2 C3 Eb3",
        old: "G4:4 Bb4:2 C5 Eb5:8 | C5:6 Bb4:2 G4:4 F4 | G4:4 F4:2 Eb4 F4:8 | G4:2 Bb4 C5:12 | (r:16 |)4",
        bourdon: "Bb3:16 | G3:12 Eb3:4 | C3:16 | F3:8 Eb3 | Eb3:16 | Bb3:12 G3:4 | F3:16 | F3:8 G3",
        chimes: "r:2 [G5 Bb5]:2 r [G5 Bb5] r [Bb5 Eb6] r:4 | r:2 [Eb5 G5]:2 r [Eb5 G5] r [G5 Bb5] r:4 | r:2 [F5 C6]:2 r [F5 C6] r [C6 Eb6] r:4 | r:2 [F5 Bb5]:2 r [F5 Bb5] r [G5 Bb5] r:4 | r:2 [C6 Eb6]:2 r [C6 Eb6] r [F5 C6] r:4 | r:2 [Bb5 Eb6]:2 r [Bb5 Eb6] r [G5 Bb5] r:4 | r:2 [F5 C6]:2 r [F5 C6] r [Eb5 G5] r:4 | r:2 [F5 Bb5]:2 r [G5 Bb5] r:8",
        timp: "Eb2:4 r:8 Bb1:4 | C2:4 r:8 G2:4 | Ab2:4 r:8 C2:4 | Bb1:4 r C2 r | Ab2:4 r:8 Ab2:4 | G2:4 r:8 Eb2:4 | F2:4 r:8 C2:4 | Bb1:2 Bb1 r:4 Eb2:4 r",
        march: "(x..ox..ox..ox.oo)3 x..ox..oo.oox.xo",
        bars: "@0.12 3.21 0.12 3.21",
        pump: "@x-..x-..x-..x-..",
      },
    },

    // ── slack tide: the bass leans on the second half of the beat ──
    tide: {
      bars: 8,
      v: 0.9,
      chords: "Eb69 | Db69 | Abmaj13 | Bb13sus Eb69 | Cm11 | Db69 | Abmaj13 | Bb13sus",
      parts: {
        boot: "(x.........x.....)7 x.........x.x.x.",
        tap: "x..x..x.x..x..x.",
        sweep: "x.......x.......",
        bass: `Eb2:6 Bb1:2 Eb2:4 Bb1 | Db2:6 Ab1:2 Db2:4 Ab1 | Ab1:6 Eb2:2 C2:4 Ab1 | Bb1:6 F2:2 Eb2:4 Bb1
          | C2:6 G1:2 C2:4 G1 | Db2:6 Ab1:2 Db2:4 F2 | Ab1:6 Eb2:2 C2:4 Ab1 | Bb1:6 F1:2 Bb1:4 C2`,
        harp: "@0.1.2.3...1.2.3.",
        horns: "r:10 Bb2:2 Eb3 G3 | F3:6 r:10 | r:10 C3:2 G3 F3 | Eb3:4 r:12 | r:10 G3:2 Eb3 C3 | F3:6 r:10 | r:10 Eb3:2 G3 Bb3 | r:10 F3:2 Eb3 C3",
        glint: "r:16 | r:2 G6:2 F6 r:10 | r:16 | r:16 | r:16 | r:2 G6:2 Bb6 r:10 | r:16 | r:12 F6:4",
        bourdon: "G3:16 | F3:16 | Eb3:16 | F3:8 G3 | Bb3:16 | C4:16 | -:8 Bb3 | F3:16",
        chimes: "r:4 [G5 Bb5]:2 r:10 | r:4 [F5 C6]:2 r:10 | r:4 [G5 C6]:2 r:10 | r:4 [F5 Bb5]:2 r:10 | r:4 [G5 Eb6]:2 r:10 | r:4 [F5 C6]:2 r:10 | r:4 [Eb5 C6]:2 r:10 | r:4 [F5 Bb5]:2 r:6 [F5 Bb5]:2 r",
        timp: "Eb2:6 Bb1:2 Eb2:4 r | Db2:6 Ab2:2 Db2:4 r | Ab2:6 Eb2:2 Ab2:4 r | Bb1:6 Bb1:2 Eb2:4 r | C2:6 G2:2 C2:4 r | Db2:6 Ab2:2 Db2:4 r | Ab2:6 Eb2:2 Ab2:4 r | Bb1:6 Bb1:2 Bb1:2 Bb1 Bb1 Bb1",
        march: "(x..o..x.x..o..o.)3 x..o..x.x.ooxoxo",
        bars: "@0.12.13.21.02.1.",
        pump: "@x--x--x-x--x--x-",
      },
    },

    // ── the bandstand: everybody who is up ──
    bandstand: {
      bars: 8,
      v: 1.06,
      chords: "Abmaj13 | Bb13sus | Eb69/G | Cm11 | F11 | Bb13sus | Eb69 Cm11 | Bb13sus Eb69",
      parts: {
        crash: "x............... (................)7",
        boot: "(x.........x.....)3 x.....x...x..... (x.........x.....)3 x.....x...x.x.x.",
        tap: "x..xx..xx..xx..x",
        sweep: "x...x...x...x...",
        bass: `Ab1:4 C2:2 r ?Eb2 r Ab1:4 | Bb1:4 F2:2 r ?C2 r Bb1:4 | G1:4 Bb1:2 r ?Eb2 r G1:4 | C2:4 Eb2:2 r ?G2 r C2:4
          | F1:4 G1:2 r ?C2 r F2:4 | Bb1:4 F2:2 r ?C2 r Bb1:4 | Eb2:4 Bb1:2 r C2:4 G1 | Bb1:4 C2:2 r Eb2:4 r`,
        pizz: "@....x.......x.x.",
        pad: "@x---------------",
        horns: "r:10 Eb3:2 G3 Bb3 | r:2 !F3 Eb3 r:10 | r:10 Eb3:2 F3 G3 | r:2 !G3 Eb3 r:10 | r:10 G3:2 Bb3 G3 | r:2 !F3 C3 r:10 | r:10 G3:2 Bb3 G3 | r:10 F3:2 Eb3 r",
        old: "C5:4 Eb5:2 F5 Eb5:8 | C5:6 Bb4:2 C5:4 Bb4 | G4:4 Bb4:2 C5 Bb4:8 | G4:2 F4 G4:12 | (r:16 |)4",
        glint: "r:16 | r:16 | r:16 | r:16 | r:12 C7:2 Bb6 | r:16 | r:12 G6:2 Bb6 | r:12 Bb6:4",
        bourdon: "C4:16 | -:8 Bb3 | Bb3:16 | G3:16 | F3:8 G3 | F3:16 | G3:8 Eb3 | F3:8 G3",
        chimes: "r:2 [G5 C6]:2 r [G5 C6] r:2 [G5 C6] r [C6 Eb6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r:2 [F5 Bb5] r [F5 C6] | r:2 [G5 Bb5]:2 r [G5 Bb5] r:2 [G5 Bb5] r [Bb5 Eb6] | r:2 [G5 Eb6]:2 r [G5 Eb6] r:2 [G5 Eb6] r [G5 Bb5] | r:2 [F5 C6]:2 r [F5 C6] r:2 [F5 C6] r [Eb5 C6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r:2 [F5 Bb5] r [F5 C6] | r:2 [G5 Bb5]:2 r [G5 Bb5] r:2 [G5 Eb6] r [G5 Eb6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r:8",
        timp: "Ab2:4 r:8 Ab2:2 Ab2 | Bb1:4 r:12 | G2:4 r:8 G2:2 G2 | C2:4 r:12 | F2:4 r:8 C2:4 | Bb1:4 r:12 | Eb2:4 r C2 r | Bb1:2 Bb1 Bb1 Bb1 Eb2:4 r",
        march: "(x.xox.xox.xoxxoo)3 x.xox.xoxoxoxxxx",
        bars: "@0121 2320 1210 1232",
        pump: "@x-x-x-..x-x-x-..",
      },
    },

    // ── the lamps along the pier: as little as will still go ──
    lamps: {
      bars: 8,
      v: 0.82,
      chords: "Eb69 | F11 | Abmaj13 | Eb69/G Cm11 | Eb69 | F11 | Abmaj13 | Bb13sus Cm11",
      parts: {
        clock: "x.......x.......",
        tap: "....o.......o...",
        bass: "Eb2:4 r:12 | F2:4 r:8 C2:4 | Ab1:4 r:12 | G1:4 r C2 r | Eb2:4 r:12 | F2:4 r:8 C2:4 | Ab1:4 r:8 Eb2:4 | Bb1:4 r C2 r",
        pizz: "@x..x..x.....x...",
        glint: "r:10 Bb6:2 G6:4 | r:16 | r:10 C7:2 Bb6:4 | r:16 | r:10 G6:2 Bb6:4 | r:16 | r:10 F6:2 G6:4 | r:16",
        harp: "r:16 | r:2 G3 C4 r:10 | r:16 | r:16 | r:16 | r:2 C4 Eb4 r:10 | r:16 | r:12 F3:2 G3",
        bourdon: "Eb3:16 | G3:16 | F3:12 Eb3:4 | Eb3:8 G3 | Bb3:16 | C4:16 | -:12 Bb3:4 | F3:8 G3",
        chimes: "r:16 | [C6 F6]:4 r:12 | r:16 | [Bb5 Eb6]:4 r:12 | r:16 | [G5 C6]:4 r:12 | r:16 | [F5 Bb5]:4 r:12",
        timp: "r:12 Eb2:4 | r:16 | r:12 Ab2:4 | r:16 | r:12 Eb2:4 | r:16 | r:12 Ab2:4 | Bb1:2 r C2 r:10",
        march: "(o.......o.....oo)3 o.......o..ooooo",
        bars: "@0..1..2.....3.2.",
        pump: "@....x-......x-..",
      },
    },

    // ── and home, with the wind behind ──
    homeward: {
      bars: 8,
      v: 1.04,
      chords: "Cm11 | Abmaj13 | Eb69 | Bb13sus Eb69 | Db69 | Abmaj13 | F11 | Bb13sus",
      parts: {
        boot: "(x...............)6 x.....x......... x.....x...x.x.x.",
        tap: "(x..xx..xx..xx..x)7 x..xx.xxx.xxxxxx",
        sweep: "x...x...x...x...",
        bass: `C2:4 Eb2 G2 C2 | Ab1:4 C2 Eb2 Ab1 | Eb2:4 Bb1 G1 Eb2 | Bb1:4 C2 Eb2 Bb1
          | Db2:4 F2 Ab2 F2 | Ab1:4 C2 Eb2 C2 | F2:4 Eb2 C2 F1 | Bb1:4 F2 C2 Bb1`,
        pizz: "@....x..x....x..x",
        pad: "@x---------------",
        horns: "r:10 Eb3:2 F3 G3 | r:2 Eb3 C3 r:10 | r:10 Bb2:2 Eb3 F3 | r:10 Eb3:2 F3 G3 | r:10 F3:2 G3 Bb3 | r:2 G3 Eb3 r:10 | r:10 G3:2 Bb3 G3 | F3:4 r:6 F3:2 F3 F3",
        glint: "r:16 | r:16 | r:16 | r:12 Bb6:4 | r:16 | r:16 | r:12 C7:4 | Bb6:2 r:14",
        bourdon: "G3:16 | C4:12 Bb3:4 | Bb3:16 | F3:8 G3 | F3:16 | C4:16 | -:8 G3 | F3:16",
        chimes: "r:2 [G5 Bb5]:2 r [G5 Bb5] r [Eb5 G5] r:4 | r:2 [G5 C6]:2 r [G5 C6] r [Eb5 C6] r:4 | r:2 [Bb5 Eb6]:2 r [Bb5 Eb6] r [G5 Bb5] r:4 | r:2 [F5 Bb5]:2 r [F5 Bb5] r [G5 Eb6] r:4 | r:2 [F5 C6]:2 r [F5 C6] r [F5 Bb5] r:4 | r:2 [G5 C6]:2 r [G5 C6] r [C6 Eb6] r:4 | r:2 [F5 C6]:2 r [F5 C6] r [G5 C6] r:4 | r:2 [F5 Bb5]:2 r [F5 Bb5] r:8",
        timp: "C2:4 r:8 G2:4 | Ab2:4 r:12 | Eb2:4 r:8 Bb1:4 | Bb1:4 r Eb2 r | Db2:4 r:12 | Ab2:4 r:8 Ab2:4 | F2:4 r F2 r | Bb1:2 Bb1 Bb1 Bb1 Bb1 Bb1 Bb1 Bb1",
        march: "(x..ox..ox..ox.oo)7 xoxoxoxoxxxxxxxx",
        bars: "@0123 2120 1232 1210",
        pump: "@x-..x-x-x-..x-x-",
      },
    },

    // ── THE RECITAL and KEEP TIME: a clear beat and hardly anything on it ──
    recital: {
      bars: 8,
      chords: "Eb69 | Cm11 | Abmaj13 | Bb13sus Cm11 | Eb69/G | F11 | Abmaj13 | Bb13sus Eb69",
      parts: {
        boot: "x...x...x...x...",
        clock: "....x.......x...",
        tap: "x.x.x.x.x.x.x.x.",
        bass: "Eb2:2 r:6 Bb1:2 r:6 | C2:2 r:6 G1:2 r:6 | Ab1:2 r:6 Eb2:2 r:6 | Bb1:2 r:6 C2:2 r:6 | G1:2 r:6 Eb2:2 r:6 | F1:2 r:6 C2:2 r:6 | Ab1:2 r:6 Ab1:2 r:6 | Bb1:2 r:6 Eb2:2 r:6",
        pizz: "@....x.......x...",
        pump: "@x-......x-......",
        horns: "r:16 | r:16 | r:12 Eb3:2 F3 | r:16 | r:16 | r:16 | r:12 C3:2 Eb3 | r:12 Eb3:4",
        glint: "(r:16 |)3 r:12 C7:4 | (r:16 |)3 r:12 Bb6:4",
      },
    },

    // ── TUTTI: a boot on every beat, and the chords in twice the hurry ──
    tutti: {
      bars: 8,
      v: 1,
      chords: "Eb69 Cm11 | Abmaj13 Bb13sus | Eb69/G Cm11 | F11 Bb13sus | Cm11 Eb69/G | Abmaj13 Eb69 | Db69 Abmaj13 | Bb13sus Eb69",
      parts: {
        crash: "x............... (................)7",
        boot: "x...x...x...x...",
        tap: "x.xxx.xxx.xxx.xx",
        march: "(....x..o.o..x..o)3 ....x..o.ooox.xx",
        tuba: "Eb2:2 r Bb1 r C2 r G1 r | Ab1:2 r Eb2 r Bb1 r F1 r | G1:2 r Eb2 r C2 r G1 r | F1:2 r C2 r Bb1 r F1 r | C2:2 r G1 r G1 r Bb1 r | Ab1:2 r Eb2 r Eb2 r Bb1 r | Db2:2 r Ab1 r Ab1 r C2 r | Bb1:2 r F1 r Eb2 r Bb1 r",
        bass: "r:2 Eb2 r Bb1 r C2 r G1 | r:2 Ab1 r C2 r Bb1 r F2 | r:2 G1 r Bb1 r C2 r Eb2 | r:2 F1 r C2 r Bb1 r F2 | r:2 C2 r Eb2 r G1 r Bb1 | r:2 Ab1 r C2 r Eb2 r G1 | r:2 Db2 r F2 r Ab1 r C2 | r:2 Bb1 r F2 r Eb2 r r",
        pizz: "@..x...x...x...x.",
        horns: "v90 [Eb3 G3]:2 r:8 [Eb3 G3]:2 [F3 Bb3]:4 | r:2 [Eb3 G3] r [Eb3 G3] r:4 F3:4 | [Eb3 G3]:2 r:8 [Eb3 G3]:2 [C3 Eb3]:4 | r:2 [C3 Eb3] r [Eb3 G3] r:4 [F3 Bb3]:4 | [Eb3 G3]:2 r:8 [Eb3 Bb3]:2 [G3 Bb3]:4 | r:2 [Eb3 G3] r [Eb3 G3] r:4 [Eb3 Bb3]:4 | [F3 Bb3]:2 r:8 [F3 Bb3]:2 [Eb3 C4]:4 | r:2 [Eb3 F3] r [F3 Bb3] [Eb3 G3]:4 r",
        bars: "@0121 2320 1210 1232",
        pump: "@x-x-x-x-x-x-x-x-",
        chimes: "r:2 [G5 Bb5]:2 r [G5 Bb5] r [G5 Eb6] r [G5 Eb6] | r:2 [G5 C6]:2 r [G5 C6] r [F5 Bb5] r [F5 Bb5] | r:2 [Bb5 Eb6]:2 r [Bb5 Eb6] r [G5 Eb6] r [G5 Eb6] | r:2 [F5 C6]:2 r [F5 C6] r [F5 Bb5] r [F5 Bb5] | r:2 [G5 Eb6]:2 r [G5 Eb6] r [G5 Bb5] r [G5 Bb5] | r:2 [G5 C6]:2 r [G5 C6] r [G5 Bb5] r [G5 Bb5] | r:2 [F5 C6]:2 r [F5 C6] r [Eb5 C6] r [Eb5 C6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r [G5 Bb5] r [Bb5 Eb6]",
        timp: "Eb2:4 r:12 | Ab2:4 r Bb1 r | G2:4 r:12 | F2:4 r Bb1 r | C2:4 r:12 | Ab2:4 r Eb2 r | Db2:4 r:12 | Bb1:2 Bb1 Bb1 Bb1 Eb2:4 r",
      },
    },
    tutti2: {
      bars: 8,
      v: 1.04,
      chords: "Abmaj13 Eb69/G | F11 Cm11 | Abmaj13 Eb69 | Bb13sus | Cm11 Abmaj13 | Eb69/G F11 | Db69 Abmaj13 | Bb13sus Eb69",
      parts: {
        crash: "x............... (................)7",
        boot: "x...x...x...x...",
        tap: "x.xxx.xxx.xxx.xx",
        march: "(..o.x.oo..o.x.oo)7 x.oox.ooxoxoxxxx",
        tuba: "Ab1:4 r G1 r | F1:4 r C2 r | Ab1:4 r Eb2 r | Bb1:4 r F1 r | C2:4 r Ab1 r | G1:4 r F1 r | Db2:4 r Ab1 r | Bb1:4 r Eb2 r",
        bass: "r:2 C2 r Eb2 r Bb1 r G1 | r:2 C2 r F2 r G1 r Eb2 | r:2 C2 r Eb2 r G1 r Bb1 | r:2 F2 r C2 r Bb1 r F2 | r:2 Eb2 r G2 r C2 r Eb2 | r:2 Bb1 r Eb2 r F1 r C2 | r:2 F2 r Ab2 r C2 r Eb2 | r:2 C2 r F2 r Bb1 r r",
        pizz: "@..x...x...x...x.",
        high: "v80 Bb5:12 C6:4 | G5:16 | Bb5:12 G5:4 | F5:16 | G5:12 Bb5:4 | C6:16 | F5:8 G5 | F5:8 G5",
        horns: "r:10 [Eb3 G3]:2 [F3 Bb3]:4 | r:2 [C3 Eb3] r [Eb3 G3] r:8 | r:10 [Eb3 G3]:2 [Eb3 Bb3]:4 | r:2 [Eb3 F3] r [Eb3 F3] r [F3 Bb3]:6 | r:10 [Eb3 G3]:2 [C3 Eb3]:4 | r:2 [Eb3 Bb3] r [Eb3 G3] r:8 | r:10 [F3 Bb3]:2 [Eb3 C4]:4 | r:2 [F3 Bb3] r [F3 Bb3] [Eb3 G3]:4 r",
        bars: "@3212 1012 3212 1012",
        pump: "@x-x-x-x-x-x-x-x-",
        chimes: "r:2 [G5 C6]:2 r [G5 C6] r [G5 Bb5] r [G5 Bb5] | r:2 [F5 C6]:2 r [F5 C6] r [G5 Eb6] r [G5 Eb6] | r:2 [G5 C6]:2 r [G5 C6] r [G5 Bb5] r [Bb5 Eb6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r [F5 C6] r [F5 C6] | r:2 [G5 Eb6]:2 r [G5 Eb6] r [G5 C6] r [G5 C6] | r:2 [G5 Bb5]:2 r [G5 Bb5] r [F5 C6] r [F5 C6] | r:2 [F5 C6]:2 r [F5 C6] r [Eb5 C6] r [Eb5 C6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r [G5 Bb5] r [Bb5 Eb6]",
        timp: "Ab2:4 r G2 r | F2:4 r C2 r | Ab2:4 r Eb2 r | Bb1:2 Bb1 r:12 | C2:4 r Ab2 r | G2:4 r F2 r | Db2:4 r Ab2 r | Bb1:2 Bb1 Bb1 Bb1 Eb2:4 r",
      },
    },

    // ── THE PERFORMANCE: nobody breathes while the barrel plays alone ──
    solo: {
      bars: 4,
      v: 0.8,
      chords: "Eb69 | Cm11 | Abmaj13 | Bb13sus",
      parts: {
        wind: "v70 Eb4:16 | -:16 | -:16 | -:16",
        pad: "r:16 | r:16 | r:16 | v50 [Bb13sus]:16",
        bass: "Eb2:16 | C2:16 | Ab1:16 | Bb1:12 r:4",
        timp: "r:16 | r:16 | r:16 | r:4 v40 Bb1:2 Bb1 v60 Bb1 Bb1 v90 Bb1 Bb1",
      },
    },
    // then all five, and the strings above them
    whole: {
      bars: 8,
      v: 1.1,
      chords: "Eb69 | Cm11 | Abmaj13 | Bb13sus Cm11 | Abmaj13 | Eb69/G | F11 | Bb13sus Eb69",
      parts: {
        crash: "x............... (................)3",
        boot: "(x.........x.....)7 x.....x...x.x.x.",
        tap: "x.xxx.xxx.xxx.xx",
        march: "(x.xox.xox.xoxxoo)3 x.xox.xoxoxoxxxx",
        bass: `Eb2:4 Bb1:2 r ?G1 r Bb1:4 | C2:4 G1:2 r ?Eb2 r C2:4 | Ab1:4 Eb2:2 r ?C2 r Ab1:4 | Bb1:4 F2:2 r C2:4 G1
          | Ab1:4 C2:2 r ?Eb2 r C2:4 | G1:4 Bb1:2 r ?Eb2 r Bb1:4 | F1:4 C2:2 r ?G1 r C2:4 | Bb1:4 C2:2 r Eb2:4 Bb1`,
        pad: "@x---------------",
        high: "v90 G5:16 | Bb5:12 C6:4 | C6:16 | Bb5:8 G5 | C6:12 Bb5:4 | -:16 | G5:8 C6 | Bb5:16",
        horns: "r:10 Eb3:2 G3 Bb3 | r:2 !G3 Eb3 r:10 | r:10 C3:2 Eb3 G3 | r:2 !F3 F3 r:2 [Eb3 G3]:4 r | r:10 G3:2 Eb3 C3 | r:2 !Eb3 G3 r:10 | r:10 G3:2 Bb3 G3 | r:2 !F3 F3 r:2 [Eb3 G3]:4 r",
        bourdon: "Bb3:16 | G3:16 | C4:12 Bb3:4 | F3:8 G3 | Eb3:16 | G3:16 | F3:8 G3 | F3:8 Eb3",
        chimes: "r:2 [G5 Bb5]:2 r [G5 Bb5] r:2 [G5 Bb5] r [Bb5 Eb6] | r:2 [G5 Eb6]:2 r [G5 Eb6] r:2 [G5 Eb6] r [G5 Bb5] | r:2 [G5 C6]:2 r [G5 C6] r:2 [G5 C6] r [C6 Eb6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r:2 [G5 Bb5] r [G5 Eb6] | r:2 [G5 C6]:2 r [G5 C6] r:2 [G5 C6] r [C6 Eb6] | r:2 [Bb5 Eb6]:2 r [Bb5 Eb6] r:2 [Bb5 Eb6] r [G5 Bb5] | r:2 [F5 C6]:2 r [F5 C6] r:2 [F5 C6] r [Eb5 C6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r:8",
        timp: "Eb2:4 r:8 Bb1:4 | C2:4 r:8 G2:4 | Ab2:4 r:8 Ab2:4 | Bb1:4 r C2 r | Ab2:4 r:8 Eb2:4 | G2:4 r:8 G2:4 | F2:4 r:8 C2:4 | Bb1:2 Bb1 Bb1 Bb1 Eb2:4 r",
        bars: "@0121 2320 1210 1232",
        pump: "@x-..x-x-x-..x-x-",
      },
    },
    whole2: {
      bars: 8,
      v: 1.15,
      chords: "Eb69 | Db69 | Abmaj13 | Bb13sus Eb69 | Cm11 | Abmaj13 | Db69 F11 | Bb13sus",
      parts: {
        crash: "x............... (................)3",
        boot: "(x.........x.....)7 x...x...x...x...",
        tap: "x.xxx.xxx.xxx.xx",
        march: "(x.xox.xox.xoxxoo)7 xxoxxxoxxxoxxxxx",
        bass: `Eb2:4 Bb1:2 r ?G1 r Eb2:4 | Db2:4 Ab1:2 r ?F2 r Db2:4 | Ab1:4 Eb2:2 r ?C2 r Ab1:4 | Bb1:4 F2:2 r Eb2:4 Bb1
          | C2:4 G1:2 r ?Eb2 r C2:4 | Ab1:4 C2:2 r ?Eb2 r Ab1:4 | Db2:4 Ab1:2 r F2:4 C2 | Bb1:4 r F2 r`,
        pad: "@x---------------",
        high: "v90 Bb5:16 | C6:12 Bb5:4 | C6:16 | Bb5:8 G5 | G5:16 | C6:8 Bb5 | F5:8 G5 | Bb5:16",
        horns: "r:10 Bb2:2 Eb3 G3 | r:2 !F3 G3 r:10 | r:10 Eb3:2 G3 Bb3 | r:2 !F3 F3 r:2 [Eb3 G3]:4 r | r:10 G3:2 Bb3 G3 | r:2 !Eb3 G3 r:10 | r:2 !F3 F3 r:2 [C3 G3]:4 r | !F3:2 F3 !F3 F3 !F3 F3 !F3 F3",
        bourdon: "G3:16 | F3:16 | Eb3:12 G3:4 | F3:8 G3 | Bb3:16 | C4:16 | Bb3:8 C4 | Bb3:16",
        chimes: "r:2 [G5 Bb5]:2 r [G5 Bb5] r:2 [G5 Bb5] r [Bb5 Eb6] | r:2 [F5 C6]:2 r [F5 C6] r:2 [F5 C6] r [F5 Bb5] | r:2 [G5 C6]:2 r [G5 C6] r:2 [G5 C6] r [C6 Eb6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r:2 [G5 Bb5] r [Bb5 Eb6] | r:2 [G5 Eb6]:2 r [G5 Eb6] r:2 [G5 Eb6] r [G5 Bb5] | r:2 [G5 C6]:2 r [G5 C6] r:2 [G5 C6] r [Eb5 C6] | r:2 [F5 C6]:2 r [F5 C6] r:2 [F5 C6] r [F5 C6] | r:2 [F5 Bb5]:2 r [F5 Bb5] r [F5 Bb5] r [F5 C6]",
        timp: "Eb2:4 r:8 Bb1:4 | Db2:4 r:8 Db2:4 | Ab2:4 r:8 Ab2:4 | Bb1:4 r Eb2 r | C2:4 r:8 G2:4 | Ab2:4 r:8 Ab2:4 | Db2:4 r F2 r | (Bb1:2)8",
        bars: "@0123 2120 1232 1210",
        pump: "@x-..x-x-x-..x-x-",
      },
    },

    // ── the last chord, and the tune once more without the band ──
    lastbars: {
      bars: 8,
      v: 0.9,
      chords: "Eb69 | Cm11 | Abmaj13 | Bb13sus Eb69 | Abmaj13 | Eb69/G | F11 | Bb13sus Eb69",
      parts: {
        crash: "x............... (................)7",
        boot: "x............... (................)7",
        bass: "Eb2:12 r:4 | C2:12 r:4 | Ab1:12 r:4 | Bb1:8 Eb2 | Ab1:12 r:4 | G1:12 r:4 | F1:12 r:4 | Bb1:8 Eb2",
        pad: "[Eb69]:16 | v70 [Cm11]:16 | v60 [Abmaj13]:16 | [Bb13sus]:8 [Eb69] | v50 [Abmaj13]:16 | [Eb69/G]:16 | [F11]:16 | [Bb13sus]:8 [Eb69]",
        horns: "[Eb3 G3 Bb3]:12 r:4 | (r:16 |)7",
        sweep: "(................)4 x............... (................)3",
        clock: "(................)4 (x.......o.......)4",
      },
    },
    // ── signing the book ──
    visitors: {
      bars: 8,
      chords: "Abmaj13 | Eb69/G | F11 | Bb13sus Eb69 | Cm11 | Eb69/G | Abmaj13 | Bb13sus Eb69",
      parts: {
        tap: "x...x..xx...x..x",
        bass: "Ab1:4 r:4 Eb2:4 r | G1:4 r Eb2 r | F1:4 r C2 r | Bb1:4 r Eb2 r | C2:4 r G1 r | G1:4 r Bb1 r | Ab1:4 r Eb2 r | Bb1:4 r Eb2 r",
        pizz: "@....x.......x...",
        harp: "@0.1.2.3.4.3.2.1.",
        glint: "r:16 | r:10 Bb6:2 G6:4 | r:16 | r:16 | r:16 | r:10 C7:2 Bb6:4 | r:16 | r:16",
      },
    },

    // ── stingers ──
    // somebody leans on the slide, and then one polite drum
    sentdown: {
      bars: 1,
      bpm: 100,
      chords: "Abmaj13 Eb69",
      parts: {
        horns: "Bb3:3 =G3:2 =Eb3:3\\ r:8",
        tuba: "Ab1:6 r:2 Eb2:6 r:2",
        pad: "@x------.........",
        timp: "r:12 Eb2:4",
        sweep: "x...............",
      },
    },
    pedal: {
      bars: 1,
      chords: "Bb13sus Eb69",
      parts: {
        bourdon: "Bb2:4 F3:4 G3:8",
        high: "v70 F5:4 G5 Bb5:8",
        harp: "G3:1 C4 Eb4 F4 G4 C5 Eb5 F5 G5:8",
        bass: "Bb1:8 Eb2:6 r:2",
        sweep: "x.......x.......",
      },
    },
    flourish: {
      bars: 1,
      chords: "F11 Bb13sus Eb69 Eb69",
      parts: {
        horns: "![F3 Bb3 C4]:2 r ![F3 Bb3 C4]:2 r ![Eb3 G3 Bb3]:6 r:2",
        high: "r:8 Bb5:8",
        chimes: "C6:1 Bb5 G5 F5 F5 G5 Bb5 C6 Eb6:8",
        bass: "F2:4 Bb1 Eb2:6 r:2",
        timp: "F2:4 Bb1 Eb2:2 Eb2 Eb2:4",
        march: "x..ox..ox.......",
        crash: "........X.......",
      },
    },
    // the old tune finds its last note
    found: {
      bars: 2,
      chords: "Abmaj13 Bb13sus | Eb69",
      parts: {
        horns: "![C3 Eb3 G3]:4 ![C3 F3 G3]:2 [C3 Eb3 G3] ![Eb3 F3 C4]:4 [Eb3 F3 Bb3]:4 | ![Eb3 G3 Bb3]:12 r:4",
        chimes: "Eb6:4 C6:2 Bb5 F5:2 G5 Bb5:4 | Eb6:16",
        high: "v90 C6:8 Bb5 | G5:16",
        tuba: "Ab1:8 Bb1 | Eb2:12 r:4",
        bass: "Ab1:4 C2 Bb1 F2 | Eb2:12 r:4",
        timp: "Ab2:4 r Bb1:2 Bb1 Bb1 Bb1 | Eb2:2 Eb2 Eb2 Eb2 Eb2:8",
        march: "x..ox..oxoxoxxxx X...............",
        crash: "................ X...............",
      },
    },
    takings: {
      bars: 1,
      bpm: 96,
      chords: "Cm11 Bb13sus",
      parts: {
        bars: "G4:1 Bb4 C5 Eb5 G5 Eb5 C5 Bb4 F4 G4 C5 Eb5 F5 Eb5 C5 F5",
        tap: "x.x.x.x.x.x.x.x.",
        bass: "C2:8 Bb1",
      },
    },
    // a coin, two taps of the baton, and in they come
    coin: {
      bars: 1,
      bpm: 108,
      chords: "Bb7 Eb",
      parts: {
        clock: "x...x...........",
        horns: "r:8 [Eb3 G3 Bb3]:6 r:2",
        old: "r:4 Bb4:1 C5 D5 F5 Eb5:8",
        bass: "Bb1:8 Eb2:6 r:2",
        timp: "r:8 Eb2:8",
        crash: "........x.......",
      },
    },
  },

  states: {
    attract: { play: ["hall"], once: true, v: 1.2 },
    ready: { play: ["ready"] },
    main: { play: ["doors", "front", "shelter", "promenade", "tide", "bandstand", "lamps", "homeward"] },
    mode: { play: ["recital"] },
    multiball: { play: ["tutti", "tutti2"], v: 0.86 },
    wizard: { play: ["solo", "whole", "whole2"], from: 1 },
    over: { play: ["lastbars"], once: true, v: 1.1 },
    initials: { play: ["visitors"], v: 0.95 },
  },
  stings: { lost: "sentdown", saved: "pedal", jackpot: "flourish", super: "found", bonus: "takings", start: "coin" },
  fill: { march: "xoxx", boot: "x.x." },
};

export default song;
