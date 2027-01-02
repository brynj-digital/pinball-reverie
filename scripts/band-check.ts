/**
 * Checks the voices of a song that a player's shots play on (`ctx.note`,
 * `ctx.perform`), for scripts/songcheck.ts. It plays simulated minutes through
 * the game's own engine on a stand-in for Web Audio that only takes notes, and
 * compares what came out with the song's own text:
 *
 *  - in time: a note begins on a step of the music, or within 35 ms after one;
 *  - in tune: on a strong beat (the first and third of four) it is a tone of
 *    the chord, everywhere one of its scale, and nowhere does it sound a
 *    semitone, in any octave, from the chord or from a note of the song for
 *    longer than the moment it takes to let go. Only a tune played back may
 *    brush past such a tone, between beats and for half a beat at most;
 *  - a line and not a stutter: the same pitch twice running only for the same
 *    step of the scale;
 *  - no wall and no queue: three notes at most at one point, each a tone of
 *    the chord, and nothing that begins half a second after the last hit;
 *  - an answer to every hit: some sound of it within a tenth of a second,
 *    unless the voice is sounding already.
 *
 * The plays are also what `npm run render-audio <table> <dir> notes` performs.
 */
import { AudioEngine, type MusicSource } from "../src/audio/AudioEngine";
import { BANK } from "../src/audio/bank";
import { compile, type Harmony, type MusicState, type NoteCall, type Song, type TuneNote, type Voice } from "../src/audio/notation";
import type { Product } from "../src/audio/prepare";
import type { Palette } from "../src/audio/sfx";
import { planFor } from "../src/audio/theory";
import { has, chordTones, registerOf, scaleTones, strongEvery } from "../src/audio/voices";

// ── simulated play ─────────────────────────────────────────────────────────

export interface Hit extends NoteCall {
  at: number;
}

/** A ball among targets that each have a note: hits at any moment, now and
 * then a burst between two bumpers. */
export function randomPlay(song: Song, secs: number, seed = 11): Hit[] {
  let r = seed;
  const dice = () => (r = (r * 48271) % 2147483647) / 2147483647;
  const names = Object.keys(song.voices ?? {});
  const hits: Hit[] = [];
  for (let at = 0.4; at < secs; at += 0.12 + 1.5 * dice() ** 2) {
    const voice = names[Math.floor(dice() * names.length)];
    const x = dice() * 0.5;
    const burst = dice() < 0.12 ? 4 + Math.floor(dice() * 7) : 1;
    for (let k = 0; k < burst; k++, at += burst > 1 ? 0.05 : 0) hits.push({ at, voice, degree: Math.floor(dice() * 12) - 1, x, v: 0.3 + 0.7 * dice() });
  }
  return hits;
}

/** Lanes, ramps and banks that run up and down the scale, slow and fast. */
export function scalePlay(song: Song, secs: number): Hit[] {
  const names = Object.keys(song.voices ?? {});
  const hits: Hit[] = [];
  for (let at = 0.4, k = 0; at < secs; k++) {
    const gap = [0.05, 0.31, 0.127, 0.6, 0.083, 0.22][k % 6];
    const down = k % 4 >= 2;
    for (let i = 0; i < 10; i++, at += gap) hits.push({ at, voice: names[k % names.length], degree: down ? 9 - i : i, x: i / 20, v: 0.7 });
    at += 0.9;
  }
  return hits.filter((h) => h.at < secs);
}

/** A tune as a player might have recorded it: two bars, a shape and an end. */
export function playedTune(song: Song): TuneNote[] {
  const q = song.beat % 4 === 0 ? 4 : song.beat;
  const bar = (song.steps / song.beat) * q;
  const half = q >> 1 || 1;
  return [
    [0, 4], [q, 2], [q + half, 3], [2 * q, 4], [bar - half, 5],
    [bar, 7], [bar + q, 5], [bar + q + half, 4], [bar + 2 * q, 2],
  ].map(([step, degree]) => ({ step, degree }));
}

// ── the stand-in ───────────────────────────────────────────────────────────

interface Src {
  buffer: { duration: number };
  start: number;
  /** When it was last told to stop; Infinity if never, -1 before it began. */
  stop: number;
  rate: number;
}

const param = () => ({
  value: 0,
  setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {},
});

/** As much of Web Audio as the engine asks of it, silent. */
function silentContext(now: () => number): BaseAudioContext {
  const node = (own: object = {}) =>
    new Proxy(own as Record<string, unknown>, {
      get: (o, k: string) => (o[k] ??= ["connect", "disconnect", "start", "stop"].includes(k) ? () => {} : param()),
    });
  const source = () => {
    const s = {
      start: Infinity, stop: Infinity,
      startAt(t: number) { s.start = t; },
      stopAt(t?: number) { s.stop = t ?? -1; },
    };
    return node({
      src: s, detune: param(), playbackRate: { ...param(), value: 1 },
      start: (t = now()) => s.startAt(t), stop: (t?: number) => s.stopAt(t),
    });
  };
  const ctx: Record<string, unknown> = {
    sampleRate: 48000, destination: node(), createBufferSource: source,
    createBuffer: (channels: number, length: number, rate: number) => {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { duration: length / rate, getChannelData: (c: number) => data[c] };
    },
  };
  return new Proxy(ctx, {
    get: (o, k: string) => (k === "currentTime" ? now() : (o[k] ?? (k.startsWith("create") ? () => node() : undefined))),
  }) as unknown as BaseAudioContext;
}

/** One note that came out. */
interface Heard {
  voice: string;
  n: number;
  from: number;
  to: number;
  /** The step asked for, if a hit asked for it. */
  degree?: number;
}
interface Take {
  notes: Heard[];
  strikes: { at: number; n: number; v: number }[];
}

interface Parts {
  music: {
    playNote(line: unknown, note: { track: string }, time: number): unknown;
    band: { stage: { play(line: unknown, note: { track: string }, time: number, track: unknown): { src: unknown; n: number; call?: { degree: number } } | undefined } };
  };
}

class Silent extends AudioEngine {
  clock = 0;
  said: string[] = [];
  strikes: Take["strikes"] = [];
  protected listen(): void {}
  protected now(): number {
    return this.clock;
  }
  protected running(): boolean {
    return true;
  }
  protected runClock(): void {}
  protected fault(what: string, e: unknown): void {
    this.faulty.add(what);
    this.said.push(`${what}: ${String(e)}`);
  }
  protected strike(voice: Voice, n: number, level: number, x?: number): void {
    this.strikes.push({ at: this.clock, n, v: level });
    super.strike(voice, n, level, x);
  }
  open(): void {
    this.attach(silentContext(() => this.clock));
  }
}

/** What the game tells the engine in a frame. */
interface Moment {
  state: MusicState;
  awake?: boolean;
  tilted?: boolean;
}

/** Run the engine for a while, a frame at a time, and note what the band plays. */
function session(
  song: Song,
  palette: Palette,
  made: Product[],
  secs: number,
  frame: (engine: Silent, f: number) => Moment,
  { begin = "main", volume = 0.25, track, times }: { begin?: MusicState; volume?: number; track?: string; times?: number[] } = {},
): Take & { said: string[]; most: number } {
  const engine = new Silent();
  engine.use({ song, palette });
  for (const p of made) engine.take(p);
  engine.take(null);
  engine.setVolumes(0.5, volume);
  engine.open();
  const { music } = engine as unknown as Parts;
  const out: { p: { src: unknown; n: number; call?: { degree: number } }; voice: string }[] = [];
  const play = music.band.stage.play;
  music.band.stage.play = (line, note, time, track) => {
    const p = play(line, note, time, track);
    if (p) out.push({ p, voice: note.track.replace(/^\((.*)\)\d$/, "$1") });
    return p;
  };
  if (track) {
    const { playNote } = music;
    music.playNote = function (line, note, time) {
      if (note.track === track) times!.push(time);
      return playNote.call(this, line, note, time);
    };
  }
  let now: Moment = { state: begin, awake: !track };
  const logic: MusicSource = { musicState: () => now.state as "main", intensity: () => 1, awake: () => now.awake ?? true };
  for (let f = 0; f < secs * 60; f++) {
    engine.clock = f / 60;
    engine.update("play", now.state !== "ready", now.tilted ?? false, false, logic);
    now = frame(engine, f);
    if (f % 3 === 0) engine.pump();
  }
  const notes: Heard[] = [];
  for (const { p, voice } of out) {
    const { src, buffer, playbackRate, loop } = p.src as { src: Src; buffer: { duration: number }; playbackRate: { value: number }; loop?: unknown };
    if (src.stop < src.start) continue; // taken back before it began
    const ends = loop === true ? Infinity : src.start + buffer.duration / playbackRate.value;
    notes.push({ voice, n: p.n, from: src.start, to: Math.min(src.stop, ends), degree: p.call?.degree });
  }
  notes.sort((a, b) => a.from - b.from);
  let most = 0;
  for (const a of notes) most = Math.max(most, notes.filter((b) => b.from <= a.from && b.to > a.from).length);
  return { notes, strikes: engine.strikes, said: engine.said, most };
}

/** Play hits, or a tune, over one state of the song for a while. */
export function take(song: Song, palette: Palette, made: Product[], state: MusicState, hits: Hit[], secs: number, tune?: { notes: TuneNote[]; voice: string }): Take {
  const queue = [...hits];
  const got = session(song, palette, made, secs, (engine, f) => {
    while (queue.length && queue[0].at <= engine.clock) engine.note(queue.shift()!);
    if (tune && f === 1) engine.perform(tune.notes, tune.voice);
    return { state };
  }, { begin: state });
  if (got.said.length) throw new Error(got.said.join("; "));
  return got;
}

// ── what the song's text says should sound ─────────────────────────────────

interface Step {
  at: number;
  beat: boolean;
  strong: boolean;
  chord: Harmony;
}
interface Score {
  steps: Step[];
  notes: { n: number; from: number; to: number; track: string }[];
}

/** Steps, chords and notes of a state by the clock, from its first bar. */
function timeline(song: Song, state: MusicState, secs: number): Score {
  const plan = planFor(song, state)!;
  const score: Score = { steps: [], notes: [] };
  let t = 0.05; // the engine lets a state begin this long after it is asked
  for (let k = 0; t < secs + 1; k++) {
    if (k >= plan.play.length && plan.once) break;
    const loop = plan.from ?? 0;
    const name = plan.play[k < plan.play.length ? k : loop + ((k - loop) % (plan.play.length - loop))];
    const def = song.sections[name];
    const { notes, harmony, steps } = compile(song, def);
    const stepS = 60 / (def.bpm ?? song.bpm) / song.beat;
    const swing = (def.swing ?? song.swing ?? 0) * stepS;
    const when = (s: number) => t + s * stepS + (s % 2 ? swing : 0);
    for (let s = 0; s < steps; s++) score.steps.push({ at: when(s), beat: s % song.beat === 0, strong: s % strongEvery(song) === 0, chord: harmony.filter((h) => h.at <= s).pop()! });
    for (const n of notes) {
      const { drum, i, ring } = song.tracks[n.track];
      if (drum) continue;
      // what rings out by itself counts for its first half second
      const len = n.len * stepS;
      const to = when(n.at) + (BANK[i].held ? len : Math.min(ring ? 9 : len, 0.5));
      score.notes.push({ n: n.glide ? n.glide[n.glide.length - 1][1] : n.n, from: when(n.at), to, track: n.track });
    }
    t += steps * stepS;
  }
  return score;
}

/** Longest two notes may rub: the time it takes to let go of one. */
const BRUSH_S = 0.09;
const LATE_S = 0.035;
const rub = (a: number, b: number): boolean => Math.abs(a - b) % 12 === 1;

/** Every way in which a take breaks the rules at the top of this file. */
export function faultsOf(song: Song, state: MusicState, got: Take, hits: Hit[], secs: number, rests: string[] = []): string[] {
  const { steps, notes } = timeline(song, state, secs);
  const faults: string[] = [];
  const say = (h: { from: number; voice: string; n: number }, what: string) => faults.push(`${state} ${h.from.toFixed(2)} s: ${h.voice} ${h.n} ${what}`);
  /** How long two notes sound together, as far as the take goes. */
  const overlap = (a: { from: number; to: number }, from: number, to: number) => Math.min(a.to, to, secs) - Math.max(a.from, from);
  const last = new Map<string, Heard>();
  const points = new Map<string, Heard[]>();
  for (const h of got.notes) {
    const s = steps.filter((s) => s.at <= h.from + 0.001).pop();
    if (!s) {
      say(h, "begins before the music");
      continue;
    }
    if (h.from - s.at > LATE_S) say(h, `is ${((h.from - s.at) * 1000).toFixed(0)} ms off the grid`);
    const { low, high } = registerOf(song, song.voices![h.voice.replace("tune:", "")]);
    const octave = h.voice.startsWith("tune:");
    if ((h.n < low || h.n > high) && !octave) say(h, "is outside its register");
    const inChord = [...s.chord.notes, s.chord.bass].some((c) => (c - h.n) % 12 === 0);
    if (s.strong && !inChord) say(h, `is not in ${s.chord.name}, on a strong beat`);
    if (!has(scaleTones(song, chordTones(s.chord)), h.n)) say(h, `is not in the scale of ${s.chord.name}`);
    const halfBeat = (song.beat / 2) * ((steps[steps.indexOf(s) + 1]?.at ?? s.at) - s.at);
    if (octave && !s.beat && h.to - h.from < halfBeat + BRUSH_S) continue;
    for (const [i, c] of steps.entries()) {
      if (c.at >= h.to) break;
      if (overlap(h, c.at, steps[i + 1]?.at ?? Infinity) > BRUSH_S && [...c.chord.notes, c.chord.bass + 12].some((n) => rub(n, h.n))) say(h, `rubs against ${c.chord.name} at ${c.at.toFixed(2)} s`);
    }
    for (const n of notes)
      if (rub(n.n, h.n) && !rests.includes(n.track) && overlap(h, n.from, n.to) > BRUSH_S) say(h, `rubs against the song's ${n.track} ${n.n} at ${n.from.toFixed(2)} s`);
    for (const o of got.notes)
      if (o.voice !== h.voice && o.n < h.n && rub(o.n, h.n) && overlap(h, o.from, o.to) > BRUSH_S) say(h, `rubs against ${o.voice} ${o.n}`);
    const point = `${h.voice}@${s.at.toFixed(3)}`;
    const there = points.get(point) ?? points.set(point, []).get(point)!;
    there.push(h);
    if (there.length > 3) say(h, "is one too many at once");
    if (there.length > 1 && !octave && (!inChord || there.some((o) => o !== h && Math.abs(o.n - h.n) < 3))) say(h, "makes a cluster");
    const before = last.get(h.voice);
    if (there.length === 1 && before && before.n === h.n && before.degree !== h.degree) say(h, "is heard twice for two different steps");
    last.set(h.voice, h);
  }
  for (const hit of hits) {
    if (hit.at > secs - 1) continue;
    let frame = Math.floor(hit.at * 60);
    while (frame / 60 < hit.at) frame++;
    const at = frame / 60; // when the game reports it
    const near = (t: number) => t > at - 0.16 && t < at + 0.105;
    if (!got.notes.some((h) => h.voice === hit.voice && near(h.from)) && !got.strikes.some((s) => near(s.at))) faults.push(`${state}: nothing answers the hit at ${hit.at.toFixed(2)} s`);
  }
  for (const h of got.notes)
    if (h.degree !== undefined && !hits.some((hit) => hit.voice === h.voice && hit.at <= h.from + 0.001 && hit.at > h.from - 0.5)) say(h, "comes long after the ball has gone");
  return faults;
}

/** The voices a table's rules ask for: `voice: "x"`, and every
 * name in an array called ..._VOICES. */
export function voicesAsked(rules: string): string[] {
  const names = [...rules.matchAll(/\bvoice:\s*"([^"]+)"/g)].map((m) => m[1]);
  for (const [, list] of rules.matchAll(/_VOICES\b[^=]*=\s*\[([^\]]*)\]/g)) names.push(...[...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]));
  for (const [, name] of rules.matchAll(/\bperform\??\.?\([^;]*?,\s*"([^"]+)"\s*\)/g)) names.push(name);
  return [...new Set(names)];
}

/** Everything wrong with a song's voices, and a line on how they played. */
export function checkVoices(song: Song, palette: Palette, made: Product[], rules: string): { faults: string[]; report: string } {
  const voices = song.voices ?? {};
  const faults: string[] = [];
  const asked = voicesAsked(rules);
  for (const name of asked) if (!voices[name]) faults.push(`the rules ask for voice ${name}, which the song does not have`);
  if (!asked.length && /\bctx\.(note|perform)\b/.test(rules)) faults.push("the rules play notes, but name no voice where songcheck can read it");
  for (const [name, v] of Object.entries(voices)) {
    const inst = BANK[v.i];
    if (!asked.includes(name)) faults.push(`voice ${name} is never asked for by the rules`);
    if (!inst || inst.foley) {
      faults.push(`voice ${name} uses ${v.i}, which plays no notes`);
      continue;
    }
    const { low, high } = registerOf(song, v);
    if (v.v <= 0 || v.v > 1) faults.push(`voice ${name} level ${v.v} is outside 0 to 1`);
    if (!(low >= inst.lo && high <= inst.hi)) faults.push(`voice ${name} goes from ${low} to ${high}; ${v.i} covers ${inst.lo} to ${inst.hi}`);
    if (high - low < 12) faults.push(`voice ${name} has less than an octave to play in`);
    if (v.grid !== undefined && !(Number.isInteger(v.grid) && v.grid > 0 && song.steps % v.grid === 0)) faults.push(`voice ${name}: a grid of ${v.grid} steps does not fit a bar of ${song.steps}`);
    for (const t of v.rests ?? []) if (!song.tracks[t]) faults.push(`voice ${name} rests track ${t}, which does not exist`);
  }
  if (faults.length || !Object.keys(voices).length) return { faults, report: "" };

  const secs = 60;
  const totals = { hits: 0, notes: 0, strikes: 0, tunes: 0 };
  for (const state of ["main", "mode", "multiball", "wizard"] as const) {
    if (!song.states[state]) continue;
    for (const hits of [randomPlay(song, secs), scalePlay(song, secs)]) {
      const got = take(song, palette, made, state, hits, secs);
      faults.push(...faultsOf(song, state, got, hits, secs));
      totals.hits += hits.length;
      totals.notes += got.notes.length;
      totals.strikes += got.strikes.length;
    }
    for (const [voice, { rests }] of Object.entries(voices)) {
      const got = take(song, palette, made, state, [], secs, { notes: playedTune(song), voice });
      if (!got.notes.length) faults.push(`${state}: nothing is heard of a tune on ${voice}`);
      faults.push(...faultsOf(song, state, got, [], secs, rests));
      totals.tunes++;
    }
  }
  return { faults, report: `${Object.keys(voices).length} voices: ${totals.hits} hits became ${totals.notes} notes and ${totals.strikes} strikes, ${totals.tunes} tunes played back` };
}

// ── what happens at the edges ──────────────────────────────────────────────

/** Voices to try the band on with a song that has none of its own. */
const TRIAL: Record<string, Voice> = {
  bells: { i: "bell", v: 0.5, low: "C5", high: "D7" },
  pipes: { i: "flute", v: 0.5, low: "A4", high: "C6" },
};

/**
 * The band between two states, under a stinger, on a tilted machine, with the
 * music off, flooded with hits, and out of order. Takes any song that has
 * main and mode music, a saved stinger, and the same tempo in ready and main.
 */
export function checkBand(plain: Song, palette: Palette, prepareFor: (song: Song) => Product[]): string[] {
  const song: Song = { ...plain, voices: TRIAL };
  const made = prepareFor(song);
  const faults: string[] = [];
  const expect = (what: string, ok: boolean, found: unknown = "") => {
    if (!ok) faults.push(`band: ${what}${found === "" ? "" : ` (${String(found)})`}`);
  };
  const hit = (e: AudioEngine, degree: number, voice = "bells") => e.note({ voice, degree, v: 0.8 });
  const go = (secs: number, frame: (e: Silent, f: number) => Moment, volume?: number) => session(song, palette, made, secs, frame, { volume });
  const at = (notes: { from: number }[]) => notes.map((n) => n.from.toFixed(2)).join(" ");

  // tilt: what sounds dies away, what waits never begins, and a tune ends
  const tilt = go(10, (e, f) => {
    if (f === 1) e.perform(playedTune(song), "pipes");
    if (f < 240 && (f % 11 === 0 || f > 220)) hit(e, f % 9);
    return { state: "main", tilted: f >= 240 && f < 360 };
  });
  expect("a tilt silences the band", tilt.notes.length > 20 && tilt.notes.every((n) => n.from < 4.05 && n.to < 4.7), at(tilt.notes.slice(-3)));

  // a stinger has the floor: no notes while it lasts, and the ball is still answered
  const phrase = song.sections[song.stings.saved!];
  const lasts = (phrase.bars * song.steps * 60) / song.bpm / song.beat;
  const sting = go(12, (e, f) => {
    if (f === 300) e.sfx("saved");
    if (f % 13 === 0 || (f > 280 && f < 300)) hit(e, f % 9);
    return { state: "main" };
  });
  const over = sting.notes.filter((n) => n.from > 5.16 && n.from < 5 + lasts - 0.05);
  expect("a stinger has the floor", over.length === 0 && lasts > 1, at(over));
  const under = sting.notes.filter((n) => n.from < 5.16 && n.to > 5.3);
  expect("the band falls silent for a stinger", under.length === 0, at(under));
  expect("hits under a stinger are answered", sting.strikes.filter((s) => s.at > 5.16 && s.at < 5 + lasts - 0.05).length > 3);
  expect("the notes come back after it", sting.notes.some((n) => n.from > 5 + lasts && n.from < 5 + lasts + 0.7));

  // the shot that changes the music is heard in the music it brings
  const turn = go(12, (e, f) => {
    if (f === 300) hit(e, 4);
    return { state: f >= 300 ? "mode" : "main" };
  });
  const [first] = turn.notes;
  const chord = compile(song, song.sections[song.states.mode!.play[0]]).harmony[0];
  expect("the note of the shot that changes the state sounds", turn.notes.length === 1 && first.from > 5 && first.from < 5.7, at(turn.notes));
  expect("and agrees with what it changed to", !!first && [...chord.notes, chord.bass].every((c) => !rub(c, first.n)) && scaleHas(song, chord, first.n), first?.n);

  // a tune asked for as a state begins belongs to it, from its first step, and ends with it
  const show = go(24, (e, f) => {
    if (f === 300) e.perform(playedTune(song), "pipes");
    return { state: f >= 300 && f < 1100 ? "mode" : "main" };
  });
  const tune = playedTune(song);
  const rounds = show.notes.filter((n) => n.from > 5);
  const stepS = 60 / (song.sections[song.states.mode!.play[0]].bpm ?? song.bpm) / song.beat;
  const start = rounds[0]?.from ?? 0;
  const due = tune.map((t) => start + t.step * (song.beat % 4 ? 1 : song.beat / 4) * stepS);
  expect("a tune begins with the state", start > 5 && start < 5.8, start);
  expect("a tune keeps its rhythm", due.every((t) => rounds.some((n) => Math.abs(n.from - t) < 0.02)), at(rounds.slice(0, tune.length)));
  expect("a tune keeps its shape", tune.every((t, i) => !i || !rounds[i] || Math.sign(rounds[i].n - rounds[i - 1].n) === Math.sign(t.degree - tune[i - 1].degree)), rounds.slice(0, tune.length).map((n) => n.n));
  expect("a tune comes round again", rounds.length > 2.5 * tune.length, rounds.length);
  expect("a tune ends with its state", show.notes.every((n) => n.from < 1100 / 60 + 2.2), at(show.notes.slice(-1)));

  // asked for again while it plays, a tune keeps its place and changes its
  // notes; the table can follow it, and an empty one ends it
  const own = playedTune(song);
  const other = own.map((t) => ({ step: t.step, degree: t.degree + 2 }));
  const where: (number | undefined)[] = [];
  const again = go(24, (e, f) => {
    if (f === 300) e.perform(own, "pipes");
    if (f > 420 && f < 1000 && f % 50 === 0) e.perform(f % 100 ? own : other, "pipes");
    if (f === 1100) e.perform([], "pipes");
    where[f] = e.tuneAt();
    return { state: f >= 300 ? "mode" : "main" };
  });
  const heard = again.notes.filter((n) => n.from > 5);
  const begun = heard[0]?.from ?? 0;
  let bars = 1;
  while (bars * song.steps * stepS <= due[due.length - 1] - start + 0.01) bars *= 2;
  const round = bars * song.steps * stepS;
  const offBeat = heard.filter((n) => !due.some((t) => Math.abs(((n.from - begun + 0.02) % round) - 0.02 - (t - start)) < 0.02));
  expect("a tune changed while it plays keeps its rhythm", heard.length > 2.5 * own.length && !offBeat.length, [heard.length, at(offBeat)]);
  expect("the table can follow the tune", where[299] === undefined && where[1130] === undefined && where.slice(360, 1000).every((w, i, all) => w !== undefined && (!i || w > all[i - 1]! || w < 2)), where.slice(360, 380));
  expect("an empty tune ends it", heard.every((n) => n.from < 1100 / 60 + 0.6), at(heard.slice(-1)));

  // a part that wakes is heard from the next bar of main and of the wizard
  // mode, not before; no other state asks
  const bar = (song.steps * 60) / song.bpm / song.beat;
  const heardIn = (state: MusicState) => new Set(compile(song, song.sections[planFor(song, state)!.play[0]]).notes.map((n) => n.track));
  const sleeper = [...heardIn("main")].find((name) => !song.tracks[name].drum && !song.tracks[name].from && (!song.states.multiball || heardIn("multiball").has(name)))!;
  const parted = { ...song, tracks: { ...song.tracks, [sleeper]: { ...song.tracks[sleeper], part: "late" } } };
  const rollCall = (state: MusicState, wakesAt: number): number[] => {
    const times: number[] = [];
    session(parted, palette, made, 16, (_, f) => ({ state, awake: f / 60 >= wakesAt }), { begin: state, track: sleeper, times });
    return times;
  };
  const sleeps = rollCall("main", Infinity);
  const wakes = rollCall("main", 6);
  const always = rollCall("main", 0);
  expect("a part is silent until it wakes", !sleeps.length && always.some((at) => at < 6), sleeps.slice(0, 4));
  // the music began with this track's first note, so bars are counted from it
  const itsBar = always[0] + Math.floor((wakes[0] - always[0]) / bar + 0.01) * bar;
  expect("a part comes in on a bar", wakes[0] >= 6 && always.filter((at) => at > itsBar - 0.01).length === wakes.length, [itsBar, ...wakes.slice(0, 4)]);
  if (song.states.multiball) expect("only main and the wizard mode ask for parts", rollCall("multiball", Infinity).length > 0);

  // without music every hit sounds at once, and there is no beat
  let beats: (number | undefined)[] = [];
  const quiet = go(4, (e, f) => {
    if (f % 20 === 5) hit(e, f % 9);
    beats.push(e.beat());
    return { state: "main" };
  }, 0);
  expect("with the music off every hit sounds at once", quiet.strikes.length === 12 && quiet.notes.length === 0, quiet.strikes.length);
  expect("with the music off there is no beat", beats.every((b) => b === undefined));

  // the beat runs from 0 to 1 and comes round once a beat
  beats = [];
  go(10, (e) => (beats.push(e.beat()), { state: "main" }));
  const phases = beats.slice(30) as number[];
  const wraps = phases.filter((b, i) => i && b < phases[i - 1]).length;
  const want = (phases.length / 60) * (song.bpm / 60);
  expect("the beat is a phase from 0 to 1", phases.every((b) => b >= 0 && b < 1));
  expect("the beat keeps time", Math.abs(wraps - want) <= 1, `${wraps} beats for ${want.toFixed(1)}`);

  // thirteen balls among bumpers: a bounded number of notes, and no longer
  const flood = go(8, (e, f) => {
    if (f > 60 && f < 360) for (let k = 0; k < 3; k++) hit(e, (f * 7 + k * 5) % 14, k % 2 ? "pipes" : "bells");
    return { state: "main" };
  });
  expect("a flood of hits stays a handful of notes", flood.most <= 14 && flood.notes.length < 5 * 2 * 3 * (song.bpm / 60) * 4, `${flood.most} at once, ${flood.notes.length} in all`);
  expect("a flood ends with the ball", flood.notes.every((n) => n.from < 6.5), at(flood.notes.slice(-1)));

  // what goes wrong is said once, and the rest plays on
  const wrong = go(6, (e, f) => {
    if (f % 30 === 0) hit(e, 2, "nobody");
    if (f % 30 === 15) hit(e, f % 7);
    if (f === 60) hit(e, NaN, "pipes");
    if (f === 200) hit(e, 3, "pipes");
    if (f === 90) e.perform([{ step: NaN, degree: 1 }, { step: -4, degree: 2 }], "bells");
    if (f === 120) e.perform(playedTune(song), "nobody");
    return { state: "main" };
  });
  expect("a mistake in the rules is reported once", wrong.said.length === 2, wrong.said);
  expect("and silences nothing else", wrong.notes.filter((n) => n.voice === "bells").length > 8 && wrong.notes.some((n) => n.voice === "pipes"), at(wrong.notes));
  return faults;
}

/** Is a note in the song's scale or in the chord? */
const scaleHas = (song: Song, chord: Harmony, n: number): boolean =>
  [...song.key.scale.map((s) => song.key.tonic + s), ...chord.notes, chord.bass].some((s) => (s - n) % 12 === 0);
