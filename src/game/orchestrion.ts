import type { MusicState, PartState, TableLogic, TableLogicCtx } from "./TableLogic";
import type { DmdMode } from "../render/dmd/book";
import { SequenceScene, type DmdScene } from "../render/dmd/DmdScene";
import { arrange, asItTurns, nameOf, TURN, twice, type BarrelNote, type Pin, type Section } from "./arrange";
import rules from "../../design/tables/orchestrion/rules.json";

const SECTION_VOICES: readonly Section[] = ["pipes", "bells", "drums", "keys", "reeds"];
/** What the barrel is played on: the last stop drawn says which. Before any, `box`. */
const TUNE_VOICES = ["pipes", "reeds", "bells", "box"] as const;
type TuneVoice = (typeof TUNE_VOICES)[number];

const NAME: Record<Section, string> = { pipes: "PIPES", bells: "BELLS", drums: "DRUMS", keys: "KEYS", reeds: "REEDS" };
/** Who wakes up, as the display puts it. */
const PLAYER: Record<Section, string> = {
  pipes: "THE KEEPER", bells: "THE FISHMONGER", drums: "THE COALMAN", keys: "THE POSTMISTRESS", reeds: "THE ATTENDANT",
};
/** The shot that makes a section sound, in a word. */
const SHOT: Record<Section, string> = { pipes: "PIPES", bells: "BELLS", drums: "DRUMS", keys: "KEYS", reeds: "STOPS" };
const WAKE_SCENES = ["pipes", "bells", "drums", "keys", "reeds"];

const LETTERS = ["M", "U", "S", "I", "C"] as const;
const PIPE_IDS = ["1", "2", "3", "4", "5"];
const BAYS = ["swell1", "swell2", "swell3"] as const;
/** The voice each stop draws. */
const BAY_VOICES: readonly TuneVoice[] = ["pipes", "reeds", "bells"];
const BERTHS = [0.226, 0.276, 0.326].map((x) => ({ x, y: 0.392 }));
/** Where each instrument stands across the table (m), for the ear. */
const ACROSS = {
  pipes: [0.082, 0.134, 0.186, 0.238, 0.29],
  bells: [0.468, 0.475, 0.482, 0.489, 0.496],
  kettles: [0.362, 0.446, 0.454],
  ribs: [0.09, 0.17],
  governor: 0.121,
  keys: 0.11,
};
const keyX = (n: number): number => 0.03 + (n - 1) * 0.0235;
const crownX = (n: number): number => 0.082 + (n - 1) * 0.052;

/** Seconds of one beat: the barrel turns once in four bars of four. */
const BEAT_S = rules.barrel.turnS / 16;
// the picture of the barrel, in metres: two bars show at a time
const STEP_M = 0.15 / 32;
const DEGREE_M = 0.018;
const SHOWN = 15;

type Mode = "recital" | "tutti" | "keepTime" | "performance";

/** What one ball is in the middle of: a run down the keys, a trip over the
 * crown. In TUTTI two can be at it side by side. */
interface Trip {
  key: number;
  keyAt: number;
  crown: number;
  notes: number;
  crownAt: number;
}

/**
 * The Orchestrion ruleset (design truth in the table's BRIEF.md), values from
 * the rules JSON. Every place on the table is a note, and the notes are the
 * point of it:
 *
 * - THE BARREL: pipes, bells and stops knock a pin into the next of sixteen
 *   slots, and the machine plays them back (arrange.ts) as it turns.
 * - WIND: the bellows and the console fill it, time empties it. Full, the
 *   stop shutters stand open; nearly empty, the loose key springs up and the
 *   music sags.
 * - FIVE SECTIONS wake, each by its own shots, join the music and pay double.
 * - THE CONSOLE starts what is ready, in a fixed order, and always gives wind
 *   and a run down the keys: RECITAL, TUTTI, KEEP TIME, THE PERFORMANCE.
 * - THE FIRST NOTE: the plunger aims at a lit pipe the flippers can move.
 *
 * Nothing here waits for the music or the display: without them the barrel
 * turns on a clock of its own at the same tempo.
 */
export class OrchestrionLogic implements TableLogic {
  private now = 0;

  // ── where the ball is ──
  private inLane = true;
  private heldUntil = -Infinity;
  private trunkFrom = Infinity;
  private trunkUntil = -Infinity;
  /** The console is holding past its time for a mode. */
  private holding = false;

  // ── the barrel ──
  private pins: Pin[] = [];
  /** The slot the next pin goes into once all are full. */
  private oldest = 0;
  /** As they will sound, and the same filled up to sixteen from its own bars. */
  private notes: BarrelNote[] = [];
  private whole: BarrelNote[] = [];
  private voice: TuneVoice = "box";
  private freshPins = 0;
  private tuneDue = false;
  /** Nobody is playing: before the plunge, and once the game is over. The tune
   * is then heard whole, filled up from its own bars. */
  private waiting = true;
  private heardAs: MusicState = "main";
  /** Where the barrel is, in sixteenths: the music's count, or our own. */
  private turn = 0;

  // ── wind ──
  private wind = rules.wind.start;
  private forte = true;
  private sprung = false;
  private bend = 0;

  // ── sections ──
  private awakeNow = new Set<Section>();
  private letters = new Set<string>();
  private bellsDown = new Set<string>();
  private kettleHits = 0;
  private runs = 0;
  private stops = 0;
  private pedalLit = true;

  // ── runs of the keys and the crown, by ball ──
  private trips = new Map<number, Trip>();
  private keySoundAt = -Infinity;
  private ticks = 0;

  // ── THE FIRST NOTE ──
  private skillPipe = 0;
  private skillLive = false;
  private skillSpent = false;

  // ── console and modes ──
  private rung = 0;
  private keepTimeLit = false;
  private parked: string[] = [];
  /** Bays with a real ball behind their shutter (the sims only pretend). */
  private berthed = new Set<string>();
  private mode: Mode | null = null;
  private modeUntil = -Infinity;
  private modeTotal = 0;
  private recitals = 0;
  private tuttis = 0;
  /** What the console has to offer and the display has said so. */
  private offered: Mode | null = null;
  // recital
  private sheet: BarrelNote[] = [];
  private sheetAt = 0;
  private wantUntil = -Infinity;
  private streak = 1;
  // tutti
  private owing = new Set<Section>();
  /** Until then a multiball is kept at its full number of balls. */
  private fullUntil = -Infinity;
  private nextOutAt = -Infinity;
  // keep time
  private beatZero = 0;
  private taps: (boolean | null)[] = [];
  private beatShown = -1;
  // the performance
  private soloUntil = -Infinity;
  private soloTune = false;
  private played = 0;
  private lastFlip = { side: "", at: -Infinity };

  // ── what is on its way to the display, and what moves ──
  private news: DmdScene[] = [];
  private aside: DmdScene | undefined;
  private hop: Record<Section, number> = { pipes: 0, bells: 0, drums: 0, keys: 0, reeds: 0 };
  private gullAt = -Infinity;
  private parts = new Map<string, Required<Pick<PartState, "alpha" | "dx" | "dy" | "angle" | "level" | "scrollY">>>();

  constructor(private ctx: TableLogicCtx) {
    const { bus } = ctx;
    bus.on("sensor", ({ kind, id, ballId }) => this.onSensor(kind, id ?? "", ballId));
    bus.on("hit", ({ kind, id }) => this.onHit(kind, id));
    bus.on("spinnerTick", () => this.onTick());
    bus.on("bankComplete", () => this.onBells());
    bus.on("ballSpawn", () => this.onServe());
    // the music changes with the launch, and a tune does not outlive a change
    bus.on("launch", () => {
      this.waiting = false;
      this.tuneDue = true;
    });
  }

  // ─────────────── what the rest of the game asks ───────────────

  private get performing(): boolean {
    return this.mode === "performance" && this.now >= this.soloUntil;
  }
  /** THE LAST CHORD is ringing. */
  private get bowing(): boolean {
    return this.mode === "performance" && this.played === rules.barrel.pins;
  }
  private get performReady(): boolean {
    const { recitals, tuttis } = rules.performance;
    return !this.mode && this.awakeNow.size === SECTION_VOICES.length && this.pins.length === rules.barrel.pins &&
      this.recitals >= recitals && this.tuttis >= tuttis;
  }
  private get recitalReady(): boolean {
    return !this.mode && this.freshPins >= rules.recital.freshPins;
  }
  private get tuttiReady(): boolean {
    return !this.mode && this.parked.length >= rules.tutti.parked;
  }

  musicState(): MusicState {
    return this.mode === "performance" ? "wizard" : this.mode === "tutti" ? "multiball" : this.mode ? "mode" : "main";
  }

  intensity(): number {
    return this.awakeNow.size / SECTION_VOICES.length;
  }

  awake(part: string): boolean {
    return this.awakeNow.has(part as Section);
  }

  /** KEEP TIME is left out: a clock ticking seconds would fight its beat. */
  modeRemaining(): number {
    if (!this.mode || this.mode === "keepTime" || this.now < this.soloUntil || this.bowing) return 0;
    return Math.max(0, this.modeUntil - this.now);
  }

  musicBend(): number {
    return this.bend;
  }

  /** The pedal when lit, and not for a tilted ball; the trunk while the
   * console's ball is on its way up; a bay unless a parked ball is in it. */
  kickerLit(id: string): boolean {
    if (id === "pedal") return this.pedalLit && !this.ctx.scoring.muted;
    if (id === "trunk") return this.now >= this.trunkFrom && this.now < this.trunkUntil;
    return !this.berthed.has(id);
  }

  diverterBlade(id: string): string {
    if (id === "loosekey") return this.sprung && this.mode !== "performance" ? "sprung" : "down";
    return !this.berthed.has(id) && (this.forte || this.mode) ? "open" : "shut";
  }

  laneLit(id: string): number {
    return this.letters.has(id) ? 0.7 : 0;
  }

  lamp(id: string): number {
    const blink = this.beatAt < 0.5 ? 1 : 0.15;
    const pipe = /^skill(\d)$/.exec(id);
    if (pipe) return this.skillLive && Number(pipe[1]) - 1 === this.skillPipe ? blink : 0;
    const section = (s: Section): number => (this.wants(s) ? blink : this.awakeNow.has(s) ? 0.45 : 0);
    switch (id) {
      case "loop":
      case "governor":
        return section("pipes");
      case "bells":
      case "drums":
      case "keys":
        return section(id);
      case "stop1":
      case "stop2":
      case "stop3":
        return this.berthed.has(`swell${id[4]}`) ? 1 : section("reeds") || (this.forte ? 0.3 : 0);
      case "bellows":
        return this.sprung ? blink : this.forte ? 0 : 0.8;
      case "console":
        return this.tuttiReady || this.recitalReady || this.keepTimeLit ? blink : 0.35;
      case "perform":
        return this.performReady ? blink : this.mode === "performance" ? 1 : 0;
      case "pedal":
        return this.pedalLit ? 0.9 : 0;
      case "loosekey":
        return this.sprung ? blink : this.wind < rules.wind.relatchAt ? 0.6 : 0;
      case "comb":
        return this.sounding ? 1 : this.mode === "keepTime" ? blink : 0.15;
      case "beatLeft":
      case "beatRight":
        return this.mode === "keepTime" ? blink : 0;
    }
    return 0;
  }

  /** Is this section's shot asked for right now? */
  private wants(section: Section): boolean {
    if (this.mode === "recital") return this.wanted?.from === section;
    if (this.mode === "tutti") return this.owing.has(section);
    return this.performing && !this.bowing;
  }

  part(id: string): PartState | undefined {
    return this.parts.get(id);
  }

  // ─────────────── the clock ───────────────

  update(dt: number): void {
    this.now += dt;
    this.updateWind(dt);
    this.updateMode();
    const { scoring } = this.ctx;
    scoring.eclipseFactor = this.mode === "tutti" ? rules.tutti.scoreFactor : this.performing ? rules.performance.scoreFactor : 1;
    this.offer(this.performReady ? "performance" : this.recitalReady ? "recital" : null);

    const state = this.musicState();
    if (this.tuneDue || state !== this.heardAs) this.playTune();
    this.heardAs = state;
    this.tuneDue = false;

    this.updatePicture(dt);
    this.tell();
  }

  /** Say what the console will start, each time there is something new. */
  private offer(mode: "performance" | "recital" | null): void {
    if (mode === this.offered) return;
    this.offered = mode;
    if (!mode) return;
    this.ctx.sfx("lit");
    if (mode === "performance") this.say(this.ctx.scene("orchestra", { caption: "ALL IS READY", sub: "CONSOLE: PERFORMANCE" }));
    else this.say(this.ctx.scene("recitalLit", { caption: "A TUNE TO PLAY", sub: "CONSOLE: RECITAL" }));
  }

  private updateWind(dt: number): void {
    const { leakPerS, forteOn, forteOff, sprungAt, relatchAt, sagCents } = rules.wind;
    const kept = this.inLane || this.now < this.heldUntil || this.holding || this.mode === "tutti" || this.mode === "performance";
    if (!kept) this.wind = Math.max(0, this.wind - leakPerS * dt);
    if (this.forte ? this.wind < forteOff : this.wind >= forteOn) {
      this.forte = !this.forte;
      if (this.forte) this.mutter(this.ctx.scene("forte", { caption: "SHUTTERS OPEN", sub: "DRAW A STOP" }));
    }
    if (this.sprung ? this.wind >= relatchAt : this.wind < sprungAt) {
      this.sprung = !this.sprung;
      this.ctx.sfx("special", { id: this.sprung ? "windLow" : "swell" });
      if (this.sprung) this.say(this.ctx.scene("windLow", { caption: "OUT OF BREATH", sub: "SHOOT THE BELLOWS" }));
    }
    const sag = this.sprung && this.mode !== "performance" ? -sagCents : 0;
    this.bend += Math.max(-sagCents * dt, Math.min(sagCents * dt, sag - this.bend));
  }

  private updateMode(): void {
    if (this.mode && this.ctx.scoring.muted) this.stopMode(false); // a tilt ends it, and frees a ball the console holds
    if (this.now < this.fullUntil) this.letOut();
    if (this.mode === "recital" && this.now >= this.wantUntil) this.wantNext();
    if (this.mode === "keepTime") this.updateKeepTime();
    if (this.mode === "performance") this.updatePerformance();
    if (this.mode && this.now >= this.modeUntil) this.stopMode(true);
  }

  // ─────────────── new balls and new games ───────────────

  private onServe(): void {
    this.inLane = true;
    this.heldUntil = -Infinity;
    this.trunkUntil = -Infinity;
    this.wind = Math.max(this.wind, rules.wind.start);
    this.trips.clear();
    this.waiting = this.tuneDue = true;
    if (!this.skillSpent) this.lightPipe();
  }

  endBall(): void {
    this.stopMode(false);
    this.skillLive = this.skillSpent = false;
    this.trips.clear();
    this.heldUntil = this.trunkUntil = -Infinity;
    this.ctx.scoring.eclipseFactor = 1;
    this.news.length = 0;
    this.aside = undefined;
  }

  /** `bellsDown` is left alone: the bells themselves stay as they are. */
  resetGame(): void {
    this.pins = [];
    this.notes = [];
    this.whole = [];
    this.oldest = this.freshPins = 0;
    this.voice = "box";
    this.endBall();
    this.wind = rules.wind.start;
    this.forte = true;
    this.sprung = false;
    this.bend = 0;
    this.awakeNow.clear();
    this.letters.clear();
    this.kettleHits = this.runs = this.stops = 0;
    this.pedalLit = true;
    this.skillPipe = 1; // the first ball's pipe is then the widest to aim for
    this.rung = 0;
    this.keepTimeLit = false;
    this.parked = [];
    this.berthed.clear();
    this.recitals = this.tuttis = 0;
    this.offered = null;
  }

  // ─────────────── what the ball does ───────────────

  private trip(ballId = -1): Trip {
    let trip = this.trips.get(ballId);
    if (!trip) this.trips.set(ballId, (trip = { key: 0, keyAt: -Infinity, crown: 0, notes: 0, crownAt: -Infinity }));
    return trip;
  }

  private onSensor(kind: string, id: string, ballId?: number): void {
    const trip = this.trip(ballId);
    if (kind === "lane" && id === "home") {
      this.cameHome(trip);
      return;
    }
    this.inLane = false;
    if (this.ctx.scoring.muted) return;
    if (kind === "lane" && id.startsWith("key")) this.onKey(Number(id.slice(3)), trip);
    else if (kind === "lane" && id.startsWith("over")) this.onCrown(Number(id.slice(4)), trip);
    else if (kind === "spinner") this.missed();
    else if (kind === "ramp-entry") {
      this.missed();
      trip.crown = trip.notes = 0;
      trip.crownAt = this.now;
    }
  }

  private onHit(kind: string, id: string): void {
    this.inLane = false;
    if (kind === "target") this.bellsDown.add(id);
    if (this.ctx.scoring.muted) return;
    this.missed();
    const i = Number(id) - 1;
    if (kind === "bumper") this.onKettle(i);
    else if (kind === "target") {
      this.strike("bells", rules.notes.bells[i], ACROSS.bells[i], rules.points.target);
    } else if (id === "ribl" || id === "ribr") {
      const rib = id === "ribl" ? 0 : 1;
      this.addWind(rules.wind.kick);
      this.ctx.sfx("special", { id: "bellows", x: ACROSS.ribs[rib], v: this.wind / 100 });
      this.ctx.note?.({ voice: "reeds", degree: rules.notes.ribs[rib], x: ACROSS.ribs[rib], v: 0.3 });
    }
  }

  /** A pipe: a letter, a note and a pin. */
  onRollover(id: string): void {
    if (this.ctx.scoring.muted) return;
    const i = PIPE_IDS.indexOf(id);
    const first = this.skillLive && i === this.skillPipe;
    this.missed();
    if (first) {
      this.ctx.sfx("skillShot");
      this.ctx.scoring.bonusUnits += rules.skill.bonusUnit;
      const value = this.ctx.scoring.award(rules.skill.points, "THE FIRST NOTE");
      this.say(this.ctx.scene("skill", { caption: "THE FIRST NOTE", value }));
    }
    this.strike("pipes", rules.notes.pipes[i], ACROSS.pipes[i], rules.points.rollover, first ? 1 : 0.75);
    this.letters.add(id);
    if (this.letters.size < LETTERS.length) return;
    this.letters.clear();
    const { scoring } = this.ctx;
    if (scoring.multiplier < rules.music.maxMultiplier) scoring.multiplier++;
    this.ctx.sfx("multiplier");
    const value = scoring.award(rules.music.points, "M-U-S-I-C");
    this.say(this.ctx.scene("music", { caption: "M-U-S-I-C", sub: `BONUS ×${scoring.multiplier}`, value }));
    this.wake("pipes");
  }

  private onKettle(i: number): void {
    this.strike("drums", rules.notes.kettles[i], ACROSS.kettles[i], rules.points.bumper);
    if (this.awakeNow.has("drums") || ++this.kettleHits < rules.sections.kettleHits) return;
    this.wake("drums");
  }

  /** The fifth bell is down. Scoring has paid for the set. */
  private onBells(): void {
    this.bellsDown.clear();
    if (this.ctx.scoring.muted) return;
    this.pedalLit = true;
    if (this.awakeNow.has("bells")) this.extra(rules.points.bankComplete, "ALL BELLS");
    const value = this.ctx.scoring.payout(rules.points.bankComplete * this.worth("bells"));
    this.say(this.ctx.scene("bank", { caption: "ALL FIVE BELLS", sub: "PEDAL LIT", value }));
    this.wake("bells");
  }

  /** The governor turns on long after the ball has gone. */
  private onTick(): void {
    if (this.ctx.scoring.muted) return;
    const degree = rules.notes.governor[this.ticks++ % rules.notes.governor.length];
    this.ctx.note?.({ voice: "box", degree, x: ACROSS.governor, v: 0.2 });
  }

  /** One key of the eight. The ball is quicker than the music, so a key that
   * follows too soon on another only flashes; the last one always sounds. */
  private onKey(n: number, trip: Trip): void {
    const { points, bonusUnit, run, runGapS, soundGapS } = rules.keys;
    this.ctx.scoring.award(points * this.worth("keys"), "KEY");
    this.ctx.scoring.bonusUnits += bonusUnit;
    if (n === 8 || this.now - this.keySoundAt >= soundGapS) {
      this.keySoundAt = this.now;
      this.ctx.note?.({ voice: "keys", degree: n - 1, x: keyX(n), v: n === 8 ? 0.7 : 0.45 });
    }
    this.hop.keys = 1;
    trip.key = n === 1 ? 1 : n === trip.key + 1 && this.now - trip.keyAt <= runGapS ? n : 0;
    trip.keyAt = this.now;
    if (trip.key < 8) return;
    trip.key = 0;
    this.runs++;
    const value = this.ctx.scoring.award(run * this.worth("keys"), "FULL RUN");
    if (!this.onShot("keys", ACROSS.keys)) this.mutter(this.ctx.scene("run", { caption: "A FULL RUN", value }));
    if (!this.awakeNow.has("keys") && this.runs >= rules.sections.runs) this.wake("keys");
  }

  /** Over the tops of the pipes, a soft note each. From the loop and in order
   * it is a glissando. */
  private onCrown(n: number, trip: Trip): void {
    this.ctx.note?.({ voice: "pipes", degree: rules.notes.crown[n - 1], x: crownX(n), v: 0.35 });
    const { notes, windowS } = rules.loop;
    if (n <= trip.crown || this.now - trip.crownAt > windowS) return;
    trip.crown = n;
    trip.crownAt = this.now;
    if (++trip.notes !== notes) return;
    this.ctx.sfx("rampComplete");
    const value = this.ctx.scoring.award(rules.points.orbit, "GLISSANDO");
    this.say(this.ctx.scene("glissando", { caption: "GLISSANDO", value }), 1);
  }

  /** Something came down the launch lane, or is on its way up it. */
  private cameHome(trip: Trip): void {
    const round = trip.notes >= rules.loop.notes && this.now - trip.crownAt <= rules.loop.windowS;
    this.inLane = true;
    trip.notes = 0;
    if (!round || this.ctx.scoring.muted) return;
    this.ctx.sfx("special", { id: "gull" });
    this.gullAt = this.now;
    const value = this.ctx.scoring.award(rules.loop.daCapo, "DA CAPO");
    this.lightPipe();
    this.say(this.ctx.scene("daCapo", { caption: "DA CAPO", sub: "AIM FOR THE PIPE", value }));
  }

  // ─────────────── notes and pins ───────────────

  private worth(section: Section): number {
    return this.awakeNow.has(section) ? rules.sections.double : 1;
  }

  /** A section that is awake is worth more than Scoring has already paid. */
  private extra(points: number, label: string): void {
    this.ctx.scoring.award(points * (rules.sections.double - 1), label);
  }

  /** One hit on a section: its note, its pin if it makes them, its pay. */
  private strike(section: "pipes" | "bells" | "drums", degree: number, x: number, points: number, v = 0.75): void {
    if (this.awakeNow.has(section)) this.extra(points, NAME[section]);
    this.hop[section] = 1;
    if (this.onShot(section, x)) return;
    this.ctx.note?.({ voice: section, degree, x, v });
    if (section !== "drums") this.pin(degree, section);
  }

  /** What a mode makes of a section's shot. True if the shot has sounded the
   * tune's next note instead of its own. */
  private onShot(section: Section, x: number): boolean {
    if (this.mode === "recital" && this.wanted?.from === section) this.recitalHit();
    else if (this.mode === "tutti" && this.owing.delete(section)) this.tuttiHit(section);
    else if (this.performing) return this.performNote(section, x);
    return false;
  }

  private pin(degree: number, from: Section): void {
    if (this.mode === "recital" || this.mode === "performance") return; // it is being read from
    const { pins, points, bonusUnit, playFrom } = rules.barrel;
    const at = this.pins.length < pins ? this.pins.length : this.oldest;
    if (this.pins.length === pins) this.oldest = (this.oldest + 1) % pins;
    this.pins[at] = { degree, from };
    this.notes = arrange(this.pins);
    this.whole = arrange(this.pins, { whole: true });
    this.freshPins++;
    this.ctx.scoring.award(points, "PIN");
    this.ctx.scoring.bonusUnits += bonusUnit;
    this.ctx.sfx("special", { id: "pin", x: 0.148 + degree * DEGREE_M });
    if (this.pins.length >= playFrom) this.tuneDue = true;
    this.mutter(this.ctx.scene("pin", { caption: nameOf(degree), sub: `PIN ${this.pins.length} OF ${pins}`, loopS: 0.9 }));
  }

  /** Put the barrel's tune on, as the moment wants it. */
  private playTune(): void {
    const { perform } = this.ctx;
    if (!perform) return;
    const tune =
      this.mode === "keepTime" ? [] // the beat and nothing else
      : this.mode === "performance" ? (this.soloTune ? twice(this.pins) : [])
      : this.pins.length < rules.barrel.playFrom ? []
      : this.mode === "recital" || this.waiting ? this.whole : asItTurns(this.pins);
    perform(tune.map(({ step, degree }) => ({ step, degree })), this.voice);
  }

  // ─────────────── waking the orchestra ───────────────

  private wake(section: Section): void {
    if (this.awakeNow.has(section)) return;
    this.awakeNow.add(section);
    const count = this.awakeNow.size;
    this.hop[section] = 1;
    this.ctx.sfx("awardBig", { id: section });
    this.ctx.bus.emit("mode", { kind: `${section}Awake` });
    const value = this.ctx.scoring.award(rules.sections.points * count, `${NAME[section]} AWAKE`);
    const scene = WAKE_SCENES[SECTION_VOICES.indexOf(section)];
    this.say(this.ctx.scene(scene, { caption: PLAYER[section], sub: `${NAME[section]} PAY DOUBLE`, value }));
    if (count === SECTION_VOICES.length) this.say(this.ctx.scene("orchestra", { caption: "THE WHOLE BAND", sub: "ALL FIVE AWAKE" }));
  }

  private addWind(n: number): void {
    this.wind = Math.min(100, this.wind + n);
  }

  // ─────────────── holes ───────────────

  onCapture(id: string): void {
    this.inLane = false;
    if (id === "trunk") {
      this.trunkUntil = -Infinity;
      this.heldUntil = this.now + rules.console.rideS;
      return;
    }
    const bay = (BAYS as readonly string[]).indexOf(id);
    const holdS = id === "console" ? rules.console.holdS : bay >= 0 ? rules.stop.holdS : 0;
    this.heldUntil = this.now + holdS;
    if (id === "console") this.trunkOpens(this.heldUntil);
    if (this.ctx.scoring.muted) return;
    this.missed();
    if (id === "console") this.onConsole();
    else if (bay >= 0) this.onStop(bay);
    else if (id === "pedal") {
      this.pedalLit = false;
      this.say(this.ctx.scene("pedal", { caption: "THE PEDAL", sub: "BALL SAVED" }));
    }
  }

  /** The trunk does not ask whether the console still holds the ball, so it
   * is lit only from the moment that lets go. */
  private trunkOpens(at: number): void {
    this.trunkFrom = at;
    this.trunkUntil = at + rules.console.trunkS;
  }

  /** A stop is drawn: its chord, its pin, its voice for the tune. From the one
   * that wakes the reeds on, the bay keeps the ball, for TUTTI. */
  private onStop(bay: number): void {
    const id = BAYS[bay];
    this.stops++;
    this.hop.reeds = 1;
    const value = this.ctx.scoring.award(rules.stop.points * this.worth("reeds"), `STOP ${bay + 1}`);
    const x = BERTHS[bay].x;
    if (!this.onShot("reeds", x)) {
      for (const degree of rules.notes.stopChords[bay]) this.ctx.note?.({ voice: "reeds", degree, x, v: 0.7 });
      this.pin(rules.notes.stops[bay], "reeds");
    }
    if (!this.mode && this.voice !== BAY_VOICES[bay]) {
      this.voice = BAY_VOICES[bay];
      this.tuneDue = true;
      this.say(this.ctx.scene("stop", { caption: `STOP ${bay + 1}`, sub: `TUNE ON ${NAME[this.voice as Section]}`, value }));
    }
    if (this.stops >= rules.sections.stops) this.wake("reeds");
    if (!this.awakeNow.has("reeds")) return;
    if (this.tuttiReady) this.startTutti();
    else if (!this.mode) this.park(id, bay);
  }

  /** A real ball goes behind its shutter and a new one is served; without
   * `lockBall` the bay only pretends, and lets the ball go again. */
  private park(id: string, bay: number): void {
    this.parked.push(id);
    if (this.ctx.lockBall?.(id, BERTHS[bay])) this.berthed.add(id);
    const left = rules.tutti.parked - this.parked.length;
    this.say(this.ctx.scene("park", { caption: `BALL ${this.parked.length} PARKED`, sub: left > 0 ? `PARK ${left} MORE` : "STOP OR CONSOLE" }));
  }

  /** The first of these that applies. Wind and the run down the keys come
   * with all of them. */
  private onConsole(): void {
    this.addWind(rules.wind.console);
    if (this.performReady) this.startPerformance();
    else if (this.tuttiReady) this.startTutti();
    else if (this.recitalReady) this.startRecital();
    else if (this.keepTimeLit && !this.mode) this.startKeepTime();
    else {
      const { ladder } = rules.console;
      const top = this.rung === ladder.length - 1;
      const value = this.ctx.scoring.award(ladder[this.rung], "CONSOLE");
      this.rung = (this.rung + 1) % ladder.length;
      if (top) this.keepTimeLit = true;
      this.ctx.sfx("award");
      const rung = `COIN ${top ? ladder.length : this.rung} OF ${ladder.length}`;
      this.say(this.ctx.scene("ladder", { caption: "THE CONSOLE", sub: top ? "KEEP TIME IS LIT" : rung, value }));
    }
  }

  // ─────────────── modes ───────────────

  private begin(mode: Mode, seconds: number): void {
    this.mode = mode;
    this.modeUntil = this.now + seconds;
    this.modeTotal = this.ctx.scoring.total;
    this.ctx.bus.emit("mode", { kind: mode });
  }

  /** End whatever runs: with its total on time, without a word when the ball
   * is gone. */
  private stopMode(say: boolean): void {
    const { mode } = this;
    if (!mode) return;
    this.mode = null;
    this.modeUntil = this.soloUntil = this.fullUntil = -Infinity;
    this.soloTune = false;
    this.owing.clear();
    this.sheet = [];
    this.release();
    this.ctx.bus.emit("mode", { kind: `${mode}End` });
    if (!say) return;
    this.ctx.sfx("modeEnd", { id: mode });
    const caption = { recital: "THE RECITAL", tutti: "TUTTI", keepTime: "KEEP TIME", performance: "THE PERFORMANCE" }[mode];
    this.say(this.ctx.scene("modeTotal", { caption, sub: "MODE TOTAL", value: this.ctx.scoring.total - this.modeTotal }));
  }

  /** Hold the console's ball until `release`. */
  private hold(): void {
    this.holding = true;
    this.trunkFrom = Infinity;
    this.ctx.holdScoop?.("console", true);
  }

  private release(): void {
    if (!this.holding) return;
    this.holding = false;
    this.trunkOpens(this.now);
    this.ctx.holdScoop?.("console", false);
  }

  // ── THE RECITAL ──

  private get wanted(): Pin | undefined {
    const note = this.sheet[this.sheetAt];
    return note && this.pins[note.pin];
  }

  private startRecital(): void {
    const { durationS, pinS } = rules.recital;
    // the clock starts when the console lets go of the ball
    this.begin("recital", rules.console.holdS + durationS);
    this.recitals++;
    this.freshPins = 0;
    this.sheet = this.whole;
    this.sheetAt = 0;
    this.streak = 1;
    this.wantUntil = this.now + rules.console.holdS + pinS;
    this.ctx.sfx("modeStart");
    this.say(this.ctx.scene("recital", { caption: "THE RECITAL", sub: "SHOOT WHAT IS LIT" }));
  }

  private wantNext(): void {
    this.sheetAt = (this.sheetAt + 1) % this.sheet.length;
    this.wantUntil = this.now + rules.recital.pinS;
  }

  private recitalHit(): void {
    const { step, maxStep } = rules.recital;
    const value = this.ctx.scoring.award(step * this.streak, "RECITAL");
    const sub = `${nameOf(this.sheet[this.sheetAt].degree)} ×${this.streak}`;
    this.streak = Math.min(maxStep, this.streak + 1);
    this.ctx.sfx("hit");
    this.wantNext();
    this.say(this.ctx.scene("recitalHit", { caption: "RIGHT NOTE", sub, value }));
  }

  // ── TUTTI ──

  private startTutti(): void {
    this.begin("tutti", rules.tutti.durationS);
    this.tuttis++;
    this.owing = new Set(SECTION_VOICES);
    this.openBays();
    this.ctx.sfx("multiballStart");
    this.say(this.ctx.scene("tutti", { caption: "TUTTI", sub: "ONE OF EACH SHOT" }));
  }

  /** From now on the bays let their balls go. */
  private openBays(): void {
    this.nextOutAt = this.now;
    this.fullUntil = this.now + rules.multiball.saveS;
  }

  /** One at a time, as they fall straight at the bats; and until some seconds
   * after the last of them a ball that is missing is served. */
  private letOut(): void {
    const { balls, doorS, saveS } = rules.multiball;
    if (this.parked.length && this.now >= this.nextOutAt) {
      this.nextOutAt = this.now + doorS;
      this.fullUntil = this.now + saveS;
      this.berthed.delete(this.parked.shift()!);
      this.ctx.releaseLocks?.(1);
    }
    const missing = balls - this.berthed.size - (this.ctx.liveBalls?.() ?? balls);
    if (missing > 0) this.ctx.addBalls?.(missing);
  }

  private tuttiHit(section: Section): void {
    const { jackpot, fullOrchestra } = rules.tutti;
    const value = this.ctx.scoring.award(jackpot, `${NAME[section]} JACKPOT`);
    this.ctx.sfx("jackpot");
    const left = this.owing.size;
    this.say(this.ctx.scene("jackpot", { caption: `${NAME[section]} JACKPOT`, sub: left ? `${left} TO GO` : "", value }));
    if (left) return;
    this.owing = new Set(SECTION_VOICES);
    const all = this.ctx.scoring.award(fullOrchestra, "FULL ORCHESTRA");
    this.ctx.sfx("superJackpot");
    this.say(this.ctx.scene("fullOrchestra", { caption: "FULL ORCHESTRA", sub: "ALL FIVE AGAIN", value: all }));
  }

  // ── KEEP TIME ──

  private startKeepTime(): void {
    const { beats, durationS } = rules.keepTime;
    this.begin("keepTime", durationS);
    this.keepTimeLit = false;
    this.taps = Array.from({ length: beats }, () => null);
    this.beatShown = -1;
    // the count starts on the next beat of the music
    this.beatZero = this.now + (1 - this.beatAt) * BEAT_S;
    this.hold();
    this.ctx.sfx("modeStart", { id: "keepTime" });
    this.push(this.ctx.scene("keepTime", { caption: "KEEP TIME", sub: "TAP AFTER FOUR", live: () => (this.mode === "keepTime" ? this.beatState() : undefined) }), 3);
  }

  /** What the display has to show of it: `at` counts beats, 0 at the first of
   * the count. */
  private beatState() {
    const { countIn, beats } = rules.keepTime;
    const at = (this.now - this.beatZero) / BEAT_S;
    const good = this.taps.filter((t) => t).length;
    return {
      at, countIn, taps: this.taps,
      ...(at < 0 ? { caption: "KEEP TIME", sub: "TAP AFTER FOUR" }
        : at < countIn - 0.5 ? { caption: "1 2 3 4".slice(0, Math.floor(at) * 2 + 1), sub: "TAP AFTER FOUR" }
        : { caption: "TAP THE BEAT", sub: `${good} GOOD OF ${beats}` }),
    };
  }

  /** The beat nearest to now, counted from the first of the count, and how far
   * off it we are (s). The music's beat is the judge if there is one. */
  private nearestBeat(): { beat: number; off: number } {
    const at = (this.now - this.beatZero) / BEAT_S;
    const heard = this.ctx.beat?.();
    const off = heard === undefined ? at - Math.round(at) : heard < 0.5 ? heard : heard - 1;
    return { beat: Math.round(at - off), off: Math.abs(off) * BEAT_S };
  }

  private updateKeepTime(): void {
    const { countIn, beats, windowS } = rules.keepTime;
    const at = (this.now - this.beatZero) / BEAT_S;
    const beat = Math.floor(at);
    // a beat nobody tapped is gone once its window has shut
    const gone = Math.floor(at - windowS / BEAT_S) - countIn;
    for (let k = 0; k <= Math.min(gone, beats - 1); k++) this.taps[k] ??= false;
    if (beat !== this.beatShown && beat >= 0) {
      this.beatShown = beat;
      if (beat < countIn) this.ctx.sfx("special", { id: "baton" });
    }
    if (gone >= beats - 1) this.endKeepTime();
  }

  private tap(): void {
    const { beat, off } = this.nearestBeat();
    const k = beat - rules.keepTime.countIn;
    if (k < 0 || k >= this.taps.length || this.taps[k] !== null) return;
    this.taps[k] = off <= rules.keepTime.windowS;
    this.ctx.sfx(this.taps[k] ? "hit" : "miss", { id: "beat" });
    if (this.taps[k]) this.ctx.scoring.award(rules.keepTime.points, "ON THE BEAT");
  }

  private endKeepTime(): void {
    const { fillAt, allPoints, beats } = rules.keepTime;
    const good = this.taps.filter((t) => t).length;
    if (good >= fillAt) this.wind = 100;
    if (good === beats) {
      const value = this.ctx.scoring.award(allPoints, "PERFECT TIME");
      this.ctx.sfx("awardBig");
      this.say(this.ctx.scene("perfectTime", { caption: "PERFECT TIME", value }));
    } else if (good >= fillAt) this.say(this.ctx.scene("fullWind", { caption: `${good} OF ${beats}`, sub: "FULL OF WIND" }));
    this.stopMode(true);
  }

  // ── THE PERFORMANCE ──

  private startPerformance(): void {
    const { soloS, durationS } = rules.performance;
    this.begin("performance", soloS + durationS);
    this.recitals = this.tuttis = 0; // the next one is earned again
    this.sheet = this.whole;
    this.played = 0;
    this.soloUntil = this.now + soloS;
    this.soloTune = true;
    this.hold();
    this.ctx.sfx("wizardStart");
    this.push(this.ctx.scene("solo", { caption: "YOUR TUNE", sub: "BOTH FLIPPERS SKIP", loopS: soloS }), 3);
  }

  private updatePerformance(): void {
    this.wind = 100;
    if (this.holding && this.now >= this.soloUntil) {
      this.release();
      this.openBays();
      this.push(this.ctx.scene("performance", { caption: "EVERYBODY NOW", sub: "ANY SHOT PLAYS IT" }), 3);
    }
    if (this.soloTune && (this.ctx.tuneAt?.() ?? 0) >= 2 * TURN - 1) {
      // twice through and home: from here on it is the player's to play
      this.soloTune = false;
      this.tuneDue = true;
    }
  }

  /** Any shot sounds the next note of the tune, on its own instrument. */
  private performNote(voice: Section, x: number): boolean {
    const note = this.sheet[this.played];
    if (!note) return false;
    const { pin, pinStep, lastChord, lastChordS } = rules.performance;
    this.ctx.note?.({ voice, degree: note.degree, x, v: 1 });
    const value = this.ctx.scoring.award(pin + pinStep * this.played, "THE PERFORMANCE");
    this.played++;
    if (this.played < this.sheet.length) {
      this.say(this.ctx.scene("performance", { caption: nameOf(note.degree), sub: `NOTE ${this.played} OF ${this.sheet.length}`, value }));
      return true;
    }
    this.modeUntil = this.now + lastChordS;
    this.ctx.sfx("superJackpot", { id: "lastChord" });
    this.ctx.shake(0.006);
    const all = this.ctx.scoring.award(lastChord, "THE LAST CHORD");
    this.say(this.ctx.scene("lastChord", { caption: "THE LAST CHORD", value: all, loopS: 3 }), 3);
    return true;
  }

  // ─────────────── THE FIRST NOTE, and the flippers ───────────────

  private lightPipe(): void {
    this.skillLive = true;
    this.skillSpent = false;
    this.skillPipe = (this.skillPipe + 2) % PIPE_IDS.length;
  }

  /** Whatever the ball touches first settles it. */
  private missed(): void {
    if (this.skillLive) this.skillSpent = true;
    this.skillLive = false;
  }

  onFlipper(side: "left" | "right"): void {
    const both = this.lastFlip.side !== side && this.now - this.lastFlip.at <= rules.performance.bothS;
    this.lastFlip = { side, at: this.now };
    if (this.mode === "keepTime") {
      this.tap();
      return;
    }
    if (this.mode === "performance" && this.now < this.soloUntil) {
      if (both) this.skipSolo();
      return;
    }
    const by = side === "left" ? PIPE_IDS.length - 1 : 1;
    if (this.skillLive) {
      this.skillPipe = (this.skillPipe + by) % PIPE_IDS.length;
      this.ctx.sfx("special", { id: "pallet" });
      return;
    }
    this.letters = new Set([...this.letters].map((id) => PIPE_IDS[(PIPE_IDS.indexOf(id) + by) % PIPE_IDS.length]));
  }

  private skipSolo(): void {
    this.modeUntil -= this.soloUntil - this.now;
    this.soloUntil = this.now;
  }

  // ─────────────── the display ───────────────

  /** Something worth stopping for. What falls together is shown in turn. */
  private say(scene: DmdScene, prio = 2): void {
    if (prio > 2) this.push(scene, prio);
    else this.news.push(scene);
  }

  /** Something to be seen only if nothing else is going on. */
  private mutter(scene: DmdScene): void {
    this.aside = scene;
  }

  private push(scene: DmdScene, prio: number): void {
    this.ctx.push(scene, prio);
  }

  private tell(): void {
    if (this.news.length) this.push(this.news.length > 1 ? new SequenceScene(this.news) : this.news[0], 2);
    else if (this.aside) this.push(this.aside, 0);
    if (this.news.length) this.news = [];
    this.aside = undefined;
  }

  /** What to shoot next, or how things stand, by turns. */
  dmdStatus(): string | undefined {
    if (this.skillLive && this.inLane) return `LIT PIPE: ${LETTERS[this.skillPipe]}`;
    if (this.performReady) return "CONSOLE: PERFORMANCE";
    if (this.sprung) return "WIND LOW: BELLOWS";
    if (this.tuttiReady) return "CONSOLE: TUTTI";
    const turn = Math.floor(this.now / 2.5) % 3;
    if (turn === 2) {
      const word = LETTERS.map((l, i) => (this.letters.has(PIPE_IDS[i]) ? l : l.toLowerCase())).join("");
      return `${word} WIND ${Math.round(this.wind)}`;
    }
    if (this.recitalReady) return "CONSOLE: RECITAL";
    if (!this.forte && turn === 1) return "BELLOWS OPEN STOPS";
    if (this.parked.length) return "PARK 1 MORE: STOPS";
    if (this.keepTimeLit && turn === 1) return "CONSOLE: KEEP TIME";
    return this.nextGoal();
  }

  /** The section nearest to waking, and once all are up, what THE PERFORMANCE
   * still waits for. */
  private nextGoal(): string {
    const { kettleHits, runs, stops } = rules.sections;
    const more = (n: number, of: string): string => `${n} MORE ${of}${n === 1 ? "" : "S"}`;
    const missing = LETTERS.filter((_, i) => !this.letters.has(PIPE_IDS[i]));
    const goals: [Section, number, string][] = [
      ["pipes", 1 - missing.length / LETTERS.length, `PIPES: ${missing.join(" ")}`],
      ["bells", this.bellsDown.size / 5, `BELLS: ${5 - this.bellsDown.size} MORE`],
      ["reeds", this.stops / stops, `REEDS: ${more(stops - this.stops, "STOP")}`],
      ["drums", this.kettleHits / kettleHits, `DRUMS: ${more(kettleHits - this.kettleHits, "HIT")}`],
      ["keys", this.runs / runs, `KEYS: ${more(runs - this.runs, "RUN")}`],
    ];
    const asleep = goals.filter(([s]) => !this.awakeNow.has(s)).sort((a, b) => Math.floor(b[1] * 5) - Math.floor(a[1] * 5));
    if (asleep.length) return asleep[0][2];
    if (this.pins.length < rules.barrel.pins) return `BARREL: ${more(rules.barrel.pins - this.pins.length, "PIN")}`;
    if (this.recitals < rules.performance.recitals) return `RECITAL: ${more(Math.max(1, rules.recital.freshPins - this.freshPins), "PIN")}`;
    return "PARK A BALL: STOPS";
  }

  dmdMode(): DmdMode | undefined {
    const { scoring } = this.ctx;
    const left = Math.max(0, this.modeUntil - this.now);
    switch (this.mode) {
      case "recital": {
        const total = rules.recital.durationS;
        return {
          title: "THE RECITAL", left: Math.min(total, left), total,
          value: scoring.payout(rules.recital.step * this.streak), label: this.wanted && SHOT[this.wanted.from],
        };
      }
      case "tutti":
        return {
          title: "TUTTI", left, total: rules.tutti.durationS, value: scoring.payout(rules.tutti.jackpot),
          label: this.owing.size > 1 ? `${this.owing.size} TO GO` : SHOT[[...this.owing][0]],
        };
      case "keepTime":
        return { title: "KEEP TIME", left, total: rules.keepTime.durationS, value: scoring.payout(rules.keepTime.points), label: "BEAT" };
      case "performance": {
        if (this.now < this.soloUntil) return { title: "YOUR TUNE", left: this.soloUntil - this.now, total: rules.performance.soloS };
        const { pin, pinStep, durationS, lastChordS } = rules.performance;
        if (this.bowing) return { title: "THE LAST CHORD", left, total: lastChordS };
        return { title: "PERFORMANCE", left, total: durationS, value: scoring.payout(pin + pinStep * this.played), label: "ANY SHOT" };
      }
    }
    return undefined;
  }

  statusReport(): string[][] {
    const { recitals, tuttis } = rules.performance;
    const up = SECTION_VOICES.filter((s) => this.awakeNow.has(s));
    const voice = this.voice === "box" ? "MUSIC BOX" : NAME[this.voice];
    return [
      [`${up.length} OF 5 AWAKE`, this.nextGoal()],
      [`${this.pins.length} OF ${rules.barrel.pins} PINS`, `TUNE ON ${voice}`],
      [`WIND ${Math.round(this.wind)}`, this.pedalLit ? "PEDAL LIT" : "BELLS LIGHT PEDAL"],
      ["FOR THE PERFORMANCE", `RECITAL ${Math.min(this.recitals, recitals)}/${recitals} TUTTI ${Math.min(this.tuttis, tuttis)}/${tuttis}`],
    ];
  }

  // ─────────────── the picture ───────────────

  /** Where we are in the beat, 0 to 1. */
  private get beatAt(): number {
    return this.ctx.beat?.() ?? (this.now / BEAT_S) % 1;
  }

  /** What the barrel shows: the pins there are, or the tune filled up from
   * them where that is what is heard. */
  private get shown(): readonly BarrelNote[] {
    const filled = this.mode === "recital" || (this.waiting && this.pins.length >= rules.barrel.playFrom);
    return filled ? this.whole : this.notes;
  }

  /** The pin under the comb, if there is one. */
  private get sounding(): Pin | undefined {
    const note = this.shown.find(({ step }) => this.turn >= step && this.turn < step + 1.2);
    return note && this.pins[note.pin];
  }

  private pose(id: string) {
    let p = this.parts.get(id);
    if (!p) this.parts.set(id, (p = { alpha: 1, dx: 0, dy: 0, angle: 0, level: 1, scrollY: 0 }));
    return p;
  }

  private updatePicture(dt: number): void {
    const tune = this.ctx.tuneAt?.();
    this.turn = (tune ?? (this.now / rules.barrel.turnS) * TURN) % TURN;
    const ease = Math.min(1, dt * 8);

    this.pose("barrel").scrollY = this.turn * STEP_M;
    const notes = this.shown;
    rules.barrel.slots.forEach((slot, i) => {
      const p = this.pose(`pin-${i + 1}`);
      const note = notes[i];
      // steps past the comb, the short way round
      let past = this.turn - slot;
      if (past > TURN / 2) past -= TURN;
      else if (past < -TURN / 2) past += TURN;
      p.alpha = !note || Math.abs(past) > SHOWN ? 0 : past >= 0 && past < 1.5 ? 1 : 0.55;
      p.dx = (note?.degree ?? 0) * DEGREE_M;
      p.dy = past * STEP_M;
    });

    for (const id of ["bellows", "column"]) {
      const p = this.pose(id);
      p.level += (Math.max(0.02, this.wind / 100) - p.level) * ease;
      p.alpha = id === "column" && this.sprung && this.beatAt > 0.5 ? 0.3 : 1;
    }
    this.pose("loosekey").alpha = this.diverterBlade("loosekey") === "down" ? 1 : 0;
    for (const id of BAYS) {
      const p = this.pose(id.replace("swell", "swell-"));
      p.alpha += ((this.diverterBlade(id) === "shut" ? 1 : 0) - p.alpha) * ease;
    }

    const sway = 0.105 * Math.cos((Math.PI * this.turn) / 4); // from side to side, a beat each
    for (const s of SECTION_VOICES) {
      this.hop[s] = Math.max(0, this.hop[s] - dt * 4);
      const p = this.pose(`player-${s}`);
      const up = this.awakeNow.has(s);
      p.alpha = this.wants(s) ? (this.beatAt < 0.5 ? 1 : 0.6) : up ? 1 : 0.35;
      p.angle = up && !this.sprung ? sway : 0;
      p.dy = (this.sprung && up ? 0.004 : 0) - 0.006 * this.hop[s];
    }
    const lead = this.pose("conductor");
    lead.alpha = this.mode || this.awakeNow.size === SECTION_VOICES.length ? 1 : 0.35;
    lead.angle = this.mode ? 0.14 * (1 - 2 * this.beatAt) : 0;
    const gull = this.pose("gull");
    const flown = (this.now - this.gullAt) / 3;
    gull.alpha = flown < 1 ? 1 : 0;
    gull.dx = Math.min(1, flown) * 0.5;
    gull.dy = 0.05 * Math.sin(Math.min(1, flown) * Math.PI * 5);
  }
}
