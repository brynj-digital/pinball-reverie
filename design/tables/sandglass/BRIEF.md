# The Sandglass: table 10 design brief

**Status: built in plain colours, waiting for the player's verdict
(2027-01-02).** Table id `sandglass`, milestone M17 of
`docs/plans/four-tables-plan.md`. All the rules below are in and tested; the
art, the display scenes and the sound (sections 4 to 6) come after the verdict.
Section 9 says what the building changed and why, and the sections before it
have been corrected to match. Nothing here has been played by a person yet.

All positions are in millimetres, x to the right, y down the table, exactly
as they go into the playfield SVG. "Up the table" always means towards y 0,
whichever way gravity points.

**Premise.** The town of Cullet is built inside a sandglass as tall as a
hill. Cullet is a glassmaker's word: the broken glass that goes back into the
furnace to make new. The town has two ends and one measure of sand between
them. At the bottom is **Noonside**, where it is always the middle of the
day: white walls, blue shade, everyone sensible indoors out of the heat, and
the streets wide open. At the top, hanging upside down from where you stand,
is **Nightside**, where it is always midnight and the market is so crowded
that you cannot throw a ball without hitting someone. Noonside makes things.
Nightside buys them. The only way from one to the other is to turn the glass,
and that is your job. You are the **Turner**, and you are on shift.

## 0. IP note (read first)

Keep clear of these, in this order:

- **The commercial hourglass timer accessory for a John Wick machine.** Ours
  is not a prop on a cabinet and not a countdown beside the game: the whole
  playfield is the glass, and the sand is earned. No free standing hourglass
  ornament in the art, no suits, coins, hotels or neon.
- **Prince of Persia.** No prince, no palace, no dagger, no acrobatics, and
  above all **no rewinding of time**. Time here only ever runs out. A ball
  that is given back is caught in a pan, it is never "undone".
- **Tales of the Arabian Nights (Williams) and the generic version of it.**
  No genie, magic lamp, carpet, sultan, harem, sabre, snake charmer, bazaar
  thief or storyteller. No onion domes and no crescent moons on towers. No
  imitation script of any kind: signs are in the lineup's own lettering.
- **Music:** no "snake charmer" tune and no scale with the exotic step
  (flat second to major third). Section 6 says what we do instead.

Why the idea is our own: the town is a working town and its people have
trades rather than costumes. They are glassblowers, well keepers, awning
weavers, coppersmiths, a tea seller and a lamp maker, named by what they do. Nobody
is a villain and nobody is a punchline for where they live. The jokes are
about heat, queues and tea. The building style is invented: flat roofs,
deep arcades, striped awnings, and everywhere the thing the town makes, glass
set into the walls.

Inside our own lineup, keep apart from **Moondial** (no dial, no telescope, no
stars with names: Nightside's sky is lit from below by the market),
**Midnight Midway** (a market sells lamps and tea, it has no rides and no bulb
strings), **First Batch** (the bakery is there; nothing is baked here) and **Small Hours** (nobody here is waiting for dawn: at Nightside
there is none).

The name check for the four new tables was made outside this brief. I did not
search for earlier games in which gravity turns over, so do not claim in any
public text that this is the first.

## 1. The pitch

**Earn your sand at noon, turn the whole glass over, and spend it at midnight,
where the ball falls up and the bats hang from the ceiling.**

What the player should feel:

1. **At noon, room.** The lower half is the most open playfield in the
   lineup. Long shots, nothing in the middle, a fast ball, and a stock of sand
   that visibly rises with every hit.
2. **At the turn, one held breath.** The ball stops dead in the middle of the
   table. The town goes quiet. Gravity lets go, and comes back from the other
   side. It takes two seconds and you asked for it.
3. **At midnight, a crowd and a clock.** Short shots, three bumpers in the
   way, lamps, a tea seller who has run out of water, and the floor of sand you built up
   running out while you work.
4. **On the way home, relief, or panic.**

**A good game.** Ball one is spent at noon learning that everything you hit is
time. The neck lights at 20 grains and you turn the glass (or ball two does it for you), find your feet on
the ceiling, perhaps sell one thing, and are dropped home when the sand runs
out. That was a **day**, and it raised your bonus multiplier. Ball two you
carry goods up with you: glass, water, copper. Serve all three buyers and the
market comes out for you: **MARKET NIGHT**, three balls at once, sand stopped.
Ball three, with three days behind you, a market held and the cup game played,
the next turn is **THE LONG DAY**: nobody is holding the glass any more, it
turns every time the ball goes through the neck, and you rally the ball from
one pair of bats to the other through a hole 64 mm wide.

## 2. Layout

### 2.1 Envelope and lane

| | |
|---|---|
| Table | 575 wide, 1250 high (the Sump's height; lineup standard width) |
| Playfield | x 0 to 520; launch lane x 520 to 575 on the **right**, the full height of the noon half and a third of the night half |
| `laneWallX`, `laneTopY` | 520, 372 |
| Spawn | (547.5, 1130), saddle bar (526,1150) to (569,1150), `saddleY` 1150 |
| Turning centre of the glass | (260, 625) |
| Ball | 27 in diameter |

The top right corner, x 520 to 575 above y 287, is not playfield. It is
cabinet, and the copper turning gear is painted there.

```
   y 0   ╔══════ far drain ══════════════╗......
         ║ \\ night dune   / \   guide    ║ gear
   y 90  ║   \\____ far   L   R ____|  |  ║......
         ║ road              (sling) |out|║
   y 250 ║-------- the arch (noon) ------- ╲
         ║            o     o       <wedge  ║ launch
   y 420 ║ /\  urn        o    lamps |▒▒▒▒▒▒║ lane
         ║ |▒\                      /▒▒▒▒▒▒▒║
   y 600 ║r|▒▒▒\__          ______/▒▒▒▒▒▒▒▒▒║
         ║o|▒▒▒▒▒▒| PIVOT  |▒▒▒ gauge ▒▒▒▒▒▒║
   y 680 ║a|▒▒▒/                \▒▒▒▒▒▒▒▒▒▒▒║
         ║d|▒/   well               | kiln  ║
   y 800 ║ |/                       | bank  ║
   y 900 ║>wedge   open ground       \______║
         ║-------- the bowl (midnight) -----║
   y 1050║out|  |\ sling        ____________║
         ║   |  |/          ___/ noon dune //║
   y 1160║   |_____ L     R ______________//║ plunger
   y 1250╚══════ plain drain ═══════════════╝
```

The two halves share a skeleton that has been turned half a turn about the
centre, and then each has its own things in it. They are not mirror images:
the danger is on the **left** at noon and on the **right** at midnight, and
the neck leans, so a ball falling through it lands on the safe side both ways.

### 2.2 Bats

| anchor | x, y | |
|---|---|---|
| `anchor-flipper-left` | 156, 1160 | noon pair, 178 between pivots, the lineup's tip gap |
| `anchor-flipper-right` | 334, 1160 | centre of the pair is x 245, 15 left of the glass's centre |
| `anchor-flipper-far-left` | 186, 90 | midnight pair, hanging |
| `anchor-flipper-far-right` | 364, 90 | centre of the pair is x 275, 15 right of the centre |

The offset is deliberate. It puts the noon gap left of where the neck drops
the ball and the midnight gap right of it.

### 2.3 Walls

All polylines, all `data-width="12"`.

| id | points | notes |
|---|---|---|
| `collision-loop-shell` | (0,1250) (0,0) (520,0) (520,287) (530.5,292.2) (539.8,299.4) (548,308.7) (555.2,320) (561.3,333.3) (566.2,348.6) (570,365.9) (572.8,385.2) (574.5,406.6) (575,430) (575,1250) | closed, `data-z="all"`; the curve is a quadratic from (575,430) through (575,308) to (520,287) |
| `collision-wall-lane` | (520,372) (520,1250) | `data-z="all"` |
| `collision-loop-glass-left` | (62,475) (200,576) (219,613) (229.5,664.2) (130,715) (62,780) | closed; the left flank of the glass, solid |
| `collision-wall-glass-right` | (520,372) (430,420) (430,514.7) (290.5,585.8) (301,637) (320,674) (430,726) (430,860) (520,905) | both ends on the lane wall; what it encloses is solid |
| `collision-wall-noon-guide` | (52,1015) (52,1117) (159,1148.4) | outlane and inlane divider, and the left bat's inlane floor |
| `collision-wall-noon-dune` | (520,1070) (331,1148.4) (343,1172) (520,1240) | the long rail into the right bat, 22.5 degrees, closed behind |
| `collision-wall-night-guide` | (468,267) (468,133) (361,101.6) | 32 longer than its noon twin: it has to reach the arch |
| `collision-wall-night-dune` | (0,180) (189,101.6) (177,78) (0,10) | the long rail into the far left bat |
| `collision-wall-plunger-saddle` | (526,1150) (569,1150) | |

**The neck** is 64 clear at its narrowest, leans 12 degrees from upright (its
top end is to the left) and is about 60 long. The glass runs away from it at
25 degrees or steeper in every direction, so no point of either bulb holds a
ball under either gravity. Its lower right and upper left corners are cut back
(the points (301,637) (320,674) and (219,613) (200,576)): a shot that is a
little wide is gathered in, a ball that falls is still led by the straight
side.

**There are no ramps, and there must not be any.** The pull along a ramp is
about nine times its slope in gravity, so under reversed gravity the foot of
any ramp becomes a dip that a ball cannot leave. Everything is on the field or
under it.

### 2.4 The caps

Two diverters, both with `data-width="10"`. The plan asked for two lids. Both
blades of each turn out to have work to do, which is why they are diverters
with two shapes and not a lid that comes and goes.

| id | blade | points | what it does |
|---|---|---|---|
| `nightcap` | `noon` (initial) | (520,287) (468,268) (423,253) (370,238) (300,222) (230,209) (160,200) (100,199) (56,210) (26,232) (8,262) (0,300) | **the arch**: seals the far pair off, and is the ceiling the launched ball runs along |
| | `night` | (520,287) (486,330) (520,372) | a wedge that plugs the launch lane and guards midnight's outlane |
| `nooncap` | `noon` (initial) | (0,891) (34,912) (0,963) | a wedge that guards noon's outlane |
| | `night` | (0,948) (52,991) (97,995) (160,1011) (230,1026) (300,1036) (370,1038) (430,1032) (475,1018) (505,996) (520,965) | **the bowl**: seals the near pair off |

`keepClear` boxes, as centre and half sizes. Each guards the swap **to** one blade:

- `nightcap`, to `noon`: x 260, y 162.5, hw 260,
  hh 162.5 (everything above y 325, launch lane not included).
- `nightcap`, to `night`: x 527.5, y 768.5, hw 47.5, hh 481.5 (the launch lane and its
  mouth). Without it a ball in the mouth of the lane as the glass turns is shut in
  behind the wedge at (524,312) for the whole night. `gridcheck` found it.
- `nooncap`, guarding the swap **to `night`** only: x 260, y 1087.5, hw 260,
  hh 162.5 (everything below y 925).

Taking a cap away from the end the ball is falling to is never delayed. Section 7 explains why that matters.

### 2.5 Things in the noon half

| thing | position | details |
|---|---|---|
| sling `noon`, THE BELLOWS | (97,992) (138,1062) (97,1082) | kick (0.863, -0.505). One sling, on the left, its foot cut at a slant so that it sheds a ball both ways |
| THE KILN, drop target bank | x 420, y 745, 787, 829; hw 4, hh 18 | on the right flank of the glass. Upright plates only: a plate lying across the table would be a shelf |
| `kicker-well`, THE WELL | sensor (137,762) 26 x 26, hold (150,775) | no pocket, just a place that catches. Ejects **right and down** (0.65, 0.76) at 1.0 m/s, on to the dune and the right bat. Hold 1.6 s |
| `kicker-awning`, THE AWNING | sensor (8,1130) 36 x 26, hold (26,1143) | outlane kickback, straight up (0, -1) at 1.35 m/s. It comes off the wedge and lands on the right bat. Hold 0.4 s |
| road mouth | x 6 to 56 under (62,780) | 50 clear |

### 2.6 Things in the midnight half

| thing | position | details |
|---|---|---|
| bumpers 1, 2, 3, THE CROWD | (318,318) (408,348) (352,425), r 24 | the only bumpers, in the right of the bulb. The launched ball goes through them too |
| sling `night`, THE PORTERS | (423,258) (382,188) (423,168) | kick (-0.863, 0.505), on the right |
| THE LAMPS, three standing targets | `sensor-target-lamp1` to `3`: (412,428) (412,456) (412,484), each 12 x 24 | on the right flank. Behind the crowd on purpose |
| `kicker-urn`, THE URN | sensor (137,457) 26 x 26, hold (150,470) | the tea seller's pitch. No pocket. Ejects **right and up** (0.595, -0.804) at 0.5 m/s, which is "down" at midnight, on to the far right bat, slowly enough to aim. Hold 1.6 s, or the length of the cup game |
| road mouth, THE BELL | x 6 to 56 above (62,475) | 50 clear |

### 2.7 Things they share

| thing | position | details |
|---|---|---|
| THE ROAD | x 6 to 56, y 475 to 780 | a straight lane outside the glass that joins the bulbs. Works the same both ways up |
| THE PIVOT | `sensor-kicker-pivotup` and `sensor-kicker-pivotdown`, both (246,606) 28 x 22, hold (260,617) | two kickers on one spot, because an eject direction is fixed: `pivotup` ejects (-0.6, -1), `pivotdown` (0.6, 1), both 0.4 m/s, hold 2.4 s: on to the long rail, and down it to the bat |
| spinner, THE TALLY | centre (266,650), half width 31, tilt 0.2; `sensor-spinner` (236,644) 62 x 12 | counts sand through the neck |
| lips | `sensor-lane-lipnoon` (240,674) 60 x 10; `sensor-lane-lipnight` (220,566) 60 x 10 | which side the ball came from |
| road ends | `sensor-lane-roadnoon` (10,740) 42 x 10; `sensor-lane-roadnight` (10,500) 42 x 10 | which way the ball runs along the road: it pays only against gravity at noon and from above at midnight, that is, when it was shot |
| letters | `sensor-rollover-1` (10,635) 42 x 20 the road; `-2` (59,1035) 37 x 14 noon inlane; `-3` (436,1062) 36 x 20 noon dune; `-5` (424,201) 37 x 14 and `-6` (48,168) 36 x 20 are the midnight twins of 2 and 3 | |
| drains | `sensor-drain` (0,1234) 520 x 16; `sensor-drain-far` (0,0) 520 x 16 | |
| THE PAN, the catch | `sensor-subway-catchnoon` (6,1198) 508 x 18; `sensor-subway-catchnight` (6,34) 508 x 18 | bands across the whole gutter in front of each drain |
| pan paths | `height-profile-catchnoon`: (235,1212) (245,1232) (400,1222) (492,1150) (500,1050) (470,1060); `height-profile-catchnight`: (285,38) (275,18) (120,28) (28,100) (20,200) (50,190) | both `data-layer="-1" data-height="-8"`, speed 0.5 m/s, exit 0.3 m/s. The ball goes under the bats, up behind the dune and out on top of it |
| skill shot | `sensor-skill-measure` (526,560) 43 x 60 | in the launch lane, at the height of the glass's waist |

The pan bands are 18 deep for a reason found in the rig. When the glass turns
home with a ball among the hanging bats, that ball can come to rest in the
fork between the back of a resting bat and the back of the dune, at (186,61),
or at (333,1189) at the other end. A band that reaches y 52 (and y 1198)
touches it there. So **the pan at the end that sleeps is always lit**, tilted or
not, and sweeps up whatever gets there, at no price and without using up a free
catch. Keep the bands at least that deep.

### 2.8 Gaps

Measured face to face, every solid against every other, in both states, bats
down and up. The narrow ones that matter:

| gap | mm |
|---|---|
| neck | 64 |
| road | 50 |
| launch lane mouth, corner (520,372) to the curve | 38.1 |
| night dune to the arch | 38.2 |
| sling to guide, both ends | 39 |
| outlanes, both ends | 40 |
| night guide to the wedge | 42.2 |
| bumper 2 to the glass; bumpers to each other | 43.9; 46.9, 47.2 |
| noon guide to the bowl | 12.9 (closed side, no ball can be there) |

Nothing lies between 13.5 and 38 except the two that every table has: the gap
between the bat tips, and the 36.6 between a resting tip and the cabinet
edge, which is inside the drain.

### 2.9 The flow

**Launch.** Up the lane, round the curve, along the underside of the arch from
right to left, off the left wall, then down through the crowd or straight to
the neck, or down the road. Anything from 1.6 m/s up ends on the noon right
bat or its dune. Below 1.4 the ball rolls back to the plunger. The launch
shows you midnight before you have earned it.

**Noon.**

| from | to | comes back |
|---|---|---|
| right bat (fed by the dune, the neck and the well) | the **neck**, 0 to 7 degrees left of straight up | from above, to the right bat or the dune |
| | the **well**, 13 to 26 left | ejected to the dune |
| | the **road**, 28 to 38 left | falls back down it on to the wedge and into the middle, or goes over the top into the night bulb and back through the neck |
| left bat (fed by the inlane) | the **neck**, 4 to 11 right | as above |
| | the **kiln**, 25 to 30 right | off the plates into open ground |
| | the well, close and slow | |

The danger at noon is the middle. Nothing stands between the kiln and the
drain, and a ball coming off the plates comes fast. The outlane is a smaller
danger and the awning covers it.

**Midnight** (read it upside down).

| from | to | comes back |
|---|---|---|
| far left bat (fed by its dune, the neck and the pan) | the **neck**, straight | |
| | the **urn**, 6 to 11 **right**: off the shoulder of the neck and back across | ejected to the far right bat |
| | the **crowd**, 9 to 66 right, and the lamps only by luck through it | anywhere |
| far right bat (fed by the urn and the inlane) | the **lamps**, 11 to 17 left | open ground |
| | the **urn**, 17 to 30 left | straight back to the same bat |
| | the **road**, 31 to 40 left | out at noon level and back up through the neck to the far left bat |

The danger at midnight is the crowd, which throws the ball at the drain and at
the outlane on the right.

**How this differs from the other nine.** Bottom third: one sling and one
outlane instead of two of each, a long plain rail on the other side, and no
trapezoid. Middle third: closed in to a neck of 64, where the others are at
their widest. Top third: another bottom third. No orbit, no ramp, no lanes at
the top. Spinner at the centre of the table, scoops without pockets, bumpers
far from the near bats. The launch lane is on the lineup's usual side, because
the player has enough that is new to learn.

### 2.10 Lamps

`pivot` round the pivot; `turn` (285,735) and `turnhome` (235,515), arrows at
the neck; `well` (150,812); `urn` (150,433); `kiln` (385,787); `roadnoon`
(31,800), and `roadnight` (31,452), which is the bell's; `awning` (26,1095);
`pannoon` (245,1085), `pannight` (275,165); `lampwright` (392,470); `day2` to
`day6` at y 930, x 150, 195, 240, 285, 330. Letters sit on their rollovers, and
the neck's letter is at (262,700) with its midnight twin at (252,548). The goods
you carry show as a row of three in the open ground of each half, in the order
glass, water, copper: noon x 170, 240, 310 at y 890, midnight x 90, 150, 210 at
y 345. Beside the neck they were too small to read.

Rollovers are numbered 1, 2, 3, 5 and 6. There is no 4: the neck's letter is
`sensor-lane-lipnoon`.

## 3. Rules

### 3.1 The one rule

**Sand is time. You earn it at noon and spend it at midnight, one grain a
second.** The stock is the heap of sand drawn in the glass and the number on
the display. It holds 60.

| at noon | grains |
|---|---|
| THE TALLY (spinner) | 1 for every 4 ticks |
| a bumper, on the way down | 1 |
| a KILN plate | 2 |
| KILN bank complete | 8 more |
| THE ROAD | 5 |
| THE WELL | 6 |
| N-O-O-N complete | 10 |
| A FAIR MEASURE, the skill shot | 10 |

A ball starts with 10 grains, or with what was left, up to 15.

### 3.2 The turn

1. **Lighting it.** When the stock reaches the price, TURN lights at the neck.
   The price is 20 grains for the first turn of the game, then 25, 30 and 35,
   and stays at 35. It does not light while the ball saver is running
   (`ctx.saverActive`), and until it does the display says TURN LIGHTS SOON, so a saved ball is normally served under normal gravity. In
   every case `gravity()` goes back to 1 on `ballSpawn`: a served ball starts at noon.
2. **THE FIRST SHIFT.** If nobody has turned the glass by the time **ball two** is
   launched, it is turned for them: until the game's first turn is made, the first ball to reach the
   pivot turns the glass at no price, launched ball included and saver or not, and
   the stock is made up to 20 grains so that there is a night to play. Nobody
   should finish a game on this table without having been upside down. Without this
   rule a robot of modest skill saw midnight in 66 per cent of its games, with
   it in 89 (about 250 games each), and the median first turn comes after about 20 s of play.
3. **Making it.** The ball must have been down to the noon end since it was
   launched: it has crossed `lane-lipnoon`, or come out at the foot of the road,
   at least once. After that **any**
   ball that reaches the pivot turns the glass. Shot up through the neck from
   the bats it pays **TURNED BY HAND, 10,000**. If it went up the road and
   fell in from above, it pays 5,000. In the rig the two happened about
   equally often.
4. **The turn itself, 2.4 s.** The pivot catches the ball in the middle of the
   glass.
   - 0.0 s: all lamps out but the pivot. The caps are told to change.
   - 0.0 to 1.6 s: gravity eases from 1 to -0.7 along a smoothstep.
   - The view goes with gravity: still for the first half second, at most 0.9 of
     a screen a second, and at rest after 1.3 s.
   - 1.6 to 2.4 s: stillness, with both pairs of bats in view. A sign on the
     field (THESE ARE YOUR BATS) and the display say which are yours now.
   - 2.4 s: the ball is let go, softly, lands on the long rail and rolls down it
     on to the far left bat, which it reaches about 1.2 s later.
5. **Midnight gravity is -0.7, not -1** (`rules.turn.nightGravity`). It reads
   as "the same but a little dreamlike" and it gives the player back some of
   the time the unfamiliar bats cost. It was -0.8 until the robot lost
   nearly half its nights in the drain (section 8.1). Shots and random play were run again at
   -0.7 and no shot moved. Where a ball can lie still depends only on which way down is.

### 3.3 Midnight, and going home

One grain runs out each second. It stops while the ball is held, during the
cup game and in MARKET NIGHT.

There are three ways for a night to end:

- **The sand runs out.** The last five seconds tick. The glass then turns
  itself over 1.6 s, wherever the ball is, and the ball falls home through the
  neck. This is the normal end of a night and it is not a punishment.
- **You go home.** With 20 grains or fewer left, HOME lights at the neck. A
  shot from the hanging bats through the neck is caught at the pivot, turns
  the glass properly, and pays **LAST GRAINS, 1,000 for each second left** (up
  to 20,000) plus 10,000.
- **You lose the ball** out of the far drain. That is a real drain.

The first two complete a **day**. Days count through the game and multiply
**every score**, the bonus included (that is how the engine's multiplier
works): one day is 2x, up to 6x after five.

After any return the stock is empty and you start earning again.

### 3.4 THE PAN: why a turn is never a cheap loss

A copper pan hangs in front of each drain.

- **From the start of a turn until 6 s after it ends**, both ways, the pan is
  free. It catches the ball once and tips it back on to the dune that feeds
  the good bat.
- **At midnight after that, the pan costs 15 grains.** As long as you have 15,
  a lost ball costs time and not the ball. The display shows the price.
- **Under 15 grains it is dark.** HOME has been lit since 20. So the last
  fifteen seconds of every night are the dangerous ones, and they are the ones
  in which there is a way out.

At noon, outside those 6 seconds, the outlane has THE AWNING and the middle
has nothing.

### 3.5 Letters

**N-O-O-N** reads the same upside down, so the same four letters serve both
halves: N the road, O the inlane, O the dune, N the neck. The flippers shift
the lit ones. They keep from ball to ball. Completing them pays 5,000, adds 10
grains and lights **THE AWNING**, the noon outlane's kickback. The awning is
also lit at the start of each ball. It works once.

### 3.6 Goods and buyers

Three goods are made at noon and three people want them at midnight. You can
carry one of each. Goods and sales keep from ball to ball.

| made at noon | sold at midnight |
|---|---|
| **GLASS**: complete THE KILN | THE LAMPWRIGHT: any lamp |
| **WATER**: THE WELL | THE TEA SELLER: the urn |
| **COPPER**: up THE ROAD | THE BELLFOUNDER: the road, from above |

The first sale of a night pays 15,000, the second 30,000, the third 60,000.
Each adds 8 grains. The ladder starts again every night, so arriving with all
three is worth more than coming three times.

THE WELL has its own ladder, as the scoops on other tables do: BUCKET 5,000,
JAR 10,000, CISTERN 15,000, SPRING 25,000, and round again. It needs 15 s to
fill after each use and the ball rolls over it while it is dark. SPRING lights
THE CUP GAME at the urn. The urn takes 15 s to come back to the boil between
customers in the same way, unless you are carrying water.

### 3.7 MARKET NIGHT, multiball

Serve all three buyers. They need not be served in one night. As the third is
paid, the sand stops, and two more balls are dropped in: one at the neck, which
falls to the far left bat, and one at the urn, for the far right bat. Never the
plunger: the launch lane is shut at midnight.

30 s. All scoring doubles, so each buyer pays a jackpot of 25,000 twice over.
When all three have paid, the neck from below pays a super of 50,000, doubled
too, and the three light again. For the first 20 s the pan is free, and as it
can only carry one ball at a time, a ball that slips past it is made good with a
new one. It ends when the time is up or one
ball is left (`ctx.liveBalls()`), with at least 10 grains on the clock. The neck does not
turn the glass while it runs.

The next market needs two sales to each buyer, and so on by one more each
time. With a single ball the mode runs the same way: three shots against a
30 s clock with the sand stopped.

### 3.8 THE CUP GAME, video mode

Lit by SPRING, played at the next urn capture through `holdScoop("urn")`.
The tea seller hides a glass bead under one of her three copper cups and shuffles them.
Left flipper picks the left cup, right the right cup, neither the middle. Three
rounds, 15,000 each, faster each time, 14.4 s in all (1, 2 and 3 swaps), and
1.4 s more when the urn has just been sold water. It runs on a timer and the
display only shows it, as the signal box does, so it ends by itself with no
display and no input. A tilt ends it at once, as the bats are dead. The sand is stopped and the neck turns nothing, in case a
second ball is still about.

### 3.9 THE LONG DAY, wizard mode

Needs three days, one MARKET NIGHT and one cup game (played, not necessarily
won). Then the neck arrow burns white and the next turn starts it, from either
end.

**Nobody is holding the glass.** Every time the ball goes through the neck
against gravity it turns, in half a second and without a stop, so the ball
flies on to the other pair of bats.

- 40 s on the clock, and each crossing adds 6 s, up to 90 in all.
- A crossing is a jackpot: 25,000, and 5,000 more each time.
- If nothing has crossed for 12 s the glass turns by itself, over 1.2 s, with
  two ticks of warning. That pays nothing. It makes sure that both ends are
  seen by everybody, and that the mode moves when played badly.
- Everything scores double, the crossings included. Both pans are free
  throughout. The well, the urn and the pivot are off, so nothing stops the ball.
- The sixth crossing is **A FULL DAY: 150,000**, and every sixth after that.

At the end the glass comes to rest with noon at the bottom, days and their
multiplier stay, and the three conditions start again.

### 3.10 A FAIR MEASURE, skill shot

A soft plunge that turns over inside the waist of the launch lane, which is
painted as a measuring jar with a line on it. It scores if the ball is at
0.75 m/s or less when it first enters the sensor: a plunge of 1.1 to 1.33 m/s
out of 0.8 to 2.0. It pays 15,000 and 10 grains. The ball then rolls back to
the plunger and you launch for real, with the whole ball saver. Only the first plunge of a ball that
reaches the sensor counts.

### 3.11 Ball savers, all of them

The usual 8 s saver after a launch; THE AWNING once per lighting; THE PAN as
in 3.4. Tilt puts out the awning and the pan that saves, but not the sweeping
behind the bats that sleep.

### 3.12 Times

| | s |
|---|---|
| a turn, with the ball held | 2.4 (gravity 1.6) |
| a turn home with no hold | 1.6 |
| a turn in THE LONG DAY | 0.5; by itself 1.2 |
| free pan after a turn | 6 |
| well and urn hold; refill | 1.6; 15 |
| MARKET NIGHT; free pan in it | 30; 20 |
| THE CUP GAME | 14.4 |
| THE LONG DAY | 40, plus 6 a crossing, at most 90 |

### 3.13 One ball, no sound

Every mode runs from timers and sensors in the table logic. Without extra
balls MARKET NIGHT is three timed shots. Without sound the last five seconds
are also shown by the lamps, by the gauge and by the sand itself. No rule asks
the audio or the display anything.

Display status line at noon, at most 21 characters: what to shoot next, one line
after another, such as `SAND 12  TURN AT 20`, `WELL MAKES WATER`, `TURN IS LIT`,
`SHOOT THE NECK`. Midnight is shown as a running mode is, with the seconds in
large digits and every lit shot in turn with what it pays: HOME IS LIT, SELL
WATER, THE CUP GAME, or MIDNIGHT when there is none, and PAN COSTS 15.

### 3.14 `rules.json`

```json
{
  "points": { "bumper": 100, "sling": 50, "rollover": 500, "spinnerTick": 100, "target": 500, "bankComplete": 5000, "orbit": 2500 },
  "bonusUnits": { "rollover": 500, "target": 250, "spinnerTick": 10 },
  "sand": { "cap": 60, "start": 10, "carryMax": 15, "ticksPerGrain": 4, "bumper": 1, "target": 2, "bank": 8, "road": 5, "well": 6, "noon": 10, "sale": 8 },
  "turn": { "price": [20, 25, 30, 35], "holdS": 2.4, "easeS": 1.6, "nightGravity": 0.7, "byHand": 10000, "byFall": 5000, "freeFromBall": 2, "freeGrains": 20 },
  "home": { "litBelow": 20, "points": 10000, "perSecond": 1000 },
  "pan": { "freeS": 6, "cost": 15 },
  "days": { "maxMultiplier": 6 },
  "noon": { "points": 5000 },
  "well": {
    "holdS": 1.6,
    "refillS": 15,
    "bonusUnit": 500,
    "rungs": [
      { "name": "BUCKET", "points": 5000 },
      { "name": "JAR", "points": 10000 },
      { "name": "CISTERN", "points": 15000 },
      { "name": "SPRING", "points": 25000 }
    ]
  },
  "urn": { "holdS": 1.6, "refillS": 15, "points": 2500 },
  "sales": { "ladder": [15000, 30000, 60000] },
  "market": { "durationS": 30, "balls": 2, "scoreFactor": 2, "jackpot": 25000, "super": 50000, "freePanS": 20, "sandAfter": 10 },
  "cups": {
    "roundValue": 15000,
    "saleS": 1.4,
    "introS": 1.2,
    "resultS": 0.7,
    "rounds": [
      { "showS": 1, "swaps": 1, "swapS": 1, "pickS": 1.5 },
      { "showS": 0.8, "swaps": 2, "swapS": 0.8, "pickS": 1.3 },
      { "showS": 0.7, "swaps": 3, "swapS": 0.65, "pickS": 1.2 }
    ]
  },
  "longDay": {
    "days": 3, "durationS": 40, "addS": 6, "maxS": 90, "easeS": 0.5, "selfTurnS": 12, "selfEaseS": 1.2, "warnS": 2,
    "jackpot": 25000, "jackpotStep": 5000, "fullDayAt": 6, "fullDay": 150000, "scoreFactor": 2
  },
  "skill": { "maxSpeed": 0.75, "points": 15000, "grains": 10, "bonusUnit": 500 }
}
```

`orbit` is paid by THE ROAD. Bonus units are called **MEASURES**.

## 4. Palette and style

The lineup's only daylight. The danger is a pale field on which a silver ball
disappears, so noon is **not bright, it is hot**: the ground is a mid tone
sand, the light comes from hard blue shadows and white edges, and nothing
under the ball is lighter than the ball's own outline can carry.

Field variant **dune**, in the pattern of the others (`-500` and `-300` are
wall body and highlight, in copper):

| token | value | use |
|---|---|---|
| `--dune-900` | `#1a1430` | midnight's darkest shadow |
| `--dune-800` | `#2a2148` | midnight field base |
| `--dune-700` | `#b07a3c` | noon field base |
| `--dune-500` | `#7a3f22` | copper wall and rail body |
| `--dune-300` | `#e09a62` | copper wall and rail highlight |

**One new neon pair: turquoise glaze**, `--turquoise-400 #3ff0c0` and
`--turquoise-600 #12806a`. The reason: every lit thing on this table has to
read on **both** grounds, hot sand and deep violet blue. Amber, yellow and red
sink into the sand, violet and magenta into the night, and cyan is
Tidebreaker's water and would say "sea" on a desert table. A green leaning
turquoise is the complement of the sand, glows on violet, and is the colour of
glazed tile, which is what the town would use. Used for: shot arrows, TURN and
HOME, awning stripes, letters. Not for walls.

Paint hues, `--paint-sandglass-*`: `sand #d79a4e`, `sand-shadow #8a5430`,
`noon-sky #3f8fd0`, `shade-blue #2c4f8f`, `limewash #f6e6c8`, `turquoise
#2fc9a6`, `copper #c8693a`, `midnight #241a5e`, `market-glow #ffb04a`,
`bottle-green #1c7a5a`. Values are a starting point for the painter and should
be checked with a ball on them in both halves.

`theme.bumper` `#ffb04a`, `bumperDeep` `#7a3f22` (lanterns in the crowd, seen
from above, which is all anyone should see of them: no faces on bumpers).

**The picture.** One town drawn twice, sharing the neck. The noon half is
drawn the right way up. **The midnight half is drawn upside down to the
player at the plunger**, because it is the right way up for the ball. Rooftops
hang from the top of the table and their streets run towards the middle. Every
word in the midnight half is set to be read from the player's side all the
same: lettering is never upside down. The one word that may be is NOON.

- **Noon:** white flat roofs, arcades with blue shade in them, one cat asleep
  on the kiln wall, washing that hangs perfectly still. Nobody in the street.
- **Midnight:** stalls from above, striped awnings lit from below, steam over
  the urn, rows of lamps. Everybody in the street.
- **The glass:** the two solid flanks are the walls of the sandglass, thick
  bottle green glass with copper bands. Through the right flank you see the
  working gauge, through the left one the furnace.
- **The gear:** the top right corner holds the copper wheel that turns it all.

**Moving parts** (`art-part-<id>`, all under the ball):

| id | box x, y, w, h | moved by |
|---|---|---|
| `sand-noon` | 6, 700, 508, 250 | `level` = stock / 60 at noon, rising from the bottom. At midnight the same sand hangs from the neck end, so `level` = -(stock / 60). The sign changes while gravity is 0, with `alpha` 0 for a moment |
| `sand-night` | 6, 290, 508, 240 | what has run through: `level` = -(grains spent this night / 60) |
| `stream` | 246, 570, 28, 110 | the falling thread: `scrollY` at the rate of gravity, `alpha` 1 only while sand runs |
| `gauge` | 455, 560, 40, 220 | `level` = stock / 60, always from the bottom. A plain reading for anyone who finds the heap hard to judge, with a scale of grains beside it |
| `price` | 436, 769, 18, 22 | `dy`: the pointer on that scale. At noon the price of the next turn, at midnight the 20 at which HOME lights |
| `gear` | 522, 115, 50, 50 | `angle` with the turn: in the plain version an arrow that says which way is DOWN |
| `signs-noon`, `signs-night` | 70, 680, 350, 280; 60, 310, 370, 230 | still. The lettering that the heaps would cover, painted after them |
| `bats-night`, `bats-noon` | 170, 184, 210, 34; 140, 1010, 210, 34 | `alpha`: THESE ARE YOUR BATS, from the middle of a turn until the ball is let go |

`darkness()` is 0 at noon and 0.25 at midnight, eased with gravity. Painted
sand under the ball must stay under 60 per cent lightness. The sand pictures are
cut to the outline of their bulb, so none of it shows over the glass flanks. The bands of
`sand-noon` stop at y 950 so the near bats never stand on a moving picture.

Budget as in STYLE-GUIDE §7: playfield under 170 KB, backglass under 56 KB, no
filters, masks or text.

**Backglass:** the whole glass in its copper frame, noon below and midnight
above, and across the neck, holding on with both hands, the Turner, seen from
behind. Tagline in the catalogue: **WHICH WAY IS UP**.

## 5. Display scenes

Book `scenes/sandglass.ts`, sheet `design/dmd-scenes/sandglass.svg`. The house
joke of this book: **at midnight the scene is played upside down for the first
half second, and then somebody notices.**

| key | what happens |
|---|---|
| `title` | sand falls and piles up into the word SANDGLASS. Then the panel turns over and it all falls out again |
| `turn` | the glass seen from the side, turning half round. The score digits slide off their baseline, drop to the top edge, think about it, and walk back. Caption UP IS DOWN |
| `hint` | during the stillness: two bats at the top edge, flapping. YOUR BATS ARE UP THERE. First two turns of a game only |
| `home` | two buckets of sand emptied on the word HOME. Value of LAST GRAINS counting |
| `sandout` | one grain left in an enormous glass. It hesitates at the neck. It looks at you. It goes |
| `pan` | a ball drops, clang, into a pan: the pan's owner holds out a hand. 15 GRAINS PLEASE. When free: ON THE HOUSE |
| `well` | a bucket goes down a very long way. Splash. What comes up is the rung: a bucket, a jar, a cistern on a rope that should not hold it, a fish |
| `kiln` | the Gaffer blows a bubble of glass until it fills the panel. It holds. He taps it with one finger and it is a lamp |
| `road` | a boy with a copper pot on his head walks the width of the panel. The pot arrives first |
| `lampwright` | a row of lamps lights one by one. The last needs a tap |
| `teaseller` | the urn gurgles, leans over and fills a row of cups without spilling a drop. The last one is a ball. It steams |
| `bellfounder` | the bell is struck, the whole panel rings, and his hat comes down a second later |
| `sold` | three coins on a counter, one rolls away, a cat puts a paw on it |
| `market` | shutters go up across the panel from left to right, each with somebody behind it already shouting a price. MARKET NIGHT |
| `cups` | the video mode: three cups, a bead, two hands. On the last round the third cup is moved by the cat |
| `cupwin`, `cuplose` | the bead. Or under the cup: a smaller cup |
| `noon` | the letters N-O-O-N turn over one at a time and are still NOON |
| `awning` | a striped awning dips under a falling ball and throws it back. The man asleep under it does not wake |
| `skill` | a jar filled exactly to the line. An inspector with a lens. He nods. This is the greatest praise he has ever given |
| `longday` | the glass spins. Noon, midnight, noon, midnight, as single frames, and the town holding on to its hats |
| `fullday` | sun and lanterns in the panel at once |
| `bonus`, `over` | sweeping up. The broom leaves the score |

The live line under the score is in 3.13. Mode recaps follow the house rule
(record the total at the start, show MODE TOTAL at the end).

Attract tips: EVERYTHING YOU HIT AT NOON IS TIME; AT MIDNIGHT THE BATS HANG
FROM THE TOP; THE PAN TAKES FIFTEEN GRAINS; SELL THREE THINGS FOR A MARKET.

## 6. Sound

**Song: "Same Tune Upside Down".** D flat, 104 bpm, five beats in the bar
(`steps: 20, beat: 4`). No other table is on D flat or in five.

The idea is real and not a slogan. The noon tune is in the mixolydian mode on
D flat. Turn every step of it upside down about its home note, so that what
went up a third goes down a third, and the mixolydian mode becomes exactly the
natural minor on the same note, which is easier to write as C sharp minor.
**So the midnight tune is the noon tune with
gravity reversed**, note for note and in the same rhythm, and it comes out dark
by itself. Write the noon tune first, with a clear opening leap, and let a
small helper in the song file turn it over so that it cannot be wrong. The
motif to start from: D flat up to F, up to A flat, back to G flat, which at midnight
is C sharp down to A, down to F sharp, back to G sharp.

| state | music |
|---|---|
| attract | the noon tune on glass, answered by the midnight one on bottle, very quiet. One after the other: major and minor at once would grate |
| ready | the first two notes only, a hand drum, waiting |
| main, noon | marimba and hand claps, a plucked bass that leaves holes. Dry, no echo: the air is hot and still. `intensity` follows the stock of sand and brings in shaker, then tuba, then the tune in thirds |
| main, midnight | the tune turned over, on `bottle`, with bass, accordion-like `organ` and a walking hand drum. Wet, close, busy. `intensity` runs **down** with the sand, so the band goes home one by one |
| the turn | everything stops but one held note, bent down an octave and up again with gravity through `musicBend` |
| mode | the cup game: pizzicato harp on the off beats, three notes round and round |
| multiball | MARKET NIGHT: both bands at once in double time, claps on all five |
| wizard | noon and midnight change places with each turn, by `awake`, at 120 bpm |
| over | the noon tune slows and the final note is the midnight one |

The noon and midnight versions both belong to the state `main`. Every track of it
names a part, `noon` or `midnight` (`Track.part`), and `awake(part)` says which is
playing (section 7). The wizard's tracks use the same two parts.

**New instruments,** at the end of `bank.ts`: `marimba` (wooden bar, short,
soft stick) and `bottle` (blown across the neck: breath, then a round tone).
New foley: `sand` (grains on metal, length and density as parameters).
Everything else exists: `glass`, `vibes`, `harp`, `organ`, `tuba`, `gutBass`,
`slap`, `shaker`, `bell`.

**Effects,** palette `sandglass.ts`, three materials: glass, copper, sand.

| event | sound |
|---|---|
| launch, plunger | a pump handle, and water that does not come |
| sling | bellows: a leather puff with a squeak on the hard ones |
| bumpers 1, 2, 3 | three market voices made of `tuba`, `bottle` and `rubber`, each with its own pitch, never words |
| spinner | dry grains, one per tick, rising |
| kiln plates | glass tapped, three notes of the chord; the bank is a breath and a swelling bowl note |
| well | rope, a long drop, a splash that says how deep |
| road | one copper pot rolling |
| the turn | `creak` and `ratchet` of the gear, a great slide of `sand` from one ear to the other, silence, and then the sand again from the other side |
| the urn | a gurgle, and cups filled in a row, each a step higher |
| midnight, sand running | a whisper of `sand`, always there, and its stopping is the loudest thing on the table |
| pan | a copper clang, then a coin |
| a sale | three coins; each sale of a night one step higher |
| last five seconds | the gauge tapped with a fingernail |
| jackpot | every pot in the market dropped at once |
| drain | the last grain |

Levels as in STYLE-GUIDE §10.

## 7. Engine seams

**From the plan, as written there:**

- `TableLogic.gravity()`. The logic keeps `from`, `to`, `t` and the length, and
  returns the smoothstep. 1, or -`nightGravity`, when at rest. `endBall` and
  `resetGame` set it to 1 at once and ask for both `noon` blades.
- `flippers.far`, driven by the main buttons. Left is the bat on the left of
  the screen at both ends.
- `sensor-drain-far`, and each drain live only while gravity pulls to it.
- `DiverterDef.keepClear` on both caps, three boxes in all (section 2).
- The camera leading the way the ball falls. While the pivot holds the ball the
  ball does not move, so the lead has to come from `gravity()` itself, and it has to
  be a long one: the bats the ball will fall to are 530 away.
- Parts, `part()` and `darkness()` as in section 4.
- `gridcheck`.

**From the engine as it is:** two `Diverter`s, `Kicker` (pivotup, pivotdown,
well, urn, awning, all decided by `kickerLit`), `Subway` (the two pans, lit in
the same way), `Spinner`, one drop target bank, `addBalls` with a serving point
and speed, `holdScoop`, `saverActive`, `onSkillShot`.

`diverterBlade(id)` must answer with the **end the table is going to**, not
with the sign of gravity. At the start of a turn gravity still points the old
way, and the caps have to be changing by then.

**From "Additions agreed 2027-01-02" in the plan:**

1. **`keepClear` guards one blade only**, and a diverter may have several boxes. As first
   planned it would have stalled a turn home with a ball in the lower part of the noon
   bulb: the bowl may not open because the ball is in the box, and the ball falls
   into the bowl and lies there, in the box, for ever.
2. **`TableGeometry.states`** names the three states that stand: `noon` (gravity 1, both
   blades `noon`, `from` the spawn), `night` (gravity -1, both `night`, `from` the
   pivot: `gridcheck` only wants the direction) and `coming home` (gravity 1 with the arch
   still open, because it waits for a ball behind it). `from` matters: without it `gridcheck` drops balls into the sealed end
   and reports 175 and 251 traps that no ball can reach.
3. **`Track.part` and `awake(part)`** for the two versions of `main`, and of `wizard`.
   Exactly one of the two is awake at any time.
4. **`ctx.liveBalls()`** for the end of MARKET NIGHT.

A ball saved at the far drain needs no more than gravity back at 1 on `ballSpawn`.

**Scripts.** `simcheck` and `soak` need the far pair driven by the same two
buttons, and `soak`'s own loss counter must know the far drain. A ball held by
the pivot for 2.4 s is captive like any other.

## 8. Build order, measuring, and the cut line

### 8.1 What was measured before the building

The rig, the numbers and the drawing are in
`/tmp/claude-0/s/302144548135/scratchpad/new4/sandglass/` for as long as that
machine lives: `geo.ts` has every number of section 2, `sketch.svg` has the
final ids and can be read by `parseTableSvg`, `sketch.png` is its picture, and
`gaps.ts`, `grid.ts`, `flow.ts`, `flow2.ts`, `shots.ts`, `skill.ts` and
`play.ts` are the measurements (`npx tsx <file>`). Copy the walls from the tables above if it is gone.

- **Traps.** 1332 balls at noon and 1296 at midnight, on a 15 mm grid, 20 s
  each, with bats down, with bats held up, with kicks off, at 0.3 of gravity
  and at full reversed gravity: every one drained, reached a live bat or went
  back to the plunger, apart from the 55 that started in the shut launch lane
  (section 7). With a cap still open, a few rest on the back of an idle bat.
  The pan sweeps those up and so does any press of a flipper.
- **Falls.** From anywhere in the upper bulb at noon, 91 per cent land on the
  right bat or its dune and 6 per cent go straight down the middle. At midnight
  from the lower bulb, 95 and 5.
- **Shots.** Sweeping the press in steps of one physics tick (8 ms) with a
  rolling ball: through the neck 5 steps from the noon right bat, 6 from the
  left, 5 from the far left bat; road 3; well 4 to 9; kiln 10; urn 6 to 11.
  The neck is a real shot and not a gift. The far right bat can hardly make it.
- **Play.** Ten minutes at a time with the sand rules in rough form, 70 seeds
  for each of two robots, 1400 minutes in all: **no stuck ball and none
  outside the table.** A robot that waits for the ball and presses with some
  error made 6.8 turns in ten minutes, and a night lasted about 32 s. That was at
  gravity -0.8 with a pan at 20 grains.

**Again on the new engine** (its real far bats, caps, drains and `gridcheck`, with the
rules of time above written as a stand-in):

- `gridcheck`, 15 mm and 7 mm: nothing trapped, 6,411 balls at noon and 6,119 at midnight on
  the finer grid. Before the box over the launch lane was added there was one trap.
- Random bats, 60 runs of 600 s: 58.6 drains in ten minutes and none stuck. The nine
  existing tables gave 44 to 56 the same way, so noon's open middle is a little above the
  family. With THE FIRST SHIFT in, another 60 runs gave 50.4, none stuck.
- Three solid balls, 20 runs of 120 s with the glass turning under them 86 times: no jam,
  none off the table.
- A robot with fair timing loses 24 balls in 600 s of play; the nine existing tables 20 to 44.
- **How its nights end**, 30 runs: at gravity -0.8 and a pan at 20 grains, 40 per cent
  through the neck, 14 with the sand, 46 in the drain. At **-0.7 and 15 grains**, 54, 13 and
  33. That is why section 3 has those numbers.

What this left unproven, and how it turned out, is in section 9.

### 8.2 Order

1. The grey field from section 2, normal gravity only, arch shut. Check the
   launch, the noon shots and the gaps. It must already be a decent small
   table.
2. Far bats, far drain, `gravity()`, caps, a debug key that turns the glass.
   `gridcheck` for both states.
3. The pivot, the sand, the pan, the three ways home. Soak 60 seeds. **Then
   let somebody play it.** Everything after this depends on the turn being
   right.
4. Goods, well, urn, letters, days, skill shot.
5. MARKET NIGHT with real extra balls, then the cup game, then THE LONG DAY.
6. Art, scenes and song, after the player's gate in the plan.

### 8.3 What to measure while building

- Free pan used per night, paid pans per night, and how nights end. Aim for
  more than half by sand or neck for a fair player (the robot has 67 per cent). If midnight still loses too
  many: a pan cost of 10, then bumper 3 out.
- Noon drains by the middle under `soak`. If they stay over 60: bring both noon
  bats 3 mm closer before adding a post, which would be a thing to rest on at
  midnight.
- Time to the first turn: under a minute for somebody who has never seen it.
- How often the turn comes from a shot and how often from a fall. If falls lead
  clearly, require the last lip crossed to have been `lipnoon`.
- Share of the launches that come back to the plunger between 1.45 and 1.6 m/s
  (about four in ten in the rig, harmless, possibly annoying).
- Crossings in THE LONG DAY by a real player.

Changes to the field: each one has to be tried **both ways up**. A flat
underside is a shelf. Anything lying within 17 degrees of level, on either
face, is a place where a ball can lie.

### 8.4 The cut line

Cut from the top, in this order:

1. `darkness()`, the gear and the `sand-night` heap.
2. The cup game's third round, then its shuffle (a plain guess).
3. The growing price of later markets.
4. The glass turning by itself in THE LONG DAY.
5. The midnight version of the main song: midnight borrows `mode`.

**Never cut:** the held breath of the turn, the free pan after it, the sand
that can be seen, and the way home through the neck. Without those four it is a
table that throws the ball away at the top.

## 9. Build record

### 9.1 What changed on the way, and why

- **Where the pivot lets go.** At (±0.2, 1) and 0.35 m/s the ball came down in
  the gap between the bats, where only the free pan saved it. At (±0.6, 1) and
  0.4 m/s it lands on the long rail and rolls down it to the bat, both ways.
- **The urn's throw** went from 0.95 to 0.5 m/s. At the old speed the far right
  bat could make the urn, the crowd and hardly anything else from it, and never
  a lamp. Now, pressing at every step of 8 ms: the urn 13, the lamps 5, the road 4.
- **The road knows which way the ball runs** (two more lane sensors). Without them
  a ball that only fell down the road made copper.
- **A free first turn** makes the stock up to 20 grains. With the 10 of a new ball
  it was a night of ten seconds.
- **MARKET NIGHT's two balls** came half a second apart down the same line. The
  free pan carries one ball at a time, and in the real game the market was over
  in two seconds. They now go one to each bat, and what slips past the pan in
  the free seconds is made good. In the sims, which serve no extra balls,
  none of this could be seen.
- **The pan at the sleeping end never goes out.** A ball falling home could be
  thrown back up by a bumper after the turn and lie for good at (186,61) behind a
  hanging bat. A robot did it once in two hours; 60 soaks and `gridcheck` did
  not. `gridcheck` was blind for two reasons, both put right: it took a ball
  on a sleeping bat for one the player can reach, and our list of states left
  out the moment when the arch is still open. With both mended it finds the trap
  at once, and with the pan always lit there is none.
- **The view.** With the ball held at the pivot, a desktop window did not show the
  bats it was about to fall to. On a table with far bats the camera now keeps the
  ball well back in the window (`BALL_BACK` in `Camera.ts`).
- **The cup game** takes 14.4 s and not 11. Until it has pictures the swaps have to
  be read. It can go back towards 11 once it does.
- **Midnight on the display** is the layout of a running mode, with the seconds in
  large digits, in place of the status line `MIDNIGHT 34S`.
- **While it has no book** the table asks for the shared scenes `award`, `jackpot`
  and `skill` only. Section 5's keys go in with the book.

### 9.2 Put right in the review

Each of these has a check in `scripts/suites/sandglass.ts` that failed before.

- **The display asked for shots that were dark.** With the sand there but the ball
  saver still running it said TURN IS LIT. It says TURN LIGHTS SOON now.
- **TURN IS LIT was never seen when the well lit it**, nor YOUR FIRST SHIFT at ball
  two: the display drops a scene that is less important than the one it is playing.
  The sound still comes at once, and the words when the display is free, at ball
  two with the launch.
- **Midnight named one shot only.** The first night starts at 20 grains, where HOME is
  lit from the first second, so a player with goods in hand was never told to sell.
- **A ball launched down the road** had not been to the noon end as far as the rules
  knew, and the neck stayed dark for it.
- **A fall counted as made by hand**, at 10,000 and not 5,000, once an extra ball had
  been lost at the noon end.
- **The cup game went on** after a tilt, for up to 14 s with the ball held and the bats
  dead, and when a new ball was served in the middle of it (the reset key).
- **MARKET NIGHT was over after 10 to 16 s of its 30**, as soon as the pan stopped being
  free. 20 free seconds in place of 10: 21 to 27 s, and a robot that misses one press in
  four makes 136,000 in it, where it made 101,000 (16 markets each).
- **THESE ARE YOUR BATS** lay under the lamp of the pan at both ends.
- **The skill shot ate the ball saver** (in `Game.ts`, on every table): its 8 s ran from
  the soft plunge, and 0.7 to 2.2 were left when the ball got to the bats. A medium
  plunge that dropped back into the lane off a bumper left none. They run anew from each
  launch now until the ball has come down the field, and 5.4 are left.

### 9.3 Measured on the finished plain version

- `gridcheck`, three states: 4,342 balls at 15 mm and 19,968 at 7 mm, none trapped.
- `soak`, 60 seeds of 600 s: none stuck, none off the table, 55.9 drains in 600 s
  (42 to 69). That is inside the family's 43 to 60 on average, at its upper end.
  Noon's open middle is the cause, as designed. The lever is still to bring both
  noon bats 3 mm closer.
- `crowd`, three balls, ten runs: no jam.
- A robot that misses one press in four, 16 runs of 600 s with the ball saver: a ball
  lasts 25 s. In three-ball games it sees midnight in 91 per cent, makes its first
  turn after 18 s of play and turns the glass 1.4 times a game. One that misses one
  in seven: 45 s a ball, 98 per cent, 2.1 turns. None stuck in either.
- How the nights of the first one end: 51 per cent through the neck, 17 with the sand,
  32 in the drain. Of the second: 57, 9 and 33.
- The first opens MARKET NIGHT 0.7 times in 600 s and does not reach THE LONG DAY; the
  second 1.4 and 0.2 times.
- Scores: 129,000 in a median game for the first, 344,000 for the second, at best 1.4
  and 3.6 million. No one thing pays much more than the rest: LAST GRAINS leads for the
  first, with the bonus, N-O-O-N and the tea seller close behind, and the jackpots of
  MARKET NIGHT for the second.
- THE LONG DAY, 20 of them played by a robot in the real game with three days done:
  42 to 108 s, 0 to 11 crossings, 1.0 million in the median.
- The view moves 450 in a turn on a desktop window, at most 0.9 of a screen a second,
  and is at rest 1.1 s before the ball is let go.

### 9.4 What the player has to tell us

- Is turning over fun, or does it make anyone queasy? If it does: `turn.easeS` up,
  or the view still and both ends in sight.
- Is 2.4 s of held breath too long by the fifth turn? `turn.holdS`, which may not go
  below `easeS`.
- Is the left button for the left bat right at midnight too? It is now.
- Can the cup game be followed in words alone?
- Does noon lose the ball too fast?
