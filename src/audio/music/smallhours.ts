import type { Song } from "../notation";

/**
 * SMALL HOURS: "Stay Tuned". G dorian, 100 bpm, swung sixteenths. The tunes of
 * the verse, the chorus, the caller and the transmitter are the table's own
 * from its first chip version, moved down a tone and sung behind the beat.
 *
 * Two ideas run through every section. The CALL SIGN is the verse's opening
 * figure, late in the bar (D, F, G, sinking to E: the bright sixth of the
 * mode). THE SHOW is the chorus figure in the rhythm 3+1, a hole for the
 * snare, 2+6 (E flat, D, B flat, G, then the same a step lower). The ready
 * loop breaks the call sign off before its last note, the band shouts it in
 * ON AIR, and at dawn both come back in G major.
 *
 * There are two feels on one tempo: a bass walking in quarters under brushes
 * (the verses), and the same bass walking twice as fast under a ride cymbal
 * (the choruses, the solos, ON AIR). Names ending in "up" are voicings for
 * the horns, not chords of the song.
 */
const song: Song = {
  title: "Stay Tuned",
  bpm: 100,
  steps: 16,
  beat: 4,
  swing: 0.3,
  key: { tonic: 55, scale: [0, 2, 3, 5, 7, 9, 10] },
  chords: {
    Gm9: "F3 Bb3 D4 A4",
    Gm7: "F3 Bb3 D4 G4",
    Gm6: "E3 Bb3 D4 G4",
    "Gm11/Bb": "F3 C4 D4 G4",
    C13: "E3 Bb3 D4 A4",
    C9: "E3 Bb3 D4 G4",
    Dm9: "F3 A3 C4 E4",
    Ebmaj9: "G3 Bb3 D4 F4",
    Eb69: "G3 Bb3 C4 F4",
    F9: "Eb3 A3 C4 G4",
    F13: "Eb3 A3 D4 G4",
    "F9/A": "Eb3 G3 C4 F4",
    F9sus: "Eb3 Bb3 C4 G4",
    "Bb6/D": "F3 Bb3 D4 G4",
    Bb69: "F3 C4 D4 G4",
    Cm9: "Eb3 Bb3 D4 G4",
    Cm7: "Eb3 Bb3 C4 G4",
    Abmaj9: "G3 Bb3 C4 Eb4",
    Am7b5: "G3 C4 Eb4 A4",
    D9sus: "G3 C4 E4 A4",
    D7b9: "F#3 C4 Eb4 A4",
    "D7#9": "F#3 C4 D4 F4",
    D7alt: "F#3 C4 F4 Bb4",
    G7alt: "F3 B3 Eb4 Bb4",
    "G7alt/B": "F3 B3 Eb4 G4",
    "A7b9/C#": "G3 Bb3 E4 A4",
    Ab13: "F#3 C4 F4 Bb4",
    // the sun up
    Cmaj9: "E3 B3 D4 G4",
    "D/C": "F#3 A3 D4 A4",
    Bm7: "F#3 B3 D4 A4",
    Em7: "G3 B3 D4 G4",
    Am9: "G3 C4 E4 B4",
    D9: "F#3 C4 E4 A4",
    G: "G3 B3 D4 G4",
    Gadd9: "G3 B3 D4 A4",
    G69: "E3 B3 D4 A4",
    // the horns
    "Gm up": "F4 Bb4 D5",
    "C up": "E4 Bb4 D5",
    "F up": "Eb4 A4 C5",
    "Eb up": "F4 Bb4 D5",
    "Ab up": "Gb4 C5 F5",
    "D up": "F#4 C5 F5",
    "Db up": "F4 B4 Eb5",
    "Cm up": "Eb4 G4 D5",
    "G up": "G4 B4 E5",
  },
  echo: { steps: 3, feedback: 0.3, tone: 2800 },
  reverb: { secs: 1.1, tone: 4800 },
  gain: 0.8,
  tracks: {
    kick: { i: "kick", v: 0.5, drum: true },
    kick2: { i: "kickTight", v: 0.6, drum: true },
    snare: { i: "snare", v: 0.5, drum: true, rev: 0.16 },
    soft: { i: "snareSoft", v: 0.55, drum: true, rev: 0.16 },
    rim: { i: "rim", v: 0.7, drum: true, rev: 0.25, pan: 0.25 },
    snap: { i: "clap", v: 0.3, drum: true, rev: 0.3, pan: -0.3 },
    tap: { i: "brush", v: 0.42, drum: true, pan: 0.22 },
    sweep: { i: "brush", v: 0.28, drum: true, n: 72, pan: -0.3 },
    hat: { i: "hat", v: 0.62, drum: true, pan: 0.42 },
    open: { i: "hatOpen", v: 0.34, drum: true, pan: 0.42 },
    ride: { i: "ride", v: 0.2, drum: true, pan: -0.45 },
    crash: { i: "crash", v: 0.45, drum: true, pan: -0.15, rev: 0.1 },
    tom: { i: "tom", v: 0.5, drum: true, n: 48, rev: 0.18 },
    bass: { i: "upright", v: 0.46 },
    sub: { i: "sub", v: 0.24 },
    keys: { i: "epiano", v: 0.28, pan: 0.38, rev: 0.14 },
    organ: { i: "organ", v: 0.15, pan: -0.25, rev: 0.2 },
    vibes: { i: "vibes", v: 0.6, pan: -0.35, echo: 0.2, rev: 0.25 },
    brass: { i: "brass", v: 0.3, pan: -0.38, rev: 0.2 },
    horn: { i: "brass", v: 0.32, pan: 0.34, rev: 0.24 },
    lead: { i: "tenor", v: 0.72, echo: 0.16, rev: 0.2 },
    call: { i: "square", v: 0.72, pan: 0.2, echo: 0.3, rev: 0.3 },
    shout: { i: "brass", v: 0.58, pan: -0.06, echo: 0.1, rev: 0.22 },
    flute: { i: "flute", v: 0.24, pan: -0.3, echo: 0.25, rev: 0.3 },
    arp: { i: "pulse", v: 0.14, pan: 0.5, echo: 0.3 },
    sideA: { i: "epiano", v: 0.5, pan: -0.7, rev: 0.12 },
    sideB: { i: "vibes", v: 0.56, pan: 0.7, rev: 0.12 },
    air: { i: "static", v: 0.1, drum: true, pan: 0.5, rev: 0.2 },
    riser: { i: "riser", v: 0.34, drum: true, rev: 0.2 },
    // kept back for the dawn
    sky: { i: "strings", v: 0.22, rev: 0.35 },
    high: { i: "strings", v: 0.26, pan: 0.25, rev: 0.35 },
    choir: { i: "choir", v: 0.22, rev: 0.35 },
    bell: { i: "bell", v: 0.3, pan: 0.5, echo: 0.35, rev: 0.3, ring: true },
    timp: { i: "timpani", v: 0.6, rev: 0.25, ring: true },
    // layers that arrive as the clock moves on, one for every hour
    second: { i: "organ", v: 0.24, pan: -0.5, echo: 0.15, rev: 0.25, from: 0.15 },
    conga: { i: "tom", v: 0.24, drum: true, n: 53, pan: 0.45, rev: 0.15, from: 0.33 },
    under: { i: "brass", v: 0.27, pan: 0.5, rev: 0.25, from: 0.5 },
    spark: { i: "pulse", v: 0.12, pan: -0.6, echo: 0.3, from: 0.7 },
    glow: { i: "choir", v: 0.15, rev: 0.4, from: 0.88 },
  },

  sections: {
    // ── at the plunger: the call sign, broken off before its last note ──
    ready: {
      bars: 8,
      chords: "C13 | Gm9 | C13 | Gm9 | Ebmaj9 | Dm9 | Abmaj9 | D7alt",
      parts: {
        air: "x............... (................)7",
        snap: "....x.......x...",
        rim: "(................)4 (..x..x....x..x..)3 x.x.x.x.x.x.xxxx",
        hat: "(..o...o...o...o.)4 (..o.x.o...o.x.o.)2 o.o.x.o.o.o.x.oo x.o.x.o.x.xxxxxx",
        kick: "(x...............)4 (x......x..x.....)3 x..x..x..x..x.x.",
        bass: `C2:4 r:2 ?C2:1 D2 E2:2 G2 r:4 | G1:4 r:2 ?G1:1 Bb1 C2:2 D2 r:4
          | C2:4 r:2 ?C2:1 D2 E2:2 G2 Bb2:3 A2:1 | G1:4 r:2 ?G1:1 Bb1 C2:2 D2 F2:3 D2:1
          | Eb2:4 r:2 ?Eb2:1 F2 G2:2 Bb2 r:4 | D2:4 r:2 ?D2:1 E2 F2:2 A2 r:4
          | Ab1:4 r:2 ?Ab1:1 Bb1 C2:2 Eb2 r:4 | D2:2 r D2 r C2 r A1 F#1`,
        keys: "@......x--....... ......x---x-....",
        organ: "r:16 | r:16 | r:16 | r:16 | v50 [Ebmaj9]:16 | v60 [Dm9]:16 | v80 [Abmaj9]:16 | v100 [D7alt]:16",
        vibes: "r:16 | r:6 D5:2 F5:3 r:5 | r:16 | r:6 D5:2 F5:3 r:5 | r:16 | r:6 D5:2 F5:3 A5:5 | r:6 Eb5:2 G5:3 Bb5:5 | F#5:2 A5 C6 Eb6 r:8",
      },
    },

    // ── the groove, and the call sign on the vibes ──
    rooftop: {
      bars: 4,
      v: 0.92,
      chords: "Gm9 | C13 | Gm9 | C13",
      parts: {
        crash: "x............... (................)3",
        air: "x............... (................)3",
        kick: "x......x..x..... x......x..x...x. x......x..x..... x..x...x..x.x...",
        rim: "(....x.......x...)3 ....x..x..x.x..x",
        tap: "(x...x..xx...x..x)3 x...x..xx.x.xxxx",
        sweep: "x...x...x...x...",
        hat: "....x.......x...",
        bass: `G1:4 r:2 ?G1:1 Bb1 C2:2 D2 F2:3 D2:1 | C2:4 r:2 ?C2:1 D2 E2:2 G2 Bb2:3 A2:1
          | G2:3 D2:1 r:2 ?G1:1 Bb1 C2:2 C#2 D2:3 F2:1 | C2:4 r:2 ?C2:1 E2 G2:2 E2 C2 A1`,
        keys: "@......x--..x--.. ...x--....x---..",
        vibes: "r:6 D5:2 F5:3 G5:5 | E5:6 r:10 | r:6 D5:2 F5:3 Bb5:5 | A5:4 G5:2 E5:4 r:6",
        brass: "r:16 | r:10 v70 [C up]:1 r:2 [C up]:3 | r:16 | r:10 [C up]:1 r:2 [C up]:3",
      },
    },

    // ── A: the call sign, low and late ──
    verse: {
      bars: 8,
      v: 0.88,
      chords: "Gm9 | C13 | Dm9 | Ebmaj9 | Gm11/Bb | C9 | Am7b5 D7b9 | Gm6",
      parts: {
        kick: "x......x..x..... x......x..x...x. x......x..x..... x..x...x..x..x.. x......x..x..... x......x..x...x. x......x..x..... x..x...x..x.x...",
        rim: "(....x.......x...)3 ....x.......x..o (....x.......x...)3 ....x..x..x.x...",
        tap: "(x...x..xx...x..x)3 x...x..xx..xx.xx (x...x..xx...x..x)3 x...x..xx.x.xxxx",
        sweep: "x...x...x...x...",
        hat: "....x.......x...",
        bass: `G1:3 ?G1:1 Bb1:4 D2:3 ?D2:1 C#2:4 | C2:3 ?C2:1 E2:4 G2:2 r:1 E2 C2:2 Eb2
          | D2:3 ?A1:1 F2:4 A2:3 ?F2:1 D2:4 | Eb2:3 ?Eb2:1 G2:4 Bb2:2 r:1 G2 F2:2 C2
          | Bb1:3 ?Bb1:1 D2:4 G2:3 ?D2:1 B1:4 | C2:3 ?C2:1 G2:4 Bb2:2 r:1 A2 G2:2 Bb1
          | A1:3 ?A1:1 C2:4 D2:3 ?D2:1 F#2:4 | G2:4 r:2 F2:1 E2 D2:2 Bb1 C2 D2`,
        keys: "@x--...x--....... ......x--..x--.. x--...x---...... ..x-......x-x---",
        lead: `r:6 /D4:2 F4:3 G4:5~ | =E4:7~ r:3 C4:2 D4 E4 | F4:3 A4 C5:5~ A4:3 r:2 | Bb4:6~ r:10
          | r:6 /G4:2 Bb4:3 D5:5~ | =C5:7~ r:3 Bb4 G4 | A4:3 G4 A4:2 F#4:6~ r:2 | D4:6~ r:8 D5:2`,
        vibes: `r:16 | r:16 | r:16 | r:6 D5:1 F5 G5:2 Bb5 A5:4
          | r:16 | r:16 | r:16 | r:6 G5:1 E5 D5:2 Bb4 r:4`,
        second: `r:8 D5:8 | r:16 | E5:12 C5:4 | r:16 | r:8 F5:8 | r:16 | Eb5:8 C5 | r:16`,
        conga: "..o.h..m..o.h.m.",
        spark: "@..a...a.....a...",
        glow: "@x---------------",
      },
    },

    // ── B: the show in full flight. The bass doubles its pace ──
    chorus: {
      bars: 8,
      chords: "Eb69 | F9 | Bb6/D | Gm7 | Eb69 | F9 | Cm7 D7b9 | Gm9 Ab13",
      parts: {
        crash: "x............... (................)7",
        kick: "(x......x.....x..)3 x..x...x...x.x.. (x......x.....x..)3 x......x..x.x.x.",
        soft: "(....x..o.o..x..o)3 ....x..o.o..x.oo (....x..o.o..x..o)3 ....x..o..x.xxxX",
        ride: "x.xxx.xxx.xxx.xx",
        hat: "..x...x...x...x.",
        bass: `Eb2:2 G2 Bb2 C3 Bb2 G2 F2 E2 | F2:2 A2 C3 D3 Eb3 C3 A2 Eb2 | D2:2 F2 G2 Bb2 C3 Bb2 A2 F#2 | G2:2 F2 D2 Bb1 G1 Bb1 C2 D2
          | Eb2:2 Bb2 G2 Eb2 F2 G2 Bb2 E2 | F2:2 G2 A2 C3 A2 F2 Eb2 C#2 | C2:2 Eb2 G2 C#2 D2 F#2 A2 Ab2 | G2:2 Bb2 D3 Bb2 Ab2 F#2 Eb2 Ab1`,
        keys: "@...x--..x-...... x--..x........x. ...x--..x-...... ..x-..x-........",
        organ: "@x---------------",
        brass: `r:16 | ![F up]:2 r:1 [F up] r:12 | r:16 | ![Gm up]:2 r:1 [Gm up] r:12
          | r:16 | ![F up]:2 r:1 [F up] r:12 | r:16 | r:8 ![Ab up]:1 r:2 [Ab up]:1 r:2 [Ab up]:2`,
        lead: `!Eb5:3 D5:1 r:2 Bb4 G4:6~ r:2 | r:4 A4:2 C5:6~ A4:2 C5 | !D5:3 C5:1 r:2 Bb4 F4:6~ r:2 | r:4 G4:2 Bb4:5~ r:1 Bb4:2 D5
          | !Eb5:3 D5:1 r:2 Bb4 D5:6~ r:2 | r:4 D5:2 F5:5~ r:1 D5:2 C5 | Bb4:3 G4:1 r:2 C5 A4:3 G4:1 F#4:4 | G4:8~ r`,
        vibes: `r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:4 D5:1 F5 G5 Bb5 r:8`,
        under: `G3:10 Bb3:6 | A3:12 C4:4 | D4:10 C4:6 | Bb3:8 D4 | C4:10 Bb3:6 | A3:10 C4:6 | Eb4:8 C4 | Bb3:8 C4`,
        conga: "..o.h..m..o.hmm.",
        spark: "@..a...a.....a...",
        glow: "@x---------------",
      },
    },

    // ── A again, looser, with the station's neighbours listening in ──
    verse2: {
      bars: 8,
      v: 0.94,
      chords: "Gm9 | C13 | Dm9 | Ebmaj9 | Gm7 | Abmaj9 | D9sus D7b9 | Gm9 G7alt",
      parts: {
        kick: "x......x..x..x.. x......x..x...x. x......x..x..x.. x..x...x...x..x. x......x..x..x.. x......x..x...x. x......x..x..... x..x..x..x......",
        soft: "(....x..o.o..x...)3 ....x..o.o..x.oo (....x..o.o..x...)3 ....x.....x.x...",
        rim: "(..o..o....o..o..)7 ..o..o..........",
        tap: "(x...x..xx...x..x)7 x...x..x........",
        hat: "(..o.x.o...o.x.o.)7 ..o.x...........",
        bass: `G1:3 G1:1 D2:4 F2:3 D2:1 Bb1:2 B1 | C2:3 C2:1 G2:4 Bb2:2 G2 E2 C#2 | D2:3 D2:1 A2:4 C3:3 A2:1 F2:2 E2 | Eb2:2 G2 Bb2 D3 C3 Bb2 G2 F#2
          | G2:3 G2:1 F2:4 D2:3 Bb1:1 G1:2 A1 | Ab1:3 Ab1:1 C2:4 Eb2:3 G2:1 Eb2:2 C2 | D2:3 D2:1 G2:4 F#2:3 D2:1 A2:2 F#2 | G2:2 F2 D2 Bb1 G1 B1 Eb2 B1`,
        keys: "@..x-...x--..x--. x--..x--....x--. ..x-...x--..x--. ......x-x--.x---",
        organ: "v60 [Gm9]:16 | [C13]:16 | [Dm9]:16 | [Ebmaj9]:16 | v80 [Gm7]:16 | [Abmaj9]:16 | [D9sus]:8 [D7b9] | [Gm9]:8 [G7alt]",
        lead: `r:6 /D4:2 F4:3 G4:2 Bb4:3 | =A4:3 G4:1 E4:6~ r | r:2 F4 A4:3 C5:1 E5:5~ C5:3 | D5:3 C5:1 Bb4:6~ r
          | r:6 /G4:2 Bb4:3 D5:2 F5:3 | =Eb5:3 D5:1 C5:6~ r | r:2 A4:1 Bb4 C5:2 A4 F#4:3 Eb4 D4:2 | =G4:7~ r:9`,
        brass: `r:16 | r:10 v80 [C up]:1 r:2 [C up]:3 | r:16 | r:10 [Eb up]:1 r:2 [Eb up]:3
          | r:16 | r:10 [Cm up]:1 r:2 [Cm up]:3 | r:16 | r:16`,
        vibes: `r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:8 B4:1 Eb5 F5 G5 Bb5:4`,
        second: `r:8 D5:8 | r:16 | r:16 | F5:8 G5 | r:16 | r:16 | E5:8 Eb5 | D5:8 r`,
        conga: "(..o.h..m..o.h.m.)7 ..o.h...........",
        under: `r:16 | Bb3:10 G3:6 | C4:12 A3:4 | Bb3:8 D4 | r:16 | C4:10 Eb4:6 | r:16 | r:16`,
        spark: "@..a...a.....a...",
        glow: "@x---------------",
      },
    },

    // ── C: a caller on the line, and the host's reply ──
    caller: {
      bars: 8,
      v: 0.74,
      chords: "Cm9 | F9/A | Bb69 | Gm9 | Ebmaj9 | Dm9 | Cm7 | F9sus",
      parts: {
        air: "x............... ................",
        sweep: "x...x...x...x...",
        hat: "(....o.......o...)7 ....o...........",
        rim: "(............x...)7 ................",
        kick: "(x...............)7 x...............",
        bass: `C2:10 r:2 G1 Bb1 | A1:10 r:2 C2 A1 | Bb1:10 r:2 F2 A1 | G1:10 r:2 D2 F2
          | Eb2:10 r:2 Bb1 Eb2 | D2:10 r:2 A1 C#2 | C2:10 r:2 G1 C2 | F1:10 r:2 C2 B1`,
        keys: "@x-----------x---",
        call: `/C5:7~ r:5 Bb4:4 | A4:7~ r:5 F4:4 | Bb4:3 D5 C5:2 Bb4:4 r | G4:10~ r:6
          | r:16 | r:16 | /Eb5:6~ D5:2 C5:4 Bb4 | C5:10~ r:6`,
        lead: `r:16 | r:16 | r:16 | r:16 | r:4 G4:2 Bb4:6~ F4:4 | A4:3 F4 E4:2 D4:4~ r | r:16 | r:16`,
        vibes: `r:16 | r:8 C5:1 Eb5 G5:2 r:4 | r:16 | r:11 F5:1 G5 Bb5:3 | r:16 | r:12 E5:1 A5 C6:2 | r:16 | r:10 G5:1 Bb5 C6 Eb6 r:2`,
        glow: "@x---------------",
      },
    },

    // ── D: the transmitter warming up. Each call reaches one note further ──
    transmitter: {
      bars: 8,
      v: 0.92,
      chords: "Cm9 | Dm9 | Ebmaj9 | F9 | Gm7 | Abmaj9 | F9sus | D7b9",
      parts: {
        kick: "(x...x...x...x...)6 x...x...x...x.x. x...............",
        soft: "(................)2 (....o.......o...)2 (....x..o....x..o)2 ....x...x.x.xoxo X...........ooxX",
        rim: "(..x..x...x..x...)4 (................)4",
        hat: "(..o...o...o...o.)2 (..x...x...x...x.)2 (x.xxx.xxx.xxx.xx)2 xxxxxxxxxxxxxxxx ................",
        tom: "(................)7 ....h.h.m.m.l.l.",
        riser: "(................)7 ....x...........",
        crash: "(................)4 x............... (................)2 X...............",
        bass: `C2:3 C2 C2:2 G2:3 C2 C2:2 | D2:3 D2 D2:2 A2:3 D2 D2:2 | Eb2:3 Eb2 Eb2:2 Bb2:3 Eb2 Eb2:2 | F2:3 F2 F2:2 C3 A2 F2 F#2
          | G2:3 G2 G2:2 D3:3 G2 G2:2 | Ab2:3 Ab2 Ab2:2 Eb3:3 Ab2 Ab2:2 | F2:3 F2 F2:2 C3:3 F2 F2:2 | !D2:4 r:4 F#2:2 A2 C3 D3`,
        vibes: "@4.56.74.56.74.56",
        arp: "@a-.a-.a.a-.a-.a.",
        organ: "v30 [Cm9]:16 | v45 [Dm9]:16 | v60 [Ebmaj9]:16 | v75 [F9]:16 | v90 [Gm7]:16 | v100 [Abmaj9]:16 | v120 [F9sus]:16 | [D7b9]:12 r:4",
        brass: `r:16 | r:16 | r:16 | r:8 ![F up]:1 r:2 [F up]:1 r:4
          | v70 [Gm up]:3 [Gm up] [Gm up]:2 r:8 | v85 [Cm up]:3 [Cm up] [Cm up]:2 r:8 | v60 [F up]:8 v80 [F up] | v100 ![F#4 C5 Eb5]:10 r:6`,
        lead: `v85 Eb4:3 G4 Bb4:6~ G4:4 | v80 F4:2 A4 C5 E5:6~ C5:4 | v95 Eb4:2 G4 Bb4 D5 F5:6~ D5:2 | v110 Eb5:4~ C5:2 A4 r:8
          | v100 /D5:3 Bb4 G4:4 Bb4:2 D5:4 | Eb5:6~ D5:2 C5:4 Bb4 | C5:2 D5 F5:3 D5:1 F5:2 G5:6~ | =F#5:10~ r:6`,
        conga: "(..o.h..m..o.hmm.)7 ................",
        glow: "@x---------------",
      },
    },

    // ── B with the horns in harmony ──
    chorus2: {
      bars: 8,
      v: 1.03,
      chords: "Eb69 | F9 | Bb6/D | Gm7 G7alt | Cm7 | F9 | Ebmaj9 D7b9 | Gm7",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x......x.....x..)3 x..x...x...x.x.. (x......x.....x..)3 x......x........",
        snare: "(....x..o.o..x..o)3 ....x..o.o..x.oo (....x..o.o..x..o)3 ....x..oX.......",
        ride: "(x.xxx.xxx.xxx.xx)7 x.xxx.xxx.......",
        open: "(..x...x...x...x.)7 ..x...x.........",
        bass: `Eb2:2 G2 Bb2 C3 Bb2 G2 F2 E2 | F2:2 C3 A2 F2 Eb3 C3 A2 Eb2 | D2:2 F2 Bb2 D3 C3 Bb2 A2 F#2 | G2:2 D2 Bb1 G1 B1 Eb2 F2 B1
          | C2:2 Eb2 G2 Bb2 C3 Bb2 G2 E2 | F2:2 A2 C3 A2 F2 Eb2 C2 E2 | Eb2:2 G2 Bb2 Eb2 D2 F#2 A2 Ab2 | G2:2 D2 Bb1 A1 G1:4 r`,
        keys: "@...x--..x-...... x--..x........x. ...x--..x-...... ..x-..x-........",
        organ: "@x---------------",
        brass: `r:16 | ![F up]:2 r:1 [F up] r:12 | r:16 | ![Gm up]:2 r:1 [Gm up] r:12
          | r:16 | ![F up]:2 r:1 [F up] r:12 | r:16 | ![Gm up]:2 r:4 [Gm up]:2 r:8`,
        lead: `!Eb5:3 D5:1 r:2 Bb4 G4:6~ r:2 | r:4 A4:2 C5:6~ A4:2 C5 | !D5:3 C5:1 r:2 Bb4 F4:6~ r:2 | r:4 G4:2 Bb4:3 D5:2 Bb4:1 G4:2 Bb4
          | !Eb5:3 D5:1 r:2 Bb4 D5:6~ r:2 | r:4 D5:2 F5:3 G5:2 F5:1 D5:2 C5 | Bb4:3 G4:1 r:2 Bb4 A4:3 G4:1 F#4:4 | G4:8~ r`,
        horn: `Bb4:3 Bb4:1 r:2 G4 Eb4:6 r:2 | r:4 F4:2 A4:6 F4:2 A4 | Bb4:3 G4:1 r:2 F4 D4:6 r:2 | r:4 D4:2 F4:3 Bb4:2 F4:1 Eb4:2 F4
          | C5:3 Bb4:1 r:2 G4 Bb4:6 r:2 | r:4 A4:2 C5:3 C5:2 C5:1 A4:2 A4 | G4:3 Eb4:1 r:2 F4 F#4:3 Eb4:1 C4:4 | D4:8 r`,
        vibes: `r:10 C6:2 Bb5 G5 | r:16 | r:10 C6:2 Bb5 F5 | r:16 | r:10 G5:2 Bb5 C6 | r:16 | r:16 | r:16`,
        under: `G3:10 Bb3:6 | A3:12 C4:4 | D4:10 C4:6 | Bb3:8 B3 | C4:10 Eb4:6 | A3:10 C4:6 | Bb3:8 C4 | Bb3:8 r`,
        conga: "(..o.h..m..o.hmm.)7 ..o.h...........",
        spark: "@..a...a.....a...",
        glow: "@x---------------",
      },
    },

    // ── the band drops out and leaves the bass player talking ──
    needle: {
      bars: 4,
      v: 1.2,
      chords: "Gm9 | Gm9 | C13 | D7alt",
      parts: {
        air: "x............... (................)3",
        snap: "....x.......x...",
        hat: "(..x...x...x...x.)3 ..x...x.........",
        tap: "(x..ox..ox..ox..o)3 x..ox..o........",
        kick: "(x...............)3 x...............",
        soft: "(................)3 ............xxxX",
        tom: "(................)3 ........h..m....",
        bass: `!G1:2 r:1 G1 Bb1 C2 C#2 D2 r:2 !F2:1 D2 C2 Bb1 G1 r | r:2 !G2:1 F2 D2:2 C#2:1 C2 Bb1:2 G1:1 r F1:2 F#1
          | !C2:2 r:1 C2 E2 G2 A2 Bb2 r:2 A2:1 G2 E2:2 D2:1 C#2 | !D2:3 F#2:1 A2:2 C3 Bb2:1 A2 F#2 Eb2 D2 C2 A1 F#1`,
        keys: "r:16 | r:12 [Gm9]:1 r:3 | r:16 | r:16",
        conga: "..o.h..m..o.h.m.",
      },
    },

    // ── E: two solos over the fast walk. The vibes first ──
    solo: {
      bars: 8,
      v: 0.95,
      chords: "Gm9 | C13 | Gm9 | C9 | Ebmaj9 | D7b9 | Gm7 | Dm9 G7alt",
      parts: {
        crash: "x............... (................)7",
        kick: "(x......x.....x..)3 x..x...x...x.x.. (x......x.....x..)3 x......x..x..x..",
        rim: "(....x..o....x...)3 ....x..x..x.x... (....x..o....x...)3 ....x..x..x.xxx.",
        ride: "x.xxx.xxx.xxx.xx",
        hat: "..x...x...x...x.",
        bass: `G1:2 Bb1 D2 F2 G2 F2 D2 B1 | C2:2 E2 G2 A2 Bb2 A2 G2 F#2 | G2:2 F2 D2 Bb1 A1 Bb1 D2 C#2 | C2:2 D2 E2 G2 C3 Bb2 G2 E2
          | Eb2:2 F2 G2 Bb2 D3 Bb2 G2 Eb2 | D2:2 F#2 A2 C3 Eb3 C3 A2 F#2 | G2:2 A2 Bb2 G2 F2 D2 Bb1 C#2 | D2:2 F2 A2 F2 G2 F2 Eb2 B1`,
        keys: "@...x-.....x--... ......x--......x --......x--..x-. ...x--...x--....",
        vibes: `r:2 D5:1 F5 G5:4 r D5:1 F5 G5 Bb5 | A5:3 G5:1 E5:2 r:6 E5:1 G5 A5 Bb5
          | D6:3 C6:1 Bb5:2 G5 r:4 D5:1 F5 A5 C6 | Bb5:2 A5:1 G5 E5:2 r C5:1 D5 E5 G5 A5 Bb5 C6 D6
          | F6:3 D6:1 Bb5:2 G5 r F5:1 G5 Bb5:2 D6 | C6:1 A5 F#5 Eb5 r:2 D5:1 F#5 A5:2 C6 Eb6 C6
          | D6:3 Bb5:1 G5:2 F5 r D5:1 F5 G5:2 Bb5 | A5:3 F5:1 E5:2 C5 B4:1 Eb5 F5 G5 Bb5:2 Ab5`,
        conga: "..o.h..m..o.h.m.",
        under: `r:16 | Bb3:16 | r:16 | Bb3:16 | G3:16 | C4:16 | r:16 | C4:8 B3`,
        glow: "@x---------------",
      },
    },
    // ... then the tenor, with the horns riffing behind it
    solo2: {
      bars: 8,
      chords: "Cm9 | Gm9 | Cm9 | Gm9 | Abmaj9 | Gm9 | Am7b5 | D7b9",
      parts: {
        crash: "x............... (................)7",
        kick: "(x......x.....x..)3 x..x...x...x.x.. (x......x.....x..)3 x......x..x.x.x.",
        snare: "(....x..o.o..x..o)3 ....x..o.o..x.oo (....x..o.o..x..o)3 ....x..o..x.xxxX",
        ride: "x.xxx.xxx.xxx.xx",
        open: "..x...x...x...x.",
        bass: `C2:2 Eb2 G2 Bb2 C3 Bb2 G2 Ab2 | G2:2 D2 Bb1 D2 G1 A1 Bb1 B1 | C2:2 D2 Eb2 G2 Bb2 G2 Eb2 Ab1 | G1:2 Bb1 D2 G2 F2 D2 Bb1 A1
          | Ab1:2 C2 Eb2 G2 Bb2 G2 Eb2 Ab2 | G2:2 F2 D2 Bb1 G1 D2 C2 Bb1 | A1:2 C2 Eb2 G2 A2 G2 Eb2 C2 | D2:2 Eb2 F#2 A2 C3 A2 F#2 D2`,
        keys: "@...x-.....x--... ......x--......x --......x--..x-. ...x--...x--....",
        organ: "@x---------------",
        brass: `r:16 | r:8 v80 [Gm up]:1 r:2 [Gm up]:2 r:3 | r:16 | v80 [Gm up]:1 r:2 [Gm up]:1 r:12
          | r:16 | r:12 [Gm up]:1 r:3 | [Cm up]:3 [Cm up] [Cm up]:2 r:8 | v70 [D up]:8 v95 [D up]`,
        lead: `/G5:5~ r:1 Eb5 F5 G5 F5 Eb5 D5 C5:2 Bb4 | D5:2 Bb4:1 C5 D5:4~ r G4:2 Bb4 | C5:1 D5 Eb5 G5 F5:2 Eb5 D5:1 C5 Bb4 G4 C5:4~ | r:4 D5:1 F5 G5 Bb5 =A5:2 G5 F5 D5
          | /Eb5:6~ C5:2 G5:3 F5:1 Eb5:2 C5 | D5:3 F5:1 D5:2 Bb4 G4:6~ r:2 | r:2 A4:1 C5 Eb5 G5 F5 Eb5 C5:2 A4 Eb5 C5 | F#4:1 A4 C5 Eb5 F#5 A5 G5 F#5 Eb5:2 C5 D5:4~`,
        conga: "..o.h..m..o.hmm.",
        spark: "@..a...a.....a...",
        glow: "@x---------------",
      },
    },

    // ── the last show: the tune goes over the top and a flute goes round it ──
    chorus3: {
      bars: 8,
      v: 1.08,
      chords: "Eb69 | F9 | Bb6/D | Gm7 G7alt | Cm7 | F13 | Eb69 D7b9 | Gm7 C9",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x......x.....x..)3 x..x...x...x.x.. (x......x.....x..)3 x......x..x.....",
        snare: "(....x..o.o..x..o)3 ....x..o.o..x.oo (....x..o.o..x..o)3 ....x..o.o..x.xX",
        ride: "x.xxx.xxx.xxx.xx",
        open: "..x...x...x...x.",
        tom: "(................)3 ..........h..m.l (................)4",
        bass: `Eb2:2 G2 Bb2 C3 Bb2 G2 F2 E2 | F2:2 A2 C3 D3 Eb3 C3 A2 Eb2 | D2:2 F2 Bb2 D3 C3 Bb2 A2 F#2 | G2:2 F2 D2 G1 B1 Eb2 F2 B1
          | C2:2 Eb2 G2 Bb2 C3 Bb2 G2 E2 | F2:2 G2 A2 C3 D3 C3 A2 E2 | Eb2:2 G2 Bb2 Eb2 D2 F#2 A2 Ab2 | G2:2 Bb2 D3 G2 C3 Bb2 G2 E2`,
        keys: "@...x--..x-...... x--..x........x. ...x--..x-...... ..x-..x-........",
        organ: "@x---------------",
        brass: `r:16 | ![F up]:2 r:1 [F up] r:12 | r:16 | ![Gm up]:2 r:1 [Gm up] r:12
          | ![Cm up]:3 r:1 [Cm up]:4 r:8 | ![F up]:2 r:1 [F up] r:12 | r:16 | ![Gm up]:1 r:2 [Gm up]:1 r:4 ![C up]:1 r:2 [C up]:3 r:2`,
        lead: `!Eb5:3 D5:1 r:2 Bb4 G4:6~ r:2 | r:4 A4:2 C5:6~ A4:2 C5 | !D5:3 C5:1 r:2 Bb4 F4:6~ r:2 | r:4 G4:2 Bb4:5~ r:1 Bb4:2 D5
          | !Eb5:3 F5:1 r:2 G5 Bb5:6~ r:2 | r:4 G5:2 A5:5~ r:1 F5:2 D5 | Eb5:3 D5:1 r:2 Bb4 A4:3 C5:1 F#5:4 | G5:8~ r`,
        horn: `Bb4:3 Bb4:1 r:2 G4 Eb4:6 r:2 | r:4 F4:2 A4:6 F4:2 A4 | Bb4:3 G4:1 r:2 F4 D4:6 r:2 | r:4 D4:2 G4:5 r:1 F4:2 Bb4
          | G4:3 Bb4:1 r:2 Bb4 D5:6 r:2 | r:4 D5:2 C5:5 r:1 A4:2 A4 | G4:3 F4:1 r:2 F4 F#4:3 Eb4:1 C5:4 | Bb4:8 r`,
        flute: `r:8 Bb5:2 C6 D6:4 | C6:6 A5:2 G5:4 A5 | r:8 Bb5:2 C6 D6:4 | D6:6 Bb5:2 G5:4 F5
          | r:8 D6:2 Eb6 F6:4 | D6:6 C6:2 A5:4 C6 | Bb5:8 C6:4 A5 | Bb5:4 D6:2 F6 E6:8~`,
        under: `G3:10 Bb3:6 | A3:12 C4:4 | D4:10 C4:6 | Bb3:8 B3 | C4:10 Eb4:6 | A3:10 C4:6 | Bb3:8 C4 | Bb3:16`,
        conga: "..o.h..m..o.hmm.",
        spark: "@a-.a-.a-a-.a-.a-",
        glow: "@x---------------",
      },
    },

    // ── the call sign twice more, and back round to the roof ──
    signoff: {
      bars: 4,
      v: 0.84,
      chords: "Ebmaj9 | C13 | Abmaj9 | D7b9",
      parts: {
        kick: "x......x..x..... x......x..x...x. x......x..x..... x...............",
        rim: "(....x.......x...)3 ....x...........",
        tap: "(x...x..xx...x..x)3 x...x..x........",
        sweep: "(x...x...x...x...)3 x...x...x.......",
        hat: "(....x.......x...)3 ....x...........",
        soft: "(................)3 ..........ooxxoX",
        bass: `Eb2:3 ?Eb2:1 G2:4 Bb2:3 ?G2:1 F2:2 C#2 | C2:3 ?C2:1 E2:4 G2:3 ?E2:1 C2:2 A1
          | Ab1:3 ?Ab1:1 C2:4 Eb2:3 ?C2:1 Bb1:2 C#2 | D2:4 r A1:2 C2 D2 F#1`,
        keys: "@x--...x--....... ......x--..x--.. x--...x---...... x---............",
        organ: "v70 [Ebmaj9]:16 | [C13]:16 | [Abmaj9]:16 | [D7b9]:12 r:4",
        lead: "r:6 /D4:2 F4:3 G4:5~ | =E4:8~ r | r:6 /Eb4:2 G4:3 Bb4:5~ | =A4:8~ r",
        vibes: "r:16 | r:8 E5:1 G5 Bb5:2 A5:4 | r:16 | r:8 F#5:1 A5 C6 Eb6 D6:4",
        conga: "(..o.h..m..o.h.m.)3 ..o.h...........",
        glow: "@x---------------",
      },
    },

    // ── REQUEST SHOW: side A in the left ear, side B in the right, and the
    // floor coming up by a semitone in every bar ──
    cue: {
      bars: 8,
      bpm: 108,
      chords: "Gm7 | Abmaj9 | Am7b5 | Bb69 | G7alt/B | Cm7 | A7b9/C# | D7alt",
      parts: {
        kick2: "(x......x...x....)7 x...x...x.x.x.x.",
        rim: "x...x...x...x...",
        hat: "xoxoxoxoxoxoxoxo",
        snap: "....x.......x...",
        soft: "(................)3 ............ooxx (................)3 ....o.o.xoxoxxxX",
        tom: "(......l.......m.)7 ......l...m.h.h.",
        bass: `G1:3 r:1 G2 r:3 G1:2 r D2 G1 | Ab1:3 r:1 Ab2 r:3 Ab1:2 r Eb2 Ab1 | A1:3 r:1 A2 r:3 A1:2 r Eb2 A1 | Bb1:3 r:1 Bb2 r:3 Bb1:2 r F2 Bb1
          | B1:3 r:1 B2 r:3 B1:2 r F2 B1 | C2:3 r:1 C3 r:3 C2:2 r G2 C2 | C#2:3 r:1 C#3 r:3 C#2:2 r G2 C#2 | D2:2 r D2 r D2 C2 A1 F#1`,
        organ: "v50 [Gm7]:16 | v60 [Abmaj9]:16 | v70 [Am7b5]:16 | v80 [Bb69]:16 | v95 [G7alt/B]:16 | v110 [Cm7]:16 | v125 [A7b9/C#]:16 | v140 [D7alt]:16",
        sideA: `G4:1 Bb4 D5 r F5:2 D5 r:8 | Ab4:1 C5 Eb5 r G5:2 Eb5 r:8 | A4:1 C5 Eb5 r G5:2 Eb5 r:8 | Bb4:1 D5 F5 r G5:2 F5 r:8
          | B4:1 Eb5 F5 r G5:2 F5 r:8 | C5:1 Eb5 G5 r Bb5:2 G5 r:8 | C#5:1 E5 G5 r Bb5:2 G5 r:8 | D5:1 F#5 Bb5 r C6:2 Bb5 r:8`,
        sideB: `r:8 G4:1 Bb4 D5 r G5:2 F5 | r:8 Bb4:1 C5 Eb5 r Ab5:2 G5 | r:8 C5:1 Eb5 G5 r A5:2 G5 | r:8 D5:1 F5 G5 r Bb5:2 G5
          | r:8 Eb5:1 F5 G5 r Bb5:2 G5 | r:8 D5:1 G5 Bb5 r C6:2 Bb5 | r:8 E5:1 G5 A5 r C#6:2 Bb5 | r:8 F#5:1 Bb5 C6 r Eb6:2 D6`,
        brass: "r:16 | r:16 | r:16 | r:16 | v40 [F4 B4 Eb5]:16 | v55 [Cm up]:16 | v70 [G4 C#5 E5]:16 | v90 [C5 F5 Ab5]:12 r:4",
      },
    },

    // ── ON AIR: the whole band. The call sign, shouted in fourths ──
    onair: {
      bars: 8,
      bpm: 112,
      swing: 0.28,
      chords: "Gm9 | C13 | Gm9 | C13 | Ebmaj9 | F13 | Gm9 | D7#9",
      parts: {
        crash: "x............... (................)3 x............... (................)2 X.....X.........",
        kick: "(x..x...x...x..x.)3 x..x...x...x.x.. (x..x...x...x..x.)3 x..x..x.........",
        snare: "(....X..o.o..X..o)3 ....X..o.o..X.xx (....X..o.o..X..o)3 X..X..X.xoxxxxxX",
        ride: "(x.xxx.xxx.xxx.xx)7 ................",
        open: "(..x...x...x...x.)7 ................",
        tom: "(................)3 ........h.h.m.l. (................)3 ........h.hm.ml.",
        bass: `G1:2 Bb1 D2 F2 G2 F2 D2 B1 | C2:2 E2 G2 Bb2 C3 Bb2 G2 F#2 | G2:2 D2 Bb1 D2 G1 Bb1 D2 C#2 | C2:2 D2 E2 G2 Bb2 G2 E2 D2
          | Eb2:2 G2 Bb2 D3 Eb3 D3 Bb2 E2 | F2:2 A2 C3 Eb3 D3 C3 A2 F#2 | G2:2 F2 D2 Bb1 G1 A1 Bb1 C#2 | !D2:2 r:1 D2 r:2 !D2 A1 C2 C#2 D2`,
        keys: "@...x--..x-...... x--..x........x. ...x--..x-...... ..x-..x-........",
        organ: "v130 [Gm9]:16 | [C13]:16 | [Gm9]:16 | [C13]:16 | [Ebmaj9]:16 | [F13]:16 | [Gm9]:16 | [D7#9]:2 r:14",
        shout: `!D5:2 r:1 F5:2 r:1 !G5:4~ r:2 F5:1 G5 D5:2 | E5:6~ r:2 C5 D5 E5 r | !G5:2 r:1 F5:2 r:1 !D5:4~ r:2 Bb4:1 D5 F5:2 | E5:3 D5:1 C5:2 r Bb4:1 C5 D5 E5 G5:4
          | !G5:6~ F5:2 D5:4 Bb4 | !F5:6~ Eb5:2 D5:4 A4 | !Bb4:2 D5 F5 G5 r:1 F5:2 D5:1 Bb4:2 G4 | !F5:2 r:1 F5 r:2 !F#5 r:8`,
        horn: `!A4:2 r:1 C5:2 r:1 !D5:4~ r:2 C5:1 D5 A4:2 | G4:6~ r:2 G4 A4 Bb4 r | !D5:2 r:1 C5:2 r:1 !A4:4~ r:2 F4:1 A4 C5:2 | Bb4:3 A4:1 G4:2 r E4:1 G4 A4 Bb4 D5:4
          | !D5:6~ Bb4:2 Bb4:4 G4 | !C5:6~ A4:2 A4:4 C4 | !G4:2 Bb4 D5 D5 r:1 D5:2 A4:1 G4:2 D4 | !C5:2 r:1 C5 r:2 !C5 r:8`,
        lead: "r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:8 A4:1 C5 Eb5 F#5 A5:4\\",
        arp: "@a-.a-.a.a-.a-.a.",
      },
    },
    // ... and the show: the horns throw two bars, the tenor throws two back, then
    // nobody waits for anybody
    onair2: {
      bars: 8,
      bpm: 112,
      swing: 0.28,
      chords: "Eb69 | F9 | Bb6/D | Gm7 | Cm7 | F13 | Eb69 D7b9 | Gm7 D7alt",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x..x...x...x..x.)3 x..x...x...x.x.. (x..x...x...x..x.)3 x..x...x.x.x.x..",
        snare: "(....X..o.o..X..o)3 ....X..o.o..X.xx (....X..o.o..X..o)3 ....X..o..x.xxxX",
        ride: "x.xxx.xxx.xxx.xx",
        open: "..x...x...x...x.",
        tom: "(................)3 ..........h..m.l (................)4",
        bass: `Eb2:2 G2 Bb2 C3 Bb2 G2 F2 E2 | F2:2 A2 C3 D3 Eb3 C3 A2 Eb2 | D2:2 F2 G2 Bb2 C3 Bb2 A2 F#2 | G2:2 F2 D2 Bb1 G1 Bb1 D2 B1
          | C2:2 Eb2 G2 Bb2 C3 Bb2 G2 E2 | F2:2 G2 A2 C3 D3 C3 A2 E2 | Eb2:2 G2 Bb2 Eb2 D2 F#2 A2 Ab2 | G2:2 D2 Bb1 G1 D2 C2 A1 F#1`,
        keys: "@...x--..x-...... x--..x........x. ...x--..x-...... ..x-..x-........",
        organ: "v130 [Eb69]:16 | [F9]:16 | [Bb6/D]:16 | [Gm7]:16 | [Cm7]:16 | [F13]:16 | [Eb69]:8 [D7b9] | [Gm7]:8 [D7alt]",
        brass: `![Eb up]:1 r:15 | ![F up]:2 r:1 [F up] r:12 | ![Gm up]:1 r:15 | ![Gm up]:2 r:1 [Gm up] r:12
          | ![Cm up]:3 r:1 [Cm up]:4 r:8 | ![F up]:2 r:1 [F up] r:12 | r:16 | ![Gm up]:1 r:2 [Gm up]:1 r:4 ![D up]:1 r:2 [D up]:3 r:2`,
        shout: `!Eb5:3 D5:1 r:2 Bb4 G4:6~ r:2 | r:12 !A4:2 C5 | !D5:3 C5:1 r:2 Bb4 F4:6~ r:2 | r:12 !Bb4:2 D5
          | r:16 | r:16 | r:16 | r:16`,
        lead: `r:10 Bb4:1 C5 Eb5 F5 G5:2 | =A5:5~ r:1 G5 F5 Eb5:2 C5 r:4 | r:10 Bb4:1 D5 F5 G5 A5:2 | =Bb5:5~ r:1 A5 G5 F5:2 D5 r:4
          | !Eb5:3 F5:1 r:2 G5 Bb5:6~ r:2 | r:4 G5:2 A5:5~ r:1 F5:2 D5 | Eb5:3 D5:1 r:2 Bb4 A4:3 C5:1 F#5:4 | G5:6~ r:10`,
        horn: `Bb4:3 Bb4:1 r:2 G4 Eb4:6 r:2 | r:12 F4:2 A4 | Bb4:3 G4:1 r:2 F4 D4:6 r:2 | r:12 F4:2 Bb4
          | G4:3 Bb4:1 r:2 Bb4 D5:6 r:2 | r:4 D5:2 C5:5 r:1 A4:2 A4 | G4:3 F4:1 r:2 F4 F#4:3 Eb4:1 C5:4 | Bb4:6 r:10`,
        arp: "@a-a-a-a-a-a-a-a-",
      },
    },

    // ── THE DAWN CHORUS. The call sign slow in the horn, the first birds ──
    horizon: {
      bars: 4,
      bpm: 108,
      swing: 0.2,
      chords: "Gm9 | C13 | Ebmaj9 | D9sus D9",
      parts: {
        crash: "x............... (................)3",
        kick2: "(x.......x.......)3 x...x...x.x.x.x.",
        rim: "x...x...x...x...",
        snare: "(................)3 ....o.o.ooxoxxxX",
        timp: "G2:6 G2:2 D2:8 | C2:6 C2:2 G2:8 | Eb2:6 Eb2:2 Bb2:8 | D2:8 (D2:1)8",
        bass: "G1:16 | C2:16 | Eb2:16 | D2:8 D2:4 D2",
        sky: "@x---------------",
        choir: "@x---------------",
        vibes: "@0.12.30.12.30.12",
        horn: "D4:4 F4 G4:8~ | =E4:12 r:4 | F4:4 G4 Bb4:8~ | =A4:10 F#4:6",
        flute: "r:16 | r:8 D6:1 E6 D6 r E6 G6 E6 r | r:10 F6:1 G6 F6 D6 r:2 | r:4 A6:1 G6 A6 r E6 F#6 E6 r A6 B6 A6 r",
        riser: "(................)3 ....x...........",
      },
    },
    // the show in the major: the whole city has the window open
    sunrise: {
      bars: 8,
      bpm: 108,
      swing: 0.2,
      chords: "Cmaj9 | D/C | Bm7 | Em7 | Am9 | D9 | Am9 D9 | Gadd9",
      parts: {
        crash: "x............... (................)3 x............... (................)2 x...............",
        kick: "(x..x...x...x..x.)3 x..x...x...x.x.. (x..x...x...x..x.)3 x..x...x...x.x..",
        snare: "(....X..o.o..X..o)3 ....X..o.o..X.xx (....X..o.o..X..o)3 ....X..o..x.xxxX",
        ride: "x.xxx.xxx.xxx.xx",
        open: "..x...x...x...x.",
        timp: "C2:16 | C2:16 | r:16 | E2:16 | A2:16 | D2:16 | A2:8 D2 | G2:8 D2:4 G2",
        bass: `C2:2 E2 G2 B2 C3 B2 G2 E2 | C2:2 D2 F#2 A2 C3 A2 F#2 D2 | B1:2 D2 F#2 A2 B2 A2 F#2 D#2 | E2:2 G2 B2 D3 E3 D3 B2 G#2
          | A1:2 C2 E2 G2 A2 G2 E2 C2 | D2:2 F#2 A2 C3 D3 C3 A2 F#2 | A1:2 C2 E2 C#2 D2 F#2 A2 F#2 | G2:2 D2 B1 D2 G1:4 B1`,
        sky: "@x---------------",
        organ: "v110 [Cmaj9]:16 | [D/C]:16 | [Bm7]:16 | [Em7]:16 | [Am9]:16 | [D9]:16 | [Am9]:8 [D9] | [Gadd9]:16",
        keys: "@...x--..x-...... x--..x........x.",
        lead: `!E5:3 D5:1 r:2 B4 G4:6~ r:2 | r:4 A4:2 D5:6~ A4:2 D5 | !D5:3 C#5:1 r:2 B4 F#4:6~ r:2 | r:4 G4:2 B4:5~ r:1 B4:2 D5
          | !E5:3 F#5:1 r:2 G5 B5:6~ r:2 | r:4 F#5:2 A5:5~ r:1 F#5:2 D5 | E5:3 D5:1 r:2 C5 A4:3 C5:1 F#5:4 | G5:10~ r:6`,
        horn: `G4:3 G4:1 r:2 G4 D4:6 r:2 | r:4 F#4:2 A4:6 F#4:2 A4 | B4:3 A4:1 r:2 F#4 D4:6 r:2 | r:4 E4:2 G4:5 r:1 G4:2 B4
          | C5:3 D5:1 r:2 E5 G5:6 r:2 | r:4 D5:2 F#5:5 r:1 D5:2 A4 | C5:3 B4:1 r:2 G4 F#4:3 A4:1 C5:4 | B4:10 r:6`,
        high: "r:8 B5 | A5:12 F#5:4 | F#5:8 A5 | G5:16 | E5:8 B5 | C6:8 A5 | G5:8 A5 | B5:16",
        flute: `r:16 | D6:1 E6 D6 r r:12 | r:16 | E6:1 F#6 E6 r r:12 | r:16 | D6:1 F#6 D6 r r:12 | r:16 | r:10 D6:1 E6 G6 E6 D6 B5`,
        bell: "r:16 | r:16 | r:16 | r:8 B5:2 D6 E6 G6 | r:16 | r:16 | r:16 | G5:1 B5 D6 E6 G6:12",
        glow: "@x---------------",
      },
    },
    // and the call sign home at last, over a window full of birds
    daylight: {
      bars: 4,
      bpm: 108,
      swing: 0.2,
      chords: "Gadd9 | Cmaj9 | Am9 D9 | G69",
      parts: {
        crash: "x............... (................)3",
        kick: "(x..x...x...x..x.)3 x..x..x.........",
        snare: "(....X..o.o..X..o)3 X..X..X.ooxxxxxX",
        ride: "(x.xxx.xxx.xxx.xx)3 x...............",
        open: "(..x...x...x...x.)3 ................",
        timp: "G2:16 | C2:16 | A2:8 D2 | G2:3 G2 G2:10",
        bass: "G1:2 B1 D2 E2 G2 E2 D2 B1 | C2:2 E2 G2 B2 C3 B2 G2 E2 | A1:2 C2 E2 C#2 D2 F#2 A2 F#2 | !G2:3 G2 G2:2 G1:4 D2:2 B1",
        sky: "@x---------------",
        choir: "@x---------------",
        organ: "v110 [Gadd9]:16 | [Cmaj9]:16 | [Am9]:8 [D9] | [G69]:8 r",
        lead: "r:6 /D5:2 F#5:3 G5:5~ | =E5:10~ r:6 | C5:3 E5:1 G5:4 F#5:3 E5:1 D5:4 | G5:8~ r",
        horn: "r:6 B4:2 D5:3 D5:5 | =B4:10 r:6 | G4:3 B4:1 E5:4 C5:3 C5:1 A4:4 | !B4:3 B4 B4:2 r:8",
        brass: "r:16 | r:16 | r:16 | ![G up]:3 [G up] [G up]:2 r:8",
        flute: "r:16 | r:10 E6:1 G6 E6 G6 D6 r | r:16 | r:6 D6:1 G6 E6 r B6 A6 B6 r G6 E6",
        bell: "r:16 | r:8 E6:2 G6 B5 D6 | r:16 | r:8 B5:2 D6 E6 G6",
      },
    },

    // ── the title: someone finds the station with the lights off ──
    title: {
      bars: 8,
      bpm: 84,
      chords: "Gm9 | C13 | Dm9 | Ebmaj9 | Gm11/Bb | C9 | Am7b5 D7b9 | Gm6",
      parts: {
        air: "x............... (................)7",
        // the keys come round twice in every bar until the tenor is there
        keys: "@X-------x------- X-----------x--- X-------x------- X-------x---x--- x--------------- x--------------- x--------------- x---------------",
        vibes: "v125 r:6 D5:2 F5:3 G5:5 | E5:8 r:2 C5 D5 E5 | F5:3 A5 C6:5 A5:3 r:2 | v150 Bb5:3 A5:1 G5:2 F5 D5:8 | v100 r:16 | r:16 | r:16 | r:6 G5:1 E5 D5:2 Bb4 r:4",
        bass: `v75 G1:12 r:4 | C2:12 r:4 | v90 D2:12 r:4 | v110 Eb2:12 C2:4 | v100 Bb1:3 ?Bb1:1 D2:4 G2:3 ?D2:1 B1:4 | C2:3 ?C2:1 G2:4 Bb2 G2:2 Bb1
          | A1:3 ?A1:1 C2:4 D2:3 ?D2:1 F#2:4 | G2:4 r:2 F2:1 E2 D2:2 Bb1 C2 D2`,
        sweep: "(................)2 (x...x...x...x...)6",
        tap: "(................)4 (x...x..xx...x..x)4",
        rim: "(................)4 (....x.......x...)4",
        lead: "r:16 | r:16 | r:16 | r:16 | r:6 /G4:2 Bb4:3 D5:5~ | =C5:7~ r:3 Bb4 G4 | A4:3 G4 A4:2 F#4:6~ r:2 | D4:6~ r:8 D5:2",
      },
    },
    title2: {
      bars: 4,
      bpm: 84,
      chords: "Eb69 | F9 | Ebmaj9 D7b9 | Gm6",
      parts: {
        keys: "@x-----x---------",
        organ: "@x---------------",
        sweep: "(x...x...x...x...)3 x...............",
        tap: "(x...x..xx...x..x)3 x...............",
        rim: "(....x.......x...)3 ................",
        bass: "Eb2:3 ?Eb2:1 G2:4 Bb2 G2:2 E2 | F2:3 ?F2:1 A2:4 C3 A2:2 F2 | Eb2:4 Bb1 D2 F#2 | G1:16",
        lead: "Eb5:3 D5:1 r:2 Bb4 G4:6~ r:2 | r:4 A4:2 C5:6~ A4:2 C5 | Bb4:3 G4:1 r:2 Bb4 A4:3 G4:1 F#4:4 | G4:14~ r:2",
        vibes: "r:16 | r:16 | r:16 | r:4 D5:2 F5 G5:3 E6:5",
      },
    },

    // ── the needle lifts ──
    lightsout: {
      bars: 4,
      bpm: 80,
      chords: "Ebmaj9 | Dm9 | Cm9 D7b9 | Gm6",
      parts: {
        keys: "@x---------------",
        organ: "v80 [Ebmaj9]:16 | [Dm9]:16 | [Cm9]:8 [D7b9] | [Gm6]:16",
        bass: "Eb2:10 r:2 Bb1:4 | D2:10 r:2 A1:4 | C2:8 D2 | G1:16",
        sweep: "(x...x...x...x...)3 x...............",
        air: "(................)3 x.......x.......",
        lead: "r:4 Bb4:3 G4:1 D5:6~ r:2 | C5:3 A4:1 E4:8~ r:4 | Eb4:3 G4:1 C5:4 A4:3 G4:1 F#4:4 | G4:14~ r:2",
        vibes: "r:16 | r:12 C5:1 E5 A5:2 | r:16 | r:4 D5:2 F5 G5:2 E5:6",
      },
    },

    // ── signing the station log: B flat, feet on the desk ──
    logbook: {
      bars: 8,
      bpm: 96,
      chords: "Bb69 | Gm7 | Ebmaj9 | F9 | Bb6/D | Gm7 | Cm9 F9 | Bb69",
      parts: {
        kick: "(x......x..x.....)7 x......x........",
        rim: "(....x.......x...)7 ....x..x....x...",
        tap: "x...x..xx...x..x",
        sweep: "x...x...x...x...",
        bass: `Bb1:3 ?Bb1:1 D2:4 F2:3 ?D2:1 A1:4 | G1:3 ?G1:1 Bb1:4 D2:3 ?D2:1 E2:4 | Eb2:3 ?Eb2:1 G2:4 Bb2:3 ?G2:1 E2:4 | F2:3 ?F2:1 C2:4 A1:3 ?C2:1 C#2:4
          | D2:3 ?D2:1 F2:4 Bb2:3 ?F2:1 F#2:4 | G2:3 ?G2:1 D2:4 Bb1:3 ?D2:1 B1:4 | C2:3 ?C2:1 G2:4 F2:3 ?C2:1 A1:4 | Bb1:4 r:2 F1:1 A1 Bb1:4 r`,
        keys: "@x--...x--....... ......x--..x--..",
        vibes: `r:4 D5:2 F5 G5:3 F5:1 D5:4 | r:4 Bb4:2 D5 F5:3 D5:1 Bb4:4 | r:4 G4:2 Bb4 D5:3 F5:1 G5:4 | A5:4 G5:2 F5 C5:4 r
          | r:4 D5:2 F5 G5:3 Bb5:1 G5:4 | F5:4 D5 Bb4 r | C5:3 Eb5:1 G5:4 F5:3 Eb5:1 C5:4 | D5:8 r`,
        organ: "v70 [Bb69]:16 | [Gm7]:16 | [Ebmaj9]:16 | [F9]:16 | [Bb6/D]:16 | [Gm7]:16 | [Cm9]:8 [F9] | [Bb69]:12 r:4",
      },
    },

    // ── stingers ──
    tunedout: {
      bars: 1,
      bpm: 100,
      chords: "Abmaj9 Gm6",
      parts: {
        lead: "/Eb5:3 D5:1 C5:2 Bb4 G4:4 =E4:4\\",
        keys: "@x-----------....",
        bass: "Ab1:6 Ab1:2 G1:8",
        sweep: "x.......x.......",
      },
    },
    stillhere: {
      bars: 1,
      chords: "F9 Gm9",
      parts: {
        vibes: "A4:1 C5 Eb5 G5 A5:2 C6 D6:8",
        brass: "r:8 ![Gm up]:1 r:2 [Gm up]:4 r:1",
        bass: "F2:2 A2 C3 F#2 G2:6 r:2",
        snare: "........x..x....",
      },
    },
    bigfinish: {
      bars: 1,
      chords: "Ab13 G69",
      parts: {
        shout: "!F5:2 r:1 F5 r !F5:2 r:1 !G5:7~ r:1",
        brass: "![Gb4 Bb4 C5]:2 r:1 [Gb4 Bb4 C5] r ![Gb4 Bb4 C5]:2 r:1 ![A4 B4 E5]:7 r:1",
        horn: "!Bb3:2 r:1 Bb3 r !Bb3:2 r:1 !D4:7 r:1",
        vibes: "r:8 B4:1 D5 E5 G5 A5 B5 D6 E6",
        bass: "!Ab1:2 r:1 Ab1 r !Ab1:2 r:1 !G1:7 r:1",
        timp: "Ab2:3 Ab2:2 Ab2:3 G2:8",
        crash: "........X.......",
      },
    },
    // side A climbs in one ear and side B takes it over in the other
    segue: {
      bars: 1,
      chords: "C13 G69",
      parts: {
        shout: "!D5:2 r:1 D5 !Eb5:2 !E5 !G5:8~",
        brass: "![C up]:2 r:1 [C up] ![Db up]:2 ![F#4 C5 E5] ![G up]:8",
        horn: "!Bb3:2 r:1 Bb3 !B3:2 !C4 !D4:8",
        sideA: "D5:1 E5 G5 Bb5 F5 B5 F#5 C6 B5:8",
        sideB: "r:8 D5:1 G5 B5 E6 D5 A5 B5 D6",
        bass: "!C2:2 r:1 C2 !C#2:2 !D2 !G1:8",
        bell: "r:8 D6:1 G6 E6 B6 A6:4",
        timp: "C2:4 C#2:2 D2 G2:8",
        crash: "........X.......",
      },
    },
    // counts the last listeners and comes up under the E flat of lightsout
    headcount: {
      bars: 1,
      bpm: 80,
      chords: "Cm9 D7alt",
      parts: {
        sideA: "C5:1 D5 Eb5 G5 Bb5 G5 Eb5 D5 C5 F#5 Bb5 C6 D6 C6 Bb5 F#5",
        hat: "xoxoxoxoxoxoxoxo",
        bass: "C2:8 D2",
      },
    },
    goodevening: {
      bars: 1,
      bpm: 100,
      chords: "Ebmaj9 Gm6",
      parts: {
        air: "x...............",
        vibes: "D5:2 F5 G5 r E5:8",
        bell: "r:8 E6:8",
        brass: "v80 [Eb up]:6 r:2 v100 ![Bb4 D5 G5]:7 r:1",
        horn: "v90 D4:2 F4 G4 r !E4:7 r:1",
        bass: "Eb2:6 r:2 G1:8",
        crash: "........x.......",
      },
    },
  },

  states: {
    attract: { play: ["title", "title2"], once: true, v: 0.78 },
    ready: { play: ["ready"], v: 0.85 },
    main: {
      play: ["rooftop", "verse", "chorus", "verse2", "caller", "transmitter", "chorus2", "needle", "solo", "solo2", "chorus3", "signoff"],
    },
    mode: { play: ["cue"] },
    multiball: { play: ["onair", "onair2"] },
    wizard: { play: ["horizon", "sunrise", "daylight"], from: 1, v: 0.94 },
    over: { play: ["lightsout"], once: true, v: 0.85 },
    initials: { play: ["logbook"], v: 0.85 },
  },
  stings: { lost: "tunedout", saved: "stillhere", jackpot: "bigfinish", super: "segue", bonus: "headcount", start: "goodevening" },
  fill: { soft: "x.xX", tom: "hmml", kick: "x..x" },
};

export default song;
