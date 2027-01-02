/**
 * Checks every song and sound palette without a browser: bars add up, notes
 * are in the range of their instrument, every state has music, every effect
 * can sound, nothing is written that no game could reach, no sample clicks,
 * and the preparation stays small. A song with voices for the player's shots
 * is played by simulated balls, and has to stay in time and in tune
 * (scripts/band-check.ts).
 * `npm run songcheck [table]` prints the musical report as well when a table
 * is named; scripts/render-audio.ts measures how it all sounds.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { AudioEngine } from "../src/audio/AudioEngine";
import { BANK, type InstrumentName } from "../src/audio/bank";
import { compile, MUSIC_STATES, STINGERS, type Compiled, type Note, type Song } from "../src/audio/notation";
import { prepare, type Product } from "../src/audio/prepare";
import { DEFAULTS, SFX_NAMES, type Palette, type SfxDef } from "../src/audio/sfx";
import type { Sample } from "../src/audio/synth";
import { planFor } from "../src/audio/theory";
import { CATALOGUE, TABLE_ORDER } from "../src/table/catalogue";
import { checkBand, checkVoices } from "./band-check";

const only = process.argv[2];
let failures = 0;
const fail = (where: string, what: string): void => {
  failures++;
  console.log(`  FAIL ${where}: ${what}`);
};

const dir = new URL("../src/audio/", import.meta.url);
/** A draft may have no song yet: it borrows one (Sound.ts). */
const ids = TABLE_ORDER.filter((id) => {
  const waits = CATALOGUE[id].draft && !existsSync(new URL(`music/${id}.ts`, dir));
  if (waits && (!only || id === only)) console.log(`note ${id}: a draft, with no song yet`);
  return !waits;
});
for (const kind of ["music", "palettes"])
  for (const id of ids)
    if (!readdirSync(new URL(kind, dir)).includes(`${id}.ts`)) fail(id, `no src/audio/${kind}/${id}.ts`);

const rulesOf = (id: string): string => readFileSync(new URL(`../src/game/${id}.ts`, import.meta.url), "utf8");

function checkNotes(where: string, song: Song, c: Compiled): void {
  for (const n of c.notes) {
    const track = song.tracks[n.track];
    const inst = BANK[track.i];
    const all = [n.n, ...(n.arp ?? []).map((a) => n.n + a), ...(n.glide ?? []).map((g) => g[1])];
    for (const p of all)
      if (p < inst.lo || p > inst.hi) fail(where, `${n.track} plays ${p} at step ${n.at}; ${track.i} covers ${inst.lo} to ${inst.hi}`);
    if (n.at + n.len > c.steps) fail(where, `${n.track} runs past the end at step ${n.at}`);
  }
}

function checkSong(id: string, song: Song): number {
  for (const [name, t] of Object.entries(song.tracks)) {
    if (!BANK[t.i]) fail(id, `track ${name} uses unknown instrument ${t.i}`);
    if (t.v <= 0 || t.v > 1) fail(id, `track ${name} level ${t.v} is outside 0 to 1`);
  }
  for (const [name, s] of Object.entries(song.sections)) {
    try {
      checkNotes(`${id} ${name}`, song, compile(song, s));
    } catch (e) {
      fail(`${id} ${name}`, (e as Error).message);
    }
  }
  for (const state of MUSIC_STATES) {
    const plan = planFor(song, state);
    if (!plan?.play.length) fail(id, `nothing plays in state ${state}`);
    for (const s of plan?.play ?? []) if (!song.sections[s]) fail(id, `state ${state} names unknown section ${s}`);
  }
  for (const s of STINGERS) {
    const key = song.stings[s];
    if (!key) continue;
    if (!song.sections[key]) fail(id, `stinger ${s} names unknown section ${key}`);
    else if (!!song.sections[key].bpm !== ["lost", "bonus", "start"].includes(s))
      fail(id, `stinger ${s} ${song.sections[key].bpm ? "plays over the music and takes its tempo: leave bpm out" : "leads into another state: give it a bpm"}`);
  }
  // music the rules never ask for is a download and a render for nothing
  const logic = rulesOf(id);
  const heard = new Set([...MUSIC_STATES.flatMap((s) => song.states[s]?.play ?? []), ...Object.values(song.stings)]);
  for (const name of Object.keys(song.sections)) if (!heard.has(name)) fail(id, `section ${name} is in no state and no stinger`);
  for (const s of ["mode", "multiball", "wizard"] as const)
    if (song.states[s] && !logic.includes(`"${s}"`)) fail(id, `has ${s} music, which src/game/${id}.ts never asks for`);
  for (const [name, { part }] of Object.entries(song.tracks))
    if (part && !(/\bawake\b/.test(logic) && logic.includes(`"${part}"`))) fail(id, `track ${name} waits for part ${part}, which its rules never wake`);
  if (song.stings.super && !logic.includes("superJackpot")) fail(id, "has a super jackpot phrase, which its rules never pay");
  for (const [track, text] of Object.entries(song.fill))
    if (!song.tracks[track]?.drum || text.replace(/\s/g, "").length !== song.beat) fail(id, `fill for ${track} is not one beat of drums`);
  return [...new Set(song.states.main.play)].reduce((n, s) => n + (song.sections[s]?.bars ?? 0), 0);
}

function checkEffect(where: string, def: SfxDef | undefined): void {
  if (!def || (!def.play.length && !def.sting)) return fail(where, "has no sound");
  for (const l of [...def.play, ...(def.tune ?? [])]) {
    const inst = BANK[l.i];
    if (!inst) fail(where, `uses unknown instrument ${l.i}`);
    else if (!inst.foley && !inst.held && l.deg === undefined && inst.hi !== inst.lo && !DRUMS.has(l.i)) fail(where, `${l.i} needs a pitch`);
    if (inst?.held && !l.d) fail(where, `${l.i} would never stop: it needs a length`);
  }
  if (def.sting && !def.tune && !def.play.length) fail(where, "is silent for a song without that phrase");
}
const DRUMS = new Set<InstrumentName>([
  "riser", "fall", "kick", "kickTight", "snare", "snareSoft", "clap", "rim", "hat", "hatOpen", "ride", "crash", "tom", "shaker",
]);

// ── the samples ────────────────────────────────────────────────────────────

/** Memory one table's samples may take. Time is only reported: it depends on
 * the machine, and a first run is mostly the compiler warming up. */
const MAX_MB = 20;

function checkSamples(id: string, song: Song, palette: Palette): string {
  const samples = new Map<string, Sample>();
  const made: Product[] = [];
  let t0 = performance.now();
  let ms = 0;
  for (const p of prepare(new AudioEngine().use({ song, palette }))) {
    ms += performance.now() - t0;
    made.push(p);
    if (p.kind === "sample") samples.set(p.key, p.sample);
    t0 = performance.now();
  }
  let bytes = 0;
  for (const [key, s] of samples) {
    for (const d of s.data) {
      bytes += d.length * 4;
      let peak = 0;
      let sum = 0;
      let step = 0;
      for (let i = 0; i < d.length; i++) {
        peak = Math.max(peak, Math.abs(d[i]));
        sum += d[i];
        if (i) step = Math.max(step, Math.abs(d[i] - d[i - 1]));
      }
      if (!(peak > 0.1 && peak <= 1)) fail(`${id} ${key}`, `peak is ${peak}`);
      if (Math.abs(sum / d.length) > 0.02) fail(`${id} ${key}`, "sits off centre");
      if (s.loop) {
        const seam = Math.abs(d[s.loop[0]] - d[s.loop[1] - 1]);
        if (seam > step * 1.1 + 0.005) fail(`${id} ${key}`, `clicks where it loops (${seam.toFixed(3)})`);
      } else if (Math.abs(d[d.length - 1]) > 0.01) fail(`${id} ${key}`, `is cut off at the end (${d[d.length - 1].toFixed(3)})`);
    }
  }
  if (bytes > MAX_MB * 1e6) fail(id, `samples take ${(bytes / 1e6).toFixed(1)} MB`);
  const voices = checkVoices(song, palette, made, rulesOf(id));
  for (const f of voices.faults.slice(0, 12)) fail(id, f);
  if (voices.faults.length > 12) fail(id, `and ${voices.faults.length - 12} more like these`);
  return `${samples.size} samples, ${(bytes / 1e6).toFixed(1)} MB, ${ms.toFixed(0)} ms in the worker${voices.report && `, ${voices.report}`}`;
}

// ── the musical report ─────────────────────────────────────────────────────

const LOW = /bass|sub|drive/;
const LEAD = /lead|solo|flute|box|vibes|melody|thin|soft/;

/** Share of strong-beat melody notes that are in the chord they land on. */
function report(song: Song): void {
  const sounding = (notes: Note[], at: number) => notes.filter((n) => n.at <= at && n.at + n.len > at);
  for (const [name, s] of Object.entries(song.sections)) {
    const c = compile(song, s);
    const lead = c.notes.filter((n) => LEAD.test(n.track));
    const low = c.notes.filter((n) => LOW.test(n.track));
    const chordAt = (at: number) => c.harmony.filter((h) => h.at <= at).pop()!;
    let strong = 0;
    let fits = 0;
    const off: string[] = [];
    for (const n of lead) {
      if (n.at % (song.beat * 2)) continue;
      strong++;
      const h = chordAt(n.at);
      if ([...h.notes, h.bass].some((t) => (t - n.n) % 12 === 0)) fits++;
      else off.push(`bar ${Math.floor(n.at / song.steps) + 1} ${n.n} over ${h.name}`);
    }
    // a semitone (or its octaves, not a major seventh above) between two
    // voices that stay together for a beat or more
    let clashes = 0;
    const where: string[] = [];
    const held = c.notes.filter((n) => !song.tracks[n.track].drum && n.len >= song.beat);
    for (const a of held)
      for (const b of held) {
        if (a.n >= b.n || (b.n - a.n) % 12 !== 1) continue;
        const from = Math.max(a.at, b.at);
        const to = Math.min(a.at + a.len, b.at + b.len);
        if (to - from >= song.beat) {
          clashes++;
          where.push(`bar ${Math.floor(from / song.steps) + 1} ${a.track} ${a.n} ${b.track} ${b.n}`);
        }
      }
    // parallel fifths and octaves between bass and melody on successive beats
    let parallels = 0;
    for (let at = 0; at + song.beat < c.steps; at += song.beat) {
      const [l1, l2] = [at, at + song.beat].map((t) => sounding(lead, t)[0]?.n);
      const [b1, b2] = [at, at + song.beat].map((t) => sounding(low, t)[0]?.n);
      if (l1 === undefined || l2 === undefined || b1 === undefined || b2 === undefined) continue;
      if (l1 !== l2 && b1 !== b2 && (l1 - b1) % 12 === (l2 - b2) % 12 && [0, 7].includes((l1 - b1) % 12) && l2 - l1 === b2 - b1) parallels++;
    }
    const range = lead.length ? `${Math.min(...lead.map((n) => n.n))} to ${Math.max(...lead.map((n) => n.n))}` : "none";
    console.log(
      `  ${name.padEnd(9)} ${String(s.bars).padStart(2)} bars, ${String(c.notes.length).padStart(4)} notes, strong beats in chord ${fits}/${strong}, lead ${range}, parallels ${parallels}, semitone rubs ${clashes}`,
    );
    for (const o of [...off, ...where].slice(0, 8)) console.log(`      ${o}`);
  }
  const main = song.states.main.play;
  const bars = main.reduce((n, s) => n + song.sections[s].bars, 0);
  const prints = new Map<string, number>();
  for (const s of main) {
    const c = compile(song, song.sections[s]);
    for (let b = 0; b < song.sections[s].bars; b++) {
      const key = c.notes
        .filter((n) => Math.floor(n.at / song.steps) === b)
        .map((n) => `${n.track}${n.at % song.steps}.${n.n}.${n.len}`)
        .join();
      prints.set(key, (prints.get(key) ?? 0) + 1);
    }
  }
  const secs = main.reduce((t, s) => t + (song.sections[s].bars * song.steps * 60) / (song.sections[s].bpm ?? song.bpm) / song.beat, 0);
  console.log(`  main: ${bars} bars, ${prints.size} of them different, ${secs.toFixed(0)} s before it repeats`);
}

async function main(): Promise<void> {
  for (const id of ids) {
    if (only && id !== only) continue;
    const song = ((await import(`../src/audio/music/${id}.ts`)) as { default: Song }).default;
    const palette = ((await import(`../src/audio/palettes/${id}.ts`)) as { default: Palette }).default;
    const before = failures;
    const bars = checkSong(id, song);
    for (const name of SFX_NAMES) checkEffect(`${id} ${name}`, palette[name] ?? DEFAULTS[name]);
    for (const [name, def] of Object.entries(palette)) {
      if (!(SFX_NAMES as readonly string[]).includes(name.split(":")[0])) fail(id, `palette names unknown effect ${name}`);
      checkEffect(`${id} ${name}`, def);
    }
    const samples = failures === before ? checkSamples(id, song, palette) : "samples not checked";
    console.log(
      `${failures === before ? "ok  " : "FAIL"} ${id.padEnd(12)} "${song.title}": ${bars} bars of main music, ${Object.keys(palette).length} effects of its own, ${samples}`,
    );
    if (only && failures === before) report(song);
  }
  // the band's manners do not depend on the song, so one without voices will do
  if (!only && !failures) {
    const { default: song } = await import("../src/audio/music/moondial");
    const { default: palette } = await import("../src/audio/palettes/moondial");
    const faults = checkBand(song, palette, (s) => [...prepare(new AudioEngine().use({ song: s, palette }))]);
    for (const f of faults) fail("moondial", f);
    if (!faults.length) console.log("ok   notes played by the ball: between states, under stingers, tilted, flooded and with the music off");
  }
  if (failures) {
    console.log(`\n${failures} problem(s)`);
    process.exit(1);
  }
  console.log("\nAll songs and palettes check out.");
}

void main();
