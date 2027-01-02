import { Vec2 } from "planck";
import { EventBus } from "../../src/core/EventBus";
import { FIXED_DT } from "../../src/core/PhysicsWorld";
import { arrange, asItTurns, twice, type Pin, type Section } from "../../src/game/arrange";
import { OrchestrionLogic } from "../../src/game/orchestrion";
import { Scoring } from "../../src/game/Scoring";
import type { TableLogicCtx } from "../../src/game/TableLogic";
import type { NoteCall, TuneNote } from "../../src/audio/notation";
import { MessageScene } from "../../src/render/dmd/DmdScene";
import { STYLE, widthOf } from "../../src/render/dmd/Dots";
import type { SceneText } from "../../src/render/dmd/book";
import rules from "../../design/tables/orchestrion/rules.json";
import { buildRig as buildTable, check } from "../suite";

const SECTIONS = ["pipes", "bells", "drums", "keys", "reeds"] as const;
const FIVE = [0, 1, 2, 4, 5];
const BEAT_S = rules.barrel.turnS / 16;

/** What the tests reach for inside the rules. */
type Insides = Pick<OrchestrionLogic, keyof OrchestrionLogic> & {
  now: number; pins: Pin[]; notes: TuneNote[]; voice: string; freshPins: number; wind: number; forte: boolean; sprung: boolean; bend: number;
  awakeNow: Set<Section>; letters: Set<string>; kettleHits: number; runs: number; stops: number; pedalLit: boolean;
  skillPipe: number; skillLive: boolean; rung: number; keepTimeLit: boolean; parked: string[]; berthed: Set<string>;
  mode: string | null; recitals: number; tuttis: number; sheet: (TuneNote & { pin: number })[]; sheetAt: number; owing: Set<Section>;
  holding: boolean; beatZero: number; taps: (boolean | null)[]; played: number; soloUntil: number; heldUntil: number;
};

/** What a game, or a ball, must not pass on to the next. */
const KEPT = [
  "pins", "notes", "oldest", "freshPins", "voice", "wind", "forte", "sprung", "bend", "awakeNow", "letters", "kettleHits", "runs", "stops",
  "pedalLit", "skillPipe", "skillLive", "skillSpent", "rung", "keepTimeLit", "parked", "berthed", "holding", "mode", "recitals", "tuttis",
  "sheet", "owing", "trips", "whole",
];
const plain = (_: string, v: unknown): unknown =>
  v instanceof Set ? [...v] : v instanceof Map ? [...v] : typeof v === "number" && !Number.isFinite(v) ? String(v) : v;
const pictureOf = (logic: Insides, keys?: string[]): string =>
  JSON.stringify(Object.fromEntries(Object.entries(logic).filter(([k]) => k !== "ctx" && (!keys || keys.includes(k)))), plain);

/** The rules by themselves, with the machine Game would give them, a band that
 * can be left out, and a record of everything they ask for. */
function onPaper({ band = false }: { band?: boolean } = {}) {
  /** Balls caught by a stop and not yet parked: Game does that after the step. */
  const parking: (() => void)[] = [];
  const bus = new EventBus();
  const scoring = new Scoring(bus, rules);
  const said: { key: string; text: SceneText }[] = [];
  const notes: NoteCall[] = [];
  const tunes: { tune: readonly TuneNote[]; voice: string }[] = [];
  const labels: string[] = [];
  const asked = { live: 1, added: 0, held: false, locked: [] as { id: string; x: number }[], openedWith: [] as string[] };
  const music = { beat: undefined as number | undefined, at: undefined as number | undefined };
  let logic!: Insides;
  const ctx: TableLogicCtx = {
    bus,
    scoring,
    sfx: () => {},
    shake: () => {},
    push: () => {},
    scene: (key, text = {}) => (said.push({ key, text }), new MessageScene([[""]])),
    holdScoop: (_id, open) => (asked.held = open),
    addBalls: (n) => ((asked.added += n), (asked.live += n)),
    liveBalls: () => asked.live,
    lockBall: (id, { x }) => {
      parking.push(() => {
        asked.locked.push({ id, x });
        if (asked.live > 1) asked.live--;
        else bus.emit("ballSpawn", {});
      });
      return true;
    },
    releaseLocks: (n = asked.locked.length) => {
      const out = asked.locked.splice(0, n);
      asked.openedWith.push(...out.map(({ id }) => logic.diverterBlade(id)));
      asked.live += out.length;
      return out.length;
    },
    ...(band && {
      note: (n: NoteCall) => void notes.push(n),
      perform: (tune: readonly TuneNote[], voice: string) => void tunes.push({ tune, voice }),
      beat: () => music.beat,
      tuneAt: () => music.at,
    }),
  };
  logic = new OrchestrionLogic(ctx) as unknown as Insides;
  bus.on("score", ({ label }) => labels.push(label));
  const p = {
    bus, scoring, said, notes, tunes, labels, asked, music, logic,
    run(seconds: number, each?: () => void): void {
      for (let t = 0; t < seconds - 1e-9; t += FIXED_DT) {
        parking.splice(0).forEach((park) => park());
        logic.update(FIXED_DT);
        each?.();
      }
    },
    serve: () => bus.emit("ballSpawn", {}),
    launch: () => (bus.emit("launch", {} as never), bus.emit("sensor", { kind: "lane", id: "over4" })),
    pipe: (n: number) => (bus.emit("sensor", { kind: "rollover", id: `${n}` }), logic.onRollover(`${n}`)),
    bell: (n: number) => bus.emit("hit", { kind: "target", id: `${n}` }),
    kettle: (n = 1) => bus.emit("hit", { kind: "bumper", id: `${n}` }),
    rib: (id = "ribl") => bus.emit("hit", { kind: "sling", id }),
    key: (n: number, ballId?: number) => bus.emit("sensor", { kind: "lane", id: `key${n}`, ballId }),
    keys(): void {
      for (let n = 1; n <= 8; n++) {
        p.key(n);
        p.run(0.07);
      }
    },
    /** Round the loop, over `tops` of the pipes. */
    loop(tops: number): void {
      bus.emit("sensor", { kind: "ramp-entry" });
      for (let n = 1; n <= tops; n++) {
        p.run(0.1);
        bus.emit("sensor", { kind: "lane", id: `over${n}` });
      }
    },
    /** A hole takes the ball, as the kicker would, and lets it go. */
    hole(id: string, wait = 2.1): void {
      logic.onCapture(id);
      p.run(wait);
    },
    /** One shot of this section. */
    shot(s: Section): void {
      if (s === "pipes") p.pipe(1);
      else if (s === "bells") p.bell(1);
      else if (s === "drums") p.kettle();
      else if (s === "keys") p.keys();
      else p.hole("swell2", 0.1);
    },
    pinAll(n: number): void {
      for (let i = 0; i < n; i++) p.pipe((i % 5) + 1);
    },
  };
  p.logic.resetGame();
  p.serve();
  p.run(0.1);
  return p;
}
type Paper = ReturnType<typeof onPaper>;

/** Everything THE PERFORMANCE waits for. */
function makeReady(p: Paper): void {
  for (const s of SECTIONS) p.logic.awakeNow.add(s);
  p.pinAll(16);
  p.logic.recitals = rules.performance.recitals;
  p.logic.tuttis = rules.performance.tuttis;
  p.run(0.1);
}

// ─────────────── the instrument ───────────────

function notesSuite(): void {
  const p = onPaper({ band: true });
  const heard = (what: () => void): string => {
    p.notes.length = 0;
    what();
    return p.notes.map((n) => `${n.voice} ${n.degree}`).join(", ");
  };
  const wrong: string[] = [];
  const place = (name: string, what: () => void, want: string): void => {
    const got = heard(what);
    if (got !== want) wrong.push(`${name}: ${got} for ${want}`);
  };
  p.launch();
  FIVE.forEach((d, i) => place(`pipe ${i + 1}`, () => p.pipe(i + 1), `pipes ${d}`));
  [7, 8, 9, 11, 12].forEach((d, i) => place(`bell ${i + 1}`, () => p.bell(i + 1), `bells ${d}`));
  [0, 4, 7].forEach((d, i) => place(`kettle ${i + 1}`, () => p.kettle(i + 1), `drums ${d}`));
  [[0, 2, 4], [2, 4, 7], [4, 7, 9]].forEach((c, i) => place(`stop ${i + 1}`, () => p.logic.onCapture(`swell${i + 1}`), c.map((d) => `reeds ${d}`).join(", ")));
  for (let n = 1; n <= 8; n++) place(`key ${n}`, () => (p.run(0.2), p.key(n)), `keys ${n - 1}`);
  [0, 1, 2, 4, 5, 7].forEach((d, i) => place(`crown ${i + 1}`, () => p.bus.emit("sensor", { kind: "lane", id: `over${i + 1}` }), `pipes ${d}`));
  place("governor", () => (p.bus.emit("spinnerTick", {}), p.bus.emit("spinnerTick", {})), "box 4, box 7");
  place("bellows", () => (p.rib("ribl"), p.rib("ribr")), "reeds 0, reeds 4");
  place("snare", () => p.bus.emit("hit", { kind: "sling", id: "snare" }), "");
  check("orchestrion: each place sounds its own note", wrong.length === 0, wrong.join("; "));

  const pinning = [...rules.notes.pipes, ...rules.notes.bells, ...rules.notes.stops];
  check("orchestrion: whatever makes a pin keeps to do re mi so la", pinning.every((d) => FIVE.includes(d % 7)));

  p.run(1);
  const quick = heard(p.keys);
  check("orchestrion: a quick run is thinned to what the music can carry, and ends on key 8",
    p.notes.length >= 4 && p.notes.length <= 6 && quick.startsWith("keys 0") && quick.endsWith("keys 7"), quick);
  p.scoring.muted = true;
  check("orchestrion: a tilted table is silent and writes nothing", heard(() => (p.pipe(1), p.bell(1), p.kettle(), p.keys(), p.hole("swell1"), p.hole("console"))) === "" && p.logic.pins.length === 13, `${p.logic.pins.length} pins`);
}

function barrelSuite(): void {
  const p = onPaper({ band: true });
  p.launch();
  p.pinAll(3);
  p.run(0.1);
  const quiet = p.tunes.every(({ tune }) => tune.length === 0);
  p.pipe(4);
  p.run(0.1);
  const first = p.tunes[p.tunes.length - 1].tune;
  check("orchestrion: the barrel plays from the fourth pin, and comes home from the start", quiet && first.length === 5 && first[4].step === 56 && first[4].degree % 7 === 0);
  p.pinAll(12);
  const before = p.logic.pins.map((x) => x.degree);
  p.bell(5);
  check("orchestrion: the seventeenth pin pushes out the first", p.logic.pins.length === 16 && p.logic.pins[0].degree === 12 && p.logic.pins.slice(1).every((x, i) => x.degree === before[i + 1]));
  p.hole("swell3");
  check("orchestrion: the last stop drawn is the voice of the tune", p.tunes[p.tunes.length - 1].voice === "bells");
  p.hole("swell1");
  const voice = p.tunes[p.tunes.length - 1].voice;
  p.tunes.length = 0;
  p.launch();
  p.run(0.05);
  check("orchestrion: the tune is asked for again when the music changes", voice === "pipes" && p.tunes.length === 1);

  // a young barrel is heard whole while nobody plays, and as it stands in play
  const q = onPaper({ band: true });
  q.launch();
  q.pinAll(5);
  q.run(0.1);
  q.logic.endBall();
  q.serve();
  q.run(0.1);
  const waiting = q.tunes[q.tunes.length - 1].tune.length;
  q.launch();
  q.run(0.1);
  check("orchestrion: before the plunge and after the game the tune is heard whole", waiting === 16 && q.tunes[q.tunes.length - 1].tune.length === 6, `${waiting} notes`);

  const tune = (...d: number[]): Pin[] => d.map((degree) => ({ degree, from: "pipes" }));
  const degrees = (pins: Pin[], how = {}): string => arrange(pins, how).map((n) => n.degree).join(" ");
  check("orchestrion: a wide leap changes octave and keeps its name", degrees(tune(0, 12, 0)) === "0 5 0" && degrees(tune(12, 0)) === "12 7", degrees(tune(0, 12, 0)));
  check("orchestrion: a third equal note steps aside", degrees(tune(4, 4, 4)) === "4 4 5");
  const whole = arrange(tune(0, 1, 2, 4, 5), { whole: true });
  check("orchestrion: a short barrel is filled from its finished bars", whole.length === 16 && whole[5].pin === 1 && whole[4].pin === 4, whole.map((n) => n.pin).join(" "));
  const sixteen = tune(4, 7, 5, 4, 2, 9, 8, 7, 0, 2, 4, 5, 11, 9, 8, 7);
  const two = twice(sixteen);
  check("orchestrion: for THE PERFORMANCE it goes round twice, first open and then home",
    two.length === 32 && two[15].degree % 7 === 4 && two[31].degree % 7 === 0 && two[16].step === 64);

  let seed = 7;
  const draw = (): number => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) >> 8;
  const all = [...rules.notes.pipes, ...rules.notes.bells];
  const faults = new Set<string>();
  for (let k = 0; k < 3000; k++) {
    const pins = tune(...Array.from({ length: 1 + (draw() % 16) }, () => all[draw() % all.length]));
    const was = JSON.stringify(pins);
    const made = arrange(pins, { whole: k % 2 === 0 });
    const d = made.map((n) => n.degree);
    if (was !== JSON.stringify(pins) || JSON.stringify(made) !== JSON.stringify(arrange(pins, { whole: k % 2 === 0 }))) faults.add("not pure");
    if (made.length !== (k % 2 ? pins.length : 16)) faults.add("a note lost");
    if (d.some((x, i) => i > 0 && Math.abs(x - d[i - 1]) > 7)) faults.add("a leap over an octave");
    if (d.some((x, i) => i > 1 && i < 15 && x === d[i - 1] && x === d[i - 2])) faults.add("three alike");
    if (d.some((x) => x < 0 || x > 12 || !FIVE.includes(x % 7))) faults.add("out of range");
    if (made.length === 16 && (d[15] % 7 !== 0 || ![1, 4].includes(d[7] % 7))) faults.add("a cadence missed");
    if (asItTurns(pins).some((n, i, t) => i > 0 && n.step <= t[i - 1].step)) faults.add("slots out of order");
  }
  check("orchestrion: 3,000 barrels of any notes all become tunes", faults.size === 0, [...faults].join(", "));
}

// ─────────────── wind, sections, small awards ───────────────

function windSuite(): void {
  const { leakPerS, kick, console: gift, start } = rules.wind;
  const p = onPaper();
  p.run(5);
  const inLane = p.logic.wind;
  p.launch();
  p.run(4);
  const leaked = inLane - p.logic.wind;
  check("orchestrion: the wind leaks in play and not in the lane", inLane === start && Math.abs(leaked - 4 * leakPerS) < 0.1, `${leaked.toFixed(1)} in 4 s`);
  const was = p.logic.wind;
  p.rib();
  p.hole("console");
  check("orchestrion: bellows and console give wind, and a held ball costs none", Math.abs(p.logic.wind - Math.min(100, was + kick + gift)) < leakPerS * 0.2 + 0.1);
  for (let i = 0; i < 9; i++) p.rib();
  check("orchestrion: the wind stops at 100", p.logic.wind === 100);

  const at = { shut: 0, sprung: 0, down: 0, open: 0 };
  while (p.logic.diverterBlade("swell1") === "open") p.run(FIXED_DT);
  at.shut = p.logic.wind;
  const keyDown = p.logic.diverterBlade("loosekey");
  while (p.logic.diverterBlade("loosekey") === "down") p.run(FIXED_DT);
  at.sprung = p.logic.wind;
  p.run(1.2);
  const sag = p.logic.musicBend();
  for (let i = 0; p.logic.diverterBlade("loosekey") === "sprung"; i++) { if (i % 20 === 0) p.logic.wind += 1; p.run(FIXED_DT); }
  at.down = p.logic.wind;
  for (let i = 0; p.logic.diverterBlade("swell1") === "shut"; i++) { if (i % 20 === 0) p.logic.wind += 1; p.run(FIXED_DT); }
  at.open = p.logic.wind;
  const near = (a: number, b: number) => Math.abs(a - b) < 1.1;
  check("orchestrion: the shutters stand open from 60 and shut under 50", near(at.open, 60) && near(at.shut, 50) && keyDown === "down", `${at.open.toFixed(1)}, ${at.shut.toFixed(1)}`);
  check("orchestrion: the loose key springs up under 20 and is down again at 30", near(at.sprung, 20) && near(at.down, 30), `${at.sprung.toFixed(1)}, ${at.down.toFixed(1)}`);
  check("orchestrion: out of breath, the music sags 35 cents", sag === -rules.wind.sagCents, `${sag}`);
  p.logic.wind = 5;
  p.run(0.1);
  p.logic.endBall();
  p.serve();
  p.run(0.1);
  check("orchestrion: a new ball starts with at least 70 and the key down", p.logic.wind === start && p.logic.diverterBlade("loosekey") === "down");
  const tuttiKeeps = onPaper();
  tuttiKeeps.launch();
  tuttiKeeps.logic.awakeNow.add("reeds");
  tuttiKeeps.logic.parked = ["swell1", "swell2"];
  tuttiKeeps.hole("console");
  const then = tuttiKeeps.logic.wind;
  tuttiKeeps.run(5);
  check("orchestrion: TUTTI costs no wind", tuttiKeeps.logic.mode === "tutti" && tuttiKeeps.logic.wind === then);
}

function sectionSuite(): void {
  /** How many of a shot it takes to wake the section, and what the next pays over the one before. */
  const wakes: [Section, number, (p: Paper, i: number) => void][] = [
    ["pipes", 5, (p, i) => p.pipe((i % 5) + 1)],
    ["bells", 5, (p, i) => { p.bell((i % 5) + 1); if (i % 5 === 4) p.bus.emit("bankComplete", {}); }],
    ["drums", rules.sections.kettleHits, (p) => p.kettle()],
    ["keys", rules.sections.runs, (p) => p.keys()],
    ["reeds", rules.sections.stops, (p) => p.hole("swell1", 0.1)],
  ];
  for (const [section, count, hit] of wakes) {
    const p = onPaper();
    p.launch();
    let took = 0;
    while (!p.logic.awake(section) && took < 50) hit(p, took++);
    const pay = p.labels.filter((l) => l.endsWith("AWAKE")).length;
    for (let i = 0; i < count * 2; i++) hit(p, i);
    const again = p.labels.filter((l) => l.endsWith("AWAKE")).length;
    check(`orchestrion: ${section} wake after ${count}, and once only`, took === count && pay === 1 && again === 1 && p.logic.intensity() === 0.2, `${took}`);
  }

  const p = onPaper();
  p.launch();
  p.pipe(1); // the lit pipe is out of the way
  const worth = (what: () => void): number => {
    const was = p.scoring.total;
    what();
    return p.scoring.total - was;
  };
  const shots: Record<Section, () => void> = { pipes: () => p.pipe(1), bells: () => p.bell(1), drums: () => p.kettle(), keys: p.keys, reeds: () => p.hole("swell1", 0.1) };
  const asleep = SECTIONS.map((s) => worth(shots[s]));
  for (const s of SECTIONS) p.logic.awakeNow.add(s);
  p.logic.stops = 0;
  const pin = rules.barrel.points;
  const awake = SECTIONS.map((s) => worth(() => { p.logic.parked = []; shots[s](); }));
  const fair = SECTIONS.every((s, i) => {
    const pins = s === "drums" || s === "keys" ? 0 : pin;
    return awake[i] - pins === 2 * (asleep[i] - pins);
  });
  check("orchestrion: a section that is awake pays double", fair, `${asleep.join(" ")} then ${awake.join(" ")}`);

  const m = onPaper();
  m.launch();
  m.pipe(1);
  m.pipe(3);
  m.logic.onFlipper("right");
  const right = [...m.logic.letters].sort().join("");
  m.logic.onFlipper("left");
  m.logic.onFlipper("left");
  const left = [...m.logic.letters].sort().join("");
  m.logic.endBall();
  m.serve();
  check("orchestrion: the flippers shift the letters, and a ball lost keeps them", right === "24" && left === "25" && m.logic.letters.size === 2, `${right} ${left}`);
  m.launch();
  for (let k = 0; k < 9; k++) for (let n = 1; n <= 5; n++) m.pipe(n);
  check("orchestrion: M-U-S-I-C raises the bonus to ×6 and no further", m.scoring.multiplier === rules.music.maxMultiplier);

  const run = onPaper();
  run.launch();
  for (const n of [1, 2, 3, 5, 6, 7, 8]) run.key(n);
  const skipped = run.logic.runs;
  for (const n of [1, 2, 3]) run.key(n);
  run.run(rules.keys.runGapS + 0.1);
  for (const n of [4, 5, 6, 7, 8]) run.key(n);
  const slow = run.logic.runs;
  run.keys();
  check("orchestrion: a full run is keys 1 to 8 in order and in one go", skipped === 0 && slow === 0 && run.logic.runs === 1);
}

function skillSuite(): void {
  const p = onPaper();
  const first = p.logic.skillPipe;
  p.logic.onFlipper("right");
  const right = p.logic.skillPipe;
  p.logic.onFlipper("left");
  p.logic.onFlipper("left");
  check("orchestrion: the first ball lights I, the widest to aim for, and the flippers move the light both ways",
    first === 3 && right === 4 && p.logic.skillPipe === 2 && p.logic.letters.size === 0);
  p.launch();
  p.logic.onFlipper("right"); // the ball is in the air
  p.pipe(4);
  p.pipe(4);
  check("orchestrion: THE FIRST NOTE pays for the lit pipe, once", p.labels.filter((l) => l === "THE FIRST NOTE").length === 1 && !p.logic.skillLive);
  p.serve(); // saved: the same ball again
  check("orchestrion: a ball that is saved gets no second try", !p.logic.skillLive);
  p.logic.endBall();
  p.serve();
  const relit = p.logic.skillLive;
  p.launch();
  p.pipe(((p.logic.skillPipe + 1) % 5) + 1);
  check("orchestrion: a new ball lights a pipe, and any other first hit puts it out", relit && !p.logic.skillLive && p.labels.filter((l) => l === "THE FIRST NOTE").length === 1);

  const loop = onPaper();
  loop.launch();
  loop.kettle();
  loop.loop(3);
  loop.bus.emit("sensor", { kind: "lane", id: "home" });
  const short = loop.labels.includes("DA CAPO") || loop.labels.includes("GLISSANDO");
  loop.launch();
  loop.loop(5);
  loop.run(0.3);
  loop.bus.emit("sensor", { kind: "lane", id: "home" });
  const won = loop.labels.filter((l) => l === "DA CAPO" || l === "GLISSANDO").join();
  check("orchestrion: four pipe tops from the loop are a GLISSANDO, and home by the lane is DA CAPO", !short && won === "GLISSANDO,DA CAPO", won);
  check("orchestrion: DA CAPO lights a pipe again", loop.logic.skillLive);
  loop.bus.emit("sensor", { kind: "lane", id: "home" });
  loop.launch();
  loop.bus.emit("sensor", { kind: "lane", id: "home" });
  check("orchestrion: a plunge past the same sensor is no DA CAPO", loop.labels.filter((l) => l === "DA CAPO").length === 1);

  const pedal = onPaper();
  pedal.launch();
  const lit = pedal.logic.kickerLit("pedal");
  pedal.hole("pedal", 0.3);
  const spent = !pedal.logic.kickerLit("pedal");
  pedal.logic.endBall();
  pedal.serve();
  const kept = !pedal.logic.kickerLit("pedal");
  pedal.launch();
  pedal.bus.emit("bankComplete", {});
  check("orchestrion: the pedal saves once, stays spent over a new ball, and the bells light it", lit && spent && kept && pedal.logic.kickerLit("pedal"));
}

// ─────────────── the console and its modes ───────────────

function consoleSuite(): void {
  const p = onPaper();
  p.launch();
  const was = p.scoring.total;
  for (let i = 0; i < 3; i++) p.hole("console");
  const ladder = p.scoring.total - was;
  check("orchestrion: three coins for the console pay 5, 10 and 15 thousand and light KEEP TIME", ladder === 30000 && p.logic.keepTimeLit, `${ladder}`);

  /** What the console starts when all of `ready` is waiting. */
  const starts = (ready: string[]): string | null => {
    const q = onPaper();
    q.launch();
    if (ready.includes("performance")) makeReady(q);
    if (ready.includes("recital")) q.pinAll(8);
    if (ready.includes("tutti")) q.logic.parked = ["swell1", "swell2"];
    q.logic.keepTimeLit = ready.includes("keepTime");
    q.logic.onCapture("console");
    return q.logic.mode;
  };
  const order = [["performance", "tutti", "recital", "keepTime"], ["tutti", "recital", "keepTime"], ["recital", "keepTime"], ["keepTime"], []].map(starts);
  check("orchestrion: the console starts the greatest thing that is ready", order.join() === "performance,tutti,recital,keepTime,", order.join());

  const few = onPaper();
  few.launch();
  few.pinAll(rules.recital.freshPins - 1);
  few.hole("console");
  const tooFew = few.logic.mode;
  few.pipe(1);
  few.hole("console");
  const first = few.logic.mode;
  few.run(40);
  few.pinAll(rules.recital.freshPins - 1);
  few.hole("console");
  const second = few.logic.mode;
  few.pipe(1);
  few.hole("console");
  check("orchestrion: a RECITAL wants its new pins, and as many again for the next", tooFew === null && first === "recital" && second === null && few.logic.mode === "recital");

  const trunk = onPaper();
  trunk.launch();
  trunk.logic.onCapture("console");
  let early = false;
  trunk.run(rules.console.holdS - 0.02, () => (early ||= trunk.logic.kickerLit("trunk")));
  trunk.run(0.05);
  const open = trunk.logic.kickerLit("trunk");
  trunk.logic.onCapture("trunk");
  check("orchestrion: the trunk waits until the console lets go, and takes one ball", !early && open && !trunk.logic.kickerLit("trunk"));
}

function modeSuite(): void {
  // each on one ball, with no band: started by its hole, ended by its clock
  const begin: Record<string, (p: Paper) => void> = {
    recital: (p) => p.pinAll(8),
    tutti: (p) => (p.logic.awakeNow.add("reeds"), (p.logic.parked = ["swell1", "swell2"])),
    keepTime: (p) => (p.logic.keepTimeLit = true),
    performance: makeReady,
  };
  const longest: Record<string, number> = { recital: 32, tutti: 30, keepTime: 8, performance: 44.9 };
  for (const [mode, prepare] of Object.entries(begin)) {
    const p = onPaper();
    p.launch();
    prepare(p);
    p.logic.onCapture("console");
    const started = p.logic.mode === mode;
    const state = p.logic.musicState();
    let t = 0;
    let drift = "";
    for (; p.logic.mode && t < 60; t += 0.25) {
      p.run(0.25);
      if (Math.abs(p.logic.now % 2 - 1) < 0.13) drift ||= gettersTouch(p.logic);
    }
    const wizard = mode === "performance";
    check(`orchestrion: ${mode} ends by itself on one ball without a sound`,
      started && state === (wizard ? "wizard" : mode === "tutti" ? "multiball" : "mode") && t <= longest[mode] + 0.5 && !p.asked.held && p.logic.musicState() === "main",
      `${t.toFixed(1)} s`);
    p.run(0.1);
    check(`orchestrion: looking at ${mode} changes nothing`, drift === "", drift);
    check(`orchestrion: ${mode} leaves the scores as they were and says what it paid`, p.scoring.eclipseFactor === 1 && p.said.some(({ key }) => key === "modeTotal"));

    const q = onPaper();
    q.launch();
    prepare(q);
    q.logic.onCapture("console");
    q.run(3);
    q.logic.endBall();
    check(`orchestrion: a lost ball ends ${mode} and lets go of the console`, q.logic.mode === null && !q.asked.held && q.scoring.eclipseFactor === 1);
  }

  const p = onPaper();
  p.launch();
  for (const n of [1, 2, 3, 4]) p.pipe(n);
  for (const n of [1, 2, 3, 4]) p.bell(n);
  p.hole("console", 2.5);
  const was = p.logic.pins.length;
  const order: number[] = [];
  const paid: number[] = [];
  for (let i = 0; i < 8; i++) {
    order.push(p.logic.sheetAt);
    const wanted = p.logic.pins[p.logic.sheet[p.logic.sheetAt].pin].from;
    const other = wanted === "pipes" ? p.kettle : () => p.pipe(1);
    other();
    if (p.logic.sheetAt !== order[i]) order.push(-1);
    const before = p.scoring.total;
    p.shot(wanted);
    paid.push(p.labels.includes("RECITAL") ? p.scoring.total - before : 0);
    p.labels.length = 0;
    p.run(0.3);
  }
  const rising = paid.every((x, i) => x >= rules.recital.step * Math.min(rules.recital.maxStep, i + 1) && x < rules.recital.step * Math.min(rules.recital.maxStep, i + 1) + 3000);
  check("orchestrion: THE RECITAL wants the tune note by note, and pays more for each", order.join() === "0,1,2,3,4,5,6,7" && rising, `${order.join()}: ${paid.join()}`);
  check("orchestrion: THE RECITAL writes nothing in the barrel", p.logic.pins.length === was);
  const at = p.logic.sheetAt;
  p.run(rules.recital.pinS + 0.1);
  check("orchestrion: a note nobody plays is passed over", p.logic.sheetAt === at + 1);
}

/** Ask everything Game asks every frame, and see whether it left a mark. */
function gettersTouch(logic: Insides): string {
  const was = pictureOf(logic);
  const random = Math.random;
  let drew = false;
  Math.random = () => ((drew = true), random());
  for (let i = 0; i < 2; i++) {
    logic.musicState(); logic.intensity(); logic.musicBend(); logic.modeRemaining();
    logic.dmdStatus(); logic.dmdMode(); logic.statusReport();
    for (const s of SECTIONS) logic.awake(s);
    for (const id of ["swell1", "swell2", "swell3", "console", "trunk", "pedal"]) logic.kickerLit(id);
    for (const id of ["loosekey", "swell1", "swell2", "swell3"]) logic.diverterBlade(id);
    for (const id of ["1", "2", "3", "4", "5"]) logic.laneLit(id);
    for (const id of ["skill1", "loop", "bells", "stop1", "console", "perform", "pedal", "loosekey", "comb", "bellows", "beatLeft"]) logic.lamp(id);
    for (const id of ["barrel", "pin-1", "bellows", "column", "swell-1", "player-pipes", "conductor", "gull", "loosekey"]) logic.part(id);
  }
  Math.random = random;
  return drew ? "drew a random number" : was === pictureOf(logic) ? "" : "the state moved";
}

function tuttiSuite(): void {
  const p = onPaper({ band: true });
  p.launch();
  p.hole("swell2");
  const before = p.asked.locked.length;
  p.hole("swell1", 0.1);
  const first = p.logic.diverterBlade("swell1") === "shut" && !p.logic.kickerLit("swell1") && p.logic.diverterBlade("swell2") === "open";
  p.launch();
  p.hole("swell3", 0.1);
  const where = p.asked.locked.map(({ id, x }) => `${id} ${x}`).join(", ");
  check("orchestrion: the stop that wakes the reeds keeps the ball behind its shutter, and so does the next", before === 0 && first && p.logic.awake("reeds") && where === "swell1 0.226, swell3 0.326", where);
  p.launch();
  p.hole("swell2", 0.1);
  const one = p.logic.mode === "tutti" && p.asked.openedWith.join() === "open" && p.asked.live === 2 && p.logic.diverterBlade("swell3") === "shut" && !p.logic.kickerLit("swell3");
  p.run(rules.multiball.doorS);
  check("orchestrion: the third stop starts TUTTI, and the shutters let the balls out one by one",
    one && p.asked.openedWith.join() === "open,open" && p.asked.live === 3 && p.asked.added === 0, `${p.asked.live} balls`);
  p.asked.live = 1; // two are lost at once
  p.run(0.1);
  const again = p.asked.live;
  p.run(rules.multiball.saveS - 0.3);
  p.asked.live = 2;
  p.run(0.1);
  const late = p.asked.live;
  p.run(0.2);
  p.asked.live = 2;
  p.run(0.1);
  check("orchestrion: a ball lost within seconds of the last shutter comes back, and later not", again === 3 && late === 3 && p.asked.live === 2, `${again}, ${late}, ${p.asked.live}`);
  p.labels.length = 0;
  for (const s of SECTIONS) { p.shot(s); p.shot(s); }
  const jackpots = p.labels.filter((l) => l.endsWith("JACKPOT"));
  check("orchestrion: TUTTI pays one jackpot a section, then FULL ORCHESTRA and all five again",
    new Set(jackpots).size === 5 && p.labels.filter((l) => l === "FULL ORCHESTRA").length === 1 && p.logic.owing.size >= 4, jackpots.join());
  check("orchestrion: TUTTI doubles the scores", p.scoring.eclipseFactor === 2);
  const parked = p.asked.locked.length;
  p.run(31);
  check("orchestrion: no ball is kept during TUTTI", parked === 0 && p.logic.parked.length === 0 && p.logic.mode === null);

  const two = onPaper();
  two.launch();
  two.logic.awakeNow.add("reeds");
  two.hole("swell1", 0.1);
  two.launch();
  two.hole("swell2", 0.1);
  two.launch();
  two.hole("console", 3);
  check("orchestrion: with two parked the console starts TUTTI too", two.logic.mode === "tutti" && two.asked.live === 3);

  const spare = onPaper();
  spare.launch();
  spare.logic.awakeNow.add("reeds");
  spare.hole("swell1", 0.1);
  spare.launch();
  makeReady(spare);
  spare.hole("console", 10);
  check("orchestrion: THE PERFORMANCE frees a parked ball and adds what is missing of three", spare.logic.mode === "performance" && spare.asked.locked.length === 0 && spare.asked.live === 3, `${spare.asked.live} balls`);
}

function keepTimeSuite(): void {
  const { countIn, beats, points, allPoints, windowS } = rules.keepTime;
  /** Play it with taps `late` seconds off each beat; `heard` gives it a band that is off the rules' own clock. */
  const play = (late: number | null, count = beats, heard = false) => {
    const p = onPaper({ band: heard });
    p.launch();
    p.run(0.3);
    p.logic.wind = 40;
    p.logic.keepTimeLit = true;
    const shift = 0.21;
    const beatAt = () => ((p.logic.now + shift) / BEAT_S) % 1;
    if (heard) p.music.beat = beatAt();
    p.logic.onCapture("console");
    const was = p.scoring.total;
    const due = late === null ? [] : Array.from({ length: count }, (_, k) => p.logic.beatZero + (countIn + k) * BEAT_S + late);
    const words = new Set<string>();
    p.run(rules.keepTime.durationS + 1, () => {
      const scene = p.said.find(({ key }) => key === "keepTime")?.text.live?.() as SceneText | undefined;
      if (scene) words.add(`${scene.caption} ${scene.sub}`);
      if (heard) p.music.beat = beatAt();
      if (due.length && p.logic.now >= due[0]) {
        due.shift();
        p.logic.onFlipper("left");
      }
    });
    const scenes = p.said.filter(({ key }) => key === "keepTime").length;
    return { paid: p.scoring.total - was, wind: p.logic.wind, mode: p.logic.mode, held: p.asked.held, scenes, words };
  };
  const perfect = play(0.05);
  check("orchestrion: KEEP TIME, eight on the beat", perfect.paid === beats * points + allPoints && perfect.wind > 90, `${perfect.paid}`);
  const band = play(-0.05, beats, true);
  check("orchestrion: KEEP TIME goes by the beat that is heard", band.paid === beats * points + allPoints, `${band.paid}`);
  const six = play(0.05, 6);
  check("orchestrion: six of eight fill the bellows", six.paid === 6 * points && six.wind > 90);
  const off = play(windowS + 0.05);
  check("orchestrion: a tap off the beat counts for nothing", off.paid === 0 && off.wind <= 40 + rules.wind.console, `${off.paid}`);
  check("orchestrion: KEEP TIME is one picture that counts along", six.scenes === 1 && six.words.has("1 2 3 TAP AFTER FOUR") && six.words.has(`TAP THE BEAT 6 GOOD OF ${beats}`), [...six.words].join("; "));
  const none = play(null);
  check("orchestrion: KEEP TIME lets go of the ball when nobody taps", none.paid === 0 && none.mode === null && !none.held);
}

function performanceSuite(): void {
  const p = onPaper({ band: true });
  p.launch();
  makeReady(p);
  p.logic.onCapture("console");
  p.run(0.1);
  const solo = p.tunes[p.tunes.length - 1];
  const held = p.asked.held;
  p.logic.onFlipper("left");
  p.run(0.5);
  p.logic.onFlipper("left");
  p.run(1);
  const still = p.asked.held;
  p.logic.onFlipper("right");
  p.logic.onFlipper("left");
  p.run(0.1);
  check("orchestrion: the solo plays the whole tune while the console holds the ball", held && solo.tune.length === 32);
  check("orchestrion: one flipper does not cut the solo short, both do", still && !p.asked.held && p.asked.live === 3 && p.logic.mode === "performance");
  const left = p.logic.dmdMode()!.left;
  check("orchestrion: a solo cut short costs no time", Math.abs(left - rules.performance.durationS) < 0.2, `${left.toFixed(1)} s`);

  p.notes.length = 0;
  p.labels.length = 0;
  const sheet = p.logic.sheet.map((n) => n.degree);
  const was = p.scoring.total;
  for (let i = 0; i < 16; i++) {
    p.shot(SECTIONS[i % 5]);
    p.run(0.1);
  }
  const sung = p.notes.filter((n) => n.v === 1).map((n) => n.degree);
  check("orchestrion: in THE PERFORMANCE any shot plays the next note of the tune", sung.join() === sheet.join() && new Set(p.notes.filter((n) => n.v === 1).map((n) => n.voice)).size === 5, `${sung.length} notes`);
  check("orchestrion: the sixteenth is THE LAST CHORD", p.labels.filter((l) => l === "THE LAST CHORD").length === 1 && p.scoring.total - was > 2 * rules.performance.lastChord);
  p.run(rules.performance.lastChordS + 0.2);
  check("orchestrion: after the last chord it is over, and the barrel keeps its pins", p.logic.mode === null && p.logic.pins.length === 16 && p.logic.awakeNow.size === 5);
  p.run(1);
  p.hole("console");
  check("orchestrion: the next PERFORMANCE has to be earned again", p.logic.mode !== "performance");

  const q = onPaper();
  q.launch();
  makeReady(q);
  q.logic.onCapture("console");
  let t = 0;
  for (; q.asked.held && t < 20; t += FIXED_DT) q.logic.update(FIXED_DT);
  check("orchestrion: the solo ends by the clock with no band to play it", Math.abs(t - rules.performance.soloS) < 0.05, `${t.toFixed(2)} s`);
}

function newGameSuite(): void {
  const fresh = pictureOf(onPaper().logic, KEPT);
  const p = onPaper();
  p.launch();
  makeReady(p);
  p.logic.parked = ["swell1"];
  p.logic.berthed.add("swell1");
  p.hole("swell3");
  p.pipe(3);
  for (let i = 0; i < 4; i++) { p.logic.parked = []; p.hole("console", 60); }
  p.hole("pedal");
  p.logic.keepTimeLit = true;
  p.logic.wind = 3;
  p.run(1);
  p.hole("console", 1);
  const inMode = p.logic.mode;
  p.logic.endBall();
  p.logic.resetGame();
  p.serve();
  p.run(0.1);
  const now = pictureOf(p.logic, KEPT);
  check("orchestrion: a new game starts like the first", inMode !== null && now === fresh, now === fresh ? "" : now);

  const q = onPaper();
  q.launch();
  q.pinAll(9);
  q.logic.awakeNow.add("drums");
  q.logic.keepTimeLit = true;
  q.logic.onCapture("console");
  q.run(2);
  q.logic.endBall();
  q.serve();
  check("orchestrion: a new ball keeps the tune, the sections and what the console owes",
    q.logic.pins.length === 9 && q.logic.awake("drums") && q.logic.keepTimeLit && q.logic.mode === null && q.logic.skillLive);
}

function wordSuite(): void {
  const said: { key: string; text: SceneText }[] = [];
  const faults = new Set<string>();
  const look = (p: Paper): void => {
    const status = p.logic.dmdStatus();
    if (!status) faults.add("nothing to shoot for");
    else if (status.length > 21) faults.add(`"${status}"`);
    const mode = p.logic.dmdMode();
    for (const line of [...p.logic.statusReport().flat(), mode?.title ?? "", mode?.label ?? ""]) if (widthOf(line, STYLE.small) > 126) faults.add(`"${line}"`);
  };
  for (let game = 0; game < 4; game++) {
    const p = onPaper();
    p.launch();
    for (let i = 0; i < 260; i++) {
      look(p);
      const k = (i * 7 + game * 3) % 11;
      if (i === 200) makeReady(p);
      if (k < 2) p.pipe((i % 5) + 1);
      else if (k < 4) { p.bell((i % 5) + 1); if (i % 9 === 0) p.bus.emit("bankComplete", {}); }
      else if (k < 6) p.kettle((i % 3) + 1);
      else if (k === 6) p.keys();
      else if (k === 7) p.hole(`swell${(i % 3) + 1}`);
      else if (k === 8) p.hole("console");
      else if (k === 9) { p.loop(5); if (i % 2) p.bus.emit("sensor", { kind: "lane", id: "home" }); }
      else p.hole("pedal", 0.3);
      p.run(game === 3 ? 4 : 1);
      if (i % 40 === 39) (p.logic.endBall(), p.serve(), p.run(0.5), look(p), p.launch());
    }
    said.push(...p.said);
  }
  for (const { text } of said) for (const line of [text.caption ?? "", text.sub ?? ""]) if (widthOf(line, STYLE.small) > 126) faults.add(`"${line}"`);
  const keys = new Set(said.map((s) => s.key));
  check("orchestrion: every line fits the display, and there is always something to shoot for", faults.size === 0, [...faults].join(" ") || `${keys.size} scenes, ${said.length} shown`);
  check("orchestrion: every award has its name on it", said.every(({ text }) => text.value === undefined || !!text.caption));
}

// ─────────────── the table itself ───────────────

function buildRig() {
  const rig = buildTable("orchestrion");
  return { ...rig, logic: rig.logic as unknown as Insides };
}
type Rig = ReturnType<typeof buildRig>;
const at = (rig: Rig) => rig.ball.body.getPosition();
const rest = (rig: Rig): void => rig.flippers.forEach((f) => f.update(false, rig.t));

/** Roll a ball down a bat and flip it from `d` along (m). */
function flip(rig: Rig, bat: "left" | "right", d: number, roll: number, seconds: number, done: () => boolean): boolean {
  const pivot = rig.g.flippers[bat];
  const side = bat === "left" ? 1 : -1;
  const [tx, ty] = [Math.cos(0.5) * side, Math.sin(0.5)];
  const off = 0.0258 - (0.005 * d) / 0.079;
  rig.placeBall(pivot.x + tx * d + Math.sin(0.5) * side * off, pivot.y + ty * d - Math.cos(0.5) * off, tx * roll, ty * roll);
  for (let t = 0; t < seconds; t += FIXED_DT) {
    rig.flippers.forEach((f, i) => f.update((i === 0) === (bat === "left") && t < 0.3, rig.t));
    rig.step();
    if (done()) return true;
    if (t > 0.5 && at(rig).y > 0.9) return false;
  }
  return false;
}

function shotSuite(): void {
  const saw = (rig: Rig, what: RegExp) => [...rig.state.sensors, ...rig.state.hits].some((s) => what.test(s));
  const shots: [string, "left" | "right", RegExp][] = [
    ["stop 2", "left", /kicker:swell2/], ["stop 3", "left", /kicker:swell3/], ["the console", "left", /kicker:console/],
    ["the bells", "left", /target/], ["the kettles", "left", /bumper/], ["the snare", "left", /sling:snare/],
    ["stop 1", "right", /kicker:swell1/], ["stop 2", "right", /kicker:swell2/], ["stop 3", "right", /kicker:swell3/],
    ["the bellows", "right", /sling:rib/], ["the governor", "right", /spinner/], ["a pipe from below", "right", /rollover/], ["the loop", "right", /ramp-entry/],
  ];
  const made = shots.map(() => 0);
  let tried = 0;
  for (const bat of ["left", "right"] as const)
    for (const roll of [0.15, 0.5])
      for (let d = 0.022; d <= 0.0741; d += 0.002) {
        const rig = buildRig();
        rig.logic.wind = 100;
        rig.run(0.1, () => rest(rig));
        rig.state.sensors.length = rig.state.hits.length = 0;
        flip(rig, bat, d, roll, 1.6, () => false);
        shots.forEach(([, from, what], i) => (made[i] += from === bat && saw(rig, what) ? 1 : 0));
        tried += 0.5;
      }
  check("orchestrion: every shot can be made from the bat it belongs to", made.every((n) => n > 0), shots.map(([name, bat], i) => `${name} ${bat} ${made[i]}`).join(", ") + ` of ${tried}`);

  // stronger is lower: C, I, U and M by strength; S between C and I
  const pipeOf = (strength: number): string => {
    const rig = buildRig();
    rig.serve();
    rig.run(0.5, () => rest(rig));
    rig.state.sensors.length = 0;
    rig.ball.body.setLinearVelocity(new Vec2(0, -(rig.t.plungerMinSpeed + strength * (rig.t.plungerMaxSpeed - rig.t.plungerMinSpeed))));
    for (let s = 0; s < 480; s++) {
      rig.step();
      const hit = rig.state.sensors.find((x) => x.startsWith("rollover"));
      if (hit) return "MUSIC"[Number(hit.slice(-1)) - 1];
      if (rig.state.hits.length) return "kettle";
    }
    return "-";
  };
  const got = [0.69, 0.72, 0.78, 0.905, 0.926].map(pipeOf).join("");
  check("orchestrion: the plunger reaches every pipe, the harder the further left", got === "CSIUM", got);
}

function partsSuite(): void {
  // the left side is safe with wind and a hole without
  const roll = (sprung: boolean): string => {
    const rig = buildRig();
    rig.logic.wind = sprung ? 5 : 70;
    rig.run(0.2, () => rest(rig));
    rig.state.sensors.length = 0;
    rig.placeBall(0.03, 0.79, 0, 0.2);
    for (let s = 0; s < 600 && !rig.state.drained; s++) {
      rest(rig);
      if (sprung) rig.logic.wind = 5;
      rig.step();
      if (at(rig).x > 0.21) break;
    }
    return rig.state.drained ? `drained at x ${at(rig).x.toFixed(2)}` : "bat";
  };
  check("orchestrion: the keys carry the ball to the bat", roll(false) === "bat");
  const lost = roll(true);
  check("orchestrion: with the key sprung they drop it", lost.startsWith("drained at x 0.1"), lost);

  // console, trunk, keys, bat
  const rig = buildRig();
  rig.run(0.1, () => rest(rig));
  rig.placeBall(0.383, 0.5, 0, -1.2);
  const keys: string[] = [];
  rig.bus.on("sensor", ({ kind, id }) => { if (kind === "lane" && id?.startsWith("key")) keys.push(id.slice(3)); });
  let early = false;
  rig.run(6, () => {
    rest(rig);
    early ||= rig.subways[0].carries(rig.ball) && rig.kickers.some((k) => k.holds(rig.ball));
  });
  check("orchestrion: console, trunk and all eight keys", keys.join("") === "12345678" && !early && rig.state.labels.includes("FULL RUN"), keys.join(""));

  // a shutter never shuts on a ball
  const door = buildRig();
  door.logic.wind = 62;
  door.run(0.1, () => rest(door));
  door.placeBall(0.276, 0.5, 0, -1.2);
  let inside = 0;
  let shutOn = false;
  const blade = () => door.diverters.find((d) => d.def.id === "swell2")!;
  door.run(4, () => {
    rest(door);
    const p = at(door);
    const there = Math.abs(p.x - 0.276) < 0.022 && p.y > 0.33 && p.y < 0.43;
    if (there) inside++;
    if (inside > 10) door.logic.wind = 40;
    if (there && blade().blade === "shut") shutOn = true;
  });
  check("orchestrion: no shutter closes on a ball, and it closes when the ball has gone", inside > 60 && !shutOn && blade().blade === "shut" && at(door).y > 0.45, `${inside} steps inside`);

  // the right outlane, with the pedal and without
  const outlane = (lit: boolean): boolean => {
    const r = buildRig();
    r.logic.pedalLit = lit;
    r.run(0.05, () => rest(r));
    r.placeBall(0.495, 0.75, 0, 0.3);
    r.run(1.5, () => rest(r));
    return r.state.drained;
  };
  check("orchestrion: the pedal saves the right outlane only when it is lit", !outlane(true) && outlane(false));

  // the loop, played: over the pipes, and round again
  let gliss = 0;
  let round = 0;
  for (const v of [1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.1, 2.2, 2.3, 2.4]) {
    const r = buildRig();
    r.run(0.1, () => rest(r));
    r.placeBall(0.028, 0.5, 0, -v);
    r.run(2.5, () => rest(r));
    if (r.state.labels.includes("GLISSANDO")) gliss++;
    if (r.state.labels.includes("DA CAPO")) round++;
  }
  check("orchestrion: a loop is a GLISSANDO, and a hard one DA CAPO", gliss > 0 && round > 0, `${gliss} and ${round} of 10 speeds`);

  // a whole mode with a real ball in play, nobody at the bats
  const real = buildRig();
  real.logic.awakeNow.add("reeds");
  real.logic.parked = ["swell1", "swell2"];
  real.run(0.1, () => rest(real));
  real.placeBall(0.383, 0.5, 0, -1.2);
  real.run(33, () => rest(real));
  check("orchestrion: TUTTI starts at the real console and runs out on the real table", real.state.modeEvents.includes("tutti") && real.state.modeEvents.includes("tuttiEnd"), real.state.modeEvents.join());
}

// ─────────────── two things at once, and other bad moments ───────────────

function trafficSuite(): void {
  // several balls at a time: each has its own run
  const keys = onPaper();
  keys.launch();
  for (let n = 1; n <= 11; n++) {
    if (n <= 8) keys.key(n, 1);
    if (n > 3) keys.key(n - 3, 2);
    keys.run(0.1);
  }
  check("orchestrion: two balls on the keys at once are two full runs", keys.logic.runs === 2, `${keys.logic.runs}`);

  const over = (p: Paper, n: number, ballId: number) => p.bus.emit("sensor", { kind: "lane", id: `over${n}`, ballId });
  const loops = onPaper();
  loops.launch();
  for (const ballId of [1, 2]) loops.bus.emit("sensor", { kind: "ramp-entry", ballId });
  for (let n = 1; n <= 6; n++) {
    if (n <= 5) over(loops, n, 1);
    if (n > 1) over(loops, n - 1, 2);
    loops.run(0.1);
  }
  check("orchestrion: two balls round the loop are two glissandos", loops.labels.filter((l) => l === "GLISSANDO").length === 2);
  loops.bus.emit("sensor", { kind: "lane", id: "home", ballId: 3 });
  check("orchestrion: a ball sent up the lane is no DA CAPO for the one on the crown", !loops.labels.includes("DA CAPO"));
  loops.bus.emit("sensor", { kind: "lane", id: "home", ballId: 2 });
  check("orchestrion: and the one that comes down it is", loops.labels.includes("DA CAPO"));

  // the governor spins on for three seconds after the ball has gone
  const spin = onPaper();
  spin.launch();
  spin.run(1);
  spin.logic.endBall();
  spin.serve();
  const wind = spin.logic.wind;
  spin.bus.emit("spinnerTick", {});
  spin.run(1);
  check("orchestrion: a governor still turning is not the ball in play", spin.logic.skillLive && spin.logic.wind === wind, `${spin.logic.wind}`);

  // two balls left over from a TUTTI are caught in one and the same step
  const both = onPaper();
  both.launch();
  both.logic.awakeNow.add("reeds");
  both.hole("swell1", 0.1);
  both.launch();
  both.asked.live = 2;
  both.logic.onCapture("swell2");
  both.logic.onCapture("swell3");
  both.run(6);
  check("orchestrion: two stops in one step leave nobody behind a shutter",
    both.logic.mode === "tutti" && both.asked.locked.length === 0 && both.asked.openedWith.join() === "open,open" && both.asked.live === 3, `${both.asked.locked.length} left, ${both.asked.live} live`);
}

function momentSuite(): void {
  // a section wakes whatever else is going on
  const p = onPaper();
  p.launch();
  for (const s of SECTIONS) if (s !== "reeds") p.logic.awakeNow.add(s);
  p.pinAll(8);
  p.hole("console", 2.5);
  const inMode = p.logic.mode;
  for (let i = 0; i < 3; i++) p.hole("swell1", 0.5);
  check("orchestrion: the reeds wake during a mode as well", inMode === "recital" && p.logic.awake("reeds"), p.logic.statusReport()[0][1]);

  // the console says so every time it has something to offer
  const ready = onPaper();
  const offers = () => ready.said.filter(({ text }) => text.sub === "CONSOLE: RECITAL").length;
  ready.launch();
  ready.pinAll(rules.recital.freshPins);
  ready.run(0.1);
  const first = offers();
  ready.hole("console", 40);
  ready.pinAll(rules.recital.freshPins);
  ready.run(0.1);
  const second = offers();
  check("orchestrion: a RECITAL that is ready is announced, the second as well", first === 1 && second === 2, `${first}, ${second}`);
  const late = onPaper();
  late.launch();
  late.logic.parked = ["swell1", "swell2"];
  late.hole("console");
  late.pinAll(rules.recital.freshPins);
  late.run(0.1);
  const during = late.said.some(({ text }) => text.sub === "CONSOLE: RECITAL");
  late.run(40);
  check("orchestrion: one that got ready during TUTTI is announced after it", !during && late.said.some(({ text }) => text.sub === "CONSOLE: RECITAL"));

  // the barrel stands still while it is performed
  const solo = onPaper();
  solo.launch();
  makeReady(solo);
  const pins = JSON.stringify(solo.logic.pins);
  solo.logic.onCapture("console");
  solo.run(1);
  solo.bell(5); // a second ball is still out there
  solo.run(9);
  for (let i = 0; i < 18; i++) solo.bell(3);
  check("orchestrion: nothing is written in the barrel while it is performed", JSON.stringify(solo.logic.pins) === pins);

  // the last chord in the last second
  const chord = onPaper();
  chord.launch();
  makeReady(chord);
  chord.logic.onCapture("console");
  chord.run(rules.performance.soloS + rules.performance.durationS - 0.5);
  for (let i = 0; i < 16; i++) chord.kettle();
  chord.run(rules.performance.lastChordS - 0.5);
  const ringing = chord.logic.mode;
  const ticking = chord.logic.modeRemaining();
  chord.run(1);
  check("orchestrion: THE LAST CHORD rings out, and no clock ticks over it", ringing === "performance" && ticking === 0 && chord.logic.mode === null, `${ringing}, ${ticking.toFixed(1)}`);

  const factor = rules.performance.scoreFactor;
  rules.performance.scoreFactor = 3;
  const thrice = onPaper();
  thrice.launch();
  makeReady(thrice);
  thrice.hole("console", 10);
  check("orchestrion: THE PERFORMANCE has a score factor of its own", thrice.scoring.eclipseFactor === 3);
  rules.performance.scoreFactor = factor;

  // tilt
  const bells = onPaper();
  bells.launch();
  for (const s of SECTIONS) if (s !== "bells") bells.logic.awakeNow.add(s);
  bells.scoring.muted = true;
  bells.bell(1);
  bells.bell(2);
  bells.scoring.muted = false;
  check("orchestrion: bells a tilted ball knocked down are not asked for again", bells.logic.statusReport()[0][1] === "BELLS: 3 MORE", bells.logic.statusReport()[0][1]);
  const held: string[] = [];
  for (const mode of ["keepTime", "performance", "recital", "tutti"]) {
    const t = onPaper();
    t.launch();
    if (mode === "performance") makeReady(t);
    if (mode === "recital") t.pinAll(8);
    if (mode === "tutti") t.logic.parked = ["swell1", "swell2"];
    t.logic.keepTimeLit = mode === "keepTime";
    t.hole("console", 1);
    const on = t.logic.mode === mode;
    t.scoring.muted = true;
    t.run(0.1);
    if (!on || t.logic.mode || t.asked.held || t.logic.kickerLit("pedal")) held.push(mode);
  }
  check("orchestrion: a tilt ends every mode, lets go of the ball and puts out the pedal", held.length === 0, held.join());
}

/** Hours of anything at any time: three balls, tilts, drains and new games in
 * the middle of whatever is going on. */
function chaosSuite(): void {
  const p = onPaper();
  const { logic, asked, bus } = p;
  let seed = 7;
  const rand = (n: number): number => ((seed = (seed * 16807) % 2147483647), seed % n);
  const faults = new Map<string, number>();
  const wrong = (what: string): void => void faults.set(what, (faults.get(what) ?? 0) + 1);
  const seen = new Map<string, number>();
  bus.on("mode", ({ kind }) => seen.set(kind, (seen.get(kind) ?? 0) + 1));
  const longest: Record<string, number> = { recital: 32, tutti: 30, keepTime: 8, performance: 44.9 + rules.performance.lastChordS };
  let mode: string | null = null;
  let since = 0;
  let consoleUntil = 0;
  const down = new Set<number>();
  const loose = (): number => asked.live - (asked.held || logic.now < consoleUntil ? 1 : 0);
  const watch = (): void => {
    if (logic.mode !== mode) [mode, since] = [logic.mode, logic.now];
    if (mode && logic.now - since > longest[mode] + 0.1) wrong(`${mode} goes on and on`);
    if (asked.held !== logic.holding) wrong("a ball is held and the rules do not know");
    if (asked.held && mode !== "keepTime" && mode !== "performance") wrong("a ball is held for nothing");
    if (asked.locked.length !== logic.berthed.size) wrong("parked balls and shut doors differ");
    if (logic.berthed.size > rules.tutti.parked) wrong("too many parked");
    if (asked.live > rules.multiball.balls) wrong(`${asked.live} balls`);
    if (!(logic.wind >= 0 && logic.wind <= 100) || logic.pins.length > 16) wrong("wind or pins out of range");
    const lines = [logic.dmdStatus?.() ?? "", ...logic.statusReport!().flat(), logic.dmdMode?.()?.label ?? ""];
    if (lines.some((l) => / 0 MORE|-\d|undefined|NaN/.test(` ${l}`))) wrong(lines.find((l) => / 0 MORE|-\d|undefined|NaN/.test(` ${l}`))!);
    if (mode === "recital" && !logic.sheet[logic.sheetAt]) wrong("no note is asked for");
    if (mode === "tutti" && !logic.owing.size) wrong("no jackpot is lit");
  };
  p.launch();
  for (let i = 0; i < 5000; i++) {
    const ballId = rand(3);
    const dice = rand(100);
    if (dice < 14) p.pipe(rand(5) + 1);
    else if (dice < 26) {
      const bell = rand(5) + 1;
      if (!down.has(bell)) p.bell(bell);
      if (down.add(bell).size === 5) (down.clear(), bus.emit("bankComplete", {}));
    }
    else if (dice < 36) p.kettle(rand(3) + 1);
    else if (dice < 44) for (let n = 1; n <= 8; n++) (p.key(n, ballId), p.run(0.05, watch));
    else if (dice < 48) p.rib();
    else if (dice < 52) bus.emit("sensor", { kind: "ramp-entry", ballId });
    else if (dice < 56) for (let n = 1; n <= 6; n++) bus.emit("sensor", { kind: "lane", id: `over${n}`, ballId });
    else if (dice < 58) bus.emit("sensor", { kind: "lane", id: "home", ballId });
    else if (dice < 70) {
      const bay = `swell${rand(3) + 1}`;
      if (loose() > 0 && logic.kickerLit(bay) && logic.diverterBlade(bay) === "open") (logic.onCapture(bay), p.run(FIXED_DT, watch));
    } else if (dice < 80) {
      if (loose() > 0 && !asked.held && logic.now > consoleUntil) (consoleUntil = logic.now + rules.console.holdS, logic.onCapture("console"));
    } else if (dice < 82) { if (logic.kickerLit("pedal")) logic.onCapture("pedal"); }
    else if (dice < 90) logic.onFlipper(rand(2) ? "left" : "right");
    else if (dice === 90) makeReady(p);
    else if (dice === 91 && !rand(4)) p.scoring.muted = true;
    else if (dice < 97 && loose() > 0) {
      // one drains; the last of them ends the ball, and every third ball the game
      if (asked.live > 1) asked.live--;
      else {
        logic.endBall();
        p.scoring.muted = false;
        if (!rand(3)) (logic.resetGame(), (asked.locked.length = 0));
        p.serve();
        p.run(0.2, watch);
        p.launch();
      }
    }
    p.run([0, 0, 0.1, 0.4, 1.5, 4][rand(6)], watch);
  }
  const played = ["recital", "tutti", "keepTime", "performance"].map((m) => `${m} ${seen.get(m) ?? 0}`).join(", ");
  check("orchestrion: whatever comes together, no ball is forgotten and no mode hangs", faults.size === 0 && ["recital", "tutti", "keepTime", "performance"].every((m) => seen.has(m)),
    [...faults].map(([what, n]) => `${what} ×${n}`).join("; ") || played);
}

export default function orchestrionSuite(): void {
  notesSuite();
  barrelSuite();
  windSuite();
  sectionSuite();
  skillSuite();
  consoleSuite();
  modeSuite();
  tuttiSuite();
  keepTimeSuite();
  performanceSuite();
  trafficSuite();
  momentSuite();
  chaosSuite();
  newGameSuite();
  wordSuite();
  shotSuite();
  partsSuite();
}
