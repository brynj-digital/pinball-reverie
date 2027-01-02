import type { Bank } from "./prepare";
import type { Harmony, Note, Song, Track, TuneNote, Voice } from "./notation";
import type { Line, Playing } from "./Sequencer";
import { askedFor, choose, chordTones, gridOf, has, octaveOf, registerOf, rubs, scaleTones, strongEvery, type Register } from "./voices";

/**
 * The players who follow the ball (`ctx.note`) and play a tune back
 * (`ctx.perform`), over the music the Sequencer plays.
 *
 * The Sequencer hands every step of the music to the audio clock half a second
 * ahead. Each one is noted here as a tick, and ticks are all a note can land
 * on: so it is in time by construction, through swing, changes of tempo and
 * changes of state, and the chord it must agree with is known and not guessed.
 */

/** A note this soon after a tick still belongs to it and sounds at once. */
const LATE = 0.03;
/** A wait longer than this no longer feels like the ball's doing, so a quiet
 * strike of the same note fills it. */
const NEAR = 0.1;
/** Nothing waits longer: what does not fit joins the last note as a chord, or
 * is dropped. It is also what keeps a burst from playing on after the ball. */
const REACH = 0.42;
/** No run is faster than this. */
const RUN_S = 0.085;
/** A voice heard this lately needs no strike to answer the ball. */
const ANSWERED = 0.15;
/** Notes of one voice sounding at the same point. */
const CHORD = 3;
/** Notes of all voices still ringing; the oldest gives way. */
const MAX_LIVE = 14;
/** Places across the table a note is panned to, and how far out. */
const PLACES = 5;
const SPREAD = 0.4;
/** Level of a strike that stands in for a note to come, against the note: in
 * the middle of a full mix it is just heard (at 0.3 the music covers it). */
const STAND_IN = 0.6;
/** Live notes step back behind a tune, and the octave behind its tune. */
const BEHIND = 0.65;
const OCTAVE = 0.45;
/** Time a note takes to make way for another. */
const DAMP_S = 0.05;
/** A tune asked for this long before a change of state belongs to the new one. */
const CARRY = 0.25;
const LONGEST_BARS = 8;
const TICKS = 32;

/** One step of the music: `time` is when its notes sound, `raw` the same
 * without swing. */
interface Tick {
  time: number;
  raw: number;
  /** Place in its section, in steps. */
  step: number;
  stepS: number;
  harmony: Harmony;
  /** Steps into the tune being performed, or -1. */
  turn: number;
}

/** One voice's player and what it played last. */
export interface Hand extends Register {
  voice: Voice;
  grid: number;
  held: boolean;
  /** Its strip at each place across the table. */
  strips: { key: string; track: Track }[];
  tick?: Tick;
  time: number;
  /** When it was last called on. */
  called: number;
  degree: number;
  asked: number;
  n?: number;
  /** What it plays on that tick. */
  chord: number[];
  struck: number;
}

/** What was asked for, kept until it sounds: a change of state may move it. */
export interface Call {
  hand: Hand;
  degree: number;
  v: number;
  place: number;
  at: number;
}

interface Tune {
  /** Its voice. */
  name: string;
  hand: Hand;
  notes: { at: number; degree: number }[];
  /** Steps until it begins again. */
  span: number;
  /** When it was asked for. */
  at: number;
  /** For a state that has not begun. */
  waits: boolean;
}

/** A note to strike at once: `v` is 0 for none. */
export interface Strike {
  n: number;
  v: number;
}

/** What the Sequencer does for the band. */
export interface Stage {
  play(line: Line, note: Note, time: number, track: Track): Playing | undefined;
  letGo(v: Playing, time: number, fade: number): boolean;
}

export class Band {
  private ticks: Tick[] = [];
  private laid = 0;
  private hands = new Map<string, Hand>();
  private tune: Tune | null = null;
  /** Live notes ring on through the changes of the main line. */
  private live: Line;
  private moved: Call[] = [];
  private sounding: number[] = [];
  private strike: Strike = { n: 0, v: 0 };

  constructor(
    private song: Song,
    private bank: Bank,
    private stage: Stage,
    idle: Line,
  ) {
    this.live = idle;
  }

  // ── the grid ──

  private tick(i: number): Tick {
    return this.ticks[i % TICKS];
  }

  /** The Sequencer is about to play this step. */
  lay(line: Line, time: number): Tick {
    const last = this.laid ? this.tick(this.laid - 1) : undefined;
    const { step, stepS, section } = line;
    let harmony = section.harmony[0];
    for (const h of section.harmony) if (h.at <= step) harmony = h;
    const turn = !this.tune || this.tune.waits ? -1 : last && last.turn >= 0 ? last.turn + 1 : step % this.song.steps === 0 ? 0 : -1;
    const t: Tick = (this.ticks[this.laid % TICKS] ??= {} as Tick);
    t.time = time;
    t.raw = line.time;
    t.step = step;
    t.stepS = stepS;
    t.harmony = harmony;
    t.turn = turn;
    this.laid++;
    return t;
  }

  /** Steps were left out: a tune goes on from the next bar. */
  skipped(): void {
    if (this.laid) this.tick(this.laid - 1).turn = -1;
  }

  /** Ticks from a moment on are not going to sound. */
  private unlay(from: number): void {
    while (this.laid && this.tick(this.laid - 1).raw >= from - 0.001) this.laid--;
  }

  /** Where the music is within the beat, 0 to 1. */
  beat(now: number): number | undefined {
    if (!this.laid) return undefined;
    let t = this.tick(this.laid - 1);
    for (let i = this.laid - 1; i >= 0 && i > this.laid - TICKS && t.raw > now; i--) t = this.tick(i);
    const { beat } = this.song;
    const at = t.step + (now - t.raw) / t.stepS;
    return (((at % beat) + beat) % beat) / beat;
  }

  /** Where the tune is, in sixteenths from its beginning. */
  tuneAt(now: number): number | undefined {
    if (!this.tune || !this.laid) return undefined;
    let t = this.tick(this.laid - 1);
    for (let i = this.laid - 1; i >= 0 && i > this.laid - TICKS && t.raw > now; i--) t = this.tick(i);
    if (t.turn < 0) return undefined;
    return (((t.turn + Math.max(0, now - t.raw) / t.stepS) % this.tune.span) / sixteenth(this.song.beat));
  }

  // ── what the ball plays ──

  /**
   * Put a note on the next free point of its voice's grid. Returns what to
   * strike at once: nothing, a quiet stand-in when the wait is long, or the
   * whole note when there is no music to wait for.
   */
  note(name: string, degree: number, v: number, side: number, now: number, main: Line | null, floor: number, chord?: Harmony): Strike {
    const hand = this.handOf(name);
    const out = this.strike;
    out.v = 0;
    const place = Math.round(((side + 1) / 2) * (PLACES - 1));
    let n: number | undefined;
    let wait = Infinity;
    if (main) {
      const call: Call = { hand, degree, v, place, at: now };
      if (this.place(call, now, main, floor, now - hand.called < 0.002)) {
        n = hand.n;
        wait = hand.time - now;
      }
      hand.called = now;
    }
    if (wait <= NEAR || this.answers(hand, now)) return out;
    hand.struck = now;
    out.n = n ?? askedFor(this.song, hand, degree);
    if (chord) {
      const tones = chordTones(chord);
      this.sounding.length = 0;
      this.hearChord(chord);
      out.n = choose(out.n, hand, floor > now ? tones : scaleTones(this.song, tones), this.sounding) ?? out.n;
    }
    out.v = chord ? v * STAND_IN : v;
    return out;
  }

  /** Is this voice sounding just now, or about to? */
  private answers(hand: Hand, now: number): boolean {
    if (now - hand.struck < ANSWERED) return true;
    for (const p of this.live.voices) if (p.hand === hand && p.to > 0 && p.from > now - ANSWERED && p.from < now + NEAR) return true;
    return false;
  }

  /** Find a note its place and pitch and hand it to the clock. */
  private place(call: Call, now: number, main: Line, floor: number, together: boolean): boolean {
    const { hand, degree } = call;
    const waiting = hand.tick && hand.time > now - LATE && hand.tick.time === hand.time ? hand.tick : undefined;
    // called twice in one frame: a chord
    let tick = together && waiting && this.join(call, waiting, main) ? waiting : undefined;
    if (!tick) {
      const free = this.slot(hand, now);
      if (free) {
        if (free.time < floor - 0.01) return false;
        const asked = askedFor(this.song, hand, degree);
        const n = this.pitchOn(hand, degree, asked, free, main);
        if (n === undefined) return false;
        hand.tick = tick = free;
        hand.time = free.time;
        hand.degree = degree;
        hand.asked = asked;
        hand.n = n;
        hand.chord.length = 0;
      } else if (waiting && !together && this.join(call, waiting, main)) tick = waiting;
      else return false;
    }
    const joined = hand.chord.length > 0;
    hand.chord.push(hand.n!);
    this.playLive(call, tick, main, now, joined);
    return true;
  }

  /** The next tick this voice can take: on its grid, or between two points of
   * it while play is busy. */
  private slot(hand: Hand, now: number): Tick | undefined {
    for (let i = Math.max(0, this.laid - TICKS); i < this.laid; i++) {
      const t = this.tick(i);
      if (t.time < now - LATE || t.time < hand.time + 0.01) continue;
      if (t.time > now + REACH) return undefined;
      let every = hand.grid;
      if (hand.time > now - hand.grid * t.stepS) while (every % 2 === 0 && (every / 2) * t.stepS >= RUN_S) every /= 2;
      if (t.step % every === 0) return t;
    }
    return undefined;
  }

  /** The pitch for a step of the scale on a tick. */
  private pitchOn(hand: Hand, degree: number, asked: number, tick: Tick, main: Line, passing = false): number | undefined {
    const chord = chordTones(tick.harmony);
    const tones = tick.step % strongEvery(this.song) === 0 ? chord : scaleTones(this.song, chord);
    const last = degree === hand.degree ? undefined : hand.n;
    const way = Math.sign(asked - hand.asked);
    const sure = this.listen(hand, tick, main);
    if (passing) this.sounding.length = 0;
    const n = choose(asked, hand, tones, this.sounding, last, way);
    if (n !== undefined) return n;
    this.sounding.length = sure;
    return choose(asked, hand, tones, this.sounding, last, way);
  }

  /** One more note for a tick this voice already plays on: a tone of the
   * chord, if those there are. */
  private join({ hand, degree }: Call, tick: Tick, main: Line): boolean {
    const chord = chordTones(tick.harmony);
    if (!hand.chord.length || hand.chord.length >= CHORD || !has(chord, hand.chord[0])) return false;
    this.listen(hand, tick, main);
    const n = choose(askedFor(this.song, hand, degree), hand, chord, this.sounding, undefined, 0, hand.chord);
    if (n === undefined) return false;
    hand.n = n;
    return true;
  }

  private hearChord({ notes, bass }: Harmony): void {
    for (const n of notes) this.sounding.push(n);
    this.sounding.push(bass + 12);
  }

  /** Collect what sounds on a tick but for this player's own notes, the chord
   * first. Returns how many of them are the chord's. */
  private listen(hand: Hand, tick: Tick, main: Line): number {
    const { sounding } = this;
    sounding.length = 0;
    this.hearChord(tick.harmony);
    const sure = sounding.length;
    for (const line of [main, this.live])
      for (const p of line.voices) if (p.n !== undefined && p.hand !== hand && heardAt(p, tick.time)) sounding.push(p.n);
    return sure;
  }

  private playLive(call: Call, tick: Tick, main: Line, now: number, joined: boolean): void {
    const { hand, place } = call;
    const { live } = this;
    const n = hand.n!;
    const time = Math.max(tick.time, now + 0.004);
    if (live.voices.length >= MAX_LIVE) live.voices = live.voices.filter((p) => p.to > now);
    while (live.voices.length >= MAX_LIVE) this.stage.letGo(live.voices.shift()!, time, 0.05);
    live.level = main.level;
    live.stepS = tick.stepS;
    const onBeat = tick.step % this.song.beat === 0;
    const v = call.v * (onBeat ? 1 : 0.88) * (joined ? 0.75 : 1) * (this.tune && tick.turn >= 0 ? BEHIND : 1);
    const len = has(chordTones(tick.harmony), n) ? this.song.beat : hand.grid;
    const p = this.sound(live, hand, n, time, len, v, place);
    if (!p) return;
    p.call = call;
    // what follows is known half a second ahead: make way for it in time
    let until = Infinity;
    for (const line of [main, live])
      for (const o of line.voices)
        if (o.n !== undefined && o.hand !== hand && o.to > 0 && o.from > time + 0.001 && rubs(o.n, n)) until = Math.min(until, o.from);
    for (let i = this.laid - 1; i >= 0 && i > this.laid - TICKS && this.tick(i).time > time; i--)
      if (rubsWith(this.tick(i).harmony, n)) until = Math.min(until, this.tick(i).time);
    if (until < Infinity) this.damp(p, until);
  }

  /** Stop a note that would rub, in the middle of its release too. */
  private damp(p: Playing, time: number): void {
    if (p.off > time) {
      this.stage.letGo(p, time, DAMP_S);
      return;
    }
    const end = p.to - 0.01;
    const left = (end - time) / (end - p.off);
    if (!p.gain || end <= time + DAMP_S || left <= 0) return;
    const { gain } = p.gain;
    gain.cancelScheduledValues(time);
    gain.linearRampToValueAtTime(p.level * left, time);
    gain.linearRampToValueAtTime(0, time + DAMP_S);
    p.to = time + DAMP_S + 0.01;
    p.src.stop(p.to);
  }

  /** Play one note of a voice. The one before it stops if it is a neighbour,
   * and always on an instrument that can only hold one. */
  private sound(line: Line, hand: Hand, n: number, time: number, len: number, v: number, place: number, passing = false): Playing | undefined {
    const { key, track } = hand.strips[place];
    const p = this.stage.play(line, { at: 0, len, track: key, n, v }, time, track);
    if (!p) return undefined;
    p.hand = hand;
    p.passing = passing;
    for (const o of line.voices)
      if (o.hand === hand && o.from < time - 0.001 && (hand.held || o.passing || Math.abs(o.n! - n) <= 2)) this.damp(o, time);
    return p;
  }

  // ── the tune played back ──

  /** Play a tune over the music, from the next bar or from the start of the
   * state that is about to begin, until the state changes again. */
  perform(given: readonly TuneNote[], name: string, now: number, main: Line | null, floor: number, changing: boolean): void {
    const { beat, steps } = this.song;
    const unit = sixteenth(beat);
    const notes = given
      .filter((t) => Number.isFinite(t.step) && Number.isFinite(t.degree) && t.step >= 0)
      .map((t) => ({ at: Math.round(t.step) * unit, degree: Math.round(t.degree) }))
      .filter((t) => t.at < LONGEST_BARS * steps)
      .sort((a, b) => a.at - b.at);
    // a whole phrase, so that the tune breathes before it comes round
    let bars = 1;
    while (notes.length && bars * steps <= notes[notes.length - 1].at) bars *= 2;
    // one that is playing keeps its place, and what has been handed to the
    // clock: a phrase grows by whole bars, so it stays in step
    const { tune } = this;
    if (tune && !tune.waits && !changing && notes.length && this.laid && this.tick(this.laid - 1).turn >= 0) {
      if (tune.name !== name) tune.hand = this.newHand(name, `tune:${name}`);
      tune.name = name;
      tune.notes = notes;
      tune.span = bars * steps;
      tune.at = now;
      return;
    }
    this.unplay(now + 0.02, main);
    this.tune = null;
    if (!notes.length) return;
    this.tune = { name, hand: this.newHand(name, `tune:${name}`), notes, span: bars * steps, at: now, waits: changing };
    if (!main || changing) return;
    let turn = -1;
    for (let i = Math.max(0, this.laid - TICKS); i < this.laid; i++) {
      const t = this.tick(i);
      if (turn < 0 && (t.time < now + 0.03 || t.step % steps !== 0)) continue;
      t.turn = ++turn;
      if (t.time >= floor - 0.01) this.playTune(t, main);
    }
  }

  /** Does this track of the song rest for the tune? */
  rests(track: string, tick: Tick): boolean {
    return tick.turn >= 0 && !!this.tune?.hand.voice.rests?.includes(track);
  }

  /** The song's notes of this tick are out: add the tune's, and let whatever
   * the band still holds make way for what has come in. */
  play(tick: Tick, main: Line, silent: boolean): void {
    if (this.tune && tick.turn >= 0 && !silent) this.playTune(tick, main);
    for (const line of [main, this.live])
      for (const p of line.voices) {
        if (!p.hand || p.passing || p.to <= tick.time || p.from > tick.time - 0.001) continue;
        let rub = rubsWith(tick.harmony, p.n!);
        for (const o of main.voices) if (o.n !== undefined && o.hand !== p.hand && Math.abs(o.from - tick.time) < 0.001 && rubs(o.n, p.n!)) rub = true;
        if (rub) this.damp(p, tick.time);
      }
  }

  private playTune(tick: Tick, main: Line): void {
    const { hand, notes, span } = this.tune!;
    const { beat } = this.song;
    const at = tick.turn % span;
    if (at === 0) {
      hand.n = undefined; // every time round begins afresh
      hand.degree = NaN;
    }
    for (let i = 0; i < notes.length; i++) {
      if (notes[i].at !== at) continue;
      const { degree } = notes[i];
      const before = notes[i - 1];
      let next = i + 1;
      while (next < notes.length && notes[next].at === at) next++;
      const after = notes[next];
      const len = Math.min((after?.at ?? span) - at, 2 * beat);
      let passing = false;
      if (before?.at === at) {
        if (!this.join({ hand, degree, v: 1, place: 0, at: 0 }, tick, main)) continue;
      } else {
        const neighbours = !!before && !!after && Math.abs(before.degree - degree) === 1 && Math.abs(after.degree - degree) === 1;
        passing = neighbours && tick.step % beat !== 0 && len <= beat / 2;
        const asked = askedFor(this.song, hand, degree);
        const n = this.pitchOn(hand, degree, asked, tick, main, passing);
        if (n === undefined) continue;
        hand.degree = degree;
        hand.asked = asked;
        hand.n = n;
        hand.chord.length = 0;
      }
      const n = hand.n!;
      hand.chord.push(n);
      const v = tick.step % beat === 0 ? 1 : 0.88;
      this.sound(main, hand, n, tick.time, len, v, PLACES >> 1, passing);
      // alone the first time, so that it is known; an octave joins it after
      if (tick.turn < span) continue;
      const other = octaveOf(this.bank[hand.voice.i], n);
      this.listen(hand, tick, main);
      if (other !== undefined && (passing || !this.sounding.some((s) => rubs(s, other)))) this.sound(main, hand, other, tick.time, len, v * OCTAVE, PLACES >> 1, passing);
    }
  }

  /** Silence the tune from a moment on. */
  private unplay(from: number, main: Line | null): void {
    if (main) for (const p of main.voices) if (p.hand && p.off > from) this.stage.letGo(p, from, 0.05);
    for (let i = Math.max(0, this.laid - TICKS); i < this.laid; i++) this.tick(i).turn = -1;
  }

  // ── changes ──

  /** Another state has been asked for, or this one again after all. A tune
   * asked for in the same breath is meant for it. */
  awaits(change: boolean, now: number, main: Line | null): void {
    const { tune } = this;
    if (tune && change && tune.at >= now - CARRY) {
      tune.waits = true;
      this.unplay(now + 0.02, main);
    } else if (tune && !change) tune.waits = false;
  }

  /** The music from here on is going to change: notes that have not begun wait
   * to hear what it becomes. */
  takeBack(from: number): void {
    this.cut(from, true);
  }

  /** Once the music goes on: give them their new places. */
  settle(now: number, main: Line | null, floor: number): void {
    if (!this.moved.length) return;
    const calls = this.moved;
    this.moved = [];
    if (!main) return;
    let last: Call | undefined;
    for (const c of calls) {
      if (now - c.at < 1) this.place(c, now, main, floor, last?.hand === c.hand && last.at === c.at);
      last = c;
    }
  }

  /** Notes that have not begun by then never will. */
  cut(from: number, keep = false): void {
    this.unlay(from);
    for (const p of this.live.voices)
      if (p.to > 0 && p.from >= from - 0.001) {
        if (keep && p.call) this.moved.push(p.call);
        this.stage.letGo(p, from, 0);
      }
    this.live.voices = this.live.voices.filter((p) => p.to > 0);
    for (const h of this.hands.values()) if (h.time >= from - 0.001) h.time = -1;
  }

  /** A new state begins, asked for at `asked`: the tune of the old one ends. */
  enter(asked: number): void {
    if (this.tune && this.tune.at < asked - CARRY) this.tune = null;
    if (this.tune) this.tune.waits = false;
    this.skipped();
  }

  /** A stinger has the floor, or everything stops. */
  hush(from: number, fade: number): void {
    this.cut(from);
    for (const p of this.live.voices) this.stage.letGo(p, from, fade);
    this.moved.length = 0;
  }

  stop(now: number, fade: number): void {
    this.hush(now, fade);
    this.tune = null;
    this.laid = 0;
  }

  // ── the players ──

  private handOf(name: string): Hand {
    let h = this.hands.get(name);
    if (!h) this.hands.set(name, (h = this.newHand(name, name)));
    return h;
  }

  private newHand(name: string, strip: string): Hand {
    const voice = this.song.voices![name];
    const { i, v, pan, echo, rev, ring } = voice;
    return {
      ...registerOf(this.song, voice),
      voice,
      grid: gridOf(this.song, voice),
      held: !!this.bank[i].held,
      strips: Array.from({ length: PLACES }, (_, k) => {
        const at = (pan ?? 0) + ((2 * k) / (PLACES - 1) - 1) * SPREAD;
        return { key: `(${strip})${k}`, track: { i, v, echo, rev, ring, pan: Math.max(-1, Math.min(1, at)) } };
      }),
      time: -1,
      called: -1,
      degree: NaN,
      asked: 0,
      chord: [],
      struck: -1,
    };
  }
}

/** Steps of the song in a sixteenth, where its beat divides by four. */
function sixteenth(beat: number): number {
  return beat % 4 === 0 ? beat / 4 : 1;
}

/** Does a chord rub against a note? */
function rubsWith({ notes, bass }: Harmony, n: number): boolean {
  for (const t of notes) if (rubs(t, n)) return true;
  return rubs(bass + 12, n);
}

/** Is a note to be heard at a moment? One of the song's that rings out by
 * itself counts for half a second; what is left of it after that is no more
 * than a haze. The band's own count to the end. */
function heardAt(p: Playing, time: number): boolean {
  if (p.from >= time + 0.02) return false;
  return p.hand ? p.to > time + 0.03 : p.off > time + 0.03 && (p.off < p.to || time - p.from < 0.5);
}
