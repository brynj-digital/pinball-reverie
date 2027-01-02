import { Band, type Call, type Hand, type Strike } from "./Band";
import type { Compiled, Harmony, MusicState, Note, Song, Stinger, Track, TuneNote } from "./notation";
import type { Sampler } from "./Sampler";
import { planFor } from "./theory";

/**
 * Plays a Song. Notes are buffer sources scheduled on the audio clock well
 * ahead of time, so a slow frame cannot be heard; `pump` is called on a timer
 * and does almost nothing between steps. When the music has to change, the
 * notes that have not begun yet are taken back and the change lands on the
 * very next beat.
 */

/** How far ahead notes are scheduled: longer than anything that holds the
 * main thread up, such as the first frame of the 3D view. */
const LOOKAHEAD = 0.5;
/** A change needs this long to be scheduled in time. */
const SOON = 0.05;
const MAX_VOICES = 64;
/** Main picks up again at a phrase of this many bars. */
const PHRASE_BARS = 4;
/** A stinger stands in front of the music it interrupts. */
const STING_LEVEL = 1.25;
const VIBRATO_HZ = 5.7;
/** Drum hits shorter than this share one gain per loudness and ring out. */
const SHORT = 0.5;

export interface Playing {
  src: AudioBufferSourceNode;
  /** Its pitch, if it has one. */
  n?: number;
  /** Who plays it and what for, when it is the band and not the song. */
  hand?: Hand;
  call?: Call;
  passing?: boolean;
  /** Its own gain, if it has one to fade. */
  gain?: GainNode;
  depth?: GainNode;
  level: number;
  drum: boolean;
  from: number;
  /** When it starts to let go by itself, and when it is over. */
  off: number;
  to: number;
}

/** One line of the music: where a section has got to. */
export interface Line {
  section: Compiled;
  /** Next step to play, and the index of its first note. */
  step: number;
  note: number;
  time: number;
  stepS: number;
  swing: number;
  level: number;
  channels: Map<string, GainNode>;
  voices: Playing[];
  /** The chord the section before this one ended on. */
  before?: Harmony;
}

export interface SequencerOut {
  /** Dips under jackpots; stingers go round it. */
  music: AudioNode;
  sting: AudioNode;
  /** Something the band could not play: the song goes on without it. */
  fault?: (what: string, e: unknown) => void;
}

/** What prepare.ts worked out for the song. */
export interface Score {
  sections: Map<string, Compiled>;
  fill: Compiled;
  room: { rate: number; data: Float32Array<ArrayBuffer>[] };
}

export class Sequencer {
  /** The table's progress, 0 to 1: brings in the `from` tracks of main. */
  intensity = 0;
  /** Which `part` tracks of main have joined in. */
  awake?: (part: string) => boolean;
  /** Those that had when this bar began. */
  private joined = new Set<string>();
  state: MusicState | null = null;
  private pending: { state: MusicState | null; on: "beat" | "bar" } | null = null;
  private plan: string[] = [];
  private entry = 0;
  private resume = { entry: 0, step: 0 };
  private main: Line | null = null;
  private stinger: Line | null = null;
  /** When a stinger that leads into the next state hands over to it. */
  private leadEnd = 0;
  /** Pitched parts rest until then: a stinger has the floor. */
  private restUntil = 0;
  private resting = false;
  private musicChannels = new Map<string, GainNode>();
  private stingChannels = new Map<string, GainNode>();
  /** Plays what the ball does (ctx.note, ctx.perform). */
  private band: Band;
  /** When the state now coming was asked for. */
  private asked = 0;
  private echoIn?: GainNode;
  private echoL?: DelayNode;
  private echoR?: DelayNode;
  private reverbIn?: GainNode;
  private vibrato?: OscillatorNode;
  private bend?: ConstantSourceNode;
  private bent = 0;

  constructor(
    private ctx: BaseAudioContext,
    private out: SequencerOut,
    private sampler: Sampler,
    readonly song: Song,
    private score: Score,
  ) {
    this.buildEffects();
    const stage = { play: this.playNote.bind(this), letGo };
    this.band = new Band(song, sampler.bank, stage, {
      section: score.fill, step: 0, note: 0, time: 0, stepS: 0.1, swing: 0, level: 1, channels: this.musicChannels, voices: [],
    });
  }

  /**
   * Ask for a state. It lands on the next beat (or bar), or after a stinger
   * that leads into it; main remembers where it was and goes on from the next
   * phrase. Asking for the state already playing calls off a change
   * that has not landed.
   */
  setState(state: MusicState | null, now: number, on: "beat" | "bar" = "beat"): void {
    if (state === this.state) {
      if (this.pending) this.band.awaits(false, now, this.main);
      this.pending = null;
      return;
    }
    if (this.pending?.state === state) return;
    this.asked = now;
    this.band.awaits(true, now, this.main);
    if (!this.main || this.leadEnd > now + SOON) {
      this.enter(state, Math.max(now + SOON, this.leadEnd), now + 0.02, false);
      return;
    }
    this.pending = { state, on };
    this.takeBack(this.main, now + SOON);
  }

  /** Cut the music short (tilt, back to attract). */
  stop(now: number, fade = 0.08): void {
    if (this.main) this.release(this.main, now, fade);
    if (this.stinger) this.release(this.stinger, now, fade);
    this.main = this.stinger = null;
    this.restUntil = this.leadEnd = 0;
    this.resting = false;
    this.pending = null;
    this.state = null;
    this.band.stop(now, fade);
  }

  /** New game: main starts from the top again. */
  rewind(): void {
    this.resume = { entry: 0, step: 0 };
  }

  /**
   * Play a short phrase. The pitched parts of the music stop for it while the
   * drums carry on, so its harmony can never clash and the beat never drops.
   * It takes the tempo of the music it interrupts. One that sets a bpm of its
   * own ends that music instead, and the state that follows starts after it.
   * Returns its length in seconds, or 0 if the song has none of that name.
   */
  sting(name: Stinger, now: number): number {
    const key = this.song.stings[name];
    const section = key && this.score.sections.get(key);
    if (!section) return 0;
    const { bpm, swing } = this.song.sections[key];
    const own = bpm ? 60 / bpm / this.song.beat : 0;
    const stepS = own || this.main?.stepS || 60 / this.song.bpm / this.song.beat;
    const time = this.main && !own ? gridAfter(this.main, now + 0.02, 1) : now + 0.02;
    const end = time + section.steps * stepS;
    if (this.stinger) this.release(this.stinger, time, 0.03);
    this.stinger = {
      section, step: 0, note: 0, time, stepS,
      swing: swing ?? this.song.swing ?? 0,
      level: STING_LEVEL,
      channels: this.stingChannels,
      voices: this.stinger?.voices ?? [],
    };
    this.restUntil = end;
    this.band.hush(time, 0.07);
    if (own) {
      this.leadEnd = end;
      this.leave(time);
      this.main = this.state = this.pending = null;
    } else if (this.main) {
      this.resting = true;
      for (const v of this.main.voices) if (!v.drum) letGo(v, time, 0.07);
    }
    return end - now;
  }

  /** The chord sounding at a moment, for effects that want to agree with it. */
  harmonyAt(now: number): Harmony | undefined {
    const m = this.stinger && now < this.restUntil ? this.stinger : this.main;
    if (!m) return undefined;
    const step = m.step - (m.time - now) / m.stepS;
    if (step < -0.5 && m.before) return m.before;
    let found = m.section.harmony[0];
    for (const h of m.section.harmony) if (h.at <= step + 0.5) found = h;
    return found;
  }

  /** Bend the whole mix, in cents (Small Hours' record deck). Notes are only
   * wired to the bend on a table that uses one. */
  setBend(cents: number, now: number): void {
    if (!this.bend) {
      if (typeof this.ctx.createConstantSource !== "function") return;
      this.bend = this.ctx.createConstantSource();
      this.bend.offset.value = 0;
      this.bend.start();
    }
    if (cents === this.bent) return;
    this.bent = cents;
    this.bend.offset.setTargetAtTime(cents, now, 0.4);
  }

  /** Schedule everything due before `now + LOOKAHEAD`. */
  pump(now: number): void {
    if (this.main) this.run(this.main, now, false);
    const s = this.stinger;
    if (s && s.step < s.section.steps) this.run(s, now, true);
    else if (s && now > this.restUntil) this.stinger = null;
    this.band.settle(now, this.main, this.restUntil);
  }

  // ── the band: what the ball plays over the song (Band.ts) ──

  /**
   * A note for one of the song's voices, moved into time and in tune. `side`
   * is -1 left to 1 right. Returns what to strike at once, if anything.
   */
  note(voice: string, degree: number, v: number, side: number, now: number): Strike {
    if (this.main) this.pump(now); // lay the steps it may land on, a change of state included
    return this.band.note(voice, degree, v, side, now, this.main, this.restUntil, this.harmonyAt(now));
  }

  /** Play a tune over the music until the state changes. */
  perform(tune: readonly TuneNote[], voice: string, now: number): void {
    this.band.perform(tune, voice, now, this.main, this.restUntil, !!this.pending);
  }

  /** Where the music is within the beat, 0 to 1, if there is any. */
  beat(now: number): number | undefined {
    return this.main ? this.band.beat(now) : undefined;
  }

  tuneAt(now: number): number | undefined {
    return this.main ? this.band.tuneAt(now) : undefined;
  }

  private run(line: Line, now: number, sting: boolean): void {
    // far behind (a page that slept without its clock stopping): pick the
    // beat up where it would be now instead of playing the backlog at once
    if (line.time < now - 0.12) {
      const skip = Math.ceil((now + 0.03 - line.time) / line.stepS);
      for (let i = 0; i < skip; i++) {
        line.time += line.stepS;
        if (!this.advance(line, sting)) return;
      }
      if (!sting) this.band.skipped();
    }
    while (line.time < now + LOOKAHEAD) {
      if (!sting && this.pending && line.step % (this.pending.on === "bar" ? this.song.steps : this.song.beat) === 0) {
        this.enter(this.pending.state, line.time, line.time, true);
        return;
      }
      this.playStep(line, sting);
      line.time += line.stepS;
      if (!this.advance(line, sting)) return;
    }
    if (line.voices.length > 32) line.voices = line.voices.filter((v) => v.to > now);
  }

  /** Move to the next step, and the next section at the end. */
  private advance(line: Line, sting: boolean): boolean {
    line.step++;
    const { notes, steps, harmony } = line.section;
    while (line.note < notes.length && notes[line.note].at < line.step) line.note++;
    if (line.step < steps) return true;
    if (sting) return false;
    const plan = planFor(this.song, this.state!)!;
    this.entry++;
    if (this.entry >= this.plan.length) {
      if (plan.once) {
        this.main = null;
        this.state = null;
        return false;
      }
      this.entry = plan.from ?? 0;
    }
    line.before = harmony[harmony.length - 1];
    this.startSection(line, 0);
    return true;
  }

  private startSection(line: Line, step: number): void {
    const name = this.plan[this.entry];
    const def = this.song.sections[name];
    line.section = this.score.sections.get(name)!;
    line.stepS = 60 / (def.bpm ?? this.song.bpm) / this.song.beat;
    line.swing = def.swing ?? this.song.swing ?? 0;
    line.level = (planFor(this.song, this.state!)?.v ?? 1) * (def.v ?? 1);
    this.moveTo(line, step);
    this.setEcho(line.stepS, line.time);
  }

  private moveTo(line: Line, step: number): void {
    line.step = step;
    line.note = line.section.notes.findIndex((n) => n.at >= step);
    if (line.note < 0) line.note = line.section.notes.length;
  }

  /** Forget what is scheduled from the first beat after `from`, as far back
   * as this section goes, so that something else can land there. */
  private takeBack(line: Line, from: number): void {
    let to = -1;
    for (let s = line.step - 1, t = line.time - line.stepS; s >= 0 && t >= from; s--, t -= line.stepS)
      if (s % this.song.beat === 0) to = s;
    if (to < 0) return;
    line.time -= (line.step - to) * line.stepS;
    this.moveTo(line, to);
    line.voices = line.voices.filter((v) => v.from < line.time - 0.001 || !letGo(v, line.time, 0));
    this.band.takeBack(line.time);
  }

  /** Change state at `time`, letting go of the old music at `cut`. */
  private enter(state: MusicState | null, time: number, cut: number, landing: boolean): void {
    const old = this.main;
    this.leave(cut);
    this.pending = null;
    this.state = state;
    this.main = null;
    const plan = state ? planFor(this.song, state) : undefined;
    if (!plan) return;
    this.plan = plan.play;
    const at = state === "main" ? this.resume : { entry: 0, step: 0 };
    this.entry = at.entry % plan.play.length;
    const line: Line = {
      section: this.score.fill, step: 0, note: 0, time, stepS: 0.1, swing: 0,
      level: 1, channels: this.musicChannels, voices: old?.voices ?? [],
    };
    this.band.enter(this.asked);
    this.startSection(line, at.step);
    this.main = line;
    if (landing && state !== "ready" && state !== "over" && state !== "attract") this.hitCrash(line, time);
  }

  /** Let go of the music, and note where main was. */
  private leave(cut: number): void {
    if (!this.main) return;
    this.band.cut(cut);
    if (this.state === "main") this.resume = this.nextPhrase(this.main, cut);
    this.release(this.main, cut, 0.05);
  }

  /** Where main goes on from: the start of the next phrase, or of this one if
   * it had barely begun. */
  private nextPhrase(line: Line, time: number): { entry: number; step: number } {
    const bar = this.song.steps;
    const phrase = PHRASE_BARS * bar;
    const played = Math.max(0, line.step - (line.time - time) / line.stepS);
    const step = Math.max(0, Math.ceil((played - bar) / phrase)) * phrase;
    return step < line.section.steps ? { entry: this.entry, step } : { entry: this.entry + 1, step: 0 };
  }

  private hitCrash(line: Line, time: number): void {
    const track = Object.keys(this.song.tracks).find((t) => this.song.tracks[t].i === "crash");
    if (track) this.playNote(line, { at: 0, len: 1, track, n: 60, v: 0.9 }, time);
  }

  private playStep(line: Line, sting: boolean): void {
    const { section, step } = line;
    const { steps, beat, tracks } = this.song;
    // the last beat before a change on the bar: drums hand over to the fill
    const intoBar = step % steps;
    if (!sting && intoBar === 0) this.callRoll();
    const filling = !sting && this.pending?.on === "bar" && intoBar >= steps - beat && this.state !== "ready";
    const time = line.time + (step % 2 === 1 ? line.swing * line.stepS : 0);
    const tick = sting ? undefined : this.band.lay(line, time);
    if (filling) for (const n of this.score.fill.notes) if (n.at === intoBar) this.playNote(line, n, time);
    const silent = !sting && line.time < this.restUntil - 0.01;
    if (!sting && !silent && this.resting) {
      this.resting = false;
      this.pickUpHeld(line, time);
    }
    for (let i = line.note; i < section.notes.length && section.notes[i].at === step; i++) {
      const n = section.notes[i];
      if (tracks[n.track].drum ? filling : silent) continue;
      if (!sting && this.waits(n)) continue;
      if (tick && this.band.rests(n.track, tick)) continue;
      this.playNote(line, n, time);
    }
    if (!tick || !this.song.voices) return;
    try {
      this.band.play(tick, line, silent);
    } catch (e) {
      this.band.stop(line.time, 0.05);
      this.out.fault?.("notes", e);
    }
  }

  /** See who has joined in, a bar at a time. */
  private callRoll(): void {
    this.joined.clear();
    for (const t in this.song.tracks) {
      const { part } = this.song.tracks[t];
      if (part !== undefined && this.awake?.(part)) this.joined.add(part);
    }
  }

  /** Is this note's track still waiting for the table's progress? */
  private waits(n: Note): boolean {
    const { from, part } = this.song.tracks[n.track];
    if (this.state === "main" && this.intensity < (from ?? 0)) return true;
    return part !== undefined && (this.state === "main" || this.state === "wizard") && !this.joined.has(part);
  }

  /** A stinger is over: pads and other held notes come back in mid-note. */
  private pickUpHeld(line: Line, time: number): void {
    for (const n of line.section.notes) {
      if (n.at >= line.step) break;
      const left = n.at + n.len - line.step;
      const { drum, i } = this.song.tracks[n.track];
      if (left < this.song.beat || drum || n.glide || !this.sampler.bank[i].held || this.waits(n)) continue;
      this.playNote(line, { at: line.step, len: left, track: n.track, n: n.n, v: n.v, arp: n.arp }, time);
    }
  }

  private playNote(line: Line, note: Note, time: number, track = this.song.tracks[note.track]): Playing | undefined {
    const inst = this.sampler.bank[track.i];
    if (line.voices.length > MAX_VOICES && note.v < 0.6) return undefined;
    // an arpeggio plays from the middle of its chord, so neither end stretches far
    const { arp, glide } = note;
    const from = arp ? note.n + arp[arp.length >> 1] : note.n;
    const voice = this.sampler.get(this.ctx, track.i, from);
    if (!voice) return undefined;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = voice.buffer;
    const level = note.v * track.v * inst.gain * line.level;
    const length = voice.buffer.duration;
    if (track.drum && length < SHORT) {
      // most of the notes in a song: one node each
      if (voice.rate !== 1) src.playbackRate.value = voice.rate;
      src.connect(this.drumLevel(note.track, track, line, level));
      src.start(time);
      const to = time + length / voice.rate;
      line.voices.push({ src, level, drum: true, from: time, off: to, to });
      return undefined;
    }

    const ratio = (n: number) => voice.rate * 2 ** ((n - from) / 12);
    const rate = src.playbackRate;
    const len = note.len * line.stepS;
    const base = ratio(note.n);
    if (arp) {
      const tick = line.stepS / Math.max(2, Math.round(line.stepS / 0.024));
      const ladder = [0, ...arp];
      for (let t = 0, k = 0; t < len; t += tick, k++) rate.setValueAtTime(ratio(note.n + ladder[k % ladder.length]), time + t);
    } else if (note.slide) {
      rate.setValueAtTime(base * 2 ** (-2 / 12), time);
      rate.linearRampToValueAtTime(base, time + 0.07);
    } else rate.value = base;
    let pitchEnd = base;
    for (const [at, n] of glide ?? []) {
      const t = time + at * line.stepS;
      rate.setValueAtTime(pitchEnd, t - 0.005);
      pitchEnd = ratio(n);
      rate.linearRampToValueAtTime(pitchEnd, t + Math.min(0.05, line.stepS * 0.6));
    }
    if (note.fall) {
      rate.setValueAtTime(pitchEnd, time + len * 0.55);
      rate.linearRampToValueAtTime(pitchEnd * 2 ** (-7 / 12), time + len);
    }
    if (voice.loop) {
      src.loop = true;
      src.loopStart = voice.loop[0];
      src.loopEnd = voice.loop[1];
    }
    if (this.bend && src.detune) this.bend.connect(src.detune);
    let depth: GainNode | undefined;
    if (note.vib && this.vibrato) {
      const g = (depth = ctx.createGain());
      g.gain.setValueAtTime(0, time);
      g.gain.setValueAtTime(0, time + Math.min(0.16, len * 0.4));
      g.gain.linearRampToValueAtTime(pitchEnd * 0.011, time + Math.min(0.42, len * 0.8));
      this.vibrato.connect(g);
      g.connect(rate);
      src.onended = () => g.disconnect();
    }
    const gain = ctx.createGain();
    gain.gain.value = level;
    src.connect(gain);
    gain.connect(this.channel(note.track, track, line));
    src.start(time);
    let end = time + length / base;
    let off = end;
    if (inst.held || (inst.rel && !track.ring)) {
      const rel = inst.rel ?? 0.05;
      const quit = time + Math.max(0.03, len - 0.012);
      if (inst.held || quit < end) {
        off = quit;
        gain.gain.setValueAtTime(level, off);
        gain.gain.linearRampToValueAtTime(0, off + rel);
        end = off + rel + 0.01;
        src.stop(end);
      }
    }
    const playing: Playing = { src, gain, depth, level, drum: !!track.drum, from: time, off, to: end };
    if (!track.drum) playing.n = glide ? glide[glide.length - 1][1] : note.n;
    line.voices.push(playing);
    return playing;
  }

  /** Let go of everything still sounding at `time`. */
  private release(line: Line, time: number, fade: number): void {
    for (const v of line.voices) letGo(v, time, fade);
    line.voices = line.voices.filter((v) => v.to > time);
  }

  /** A track's strip: level, pan, sends. Built the first time it plays. */
  private channel(name: string, track: Track, line: Line): GainNode {
    const made = line.channels.get(name);
    if (made) return made;
    const ctx = this.ctx;
    const strip = ctx.createGain();
    strip.gain.value = this.song.gain ?? 1;
    let out: AudioNode = strip;
    if (track.pan && typeof ctx.createStereoPanner === "function") {
      const pan = ctx.createStereoPanner();
      pan.pan.value = track.pan;
      strip.connect(pan);
      out = pan;
    }
    out.connect(line.channels === this.stingChannels ? this.out.sting : this.out.music);
    const send = (amount: number | undefined, to: AudioNode | undefined) => {
      if (!amount || !to) return;
      const g = ctx.createGain();
      g.gain.value = amount;
      out.connect(g);
      g.connect(to);
    };
    send(track.echo, this.echoIn);
    send(track.rev, this.reverbIn);
    line.channels.set(name, strip);
    return strip;
  }

  /** The gain that drum hits of one loudness share. */
  private drumLevel(name: string, track: Track, line: Line, level: number): GainNode {
    const key = `${name}@${level.toFixed(3)}`;
    let g = line.channels.get(key);
    if (!g) {
      g = this.ctx.createGain();
      g.gain.value = level;
      g.connect(this.channel(name, track, line));
      line.channels.set(key, g);
    }
    return g;
  }

  // ── shared effects: one echo and one reverb for the whole song ──

  private buildEffects(): void {
    const ctx = this.ctx;
    const { echo } = this.song;
    this.vibrato = ctx.createOscillator();
    this.vibrato.frequency.value = VIBRATO_HZ;
    this.vibrato.start();
    // ping-pong: left, then right, then left again, darker each time round
    this.echoIn = ctx.createGain();
    this.echoL = ctx.createDelay(2);
    this.echoR = ctx.createDelay(2);
    const dark = ctx.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = echo.tone;
    const thin = ctx.createBiquadFilter();
    thin.type = "highpass";
    thin.frequency.value = 220;
    const feedback = ctx.createGain();
    feedback.gain.value = echo.feedback;
    this.echoIn.connect(thin);
    thin.connect(dark);
    dark.connect(this.echoL);
    this.echoL.connect(this.echoR);
    this.echoR.connect(feedback);
    feedback.connect(dark);
    const sides = ctx.createChannelMerger(2);
    this.echoL.connect(sides, 0, 0);
    this.echoR.connect(sides, 0, 1);
    sides.connect(this.out.music);
    this.setEcho(60 / this.song.bpm / this.song.beat, 0);

    this.reverbIn = ctx.createGain();
    const room = ctx.createConvolver();
    room.normalize = false;
    room.buffer = fitted(ctx, this.score.room);
    this.reverbIn.connect(room);
    room.connect(this.out.music);
  }

  get reverbBus(): AudioNode | undefined {
    return this.reverbIn;
  }

  private setEcho(stepS: number, time: number): void {
    const secs = Math.min(1.9, this.song.echo.steps * stepS);
    for (const d of [this.echoL, this.echoR]) {
      d?.delayTime.cancelScheduledValues(time);
      d?.delayTime.setValueAtTime(secs, time);
    }
  }
}

/** The first multiple of `every` steps on a line's grid that is not before `t`. */
function gridAfter(line: Pick<Line, "time" | "step" | "stepS">, t: number, every: number): number {
  const at = line.step + (t - line.time) / line.stepS;
  return line.time + (Math.ceil(at / every - 1e-6) * every - line.step) * line.stepS;
}

/** Fade a voice out from `time`; one that has not begun never will. False if
 * it was letting go by itself already. */
function letGo(v: Playing, time: number, fade: number): boolean {
  if (v.off <= time) return false;
  try {
    if (v.from >= time - 0.001) {
      v.src.disconnect();
      v.depth?.disconnect();
      v.src.stop();
      v.to = 0;
    } else if (v.gain) {
      v.gain.gain.cancelScheduledValues(time);
      v.gain.gain.setValueAtTime(v.level, time);
      v.gain.gain.linearRampToValueAtTime(0, time + fade);
      v.src.stop(time + fade + 0.01);
      v.off = time;
      v.to = time + fade + 0.01;
    }
  } catch {
    // already stopped
  }
  return true;
}

/** The reverb's impulse at the context's own rate, which it insists on. */
function fitted(ctx: BaseAudioContext, { rate, data }: Score["room"]): AudioBuffer {
  const step = rate / ctx.sampleRate;
  const n = Math.floor((data[0].length - 1) / step);
  const buffer = ctx.createBuffer(data.length, n, ctx.sampleRate);
  data.forEach((from, c) => {
    const to = buffer.getChannelData(c);
    if (step === 1) to.set(from.subarray(0, n));
    else
      for (let i = 0, p = 0; i < n; i++, p += step) {
        const k = p | 0;
        to[i] = (from[k] + (from[k + 1] - from[k]) * (p - k)) * Math.sqrt(step);
      }
  });
  return buffer;
}
