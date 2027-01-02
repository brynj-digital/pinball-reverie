/**
 * Renders a table's music and effects to WAV files through the game's own
 * audio engine, offline and faster than real time, and measures them: loudness
 * (ITU-R BS.1770), true peak, tone balance, width, offset, silence and clicks.
 * Nobody has to trust their speakers, or have any.
 *
 *   npm run render-audio <table> [outDir] [part ...]
 *
 * Parts: states, full (main with every layer in), stings, effects, tour, reel
 * (every effect this table can make, one after another, with a list), mix,
 * stress (everything at once, both volumes at the top), notes (a minute of
 * shots playing the song's voices, then a tune played back; songs with voices
 * only), or the name of one state (default: all). Needs
 * Playwright's Chromium (`npx playwright install chromium`, or point
 * CHROMIUM at a browser already installed).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { createServer } from "vite";
import { DEFAULTS, SFX_NAMES, type Palette, type SfxDef, type SfxName } from "../src/audio/sfx";
import { MUSIC_STATES, STINGERS, type NoteCall, type Song, type TuneNote } from "../src/audio/notation";
import { TABLE_SPECS, type TableId } from "../src/table/specs";
import { playedTune, randomPlay, scalePlay } from "./band-check";

const RATE = 48000;
const [table = "moondial", outDir = join(tmpdir(), "pinball-audio"), ...parts] = process.argv.slice(2);
const wanted = (...names: string[]) => parts.length === 0 || names.some((n) => parts.includes(n));
mkdirSync(outDir, { recursive: true });
const { default: song } = (await import(`../src/audio/music/${table}.ts`)) as { default: Song };
/** States with music of their own; the rest borrow another's. */
const STATES = MUSIC_STATES.filter((s) => song.states[s]);

/** Main from its first bar to its last, in seconds. */
const LOOP = Math.ceil(
  song.states.main.play.reduce((t, name) => {
    const { bars, bpm } = song.sections[name];
    return t + (bars * song.steps * 60) / (bpm ?? song.bpm) / song.beat;
  }, 0),
);

/** What to do and when; times in seconds. */
interface Cue {
  at: number;
  do: "state" | "sting" | "sfx" | "roll" | "intensity" | "note" | "perform";
  name?: string;
  x?: number;
  v?: number;
  id?: string;
  metal?: boolean;
  note?: NoteCall;
  tune?: TuneNote[];
}

// ── measuring ──────────────────────────────────────────────────────────────

type Stereo = [Float32Array, Float32Array];

function biquad(x: Float32Array, b: number[], a: number[]): Float32Array {
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = v;
    y[i] = v;
  }
  return y;
}
const weigh = (x: Float32Array) =>
  biquad(
    biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]),
    [1, -2, 1],
    [1, -1.99004745483398, 0.99007225036621],
  );
const db = (power: number) => 10 * Math.log10(Math.max(power, 1e-12));

/** Integrated loudness with both gates; short sounds use their loudest 400 ms. */
function loudness([l, r]: Stereo): { lufs: number; momentary: number } {
  const [kl, kr] = [weigh(l), weigh(r)];
  const size = Math.round(0.4 * RATE);
  const hop = Math.round(0.1 * RATE);
  const blocks: number[] = [];
  for (let at = 0; at + size <= Math.max(l.length, size); at += hop) {
    let p = 0;
    for (let i = at; i < Math.min(at + size, l.length); i++) p += kl[i] * kl[i] + kr[i] * kr[i];
    blocks.push(p / size);
  }
  const mean = (b: number[]) => b.reduce((a, v) => a + v, 0) / Math.max(1, b.length);
  const loud = blocks.filter((p) => db(p) - 0.691 > -70);
  const gate = mean(loud) * 0.1;
  return { lufs: db(mean(loud.filter((p) => p > gate))) - 0.691, momentary: db(Math.max(...blocks)) - 0.691 };
}

/** Peak between samples: four times oversampled near every loud sample. */
function truePeak(ch: Stereo): number {
  let best = 0;
  for (const x of ch) for (const v of x) best = Math.max(best, Math.abs(v));
  const floor = best * 0.7;
  const taps = 12;
  for (const x of ch)
    for (let i = taps; i < x.length - taps; i++) {
      if (Math.abs(x[i]) < floor) continue;
      for (const f of [0.25, 0.5, 0.75]) {
        let s = 0;
        for (let k = -taps + 1; k <= taps; k++) {
          const t = f - k;
          s += x[i + k] * (Math.sin(Math.PI * t) / (Math.PI * t)) * (0.5 + 0.5 * Math.cos((Math.PI * t) / taps));
        }
        best = Math.max(best, Math.abs(s));
      }
    }
  return 20 * Math.log10(Math.max(best, 1e-6));
}

function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < len / 2; k++) {
        const [c, s] = [Math.cos(a * k), Math.sin(a * k)];
        const p = i + k;
        const q = p + len / 2;
        const tr = re[q] * c - im[q] * s;
        const ti = re[q] * s + im[q] * c;
        re[q] = re[p] - tr;
        im[q] = im[p] - ti;
        re[p] += tr;
        im[p] += ti;
      }
  }
}

/** Share of the power in six bands (dB below the total), and the range a full
 * mix of this kind sits in. */
const BANDS: [name: string, lo: number, hi: number, from: number, to: number][] = [
  ["sub", 25, 80, -12, -3],
  ["bass", 80, 250, -9, -2],
  ["low mid", 250, 800, -11, -4],
  ["mid", 800, 2500, -17, -8],
  ["high", 2500, 7000, -26, -13],
  ["air", 7000, 16000, -36, -18],
];
function balance([l, r]: Stereo): number[] {
  const n = 8192;
  const sums = BANDS.map(() => 0);
  const hop = Math.max(n, Math.floor(l.length / 160));
  for (let at = 0; at + n <= l.length; at += hop) {
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = (l[at + i] + r[at + i]) * 0.5 * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    fft(re, im);
    for (let k = 1; k < n / 2; k++) {
      const f = (k * RATE) / n;
      const b = BANDS.findIndex(([, lo, hi]) => f >= lo && f < hi);
      if (b >= 0) sums[b] += re[k] * re[k] + im[k] * im[k];
    }
  }
  const total = sums.reduce((a, v) => a + v, 0) || 1;
  return sums.map((v) => db(v / total));
}

interface Report {
  lufs: number;
  momentary: number;
  peak: number;
  width: number;
  offset: number;
  gap: number;
  tail: number;
  bands: number[];
}
function measure(ch: Stereo): Report {
  const [l, r] = ch;
  let mid = 0, side = 0, sum = 0, quiet = 0, gap = 0;
  for (let i = 0; i < l.length; i++) {
    mid += (l[i] + r[i]) ** 2;
    side += (l[i] - r[i]) ** 2;
    sum += l[i] + r[i];
    quiet = Math.abs(l[i]) + Math.abs(r[i]) < 0.001 ? quiet + 1 : 0;
    gap = Math.max(gap, quiet);
  }
  return {
    ...loudness(ch),
    peak: truePeak(ch),
    width: db(side / Math.max(mid, 1e-9)),
    offset: Math.abs(sum / (2 * l.length)),
    gap: gap / RATE,
    tail: Math.max(Math.abs(l[l.length - 1]), Math.abs(r[r.length - 1])),
    bands: balance(ch),
  };
}

function wav([l, r]: Stereo): Buffer {
  const b = Buffer.alloc(44 + l.length * 4);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + l.length * 4, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 4, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(l.length * 4, 40);
  const put = (v: number, at: number) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), at);
  for (let i = 0; i < l.length; i++) {
    put(l[i], 44 + i * 4);
    put(r[i], 46 + i * 4);
  }
  return b;
}

// ── rendering (in the browser, on an offline context) ──────────────────────

async function play(page: Page, cues: Cue[], secs: number, volumes = [0.5, 0.25]): Promise<Stereo> {
  await page.evaluate(
    async ({ table, cues, secs, rate, volumes }) => {
      const load = (path: string) => import(/* @vite-ignore */ path);
      const { AudioEngine } = (await load("/src/audio/AudioEngine.ts")) as typeof import("../src/audio/AudioEngine");
      const { loadSound } = (await load("/src/audio/Sound.ts")) as typeof import("../src/audio/Sound");
      const { prepare } = (await load("/src/audio/prepare.ts")) as typeof import("../src/audio/prepare");
      class Offline extends AudioEngine {
        clock = 0;
        protected listen(): void {}
        protected now(): number {
          return this.clock;
        }
        protected running(): boolean {
          return true;
        }
        protected runClock(): void {}
        protected fault(what: string, e: unknown): void {
          throw new Error(`${what}: ${e}`);
        }
        open(ctx: BaseAudioContext): void {
          this.attach(ctx);
        }
      }
      const ctx = new OfflineAudioContext(2, Math.round(secs * rate), rate);
      const engine = new Offline();
      engine.setVolumes(volumes[0], volumes[1]);
      for (const p of prepare(engine.use(await loadSound(table as never)))) engine.take(p);
      engine.take(null);
      engine.open(ctx);
      let state = "";
      let intensity = 0;
      const logic = { musicState: () => state as never, intensity: () => intensity, awake: () => intensity > 0 };
      let [speed, metal] = [0, false];
      const queue = [...cues];
      let t = 0;
      const frame = () => {
        engine.clock = t;
        while (queue.length && queue[0].at <= t) {
          const c = queue.shift()!;
          if (c.do === "state") state = c.name!;
          else if (c.do === "sting") (engine as unknown as { music: { sting(n: string, t: number): void } }).music.sting(c.name!, t);
          else if (c.do === "sfx") engine.sfx(c.name as never, { x: c.x, v: c.v, id: c.id });
          else if (c.do === "note") engine.note(c.note!);
          else if (c.do === "perform") engine.perform(c.tune!, c.name!);
          else if (c.do === "roll") [speed, metal] = [c.v ?? 0, c.metal ?? false];
          else intensity = c.v ?? 0;
        }
        const phase = ({ attract: "attract", over: "gameOver", initials: "initials" } as Record<string, string>)[state] ?? "play";
        if (state) engine.update(phase, state !== "ready", false, false, logic);
        engine.roll(speed, metal);
        engine.pump();
        t += 1 / 60;
      };
      // hand the notes over a little at a time, as the game does
      const slice = 0.1;
      for (let at = 0; at < secs - slice; at += slice) {
        const until = at + 2 * slice;
        const go = () => {
          while (t < until) frame();
        };
        if (at === 0) go();
        else
          void ctx.suspend(at).then(() => {
            go();
            return ctx.resume();
          });
      }
      const buffer = await ctx.startRendering();
      (window as unknown as { out: Float32Array[] }).out = [0, 1].map((c) => buffer.getChannelData(c));
    },
    { table, cues, secs, rate: RATE, volumes },
  );
  const out: Float32Array[] = [];
  for (let c = 0; c < 2; c++) {
    const size = 1 << 20;
    const total = Math.round(secs * RATE);
    const data = new Float32Array(total);
    for (let at = 0; at < total; at += size) {
      const text = await page.evaluate(
        ([c, at, size]) => {
          const part = (window as unknown as { out: Float32Array[] }).out[c].slice(at, at + size);
          const bytes = new Uint8Array(part.buffer);
          let s = "";
          for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
          return btoa(s);
        },
        [c, at, size],
      );
      const raw = Buffer.from(text, "base64");
      data.set(new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), at);
    }
    out.push(data);
  }
  return out as Stereo;
}

const f1 = (v: number) => (Number.isFinite(v) ? v.toFixed(1) : "-inf").padStart(6);
const head = `${"".padEnd(18)}  LUFS   peak  width  gap s  ${BANDS.map(([n]) => n.padStart(7)).join(" ")}`;
/** Sparse by design, so the balance of a full mix is not asked of them. */
const SPARSE = ["attract", "ready", "over"];
function line(name: string, m: Report, full: boolean): void {
  const judged = full && !SPARSE.includes(name);
  const bands = m.bands.map((v, i) => {
    const [, , , from, to] = BANDS[i];
    return `${f1(v)}${judged && v < from ? "-" : judged && v > to ? "+" : " "}`;
  });
  const faults = [
    m.peak > -0.3 ? "CLIPS" : "",
    m.offset > 0.005 ? "OFFSET" : "",
    m.tail > 0.02 && !full ? "CUT OFF" : "",
  ].filter(Boolean);
  console.log(
    `${name.padEnd(18)}${f1(full ? m.lufs : m.momentary)} ${f1(m.peak)} ${f1(m.width)} ${m.gap.toFixed(2).padStart(6)}  ${bands.join(" ")} ${faults.join(" ")}`,
  );
}

const server = await createServer({ server: { port: 0 }, logLevel: "warn" });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
  page.on("pageerror", (e) => console.log("page error", String(e).slice(0, 300)));
  await page.addInitScript(() => {
    // tsx names functions through a helper the page does not have
    (globalThis as unknown as { __name: unknown }).__name ||= (fn: unknown) => fn;
  });
  await page.route("**/blank.html", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" }));
  await page.goto(`${server.resolvedUrls!.local[0]}blank.html`);

  const render = async (name: string, cues: Cue[], secs: number, full: boolean, volumes?: number[]) => {
    const out = await play(page, cues, secs, volumes);
    writeFileSync(join(outDir, `${table}-${name}.wav`), wav(out));
    line(name, measure(out), full);
  };

  console.log(head);
  for (const s of STATES)
    if (wanted("states", s)) {
      const secs = s === "main" ? LOOP : s === "attract" ? 36 : s === "over" ? 14 : 34;
      await render(s, [{ at: 0, do: "state", name: s }], secs, true);
    }
  if (wanted("full")) await render("main-full", [{ at: 0, do: "intensity", v: 1 }, { at: 0, do: "state", name: "main" }], LOOP, true);
  if (wanted("stings")) for (const s of STINGERS.filter((s) => song.stings[s])) await render(`sting-${s}`, [{ at: 0.1, do: "sting", name: s }], 7, false);
  if (wanted("effects")) for (const s of SFX_NAMES) await render(`fx-${s}`, [{ at: 0.1, do: "sfx", name: s, v: 1 }], 5, false, [0.5, 0]);
  if (wanted("tour")) {
    const order = STATES.filter((s) => ["ready", "main", "mode", "multiball", "wizard"].includes(s));
    const each = 60 / order.length;
    await render("states", order.map((name, i) => ({ at: i * each, do: "state", name })), 62, true);
  }
  if (wanted("reel")) {
    const { cues, list, secs } = await reel();
    await render("sfx", cues, secs, true);
    writeFileSync(join(outDir, `${table}-sfx.txt`), list.join("\n") + "\n");
  }
  if (wanted("mix")) await render("mix", playThrough(), 40, true);
  if (wanted("notes") && song.voices) await render("notes", shots(song.voices), 90, true);
  if (wanted("stress")) {
    const cues: Cue[] = [{ at: 0, do: "state", name: "wizard" }, { at: 0, do: "roll", v: 3 }];
    const loud = ["bumper", "jackpot", "sling", "flipperHit", "superJackpot", "drain", "multiballStart", "tilt"];
    for (let k = 0; k < 110; k++) cues.push({ at: 1 + k * 0.08, do: "sfx", name: loud[(k * 5) % 8], v: 1, x: (k % 7) / 12 });
    await render("stress", cues, 11, true, [1, 1]);
  }
} finally {
  await browser.close();
  await server.close();
}

/** Forty seconds of a made-up ball: a launch, some rallying, a jackpot. */
function playThrough(): Cue[] {
  const fx = (at: number, name: string, x: number, v = 0.7, id?: string): Cue => ({ at, do: "sfx", name, x, v, id });
  const cues: Cue[] = [
    { at: 0, do: "state", name: "ready" },
    fx(1.2, "plungerPull", 0.55),
    fx(2, "launch", 0.55, 1),
    { at: 2, do: "state", name: "main" },
    { at: 2, do: "roll", v: 2.4 },
    fx(2.7, "wall", 0.4, 0.5),
    fx(3, "letter", 0.2),
    { at: 3.2, do: "roll", v: 1 },
    fx(20.1, "rampEnter", 0.15),
    { at: 20.1, do: "roll", v: 1.6, metal: true },
    fx(21.6, "rampComplete", 0.45),
    { at: 21.6, do: "roll", v: 1 },
    fx(24, "scoop", 0.1, 1, "telescope"),
    { at: 24, do: "roll", v: 0 },
    fx(24.1, "award", 0.1),
    fx(25.6, "kickout", 0.1),
    { at: 25.6, do: "roll", v: 1.5 },
    fx(28, "wizardStart", 0.3),
    { at: 28, do: "state", name: "wizard" },
    fx(31, "combo", 0.3),
    fx(33, "jackpot", 0.3),
    fx(36.5, "drain", 0.27),
    { at: 36.5, do: "roll", v: 0 },
    { at: 37.2, do: "state", name: "ready" },
    fx(37.2, "ballLost", 0.27),
  ];
  // rallies: bumpers, slings, a spinner, flippers under them
  for (let t = 4, k = 0; t < 36; t += 0.31 + ((k * 7) % 5) * 0.11, k++) {
    if (Math.abs(t - 24.8) < 1.1 || Math.abs(t - 33.4) < 0.5) continue;
    const name = ["bumper", "bumper", "flipperUp", "sling", "flipperHit", "wall", "bumper", "dropTarget", "rollover"][(k * 5) % 9];
    cues.push(fx(t, name, 0.08 + ((k * 11) % 17) / 40, 0.35 + ((k * 3) % 7) / 10, String(1 + (k % 3))));
    if (name === "flipperHit") cues.push(fx(t + 0.12, "flipperDown", 0.2));
  }
  for (let i = 0; i < 14; i++) cues.push(fx(15 + i * (0.06 + i * 0.006), "spinnerTick", 0.12));
  return cues.sort((a, b) => a.at - b.at);
}

/** A minute of shots that play notes: half of it at random, half up and down
 * the scale. Then the next state begins, and a tune is played back over it. */
function shots(voices: NonNullable<Song["voices"]>): Cue[] {
  const hits = [...randomPlay(song, 30), ...scalePlay(song, 29).map((h) => ({ ...h, at: h.at + 30 }))];
  const next = (["multiball", "wizard", "mode"] as const).find((s) => song.states[s]) ?? "main";
  const best = Object.keys(voices).find((v) => voices[v].rests) ?? Object.keys(voices)[0];
  return [
    { at: 0, do: "state", name: "main" },
    ...hits.map(({ at, ...note }): Cue => ({ at, do: "note", note })),
    { at: 60, do: "perform", name: best, tune: playedTune(song) },
    { at: 60, do: "state", name: next },
  ];
}

/** Every effect the table can make, in the order of SFX_NAMES, each left room
 * to finish. Parts of the table with a sound of their own get a turn each. */
async function reel(): Promise<{ cues: Cue[]; list: string[]; secs: number }> {
  const { default: palette } = (await import(`../src/audio/palettes/${table}.ts`)) as { default: Palette };
  const logic = readFileSync(new URL(`../src/game/${table}.ts`, import.meta.url), "utf8");
  const g = TABLE_SPECS[table as TableId].geometry;
  // what the machine itself makes needs the part that makes it; the rest is
  // made only if the rules ask for it by name
  const parts: Partial<Record<SfxName, unknown>> = {
    bumper: g.bumpers.length, tunnel: g.subways.length, kickback: g.kickers.some((k) => k.holdS <= 0.3),
    lift: g.lifts?.length, magnet: g.magnets?.length, magnetFling: g.magnets?.length, diverter: g.diverters?.length,
    disc: g.discs?.length, lock: logic.includes("lockBall"), flipper: false, target: false,
  };
  const machine: SfxName[] = [
    "flipperUp", "flipperDown", "flipperHit", "plungerPull", "launch", "serve", "nudge", "sling", "dropTarget", "bankReset",
    "spinnerTick", "rollover", "wall", "rail", "scoop", "kickout", "rampEnter", "drain", "saved", "ballLost", "start", "gameOver",
    "knocker", "tilt", "warning", "letter", "bank", "bonusTick", "modeEnd", "tick", "initialsTick", "initialsConfirm", "menuMove", "menuConfirm",
  ];
  const lasts = (def: SfxDef): number => {
    const phrase = def.sting && song.stings[def.sting];
    const { bars, bpm } = phrase ? song.sections[phrase] : { bars: 0, bpm: 1 };
    const own = Math.max(0, ...def.play.map((l) => (l.at ?? 0) + (l.d ?? 0.45)));
    return Math.max(own + (def.rev ? 0.4 : 0.1), (bars * song.steps * 60) / (bpm ?? song.bpm) / song.beat);
  };
  const cues: Cue[] = [];
  const list: string[] = [];
  let at = 0.2;
  for (const name of SFX_NAMES) {
    if (!(name in parts ? parts[name] : machine.includes(name) || logic.includes(`"${name}"`))) continue;
    const ids = Object.keys(palette).filter((k) => k.startsWith(`${name}:`));
    for (const key of ids.length ? ids : [name]) {
      const id = key.split(":")[1];
      const times = name === "spinnerTick" ? 12 : 1;
      for (let k = 0; k < times; k++) cues.push({ at: at + k * (0.06 + k * 0.006), do: "sfx", name, id, v: 0.9 });
      list.push(`${at.toFixed(1).padStart(5)} s  ${key}`);
      at += (times > 1 ? 1.2 : 0) + lasts(palette[key as SfxName] ?? DEFAULTS[name]!) + 0.3;
    }
  }
  return { cues, list, secs: Math.ceil(at + 1) };
}
