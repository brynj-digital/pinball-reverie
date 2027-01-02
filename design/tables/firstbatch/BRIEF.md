# First Batch: table 12 design brief (M19)

**Status: PLAIN VERSION BUILT, WAITING FOR THE PLAYER (2027-01-02).** Table id
`firstbatch`, a draft in the catalogue: shape, belts and all the rules, in flat
shapes with real labels. No art, display book, song or effects yet. §9 says what
changed on the way; the numbers in the body are the ones in the game. The engine
contract is `docs/plans/four-tables-plan.md`.

**Premise:** a small bakery on a back street at four in the morning. The street is
dark blue and asleep. Inside, the oven is lit, four gas rings are going, and
everything moves on belts because nobody has the hands free. A flat above the
shop has a letter box in the floor, and somebody up there is already sending down
orders. You bake, you sell, you try not to burn it, and it is nearly morning.

Register: **warm, floury, dry.** The lightest table in the lineup. Its jokes are
told with a straight face, on time, and never twice running.

**The feature nobody else has:** conveyor belts carry the ball about the table, and
they all run **towards the side of the last flipper you pressed.**

> LEFT TO BAKE, RIGHT TO SELL.

That line is the whole instruction card. Left takes the ball to the oven. Right
takes it up to the shop.

## 0. IP note (read first)

- **Nearest machine in theme: *Roxy Raccoon's Pinball Panic*,** which has cartoon
  tables with animals and a bakery among them. Keep hard distance: **no animals, no
  mascot, no faces on food, no cartoon outline.** There is nobody in this bakery but
  the player; we see tools, heat and flour, never a baker.
- ***Diner* (Williams 1990)** and other food service tables: characters at a counter
  who order meals, a rush hour clock, diner food. Here there are no customers to
  see, no named people, no meals, no clock. Orders are
  **handwritten notes** and only ever ask for bread, crumpets, buns and air.
- **Arcade neighbours:** no walking on food (*BurgerTime*), no pies on conveyors
  between girders, no hammers and no climbing (*Donkey Kong*'s pie factory), no
  kitchen shared by panicking cooks (*Overcooked*). Our belts carry only the ball,
  lie flat on one playfield, and answer to the flippers.
- **Television cooking contests:** no tent, no judges, no handshake, no "star
  baker", no "on your marks", none of the well known phrases about bottoms.
- **Real bakery brands:** no blue stripes with gold type, no windmill, no wheat sheaf
  crest, no slogans. The shop has no name on its sign, only BREAD.
- **Within the lineup:** the Night Mail owns urgent overnight work and sorting;
  Small Hours owns the city before dawn with amber signs; the Sump owns red. This
  table is indoors, hot, and ends when the sky is still blue.
- **Our own ideas, and why they are ours:** belts steered by the last flipper pressed;
  a bench between the slingshots and the bats that saves the ball if you call it in
  time; an oven you can spoil by cooking too eagerly; a multiball that grows while
  you wait and goes flat if you wait too long; thirteen balls because a baker's dozen
  is thirteen.

## 1. Pitch, feel, and the shape of a good game

**One sentence:** steer the bakery's belts with your flippers, keep the oven golden,
and send up enough warm loaves that the shop lets you bake a dozen, which is
thirteen.

**What the player feels.** In the first minute: "I pressed right and the whole table
moved right." In the third: "I have to shoot with the left flipper, which sets the
belts to bake, and then tap the right one while the ball is away, or it goes back in
the oven." That is the skill: **shoot, then set.** A tap costs the flipper that
makes it: the bat is up, and not ready, for as long as you hold it. In the tenth:
"The oven is at 68. If I go through the hob again it burns. Left now? Or open a
window first?"

**A good game, start to finish.**

1. *Ball 1.* A soft plunge drops a PINCH OF SALT (skill shot). The ball rolls into the
   hob, the hob warms the oven, the oven glows. Press left: the line carries the ball
   into the oven. GOLDEN. The peel slides it out on to the bench. Press right: the
   line and the riser carry it up to the shop. STILL WARM, double. Order 1 done.
2. *Ball 2.* Orders 2 and 3 ask for crumpets and buns as well. The first burnt loaf
   sets off the SMOKE ALARM: every belt runs fast and a window must be opened. The
   dough goes in the proving drawer, and the player has to choose when to let it out.
3. *Ball 3.* Orders 4 and 5 with the golden band at its narrowest. Then the oven lamp
   changes to ONE FOR LUCK.
4. *BAKER'S DOZEN.* The oven takes one ball, thinks about it, and gives back thirteen.
   The lights stay up, the belts run wherever you last pointed, and for about forty
   seconds the whole bakery sells everything it has.

## 2. Layout

Envelope **575 × 1050**, the lineup's standard, plunger lane on the **right**. Ball
27 mm. Walls 12 mm thick unless stated, so a face is 6 mm from its line. Coordinates
are SVG units, 1 unit = 1 mm, y down. The sketch these numbers come from is
`/tmp/claude-0/s/302144548135/scratchpad/new4/firstbatch/sketch.png`, and
`sketch.svg` beside it holds a hidden group `contract` with every path and sensor
below in the house id format, ready to copy into the playfield master.

### 2.1 What it refuses to have

- **No outlanes and no inlanes.** The first table in the lineup without either. Both
  sides curve straight down to the bats. There is one way to lose the ball: the
  middle. In return there is **the bench**, a belt across the whole bottom of the
  table that can pull a falling ball aside if the player calls it early enough.
- **No orbit.** Also a first. The launch goes along the roof, hits a bell, and drops
  on a belt. The left run goes up and never comes round.
- **No ramp.** The way up is a belt that leans uphill on the flat table.
- **Bumpers in a square of four** with a clear 44 mm cross between them, not a nest, and
  **the spinner in the middle of it**. No other table has one among its bumpers.
- **Five top lanes,** fed by a belt, and the flippers move the *ball* along them
  rather than moving the lights.

Two outlane versions were drawn and run before this one. In both, 0 to 4 balls in
600 s of play ever reached an outlane, because the oven and the riser shelter the
sides, so the lanes and the belts meant to guard them were dead weight and were cut. Do not put
them back without moving the oven.

### 2.2 Walls

Every path is `collision-wall-<name>` except the shell.

| id | points | notes |
|---|---|---|
| `collision-loop-shell` | `0,1050 0,130 0.8,115.4 3.3,101.1 7.3,87.1 12.9,73.6 19.9,60.8 28.4,48.9 38.1,38.1 48.9,28.4 60.8,19.9 73.6,12.9 87.1,7.3 101.1,3.3 115.4,0.8 130,0 260,0 290.9,1.5 321.5,6.1 351.4,13.6 380.5,24 408.5,37.2 435,53.1 459.8,71.5 482.7,92.3 503.5,115.2 521.9,140 537.8,166.5 551,194.5 561.4,223.6 568.9,253.5 573.5,284.1 575,315 575,1050` closed | `data-z="all"`. Standard right arch, **flat roof**, tight left corner (radius 130) |
| `lane` | `520,262 520,1050` | `data-z="all"` |
| `plunger-saddle` | `526,1000 569,1000` | as on every table |
| `step-back` | `520,262 557,205` | `data-z-max="14"`. The back of the doorstep: a ball on the step passes over it, a ball on the floor cannot |
| `bell` | `150,0 150,62` | the shop bell, hangs from the roof |
| `chimney` | `58,104 58,505 108,601` | the bell run's inner wall, then the oven's sloping floor (62°) |
| `divider-1` to `-5` | `110,172 110,230`, then x = 162, 214, 266, 318 | lanes 40 mm clear |
| `oven-roof` | `58,405 150,452` | 27°, sheds to the right |
| `drawer-floor` | `58,478 120,508` | 26°, sheds to the right |
| `sill` | `520,262 372,322 372,334` | the window sill, 22° |
| `sill-housing` | `372,328 489,328 489,342 520,354` | behind the targets |
| `sill-fill` | `408,320 520,275 470,318 520,297 500,320 520,342` | `data-width="16"`. Makes the sill one solid block so nothing thinks the inside is playfield |
| `shop-hood` | `520,418 463,454 433,505 425,524` | the roof over the shop |
| `riser` | `466,562 412,704` | the riser's right rail; its foot meets the right sling |
| `sling-back-left` | `99,672 99,768 136,768` | `data-width="4"` |
| `sling-back-right` | `422,708 422,770 373,770` | `data-width="4"` |
| `guide-left` | `0,690 8,764 40,840 96,900 174.2,938.4` | ends tangent to the bat's base |
| `guide-right` | `520,740 506,796 466,860 410,908 345.8,938.4` | steeper, under the stairs |

### 2.3 Parts

| Part | Numbers |
|---|---|
| Flippers | left pivot (171, 950), right (349, 950), standard bats and the lineup's tip gap |
| Spawn | (547.5, 980) |
| Gas rings (bumpers) | `1` (196, 300), `2` (288, 300), `3` (196, 392), `4` (288, 392), all r 24 |
| Left sling | (99, 672) (136, 768) (99, 768), kick (0.93, -0.37). Tall and thin |
| Right sling | (422, 708) (422, 770) (373, 770), kick (-0.80, -0.60). Short and squat |
| Windows (drop targets) | `1` (394, 338), `2` (430, 338), `3` (466, 338), half size 15 × 4, facing **down** the table |
| Mixer (spinner) | centre (242, 392), half width 20, between rings 3 and 4, sensor `222,382 40x20` |
| OVEN (kicker `oven`) | sensor `104,552 32x44`, hold (131, 608), eject direction (0.77, 0.64) at 0.4 m/s, hold 1.2 s, cooldown 1 s |
| PROVING DRAWER (kicker `drawer`) | sensor `70,440 40x40`, hold (90, 466), eject (1, 0.1) at 0.9 m/s, hold 0.8 s, cooldown 0.6 s |
| The step | surface `step`, width 44: `height-profile-step-a` `547.5,325 547.5,268` from 0 to 22; `height-profile-step-b` `547.5,268 546,232 541,196` flat at 22. Drops off its end |

Sensors:

| id | rect (x, y, w × h) | job |
|---|---|---|
| `sensor-drain` | 0, 1005, 520 × 30 | |
| `sensor-rollover-1` to `-5` | x 69, 121, 173, 225, 277; y 192; 30 × 20 | D, O, U, G, H |
| `sensor-lane-shop` | 476, 530, 36 × 16 | the shop: passes through, never captures, so it cannot jam |
| `sensor-ramp-entry` | 8, 440, 42 × 16 | on the bell run |
| `sensor-ramp-exit` | 96, 8, 40 × 40 | top of the bell run, left of the bell |
| `sensor-lane-bell` | 164, 8, 40 × 40 | right of the bell, rung by a strong launch |
| `sensor-skill-pinch` | 478, 150, 40 × 78, `data-z-max="10"` | the salt |
| `sensor-lane-apron-left` | 16, 700, 64 × 20 | |
| `sensor-lane-apron-right` | 440, 740, 60 × 20 | |

Lamps (x, y), all checked at least 9 mm clear of walls and of one another:
letters (84, 136, 188, 240, 292; 250). windows (394, 430, 466; 364). `drawer` (150,
490). `oven` (166, 636). `luck` (196, 660). `shop` (364, 680). `bell` (29, 560). rack
(216, 242, 268; 500). orders 1 to 5 (212, 236, 260, 284, 308; 704). bonus x2 to x6
(212, 236, 260, 284, 308; 752). `belt-left` (166, 876), `belt-right` (354, 876), each in
the point of a large arrow, OVEN or SHOP, that lights with it.
`alarm` (330, 470). `hob` (242, 346), in the middle of the rings. The heat gauge is a
thermometer, `71,267 30x130`, flat on the floor between the chimney and ring 1, with
two pointers that mark the golden band and move with each order.

### 2.4 The belts

`BeltDef` values; `hw` is half the length along the run, `hh` half the width, angle in
degrees from the x axis, y down (the riser is -1.169 rad).

| id | centre | hw × hh | angle | grip | maxAccel | last press RIGHT | last press LEFT |
|---|---|---|---|---|---|---|---|
| `top` | 240, 125 | 160 × 25 | 0 | 14 | 7 | +0.42 | -0.42 |
| `line` | 265, 576 | 119 × 26 | 0 | 14 | 7 | +0.50 | -0.50 |
| `riser` | 424, 592 | 72 × 24 | -67 | 16 | 9 | +0.90 (uphill) | **0, parked** |
| `bench` | 260, 818 | 152 × 27 | 0 | 14 | 7 | +0.50 | -0.50 |

Four belts, one rule. **The direction stays** until the other button is pressed. It
starts each ball running right, so a new player's first ball goes somewhere. The
speed eases at 8 m/s² (a reversal takes about 0.12 s), so a ball is turned, not
snapped. While TILTED they all stop.

**Why each one cannot be unfair:**

- *Never feeds the drain.* No belt ends over the middle. The bench runs to x 108 or
  x 412, past the slings, and hands the ball to a guide and then to a **bat**. The
  line ends at the oven or at the riser. The top belt ends over lane D or past lane H
  on to the window sill, which sheds into the hob.
- *Never pins a ball.* No strip lies over a cap, lip or floor a ball could rest on
  (the top belt stops 16 mm above the lane dividers, the bench starts 21 mm below the
  slings), and no belt ends against a wall that leans so that the belt pushes a ball
  up it. A belt's force is capped, and along its length a ball still
  creeps downhill at about 0.08 m/s, so a ball held against anything slides off the
  lower edge. Parked belts do nothing at all.
- *Why the riser never runs down.* It did at first. A left flipper shot sets the belts
  left, so the riser was running down just as the shot arrived and it killed every
  clean shot under 1.5 m/s. Parked, it is an ordinary slope that a good shot climbs
  by itself; running, it lifts a ball that has no speed at all.
- *One glance.* The belts never disagree: three run the same way, and the riser climbs or
  stands still. Chevrons on the belts scroll the way they run,
  and the two lamps above the bats, OVEN to the left and SHOP to the right, show the
  same thing where the eye already is.

**How much they matter,** measured by dropping 1,522 balls at rest all over the
table: with the belts running right 631 of them reached the shop, with the belts
running left 22. With the belts running left 115 went into the oven, running right
21.

### 2.5 The flow

*Left flipper* (from early to late in the swing): a weak ball on to the line, which the
belts carry to the oven; then hob, windows, riser and shop. *Right flipper:* a weak ball
on to the line, which carries it to the riser; then hob, drawer, oven, bell run. So **bake is
the right flipper's natural shot and sell is the left's**, and in each case the press
that makes the shot sets the belts against it: a clean shot goes in regardless, a near
miss is carried the other way unless you tap the other button while it is in the air.
That is the game.

| Shot | Lean | Returns to |
|---|---|---|
| Riser and SHOP (left) | 25° right | over the hood, down **the back stairs** (x 472 to 514), right guide, **right flipper** at 0.68 m/s |
| Windows (left) | 11° right | falls past the riser mouth or on to the line, which takes it wherever the belts point |
| Hob (either) | near vertical | scatters; most balls fall on the line |
| Drawer (right) | 19° left | pops out to the right and falls on the line |
| OVEN (right, or the line running left) | 23° left | the **peel** slides the ball out down and right, past the left sling, to the middle of the **bench** at about 0.7 m/s; the player picks the bat |
| Bell run (right) | 31° left | up the long chute, hits the bell, drops on the **top belt**; a weak one rolls back down the left guide to the **left flipper** |

**Where the danger is.** Only the middle, and it is real: a ball that leaves the hob or
a sling straight down the centre. The bench answers it. Measured from a ball falling
at 0.7 m/s, a press when it is **20 mm above the bench** moves it about 90 mm to the
side, on to the bat; a press as it touches the bench moves it about 55 mm; a press
when it is half way across does almost nothing. At 1.1 m/s an early press is worth
about 26 mm, which saves a ball that is slightly off centre. At 1.6 m/s it is worth
10 mm and the ball is lost. So a save is a decision made early, never a mash.

**Plunger.** The step needs 1.57 m/s of the plunger's 0.8 to 2.0. Anything less rolls
back to the plunger with nothing lost. 1.58 to 1.70 is the soft plunge and the skill
shot. About 1.84 and up rings the bell. The step is one way: no ball in play can get
back into the plunger lane, which matters a great deal when there are thirteen.

### 2.6 Gaps, face to face

Every pair is under 13.5 or over 38 mm but these, which are intended: the gap between
the bat tips (31.6 at rest, the lineup's standard drain measured corner to corner) and
the top of the plunger lane (37.5, the same as Midway's). `gaps.ts` also prints the
third window against the lane wall (32.5); the sill housing fills that place. Nearest
allowed: lanes 40.0, bell run 41.3, back stairs 42.0, riser channel 43.9, ring to ring
44.0, drawer mouth 51.5.

## 3. Rules

Points go through `Scoring.award`, so they are multiplied by the bonus multiplier in
the usual way. All numbers live in `rules.json`.

**Base:** ring 100, sling 50, letter 500, mixer spin 100, window 500, all three windows
5,000. Bonus units are **CRUMBS**: letter 500, window 250, spin 10, golden loaf 1,000.

### 3.1 Heat

The one meter. 0 to 100, shown by the gauge, the glow in the oven mouth, and a number
on the display.

| | |
|---|---|
| Start of each ball | 55 |
| Each ring hit | +4 |
| Cooling | 0.6 a second, only while a ball is in play and not in the plunger lane, and not while a scoop holds the ball |
| A loaf goes in | -8 |
| A window opened | -10 |
| Golden band | 40 to 70 for orders 1 and 2; 43 to 67 for order 3; 45 to 65 for order 4; 47 to 63 for order 5 |

Left alone with a player who never thinks about it, this spends about half the time
golden, 30% too cool and 20% too hot (twelve runs of 600 s). Hob to heat it, windows
and patience to cool it.

### 3.2 Bake

**Every ball in the oven is a loaf.** The heat at that moment decides:

- **RAW** (below the band): 1,000. No loaf. The display holds up something pale.
- **GOLDEN:** the next rung of the oven ladder, and a loaf on the **rack** (three lamps, at
  most three loaves; a fourth scores but is not kept). Ladder: TIN 3,000, BLOOMER
  5,000, COB 7,500, PLAIT 10,000, and the fifth starts EYES ON THE OVEN. Wraps.
- **BURNT** (above the band): 1,000, no loaf, and the SMOKE ALARM.

Rack and ladder carry over from ball to ball.

### 3.3 Sell, and the orders

Any ball through the shop sells the whole rack: **5,000 a loaf**, and **double if the
newest loaf left the oven less than 12 s ago: STILL WARM.** An empty rack pays 500.

Orders come down from the flat upstairs as handwritten notes, one at a time. An order
is filled by selling its loaves and doing its extra; they carry over between balls.

| # | The note | Needs | Pays |
|---|---|---|---|
| 1 | "A loaf please." | 1 loaf | 10,000 |
| 2 | "Two loaves. Crumpets if you are doing them." | 2 loaves, 12 ring hits | 15,000 |
| 3 | "Two loaves and some buns." | 2 loaves, 3 letters | 20,000 |
| 4 | "Three loaves. It is VERY warm up here." | 3 loaves, all three windows | 25,000 |
| 5 | "Three loaves, and is that our bell?" | 3 loaves, the bell rung once from the bell run or by a launch | 30,000 |

Order 5 lights **ONE FOR LUCK** at the oven.

### 3.4 The rest of the table

- **D-O-U-G-H:** letters stay lit from ball to ball. The set pays 5,000, steps the bonus
  multiplier (2 to 6), and lights the drawer. The flippers do not rotate the letters:
  the top belt moves the ball, and a tap half way along changes its mind. **A ball over a letter
  that is already lit lights the nearest unlit one** (the left one of two equally near). Without
  this the set would hardly ever be finished: a fair robot crosses D 17 times in 600 s of play, O 2,
  U 2, G 4 and H 4. With it every ball up there counts, and steering still chooses which. The
  letters wait during BAKER'S DOZEN: thirteen balls would take the bonus multiplier to 6 by luck.
- **Windows:** three targets cool the oven; all three pay 5,000 and then close again in
  the engine's usual time.
- **Bell run:** 7,500 for ringing the bell.
- **Drawer** when it is not lit: 500.
- **Mixer:** it hangs between the two front rings, so working the hob works the mixer. 100 a
  spin, 200 during STILL WARM. A fair robot gets about 160 spins in 600 s of play, against
  320 on Moondial and 590 on Midway.
- **Skill shot, A PINCH OF SALT:** land on the sill at 0.40 m/s or less, which is a plunge of
  1.58 to 1.70 m/s: 15,000 and the first unlit letter. Harder than that through the same place: TOO
  SALTY, 1,000. Once a ball, and only before anything else has been hit
  (`rules.skill.maxSpeed` 0.40).
- **SMOKE ALARM** (burnt loaf, not during multiball): all belts run at 1.4 times speed for 10
  s. Any window in that time pays 10,000, takes off 20 heat and stops the alarm. If
  nobody opens one it stops by itself and heat drops to the middle of the band.
- **Five burnt loaves** in a game pay CHARCOAL, 20,000, once. It is a bakery; waste
  nothing.

### 3.5 THE RISE (multiball)

Lit at the start of the game and again by each D-O-U-G-H. While the drawer lamp is lit, a ball in the
**drawer** starts the prove at once, and if nobody finds that shot, **the third golden
loaf goes in the drawer by itself.** The ball is locked there and a new one is served.

The dough then rises while you play, and you decide when to take it out, by hitting
the drawer or the oven. A ball in the drawer is thrown out first and the dough follows 0.3 s
later; a ball in the oven is a loaf as well, and a golden one lights the first jackpot. From then until
THE RISE is over the drawer catches nothing and its lamp is out, because it is giving balls out.
It never comes out by itself while the last ball is draining, or once BAKER'S DOZEN has begun.

| Time in the drawer | Balls | |
|---|---|---|
| under 15 s | 2 | UNDERPROVED |
| 15 to 30 s | 3 | NICE |
| 30 to 45 s | 4 | BEAUTIFUL |
| past 45 s | 2, and it comes out by itself | OVERPROVED. A sad noise. |

For 30 s, or until one ball is left: a golden loaf lights the shop for a jackpot of
25,000, each jackpot adds 5,000 to the next. Heat does not cool during it and burnt
loaves do not ring the alarm.

*With one ball* (the simulators, which have no `lockBall` and no extra balls): the drawer
holds the ball for 0.8 s and gives it back, the timer runs, and the release starts
the same 30 s of jackpots.

### 3.6 EYES ON THE OVEN (display video mode)

Every fifth golden loaf. Started from `onCapture`, with the scoop held by `holdScoop`.
Three loaves bake one after another behind the oven glass, each at its own pace: golden from
1.8 to 3.1 s, 1.2 to 2.3 s, and 2.4 to 3.3 s. Press either flipper when the one in front is
golden: 15,000 each, and 25,000 more for all three. The timer, not the scene, ends it, after
14 s at most. Presses made here do not turn the belts, and the gauge and the oven mouth show
the loaf browning. While more than one ball is about it waits, and PLAIT pays again.

### 3.7 BAKER'S DOZEN (the wizard)

Lit by five orders, started at the oven.

1. The oven holds the ball for 3.5 s. The display counts a dozen loaves on to a tray, looks at
   it, and adds one.
2. The peel gives the ball back. **The oven and drawer stop catching** for the whole mode;
   balls roll out of both on their own slopes.
3. More are served **one at a time, 0.5 s apart**, from the roof at (300, 50) moving
   left at 0.3 m/s, on to the top belt, **until thirteen are out at once** (or for 15 s).
   Never two at once, and never from the plunger.
4. That starts the clock. For its first **20 s** a lost ball is replaced, 0.5 s after
   it is lost, up to but **never more than 13 live.** After that the numbers fall.
5. Each ball up the riser sells a loaf: 5,000, at most one every 1.2 s, because the till
   does one at a time. The **thirteenth sale pays 75,000, ONE FOR LUCK,** and a new
   dozen starts at 25,000 for its thirteenth. All of it is doubled by point 6.
6. The mode ends 45 s after the clock starts, or when one ball is left after the 20 s.
   Score factor ×2 throughout (`eclipseFactor`, as the other wizards do).
   Whatever is still rolling stays in play. Orders begin again from 1, with every payment ×1.5.

*Why it stays fun and fair.* In play you cannot follow thirteen balls, so the mode asks
for one thing you **can** do with thirteen: point the belts. Right sells. But belts
held right empty the left side of the table on to one bat, and sooner or later you
must turn them, and for those seconds nothing sells. A poor player keeps them for
about 40 s, a good one for the whole minute; nobody is thrown out early, because of
the 20 s of replacement. A robot in the real game that never aims sold 7 and 11 loaves; one that
set the belts right after every left flip sold 15 and 16, and heard ONE FOR LUCK after 30 s.

*With one ball* it is 45 s in which the riser sells 10,000 (5,000 doubled) at a time. It ends on time.

### 3.8 Staying alive

The engine's ball saver after each launch; the bench (§2.5); a nudge. No kickback and
no outlane, because there is nothing for them to guard.

### 3.9 `rules.json`

Every number above is in `design/tables/firstbatch/rules.json`, with a comment where its
name does not say enough. `orbit` is not used: nothing goes round. It stays because every table's file has it.

### 3.10 One ball, no sound

Every mode above runs on timers and sensors with one ball. Nothing needs to be heard:
heat is a gauge, a glow and a number; STILL WARM is a countdown on the display and a
blinking shop lamp; the alarm is a lamp, a fast belt and a word.

## 4. Palette and style

**Field variant `bakehouse`:** quarry tile, warm and dark, floured where hands have been.
900 `#1a0f10`, 800 `#2a1719`, 700 `#402326`, 500 `#6a3a34`, 300 `#c98a6a`. Only
about a third of the field is red tile. The rest is flour dust, pale scrubbed wood
(the bench and the sill) and the **blue before dawn** in the three windows, drawn with
the shared night ramp. The eye should read *warm on the left, cold at the top right.*

**One new pair, `ember`:** `--ember-400 #ff6b2c`, `--ember-600 #b23a0c`. It means **lit
heat and nothing else**: the oven mouth, the four rings, the gauge. It earns its place
because heat is the table's one meter and no existing colour may say it: amber is
signs and transmitters, red is flood warning, brass is metal the ball touches, bulb is
carnival. It sits at hue 18°, between red at 354° and amber at 33°, and closest of all to
`--alert-400`, which this table therefore does not use: the smoke alarm is a word, a fast
belt and the shared red lamp. It is never a
lamp for a shot, never lettering, never a wall. `TableSpec.theme` uses it for the
bumper caps (`bumper` 400, `bumperDeep` 600).

Everything else is existing tokens: bone white lamps, mint for the windows, brass for
the bats. Belts are **dark canvas with flour chevrons**, the same on all four, because
a belt must be known at a glance. Nothing else on the table has chevrons.

Lettering on the field is as on every table, outlines and no `<text>`. Notes from upstairs are
the only handwriting. No faces, no animals, nobody.

**Backglass:** the street from outside at four in the morning, all blue, every window dark but one,
orange and steamed up, with thirteen loaves on the sill.

## 5. Display

`dmdStatus` (21 glyphs at most) always names a shot. It turns a page every 3 s: the shot that
helps most (`HEAT 62: SHOOT OVEN`, `HEAT 31: HIT THE HOB`, `HEAT 84: OPEN WINDOW`, `SELL 2: SHOOT SHOP`),
then what the order still wants (`ORDER 2: 12 HOB HITS`), then the drawer (`DRAWER LIT: SHOOT IT`,
`3 BALLS: SHOOT DRAWER`) or the letters (`TOP LANES D o u g H`, a small letter prints unlit).
STILL WARM replaces them all: `WARM 9: SHOOT SHOP`. On the plunger it says `PLUNGE SOFT FOR SALT`.
In THE RISE the mode's title is the next shot: `RISE: OVEN`, then `RISE: SHOP`.

**Comic timing, as a rule for the whole book:** set up, **hold still for half a second**, then the
joke, then get out of the way. The joke is always in the picture; the words stay flat. No
joke scene runs longer than 2.2 s, no scene with the same joke twice in a row (each has
two or three endings picked with `rnd`), and nothing ever waits for the joke.

Scenes in `scenes/firstbatch.ts`, key and idea:

| key | picture |
|---|---|
| `title` | dark shop, one light, a tray slides in and the title is stamped in flour |
| `golden` | a loaf rises out of the tin, stops, and gives one small creak. Ladder name under it |
| `raw` | the peel brings out a white lump. It keeps its shape. It slowly stops keeping its shape. `RAW` |
| `burnt` | the oven door opens; smoke; the smoke clears; a black square. A tap with a knuckle. `BURNT` |
| `alarm` | smoke alarm, tiny, in the top corner, far too loud; a tea towel comes up and flaps at it |
| `warm` | a loaf going upstairs leaves a trail of steam, and a countdown |
| `sale` | a hand of coins on the counter; with an empty rack, a crumb, and after a pause, one coin |
| `order1` to `order5` | the note drops through the letter box in the ceiling, lands face down, and is turned over |
| `orderdone` | the note is spiked on a nail with the others |
| `prove` | a cloth over a bowl. The cloth is higher than it was |
| `overproved` | the cloth is very high. It sighs. It is not high any more |
| `rise` | the bowl tips out 2, 3 or 4 |
| `salt` | a pinch. `TOO SALTY`: the lid of the salt comes off |
| `bell` | a shop bell on a spring, ringing after the ball has gone |
| `windows` | three sashes, blue night comes in, the smoke leaves politely |
| `charcoal` | five black squares in a gift box, `20,000` |
| `eyes` | the video mode: three loaves behind glass, browning |
| `dozenintro` | twelve loaves set down on a tray, one to a beat. A pause. Long enough to feel. One more, from off screen, `ONE FOR LUCK` |
| `dozen` | a tray filling as loaves sell; the thirteenth does not fit, and is put on top |
| `dozendone` | empty tray, swept; the light goes out; outside it is getting light |

Mode total page after THE RISE and BAKER'S DOZEN, as usual, and no sale may push it off. `statusReport`:
order and what it lacks, loaves on the rack, loaves baked, raw and burnt; in the wizard only where to shoot.

Attract tips: "LEFT TO BAKE, RIGHT TO SELL", "TOO HOT? OPEN A WINDOW", "A DOZEN IS THIRTEEN".

## 6. Sound

**Key B flat major, 112 BPM, a swung two-beat.** No other table has the key or the
feel. Small, dry and close, as if the band were standing among the flour sacks: **tuba** on one
and three, **brushes**, **upright** piano off the beat (the house `upright` patch),
**tenor** and **melodica** for the tune, `musicBox` and `bell` for sparkle. Most of the
humour is in rests: the tune has a hole at the end of every fourth bar, and something
different goes wrong in it.

| State | |
|---|---|
| `attract` | tuba and brushes alone, humming to itself |
| `ready` | vamp, two bars, the piano waiting |
| `main` | the tune. `intensity` is heat / 100: under the band the tenor drops out, in it everyone plays, above it the brushes hurry |
| `mode` (alarm, prove) | the same changes in double time; for the prove, a slow climb in the tuba, a semitone every 15 s |
| `multiball` | four to the bar, melodica and tenor in thirds |
| `wizard` | the tune at last whole, hole filled in, everyone, up a tone to C major |
| `over` | last phrase, slower, and one wrong note from the tuba, which apologises |
| `initials` | musicBox version |

`musicBend` is not used. `modeRemaining` ticks the alarm, the jackpots and the last 5 s of the wizard.

**Effects with character** (`palettes/firstbatch.ts`): belt turned (`motor`, a short gear change, pitch up for
right and down for left, so the direction can also be heard); each ring its own gas pop and a
different pan (`bumper:1` to `:4`, `whump` and `tink`); a loaf in the tin (`thump`); golden (`creak`,
then a bell); burnt (`hiss`); alarm (three short `klaxon`s, far away); window (wooden `knock` and a breath of
outside); shop (a till, `ratchet` and `bell`); note through the letter box (`clack`);
overproved (`whoosh` falling a fifth); drain (one tray, dropped, in the next room). The thirteenth sale is the only
time the whole band laughs: a tuba slide with the bell on top.

## 7. Engine

**From the plan, used as written:**

- **Belts:** four `BeltDef`s (§2.4) and `beltSpeed(id)`. The logic keeps one number per
  belt, eases it in `update`, and returns it. `onFlipper(side)` sets the side; it is
  ignored during EYES ON THE OVEN. `beltSpeed` returns 0 while tilted.
- **Moving art:** `belt-top`, `belt-line`, `belt-bench` (`scrollX`, the distance
  run since the start), `belt-riser` (`scrollX` **and** a fixed `angle`), `oven-glow`
  (`alpha` from heat), `heat` (`level` = heat / 100), `band-lo` and `band-hi` (`dy`, the golden
  band), `arrow-left` and `arrow-right` (`alpha`), `dough` in the drawer (`level` from a quarter
  to full in 45 s), `smoke` (`alpha`, drawn over the ball but never above 0.35). The windows
  need none: the engine draws its targets, and a dark slot when one is open.
- **Draft entry** in `CATALOGUE` until the art is done.
- **Existing seams:** `holdScoop`, `addBalls`, `lockBall` (kicker `oven` or `drawer`, berth (90,
  466)), `releaseLocks`, `onSkillShot`, `dmdMode`.

**Not used:** gravity, scenery, notes, darkness, diverters, subways, lifts, magnets, discs.

**From "Additions agreed 2027-01-02" in the plan:**

1. **`ctx.liveBalls()`**, counting live balls and those asked for but not yet
   served. The wizard and THE RISE need to know how many are left, and an extra ball that
   drains says nothing to the logic today. Missing (in the simulators) means 1.
2. **`addBalls` waits for a clear spot,** 29 mm round its point. Without it thirteen served at a
   steady pace occasionally overlap. At the roof point it never had to wait more than 0.1 s.
3. **A crowd test:** `npm run crowd firstbatch 13`.
4. **`TableGeometry.states`** for `gridcheck`: belts right, left, parked, all four running
   backwards, and right and left again at 1.4 times speed.

Already in the engine as built, nothing to ask for: `scrollX` wraps in the part's own box before
`angle` turns it, so the riser's chevrons do not slide sideways. If `gridcheck` ever reports a ball
resting exactly on the round cap of a divider, move its grid by 0.4 mm and look again; if the ball is
still there, it is real.

Worth knowing: a kicker's sensor fires only when a ball *enters* it. When the oven starts
catching again after the wizard, a ball already sitting in the mouth is not caught. It rolls out on the
slope, which is why the oven has one.

## 8. Build order, measurements, cut line

1. Copy the `contract` group of `sketch.svg` into `playfield.svg`; `defs/firstbatch.ts`
   from §2.3. Gate: `gridcheck` clean, and `soak` clean over 60 seeds
   on the real engine.
2. Belts and the two arrow lamps, nothing else. **Play it for ten minutes.** If steering is not fun with
   no rules at all, change the belts before writing any.
3. Heat, bake, sell, orders. Then letters, windows, bell run, skill shot.
4. Smoke alarm, EYES ON THE OVEN, THE RISE.
5. BAKER'S DOZEN with `crowd` clean over 10 seeds.
6. **The player's gate** (plan, step 4). Then art, display book, song, effects.

**Measured on this geometry,** in a copy of the engine at commit 8b43744 with the belt
force written as the plan describes it (`/tmp/claude-0/s/302144548135/scratchpad/new4/firstbatch/`, `npx tsx <file>`):

| | Result |
|---|---|
| `grid.ts 15`: 1,522 balls at rest, belts left, right, parked, scoops live and shut | no traps; none at 1.4 times speed; none on a 10 mm grid (3,369 balls) |
| `soak.ts <seed> random 600`: **60 seeds** | 0 stuck, 114 to 160 launches, 41 to 57 drains, mean about 49 (the lineup runs 43 to 60) |
| `soak.ts <seed> player 600`, a bot that flips at the ball but never aims: 22 seeds | 0 stuck, 6 to 19 drains. The same bot on Moondial loses about 28 |
| what the bot hits in 600 s (four seeds) | rings 168 to 245, shop 46 to 60, oven 32 to 46, windows 7 to 20 hits, drawer 2 or 3, full bell run 1 or 2 |
| `windows.ts`, how long a press counts, from a held ball | right bat: hob 117 ms, shop 58, oven, windows and drawer 8 each. Left bat: hob 108, oven 42, windows 42. A held ball starts slowly, so that shop and that oven are the **weak** ball of §2.5, carried there by the line. From a rolling ball: shop 17 to 42 ms, oven 17 to 42, windows 8 to 25, drawer and bell run 8 to 17. The same class as Moondial |
| `crowd.ts`: 13 solid balls, 16 runs | no jams, none in the plunger lane, overlap under 1 mm, about 0.2 ms a step. Random flipping loses the last ball between 38 and 64 s; the bot still has 6 to 12 after 75 s, so the 45 s limit is needed |

**Again on the new engine,** on its own `Belt` and `gridcheck`, with the mixer in its new place:

| | Result |
|---|---|
| `gridcheck`, 15 mm and 7 mm: belts right, left, parked and all backwards; and at 1.4 times speed on 15 mm | nothing trapped (1,544 balls a state on 15 mm) |
| random bats, 60 runs of 600 s | none stuck, 49.6 drains a run |
| 60 flips a bat, no aiming | left: hob 15, **shop 13** (24 to 59° right), windows 12, letters 4, oven 2. Right: hob 19, **oven 10** (17 to 32° left), shop 6, bell run 3, drawer 2, one window. The rest pass to the other bat or come straight back |
| 13 solid balls with the scoops shut, 16 runs of 75 s, every lost ball replaced throughout | no jam, none in the plunger lane, overlap under 1 mm, 0.07 ms a step |
| a robot with fair timing that is late one time in seven | 20 balls lost in 600 s of play, as on Moondial, and the existing tables lose 20 to 44. A kind table, not an endless one |

**Not proved:** nobody has played it, so whether steering is *fun* is a hope backed by numbers.
The heat figures come from bots that do not think about heat.

**Watch items, with the lever for each:**

- *It may be too kind.* It is as kind as Moondial and no kinder. What the fair robot loses in 600 s
  of play (16 runs each): **21.0** as designed; 22.9 with the bench at 0.35 m/s, 24.3 at 0.25, 25.1 parked;
  23.8 with both slings kicking flatter, (0.98, -0.20) and (-0.94, -0.34). First lever: the slings, because
  the bench is the save the whole table is about. Then bench speed. Do **not** flatten the guides:
  with the first robot that cut the drains to about 6.
- *Drawer and bell run are hard.* That is intended, and the third golden loaf and the
  launch stand in for them. If the grey version shows nobody reaching the drawer, lengthen
  `drawer-floor` by 10 mm before touching its roof.
- *Thirteen on a phone.* The physics is cheap. Drawing 13 balls with trails was not measured; drop the
  trails in the wizard if it costs a frame.

**Cut line, first to go first:** CHARCOAL; the mixer's double value; the second dozen;
EYES ON THE OVEN's third loaf pacing (make all three the same); the self-starting
drawer. **Never cut:** the bench, heat, the orders, and the thirteenth loaf.

## 9. Build record

**2027-01-02, the plain version.** The geometry went in as drawn and nothing in it had to move.

| | Result on the finished rules |
|---|---|
| `gridcheck`, 15 and 7 mm, six states (9,264 and 43,416 balls) | nothing trapped |
| `soak`, 60 seeds | 0 stuck, 0 out of bounds, 43 to 58 drains, mean 49.4 |
| `crowd`, 10 runs each of 3 and 13 balls | no jams. Pressed into each other 2.1 and 10.1 mm at most: the scoops are live here and let a ball go into its neighbour. Moondial with 13 reaches 7.7, Glasshouse 19.4 |
| `simcheck`, every timing of the press from three feeds (138 flips a bat) | left: hob 19, shop 9, windows 7. Right: hob 21, oven 4, drawer 3, bell run 2. The line then carries weak balls to both |
| the fair robot with the real rules, 6 runs of 600 s | 12 balls lost; golden loaves 16, raw 10, burnt 11; about 10 sales, 8 of them warm; THE RISE 3 times, EYES 3, the wizard 0.8 |

What the real thing changed:

- **Thirteen were never there.** Served at 0.7 s with lost balls replaced only afterwards, the robot
  never had more than 10. They now come every 0.5 s and go on coming until thirteen are out at once.
  It then had 9 to 13 for about 25 s.
- **Words before pictures.** A table without a display book may ask only for scenes that all tables
  share, or `simcheck` fails. The rules ask for `award`, `jackpot` and `skill` with their own words; the
  keys in §5 replace them when the book is written.
- **The arrows over the bats are large** and say OVEN and SHOP. Two small lamps are little to
  go by on a phone. The `hob` lamp was added so that TOO COOL has a shot to light.
- **The gauge moved 23 mm left and its band has pointers,** so that TOO HOT, GOLDEN and TOO COOL fit beside
  it, and so that a player can see the band close in from order to order.
- **Chevrons turn over with the belt,** so they always point the way it runs, and are 60 to 72 mm apart, wide
  enough that a fast belt cannot seem to run backwards on a slow screen.
- **New values:** an unlit drawer pays 500; a ball up the bell run, or a launch, has 3.5 s to ring the bell.

**The same day, checked by somebody who had not built it.** What was wrong, each with a test in
`scripts/suites/firstbatch.ts` that failed first:

- *Dough in the way of other things.* It could overprove, or still be on its way out, while the oven counted
  the dozen, and start THE RISE inside BAKER'S DOZEN; and come out by itself in the 0.7 s in which the last
  ball was already draining, and be lost with it. Time now stands still in both.
- *The drawer caught the balls it had just given out.* They start inside its sensor. Each one paid
  EMPTY DRAWER and came out late. It is shut during THE RISE and its lamp is out.
- *Thirteen balls spelled D-O-U-G-H.* The bonus multiplier went from 1 to 4 or 5 in one mode, by luck, and
  multiplied everything after it. Letters wait.
- *The wizard was worth ten games.* 1.2 to 3.2 million, against 120,000 to 275,000 for a whole game. A sale was
  10,000, the thirteenth 150,000 and then 50,000; now 5,000, 75,000 and 25,000. With a robot that always
  points the belts right: 24 to 26 loaves, ONE FOR LUCK once or twice, about 500,000 at bonus ×1.
- *Totals vanished.* The sale of a ball still rolling pushed RISE TOTAL and DOZEN TOTAL off the display at
  once. They now go first. BAKE FIRST is not shown in a multiball, where it covered the next shot.
- *A lamp that lied.* After a new game a window lamp could say closed over a target still down.
- *Empty lines* in the status report during the wizard. And PRESS NOW is now FLIP NOW.

Whole games by two robots that point the belts where the rules want them but do not aim, three balls with the saver:

| | 30 games, now and then late | 24 games, never late |
|---|---|---|
| a ball, median (10%, 90%) | 26 s (12, 51) | 37 s (13, 70) |
| a game | 80 s, 166,000 (27,000 to 457,000) | 116 s, 275,000 (74,000 to 603,000) |
| orders filled | 0 to 3, mostly 1 or 2 | 1 to 4, mostly 2 |
| THE RISE, first seen after | 0.7 a game, 46 s | 1.0 a game, 67 s |
| EYES ON THE OVEN | 0.4 a game | 0.6 a game |
| biggest sources | STILL WARM 25%, jackpots 13%, shop bell 7%, salt 6% | STILL WARM 24%, jackpots 13%, shop bell 6%, bonus 6% |

With balls that never run out the robot starts the wizard after about 7 minutes. Order 4 is the slowest, about
2.5 minutes where the others take half a minute to a minute and a half, because the windows are never hit by
accident. A player can aim at them. If people find it too far off, first lever: two windows instead of three.

Left for the art step: palette tokens and the `bakehouse` field variant in `design/tokens.css`, lettering as
outlines, the display book, the song and its effects (until then the game borrows another table's), the backglass.
