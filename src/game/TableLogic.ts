import type { EventBus } from "../core/EventBus";
import type { Scoring } from "./Scoring";
import type { SfxName, SfxOpts } from "../audio/sfx";
import type { NoteCall, TuneNote } from "../audio/notation";
import type { DmdScene } from "../render/dmd/DmdScene";
import type { DmdMode, SceneText } from "../render/dmd/book";

/**
 * The seam between the generic Game shell and a table's ruleset (M10).
 * Game owns the universal machine (phases, balls, saver, tilt, plunger,
 * generic element sfx/fx, shared DMD scenes); a TableLogic owns everything
 * themed — modes, multiplier lanes, kicker awards, per-table DMD scenes.
 * Logic modules subscribe to the EventBus themselves for physics events.
 */
export interface TableLogicCtx {
  bus: EventBus;
  scoring: Scoring;
  /** Play a sound by name; `id` picks a palette's variant of it. */
  sfx: (name: SfxName, o?: SfxOpts) => void;
  /** Camera shake (cabinet-moved moments only, per the juice rule). */
  shake: (mag: number) => void;
  /** Push a DMD scene (priority as DmdQueue). */
  push: (scene: DmdScene, prio?: number) => void;
  /**
   * A DMD scene by name, with live words and points to show in it: from the
   * table's book (src/render/dmd/scenes/<table>.ts), else a shared one (award,
   * jackpot, skill: dmd/shared.ts), else the words alone, which is also what a
   * table gets until its book has loaded. Push the result. Write the name as a
   * literal here, or in an array whose name ends in _SCENES: simcheck reads
   * both and fails on a name that has no scene.
   */
  scene: (key: string, text?: SceneText) => DmdScene;
  /**
   * Extended kicker hold (M12 video modes): `open` keeps the named scoop's
   * hold alive past its holdS until called again with false — the ball sits
   * captive while an input-driven DMD scene runs. Logic must pair every
   * open with a close on a TIMER it owns (never on scene completion — the
   * headless sims have no DMD, and an unclosed hold is a stuck ball).
   */
  holdScoop?: (id: string, open: boolean) => void;
  /**
   * Serve extra balls (M12 multiball): n balls released from `at` with
   * initial velocity `v` (defaults: the plunger spawn, at rest), staggered
   * so they don't overlap. Play phase only; extras drain silently and the
   * ball ends when the LAST one drains. Absent in the headless sims —
   * modes must remain playable single-ball (the frenzy still runs).
   */
  addBalls?: (n: number, at?: { x: number; y: number }, v?: { x: number; y: number }) => void;
  /**
   * Physical ball lock (M12): transfer the ball a kicker is currently
   * holding into a visible parked berth (the locked ball leaves play; a
   * fresh ball is served to the plunger if it was the last live one).
   * Returns false when nothing was held / not in play. Absent in the sims —
   * logic must keep a virtual-lock path (clunk-and-release) as fallback.
   */
  lockBall?: (kickerId: string, berth: { x: number; y: number }) => boolean;
  /** Release parked locks into play as multiball extras, the longest parked
   * first: all of them, or at most `most`. Returns how many were released (top
   * up with addBalls for a fixed-count multiball). */
  releaseLocks?: (most?: number) => number;
  /**
   * Whether the ball-saver is live right now (differentiation pass; e.g.
   * Moondial's gnomon rises with the saver). Game owns the saver; sims
   * provide a stand-in window so saver-gated geometry gets soak coverage.
   */
  saverActive?: () => boolean;
  /** Balls in play, with those asked for and not yet served; parked ones do
   * not count. The rules hear nothing when an extra ball drains, so a
   * multiball ends by asking. Absent: one. */
  liveBalls?: () => number;
  /**
   * Play a note on one of the song's `voices`: `degree` counts up the scale.
   * It sounds on the next half beat (or what the voice's `grid` says), moved
   * to a pitch that agrees with the music there, so any shot at any time is in
   * tune; notes asked for in one frame sound together. Write the voice's name
   * as a literal after `voice:`, or in an array whose name ends in _VOICES:
   * songcheck reads both. The sims have none of these three, and a player may
   * have no sound: rules must never wait for them.
   */
  note?: (n: NoteCall) => void;
  /**
   * Play a tune back in time over the music, from the next bar, again and
   * again until the music's state changes. Asked for as a mode begins, it
   * starts with that mode's music. Steps are sixteenths; at most eight bars.
   * Asked for again while it plays, the notes change and it keeps its place;
   * an empty tune stops it.
   */
  perform?: (tune: readonly TuneNote[], voice: string) => void;
  /** Where the music is within the beat, 0 to 1. Undefined without music, so
   * keep a clock of your own to fall back on. */
  beat?: () => number | undefined;
  /** Sixteenths into the tune `perform` is playing. Undefined when none is. */
  tuneAt?: () => number | undefined;
}

/** What the music can be asked for during play (src/audio/notation.ts). */
export type MusicState = "main" | "mode" | "multiball" | "wizard";

/** What a part of the picture is doing (TableGeometry.parts). Anything left
 * out is as the master draws it. */
export interface PartState {
  /** 0 to 1. */
  alpha?: number;
  /** Moved by this much (m). */
  dx?: number;
  dy?: number;
  /** Turned about the middle of its box (rad, clockwise as the table is seen). */
  angle?: number;
  /** Shows only this fraction of the box, 0 to 1, from the bottom edge up; a
   * negative one from the top edge down. */
  level?: number;
  /** The picture slid along inside its box (m), wrapping round at the edges.
   * Measured along the box's own sides, so it turns with `angle`. */
  scrollX?: number;
  scrollY?: number;
}

export interface TableLogic {
  update(dt: number): void;
  /** Ball drained: combos and timed modes die with it. */
  endBall(): void;
  /** New game: zero all progression. */
  resetGame(): void;
  /**
   * A rollover lane was hit during play (Game gates: play phase, not
   * tilted). Owns the lane-set → bonus-multiplier rule.
   */
  onRollover(id: string): void;
  /** Persistent lamp glow for a rollover lane insert (0..1). */
  laneLit(id: string): number;
  /** Persistent glow for an extra insert lamp (TableGeometry.lamps). */
  lamp(id: string): number;
  /**
   * Whether a kicker/subway may capture right now (kickbacks and lit-gated
   * subways say no while unlit; plain scoops always say yes).
   */
  kickerLit(id: string): boolean;
  /**
   * A kicker/subway capture actually happened (Game confirmed it — not just
   * the sensor firing, which can re-trigger during cooldown). Award ladders
   * and lit-state consumption belong here.
   */
  onCapture?(id: string): void;
  /**
   * A main flipper was pressed (edge, play phase, not tilted). Classic
   * lane-change: tables may rotate their lit rollover lanes on it.
   */
  onFlipper?(side: "left" | "right"): void;
  /**
   * A sensor-skill-<id> band fired (Game gates: play phase, not tilted)
   * with the ball's speed (m/s) at that instant. STYLE-GUIDE §4: a soft
   * plunge peaking inside the band arrives slow; a full plunge rips
   * through fast — the qualifying threshold is the table's rules call.
   */
  onSkillShot?(id: string, speed: number): void;
  /**
   * Which blade of a diverter should be solid right now (M12, polled per
   * frame). Absent hook or unknown name: the def's `initial` blade holds.
   */
  diverterBlade?(id: string): string;
  /** Whether a magnet is armed right now (M12; default unlit = inert). */
  magnetLit?(id: string): boolean;
  /**
   * Directed fling (Thunderhead's charge cells): the release direction for
   * a magnet's next fling, polled each frame while it holds. Undefined (or
   * absent hook) = the def's static fling vector. Normalised at use.
   */
  magnetFling?(id: string): { x: number; y: number } | undefined;
  /**
   * One-line live status for the score readout's bottom ticker (DMD pass):
   * collected letters, mode timers — max ~21 glyphs. Undefined = no line.
   */
  dmdStatus?(): string | undefined;
  /**
   * The timed mode or multiball now running, for the display's big countdown
   * and bar (it replaces the status line). A read-only look at the rules;
   * undefined when nothing is timed. The title fits in about 14 glyphs;
   * `label` names the shot `value` is for, in up to eight letters.
   */
  dmdMode?(): DmdMode | undefined;
  /**
   * Paged progress readout (DMD pass): shown when the player holds both
   * flippers ~2 s in play. Each page is [line1, line2?].
   */
  statusReport?(): string[][];
  /**
   * Multiplier on the sling kick impulse right now (differentiation pass;
   * e.g. Small Hours' TUNED monitors). Absent hook or 1 = stock kick. Keep
   * it modest (~0.8–1.3): the sling geometry was trap-proofed at stock
   * strength, and soak only covers the values a table actually returns.
   */
  slingBoost?(): number;
  /** A rotating disc's spin rate, signed rad/s (M12; default 0 = parked). */
  discSpin?(id: string): number;
  /**
   * Which way is down: 1 as built (default), -1 reversed, 0 weightless, and
   * anything between while it turns: the easing is the table's own. Back at 1
   * after endBall and resetGame, and on the bus's `ballSpawn` too, because a
   * ball the saver gives back does not end the ball. The engine serves under
   * 1 whatever this says, and keeps to 1 until this agrees.
   */
  gravity?(): number;
  /**
   * The scenery set that should stand (TableGeometry.scenery), "" for the
   * bare stage. Absent hook: the def's `initial` set stays.
   */
  scene?(): string;
  /** A conveyor belt's surface speed, signed m/s (default 0 = parked). */
  beltSpeed?(id: string): number;
  /**
   * Where a moving part of the picture is now, polled per frame by Game.
   * Undefined = at rest, as drawn. Return the same object each time, changed
   * in `update`, rather than a new one per frame. Art only: it must not change
   * state, and the sims never ask.
   */
  part?(id: string): PartState | undefined;
  /**
   * How dark the table is, 0 to 1: everything dims but a pool of light round
   * the ball, lit lamps and the flippers. The logic owns the fade.
   */
  darkness?(): number;
  /**
   * The mood of the moment, polled per frame by Game for the music. Read it
   * from flags the rules already keep: no state, no side effects. Absent
   * hook = always "main".
   */
  musicState?(): MusicState;
  /** Progress toward the wizard mode, 0 to 1: layers join the main tune. */
  intensity?(): number;
  /** Has this part of the band joined in? Asked at every bar of main and of
   * the wizard mode for the tracks that name a `part` (src/audio/notation.ts). */
  awake?(part: string): boolean;
  /** Seconds left of a timed mode: the last five tick. 0 when untimed. */
  modeRemaining?(): number;
  /** Detunes the music, in cents (Small Hours' record deck). */
  musicBend?(): number;
}
