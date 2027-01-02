import type { Song } from "../notation";

/**
 * TIDEBREAKER: "Something Answers". D minor, 92 bpm.
 *
 * The hook is the sonar: one high D, and two beats later something answers.
 * The D never moves; the answer creeps up from A to B flat to C to C sharp,
 * closer every time. The verse tune is the same question and answer sung
 * slowly (D, then A, A), as in the table's first chip version. The haul is a
 * work song in the rhythm 3+2+3: a heave from C up to F, then D and down to that
 * same A, then back up the chord, and from the third bar much as the chip tune
 * had it. No other table opens a tune with those steps.
 *
 * Round it the bass keeps sinking: by steps in the haul, by semitones in
 * `deeper`, by thirds as LEVIATHAN rises. There the answer comes from
 * underneath, and then the bass climbs the scale and a figure in the haul's
 * rhythm climbs with it.
 *
 * Two low notes next to each other, over and over, belong to a famous film
 * about a shark. No bass line here rocks between neighbours: they leap, hold
 * or keep walking one way.
 */
const song: Song = {
  title: "Something Answers",
  bpm: 92,
  steps: 16,
  beat: 4,
  swing: 0.16,
  key: { tonic: 50, scale: [0, 2, 3, 5, 7, 8, 10] },
  chords: {
    Dm9: "F3 A3 C4 E4",
    Dm7: "A3 C4 D4 F4",
    Dm: "F3 A3 D4 F4",
    "Dm7/C": "F3 A3 C4 D4",
    "Dm7/F": "F3 A3 C4 D4",
    "Dm/F": "A3 D4 F4 A4",
    "Dm/A": "F3 A3 D4 F4",
    Bbmaj9: "F3 A3 C4 D4",
    Bbadd9: "F3 Bb3 C4 D4",
    Bbmaj7: "Bb3 D4 F4 A4",
    "Bbmaj7/G": "Bb3 D4 F4 A4",
    Bb: "F3 Bb3 D4 F4",
    C9: "G3 Bb3 D4 E4",
    C: "G3 C4 E4 G4",
    "C/Bb": "G3 C4 E4 G4",
    "C/E": "G3 C4 E4 G4",
    "C/G": "G3 C4 E4 G4",
    "F/A": "A3 C4 F4 A4",
    "Fmaj7/A": "F3 A3 C4 E4",
    F: "F3 A3 C4 F4",
    Gm9: "F3 Bb3 D4 A4",
    Gm7: "F3 Bb3 D4 G4",
    Gm: "G3 Bb3 D4 G4",
    "Gm/Bb": "G3 Bb3 D4 G4",
    "G7/B": "G3 B3 D4 F4",
    Ebmaj9: "G3 Bb3 D4 F4",
    Em7b5: "G3 Bb3 D4 E4",
    A7sus: "G3 A3 D4 E4",
    A7: "G3 A3 C#4 E4",
    "A7/C#": "G3 A3 C#4 E4",
    A7b9: "G3 Bb3 C#4 E4",
    "A7sus/A": "A3 D4 E4 G4",
    "A7/A": "A3 C#4 E4 G4",
    D: "F#3 A3 D4 F#4",
  },
  echo: { steps: 6, feedback: 0.3, tone: 2800 },
  reverb: { secs: 1.9, tone: 4200 },
  gain: 0.5,
  tracks: {
    kick: { i: "kick", v: 0.86, drum: true, n: 59 },
    snare: { i: "snareSoft", v: 0.92, drum: true, n: 58, rev: 0.22 },
    crack: { i: "snare", v: 0.72, drum: true, n: 58, rev: 0.22 },
    clap: { i: "clap", v: 0.5, drum: true, n: 57, rev: 0.3, pan: -0.1 },
    rim: { i: "rim", v: 0.6, drum: true, pan: 0.35, rev: 0.3, echo: 0.25 },
    hat: { i: "hat", v: 0.95, drum: true, pan: 0.38 },
    open: { i: "hatOpen", v: 0.8, drum: true, pan: 0.38 },
    ride: { i: "ride", v: 0.72, drum: true, pan: -0.45 },
    crash: { i: "crash", v: 0.62, drum: true, pan: -0.15, rev: 0.2 },
    shaker: { i: "shaker", v: 0.85, drum: true, pan: -0.5 },
    tom: { i: "tom", v: 0.72, drum: true, n: 46, rev: 0.25, pan: 0.12 },
    timp: { i: "timpani", v: 0.78, rev: 0.25, ring: true },
    riser: { i: "riser", v: 0.36, drum: true, rev: 0.25 },
    // the sea: bubbles, and steel under load
    drip: { i: "drip", v: 0.2, drum: true, pan: -0.6, echo: 0.4, rev: 0.4 },
    hull: { i: "creak", v: 0.28, drum: true, pan: 0.55, rev: 0.6 },
    sub: { i: "sub", v: 0.54 },
    drive: { i: "synthBass", v: 0.3 },
    pad: { i: "strings", v: 0.17, rev: 0.3 },
    choir: { i: "choir", v: 0.2, rev: 0.4 },
    glass: { i: "glass", v: 0.2, rev: 0.4 },
    high: { i: "strings", v: 0.24, rev: 0.35, pan: 0.25 },
    vibes: { i: "vibes", v: 0.5, pan: 0.15, echo: 0.25, rev: 0.25 },
    keys: { i: "epiano", v: 0.38, pan: 0.45, echo: 0.3, rev: 0.15 },
    swirl: { i: "epiano", v: 0.34, pan: -0.5, echo: 0.25, rev: 0.2 },
    chip: { i: "pulse", v: 0.48, pan: 0.5, echo: 0.2 },
    brass: { i: "brass", v: 0.8, pan: -0.3, rev: 0.22 },
    riff: { i: "brass", v: 1, pan: -0.15, rev: 0.15 },
    horn: { i: "brass", v: 0.64, pan: 0.35, rev: 0.3 },
    ping: { i: "ping", v: 1, pan: -0.2, echo: 0.3, rev: 0.35, ring: true },
    answer: { i: "ping", v: 0.86, pan: 0.45, echo: 0.3, rev: 0.6, ring: true },
    lead: { i: "siren", v: 0.92, echo: 0.2, rev: 0.25 },
    lead2: { i: "siren", v: 0.42, pan: -0.4, echo: 0.2, rev: 0.3 },
    solo: { i: "square", v: 1, pan: 0.05, echo: 0.3, rev: 0.16 },
    beast: { i: "bellow", v: 0.8, rev: 0.4, ring: true },
    // one more layer for every stage of the depth gauge
    fog: { i: "brass", v: 0.32, pan: 0.4, rev: 0.5, from: 0.15 },
    flow: { i: "vibes", v: 0.19, pan: -0.55, echo: 0.3, from: 0.3 },
    sand: { i: "shaker", v: 0.6, drum: true, pan: -0.5, from: 0.5 },
    deep: { i: "tom", v: 0.55, drum: true, n: 45, pan: -0.25, rev: 0.3, from: 0.5 },
    glow: { i: "choir", v: 0.15, rev: 0.45, from: 0.7 },
    below: { i: "bellow", v: 0.34, rev: 0.7, ring: true, from: 0.85 },
  },

  sections: {
    // ── at the plunger: lamps on, the bell hanging over the hatch ──
    ready: {
      bars: 8,
      chords: "Dm9 | Dm9 | Bbadd9 | Bbadd9 | Gm9 | Gm9 | A7sus | A7b9",
      parts: {
        glass: "@x---------------",
        ping: "D6:16 | r:16 | D6:16 | r:16 | D6:16 | r:16 | D6:16 | r:16",
        answer: "r:8 A5:8 | r:16 | r:8 Bb5:8 | r:16 | r:8 C6:8 | r:16 | r:16 | r:8 C#6:4 E6:4",
        sub: `D2:3 r:1 D2:2 r:10 | D2:3 r:1 D2:2 r:10 | Bb1:3 r:1 Bb1:2 r:10 | Bb1:3 r:1 Bb1:2 r:10
          | G1:3 r:1 G1:2 r:6 D2:2 F2:2 | G1:3 r:1 G1:2 r:6 G2:2 F2:2 | A1:3 r:1 A1:2 r:6 E2:2 G2:2 | A1:3 r:1 A1:2 r:2 C#2:2 E2:2 G2:2 A2:2`,
        timp: "D2:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | A2:8 (A2:1)8",
        rim: "(................)4 (....x.......x...)4",
        hat: "(................)2 (..o...o...o...o.)2 (..x.o.x...x.o.x.)3 x.x.x.x.xoxoxoxo",
        kick: "(................)4 (x...............)3 x.......x...x.x.",
        drip: "........o.x..... ................ ...x.o.......... ................ ......o..x...... ................ ..x.......o..... ................",
        hull: "(................)3 ....o........... (................)4",
        riser: "(................)6 x............... ................",
      },
    },

    // ── the descent: the question, the answer, the groove under them ──
    descent: {
      bars: 4,
      v: 0.94,
      chords: "Dm9 | Bbadd9 | Gm9 | A7sus A7",
      parts: {
        kick: "(x.....x...x.....)3 x.....x...x..x..",
        snare: "....x..o....x..o ....x..o.o..x... ....x..o....x..o ....x..o.o..x.xX",
        hat: "(x.o.x.o.x.ooxo..)3 x.o.x.oox.o.xoxo",
        open: "(..............x.)3 ................",
        crash: "x............... (................)3",
        sub: `D2:5 r:3 A1:2 r:1 C2:3 D2:2 | Bb1:5 r:3 F2:2 r:1 D2:3 C2:2
          | G1:5 r:3 D2:2 r:1 F2:3 D2:2 | A1:5 r:3 G2:2 r:1 E2:3 C#2:2`,
        drive: `r:8 A2:2 r:1 C3:3 D3:2 | r:8 F2:2 r:1 D3:3 C3:2
          | r:8 D3:2 r:1 F2:3 D2:2 | r:8 G2:2 r:1 E2:3 C#2:2`,
        keys: "@...x-.....x-....",
        glass: "@x---------------",
        ping: "D6:16 | D6:16 | D6:16 | D6:16",
        answer: "r:8 A5:8 | r:8 Bb5:8 | r:8 C6:8 | r:8 C#6:4 E6:4",
        drip: "................ ..........x..... ................ ......o.........",
        fog: "D3:8 r:4 F3:2 A3 | Bb3:4 r:12 | r:12 D3:2 F3 | G3:4 r:4 E3:8",
        flow: "@0..1..2..3..2.1.",
        sand: "xooxxooxxooxxoxo",
        below: "r:16 | r:16 | r:16 | r:8 A1:8",
      },
    },

    // ── A: the dive. The same question, sung ──
    dive: {
      bars: 8,
      v: 0.88,
      chords: "Dm9 | Dm7/C | Bbadd9 | C9 | Dm9 | Dm7/F | Gm9 | A7sus A7",
      parts: {
        kick: "x......x..x..... x......x..x...x. x......x..x..... x......x..x.x... x......x..x..... x......x..x...x. x......x..x..... x..x..x.........",
        snare: "....x....o..x... ....x..o....x..o ....x....o..x... ....x..o.o..x.oo ....x....o..x... ....x..o....x..o ....x....o..x... ....x...oo..xxxX",
        hat: "(..x...x...x...x.)4 (..x.o.x...x.o.x.)4",
        shaker: "x.o.x.o.x.o.x.o.",
        sub: `D2:3 ?D2:1 r:4 A2:4 F2:2 E2:2 | C2:3 ?C2:1 r:4 A2:4 F2:2 C2:2
          | Bb1:3 ?Bb1:1 r:4 F2:4 D2:2 F2:2 | C2:3 ?C2:1 r:4 G2:4 E2:2 C#2:2
          | D2:3 ?D2:1 r:4 A2:4 C3:2 A2:2 | F2:3 ?F2:1 r:4 C3:4 A2:2 F2:2
          | G2:3 ?G2:1 r:4 D2:4 F2:2 G2:2 | A2:3 ?A2:1 r:4 E2:2 r:2 C#2:2 A1:2`,
        drive: `v80 D2:3 r:13 | C2:3 r:13 | Bb1:3 r:13 | C2:3 r:13 | D2:3 r:13 | F2:3 r:13 | G2:3 r:13 | A2:3 r:5 E2:2 r:2 C#2:2 A1:2`,
        pad: "@x---------------",
        keys: "@......x-......x-",
        swirl: "@(................)4 (0..2..1..3..2.1.)4",
        ping: "r:16 | D6:16 | r:16 | D6:16 | r:16 | D6:16 | r:16 | r:12 D6:4",
        lead: `/D5:7~ r:1 A4:2 A4:6~ | r:4 D5:3 C5:3 A4:2 C5:4 | /Bb4:7~ r:1 F4:2 F4:6~ | r:4 G4:3 Bb4:3 G4:2 C5:4
          | /D5:7~ r:1 A4:2 A4:6~ | r:4 D5:3 F5:3 D5:2 E5:4 | /D5:4 Bb4:3 A4:1 G4:4 D4:4 | E4:8~ =C#4:4 r:4`,
        fog: `r:12 F3:2 G3 | A3:4 r:12 | r:12 D3:2 F3 | G3:4 r:12
          | r:12 A3:2 Bb3 | C4:4 r:12 | r:8 D3:4 F3 | G3:8 r:8`,
        flow: "@..3..2..1..0..1.",
        sand: "..xo..xo..xo.oxo",
        deep: "(..............m. ..........m..l..)3 ..............h. ......h..m..l.l.",
        glow: "@(o---------------)4 (x---------------)4",
        below: "(r:16 |)7 r:8 A1:8",
      },
    },

    // ── B: the haul. Three, two and three: hands on a chain ──
    haul: {
      bars: 8,
      v: 1.04,
      chords: "Dm7 | Gm/Bb | F/A | C/G | Dm7/F | Bbmaj7 | Bbmaj7/G | A7sus/A A7/A",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x.......x......o)3 x.......x.x...x. (x.......x......o)3 x.......x...x.x.",
        crack: "(....x.......x..o)3 ....x..o.o..x.oo (....x.......x..o)3 ....x.....x.xxxX",
        clap: "....x.......x...",
        hat: "(x.x.x.x.x.x.x.xo)3 x.x.x.x.xox.xoxo",
        open: "..x...x...x...x.",
        tom: "(................)3 ..........hhm.l. (................)3 ......h..m..l...",
        sub: `D2:2 r:1 D2:1 r:1 D3:1 D2:2 r:2 D2:1 r:1 A2:2 C3:2 | Bb1:2 r:1 Bb1:1 r:1 Bb2:1 Bb1:2 r:2 Bb1:1 r:1 D2:2 Bb1:2
          | A1:2 r:1 A1:1 r:1 A2:1 A1:2 r:2 A1:1 r:1 C2:2 F2:2 | G1:2 r:1 G1:1 r:1 G2:1 G1:2 r:2 G1:1 r:1 C2:2 E2:2
          | F2:2 r:1 F2:1 r:1 C3:1 F2:2 r:2 F2:1 r:1 A2:2 C3:2 | Bb1:2 r:1 Bb1:1 r:1 Bb2:1 Bb1:2 r:2 Bb1:1 r:1 F2:2 D2:2
          | G1:2 r:1 G1:1 r:1 G2:1 G1:2 r:2 G1:1 r:1 D2:2 F2:2 | A1:2 r:1 A1:1 r:1 A2:1 A1:2 r:2 E2:2 G2:2 C#2:2`,
        drive: `D2:2 r:1 D2:1 r:1 D3:1 D2:2 r:2 D2:1 r:1 A2:2 C3:2 | Bb1:2 r:1 Bb1:1 r:1 Bb2:1 Bb1:2 r:2 Bb1:1 r:1 D2:2 Bb1:2
          | A1:2 r:1 A1:1 r:1 A2:1 A1:2 r:2 A1:1 r:1 C2:2 F2:2 | G1:2 r:1 G1:1 r:1 G2:1 G1:2 r:2 G1:1 r:1 C2:2 E2:2
          | F2:2 r:1 F2:1 r:1 C3:1 F2:2 r:2 F2:1 r:1 A2:2 C3:2 | Bb1:2 r:1 Bb1:1 r:1 Bb2:1 Bb1:2 r:2 Bb1:1 r:1 F2:2 D2:2
          | G1:2 r:1 G1:1 r:1 G2:1 G1:2 r:2 G1:1 r:1 D2:2 F2:2 | A1:2 r:1 A1:1 r:1 A2:1 A1:2 r:2 E2:2 G2:2 C#2:2`,
        choir: "@x---------------",
        pad: "@x---------------",
        brass: "@X..X.X--........ ................",
        chip: "@a-..a-..a-..a-a-",
        lead: `v125 /C5:3 F5:2 D5:3 A4:7~ r:1 | G4:3 Bb4:2 D5:3 G4:5~ r:3 | A4:3 C5:2 G4:3 F4:7~ r:1 | C5:3 G4:2 C5:3 E5:4 C5:4
          | /C5:3 F5:2 D5:3 A5:5~ r:3 | G5:3 Bb5:2 F5:3 D5:7~ r:1 | A4:3 G4:2 Bb4:3 D5:4 G4:4 | A4:8~ r:8`,
        ping: "r:16 | r:12 D6:4 | r:16 | r:16 | r:16 | r:12 D6:4 | r:16 | r:8 C#6:4 E6:4",
        fog: `r:8 A3:2 G3 F3:4 | G3:4 r:12 | r:8 C3:2 F3 A3:4 | C4:8 G3:8
          | r:8 F3:2 G3 A3:4 | D4:4 r:12 | r:8 D3:2 F3 G3:4 | A3:4 G3 E3:8`,
        flow: "@7.6.5.4.6.5.4.3.",
        sand: "xooxxooxxooxxoxo",
        deep: "(..........h...m. ..........h..ml.)3 ..........h...m. ......h..m..l.l.",
        glow: "@x---------------",
      },
    },

    // ── C: the trench. No kit and, for four bars, no tune: the bass stays on D
    // and the harmony drifts over it ──
    trench: {
      bars: 8,
      v: 0.82,
      chords: "Dm9 | Bbadd9 | Dm9 | C9 | Bbmaj9 | Gm7 | Ebmaj9 | A7 A7b9",
      parts: {
        crash: "x............... (................)7",
        glass: "[D4 D5]:16 | -:16 | -:16 | -:16 | [D4 F4]:16 | -:16 | -:16 | [C#4 E4]:16",
        choir: "@(x---------------)4 (o---------------)4",
        sub: "D2:16 | D2:12 A1:4 | D2:16 | D2:12 F2:4 | Bb1:16 | G1:16 | Eb2:16 | A1:8 C#2:4 E2:4",
        timp: "D2:3 D2:13 | r:16 | D2:3 D2:13 | r:16 | r:16 | G2:3 G2:13 | r:16 | A2:8 (A2:1)8",
        ping: "D6:16 | r:16 | D6:16 | r:16 | r:16 | r:16 | r:16 | r:16",
        answer: "r:16 | Bb5:16 | r:16 | C6:16 | r:16 | r:12 D6:4 | r:16 | r:16",
        drip: "..........x..o.. ......x......... ....o..x........ ..........o..x.. ..x............. ..........x..... ....x..o........ ................",
        hull: "................ ........x....... ................ ................ ................ ................ ....o........... ................",
        kick: "(................)6 x.....x......... x...x...x.x.xxxx",
        tom: "(................)7 ........h.hmmmll",
        riser: "(................)6 x............... ................",
        lead: "r:16 | r:16 | r:16 | r:16 | /D5:12~ r:4 | /Bb4:12~ r:4 | /F5:8~ =D5:6~ r:2 | C#5:10~ r:6",
        fog: "r:16 | r:16 | r:16 | r:16 | F3:12 r:4 | D3:12 r:4 | G3:8 F3 | E3:12 r:4",
        flow: "@4.....5.....6... 7.....6.....5...",
        glow: "@x---------------",
        below: "r:16 | r:16 | D2:16 | r:16 | r:16 | r:16 | r:16 | r:16",
        keys: "r:16 | r:4 G4:2 Bb4 D5 F5:6 | r:16 | r:4 G4:2 Bb4 D5 G5:6 | r:16 | r:12 D5:2 G5 | r:16 | r:16",
      },
    },

    // ── pressure: the hull's riff, and the echo coming back faster ──
    pressure: {
      bars: 4,
      v: 0.98,
      chords: "Dm9 | Dm9 | Gm9 | A7b9",
      parts: {
        crash: "x............... (................)3",
        kick: "(x..x......x.....)3 x..x..x.x.x.x.x.",
        crack: "(....x.......x...)3 ....x...x.x.xxxX",
        snare: "(.......o.o.....o)3 ................",
        hat: "xoxoxoxoxoxoxoxo",
        open: "(......x.......x.)3 ................",
        sub: `D2:3 D2:1 r:2 F2:2 A1:2 r:1 A2:1 C3:2 A2:2 | D2:3 D2:1 r:2 F2:2 A2:2 r:1 F2:1 D2:2 Bb1:2
          | G1:3 G1:1 r:2 Bb1:2 D2:2 r:1 F2:1 D2:2 Bb1:2 | A1:3 A1:1 r:2 C#2:2 E2:2 r:1 G2:1 Bb2:2 C#3:2`,
        drive: `D2:3 D2:1 r:2 F2:2 A1:2 r:1 A2:1 C3:2 A2:2 | D2:3 D2:1 r:2 F2:2 A2:2 r:1 F2:1 D2:2 Bb1:2
          | G1:3 G1:1 r:2 Bb1:2 D2:2 r:1 F2:1 D2:2 Bb1:2 | A1:3 A1:1 r:2 C#2:2 E2:2 r:1 G2:1 Bb2:2 C#3:2`,
        riff: `D3:3 D3:1 r:2 F3:2 A2:2 r:6 | D3:3 D3:1 r:2 F3:2 A3:2 r:6
          | G3:3 G3:1 r:2 Bb3:2 D4:2 r:6 | A3:3 A3:1 r:2 C#4:2 [E3 C#4]:4 r:4`,
        pad: "@x---------------",
        lead: "v115 r:16 | r:10 A4:2 D5 F5 | r:10 Bb4:2 D5 G5 | r:8 Bb5:2 G5 E5 C#5",
        ping: "D6:8 D6:8 | D6:8 D6:8 | (D6:4)4 | (C#6:2 E6:2)4",
        flow: "@..6.....6...6...",
        sand: "xxoxxxoxxxoxxxox",
        deep: "(..l..m....l..m..)3 ..l..m..h.hmmmll",
        glow: "@x---------------",
        below: "r:16 | r:16 | r:16 | A1:16",
        horn: "v130 r:10 A3:2 D4 F4 | r:10 A3:2 D4 F4 | r:10 Bb3:2 D4 G4 | r:16",
      },
    },

    // ── A again, and the floor gives way a semitone at a time ──
    deeper: {
      bars: 8,
      v: 0.94,
      chords: "Dm9 | A7/C# | Dm7/C | G7/B | Bbmaj9 | Dm/A | Em7b5 | A7b9",
      parts: {
        crash: "x............... (................)7",
        kick: "(x.....x...x..... x.....x..x....x.)3 x.....x...x..... x...x...x.......",
        snare: "(....x..o....x..o ....x..o.o..x...)3 ....x..o....x..o ....x...x.x.xxxX",
        rim: "..x..x....x..x..",
        hat: "(x.o.x.oox.o.x.o.)7 x.o.x.oox.xoxoxo",
        open: "(..............x.)7 ................",
        sub: `D2:4 r:4 A2:3 F2:3 D2:2 | C#2:4 r:4 A2:3 G2:3 E2:2 | C2:4 r:4 A2:3 F2:3 D2:2 | B1:4 r:4 G2:3 F2:3 D2:2
          | Bb1:4 r:4 F2:3 D2:3 C2:2 | A1:4 r:4 F2:3 E2:3 D2:2 | E2:4 r:4 Bb2:3 G2:3 E2:2 | A1:4 r:4 C#2:2 E2:2 G2:2 Bb2:2`,
        drive: `v80 D2:4 r:12 | C#2:4 r:12 | C2:4 r:12 | B1:4 r:12 | Bb1:4 r:12 | A1:4 r:12 | E2:4 r:12 | A1:4 r:4 C#2:2 E2:2 G2:2 Bb2:2`,
        pad: "@x---------------",
        choir: "v70 (r:16 |)4 [Bbmaj9]:16 | [Dm/A]:16 | [Em7b5]:16 | [A7b9]:16",
        keys: "@..x-....x-..x-..",
        high: "A4:16 | A4:16 | A4:16 | G4:16 | F4:16 | F4:16 | E4:8 G4:8 | G4:8 Bb4:8",
        lead: `/D5:7~ r:1 A4:2 A4:6~ | r:4 E5:3 C#5:3 A4:2 G4:4 | /D5:7~ r:1 F4:2 F4:6~ | r:4 D5:3 B4:3 G4:2 F4:4
          | /F5:7~ r:1 D5:2 D5:6~ | r:4 F5:3 E5:3 D5:2 A4:4 | /D5:4 Bb4:3 A4:1 G4:4 Bb4:4 | C#5:6~ r:10`,
        ping: "r:16 | E6:16 | r:16 | D6:16 | r:16 | D6:16 | r:16 | r:8 C#6:4 E6:4",
        fog: `r:12 F3:2 G3 | A3:4 r:12 | r:12 E3:2 F3 | G3:4 r:12
          | r:12 D3:2 E3 | F3:4 r:12 | G3:8 D3 | E3:4 G3 C#4:8`,
        flow: "@4..3..2..1..2.3.",
        sand: "x.oxo.xox.oxo.xo",
        deep: "(..........l..... .......m..l..m..)3 ..........l..... ......h..m..l.l.",
        glow: "@x---------------",
        below: "(r:16 |)7 A1:16",
      },
    },

    // ── D: the solo: one square wave, as it was at the start ──
    solo: {
      bars: 8,
      v: 1.02,
      chords: "Bbmaj9 | C9 | Dm9 | Dm7/C | Bbmaj9 | C9 | Ebmaj9 | A7sus A7",
      parts: {
        crash: "x............... (................)7",
        kick: "(x..x...x..x..... x..x...x..x...x.)3 x..x...x..x..... x..x..x.x.......",
        crack: "(....x.......x...)7 ....x.......xxxX",
        snare: "(.......o.o....o.)7 ........oo......",
        hat: "(xoxoxoxoxoxoxoxo)7 xoxoxoxoxoxo....",
        open: "(......x.......x.)7 ......x.........",
        ride: "x...x...x...x...",
        sub: `Bb1:3 r:3 D2:1 r:1 F2:2 r:1 Bb2:1 A2:2 F2:2 | C2:3 r:3 E2:1 r:1 G2:2 r:1 C3:1 Bb2:2 G2:2
          | D2:3 r:3 F2:1 r:1 A2:2 r:1 D3:1 C3:2 A2:2 | C2:3 r:3 D2:1 r:1 F2:2 r:1 A2:1 F2:2 D2:2
          | Bb1:3 r:3 D2:1 r:1 F2:2 r:1 Bb2:1 A2:2 F2:2 | C2:3 r:3 E2:1 r:1 G2:2 r:1 C3:1 Bb2:2 G2:2
          | Eb2:3 r:3 G2:1 r:1 Bb2:2 r:1 D3:1 Bb2:2 G2:2 | A1:3 r:3 E2:1 r:1 A2:2 G2:2 E2:2 C#2:2`,
        drive: `v85 Bb1:3 r:3 D2:1 r:1 F2:2 r:1 Bb2:1 A2:2 F2:2 | C2:3 r:3 E2:1 r:1 G2:2 r:1 C3:1 Bb2:2 G2:2
          | D2:3 r:3 F2:1 r:1 A2:2 r:1 D3:1 C3:2 A2:2 | C2:3 r:3 D2:1 r:1 F2:2 r:1 A2:1 F2:2 D2:2
          | Bb1:3 r:3 D2:1 r:1 F2:2 r:1 Bb2:1 A2:2 F2:2 | C2:3 r:3 E2:1 r:1 G2:2 r:1 C3:1 Bb2:2 G2:2
          | Eb2:3 r:3 G2:1 r:1 Bb2:2 r:1 D3:1 Bb2:2 G2:2 | A1:3 r:3 E2:1 r:1 A2:2 G2:2 E2:2 C#2:2`,
        pad: "@x---------------",
        keys: "@..x-..x-....x-..",
        solo: `r:2 F5:1 A5 D6:3 C6:1 A5:2 F5 D5:4~ | r:2 E5:1 G5 Bb5:3 A5:1 G5:2 E5 D5:4~
          | E5:1 F5 A5 C6 /E6:4~ D6:1 C6 A5 F5 E5:4 | D5:3 C5 A4:2 C5:1 D5 F5:2 A5:4~
          | /D6:3 D6 D6:2 C6:1 A5 F5 D5 C5:4 | /E6:3 E6 E6:2 D6:1 Bb5 G5 E5 D5:4
          | F5:1 G5 Bb5 D6 /F6:6~ =D6:2 Bb5 G5 | /E6:6~ D6:2 C#6:4~ r:4`,
        flow: "@..4.5.6...4.5.6.",
        sand: "xooXxooXxooXxooX",
        deep: "(................ ............m.l.)3 ................ ......h..m..l...",
        fog: "r:16 | r:12 Bb3:4 | A3:8 F3 | r:16 | r:16 | r:12 Bb3:4 | G3:8 Bb3 | A3:8 E3",
        glow: "@x---------------",
      },
    },

    // ── E: the surge. Half time; light comes down through the water ──
    surge: {
      bars: 8,
      v: 0.92,
      chords: "Bbmaj9 | C/Bb | Fmaj7/A | Dm7 | Gm9 | C9 | A7sus | A7",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x.........x.....)6 x.........x...x. x...x...x.x.xxxx",
        crack: "(........x.......)6 ........x.....oo x...x...x.x.xxxX",
        ride: "(x...x.o.x...x.o.)7 x...x...x...x...",
        tom: "(................)3 ..........h.m.l. (................)3 ........hhmmmlll",
        sub: `Bb1:10 F2:2 Bb1:4 | Bb1:10 G2:2 Bb1:4 | A1:10 E2:2 A1:4 | D2:10 A2:2 D2:4
          | G1:10 D2:2 G1:4 | C2:10 G2:2 C2:4 | A1:10 E2:2 G2:4 | A1:8 C#2:4 A1:4`,
        timp: "r:16 | r:16 | r:16 | D2:16 | G2:16 | r:16 | A2:16 | A2:8 (A2:1)8",
        choir: "@x---------------",
        high: "D5:16 | E5:8 C5:8 | C5:16 | A4:16 | D5:16 | E5:8 D5:8 | D5:16 | C#5:16",
        swirl: "@0123210301232103",
        lead: `Bb4:3 C5:3 D5:2 F5:8~ | E5:8~ C5:3 G4:3 r:2 | A4:3 C5:3 F5:2 E5:8~ | D5:6~ F5:2 A4:6~ r:2
          | Bb4:3 D5:3 F5:2 A5:8~ | G5:6~ E5:2 Bb5:8~ | /A5:6~ G5:2 E5:6~ r:2 | C#5:4 E5:4 A5:6~ r:2`,
        ping: "r:16 | r:16 | r:16 | r:8 D6:8 | r:16 | r:16 | r:16 | r:16",
        fog: "F3:16 | G3:12 E3:4 | C3:16 | D3:8 F3 | D3:8 G3 | E3:8 G3 | E3:8 A3 | G3:8 E3",
        riser: "(................)7 x...............",
      },
    },

    // the last haul: two voices, the horns pulling against them, and for the
    // first time the tune comes home
    haul2: {
      bars: 8,
      v: 1.1,
      chords: "Dm7 | Gm/Bb | F/A | C/G | Dm7/F | Gm7 | A7sus/A A7/A | Dm7",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x.......x......o)3 x.......x.x...x. (x.......x......o)3 x......x..x.....",
        crack: "(....x.......x..o)3 ....x..o.o..x.oo (....x.......x..o)3 ....x.......x...",
        clap: "....x.......x...",
        hat: "(x.x.x.x.x.x.x.xo)3 x.x.x.x.xox.xoxo",
        open: "..x...x...x...x.",
        tom: "(................)3 ..........hhm.l. (................)3 ........h.m.l.l.",
        sub: `D2:2 r:1 D2:1 r:1 D3:1 D2:2 r:2 D2:1 r:1 A2:2 C3:2 | Bb1:2 r:1 Bb1:1 r:1 Bb2:1 Bb1:2 r:2 Bb1:1 r:1 D2:2 Bb1:2
          | A1:2 r:1 A1:1 r:1 A2:1 A1:2 r:2 A1:1 r:1 C2:2 F2:2 | G1:2 r:1 G1:1 r:1 G2:1 G1:2 r:2 G1:1 r:1 C2:2 E2:2
          | F2:2 r:1 F2:1 r:1 C3:1 F2:2 r:2 F2:1 r:1 A2:2 F2:2 | G2:2 r:1 G2:1 r:1 D3:1 G2:2 r:2 G2:1 r:1 D2:2 G2:2
          | A2:2 r:1 A2:1 r:1 E2:1 A1:2 r:2 A1:1 r:1 C#2:2 E2:2 | D2:3 D2:1 r:2 A1:2 r:1 C2:3 D2:2 r:2`,
        drive: `D2:2 r:1 D2:1 r:1 D3:1 D2:2 r:2 D2:1 r:1 A2:2 C3:2 | Bb1:2 r:1 Bb1:1 r:1 Bb2:1 Bb1:2 r:2 Bb1:1 r:1 D2:2 Bb1:2
          | A1:2 r:1 A1:1 r:1 A2:1 A1:2 r:2 A1:1 r:1 C2:2 F2:2 | G1:2 r:1 G1:1 r:1 G2:1 G1:2 r:2 G1:1 r:1 C2:2 E2:2
          | F2:2 r:1 F2:1 r:1 C3:1 F2:2 r:2 F2:1 r:1 A2:2 F2:2 | G2:2 r:1 G2:1 r:1 D3:1 G2:2 r:2 G2:1 r:1 D2:2 G2:2
          | A2:2 r:1 A2:1 r:1 E2:1 A1:2 r:2 A1:1 r:1 C#2:2 E2:2 | D2:3 D2:1 r:2 A1:2 r:1 C2:3 D2:2 r:2`,
        choir: "@x---------------",
        pad: "@x---------------",
        chip: "@a-..a-..a-..a-a-",
        lead: `/C5:3 F5:2 D5:3 A4:7~ r:1 | G4:3 Bb4:2 D5:3 G4:5~ r:3 | A4:3 C5:2 G4:3 F4:7~ r:1 | C5:3 G4:2 C5:3 E5:4 C5:4
          | /C5:3 F5:2 D5:3 A5:5~ r:3 | G5:3 Bb5:2 /D6:3 G5:7~ r:1 | A5:3 E5:2 D5:3 A4:4 C#5:4 | D5:12~ r:4`,
        lead2: `A4:3 C5:2 A4:3 F4:7~ r:1 | D4:3 G4:2 Bb4:3 D4:5~ r:3 | F4:3 A4:2 E4:3 C4:7~ r:1 | G4:3 E4:2 G4:3 C5:4 G4:4
          | A4:3 D5:2 A4:3 F5:5~ r:3 | D5:3 G5:2 Bb5:3 D5:7~ r:1 | E5:3 A4:2 A4:3 E4:4 A4:4 | A4:12~ r:4`,
        horn: `r:8 F4:2 G4 A4:4 | r:8 D4:2 F4 G4:4 | r:8 C4:2 D4 F4:4 | C4:6 D4:2 E4:4 G4:4
          | r:8 D4:2 F4 A4:4 | r:8 D4:2 F4 Bb4:4 | A4:8 G4:8 | F4:6 E4:2 D4:4 r:4`,
        ping: "(r:16 |)7 r:12 D6:4",
        flow: "@4.5.6.7.5.6.7.8.",
        sand: "xooxxooxxooxxoxo",
        deep: "(..........m..l..)3 ......h..m..l.l.",
        below: "(r:16 |)7 D2:16",
      },
    },

    // ── the line pays out again ──
    ebb: {
      bars: 4,
      v: 0.82,
      chords: "Bbmaj9 | Gm9 | Ebmaj9 | A7sus A7b9",
      parts: {
        kick: "(x.........x.....)3 x.....x...x.x.x.",
        rim: "(....x.......x...)3 ....x...x...x...",
        snare: "(................)3 ........ooxoxxxX",
        shaker: "x.o.x.o.x.o.x.o.",
        sub: "Bb1:6 r:4 F2:2 A2:4 | G1:6 r:4 D2:2 F2:4 | Eb2:6 r:4 Bb1:2 G2:4 | A1:6 r:4 E2:2 G2:2 C#2:2",
        glass: "@x---------------",
        keys: "@...x-.....x-....",
        swirl: "@0..2..1..3..2.1.",
        ping: "r:16 | r:16 | D6:16 | D6:16",
        answer: "r:16 | r:16 | r:8 C6:8 | r:8 C#6:4 E6:4",
        lead: "v80 r:16 | r:4 D5:3 C5:3 A4:6 | r:16 | r:16",
        drip: "..........x..o.. ................ ......x..o...... ................",
        fog: "r:16 | r:8 D3:2 F3 G3:4 | G3:16 | E3:16",
        flow: "@4.....3.....2...",
        glow: "@x---------------",
        below: "r:16 | G1:16 | r:16 | r:16",
      },
    },

    // ── SONAR SWEEP: the line crosses the scope; four bars at this tempo are
    // exactly as long as the sweep ──
    sweep: {
      bars: 8,
      bpm: 96,
      chords: "Dm9 | Bbadd9 | Dm7/C | A7 | Dm/F | Gm7 | Ebmaj9 | A7b9",
      parts: {
        kick: "(x.......x.......)3 x...x...x.x.x.x. (x.......x.......)3 x...x...x.x.x.x.",
        hat: "xoxoxoxoxoxoxoxo",
        rim: "..x..x....x..x..",
        sub: `(D2:2 r:1 D2:1)4 | (Bb1:2 r:1 Bb1:1)4 | (C2:2 r:1 C2:1)4 | (A1:2 r:1 A1:1)4
          | (F2:2 r:1 F2:1)4 | (G2:2 r:1 G2:1)4 | (Eb2:2 r:1 Eb2:1)4 | (A1:2 r:1 A1:1)2 C#2:2 E2:2 G2:2 Bb2:2`,
        drive: `v80 (D2:2 r:2)4 | (Bb1:2 r:2)4 | (C2:2 r:2)4 | (A1:2 r:2)4
          | (F2:2 r:2)4 | (G2:2 r:2)4 | (Eb2:2 r:2)4 | (A1:2 r:2)2 C#2:2 E2:2 G2:2 Bb2:2`,
        glass: "@x---------------",
        chip: "@a...a...a...a...",
        ping: "D6:8 D6:8 | D6:8 D6:8 | D6:8 D6:8 | E6:8 E6:8 | D6:8 D6:8 | D6:8 D6:8 | D6:8 D6:8 | E6:8 E6:8",
        answer: "r:4 A5:8 A5:4 | r:4 Bb5:8 Bb5:4 | r:4 C6:8 C6:4 | r:4 C#6:8 C#6:4 | r:4 A5:8 A5:4 | r:4 Bb5:8 Bb5:4 | r:4 C6:8 C6:4 | r:4 C#6:8 C#6:4",
        lead: `v70 A4:12~ r:4 | Bb4:12~ r:4 | C5:12~ r:4 | C#5:8~ E5:6~ r:2 | D5:12~ r:4 | D5:6 F5:6~ r:4 | G5:6~ F5:2 D5:6~ r:2 | C#5:4 E5:4 G5:6~ r:2`,
        timp: "D2:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | A2:8 (A2:1)8",
        riser: "(................)2 x............... ................ (................)2 x............... ................",
      },
    },

    // ── LEVIATHAN. The tune is gone. The ping goes out at half speed, the
    // floor drops a third at a time, and what answers is underneath ──
    leviathan: {
      bars: 4,
      bpm: 98,
      chords: "Dm | Bb | Gm9 | A7b9",
      parts: {
        crash: "x............... (................)3",
        kick: "(x.....x.........)3 x...x...x.x.xxxx",
        tom: "(..........l..l..)3 ....m..lh.hmmmll",
        timp: "D2:6 D2:2 A2:8 | Bb1:6 Bb1:2 F2:8 | G2:6 G2:2 D2:8 | A2:8 (A2:1)8",
        sub: "D2:12 A1:2 F2:2 | Bb1:12 F2:2 D2:2 | G1:12 D2:2 Bb1:2 | A1:8 C#2:4 E2:4",
        drive: "v70 D2:12 r:4 | Bb1:12 r:4 | G1:12 r:4 | A1:8 C#2:4 E2:4",
        choir: "v110 [Dm]:16 | [Bb]:16 | [Gm9]:16 | [A7b9]:16",
        ping: "D6:16 | r:16 | D6:16 | r:16",
        beast: "r:16 | D2:16 | r:16 | A1:16",
        hull: "................ ................ ....x........... ................",
        riser: "(................)2 x............... ................",
        snare: "(................)3 ........ooxxxxxX",
      },
    },
    // ... then it rises: the bass climbs the scale it used to sink down, a
    // figure in the haul's rhythm climbs, and under it the horns still haul it
    // down
    rising: {
      bars: 8,
      bpm: 98,
      chords: "Dm | C/E | F | Gm | Dm/A | Bb | C | A7/C#",
      parts: {
        crash: "x............... (................)3 x............... ................ x............... ................",
        kick: "(x...x...x...x...)7 x...x...x.x.x.x.",
        crack: "(....x.......x..o)7 ....x...x.x.xxxX",
        clap: "....x.......x...",
        hat: "xoxoxoxoxoxoxoxo",
        open: "..x...x...x...x.",
        timp: "D2:16 | r:16 | F2:16 | G2:16 | A2:16 | Bb2:16 | C3:16 | A2:8 (A2:1)8",
        sub: `(r:2 D2:1 D2:1)4 | (r:2 E2:1 E2:1)4 | (r:2 F2:1 F2:1)4 | (r:2 G2:1 G2:1)4
          | (r:2 A2:1 A2:1)4 | (r:2 Bb2:1 Bb2:1)4 | (r:2 C3:1 C3:1)4 | (r:2 C#3:1 C#3:1)2 r:2 A2:2 E2:2 C#2:2`,
        drive: `(r:2 D2:1 D2:1)4 | (r:2 E2:1 E2:1)4 | (r:2 F2:1 F2:1)4 | (r:2 G2:1 G2:1)4
          | (r:2 A2:1 A2:1)4 | (r:2 Bb2:1 Bb2:1)4 | (r:2 C3:1 C3:1)4 | (r:2 C#3:1 C#3:1)2 r:2 A2:2 E2:2 C#2:2`,
        choir: "@x---------------",
        pad: "@x---------------",
        horn: `C4:3 F4:2 D4:3 A3:8 | G4:3 F4:2 D4:3 C4:8 | A4:3 G4:2 E4:3 C4:8 | Bb4:3 A4:2 F4:3 D4:8
          | A4:8 F4:8 | D4:8 F4:8 | E4:8 G4:8 | E4:8 C#4:4 E4:4`,
        lead: `/A4:3 C5:2 E5:3 F5:6~ r:2 | /Bb4:3 D5:2 F5:3 G5:6~ r:2 | /C5:3 E5:2 G5:3 A5:6~ r:2 | /D5:3 F5:2 A5:3 Bb5:6~ r:2
          | /A5:6~ F5:2 D5:4 A5:4 | /Bb5:6~ A5:2 F5:6~ r:2 | /C6:6~ Bb5:2 G5:4 C6:4 | C#6:10~ r:6`,
        chip: "@a-a-a-a-a-a-a-a-",
        ping: "r:16 | r:16 | r:16 | r:16 | D6:16 | D6:16 | r:16 | r:8 E6:4 C#6:4",
        beast: "(r:16 |)4 A1:16 | r:16 | r:16 | r:16",
      },
    },

    // ── the title: the surface, a calm night, the question asked once ──
    surface: {
      bars: 8,
      bpm: 84,
      chords: "Dm9 | Dm7/C | Bbadd9 | C9 | Dm9 | Dm7/F | Gm9 | A7sus A7",
      parts: {
        glass: "@x---------------",
        ping: "D6:16 | r:16 | D6:16 | r:16 | r:16 | r:16 | r:16 | r:12 D6:4",
        answer: "r:8 A5:8 | r:16 | r:8 Bb5:8 | r:16 | (r:16 |)3 r:16",
        keys: "@(x---------------)4 (..x-....x-......)4",
        sub: "r:16 | r:16 | r:16 | r:16 | D2:14 r:2 | F2:14 r:2 | G2:14 r:2 | A2:8 A1:6 r:2",
        lead: `v75 r:16 | r:4 D5:3 C5:3 A4:2 C5:4 | r:16 | r:4 G4:3 Bb4:3 G4:2 C5:4
          | /D5:7~ r:1 A4:2 A4:6~ | r:4 D5:3 F5:3 D5:2 E5:4 | /D5:4 Bb4:3 A4:1 G4:4 D4:4 | E4:8~ =C#4:4 r:4`,
        drip: "................ ............x..o ................ ......x......... ................ ..o............. ................ ................",
        shaker: "(................)4 (x...o...x...o...)4",
      },
    },
    surface2: {
      bars: 4,
      bpm: 84,
      chords: "Dm7 | Gm/Bb | Gm9 A7 | Dm9",
      parts: {
        glass: "@x---------------",
        choir: "@x---------------",
        keys: "@x-----x---------",
        sub: "D2:14 r:2 | Bb1:14 r:2 | G1:8 A1:8 | D2:16",
        lead: "v75 C5:3 F5:2 D5:3 A4:6~ r:2 | G4:3 Bb4:2 D5:3 G4:6~ r:2 | A4:3 C5:2 Bb4:3 G4:4 E4:4 | A4:12~ r:4",
        ping: "r:16 | r:16 | r:16 | D6:16",
        answer: "r:16 | r:16 | r:16 | r:8 A5:8",
      },
    },

    // ── the lamp goes out: this time nothing answers ──
    silt: {
      bars: 4,
      bpm: 76,
      chords: "Bbmaj9 | Gm7 | Ebmaj9 | Dm9",
      parts: {
        glass: "@x---------------",
        choir: "@x---------------",
        sub: "Bb1:14 r:2 | G1:14 r:2 | Eb2:14 =D2:2 | D2:16",
        lead: "v80 D5:6~ C5:2 A4:6 r:2 | Bb4:6~ A4:2 G4:6 r:2 | G4:4 F4:4 D4:4 F4:4 | E4:12~ r:4",
        timp: "r:16 | r:16 | r:16 | D2:16",
        ping: "r:16 | r:16 | r:16 | r:8 D6:8",
        drip: "................ ......x..o...... ..........x..... ................",
      },
    },

    // ── the dive log ──
    log: {
      bars: 8,
      bpm: 92,
      chords: "Bbmaj9 | C9 | Dm9 | Dm7/C | Bbmaj9 | C9 | A7sus A7 | Dm9",
      parts: {
        kick: "x......x..x.....",
        rim: "....x.......x...",
        hat: "x.o.x.o.x.o.x.o.",
        shaker: "..x...x...x...x.",
        sub: `Bb1:3 ?Bb1:1 r:4 F2:4 A2:2 F2:2 | C2:3 ?C2:1 r:4 G2:4 Bb2:2 G2:2 | D2:3 ?D2:1 r:4 A2:4 C3:2 A2:2 | C2:3 ?C2:1 r:4 A2:4 F2:2 C2:2
          | Bb1:3 ?Bb1:1 r:4 F2:4 A2:2 F2:2 | C2:3 ?C2:1 r:4 G2:4 E2:2 C2:2 | A1:3 ?A1:1 r:4 E2:4 C#2:2 A1:2 | D2:3 ?D2:1 r:4 A1:4 r:4`,
        glass: "@x---------------",
        keys: "@x--x..x...x-....",
        vibes: `r:4 D5:3 C5:3 A4:2 F4:4 | r:4 D5:3 E5:3 D5:2 Bb4:4 | r:4 A4:3 C5:3 E5:2 C5:4 | A4:8 r:8
          | r:4 D5:3 C5:3 A4:2 D5:4 | r:4 E5:3 G5:3 E5:2 D5:4 | E5:4 D5:4 C#5:4 E5:4 | D5:10 r:6`,
        ping: "(r:16 |)3 r:8 D6:8 | (r:16 |)3 r:12 D6:4",
      },
    },

    // ── stingers ──
    sunk: {
      bars: 1,
      bpm: 92,
      chords: "Gm9 A7b9",
      parts: {
        lead: "D5:3 Bb4:3 G4:2 C#4:8\\",
        choir: "v110 [Gm9]:8 [A7b9]:8",
        sub: "G1:8 A1:8",
        timp: "G2:8 A2:8",
        drip: "........x..x.x.o",
      },
    },
    surfaced: {
      bars: 1,
      chords: "Bbmaj9 Dm9",
      parts: {
        lead: "D5:1 F5:1 A5:1 r:1 C6:2 A5:2 D6:6~ r:2",
        brass: "[F3 Bb3 D4]:3 r:1 [A3 C4 F4]:3 r:1 [A3 D4 F4]:6 r:2",
        ping: "r:8 D6:8",
        kick: "x...x...x.......",
      },
    },
    motherlode: {
      bars: 1,
      chords: "A7/A D",
      parts: {
        brass: "![A3 C#4 E4]:3 ![A3 C#4 E4]:2 ![C#4 E4 G4]:3 ![D4 F#4 A4]:6 r:2",
        horn: "!E4:3 !E4:2 !G4:3 !A4:6 r:2",
        lead: "/A4:3 C#5:2 E5:3 /F#5:3 A5:5~",
        ping: "r:8 D6:2 F#6:2 A6:4",
        timp: "A2:3 A2:2 A2:3 D2:8",
        crack: "x..x.x..X.......",
        crash: "........X.......",
      },
    },
    tally: {
      bars: 1,
      bpm: 92,
      chords: "Gm9 A7sus",
      parts: {
        keys: "G3:1 Bb3 D4 F4 A4 F4 D4 Bb3 A3 D4 E4 G4 A4 G4 E4 D4",
        hat: "xoxoxoxoxoxoxoxo",
        sub: "G1:8 A1:8",
        drip: "....x......x....",
      },
    },
    dived: {
      bars: 1,
      bpm: 92,
      chords: "A7sus Dm9",
      parts: {
        ping: "D6:8 r:8",
        answer: "r:8 A5:8",
        brass: "!D3:2 E3 [G3 D4]:4 ![A3 D4 F4]:6 r:2",
        sub: "A1:8 D2:8",
        timp: "A2:2 A2:2 A2:4 D2:8",
        crash: "........x.......",
      },
    },
  },

  states: {
    attract: { play: ["surface", "surface2"], once: true, v: 0.84 },
    ready: { play: ["ready"], v: 0.9 },
    main: { play: ["descent", "dive", "haul", "trench", "pressure", "deeper", "solo", "surge", "haul2", "ebb"] },
    mode: { play: ["sweep"], v: 1.05 },
    wizard: { play: ["leviathan", "rising"] },
    over: { play: ["silt"], once: true, v: 0.9 },
    initials: { play: ["log"], v: 0.85 },
  },
  stings: { lost: "sunk", saved: "surfaced", jackpot: "motherlode", bonus: "tally", start: "dived" },
  fill: { snare: "xoxX", tom: "hmml", kick: "x..x" },
};

export default song;
