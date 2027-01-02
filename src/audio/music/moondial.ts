import type { Song } from "../notation";

/**
 * MOONDIAL: "First Light". A minor, 118 bpm. The verse and chorus tunes are
 * the table's own from its first chip version; everything round them is new.
 *
 * Two ideas run through every section. The DIAL is the verse's opening figure
 * (E, C, D, falling to A); the RISE is the chorus figure in the rhythm
 * 3+3+4+6 (F E C E, answered a step higher). The ready loop hints at the dial,
 * the verse states it, the bridge slows it, the solo runs away with it, and
 * the eclipse turns the rise into an anthem that ends in A major.
 *
 * Nearly every chord of the verse keeps an E in it while the others move: the
 * pole star, with the sky turning round it.
 */
const song: Song = {
  title: "First Light",
  bpm: 118,
  steps: 16,
  beat: 4,
  key: { tonic: 57, scale: [0, 2, 3, 5, 7, 8, 10] },
  chords: {
    Am9: "G3 C4 E4 B4",
    Am7: "G3 A3 C4 E4",
    Am: "E3 A3 C4 E4",
    AmM7: "E3 G#3 C4 E4",
    A: "E3 A3 C#4 E4",
    Fmaj7: "F3 A3 C4 E4",
    Fadd9: "F3 A3 C4 G4",
    F: "F3 A3 C4 F4",
    "Cmaj7/E": "G3 C4 E4 B4",
    "C/E": "G3 C4 E4 G4",
    C: "G3 C4 E4 G4",
    G6: "G3 B3 D4 E4",
    G: "G3 B3 D4 G4",
    "D/F#": "F#3 A3 C4 D4",
    Dm9: "F3 A3 C4 E4",
    Dm7: "F3 A3 C4 D4",
    Em7: "G3 B3 D4 E4",
    Esus: "E3 A3 B3 D4",
    E7: "E3 G#3 B3 D4",
    Bbmaj7: "F3 Bb3 D4 A4",
  },
  echo: { steps: 3, feedback: 0.36, tone: 3600 },
  reverb: { secs: 1.3, tone: 6000 },
  gain: 0.68,
  tracks: {
    kick: { i: "kick", v: 0.6, drum: true },
    kick2: { i: "kickTight", v: 0.64, drum: true },
    snare: { i: "snare", v: 0.62, drum: true, rev: 0.14 },
    clap: { i: "clap", v: 0.5, drum: true, rev: 0.2, pan: -0.12 },
    rim: { i: "rim", v: 0.5, drum: true, rev: 0.25, pan: 0.3, echo: 0.12 },
    hat: { i: "hat", v: 0.62, drum: true, pan: 0.4 },
    open: { i: "hatOpen", v: 0.5, drum: true, pan: 0.4 },
    ride: { i: "ride", v: 0.42, drum: true, pan: -0.5 },
    crash: { i: "crash", v: 0.5, drum: true, pan: -0.1, rev: 0.1 },
    shaker: { i: "shaker", v: 0.6, drum: true, pan: -0.55 },
    tom: { i: "tom", v: 0.5, drum: true, n: 48, rev: 0.15 },
    timp: { i: "timpani", v: 0.75, rev: 0.25, ring: true },
    bass: { i: "slap", v: 0.56 },
    sub: { i: "sub", v: 0.32 },
    drive: { i: "synthBass", v: 0.6 },
    pad: { i: "strings", v: 0.2, rev: 0.3 },
    choir: { i: "choir", v: 0.24, rev: 0.35 },
    air: { i: "glass", v: 0.2, rev: 0.35 },
    cello: { i: "strings", v: 0.34, rev: 0.25, pan: -0.25 },
    high: { i: "strings", v: 0.26, rev: 0.35, pan: 0.2 },
    harp: { i: "harp", v: 0.34, pan: -0.6, echo: 0.22, rev: 0.15 },
    keys: { i: "epiano", v: 0.3, pan: 0.5, rev: 0.12 },
    box: { i: "musicBox", v: 0.6, pan: 0.2, echo: 0.35, rev: 0.3, ring: true },
    bell: { i: "bell", v: 0.36, pan: 0.55, echo: 0.4, rev: 0.25, ring: true },
    vibes: { i: "vibes", v: 0.5, pan: 0.25, echo: 0.25, rev: 0.25 },
    brass: { i: "brass", v: 0.36, pan: -0.45, rev: 0.18 },
    horn: { i: "brass", v: 0.44, pan: 0.4, rev: 0.25 },
    lead: { i: "sing", v: 0.72, echo: 0.28, rev: 0.16 },
    lead2: { i: "sing", v: 0.34, pan: -0.45, echo: 0.2, rev: 0.16 },
    flute: { i: "flute", v: 0.55, echo: 0.32, rev: 0.3 },
    solo: { i: "saw", v: 0.96, pan: 0.06, echo: 0.32, rev: 0.16 },
    hit: { i: "orchHit", v: 0.5, rev: 0.2 },
    riser: { i: "riser", v: 0.42, drum: true, rev: 0.2 },
    // layers that arrive as the eclipse gets closer
    second: { i: "flute", v: 0.4, pan: -0.35, echo: 0.2, rev: 0.3, from: 0.3 },
    under: { i: "brass", v: 0.34, pan: 0.45, rev: 0.25, from: 0.3 },
    toms: { i: "tom", v: 0.42, drum: true, n: 48, pan: -0.2, rev: 0.2, from: 0.7 },
    spark: { i: "musicBox", v: 0.25, pan: -0.55, echo: 0.3, from: 0.2 },
    sixteen: { i: "shaker", v: 0.42, drum: true, pan: -0.5, from: 0.4 },
    arp: { i: "pulse", v: 0.18, pan: 0.55, echo: 0.3, from: 0.6 },
    glow: { i: "choir", v: 0.16, rev: 0.4, from: 0.8 },
  },

  sections: {
    // ── at the plunger: the dial ticking, the sky not yet moving ──
    ready: {
      bars: 8,
      chords: "Am7 | Fmaj7 | Dm7 | Esus | Am7 | Fmaj7 | Dm7 | Esus E7",
      parts: {
        rim: "x...x...x...x...",
        hat: "(..o...o...o...o.)4 (..o.x.o...o.x.o.)4",
        kick: "(x...............)4 (x.....o.x.......)3 x.....o.x...x.x.",
        sub: `A1:12 r:4 | F1:12 r:4 | D2:12 r:4 | E1:12 r:4
          | A1:3 r:1 A1:2 r:10 | F1:3 r:1 F1:2 r:10 | D2:3 r:1 D2:2 r:10 | E1:3 r:1 E1:2 r:2 E1 r E1 r`,
        air: "@x---------------",
        harp: "v70 r:16 | r:16 | r:16 | r:16 | r:2 E4 C5 E4 B4 E4 G4 E4 | r:2 E4 C5 E4 A4 E4 F4 E4 | r:2 E4 C5 E4 A4 E4 F4 E4 | r:2 E4 B4 E4 A4 D4 G#4 B4",
        box: "E5:4 r C5 D5 | A4:4 r:12 | r:16 | r:16 | E5:4 r C5 D5 | A4:4 r:8 C5:4 | F5:4 E5 D5 C5 | B4:8 r:8",
      },
    },

    // ── A: the dial ──
    verse: {
      bars: 8,
      v: 0.86,
      chords: "Am7 | Fmaj7 | Cmaj7/E | G6 | Am7 | Fmaj7 | Dm7 Em7 | Am9",
      parts: {
        kick: "x..x..x...x..... x..x..x...x...x. x..x..x...x..... x..x..x.x...x.x. x..x..x...x..... x..x..x...x...x. x..x..x...x..... x..x..x.x.......",
        snare: "....x..o.o..x... ....x..o.o..x..o ....x..o.o..x... ....x..o.oo.x.oo ....x..o.o..x... ....x..o.o..x..o ....x..o.o..x... ....x..o....xoxX",
        hat: "(x.o.x.o.x.o.x.oo)3 x.o.x.oox.o.xooo",
        open: "(................)7 ..............x.",
        bass: `A1:3 ?A1:1 r:2 A2:2 r:2 E2 G2 ?A2 | F1:3 ?F1:1 r:2 F2:2 r:2 C2 F2 ?F1
          | E1:3 ?E1:1 r:2 E2:2 r:2 G1 B1 C2 | G1:3 ?G1:1 r:2 G2:2 r:2 D2 G2 G#1
          | A1:3 ?A1:1 r:2 A2:2 r:2 E2 G2 ?A2 | F1:3 ?F1:1 r:2 F2:2 r:2 A1 C2 E2
          | D2:3 ?D2:1 r:2 D2:2 E2:3 ?E2:1 r:2 B1:2 | A1:3 ?A1:1 r:2 A2:2 G2 E2 C2 B1`,
        pad: "@x---------------",
        harp: "@0.2.1.3.2.3.1.2.",
        bell: `r:16 | r:6 C6:2 A5 E5 r:4 | r:16 | r:10 G5:2 B5 D6
          | r:16 | r:16 | r:16 | r:8 E6:2 C6 B5 A5`,
        lead: `/E5:5~ r:3 C5:4 D5 | A4:6~ r:6 C5:4 | B4:5 r:3 G4:4 B4 | D5:3 C5 B4:4~ r:6
          | /E5:5~ r:3 C5:4 D5 | A4:4 r C5:2 D5 E5:4 | C5:4 B4 G4 E4 | A4:10~ r:6`,
        second: `r:8 A5:8 | C6:12 A5:4 | G5:12 E5:4 | r:10 D6:6 | C6:8 B5 | A5:12 G5:4 | F5:8 G5 | E5:8 r`,
        spark: "@4.5.6.7.6.5.4.5.",
        arp: "@a.a...a.a.a...a.",
        glow: "@x---------------",
      },
    },
    verse2: {
      bars: 8,
      v: 0.93,
      chords: "Am7 | Fmaj7 | Em7 | G6 | Am7 | Fmaj7 | Dm7 Em7 | Esus E7",
      parts: {
        kick: "x..x..x...x..... x..x..x...x...x. x..x..x...x..... x..x..x.x...x.x. x..x..x...x..... x..x..x...x...x. x..x..x...x..... x.x.x.x.x...x...",
        snare: "....x..o.o..x... ....x..o.o..x..o ....x..o.o..x... ....x..o.oo.x.oo ....x..o.o..x... ....x..o.o..x..o ....x..o.o..x... ....x...x.x.xxxX",
        clap: "(............x...)7 ................",
        hat: "(x.ooxo.ox.ooxo.o)3 x.ooxo.oxoxoxo.o",
        open: "..x...........x.",
        crash: "x............... (................)7",
        bass: `A1:2 r:1 A1 r:2 A2:1 ?A1 r:2 E2:2 G2 A2 | F1:2 r:1 F1 r:2 F2:1 ?F1 r:2 C2:2 E2 F2
          | E1:2 r:1 E1 r:2 E2:1 ?E1 r:2 B1:2 D2 E2 | G1:2 r:1 G1 r:2 G2:1 ?G1 r:2 B1:2 D2 G#1
          | A1:2 r:1 A1 r:2 A2:1 ?A1 r:2 E2:2 G2 A2 | F1:2 r:1 F1 r:2 F2:1 ?F1 r:2 C2:2 E2 C2
          | D2:3 ?D2:1 r:2 F2:2 E2:3 ?E2:1 r:2 G2:2 | E1:2 r E2 r E1:1 E1 E2:2 D2 B1`,
        pad: "@x---------------",
        harp: "@0.2.1.3.2.3.1.2.",
        cello: `A3:8 G3 | F3:12 G3:4 | G3:8 B3 | D4:12 B3:4 | C4:8 A3 | A3:12 G3:4 | F3:8 G3 | A3:8 G#3`,
        lead: `/E5:4 r:2 E5 C5:4 D5 | A4:4 r:2 A4 C5:4 E5 | D5:6~ B4:2 G4:4 B4 | D5:2 C5 B4:4~ r:8
          | /E5:4 r:2 E5 G5:4 E5 | A5:6~ G5:2 E5:4 C5 | D5:4 F5 E5 B4 | /E5:6~ D5:2 B4:4 r`,
        bell: `r:16 | r:16 | r:16 | r:8 D5:2 G5 B5 D6 | r:16 | r:16 | r:16 | r:12 E6:2 B5`,
        second: `r:8 A5:8 | C6:10 A5:6 | B5:12 G5:4 | r:16 | C6:12 B5:4 | C6:12 r:4 | A5:8 G5 | r:16`,
        toms: "(..........h...m.)3 ......h..m..l.l.",
        spark: "@4.5.6.7.6.5.4.5.",
        sixteen: "xooxxooxxooxxoxo",
        arp: "@a.a...a.a.a...a.",
        glow: "@x---------------",
      },
    },

    // ── B: the rise ──
    chorus: {
      bars: 8,
      chords: "Fadd9 | G6 | Am7 | Em7 | Fadd9 | G6 | Am7 D/F# | Fmaj7 G6",
      parts: {
        crash: "x............... (................)7",
        kick: "(x...x..xx...x..o)3 x...x..xx..x..x. (x...x..xx...x..o)3 x...x..xx.x.x.x.",
        snare: "(....x.......x..o)3 ....x..o..o.x.oo (....x.......x..o)3 ....x.....x.xxxX",
        clap: "....x.......x...",
        hat: "(x.x.x.x.x.x.x.x.)3 x.x.x.x.xoxox.x.",
        open: "..x...x...x...x.",
        drive: `F1:1 F1 F2 F1 (r F1 F2 F1)3 | G1:1 G1 G2 G1 (r G1 G2 G1)3 | A1:1 A1 A2 A1 (r A1 A2 A1)3 | E1:1 E1 E2 E1 r E1 E2 E1 E2:2 D2 B1 G1
          | F1:1 F1 F2 F1 (r F1 F2 F1)3 | G1:1 G1 G2 G1 (r G1 G2 G1)3 | A1:1 A1 A2 A1 r A1 A2 A1 F#1:1 F#1 F#2 F#1 r F#1 F#2 F#1 | F1:1 F1 F2 F1 r F1 F2 F1 G1:2 G2 D2 B1`,
        pad: "@x---------------",
        brass: "@............x.X- ............x.X- ............x.X- ......x.........",
        high: `C5:16 | D5:16 | E5:8 C5 | B4:12 D5:4 | C5:16 | D5:16 | E5:8 D5 | C5:8 B4`,
        lead: `/F5:3 E5 C5:4 E5:6~ | G5:3 E5 D5:4 B4:6 | /E5:6~ r:2 C5:4 D5 | B4:3 D5 E5:2 r:8
          | /F5:3 E5 C5:4 E5:6~ | G5:3 A5 G5:4 E5:6~ | E5:4 D5 C5 D5 | A4:8~ r`,
        bell: `F6:3 E6 C6:4 E6:6 | G6:3 E6 D6:4 B5:6 | E6:6 r:2 C6:4 D6 | B5:3 D6 E6:2 r:8
          | F6:3 E6 C6:4 E6:6 | G6:3 A6 G6:4 E6:6 | E6:4 D6 C6 D6 | A5:8 r`,
        harp: "r:16 | r:16 | r:16 | r:8 G4:1 B4 D5 E5 G5 E5 D5 B4 | r:16 | r:16 | r:16 | r:8 B4:1 D5 E5 G5 B5 G5 E5 D5",
        under: `r:8 A3:2 C4 F4:4 | B3:12 D4:4 | E4:8 C4 | B3:8 E4:2 D4 B3 G3 | r:8 A3:2 C4 F4:4 | B3:12 D4:4 | E4:8 F#4 | A4:8 !G4:2 D4 B3 D4`,
        toms: "(..........h...m.)3 ......h..m..l.l.",
        spark: "@7.6.5.4.7.6.5.4.",
        sixteen: "xooxxooxxooxxoxo",
        arp: "@a-a-a-a-a-a-a-a-",
        glow: "@x---------------",
      },
    },

    // ── C: clouds crossing. Half time; the dial slowed and turned over ──
    bridge: {
      bars: 8,
      v: 0.8,
      chords: "Dm7 | Em7 | Fadd9 | G6 | Dm7 | Em7 | Fmaj7 G6 | Esus E7",
      parts: {
        kick: "(x.........x.....)7 x...x...x.x.xxxx",
        rim: "(......x.......x.)3 ......x...x...x.",
        ride: "(x...x.o.x...x.o.)7 x...x...x...x...",
        snare: "(........x.......)3 ........x.....oo (........x.......)3 ........xooxxxxX",
        sub: `D2:10 A1:2 D2:4 | E2:10 B1:2 E2:4 | F2:10 C2:2 F2:4 | G1:10 D2:2 G1:4
          | D2:10 A1:2 D2:4 | E2:10 B1:2 E2:4 | F1:8 G1 | E1:8 E2:4 E1`,
        choir: "@x---------------",
        keys: "@x-----x---o-----",
        harp: "r:16 | r:16 | r:8 (A4:1 C5 E5 F5)2 | r:8 (B4:1 D5 E5 G5)2 | r:16 | r:8 (G4:1 B4 D5 E5)2 | r:16 | r:8 (G#4:1 B4 D5 E5)2",
        flute: `/D5:8~ F5:4 E5 | E5:8~ r:4 B4 | C5:4 E5 F5 G5 | G5:12~ r:4
          | /A5:8~ G5:4 F5 | G5:6 E5:2 B4:4 r | A4:4 C5 B4 D5 | E5:12~ r:4`,
        timp: "r:16 | r:16 | r:16 | r:16 | D2:4 r:12 | r:16 | r:16 | E2:2 r:6 E2:1 E2 E2 E2 E2 E2 E2 E2",
        riser: "(................)7 x...............",
        glow: "@x---------------",
        arp: "@a.....a.....a...",
        spark: "@4...5...6...7...",
      },
    },

    // ── call and response: the horns ask, the bells and lead reply ──
    parley: {
      bars: 4,
      v: 0.96,
      chords: "Am7 | Fmaj7 | Am7 | Esus E7",
      parts: {
        crash: "x............... (................)3",
        kick: "(x..x..x...x..x..)3 x..x..x...x.x.x.",
        snare: "(....x..o.o..x..o)3 ....x..o..x.xxxX",
        clap: "....x.......x...",
        hat: "xoxoxoxoxoxoxoxo",
        bass: `A1:1 r A1 r G1 A1:2 r:1 C2:2 D2 E2:1 G2 A2:2 | F1:1 r F1 r E1 F1:2 r:1 A1:2 C2 F2:1 E2 C2:2
          | A1:1 r A1 r G1 A1:2 r:1 C2:2 D2 E2:1 G2 A2:2 | E1:1 r E1 r D2 E2:2 r:1 B1:2 D2 E2:1 D2 B1:2`,
        keys: "@..x...x...x...x.",
        horn: "!A4:2 r:1 A4 C5:2 r D5 C5 A4 r | r:16 | !A4:2 r:1 A4 C5:2 r E5 D5 C5 r | r:16",
        brass: "!E4:2 r:1 E4 G4:2 r A4 G4 E4 r | r:16 | !E4:2 r:1 E4 G4:2 r C5 A4 G4 r | r:16",
        lead: "r:16 | r:2 C5 E5 F5 /A5:4~ E5:2 C5 | r:16 | B4:2 D5 E5 A5 /B5:4~ G#5",
        bell: "r:16 | r:8 A5:2 C6 E6 C6 | r:16 | r:8 B5:2 D6 E6 G#6",
        pad: "@x---------------",
        spark: "@4...7...6...5...",
        sixteen: "xooxxooxxooxxoxo",
        arp: "@a.a...a.a.a...a.",
      },
    },

    // the rise again, in two voices, with the horns moving against it
    chorus2: {
      bars: 8,
      chords: "Fadd9 | G6 | Am7 | Em7 | Fadd9 | C/E | Am7 D/F# | Fadd9 E7",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x...x..xx...x..o)3 x...x..xx..x..x. (x...x..xx...x..o)3 x...x..xx.x.x.x.",
        snare: "(....x.......x..o)3 ....x..o..o.x.oo (....x.......x..o)3 ....x.....x.xxxX",
        clap: "....x.......x...",
        hat: "(x.x.x.x.x.x.x.x.)3 x.x.x.x.xoxox.x.",
        open: "..x...x...x...x.",
        drive: `F1:1 F1 F2 F1 (r F1 F2 F1)3 | G1:1 G1 G2 G1 (r G1 G2 G1)3 | A1:1 A1 A2 A1 (r A1 A2 A1)3 | E1:1 E1 E2 E1 r E1 E2 E1 E2:2 D2 B1 G1
          | F1:1 F1 F2 F1 (r F1 F2 F1)3 | E1:1 E1 E2 E1 (r E1 E2 E1)3 | A1:1 A1 A2 A1 r A1 A2 A1 F#1:1 F#1 F#2 F#1 r F#1 F#2 F#1 | F1:1 F1 F2 F1 r F1 F2 F1 E1:2 E2 D2 B1`,
        pad: "@x---------------",
        horn: `C4:10 E4:6 | D4:10 B3:6 | C4:6 E4:10 | G4:8 !B4:2 A4 G4 E4 | C4:10 E4:6 | E4:10 G4:6 | E4:8 F#4 | F4:8 !E4:2 G#4 B4 D5`,
        lead: `/F5:3 E5 C5:4 E5:6~ | G5:3 E5 D5:4 B4:6 | /E5:6~ r:2 C5:4 D5 | B4:3 D5 E5:2 r:8
          | /F5:3 E5 C5:4 E5:6~ | G5:3 A5 G5:4 E5:6~ | E5:4 D5 C5 D5 | A4:8~ r`,
        lead2: `/C5:3 C5 A4:4 C5:6~ | D5:3 B4 B4:4 G4:6 | /C5:6~ r:2 A4:4 B4 | G4:3 B4 B4:2 r:8
          | /C5:3 C5 A4:4 C5:6~ | E5:3 E5 E5:4 C5:6~ | C5:4 A4 A4 A4 | F4:8~ r`,
        bell: `r:10 C6:2 E6 G6 | r:10 B5:2 D6 G6 | r:16 | r:16 | r:10 C6:2 E6 G6 | r:10 C6:2 E6 G6 | r:16 | r:16`,
        toms: "(..........h...m.)3 ......h..m..l.l.",
        spark: "@4.5.6.7.6.5.4.5.",
        sixteen: "xooxxooxxooxxoxo",
        arp: "@a-a-a-a-a-a-a-a-",
        glow: "@x---------------",
      },
    },

    // ── the clockwork alone: no tune, so the solo has somewhere to come from ──
    works: {
      bars: 4,
      v: 0.9,
      chords: "Am7 | Am7 | Fmaj7 | E7",
      parts: {
        kick: "x...x...x...x... x...x...x...x..x x...x...x...x... x...x...x.x.x.x.",
        rim: "x..x..x.x..x..x.",
        hat: "xoxoxoxoxoxoxoxo",
        open: "..x...x...x...x.",
        clap: "(............x...)3 ....x.......x...",
        snare: "(................)3 ......ooooxxxxxX",
        bass: `A1:1 r A2 A1 r G1 A1 r C2:2 A1:1 r D2 D#2 E2:2 | A1:1 r A2 A1 r G1 A1 r E2:2 D2:1 r C2:2 A1
          | F1:1 r F2 F1 r E1 F1 r A1:2 F1:1 r C2 D2 F2:2 | E1:1 r E2 E1 r D2 E1 r G#1:2 B1 D2 E2`,
        keys: "@..x...x...x...x.",
        harp: "@0.2.1.3.2.3.1.2.",
        riser: "(................)2 x............... ................",
        arp: "@a...a.a....a.a..",
      },
    },

    // ── D: the solo. Eight bars of the old tune's run, then new ground ──
    solo: {
      bars: 8,
      v: 0.95,
      chords: "Am7 | G6 | Fmaj7 | E7 | Am7 | Em7 | Fmaj7 | E7",
      parts: {
        kick: "(x..x..x...x..... x..x..x...x...x. x..x..x...x..... x..x..x.x...x.x.)2",
        snare: "(....x..o.o..x... ....x..o.o..x..o)3 ....x..o.o..x... ....x.x.x.x.xxxX",
        open: "..x...x...x...x.",
        ride: "x.x.x.x.x.x.x.x.",
        crash: "x............... (................)7",
        bass: `A1:3 ?A1:1 r:2 A2:2 r E2 A2 C2 | G1:3 ?G1:1 r:2 G2:2 r D2 G2 B1 | F1:3 ?F1:1 r:2 F2:2 r C2 F2 A1 | E1:3 ?E1:1 r:2 E2:2 r B1 D2 G#1
          | A1:3 ?A1:1 r:2 A2:2 r E2 A2 C2 | E1:3 ?E1:1 r:2 E2:2 r B1 E2 B1 | F1:3 ?F1:1 r:2 F2:2 r C2 F2 A1 | E1:2 r E2 r E1 G#1 B1 D2`,
        keys: "@..x-..x-..x-..x.",
        pad: "@x---------------",
        solo: `A4:1 B4 C5 D5 E5 F5 E5 D5 E5:4 C5:2 D5 | D5:1 E5 D5 B4 G4:2 B4 D5 B4:1 D5 G5:4~
          | F5:1 E5 F5 G5 A5:4~ F5:2 E5 C5 E5 | E5:2 D5 B4:1 G#4 B4:2 E4:4 r
          | E5:1 F5 E5 D5 C5 D5 C5 B4 A4:4 E5~ | G5:2 F#5:1 G5 A5:2 G5 D5 B4 G4:4
          | F4:1 G4 A4 C5 E5 F5 E5 C5 D5:2 C5 A4:4 | G#4:2 B4 E5 G5 =G#5:8~`,
        spark: "@..4...5...6...7.",
      },
    },
    solo2: {
      bars: 8,
      chords: "Am9 | G6 | Fmaj7 | C/E | Dm9 | Am7 | Bbmaj7 | E7",
      parts: {
        kick: "(x...x...x...x.o.)3 x...x...x..x..x. (x...x...x...x.o.)3 x...x...x.x.x.x.",
        snare: "(....x..o....x..o)3 ....x..o..o.x.oo (....x..o....x..o)3 ....x...x.x.xxxX",
        hat: "xoxoxoxoxoxoxoxo",
        open: "..x...x...x...x.",
        crash: "x............... (................)3 x............... (................)3",
        drive: `(A1:2 A1:1 A1)4 | (G1:2 G1:1 G1)4 | (F1:2 F1:1 F1)4 | (E1:2 E1:1 E1)4
          | (D2:2 D2:1 D2)4 | (A1:2 A1:1 A1)4 | (A#1:2 A#1:1 A#1)4 | (E1:2 E1:1 E1)2 E1:2 G#1 B1 E2`,
        pad: "@x---------------",
        brass: "@x--x--x-........ ................",
        solo: `/A5:4~ r:1 E5 G5 A5 C6:2 B5 A5:4~ | B5:3 A5:1 G5:2 D5 r B4:1 D5 G5:4~
          | A5:2 C6 A5:1 G5 F5:2 E5 C5 F5 A5 | G5:4~ r:12
          | F5:1 E5 D5 C5 D5:2 A4 F5:1 E5 D5 C5 D5:4~ | E5:1 D5 C5 A4 C5:2 E5 A5:8~
          | Bb5:3 A5:1 F5:2 D5 F5 A5 Bb5 D6 | D6:2 B5 G#5 E5 r B4:1 D5 E5:4\\`,
        bell: "r:16 | r:16 | r:16 | r:6 E5:2 G5 C6 E6 G6 | r:16 | r:16 | r:16 | r:16",
        high: `E5:16 | D5:16 | C5:16 | C5:16 | A4:8 C5 | C5:16 | D5:16 | B4:8 D5`,
        glow: "@x---------------",
      },
    },

    // ── E: the dome open, no drums, every star out ──
    stars: {
      bars: 4,
      v: 0.8,
      chords: "Fadd9 | G6 | Am7 | Esus E7",
      parts: {
        air: "@x---------------",
        choir: "@x---------------",
        harp: "@0123456765432123",
        box: "F5:6 E5 C5:4 | G5:6 E5 D5:4 | r:16 | r:16",
        sub: "F1:16 | G1:16 | A1:16 | E1:16",
        rim: "x...x...x...x...",
        kick: "(x...............)3 x...x...x.x.xxxx",
        snare: "(................)3 ........ooxxxxxX",
        riser: "(................)3 x...............",
        timp: "F2:16 | r:16 | A2:16 | E2:8 E2:1 E2 E2 E2 E2 E2 E2 E2",
      },
    },

    // the last rise climbs past the top of the first two
    chorus3: {
      bars: 8,
      v: 1.08,
      chords: "Fadd9 | G6 | Am7 | Em7 | Fadd9 | G6 | Dm7 E7 | Am9",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x...x..xx...x..o)3 x...x..xx..x..x. (x...x..xx...x..o)3 x..x..x.x.......",
        snare: "(....x.......x..o)3 ....x..o..o.x.oo (....x.......x..o)3 ....x..x..x.xxxX",
        clap: "....x.......x...",
        hat: "(x.x.x.x.x.x.x.x.)3 x.x.x.x.xoxox.x.",
        open: "..x...x...x...x.",
        tom: "(................)3 ........h..m..l. (................)3 ........hhmmll..",
        drive: `F1:1 F1 F2 F1 (r F1 F2 F1)3 | G1:1 G1 G2 G1 (r G1 G2 G1)3 | A1:1 A1 A2 A1 (r A1 A2 A1)3 | E1:1 E1 E2 E1 r E1 E2 E1 E2:2 D2 B1 G1
          | F1:1 F1 F2 F1 (r F1 F2 F1)3 | G1:1 G1 G2 G1 (r G1 G2 G1)3 | D2:1 D2 D2 D2 r D2 D2 D2 E1:1 E1 E2 E1 r E1 E2 E1 | A1:3 A1 A1:2 E1 G1 A1:4`,
        pad: "@x---------------",
        horn: `A3:3 C4 E4:10 | B3:3 D4 G4:10 | C4:8 E4 | G4:8 !B4:2 A4 G4 E4 | A3:3 C4 E4:10 | B3:3 D4 G4:10 | F4:8 G#4 | A4:12 r:4`,
        lead: `/F5:3 E5 C5:4 E5:6~ | G5:3 E5 D5:4 B4:6 | /E5:6~ r:2 C5:4 D5 | B4:3 D5 E5:2 r:8
          | /F5:3 G5 A5:4 C6:6~ | B5:3 A5 G5:4 E5:6~ | F5:4 D5 E5 B4 | A4:10~ r:6`,
        bell: `F6:3 E6 C6:4 E6:6 | G6:3 E6 D6:4 B5:6 | r:16 | r:16 | r:10 A5:2 C6 E6 | r:10 G5:2 B5 D6 | r:16 | r:8 E6:2 C6 B5 A5`,
        high: `C5:16 | D5:16 | E5:16 | B4:16 | C5:16 | D5:16 | D5:8 B4 | E5:16`,
        toms: "(..........h...m.)3 ......h..m..l.l.",
        spark: "@7.6.5.4.7.6.5.4.",
        sixteen: "xooxxooxxooxxoxo",
        arp: "@a-a-a-a-a-a-a-a-",
        glow: "@x---------------",
      },
    },

    // ── ALIGN THE SCOPE: holding your breath ──
    scope: {
      bars: 8,
      chords: "Am | AmM7 | Am7 | D/F# | Fadd9 | Dm7 | Esus | E7",
      parts: {
        kick2: "(x.....x.........)7 x.....x.x.x.x.x.",
        rim: "x..x..x.x..x..x.",
        hat: "x...x...x...x...",
        shaker: "..x...x...x...x.",
        drive: "(A1:2 r:4 A1:2 r:8 |)3 F#1:2 r:4 F#1:2 r:8 | F1:2 r:4 F1:2 r:8 | D2:2 r:4 D2:2 r:8 | E1:2 r:4 E1:2 r:8 | (E1:2 r)4",
        harp: "@0123210301232103",
        // the line that slips down by semitones: A, G sharp, G, F sharp, F
        vibes: "r:4 A4:8 r:4 | r:4 G#4:8 r:4 | r:4 G4:8 r:4 | r:4 F#4:8 r:4 | r:4 F4:4 A4 C5 | r:4 F4:4 A4 D5 | E5:8 D5 | B4:4 D5 G#5:8",
        air: "@x---------------",
        timp: "A2:4 r:12 | r:16 | r:16 | r:16 | F2:4 r:12 | r:16 | r:16 | E2:8 (E2:1)8",
      },
    },

    // ── the eclipse. The moon goes dark: choir, timpani, the dial in iron ──
    totality: {
      bars: 4,
      bpm: 126,
      chords: "Am | Fmaj7 | Dm7 | Esus E7",
      parts: {
        crash: "x............... (................)3",
        kick2: "(x.....x.x.....x.)3 x...x...x.x.x.x.",
        tom: "(..h..m.l..h..ml.)3 ..h..m.lhhmmllll",
        timp: "A2:6 A2:2 E2:8 | F2:6 F2:2 A2:8 | D2:6 D2:2 A2:8 | E2:8 (E2:1)8",
        sub: "A1:16 | F1:16 | D2:16 | E1:16",
        choir: "@x---------------",
        horn: "E4:8 C4:4 D4 | A3:16 | F4:8 E4:4 D4 | B3:8 G#4",
        brass: "C4:8 A3 | F3:16 | D4:8 C4:4 A3 | A3:8 E4",
        hat: "x...x...x...x...",
        harp: "@0123210301232103",
        riser: "(................)3 x...............",
      },
    },
    // ... and the corona: the rise, broad, coming home in A major
    corona: {
      bars: 8,
      bpm: 126,
      chords: "F | G | C/E | Am | F | G | A | A",
      parts: {
        crash: "x............... (................)3 x............... ................ x............... ................",
        kick2: "(x...x...x...x...)7 x...x...x.x.x.x.",
        snare: "(....x.......x..o)7 ....x...x.x.xxxX",
        clap: "....x.......x...",
        hat: "xoxoxoxoxoxoxoxo",
        open: "..x...x...x...x.",
        drive: `F1:1 F1 F2 F1 (r F1 F2 F1)3 | G1:1 G1 G2 G1 (r G1 G2 G1)3 | E1:1 E1 E2 E1 (r E1 E2 E1)3 | A1:1 A1 A2 A1 (r A1 A2 A1)3
          | F1:1 F1 F2 F1 (r F1 F2 F1)3 | G1:1 G1 G2 G1 (r G1 G2 G1)3 | A1:1 A1 A2 A1 (r A1 A2 A1)3 | A1:1 A1 A2 A1 r A1 A2 A1 A1:2 C#2 E2 A2`,
        choir: "@x---------------",
        pad: "@x---------------",
        timp: "F2:8 F2:8 | G2:16 | E2:16 | A2:8 E2 | F2:16 | G2:16 | A2:16 | A2:8 (A2:1)8",
        horn: "F4:6 E4:2 C4:8 | G4:6 F4:2 D4:8 | G4:6 E4:2 C4:8 | C4:12 r:4 | F4:3 E4 C4:4 F4:6 | G4:3 F4 D4:4 G4:6 | E4:8 C#4 | E4:12 r:4",
        lead: `/A5:6~ G5:2 F5:4 C5 | /B5:6~ A5:2 G5:4 D5 | /C6:6~ B5:2 G5:4 E5 | A5:12~ r:4
          | /A5:3 G5 F5:4 C6:6~ | /B5:3 A5 G5:4 D6:6~ | /C#6:8~ A5:4 B5 | C#6:4 B5 A5:8~`,
        lead2: `/F5:6~ E5:2 C5:4 A4 | /G5:6~ F5:2 D5:4 B4 | /G5:6~ G5:2 E5:4 C5 | E5:12~ r:4
          | /F5:3 E5 C5:4 A5:6~ | /G5:3 F5 D5:4 B5:6~ | /A5:8~ E5:4 G#5 | A5:4 G#5 E5:8~`,
        bell: "r:16 | r:16 | r:16 | r:8 E6:2 C6 B5 A5 | r:16 | r:16 | (A5:1 C#6 E6 C#6)4 | (A5 C#6 E6 C#6)4",
        arp: "@a-a-a-a-a-a-a-a-",
        glow: "@x---------------",
      },
    },

    // ── the title, before anyone has touched the plunger ──
    title: {
      bars: 8,
      bpm: 92,
      chords: "Am7 | Fmaj7 | Cmaj7/E | G6 | Am7 | Fmaj7 | Dm7 Em7 | Am9",
      parts: {
        air: "@x---------------",
        box: `E5:5 r:3 C5:4 D5 | A4:6 r:6 C5:4 | B4:5 r:3 G4:4 B4 | D5:3 C5 B4:4 r:6
          | E5:5 r:3 C5:4 D5 | A4:4 r C5:2 D5 E5:4 | C5:4 B4 G4 G4 | A4:10 r:6`,
        harp: "r:16 | r:16 | r:16 | r:8 G4:2 B4 D5 G5 | A3:2 E4 B4 C5 E5 C5 B4 E4 | F3 C4 E4 A4 C5 A4 E4 C4 | D4 F4 A4 C5 E4 G4 B4 D5 | A3 E4 B4 C5 E5:8",
        sub: "r:16 | r:16 | r:16 | r:16 | A1:14 r:2 | F1:14 r:2 | D2:8 E2 | A1:14 r:2",
        rim: "x...x...x...x...",
      },
    },
    title2: {
      bars: 4,
      bpm: 92,
      chords: "Fadd9 | G6 | Fmaj7 Esus | Am9",
      parts: {
        pad: "@x---------------",
        box: "F5:6 E5 C5:4 | G5:6 E5 D5:4 | C5:4 A4 B4 D5 | E5:16",
        harp: "@0.1.2.3.4.5.6.7.",
        sub: "F1:14 r:2 | G1:14 r:2 | F1:8 E1 | A1:16",
        bell: "r:16 | r:16 | r:16 | r:4 A5:2 B5 C6 E6 B6:4",
      },
    },

    // ── the lamps go out ──
    dusk: {
      bars: 4,
      bpm: 92,
      chords: "Fadd9 | G6 | Dm7 | Am9",
      parts: {
        pad: "@x---------------",
        air: "@x---------------",
        vibes: "E5:6 C5 A4:4 | D5:6 B4 G4:4 | F4:4 A4 C5 B4 | A4:16",
        harp: "r:16 | r:16 | r:16 | A3:2 E4 B4 C5 E5:8",
        sub: "F1:14 r:2 | G1:14 r:2 | D2:14 r:2 | A1:16",
        timp: "r:16 | r:16 | r:16 | A2:16",
      },
    },

    // ── signing the observatory's book ──
    ledger: {
      bars: 8,
      bpm: 112,
      chords: "Fadd9 | G6 | Em7 | Am7 | Fadd9 | G6 | Dm7 E7 | Am7",
      parts: {
        kick: "x.....x.x.......",
        rim: "....x.......x...",
        hat: "x.o.x.o.x.o.x.o.",
        shaker: "..x...x...x...x.",
        bass: `F1:3 ?F1:1 r:2 F2:2 r C2 F2 r | G1:3 ?G1:1 r:2 G2:2 r D2 G2 r | E1:3 ?E1:1 r:2 E2:2 r B1 E2 r | A1:3 ?A1:1 r:2 A2:2 r E2 G2 A2
          | F1:3 ?F1:1 r:2 F2:2 r C2 F2 r | G1:3 ?G1:1 r:2 G2:2 r D2 G2 r | D2:3 ?D2:1 r:2 D2:2 E2:3 ?E2:1 r:2 G#1:2 | A1:3 ?A1:1 r:2 A2:2 r:8`,
        keys: "@x--x..x...x-....",
        pad: "@x---------------",
        vibes: `r:4 A4:2 C5 E5:3 C5 A4:2 | r:4 B4:2 D5 G5:3 E5 D5:2 | r:4 G4:2 B4 E5:3 D5 B4:2 | C5:4 B4 A4:8
          | r:4 A4:2 C5 E5:3 G5 E5:2 | r:4 B4:2 D5 G5:3 A5 G5:2 | F5:4 D5 E5 B4 | A4:12 r:4`,
        bell: "r:16 | r:16 | r:16 | r:8 E6:2 C6 B5 A5 | r:16 | r:16 | r:16 | r:8 A5:2 B5 C6 E6",
      },
    },

    // ── stingers ──
    fell: {
      bars: 1,
      bpm: 118,
      chords: "Fmaj7 Am9",
      parts: {
        vibes: "E5:2 C5 A4 F4 E4:8",
        cello: "C4:4 A3 G3:8",
        timp: "F2:8 A2",
      },
    },
    caught: {
      bars: 1,
      chords: "Fadd9 G6",
      parts: {
        bell: "A4:1 C5 E5 G5 B5:2 D6 G6:8",
        brass: "[A3 C4 E4]:3 r:1 [B3 D4 G4]:6 r",
        kick: "x...x...........",
      },
    },
    jackpot: {
      bars: 1,
      chords: "F A",
      parts: {
        brass: "![A3 C4 F4]:3 [A3 C4 F4]:1 ![C4 F4 A4]:4 ![C#4 E4 A4]:6 r:2",
        horn: "!F4:3 F4:1 !A4:4 !A4:6 r:2",
        bell: "r:4 F5:1 A5 C6 F6 A5 C#6 E6 A6 E6 C#6 A5 E5",
        timp: "F2:4 F2 A2:8",
        snare: "x..xx.xxX.......",
        crash: "........X.......",
      },
    },
    // runs under the last bonus count and up to the F that dusk and ledger open on
    tally: {
      bars: 1,
      bpm: 92,
      chords: "Dm7 Fadd9",
      parts: {
        harp: "D4:1 F4 A4 C5 D5 C5 A4 F4 F4 A4 C5 G5 A5 G5 C5 A4",
        hat: "xoxoxoxoxoxoxoxo",
        sub: "D2:8 F2",
      },
    },
    begin: {
      bars: 1,
      bpm: 118,
      chords: "G Am9",
      parts: {
        bell: "D5:1 G5 B5 D6 E6:4 r:8",
        horn: "!B3:2 D4 E4:10 r:2",
        brass: "!G3:2 B3 C4:10 r:2",
        timp: "G2:2 G2 A2:12",
        crash: "....x...........",
      },
    },
  },

  states: {
    attract: { play: ["title", "title2"], once: true, v: 0.95 },
    ready: { play: ["ready"], v: 0.9 },
    main: { play: ["verse", "verse2", "chorus", "bridge", "parley", "chorus2", "works", "solo", "solo2", "stars", "chorus3"] },
    mode: { play: ["scope"], v: 1.25 },
    wizard: { play: ["totality", "corona"], from: 0 },
    over: { play: ["dusk"], once: true, v: 0.85 },
    initials: { play: ["ledger"], v: 0.85 },
  },
  stings: { lost: "fell", saved: "caught", jackpot: "jackpot", bonus: "tally", start: "begin" },
  fill: { snare: "x.xX", tom: "hmml", kick: "x.x." },
};

export default song;
