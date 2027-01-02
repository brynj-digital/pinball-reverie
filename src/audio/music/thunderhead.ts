import type { Song } from "../notation";

/**
 * THUNDERHEAD: "Riding the Cell". F minor, 140 bpm. Both tunes are the table's
 * own from its first chip version; everything round them is new.
 *
 * One gesture runs through all of it: the WAIL, a note that slides up a third
 * and back without being struck again, as a storm siren does. In the verse it
 * is quick, low and off the beat (F, A flat, F, falling to E flat). In the
 * chorus it is the siren itself, a bar to each turn. In THE EYE the third
 * turns major, and that is the whole triumph.
 *
 * Two chords make the weather: E flat MINOR where the ear expects major, and
 * G flat major, a half step above home, in front of every return.
 */
const song: Song = {
  title: "Riding the Cell",
  bpm: 140,
  steps: 16,
  beat: 4,
  key: { tonic: 53, scale: [0, 2, 3, 5, 7, 8, 10] },
  chords: {
    Fm9: "Ab3 C4 Eb4 G4",
    "Fm7/Ab": "Ab3 C4 Eb4 F4",
    Fm7: "Ab3 C4 Eb4 F4",
    Fm: "Ab3 C4 F4 Ab4",
    Dbmaj9: "Ab3 C4 Eb4 F4",
    "Dbmaj9/F": "Ab3 C4 Eb4 F4",
    Db69: "Ab3 Bb3 Eb4 F4",
    Dbadd9: "Ab3 Db4 Eb4 F4",
    "Dbadd9/F": "F3 Ab3 Db4 Eb4",
    Db: "Ab3 Db4 F4 Ab4",
    "Ab/C": "Ab3 Bb3 Eb4 Ab4",
    Abmaj9: "G3 Bb3 C4 Eb4",
    Ebm9: "Gb3 Bb3 Db4 F4",
    "Ebadd9/G": "G3 Bb3 Eb4 F4",
    "Ebadd9/F": "G3 Bb3 Eb4 F4",
    Ebadd9: "G3 Bb3 Eb4 F4",
    Ebsus: "Ab3 Bb3 Eb4 F4",
    Eb: "G3 Bb3 Eb4 G4",
    Bbm7: "Ab3 Bb3 Db4 F4",
    Bbm9: "Ab3 Db4 F4 C5",
    Gbmaj7: "Gb3 Bb3 Db4 F4",
    "Gbmaj7#11": "Gb3 Bb3 C4 F4",
    "Cm7/Eb": "G3 Bb3 C4 Eb4",
    Cm7: "G3 Bb3 C4 Eb4",
    C7sus: "G3 Bb3 C4 F4",
    C7: "G3 Bb3 C4 E4",
    C7b9: "G3 Bb3 Db4 E4",
    "C7b9/E": "G3 Bb3 Db4 E4",
    F: "A3 C4 F4 A4",
    "F/A": "A3 C4 F4 C5",
    Bb: "Bb3 D4 F4 Bb4",
  },
  echo: { steps: 3, feedback: 0.34, tone: 3400 },
  reverb: { secs: 1.3, tone: 5200 },
  gain: 0.64,
  tracks: {
    kick: { i: "kick", v: 0.56, drum: true },
    kick2: { i: "kickTight", v: 0.58, drum: true },
    gate: { i: "gated", v: 0.6, drum: true, rev: 0.06 },
    ghost: { i: "snareSoft", v: 0.42, drum: true, pan: 0.1 },
    clap: { i: "clap", v: 0.42, drum: true, rev: 0.15, pan: -0.15 },
    rim: { i: "rim", v: 0.42, drum: true, rev: 0.3, pan: 0.35, echo: 0.15 },
    hat: { i: "hat", v: 0.6, drum: true, pan: 0.38 },
    open: { i: "hatOpen", v: 0.48, drum: true, pan: 0.38 },
    ride: { i: "ride", v: 0.42, drum: true, pan: -0.45 },
    crash: { i: "crash", v: 0.55, drum: true, pan: -0.15, rev: 0.1 },
    tom: { i: "tom", v: 0.52, drum: true, n: 48, rev: 0.14 },
    timp: { i: "timpani", v: 0.6, rev: 0.3, ring: true },
    bass: { i: "synthBass", v: 0.42 },
    sub: { i: "sub", v: 0.36 },
    pad: { i: "strings", v: 0.21, rev: 0.25 },
    choir: { i: "choir", v: 0.24, rev: 0.35 },
    air: { i: "glass", v: 0.2, rev: 0.4 },
    tone: { i: "glass", v: 0.5, rev: 0.45, echo: 0.2 },
    chug: { i: "crunch", v: 0.42, rev: 0.06 },
    arp: { i: "pulse", v: 0.3, pan: 0.5, echo: 0.28 },
    haze: { i: "pulse", v: 0.16, pan: 0.5, echo: 0.35, rev: 0.15 },
    arp2: { i: "square", v: 0.18, pan: -0.55, echo: 0.2 },
    stab: { i: "stab", v: 0.29, pan: 0.3, echo: 0.2, rev: 0.12 },
    brass: { i: "brass", v: 0.42, pan: -0.35, rev: 0.2 },
    horn: { i: "brass", v: 0.44, pan: 0.38, rev: 0.25 },
    hit: { i: "orchHit", v: 0.42, rev: 0.25 },
    needle: { i: "ping", v: 0.42, pan: -0.3, echo: 0.4, rev: 0.25 },
    port: { i: "ping", v: 0.5, pan: -0.75, echo: 0.2, rev: 0.25 },
    starboard: { i: "ping", v: 0.5, pan: 0.75, echo: 0.2, rev: 0.25 },
    bell: { i: "bell", v: 0.34, pan: 0.5, echo: 0.3, rev: 0.25, ring: true },
    lead: { i: "saw", v: 0.83, echo: 0.24, rev: 0.12 },
    lead2: { i: "saw", v: 0.42, pan: -0.42, echo: 0.18, rev: 0.14 },
    melody: { i: "sing", v: 0.7, echo: 0.28, rev: 0.2 },
    solo: { i: "square", v: 0.98, echo: 0.28, rev: 0.12 },
    riser: { i: "riser", v: 0.42, drum: true, rev: 0.2 },
    // layers that arrive with the charge, and stay once the storm is close
    second: { i: "sing", v: 0.42, pan: -0.4, echo: 0.2, rev: 0.25, from: 0.15 },
    grind: { i: "crunch", v: 0.34, rev: 0.06, from: 0.3 },
    toms: { i: "tom", v: 0.4, drum: true, n: 48, pan: -0.25, rev: 0.2, from: 0.45 },
    spark: { i: "pulse", v: 0.17, pan: -0.6, echo: 0.3, from: 0.6 },
    glow: { i: "choir", v: 0.16, rev: 0.4, from: 0.9 },
  },

  sections: {
    // ── at the mooring: everything hums over one low F ──
    ready: {
      bars: 8,
      chords: "Fm9 | Dbmaj9/F | Ebadd9/F | Fm9 | Fm9 | Dbmaj9/F | Gbmaj7#11 | C7sus C7",
      parts: {
        kick: "(x...............)4 (x...x...x...x...)3 x...x...x.x.x.x.",
        rim: "(......x.......x.)3 ......x...x..x.. (......x.......x.)4",
        hat: "(..o...o...o...o.)4 (x.o.x.o.x.o.x.o.)2 (xoxoxoxoxoxoxoxo)2",
        bass: `v70 (r:2 F1:1 F1)4 | (r:2 F1:1 F1)4 | (r:2 F1:1 F1)4 | (r:2 F1:1 F1)3 r:2 Ab1:1 C2
          | v85 (r:1 F1 F1 F2)4 | (r:1 F1 F1 F2)4 | (r:1 Gb1 Gb1 Gb2)4 | v100 r:1 C2 C2 G1 r C2 C2 G1 r E1 E1 G1 r Bb1 G1 E1`,
        sub: "F1:6 r:10 | F1:6 r:10 | F1:6 r:10 | F1:6 r:10 | F1:6 r:2 F1:4 r | F1:6 r:2 F1:4 r | Gb1:6 r:2 Gb1:4 r | C2:6 r:2 E1:6 r:2",
        air: "@x---------------",
        needle: `F5:2 =Ab5 =F5 r:10 | r:16 | F5:2 =Ab5 =F5 r:2 Eb5:4 r | r:16
          | F5:2 =Ab5 =F5 r:10 | r:8 F5:2 =Ab5 =F5 r | F5:2 =Bb5 =F5 r:10 | G5:2 =Bb5 =G5 r:2 E5:8`,
        arp: "v40 r:16 | r:16 | r:16 | r:16 | v60 (Ab4:1 C5 G5 C5)4 | (Ab4:1 C5 F5 C5)4 | v80 (Bb4:1 C5 F5 C5)4 | (Bb4:1 C5 F5 C5)2 (Bb4 C5 E5 G5)2",
        riser: "(................)6 x............... ................",
        ghost: "(................)7 ....o.o.ooxoxxxX",
      },
    },

    // ── cast off: the riff, and one slow turn of the siren ──
    cast: {
      bars: 4,
      v: 0.94,
      chords: "Fm9 | Fm9 | Gbmaj7#11 | C7b9",
      parts: {
        crash: "x............... (................)3",
        kick: "x.....x...x..... x.....x...x...x. x.....x...x..... x.....x...x.x.x.",
        gate: "(....x.......x...)3 ....x.......x.xX",
        ghost: "(.......o.o.....o)3 .......o.o......",
        hat: "x.ox.ox.x.ox.oxo",
        tom: "(................)3 ........hhmmll..",
        bass: `F1:2 r:1 F1 Ab1 F1 r Eb2 F2:2 r:1 C2 Eb2 C2 Bb1 Ab1 | F1:2 r:1 F1 Ab1 F1 r Eb2 F2:2 r:1 Ab2 F2 Eb2 C2 Eb2
          | Gb1:2 r:1 Gb1 Bb1 Gb1 r F2 Gb2:2 r:1 Db2 F2 Db2 Bb1 Gb1 | C2:2 r:1 C2 E2 C2 r Bb1 C2:2 r:1 G1 Bb1 G1 E1 G1`,
        sub: "F1:5 r:2 F1:3 r:1 C2:3 Ab1:2 | F1:5 r:2 F1:3 r:1 C2:3 Eb2:2 | Gb1:5 r:2 Gb1:3 r:1 Db2:3 Bb1:2 | C2:5 r:2 C2:3 r:1 G1:3 E1:2",
        lead: "v80 /F5:8~ =Ab5:8 | =F5:10~ r:6 | r:16 | r:16",
        brass: "r:16 | r:16 | ![Gb3 Bb3 F4]:1 r:2 [Gb3 Bb3 F4]:1 r:2 ![Bb3 C4 F4]:4 r:6 | ![G3 Bb3 E4]:1 r:2 [G3 Bb3 E4]:1 r:2 ![Bb3 Db4 E4]:4 r:6",
        hit: "r:16 | r:16 | r:6 Gb2:4 r:6 | r:6 C3:4 r:6",
        haze: "@4.6.5.7.6.5.7.6.",
        grind: "F2:2 r:4 F2:2 r:2 F2:2 r:4 | F2:2 r:4 F2:2 r:2 F2:2 r:4 | Gb2:2 r:4 Gb2:2 r:2 Gb2:2 r:4 | C3:2 r:4 C3:2 r:2 C3:2 r:4",
      },
    },

    // ── A: the wail, low and off the beat ──
    verse: {
      bars: 8,
      v: 0.86,
      chords: "Fm9 | Db69 | Ab/C | Ebm9 | Fm9 | Db69 | Bbm9 | C7sus C7",
      parts: {
        kick: "x.....x...x..... x.....x...x...x. x.....x...x..... x.....x...x..x.. x.....x...x..... x.....x...x...x. x.....x...x..... x.....x...x.....",
        gate: "(....x.......x...)7 ....x.......x.xX",
        ghost: "(.......o.o.....o)3 .......o.o.o..oo (.......o.o.....o)3 .......o.o......",
        hat: "(x.ox.ox.x.ox.oxo)3 x.ox.ox.xooxoxxo",
        open: "(................)3 ..............x. (................)4",
        bass: `F1:2 r:1 F1 Ab1 F1 r Eb2 F2:2 r:1 C2 Eb2 C2 Bb1 Ab1 | Db2:2 r:1 Db2 F2 Db2 r C2 Db2:2 r:1 Ab1 C2 Ab1 F1 Ab1
          | C2:2 r:1 C2 Eb2 C2 r Ab1 C2:2 r:1 Eb2 F2 Eb2 C2 Bb1 | Eb2:2 r:1 Eb2 Gb2 Eb2 r Db2 Eb2:2 r:1 Bb1 Db2 Bb1 Gb1 E1
          | F1:2 r:1 F1 Ab1 F1 r Eb2 F2:2 r:1 C2 Eb2 F2 Eb2 C2 | Db2:2 r:1 Db2 F2 Db2 r C2 Db2:2 r:1 F2 Ab2 F2 Db2 C2
          | Bb1:2 r:1 Bb1 Db2 Bb1 r Ab1 Bb1:2 r:1 F2 Ab2 F2 Db2 Bb1 | C2:2 r:1 C2 F2 C2 r Bb1 C2:2 r:1 G1 Bb1 G1 E1 G1`,
        sub: `F1:5 r:2 F1:3 r:1 C2:3 Ab1:2 | Db2:5 r:2 Db2:3 r:1 Ab1:3 F1:2 | C2:5 r:2 C2:3 r:1 Eb2:3 C2:2 | Eb1:5 r:2 Eb1:3 r:1 Bb1:3 Gb1:2
          | F1:5 r:2 F1:3 r:1 C2:3 Eb2:2 | Db2:5 r:2 Db2:3 r:1 Ab1:3 F1:2 | Bb1:5 r:2 Bb1:3 r:1 F1:3 Ab1:2 | C2:5 r:2 C2:3 r:1 G1:3 E1:2`,
        pad: "@x---------------",
        arp: "@4.6.5.7.6.5.7.6.",
        lead: `r:2 /F4 =Ab4:4 F4:2 Eb4:4 r:2 | r:2 Db4 =F4:4 Db4:2 C4:4 r:2 | r:2 Eb4 =Ab4:4 Eb4:2 C4:4 r:2 | Bb3:2 Eb4 Gb4 F4:4~ r:6
          | r:2 /F4 =Ab4:4 F4:2 Eb4:4 r:2 | r:2 Db4 F4:4 Ab4 Bb4 | C5:6~ Bb4:2 Ab4:4 F4 | G4:6~ F4:2 E4 r:6`,
        needle: "r:16 | r:16 | r:16 | r:8 (F5:2 =Ab5 =F5 r)1 | r:16 | r:16 | r:16 | r:10 G5:2 =Bb5 =G5",
        second: `r:8 C5:8 | Ab4:12 Bb4:4 | C5:12 Bb4:4 | r:8 Db5:4 F5 | Eb5:8 C5 | Ab4:12 r:4 | r:8 F5:8 | C5:8 Bb4`,
        grind: `F2:2 r:4 F2:2 r:2 F2:2 r:4 | Db3:2 r:4 Db3:2 r:2 Db3:2 r:4 | C3:2 r:4 C3:2 r:2 C3:2 r:4 | Eb3:2 r:4 Eb3:2 r:2 Eb3:2 r:4
          | F2:2 r:4 F2:2 r:2 F2:2 r:4 | Db3:2 r:4 Db3:2 r:2 Db3:2 r:4 | Bb2:2 r:4 Bb2:2 r:2 Bb2:2 r:4 | C3:2 r:4 C3:2 r:2 C3:2 r:4`,
        glow: "@x---------------",
      },
    },
    // the wail again, climbing, with lightning in its rests
    verse2: {
      bars: 8,
      v: 0.94,
      chords: "Fm9 | Dbmaj9 | Ab/C | Ebm9 | Fm7 | Bbm7 | Gbmaj7 | C7sus C7",
      parts: {
        crash: "x............... (................)7",
        kick: "x.....x...x..... x..x..x...x...x. x.....x...x..... x..x..x...x..x.. x.....x...x..... x..x..x...x...x. x.....x...x..... x...x...x.x.x.x.",
        gate: "(....x.......x...)7 ....x.......xxxX",
        ghost: "(.o.....o.o.....o)3 .o.....o.o.o..oo (.o.....o.o.....o)3 .o.....o.o......",
        clap: "(............x...)7 ................",
        hat: "(xoxxxoxxxoxxxoxo)3 xoxxxoxxxoxooxoo",
        open: "..x...........x.",
        bass: `F1:1 F1 r C2 F1 F1 r Eb2:2 F2:1 r C2 Eb2 F2:2 C2:1 | Db2:1 Db2 Db2 r F2:2 r:1 Ab2:2 F2:1 r Db2 Eb2:2 Db2:1 Bb1
          | C2:1 C2 r Ab1 C2 C2 r Eb2:2 F2:1 r Eb2 Ab2 Eb2:2 C2:1 | Eb2:1 Eb2 Eb2 r Gb2:2 r:1 Bb2:2 Gb2:1 r Eb2 Db2:2 Bb1:1 E1
          | F1:1 F1 r C2 F1 F1 r Eb2:2 F2:1 r C2 Eb2 F2:2 A1:1 | Bb1:1 Bb1 Bb1 r Db2:2 r:1 F2:2 Db2:1 r Bb1 Ab2:2 F2:1 Db2
          | Gb1:1 Gb1 r Db2 Gb1 Gb1 r F2:2 Gb2:1 r Db2 F2 Db2:2 Bb1:1 | C2:2 r:1 C2 r G1 Bb1 C2 r E1 G1 Bb1 r E2 D2 C2`,
        sub: `F1:5 r:2 F1:3 r:1 C2:3 Ab1:2 | Db2:5 r:2 Db2:3 r:1 Ab1:3 F1:2 | C2:5 r:2 C2:3 r:1 Eb2:3 C2:2 | Eb1:5 r:2 Eb1:3 r:1 Bb1:3 Gb1:2
          | F1:5 r:2 F1:3 r:1 C2:3 A1:2 | Bb1:5 r:2 Bb1:3 r:1 F1:3 Ab1:2 | Gb1:5 r:2 Gb1:3 r:1 Db2:3 Bb1:2 | C2:3 r:2 C2:3 r:1 E1:3 r:1 C2:3`,
        pad: "@x---------------",
        chug: `F2:2 r:4 F2:2 r:2 F2:2 r:4 | Db3:2 r:1 Db3:1 r:2 Db3:2 r:2 Db3:2 r:4 | C3:2 r:4 C3:2 r:2 C3:2 r:4 | Eb3:2 r:1 Eb3:1 r:2 Eb3:2 r:2 Eb3:2 r:4
          | F2:2 r:4 F2:2 r:2 F2:2 r:4 | Bb2:2 r:1 Bb2:1 r:2 Bb2:2 r:2 Bb2:2 r:4 | Gb2:2 r:4 Gb2:2 r:2 Gb2:2 r:4 | C3:2 r:2 (C3:2 r:2)3`,
        arp: "@4576457645764576",
        stab: "@...............x ................ ...............x ..........x..x.. ...............x ................ ................ ............x.x.",
        brass: "r:14 !Ab3:1 C4 | r:16 | r:14 !Ab3:1 Bb3 | r:10 ![Bb3 Db4 F4]:1 r:2 ![Db4 F4 Ab4]:3 | r:14 !Ab3:1 C4 | r:16 | r:16 | r:12 ![Bb3 C4 E4]:1 r ![C4 E4 G4]:2",
        lead: `r:2 /F4 =Ab4:4 F4:2 Eb4:1 F4 Ab4:2 r | r:2 /Ab4 =C5:4 Ab4:2 F4:4 r:2 | r:2 Eb4 =Ab4:4 Bb4:2 C5 Bb4 Ab4 | Bb4:6~ Gb4:2 F4 r:6
          | r:2 /F4 =Ab4:4 F4:2 /C5:4 r:2 | Db5:6~ C5:2 Bb4:4 Ab4:2 F4 | Bb4:6 C5:2 Db5:4 Bb4 | /C5:6~ Bb4:2 G4:4~ r`,
        second: `C5:8 G4 | r:8 C5:4 Ab4 | Eb5:8~ r:4 Eb5 | Db5:12 r:4 | C5:8 r | F5:8~ Db5 | r:8 Db5:4 Bb4 | C5:8 Bb4`,
        grind: `F3:2 r:4 F3:2 r:2 F3:2 r:4 | Ab2:2 r:1 Ab2:1 r:2 Ab2:2 r:2 Ab2:2 r:4 | Eb3:2 r:4 Eb3:2 r:2 Eb3:2 r:4 | Bb2:2 r:1 Bb2:1 r:2 Bb2:2 r:2 Bb2:2 r:4
          | F3:2 r:4 F3:2 r:2 F3:2 r:4 | F3:2 r:1 F3:1 r:2 F3:2 r:2 F3:2 r:4 | Db3:2 r:4 Db3:2 r:2 Db3:2 r:4 | G3:2 r:2 (G3:2 r:2)3`,
        toms: "(..........h...m.)3 ......h..m..l.l.",
        spark: "@a.a...a.a.a...a.",
        glow: "@x---------------",
      },
    },

    // ── the climb: bass and wail go up a step a bar together ──
    climb: {
      bars: 4,
      v: 0.92,
      chords: "Bbm7 | Cm7 | Dbmaj9 | Ebsus Eb",
      parts: {
        kick: "x...x...x...x... x...x...x...x... x...x...x...x... x.x.x.x.xxxxxxxx",
        ghost: "(....o.......o...)2 ..o.o.o...o.o.o. o.o.o.o.xoxoxxxX",
        ride: "(x...x...x...x...)2 (x.x.x.x.x.x.x.x.)2",
        bass: `r:1 Bb1 Bb1 Bb1 r Bb1 Db2 Bb1 r Bb1 F2 Db2 r Bb1 Bb1 Bb1 | r:1 C2 C2 C2 r C2 Eb2 C2 r C2 G2 Eb2 r C2 C2 C2
          | r:1 Db2 Db2 Db2 r Db2 F2 Db2 r Db2 Ab2 F2 r Db2 Db2 Db2 | r:1 Eb2 Eb2 Eb2 r Eb2 Bb1 Eb2 r Eb2 G2 Eb2 r Bb1 G1 E1`,
        sub: "(r:1 Bb1:3)4 | (r:1 C2:3)4 | (r:1 Db2:3)4 | (r:1 Eb2:3)2 (r:1 Eb1:3)2",
        pad: "@x---------------",
        chug: "Bb2:14 r:2 | C3:14 r:2 | Db3:14 r:2 | Eb3:8 Eb3:2 Eb3 Eb3 Eb3",
        arp: "@4567456745674567 5678567856785678",
        lead: `r:2 Db4 =F4:4 =Db4:2 F4:4 r:2 | r:2 Eb4 =G4:4 =Eb4:2 G4:4 r:2 | r:2 F4 =Ab4:4 =F4:2 Ab4 Bb4 C5 | Bb4:4 C5:2 Db5 Eb5:6~ r:2`,
        horn: "F4:8 Db4 | G4:8 Eb4 | Ab4:8 F4 | Bb4:8 G4:6 r:2",
        second: "Db5:8 F5 | Eb5:8 G5 | F5:8 Ab5 | F5:8 G5:6 r:2",
        riser: "(................)2 x............... ................",
        tom: "(................)3 h.h.m.m.hhmmllll",
        glow: "@x---------------",
      },
    },

    // ── B: the siren ──
    siren: {
      bars: 8,
      chords: "Fm9 | Cm7/Eb | Dbadd9 | Ebm9 | Fm7 | Bbm7 | Ab/C | Ebsus Eb",
      parts: {
        crash: "x............... (................)7",
        kick: "(x...x...x...x...)3 x...x...x...x.x. (x...x...x...x...)3 x...x...x.x.x...",
        gate: "(....x.......x...)7 ....x.......x.xX",
        ghost: "(.......o..o....o)3 .......o..o...oo (.......o..o....o)3 .......o..oo....",
        hat: "(x.ooxo.ox.ooxo.o)3 x.ooxo.oxoxoxo.o",
        open: "..x...x...x...x.",
        clap: "....x.......x...",
        bass: `F1:1 F1 F2 F1 r F1 Eb2 F2 r F1 F2 C2 r Ab1 Bb1 C2 | Eb1:1 Eb1 Eb2 Eb1 r Eb1 Db2 Eb2 r Eb1 Eb2 Bb1 r G1 Bb1 C2
          | Db2:1 Db2 Ab2 Db2 r Db2 F2 Ab2 r Db2 Ab2 F2 r Db2 C2 Ab1 | Eb1:1 Eb1 Eb2 Eb1 r Eb1 Db2 Eb2 r Gb1 Bb1 Db2 r Bb1 Gb1 E1
          | F1:1 F1 F2 F1 r F1 Ab1 C2 r F2 Eb2 C2 r Ab1 C2 A1 | Bb1:1 Bb1 Bb2 Bb1 r Bb1 Ab2 Bb2 r Bb1 Db2 F2 r Db2 Bb1 B1
          | C2:1 C2 Ab2 C2 r C2 Eb2 Ab2 r C2 Eb2 C2 r Ab1 C2 D2 | Eb2:1 Eb2 Bb1 Eb2 r Eb1 Bb1 Eb2 r G1 Bb1 Eb2 r Bb1 G1 E1`,
        sub: `F1:3 r:2 F1:3 r:1 F1:3 r:1 Ab1:3 | Eb1:3 r:2 Eb1:3 r:1 Eb1:3 r:1 G1:3 | Db2:3 r:2 Db2:3 r:1 Db2:3 r:1 Ab1:3 | Eb1:3 r:2 Eb1:3 r:1 Gb1:3 r:1 Bb1:3
          | F1:3 r:2 F1:3 r:1 F1:3 r:1 Ab1:3 | Bb1:3 r:2 Bb1:3 r:1 Bb1:3 r:1 Db2:3 | C2:3 r:2 C2:3 r:1 C2:3 r:1 Ab1:3 | Eb1:3 r:2 Eb1:3 r:1 G1:3 r:1 Bb1:3`,
        pad: "@x---------------",
        chug: `F2:6 r:2 F2:2 r:2 F2:4 | Eb3:6 r:2 Eb3:2 r:2 Eb3:4 | Db3:6 r:2 Db3:2 r:2 Db3:4 | Eb3:6 r:2 Eb3:2 r:2 Eb3:4
          | F2:6 r:2 F2:2 r:2 F2:4 | Bb2:6 r:2 Bb2:2 r:2 Bb2:4 | C3:6 r:2 C3:2 r:2 C3:4 | Eb3:6 r:2 Eb3:2 Eb3 Eb3 r`,
        arp: "@8.7.6.5.7.6.5.4.",
        brass: "@............x.X- ............x.X- ................ ..........x..X-- ............x.X- ............x.X- ................ ..........x..X--",
        lead: `/F5:6 =Ab5:2 =F5:4~ r:2 C5:1 Eb5 | /Eb5:6 =G5:2 =Eb5:4~ r | Db5:6~ Eb5:6~ Db5:2 Eb5 | /F5:10~ r:6
          | /Ab5:6 =C6:2 =Ab5:4~ r:2 G5 | /F5:6 =Ab5:2 =F5:4~ r | Eb5:4 Db5 C5 Db5 | Eb5:10~ r:6`,
        second: `C5:8 r | Bb4:8 C5:4 Bb4 | Ab4:8 F4:4 Ab4 | Db5:8 r:4 Bb4:2 Db5 | Eb5:8 C5 | Db5:8 F5:4 Db5 | Ab4:8 Ab4 | Bb4:8 G4:4 Bb4`,
        toms: "(..........h...m.)3 ......h..m..l.l.",
        spark: "@a-a-a-a-a-a-a-a-",
        glow: "@x---------------",
      },
    },

    // ── the eye: one tone held while the harmony turns under it ──
    still: {
      bars: 8,
      v: 0.55,
      chords: "Fm9 | Fm9 | Dbmaj9 | Dbmaj9 | Bbm7 | Bbm7 | Gbmaj7 | C7sus C7",
      parts: {
        tone: "F5:16 | -:16 | -:16 | -:16 | /Ab5:16 | -:16 | F5:16 | -:8 =E5:8",
        air: "@................ ................ x--------------- ---------------- x--------------- ---------------- x--------------- ----------------",
        sub: "F1:16 | -:12 r:4 | Db2:16 | -:12 r:4 | Bb1:16 | -:12 r:4 | Gb1:16 | C2:8 C2:8",
        timp: "F2:16 | r:16 | r:16 | r:12 v40 F2:1 F2 F2 F2 | v100 Bb2:16 | r:16 | v40 r:8 (Gb2:1)8 | (C3:1)8 v90 (C3:1)8",
        kick: "(x.o.............)6 x.o.....x.o..... x...x...x.x.xxxx",
        rim: "(................)4 (......x......x..)2 ................ ................",
        arp: "r:16 | r:16 | r:16 | r:16 | v30 (Ab4:1 Db5 F5 Db5)4 | v45 (Bb4:1 Db5 F5 Db5)4 | v65 (Bb4:1 Db5 Gb5 Db5)4 | v85 (Bb4:1 C5 F5 C5)2 (Bb4 C5 E5 G5)2",
        needle: "r:16 | r:8 C6:8 | r:16 | r:8 Ab5:8 | r:16 | r:16 | r:16 | r:16",
        ghost: "(................)7 ........oooxxxxX",
        riser: "(................)6 x............... ................",
      },
    },

    // ── C: out of the wall. Square lead, the wail turned into runs ──
    solo: {
      bars: 8,
      v: 0.97,
      chords: "Fm7 | Ab/C | Dbmaj9 | Ebadd9 | Fm7 | Bbm9 | Gbmaj7 | C7b9",
      parts: {
        crash: "x............... (................)7",
        kick: "x......x..x..... x......x..x...x. x......x..x..... x......x..x.x... x......x..x..... x......x..x...x. x......x..x..... x...x...x.x.x.x.",
        gate: "(....x.......x...)3 ....x.......x..x (....x.......x...)3 ....x.......xxxX",
        ghost: "(.....o...o....o.)7 .....o...o......",
        ride: "(x.x.x.x.x.x.x.x.)3 x.x.x.xxx.x.x.x.",
        bass: `F1:2 r:1 F1 F2:2 C2:1 r F1:2 r:1 Eb2 F2:2 C2:1 Bb1 | C2:2 r:1 C2 Ab2:2 Eb2:1 r C2:2 r:1 Bb1 C2:2 Eb2:1 C2
          | Db2:2 r:1 Db2 Ab2:2 F2:1 r Db2:2 r:1 C2 Db2:2 Ab1:1 Db2 | Eb2:2 r:1 Eb2 Bb2:2 G2:1 r Eb2:2 r:1 Db2 Eb2:2 Bb1:1 G1
          | F1:2 r:1 F1 F2:2 C2:1 r F1:2 r:1 Eb2 F2:2 C2:1 A1 | Bb1:2 r:1 Bb1 Bb2:2 F2:1 r Bb1:2 r:1 Ab1 Bb1:2 F2:1 Db2
          | Gb1:2 r:1 Gb1 Gb2:2 Db2:1 r Gb1:2 r:1 F2 Gb2:2 Db2:1 Bb1 | C2:2 r:1 C2 r Bb1 G1 C2 r G1 Bb1 Db2 r E2 C2 B1`,
        sub: "F1:6 r:2 F1:4 C2 | C2:6 r:2 C2:4 Eb2 | Db2:6 r:2 Db2:4 Ab1 | Eb2:6 r:2 Eb2:4 G1 | F1:6 r:2 F1:4 A1 | Bb1:6 r:2 Bb1:4 Db2 | Gb1:6 r:2 Gb1:4 Bb1 | C2:6 r:2 C2:4 C2",
        stab: "![Ab3 C4 Eb4 F4]:2 r:5 [Ab3 C4 Eb4 F4]:2 r:7 | r:7 [Ab3 Bb3 Eb4 Ab4]:2 r:7 | ![Ab3 C4 Eb4 F4]:2 r:5 [Ab3 C4 Eb4 F4]:2 r:7 | r:7 [G3 Bb3 Eb4 F4]:2 r:7 | ![Ab3 C4 Eb4 F4]:2 r:5 [Ab3 C4 Eb4 F4]:2 r:7 | r:7 [Ab3 Bb3 Db4 F4]:2 r:7 | ![Gb3 Bb3 Db4 F4]:2 r:5 [Gb3 Bb3 Db4 F4]:2 r:7 | ![G3 Bb3 Db4 E4]:2 r:2 ([G3 Bb3 Db4 E4]:2 r:2)3",
        pad: "@x---------------",
        solo: `F4:1 Ab4 C5 Eb5 /F5:6~ Eb5:1 C5 Eb5:2 r | r:2 C5:1 Eb5 /G5:4~ =Ab5:2 G5:1 Eb5 C5:2 Bb4 | Ab4:4~ r F5:1 Ab5 F5 Eb5 Db5:2 C5 | Bb4:6~ r:2 G5:1 Bb5 G5 F5 Eb5:2 F5
          | /Ab5:6 =C6:2 =Ab5:4~ r | r:2 F5:1 Ab5 /Db6:4~ C6:2 Ab5 F5 Db5 | F5:3 Gb5:1 F5:2 Db5 Bb4 Db5 F5 Ab5 | G5:4~ E5:1 G5 Bb5 Db6 C6:2 Bb5 G5 E5`,
        spark: "@..a...a...a...a.",
        toms: "(..........h...m.)3 ......h..m..l.l.",
        second: "r:16 | r:16 | r:16 | r:16 | C5:12 Eb5:4 | F5:12 Bb4:4 | Bb4:12 Db5:4 | E5:12 r:4",
      },
    },
    // round the circle of fifths with two leads, the bass walking underneath
    solo2: {
      bars: 8,
      chords: "Bbm9 | Ebadd9 | Abmaj9 | Dbmaj9 | Gbmaj7 | C7sus C7 | Fm7 | C7b9/E",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x.......x.......)3 x.......x....... (x.......x..x....)2 x.......x....... x...x...x.x.xxxx",
        gate: "(....x.......x...)7 ....x.......xxxX",
        hat: "xoxxxoxxxoxxxoxx",
        open: "(..x...x...x...x.)7 ..x...x.........",
        tom: "(................)3 ..........hhmmll (................)4",
        bass: `Bb1:2 Db2 F2 Db2 Ab2 F2 Db2 D2 | Eb2:2 G2 Bb2 G2 Eb2 Db2 C2 Bb1 | Ab1:2 C2 Eb2 G2 Ab2 Eb2 C2 Ab1 | Db2:2 F2 Ab2 F2 Db2 C2 Bb1 Ab1
          | Gb1:2 Bb1 Db2 F2 Gb2 Db2 Bb1 Gb1 | C2:2 F2 G2 Bb2 E2 G2 C2 E2 | F2:2 C2 Ab1 C2 F1 Ab1 C2 Eb2 | E2:2 C2 Db2 C2 Bb1 G1 E1 G1`,
        sub: "Bb1:12 r:4 | Eb2:12 r:4 | Ab1:12 r:4 | Db2:12 r:4 | Gb1:12 r:4 | C2:8 E2:4 r | F1:12 r:4 | E1:12 r:4",
        chug: `(Bb2:2 Bb2:1 Bb2)4 | (Eb3:2 Eb3:1 Eb3)4 | (Ab2:2 Ab2:1 Ab2)4 | (Db3:2 Db3:1 Db3)4
          | (Gb2:2 Gb2:1 Gb2)4 | (C3:2 C3:1 C3)4 | (F2:2 F2:1 F2)4 | (C3:2 C3:1 C3)2 C3:2 C3 C3 C3`,
        pad: "@x---------------",
        solo: `/F5:3 Db5:1 F5:2 Ab5 =C6:4 Bb5:2 Ab5 | /G5:3 Eb5:1 G5:2 Bb5 =Db6:4 C6:2 Bb5 | Eb5:3 C5:1 Eb5:2 G5 =Bb5:4 Ab5:2 G5 | /F5:3 Db5:1 F5:2 Ab5 =C6:4~ r
          | Bb5:1 Ab5 Gb5 F5 Db5:2 F5 Bb5:1 Ab5 Gb5 F5 Db5:2 Bb4 | C5:1 F5 G5 Bb5 C6:4~ Bb5:1 G5 E5 G5 Bb5:4~
          | /C6:6~ =Eb6:2 =C6 Bb5:1 Ab5 G5:2 F5 | /Db6:4~ C6:1 Bb5 G5 E5 /G5:6~ r:2`,
        lead2: `/Db5:3 Bb4:1 Db5:2 F5 =Ab5:4 G5:2 F5 | /Eb5:3 Bb4:1 Eb5:2 G5 =Bb5:4 Ab5:2 G5 | C5:3 Ab4:1 C5:2 Eb5 =G5:4 F5:2 Eb5 | /Db5:3 Ab4:1 Db5:2 F5 =Ab5:4~ r
          | r:16 | r:16 | /Ab5:6~ =C6:2 =Ab5 G5:1 F5 Eb5:2 C5 | r:16`,
        brass: "r:16 | r:16 | r:16 | r:8 ![Ab3 C4 F4]:1 r:2 ![C4 F4 Ab4]:3 r:2 | r:16 | r:16 | r:16 | r:8 ![G3 Bb3 E4]:2 r ![Bb3 Db4 G4] r",
        toms: "(..........h...m.)3 ......h..m..l.l.",
        spark: "@a...a...a...a...",
        glow: "@x---------------",
      },
    },

    // ── D: above the cloud. Half time, the bass stepping down by semitones ──
    bridge: {
      bars: 8,
      v: 0.82,
      chords: "Abmaj9 | Ebadd9/G | Gbmaj7 | Dbadd9/F | Abmaj9 | Ebadd9/G | Gbmaj7 | C7sus C7",
      parts: {
        crash: "x............... (................)7",
        kick: "(x.........x.....)3 x.........x...x. (x.........x.....)3 x...x...x.x.xxxx",
        gate: "(........x.......)7 ........x...xxxX",
        ghost: "(...............o)3 .............o.o (...............o)4",
        ride: "(x...x.o.x...x.o.)7 x...x...x...x...",
        bass: `v80 Ab1:8 r:2 C2 Eb2 G2 | G1:8 r:2 Bb1 Eb2 Bb1 | Gb1:8 r:2 Bb1 Db2 F2 | F1:8 r:2 Ab1 Db2 Ab1
          | Ab1:8 r:2 C2 Eb2 G2 | G1:8 r:2 Bb1 Eb2 G2 | Gb1:8 r:2 Db2 Gb2 Db2 | C2:8 C2:2 G1 E1 G1`,
        sub: "Ab1:14 r:2 | G1:14 r:2 | Gb1:14 r:2 | F1:14 r:2 | Ab1:14 r:2 | G1:14 r:2 | Gb1:14 r:2 | C2:8 C2",
        choir: "@x---------------",
        pad: "@x---------------",
        arp: "@4567876545678765",
        melody: `/Eb5:6~ C5:2 Bb4:4 C5 | Bb4:10~ r:2 G4 Bb4 | /Db5:6~ Bb4:2 F4:4 Bb4 | Ab4:12~ r:4
          | /Eb5:6~ C5:2 Bb4:4 C5 | /G5:6~ F5:2 Eb5:4 Bb4 | /F5:6~ Db5:2 Bb4:4 Db5 | F5:8~ E5:6 r:2`,
        horn: "r:16 | r:12 Eb4:2 G4 | F4:12 Db4:4 | r:8 Db4:2 F4 Ab4:4 | G4:12 r:4 | Bb3:8 Eb4 | Db4:8 F4 | G4:8~ G4:4 Bb4",
        timp: "r:16 | r:16 | r:16 | r:16 | Ab2:4 r:12 | r:16 | r:16 | C3:2 r:6 (C3:1)8",
        riser: "(................)7 x...............",
        spark: "@a.....a.....a...",
      },
    },

    // ── stop time: the whole band strikes, the siren answers ──
    parley: {
      bars: 4,
      v: 0.98,
      chords: "Fm7 | Fm7 | Gbmaj7 | C7b9",
      parts: {
        crash: "x............... ................ x............... ................",
        kick: "x.xx..x.x..xx.x. x...x...x...x... x.xx..x.x..xx.x. x...x...x.x.x.x.",
        gate: "(....x.......x...)3 ....x.......xxxX",
        hat: "x...x...x...x... xoxoxoxoxoxoxoxo x...x...x...x... xoxoxoxoxoxoxoxo",
        tom: "................ ..............hm ................ ........hhmmll..",
        bass: `F1:1 r F1 Ab1:2 r:1 F1 r Eb2:2 r:1 C2 Eb2 r F1 r | r:1 F1 F2 F1 r F1 C2 Eb2 r F1 F2 C2 r Eb2 F2 F1
          | Gb1:1 r Gb1 Bb1:2 r:1 Gb1 r F2:2 r:1 Db2 F2 r Gb1 r | r:1 C2 C2 E2 r G1 Bb1 C2 r Db2 C2 Bb1 r G1 E1 G1`,
        sub: "F1:1 r F1 Ab1:2 r:1 F1 r Eb1:2 r:1 C2 Eb2 r F1 r | (r:1 F1:3)4 | Gb1:1 r Gb1 Bb1:2 r:1 Gb1 r F1:2 r:1 Db2 F1 r Gb1 r | (r:1 C2:3)4",
        chug: "F2:1 r F2 Ab2:2 r:1 F2 r Eb3:2 r:1 C3 Eb3 r F2 r | r:16 | Gb2:1 r Gb2 Bb2:2 r:1 Gb2 r F3:2 r:1 Db3 F3 r Gb2 r | r:16",
        brass: "!F4:1 r F4 !Ab4:2 r:1 F4 r !Eb4:2 r:1 C4 Eb4 r F4 r | r:16 | !Gb4:1 r Gb4 !Bb4:2 r:1 Gb4 r !F4:2 r:1 Db4 F4 r Gb4 r | r:16",
        horn: "!C4:1 r C4 !Eb4:2 r:1 C4 r !Bb3:2 r:1 Ab3 Bb3 r C4 r | r:16 | !Db4:1 r Db4 !F4:2 r:1 Db4 r !Db4:2 r:1 Bb3 Db4 r Db4 r | r:16",
        hit: "F2:4 r:12 | r:16 | Gb2:4 r:12 | r:16",
        lead: "r:16 | r:2 C5:1 Eb5 F5:2 /Ab5:4~ F5:2 Eb5:1 C5 Eb5:2 | r:16 | r:2 G4:1 Bb4 C5:2 /E5:4~ G5:2 Bb5:4~",
        arp: "r:16 | (F4:1 Ab4 C5 Eb5)4 | r:16 | (G4:1 Bb4 Db5 E5)4",
        pad: "@................ x--------------- ................ x---------------",
        glow: "@x---------------",
      },
    },

    // the siren again, in two voices over a half-open kit
    siren2: {
      bars: 8,
      chords: "Fm9 | Cm7/Eb | Dbadd9 | Ebm9 | Fm7 | Bbm7 | Ab/C | Ebsus Eb",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x...x...x...x...)3 x...x...x...x.x. (x...x...x...x...)3 x...x...x.x.x...",
        gate: "(....x.......x...)7 ....x.......x.xX",
        ghost: "(.......o..o....o)3 .......o..o...oo (.......o..o....o)3 .......o..oo....",
        hat: "(xxoxxxoxxxoxxxox)3 xxoxxxoxxoxoxoxo",
        open: "..x...x...x...x.",
        clap: "....x.......x...",
        bass: `F1:1 F1 F2 F1 r C2 Eb2 F2 r F1 F2 C2 r Ab1 Bb1 C2 | Eb1:1 Eb1 Eb2 Eb1 r Bb1 Db2 Eb2 r Eb1 Eb2 Bb1 r G1 Bb1 C2
          | Db2:1 Db2 Ab2 Db2 r F2 Ab2 F2 r Db2 Ab2 F2 r Db2 C2 Ab1 | Eb1:1 Eb1 Eb2 Eb1 r Bb1 Db2 Eb2 r Gb2 F2 Db2 r Bb1 Gb1 E1
          | F1:1 F1 F2 F1 r C2 Ab1 C2 r F2 Eb2 C2 r Ab1 C2 A1 | Bb1:1 Bb1 Bb2 Bb1 r F2 Ab2 Bb2 r Bb1 Db2 F2 r Db2 Bb1 B1
          | C2:1 C2 Ab2 C2 r Eb2 F2 Ab2 r C2 Eb2 C2 r Ab1 C2 D2 | Eb2:1 Eb2 Bb1 Eb2 r G2 Bb1 Eb2 r G1 Bb1 Eb2 r G2 F2 Eb2`,
        sub: `F1:3 r:2 F1:3 r:1 F1:3 r:1 Ab1:3 | Eb1:3 r:2 Eb1:3 r:1 Eb1:3 r:1 G1:3 | Db2:3 r:2 Db2:3 r:1 Db2:3 r:1 Ab1:3 | Eb1:3 r:2 Eb1:3 r:1 Gb1:3 r:1 Bb1:3
          | F1:3 r:2 F1:3 r:1 F1:3 r:1 Ab1:3 | Bb1:3 r:2 Bb1:3 r:1 Bb1:3 r:1 Db2:3 | C2:3 r:2 C2:3 r:1 C2:3 r:1 Ab1:3 | Eb1:3 r:2 Eb1:3 r:1 G1:3 r:1 Bb1:3`,
        pad: "@x---------------",
        chug: `F2:6 r:2 F2:2 r:2 F2:4 | Eb3:6 r:2 Eb3:2 r:2 Eb3:4 | Db3:6 r:2 Db3:2 r:2 Db3:4 | Eb3:6 r:2 Eb3:2 r:2 Eb3:4
          | F2:6 r:2 F2:2 r:2 F2:4 | Bb2:6 r:2 Bb2:2 r:2 Bb2:4 | C3:6 r:2 C3:2 r:2 C3:4 | Eb3:6 r:2 Eb3:2 Eb3 Eb3 r`,
        arp: "@a-a-a-a-a-a-a-a-",
        horn: "r:10 C4:2 Eb4 G4 | G4:6 r:4 Bb3:2 C4 Eb4 | r:16 | r:10 Db4:2 Gb4 Bb4 | r:10 C4:2 Eb4 G4 | F4:6 r:4 Db4:2 F4 Ab4 | r:16 | r:10 !G4:2 Bb4 Eb5",
        lead: `/F5:6 =Ab5:2 =F5:4~ r:2 C5:1 Eb5 | /Eb5:6 =G5:2 =Eb5:4~ r | Db5:6~ Eb5:6~ Db5:2 Eb5 | /F5:10~ r:6
          | /Ab5:6 =C6:2 =Ab5:4~ r:2 G5 | /F5:6 =Ab5:2 =F5:4~ r:2 Ab5 | C6:3 Bb5:1 Ab5:2 Eb5:4 r:2 Ab5 C6 | /Bb5:6~ Ab5:2 G5:6~ r:2`,
        lead2: `/C5:6 =Eb5:2 =C5:4~ r:2 Ab4:1 C5 | /Bb4:6 =Eb5:2 =Bb4:4~ r | Ab4:6~ C5:6~ Ab4:2 C5 | /Db5:10~ r:6
          | /Eb5:6 =Ab5:2 =Eb5:4~ r:2 Eb5 | /Db5:6 =F5:2 =Db5:4~ r:2 F5 | Ab5:3 Eb5:1 Eb5:2 C5:4 r:2 Eb5 Ab5 | F5:8~ Eb5:6~ r:2`,
        second: "r:16 | r:12 C5:2 Eb5 | F5:12~ r:4 | r:10 Gb5:2 F5 Db5 | r:16 | r:12 Db5:2 F5 | Eb5:12~ r:4 | Bb4:8 Eb5:4 r:2 Bb5",
        toms: "(..........h...m.)3 ......h..m..l.l.",
        spark: "@7654765476547654",
        glow: "@x---------------",
      },
    },
    // and past the top of it: a step higher every bar, the horns coming down
    crest: {
      bars: 8,
      chords: "Bbm7 | Cm7 | Dbmaj9 | Ebadd9 | Fm7/Ab | Bbm7 | Gbmaj7 | C7sus C7",
      parts: {
        crash: "x............... ................ x............... ................ x............... (................)3",
        kick: "(x...x...x...x...)3 x...x...x...x.x. (x...x...x...x..x)2 x..x..x...x..x.. x..x..x.x.x.x.x.",
        gate: "(....x.......x...)3 ....x.......x..x (....x.......x...)3 ....x...x.x.xxxX",
        ghost: "(.......o..o....o)6 .o.....o.o.....o ................",
        hat: "xxoxxxoxxxoxxxox",
        open: "..x...x...x...x.",
        clap: "....x.......x...",
        tom: "(................)3 ........h..m..l. (................)3 ........hhmmllll",
        bass: `Bb1:1 Bb1 Bb2 Bb1 r Db2 F2 Ab2 r Bb1 Bb2 F2 r Db2 Bb1 B1 | C2:1 C2 C3 C2 r Eb2 G2 Bb2 r C2 C3 G2 r Eb2 C2 C2
          | Db2:1 Db2 Ab2 Db2 r F2 Ab2 Db3 r Db2 Ab2 F2 r Db2 Db2 D2 | Eb2:1 Eb2 Bb2 Eb2 r G2 Bb2 Eb3 r Eb2 Bb2 G2 r Eb2 Bb1 G1
          | Ab1:1 Ab1 Ab2 Ab1 r C2 Eb2 G2 r Ab1 Ab2 Eb2 r C2 Ab1 A1 | Bb1:1 Bb1 Bb2 Bb1 r Db2 F2 Ab2 r Bb1 Ab2 F2 r Db2 Bb1 Ab1
          | Gb1:2 r:1 Gb1 Db2 Gb1 r F2 Gb2:2 r:1 F2 Db2 r Gb1 Bb1 | C2:2 r:1 C2 G1 C2 r Bb1 r C2 r E2 r G1 r E1`,
        sub: `Bb1:3 r:2 Bb1:3 r:1 Bb1:3 r:1 F1:3 | C2:3 r:2 C2:3 r:1 C2:3 r:1 G1:3 | Db2:3 r:2 Db2:3 r:1 Db2:3 r:1 Ab1:3 | Eb2:3 r:2 Eb2:3 r:1 Eb2:3 r:1 Bb1:3
          | Ab1:3 r:2 Ab1:3 r:1 Ab1:3 r:1 C2:3 | Bb1:3 r:2 Bb1:3 r:1 Bb1:3 r:1 F1:3 | Gb1:5 r:2 Gb1:3 r:1 Db2:2 r:1 Bb1:2 | C2:5 r:2 C2:1 r C2 r E1 r G1 r E1`,
        pad: "@x---------------",
        chug: `(Bb2:2 r:1 Bb2)2 Bb2:2 r Bb2:4 | (C3:2 r:1 C3)2 C3:2 r C3:4 | (Db3:2 r:1 Db3)2 Db3:2 r Db3:4 | (Eb3:2 r:1 Eb3)2 Eb3:2 r Eb3:4
          | (Ab2:2 r:1 Ab2)2 Ab2:2 r Ab2:4 | (Bb2:2 r:1 Bb2)2 Bb2:2 r Bb2:4 | Gb2:6 Gb2:4 Gb2:6 | C3:6 C3:2 C3 C3 C3 C3`,
        arp: "@4567876545678765",
        horn: `Ab4:6 F4:2 Db4:8 | G4:6 Eb4:2 C4:8 | F4:6 Eb4:2 C4:4 Ab4 | G4:6 F4:2 Eb4:8 | Ab4:6 G4:2 Eb4:8 | F4:4 Ab4 F4 Db4 | Db4:8 F4 | F4:8~ E4:4 G4`,
        lead: `/F5:6 =Ab5:2 =F5:4~ r:2 Ab5 | /G5:6 =Bb5:2 =G5:4~ r:2 Bb5 | /Ab5:6 =C6:2 =Ab5:4~ r:2 C6 | /Bb5:6 =Eb6:2 =Bb5:6~ r:2
          | /C6:6 =Eb6:2 =C6:4~ r | Db6:4 C6 Ab5 F5 | /Bb5:6 =Db6:2 =Bb5:4~ Ab5 | /F5:6~ G5:2 E5:6~ r:2`,
        lead2: `/Db5:6 =F5:2 =Db5:4~ r:2 F5 | /Eb5:6 =G5:2 =Eb5:4~ r:2 G5 | /F5:6 =Ab5:2 =F5:4~ r:2 Ab5 | /G5:6 =Bb5:2 =G5:6~ r:2
          | /Ab5:6 =C6:2 =Ab5:4~ r | Bb5:4 Ab5 F5 Db5 | /F5:6 =Bb5:2 =F5:4~ Eb5 | /C5:8~ Bb4:6~ r:2`,
        toms: "(..........h...m.)3 ......h..m..l.l.",
        spark: "@a-a-a-a-a-a-a-a-",
        glow: "@x---------------",
      },
    },

    // ── LIGHTNING WATCH: a held breath, and two voices far out to either side.
    // They call in the order the strikes come, and as far apart (2.6 s):
    // starboard, port, starboard ──
    watch: {
      bars: 8,
      bpm: 138,
      chords: "Fm | Gbmaj7 | Fm | C7b9/E | Fm | Gbmaj7 | Bbm7 | C7b9",
      parts: {
        kick2: "(x..x......x.....)3 x..x......x.x... (x..x......x.....)3 x..x..x..x..x.x.",
        rim: "x..x..x..x..x.x.",
        hat: "(x.xxx.xxx.xxx.xx)3 xxxxxxxxxxxxxxxx",
        open: "(......x.......x.)8",
        ghost: "(....o..o....o.oo)7 ....o.o.o.o.xxxX",
        bass: `(F1:1 r:2)2 F1:1 r:3 F1:1 r:2 Ab1:1 F1 r | (Gb1:1 r:2)2 Gb1:1 r:3 Gb1:1 r:2 Bb1:1 Gb1 r | (F1:1 r:2)2 F1:1 r:3 F1:1 r:2 Ab1:1 F1 r | (E1:1 r:2)2 E1:1 r:3 E1:1 r:2 G1:1 Bb1 r
          | (F1:1 r:2)2 F1:1 r:3 F1:1 r:2 Ab1:1 C2 r | (Gb1:1 r:2)2 Gb1:1 r:3 Gb1:1 r:2 Bb1:1 Db2 r | (Bb1:1 r:2)2 Bb1:1 r:3 Bb1:1 r:2 Db2:1 Bb1 r | (C2:1 r:2)2 C2:1 r:3 C2:1 r G1 r E1 r`,
        sub: "F1:8 r | Gb1:8 r | F1:8 r | E1:8 r | F1:8 r | Gb1:8 r | Bb1:8 r | C2:8 E1:4 r",
        starboard: "r:16 | (F5:2 =Bb5 =F5 r)2 | r:16 | r:16 | (Ab5:2 =C6 =Ab5 r)2 | r:16 | r:16 | (G5:2 =Bb5 =G5 r)2",
        port: "r:16 | r:16 | r:8 F5:2 =Ab5 =F5 r | G5:2 =Bb5 =G5 r:10 | r:16 | r:8 F5:2 =Bb5 =F5 r | F5:2 =Ab5 =F5 r:10 | r:16",
        air: "@x---------------",
        arp2: "@7.7.7...7.7.7... 7.7.7...7.7.7.7.",
        timp: "F2:4 r:12 | r:16 | r:16 | r:8 v45 (E2:1)8 | v100 F2:4 r:12 | r:16 | Bb2:4 r:12 | C3:4 r v60 (C3:1)8",
        horn: "r:16 | r:16 | r:16 | r:8 Bb3:8 | C4:16 | Db4:16 | F4:8 Ab4 | G4:8 Bb4",
        riser: "(................)7 x...............",
      },
    },

    // ── SQUALL: the verse's wail at double speed, everything else with it ──
    squall: {
      bars: 8,
      bpm: 154,
      chords: "Fm7 | Gbmaj7 | Ebm9 | C7b9 | Fm7 | Dbmaj9 | Bbm7 | C7sus C7",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick2: "(x.x...x.x.x...x.)3 x.x...x.x.x.x.x. (x.x...x.x.x...x.)3 x.x.x.x.x.x.xxxx",
        gate: "(....x.......x...)3 ....x.......x.xX (....x.......x...)3 ....x...x.x.xxxX",
        ghost: "(.o.o...o.o.o...o)7 ................",
        hat: "xoxoxoxoxoxoxoxo",
        open: "..x...x...x...x.",
        tom: "(................)3 ........hhmmllll (................)4",
        bass: `r:1 F1 r F1 Ab1 F1 r Eb2 r F2 r C2 Eb2 F1 r Ab1 | r:1 Gb1 r Gb1 Bb1 Gb1 r F2 r Gb2 r Db2 F2 Gb1 r Bb1
          | r:1 Eb2 r Eb2 Gb2 Eb2 r Db2 r Eb2 r Bb1 Db2 Eb2 r Bb1 | r:1 C2 r C2 E2 C2 r Bb1 r C2 r G1 r E1 r G1
          | r:1 F1 r F1 Ab1 F1 r Eb2 r F2 r C2 Eb2 F2 r Ab2 | r:1 Db2 r Db2 F2 Db2 r C2 r Db2 r Ab1 C2 Db2 r F2
          | r:1 Bb1 r Bb1 Db2 Bb1 r Ab1 r Bb1 r F2 Ab2 Bb2 r Db2 | r:1 C2 r C2 r G1 r C2 r E1 r G1 r E2 D2 C2`,
        sub: `F1:2 r:1 F1:3 r:2 F1 r:1 C2:3 r:2 | Gb1:2 r:1 Gb1:3 r:2 Gb1 r:1 Db2:3 r:2 | Eb1:2 r:1 Eb1:3 r:2 Eb1 r:1 Bb1:3 r:2 | C2:2 r:1 C2:3 r:2 C2 r:1 G1:3 r:2
          | F1:2 r:1 F1:3 r:2 F1 r:1 C2:3 r:2 | Db2:2 r:1 Db2:3 r:2 Db2 r:1 Ab1:3 r:2 | Bb1:2 r:1 Bb1:3 r:2 Bb1 r:1 F1:3 r:2 | C2:2 r:1 C2:3 r:2 C2 r:1 E1:3 r:2`,
        chug: `(F2:1 F2 r F2)4 | (Gb2:1 Gb2 r Gb2)4 | (Eb3:1 Eb3 r Eb3)4 | (C3:1 C3 r C3)3 C3 C3 C3 C3
          | (F2:1 F2 r F2)4 | (Db3:1 Db3 r Db3)4 | (Bb2:1 Bb2 r Bb2)4 | (C3:2 r)2 C3 C3 C3 C3`,
        brass: `r:12 ![Ab3 C4 F4]:1 r ![C4 F4 Ab4]:2 | r:12 ![Bb3 Db4 F4]:1 r ![Db4 F4 Bb4]:2 | r:12 ![Bb3 Db4 Gb4]:1 r ![Db4 Gb4 Bb4]:2 | ![G3 Db4 E4]:2 r:10 [G3 Bb3 E4]:2 r
          | r:12 ![Ab3 C4 F4]:1 r ![C4 F4 Ab4]:2 | r:12 ![Ab3 C4 F4]:1 r ![C4 F4 Ab4]:2 | r:8 [Bb3 Db4 F4]:4 [Db4 F4 Ab4] | ![C4 F4 G4]:8 ![C4 E4 G4]`,
        hit: "F2:4 r:12 | r:16 | r:16 | C3:4 r:12 | F2:4 r:12 | r:16 | r:16 | C3:4 r:12",
        pad: "@x---------------",
        arp: "@4567456745674567",
        lead: `F5:1 F5 /Ab5:2 F5:1 F5 Eb5:2 F5:1 F5 /Ab5:2 C6 Ab5 | Gb5:1 Gb5 /Bb5:2 Gb5:1 Gb5 F5:2 Gb5:1 Gb5 /Bb5:2 Db6 Bb5
          | Eb5:1 Eb5 /Gb5:2 Eb5:1 Eb5 Db5:2 Eb5:1 Eb5 /Gb5:2 Bb5 Gb5 | E5:2 G5 Bb5 /Db6:4~ C6:1 Bb5 G5 E5 r:2
          | F5:1 F5 /Ab5:2 F5:1 F5 Eb5:2 F5:1 F5 /Ab5:2 C6 Ab5 | Ab5:2 F5:1 F5 Ab5:2 C6 Ab5:1 Bb5 Ab5:2 F5 Eb5
          | Db6:4~ C6:2 Bb5 Ab5 F5 Db5 F5 | G5:2 F5:1 G5 /C6:4~ Bb5:2 G5 E5 r`,
      },
    },
    // a tune of its own over the same downpour: it starts at the top and comes
    // down, where the siren starts low and climbs, over a bass in octaves
    squall2: {
      bars: 8,
      bpm: 154,
      chords: "Dbmaj9 | Ebadd9 | Fm7 | Ab/C | Dbmaj9 | Ebm9 | Gbmaj7 | C7sus C7",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick2: "(x...x...x...x...)3 x...x...x...x.x. (x...x...x...x...)3 x...x...x.x.xxxx",
        gate: "(....x.......x...)7 ....x.x.x.x.xxxX",
        ghost: "(..o....o..o....o)7 ................",
        hat: "xxoxxxoxxxoxxxox",
        open: "..x...x...x...x.",
        clap: "....x.......x...",
        tom: "(................)3 ..........hhmmll (................)4",
        bass: `Db2:2 Db3 (r:1 Db2 Db3:2)2 r:1 Db2 Db2 D2 | Eb2:2 Eb3 (r:1 Eb2 Eb3:2)2 r:1 Eb2 Eb2 E2
          | F1:2 F2 (r:1 F1 F2:2)2 r:1 Eb2 C2 Ab1 | C2:2 C3 (r:1 C2 C3:2)2 r:1 Ab1 Bb1 C2
          | Db2:2 Db3 (r:1 Db2 Db3:2)2 r:1 Ab1 Db2 D2 | Eb2:2 Eb3 (r:1 Eb2 Eb3:2)2 r:1 Db2 Bb1 Ab1
          | Gb1:2 Gb2 (r:1 Gb1 Gb2:2)2 r:1 Db2 Bb1 B1 | C2:2 C3 r:1 C2 C3:2 r:1 E2 G2:2 r:1 Bb1 G1 E1`,
        sub: `Db2:3 r:2 Db2:3 r:1 Db2:3 r:1 Ab1:3 | Eb2:3 r:2 Eb2:3 r:1 Eb2:3 r:1 Bb1:3 | F1:3 r:2 F1:3 r:1 F1:3 r:1 C2:3 | C2:3 r:2 C2:3 r:1 C2:3 r:1 Ab1:3
          | Db2:3 r:2 Db2:3 r:1 Db2:3 r:1 Ab1:3 | Eb1:3 r:2 Eb1:3 r:1 Eb1:3 r:1 Bb1:3 | Gb1:3 r:2 Gb1:3 r:1 Gb1:3 r:1 Bb1:3 | C2:3 r:2 C2:3 r:1 C2:3 r:1 E1:3`,
        chug: `(Db3:2 Db3:1 Db3)4 | (Eb3:2 Eb3:1 Eb3)4 | (F2:2 F2:1 F2)4 | (C3:2 C3:1 C3)4
          | (Db3:2 Db3:1 Db3)4 | (Eb3:2 Eb3:1 Eb3)4 | (Gb2:2 Gb2:1 Gb2)4 | (C3:2 C3:1 C3)2 C3:2 C3 C3 C3`,
        brass: "@............x.X- ............x.X- ................ ..........x..X-- ............x.X- ............x.X- x--x--x--------- X------x--x--X--",
        pad: "@x---------------",
        arp2: "@4567654745676547",
        arp: "@a-a-a-a-a-a-a-a-",
        lead: `v92 /C6:6~ Bb5:2 Ab5:4 F5:2 Ab5 | /G5:6 =Bb5:2 =G5:4~ r | r:2 C5 F5 G5 Ab5:4 G5:2 F5 | /Eb5:10~ r:6
          | /C6:6 =Eb6:2 =C6:4~ Ab5:2 C6 | /Db6:6~ Bb5:2 F5:4 Gb5:2 Bb5 | Bb5:3 Db6 Bb5:2 F5:4 Bb5:2 Db6 | /C6:6~ Bb5:2 G5 Bb5 G5 E5`,
        lead2: `/Ab5:6~ F5:2 F5:4 C5:2 F5 | /Eb5:6 =G5:2 =Eb5:4~ r | r:2 Ab4 C5 Eb5 F5:4 Eb5:2 C5 | /C5:10~ r:6
          | /Ab5:6 =C6:2 =Ab5:4~ F5:2 Ab5 | /Bb5:6~ Gb5:2 Db5:4 Eb5:2 F5 | Gb5:3 Bb5 Gb5:2 Db5:4 F5:2 Bb5 | /G5:6~ F5:2 E5 G5 E5 Bb4`,
      },
    },

    // ── THE EYE: dead calm, one tone, a heartbeat ──
    calm: {
      bars: 2,
      v: 0.72,
      chords: "Fm9 | Bbm9 Gbmaj7",
      parts: {
        tone: "C6:16 | -:8 =Bb5:8",
        air: "@x--------------- x-------x-------",
        sub: "F1:16 | Bb1:8 Gb1",
        kick: "x.o............. x.o.....x.o.....",
        needle: "r:10 F5:2 =Ab5 =F5 | r:16",
      },
    },
    // the sky opening round the ship
    clearing: {
      bars: 4,
      v: 0.84,
      chords: "Db | Eb | Db | Ebsus Eb",
      parts: {
        kick: "(x.......x.......)2 x...x...x...x... x...x...x.x.xxxx",
        ride: "(x...x...x...x...)2 (x.x.x.x.x.x.x.x.)2",
        ghost: "(................)2 ....o.......o.o. o.o.o.o.xoxoxxxX",
        sub: "Db2:16 | Eb2:16 | Db2:16 | Eb2:8 Eb2",
        choir: "@x---------------",
        pad: "@x---------------",
        arp: "v50 (Ab4:1 Db5 F5 Ab5)4 | v65 (Bb4:1 Eb5 G5 Bb5)4 | v80 (Ab4:1 Db5 F5 Ab5)4 | v95 (Bb4:1 Eb5 F5 Ab5)2 (Bb4 Eb5 G5 Bb5)2",
        horn: "F4:6 Ab4:2 F4:8 | G4:6 Bb4:2 G4:8 | Ab4:6 F4:2 Ab4:4 C5 | Bb4:16",
        timp: "Db2:16 | Eb2:16 | Db2:16 | (Eb2:1)16",
        tone: "Ab5:16 | G5:16 | F5:16 | r:16",
        riser: "(................)2 x............... ................",
      },
    },
    // and the siren with its third turned major
    dawn: {
      bars: 8,
      chords: "F | Eb | Db | Eb | F/A | Bb | Db Eb | F",
      parts: {
        crash: "x............... (................)3 x............... (................)2 x...............",
        kick: "(x...x...x...x...)3 x...x...x...x.x. (x...x...x...x...)3 x...x...x.x.x...",
        gate: "(....x.......x...)7 ....x.......x.xX",
        ghost: "(.......o..o....o)7 ................",
        hat: "x.ooxo.ox.ooxo.o",
        open: "..x...x...x...x.",
        clap: "....x.......x...",
        tom: "(................)3 ........h..m..l. (................)3 ........hhmmll..",
        bass: `F1:1 F1 F2 F1 r F1 C2 F2 r F1 A1 C2 r F2 C2 A1 | Eb1:1 Eb1 Eb2 Eb1 r Eb1 Bb1 Eb2 r G1 Bb1 Eb2 r G2 Eb2 D2
          | Db2:1 Db2 Ab2 Db2 r Db2 F2 Ab2 r Db2 Ab2 F2 r Db2 Ab1 Db2 | Eb2:1 Eb2 Bb2 Eb2 r G1 Bb1 Eb2 r Eb2 G2 Eb2 r Bb1 G1 G1
          | A1:1 A1 A2 A1 r A1 C2 F2 r A1 F2 C2 r A1 A1 A1 | Bb1:1 Bb1 Bb2 Bb1 r Bb1 D2 F2 r Bb1 F2 D2 r Bb1 C2 C2
          | Db2:1 Db2 Ab2 Db2 r Db2 F2 Ab2 Eb2 Eb2 Bb2 Eb2 r G1 Bb1 Eb2 | F1:1 F1 F2 F1 r F1 A1 C2 r F2 C2 A1 r F1 A1 C2`,
        sub: `F1:3 r:2 F1:3 r:1 F1:3 r:1 A1:3 | Eb1:3 r:2 Eb1:3 r:1 Eb1:3 r:1 G1:3 | Db2:3 r:2 Db2:3 r:1 Db2:3 r:1 Ab1:3 | Eb2:3 r:2 Eb2:3 r:1 Eb2:3 r:1 G1:3
          | A1:3 r:2 A1:3 r:1 A1:3 r:1 A1:3 | Bb1:3 r:2 Bb1:3 r:1 Bb1:3 r:1 D2:3 | Db2:3 r:2 Db2:3 Eb2:3 r:2 Eb2:3 | F1:3 r:2 F1:3 r:1 F1:3 r:1 C2:3`,
        pad: "@x---------------",
        choir: "@x---------------",
        timp: "F2:8 C3 | Eb2:16 | Db2:16 | Eb2:16 | F2:8 C3 | Bb2:16 | Db2:8 Eb2 | F2:8 C3:4 F2",
        arp: "@4567876545678765",
        horn: "A3:6 C4:2 A3:8 | Bb3:6 Eb4:2 Bb3:8 | Ab3:8 Db4 | G4:6 F4:2 Eb4:8 | C4:6 F4:2 C4:8 | D4:8 F4 | Ab4:8 Bb4 | C5:12 r:4",
        lead: `/F5:6 =A5:2 =F5:4~ r:2 C5:1 Eb5 | /Eb5:6 =G5:2 =Eb5:4~ r:2 Bb4 | /Db5:6 =F5:2 =Ab5:6~ r:2 | /Bb5:6~ Ab5:2 G5:4 Eb5
          | /A5:6 =C6:2 =A5:4~ r:2 G5 | /F5:6 =Bb5:2 =F5:4~ D5 | F5:4 Ab5 G5 Bb5 | /A5:6 =C6:2 =A5:6~ r:2`,
        lead2: `/C5:6 =F5:2 =C5:4~ r:2 A4:1 C5 | /Bb4:6 =Eb5:2 =Bb4:4~ r:2 G4 | /Ab4:6 =Db5:2 =F5:6~ r:2 | /G5:6~ F5:2 Eb5:4 Bb4
          | /F5:6 =A5:2 =F5:4~ r:2 C5 | /D5:6 =F5:2 =D5:4~ Bb4 | Db5:4 F5 Eb5 G5 | /F5:6 =A5:2 =F5:6~ r:2`,
        bell: "r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | (A5:1 C6 F6 C6)4",
      },
    },

    // ── the title: the siren heard from the shore ──
    title: {
      bars: 8,
      bpm: 112,
      chords: "Fm9 | Cm7/Eb | Dbadd9 | Ebm9 | Fm7 | Bbm7 | Ab/C | Ebsus Eb",
      parts: {
        air: "@x---------------",
        melody: `F4:6 =Ab4:2 =F4:4~ r:2 C4:1 Eb4 | Eb4:6 =G4:2 =Eb4:4~ r | Db4:6~ Eb4:6~ Db4:2 Eb4 | F4:10~ r:6
          | Ab4:6 =C5:2 =Ab4:4~ r:2 G4 | F4:6 =Ab4:2 =F4:4~ r | Eb4:4 Db4 C4 Db4 | Eb4:10~ r:6`,
        haze: "@................ ................ 4.5.6.7.6.5.4.5. 4.5.6.7.6.5.4.5. 4.5.6.7.6.5.4.5. 4.5.6.7.6.5.4.5. 4.5.6.7.6.5.4.5. 4.5.6.7.8.7.6.5.",
        sub: "r:16 | r:16 | Db2:14 r:2 | Eb1:14 r:2 | F1:14 r:2 | Bb1:14 r:2 | C2:14 r:2 | Eb1:14 r:2",
        kick: "(x.o.............)7 x.o.....x.x.....",
        rim: "(................)4 (......x.......x.)4",
        timp: "F2:16 | r:16 | r:16 | r:16 | F2:16 | r:16 | r:16 | r:8 v40 (Eb2:1)8",
        pad: "@................ ................ ................ ................ x--------------- x--------------- x--------------- x-------x-------",
      },
    },
    title2: {
      bars: 8,
      bpm: 112,
      chords: "Abmaj9 | Ebadd9/G | Gbmaj7 | Dbadd9/F | Gbmaj7 | C7sus C7 | Fm9 | Fm9",
      parts: {
        pad: "@x---------------",
        air: "@x---------------",
        bass: `v70 Ab1:6 r:2 Eb2 r G2 r | G1:6 r:2 Eb2 r Bb1 r | Gb1:6 r:2 Db2 r F2 r | F1:6 r:2 Db2 r Ab1 r
          | Gb1:6 r:2 Db2 r Bb1 r | C2:6 r:2 E2 r G1 r | F1:12 r:4 | r:16`,
        sub: "Ab1:14 r:2 | G1:14 r:2 | Gb1:14 r:2 | F1:14 r:2 | Gb1:14 r:2 | C2:14 r:2 | F1:16 | -:12 r:4",
        kick: "(x.......x.......)5 x.......x.x..... x............... ................",
        rim: "(....x.......x...)6 (................)2",
        hat: "(x.o.x.o.x.o.x.o.)6 (................)2",
        haze: "@4567876545678765 4567876545678765 4567876545678765 4567876545678765 4567876545678765 4567876545678765 4.5.6.7.8....... ................",
        melody: `Eb5:6~ C5:2 Bb4:4 C5 | Bb4:10~ r:2 G4 Bb4 | Db5:6~ Bb4:2 F4:4 Bb4 | Ab4:12~ r:4
          | F5:6~ Db5:2 Bb4:4 Db5 | C5:8~ Bb4:4 G4 | F4:6 =Ab4:2 =F4:8~ | r:16`,
        tone: "r:16 | r:16 | r:16 | r:16 | r:16 | r:16 | r:8 C6:8 | -:16",
        timp: "r:16 | r:16 | r:16 | r:16 | r:16 | r:8 v40 (C3:1)8 | v90 F2:16 | r:16",
      },
    },

    // ── the weather closes over her lights ──
    moored: {
      bars: 5,
      bpm: 92,
      chords: "Dbmaj9 | Ab/C | Gbmaj7 | C7sus C7 | Fm9",
      parts: {
        pad: "@x---------------",
        air: "@x---------------",
        melody: "F4:6 =Ab4:2 =F4:8~ | Eb4:6 =Ab4:2 =Eb4:8~ | Db4:6 =F4:2 =Db4:8~ | F4:8 E4 | C4:14~ r:2",
        sub: "Db2:14 r:2 | C2:14 r:2 | Gb1:14 r:2 | C2:14 r:2 | F1:16",
        haze: "@4...5...6...7... 4...5...6...7... 4...5...6...7... 4...5...6...7... 4...............",
        timp: "r:16 | r:16 | r:16 | r:16 | F2:16",
      },
    },

    // ── the log book: the bridge's falling bass at a walk ──
    log: {
      bars: 8,
      bpm: 126,
      chords: "Abmaj9 | Ebadd9/G | Gbmaj7 | Dbadd9/F | Abmaj9 | Ebadd9/G | Gbmaj7 | C7sus C7",
      parts: {
        kick: "(x.....x...x.....)7 x.....x...x...x.",
        rim: "....x.......x...",
        hat: "(x.oox.oox.oox.oo)3 x.oox.oox.oxoxoo",
        bass: `Ab1:3 r:1 Eb2:2 r G2 r:1 Eb2:1 C2:2 Bb1 | G1:3 r:1 Bb1:2 r Eb2 r:1 Bb1:1 G1:2 Bb1 | Gb1:3 r:1 Db2:2 r F2 r:1 Db2:1 Bb1:2 Gb1 | F1:3 r:1 Ab1:2 r Db2 r:1 Ab1:1 F1:2 G1
          | Ab1:3 r:1 Eb2:2 r G2 r:1 Eb2:1 C2:2 Bb1 | G1:3 r:1 Bb1:2 r Eb2 r:1 Bb1:1 G1:2 Bb1 | Gb1:3 r:1 Db2:2 r F2 r:1 Db2:1 Bb1:2 Gb1 | C2:3 r:1 G1:2 r E2 r:1 C2:1 G1:2 E1`,
        sub: "Ab1:6 r:10 | G1:6 r:10 | Gb1:6 r:10 | F1:6 r:10 | Ab1:6 r:10 | G1:6 r:10 | Gb1:6 r:10 | C2:6 r:10",
        pad: "@x---------------",
        arp: "@4.6.5.7.6.5.7.6.",
        melody: `r:4 Eb4:2 =G4 =Eb4 C4 r:4 | r:4 F4:2 =Bb4 =F4 Eb4 r:4 | r:4 F4:2 =Bb4 =F4 Db4 r:4 | Ab4:4 F4 Eb4:6~ r:2
          | r:4 Eb4:2 =G4 =Eb4 C4 r:4 | r:4 F4:2 =Bb4 =F4 G4 r:4 | Bb4:4 Db5:2 Bb4 F4:4 Bb4 | F4:8 E4:6~ r:2`,
        needle: "r:16 | r:12 Bb5:4 | r:16 | r:8 Ab5:2 =Db6 =Ab5 r | r:16 | r:12 Bb5:4 | r:16 | r:8 G5:2 =C6 =G5 r",
      },
    },

    // ── stingers ──
    fell: {
      bars: 1,
      bpm: 112,
      chords: "Gbmaj7 Fm9",
      parts: {
        lead: "v66 /Bb4:2 =Db5 =Bb4:1 F4 Eb4:2 C4:6~ r:2",
        brass: "v66 [Gb3 Bb3 Db4]:6 r:2 [Ab3 C4 Eb4]:6 r:2",
        sub: "v66 Gb1:6 r:2 F1:8",
        timp: "v66 Gb2:8 F2",
      },
    },
    caught: {
      bars: 1,
      chords: "Gbmaj7 Ebadd9",
      parts: {
        solo: "v78 F4:1 Bb4 Db5 F5 Bb5:2 =Db6 =Bb5:6~ r:2",
        brass: "v78 ![Gb3 Bb3 F4]:3 r:1 ![Gb3 Bb3 F4]:2 r ![G3 Bb3 Eb4]:6 r:2",
        timp: "v78 r:8 Eb2:8",
      },
    },
    jackpot: {
      bars: 1,
      chords: "Gbmaj7 F",
      parts: {
        brass: "v74 ![Gb3 Bb3 Db4]:2 r:1 ![Bb3 Db4 F4]:2 r:1 ![Db4 F4 Bb4]:2 ![C4 F4 A4]:6 r:2",
        horn: "v74 !Bb3:2 r:1 !Db4:2 r:1 !F4:2 !A4:6 r:2",
        lead: "v74 r:6 Bb5:2 /A5:2 =C6 =A5:4~",
        hit: "v74 Gb2:3 r:5 F2:8",
        timp: "v74 Gb2:3 Gb2 Gb2:2 F2:8",
        bell: "v74 r:8 (A5:1 C6 F6 C6)2",
        gate: "x..x..x.x.......",
        crash: "........x.......",
      },
    },
    // runs under the last bonus count; log and moored both take it from E flat
    tally: {
      bars: 1,
      bpm: 126,
      chords: "Bbm7 Ebadd9",
      parts: {
        arp: "v144 Bb4:1 Db5 F5 Ab5 Bb5 Ab5 F5 Db5 Bb4 Eb5 G5 Bb5 Eb6 Bb5 G5 F5",
        hat: "xoxoxoxoxoxoxoxo",
        sub: "v90 Bb1:8 Eb2",
        brass: "v90 r:8 [G3 Bb3 Eb4]:6 r:2",
      },
    },
    aboard: {
      bars: 1,
      bpm: 132,
      chords: "Db Eb",
      parts: {
        lead: "v74 /Ab4:2 =Db5 =Ab4 Db5 /Eb5:2 =G5 =Eb5:4~",
        brass: "v74 ![Ab3 Db4 F4]:6 r:2 ![Bb3 Eb4 G4]:6 r:2",
        horn: "v74 !F4:6 r:2 !Bb4:6 r:2",
        timp: "v74 Db2:6 Db2:2 Eb2:8",
        gate: "x.......x...oxxx",
        crash: "x...............",
      },
    },
  },

  states: {
    attract: { play: ["title", "title2"], once: true, v: 0.7 },
    ready: { play: ["ready"], v: 0.85 },
    main: {
      play: ["cast", "verse", "verse2", "climb", "siren", "still", "solo", "solo2", "bridge", "parley", "siren2", "crest"],
    },
    mode: { play: ["watch"], v: 1.1 },
    multiball: { play: ["squall", "squall2"] },
    wizard: { play: ["calm", "clearing", "dawn"], from: 2 },
    over: { play: ["moored"], once: true, v: 0.85 },
    initials: { play: ["log"], v: 0.85 },
  },
  stings: { lost: "fell", saved: "caught", jackpot: "jackpot", bonus: "tally", start: "aboard" },
  fill: { gate: "x.xX", tom: "hmml", kick: "x..." },
};

export default song;
