import type { Song } from "../notation";

/**
 * THE SUMP: "Under the City". C minor, 92 bpm, straight: a dub.
 *
 * The HOOK is the old chorus figure given a rhythm you can sing the title to:
 * un-der (gap) the CI-ty, C Eb . C Bb G, two quick notes, a hole, a pickup,
 * and the long note landing with the kick on beat three, where the weight of
 * every bar is. The plunger loop leaves it unfinished, the chorus states it,
 * the dub breaks it in pieces, the chamber clips it short and high water
 * stacks it up. The WADE is the old verse: one long C, a silence its own echo
 * fills, and an Eb.
 *
 * The bass is the other tune. It never plays on the drop, so there is always
 * a hole there for the kick and the rim to fall into.
 */
const song: Song = {
  title: "Under the City",
  bpm: 92,
  steps: 16,
  beat: 4,
  key: { tonic: 48, scale: [0, 2, 3, 5, 7, 8, 10] },
  chords: {
    Cm9: "Eb3 G3 Bb3 D4",
    Cm7: "Eb3 G3 Bb3 C4",
    Cm: "Eb3 G3 C4 Eb4",
    Abmaj7: "Eb3 G3 C4 Eb4",
    Ab: "Eb3 Ab3 C4 Eb4",
    Fm9: "Eb3 Ab3 C4 G4",
    Fm7: "Eb3 Ab3 C4 F4",
    Bb9: "D3 Ab3 C4 F4",
    "Bb/D": "F3 Bb3 D4 F4",
    "Ebmaj7/G": "Eb3 G3 Bb3 D4",
    Ebmaj7: "Eb3 G3 Bb3 D4",
    Eb: "Eb3 G3 Bb3 Eb4",
    Gm7: "F3 Bb3 D4 G4",
    Dbmaj7: "F3 Ab3 C4 Eb4",
    Db: "F3 Ab3 Db4 F4",
    Dm7b5: "F3 Ab3 C4 D4",
    Gsus: "F3 G3 C4 D4",
    G7: "F3 G3 B3 D4",
    G7b9: "F3 B3 D4 Ab4",
  },
  echo: { steps: 3, feedback: 0.5, tone: 2300 },
  reverb: { secs: 2.6, tone: 3800 },
  gain: 0.67,
  tracks: {
    kick: { i: "kick", v: 0.86, drum: true, n: 58 },
    kick2: { i: "kickTight", v: 0.66, drum: true },
    rim: { i: "rim", v: 0.86, drum: true, n: 57, rev: 0.28, pan: 0.1 },
    snare: { i: "snare", v: 0.6, drum: true, n: 57, rev: 0.34 },
    hat: { i: "hat", v: 0.95, drum: true, pan: 0.38 },
    open: { i: "hatOpen", v: 0.66, drum: true, pan: 0.38 },
    shaker: { i: "shaker", v: 0.8, drum: true, pan: -0.5 },
    tom: { i: "tom", v: 0.55, drum: true, n: 46, rev: 0.3, pan: -0.15 },
    crash: { i: "crash", v: 0.42, drum: true, rev: 0.25, pan: -0.2 },
    riser: { i: "riser", v: 0.34, drum: true, rev: 0.3 },
    // one hit at a time, sent off down the tunnel
    rimFly: { i: "rim", v: 0.5, drum: true, pan: -0.35, echo: 0.95, rev: 0.4 },
    snareFly: { i: "snare", v: 0.3, drum: true, pan: 0.25, echo: 0.7, rev: 0.5 },
    hatFly: { i: "hatOpen", v: 0.34, drum: true, pan: -0.3, echo: 0.8, rev: 0.3 },
    steam: { i: "hiss", v: 0.3, drum: true, pan: 0.55, echo: 0.4, rev: 0.5 },
    fly: { i: "organ", v: 0.36, pan: 0.3, echo: 0.9, rev: 0.3 },
    drip: { i: "drip", v: 0.3, drum: true, pan: -0.55, echo: 0.6, rev: 0.6 },
    iron: { i: "clang", v: 0.24, drum: true, pan: 0.5, rev: 0.3 },
    // small-room kit for the chamber: nothing on it but the thing itself
    clapDry: { i: "clap", v: 0.5, drum: true, pan: -0.06 },
    snareDry: { i: "snareSoft", v: 0.5, drum: true, pan: 0.06 },

    bass: { i: "dubBass", v: 0.6 },
    sub: { i: "sub", v: 0.36 },
    skank: { i: "organ", v: 0.38, pan: -0.38, rev: 0.16 },
    chop: { i: "organ", v: 0.3, pan: -0.3 },
    pad: { i: "strings", v: 0.2, rev: 0.4 },
    choir: { i: "choir", v: 0.22, rev: 0.4 },
    keys: { i: "epiano", v: 0.36, pan: -0.25, rev: 0.25, echo: 0.15 },
    brass: { i: "brass", v: 0.32, pan: 0.35, rev: 0.3, echo: 0.2 },
    horn: { i: "brass", v: 0.42, pan: -0.3, rev: 0.3 },
    leadHorn: { i: "brass", v: 0.56, pan: -0.12, rev: 0.3, echo: 0.25 },
    lead: { i: "melodica", v: 0.72, echo: 0.36, rev: 0.22 },
    lead2: { i: "melodica", v: 0.34, pan: 0.42, echo: 0.2, rev: 0.25 },
    leadDry: { i: "melodica", v: 0.64 },
    solo: { i: "organ", v: 0.5, pan: 0.18, echo: 0.28, rev: 0.2 },
    pipe: { i: "pipe", v: 0.56, pan: 0.45, echo: 0.4, rev: 0.35, ring: true },
    pipeDry: { i: "pipe", v: 0.42, pan: 0.35 },
    ping: { i: "ping", v: 0.44, pan: 0.15, echo: 0.6, rev: 0.5, ring: true },
    vibes: { i: "vibes", v: 0.52, pan: 0.1, echo: 0.3, rev: 0.3 },

    // the water rising: one more layer a level, from the floor up
    drums: { i: "tom", v: 0.4, drum: true, n: 46, pan: -0.4, rev: 0.25, from: 0.15 },
    second: { i: "vibes", v: 0.4, pan: 0.5, echo: 0.3, rev: 0.3, from: 0.35 },
    bubble: { i: "organ", v: 0.3, pan: 0.45, from: 0.5 },
    sixteen: { i: "shaker", v: 0.4, drum: true, pan: -0.55, from: 0.5 },
    glint: { i: "pulse", v: 0.13, pan: -0.55, echo: 0.35, from: 0.7 },
    glow: { i: "choir", v: 0.15, rev: 0.5, from: 0.9 },
  },

  sections: {
    // ── at the plunger: water a long way down, and the hook left hanging ──
    ready: {
      bars: 8,
      chords: "Cm7 | Cm9 | Dbmaj7 | Cm9 | Abmaj7 | Fm9 | Dbmaj7 | G7b9",
      parts: {
        kick: "(x.o.............)4 (x.o.............)3 x.o...x...x.....",
        rim: "(................)4 (............o...)3 ........o.o.x.xX",
        hat: "(..o...o...o...o.)4 (o.x.o.x.o.x.o.x.)3 o.x.o.x.ooxoxoxx",
        drip: "(......x......... ...........x....)3 ................ ................",
        bass: `C2:2 r:14 | C2:2 r:10 G1:2 Bb1 | Db2:2 r:14 | C2:2 r:10 G1:2 Bb1
          | Ab1:2 r:4 Ab1:2 r Ab1 r Ab1 | F1:2 r:4 F1:2 r F1 r F1 | Db2:2 r:4 Db2:2 r Db2 r Db2 | G1:2 r G1 r G1 r G1:1 G1 G1 G1`,
        pad: "@x---------------",
        skank: "@(................)4 (..x...x...x...x.)3 ..x...x.........",
        pipe: `C5:2 Eb5 r C5 r:8 | r:16 | Ab4:2 C5 r Ab4 r:8 | r:16
          | C5:2 Eb5 r C5 r:8 | r:16 | Ab4:2 C5 r Ab4 r:8 | r:16`,
      },
    },

    // ── the ball is away: the hook lands, and the tunnel gives it back ──
    call: {
      bars: 4,
      v: 0.96,
      chords: "Cm7 | Cm9 | Ab Abmaj7 | Gsus G7",
      parts: {
        crash: "x............... (................)3",
        kick: "........x....... ........x....... ........x....... ........x...x...",
        rim: "..o.....X....... ........X..o.... ..o.....X....... ........X.......",
        rimFly: "................ ......x......... ................ ....x...........",
        snare: "(................)3 ..........oxxxoX",
        hat: "x.o.X.o.x.o.X.o. x.o.X.o.x....... x.o.X.o.x.o.X.o. x.o.X.o.x.......",
        bass: `C2:3 r:1 C2:2 G2 r:4 Bb2:2 G2 | C2:4 r:12 | Ab1:3 r:1 Ab1:2 Eb2 r:4 G2:2 Eb2 | G1:4 r:6 D2:2 r B1`,
        skank: "@..x...x...x...x. ..x............. ..x...x...x...x. ..x.............",
        fly: "@................ ......x......... ................ ......x.........",
        lead: "C5:2 Eb5 r C5 !Bb4:4 G4:2 r | r:16 | Ab4:2 C5 r Ab4 !G4:4 Eb4:2 r | r:16",
        pipe: "r:16 | r:10 C5:2 Bb4 G4 | r:16 | r:8 D5:2 F5 D5 B4",
        drums: "l..h..m...h.m... l..h..m.h..hm.l.",
        sixteen: "xooxxooxxooxxoxo",
        glow: "@x-------x-------",
      },
    },

    // ── A: the wade ──
    verse: {
      bars: 8,
      v: 0.88,
      chords: "Cm9 Cm7 | Abmaj7 | Fm9 Bb9 | Ebmaj7/G | Cm9 Cm7 | Abmaj7 | Fm9 | Gsus G7",
      parts: {
        kick: "(........x.......)3 ......o.x....... (........x.......)3 ........x..o....",
        rim: "..o.....X.....o. ........X..o.... ..o.....X.....o. ........X....... ..o.....X.....o. ........X..o.... ..o.....X....o.. ........X.......",
        snare: "(................)7 ..........o.xoxX",
        hat: "(x.o.X.o.x.o.X.o.)3 x.o.X.ooxoo.X.o. (x.o.X.o.x.o.X.o.)3 x.o.X.o.x.......",
        open: "(................)3 ..............x. (................)4",
        rimFly: "(................)3 ..........x..... (................)4",
        bass: `C2:3 r:1 C2:2 G2 r:4 Bb2:2 G2 | Ab1:4 r:2 Ab1 r:4 C2:2 Eb2 | F1:3 r:1 F1:2 C2 r Bb1:4 D2:2 | G1:4 r:6 Bb1:2 G1 Bb1
          | C2:3 r:1 C2:2 Eb2 r:4 G2:2 Bb2 | Ab1:4 r:2 Eb2 r:4 Ab1:2 C2 | F1:3 r:1 F1:2 Ab1 r:4 C2:2 Eb2 | G1:4 r:6 F2:2 D2 B1`,
        skank: "@(..x...x...x...x.)3 ..x...x......... (..x...x...x...x.)3 ..x...x.........",
        fly: "@(................)3 ..........x..... (................)3 ......x.........",
        lead: `/C5:6~ r Eb5:3 r:1 | r:6 D5:2 C5:4~ r | r C5:2 Bb4 Ab4 Bb4:4 r:2 | G4:8~ r
          | /C5:6~ r Eb5:2 F5 | r /G5:6~ Eb5:4 r | r F5:2 Eb5 C5:4 Eb5:2 C5 | D5:8~ r`,
        pipe: "r:16 | r:16 | r:16 | r:8 D5:2 G4 Bb4 r | r:16 | r:16 | r:16 | r:8 F5:2 D5 B4 r",
        drums: "l..h..m...h.m... l..h..m.h..hm.l.",
        second: "r:6 G4:2 Bb4:4 r | r:12 Eb5:2 G5 | r:16 | r:16 | r:6 G4:2 Bb4:4 r | r:12 G4:2 C5 | r:16 | r:16",
        bubble: "@.o.o.o.o.o.o.o.o",
        sixteen: "xooxxooxxooxxoxo",
        glint: "@a.....a...a.....",
        glow: "@x-------x-------",
      },
    },
    verse2: {
      bars: 8,
      v: 0.94,
      chords: "Cm9 Cm7 | Abmaj7 | Fm9 Bb9 | Ebmaj7/G | Cm9 Cm7 | Fm7 | Dm7b5 | G7b9",
      parts: {
        kick: "(........x.......)2 ....o...x....... ........x....... (........x.......)2 ....o...x....... ........x.......",
        rim: "....o...X..o..o. ..o.....X.....o. ....o...X..o..o. ........X....... ....o...X..o..o. ..o.....X.....o. ....o...X..o..o. ........X.......",
        snare: "(................)7 ......o...oxxoxX",
        hat: "(x.ooX.oox.ooX.o.)3 x.o.X.o......... (x.ooX.oox.ooX.o.)3 x.o.X.o.x.o.x...",
        open: "(..............x. ................)2 (..............x. ................)2",
        shaker: "..x...x...x...x.",
        rimFly: "(................)3 ........x..x.... (................)4",
        bass: `C2:2 r:1 C2 r:2 C3 r:4 Bb2:2 G2 | Ab1:2 r:1 Ab1 r:2 Ab2 r:4 G2:2 Eb2 | F2:2 r:1 F1 r:2 C2 r Bb1 D2 F2 | G1:6 r:10
          | C2:2 r:1 C2 r:2 C3 r:4 G2:2 Eb2 | F1:2 r:1 F1 r:2 F2 r:4 Eb2:2 C2 | D2:2 r:1 D2 r:2 Ab2 r:4 F2:2 D2 | G1:4 r:2 G1 r B1 D2 F2`,
        skank: "@(..x..xx...x...x.)3 ..x............. (..x..xx...x...x.)3 ..x...x...x.....",
        fly: "@(................)3 ......x......... (................)4",
        pad: "@x-------x-------",
        lead: `/C5:6~ r:4 C5:2 Eb5 F5 | /G5:4~ Eb5:2 D5 C5:4~ r | r C5:2 Bb4 Ab4 Bb4 D5 r | Bb4:4 G4~ r:8
          | /C5:6~ r:4 C5:2 Eb5 F5 | /Ab5:4~ G5:2 F5 Eb5:4~ r | r F5:2 Eb5 D5:4 C5:2 Ab4 | B4:6~ r:10`,
        pipe: "r:16 | r:16 | r:16 | r:8 G4:2 Bb4 G5 D5 | r:16 | r:16 | r:16 | r:8 D5:2 F5 Ab5 F5",
        drums: "l..h..m...h.m... l..h..m.h..hm.l.",
        second: "r:6 G4:2 Bb4:4 r | r:12 Eb5:2 G5 | r:16 | r:16 | r:6 G4:2 Bb4:4 r | r:12 F4:2 C5 | r:16 | r:16",
        bubble: "@.o.o.o.o.o.o.o.o",
        sixteen: "xooxxooxxooxxoxo",
        glint: "@a.....a...a.....",
        glow: "@x-------x-------",
      },
    },

    // ── B: the gate opens. The kick falls on every beat and the bass runs between ──
    chorus: {
      bars: 8,
      chords: "Cm7 | Ab Abmaj7 | Fm9 | Gm7 | Cm7 | Dbmaj7 | Gsus G7 | Cm9 Cm7",
      parts: {
        crash: "x............... (................)7",
        kick: "(x...x...x...x...)3 x...x...x...x..o (x...x...x...x...)3 x...x...x.......",
        snare: "(........X..o...o)3 ........X..o..xo (........X..o...o)3 ........X...oxxX",
        rim: "(......x.......x.)7 ................",
        hat: "(x.xox.xox.xox.xo)3 x.xox.xox.x..... (x.xox.xox.xox.xo)4",
        open: "(......x.......x.)7 ......x.........",
        bass: `C2:2 C2:1 r:3 G2:2 r F2 r Eb2 | Ab1:2 Ab1:1 r:3 Eb2:2 r C2 r G1 | F1:2 F1:1 r:3 C2:2 r Eb2 r F2 | G1:2 G1:1 r:3 Bb1:2 r D2 r:1 F2 D2:2
          | C2:2 C2:1 r:3 G2:2 r Bb2 r C3 | Db2:2 Db2:1 r:3 Ab2:2 r F2 r Db2 | G1:2 G1:1 r:3 D2:2 r F2 r B1 | C2:4 r:6 G1:2 r Bb1`,
        skank: "@..x...x...x...x.",
        pad: "@x-------x-------",
        brass: `@....X.........x. ....X.........x. x-----------.... ........x.x.X-..
          ....X.........x. x-----------.... ....X.......x... ..........x.X-..`,
        lead: `C5:2 Eb5 r C5 !Bb4:4 G4:2 r | Ab4:2 C5 r Ab4 !G4:4 Eb4:2 r | r C5:2 Eb5 F5 /G5:4~ F5:2 Eb5 | D5:6~ r:10
          | C5:2 Eb5 r Eb5 !G5:4 Eb5:2 r | /Ab5:6~ G5:2 F5:4 Eb5:2 r | D5:2 F5 r D5 !B4:4 G4:2 r | C5:10~ r:6`,
        pipe: "r:16 | r:16 | r:16 | r:8 D5:2 F5 r D5 | r:16 | r:16 | r:16 | r:10 G5:2 Eb5 C5",
        drums: "l..h..m...h.m... l..h..m.h..hm.l.",
        second: `G4:8 Bb4 | C5 Eb5 | C5:16 | Bb4:8 r | G4:8 C5 | F4 C5 | D5 D5 | G5 r`,
        bubble: "@.o.o.o.o.o.o.o.o",
        sixteen: "xooxxooxxooxxoxo",
        glint: "@a..a..a..a..a.a.",
        glow: "@x-------x-------",
      },
    },

    // ── the version: the desk takes the band apart. The melodica says half the
    // hook and is cut off, and two bars later a pipe down the line finishes it.
    // From the fifth bar the room fills up again ──
    version: {
      bars: 8,
      v: 0.9,
      chords: "Cm9 | Cm9 Cm7 | Dbmaj7 | Cm9 | Fm9 | Fm9 Fm7 | Abmaj7 | G7",
      parts: {
        kick: "........x....... ........x....... ........x....... ........x..x.... ........x....... ........x....... ........x....... ........x.......",
        rim: "........X....... ..o.....X.....o. ........X.....o. ..o.....X....... ....o...X.....o. ..o.....X..o.... ....o...X.....o. ..o.....X.......",
        rimFly: "................ ...........x.... ................ ................ ................ ..........x..x.. ................ ......x.........",
        snareFly: "....X........... ................ ................ ............x... ....X........... ................ ................ ............X...",
        hat: "x.o.X.o.x.o.X... x.o.X........... x.o.X.o.x.o.X... x.o.X.o.x....... xoooXoooxoooXooo xoooXoooxo...... xoooXoooxoooXooo xoooXooo........",
        hatFly: "................ ......x......... ................ ..........x..... ................ ............x... ................ ........x.......",
        shaker: "(................)4 (..x...x...x...x.)3 ..x...x.........",
        tom: "................ ................ ................ ......h.m.l..... ................ ................ ................ ..........h.mml.",
        drip: "................ .............x.. ................ ................ ................ ..............x. ................ ................",
        bass: `C2:6 r:4 Eb2:1 F2 G2:4 | C2:2 r Bb1 G1 r:8 | Db2:6 r:4 F2:1 Ab2 C3:4 | C2:2 r G2 Eb2 r:4 C2:2 D2
          | F1:6 r:4 Ab1:1 Bb1 C2:4 | F1:2 r Eb2 C2 r:8 | Ab1:6 r:4 C2:1 Eb2 G2:4 | G1:2 r F2 D2 r B1 G1:4`,
        fly: `@......x......... ................ ....x........... ................
          ......x......... ................ ....x..x........ ................`,
        skank: `@..........x...x. ..........x...x. ..........x...x. ..x...x.........
          ..x.......x...x. ..x.......x...x. ..x.......x...x. ..x...x.........`,
        keys: `@................ ................ ................ ................
          x-----.......... x-----..x-----.. x-----.......... x-----..........`,
        lead: `r:16 | r:8 C5:2 Eb5 r C5 | r:16 | r:16 | r:16 | r:8 Ab4:2 C5 r Ab4 | r:16 | r:16`,
        pipe: `r:16 | r:16 | r:16 | Bb4:4 G4 r:8 | r:16 | r:16 | r:16 | B4:4 G4 r:8`,
        drums: "l.....m...h.m... l..h..m.........",
        second: "r:16 | r:16 | r:10 Ab4:2 C5:4 | r:16 | r:16 | r:16 | r:10 G4:2 C5:4 | r:16",
        sixteen: "o..oo..oo..oo.oo",
        glint: "@a.....a...a.....",
        glow: "@x-------x-------",
      },
    },

    // ── C: the long way down. The bass sinks a step a bar and the trombone with it ──
    bridge: {
      bars: 8,
      v: 0.84,
      chords: "Abmaj7 | Gm7 | Fm9 | Ebmaj7 | Dbmaj7 | Cm7 | Dm7b5 | Gsus G7",
      parts: {
        kick: "(x.x.............)7 x.x...x.........",
        rim: "(........x.....o. ........x.......)3 ........x.....o. ........x.......",
        hat: "(..o...x...o...x.)4 (o.x.X.x.o.x.X.x.)3 o.x.X.x.........",
        shaker: "(................)4 (..x...x...x...x.)3 ..x...x.........",
        tom: "(................)7 ........h.hmm.ll",
        riser: "(................)7 x...............",
        bass: `Ab1:10 r:2 Eb2 C2 | G1:10 r:2 D2 Bb1 | F1:10 r:2 C2 Ab1 | Eb2:10 r:2 Bb1 G1
          | Db2:10 r:2 Ab1 F2 | C2:10 r:2 G1 Bb1 | D2:10 r:2 Ab1 F2 | G1:10 r:2 D2 B1`,
        pad: "@x-------x-------",
        keys: "@..x--...x--...x-",
        leadHorn: `C4:6~ Eb4:2 G4:6~ r:2 | F4:4 D4:2 Bb3:6~ r:4 | Ab3:6~ C4:2 Eb4:6~ r:2 | D4:4 Bb3:2 G3:6~ r:4
          | F4:6~ Ab4:2 C5:6~ r:2 | Bb4:4 G4:2 Eb4:6~ r:4 | F4:4 Ab4 D5 C5:2 Ab4 | G4:8~ B4:6 r:2`,
        lead: `r:16 | r:12 D5:2 F5 | Eb5:4~ r:12 | r:12 G4:2 Bb4 | C5:4~ r:12 | r:12 G4:2 C5 | D5:6~ r:10 | r:16`,
        drums: "l.....m...l...m. ................",
        second: "r:10 Eb5:2 C5 G4 | r:16 | r:10 C5:2 Bb4 G4 | r:16 | r:10 Ab5:2 F5 Eb5 | r:16 | r:16 | r:16",
        glint: "@a.....a.....a...",
        glow: "@x-------x-------",
      },
    },

    // the hook in two voices, the trombone moving under it
    chorus2: {
      bars: 8,
      chords: "Cm7 | Ab Abmaj7 | Fm9 | Gm7 | Cm7 | Dbmaj7 | G7b9 | Cm7",
      parts: {
        crash: "x............... (................)7",
        kick: "(x...x...x...x...)3 x...x...x...x..o (x...x...x...x...)3 x...x...x.......",
        snare: "(........X..o...o)3 ........X..o..xo (........X..o...o)3 ........X.......",
        rim: "(......x.......x.)7 ................",
        hat: "(x.xox.xox.xox.xo)3 x.xox.xox.x..... (x.xox.xox.xox.xo)3 x.xox.xox.......",
        open: "(......x.......x.)7 ......x.........",
        bass: `C2:2 C2:1 r:3 G2:2 r F2 r Eb2 | Ab1:2 Ab1:1 r:3 Eb2:2 r G2 r Eb2 | F1:2 F1:1 r:3 C2:2 r F2 r Ab2 | G2:2 G2:1 r:3 D2:2 r F2 r:1 D2 Bb1:2
          | C2:2 C2:1 r:3 G2:2 r Bb2 r C3 | Db2:2 Db2:1 r:3 Ab2:2 r F2 r Ab1 | G1:2 G1:1 r:3 D2:2 r B1 r D2 | C2:4 r:12`,
        skank: "@(..x...x...x...x.)3 ..x...x...x..xx. (..x...x...x...x.)3 ..x...x.........",
        pad: "@x-------x-------",
        horn: `C4:8 Bb3:6 r:2 | C4:6 Eb4:2 C4:6 r:2 | Ab3:4 C4 Eb4 C4 | Bb3:6 r:2 D4 F4 G4:4
          | G4:6 F4:2 Eb4:6 r:2 | F4:6 Ab4:2 F4:6 r:2 | D4:6 F4:2 D4:4 B3 | C4:8 r`,
        lead: `C5:2 Eb5 r C5 !Bb4:4 G4:2 r | Ab4:2 C5 r Ab4 !G4:4 Eb4:2 r | r C5:2 Eb5 F5 /G5:4~ F5:2 Eb5 | D5:6~ r:10
          | C5:2 Eb5 r Eb5 !G5:4 Eb5:2 r | /Ab5:6~ G5:2 F5:4 Eb5:2 r | D5:2 F5 r G5 /Ab5:4 G5:2 F5 | Eb5:4 D5:2 C5:2~ r:8`,
        lead2: `G4:2 Bb4 r G4 G4:4 Eb4:2 r | Eb4:2 Ab4 r Eb4 Eb4:4 C4:2 r | r Ab4:2 C5 C5 Eb5:4 C5:2 C5 | Bb4:6~ r:10
          | G4:2 Bb4 r Bb4 Eb5:4 Bb4:2 r | F5:6~ Eb5:2 C5:4 C5:2 r | B4:2 D5 r D5 F5:4 D5:2 D5 | C5:4 Bb4:2 G4 r:8`,
        pipe: "r:16 | r:16 | r:16 | r:8 D5:2 F5 r D5 | r:16 | r:16 | r:16 | r:8 G5:2 D5 Eb5 C5",
        drums: "l..h..m...h.m... l..h..m.h..hm.l.",
        bubble: "@.o.o.o.o.o.o.o.o",
        sixteen: "xooxxooxxooxxoxo",
        glint: "@a..a..a..a..a.a.",
        glow: "@x-------x-------",
      },
    },

    // ── the drips: the biggest room in the song, and almost nobody in it ──
    drips: {
      bars: 8,
      v: 0.8,
      chords: "Cm9 | Cm9 | Abmaj7 | Abmaj7 | Cm9 | Dbmaj7 | Gsus | G7b9",
      parts: {
        ping: "r:8 C6:4 r | r:12 G5:4 | r:16 | Eb6:4 r:12 | r:4 C6 r:8 | r:8 Ab5:4 r | r:4 G5 r:8 | r:16",
        drip: "................ ......x......... ..........x....x ................ .............x.. ................ ..........x..... ................",
        steam: "(................)2 ......x......... ................ ................ ......x......... (................)2",
        choir: "@x---------------",
        bass: "C2:6 r:10 | r:16 | Ab1:6 r:10 | r:12 G1:2 Bb1 | C2:6 r:10 | Db2:6 r:10 | G1:6 r:10 | G1:2 r G1 r G1 r G1 G1",
        kick: "(................)4 (x.x.............)3 x.x...x...x.....",
        rimFly: "................ ................ ................ ........x....... ................ ................ ........x....... ................",
        hat: "(................)4 (..o...o...o...o.)3 ..o...o.o.o.o.o.",
        tom: "(................)7 ........h.h.mmll",
        snare: "(................)7 ............oxxX",
        riser: "(................)7 x...............",
        glow: "@x---------------",
      },
    },

    // ── D: the pump hall. The old middle eight, hammered out by the brass ──
    pumps: {
      bars: 8,
      chords: "Cm7 | Bb/D | Ab | Bb9 | Cm7 | Bb/D | Fm9 Gm7 | Cm7",
      parts: {
        crash: "x............... (................)7",
        kick: "(x...x...x...x...)7 x...x...x.......",
        snare: "(........X......o)3 ........X..o.xoo (........X......o)3 ........X...xoxX",
        iron: "(..x...o...x...o.)7 ..x...o.........",
        hat: "xoxoxoxoxoxoxoxo",
        bass: `C2:2 r:1 C2 r:2 C2:1 r:3 C2:2 r:1 G1 Bb1:2 | D2:2 r:1 D2 r:2 D2:1 r:3 D2:2 r:1 F2 Bb1:2 | Ab1:2 r:1 Ab1 r:2 Ab1:1 r:3 Ab1:2 r:1 C2 Eb2:2 | Bb1:2 r:1 Bb1 r:2 Bb1:1 r:3 D2:2 r:1 F2 Ab2:2
          | C2:2 r:1 C2 r:2 C2:1 r:3 C2:2 r:1 G1 Bb1:2 | D2:2 r:1 D2 r:2 D2:1 r:3 D2:2 r:1 F2 Bb1:2 | F1:2 r:1 F1 r:2 F1:1 r:3 G1:2 r:1 Bb1 D2:2 | C2:4 r:6 G2:2 Eb2 D2`,
        skank: "@..x...x...x...x.",
        pad: "@x-------x-------",
        leadHorn: `C4:2 C4:4 C4:2 r C4 Bb3:4 | Bb3:2 Bb3:4 Bb3:2 r Bb3 Ab3:4 | Ab3:2 Ab3:4 Ab3:2 r Ab3 Bb3:4 | Bb3:4 C4 D4 F4
          | C4:2 C4:4 C4:2 r C4 Bb3:4 | Bb3:2 Bb3:4 Bb3:2 r Bb3 Ab3:4 | F4:4 Eb4 D4 Bb3 | C4:8 r`,
        brass: "@(x.x...x...x.x-..)3 x---x---x---x--. (x.x...x...x.x-..)2 x---x---x---x--. x-------........",
        lead: `r:16 | r:16 | r:16 | r:16
          | C5:2 C5:4 C5:2 r C5 Bb4:4 | Bb4:2 Bb4:4 Bb4:2 r Bb4 Ab4:4 | F5:4 Eb5 D5 Bb4 | C5:8~ r`,
        drums: "l..h..m...h.m... l..h..m.h..hm.l.",
        second: "r:12 G4:2 Eb5 | r:12 F4:2 D5 | r:12 G4:2 C5 | r:16 | r:12 G4:2 Eb5 | r:12 F4:2 D5 | r:16 | r:8 G5:2 D5 Eb5 C5",
        bubble: "@.o.o.o.o.o.o.o.o",
        sixteen: "xooxxooxxooxxoxo",
        glint: "@a.a...a.a.a...a.",
        glow: "@x-------x-------",
      },
    },

    // the organ and the melodica trade twos over the same engine: the melodica
    // answers in the organ's own shape, then hauls the hook back in
    trade: {
      bars: 8,
      v: 0.96,
      chords: "Cm9 Cm7 | Fm7 | Cm7 | Gm7 | Abmaj7 | Bb9 | Dbmaj7 | G7b9",
      parts: {
        kick: "(x.......x.......)3 x.......x....... (x...x...x...x...)3 x...x...x...x...",
        rim: "(........X..o....)3 ........X....... (........X..o....)4",
        snare: "(................)4 (........x.......)3 ........x.o.xoxX",
        hat: "(x.ooX.oox.ooX.oo)3 x.ooX.oox.....x. (x.xox.xox.xox.xo)4",
        open: "(..............x.)4 (......x.......x.)4",
        shaker: "..x...x...x...x.",
        bass: `C2:2 r G2 Bb2 r C3 Bb2 G2 | F2:2 r C2 F2 r Ab2 G2 F2 | C2:2 r G2 Bb2 r C3 G2 Eb2 | G1:2 r D2 G2 r F2 D2 Bb1
          | Ab1:2 r:1 Ab1 r:2 Eb2 r G2 r Eb2 | Bb1:2 r:1 Bb1 r:2 F2 r Ab2 r F2 | Db2:2 r:1 Db2 r:2 Ab2 r F2 r Db2 | G1:2 r:1 G1 r:2 D2 r F2 r B1`,
        skank: "@..x...x...x...x.",
        pad: "(r:16 |)4 [Eb3 G3 C4 Eb4]:16 | [D3 Ab3 C4 F4]:16 | [F3 Ab3 C4 Eb4]:16 | [F3 Ab3 B3 D4]:16",
        solo: `r:2 G4:1 Bb4 C5:3 r:1 Eb5 D5 C5:2 D5:4~ | Eb5:2 r:1 F5 Ab5:3 G5:1 F5 Gb5 F5 Eb5 C5:2 r | r:16 | r:16
          | C5:1 r Eb5 r G5 r Eb5 C5 G5:3 Ab5:1 G5:2 r | D5:1 r F5 r Ab5 r F5 D5 Bb5:3 Ab5:1 F5:2 r | r:16 | r:16`,
        lead: `r:16 | r:16 | r:2 G5:1 Bb5 C6:3 r:1 Bb5 G5 F5:2 /G5:4~ | Bb5:2 r:1 G5 F5:3 D5:1 F5 G5 F5 D5 Bb4:2 r
          | r:16 | r:16 | Ab5:2 C6 r Ab5 !F5:4 Eb5:2 r | D5:2 F5 r D5 !Ab5:4 G5:1 F5 D5 B4`,
        drums: "l..h..m...h.m... l..h..m.h..hm.l.",
        bubble: "@.o.o.o.o.o.o.o.o",
        sixteen: "xooxxooxxooxxoxo",
        glint: "@a.....a...a.....",
        glow: "@x-------x-------",
      },
    },

    // the hook climbs past where it has been, with the wade sung underneath it
    chorus3: {
      bars: 8,
      v: 1.08,
      chords: "Cm7 | Ab Abmaj7 | Fm7 | Gm7 | Cm7 | Dbmaj7 | Gsus G7b9 | Cm7",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick: "(x...x...x...x...)3 x...x...x...x..o (x...x...x...x...)3 x...x...x.......",
        snare: "(........X..o...o)3 ........X..o.xoo (........X..o...o)3 ........X.......",
        rim: "(......x.......x.)7 ................",
        hat: "(x.xox.xox.xox.xo)3 x.xoxoxox.x..... (x.xox.xox.xox.xo)3 x.xox.xox.......",
        open: "(......x.......x.)7 ......x.........",
        tom: "(................)3 ..........h.mml. (................)4",
        rimFly: "(................)7 ............x...",
        bass: `C2:2 C2:1 r:3 G2:2 r F2 r Eb2 | Ab1:2 Ab1:1 r:3 Eb2:2 r G2 r Eb2 | F1:2 F1:1 r:3 C2:2 r F2 r Ab2 | G2:2 G2:1 r:3 D2:2 r Bb1 r D2
          | C2:2 C2:1 r:3 G2:2 r Bb2 r C3 | Db2:2 Db2:1 r:3 Ab2:2 r F2 r Ab1 | G1:2 G1:1 r:3 D2:2 r F2 r B1 | C2:6 r:10`,
        skank: "@(..x...x...x...x.)3 ..x...x...x..xx. (..x...x...x...x.)3 ..x...x.........",
        pad: "@x-------x-------",
        brass: `@....X.........x. ....X.........x. ................ ..........x.X-..
          ....X.........x. ................ ....X.......x... ................`,
        horn: `C4:6 r Eb4:4 | r:6 D4:2 C4:6 r:2 | Ab3:4 C4 Eb4 C4 | Bb3:8 D4:2 F4 G4:4
          | Eb4:8 G4:6 r:2 | Ab4:8 F4:6 r:2 | D4:8 F4:4 B3 | C4:10 r:6`,
        lead: `C5:2 Eb5 r C5 !Bb4:4 G4:2 r | Ab4:2 C5 r Ab4 !G4:4 Eb4:2 r | r Eb5:2 F5 G5 /Ab5:4~ G5:2 F5 | G5:6~ F5:2 D5 r:6
          | C5:2 Eb5 r G5 !Bb5:4~ G5:2 r | /C6:6~ Ab5:2 F5:4 Eb5:2 r | D5:2 F5 r D5 /Ab5:4 G5:2 F5 | Eb5:2 D5 C5:4~ r:8`,
        lead2: `G4:2 Bb4 r G4 G4:4 Eb4:2 r | Eb4:2 Ab4 r Eb4 Eb4:4 C4:2 r | r C5:2 C5 Eb5 F5:4 Eb5:2 C5 | D5:6~ D5:2 Bb4 r:6
          | G4:2 Bb4 r Eb5 G5:4~ Eb5:2 r | Ab5:6~ F5:2 C5:4 C5:2 r | G4:2 C5 r G4 F5:4 D5:2 D5 | C5:2 Bb4 G4:4~ r:8`,
        pipe: "r:16 | r:16 | r:16 | r:10 D5:2 F5 G5 | r:16 | r:16 | r:16 | r:8 G5:2 Eb5 C5 G4",
        drums: "l..h..m...h.m... l..h..m.h..hm.l.",
        bubble: "@.o.o.o.o.o.o.o.o",
        sixteen: "xooxxooxxooxxoxo",
        glint: "@a..a..a..a..a.a.",
        glow: "@x-------x-------",
      },
    },

    // ── in the chamber: a small brick room. No echo, no reverb, everything short ──
    chamber: {
      bars: 8,
      bpm: 100,
      chords: "Cm7 | Cm7 | Dbmaj7 | Cm7 | Cm7 | Cm7 | Fm9 | G7b9",
      parts: {
        kick2: "(x.....x...x.....)3 x.....x.....x... (x.....x...x.....)3 x.....x...x.....",
        clapDry: "....x.......x...",
        snareDry: "(.......o.o.....o)3 .......o.o.o..oo (.......o.o.....o)3 .......o.o.oxoxX",
        hat: "xoooxoooxoooxooo",
        shaker: "..x...x...x...x.",
        bass: `C2:2 r:1 C2 r Eb2 r:2 C2 r Bb1:1 r G1:2 | C2:2 r:1 C2 r Eb2 r:2 F2 r Eb2:1 r C2:2 | Db2:2 r:1 Db2 r F2 r:2 Ab2 r F2:1 r Db2:2 | C2:2 r:1 C2 r Eb2 r:2 C2 r:4 G1:2
          | C2:2 r:1 C2 r Eb2 r:2 C2 r Bb1:1 r G1:2 | C2:2 r:1 C2 r Eb2 r:2 F2 r G2:1 r Bb2:2 | F2:2 r:1 F1 r C2 r:2 F2 r Eb2:1 r C2:2 | G1:2 r:1 G1 r D2 r:2 G1 r B1:1 r D2:2`,
        chop: "@..x...x...x...x.",
        leadDry: `C5:1 r Eb5 r r:2 C5:1 r Bb4:2 r G4:1 r:3 | r:16 | Ab4:1 r C5 r r:2 Ab4:1 r F4:2 r C5:1 r:3 | Eb5:2 C5:1 r G4:2 r r:8
          | C5:1 r Eb5 r r:2 Eb5:1 r G5:2 r Eb5:1 r:3 | r:16 | Ab5:2 r:1 G5 F5:2 Eb5 C5 r Eb5 F5 | D5:2 r:1 F5 D5:2 B4 r:8`,
        pipeDry: `r:16 | r:8 G4:2 Bb4 G4 r | r:16 | r:8 Eb5:2 C5 G4 r
          | r:16 | r:8 C5:2 Eb5 C5 r | r:16 | r:8 Ab5:2 F5 D5 B4`,
      },
    },
    // the pumps spool up: the bass climbs a step a bar, and the water with it
    spool: {
      bars: 8,
      bpm: 100,
      chords: "Cm7 | Bb/D | Ebmaj7 | Fm9 | Cm7 | Dbmaj7 | Dm7b5 | G7b9",
      parts: {
        kick2: "(x...x...x...x...)7 x...x...x...x...",
        clapDry: "(....x.......x...)7 ....x...........",
        snareDry: "(..o....o..o....o)7 ..o....oo.oxxxxX",
        hat: "x.xox.xox.xox.xo",
        iron: "......x.......x.",
        bass: `C2:2 C2:1 C2 (r:2 C2:1 C2)3 | D2:2 D2:1 D2 (r:2 D2:1 D2)3 | Eb2:2 Eb2:1 Eb2 (r:2 Eb2:1 Eb2)3 | F2:2 F2:1 F2 (r:2 F2:1 F2)2 r:2 Eb2:1 D2
          | C2:2 C2:1 C2 (r:2 C2:1 C2)3 | Db2:2 Db2:1 Db2 (r:2 Db2:1 Db2)3 | D2:2 D2:1 D2 (r:2 D2:1 D2)3 | G1:2 G1:1 G1 r:2 G1:1 G1 r:2 B1:1 B1 r:2 D2:1 F2`,
        chop: "@..x..xx...x..xx.",
        leadDry: `C5:2 C5:4 C5:2 r C5 Bb4:4 | D5:2 D5:4 D5:2 r D5 C5:4 | Eb5:2 Eb5:4 Eb5:2 r Eb5 D5:4 | F5:2 F5:4 F5:2 r F5 Eb5:4
          | G5:2 r Eb5 C5 r:4 Bb4:2 C5 | Ab5:2 r Eb5 C5 r:4 Ab4:2 C5 | D5:2 F5 Ab5 F5 D5:4 r | B4:2 D5 F5 D5 B4 r:6`,
        pipeDry: "r:16 | r:16 | r:16 | r:16 | r:8 G4:2 Eb5 r:4 | r:8 Ab4:2 F5 r:4 | r:16 | r:16",
      },
    },

    // ── HIGH WATER. Four bars of pistons with the level rising under them ──
    surge: {
      bars: 4,
      bpm: 104,
      chords: "Cm Cm Cm Cm7 | Db Db Db Dbmaj7 | Eb Eb Eb Ebmaj7 | Fm7 Fm7 G7 G7",
      parts: {
        crash: "x............... (................)3",
        kick2: "(x...x...x...x...)3 x...x...x...x...",
        iron: "..x...x...x...x.",
        snare: "(........X.......)3 ........X.xoxxxX",
        tom: "(..h..m.l..h..ml.)3 ..h..m.lhhmmllll",
        hat: "xoxoxoxoxoxoxoxo",
        bass: `C2:2 C2:1 C2 (r:2 C2:1 C2)3 | Db2:2 Db2:1 Db2 (r:2 Db2:1 Db2)3 | Eb2:2 Eb2:1 Eb2 (r:2 Eb2:1 Eb2)3 | F2:2 F2:1 F2 r:2 F2:1 F2 r:2 G2:1 G2 r:2 G1:1 B1`,
        sub: "C2:16 | Db2:16 | Eb2:16 | F2:8 G2",
        choir: "@x---x---x---x---",
        skank: "@..x...x...x...x.",
        leadHorn: `C4:2 C4:4 C4:2 r C4 Bb3:4 | Db4:2 Db4:4 Db4:2 r Db4 C4:4 | Eb4:2 Eb4:4 Eb4:2 r Eb4 D4:4 | F4:2 F4:4 Eb4:2 D4 F4 G4:4`,
        lead: `C5:2 C5:4 C5:2 r C5 Bb4:4 | Db5:2 Db5:4 Db5:2 r Db5 C5:4 | Eb5:2 Eb5:4 Eb5:2 r Eb5 D5:4 | F5:2 F5:4 Eb5:2 D5 F5 G5:4`,
        riser: "(................)3 x...............",
      },
    },
    // ... and over the top: the hook on everything that can play it
    flood: {
      bars: 8,
      bpm: 104,
      chords: "Cm7 | Ab Abmaj7 | Fm7 | Gm7 | Cm7 | Db | Dm7b5 G7 | Cm",
      parts: {
        crash: "x............... (................)3 x............... (................)3",
        kick2: "(x...x...x...x...)7 x...x...x...x...",
        iron: "(..x...x...x...x.)7 ..x...x.........",
        snare: "(....o...X.....oo)3 ....o...X..o.xoo (....o...X.....oo)3 ....o...X.xoxxxX",
        hat: "xoxoxoxoxoxoxoxo",
        open: "......x.......x.",
        bass: `C2:2 C2:1 C2 (r:2 C2:1 C2)3 | Ab1:2 Ab1:1 Ab1 (r:2 Ab1:1 Ab1)3 | F1:2 F1:1 F1 (r:2 F1:1 F1)3 | G1:2 G1:1 G1 (r:2 G1:1 G1)2 r:2 Bb1:1 D2
          | C2:2 C2:1 C2 (r:2 C2:1 C2)3 | Db2:2 Db2:1 Db2 (r:2 Db2:1 Db2)3 | D2:2 D2:1 D2 r:2 D2:1 D2 r:2 G1:1 G1 r:2 B1:1 D2 | C2:2 C2:1 C2 (r:2 C2:1 C2)2 r:2 G1:1 Bb1`,
        sub: "C2:16 | Ab1:16 | F1:16 | G1:16 | C2:16 | Db2:16 | D2:8 G1 | C2:16",
        choir: "@x-------x-------",
        pad: "@x-------x-------",
        skank: "@..x...x...x...x.",
        brass: "@....X.........X. ....X.........X. ....X.........X. ........x.x.X-.. ....X.........X. ....X.........X. ....X.......X... ........X.x.X-..",
        lead: `!C5:2 Eb5 r Eb5 !G5:4~ Eb5:2 r | !Ab5:2 G5 r Eb5 !C5:4~ r | !C5:2 Eb5 r F5 !Ab5:4~ F5:2 r | /G5:6~ F5:2 D5:4 Bb4:2 r
          | !C5:2 Eb5 r G5 !C6:4~ G5:2 r | !Ab5:2 C6 r Ab5 !F5:4~ r | /Ab5:4 F5:2 D5 B4:4 D5:2 F5 | Eb5:2 D5 C5:4~ r:8`,
        lead2: `G4:2 C5 r C5 Eb5:4~ C5:2 r | Eb5:2 Eb5 r C5 Eb4:4~ r | Ab4:2 C5 r C5 F5:4~ C5:2 r | D5:6~ D5:2 Bb4:4 G4:2 r
          | G4:2 C5 r Eb5 G5:4~ Eb5:2 r | F5:2 Ab5 r F5 Db5:4~ r | F5:4 D5:2 Ab4 G4:4 B4:2 D5 | C5:2 Bb4 G4:4~ r:8`,
        leadHorn: `C4:2 Eb4 r C4 Bb3:4 G3:2 r | Ab3:2 C4 r Ab3 Eb4:4 C4:2 r | Ab3:2 C4 r C4 Eb4:4 C4:2 r | D4:6 Bb3:2 G3:6 r:2
          | C4:2 Eb4 r Eb4 G4:4 Eb4:2 r | F4:2 Ab4 r F4 Db4:4~ r | D4:4 F4 G4 F4 | Eb4:2 D4 C4:4 r:8`,
        pipe: "r:16 | r:12 Eb5:2 G5 | r:16 | r:16 | r:16 | r:12 Ab5:2 F5 | r:16 | r:8 G5:2 Eb5 C5 G4",
        glint: "@a-a-a-a-a-a-a-a-",
      },
    },

    // ── the title, heard through the grates before anyone plays ──
    title: {
      bars: 8,
      v: 0.9,
      bpm: 88,
      chords: "Cm9 Cm7 | Abmaj7 | Fm9 Bb9 | Ebmaj7/G | Cm9 Cm7 | Abmaj7 | Fm9 | G7b9",
      parts: {
        lead: `/C5:6~ r Eb5:3 r:1 | r:6 D5:2 C5:4~ r | r C5:2 Bb4 Ab4 Bb4:4 r:2 | G4:8~ r
          | /C5:6~ r Eb5:2 F5 | r /G5:6~ Eb5:4 r | r F5:2 Eb5 C5:4 Eb5:2 C5 | D5:8~ r`,
        keys: "@x-------x-------",
        choir: "@x-------x-------",
        bass: `(r:16 |)4 C2:3 r:1 C2:2 Eb2 r:4 G2:2 Bb2 | Ab1:4 r:2 Eb2 r:4 Ab1:2 C2 | F1:3 r:1 F1:2 Ab1 r:4 C2:2 Eb2 | G1:4 r:6 F2:2 D2 B1`,
        rimFly: "(................)3 ........x....... (................)3 ........x.......",
        ping: "r:16 | r:16 | r:16 | r:8 D6:4 r | r:16 | r:16 | r:16 | r:16",
        rim: "(................)4 (........x.......)4",
      },
    },
    title2: {
      bars: 4,
      bpm: 88,
      chords: "Cm7 | Ab Abmaj7 | Dbmaj7 G7b9 | Cm9 Cm7",
      parts: {
        kick: "(........x.......)3 ................",
        rim: "(........X.......)3 ................",
        hat: "(x.o.X.o.x.o.X.o.)3 x...............",
        skank: "@(..x...x...x...x.)3 ................",
        pad: "@x-------x-------",
        bass: `C2:3 r:1 C2:2 G2 r:4 Bb2:2 G2 | Ab1:4 r:2 Ab1 r:4 C2:2 Eb2 | Db2:3 r:1 Db2:2 F2 r:4 G1:2 B1 | C2:10 r:6`,
        lead: "C5:2 Eb5 r C5 Bb4:4 G4:2 r | Ab4:2 C5 r Ab4 G4:4 Eb4:2 r | F5:4 Eb5:2 C5 D5:4 B4 | C5:12~ r:4",
        pipe: "r:16 | r:16 | r:16 | r:8 G5:2 D5 Eb5 C5",
      },
    },

    // ── the pumps win and the water goes down ──
    ebb: {
      bars: 4,
      bpm: 84,
      chords: "Abmaj7 | Fm7 | Dbmaj7 | Cm9",
      parts: {
        pad: "@x---------------",
        keys: "@x-------x-------",
        leadHorn: "C4:6~ Eb4:2 G4:8~ | Ab4:6~ G4:2 Eb4:8~ | F4:4 Eb4 C4:8~ | G3:4 Bb3 C4:8~",
        bass: "Ab1:10 r:6 | F1:10 r:6 | Db2:10 r:6 | C2:14 r:2",
        ping: "r:16 | r:12 C6:4 | r:16 | r:8 G5:4 C6",
        rimFly: "................ ........x....... ................ ................",
      },
    },

    // ── signing the pump house log: an easy rocksteady round the circle ──
    log: {
      bars: 8,
      chords: "Cm7 | Fm9 | Bb9 | Ebmaj7 | Abmaj7 | Dbmaj7 | G7b9 | Cm9 Cm7",
      parts: {
        kick: "........x.......",
        rim: "..o.....X.....o.",
        hat: "x.ooX.oox.ooX.oo",
        open: "(..............x. ................)4",
        shaker: "..x..ox...x..oxo",
        bass: `C2:3 r:1 Eb2:2 G2 r:4 Bb2:2 G2 | F2:3 r:1 C2:2 Ab1 r:4 C2:2 D2 | Bb1:3 r:1 D2:2 F2 r:4 Ab2:2 F2 | Eb2:4 r:8 G2:2 Eb2
          | Ab1:3 r:1 C2:2 Eb2 r:4 G2:2 Eb2 | Db2:3 r:1 F2:2 Ab2 r:4 F2:2 Db2 | G1:3 r:1 B1:2 D2 r:4 F2:2 D2 | C2:4 r:8 G1:2 Bb1`,
        skank: "@..x...x...x...x.",
        pad: "@x-------x-------",
        vibes: `r G4:2 C5 Eb5:4 D5:2 C5 | r:4 F4:2 C5 G5:4 Eb5:2 C5 | r:4 F4:2 Ab4 D5:4 C5:2 Ab4 | Bb4:4 G4 r:8
          | r:4 G4:2 C5 Eb5:4 D5:2 C5 | r:4 Ab4:2 C5 F5:4 Eb5:2 C5 | r:4 B4:2 D5 F5:4 D5:2 B4 | C5:8 r`,
        pipe: "r:16 | r:16 | r:16 | r:8 D5:2 G4 Bb4 r | r:16 | r:16 | r:16 | r:8 G5:2 Eb5 C5 G4",
      },
    },

    // ── stingers ──
    gone: {
      bars: 1,
      bpm: 92,
      chords: "Dbmaj7 Cm9",
      parts: {
        lead: "F5:2 Eb5 C5 Ab4 G4:6~ r:2",
        leadHorn: "F4:2 Eb4 C4 Ab3 Eb4:6 r:2",
        bass: "Db2:6 r:2 C2:6 r:2",
        ping: "r:10 C6:2 G5:4",
        kick: "x...............",
        rim: "........X.......",
      },
    },
    caught: {
      bars: 1,
      chords: "Abmaj7 Bb9",
      parts: {
        pipe: "C5:1 Eb5 G5 C6 r:4 D5:1 F5 Ab5 D6 r:4",
        brass: "r:4 ![Eb3 G3 C4 Eb4]:3 r:1 ![F3 Ab3 D4 F4]:6 r:2",
        bass: "Ab1:6 r:2 Bb1:6 r:2",
        kick: "x...x.......x...",
      },
    },
    // under the last bonus count, turning towards the Ab or the C minor that follows
    tally: {
      bars: 1,
      bpm: 92,
      chords: "Dbmaj7 G7b9",
      parts: {
        solo: "v70 F4:1 Ab4 C5 Eb5 F5 Eb5 C5 Ab4 F4 Ab4 B4 D5 F5 D5 B4 G4",
        hat: "xoxoxoxoxoxoxoxo",
        bass: "Db2:6 r:2 G1:6 r:2",
        rim: "........X.......",
      },
    },
    begin: {
      bars: 1,
      bpm: 92,
      chords: "G7b9 Cm9",
      parts: {
        pipe: "G4:1 B4 D5 F5 r:12",
        lead: "r:2 D5 F5:2 D5 Eb5:6~ r:2",
        brass: "!B3:2 D4 F4:4 !G4:6 r:2",
        horn: "!F3:2 Ab3 B3:4 !Eb4:6 r:2",
        bass: "G1:2 r B1 D2 C2:6 r:2",
        tom: "h.hmm.ll........",
        rim: "........X.......",
        crash: "........x.......",
      },
    },
  },

  states: {
    attract: { play: ["title", "title2"], once: true, v: 0.74 },
    ready: { play: ["ready"], v: 0.82 },
    main: {
      play: ["call", "verse", "verse2", "chorus", "version", "bridge", "chorus2", "drips", "pumps", "trade", "chorus3"],
    },
    mode: { play: ["chamber", "spool"] },
    wizard: { play: ["surge", "flood"], v: 0.85 },
    over: { play: ["ebb"], once: true, v: 0.9 },
    initials: { play: ["log"], v: 0.9 },
  },
  stings: { lost: "gone", saved: "caught", bonus: "tally", start: "begin" },
  fill: { snare: "x.xX", tom: "hmml", kick: "x..." },
};

export default song;
