# Thunderhead — Table 9 design brief

**Status: BUILT (2026-07-17) — the §7.1 gate is CLOSED: the player
signed off the stagger and commissioned the master art the same day.**
The grey-box prototype (see §9 for its build record) was dressed in
place: stratus field variant + storm yellow shipped to tokens.css and
STYLE-GUIDE §2, master playfield + backglass art shipped over the
soak-proven geometry UNCHANGED, `TableSpec.theme` carries the
yellow-400/600 accent, tagline "HOLDING STATION". The 140 BPM song from
the gate build stands as the mix.

**Original gate note (2026-07-16):**
Table id: `thunderhead`. This is the lineup's riskiest structural
experiment — **staggered flippers** graze the player-approved flipper
feel — so it sits behind a mandatory prototype gate (see §7 and
`docs/plans/table-differentiation-plan.md`). Written now so the idea is
banked at full strength; build it only after the retrofit pass and
tables 6–8 prove out.

**Premise:** a storm-watch airship holding station above a huge
offshore thunderhead, on the same clear night — the storm is *out at
sea, below and beyond*; the city's sky stays clean and the anthology's
moon rides above the envelope. The playfield is the ship: gondola and
instruments at the flippers, the gas envelope and rigging mid-field,
and the boiling cloud-top far below at the head of the table (the
scrolling field looks *down* past the bow into the storm). You score by
riding the weather without being eaten by it.

Register: **charged, humming, electric** — the anthology's one
loud-weather panel, kept offshore so the shared night survives.

## 0. IP note (read first)

- **No close DICE neighbour** (no storm/aviation table in Pinball
  Dreams or Pinball Fantasies; *Ignition* is a rocket launch — no
  shared imagery, and nothing here is a countdown or a launchpad).
- **Real-machine distance — the one to watch: Williams' *Whirlwind*.**
  A storm table whose signatures are spinning playfield discs, a
  cabinet fan, and tornado-over-farmland imagery. Keep hard distance:
  **no Disc entity on this table at all** (its chaos engine is magnets,
  which Whirlwind never had), no tornado — a marine thunderhead seen
  from above — no fans, no farmland, and no "wind alley" naming.
  *Cyclone*/*Hurricane* (the Williams trilogy kin) are coaster/carnival
  tables — Midway already keeps that distance and we inherit it.
- The airship is an invented vessel: no real airship names or liveries
  (nothing near historical Zeppelin marks), no real meteorological
  service branding. Name check: no known machine named "Thunderhead".

## 1. Height (M11 strata)

| Stratum | render hint | Fiction | Holds |
|---|---|---|---|
| The rigging | `1` | up the envelope's flank | one spine wireform |
| The deck | `0` | the gondola deck | everything conventional |
| The keel | `-1` | inside the hull | one subway |

## 2. Layout — what this table refuses to have

Envelope: lineup standard. The differentiation is *subtraction plus
asymmetry*:

- **ZERO pop bumpers.** The first (and only) bumperless table. The
  chaos engine is **two CHARGE CELLS** — Magnets (M12, the mail hook's
  machinery) mid-field where a bumper nest would sit. A charged cell
  *grabs* a passing ball, holds a beat, and **flings** it (capture →
  hold → fling, the proven cycle) in a rules-chosen direction. Bumper
  chaos is dumb and constant; magnet chaos is scarce, earned, and
  aimed — the table feels fundamentally different at the exact spot
  every other table feels the same.
- **STAGGERED FLIPPERS.** Left flipper high (y ≈ 0.92), right flipper
  low (y ≈ 0.96), the deck listing to starboard. Funnel walls, slings
  and inlanes re-derive around the stagger under the standard gap
  invariants — same `FLIPPER` hardware, same coils, but every cradle,
  pass and post transfer plays differently by hand. This is the risk
  item (§7).

```
   ╭──────────────────────────────╮ ╮
   │   G A L E  rollovers (4)     │ │ plunger
   │   (the cloud-top below       │ │ lane (the
   │    the bow — no bumpers)     │ │ mooring
   │  ⌁ CHARGE CELL   CELL ⌁      │ │ line)
   │    (magnets — the storm      │◄╯
   │     comes aboard when lit)   │
   │ ═ SPINE RUN (rigging, 1) ═   │
   │ BALLAST ▯      ⊙ THE NACELLE │
   │ (drop   ▯        (scoop)     │
   │  bank)  ▯   VANE spinner     │
   │  ◁ sling (high)              │
   │ inlane          sling ▷ (low)│
   │  │                  inlane   │
 STATIC                      │    │
 kickback outlane     outlane│    │ ← KEEL subway (−1)
   ╰──┴──────── drain ───────┴────╯
```

- **The cloud-top (y ≈ 0–150).** Full orbit — **the Circuit**, riding
  the storm's rim — four **G-A-L-E** rollovers; the **VANE** spinner
  sits mid-right across the nacelle approach.
- **THE CHARGE CELLS (2 magnets, upper-mid, where bumpers would be).**
  Dormant until charged (§3). A charged cell grabs any ground ball in
  range and flings it — toward the lit shot if the STORM ROUTE is
  running, otherwise outward (chaos with intent).
- **SPINE RUN (the rigging surface).** Left-flipper climb up the
  envelope's flank, airborne release over the cells — the safe way
  *past* the storm when both cells are hot.
- **BALLAST bank (left wall, 3 drop targets).** Dropping all three
  sheds ballast: the ship climbs — `ballastS` of ×2 scoring and both
  outlanes' saves lit (the whole table rides higher, briefly).
- **THE NACELLE (scoop, centre-right, ejects RIGHT).** Award ladder,
  video mode (LIGHTNING WATCH — call the strike quadrant, holdScoop
  pattern), wizard start.
- **The gutters.** Standard trapezoid re-derived around the stagger;
  left outlane **STATIC** kickback; right outlane **KEEL** subway to
  the plunger lane.

## 3. Rules skeleton (compressed — backlog depth)

- **CHARGE:** vane spins + G-A-L-E completions build charge; at
  `cellCharge` a cell lights. Cell flings score and step the **STORM
  ROUTE** (a lit-shot chain: cell → spine → circuit → nacelle); chain
  completions bank **STRIKES**.
- **BONUS X** via G-A-L-E (lane change, persistent letters, the
  standard ladder shape). Bonus units are **BAROGRAPH INCHES**.
- **LIGHTNING WATCH (video mode):** at the nacelle — strikes flash
  quadrants, flippers call where the next one lands.
- **SQUALL (multiball):** `strikesForSquall` strikes → 3-ball; during
  it BOTH cells run continuously (the storm aboard); cell-fling
  jackpots, double at the spine.
- **THE EYE (wizard):** cross into the storm's eye — dead calm,
  everything lit, cells hold-and-place instead of fling (the storm
  *helping* — 30 s of the table playing on your side).

## 4. Palette & style (style-guide amendment shipped with this table)

Feature colour: **storm yellow** (`--yellow-400/600`) — lightning,
charge arcs, the barograph line. First yellow in the lineup; keep it
electric-cold (toward white) so it never drifts into transmitter
amber's sodium warmth — the discipline note the amber family already
carries, applied from the other side. **Stratus field variant**
(`--stratus-700/800/900`): moonlit cloud-deck grey-violet, the only
field variant that is a *surface of weather* rather than ground.

## 5–6. DMD & audio (sketch)

The display (engine v2, 2027-01-02) is one story told from the bridge: the
ship, number 09, the cloud she watches, and what comes out of it. The book is
`src/render/dmd/scenes/thunderhead.ts`, the sprites are
`design/dmd-scenes/thunderhead.svg`. The cloud is solid, heaped up in puffs and
lit from inside by its own lightning, so nearly every picture has weather moving
in it, and each event has a place of its own:

- The four G-A-L-E flags are torn off their wire by the wind. Current climbs a
  gap until the cell holds, and the cell that grabs the ball throws it at the
  glass.
- The STORM ROUTE has a view for each leg over its four numbered lamps: up the
  spine between its rails, round the rim, into the mouth of the nacelle. A route
  shot plays first with its own points, then ROUTE HOLDS with the points for the
  leg; too slow, and two walls of cloud shut on the light.
- A **strike** is the whole panel: leader, white-out, forked bolt, afterglow.
- Each rung of the nacelle ladder is an instrument reading the weather as it
  worsens: wind cups, barograph, the lamp on the cloud base, the turning warning
  light.
- SQUALL brings her out of the cloud straight at us. THE EYE opens on a round of
  stars; when it ends its walls roll in, she slips out past us, and the total
  stands over a clear sky with the ship sailing home under it.

Behind the score the cloud drifts past and mutters. It becomes rain in the
SQUALL, the eye wall in THE EYE, and falling cloud while the ballast is gone. The
countdown also serves the route and the ballast, naming the shot to make and what
it pays. LIGHTNING WATCH hangs her nose on between two clouds: the one to call
lights up with its side written on it, and the bar under it is the time left.
The score factor shown for SQUALL, THE EYE and the ballast is the one in
`rules.json` that all three are paid by.

The music and the effects are described under Audio direction, below.

## 7. Engine requirements & THE GATE

1. **Staggered flippers** — pure per-table data (`flippers.left/right`
   are independent `Pt`s already) BUT it re-opens flipper *feel*:
   cradle geometry, post passes, and the funnel all change. **Gate:
   before any art, build a grey-box staggered-funnel prototype (defs +
   bare SVG), tune it in the debug panel, and get explicit player
   sign-off on feel** — the same bar Milestone 1 set. If the stagger
   never feels right, the table falls back to level flippers and keeps
   everything else (bumperless + cells still carry the identity).
2. **Bumperless** — trivially data (empty `bumpers` list); verify
   nothing assumes a non-empty nest (simcheck, attract lamp show,
   rules.json shapes).
3. **Charge cells = Magnet reuse** — capture/hold/fling exists;
   *directed* fling (toward a lit shot) is a small vector parameter on
   the release, entcheck-verified.
4. **No Disc** (IP distance, §0). Everything else is standard kit.

## 8. Authoring order & verification

**Prototype gate first** (§7.1) — before the style-guide amendment,
before any master art. Then the standard order. Feature-rates
make-or-break numbers: **cell engagement rate** (a chaos engine that
never engages is a dead centre-field — the magnet's 34 mm-vs-50 mm
lesson from the Night Mail applies doubly with two cells), **storm
route completion rate**, and — above all — **drain-rate delta vs the
lineup** (staggered flippers + no bumpers changes ball-time
materially; soak must show game length in family with the other
tables before art is committed).

## 9. Grey-box build record (2026-07-17, v0 deltas)

Built to the letter of §7–8 except where the sims forced changes — all
simcheck/soak-found, standard trap classes:

- **The stagger, exactly:** left bat (178, 920), right (342, 950) — x
  pulled in 7 mm a side so the resting tip gap across the diagonal stays
  ~39 mm (the lineup's proven drain-gap invariant, preserved by
  construction). Cradle-on-raised-bat, honest-centre-drain and both-hand
  funnel checks are suite-asserted.
- **Directed fling is an engine seam:** `Magnet.flingDir`, set per frame
  from `TableLogic.magnetFling` (Game + both sims), entcheck-proven. The
  fling aims at the BAT that makes the next route shot — a straight line
  at the shot itself crossed the spine rails (simcheck-found).
- **Left-wall geometry took four passes** (the soak story, §8's predicted
  risk): (1) the ballast housing pinched the outlane throat to 23 mm and
  its face + guide-cap formed a wedge pocket; (2) a big channel deflector
  wedged balls against the orbit wall's bottom cap; (3) the deflector +
  housing merged into one continuous shed wall (face x 30, targets proud
  at x 40 — they were buried INSIDE the wall at x 8.5 as first drawn);
  (4) the spine's west rail ends early at y ≈ 628 — its mouth-end cap +
  sling vertex was a seed-9 wedge (the smallhours mouth lesson).
- **The spine has a back wall** (2027-01-01, found by the planck 1.5.1
  upgrade). It was the only climbing ramp without the STYLE-GUIDE §4 back:
  a ground ball could roll under the high end of the bed, run down to
  y ≈ 370 where the west rail drops to ball height, and be wedged into the
  orbit wall for good. Rare on either version (1 in 90 ten-minute soaks on
  planck 1.4.2, 2 in 90 on 1.5.1). `collision-wall-spine-back` now slopes from
  the orbit wall at (65, 327) to (128, 353) and sheds the ball right, under
  the east rail while that rail still clears it. Climbs are unaffected.
- **The kickback fed itself:** STATIC's first firing mouth (50, 645) sat
  beside the ballast targets — every fire completed the bank, which
  relit the kickback: a 295-capture perpetual-motion loop in the rates
  harness. The mouth now sits at (44, 775), just above the guide top.
- **STATIC starts lit each ball** (consumed on use, relit with the keel
  by ballast) — the drain-family lever. Without it the left outlane ate
  every circuit return.
- **Crest windows over G-A-L-E lanes 2/3** (the glasshouse fix): lanes
  fed from below only ran 0/600 s; with circuit riders dropping through
  the two arc windows they run ~3 completions/600 s across seeds.
- **Charge retuned for engagement:** cellCharge 14 → 8, laneCharge 4.
  Cells engage ~4/600 s in random soak — scarce and earned per §2; the
  storm route stays an aimed economy.

**Feature-rates (seed 1, 600 s):** 141 launches / 46 drains (lineup
family 109–146 / 43–60 — IN FAMILY; soak seeds 5/9: 44/53 drains, 0
stuck). G-A-L-E 38 hits, 3 completions. Cells 4 engagements. Nacelle 5,
keel 6, spine pays, skill fires. Zero bumpers throughout — nothing in
the engine assumed a nest.

## Audio direction (2027-01-02)

Written for the sampled engine; conventions in STYLE-GUIDE §10. Song: **"Riding
the Cell"**, F minor, 140 BPM (`src/audio/music/thunderhead.ts`). One gesture
carries it, a siren's wail: a note that slides up a third and falls back. The
verse mutters it low, the chorus is the same call an octave up in saw, and THE EYE
ends with its third turned major. The chords lean on E flat minor and G flat, a
half step above home, so the air never settles. LIGHTNING WATCH sounds its calls
from the sides and in the spacing of the strikes.

SQUALL runs at 154 BPM in two halves: the verse, then a tune found nowhere else on
the table, which starts at the top and comes down where the siren starts low and
climbs, over a bass in octaves. THE EYE opens on two bars of calm, one glass tone
over a heartbeat, about 4 dB under the main music; four bars of clearing sky lead
into the finale, which is the part that repeats.

Charge brings in a second voice, a power-chord engine, then toms and sparks.
Effects are hums, arcs, canvas and rope, with thunder just behind each flash; the
magnet fling is a rising zap, and the spinner is a barograph needle ticking on
glass, quiet enough for a long spin.

## Painted playfield (2027-01-01)

A riveted copper storm-watch airship of our own design hangs in front of a
lightning-lit anvil cloud, nose towards the player. The two charge cells
ride above its back as copper-ringed plasma plates, which gives the lineup's
only bumperless field a strong centre. Its searchlight falls on a tiny lit
island town.

The storm route is numbered 1 to 4 on the field: cells, spine, circuit,
nacelle. The spine is yellow storm glass between copper rails, the nacelle
is a pod round the scoop, and the ballast targets each have a plain sandbag:
the only numbers on the field are the route's 1 to 4 and the ship's own 09.
Barometer and compass dials sit
outside the arch, with a barograph strip at the drain.

Palette: `--paint-thunderhead-*` in `design/tokens.css`. Geometry is untouched: every
collision, sensor, anchor and height profile element is identical to the
previous master.

**Ship's number (2027-01-02):** the airship carries 09 on her hull, on the
playfield and the backglass alike, in the block figures she wears on the
display. It is drawn over the hull's own curve, without a ring; on the
playfield it slopes forward a little, or the slant of the hull turns the 0
into a D. It replaces a
lightning bolt in a ring, which was too close to a well known comic book
emblem; the STORM WATCH badge has the number between its wings for the same
reason. Keep bolts to the weather, the gauges and the STATIC plate.

**Backglass (2027-01-01):** The airship from below in three-quarter view as a
forked bolt runs along its lightning rod, its searchlight on the little lit
town. The master is now upright, 300×360 like the others (it was 560×260,
which left it small in its panel).
