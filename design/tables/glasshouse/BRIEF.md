# Glasshouse — Table 7 design brief

**Status: v1 built (2026-07-17).** Table id: `glasshouse`. Engine
milestone **M14 shipped with it**: `table.plungerSide` with the
`inShooterLane`/`onPlayfieldSide` helpers routing every lane test (Game,
camera, all three sims, the touch plunger corner), the widebody envelope
proven at 660 × 1050. Deltas from the concept, found during
clearance-solving and simcheck:

- **The arch has no flat crown.** The concept's "mirror the standard
  shell and spend the extra 85 mm as a flat crown" stalled dying
  launches (anything under ~17° holds a resting ball — the Sump's shelf
  lesson, remeasured here); a gable ridge couldn't be both low enough
  to launch over and steep enough to shed. The shipped arch warps each
  mirrored half with an identity-slope-at-both-ends blend
  (`f(s) = a·s + (1−a)(3s²−2s³)`) so the apex and the lane-side corner
  keep standard curvature and the width bulges mid-arc; the orbit is a
  constant 65 mm inward offset of that shell (guaranteed channel).
  Three generator bugs found by the launch trace: doubled-back mirrored
  point lists (twice) and offset normals flipping on near-vertical
  segments — each read as "the launch dies mid-channel".
- **The vine run climbs at the mouth, not across the field.** A single
  0→38 profile put ball-height rails across the whole mid-field — a
  lateral wall cutting the table in half. Shipped: two chained profiles
  (0→32 over the first 83 mm, then 32→38 across), so the crossing rails
  gate off for ground balls. The mouth also moved up-field to (170,640):
  between the splitter and the sling there is no room for a 52 mm mouth
  plus clearances (the aerial-run wedge lesson, again).
- The lamp zones are plain `sensor-lane` zones paired with the roving
  insert lamps; the moving jackpot needs no engine support.
- Suite: 25 glasshouse checks green (left-saddle settle, mirrored orbit
  both ways, orchid capture + right-bat return, pollen count, a full
  west→east vine ride at 38 mm, marginal-launch crown sweeps at three
  speeds, 10 trap drops, skill, lamp wander).

- **The right-shell deflector and the crest windows arrived by
  feature-rates, post-suite:** without a mirrored deflector every
  Gallery exit ran down the shell into the right outlane (bumpers
  0/600 s, the cold frame eating 96 balls); and the closed crown starved
  lanes 1–3 AND the lantern nest (1 bumper hit/600 s) — two mouths over
  lanes 2/3 framed by risen dividers (the Midway/Night Mail apex
  pattern, applied at build time) took the table to 3 lane-set
  completions and 63 bumper hits per 600 s.
- **The bloom roof took four shapes** (all soak/simcheck-found): the
  crest windows rain balls onto the bank's flat back — a gable cradled
  against the hood cap, a low shed made a valley, a crest-level shed
  parked slow balls on the hood crest's own 5° flat. Shipped: one
  continuous 20° shed from a west wall, running FLUSH over the hood
  crest into its right shoulder, with east/west walls sealing the
  under-roof cavity (a 37 mm south gap admitted balls onto the flat).
- Soak seeds 1/2/3/5/7/11/13 = 0 stuck. WATCH ITEM: weak plunges roll back more than the lineup norm (pre-deflector soak peaked at ~250 launches/600 s; post-fix ~126, still watch): the
  lineup's ~130 — the widebody's taller/longer launch channel returns a
  bigger slice of the random plunger range to the saddle (weak plunges
  roll back). Real widebodies do demand a fuller pull; if play shows the
  launch feeling doughy, lower the crown apex a few mm before touching
  the global plunger tuning.

See `docs/plans/table-differentiation-plan.md` for the plan context.

**Premise:** the great glasshouse of the city's botanic garden, locked
for the night. Moonlight through a thousand panes, night-blooming
flowers opening on schedule, moths navigating by the maintenance lamps,
condensation ticking off the ironwork. You score by working the night
shift the garden runs for itself: pollination. The ball is the moth's
flight; the drain is dawn's first cold draught.

Seventh panel of the same-night anthology, and its second interior —
but glass, so the moon is *in* the room (the same moon as the whole
lineup, refracted by the roof). Where Small Hours is warm and close,
the Glasshouse is **hushed, humid, luminous** — a cathedral of leaves.
Register: delicate, patient, faintly magical without ever being fantasy
— everything here is real botany at night.

## 0. IP note (read first)

- **No close DICE neighbour.** No garden/greenhouse/nature table in
  either Pinball Dreams or Pinball Fantasies.
- **Mechanical precedent, kept at a distance:** double inlanes each side
  are a real-machine convention (Bally's *Fathom* is the canonical
  example, *Centaur* nearby). Convention only — no aquatic theme, no
  mermaids, nothing named or drawn near either machine.
- No real botanic garden's name, wordmark, or landmark glasshouse
  silhouette (nothing tracing Kew's Palm House or similar); the
  architecture is invented Victorian ironwork. Moths and flowers are
  drawn from general natural history, no franchise creatures. Name
  check: no known pinball machine named "Glasshouse".

## 1. Height (M11 surfaces)

| Stratum | render hint | Fiction | Holds |
|---|---|---|---|
| The canopy | `1` | up among the palms | THE VINE RUN (one lateral wireform) |
| The beds | `0` | the walkways and beds | everything conventional |
| The cold frame | `-1` | under the staging | one service subway |

## 2. Layout

**Envelope delta (the widebody, and the first LEFT-hand launch):** width
**0.660** — playfield x 55–660, plunger lane x 0–55 on the **left**
(fiction: **the potting corridor**, the gardeners' passage along the west
wall). Height stays 1.05. The ball launches up the left wall and enters
the top arch travelling **left-to-right** — every reflex the lineup has
trained fires mirrored, from the first plunge. Never stretch: the
widebody renders at its own aspect, chrome adapts (the invariant is no
distortion, not one fixed ratio).

```
 ╭ ╭────────────────────────────────────╮
 │ │      M O T H  rollovers (4)        │
 │ │   ●  ●  ●   (lantern bumpers)      │
 p │ ═ VINE RUN (canopy wireform,       │
 l │    LATERAL: west bed → east bed) ═ │
 u │                                    │
 n │  THE LAMPS ✳    ✳    ✳ (roving     │
 g │   (phototaxis — the lit shot ×2)   │
 e │ ▯▯▯▯▯ NIGHT-BLOOM bank (5, centre  │
 r │        — the lineup's first 5-bank)│
 │ │        ⊙ THE ORCHID (scoop,        │
 │ │           ejects RIGHT)            │
 │ │  ◁ sling                sling ▷    │
 │ │ in in                    in in     │  ← DOUBLE inlanes
 │ │ │  │                     │  │      │    each side (4 return
 │ outlane                  outlane     │    lanes — Fathom
 ╰─┴───────────── drain ────────────────╯    convention)
```

Zone by zone (x/y indicative; the widebody's extra 85 mm is spent on
lateral play, not on more furniture):

- **The roofline (y ≈ 0–150).** Full orbit — **the Gallery**, the
  walkway under the glass — entered from the left. Four **M-O-T-H**
  rollovers; the spinner is the **roof vent**, spanning the left launch
  channel (every plunge rips it — the mirror of the Dial's job).
- **The lantern bumpers (upper-centre, 3).** The maintenance lamps the
  moths circle.
- **THE VINE RUN (the canopy surface — the widebody's showpiece).** A
  **lateral** wireform: mouth on the *west* bed (right-flipper cross
  shot), climbing over the beds and releasing airborne over the *east*
  inlanes. Every other climbing surface in the lineup runs up-table;
  this one runs *across* — only a widebody has the room, which is the
  argument for the widebody. Riding it while a LAMP on the far side is
  lit = **NIGHT CROSSING** (double).
- **THE LAMPS (three roving inserts, mid-field).** The phototaxis
  mechanic, pure rules: one lamp is lit at a time and *wanders* (lit
  shot rotates on a timer or per sling hit). Shots made at the lit lamp
  score ×2 and bank a **moth**. Moths are the multiball currency (§3).
- **NIGHT-BLOOM bank (centre-field, 5 drop targets — B·L·O·O·M).** The
  lineup's first 5-bank, free-standing in the beds (every previous bank
  hid in a wall). Complete = a bloom opens: bonus units and the Orchid
  ladder advances.
- **THE ORCHID (scoop, centre-right).** The award ladder and mode start;
  ejects to the **right** flipper (per-table eject hands are now the
  rule, not the exception).
- **The cold frame (subway).** Right-outlane service hatch when lit,
  resurfacing in the *outer right* inlane.
- **The gutters — the second structural argument.** **Double inlanes
  each side** (four return lanes: outer pair fed by orbit returns and
  the vine drop, inner pair by slings and scoop spill), single outlane
  each side. Rolling all four return lanes = **POLLEN COUNT** (lights
  the kickback and steps bonus X). The bottom third *reads* different at
  a glance — which is the retrofit pass's whole complaint, answered
  structurally.

**Flipper roles:** right flipper owns the Vine Run mouth and the Orchid
return; left flipper owns the Gallery re-entry and the Bloom bank's
low targets. The mirrored launch means the *right* hand starts every
ball — alone in the lineup.

## 3. Rules skeleton

- **Pollen (bonus units):** switches gather pollen; end-of-ball bonus =
  pollen × bloom multiplier.
- **POLLEN COUNT (bonus X):** light all four return lanes (lane change
  works across all four — inner pair one button, outer pair the other) →
  step the multiplier, relight the kickback (**THE MISTER**, left
  outlane — a hiss of spray flicks the ball back).
- **M-O-T-H lanes:** completion re-lights a wandering LAMP and feeds the
  Orchid ladder. Letters persist, lane change as always.
- **THE LAMPS (phototaxis):** the lit lamp wanders; shots at it score ×2
  and bank a moth. `mothsForSwarm` moths light **SWARM**.
- **THE VINE RUN:** rides pay CANOPY; a ride landing while POLLEN COUNT
  is fresh pays **CROSS-POLLINATION** (big, the table's marquee shot).
- **BLOOM bank:** each completion opens one bloom (5 blooms tracked
  across balls); all five = **FULL BED**, arming the wizard qualifier.
- **Orchid ladder (wrapping):** `SEEDLING → BUD → CORSAGE → THE ORCHID`
  — top rung starts **LIGHTS OUT** (video mode: the lamps fail one by
  one; flippers steer the moth silhouette to the moonlit pane — the
  holdScoop/timer pattern, sim-safe).
- **SWARM (multiball):** banked moths release as a 3-ball; jackpots at
  the lit lamp only (it keeps wandering mid-multiball — the lineup's
  first *moving* jackpot); double at the Vine Run.
- **THE CENTURY BLOOM (wizard):** FULL BED + one SWARM + one
  CROSS-POLLINATION → the Orchid lights: the century plant flowers
  tonight, once. 30 s, everything lit, all lamps on at once (no
  wandering — the whole house ablaze), scores ×2.

## 4. Palette & style (style-guide amendment shipped with this table)

Feature colour: **orchid rose** — a NEW neon pair (`--rose-400/600`):
the lit lamp halo, bloom inserts, the ON-AIR-sibling "IN FLOWER" sign.
Discipline vs the carnival's magenta (the nearest claimed family): rose
is pale, warm and low-saturation — petal, not neon-sign; if a specimen
render can be mistaken for Midway magenta, desaturate rose, never
brighten it. Rose is *organic light only* (blooms, lamp halos) — never
signage, which keeps the two families in different jobs as well as
different values.

**Conservatory field variant** (`--conservatory-700/800/900`, walls
`-500/300`): deep leaf-green-black with a glass sheen — darker than
signal green's smoke field, and the only field variant with a *cool
highlight* (moonlight through panes). ≤10% neon discipline holds;
brightness is the roving lamps, the moon grid of the roof, and open
blooms.

Art gradient down the table: the roof vault and the moon through it →
palm canopy and hanging baskets → the beds, benches and the lamp posts
mid-field → the potting bench, cold frame and coiled hose at the slings.
Same moon, cut into panes.

## 5. Display

The display is the garden after dark, and every event has a picture of its
own (scene book `src/render/dmd/scenes/glasshouse.ts`, sheet
`design/dmd-scenes/glasshouse.svg`). Flowers are drawn petal by petal in
code, so that they can open: one fills the panel behind the name, a stem
snaps upright for each bloom, and the century plant bursts the dome. A moth
always shows the eyes and bands of its wings, in front of a lamp too, and
none is ever a flat dark shape on a bright disc. NIGHT SHIFT is the night
watchman on his round: cap, long coat, arm out, and a lantern whose light
swings across the glass. LIGHTS OUT is one live scene: the pane to call is
full of moonlight, the moth flies to the pane that is called and settles
there, and that pane's frame lights at once because it is what will be
judged. Nine bulbs on a string go out as the cue runs down, and the pane is
judged when the last one goes. The orchid's top award opens the same scene,
beside the first pane to call, so that nothing is hidden while the cue runs.
NIGHT SHIFT and PHOTOTAXIS each bank a moth and give the count themselves.
Behind the score the moon crosses the ribs of the roof; in a swarm the moths
circle the seconds, and in the century the flower turns behind them.

## 6. Audio direction

ChipMusic brief: **~116 BPM in 3/4** — the lineup's first waltz:
"Nocturne for the Night Shift". A music-box lead (short decay, high
register) over a soft pulsing bass in slow triple time; the chorus adds
a counter-melody like a second moth; the breather is condensation —
sparse plinks on the offbeats. SWARM tightens the waltz into urgent
running triplets; THE CENTURY BLOOM resolves into the lineup's biggest
major cadence. SFX: bumpers = glass tings, spinner = the vent flapping,
scoop = a seed dropped in a paper packet, bank = stems snapping upright,
lamps = filament hum rising a fifth when the lit shot lands, mister =
the hiss, tilt = a pane cracking (not shattering — this table never gets
violent).

**Built (2027-01-02):** "Nocturne for the Night Shift", F sharp minor, 116
BPM, a true 3/4 on the sampled engine (`src/audio/music/glasshouse.ts`); bar
for bar it keeps the verse and chorus tunes of the chip version. The two tunes
are the two moths: they take turns until the last chorus, where the verse tune
is the horn line under the chorus. The chorus tune changes hands each time it
comes round: box and flute, flute alone with the box fluttering in its long
notes, flute and bell over the horn, then the bell alone with the flute a
sixth below. The vine sets its tune four to the bar against a band that keeps
its three. Moths gathered and blooms opened bring in a second flute,
wingbeats, toms, then a shimmer. LIGHTS OUT leans on a chord a semitone above
home while the plucks drop out like the lamps; the SWARM keeps the bar but
beats it in four threes at 132 BPM; THE CENTURY BLOOM turns the verse tune to
F sharp major and its 30 seconds end on the cadence. The jackpot, the start of
a game and the end of the century all come home the same way, from B minor
through C sharp to F sharp. A hit on the lit lamp is a small hum under the
music; bigger awards stand clear of it, and the swarm jackpot above those. Two
instruments were added to the bank for it, a section pizzicato and a plucked
double bass. The lanterns, the M-O-T-H lanes and the five stems are tuned to
the chord the tune is on.

## 7. Engine requirements & cut line

This table drives **M14** — generalizing what M10 left implicit:

1. **Left-hand plunger** — the envelope fields already carry the lane
   geometry per table, but the *right-handedness* is baked into a
   handful of predicates (`p.x > laneWallX` shooter-lane tests in Game
   and camera, plunger visuals anchored right, spawn assumptions in the
   sims). M14 adds `table.plungerSide: 'left' | 'right'` and routes
   every such test through one shared helper. Cut line: **ship the
   widebody right-handed first** — width alone is the bigger felt
   change; the mirrored launch can land in a v1.1.
2. **Widebody width** — per-table data already; the camera's
   width-binding scale rule already exists for narrow screens. Work is
   an audit (DMD/backglass panel layout, render-scale defaults, any
   hardcoded 0.575), not a feature.
3. **Double inlanes** — pure SVG + defs (rollover sensors and guides);
   the gap invariants apply as always. No engine change.
4. **5-target bank** — `DropTargetsDef.targets` is already an arbitrary
   list; rules read counts from `rules.json`. Free-standing housing must
   still obey the ≤8 mm recess rule from both sides — the soak item.
5. **Roving lamp / moving jackpot** — pure TableLogic + lamp state. No
   engine change.
6. **Lateral surface** — M11 as-is; a sideways profile is just a
   profile. Verify the crossing's clearance over the bed furniture
   (the ~7 mm rule) and the airborne landing zone (≥12 mm rule).

**No new entities.** If the free-standing bank traps in soak it backs
into a bed wall (housed like every other bank) before it shrinks; if
the four return lanes starve the outer pair, their orbit-return feeds
widen before the count drops to two.

## 8. Authoring order & verification

Theme brief → style-guide/token amendment (conservatory field + orchid
rose) → M14 seams (plungerSide helper + width audit) behind simcheck →
playfield SVG → rules.json → defs + logic → DMD scenes → backglass →
registration → simcheck suite. Feature-rates make-or-break numbers:
**Vine Run completion rate** (a lateral climb is new physics territory —
speed-sweep it like the Aerial Run), **outer-inlane feed rate** (four
return lanes are only a differentiator if all four actually see
traffic), and **lit-lamp hit rate** (the wander interval tunes against
it).

## Painted playfield (2027-01-01)

A gigantic rose-pink night bloom of our own design opens between the
slingshots on a fan of emerald leaves, beneath an iron and glass dome with
the moon and stars behind its panes. Palms, monstera and pale moths frame
the middle of the field.

The gallery orbit is stained glass. The bumpers hang as brass lanterns with
moths circling them, which is why their caps are leaf green and not the
table's rose. The five BLOOM targets stand before a lit cold frame whose
flowers open from bud to bloom. The vine run is rose plastic on chrome
wires, and the left-hand launch lane is a terracotta corridor of potted
plants. The drain is an iron floor grating, because section 0 rules out an
aquatic theme.

Palette: `--paint-glasshouse-*` in `design/tokens.css`. Geometry is untouched: every
collision, sensor, anchor and height profile element is identical to the
previous master.

**Backglass (2027-01-01):** The glasshouse from the lawn with its dome opened
and the century bloom bursting out of it, moths spiralling in from the moon
and the night gardener at the lit windows.
