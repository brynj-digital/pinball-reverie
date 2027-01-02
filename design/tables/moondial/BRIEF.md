# Moondial — Table 1 design brief

**Status: v1 built (pre-brief era; this file added 2026-07-17 with the
differentiation pass).** Table id: `moondial`. Table 1 predates the
BRIEF.md convention — its design truth grew directly in `playfield.svg`,
`rules.json`, `src/table/defs/moondial.ts` and `src/game/moondial.ts`;
this file exists to carry deltas the way the younger tables' briefs do.

**Premise:** a night observatory. The dial, the moon lanes, the
telescope, the lunar eclipse. First panel of the same-night anthology
and its baseline machine: the only symmetric table (funnel bottom, no
outlanes, no kickback, no subway, 3 moon lanes to everyone else's 4) and
the only flat one (no M11 strata) — the "classic" of the lineup by
design, per the differentiation plan's principle that Moondial keeps its
unique symmetric bottom rather than importing the shared kit.

## 0. IP note (read first)

Space is where the nearest neighbour lives: Pinball Dreams has a rocket
launch table (Ignition). Moondial looks at the sky and never goes there.

- **No naming overlap:** nothing launches, counts down, docks or lands. The
  words are an observer's: sighting, first light, transit, totality.
- **Original structure:** the sightings list, the moon lanes and the gnomon
  are our own mechanics, not borrowed rules.
- **Original art and music:** brass, glass and dusk, never chrome spacecraft;
  no march or fanfare that recalls a space film, and no theremin.

## Audio direction (2027-01-02)

The pilot for the sampled engine; conventions in STYLE-GUIDE §10. Song:
"First Light", A minor, 118 BPM, straight (`src/audio/music/moondial.ts`).
Two figures carry it: the dial (E, C, D, falling to A) and the rise (F E C E in
3+3+4+6). Nearly every chord of the verse holds an E while the others turn
round it: the pole star.

- **Sound:** slap bass and drums below, harp, music box and bells above, one
  singing lead. The bass is deliberately dark: a brighter one crowded the tune.
- **States:** ready ticks like a clock with the dial only hinted at; ALIGN THE
  SCOPE is a held breath over a line that sinks by semitones; the eclipse is
  choir and timpani, then the rise, broad and home in A major. There is no
  multiball and no super jackpot, so neither has music.
- **Toward the eclipse:** a flute descant over the verses and a horn line under
  the chorus come first, then tom answers, then the shimmer.
- **Effects:** clockwork and lenses. Three domes ring three notes of the chord
  the tune is on; the telescope swings, clicks and holds.

## Differentiation pass (2026-07-17)

**THE GNOMON** — the sundial's pointer, made physical: a retractable
centre post between the flipper tips, risen when its shadow matters —
while the **ball-saver is live** and during **LUNAR ECLIPSE**. Diverter
reuse (blades `up` / `down`, the `down` blade an inert sliver parked in
the sealed void under the plunger saddle — the Phase-0 entcheck
pattern). Findings:

- Post `M 260 990 L 260 1004`, data-width 9: edges sit ~15 mm off the
  resting flipper tips — inside the static wedge band, deliberately:
  the tips sweep that pocket, so a resting ball is always recoverable.
  Simcheck proves the drop rests without draining, a single flip
  recovers it, and the same drop drains with the post down.
- A ball balanced DEAD-centre on the post tip resists a symmetric
  both-flipper pinch (sim-found); a single flip recovers it. Real
  arrivals are never perfectly centred, nudge exists, and the post
  retires with the saver — accepted, watch in play.
- The blade renders as the standard diverter gate in both renderers;
  art pass may later restyle it brass (ball-touch metal).

**FIRST LIGHT** — the lineup's first skill shot (STYLE-GUIDE §4
pattern): `sensor-skill-firstlight`, y 440–500 in the shooter lane. A
soft plunge peaking in the band fires at ≤ 0.75 m/s (`skill.maxSpeed`)
and pays `skill.points` (15,000) + one spotted moon lane; once per
ball. Plunge probe (2026-07-17): roll-back plunges (v 1.1–1.3 of the
0.8–2.0 range) cross y 500 at 0.25–0.71 m/s; the softest lane-exiting
plunge (v 1.4) crosses at 0.88 — clean separation, and the qualifying
window (~v 1.05–1.3) is a real touch target ~20 % of the pull range.
The reward shape is deliberate: a qualifying plunge rolls BACK to the
saddle, so the skill shot banks its award and hands you the real
plunge — the observatory rewards patience.

**ALIGN THE SCOPE** (DMD pass, 2026-07-17): the table's video mode, lit
by completing the sightings list and played on the next telescope
capture (`rules.alignScope`).

## Painted playfield (2027-01-01)

The first table in the painted style (STYLE-GUIDE §7). The moon is now the
centrepiece: it fills the middle of the field inside a brass dial with
Roman numerals, and the bumpers sit on its face. Around it: a violet to
sunset sky, a phase calendar on the dial's shoulders, the orbit as a painted
track, a ringed planet, one comet per standup target, and the lit
observatory on its hill, its telescope aimed up a beam at the moon. Each
lane lamp has a plate with its moon phase. FIRST LIGHT marks the skill shot
band in the launch lane. Aprons carry the observatory seal and a short rules
card.

Geometry is untouched: every collision, sensor and anchor element is
identical to the previous master.

**Backglass (2027-01-01):** The observatory from the edge of a giant moondial:
a huge golden moon, the brass telescope thrust out of the open dome, and the
gnomon throwing its shadow towards a glowing XII while a keeper and an
apprentice look up. XII stands nearest the viewer, so the hours run clockwise
to the left.

## Suite results

Simcheck: full moondial suite + 6 new checks (gnomon up/recover/down,
skill pay/once/full-plunge-no) green; soak seeds 1/2/3/7 with the
Phase-0 saver stub (8 s post-launch window raising the gnomon) — see
the differentiation PR for numbers.
