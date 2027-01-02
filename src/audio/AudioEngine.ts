import type { Compiled, MusicState, NoteCall, Song, TuneNote, Voice } from "./notation";
import type { Order, Product } from "./prepare";
import { Rolling } from "./Rolling";
import { Sampler } from "./Sampler";
import { Sequencer, type Score } from "./Sequencer";
import { DEFAULTS, type Layer, type Palette, type SfxDef, type SfxName, type SfxOpts } from "./sfx";
import { degree } from "./theory";
import { askedFor, registerOf } from "./voices";

export type { SfxName, SfxOpts } from "./sfx";

/** What one table sounds like: its own lazy chunks (src/audio/Sound.ts). */
export interface TableSound {
  song: Song;
  palette: Palette;
}

/** The part of TableLogic the music listens to. */
export interface MusicSource {
  musicState?(): "main" | "mode" | "multiball" | "wizard";
  intensity?(): number;
  awake?(part: string): boolean;
  modeRemaining?(): number;
  musicBend?(): number;
}

// Level staging. The two volume settings are linear gains on top of these, so
// at their defaults (0.5 and 0.25) music sits near -20 LUFS and effects above it.
const MUSIC_TRIM = 1.6;
const SFX_TRIM = 1.35;
const MECH_TRIM = 1.25;
const ROLL_TRIM = 0.1;
/** Effect layers sounding at once; the quietest gives way to a new one. */
const MAX_LAYERS = 30;
/** Brightness of a soft hit and a hard one. */
const DULL_HZ = 900;
const BRIGHT_HZ = 15000;
/** Cents a mechanical sound may be out by from one time to the next. Notes
 * stay in tune with the music: they only vary a little in loudness. */
const VARY = 25;
/** Places across the table that effects are panned to, and how far out. */
const PLACES = 9;
const SPREAD = 0.65;
/** A note struck at once (see `note`): what makes it as loud on the effects
 * bus as one in the music, at the default volumes, and its length. */
const STRIKE_TRIM = 0.6;
const STRIKE_S = 0.16;
/** An effect asked for while the clock is still starting plays if it is
 * younger than this (ms) when it does. */
const STALE_MS = 250;

interface Sounding {
  src: AudioBufferSourceNode;
  gain: GainNode;
  level: number;
  end: number;
}

type AudioCtor = new () => AudioContext;

/**
 * The sound of the machine: music (Sequencer), effects and the rolling ball,
 * through three buses, a ducking stage for the music, and a limiter.
 *
 *   music -> duck -> muffle -> music volume -+
 *   stingers ----------------> music volume -+-> limiter -> out
 *   effects, mechanical, rolling -> sfx volume -+
 *
 * Browsers only allow sound after a gesture, so the context is made on the
 * first one. Until then, and for any sound that is not rendered yet, every
 * call here is a quiet no-op.
 *
 * Nothing here may throw into the frame loop, and one fault must not take
 * the rest down: an effect that fails is left out from then on, music that
 * fails stops, and the other sounds play on.
 */
export class AudioEngine {
  protected ctx?: BaseAudioContext;
  /** Playfield width in metres: where an effect sits between the speakers. */
  width = 0.575;
  private sfxBus?: GainNode;
  private mechBus?: GainNode;
  private sfxGain?: GainNode;
  private musicGain?: GainNode;
  private stingGain?: GainNode;
  private duckGain?: GainNode;
  private muffle?: BiquadFilterNode;
  private places = new Map<string, AudioNode>();
  private muffled = false;
  private sfxVol = 0.5;
  private musicVol = 0.25;

  private sound?: TableSound;
  private sections = new Map<string, Compiled>();
  private room?: Score["room"];
  private ready = false;
  private sampler?: Sampler;
  private music?: Sequencer;
  private rolling?: Rolling;
  private layers: Sounding[] = [];
  private lastAt = new Map<string, number>();
  private climb = new Map<string, { step: number; at: number }>();

  private phase = "";
  private mode: MusicState = "main";
  private lastTick = 0;
  private titlePlayed = false;
  private hidden = false;
  private early: { name: SfxName; o: SfxOpts; at: number }[] = [];
  protected faulty = new Set<string>();
  private dice = 1;

  constructor() {
    this.listen();
  }

  // scripts/render-audio.ts runs this same engine against a file instead of
  // the speakers; it overrides the methods that deal in real time

  protected now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  /** Is the clock going? On a stopped one effects would pile up and all
   * sound at once when it starts. */
  protected running(): boolean {
    return (this.ctx as AudioContext | undefined)?.state === "running";
  }

  protected runClock(): void {
    window.setInterval(() => this.pump(), 40);
  }

  /** Something failed. Say so once and leave it out from now on. */
  protected fault(what: string, e: unknown): void {
    this.faulty.add(what);
    console.warn(`no sound for ${what}:`, e);
  }

  // ── starting up ──

  /**
   * Any gesture starts the context, and any later one revives it: iOS may
   * interrupt it for a call or an alarm and only a gesture brings it back.
   * iOS counts the end of a touch as the gesture, not the start.
   */
  protected listen(): void {
    if (typeof window === "undefined") return;
    const wake = () => this.wake();
    for (const type of ["keydown", "pointerdown", "pointerup", "touchend", "click"])
      window.addEventListener(type, wake, { capture: true, passive: true });
    document.addEventListener("visibilitychange", () => {
      this.hidden = document.hidden;
      const ctx = this.ctx as AudioContext | undefined;
      if (!ctx) return;
      if (this.hidden) void ctx.suspend().catch(() => {});
      else void ctx.resume().catch(() => {});
    });
    // this module loads late: the gesture may already have been made
    const { userActivation } = navigator as { userActivation?: { hasBeenActive: boolean } };
    if (userActivation?.hasBeenActive) wake();
  }

  private wake(): void {
    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: AudioCtor }).webkitAudioContext;
        const ctx = new Ctor();
        ctx.onstatechange = () => this.playEarly();
        this.attach(ctx);
        // old iOS only unlocks once something has played inside the gesture
        const tap = ctx.createBufferSource();
        tap.buffer = ctx.createBuffer(1, 1, 22050);
        tap.connect(ctx.destination);
        tap.start();
      } catch {
        return; // no Web Audio here: the game is silent
      }
    }
    const ctx = this.ctx as AudioContext;
    // "interrupted" is an iOS state the type does not know about
    if (ctx.state !== "running" && ctx.state !== "closed" && !this.hidden) void ctx.resume().catch(() => {});
  }

  /** Build the graph on a context. */
  protected attach(ctx: BaseAudioContext): void {
    const gain = (v: number, to: AudioNode): GainNode => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };
    // a soft ceiling after the limiter catches what its attack lets through
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = ceilingCurve();
    ceiling.connect(ctx.destination);
    // browsers add make-up gain to a compressor; this takes it back out
    const post = gain(10 ** (-3.4 / 20), ceiling);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.14;
    limiter.connect(post);
    // nothing useful lives below this, and the limiter would react to it
    const mix = ctx.createBiquadFilter();
    mix.type = "highpass";
    mix.frequency.value = 26;
    mix.connect(limiter);

    this.musicGain = gain(0, mix);
    this.stingGain = gain(0, mix);
    this.muffle = ctx.createBiquadFilter();
    this.muffle.type = "lowpass";
    this.muffle.frequency.value = 20000;
    this.muffle.connect(this.musicGain);
    this.duckGain = gain(1, this.muffle);
    this.sfxGain = gain(0, mix);
    this.sfxBus = gain(SFX_TRIM, this.sfxGain);
    this.mechBus = gain(MECH_TRIM, this.sfxGain);
    this.ctx = ctx;
    this.applyVolumes();
    this.compose();
  }

  setVolumes(sfx: number, music: number): void {
    this.sfxVol = sfx;
    this.musicVol = music;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    const t = this.now();
    this.sfxGain?.gain.setTargetAtTime(this.sfxVol, t, 0.01);
    this.musicGain?.gain.setTargetAtTime(this.musicVol * MUSIC_TRIM, t, 0.01);
    this.stingGain?.gain.setTargetAtTime(this.musicVol * MUSIC_TRIM, t, 0.01);
  }

  /** Take on a table's sound. What comes back has to go through `prepare`,
   * and its products to `take`; null says that was the last of them. */
  use(sound: TableSound): Order {
    this.sound = sound;
    return { song: sound.song, effects: { ...DEFAULTS, ...sound.palette } as Record<string, SfxDef> };
  }

  take(p: Product | null): void {
    if (!p) this.ready = true;
    else if (p.kind === "bank") this.sampler = new Sampler(p.bank);
    else if (p.kind === "section") this.sections.set(p.name, p.section);
    else if (p.kind === "room") this.room = p;
    else this.sampler?.add(p.key, p.sample);
    if (!p) this.compose();
  }

  /** Music waits for its last sample, so no instrument is ever missing. */
  private compose(): void {
    const { ctx, sound, sampler, room, duckGain, stingGain, sfxGain } = this;
    if (!ctx || !sound || !sampler || !room || !this.ready || this.music || !duckGain || !stingGain || !sfxGain) return;
    try {
      const rolls = ctx.createGain();
      rolls.gain.value = ROLL_TRIM;
      rolls.connect(sfxGain);
      this.rolling = new Rolling(ctx, rolls, sampler);
      const out = { music: duckGain, sting: stingGain, fault: (what: string, e: unknown) => this.fault(what, e) };
      this.music = new Sequencer(ctx, out, sampler, sound.song, {
        sections: this.sections,
        fill: this.sections.get("(fill)")!,
        room,
      });
      this.runClock();
    } catch (e) {
      this.fault("music", e);
    }
  }

  /** Schedule the music that is due. */
  pump(): void {
    if (this.hidden || this.faulty.has("music")) return;
    try {
      this.music?.pump(this.now());
    } catch (e) {
      this.stopMusic(e);
    }
  }

  private stopMusic(e: unknown): void {
    this.fault("music", e);
    const t = this.now();
    for (const g of [this.musicGain, this.stingGain]) {
      g?.gain.cancelScheduledValues(t);
      g?.gain.setTargetAtTime(0, t, 0.05);
    }
  }

  // ── music ──

  /**
   * Called every frame with what the game is doing; changes of state are
   * worked out here so the game only reports facts.
   */
  update(phase: string, launched: boolean, tilted: boolean, paused: boolean, logic: MusicSource): void {
    if (!this.music || this.faulty.has("music")) return;
    try {
      this.follow(this.music, phase, launched, tilted, paused, logic);
    } catch (e) {
      this.stopMusic(e);
    }
  }

  private follow(
    music: Sequencer,
    phase: string,
    launched: boolean,
    tilted: boolean,
    paused: boolean,
    logic: MusicSource,
  ): void {
    const now = this.now();
    if (paused !== this.muffled) this.setMuffled(paused, now);
    if (paused) return;
    const mode = (phase === "play" && logic.musicState?.()) || "main";
    let want: MusicState | null = null;
    if (phase === "play") want = tilted ? null : launched ? mode : "ready";
    else if (phase === "initials") want = "initials";
    else if (phase === "gameOver") want = "over";
    else if (!this.titlePlayed) want = "attract";

    if (phase !== this.phase) {
      if (phase === "play") music.rewind();
      // the title tune and the closing bars play once and are not asked for
      // again; walking away from a game stops the music
      if (want === "over" || want === "attract") music.setState(want, now);
      else if (phase === "attract" && this.phase === "play") music.stop(now, 0.4);
      this.phase = phase;
    }
    this.titlePlayed = true;
    if (phase !== "gameOver" && phase !== "attract") {
      if (tilted && music.state) music.stop(now, 0.5);
      else music.setState(want, now, mode === "main" && this.mode !== "main" ? "bar" : "beat");
    }

    if (mode !== this.mode) {
      if (mode === "main" && phase === "play" && launched && !tilted) this.sfx("modeEnd");
      this.mode = mode;
      this.lastTick = 0;
    }
    // the last seconds of a timed mode tick away
    const left = Math.ceil(logic.modeRemaining?.() ?? 0);
    if (!tilted && mode !== "main" && left !== this.lastTick && left > 0 && left <= 5) this.sfx("tick");
    this.lastTick = left;
    music.intensity = logic.intensity?.() ?? 0;
    music.awake = logic.awake ? (part) => logic.awake!(part) : undefined;
    if (logic.musicBend) music.setBend(logic.musicBend(), now);
  }

  /**
   * A note from the table's rules (`ctx.note`), for one of its song's voices.
   * The music plays it at the next point of the beat; what has to sound at
   * once sounds here, as an effect: a quiet strike ahead of a long wait, or
   * the whole note when the music is off.
   */
  note({ voice, degree: step, x, v = 0.7 }: NoteCall): void {
    const { sound, ctx, music } = this;
    if (!sound || !ctx || this.hidden || !this.running() || this.faulty.has("notes")) return;
    try {
      const def = this.voice(voice);
      if (!def) return;
      if (!Number.isFinite(step)) {
        if (!this.faulty.has("a step")) this.fault("a step", `${voice} cannot play ${step}`);
        return;
      }
      const now = this.now();
      const level = 0.5 + 0.5 * Math.min(1, Math.max(0, v));
      const side = x === undefined ? 0 : Math.min(1, Math.max(-1, (2 * x) / this.width - 1));
      const heard = this.musicVol > 0 && !this.faulty.has("music") ? music : undefined;
      if (!heard) return this.strike(def, askedFor(sound.song, registerOf(sound.song, def), step), level, x);
      const { n, v: loud } = heard.note(voice, step, level, side, now);
      if (loud) this.strike(def, n, loud, x);
    } catch (e) {
      this.fault("notes", e);
    }
  }

  private voice(name: string): Voice | undefined {
    const voice = this.sound?.song.voices?.[name];
    if (!voice && !this.faulty.has(`voice ${name}`)) this.fault(`voice ${name}`, "no such voice");
    return voice;
  }

  /** Sound a voice at once, as an effect. */
  protected strike({ i, v }: Voice, n: number, level: number, x?: number): void {
    const { song } = this.sound!;
    const l: Layer = { i, v: level * v * (song.gain ?? 1) * STRIKE_TRIM, d: STRIKE_S };
    this.layer(l, this.place(false, x), this.now(), 1, 0, song, 0, undefined, n);
  }

  /** Play a recorded tune in time over the music (`ctx.perform`). */
  perform(tune: readonly TuneNote[], voice: string): void {
    if (!this.music || this.faulty.has("notes") || this.faulty.has("music")) return;
    try {
      if (this.voice(voice)) this.music.perform(tune, voice, this.now());
    } catch (e) {
      this.fault("notes", e);
    }
  }

  /** Where the music is within the beat, 0 to 1; undefined while there is none
   * to be heard. */
  beat(): number | undefined {
    if (!this.ctx || !this.music || !this.musicVol || this.faulty.has("music") || !this.running()) return undefined;
    return this.music.beat(this.now());
  }

  /** Sixteenths into the tune being performed, if one is. */
  tuneAt(): number | undefined {
    if (!this.ctx || !this.music || !this.musicVol || this.faulty.has("music") || !this.running()) return undefined;
    return this.music.tuneAt(this.now());
  }

  /** The ball under the camera: speed in m/s, 0 when held or out of play. */
  roll(speed: number, onMetal: boolean): void {
    if (this.faulty.has("rolling")) return;
    try {
      this.rolling?.update(this.now(), speed, onMetal);
    } catch (e) {
      this.fault("rolling", e);
      this.rolling?.stop();
    }
  }

  private setMuffled(on: boolean, now: number): void {
    this.muffled = on;
    this.muffle?.frequency.setTargetAtTime(on ? 420 : 20000, now, on ? 0.08 : 0.15);
    const g = this.duckGain?.gain;
    g?.cancelScheduledValues(now);
    g?.setTargetAtTime(on ? 0.35 : 1, now, 0.12);
    if (on) this.rolling?.update(now, 0, false);
  }

  private duck(level: number, secs: number, now: number): void {
    const g = this.duckGain?.gain;
    if (!g || this.muffled) return;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(level, now, 0.025);
    g.setTargetAtTime(1, now + secs, 0.22);
  }

  // ── effects ──

  /** Play a named effect. Safe to call at any time, from anywhere. */
  sfx(name: SfxName, o: SfxOpts = {}): void {
    if (!this.sound || !this.ctx || this.hidden || this.faulty.has(name)) return;
    if (!this.running()) {
      // the first gesture of all: its own sound must not be lost
      if (this.early.length < 6) this.early.push({ name, o, at: performance.now() });
      return;
    }
    try {
      this.effect(name, o, this.ctx, this.sound);
    } catch (e) {
      this.fault(name, e);
    }
  }

  private playEarly(): void {
    if (!this.running()) return;
    const due = this.early.filter((e) => performance.now() - e.at < STALE_MS);
    this.early.length = 0;
    for (const { name, o } of due) this.sfx(name, o);
  }

  private effect(name: SfxName, o: SfxOpts, ctx: BaseAudioContext, sound: TableSound): void {
    const { palette, song } = sound;
    const key = o.id !== undefined && palette[`${name}:${o.id}`] ? (`${name}:${o.id}` as const) : name;
    const def = palette[key] ?? palette[name] ?? DEFAULTS[name];
    if (!def) return this.fault(name, "no such effect");
    const now = this.now();
    if (def.gap && now - (this.lastAt.get(key) ?? -9) < def.gap) return;
    this.lastAt.set(key, now);

    let lift = 0;
    if (def.rise) {
      const c = this.climb.get(name);
      lift = c && now - c.at < def.rise[1] ? Math.min(def.rise[0], c.step + 1) : 0;
      this.climb.set(name, { step: lift, at: now });
    }
    if (def.duck) this.duck(def.duck[0], def.duck[1], now);
    // with the music turned off the effect plays its own tune instead
    const phrase = def.sting && this.musicVol > 0 && this.music ? this.music.sting(def.sting, now) : 0;

    const hard = Math.min(1, Math.max(0, o.v ?? 1));
    const dyn = def.dyn ?? 0;
    const level = (def.v ?? 1) * (1 - dyn * 0.8 * (1 - hard));
    if (level < 0.02) return;
    const head = ctx.createGain();
    head.gain.value = level;
    let out: AudioNode = head;
    if (dyn && hard < 0.97) {
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = DULL_HZ * (BRIGHT_HZ / DULL_HZ) ** (1 - dyn * (1 - hard));
      head.connect(tone);
      out = tone;
    }
    out.connect(this.place(!!def.mech, o.x));
    const room = this.music?.reverbBus;
    if (def.rev && room) {
      const send = ctx.createGain();
      send.gain.value = def.rev * this.sfxVol;
      out.connect(send);
      send.connect(room);
    }

    const take = Math.floor(this.roulette() * 32);
    const tones = def.chord ? this.music?.harmonyAt(now)?.notes : undefined;
    const layers = !phrase && def.tune ? [...def.play, ...def.tune] : def.play;
    const loose = 2 ** (((this.roulette() * 2 - 1) * (def.vary ?? VARY)) / 1200);
    for (const l of layers) this.layer(l, head, now, l.deg === undefined ? loose : 1, take, song, lift, tones);
  }

  /** Where an effect goes in: its bus, at one of a few places across it. */
  private place(mech: boolean, x?: number): AudioNode {
    const bus = (mech ? this.mechBus : this.sfxBus)!;
    if (x === undefined || typeof this.ctx!.createStereoPanner !== "function") return bus;
    const k = Math.round(Math.min(1, Math.max(0, x / this.width)) * (PLACES - 1));
    const key = `${mech}${k}`;
    let p = this.places.get(key);
    if (!p) {
      const pan = this.ctx!.createStereoPanner();
      pan.pan.value = ((2 * k) / (PLACES - 1) - 1) * SPREAD;
      pan.connect(bus);
      this.places.set(key, (p = pan));
    }
    return p;
  }

  private layer(
    l: Layer,
    head: AudioNode,
    now: number,
    detune: number,
    take: number,
    song: Song,
    lift: number,
    tones: number[] | undefined,
    exact?: number,
  ): void {
    const ctx = this.ctx!;
    const inst = this.sampler?.bank[l.i];
    if (!inst) return;
    let note = exact ?? 60;
    if (!inst.foley && l.deg !== undefined) {
      note = degree(song, l.deg + lift);
      if (tones) note = nearest(note, tones);
      while (note > inst.hi) note -= 12;
      while (note < inst.lo) note += 12;
    }
    const voice = this.sampler!.get(ctx, l.i, note, take);
    if (!voice) return;
    this.makeRoom(now, l.v ?? 1);
    const t = now + 0.004 + (l.at ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = voice.buffer;
    const rate = voice.rate * (l.r ?? 1) * detune;
    src.playbackRate.setValueAtTime(rate, t);
    const level = (l.v ?? 1) * inst.gain * (0.92 + 0.16 * this.roulette());
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, t);
    src.connect(gain);
    gain.connect(head);
    src.start(t);
    let end = t + voice.buffer.duration / rate;
    if (voice.loop) {
      src.loop = true;
      src.loopStart = voice.loop[0];
      src.loopEnd = voice.loop[1];
      end = Infinity;
    }
    const len = l.d ?? (voice.loop ? 0.4 : undefined);
    if (len !== undefined) {
      if (l.to) src.playbackRate.linearRampToValueAtTime(rate * 2 ** (l.to / 12), t + len);
      if (t + len < end) {
        const rel = Math.max(0.04, inst.rel ?? 0.04);
        gain.gain.setValueAtTime(level, t + len);
        gain.gain.linearRampToValueAtTime(0, t + len + rel);
        end = t + len + rel + 0.005;
        src.stop(end);
      }
    }
    this.layers.push({ src, gain, level, end });
  }

  /** 0 to 1. Never Math.random: the sims own that. */
  private roulette(): number {
    this.dice = (this.dice * 48271) % 2147483647;
    return this.dice / 2147483647;
  }

  /** Keep the number of sounding layers bounded. */
  private makeRoom(now: number, level: number): void {
    if (this.layers.length < MAX_LAYERS) return;
    this.layers = this.layers.filter((s) => s.end > now);
    while (this.layers.length >= MAX_LAYERS) {
      let least = 0;
      const rank = (s: Sounding) => s.level * Math.min(1, s.end - now);
      for (let i = 1; i < this.layers.length; i++) if (rank(this.layers[i]) < rank(this.layers[least])) least = i;
      const [gone] = this.layers.splice(least, 1);
      gone.gain.gain.cancelScheduledValues(now);
      gone.gain.gain.setTargetAtTime(0, now, 0.004);
      gone.src.stop(now + 0.03);
      if (level < 0.1) break;
    }
  }
}

/** The chord tone closest to a note, within a whole tone. */
function nearest(note: number, tones: number[]): number {
  for (const d of [0, 1, -1, 2, -2])
    for (const t of tones) if ((note + d - t) % 12 === 0) return note + d;
  return note;
}

/** Straight up to 0.75, then bends over to stay under full scale. */
function ceilingCurve(): Float32Array<ArrayBuffer> {
  const n = 2049;
  const c = new Float32Array(n);
  const knee = 0.75;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    const a = Math.abs(x);
    const y = a < knee ? a : knee + (0.94 - knee) * Math.tanh((a - knee) / (0.94 - knee));
    c[i] = Math.sign(x) * y;
  }
  return c;
}
