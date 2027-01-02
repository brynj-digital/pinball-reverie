# Pinball Reverie

A browser-based retro pinball game in the spirit of the classic Amiga/DOS pinball era: tall
vertically-scrolling playfields, realistic planar physics (Planck.js at a fixed 120 Hz step), a
128×32 amber dot-matrix display for score and event animations, and an original soundtrack for every table that follows the play.
Nine original tables ship in the lineup: **Moondial**, **Tidebreaker**, **Midnight Midway**,
**The Night Mail**, **Small Hours**, **The Sump**, **Glasshouse**, **Summit** and **Thunderhead**.

**▶ Play it now: [brynj-digital.github.io/pinball-reverie](https://brynj-digital.github.io/pinball-reverie/)** — deployed from `main` via GitHub Pages.

The live site is an installable PWA: use your browser's install option (Add to Home Screen on iOS)
to launch it without browser chrome. The whole build is cached on the first visit, so the game,
including the 3D renderer, then plays offline.

You need Node 24 (`nvm use` picks it up from `.nvmrc`, which the deploy workflow reads too).

```
npm install
npm run dev      # Vite dev server
npm run build    # typecheck + bundle
```

## Playing

Every game is 3 balls. Sensors on the playfield feed an event bus that drives scoring, the DMD,
lamps, and audio. High scores are kept per table (enter your initials with the flippers, confirm
with the plunger).

From the attract screen, hold the plunger (or press Enter) to start; holding the plunger starts
the game and charges the first ball in one pull. Press either flipper to open the table browser
instead: flippers or ← / → move between the backglass cards, the plunger or Enter picks one, and
Esc backs out. Picking the current table starts a game, and picking another reloads the page on
that table. The browser closes itself after 12 seconds without input.

Hold both flippers for about two seconds during play for a status report on the DMD. Every
completed game ends with a match sequence; a match is ceremonial and awards no extra game.

| Action | Default keys |
|---|---|
| Left flipper | Left Shift, Z |
| Right flipper | Right Shift, / |
| Upper flipper (Midnight Midway's mallet, Summit's terrace flipper) | shares the right flipper keys |
| Plunger (hold to charge) | Space, ↓ |
| Start game | Enter, or the plunger |
| Nudge left / right / up | ← / → / ↑ |
| Reset ball to the plunger | R |
| Settings overlay (attract screen) / pause (during a game) | Esc |

Every key except Esc is remappable in the settings overlay. Nudging is real — too much of it trips
the **TILT**, which mutes all scoring for the rest of the ball and forfeits the accrued bonus. A
short **ball saver** returns an instantly-drained ball.

The Sump has a second pair of flippers in its lower chamber, worked by the same left and right
flipper keys. Glasshouse has its plunger lane on the left: the key is unchanged, but the touch
plunger corner moves to the bottom left.

### Touch controls

On touch devices the left and right halves of the screen are the flippers (the right half also
works the upper flipper). Hold the bottom corner on the plunger side to charge the plunger and
release to launch; on the attract screen the same hold starts the game. A power meter shows beside
the table while the plunger charges. Nudge with a quick flick left, right or up that starts in the
upper part of the screen, or by giving the device a sharp shove: once real motion readings arrive,
shake to nudge replaces the flick. iOS asks for motion permission on the first tap. Short vibration
ticks accompany flips, launches and nudges where the browser supports them.

### Bonus system (all tables)

Lanes, targets, and spinner ticks accrue **bonus units** during the ball
(lane 500 / target 250 / spinner tick 10). At end of ball the bonus pays out
**units × the bonus multiplier**. Each table raises the multiplier its own way (see below);
tilting forfeits the bonus.

The multiplier also scales every award scored during the ball, so all point values on this page
are before multipliers, and it returns to ×1 when the ball ends. On Tidebreaker, Midnight Midway,
The Night Mail, Small Hours and The Sump the underlying progress persists, so the next completion
jumps straight back to the level you had reached.

### Base switch values

All nine tables share the same base awards (only the full orbit differs), read from each table's
`rules.json`:

| Switch | Points |
|---|---|
| Pop bumper | 100 |
| Slingshot | 50 |
| Rollover lane | 500 |
| Spinner (per tick) | 100 |
| Drop target | 500 |
| Target bank complete | 5,000 |
| Full orbit | 2,500 (Moondial, The Sump, Glasshouse, Summit, Thunderhead) / 3,000 (Tidebreaker, Midnight Midway, The Night Mail, Small Hours) |

---

## Table 1: Moondial

*A night observatory. Chart the sky, light the eclipse.*

| Feature | What it does |
|---|---|
| **Moon lanes** (3 rollovers) | Light all three to step the bonus multiplier (+1, max ×5). Lit lanes reset when the ball drains. |
| **Orbit** (with spinner) | 2,500 pts. Consecutive orbits inside a 10 s window combo ×2 per step, up to ×4 (2,500 → 5,000 → 10,000). Orbits also count toward the eclipse. |
| **Comet drop-target bank** | Completing the bank pays 5,000 and counts toward the eclipse. |
| **Telescope scoop** (kickout) | Captures the ball for the observation, then awards the next *sighting* in the logbook, wrapping: **COMET** 5,000 → **METEOR SHOWER** 10,000 → **NEBULA** 15,000 → **SUPERNOVA** 25,000. Each sighting adds 500 bonus units; the SUPERNOVA also spots one orbit toward the eclipse. Sighting progress persists across balls. |
| **ALIGN THE SCOPE** (video mode) | Completing the sightings list lights it; the next scoop capture holds the ball for 10 seconds while you nudge a drifting reticle with the flippers. Each of the 3 stars you are lined up on pays 15,000, and fixing all three also spots one orbit toward the eclipse. |
| **FIRST LIGHT** (skill shot) | A soft plunge that peaks in the lit band of the shooter lane pays 15,000 + 500 bonus units and spots one moon lane. Once per ball. |
| **THE GNOMON** (centre post) | A retractable post between the flipper tips. It is up while the ball saver is live (8 s from launch) and throughout LUNAR ECLIPSE. |
| **LUNAR ECLIPSE** (wizard mode) | Complete the bank **2×** and shoot **3 orbits** to light it — the next orbit starts 25 seconds of **all scores ×2** with 25,000-point orbit jackpots. Ends with the ball. |

## Table 2: Tidebreaker

*An abyssal salvage dive. Ride the current, raise the motherlode, wake the beast.*

| Feature | What it does |
|---|---|
| **D-I-V-E lanes** (depth gauge) | Complete all four to descend one stage: 100M → 300M → 600M → 1000M → **TRENCH FLOOR**. The bonus multiplier tracks the stage (max ×5) and every completion lights the **ESCAPE HATCH** kickback (left outlane, one save). Depth persists across balls. |
| **THE CURRENT** (full orbit) | 3,000 pts; loops inside a 10 s window combo ×2 per step up to ×4 (3,000 → 6,000 → 12,000). |
| **Winch ramp + habitrail** | Ride the ramp up and around the wireform circuit (the spinner is the reel): 3,000 pts + 250 bonus units. |
| **Trench subway** | The under-field transit from the trench mouth to the dive bell: 2,500 pts + 500 bonus units. |
| **Dive bell scoop** (kickout) | Awards the next *salvage haul*, wrapping: **BRASS COMPASS** 5,000 → **CARGO CRATE** 10,000 → **CAPTAIN'S SAFE** 15,000 → **THE MOTHERLODE** 25,000 (+500 bonus units each). Every haul lights the **TRENCH GUTTER** (right-outlane subway that saves the ball back to the hatch). The MOTHERLODE also counts as an airlock cycle. |
| **SONAR SWEEP** (video mode) | Completing the haul list lights it; the next dive bell capture holds the ball for 10 seconds while a sweep line crosses the scope. Flip as it passes each of the 3 contacts for 15,000 apiece. |
| **SOUNDING** (skill shot) | A soft plunge that peaks in the lit band of the shooter lane pays 15,000 + 500 bonus units and spots one D-I-V-E lane. Once per ball. |
| **Airlock bank** (L-O-C-K) | Four drop targets recessed in the orbit wall, a right-flipper cross shot. 5,000 per cycle; cycles feed LEVIATHAN. |
| **LEVIATHAN** (wizard mode) | Reach **TRENCH FLOOR** and cycle the airlock **2×** to light it — the next Current starts 25 seconds of **all scores ×2** with 25,000-point Current jackpots. Ends with the ball. |

## Table 3: Midnight Midway

*A funfair after dark. Punch your ride pass; stay for the fireworks.* This table adds the
engine's **third flipper** — THE MALLET, upper right — which owns the High Striker shot.

| Feature | What it does |
|---|---|
| **P-A-R-K lanes** (4 rollovers) | Complete the set to load a ferris-wheel gondola and light the **HAND STAMP** kickback (left outlane, one save). Collected letters survive the drain, and any flipper press rotates them across the lanes (*lane change*), so a repeatable feed can finish the set. |
| **FERRIS WHEEL** (bonus multiplier) | 5 gondolas fill the ring — loaded by P-A-R-K completions, striker DINGs, the GIANT PANDA, the TEST YOUR STRENGTH skill shot, and each DING in RING THE BELL. A full wheel turns: the bonus multiplier steps (+1, max ×6) and the ring resets. |
| **SKY RIDE** (full orbit) | 3,000 pts; loops inside a 10 s window combo ×2 per step up to ×4. A 3-loop chain punches the ride pass. |
| **HIGH STRIKER** (mallet shot) | Swing the mallet to send the ball up the wire lane toward the bell. Timing gates grade the swing: **DING!** 10,000 (loads a gondola) / **STRONG** 5,000 / **FAIR** 2,000, +250 bonus units; rolling back without ringing anything is a **WEAK** swing for 500. STRONG or better punches the ride pass. |
| **COASTER** | Left-flipper wireform circuit over the field: 3,000 pts + 250 bonus units, punches the pass. During the finale it pays the jackpot instead. |
| **GHOST TRAIN** | Under-field subway behind the **turnstile spinner** — a right-flipper cross shot. The turnstile *gates* the dark ride: it starts closed each ball, and spinning it a couple of times opens it for one ride, which then closes it again (a green mouth lamp shows when it's open). A ride scores 2,500 pts + 500 bonus units and punches the pass. |
| **DROP TOWER bank** | Recessed in the lane wall — a left-flipper cross shot. Completing it pays 5,000, lights the PRIZE BOOTH, and punches the pass. |
| **PRIZE BOOTH scoop** (lit by the tower) | Awards the next *prize*, wrapping: **PAPER HAT** 5,000 → **GOLDFISH** 10,000 → **TEDDY BEAR** 15,000 → **GIANT PANDA** 25,000 (+500 bonus units). Every prize lights the **CHICKEN EXIT** (right-outlane subway back to the plunger lane); the PANDA also loads a gondola. |
| **RING THE BELL** (video mode) | Claiming the whole prize list lights it; the next booth capture holds the ball for 10 seconds while a power meter swings. Flip at the top of each of the 3 swings: **DING** 20,000 (loads a gondola) / **STRONG** 10,000 / **FAIR** 4,000. |
| **TEST YOUR STRENGTH** (skill shot) | A soft plunge that peaks in the lit band of the shooter lane pays 15,000 + 500 bonus units and loads a gondola. Once per ball. |
| **THE DODGEMS** | Five small bumper cars scattered across the arena in place of the usual three pop bumpers, 100 pts per hit. |
| **RIDE PASS → FIREWORKS FINALE** (wizard mode) | Punch all five rides — coaster, ghost train, drop tower, Sky Ride chain, striker STRONG+ (punches persist across balls) — to light the booth for the finale. Shooting it starts 30 seconds of **all scores ×2** with 25,000-point coaster jackpots. Ends with the ball. |

## Table 4: The Night Mail

*An overnight mail train racing the dawn. Throw the points, snag the mails, make the connection.*
This table adds **THE POINTS**, a junction at the top of the orbit that you switch during play,
plus a lift, a mail hook magnet and a turntable that spins up for the big modes.

| Feature | What it does |
|---|---|
| **M-A-I-L lanes** (timetable) | Complete all four to advance one station: KETTLEBECK → MARROWMOOR → COLDFELL → GLASSWATER → **TERMINUS**. The bonus multiplier follows the station (×2 up to ×6) and every completion lights **THE BANKER** kickback (left outlane, one save). Any flipper press rotates the collected letters. Letters, stations and a lit BANKER persist across balls; the multiplier restarts at ×1 each ball until your next advance restores it. |
| **THE POINTS and signal gantry** | Three drop targets in the left wall, a right-flipper cross shot. Every target hit throws THE POINTS between **MAIN** (the orbit runs on round the loop) and **BRANCH** (the orbit tips onto the exchange lane). Completing the bank pays 5,000 and lights **LOCK** at the siding. The setting and a lit LOCK persist across balls. |
| **EXPRESS RUN** (full orbit, points on MAIN) | 3,000 pts; loops inside a 10 s window combo ×2 per step up to ×4 (3,000 → 6,000 → 12,000). |
| **THE BRANCH and THE EXCHANGE** (mail hook) | Tipping onto the exchange lane pays 1,500 pts + 250 bonus units. 8 spinner ticks arm the hook, a magnet that snags the ball as it passes: 4,000 × the combo step of your last Express this ball (up to ×3) + 500 bonus units. A snag also moves the mailbag on one item without paying it. Spinner progress persists across balls. |
| **THE INCLINE** (lift) | A left-flipper cross shot. The banking engine hauls the ball up to the summit and lets it go at the top of the table: 2,000 pts + 250 bonus units. |
| **SORTING OFFICE scoop** (kickout) | Awards the next item in the *mailbag*, wrapping: **POSTCARD** 5,000 → **LETTER BUNDLE** 10,000 → **PARCEL** 15,000 → **STRONGBOX** 25,000 (+500 bonus units each). The STRONGBOX also advances one station and lights SIGNAL BOX. Every capture lights **THE LOOP LINE** (right-outlane subway back to the turntable in mid-field, one save). Mailbag progress persists across balls. |
| **SIGNAL BOX** (DMD video mode) | Lit by the STRONGBOX. The next Sorting Office shot holds the ball for 11 seconds while the left and right flippers set the levers ahead of a little train. Each of the 5 junctions set correctly pays 3,000; all five couple a wagon. |
| **DEPARTURE** (multiball) | With LOCK lit, a ball reaching the siding on the exchange lane couples a wagon: it parks there and you are served another. The third wagon starts 3-ball play and 25 seconds of **all scores ×2**, with the turntable spinning and 20,000-point jackpots on the Express, the branch and the siding. Each jackpot throws THE POINTS. Coupled wagons persist across balls; DEPARTURE ends early only if the last ball drains. |
| **THE SIGNAL** (skill shot) | Soft-plunge so the ball is barely moving when it reaches the signal partway up the launch lane: 15,000 pts + 500 bonus units, and one missing M-A-I-L letter is spotted. Once per ball. |
| **THE CONNECTION** (wizard mode) | Reach **TERMINUS**, start one DEPARTURE and make one mail hook snag (all three persist across balls) to light the Sorting Office. If DEPARTURE comes last, the light waits for its 25 seconds to run out. Shooting the lit scoop starts 30 seconds of **all scores ×2** with 25,000-point jackpots on the Express and the branch, THE POINTS throwing after each one. Ends with the ball. |

## Table 5: Small Hours

*A rooftop pirate radio station, midnight until dawn. Tune in, take the calls, keep the show
moving.* Here the spinner is a tuning dial that arms the big ramp shot, and silence is punished:
stop scoring and **DEAD AIR** eats your bonus.

| Feature | What it does |
|---|---|
| **W-A-V-E lanes** (THE CLOCK) | Complete all four to advance one hour: 1 AM → 2 AM → 3 AM → 4 AM → **5 AM**. The bonus multiplier follows the hour (×2 up to ×6) and every completion lights **THE GENERATOR** kickback (left outlane, one save). Any flipper press rotates the collected letters. Letters, hours and a lit GENERATOR persist across balls; the multiplier restarts at ×1 each ball until your next advance restores it. |
| **CITY SWEEP** (full orbit) | 3,000 pts; loops inside a 10 s window combo ×2 per step up to ×4 (3,000 → 6,000 → 12,000). |
| **THE DIAL** (spinner) | 10 spinner ticks get you **TUNED IN**, which arms one SIGNAL BOOST on the Aerial Run. Until you spend it, the record deck drifts round and the slingshots kick 15% harder. Tuning persists across balls. |
| **AERIAL RUN** (ramp) | A left-flipper shot up the wireform to the mast: 2,000 pts + 250 bonus units. While TUNED IN it pays the **SIGNAL BOOST** instead: 4,000 × the combo step of your last City Sweep this ball (up to ×3) + 500 bonus units. A boost also moves the phone ladder on one request without paying it. |
| **FADER BANK** | Three drop targets in the plunger-lane wall, a left-flipper cross shot. Completing it pays 5,000 and lights **CALLER** at the switchboard, which stays lit across balls. |
| **THE PHONE scoop** (kickout) | Awards the next *request*, wrapping: **REQUEST** 5,000 → **SHOUT-OUT** 10,000 → **DEDICATION** 15,000 → **MYSTERY B-SIDE** 25,000 (+500 bonus units each). The B-SIDE also advances THE CLOCK one hour and lights REQUEST SHOW. Every capture lights **THE SIDE DOOR** (right-outlane subway back to the left inlane, one save). Ladder progress persists across balls. |
| **REQUEST SHOW** (DMD video mode) | Lit by the MYSTERY B-SIDE. The next phone shot holds the ball for 11 seconds while you cue records ahead of the needle: left flipper for SIDE A, right flipper for SIDE B. Each of the 5 cues you get right pays 3,000; all five put a caller on the line. |
| **ON AIR** (multiball) | With CALLER lit, the switchboard (upper left) puts a caller on hold: the ball parks there and you are served another. The third caller starts 3-ball play and 25 seconds of **all scores ×2**, with 20,000-point jackpots on the Aerial Run, the City Sweep and the switchboard. Follow an Aerial Run jackpot with a City Sweep jackpot inside 5 s, or the reverse, for a 20,000 **PERFECT SEGUE** bonus. Callers on hold persist across balls; ON AIR ends early only if the last ball drains. |
| **DEAD AIR** (hazard) | Go 14 seconds without scoring and the static rolls in; every 6 seconds after that, a quarter of your bonus units tune out. Any score clears it. The clock only starts with your first score of each ball, and it cannot strike during REQUEST SHOW. |
| **NIGHT OWLS** (skill shot) | Soft-plunge so the ball is barely moving when it reaches the band partway up the launch lane: 15,000 pts + 2,000 bonus units. Once per ball. |
| **THE DAWN CHORUS** (wizard mode) | Reach **5 AM**, start one ON AIR and make one SIGNAL BOOST (all three persist across balls) to light the phone. If ON AIR comes last, the light waits for its 25 seconds to run out. Shooting the lit phone starts 30 seconds of **all scores ×2** with 25,000-point jackpots on the Aerial Run and the City Sweep, PERFECT SEGUE included. Ends with the ball. |

## Table 6: The Sump

*The storm drains under the city. Open the floodgate and the drain becomes the way in.* This table
carries on below the usual floor: the **sump chamber** has a second flipper pair on the same two
buttons. There is no multiball here.

| Feature | What it does |
|---|---|
| **S-U-M-P lanes** (water level) | Complete all four to raise the water one stage: LEVEL 1 → LEVEL 2 → LEVEL 3 → LEVEL 4 → **HIGH WATER MARK**. The bonus multiplier runs one ahead of the level (×2 up to ×6) and every completion lights **THE GRATE**. Letters and level persist across balls, and any flipper press rotates the letters (*lane change*). The multiplier restarts at ×1 each ball; your next completion brings it back. |
| **THE OUTFLOW** (full orbit) | 2,500 pts; loops inside a 10 s window combo ×2 per step up to ×4 (2,500 → 5,000 → 10,000). The flow meter spinner sits across the left orbit lane. |
| **THE SLUICE** (3 drop targets) | Recessed in the left orbit wall, a right-flipper cross shot. Completing it pays 5,000 and lights **THE FLOODGATE**, which stays lit across balls until you use it. |
| **THE FLOODGATE** | While it is lit, a ball lost down the centre drops into the sump chamber instead of draining: 10,000 pts, and **SUMP PLAY** begins. Each drop uses up the light. |
| **SUMP PLAY** (the chamber) | All scores are multiplied by the water level (×1 to ×5), including the 10,000 for the drop and the outflow award on the way out. Hit the valve manifold **3×** (2,500 each) to open the **RETURN PIPE**. The pumps sound a warning after 25 s, and at 40 s the pipe opens for free. Miss between the chamber flippers and the ball is gone. |
| **RETURN PIPE** (subway) | Carries the ball back up to the left inlane, re-lights THE FLOODGATE and pays the next outflow award: 25,000 → 50,000 → 75,000 → 100,000, then 100,000 every time. The award step persists across balls. |
| **PUMP HOUSE scoop** (kickout) | Awards the next *repair*, wrapping: **GAUGE** 5,000 → **GREASE** 10,000 → **OVERHAUL** 15,000 → **MASTER VALVE** 25,000 (+500 bonus units each). The MASTER VALVE also spots one valve in your next SUMP PLAY and lights **PRESSURE TEST**. Progress persists across balls. |
| **THE GRATE** (kickback) | Left outlane, one save, lit by each S-U-M-P completion. Stays lit across balls until used. |
| **THE READING** (skill shot) | A soft plunge that peaks in the band partway up the plunger lane pays 15,000 + 500 bonus units and spots a missing S-U-M-P letter. Once per ball. |
| **PRESSURE TEST** (video mode) | Once lit, the next Pump House shot holds the ball for 10 seconds while a needle sweeps the display (if HIGH WATER is lit too, that goes first). Press either flipper to lock each of 3 gauges: 15,000 for every one in the green, and all three spot a valve in your next SUMP PLAY. This does not stack with the MASTER VALVE: one spotted valve is the most you can carry. |
| **HIGH WATER** (wizard mode) | Reach **HIGH WATER MARK**, ride the RETURN PIPE **2×** and collect the **MASTER VALVE** (all three persist across balls) to light the Pump House. Shooting it starts 30 seconds of **all scores ×2** with THE FLOODGATE locked open; the ×2 replaces the chamber's water level multiplier. Ends with the ball. Run out the clock and the water falls back to LEVEL 1. |

## Table 7: Glasshouse

*A botanic glasshouse after closing. Follow the lit lamp, carry the pollen, wake the century
plant.* This is the widebody: the plunger is on the **left**, and there are two return lanes on
each side.

| Feature | What it does |
|---|---|
| **M-O-T-H lanes** (4 rollovers) | Completing the set pays 5,000 and keeps the lit lamp where it is for another 9 s. Collected letters persist across balls, and any flipper press rotates them (*lane change*). |
| **POLLEN COUNT** (bonus multiplier) | Roll all four return lanes to step the bonus multiplier (+1, max ×6), light **THE MISTER** and open a 12 s window for **CROSS-POLLINATION**. Lanes already rolled persist across balls; the multiplier restarts at ×1 each ball. |
| **THE GALLERY** (full orbit) | 2,500 pts; loops inside a 10 s window combo ×2 per step up to ×4 (2,500 → 5,000 → 10,000). The roof vent spinner hangs across the launch channel. |
| **THE VINE RUN** (ramp) | A wireform that crosses the table sideways: a right-flipper shot into the mouth on the left, dropping off over the right return lanes. A full ride pays **CANOPY** 10,000, or **CROSS-POLLINATION** 40,000 inside the POLLEN COUNT window (one per window). |
| **BLOOM bank** (5 drop targets) | Free-standing in mid-field. Each completion pays 5,000 and opens a bloom; five blooms make a **FULL BED**. Blooms persist across balls. |
| **THE LAMPS → SWARM** (multiball) | One of three mid-field lamps is lit, moving on every 9 s. Crossing the lit lamp pays 8,000 and banks a *moth*; a dark one pays 2,000. **3 moths** light the Orchid, and shooting it releases two extra balls for 25 seconds of **all scores ×2** with 25,000-point jackpots at the lit lamp, which keeps moving. Moths persist across balls; SWARM ends early only when the last ball drains. |
| **THE ORCHID scoop** (kickout) | Awards the next *flower*, wrapping: **SEEDLING** 5,000 → **BUD** 10,000 → **CORSAGE** 15,000 → **THE ORCHID** 25,000 (+500 bonus units each). Every capture lights the **COLD FRAME**, and the top award starts **LIGHTS OUT**. Progress persists across balls. |
| **LIGHTS OUT** (video mode) | The scoop holds the ball for 3 cues of 2.2 s each. Call the moonlit pane with the matching flipper (left, then right, then left) for 5,000 a cue; all three bank a moth. |
| **THE MISTER and COLD FRAME** (ball saves) | THE MISTER is the left outlane kickback, lit by POLLEN COUNT. The COLD FRAME is a right outlane subway back to the outer right return lane, lit by every Orchid capture. One save each, and both stay lit across balls until used. |
| **NIGHT SHIFT** (skill shot) | A soft plunge that peaks in the band partway up the plunger lane pays 15,000 + 500 bonus units and banks a moth. Once per ball. |
| **THE CENTURY BLOOM** (wizard mode) | Open a **FULL BED**, start one **SWARM** and score one **CROSS-POLLINATION** (all three persist across balls) to light the Orchid. Shooting it starts 30 seconds of **all scores ×2** with every lamp lit at once. Ends with the ball. |

## Table 8: Summit

*Take the last cable car up to the weather station, read the instruments and wait for the aurora.*
This table adds a **playable upper deck**: THE TERRACE, a raised platform with its own flipper (on
the right flipper keys by default) that the ball lands and plays on while ground traffic passes
underneath.

| Feature | What it does |
|---|---|
| **P-E-A-K lanes** (4 rollovers) | Complete the set for 5,000, a lit cable-car ride and the **WINDBREAK** kickback (left outlane, one save). Letters survive the drain, and any flipper press rotates them across the lanes (*lane change*). |
| **RIDGE RUN** (full orbit) | 2,500 pts; loops inside a 10 s window combo ×2 per step up to ×4 (2,500 → 5,000 → 10,000). The anemometer spinner in the left orbit lane builds **WIND**: 40 ticks in one ball bring on a gale that closes the cable car for 20 seconds. |
| **CABLE CAR** (lift) | Carries the ball from the mid-field dock up to THE TERRACE, and runs at any time except in a gale. Only a lit ride (from P-E-A-K) banks toward LAST CAR UP; banked rides persist across balls. |
| **THE TERRACE instruments** | Roll over the **BARO**, **THERMO** and **ANEMO** pads (printed BARO, TEMP and WIND on the deck) for 2,500 each, once per set. Reading all three makes a **FORECAST**: the bonus multiplier steps (+1, max ×6) and the aurora gets closer. Reads and forecasts persist across balls; the multiplier goes back to ×1. |
| **THE LAUNCH** (terrace flipper) | Bat the ball out through the platform's east opening for 15,000. Dribbling off down the gutter earns no launch award. |
| **CORNICE bank** (3 drop targets) | A right-flipper cross shot. Completing it pays 5,000 and sets off an **AVALANCHE**: 15 seconds of **all scores ×2**. Leaving the terrace during the slide pays the 25,000 **SNOW JACKPOT**, which can be won once before each aurora. |
| **THE BOTHY scoop** (kickout) | Awards the next rung of the refuge ladder, wrapping: **SHELTER** 5,000 → **BREW** 10,000 → **RESUPPLY** 15,000 → **THE LOG** 25,000 (+500 bonus units each). THE LOG also reads an instrument, lights the **GALLERY** (right-outlane subway back to the plunger lane, one save) and lights HOLD THE CABLE. Ladder progress persists across balls. |
| **HOLD THE CABLE** (DMD video mode) | Lit by THE LOG. The next Bothy shot holds the ball while 3 gusts hit the car: press the flipper *opposite* each gust within 1.4 s for 15,000. Hold on through all three to read an instrument. |
| **LAST CAR UP** (multiball) | Bank **3 lit cable-car rides** to start a 3-ball multiball: 25 seconds of **all scores ×2**, with 25,000 for every car ride and a 50,000 **SUMMIT JACKPOT** for THE LAUNCH. Ends early if the last ball in play drains. |
| **LAST CAR** (skill shot) | Once per ball, a soft plunge that peaks partway up the plunger lane pays 15,000 + 500 bonus units and reads an instrument. |
| **THE AURORA** (wizard mode) | Make **3 FORECASTS**, start one **LAST CAR UP** and win one **SNOW JACKPOT** to light THE BOTHY (progress persists across balls). Shooting it starts 30 seconds of **all scores ×2** with the cable car running whatever the wind. Ends with the ball. |

## Table 9: Thunderhead

*Hold a storm-watch airship over the thunder, charge the cells and find the eye.* This table has
**staggered flippers** (the left sits 30 mm higher than the right) and no pop bumpers at all: two
magnets, the CHARGE CELLS, grab and fling the ball instead.

| Feature | What it does |
|---|---|
| **G-A-L-E lanes** (4 rollovers) | Complete the set for 5,000, a bonus multiplier step (+1, max ×6) and 4 charge. Letters survive the drain, and any flipper press rotates them across the lanes (*lane change*); the multiplier goes back to ×1 each ball. |
| **THE CIRCUIT** (full orbit) | 2,500 pts; loops inside a 10 s window combo ×2 per step up to ×4 (2,500 → 5,000 → 10,000). |
| **CHARGE CELLS** (2 magnets) | Each tick of **THE VANE** spinner adds 1 charge, and 8 charge lights a cell (the two take turns); no more charge builds until that cell is used. A lit cell grabs a passing ball for 5,000, opens the STORM ROUTE and flings the ball toward the flipper that makes the next shot. Charge and lit cells persist across balls. |
| **STORM ROUTE** | After a cell grab, make the SPINE RUN, THE CIRCUIT and THE NACELLE in that order, with 14 s for each. The first two pay 10,000 on top of the shot; the nacelle banks a **STRIKE** for 25,000. An unfinished route is lost with the ball, but strikes persist. |
| **SPINE RUN** (ramp) | Left-flipper climb up the rigging and off the top: 10,000 pts + 500 bonus units. |
| **BALLAST bank** (3 drop targets) | A right-flipper cross shot. Completing it pays 5,000 and sheds ballast: 15 seconds of **all scores ×2** with both outlane saves lit, the **STATIC** kickback (left) and **THE KEEL** (right, a subway back to the plunger lane). STATIC also starts every ball lit for one save, and the bank relights it. |
| **THE NACELLE scoop** (kickout) | Awards the next instrument, wrapping: **TELLTALE** 5,000 → **BAROGRAPH** 10,000 → **CEILOMETER** 15,000 → **STORM WARNING** 25,000 (+500 bonus units each). STORM WARNING lights LIGHTNING WATCH. Ladder progress persists across balls. |
| **LIGHTNING WATCH** (DMD video mode) | Lit by STORM WARNING. The next Nacelle shot holds the ball while 3 strikes charge: press the *matching* flipper (left for port, right for starboard) within 2 s for 15,000. Call all three to bank a STRIKE (without the route's 25,000). |
| **SQUALL** (multiball) | Bank **3 STRIKES** to start a 3-ball multiball: 25 seconds of **all scores ×2** with both cells running, 25,000 for every cell grab and a doubled SPINE RUN. Ends early if the last ball in play drains. |
| **STORM GLASS** (skill shot) | Once per ball, a soft plunge that peaks partway up the plunger lane pays 15,000 + 500 bonus units and spots a G-A-L-E letter. |
| **THE EYE** (wizard mode) | Start a **SQUALL**, complete **2 STORM ROUTES** and raise the bonus multiplier to **×6** to light THE NACELLE. The squall and routes carry over between balls, but the ×6 has to be built in one. Shooting it starts 30 seconds of **all scores ×2** with the cells standing down. Ends with the ball. |

---

## Rendering: 2D and 3D

Both renderers sit behind the same `Renderer` interface and read the same physics state — you can
switch from the settings overlay on the attract screen (Esc → **Renderer**) without reloading the
page.

- **2D CLASSIC** (default) — plain Canvas 2D with a scrolling camera, in the style of the
  originals. This is the reference renderer and loads nothing extra.
- **3D (BETA)** — a Three.js scene, lazy-loaded as its own chunk (2D play never loads it, although
  the live site's service worker precaches it so that 3D also works offline). The playfield SVG
  textures the table plane, the collision geometry is extruded into real walls, ramps and
  wireforms are built in true height, and the DMD/backglass move to a side panel (on portrait
  screens both renderers show just the DMD, in a strip above the table). Physics stays identical —
  the 3D view is a different camera on the same game.
- **3D camera** — within 3D mode, toggle between **TILTED** (perspective, over-the-shoulder)
  and **TOP-DOWN** (orthographic classic view).
- **Render scale** — a resolution slider (0.5–1×) for paint-bound machines, stored separately
  for each renderer (default 1× in 2D, 0.75× in 3D); the slider edits the active one.

The renderer choice, 3D camera, and table selection all persist in `localStorage` across
sessions.

## Settings overlay (Esc)

The overlay opens on the attract screen only, with Esc or the gear button at the top right. During
a game Esc opens a pause card instead: **Resume**, or **Exit game**, which forfeits the score.

The overlay holds: SFX / music volumes, render scale, table select, the 2D/3D renderer and 3D
camera toggles, touch controls (AUTO / ON / OFF), haptics and shake to nudge (each listed only
where the browser supports it), the frame stats and key hints lines, the **Physics tuning**
show/hide toggle (below), and full key remapping.

### Physics tuning panel (dev tool)

The physics tuning panel — sliders for the main feel constants (table slope, flipper torque,
restitution, kicker eject speed, …) plus the physics-body debug overlay — is **hidden by
default**. It can only be summoned from the settings overlay: Esc → **Physics tuning** →
SHOWN. Its visibility persists separately from the tuning values, so resetting tuning to
defaults never pops the panel open.

## Development

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production bundle |
| `npm run preview` | Serve the production build locally, at the `/pinball-reverie/` base path |
| `npm run simcheck [table]` | Headless physics smoke test (all tables by default) — run after any physics or playfield-SVG change |
| `npm run soak [seed] [table]` | Randomized 10-minute play simulation that flags ball traps and out-of-bounds escapes |
| `npm run entcheck` | Headless behaviour checks for the diverter, lift, magnet and disc entities in a synthetic world: run after touching any of them |
| `npm run songcheck [table]` | Checks every song and sound palette: notes in range, every state and effect present, samples clean. Run after touching `src/audio/` |
| `npm run render-audio <table> [dir] [part]` | Renders a table's music and effects to WAV files to listen to, and measures them (needs Playwright's Chromium) |
| `npm run verify:touch` | Headless browser test of the touch overlay and portrait layout (needs `npx playwright install chromium`) |
| `npm run icons` | Regenerate the PWA and favicon PNGs from the SVG masters in `design/` (needs Playwright's Chromium) |

Each table's shape truth is its `design/tables/<id>/playfield.svg` (collision walls, sensors,
anchors, and height profiles are parsed from named layers); scoring and mode parameters live in
`design/tables/<id>/rules.json` — code carries no scoring numbers. The global art style guide
is `design/STYLE-GUIDE.md`, and the build plan at `docs/plans/pinball-build-plan.md` is the
source of truth for architecture decisions.
