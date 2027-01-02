# Pinball Reverie — Global Style Guide (plan §5a)

The single design system every visual inherits from: table art, the ball, the
DMD, backglass, UI, and every table in the lineup. No individual asset is
authored except from this document. Canonical color values live in
[tokens.css](tokens.css); rendered specimens live in [previews/](previews/).

## 1. Identity

**1992 Amiga pinball, remembered in a dream.** The register of Pinball
Fantasies / Pinball Dreams — airbrushed night skies, chrome type, saturated
neon inserts on deep blue-violet fields, amber plasma score displays — but an
original world (no DICE table themes, names, art, or music). Rules of the era,
kept deliberately:

- **Airbrush economy.** Gradients have at most 3 stops (a painted playfield
  or backglass may use up to 6, see §7). Visible banding is acceptable and authentic;
  dithering is optional flavor, never required.
- **Ink everywhere.** Every shape carries a crisp `--ink` outline. No
  outline-less flat design, no photorealism. Softness is painted (§7), never
  a blur filter.
- **Playfields and backglasses are painted and saturated (amended
  2027-01-01).** Each is one big scene, edge to edge, in three or four rich
  hues plus metal. It replaces the original 70% dark, 10% neon budget, which
  left the tables looking like line art on black. The old budget still governs
  menus and every other surface. Lamps stay readable because each sits on
  its own dark plate, not because the whole field is dark.
- **Could-be-real.** Every drawn element must be plausible on a physical
  machine: printed playfield art, plastic inserts, lamps, screened metal.

## 2. Palette

See [tokens.css](tokens.css) and [previews/colors.html](previews/colors.html).
Families: **field** (playfield darks), **steel** (blue structure), **chrome**
(ball/rails/bezels), **brass** (flippers, warm mechanicals), **neon** accents
(magenta / cyan / green / violet / amber / red / rose / ice / yellow /
turquoise / blue / ember / mauve, plus alert red), **DMD amber** (six stops of a 16-level ramp), and
**debug** (green bodies / orange sensors — engineering overlay only, never in
shipped art; these exact values are what the in-game debug overlay draws).

Accent discipline: violet is the signature hue (logo glow, premium inserts);
magenta, cyan and green are feature colors; brass is reserved for things the
ball physically touches (flippers, kickers, rails).

Per-table field variants (added 2026-07-05): a table may cast the field
family toward its theme — Tidebreaker uses the **abyss** ramp
(`--abyss-700/800/900`, blue-green) with cyan as its feature color;
Midnight Midway uses the **carnival** ramp (`--carnival-700/800/900`, warm
plum dusk) with magenta as its feature color; The Night Mail uses the
**smoke** ramp (`--smoke-700/800/900`, cold iron/soot slate-green — added
2026-07-15 per the table 4 brief) with **signal green** (`--green-400/600`)
as its feature color; Small Hours uses the **rooftop** ramp
(`--rooftop-700/800/900`, sodium-washed asphalt umber — added 2026-07-16
per the table 5 brief) with **transmitter amber** (`--amber-400/600`) as
its feature color; The Sump uses the **culvert** ramp
(`--culvert-700/800/900`, wet brick and iron) with **flood red**
(`--red-400/600`); Glasshouse uses the **conservatory** ramp
(`--conservatory-700/800/900`, leaf green-black) with **orchid rose**
(`--rose-400/600`); Summit uses the **alpine** ramp
(`--alpine-700/800/900`, granite and old snow) with **aurora ice**
(`--ice-400/600`); Thunderhead uses the **stratus** ramp
(`--stratus-700/800/900`, moonlit grey-violet cloud-deck — added
2026-07-17 per the table 9 brief, the only field variant that is a
*surface of weather* rather than ground) with **storm yellow**
(`--yellow-400/600`) as its feature color. Tables 10 to 13 (added
2027-01-02): The Sandglass uses the **dune** ramp, the only one with two
grounds (`--dune-700` is hot sand for noon, `--dune-800/900` the violet of
midnight), with **turquoise glaze** (`--turquoise-400/600`); Ghost Light keeps
the plain `--field-*` ramp, because a stage is a black box, with **running
blue** (`--blue-400/600`); First Batch uses the **bakehouse** ramp, floured
quarry tile, with **ember** (`--ember-400/600`); The Orchestrion uses the
**lacquer** ramp with **mauve** (`--mauve-400/600`). Any new variant adds its
tokens here first and keeps `--ink`/steel/chrome/brass unchanged.

**Painted field palettes** (added 2027-01-01): since the repaint, the field
variants above colour the walls, the 3D cabinet and the chrome around the
table, while the printed field itself uses a wider painted palette per table.
Those hues are listed in tokens.css as `--paint-<table>-*`. Shading steps
between two listed hues need no token of their own; a new hue does.

**One meaning each** (added 2027-01-02 for tables 10 to 13): the four newest
hues each say one thing. Turquoise glaze is what is lit, on sand and on violet
alike. Running blue is the unseen crew: wings, crossover, safety curtain; it
lies nearest to violet of all the palette, so on Ghost Light violet is the score
and nothing else, and no lamp, arrow or ramp there is violet. Ember is heat
(oven, rings, gauge): it is never a shot lamp, lettering or a wall, and First
Batch does without `--alert-400`, which it would be taken for. Mauve is wind
(column, bellows, swell shutters); The Orchestrion's field has no violet either.
On that table brass is also the barrel's pins, its bells and its comb: they are
the mechanism the ball's note strikes.

**Transmitter amber** (added 2026-07-16 for table 5): `--amber-400/600`,
the fifth neon family — sodium-vapour orange-amber, claimed by Small
Hours the way each earlier table claimed one hue. Amber is **lit electric
signage** (the ON AIR sign, dial pointers, insert arrows, lit-lane runs).
It is not brass (brass stays ball-touch metal only) and not marquee bulb
(incandescent white-gold points): the three warm families never
substitute for each other.

**Marquee bulb** (added 2026-07-05 for table 3; scope widened 2026-07-15
for table 4): `--bulb-200/400`, an
incandescent white-gold reserved for bulb strings, ride marquees,
chase-lamp rows, platform gas lamps and lit carriage windows — tiny lit
points, never area fills, so the §1 neon budget
holds. It is not brass (brass stays ball-touch only) and not DMD amber
(display glass only).

**Elevated structure may be an OPEN WIREFORM** (amended 2026-07-05, table
3): where a glass bed would cross busy field art (Midway's coaster and
striker cut across half the park), the elevated run may drop the bed and
read as slim chrome wires with cross-ties and air between — plus a LIGHT
glass tint (~0.09, ≤30 mm): near-invisible on the dark field but it tints
the bright ball passing underneath, the depth cue the open wires alone
can't give. The layer cue that must survive is the
compositing split (over the ball on the field, under it when raised) plus
the opaque chrome; Tidebreaker's edge-hugging ramp keeps its full glass
bed.

**Walls and rails are themed per table, not global** (amended 2026-07-05):
each table's shell/wall restroke palette comes from its field variant —
Moondial layers steel (`steel-500/300`), Tidebreaker layers dark verdigris
(`--abyss-500/300`), Midnight Midway layers dusk plum
(`--carnival-500/300`), The Night Mail layers wet slate
(`--smoke-500/300`), Small Hours layers warm asphalt
(`--rooftop-500/300`), The Sump layers iron-green masonry
(`--culvert-500/300`, added 2026-07-17 per the table 6 brief), Glasshouse
layers deep leaf (`--conservatory-500/300`, 2026-07-17, table 7), Summit
layers moonlit granite (`--alpine-500/300`, 2026-07-17, table 8),
Thunderhead layers storm iron (`--stratus-500/300`, 2026-07-17,
table 9), The Sandglass copper (`--dune-500/300`), Ghost Light plain steel
(`--steel-500/300`), First Batch fired clay (`--bakehouse-500/300`), The
Orchestrion carved wood (`--lacquer-500/300`, all 2027-01-02) — always
over a 16 mm ink base. **Rails are bevelled metal (amended 2027-01-01):** ink
base, a deep shade, the body, a lighter mid and a 1.5 mm highlight, each
step offset towards the key light, all derived from that table's pair. **Elevated (layer 1)
structure reads as glass between chrome** on every table: the edge wires
are OPAQUE bright chrome, and only the ramp BED between them — a wide
translucent wash (~0.15) spanning the full rail-to-rail interior along
the height profiles — semi-transparent fluorescent ramp plastic. **The
glass TINT is per-table, matching the field variant** (amended 2026-07-05
by direction): DAYGLO green (`--green-400` #39ff14) is the default —
Moondial, Midway, The Night Mail and The Sump use it — while
Tidebreaker's glass is abyssal `--cyan-400` #2fc9d6, Glasshouse's is
orchid `--rose-400` #ff8fae, Summit's is aurora `--ice-400` #b8e6ff,
Thunderhead's is storm `--yellow-400` #f4f491,
and Small Hours' is transmitter `--amber-400`
#ffa028 (2026-07-16, per the table 5 brief). The SVG wash and `TableSpec.theme.rampGlass3d` must
carry the same hue. Renderers composite the
`art-rails-elevated` group separately — over the ball on the main field
(the ball shows through the bed, disappears behind the wires), under it on
the raised layer — so which level the ball is on is always unambiguous.
The 3D renderer builds the same split: opaque chrome tubes plus a
translucent bed ribbon riding each layer-1 height profile.

## 3. Master units & scale

- **Playfield master SVG: 1 user unit = 1 mm.** The lineup-standard master
  is `575 × 1050` (`viewBox="0 0 575 1050"`), matching a physics table of
  0.575 × 1.05 m. The SVG→fixture parser divides by 1000 — no other scale
  factor anywhere. *(Amended 2026-07-17 for table 6: the envelope is
  per-table data — The Sump runs `575 × 1250`, its sump chamber occupying
  the extra 200 mm below the lineup's usual floor. The invariant is the
  1 unit = 1 mm scale. The 0..520 / 520..575 playfield/lane split and the
  x = 260 centring below hold for every table except Glasshouse (table 7):
  `660 × 1050`, left-hand lane at 0..55, flippers centred on x = 357.5;
  and The Orchestrion (table 13), whose key bank needs the room: same
  envelope, flippers and drain centred on x = 302.)*
- **The launch lane lives outside the playfield** (Pinball Fantasies
  convention): the playfield proper is `0..520`; the plunger lane occupies
  `520..575` and meets the playfield only through the orbit at the top.
  The outer envelope, flipper pair, and drain stay centred on `x = 260`,
  and the lane must never push the layout off-centre. Interior structure
  may be asymmetric when the shot design calls for it — Moondial is
  mirror-symmetric; Tidebreaker deliberately is not. *(Amended 2026-07-05
  for table 2; the original rule read "every structural element
  mirror-symmetric about x = 260".)*
- The ball is **27 mm** diameter. Draw at true scale; if a detail is
  illegible at 27 mm ball scale, simplify the detail, don't enlarge the part.
- Line weights at master scale: wall guides **12 mm**, part outlines **2 mm**,
  insert/art detail **1.5 mm**.

## 4. Collision & anchor layer naming (plan §5e — the physics contract)

The playfield SVG is the single source of truth for table shape. The parser
(`src/table/SvgCollision.ts`, milestone 3.5) consumes elements by `id`/label
prefix; everything else is art. Collision paths must be polylines (M/L/Z):
flatten curves in the master to ≤1 mm chord error, because the parser throws
on curve commands.

| Prefix | Meaning | Geometry read |
|---|---|---|
| `collision-wall-<name>` | solid open chain | path polyline + stroke-width |
| `collision-loop-<name>` | solid closed chain | closed path polyline + stroke-width |
| `collision-diverter-<id>-<blade>` | diverter blade (M12): swappable — one blade of `<id>` solid at a time, owned by the Diverter entity | path polyline + data-width |
| `sensor-<kind>-<name>` | non-solid scoring zone | `<rect>` → sensor fixture |
| `anchor-<entity>[-<which>]` | placement point for a code-defined body | circle center |
| `art-…` or unprefixed | visual only | ignored by parser |

Every collision path carries an **explicit `data-width`** (mm): the physics
chain takes half of it as its shape radius, so the collision surface is the
drawn wall's *edge* on both sides — the visible wall and the physical wall
are the same object, and the ball never sinks into the art. Author clearances
face-to-face, not centerline-to-centerline. `data-width` isn't a presentation
attribute, so art may restroke the same paths via `<use>` at decorative
widths — Moondial renders them as layered steel rails (16 ink / 12 steel-500
body / 6.5 steel-300 / 2.2 chrome-200 core) where the 12 mm body is the
physical width.

Sensor kinds: `drain`, `ramp-entry`, `ramp-exit`, `rollover`, `lane`,
`kicker`, `spinner`, `target`, `subway`, `lift`, `skill`. Required anchors
per table: `anchor-flipper-left`, `anchor-flipper-right`, `anchor-spawn`; every bumper
gets a numbered anchor (`anchor-bumper-1`) and every kicker one by id
(`anchor-kicker-<id>`), while the plunger, drop targets and spinner are placed
by the table's defs alone; placed M12 entities are anchor-checked
too (`anchor-magnet-<id>` at the core, `anchor-disc-<id>` at the centre,
`anchor-belt-<id>` likewise).

M12 entity conventions (added 2026-07-15, built ahead of table 4 per the
Night Mail brief §8):

- **Diverter** — one `collision-diverter-<id>-<blade>` path per blade
  (blade names single-segment; same data-width / data-z rules as walls);
  exactly one blade is solid at a time. Author blade geometries so a ball
  resting against the solid blade is never INSIDE another blade's path —
  the swap doesn't push, and a ball overlapping a freshly-created blade is
  ejected by the solver. Every drawn blade must be claimed by the table's
  `DiverterDef` (load-time check, both directions).
- **Lift** — `sensor-lift-<id>` trips the capture at the foot;
  `height-profile-<id>` (no `data-surface` — the ball can't free-ride a
  lift) is the carry path, climbing hFrom→hTo. The release is AIRBORNE at
  hTo: the §4 descent rule applies to the landing zone (clear, or a summit
  surface at matching height), and the profile's far end must sit clear of
  furniture the falling ball could wedge against.
- **Magnet** — force + capture only, no fixture; `anchor-magnet-<id>`
  marks the core, art carries the pole cap (brass — the ball touches it).
  Reach is ground-level only: riders and transits pass unpulled.
- **Disc** — force only, no fixture; `anchor-disc-<id>` marks the centre,
  art carries the turntable face. Flush with the field: it must never be
  drawn as raised (nothing gates collision over it).

Two invariants from the physics work (see `src/table/geometry.ts`):

1. **No ball-sized pockets.** Every gap between drawn collision surfaces must
   be `< 13.5 mm` (ball can't enter) or `> 38 mm` (~1.4 ball diameters,
   passes freely). Anything between wedges the ball.
2. **Inlane guides end tangent to the flipper base circle** (r 12 mm around
   the flipper anchor), past its apex — never short of it (pocket) and never
   below the crown (a creeping ball stalls on the hump).

### Surfaces & height (M11, plan §7a — supersedes the M10 layer trick, 2026-07-05)

Planar physics gains one real scalar: the ball's height `z`. Ramps are
SURFACES the ball genuinely rides — it attaches where a surface meets its
height, feels the slope (climbs decelerate, stalls roll back out of the
mouth), and flies off drop-offs ballistically. There are no layer-switch
sensors; entry and exit are geometry.

- A **`height-profile-<name>`** polyline carries **`data-height-from`** /
  **`data-height-to`** (mm relative to the playfield surface, negative =
  below; linear in arc length). Profiles carrying **`data-surface`** (plus
  **`data-surface-width`**, mm, the footprint width) group into one
  physical surface; chain several profiles to shape crests and dips.
  **`data-layer`** remains on paths/profiles purely as a RENDER hint
  (1 = elevated wireform styling, −1 = subway).
- A collision wall carrying the same **`data-surface`** is that run's rail:
  it touches the ball only near the LOCAL surface height (one climbing rail
  is low at its mouth, high at its crest). Plain walls are field furniture
  (~ball height). **`data-z="all"`** marks full-height walls — the shell
  and plunger-lane wall, i.e. the cabinet glass.
- Sensors may carry **`data-z-min`/`data-z-max`** (mm): admission bands
  (a ramp's spinner ignores ground balls; lanes under a wireform ignore
  riders). Set band edges ~4 mm looser than the geometric height at the
  zone edge — begin-contact fires when the ball's EDGE touches, when its
  centre is still a half-ball short of the zone.
- **Mouths point down-table** (the roll-back must fall OUT), and their
  attach zone (local height ≤ 4 mm) must sit clear of posts and bats — an
  attach zone against furniture is a pocket. **Descents end in the air**:
  finish the profile at ≥ 12 mm over a clear landing zone and let the ball
  drop; a rail that descends to ground level through live field traffic
  genuinely blocks it (it is physically there now).
- **Every climb gets a BACK** (added after M11 play): where the bed sits
  below ball height (local h < 28 mm) its underside is solid — a ball
  dropping in behind the ramp must deflect, not fall through the throat.
  Author a `collision-wall-<name>-back` across the channel at the h ≈ 28
  point, spanning rail to rail, with **`data-z-max="22"`** (walls accept
  explicit `data-z-min`/`data-z-max` bands): ground balls bounce off it,
  riders pass above. Check its end caps against neighbouring furniture for
  the §4 gap bands. **Caution (Midway 2026-07-06):** on a shallow lift hill
  the bed is still low near the back's location, so a *fast* climber sweeps
  up through the sub-22 mm band and CCD snags it on the back before its
  height clears — the ramp completes ~0 % of aimed shots, worse the harder
  you hit it. If a `feature-rates` probe shows climbers stalling at the
  back, **drop the band to `data-z-max="10"`** (blocks only near-ground
  z≈0 fallers; lets the rider, whose base sits at the local bed height,
  pass). Reserve the full `22` for backs sitting where the bed is already
  steep/high enough that riders are well clear when in CCD reach.
- Rails crossing over field furniture keep the local surface height at
  least ~7 mm above that furniture's top (ball tops clear rails at
  local-height − 1 mm).
- Subways stay scripted transits below the field (no surface, no walls).
- An upper (third) flipper is placed by **`anchor-flipper-upper`**; its
  side/pivot lives in the table's defs like the lower pair.
- A second lower pair is placed by `anchor-flipper-mini-left` and
  `anchor-flipper-mini-right` (The Sump). An upper flipper on a raised
  platform carries a height band in its defs (`flippers.upper.z`, Summit),
  and a left-hand launch lane is declared with `table.plungerSide`
  (Glasshouse).
- The two invariants above apply **per height stratum**: gaps are measured
  between surfaces the ball can touch at the same height, and simcheck/soak
  must be able to flag a ball trapped on a ramp or in a subway.

### Differentiation-pass conventions (2026-07-17)

- **Skill shots** (`sensor-skill-<name>`): a sensor band partway up the
  shooter lane, spanning the lane's width. The table's logic awards it when
  a soft plunge PEAKS inside the band — the band fires
  `TableLogic.onSkillShot(id, speed)` with the ball's speed at that
  instant; a soft plunge arrives slow near its apex, a full plunge rips
  through fast, and the qualifying threshold lives in the table's rules
  (`skill.maxSpeed`, 0.75 m/s on all nine tables; probe per table). The ball
  then rolls back to the plunger, and the ball saver counts anew from each
  launch until the ball has come down the field. One skill sensor
  per table, named for its fiction (`firstlight`, `sounding`, `signal`, …).
  Pure SVG + rules: every table should carry one. *(The Orchestrion, table
  13, has a lit pipe instead: strength picks the pipe, the flippers move the
  lamp, and the rollovers judge it, with no sensor in the lane.)*
- **No copy-paste kit.** New tables must NOT inherit another table's sling
  vertex set, scoop position, scoop eject hand, or spinner placement
  verbatim unless their brief argues the reuse (the proven outlane-throat
  geometry is the standing exception — trap-safe clearances may be copied).
  The 2026-07-16 audit found tables 2–5 sharing a byte-identical bottom
  third and one shared scoop spot `(272,450)`; identity lives exactly in
  the geometry the player touches most, so diverge there first. Eject hand
  is a per-table design choice (`KickerDef.eject` is already per-kicker).

### Gravity, scenery and belts (2027-01-02, for tables 10 to 13)

- **Far end** (gravity that reverses): `anchor-flipper-far-left` and
  `anchor-flipper-far-right` place a second full pair turned over, and
  `sensor-drain-far` is its drain. Each drain counts only while gravity pulls
  towards it. Both ends need the §4 inlane guides, mirrored. The idle end is
  sealed by a diverter blade whose `DiverterDef.keepClear` box covers
  everything behind it, or the blade shuts balls in.
- **`data-set="<name>"`** on a `collision-wall-*`, `collision-loop-*`,
  `sensor-*` or a `height-profile-*` with a `data-surface` makes it part of a
  scenery set, one of which stands at a time. A ramp's profiles and its rails
  must all carry the same set. An element without it always stands; diverter
  blades cannot carry it. Bumpers and slings say so in their defs (`set`).
- A piece of scenery waits for a ball on its spot to move on, so keep pieces
  away from where balls are cradled or held. A closed loop waits for its
  inside to be empty too; a room drawn as open walls does not, so draw it as
  a loop.
- **`anchor-belt-<id>`** marks the centre of a belt: force only, no fixture.
  Like a disc it is flush with the field and never drawn as raised.
- The gap rule holds in every state: between what stands in each set, each
  blade, and both ways up. A ledge that sheds the ball one way up is a pocket
  the other way.
- **`npm run gridcheck <table>`** drops a slow ball on every free spot in
  every one of those states and prints where any come to rest. A new table
  must pass it, on the usual 15 mm grid and on a 7 mm one
  (`npm run gridcheck <table> 7`), since each finds narrow pockets the other
  steps over. Where not every combination can happen, the table lists the
  ones that can in its defs (`states`).

## 5. Type

See [previews/typography.html](previews/typography.html).

- **Display / logos:** hand-drawn SVG lettering per table, built on the
  *chrome horizon* recipe — vertical chrome gradient with a hard mid-stop,
  `--ink` outline, neon rim in the table's feature color, soft violet glow.
  Wordmarks are drawn art, never a system font.
- **UI text:** pixel-grotesk voice; in code, `ui-monospace` stack at 12/16 px
  with 10 px captions and 13 px letter-spaced uppercase headers, `--steel-300`
  on dark, `--chrome-200` for emphasis.
- **DMD text:** bitmap fonts only, all drawn for this game
  (`src/render/dmd/fonts.ts`): `TINY` 3×5 labels, `SMALL` 5×7 running text,
  `BOLD` 9 rows, `DISPLAY` 13 rows for the word of the moment, `MID` 12 and
  `SCORE` 16 rows for numerals. Use the finishes in `STYLE` (`Dots.ts`) so the
  nine tables match; scenes never render vector type onto the dot grid.

## 6. The DMD (plan §5b/§5c)

See [previews/dmd.html](previews/dmd.html) — the rendered reference.

- **Grid 128 × 32**, round dots with a soft rim, about 0.8 of cell pitch.
- **16 levels per dot (0 to 15)** along the `--dmd-*` ramp, from unlit brown to
  hot white. In between levels are dithered, never new colours.
- The panel adds the glow round bright dots; draw plain levels, never a halo.
- **Fill the panel.** A scene uses all 32 rows, has one big silhouette that
  reads in half a second, is shaded (light from the top left, §7), and moves
  from its first frame. Thin dim outlines on black read as nothing.
- **Words win.** Lettering sits at levels 11 to 15 with its dark halo; whatever
  is behind it stays at level 6 or lower. What lives behind the score stays at
  level 4 or lower. An award shows its points in big numerals.
- **Two beats.** The caption hits the middle of the panel alone, then moves up
  as the points land under it (`prize` in `src/render/dmd/shared.ts`). Two
  clear rows stay above and below, so bulbs round the edge never touch words.
  Leave at least half a second to read the points.
- **Light on letters only.** A sweep of light crosses the word (`shine`), never
  the picture behind it. A shake stretches the edge dots, so no black border
  opens up.
- In the attract show on a phone the settings button covers the top right of
  the panel, 16 dots each way: put nothing there that has to be seen.
- A prompt never clips: 21 glyphs of `SMALL` fill the row, and `fit` steps down
  a size when a word might not.
- Panel sits behind smoked glass (`--dmd-bg`) in a `--steel-700` bezel with a
  1 mm `--chrome-400` top rim.
- **Art:** one sheet per table, `design/dmd-scenes/<table>.svg`, one unit to
  one dot. Each top-level `<g data-sprite="name" data-rect="x y w h">` is a
  sprite (`data-frames="n"` for frames side by side to the right,
  `data-glow="1"` for pure light). Paint in the sixteen greys `#000` to `#fff`:
  the repeated digit is the level. Unpainted is see-through. The sheet becomes
  levels once at load (`src/render/dmd/sheet.ts`); never live SVG at 60 fps.
- **Movement:** `src/render/dmd/scenes/<table>.ts`, one draw function of time
  per scene over the toolkit in `Dots.ts`. Scenes show what the rules decided
  and decide nothing. Rules ask by name: `ctx.scene("comet", { caption, value })`.
- Letters of a set still to be won are shown unlit, never as dots or dashes:
  write them small (`"GAle"`) and the display dims them.

## 7. Materials & lighting

See [previews/materials.html](previews/materials.html).

- **One key light, top-left 45°,** for every object on the table. Specular
  highlight offset ≈ −35% of radius in x and y. One highlight per object.
- **Ball:** 3-stop radial chrome (`chrome-50 → chrome-400 → chrome-600`),
  center offset to the key light, plus one crisp small `chrome-50` highlight.
- **Painted parts (added 2027-01-01):** the 2D parts are painted once per
  display scale by `src/render/paint2d.ts`. Parts that never move are baked
  into the playfield bitmap with their shadows; parts that move or light up
  are ready-made sprites. **Nothing is painted per frame**: no gradients, no
  SVG draws and no art path fills in `drawFrame`. Extra detail then costs
  load time only. The 3D renderer wears the same bumper and sling faces and
  the same unlit lamp lens, and leaves the painted rails and ramps
  (`art-rails`, `art-ramp-backs`, `art-vine-ties`, `art-vinebed`, `art-bed`)
  off its floor, because there they are solid. A new group painted for a solid
  part joins that list (`SOLID_IN_3D` in `Renderer3D.ts`).
- **Moving parts (added 2027-01-02):** a top-level group `art-part-<id>`,
  drawn in its place at rest and declared with its box (metres) in
  `TableGeometry.parts`; the table fails to load if either half is missing.
  The renderers take it out of the field, paint it once to a bitmap cropped
  to that box, and blit it wherever `TableLogic.part(id)` says: moved, turned
  about the middle of the box, faded, shown to a level, or scrolled. Groups,
  transforms and `<defs>` inside it work as anywhere else. What to know when
  painting one:
  - It lies on the painted floor and **under** every lamp, bumper, sling,
    target and ball, so sand may rise round a bumper. It covers the painted
    rails and their shadows: keep inside them, or paint them again on top.
  - `over: true` puts it over every ball; `over: "ramp"` treats it like
    `art-rails-elevated`, over a ball on the field and under one riding.
  - A picture that scrolls must match at opposite edges of its box. Draw a
    sloping belt level and turn it with `angle`: it scrolls along itself.
  - Box it tightly. Empty film is composited every frame like paint.
  - Anything solid in 3D (the walls of a scenery set) goes in a nested group
    `art-solid-<name>`, which the 3D renderer leaves out.
- **Darkness (added 2027-01-02):** `TableLogic.darkness` lays `--ink` over the
  finished table at 80 % for 1, except in a pool round the ball that is clear
  to 50 mm and ends at 170 mm. Lit lamps and flashes are added on top at full
  strength, the bats show through at about half brightness, and every other
  ball in play has a light of its own, so a table stays playable in full
  dark. Nothing painted glows by itself: a part that gives light needs a lamp
  (`TableGeometry.lamps`) on it.
- **Cast shadows (added 2027-01-01):** every wall and part throws a shadow
  down and to the right on the field. Walls use the `art-shadows` group
  (stacked translucent strokes, offset 5.5, 9 mm); raised ramps use
  `art-shadows-elevated`, which falls further and softer.
- **Flippers / kicker mechanicals (brass):** 3-stop brass ramp along the bat,
  2 mm ink outline, thin `brass-300` rim light on the striking face. Brass is
  reserved for the flippers and kicker/plunger mechanicals — slingshots and
  drop targets are explicitly NOT brass (amended 2026-07-16; they used to
  share the flipper ramp and read as one material).
- **Rubbers / posts:** near-black (`chrome-800`) with a `--steel-300` top rim
  arc — rubber reads by its rim, not its body.
- **Pop bumpers (added 2027-01-01):** a faceted translucent cap with a brass
  centre, on a chrome skirt with an ink ring. The cap pair comes from
  `TableSpec.theme.bumper`, default `cyan-400/600`; pick a hue that stands
  out from both the painted field and the table accent. Hit = the lit cap
  sprite plus a light pool.
- **Slingshots (reworked 2027-01-01):** an accent-coloured plastic with
  chevrons, held by three screws inside a pale rubber band. The rubber
  follows the physics outline exactly, so what the player sees is what the
  ball hits. Kick = the whole plastic lights from underneath.
- **Drop targets (2026-07-16):** table-accent plastic faces with a pale
  centre stripe, standing in a baked slot; dropped = the empty slot.
- **Table accent (2026-07-16):** each table names one neon pair as its
  element-lamp accent, carried by `TableSpec.theme` so both renderers stay in
  step — Moondial `violet-400/600`, Tidebreaker `cyan-400/600`, Midnight
  Midway `magenta-400/600`, The Night Mail `green-400/600`, Glasshouse
  `rose-400/600` (orchid rose, 2026-07-17 — ORGANIC light only: blooms and
  lamp halos, never signage; pale/warm against the carnival's hot
  magenta), Summit `ice-400/600` (aurora ice, 2026-07-17 — sky and snow
  light only, paler and colder than abyssal cyan), The Sump
  `red-400/600` (flood-warning red, added 2026-07-17 — lit warning
  signage only, colder/pinker than the `--alert-400` UI lamp, never
  blood, never substituting for brass or bulb warmth), Small Hours
  `amber-400/600`, Thunderhead `yellow-400/600` (storm yellow,
  2026-07-17 — lightning, charge arcs and the barograph line only;
  electric-COLD toward white, never amber's sodium warmth, never bulb,
  never brass). Slings and drop
  targets draw their coloured light from it; new per-table element lamps
  should too before inventing a new colour.
- **Playfield (reworked 2027-01-01):** a painted scene with one strong light
  source, a backdrop, a middle distance and a foreground. Solids have a lit
  edge top-left, a shaded side bottom-right and an ink outline of 1.5 to
  2.6 mm. Every shot has a bold arrow insert aimed at it, every lane lamp a
  plate with its letter or icon, and the dead corners under the inlanes are
  aprons. Keep the silver ball easy to see: no large pale grey, lilac or ice
  blue areas (the lightest facet on Summit is `#69b2dc`), no ball-sized steel
  discs, and nothing busy directly in front of the flippers.
- **No filters, masks or text in playfield masters (2027-01-01).** SVG filters
  cost about 200 ms on every load and Safari handles them poorly. Glow is a
  radial gradient or stacked translucent strokes. Airbrushed cloud is at most
  two small embedded WebP noise images (128 px wide or less). Lettering is
  outlined from an openly licensed face. A master stays under 170 KB, or
  60 KB gzipped, because its table downloads it at boot.
- **Inserts / lamps:** a domed lens on a dark bezel. Unlit = the accent,
  dimmed; lit = full token plus an additive halo. Lamp states are art
  variants, not runtime filters. **Placement (2027-01-01):** a lamp and its
  painted ring share one centre, stand clear of every wall, and never sit
  bare in a ball's path, where a lit white lens passes for a second ball.
- **Lettering on the field (2027-01-01):** anything the player acts on is at
  least 12 mm tall, turned to run up a narrow lane if that is what it takes.
  At 390 px wide a phone shows 12 mm as about 8 px; below that it is texture.
- **Backglass (reworked 2027-01-01):** one dramatic moment from one viewpoint,
  in the palette and typeface of its own playfield but never a crop of it. The
  focal point is in the upper two thirds, the title in the lower third and
  readable with the picture 200 px wide. Master 300×360, full bleed, with a
  thin printed border. The playfield's ban on filters, masks and text applies.
  A master stays under 56 KB, or 20 KB gzipped.

## 8. Layout (plan §4.5)

See [previews/layouts.html](previews/layouts.html).

- **The table never stretches.** Each table keeps its native aspect (575:1050
  standard, 575:1250 The Sump, 660:1050 Glasshouse) at all times (the
  visible table includes the launch lane); the camera scrolls vertically
  identically in every layout.
- **Portrait:** DMD strip (4:1) full-width at top, table below at native
  aspect; touch zones: the whole left/right halves = flippers, drag zone in
  the plunger-side bottom corner = plunger.
- **Touch controls (added 2026-07-08; zones reworked 2026-07-30):** a
  transparent overlay of pointer zones, shown on touch devices (Auto) or
  forced On/Off in settings; keyboard and touch are interchangeable through
  the same `Input`. **The whole left/right half of the screen is that side's
  flipper**, top to bottom — not just the lower band (a thumb anywhere on
  its half flips). **No zone is ever tinted**, at rest or on press: the
  flipper's own swing (plus a haptic tick) is the feedback, so nothing sits
  over the playfield (the old `--violet-400` 10%/22% wash and the press
  highlight were removed 2026-07-30; the plunger zone lost its chrome
  2026-07-14). The plunger zone (hold to charge, release to launch) sits over
  the corner of a flipper zone and **captures pointers only while the ball
  rests in the shooter lane** — exactly when a hold could pull the spring —
  plus initials entry, where it confirms a letter, and attract, where holding
  it starts the game and charges the spring in one gesture. Otherwise corner
  touches fall through to the flipper beneath it; in attract a flipper tap
  opens the table browser, where tapping the lit card plays. Two conventions
  beyond the coarse zones above: the **right flipper zone also works the
  upper flipper** where a table has one (Midway's mallet), mirroring the
  default keyboard wiring; and a **flick in the top 60% = nudge** (dominant
  axis → left/right/up; a downward flick is not a nudge; ≥48 px so a thumb
  rolling on a flip never reads as one — the gesture rides on the flipper
  zones now that they cover everything). No discrete upper-flipper or nudge
  buttons — the zone model stays two-handed. Zones are the same in portrait
  and landscape (positioned by viewport fraction).
- **Shake to nudge (added 2026-07-30):** on a phone the device IS the cabinet
  — a sharp shove fires the same nudge a key or a swipe would, and feeds the
  same tilt budget, so over-shaking tilts the machine. Shove direction follows
  the arrow keys and the swipe: shove a way, the ball goes that way; a shove
  toward the player is not a nudge (the downward-flick rule). Device axes are
  rotated into screen space by the orientation angle, so it reads the same in
  landscape. **The swipe gesture stands down once a real accelerometer
  answers** — one shove must not spend two nudges — and comes back if the
  player turns the setting off. Settings row "Shake to nudge" (omitted where
  the platform has no motion API, like the haptics row); iOS's one-time motion
  permission is requested on the first gesture, or on the settings tap.
- **Plunger charge meter (added 2026-07-30):** the spring-power readout is
  DOM chrome, not a canvas HUD — a `--steel-300` track filled `--brass-400`,
  10 px wide, hugging the plunger side above the corner drag zone, shown only
  while charging. It used to be a bar in the 2D renderer's bottom-right HUD
  corner, which meant it did not exist in 3D and sat under the player's
  plunger thumb on touch; as chrome it reads identically in both renderers.
- **Landscape:** table in a full-height center column; the left void carries
  the DMD with the backglass beneath it; score, ball number, bonus and tilt
  all read on the DMD, and the right void stays empty.
- Surplus space is always `--void` with the standard vignette.
- **Table select (added 2026-07-05, M10):** the backglass IS the table's
  selection card — the attract-mode table browser shows one backglass per
  registered table on a `--field-700` card; the focused card carries an
  brass (`--brass-400`) ring, unfocused cabinets sit dim. No dedicated
  select-screen art: a new table becomes selectable by shipping its
  backglass. Chrome text follows §5; hints in steel.

## 9. Per-asset checklist

Before any asset ships into the game:

1. Colors are tokens from §2 — no new hexes without amending this guide.
   Painted playfields and backglasses: every hue is a `--paint-<table>-*`
   token, or a shade of one or between two of them.
2. Drawn at master scale (§3), ink-outlined, ≤3-stop gradients (≤6 on a
   painted playfield or backglass).
3. Key light from top-left (§7).
4. Playfield elements: collision/sensor/anchor layers named per §4 and
   verified against the in-game debug overlay.
5. DMD scenes: 128×32, 16 levels, bitmap type only, panel filled (§6).
6. Original IP — evokes the era, copies nothing.
7. App icon (repainted 2027-01-02): the master is `design/app-icon.svg`, a
   pinball table painted as a poster. A chrome ball above two brass flippers,
   a violet floor, an arch of bulbs, and a burst of light among dusk clouds.
   It follows the painted style of §7 and its ban on filters, masks and text.
   512 square, opaque and painted right into the corners, because phones cut
   it to a circle or a rounded square; the ball and both flippers stay inside
   the central 80% safe circle, so one master serves the manifest's "any" and
   "maskable" purposes plus iOS. Keep the hot light close round the ball and
   let the corners fall to violet: that contrast is what reads at 48 px.
   Edit the SVG, then `npm run icons` regenerates the checked-in PNGs in
   `public/icons/`; never edit the PNGs directly.
8. Favicon: the master is `design/favicon.svg`, the SAME mark as the app icon
   redrawn for the tab. Nothing masks a favicon, so the subject runs larger
   and the corners round. One pixel at 16 px is 32 units here, so the ink
   outlines are 32 wide, the bats lose their rubber and screws, and the ball
   keeps one horizon and one highlight. The orange sky is what shows on a
   dark tab and the violet floor on a light one. **Judge a tab icon at 16 px,
   never at master scale.** `npm run icons` emits `favicon-{16,32}.png` from
   this master and copies it through as `public/icons/favicon.svg` (linked
   from `index.html` ahead of the PNG fallbacks).

## 10. Audio (added 2027-01-02)

Everything heard is synthesised from code in this repository. Songs are text
(the notation is documented at the top of `src/audio/notation.ts`), one file a
table in `src/audio/music/`; effects are layers of the same instruments, with
shared defaults in `src/audio/sfx.ts` and one palette a table in
`src/audio/palettes/`.

- **Levels**, measured with `npm run render-audio <table>` at the default
  volumes: main music at -20 LUFS (give or take 1), mode and multiball within
  2 of it, ready and attract 4 to 7 quieter. No true peak above -1 dB with
  everything sounding at once. Set a song's `gain` last, to land there.
- **Balance.** Kick, bass, snare and melody stay near the centre; everything
  else is panned. Only the melody and the bass may be loud: pads and
  arpeggios sit 6 dB or more below the tune.
- **An effect has two halves:** a mechanical layer (what the machine did:
  thump, coil, knock, clack) and a musical one (what it means). The musical
  half is written in steps of the song's scale, never as fixed pitches, so it
  always belongs to the music under it; `chord: true` moves it to the chord
  sounding at that moment. Layers with a pitch stay in tune; only mechanical
  layers are detuned from one play to the next (`vary`).
- **Rank.** Flippers, walls and rollovers never duck the music. Awards dip it a
  little, jackpots more, and only a wizard start, a super jackpot and a tilt
  take the floor.
- **A palette is a character, not a list.** Override what the brief asks for
  (Moondial: brass clockwork and glass bells) and leave the rest to the
  defaults. Repeats need a little `vary`, and a spinner or a wall needs `gap`.
- **Songs** have at least 64 different bars in main, a melody that lands on
  chord tones on strong beats, and no two held voices a semitone apart
  (`npm run songcheck <table>` lists every exception).
- **Nine songs, nine characters.** Each is known within two bars by its groove,
  lead instrument and harmony. Before writing a hook, compare its scale steps
  and rhythm with the other eight.
- **The bass is round and deep, never bright.** Measured alone, no more of it
  lies above 1.5 kHz than in Moondial's main, in any state.
- **The tune breathes.** It rests for two beats or more at the end of a
  phrase while another part answers, and main has at least one stretch of four
  bars with no tune at all. Sections differ in level (`v`) by 3 LU or more
  between the quietest and the loudest; drums vary every fourth bar and fill
  only at the end of a section. Keep the bass off the beats where the kick
  lands, the first of each bar excepted.
- **Progress can be heard.** The tracks with a `from` level arrive as the
  wizard mode comes closer. Make the first of them something a player would
  notice, such as a second tune or a tom line, and not only more shimmer.
- **Stingers.** `saved`, `jackpot` and `super` interrupt the music, take its
  tempo and hand it back, so they set no bpm. `lost`, `bonus` and `start` end
  it and lead into another state, so they set one. Write music only for
  states and stingers the table's rules can reach; `songcheck` refuses the rest.
- **Notes played by the ball.** A song may declare `voices`: an instrument, a
  register (`low` to `high`, two octaves is a good size), level, pan and sends,
  and if need be a `grid` in steps. The rules then call `ctx.note` with a step
  of the scale and never with a pitch or a moment. The note lands on the next
  half beat (between two of them while play is busy), on a strong beat as a tone
  of the chord and elsewhere as one of its scale, and never a semitone from
  anything sounding, in any octave. After a wait of more than a tenth of a
  second a quiet strike of the same note answers the ball at once. Ten hits in
  half a second become a run that is over within half a second of the last.
- **Leave the voices room.** Put them above or below the song's own tune, level
  with it or just under. Elements that play notes need effects without a pitch
  of their own (the defaults for bumpers, slings, targets and rollovers have
  one), or every hit is heard twice.
- **A tune played back** (`ctx.perform`) belongs to the state it is asked for
  with, is heard alone the first time round and with its octave after that. Name
  the song's own tune in the voice's `rests`, so that only one is playing.
  Regular rhythms and steps that move in one direction stay recognisable
  through changes of chord; wide zigzags do not.
- **Voices are checked by playing them.** `npm run songcheck` sends simulated
  balls and tunes through every state for a minute each and fails on a note out
  of time, off the chord on a strong beat, or rubbing for longer than it takes
  to let go; only a tune may brush past such a tone, between beats. It finds a
  voice in the rules by its literal name (`voice: "bells"`, `perform(tune,
  "bells")`, or a list called `..._VOICES`). `npm run render-audio <table> <dir> notes` renders the same play.
- **IP.** No melody, riff or sound taken or paraphrased from a game, film or
  recording, the classic pinball games above all; section 0 of each BRIEF says
  what its table must not resemble.
