# Four new tables: working plan (M17 to M20)

Started 2027-01-02. Tables 10 to 13, each built round one feature that no
other table in the lineup has. This file fixes the shared engine contract so
the designs and the engine can be worked on side by side. Once a table is
built, its `BRIEF.md` is the truth about it and this file is history.

| M | id | Name | The feature nobody else has |
|---|---|---|---|
| 17 | `sandglass` | The Sandglass | The glass turns: gravity reverses and play moves to a second pair of flippers at the top |
| 18 | `ghostlight` | Ghost Light | The scenery changes: whole groups of walls fly out and in between acts |
| 19 | `firstbatch` | First Batch | Conveyor belts, steered by the last flipper pressed; a 13 ball multiball |
| 20 | `orchestrion` | The Orchestrion | The player makes the music: shots play notes in time, and the machine performs the tune back |

## Order of work

1. **Design**: one `design/tables/<id>/BRIEF.md` each, in the house format.
2. **Engine**: the seams below, each proven in `entcheck`. The nine existing
   tables must not change: `soak` output for seeds 1 to 3 is byte for byte the
   same before and after.
3. **Grey box**: geometry, rules and logic with plain art. Free of ball traps
   in `simcheck`, `gridcheck` and `soak`.
4. **THE GATE**: the player tries all four and says what to change. Nothing is
   painted before that (Thunderhead's rule, and it saved work).
5. **Art**: painted playfield and backglass, display book, song, effects.

New tables stay out of the live table chooser until step 5 is done. They are
listed in `CATALOGUE` with `draft: true`; drafts are offered only by a build
made with `VITE_DRAFTS=1` or by the dev server.

## Engine contract

Everything here is optional on `TableGeometry` and `TableLogic`. A table that
leaves it out behaves exactly as it does today. Game, `simcheck`, `soak` and
`gridcheck` wire every seam the same way, through one shared rig for the
scripts.

### 1. Gravity (`sandglass`)

- `TableLogic.gravity?(): number` from 1 (normal) to -1 (reversed), polled
  every frame and applied to the whole world. 0 is weightless. The logic owns
  the easing, so a turn can take a second with the ball hanging in the middle.
  It must be back at 1 after `endBall` and `resetGame`.
- `flippers.far?: { left: Pt; right: Pt }`: a second full pair that hangs from
  the top of the table, `anchor-flipper-far-left` and `-right`. Driven by the
  main left and right buttons. They are the normal bats turned over: at rest
  the tips point up the table, and the stroke carries them down it.
- A second drain is `sensor-drain-far`. Each drain counts only while gravity
  pulls towards it: the plain one while `gravity() > 0`, `far` while `< 0`.
- `DiverterDef.keepClear?: { x, y, hw, hh }`: the swap also waits while any
  live ball's centre is inside this box. It lets the idle end of the glass be
  sealed behind a cap without shutting a ball in.
- The camera leads the ball the way it is falling, and in multiball follows
  the ball nearest the flippers that matter.
- The ball is always served from the plunger under normal gravity.

### 2. Scenery (`ghostlight`)

- `data-set="<name>"` on any `collision-wall-*`, `collision-loop-*`,
  `height-profile-*` with a surface, or `sensor-*`. An element without it is
  always there. `BumperDef.set?` and `SlingDef.set?` do the same for those.
- `TableGeometry.scenery?: { sets: readonly string[]; initial: string;
  changeS: number }` and `TableLogic.scene?(): string`.
- A change takes `changeS` seconds. The old set goes at once; each piece of
  the new set lands when the time is up and no live ball is within reach of
  it. A surface is not taken from under a ball that is riding it. Sensors of a
  set that is not standing are ignored.
- Every set must be free of traps by itself, and so must the bare stage.

### 3. Belts (`firstbatch`)

- `TableGeometry.belts?: BeltDef[]` with `{ id, x, y, hw, hh, angle, grip,
  maxAccel }`: a flat strip, `angle` in radians from the x axis. A ground ball
  inside is drawn towards the belt's surface speed along its length, like
  `Disc` in a straight line; across the belt it only feels grip.
- `TableLogic.beltSpeed?(id): number`, signed, in m/s. 0 is a parked belt and
  exerts no force at all.
- Up to 13 live balls must run without trouble.

### 4. Notes (`orchestrion`)

- `TableLogicCtx.note?(n: NoteCall): void` with `{ voice: string; degree:
  number; x?: number; v?: number }`. The sound engine moves the note to the
  next half beat of the music that is playing and bends it to the chord that
  will sound then, so any shot at any time is in tune. `degree` counts up the
  scale; `voice` is one of the table's `voices`, declared with its song.
- `TableLogicCtx.perform?(tune: readonly TuneNote[], voice: string): void`
  plays a recorded tune in time over the current music, looping until the
  state changes. `TuneNote` is `{ step: number; degree: number }`, `step` in
  sixteenths, at most eight bars. Asked for in the same breath as a new state
  it belongs to that state and starts with it; otherwise on the next bar.
- `TableLogicCtx.beat?(): number | undefined`: where the music is within the
  beat, 0 to 1, and undefined when there is none to be heard (volume at 0
  included), so keep a clock of your own to fall back on.
  The simulators have none of the three, so rules must never depend on them to
  make progress.

### 5. Moving art (all four)

- A group `<g id="art-part-<id>">` in the playfield is left out of the baked
  field, drawn once to a bitmap of its own, and then only blitted.
- `TableGeometry.parts?: PartDef[]` with `{ id, x, y, w, h, over? }`: its box
  in metres, and whether it goes over the ball (default: under).
- `TableLogic.part?(id): PartState | undefined` with `{ alpha?, dx?, dy?,
  angle?, level?, scrollX?, scrollY? }`. `level` shows only that fraction of
  the box from the bottom, or from the top if negative. `scroll` wraps the
  picture round inside its box. Undefined means drawn as it is.
- A part called `set-<name>` follows the scenery by itself.
- `TableLogic.darkness?(): number`, 0 to 1: dims the table except for a pool
  of light round the ball, from one picture made in advance.
- Renderer3D shows parts as flat pictures on the floor (or above the ball) and
  hides the rails of scenery that is not standing.

### 6. `npm run gridcheck <table>`

Drops balls at rest on a 15 mm grid over every free spot of the table, all at
once and passing through one another, in every state the table can be in: each
scenery set and the bare stage, each diverter blade, gravity both ways, belts
both ways. Any ball that has not drained, been captured or reached a flipper
within 20 s is a trap, and its resting place is printed. The existing nine
tables are not held to it, but new ones are.

## House rules that bite

- Gaps between collision surfaces: under 13.5 mm or over 38 mm, never between.
- No copied slings, scoops, eject hands or spinner spots (STYLE-GUIDE §4).
- At least one skill shot, one display video mode, one multiball, one wizard
  mode, and a live status line for the display, as on every table.
- Modes must be playable with one ball and no sound: the simulators have
  neither extra balls nor audio.
- Points and mode numbers live in `rules.json`, never in code.
- Logic getters never change state and never draw random numbers.
- Original names, art and music. Keep clear of each brief's §0 list.
