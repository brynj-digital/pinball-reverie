# Ghost Light: Table 11 design brief (M18)

**Status: BUILT IN GREY (2027-01-02), waiting for the player.** Table id
`ghostlight`. What the real thing changed is in §9, and the body says what was
built. The geometry below was drawn to scale and run through the repository's real
physics in a scratch rig before this was written; the numbers quoted are
measured, and §8 says what was not proven before the build. Nothing is painted until
the player has passed the grey version. Edited the same day: the whole table was
turned into its mirror image, so that its plunger is on the **left**, and run
again on the new engine's own classes.

**Premise:** the show closed hours ago. The audience has gone home, the doors
are locked, and one bare bulb on a stand has been left burning in the middle
of the stage, as every theatre leaves one. The ball is the understudy, who has
known every part for years and has never once gone on. Tonight it goes on. The
ropes begin to move by themselves, the scenery flies in, and row by row the
empty seats tip down.

Register: **affectionate, hushed, a little eerie.** Whoever is working the
ropes is on the ball's side. Nobody is dead, nobody is frightened, nothing
jumps out. If a joke is needed it is a backstage joke.

Tagline: `NOBODY IN. CURTAIN UP.`

## 0. IP note (read first)

**Real machines to stay clear of**

- **Theatre of Magic (Bally, 1995).** No magician, no illusions, trunks,
  tigers, wands, cards, top hats or vanishing. Our star trap is plain stage
  machinery with a lid and a counterweight, and is never called magic.
- **The Phantom of the Opera (Data East, 1990).** No opera house, mask, organ,
  chandelier, cellar lake, masked figure or obsession with a singer. No
  chandelier may appear even in the ballroom: it is lit by candle brackets.
- **Haunted house tables** (Haunted House, Scared Stiff, Monster Bash and
  their kin). The word "ghost" here names a lamp. No sheet ghosts, skulls,
  cobwebs, gravestones, screams, organs or lightning. Glowing eyes in the wood
  belong to an owl, a fox and a hare, who are merely watching the play.
- **Pinball Fantasies and Pinball Dreams** have no theatre table. In our own
  lineup, Midnight Midway owns tents, bulbs in rows and showmanship: this
  table has one bulb, no barker, no stripes and no crowd in view.

**Real plays and theatres to stay clear of.** No named or recognisable
theatre, company or production. The invented play must not drift towards a real
one: no inspector, murder, séance or snowed-in house party for the hall; no
fairies, lovers or donkey's head for the wood; no midnight, slipper, pumpkin
or prince for the ballroom. No Scottish play jokes.

**Why it is its own.** The ghost light is a working custom, not a property.
The play, *The Aldermere Invitation*, is invented for this table: a stranger
arrives at a country house with an invitation nobody remembers sending (the
hall), loses the way in the grounds where the animals know it perfectly well
(the wood), and finds at last that the party is being held for him (the
ballroom). That is also the ball's own story. The feature, whole sets of
collision walls that come and go in play, is the thing being sold, and it
comes out of how theatres really work.

## 1. The pitch and the shape of a good game

**One sentence:** an empty theatre puts on a whole play for one small silver
understudy, and every act is a different table.

**What the player feels.** The bare stage is wide, quiet and lonely: long laps
behind the scenery, one lamp, a lot of floor. Then a red cue lamp comes on by
the prompt desk, the ball goes in, everything goes dark, ropes run, and when
the light comes up there is a staircase where there was nothing. The player
has to learn the room again in two seconds, three times a game.

| Stage | Feel | Main shot | From | What the scenery does to the play |
|---|---|---|---|---|
| **Bare stage** | open, slow, lonely | THE CROSSOVER, a full lap | third bat, right bat | nothing in the way but one lamp |
| **Act One, THE HALL** | precise, two levels | the GRAND STAIRCASE | right bat only | two door flats shut the middle; balls pour through one 40 mm doorway |
| **Act Two, THE WOOD** | a scramble in the dark | the HOLLOW TREE | left and third bats | five trunks, three pairs of eyes, the table dimmed to a pool of light |
| **Act Three, THE BALLROOM** | fast and generous | THE WALTZ, a turn round the bandstand | any bat | one big arch that gives every bat its own ball back |

**A good game, first ball to last.** Ball one: the red lamp is already lit. The
desk takes the ball, and the hall flies in: the thing this table is for happens
in the first half minute. A trip up the stairs, back to the desk, curtain. Then a
fly line (any drop target) lights the lamp again. A good second
ball brings the wood, and probably a DOUBLE ACT on the way. The
third ball starts wherever the show had got to, because the show does not stop
for a lost ball. Three curtains light THE GET OUT: the whole play run
backwards against the clock, one shot to strike each set, until only the lamp
is left standing and the last shot of the night is the lamp itself.

## 2. Layout

All figures are millimetres, origin top left, y down the table. Lines are the
centre lines of walls 12 wide unless said. The same data, ready to use, is in
the scratch folder listed in §8: `playfield-grey.svg` is a grey master with
every named element and `data-set` attribute in place.

Words: the **desk side** is the player's left, next to the plunger lane, and the
**far side** is the player's right. Never write "stage left", "stage right" or
"prompt side" on this table: they mean the reverse of what the player sees, or
depend on the house.

**The plunger is on the left** (`plungerSide: "left"`, `laneWallX` 55), as only
Glasshouse's is. Every lane test goes through `inShooterLane` and `onPlayfieldSide`
in `src/table/geometry.ts`; never compare with `laneWallX` by hand.

### 2.1 What it refuses to share with the other nine

- **One sling, not two.** There is nothing where the right sling should be.
- **A third bat low down**, on the right wall at (509, 742), in
  the right sling's place. Midway's and Summit's extra bats are high up. It is
  the ordinary `flippers.upper`, on the right button like theirs, and its own key
  can be set like theirs.
- **No left outlane and no left inlane.** The whole lower left is one long
  slope, THE RAKE, that carries every ball to the left bat.
- **One outlane, right,** and it can be shut with a steel curtain.
- **No kickback** of any kind. Eight of the nine have one.
- **The centre drain is the danger, and it has the save:** THE PIT, which
  catches the ball under the bats and throws it back up through the stage.
- **A lap in both directions.** The plunger lane is sealed by a door, so a
  ball can circulate clockwise or anticlockwise behind the scenery.
- **The plunger chooses the entrance:** desk side, lanes or far side.
- No bumper nest. The bare stage has one bumper, the wood has three strewn
  singly, the hall and the ballroom have none.

### 2.2 Envelope and bats

- Envelope **575 x 1050**, the standard shell turned over (every x becomes 575 - x), lane on
  the **left**, `playfieldW` 520 (x 55 to 575). Spawn (27.5, 980). Plunger saddle (6, 1000) to (49, 1000).
- Main bats at **(226, 950)** left and **(404, 950)** right, the standard bat.
  Resting tips at (295, 988) and (335, 988): the usual 25.3 gap, 29.3 raised.
- Third bat **(509, 742)**, side right, ground level. Resting tip (440, 780),
  raised (442, 701).

### 2.3 The house: always standing

| Element | Points | Notes |
|---|---|---|
| `collision-loop-shell` | the standard outline, turned over | `data-z="all"` |
| `collision-wall-lane` | (55,300) (55,1050) | `data-z="all"` |
| `collision-wall-back-right` | (510,520) (510,260) (508.5,236.2) (504.2,212.8) (497,190.1) (487.2,168.5) (474.7,148.2) (459.9,129.5) (442.9,112.8) (424,98.3) (403.5,86.3) (393,81.5) (393,150) | the cyclorama: far side wing channel on its right, lane 3 under its end |
| `collision-wall-divider-1` | (289,70) (289,150) | |
| `collision-wall-divider-2` | (341,70) (341,150) | |
| `collision-wall-back-left` | (237,150) (237,81) (220.5,89.4) (200.4,102.2) (182,117.4) (165.6,134.7) (123,205) | roof of the desk side wing |
| `collision-wall-deflector` | (575,510) (541,622) (575,658) | tips every far wing ball on to the third bat |
| `collision-wall-guide-right` | (523,712) (523,905) (400.8,938.4) | outlane post and inlane floor in one |
| `collision-wall-rake` | (55,790) (145,880) (232.7,940) | 45 degrees, then 34 |
| `collision-wall-desk-hood` | (55,508) (137,537) (137,560) | roof and side of the prompt desk, open below |
| `collision-wall-plunger-saddle` | (49,1000) (6,1000) | |

**Diverters** (blades 8 wide):

- `stagedoor`: `-shut` (55,300) (1,265); `-open` (1,330) (1,400),
  which lies inert inside the shell. Initial **shut**.
- `iron`: `-down` (541,622) (523,712) closes the outlane; `-up` (575,620) (575,650),
  inert. Initial **up**.

**Sling**, the only one, `left`: vertices (175,782) (120,782) (120,690), kicking off
the long face, direction (0.858, -0.513).

**FLY LINES**, one bank of three drop targets, `hw` 4, `hh` 18: line 1
(498,350) and line 2 (498,480) on the cyclorama, line 3 (67,440) on the lane
wall above the desk.

**THE PROMPT DESK**, the only scoop: `sensor-kicker-desk` x 73 y 546 w 46
h 36, hold (97,562), eject **(0, 1) at 0.5 m/s**. It drops the ball straight
down on to the rake. Measured in every state: the ball reaches the left bat
at x 220 after 0.59 s at 0.70 m/s. `holdS` 2.0.

**THE PIT**, a subway: `sensor-subway-pit` x 270 y 996 w 90 h 8, path at
height -8 (315,1002) (340,1000) (370,900) (385,800) (385,695) (385,680),
speed 1.2, exit 0.6. The last piece points straight up, so the ball leaves the
**STAR TRAP** at (385,680) going up the table, tops out at y 526 and falls
back to the right bat at x 385 at 0.89 m/s, 1.36 s after leaving the trap. That
was the same in every state: no set puts anything in the column x 365 to 405
between y 510 and 930.

**Sensors** (x, y, w, h):

| id | box | Meaning |
|---|---|---|
| `sensor-drain` | 55, 1020, 520, 28 | 15 lower than usual, so the pit catches first |
| `sensor-rollover-1`, `-2`, `-3` | 248 / 300 / 352, 105, 30, 20 | the cue lights C, U, E |
| `sensor-ramp-entry` | 512.5, 440, 60, 16 | far side wing |
| `sensor-ramp-exit` | 61, 226, 52, 60 | desk side wing |
| `sensor-spinner` | 61, 246, 52, 14 | the wind machine, bar at (89,252), `halfW` 30, `tilt` -0.885 |
| `sensor-lane-over` | 308, 8, 14, 54 | the top of the crossover |
| `sensor-lane-stagedoor` | 6, 560, 43, 30 | opens the stage door |
| `sensor-skill-signin` | 6, 440, 43, 60 | skill shot |

### 2.4 The sets

**Bare stage** (`data-set="bare"`, `initial`): nothing but THE GHOST LIGHT, a
bumper at (283,400), r 20, `set: "bare"`.

**Act One, THE HALL** (`hall`):

- `collision-wall-hall-flat-east` (433,411) (368,452) and
  `collision-wall-hall-flat-west` (257,427) (316,452): two flats sloping into
  a **40 mm front door**. `sensor-lane-door` 324, 444, 36, 14, `data-z-max` 8.
- **The grand staircase**, `data-surface="stair"`, `data-surface-width` 54.
  Centre line (247,664) (233,612) (225,560) (222,505) (222,450) (226,400)
  (236,355) (256,318) (285,292) (320,280) (360,280) (395,290) (420,304).
  Heights: `height-profile-stair-a` points 1 to 3, 0 to 14;
  `height-profile-stair-b` points 3 to 6, 14 to 34; `height-profile-stair-c`
  points 6 to the end, flat at 34. Rails `collision-wall-stair-west` and
  `-east` are the centre line offset 31 to each side (49.8 clear).
- It ends in the air at (420,304), 34 mm up, heading down and to the right over
  open floor. The fall lands on the far side, above the third bat.
- `collision-wall-stair-back` (257,427) (191,450), `data-z-max` 10: closes the
  underside. It sits where the stair is already over 28 mm up, so the rails no
  longer hold a ground ball and everything sheds to the left, into the 43.7
  corridor beside the desk hood. An earlier place, lower down, trapped balls.

**Act Two, THE WOOD** (`wood`):

- `collision-wall-hollow`, the hollow tree, open below: (393,486) (395,455)
  (387,428) (368,410) (361,404) (343,412) (329,430) (323,455) (325,486).
- `sensor-subway-hollow` 341, 434, 36, 34, `data-set="wood"`, with a path at
  height -8 (360,455) (370,520) (380,620) (385,695) (385,680), speed 1.0, exit
  0.6: in at the tree, up through the same star trap. The path itself carries
  no `data-set`, only its sensor does.
- Five trunks, each a 2 mm line `data-width="30"`, so solid right through:
  (433,560), (253,560), (433,262), (313,320), (363,236).
- Three bumpers, r 24, `set: "wood"`: **owl** (223,265), **fox** (132,330),
  **hare** (208,425).

**Act Three, THE BALLROOM** (`ballroom`):

- `collision-wall-waltz`, the arch: (412,500) (412,392), then an arc about
  (300,392) of radius 112 from 352 back to 278 degrees, (300,276), the same arc
  from 262 to 188 degrees, (188,392) (188,500). The small peak at the top
  stops a ball balancing on it.
- `collision-wall-bandstand` (300,394) (300,420), `data-width="104"`: one fat
  solid capsule. Drawn as a loop it would have had an inside for a ball to
  lie in.
- The channel between is 53.9 wide. `sensor-lane-waltz-l` 197, 440, 44, 14 and
  `sensor-lane-waltz-r` 359, 440, 44, 14, with `sensor-lane-waltz-top`
  293, 284, 14, 56 behind the bandstand.

**Spike marks.** Real crews tape the floor where scenery lands. Every wall of
every set is drawn on the stage floor as a thin dashed line in that set's
colour, always visible and very faint. During a change the marks of the
incoming set glow. That is the warning to the player, and it teaches the
layout of an act before it has been seen.

### 2.5 The flow

Angles are from straight up, positive to the right. Counts are out of 64 flips
per bat: 16 places on the bat, four rolling speeds, no aiming.

| Shot | Bare | Hall | Wood | Ballroom |
|---|---|---|---|---|
| **Right bat** | desk 12 (-37 to -28), crossover 9 (-20 to -17), lamp 7 (-10 to -6) | **stairs 7 (-19 to -17)**, desk 12, door 5 (-3 to 1) | desk 12, fox 5, hare 5, hollow 4 (-1 to 1) | **full waltz turn 12 (-17 to -11, -1 to 1)**, desk 12 |
| **Left bat** | pass to third bat 22, line 1 10 (14 to 19), crossover 7 (28 to 37), lamp 7 | pass 20, door 10 (1 to 16), line 1 7, crossover 7 | pass 21, **hollow 6 (7 to 17)**, crossover 7 | pass 18, **full turn 7 (7 to 14)**, lines 10, crossover 7 |
| **Third bat** | **crossover 18 (-49 to -30)**, lamp 9, lanes 8, line 3 3, desk 2 | door 10 (-20 to -17), lines 10 | hare 13, **hollow 9 (-20 to -17)**, crossover 3 | **full turn 19 (-44 to -14)**, pass back to itself 10, line 2 5 |

These were counted before the table was mirrored, and turned over with it. A second
sweep of the mirrored table on the new engine (60 flips a bat) agrees with them on
every main shot.

Five things to know before changing anything:

1. **The same 17 to 20 degree shot from the right bat is the crossover on the
   bare stage and the stairs in the hall.** The player's best learned shot
   changes meaning under them. That is the table.
2. **The left bat's wide shot (40 to 61 degrees across) is a pass to the
   third bat.** It looks like a miss and is the cleverest thing on the table.
   On the bare stage 11 of the 22 passes are direct, the rest come off a wall.
3. **What comes back where.** Far side wing: on to the third bat. Desk side wing:
   down through the wind machine, past line 3, on to the sling and the rake.
   Desk: left bat. Star trap: right bat. Stairs: far side, third bat. Waltz:
   the bat it came from, or the one beside it.
4. **Where the danger is.** The middle. In random play with the iron up
   about 7 balls in 8 are lost between the bats and the rest down the outlane.
   The sling throws right across the gap and is the likely cause of many of
   them, though that was not measured.
5. **The third bat shares the right button.** Holding right to trap a ball on the
   third bat also raises the right bat. This is deliberate and, for a good
   player, the source of most of the hard decisions. A player who wants them
   apart can give the third bat its own key in settings, as on Midway and Summit.

**The plunge** (bare stage, no bats touched; the wings are the same in all
states):

| Launch speed, m/s | Where the ball goes |
|---|---|
| under about 1.08 | short of the sign-in book, back to the plunger |
| 1.10 to 1.30 | **SIGN IN** at 0.30 to 0.73 m/s, back to the plunger for another go |
| 1.35 to 1.50 | over the shut stage door and down the desk side through the wind machine |
| 1.55 to 1.60 | into the C-U-E lanes |
| 1.65 and up | over the top and down the far side wing **to the third bat**, x 493 to 497 at 1.1 to 1.3 m/s; holding right catches it dead (7 speeds out of 7) |

### 2.6 Gaps

Everything reachable is under 13.5 or 40.0 and over. The tightest passages are
the lanes, the front door and the outlane, all 40.0. The checker prints five
pairs in between, all looked at and accepted: 25.3 and 29.3 are the bats' own
drain gap; 24.0 is behind the lowered iron, where nothing can go; 17.1, twice,
is the iron against the third bat's pivot, a corner already filled by the
guide wall.

**Balancing points.** A ball dropped dead straight on the top of a round thing
stays there in the simulation for ever. It is not a trap, but a grid of balls
finds it. All tops have been kept off multiples of 15. If `gridcheck` uses
another origin and reports a ball resting exactly above a trunk, a bumper, a
flat's end or the top of the guide wall, run it again with the grid moved
3 mm. If the ball is still there it is a real trap: fix the wall, not the
check.

## 3. Rules

### 3.1 Running the show

The stage is always in one of four states, and the show only moves forward:

`bare` → (fly lines) → **STANDBY** → desk = **GO** → act runs → main shots
made → **STANDBY** → desk = **CURTAIN** → `bare`, next act.

**STANDBY is already lit when a game starts,** so the first desk shot, from
the right bat, the third bat or a lucky roll, flies the hall in. A player must see the scenery
move before being asked to earn it.

1. **Fly lines ready the scene.** Each line hit counts one. Act One needs none,
   Act Two 1, Act Three 2; the second time round 1, 2 and 3. Lines hit while a set is standing are PRESET and
   count for the next act (up to what it needs). The bank pays and comes back
   up when all three are down.
2. **STANDBY:** the red cue lamp at the desk comes on and stays on.
3. **GO:** the desk takes the ball and the lamp turns green. The scene changes
   **while the ball is safe in the desk**: `cueHoldS` 3.2 against the engine's
   `changeS` 1.6. The ball comes out to a finished room. GO pays 5,000.
4. **The act.** Make the main shots to play the scene.
5. **CURTAIN:** the red lamp again, the desk again, the act bonus, and the set
   flies out. Hitting the desk within 8 s of STANDBY is **ON CUE** and doubles
   the act bonus; the display counts the seconds down, `DESK PAYS ×2: 7`.

**Nothing in the show is lost with a ball.** Act, set, lines, shots made and
letters persist; the next ball is launched into whatever is standing. Only
timed things end with the ball.

| | Main shot | Pays | Needed | Second way, so no act can stick | Act bonus |
|---|---|---|---|---|---|
| One, THE HALL | stairs, left the top end | 10,000 | 1 | 3 knocks (front door, 1,000 each) bring a guest in by themselves and count as one | 25,000 |
| Two, THE WOOD | hollow tree | 7,500 | 2 | owl, fox and hare each hit once, **ALL THREE WATCHING**: 5,000 and counts as one, once an act | 35,000 |
| Three, THE BALLROOM | a full waltz turn, either way | 5,000; a turn the other way from the last, **CHANGE PARTNERS**, 10,000 | 3 | none needed, it is the easiest shot on the table | 50,000 |

The second time round the play the acts need 2, 3 and 4; after that it stays
there.

**Why these numbers.** Three-ball games by a robot with fair timing and no aim, on
the new engine, with the show's rules (§3.1) in rough form:

| | first STANDBY earned, shots 2 / 3 / 4 | as above: lit, 1 / 2 / 3 |
|---|---|---|
| sees a set fly in | 85% of games, after 26 s of play | 96%, after 14 s |
| one curtain or more | 40% | 68% |
| two | 6% | 19% |
| three, which lights THE GET OUT | 2% | 2% |

The same robot missing a third as often: three curtains in 44% of games instead
of 12%. So a beginner sees two rooms, and the whole play has to be earned.

**How a shot is recognised.** Stairs: `surface` event from `stair` to none
with y under 350 and x over 375, guarded by boarded-at-the-mouth. Hollow:
`onCapture("hollow")`. Waltz: one lane sensor, `waltz-top` behind the bandstand,
then the other lane sensor. Crossover lap: one wing sensor, `over` at the top of
the arch, then the other wing, either way round; a ball that falls into the
C-U-E lanes has left the crossover. Each ball is followed by itself, and none of
it is timed (§9).

### 3.2 The bare stage

- **THE CROSSOVER**, the passage behind the scenery that actors run through to
  enter on the other side. A lap pays `orbit` 2,500, doubling for laps within
  10 s, three steps (2,500 / 5,000 / 10,000). It can be lapped in every state.
  For 20 s after each curtain, **THE INTERVAL**, laps pay double.
- **THE GHOST LIGHT:** each touch is a bumper hit, 100.

### 3.3 Saves

- **THE GHOST LIGHT BURNING is the pit save.** While it burns, a ball lost
  between the bats is caught and thrown back up through the star trap to the
  right bat. Catching a ball blows the lamp out. Every ball from the plunger has
  it lit, one the ball saver gives back included. It is relit at every curtain,
  or by 5 touches of the lamp on the bare stage. Lamp `ghost` shows it in every
  state, and so does the PIT SAVE sign between the bats. `kickerLit("pit")` is exactly
  this flag.
- **THE IRON**, the safety curtain, closes the outlane for 12 s from the
  moment a plunged ball goes through the stage door, at every GO and for each C-U-E completed, and throughout THE GET
  OUT. It blinks for its last 3 s.
- The usual ball saver runs on top of both.

### 3.4 C-U-E and the house

Three cue lights. Letters persist; the flipper buttons move them. Completing
the word pays 5,000, lowers the iron, **works one fly line by itself** (so the
plunger and the lanes move the show too), and opens another tier of the
house, which is the bonus multiplier:

STALLS ×2, CIRCLE ×3, BALCONY ×4, THE GODS ×5, FULL HOUSE ×6.

Bonus units are **SEATS** (rollover 500, target 250, spinner tick 10, desk
call 500, main shot 500).

### 3.5 The prompt desk

One award per capture, in this order: GO, CURTAIN, THE GET OUT, DOUBLE ACT,
DRY, otherwise the next **call**, which wraps. DOUBLE ACT and DRY wait while
two balls are in play.

THE HALF 5,000 → THE QUARTER 10,000 → THE FIVE 15,000 → BEGINNERS 25,000, which
also lights DRY.

### 3.6 DRY (video mode)

An actor has dried and the ball is the prompter. The play is in rhyme: the
display shows a line and a half, and two words, left and right. The flipper on
the side of the word that rhymes gives the prompt. A 1.8 s opening, then four
prompts of 3.2 s, each with 0.7 s for the answer: 17 s at the most. 10,000 each, and 20,000 more for all four. No
answer counts as a miss. The prompts come in a fixed rotating order, never at
random. The ball is held with `holdScoop("desk", true)` from `onCapture`, and
let go by a timer. A tilt ends it at once.

Twelve prompts, right answer first, side by the fixed pattern L R R L R L L R
R L L R:

| | |
|---|---|
| THE HOUR IS LATE, DO SHUT THE | GATE / DOOR |
| I HEARD A KNOCK, OR WAS IT THE | CLOCK / CAT |
| A GUEST IN BLUE, INVITED BY | WHO / AUNT |
| THE LAMP BURNS LOW AND I MUST | GO / STAY |
| THE STAIRS ARE STEEP, THE HOUSE | ASLEEP / AWAKE |
| ONE DANCE, NO MORE, AND MIND THE | FLOOR / STEP |
| AN OWL, I SWEAR, SAT ON THAT | CHAIR / SOFA |
| THE TREES ARE TALL, THE PATH IS | SMALL / LONG |
| YOUR HAT, YOUR COAT, YOU MISSED THE | BOAT / BUS |
| NO NAME, NO CARD, THE DOOR IS | BARRED / OPEN |
| I POURED THE TEA FOR YOU AND | ME / HIM |
| I TOLD THE FOX TO MIND THE | CLOCKS / TIME |

### 3.7 DOUBLE ACT (multiball)

The understudy turns out to have an understudy. Each crossover lap brings it a step
nearer the stage (three lamps). Three light DOUBLE ACT at the desk; a new game
starts with one of them made. It starts on the next
capture when no cue is waiting: **one** more ball comes up through the star
trap (`addBalls(1, {x:0.385,y:0.680}, {x:0,y:-0.6})`).

- **It lights the ghost light**, which for the first 10 s does not go out,
  however often it catches a ball. A ball lost any other way in that time comes
  back through the star trap too. After that the lamp saves once, as always.
- **Two balls, and no clock.** It lasts as long as both are in play, 60 s at the
  most. It is the only multiball of the four new tables that is about keeping
  two balls alive and not about beating a timer.
- ×2. The main shot of whatever is standing is the **JACKPOT**: it starts at
  15,000 and **every lap and every fly line adds 5,000**, to 50,000. Taking it
  puts it back to 15,000. So with two bats on the left and right of a stage, one
  ball is kept running while the other waits for the shot.
- On the bare stage the lap is the main shot, so there it is the fly lines that build.
- After three jackpots the desk pays **CURTAIN CALL, 50,000**, and the count
  starts again.

Main shots made during it pay as jackpots and do not move the act on, and no
cue is called or taken until it ends, so the scenery never changes with
two balls about by the rules' own doing. Lines worked in the meantime count, and
STANDBY comes as soon as it is over. It ends when `ctx.liveBalls()` says one.
**With one ball** (the simulators, where that call is missing) it is a 25 s
double-scoring spell on a timer, and every part of it still works.

### 3.8 SIGN IN (skill shot)

The book at the stage door. A plunge that only just reaches it, 0.75 m/s or
less, pays 15,000, one C-U-E letter and 500 in seats, once per ball. The first
time the ball reaches the book decides it. The ball rolls back and the player
plunges again for the entrance they want.

### 3.9 THE GET OUT (wizard)

What a crew does after the last night: everything comes down and goes on the
lorry. Lit by the third curtain, started at the desk. ×2 throughout, the iron
down throughout, the ghost light relit at the start.

| Standing | Strike it with | Pays | Then |
|---|---|---|---|
| Ballroom (flies in while the ball is in the desk) | 1 waltz turn | 25,000 | the wood |
| Wood | 1 hollow tree | 35,000 | the hall |
| Hall | 1 stairs, or 2 knocks | 50,000 | the bare stage |
| Bare stage | 1 touch of the ghost light | **100,000, LOCK UP** | goodnight |

45 s on the clock, 10 s more for each strike, never above 60. The clock stops
during a change and while the ball is held. Locking up lights every seat and
ends the mode at once; running out flies everything out with no more than "THE
LORRY HAS GONE". Either way the play begins again at Act One, on the harder
numbers.

### 3.10 A ball in the way of a landing set

- **Every ordinary change happens with the ball in the desk**, 77 mm clear of
  the nearest piece of any set (the stair's outer rail), so a held ball can never
  delay one.
- **In THE GET OUT** sets change with the ball in play, but always at the
  moment of a known shot. All 57 main shots found by the fans were followed for
  the 1.6 s a change takes: the ball had fallen to y 890 or lower in every one,
  below the lowest piece of any set (y 678), and no piece would have had to
  wait.
- **Otherwise** the engine holds that one piece up until the ball has gone. In
  3D it appears when it lands. In 2D a set is one picture, so the piece is
  drawn as landed for that moment (§9).
- A rider on the stairs keeps the surface until it leaves. A ball caught in
  the hollow tree goes on to the star trap even if the wood has gone.
- Free the old set first, land the new one after: the bare stage between them
  is a state in its own right, and it is trap free.

### 3.11 What is lit, and the live status line

`dmdStatus`: letters with the unlit ones small, then the one thing to do next:
`CuE LINES 1/2`, `CuE HIT THE DESK`, `CUE STAIRS 0/1`, `CUE TREE 1/2`, `CUE
TURNS 2/3`. `dmdMode` carries DOUBLE ACT (label JACKPOT), THE GET OUT (label
STRIKE) and DRY. `statusReport` pages: the show, the house, the company, the
desk.

Lamps: `standby` (78,905) red, `go` (78,935) green, both in the apron under
the rake; `ghost` (315,880); `iron` (497,690); `line-1` (431,350), `line-2`
(431,480), `line-3` (134,440); `desk` (105,612); `lap-l` (92,290), `lap-r`
(542,420); `double-1` (357,706), `double-2` (385,717), `double-3` (413,706)
under the star trap; `tier-2` to `tier-6` in a row at y 984, x 422 to 510.

An arrow on the floor points at every shot that is wanted now: red for the
desk, green for everything else. STANDBY, HIT THE PROMPT DESK is written large
across the stage while the red lamp is lit, and GO in green while the set
comes in.

**With no sound** everything above is still told twice: cue lamps and the
display for every cue, spike marks for every change, blinking for the iron, a
lamp for the save. Sound only ever repeats it.

### 3.12 `rules.json`, first values

```json
{
  "points": { "bumper": 100, "sling": 50, "rollover": 500, "spinnerTick": 100,
              "target": 500, "bankComplete": 5000, "orbit": 2500 },
  "bonusUnits": { "rollover": 500, "target": 250, "spinnerTick": 10 },
  "crossover": { "windowS": 10, "maxStep": 3, "intervalS": 20, "intervalFactor": 2 },
  "cue": { "points": 5000, "maxMultiplier": 6 },
  "show": { "changeS": 1.6, "cueHoldS": 3.2, "onCueS": 8, "onCueFactor": 2,
            "linesNeeded": [0, 1, 2], "linesNeededAgain": [1, 2, 3],
            "shotsNeeded": [1, 2, 3], "shotsNeededAgain": [2, 3, 4],
            "goPoints": 5000, "shotPoints": [10000, 7500, 5000], "actBonus": [25000, 35000, 50000],
            "knockPoints": 1000, "knocksPerGuest": 3, "watchingPoints": 5000,
            "changePartners": 10000, "shotUnits": 500 },
  "ghostLight": { "relightHits": 5 },
  "iron": { "ballStartS": 12, "goS": 12, "cueS": 12, "warnS": 3 },
  "desk": { "holdS": 2.0, "bonusUnit": 500,
            "rungs": [ { "name": "THE HALF", "points": 5000 }, { "name": "THE QUARTER", "points": 10000 },
                       { "name": "THE FIVE", "points": 15000 }, { "name": "BEGINNERS", "points": 25000 } ] },
  "dry": { "introS": 1.8, "prompts": 4, "promptS": 3.2, "answerS": 0.7, "promptValue": 10000, "perfect": 20000 },
  "doubleAct": { "lapsNeeded": 3, "lapsAtStart": 1, "capS": 60, "oneBallS": 25, "balls": 1,
                 "lampS": 10, "scoreFactor": 2,
                 "jackpot": 15000, "jackpotStep": 5000, "maxJackpot": 50000,
                 "jackpotsForCall": 3, "curtainCall": 50000 },
  "getOut": { "startS": 45, "strikeS": 10, "maxS": 60, "scoreFactor": 2, "knocksToStrike": 2,
              "strikes": [25000, 35000, 50000], "lockUp": 100000 },
  "stageDoor": { "openS": 0.7 },
  "skill": { "maxSpeed": 0.75, "points": 15000, "bonusUnit": 500 }
}
```

## 4. Palette and style

**Field:** the plain `--field-900/800/700` and `--steel-500/300` rails. A stage
is a black box, so this table needs no field variant of its own.

**One new pair: running blue, `--blue-400` #4f8cff and `--blue-600` #1f3fb8.**
Running lights are the dim blue lamps crews work by in the wings because the
audience cannot see them. Nothing in the palette does the job: cyan is greener,
ice almost white, violet is the anthology's signature and belongs to score.
It is nearest to violet of all the palette, so the two never share a shape: no violet
lamps, arrows or ramp glass on this table, only the score. Used for the wings, crossover arrows, the iron's edge, spike marks during a
change and anything the unseen crew does. Amend STYLE-GUIDE §2 first.

**Existing tokens:** the ghost light is `--bulb-200/400` and nothing else on
the table may use those two; cue lamps `--red-400` and `--green-400`; ropes and
counterweights `--brass-300/400/600`; the desk `--amber-400`.

**Painted hues** to settle at the art stage as `--paint-ghostlight-*`: velvet
crimson (house curtain, seats), stage black, board brown (the floor), running
blue, filament gold, hall plum, wood green, ballroom cream and gold. Each set
has its own family so the act can be told at a glance: hall plum and crimson,
wood deep green and bark, ballroom cream and candlelight.

**The picture.** Seen from the gods: a raked stage of long boards running up
the table, wings in blue shadow at each side, the back wall with its painted
number and ladder at the top. Around the bats, the edge of the stage, the pit
with its music stands, and the first empty rows. Sets are **honest scenery**:
flats with visible braces, canvas that does not quite meet, a tree that is
plainly plywood from the side. The beauty is in the light on it.

**Parts** (`art-part-*`): `set-bare`, `set-hall`, `set-wood`, `set-ballroom`,
which follow the scenery; `hall-stairs` (`set: "hall"`, `over: "ramp"`); `spikes-hall`, `-wood`, `-ballroom` (`alpha` 0.12 at
rest, 1 in a change); `line-1` to `-3`, a counterweight that runs up its rail
(`dy`) as its line is worked; `trap`, the star trap's lid (`angle`); `pit`, the
PIT SAVE sign, there while the lamp burns; `house`, rows of seats that tip down
(`level` from 0 at ×1 to 1 at ×6); `sign-standby` and `sign-go`; `aim-*`, the
arrows; `ghost-lamp` and `lamp-out`, `wood-eyes`, which lie on top of the
bumpers. A `curtain` part was left out: it would hide the set that is flying.

**Light** (`darkness`, eased over 0.6 s in `update`): bare 0.35, hall 0.15,
wood 0.4, ballroom 0, during a change 0.55, THE GET OUT 0.5. The pool round
the ball is the follow spot: whoever is up there never loses it. Flat grey art
could not be read at the 0.7 and 0.85 first written here; the painted wood may
go darker if its eyes, arrows and labels still read.

**Backglass:** the back of the actor's view: an empty auditorium, rows going up
into the dark, one small lamp in the foreground and one seat already down.

## 5. The display

Book `scenes/ghostlight.ts`, sheet `design/dmd-scenes/ghostlight.svg`. A small
figure runs through it: **the understudy**, a round head and a suitcase.

| Key | Scene |
|---|---|
| `title` | dark stage, lamp, a seat in front tips down by itself, then the title |
| `standby` | a cue lamp, large and red. STANDBY |
| `go-hall`, `go-wood`, `go-ballroom` | the lamp turns green; ropes run; the set drops in with a bounce. In the wood, the owl is late and is lowered in |
| `curtain` | tabs close; a foot sticks out; it is pulled in |
| `on-cue` | the prompter ticks the book without looking up |
| `interval` | an ice cream tub, by itself, going along a row |
| `stairs` | the understudy climbs, and is announced by the wrong name each time |
| `door` | knock, knock, knock |
| `hollow` | the figure goes into a tree and pops up through the floor, still holding the suitcase |
| `watching` | three pairs of eyes, one blink each, then they look at one another |
| `waltz`, `partners` | the figure waltzes with a hat stand; then the other way round |
| `lap` | running bent double behind the cloth, its shadow plain on it |
| `call` | a tannoy: THIS IS YOUR HALF HOUR CALL. The corridor is empty |
| `dry`, `dry-right`, `dry-wrong` | the verse, the two words; a nod; a cough from the stalls |
| `double` | the figure comes on twice, from both sides, and each waves the other off |
| `jackpot`, `curtain-call` | flowers; then far too many flowers |
| `pit-save` | the lamp goes out, a clatter in the pit, the star trap flies open |
| `relit` | a hand in a fingerless glove changes the bulb |
| `iron` | SAFETY CURTAIN, slow and dignified |
| `tier` | another level of seats tips down, row by row |
| `signin` | a name written in the book; every other name is the same |
| `getout`, `strike`, `lorry` | sets carried past at a run; each goes into the lorry; the lorry leaves without the last one |
| `lockup` | the lamp, alone. The figure puts on a coat, looks back, and bows to it. The lamp dips. GOODNIGHT |

`lockup` is the picture the table is for. Give it six seconds.

Attract tips: RED LAMP LIT? HIT THE PROMPT DESK / HOLD RIGHT TO CATCH A FULL
PLUNGE / THE LAMP SAVES ONE LOST BALL / LAP THE CROSSOVER FOR TWO BALLS.

## 6. Sound

**Song: "One Lamp Left Burning", A flat major, a lilting 6/8 at about 76
beats.** No other table is in A flat, and no other is in 6/8 at this pace. 6/8
because the same bars can be counted as a march in two for the hall and a
waltz for the ballroom. It is a rehearsal song: a worn upright piano in a big
empty room.

| State | What plays |
|---|---|
| attract | the piano, alone, the tune with one finger and long gaps, the room's own air round it |
| ready | the last chord held, a seat tipping somewhere |
| main | the same tune properly. **The pit band arrives one player at a time**, by `intensity`: 0 piano and brushes on the bare stage before Act One, 0.3 adds pizzicato and bass after the first curtain, 0.6 clarinet-like `melodica` and vibes after the second, 0.9 strings after the third |
| mode (DRY) | a held tremolo and a ticking clock |
| multiball | the overture, full band, too fast |
| wizard | the play's tunes in reverse order, hall last, each losing players as its set is struck, until LOCK UP is the piano alone |
| over | the first four bars, and the lid closes |
| initials | brushes and bass |

Instruments from the bank: `pianola` softened, or one new **rehearsal piano**
(slightly out of tune, felt worn); `upright`, `pizz`, `strings`, `vibes`,
`melodica`, `snareRoll` for changes. One new mechanical sound is worth having:
**rope through a wooden block**, a run of soft knocks that speeds up and stops.

Effects with character: a scene change is rope, rush of canvas, boom of wood on
boards, in that order; drop target, a cleat and a falling sandbag; bumpers, in
the wood a hoot, a bark and a thump, on the bare stage a filament ping; sling,
a stage brace; spinner, the canvas drum of a wind machine; desk, a cue light's
click and pages; stage door, a heavy latch; drain, one seat tipping back up;
iron, a slow motor and a thud; star trap, spring and lid. **No voices, no
applause until LOCK UP**, and then one pair of hands.

## 7. Engine seams

**From the plan**

- **Scenery:** `scenery: { sets: ["bare","hall","wood","ballroom"], initial:
  "bare", changeS: 1.6 }`; `scene()` returns the set that should be standing,
  and changes at the instant of GO, CURTAIN or a strike. `BumperDef.set` on all
  four bumpers. No sling, target or scoop belongs to a set.
- **Parts and `darkness`** as in §4. No gravity, belts or notes.

**Existing:** diverters (`stagedoor`, opened for 0.7 s by
`sensor-lane-stagedoor`, and `iron`), subways (`pit`, `hollow`), one kicker
with `holdScoop`, `addBalls` with a place and a speed, one climbing surface,
the spinner, `onSkillShot`, lane sensors on the bus.

**From "Additions agreed 2027-01-02" in the plan:** `ctx.liveBalls()` for the end
of DOUBLE ACT, and the clear spot that `addBalls` waits for (the star trap may have a
ball in it).

**Settled, nothing to build:**

- *The third bat* was first drawn on the left and needed a new switch. On the
  right it is the standard `flippers.upper` with `side: "right"`, keys, touch zone and
  scripts included.
- *Captive balls and a landing set.* The desk is 77 mm clear of every piece, so a held ball
  delays nothing. Run on the new engine: 191 changes with the ball in the
  desk over 40 runs of 600 s, and 8,520 at blind moments (every 3 s and every 7 s) over
  60 more: no ball stuck.
- *Draw order of the stairs.* A `PartDef` may say `set: "hall"` and `over: "ramp"`
  (over a ground ball, under a rider). So the hall is two parts: `set-hall` and `hall-stairs`.
- *Lamps, drop targets and scoops cannot belong to a set.* This design does
  not need them to. Lamps are handled in `lamp()`.
- *`gridcheck`* takes its list of states from the scenery and the blades by itself.

## 8. Build order, what to measure, what to cut

**For the builder**, in
`/tmp/claude-0/s/302144548135/scratchpad/new4/ghostlight/` (a scratch folder:
copy out what is wanted): `layout.mjs` (every coordinate, once; it turns over
`layout.right.mjs`, the first drawing with the plunger on the right),
`playfield-grey.svg` (the grey master), `sketch.svg` and `sketch.png` (the four
states to scale), and the scripts that measured this brief: `gaps.mjs`,
`grid.ts`, `shots.ts`, `launch.ts`, `exits.ts`, `strike.ts`, `soak.ts` (the last six were written for the
first drawing).

**Order**

1. The house and the bare stage: bats, third bat, stage
   door, pit and star trap, rake, desk. It has to be worth playing with nothing
   on it. Player's first look here.
2. Each set alone, by changing `initial`. Grid and soak each.
3. The change itself, then GO and CURTAIN, then the three acts.
4. C-U-E, calls, iron, DOUBLE ACT, DRY, SIGN IN, THE GET OUT.
5. The gate. Then art, display, song.

**Measured for this brief** (real physics, one state at a time, pit save lit at
each ball's start, random bats, 600 s a run):

| State | Runs | Drains, iron up | Drains, iron down | Seconds a ball | Main shot per 600 s | Desk | Stuck |
|---|---|---|---|---|---|---|---|
| Bare | 6 | 45 to 52 | 40 to 48 | 9.3 to 13.2 | laps 7.3, lamp 22 | 3.8 | 0 |
| Hall | 6 | 50 to 53 | 42 to 46 | 9.3 to 12.4 | stairs 3.3, door 19 | 5.2 | 0 |
| Wood | 6 | 44 to 51 | 43 to 46 | 9.6 to 12.2 | tree 8.7, eyes 64 | 3.2 | 0 |
| Ballroom | 6 | 45 to 51 | 39 to 50 | 10.0 to 12.3 | waltz 15.3 | 5.3 | 0 |

Four existing tables, one run each through a copy of the repository's own soak,
gave 46 to 56 drains and 7.3 to 9.7 s a ball. **Without the pit save this table
drains 70 to 78 times in 600 s** (six runs, made just before the last small
corrections to the walls), so the save at the start of each ball is part of the
balance and not a bonus.

Trap grid, balls at rest every 15 mm, in the bare stage and all three sets, on
three grids, with the blades shut and up, open and up, and shut and down (door
open with the iron down was not run). On two of them, nothing was left. On the
third (moved 7 and 4 mm) 4 to 70 balls were left, every one exactly on top of a
rounded end, a trunk, a bumper or the guide wall (§2.6). The stage with nothing
standing at all was run on one grid only, and was clean.

**Measured again after the mirroring,** on a copy of the new engine with its own
`gridcheck` and a soak of the same kind, with stand-in rules:

- `gridcheck`, 15 mm: **nothing trapped** in any of 20 states (each set and the bare
  stage, door shut and open, iron up and down).
- Random bats, 15 runs of 600 s a state: bare 46.7 drains, hall 50.1, wood 46.8,
  ballroom 47.8, none stuck. The nine existing tables gave 44 to 56 the same way.
- The change: see §7. Two balls for 120 s in each state, ten runs each, and three balls with
  the scenery changing every 7 s: no jam, none off the table.
- A robot with fair timing loses 21 to 23 balls in 600 s of play in every state.
  The existing nine lose it 20 to 44. So this is one of the kinder tables.

**Measured again in the real game:** §9.

**Not proven.** No person has played it: whether one button for two bats feels
clever or clumsy is the first question for the player. The pace of the show is
known only for robots.

**Watch**

- Nearly all losses are down the middle. If that feels cheap, first turn the
  sling down, then move the sling up 10 mm. Do not add a centre post: that is
  Moondial's.
- The C-U-E lanes are fed only by the plunge, a third bat shot and luck: 7 to 15
  lane hits in 600 s of random play. If the house never fills, widen the lanes'
  catch before lowering what a tier needs.
- The stairs are the hardest main shot and only the right bat has them. One is
  enough for the act, and three knocks stand in for it. Leave the stair's width alone.
- Line 3 is a third bat or luck shot, 10 flips in 64. C-U-E covers for it.
- In the hall 20 of the left bat's 64 flips pass to the third bat and 14 hit
  nothing that scores. Fine if the pass is understood, dull if not: the display
  tip matters.
- An extra ball cannot follow a plunged one through the stage door: while an
  extra is in play a lost first ball is never served again from the plunger, the
  extra takes its place.

**Cut line**, first to go first: the two-part draw order (let the stairs draw
under everything); `curtain` and `house` parts; six of the twelve prompts;
CURTAIN CALL; CHANGE PARTNERS and ALL THREE WATCHING; darkness, except in the
wood. **Never cut:** three sets and the bare stage, the change with the ball in
the desk, spike marks, the third bat, and the lamp as the last shot.

## 9. Build record

Grey version, 2027-01-02. The physics is this brief's drawing, to the
millimetre: no wall, sensor or piece of scenery had to move. Two sensors were
added, `over` and `waltz-top`.

**Measured with the real rules**

- `soak`, 60 seeds of 600 s: 0 stuck, 0 off the table, 34 to 50 drains, 43.0 on
  average. The low end of the family; 25 of the 60 are under 43. It was 43.8
  before DOUBLE ACT lit the lamp.
- `gridcheck`: 20 states, 33,246 balls at 15 mm and 151,220 at 7 mm, nothing
  trapped.
- `crowd`, ten runs of 75 s each: two balls and three balls, no jam, none off
  the table, never pressed more than 0.8 mm into each other.
- Every main shot from the bats of §2.5, out of 64 flips a bat. Bare: desk from
  the right 13; crossover from right, third and left 11, 9 and 3; line 1 and 2
  from the left 12 and 6; line 3 from the third 10, C-U-E 12, the lamp 20. Hall:
  stairs from the right 6, the door from left and third 16 and 12. Wood: the
  tree from third, left and right 15, 5 and 3. Ballroom: a full turn from
  third, right and left 23, 10 and 5. The desk from the right bat makes 13 to 15
  in every set.

Three-ball games on the first rules, 15 runs of 600 s for each robot:

| | Random bats | Flips when a ball is near, with imperfect timing |
|---|---|---|
| Seconds a ball | 13.2 | 52.6 |
| Games that saw a set fly in | 27% | 92% |
| One curtain or more | 1 game of 220 | 82% |
| Two / three or more | none | 41% / 14% |
| Median score | 17,980 | 212,070 |
| Best | 84,080 | 2,487,840 |

The second robot loses 11 to 12 balls in 600 s here, and 10 on Moondial, 16 on
The Night Mail, 17 on Thunderhead, 24 on Midnight Midway and 26 on
Glasshouse: one of the kind tables, as §8 expected.

**The plunge**, the same on the bare stage and in the ballroom, which were the
two swept: under 1.10 m/s it falls short of the book; 1.10 to 1.30 signs it
(0.30 to 0.73 m/s there) and comes back; 1.35 to 1.50 falls through the door
down the desk side; 1.55 to 1.60 reaches C-U-E; 1.65 and more lands on the
third bat. In every set a full plunge lies still on the third bat while right
is held.

**From a ball caught there,** let go and flipped again: after 0.50 to 0.55 s
C-U-E, 0.57 to 0.65 the lamp, 0.66 to 0.69 the crossover, and in the
ballroom eight of 23 timings are a full turn. So the catch is a real way to
aim, and the window for each shot is 25 to 80 ms.

**What changed, and why**

- **The lamp is relit whenever a ball is served**, not when the last one ends.
  With the second, a ball given back by the saver had no pit save, and the
  simulator, which never ends a ball, drained 66 to 84 times in 600 s.
- **The iron's first 12 s run from the stage door.** From the serve they were
  spent while the ball lay on the plunger.
- **DRY is slower** (3.2 s a prompt, not 2.8, and a longer opening). Without a
  picture each rhyme takes two screens of words.
- **DOUBLE ACT and DRY only start with one ball in play.** DRY holds the ball in
  the desk, and a second ball would run loose while the player reads.
- **GO pays 5,000.** Without it a first ball that did the one thing asked of it
  could end on a score of 0.
- **The five lamps of the sets went.** Lamps cannot belong to a set, so those of
  the absent sets stood about as dead lenses on every other. One shared by all
  three was tried: it did nothing on the bare stage and lay on the words FRONT
  DOOR. The arrows say which shot is meant.
- **Arrows, STANDBY and GO on the floor** are new. Lamps alone did not tell a
  stranger what to shoot.
- **Darkness** came down (§4).
- **The tip ANY ROPE READIES ACT ONE** was untrue, as ACT ONE needs no rope.
- **The display** shows words through the shared scenes `award`, `jackpot`,
  `skill` and `saved`. The keys of §5 come with its book. Where an award has a
  value and a second line, they are two screens.

**Played again, and corrected**

Each of these has a test that failed first.

- **Laps and turns go by the way taken, not by time.** In 5,000 s of play in the
  ballroom, the time rule let through 537 turns, and 99 of them had never been
  round the bandstand: a ball came out of one side and was flipped up the other
  within 1.5 s. It missed 32 true ones that took longer. On the bare stage 118
  of its 360 laps had not gone over the top, and 23 that had were too slow.
  Hence the two new sensors.
- **Two balls no longer spoil each other's** laps and climbs.
- **Ropes.** One that fell while the table was tilted, or was still down when a
  new game began, was asked for though it was not there. All three together
  paid 5,000 and did not say so.
- **A tilt in DRY** left the ball in the desk for up to 17 s with dead bats.
- **STANDBY could come on in DOUBLE ACT,** when the desk would not take it. And
  after its 60 s, with two balls still out, the desk offered what it would not
  start.
- **DOUBLE ACT was too short and too rare:** 6.3 s at the median for a robot that
  aims, and in 15% of the games of one that does not. The lamp it lights, the
  balls it gives back and the lap a game starts with made that 18 s, and 33%. With
  15 steady seconds instead of 10 the jackpot was 24% of a fair robot's score.
- **The pit carries one ball at a time.** With two in it at once the second was
  lost though the sign said PIT SAVE. In DOUBLE ACT's steady seconds it is now
  given back.
- **ON CUE** could be earned, but nothing showed that time was running.

Three-ball games on the rules as they are, with a real second ball in DOUBLE
ACT. All three flip only when a ball is near. The first does not aim and misses
one ball in four; the others aim at what is lit, and miss one in five and one
in twenty:

| | No aim, 60 games | Fair, 80 games | Good, 20 games |
|---|---|---|---|
| Seconds a ball | 26 | 30 | 87 |
| Saw a set fly in | 95%, after 14 s | 95%, after 14 s | 100% |
| One curtain / two / three | 55% / 8% / 0 | 76% / 6% / 0 | 100% / 80% / 55% |
| DOUBLE ACT | 33% | 34% | 80% |
| Locked up | 0 | 0 | 45% |
| Median score | 93,210 | 120,000 | 1,519,350 |
| Best | 771,720 | 916,820 | 2,465,500 |
| Most of the score from | ON CUE 16%, JACKPOT 14% | JACKPOT 16%, ON CUE 14% | JACKPOT 21%, STRUCK 12% |

So nothing outweighs the rest. They know nothing of catching a ball, so a
person who does should see more.

**Engine:** two small things in `Game`. The attract show pulsed the bumpers of
sets that were not standing. And if the last ball drained while another was
still on its way in, that one came up, vanished half a second later and the
turn was over; now it plays on.

**Known and left**

- A piece that waits for the ball under it is drawn as landed in 2D (§3.10).
  It can only happen in THE GET OUT, and for a moment.
- `newGameSuite` in `simcheck` starts each table's video mode from its first
  scoop shot. Here that shot is always GO, so DRY has the same tests in
  `scripts/suites/ghostlight.ts` instead.
