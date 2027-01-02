# Summit — Table 8 design brief

**Status: v1 built (2026-07-17).** Table id: `summit`. Engine milestone
**M15 shipped with it**: `flippers.upper.z` — a height band on the upper
flipper's fixtures, gated by the existing per-contact z-gate
(entcheck-proven: the terrace bat blocks a platform ball and ignores
ground traffic rolling beneath). Deltas from the concept, found during
clearance-solving and simcheck:

- **The terrace sits at h 34** (not the concept's 30): rails follow the
  local surface height and RAIL_BOTTOM is 1 mm, so a 30 mm deck's rails
  graze a 27 mm ball at ground — 34 is the aerial run's proven straddle
  height, reused.
- **The cable car is the M12 Lift UNCHANGED.** The concept asked for a
  "grounded release" engine variant; unnecessary — the lift releases
  airborne 10 mm over the deck and the M11 ballistic landing puts the
  ball on the platform (simcheck traces the full ride: dock capture →
  carry to z 44 → land at z 34 → roll south across the instrument pads).
- **The platform's exits took the mallet's lessons:** the bat's base
  seals into the west rail (the 12 mm pattern); dribblers leave through
  a 19° SE gutter (a flat south rail would rest balls the tip can't
  reach); THE LAUNCH is the flip out the east opening ABOVE the gutter
  line — the leave event's y coordinate splits launch from dribble.
- **Ground traffic passes under the platform**: the launch sweep runs
  beneath the east shoulder (suite-asserted at z 0.0 mm through the
  whole orbit), lanes feed under the north rail, and the z-banded
  instrument pads never read a ground ball.
- **LAST CAR UP ships with virtual locks** (the brief's own cut line):
  lockBall needs a holding kicker and the lift carries instead — lit
  rides bank as counters, the multiball serves extras.
- Suite: 23 summit checks green; soak 1/2/3/7 = 0 stuck; the car sees
  2 random-soak rides/600 s (the coaster/aerial class — an aimed shot by
  design), the bothy 4 captures. WATCH ITEM (the Small Hours lane
  lesson): P-E-A-K completions run 0/600 s in random soak — the lanes
  feed from below only. If real play shows the forecast ladder stalling,
  the proven crest-window pattern applies, but here it must thread
  between the launch sweep and the terrace's north rail — open flank
  mouths over lanes 1/2 (left of the platform) first.
- **HOLD THE CABLE** (DMD pass, 2026-07-17): the video mode, lit by THE
  LOG and played on the next bothy capture (`rules.cable`).

See `docs/plans/table-differentiation-plan.md` for the plan context.

**Premise:** the last cable car of the night, up to the weather station
on the summit. The valley and its lights far below, the aurora starting
over the ridge, instruments to read before the log closes at dawn. The
tall scrolling playfield is the mountain itself: the valley station at
the flippers, the cable climbing the mid-field, and at the top — **the
Terrace**, the station platform, where the ball *stays and plays* thirty
millimetres above everything else. Eighth panel of the anthology: the
Night Mail crosses the dark country below this mountain; from the
Terrace you can see its lamp moving on the plain.

Register: **cold, thin, vast** — wind in cables, creaking ironwork,
enormous quiet. The lineup's most spacious table; where the Sump is
enclosed and Glasshouse is humid, Summit is all sky.

## 0. IP note (read first)

- **No close DICE neighbour.** No mountain/alpine table in Pinball
  Dreams or Pinball Fantasies (Stones N Bones is a graveyard, not a
  landscape table; no shared register).
- Real-machine check: mountain themes exist historically (Gottlieb had
  alpine-flavoured EMs) but no known machine named "Summit"; the
  weather-station fiction, cable-car mechanics and aurora are ours. No
  real mountain, resort, or railway name; the peak is invented.
- The aurora must stay *meteorological*, not mystical — this is a
  science-station table, the anthology's high-altitude sibling of the
  Moondial's observatory, and the two must not blur: Moondial watches
  the sky through glass and brass; Summit *stands in the weather*. No
  telescopes, no zodiac, no eclipse language up here.

## 1. Height (M11 strata) — the point of the table

| Stratum | render hint | Fiction | Holds |
|---|---|---|---|
| The Terrace | `1` | the summit platform | a PLAYABLE flat surface: upper flipper, instrument sensors, the drop edge |
| The mountain | `0` | the slopes and the valley station | everything conventional |
| The gallery | `-1` | the service tunnel through the rock | one subway |

Every previous z-stratum is a *transit* — rails the ball rides through.
The Terrace is a *place*: a flat M11 surface (constant h = 30 mm) the
ball lands on, rolls across, gets flipped around on, and eventually
leaves — over an open edge, ballistically, like everything M11 taught
us. That one idea is the whole table.

## 2. Layout

Envelope: lineup standard (0.575 × 1.05, right plunger — after two
envelope-breaking tables, Summit differentiates *vertically*).

```
   ╭──────────────────────────────╮ ╮
   │ ╔═ THE TERRACE (h 30) ══════╗│ │ plunger
   │ ║ instruments ◇ ◇ ◇         ║│ │ lane
   │ ║   upper flipper ▷   OPEN  ║│ │ (the
   │ ║        EDGE ──────► drop  ║│ │ service
   │ ╚═══════════╗ (ballistic to ║│ │ stair)
   │  P-E-A-K    ║  the lanes)   ║│◄╯
   │  rollovers  ║               ║│
   │   CABLE CAR ║ (Lift: the    ║│
   │    ● ● ●    ║  only way up) ║│
   │  (cairn     ║               ║│
   │   bumpers)  ▲               ║│
   │ CORNICE ▯  car dock         ║│
   │ (drop   ▯     ⊙ THE BOTHY   ║│
   │  bank)  ▯       (scoop)     ║│
   │ ◁ sling            sling ▷  ║│
   │ inlane               inlane ║│
 WINDBREAK outlane      outlane ┆┆│ ← right outlane: the
   │  │                       │ ┆┆│   GALLERY subway (−1),
   ╰──┴──────── drain ────────┴──╯    to the plunger lane
```

Zone by zone:

- **The ridge (y ≈ 0–150).** Full orbit — **the Ridge Run**, wind
  tearing along the summit line — with the spinner as the **anemometer**
  in the *left* orbit lane. Four **P-E-A-K** rollovers.
- **THE TERRACE (top third, right of the orbit — the playable
  platform).** Flat at h 30 mm, walled on three sides, **open on the
  down-table edge**. On it: the **upper flipper** (the engine feature —
  a flipper whose contacts gate at platform height), three **instrument
  sensors** (BAROMETER / THERMOMETER / ANEMOMETER — rollover-style
  pads), and nothing else. The ball arrives by cable car, gets one or
  several flips across the instruments, and sooner or later runs off
  the open edge — a real ballistic drop into the P-E-A-K lanes or the
  ridge channel below (the Midway striker/incline "happy accident",
  finally designed on purpose). There is no way to die up there: the
  worst outcome is an unread instrument.
- **THE CABLE CAR (mid-field — the Lift, re-themed).** The only way up.
  A right-flipper shot into the car dock; the car carries the ball up
  the cable and releases it AT PLATFORM HEIGHT onto the Terrace (the
  Lift's transit-to-height machinery as-is, with the release grounded
  onto the surface rather than airborne). Lit rides ride free; unlit
  rides cost a timer (§3).
- **The cairn bumpers (3, mid-left).** Stacked-stone waymarkers.
- **THE CORNICE (left wall, 3 drop targets).** Overhanging snow slab,
  right-flipper cross shot. Completing it triggers the **AVALANCHE**
  hazard-reward (§3).
- **THE BOTHY (scoop, lower-centre-left, ejects LEFT).** The refuge
  hut: award ladder, mode start, and the wizard start.
- **The gutters.** Standard trapezoid; left outlane **WINDBREAK**
  kickback; right outlane the **GALLERY** subway (through the rock to
  the plunger lane — the chicken-exit pattern).

**Flipper roles:** right flipper owns the cable car dock and the
Cornice; left flipper owns the Bothy return and the Ridge Run entry.
**The upper flipper owns the sky**: on the Terrace it bats across the
instruments and — the marquee shot — can fire the ball off the open
edge *at speed*, clearing the lanes entirely and re-entering the ridge
channel: **THE LAUNCH**, the lineup's only flipper shot taken from
altitude.

## 3. Rules skeleton

- **Log entries (bonus units):** switches write the station log;
  end-of-ball bonus = entries × FORECAST multiplier.
- **P-E-A-K lanes:** completion lights a free cable-car ride and steps
  the WINDBREAK. Lane change + persistent letters.
- **THE INSTRUMENTS:** each Terrace visit, instruments the ball rolls
  are READ. All three read (across any number of rides) = a **FORECAST**
  — the bonus-X step (2×→6×) and the aurora ladder advances. Instruments
  reset per forecast, not per ball.
- **THE LAUNCH:** leaving the Terrace via the upper-flipper power shot
  into the ridge channel scores big and counts as a Ridge Run combo
  step; dribbling off the edge is safe but scores nothing. Risk is
  time, not death — the Terrace is the lineup's only *sanctuary*
  paid for in main-field opportunity cost.
- **Ridge Run combo:** repeat orbits step it; anemometer spins score
  per step and accumulate **WIND** — at `galeSpins`, the cable car
  closes for `galeS` (too windy to ride — the table's own hazard: the
  wind you farmed for points takes your best shot away).
- **THE CORNICE / AVALANCHE:** bank completion drops the cornice —
  `avalancheS` of ×2 scoring everywhere *below* the Terrace while the
  snow runs; balls on the Terrace during it are above the danger and
  bank a **SNOW JACKPOT** when they come down. Reward shaped like a
  hazard; nothing actually punishes.
- **Bothy ladder (wrapping):** `SHELTER → BREW → RESUPPLY → THE LOG` —
  top rung spots an instrument and lights the Gallery.
- **LAST CAR UP (multiball):** `carsRequired` lit cable-car rides bank
  physical locks **in the car dock berths** (lockBall — the parked
  gondolas visible mid-field); full dock = 3-ball, jackpots on the
  cable car and the Launch; a Launch during multiball = **SUMMIT
  JACKPOT** (double).
- **THE AURORA (wizard):** three FORECASTs + one LAST CAR UP + one
  SUMMIT JACKPOT → the Bothy lights. 30 s: the sky goes green-white,
  all scores ×2, the cable car runs continuously (instant re-rides),
  every instrument re-reads. The log closes at dawn.

## 4. Palette & style (style-guide amendment shipped with this table)

Feature colour: **aurora ice** — a NEW neon pair (`--ice-400/600`), a
glacial pale blue-white. Discipline vs the abyss cyan (nearest claimed
family): ice is *paler and colder* — near-white with a blue cast, where
cyan is saturated tropical water; if a specimen reads as Tidebreaker,
whiten ice, never saturate it. Ice is sky and snow light only (aurora
sheets, cornice glow, breath) — never signage, never water.

**Alpine field variant** (`--alpine-700/800/900`, walls `-500/300`):
granite and old snow under moonlight — the lineup's *lightest* field
(a blue-grey, still comfortably dark, but the only table where the
ground itself faintly glows). ≤10% neon discipline holds; brightness is
the aurora, the station windows, and the valley lights at the very
bottom of the art.

Art gradient down the table: the aurora and the summit pylon → the
cable spans and the Terrace ironwork → scree, cairns and the cornice
slab mid-field → the valley station, its lamps, and the tiny lit thread
of the Night Mail crossing the plain at the slings. Same moon, small
and hard in a thin sky.

## 5. Display

Redrawn on 2027-01-02 for the 16-level display: the sheet is
`design/dmd-scenes/summit.svg`, the scenes are
`src/render/dmd/scenes/summit.ts`, and every event the rules report has a
picture of its own. The last car is the star: in close-up it swings on
its rope for a ride, a gale, the skill shot and the video mode, and three
of them climb towards the viewer for LAST CAR UP. P-E-A-K is four lamps
lit one by one behind the windows of the weather station, and then the
view draws back to the mountain (not pennants: Thunderhead has those).
Each instrument is read in close-up (needle, falling column, spinning
cups), and the third of a set shows its points on the FORECAST, beside
the new bonus multiplier. The cornice cracks and buries the panel, THE
LAUNCH is a ski jump into the night sky, and the aurora is a set of
folding curtains worked out dot by dot. Behind the score the car creeps
up to the peak; AVALANCHE, LAST CAR UP and THE AURORA each change that
view. HOLD THE CABLE opens with a card on which a small car is blown out
and batted back, then lights the bat to press, with a bar that runs down,
for exactly as long as the rules would take the answer. Its result is a
gloved hand shut round the rope, which has one strand for each gust held.
Awards due at the same moment play one after the other.

## 6. Audio direction

ChipMusic brief: **~76 BPM, straight, wide** — the lineup's slowest and
most open song: "Thin Air". Long pedal bass notes, a lead that moves in
whole phrases with real silence between them, fifths and fourths (cold
intervals); the chorus is the cable car moving — a steady climbing
arpeggio under the lead; the breather is wind alone (filtered noise
swell, no pitch). LAST CAR UP doubles the tempo feel without changing
BPM (subdivision, not speed); THE AURORA is the one place the table
goes lush — added thirds, the only warm chord in the song. SFX: bumpers
= stone knocks, spinner = cup-whirr rising with combo, scoop = a door
unlatched against wind, cornice = a deep crump, cable car = motor hum +
cable sing, instrument reads = three distinct glass taps (a chord when
the forecast completes), launch = a whip of wind, kickback = a canvas
snap, tilt = a cable twanging.

**Built (2027-01-02): "Thin Air"**, B minor, 76 BPM, 72 bars before main
comes round (`src/audio/music/summit.ts`,
`src/audio/palettes/summit.ts`). Two tunes from the table's first chip
song carry everything: the CALL, a rising fifth on a mountain horn with
a rest before each reply, and the CABLE, a note a beat and then a long
one, over an arpeggio that gains one chord tone with every beat. The
breather keeps the wind and adds only a low string and the tick of the
cable, because wind by itself measured 20 dB under its neighbours, as if
the music had stopped. LAST CAR UP is the CABLE at the same tempo with
the grid twice as fine, THE AURORA is the CABLE in D major with the
choir, which plays nowhere else except faintly once the aurora is ready,
and the avalanche and the gust turn the CALL upside down. Two
instruments were added for it: `alphorn` and `ridgeWind`. The title
opens on one stroke of the station bell over a low string, with the bass
in from the third bar, because wind and vibes by themselves were so quiet
that they could be taken for broken sound. The effects follow the list
above; THE LAUNCH and the plunger share the whip of wind, and the
cornice's crump is the `bank` effect. They are ranked by what they are
worth: a glass tap or a letter sits below the hut's award, that below
P-E-A-K, THE LAUNCH and the forecast, and all of them below a jackpot.
The cups climb ten steps of the scale in a long spin and no further, or
they turn into a whistle.

## 7. Engine requirements & cut line

This table drives **M15** — teaching furniture to live at height:

1. **The z-banded flipper** — THE feature. The upper flipper's fixtures
   gate through the existing per-contact z-gate (`contactApplies`) with
   a `data-z`-style band at Terrace height, so it touches Terrace balls
   and ignores ground traffic passing beneath. Input/anchor/validation
   machinery for a third flipper exists since Midway; the *height* of
   its contacts is the new seam. Cut line: none — this is the table's
   reason to exist; if it slips, the table waits.
2. **The playable platform** — a flat constant-height M11 surface with
   walls (`data-surface` rails already follow local surface height) and
   an open ballistic edge (the ≥12 mm landing rule, long since proven).
   Expected to be authoring discipline, not engine work.
3. **Instrument sensors at height** — sensor z-bands (`data-z-min/max`)
   exist; the Terrace pads band at h 30. The resense-on-support-change
   pass already handles balls landing inside a zone.
4. **Cable car = Lift reuse** — one delta: release *grounded onto the
   surface* at hTo rather than airborne (`endTransitAirborne` has a
   grounded sibling or gains one — small, entcheck-verified).
5. **Dock locks = lockBall reuse**, berths beside the dock (the siding
   pattern verbatim).

**No new entities.** The one genuinely new engine behaviour is a moving
flipper fixture participating in the z-gate — entcheck grows a synthetic
platform-flipper case before any SVG is drawn.

## 8. Authoring order & verification

Theme brief → style-guide/token amendment (alpine field + aurora ice) →
M15 seam (flipper z-band + grounded lift release) behind entcheck →
playfield SVG → rules.json → defs + logic → DMD scenes → backglass →
registration → simcheck suite. Feature-rates make-or-break numbers:
**Terrace dwell time** (long enough to read instruments, short enough
that the sanctuary doesn't dominate scoring — the opportunity-cost
design only works if main-field points-per-second genuinely beat
Terrace idling), **Launch rate vs dribble-off rate** (the upper flipper
must earn its keep), and **cable-car ride rate** (an unreachable dock
is a dead table — the Sky Ride taught us the feed matters more than
the feature).

## Painted playfield (2027-01-01)

One faceted mountain fills the field, its lit face glacier blue and its
shaded face violet, under curtains of green and violet aurora. A red cable
car climbs from the valley station to the weather station beneath the
Terrace. Snow is always tinted blue so the silver ball stays visible.

The Terrace is a blue ice deck with red rails and three instrument dials.
The cable car dock is built as the valley station, the bothy scoop is its
firelit doorway, and the cornice curls over its targets. The bumpers stand
in cairns. The launch lane is a giant thermometer. Below, a tarn mirrors the
peak, and the Night Mail crosses the viaduct at the drain: the same night,
seen from above.

Palette: `--paint-summit-*` in `design/tokens.css`. Geometry is untouched: every
collision, sensor, anchor and height profile element is identical to the
previous master.

**Backglass (2027-01-01):** The last car, large and tilted in the foreground
with snow on its roof, climbing its rope to the lit station on a faceted peak,
aurora above and the village far below.
