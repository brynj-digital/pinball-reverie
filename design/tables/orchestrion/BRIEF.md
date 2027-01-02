# The Orchestrion: Table 13 design brief (M20)

**Status: GREY VERSION BUILT (2027-01-02), waiting for the player.** Table id
`orchestrion`. The geometry was first drawn to scale and played in the repository's own
physics in a scratch rig. Where the finished table disagreed, this page has been
corrected, and §9 says what changed and why. Nothing is painted
until the player has passed the grey version.

**Premise:** the Winter Pavilion at Merrow Sands shut at the end of the
season. Inside stands the machine the town paid for by subscription: a whole
orchestra in one lacquered case, worked by wind, with the townspeople carved
on it as the players. It is wound and dusty, and its barrel is blank. Nobody
ever wrote it a tune. The ball is about to.

Register: **warm, comic, a little proud.** The machine is old and willing. It
plays wrong notes only by being out of breath, never by being broken. Nobody
is sinister, nobody is sad for long, and a seagull has got in.

Tagline: `IT NEEDS A TUNE. YOURS WILL DO.`

## 0. IP note (read first)

**Inside the lineup**

- **Midnight Midway owns the funfair.** No carousel, no fairground organ
  front, no clowns, stripes, barker, tickets, prize shelf or rows of bulbs
  round a sign. Its `calliope` and `pianola` instruments are not used here.
  The pavilion is a sober timber hall; the only bulbs are the footlights.
- **Moondial owns brass clockwork and the night sky.** Our mechanism is wood,
  leather, felt, reed and wind. No dials, no orreries, no glass bells.
- **The Sump's pressure gauges** stay there: our wind is shown by a bellows
  that fills and a column of water, never by a round gauge.
- **Ghost Light owns the empty theatre:** no curtain, no scenery on ropes, no
  rows of seats, no bare bulb. Our hall is seen only as the machine's case.

**Outside it**

- **Pat Metheny's Orchestrion project, Brian Eno's generative work and the
  Automata brands:** no reference, no borrowed title, no wall of guitars, no
  bottles played by solenoids, no ambient washes presented as the feature.
- **Real makers** (Welte, Hupfeld, Wurlitzer and the rest): no name, crest,
  case shape or model name. The maker's plate reads `BUILT BY SUBSCRIPTION`.
- **Animusic's "Pipe Dream"** and **Wintergatan's Marble Machine:** no balls
  fired at instruments in a pattern, no marble track, no hand crank. Our ball
  is one pinball and the player aims it.
- **The Phantom of the Opera (Data East):** no organist, mask, cellar or
  chandelier. **Pinball Dreams' Beat Box:** no studio, tapes or chart.
  **Peggle:** no rising scale that simply follows the hit count, and above all
  no well known classical finale.
- The song is original. No quotation of any existing tune, in or out of
  copyright, anywhere, including the jokes.

Why the idea is ours: on this table every surface is a note *by position*. The
player chooses pitch by choosing where to shoot, the machine supplies rhythm
and harmony, and the record of the game is a tune that exists only because
that game was played. It is a composing tool with a drain.

## 1. In one sentence

**Aim the ball and you write a tune; keep the bellows full and the orchestra
wakes up to play it.**

What the player feels: first that the machine answers, in time and in tune, to
everything; then that left is low and right is high and the notes can be
chosen; then that the figures are waking up because of him; and at the end
that the thing being played by the whole orchestra is his.

**A good game, first ball to last**

1. *Ball one.* A lamp waits over one organ pipe. The flippers move it, the
   plunger aims for it. The pipe sounds, and a pin is knocked into the barrel
   under the middle of the table. The barrel turns, and when it comes round
   the pipe plays that note again. A few shots later there is a phrase.
2. Two or three sections wake (median 30 s for the first and 80 to 90 s for the
   third in the sketch's simulated games). The figure stretches, its track
   joins the music, its shots now pay double.
3. The wind runs low. The music sags flat, the stop shutters close, and the
   loose key under the left wall is about to spring up. Shoot the bellows.
4. *Ball two.* The barrel is half full: THE RECITAL, hitting your own tune's shots
   as the machine plays them. Two balls are parked behind the shutters. Shut
   the third away and TUTTI begins, three balls and five instruments.
5. *Ball three.* All five awake, the barrel full, two Recitals and a Tutti behind you: the console
   lights white. **THE PERFORMANCE.** The hall goes quiet and the machine
   plays your tune through once, alone. Then the whole orchestra comes in, and
   every shot sounds the next note of it until the last chord.
6. Game over plays the tune one more time over the score, with its barrel
   drawn on the display. Nobody else's will be the same.

## 2. Layout

One ball size, one level. **There is no ramp, no wire and no raised surface.**
Everything happens on the floor because everything on the floor is struck.
(Only Moondial shares that, and nothing else on this page.)

### 2.1 What makes it a different table to play

- **The bottom left is an instrument.** No left outlane, no left inlane, no
  left sling. A long **key bank** curves off the left wall and runs down to the
  left bat, eight keys in a row. A ball arriving anywhere on the left rolls
  down the scale and is delivered, slowly, to the flipper. It is the kindest
  return in the lineup, while there is wind.
- **The catch is in the middle of it:** THE LOOSE KEY. Out of wind, the
  board under keys 5 and 6 springs up as a stop and leaves a 44 mm hole. The safe side
  becomes the outlane.
- **The pair stands right of centre** (pivots 213 and 391, centred on x 302 in
  a 520 mm field), because the keyboard needs the room. Spacing is the
  lineup's 178 mm, so the centre gap is the one players know.
- **The kickback is on the right**, the first in the lineup, and lit by the
  bells.
- **The middle is a case with three shutters**, not a target bank or ramps.
  Each shutter is a real door that opens with the wind.
- **The top is five graded organ pipes** the plunger can choose between, not
  three equal lanes under an arch.
- **The bumpers are three sizes** of kettle drum: 33, 27 and 20 mm.

### 2.2 Envelope and rules of the drawing

Envelope 575 × 1050, y down the table, 1 unit = 1 mm. Launch lane on the
right, lane wall x 520, spawn (547.5, 980). Ball radius 13.5. Every gap a ball
can reach is under 13.5 mm or over 38 mm face to face, except the drain gap
between the bat tips (32.6 mm measured, the lineup's own).

Flippers: left pivot **(213, 950)**, right pivot **(391, 950)**, standard bats
(length 79, rest 0.5 rad, sweep 1.05). STYLE-GUIDE §3 gives the pair's usual
place; add a line for this table as was done for Glasshouse.

### 2.3 Walls

`w` is `data-width`. All are ball height unless marked `z all`.

| id | w | points |
|---|---|---|
| `collision-loop-shell` (z all, closed) | 12 | (0,1050), then arc centre (180,180) r 180 from 180 to 270 degrees in 10 steps, arc centre (395,180) r 180 from 270 to 360 degrees in 10 steps, (575,1050) |
| `collision-wall-lane` (z all) | 12 | (520,1050), then arc centre (395,180) r 125 from 360 to 305 degrees in 7 steps, ending (466.7,77.6) |
| `collision-wall-pipe-1` | 12 | (56,145) (56,510) |
| `collision-wall-pipe-2` | 10 | (105,92) (108,126) (108,258) |
| `collision-wall-pipe-3` | 10 | (157,93) (160,127) (160,240) |
| `collision-wall-pipe-4` | 10 | (221,64) (212,98) (212,218) |
| `collision-wall-pipe-5` | 10 | (268,75) (264,109) (264,196) |
| `collision-wall-pipe-6` | 10 | (316,93) (316,127) (316,150) |
| `collision-wall-bellows-roof` | 12 | (56,300) (100,322) |
| `collision-wall-case-roof` | 12 | (200,430) (200,362) (156,384) (200,362) (276,322) (414,385) (414,430) |
| `collision-wall-case-rib-1` | 10 | (251,338) (251,420) |
| `collision-wall-case-rib-2` | 10 | (301,333) (301,420) |
| `collision-wall-case-rib-3` | 12 | (352,357) (352,430) |
| `collision-wall-bells-housing` | 12 | (520,372) (470,407) (480,420) (480,436) (487,473) (494,510) (501,547) (508,584) (511,606) (520,618) |
| `collision-wall-guide-right` | 10 | (470,690) (470,891) (388,938.4) |
| `collision-wall-keybank-a` | 12 | (0,767) (1.7,786.1) (6.6,804.6) (14.7,822) (25.7,837.7) (39.3,851.3) (63.5,867.5) (103,885.9) |
| `collision-wall-keybank-b` | 12 | (158,911.4) (216.2,938.4) |
| `collision-wall-plunger-saddle` | 12 | (526,1000) (569,1000) |

The pipe tops are not decoration. Their heights and their lean were
searched for until a stronger plunge reaches a pipe further left.
**Do not tidy them.**

The case roof doubles back at (156,384) to make one eave over the bellows' right rib.

### 2.4 Doors (diverters)

| id | blade | w | points | `keepClear`, guarding the swap to `shut` only (centre, half size) |
|---|---|---|---|---|
| `loosekey` | `down` (initial) | 12 | (103,885.9) (158,911.4) | none |
| | `sprung` | 10 | (158,911.4) (158,870) | |
| `swell1` | `shut` (initial) | 10 | (206,430) (246,430) | (226,395), 22 × 65 |
| | `open` | 10 | (200,385) (200,420) | |
| `swell2` | `shut` (initial) | 10 | (256,430) (296,430) | (276,395), 22 × 65 |
| | `open` | 10 | (251,385) (251,418) | |
| `swell3` | `shut` (initial) | 10 | (306,430) (346,430) | (326,395), 22 × 65 |
| | `open` | 10 | (301,385) (301,418) | |

The `open` blades lie inside the case's own ribs, so they are inert by
construction (the pattern entcheck already proves for Moondial's post). Without
`keepClear` a door could shut a loose ball into a cell with a flat floor. It is
required, not a nicety. And it must name its blade (`blade: "shut"`): if the box held up
*opening* too, a ball parked in the cell would keep its own door shut for ever, and TUTTI
could never let it out.

Sprung, the key stands at the *far* side of the hole. A hole with nothing
behind it is simply skated over by a ball at speed; the post stops the ball
and drops it in. Measured: no rest place in either state.

### 2.5 Things that are hit

| what | numbers |
|---|---|
| Kettles (bumpers) | `1` (362,222) r 33; `2` (446,285) r 27; `3` (454,178) r 20 |
| Bellows, left rib (sling `ribl`) | (62,314) (105,333) (62,505), kick (0.97, 0.24) |
| Bellows, right rib (sling `ribr`) | (151,394) (194,374) (194,505), kick (-0.935, 0.355) |
| Snare (sling `snare`) | (426,704) (426,798) (384,798), kick (-0.45, -0.89): flatter, it feeds the drain |
| Bells (one drop bank, hw 4, hh 16) | `1` (468,436), `2` (475,473), `3` (482,510), `4` (489,547), `5` (496,584) |
| Governor (spinner) | (121,392), halfW 29 |

The vertices are in reading order; `defs` wants them counter clockwise. Only
the direction of a sling's `kick` is used by the engine, not its size. The two
ribs face each other across a wedge that is open at the bottom and, through
the governor, at the top: the ball is squeezed between them two to five times,
which is the bellows being pumped.

### 2.6 Holes

| kicker | sensor (x, y, w, h) | hold | eject | speed | hold s | cooldown s |
|---|---|---|---|---|---|---|
| `swell1` | 212,388,28,16 | (226,392) | (0, 1) down | 0.5 | 1.2 | 0.6 |
| `swell2` | 262,388,28,16 | (276,392) | (0, 1) down | 0.5 | 1.2 | 0.6 |
| `swell3` | 312,388,28,16 | (326,392) | (0, 1) down | 0.5 | 1.2 | 0.6 |
| `console` | 366,400,34,20 | (383,410) | (0, -1) up, into the trunk | 0.6 | 2.0 | 0.6 |
| `pedal` (right outlane) | 474,905,38,34 | (495,668) | (-0.26, -1) | 2.0 | 0.25 | 0.6 |

**The wind trunk** (subway `trunk`): path (383,396) (383,470) (120,590)
(30,760) (34,800), height -8 throughout, speed 1.1, `exitSpeed` 0.3; sensor
`sensor-subway-trunk` 366,378,34,8, in the roof of the console bay. It carries
the ball from the console under the barrel to the top of the key bank, where it
rolls down the whole scale to the left bat. Every visit to the console ends in
a full run of the keys.

`Subway.capture` does not ask whether a kicker already holds the ball, so the
trunk may be lit only from the moment the console lets go: `kickerLit("trunk")`
is true from the end of the console's hold until the trunk has captured, or for
1 s. If two balls confuse it, the ball falls out of the open bay. That is
harmless.

Parked balls sit at the hold points of the three stop bays, which are also
their berths. Their door shuts.

### 2.7 Sensors

`x, y, w, h`, top left corner first.

| id | rect |
|---|---|
| `sensor-drain` | 0,1005,520,30 |
| `sensor-rollover-1` to `-5` (M, U, S, I, C) | x 67, 119, 171, 223, 275; y 130; 30 × 16 |
| `sensor-lane-over1` to `-over6` (the glissando) | x 79, 131, 183, 235, 287, 339; y 14; 6 × 12 |
| `sensor-ramp-entry` (up the loop) | 8,430,40,14 |
| `sensor-lane-home` (a ball in the launch lane, for DA CAPO) | 526,240,43,10 |
| `sensor-spinner` | 92,386,58,12 |
| `sensor-lane-key1` to `-key8` | 6 × 10, centred on (30,821.5) (52,839) (74,850.5) (97,861) (121,872) (145,883) (169,894.5) (193,905.5) |

Painted only, no body: **the barrel**, a window x 130 to 380, y 560 to 710. It
is under the glass and the ball rolls over it.

Anchors: `anchor-flipper-left`, `-right`, `anchor-spawn`, `anchor-bumper-1` to
`-3`, one `anchor-kicker-*` each.

### 2.8 How it flows

Shots, measured by rolling a ball down each raised bat at 0.15 and 0.5 m/s and
pressing every 2 mm along it (early press to late press):

| bat | early | middle | late |
|---|---|---|---|
| Left | stop 2, stop 3 | **console**, then the gap between case and bells up to the kettles, bells 1 to 4 | snare |
| Right | stop 3, stop 2 | stop 1, **bellows** and through the governor to the pipes | **loop** |

So the right bat keeps the machine alive (wind, pipes) and the left bat gets
paid (console, bells, drums). Balls from the left wall arrive on the left bat,
balls from the snare cross to the left wall and roll down the keys, and the
inlane feeds the right bat.

| shot | comes back |
|---|---|
| Loop | over the pipe tops, one note each, then down a pipe or into the kettles; above about 1.7 m/s it clears the whole crown and lands in the launch lane (DA CAPO) |
| Bellows | down the middle or onto the keys, about 1 m/s |
| Governor | up into the feet of pipes 1 to 3, out over the case roof |
| Stop bays | dropped straight down on a bat: bays 1 and 2 to the left, 3 to the right, at 0.6 to 1.2 m/s |
| Console | the trunk, all eight keys, left bat at 0.5 m/s |
| Bells, kettles | across the open middle to the snare or the keys |
| Pedal | up past the bells into kettle 2 or over the crown |

**Where the danger is:** the centre, as always; the right outlane (39 mm,
beside a 39 mm inlane) behind the snare, when a late left bat shot is knocked
about by the bells; and the whole left side when the wind is under 20.

**Plunge** (the finished table, from rest on the saddle, 0.25 per cent steps of the
spring): under 60 per cent it comes back; 60 to 66.5 kettles; 66.7 to 71 C; 71.5 to 72.3
S; 72.5 to 81 I, with strays of U and S; 81 to 84 mostly U; 84.2 to 89 mostly down the
loop; 89.2 to 91.5 U; 91.7 to 93.5 M; 94 to 100 down the loop. I is the wide one, S the
narrow one, and full strength is never the answer.

## 3. Rules

### 3.1 The instrument: which place is which note

Degrees count up the scale from 0; 7 is the octave.

| place | section (voice) | degrees | pins? |
|---|---|---|---|
| Pipes M U S I C | PIPES (`pipes`) | 0 1 2 4 5 | yes |
| Bells 1 to 5 | BELLS (`bells`) | 7 8 9 11 12 | yes |
| Stop bays 1 2 3 | REEDS (`reeds`) | 0 2 4, and the chord on them | yes |
| Kettles 1 2 3 | DRUMS (`drums`) | 0 4 7, low register | no |
| Keys 1 to 8 | KEYS (`keys`) | 0 to 7, every step | no |
| Crown, over the pipes | `pipes`, soft | 0 1 2 4 5 7 | no |
| Governor | `box`, soft | 4 and 7 in turn | no |
| Bellows ribs | `reeds`, soft and low | 0, 4 | no |
| Snare | a drum, no pitch | | no |

Why it sounds like something whatever is hit: everything that pins uses only
five notes of the scale (do re mi so la), which cannot clash with one another
or with the song's chords; only the keys use all seven, and they always move by
step, as a scale does. The engine moves each note to the next point of the
beat and the nearest note that agrees with the chord. Nothing on this table
plays a random pitch, and no effect with a pitch of its own sounds with a note.

**A run on the keys is faster than the music.** Measured out of the trunk, the
ball crosses a key every 0.07 s; a sixteenth at this tempo is 0.139 s. So a key
only *sounds* if the last key sounded at least 0.1 s ago, and key 8 always
does. A quick ball then plays 1 3 5 7 8, a broken chord up to the octave, in
time; a slow one plays the whole scale. Every key still flashes and counts.

**Low is left, high is right, and the material says who is playing.** That is
the whole lesson, and the player gets it without being told.

### 3.2 The barrel: how the tune is written

- The barrel has **16 pins in four bars of four**. The rhythm is the machine's
  and never changes: in sixteenths, bars of `0 4 6 8`, `0 6 8 12`, `0 4 6 8`,
  `0 2 4 8`. The order and the pitches are the player's. Nothing is recorded in
  real time, so it works the same in the simulators and with the sound off,
  and nobody can spoil the tune by being slow.
- Each pinning hit puts its degree in the next slot, pays 250 and adds 250
  bonus units. **From the fourth pin the barrel plays them back**, over the
  music, as the comb passes. Empty slots are silent, so the tune is heard to
  grow. Only slot 16 is never silent: the machine puts its own home note there
  until the player has one, so that a turn is always four bars long.
- **Before the plunge and after the game** the tune is heard whole, filled up from
  its own finished bars: that is when the player has time to listen.
- **When all 16 are in, a new pin takes the place of the oldest.** The tune stays
  the player's to shape until it is performed.
- **The last stop drawn is the voice it is played in:** bay 1 pipes, bay 2
  reeds, bay 3 bells. Before any stop: `box`.
- Pins, voice and sections last the whole game.

**The arranger.** What is played is `arrange(pins)`, a pure function (no clock,
no random numbers), in `src/game/arrange.ts`. In order, per
slot, counting in steps of the five note scale:

1. A leap of more than four steps moves by an octave towards the note before
   it. The note keeps its name.
2. A third equal note in a row steps to its neighbour.
3. Slot 8 goes to the nearest 2nd or 5th (the question), slot 16 to the nearest
   tonic (the answer).
4. If fewer than 16 pins exist and a *complete* tune is wanted (game over, or a
   RECITAL from a barrel that is not full; THE
   PERFORMANCE cannot be reached without 16), the finished bars repeat.

Tried on 20,000 random barrels: no leap wider than an octave, no note three
times running except on the final tonic, always ends at home, and it changes
0.7 of the player's 16 notes on average. **It never throws a note away.** The
check is in `scripts/suites/orchestrion.ts`.

THE PERFORMANCE plays it as eight bars: the four with slot 16 left on the 5th,
then the four again ending at home.

### 3.3 Wind

One number, 0 to 100. Starts each ball at 70 or what is left, whichever is
more.

| event | wind |
|---|---|
| Ball in play | -3 a second |
| Ball held, in the launch lane, or TUTTI or THE PERFORMANCE running | no change |
| A bellows kick | +8 |
| Console | +20 |

| wind | what it does |
|---|---|
| 60 and over (until it falls under 50) | **FORTE**: the three stop shutters stand open |
| under 20 (until it is back to 30) | **OUT OF BREATH**: the loose key springs up, the music sags 35 cents flat over a second |

Measured with a player who does not aim at it: shutters open 76 per cent of the
time, the key sprung 2 per cent, and 3 of 8 balls in ten minutes lost through
the key. So it is a threat to manage, not a chore. The lever is the leak
(at 2.5 a second it stops mattering, at 3.5 it nags).

### 3.4 Waking the orchestra

Five sections, in any order, each waking once and for the game. Waking: its
figure moves, its track joins the music, its own shots pay **double** from
then on, and it pays 5,000 × the number now awake.

| section | figure | wakes when |
|---|---|---|
| PIPES | the lighthouse keeper | M-U-S-I-C complete |
| BELLS | the fishmonger | all five bells down |
| DRUMS | the coalman | 12 kettle hits |
| KEYS | the postmistress | 10 full runs (key 1 to key 8 in order) |
| REEDS | the bathing attendant | 2 stops drawn, in a mode too |

- **M-U-S-I-C** letters keep between balls and shift with the flippers.
  Each completion pays 5,000 and adds 1 to the bonus multiplier, to 6. The
  multiplier goes back to 1 with each ball, as the engine has it.
- **All bells down** pays 5,000 and lights the PEDAL. They stand up after the
  usual 1.2 s.
- **A full run** pays 500.

### 3.5 The console

What it does, first that applies:

1. THE PERFORMANCE is ready: starts it.
2. Two balls are parked: starts TUTTI.
3. Six new pins since the last RECITAL: starts THE RECITAL.
4. KEEP TIME is lit: starts it.
5. Otherwise the ladder: 5,000, 10,000, 15,000, round again. The third rung
   lights KEEP TIME.

Every capture gives +20 wind and ends in the trunk.

### 3.6 Modes

Only one runs at a time. Shutters stay open in all of them, except a parked
ball's. Each ends with a MODE TOTAL page. All are driven by timers in the
rules, never by the music or a scene. A tilt ends any of them and lets go of a ball the
console holds.

**THE RECITAL** (30 s, one ball). The machine plays your tune round and round
without waiting for you. Apart from that, one pin at a time is *wanted*, in the
order of the tune, and its shot is lit: PIPES pins want the loop or the governor to a
pipe, BELLS pins any bell, REEDS pins any stop. Hit it: 10,000 × the run (1 to
5). After 6 s the next pin is wanted instead, and the run is kept. Anything else just sounds.
Six pins are enough, because this is the mode in which the player hears that the
tune is theirs, and it must not be kept for the good ones. With eight, the weakest robot of
§3.9 played 50 of them in 219 games; now it is 75 in 210.
The display says so each time one is ready.

**TUTTI** (multiball, 30 s). From the stop that wakes REEDS on, a stop bay keeps the
ball: it parks behind its shutter and a new one is served. Two parked, then the
third bay or the console lets everything go: three balls, scores × 2. The shutters open one
after another, 2.4 s apart, because the balls fall straight at the bats. Each of
the five sections has one 10,000 jackpot lit (pipe, bell, kettle, full run,
stop). All five: FULL ORCHESTRA 30,000, and all five light again. In the
simulators parking is a virtual clunk and release, and the 30 s run on one
ball. It ends on the timer; spare balls play on for nothing extra. Until 8 s after the last
shutter a ball that is lost is served again, in THE PERFORMANCE too.

**KEEP TIME** (display video mode, 8 s, in the console). The conductor has
lost the beat. Four beats are counted in, then tap either flipper on the next
eight. Judged against `ctx.beat()` if there is one, else against the mode's own
clock at the same tempo, within 0.17 s. Each good beat 3,000. Six of eight
fills the wind to 100. All eight: 25,000 more. It is left out of `modeRemaining`, whose
ticking last seconds would fight the beat.

**DA CAPO.** A loop that goes all the way round and comes down in the launch
lane pays 10,000 and the lit pipe skill shot is live again. About once in 90 s
of play on the sketch.

**THE PERFORMANCE** (wizard, 36 s). Needs all five sections awake, a full
barrel, two RECITALS and one TUTTI played. Lights the console white.

- The console holds the ball while the machine plays the tune once, alone, in
  the chosen voice (8.9 s, four bars). Both flippers together skip it. This is
  the moment the game is for; do not put anything over it but the display.
- Then two more balls are served, wind is held at 100, the key is held down,
  shutters open, scores × 2.
- **Any section's shot sounds the next of the 16 pins**, whatever it was: 8,000
  rising by 500 each. All 16: **THE LAST CHORD, 100,000**.
- Ends on the timer, or 4 s after THE LAST CHORD however little time was left. The barrel keeps its pins; the
  sections stay awake; a second PERFORMANCE needs two new RECITALS and a TUTTI.

### 3.7 Skill shot: THE FIRST NOTE

One of the five pipes is lit at the start of each ball, the widest (I) first in a game.
**The flippers move the lamp while the ball waits and while it flies;** the plunger has to match it.
First pipe entered is the lit one: 15,000, and the note is pinned and played
loud. Any other first hit ends it. Once per ball, plus once for each DA CAPO.

This departs from the guide's soft plunge pattern on purpose, and STYLE-GUIDE
§4 needs a line for it: here a harder plunge plays a lower note, so strength is
pitch and every strength is a real choice. It is driven by the rollovers and
needs no `sensor-skill-*` and no speed test. While it is live the flippers move
the skill lamp and not the M-U-S-I-C letters.

### 3.8 What saves a ball

- The usual ball saver.
- **Wind** over 20, which is what closes the left side.
- **The PEDAL**, right outlane kickback: lit at the start of the game and by
  each full bell bank; one use, kept between balls.
- Key bank and trunk returns are slow enough to trap on the left bat.

### 3.9 Points and times

Block for `design/tables/orchestrion/rules.json`.

```json
{
  "points": { "bumper": 100, "sling": 50, "rollover": 500, "spinnerTick": 100, "target": 500, "bankComplete": 5000, "orbit": 2500 },
  "bonusUnits": { "rollover": 500, "target": 250, "spinnerTick": 10 },
  "notes": { "pipes": [0, 1, 2, 4, 5], "bells": [7, 8, 9, 11, 12], "stops": [0, 2, 4], "kettles": [0, 4, 7], "crown": [0, 1, 2, 4, 5, 7], "stopChords": [[0, 2, 4], [2, 4, 7], [4, 7, 9]], "ribs": [0, 4], "governor": [4, 7] },
  "barrel": { "pins": 16, "playFrom": 4, "points": 250, "bonusUnit": 250, "slots": [0, 4, 6, 8, 16, 22, 24, 28, 32, 36, 38, 40, 48, 50, 52, 56], "turnS": 8.889 },
  "wind": { "start": 70, "leakPerS": 3, "kick": 8, "console": 20, "forteOn": 60, "forteOff": 50, "sprungAt": 20, "relatchAt": 30, "sagCents": 35 },
  "keys": { "points": 25, "bonusUnit": 10, "run": 500, "runGapS": 1.2, "soundGapS": 0.1 },
  "sections": { "points": 5000, "double": 2, "kettleHits": 12, "runs": 10, "stops": 2 },
  "music": { "points": 5000, "maxMultiplier": 6 },
  "loop": { "notes": 4, "windowS": 1.2, "daCapo": 10000 },
  "stop": { "points": 3000, "holdS": 1.2 },
  "console": { "holdS": 2, "trunkS": 1, "rideS": 0.7, "ladder": [5000, 10000, 15000] },
  "recital": { "durationS": 30, "freshPins": 6, "pinS": 6, "step": 10000, "maxStep": 5 },
  "tutti": { "parked": 2, "durationS": 30, "jackpot": 10000, "fullOrchestra": 30000, "scoreFactor": 2 },
  "multiball": { "balls": 3, "doorS": 2.4, "saveS": 8 },
  "keepTime": { "countIn": 4, "beats": 8, "windowS": 0.17, "points": 3000, "fillAt": 6, "allPoints": 25000, "durationS": 8 },
  "performance": { "recitals": 2, "tuttis": 1, "soloS": 8.9, "bothS": 0.12, "durationS": 36, "pin": 8000, "pinStep": 500, "lastChord": 100000, "lastChordS": 4, "scoreFactor": 2 },
  "skill": { "points": 15000, "bonusUnit": 500 }
}
```

`orbit` is the glissando: four or more crown notes in a row after going up the
loop. All points go through `Scoring.award`. `loop.windowS` is the longest gap
between two crown sensors.

**How hard is it?** Whole three ball games in the real game, run fast: parking, extra balls
and one ball saver a ball, as a player has them. 20,000 s of play for each of six robots.
The first three aim at nothing. The last three aim at what is lit, with some error, and steer the
letters with the flippers. "Late" is how often a ball at a bat is missed altogether. KEEP TIME
is left to chance: none of them taps on the beat.

| | never late | late 1 in 20 | late 1 in 7 | aims, never late | aims, 1 in 33 | aims badly, 1 in 10 |
|---|---|---|---|---|---|---|
| games | 81 | 143 | 210 | 72 | 93 | 180 |
| length of a game, median | 156 s | 96 s | 72 s | 166 s | 141 s | 82 s |
| score, median | 188,000 | 95,000 | 48,000 | 274,000 | 189,000 | 81,000 |
| RECITAL reached | 78% of games | 51% | 30% | 89% | 80% | 53% |
| barrel full | 56% | 20% | 8% | 67% | 48% | 14% |
| TUTTI reached | 21% | 9% | 4% | 35% | 33% | 6% |
| KEEP TIME reached | 26% | 7% | 0 | 40% | 40% | 5% |
| all five awake | 12% | 1% | 0 | 26% | 29% | 3% |
| THE PERFORMANCE reached | 2% | 0 | 0 | 11% | 8% | 0 |
| THE LAST CHORD | 2% | 0 | 0 | 11% | 6% | 0 |

The three that aim at nothing last 795, 162 and 75 s on Moondial, 124, 90 and 69 s on The
Night Mail and 60, 57 and 54 s on Thunderhead, so a game here is as long as elsewhere. No one thing
pays for it all: of all points the console's ladder gives 8 to 13 per cent, RECITAL 5 to 13 and the
stops 6 to 8. THE PERFORMANCE with its last chord gives 12 to 16 per cent to the two robots that
reach it now and then. Levers, if real play disagrees: `freshPins`
for the beginner, `recitals` for the expert, `stops` and `parked` for TUTTI. PIPES is the section
woken least (2 to 12 per cent without steering the letters, 10 to 32 with it).

### 3.10 With no sound, and with one ball

Everything heard is also seen. This table is the one that most needs it.

| heard | on the table | on the display |
|---|---|---|
| A note | the thing hit flashes; its pin drops into the barrel | the pin lands on the strip at its height |
| The barrel playing | the barrel turns; each pin flares under the comb, and the pipe, bell or stop it came from glints | the strip scrolls under a fixed comb |
| Who is playing it | the lit stop knob | the voice's name |
| A section joining | its figure moves, from then on, in time | its name and its figure's scene |
| Wind | the bellows part rises and falls; a water column beside it, with marks at 20 and 60 | a bar on the status line |
| Flat and sagging | the figures droop, the column blinks red | OUT OF BREATH |
| Which pin THE RECITAL wants | the shot's lamp (and, when painted, a 6 s ring draining round it) | the name of its shot (and, in the book, the pin, large) |
| The beat in KEEP TIME | the barrel's comb lamp and both inlane lamps blink on the beat | the baton falls on a line |
| The last chord | every lamp and every figure | the bow |

With the sound off the beat is the rules' own clock at 108 BPM, which also
drives the barrel and the figures. With one ball TUTTI and THE PERFORMANCE are
timed score modes that need nothing else.

## 4. Palette and style

**Field:** a warm lacquered case, `--lacquer-900/800/700` (near black brown to
deep red brown), with rails `--lacquer-500/300`, in the way Small Hours and
the Sump have field variants of their own. Brightness of the field stays as
STYLE-GUIDE §2 has it.

**One new pair: mauve, `--mauve-400` #e08cff and `--mauve-600` #8a3fb0.** Wind has
to be one colour everywhere (the water column, forte shutters, the key's
warning edge before it goes red, the console's trunk) and that colour must
stand out from warm wood at a glance. Mauve was the fashionable new dye of the years when
halls like this were built, and bunting, sashes and programmes were full of it. On the
lacquer it has a contrast of about 8 to 1. The first choice was a jade, but it fell
almost exactly on the Sandglass's turquoise. Mauve is nearest to Glasshouse's rose, and
further from it than that turquoise is from cyan. Violet stays with the score and is not used on this field. Amend
STYLE-GUIDE §2 before use, and compare mauve, rose, violet and magenta side by side there.

**Existing tokens:** pins, bells and the comb `--brass-300/400/600`, as they
are metal the ball's note strikes; footlights and waking lamps
`--bulb-200/400`; kettles and snare heads cream from the existing paper tone;
`--alert-400` for OUT OF BREATH only; violet for score, as everywhere. Brass is
currently reserved for flippers and mechanicals: the pins are the mechanism,
say so in the guide in one line.

**Painted hues**, settled at the art stage as `--paint-orchestrion-*`: case
mahogany, felt green black, ivory, pipe silver, sea dusk, gull white, sand.

**The picture.** The playfield *is* the front of the machine: pipes in a graded
rank at the top left, kettles top right, a carved pediment over the three
louvred shutters in the middle, the bellows in folded leather between ivory
slats on the left, the bell ladder on the right, the barrel behind glass in
the centre and a real keyboard running down to the bat. Through the pavilion's
windows at the very top: the night sea, Midway's lights small along the front,
and one flash of Thunderhead's weather far out. The five players stand on the
case where their instruments are, about 46 mm high, in working clothes of the
town. The backglass is the same machine seen from the floor of the hall, lid
open, with the conductor (the harbourmaster, in his hat) and the gull.

**Moving parts** (`parts`, all under the ball unless marked). Boxes are
starting sizes.

| id | box x, y, w, h (mm) | moved by |
|---|---|---|
| `barrel` | 130,560,250,150 | `scrollY`: a flat strip, 4.6875 mm a sixteenth, so two bars show at a time |
| `pin-1` to `pin-16` | 10 × 10 each, x = 148 + 18 × degree | `dy` along the strip, seen for 15 sixteenths either side of the comb at y 635; flares as it passes |
| `bellows` | 62,314,132,191 | `level` by wind |
| `column` | 200,443,12,110 | `level` by wind; marks at 20 and 60 |
| `loosekey` | 100,856,74,58 | keys 5 and 6: gone when the key is sprung, so that the hole is seen |
| `swell-1`, `-2`, `-3` | 206, 256, 306; y 340; 40 × 90 | louvres, `alpha` between shut and open |
| `player-pipes` | 112,262,46,46 | rocks ±6 degrees on the beat when awake |
| `player-bells` | 424,360,40,46 | same |
| `player-drums` | 384,126,46,46 | same |
| `player-keys` | 60,770,46,46 | same |
| `player-reeds` | 276,436,46,46 | same |
| `conductor` | 232,500,46,46 | baton with the beat in modes |
| `gull` | 30,20,34,26, over | crosses on a DA CAPO and sits on the case |

Keep the pin parts as one small shared picture if the seam allows it. If the
count is a cost, draw them in one part of 16 and lose the flare, not the turn.

## 5. Display

The book's recurring picture is **the strip**: the barrel unrolled, 64 steps
across, pins as dots at their pitch, the comb a fixed line. It is the live
score scene's lower band and every pin lands on it.

| key | what happens |
|---|---|
| `title` | the case in the dark; a key turns three times; a puff of dust |
| `pin` | (short) the pin drops onto the strip with its name, LOW DO to HIGH LA |
| `pipes` | the lighthouse keeper wakes, looks for his lamp, finds a pipe |
| `bells` | the fishmonger tests each bell like a fish, by rapping it |
| `drums` | the coalman spits on his hands; the first stroke knocks his own hat off |
| `keys` | the postmistress franks the keys: thump, thump, thump |
| `reeds` | the bathing attendant squeezes, and his moustache blows sideways |
| `orchestra` | all five in a row, and the conductor, late, doing up a button |
| `stop` | a stop knob pulled, the voice's name |
| `windLow` | the whole band sinks like a tyre; the tempo stays, the chins drop |
| `loosekey` | the key springs up like a jack in the box and the postmistress sits on it |
| `forte` | shutters fly open, sheet music flies off |
| `ladder` | the console: coins for the machine, a button, a fish |
| `recital` | live: the pin wanted, large, the shot's name, its run |
| `park` | a ball tucked behind a shutter with a nightcap on |
| `tutti` | live: five figures, those still owing a jackpot lit |
| `fullOrchestra` | all five strike at once; the gull leaves the building |
| `keepTime` | live: baton, falling line, eight boxes |
| `daCapo` | the ball goes round the crown, the gull in front of it |
| `pedal` | a large boot comes down on a pedal |
| `skill` | five pipes, the lit one, the ball's shadow |
| `solo` | the lights go down; only the strip, full width, and the note that sounds |
| `performance` | live: 16 boxes filling, the figures behind |
| `lastChord` | the chord held, held, held; then all bow and the gull takes the last one |
| `lost` | the needle of sound runs down; the conductor looks over the edge |
| `yourTune` | game over: the strip once through with the player's score under it |

**The running joke is the gull**, and it is allowed five appearances: nesting
in the conductor's hat (attract), stealing the sheet (`forte`), leaving at the
first bass drum, flying the loop, taking the final bow.

Status line, 21 glyphs at most: `MuSiC  WIND 64  PINS 9` shortened as needed
(capitals lit, small letters unlit, as the guide has it); `SHUTTERS OPEN`,
`WIND LOW: BELLOWS`, `CONSOLE: RECITAL` and the like when one is worth more.
`dmdMode` gives name, seconds and value for all four timed modes. Status
report pages: sections and what each still needs; the barrel and its voice;
what THE PERFORMANCE still needs. Attract tips: `LEFT IS LOW. RIGHT IS HIGH.`,
`KEEP THE BELLOWS FULL`, `THE FLIPPERS MOVE THE LIT PIPE`.

## 6. Sound

**Song: "Merrow Sands".** Original. E flat major, 108 BPM, 4/4, `steps` 16,
`beat` 4, no swing. No song in the lineup is in this key. Warm, upright, a
little pompous, dance band tune for people in coats. **Every chord holds all five of the
player's pitches** (`Eb69`, `Cm11`, `Abmaj13`, `Bb13sus`, `Eb69/G`, `F11`, and once `Db69`), so the
barrel never has to be corrected; only the bass travels. Nothing held may be a D, and A flat
belongs to the bass: both rub against the tune.

**The song leaves a hole where the tune goes.** Nothing in `main` plays a
melody between E flat 4 and E flat 6. The written music is bass, pulse and
answering figures in the gaps of the barrel's rhythm (the long note that ends
each bar). The one exception is the machine's own old tune (`old`, on the musical box), which never
finds its last note and rests as soon as the barrel has something to play.

| state | music |
|---|---|
| attract | 8 bars, once: wind in the trunk, a clock in the hall, the old tune, unfinished |
| ready | 4 bars, pulse and bass alone, soft, waiting |
| main | 64 bars, eight sections of eight. Always: bass, pizzicato, harp, soft brushes. Then the five section tracks, each joining when its figure wakes |
| mode (THE RECITAL, KEEP TIME) | 8 bars, thinner than main, a clear beat, room for the tune on top |
| multiball (TUTTI) | 16 bars, everyone, bass drum on every beat, harmony moving twice as fast |
| wizard | 20 bars: four of near silence under the solo, then 16 of full orchestra. Loops from the fifth bar |
| over | 8 quiet bars that carry the player's tune |
| initials | the ready music with the musical box |

Stingers `start`, `lost` (a slide down, then one polite drum stroke), `saved`
(the pedal: a low pipe and a swell), `jackpot`, `super`, `bonus` as on every
table.

**Section tracks**: PIPES a held counter line on `alphorn`; BELLS off beat thirds
on `bell`; DRUMS timpani and snare replace the brushes; KEYS a running inner
part on the new wooden bars; REEDS a pumping chord on the beat.

**Voices** (`voices`): `pipes` (`flute`, Eb4 to Eb6, grid 2; the bank's `pipe` is a struck iron one), `bells` (`bell`,
Eb4 to Eb6, grid 2), `reeds` (`reedBox`, Eb3 to Eb5, grid 2), `keys`
(`woodBar`, Eb4 to Eb6, grid 1, so that a run keeps up with the ball; see
§3.1), `drums` (`timpani`, Eb2 to Eb3, grid 2), `box`
(`musicBox`, Eb4 to Eb6, grid 1).

**New instruments**, at the end of `bank.ts`: `woodBar` (rosewood bar, felt
beater: short, round, a fifth and a double octave in the strike) and `reedBox`
(free reeds behind a shutter: slow to speak, slightly sharp when pushed).

**Effects palette.** Since the note carries the pitch, the palette for
`bumper`, `dropTarget`, `rollover`, `sling` and `scoop` on this table is
**mechanical only**: felt thump, valve puff, pallet click, hinge, leather
creak. That stops every hit from being heard as two tunes. With character:
`bellows` (a breath in, pitch rising with the wind), `windLow` (the sag, with
a wheeze), `looseKey` (spring and a wooden clonk), `shutters` (a run of ten
slats), `pin` (a tiny brass tick, always under the note), `barrel` (a soft
ratchet, one per bar), `park`, `trunk` (the ball in a wooden pipe),
`wake:<section>` five of them, `gull`, `boot`, `applause` (four people, doing
their best), `baton` (two taps).

**Getters.** `musicState`: wizard for THE PERFORMANCE, multiball for TUTTI,
mode for THE RECITAL and KEEP TIME, else main. `intensity`: awake / 5.
`modeRemaining` for the timed modes but KEEP TIME. `musicBend`: 0 to -35 cents while OUT
OF BREATH, eased in the update and only read by the getter. Notes must bend with
it. **Playing the barrel:** see §7.

## 7. Engine

**Used as the plan has them**

| seam | how |
|---|---|
| `ctx.note` | every row of §3.1, from `onRollover`, `hit` and `sensor` events, with `x` and `v`; skipped while `scoring.muted`. `grid` belongs to the voice in the audio branch, which is what keys need |
| `ctx.perform` | the barrel. Re-sent after every change of `musicState`; `[]` stops it when the barrel is empty |
| `ctx.beat` | KEEP TIME's judgement, comb lamp, figures; undefined means use the rules' own clock |
| `DiverterDef.keepClear` | the three shutters, boxes in §2.4, `blade: "shut"` |
| `parts`, `part()` | §4 |
| Existing | `lockBall`, `releaseLocks`, `addBalls`, `holdScoop` (solo and KEEP TIME, started from `onCapture`, closed by a timer), `diverterBlade`, `kickerLit`, `dmdMode`, `dmdStatus`, `statusReport`, `musicBend` |

Not used: gravity, scenery, belts, `darkness`, `sensor-skill-*`.

**From "Additions agreed 2027-01-02" in the plan:**

1. **A tune that changes while it plays.** `perform` with the voice already playing keeps its
   place and takes up the new notes from the next bar. Pins arrive every 6 to 8 s and a turn is 8.9 s, so
   restarting on each pin would mean the end of the tune is hardly ever heard.
2. **Where the tune is:** `ctx.tuneAt()`, steps into the tune, 0 to 63, undefined when none plays.
   The barrel on the table and the strip on the display show the pin that is sounding. When it is
   undefined, the rules' own 8.889 s clock turns them.
3. **Sections joining in any order:** `Track.part` and `awake(part)`, with the parts `pipes`, `bells`,
   `drums`, `keys` and `reeds`. This keeps the promise "she wakes and you hear her".
   `intensity` is then free: awake / 5, for the brushes and the bass.
4. **`keepClear` with a `blade`**, for the three shutters (§2.4).
5. **`ctx.liveBalls()`**, to know when TUTTI is down to one ball.

And two amendments to the style guide with no code: the lit pipe skill shot (§3.7), and
the pair right of centre (§2.2).

Engine facts checked while designing: `Slingshot` uses only the direction of
`kick`; `slingBoost` cannot tell one sling from another, so the ribs kick like
any sling; `TableGeometry.spinner` is required, and the governor is it; there
is one drop bank per table, and the bells are it.

## 8. Build order, measurements, cut line

**Order**

1. Collision SVG from §2, `defs/orchestrion.ts`, `draft: true` in the
   catalogue. `gridcheck` in the four states (key down or sprung, shutters shut
   or open). Then the plunge table and the shot table of §2.8 again, on the
   real thing. Stop here until they agree with this page.
2. Wind, loose key, shutters, console and trunk. Soak.
3. Barrel, arranger, notes, sections, lanes, ladder, pedal, skill shot. **Play
   it with sound.** If two minutes of ordinary play does not sound like music,
   nothing later will save it: fix voices and the hole in the song first.
4. RECITAL, TUTTI with real parking, KEEP TIME, DA CAPO.
5. THE PERFORMANCE and the game over tune.
6. THE GATE: the player.
7. Art, book, song, effects.

**simcheck should hold at least:** each place asks for its degree; pins fill in
order and the 17th pushes out the first; `arrange` on fixed cases (leap, three
equal, both cadences, short barrel); wind rises, leaks, stops leaking in the
lane and in a hold; key springs at 20 and returns at 30; a ball on the sprung
side reaches the drain; shutters at 60 and 50; no door shuts on a ball inside;
console leads to trunk leads to keys 1 to 8 in order; the trunk never captures
a ball the console still holds; each section's wake condition, once only;
letters shift and keep; skill lamp moves, pays once, comes back after DA CAPO;
pedal lit by bells and spent once; console priority list; TUTTI and THE
PERFORMANCE run to their end on one ball with no `note`, `perform`, `beat`,
`addBalls` or `lockBall`; solo hold closes on its timer and on both flippers;
KEEP TIME with no beat; every getter leaves the state alone.

**Measured on the sketch** (the repository's Planck world, bats, kickers,
subway and diverters; a copy of the soak's random flipper timing, without
ball saver, nudge, tilt or multiball):

- *Grid drop*, 15 mm, both key states × shutters shut and open, about 1,430
  balls each: **nothing came to rest**, the slowest ball took 8.3 s.
- *Random flippers*, 60 seeds × 600 s: **no stuck ball, no loop, none out of
  bounds.** Drains 54 to 73 per 600 s, mean 63. The lineup is 43 to 60, so this
  is on the hard side for random play. First lever: the two cells of the centre (stop
  bays drop straight at the bats).
- *A player with good timing who aims at nothing*, 10 seeds × 600 s: about 8
  drains, 3 of them through the loose key, 3 by the right outlane and 2 by the
  centre.
  Per 600 s: 129 bellows kicks, 82 kettles, 33 bells and 6 full banks, 27 pipes,
  18 stops, 13 consoles, 37 loop entries, 886 keys.
- *Gaps:* the list of pairs between 13.5 and 38 mm is empty apart from the
  drain gap and spaces a ball cannot get into (behind the bells, inside a shut
  cell).

**Again on the new engine,** on its own diverters, `gridcheck` and a soak of the same kind, with
the wind, the key, the shutters, the trunk and the pedal as in §3:

- `gridcheck`, 15 mm and 7 mm: nothing trapped in any of 16 states (key down and sprung,
  every mix of shutters).
- Random bats, 60 runs of 600 s: none stuck, 64.0 drains a run. The nine existing tables gave
  44 to 56 the same way. A robot with fair timing loses 33 balls in 600 s of play, and the
  existing tables 20 to 44: so it is hard on random play and ordinary for a player, because
  the key bank feeds a bat that is ready for it.
- Three solid balls, 20 runs of 120 s with the doors working: no jam, none off the table.

**Not proven**

- **Nobody has heard it.** That notes, barrel and song add up to music is
  checked by rule and by measurement (§9), not by ear.
- Difficulty figures come from simulated players. See the table in §3.9.

**Watch**

- The snare is hit about 200 times in 600 s by the simulated player, whose late
  left bat shots all go there. Lowering its top from
  y 704 to 716 was tried and made no clear difference (62.5 drains for 64.3, 40 runs each), so
  it stays. Turning its kick up the table did (§9), and it is still the most common way to lose
  a ball. The next lever is the eject of stop bay 3, which drops straight on the right bat.
- PIPES letters: S is the narrow plunge and pipe 1 is rarely reached from
  below. The flippers' lane shift is what makes the set fair; check it.
- The pedal's path is a fixed shot that passes very close to the bells. Half a
  degree either way makes it ring one or touch kettle 2 instead of clearing the
  crown. In the twelve directions tried from -0.23 to -0.42 the ball always came
  back to the bats and not the outlane, but at -0.42 it flew into the console.
  Rerun it if the bells move.
- The keys are crossed about 900 times in ten minutes. Keep `keys` soft, or the
  table will tire the ear. Full runs may be louder than single keys.

**Cut line**, first to go at the top:

1. `gull` and `conductor` as moving parts (the display keeps them).
2. Pin flare on the table.
3. Choice of voice by the last stop (always `reeds`).
4. DA CAPO's second skill shot (keep the points).
5. KEEP TIME, if something else can be the video mode.

Never cut: pitch by place, the barrel playing back what was hit, sections
audibly joining, the solo before THE PERFORMANCE.

**The sketch** was in a scratch folder that does not outlive the session; this page does.

## 9. Build record

Grey version, 2027-01-02. What differs from the design, and why.

**Shape**

- *Pipe tops.* The sketch let the ball go in the air and the game starts it from rest on
  the saddle. From there the old tops left S one strength in two hundred and mixed M with U.
  Tops 2 to 6 were searched again on the finished table: every pipe now has its strength, and the
  best plunge for M is 92 to 93 per cent, not all of it. Measured in §2.8. S is still narrow,
  and there are strays; the flippers moving the lamp are what makes it fair.
- *Snare.* The kick was (-0.8, -0.6), 37 degrees above level, and fed the gap between the
  bats. At 63 degrees the beginner's median game goes from 80 to 83 s and his score from 101,000
  to 156,000, and a quarter fewer balls are lost after the snare (134 and 100 in 120 games).
  50 and 76 degrees are close behind.
- *`sensor-lane-home`.* DA CAPO needs to know that the ball is in the lane; nothing else there
  could tell.
- *Keys 5 and 6* are a moving part. With the key sprung the painted keys still lay over the
  hole, and the trap could not be seen.

**Rules**

- *A turn is always four bars.* A tune of five notes would otherwise be a one bar loop, and
  the music repeats the smallest span that holds the last note. The machine's own home note
  in slot 16 stretches it.
- *The ring.* The seventeenth pin takes slot 1 where it stands. Shifting all of them, as
  first written, moved every note to another beat.
- *Whole in the lane, as it stands in play.* A tune does not outlive a change of music, and a
  launch is one, so each serve is a chance to hear it filled up, and so is the end of the game.
- *KEEP TIME* counts in on the music's next beat. Its seconds are not ticked.
- *The first pipe* of a game is I, the widest.
- *Grace, and one shutter at a time,* when the balls are let go. Let out together, two parked
  balls reach the bats side by side after 1.9 s; pressing both bats at once saved both in 10 of
  36 tries and lost one in most of the others. So the second shutter waits 2.4 s, and a lost
  ball is served again until 8 s after it. A robot that can mind only one ball at a time lost 1.2 balls
  in the first 8 s of a TUTTI and not 1.6; one that minds them all gains nothing by it.
- *`rules.json`* has three more keys under `notes`: `stopChords`, `ribs`, `governor`; what TUTTI and
  THE PERFORMANCE share is in `multiball`.

**Sound**, rendered through the real engine and measured

- Main is -23.3 LUFS with nobody awake and -20.5 with all five; with a player's notes and tune
  it comes to -21.0 at the start of a game and -19.3 later. Mode -24.2, multiball -20.4,
  wizard -22.2, ready -26.3, over -28.4. No peak above -2.0 dB in the stress test.
- In a minute of simulated play the barrel's tune is as loud as the band early in a game
  (-23.9 to -23.6) and 3 dB under it later, and the notes of the hits are 3 to 6 dB under it. Every one of the 236 notes is in the chord's
  scale and within 32 ms of a sixteenth, in all four states. 8,576 notes of 32 barrel tunes came
  out exactly as written, at the step they were written for.

**Checks** on the finished table: nothing trapped in `gridcheck` at 15 mm (25,764 balls) and
7 mm (115,400), in 16 states. 60 soaks of 600 s: none stuck, none out of bounds, 64.5 drains a run
(54 to 72). That is above the lineup's 43 to 60 and as the sketch had it: the key bank feeds
a bat that random play does not hold ready. For players who do, see §3.9. `crowd`: 10 runs with
3 balls and 4 with 5, no jam.

**Review, 2027-01-02.** A second pair of eyes went over the rules and played them in the real game.
Each fault has a test in `scripts/suites/orchestrion.ts` that failed before the correction.

- *Runs are kept for each ball.* With one counter, two balls in TUTTI spoiled one another's run
  down the keys, and a ball launched under one on the crown was paid a DA CAPO.
- *The governor turns on for up to 3 s after the ball has gone.* Its ticks used to end the lit
  pipe of the next ball and empty the bellows while that ball waited in the lane. Now only the ball counts.
- *Two stops in the same step,* once TUTTI was ready, left a ball behind a shutter for good.
- *Stops in a mode* were counted but did not wake REEDS, and the status line asked for
  -1 more.
- *Every RECITAL is announced,* not only the first.
- *The barrel stands still* in THE PERFORMANCE: a hit in the solo used to change the tune being played.
- *THE LAST CHORD* was cut off when it came in the last 4 s.
- *A tilt* left the ball in the console for the rest of a solo or KEEP TIME, and the pedal went on kicking.
- *KEEP TIME* is one live scene. A new one at every beat wiped the display twice a second.
- *Sooner:* RECITAL after 6 new pins (8), DRUMS after 12 hits (20), and the stop that wakes REEDS
  keeps its ball. That last one took TUTTI from 6 in 198 games to 14 in 184 for the worst of the robots that aim.
- *The table in §3.9 was too kind:* its robot had a fresh ball saver after every launch, and
  lasted 358, 146 and 83 s where the real game gives 156, 96 and 72.

With the rules as they now stand, 44 hours of whole games in the real game: no ball stuck, none
that jumped, no mode that hung, no error. Every mode was also broken off by a tilt, by leaving the game
and by losing the last ball, and the next game began clean.

**Left for the art step:** backglass, scene book, sprite sheet, the 6 s ring of THE RECITAL, the
strip on the display, the gull on the case, the mauve and lacquer tokens.
