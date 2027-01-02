/** Physics and rules tests of First Batch, run by simcheck. */
import { EventBus } from "../../src/core/EventBus";
import { FIXED_DT } from "../../src/core/PhysicsWorld";
import { FirstBatchLogic } from "../../src/game/firstbatch";
import { Scoring } from "../../src/game/Scoring";
import { STYLE, widthOf } from "../../src/render/dmd/Dots";
import type { TableLogicCtx } from "../../src/game/TableLogic";
import rules from "../../design/tables/firstbatch/rules.json";
import { buildRig, check } from "../suite";

/** Everything the rules have asked the display to say, in any test. */
const said = new Set<string>();

/**
 * The rules alone, with a hand on the number of balls. `many` gives them what
 * only Game has (extra balls, locks); without it they are as in the simulators.
 */
function bench(many = false) {
  const bus = new EventBus();
  const scoring = new Scoring(bus, rules);
  const seen = { labels: [] as string[], modes: [] as string[], served: [] as number[], holds: [] as boolean[], words: [] as string[], prio: 0 };
  let live = 1;
  let parked = 0;
  let now = 0;
  let most = 1;
  const ctx: TableLogicCtx = {
    bus,
    scoring,
    sfx: () => {},
    shake: () => {},
    push: (_, prio = 1) => void (seen.prio = prio),
    scene: (_, { caption = "", sub = "" } = {}) => {
      said.add(caption).add(sub);
      seen.words.push(caption, sub);
      return { update: () => true };
    },
    holdScoop: (_, open) => void seen.holds.push(open),
    liveBalls: () => live,
    ...(many && {
      addBalls: (n: number) => {
        live += n;
        most = Math.max(most, live);
        for (let i = 0; i < n; i++) seen.served.push(now);
      },
      lockBall: () => {
        parked++;
        if (live === 1) bus.emit("ballSpawn", {});
        else live--;
        return true;
      },
      releaseLocks: () => {
        const out = parked;
        live += out;
        most = Math.max(most, live);
        parked = 0;
        return out;
      },
    }),
  };
  bus.on("score", ({ label }) => seen.labels.push(label));
  bus.on("mode", ({ kind }) => seen.modes.push(kind));
  const logic = new FirstBatchLogic(ctx);
  const b = {
    bus, scoring, logic, seen,
    get live() { return live; },
    get most() { return most; },
    get parked() { return parked; },
    lose(n = 1) { live -= n; },
    run(s: number, each?: () => void) {
      for (let i = Math.round(s / FIXED_DT); i > 0; i--) {
        now += FIXED_DT;
        logic.update(FIXED_DT);
        each?.();
      }
    },
    /** The ball goes over the top of the step. */
    play: () => bus.emit("surface", { from: "step", to: "air", x: 0.541, y: 0.196, z: 0.022 }),
    ring: () => bus.emit("hit", { kind: "bumper", id: "1" }),
    window: (id: string) => bus.emit("hit", { kind: "target", id }),
    shop: () => bus.emit("sensor", { kind: "lane", id: "shop" }),
    /** A ball in the oven at this heat, and time for it to come out. */
    bake(heat = 55) {
      logic.heat = heat;
      logic.onCapture("oven");
      b.run(rules.oven.holdS + 0.05);
    },
    drawer() {
      logic.onCapture("drawer");
      b.run(rules.drawer.holdS + rules.rise.tipS + 0.05);
    },
    bell() {
      bus.emit("sensor", { kind: "ramp-entry" });
      b.run(1);
      bus.emit("sensor", { kind: "ramp-exit" });
    },
    /** Bake and sell, with each order's extra, until ONE FOR LUCK is lit. */
    fillOrders() {
      logic.drawerLit = false; // or the third loaf starts THE RISE
      for (const o of rules.orders as Record<string, number | undefined>[]) {
        for (let i = 0; i < (o.rings ?? 0); i++) b.ring();
        for (let i = 0; i < (o.letters ?? 0); i++) logic.onRollover(String(i + 1));
        for (let i = 0; i < (o.windows ?? 0); i++) b.window(String(i + 1));
        if (o.bell) b.bell();
        for (let i = 0; i < o.loaves!; i++) {
          b.bake();
          while (logic.eyesActive) b.run(0.5);
        }
        logic.drawerLit = false; // as the letters may have lit it
        b.shop();
      }
    },
  };
  logic.resetGame();
  bus.emit("ballSpawn", {});
  b.play();
  return b;
}

const BELTS = ["top", "line", "riser", "bench"] as const;

/** Every getter Game polls. */
function poll(logic: FirstBatchLogic): void {
  for (const id of BELTS) {
    logic.beltSpeed(id);
    logic.part(`belt-${id}`);
  }
  for (const id of ["heat", "band-lo", "band-hi", "oven-glow", "dough", "smoke", "arrow-left", "arrow-right"]) logic.part(id);
  for (const id of ["belt-left", "belt-right", "hob", "window-1", "drawer", "oven", "luck", "shop", "bell", "alarm", "rack-1", "order-1", "bonus-2"])
    logic.lamp(id);
  for (const id of ["1", "2", "3", "4", "5"]) logic.laneLit(id);
  logic.kickerLit("oven");
  logic.dmdStatus();
  logic.dmdMode();
  logic.statusReport();
  logic.musicState();
  logic.intensity();
  logic.modeRemaining();
}

/** All the rules know, as text. */
const everything = (logic: FirstBatchLogic): string =>
  JSON.stringify({ ...logic, ctx: null }, (_, v) => (v instanceof Set ? [...v] : typeof v === "number" && !Number.isFinite(v) ? String(v) : v));

function belts(): void {
  const rig = buildRig("firstbatch");
  const { t, bus, ball, state, run, placeBall } = rig;
  const logic = rig.logic as FirstBatchLogic;
  rig.flippers.forEach((f) => f.update(false, t));
  const speeds = () => BELTS.map((id) => +logic.beltSpeed(id).toFixed(3)).join(" ");
  const R = rules.belts;
  const right = [R.top, R.line, R.riser, R.bench].join(" ");
  const left = [-R.top, -R.line, 0, -R.bench].join(" ");

  run(2);
  const p = ball.body.getPosition();
  check("ball settles on the saddle", p.x > 0.52 && p.y > 0.97 && p.y < 1.01, `(${p.x.toFixed(3)}, ${p.y.toFixed(3)})`);
  check("belts start every ball running right", speeds() === right, speeds());
  logic.onFlipper("left");
  let jump = 0;
  let was = logic.beltSpeed("line");
  let turnedAt = NaN;
  let t0 = 0;
  run(0.5, () => {
    const v = logic.beltSpeed("line");
    jump = Math.max(jump, Math.abs(v - was));
    was = v;
    t0 += FIXED_DT;
    if (Number.isNaN(turnedAt) && v <= -R.line + 1e-9) turnedAt = t0;
  });
  check("left turns three belts back and parks the riser", speeds() === left, speeds());
  check("a belt turns, it does not snap", jump <= R.easeMs2 * FIXED_DT + 1e-9 && turnedAt < 0.15, `${(turnedAt * 1000).toFixed(0)} ms`);
  run(8);
  check("belts hold their direction until the other button", speeds() === left);
  const line = logic.part("belt-line")!;
  const riser = logic.part("belt-riser")!;
  check("arrows, lamps and chevrons say left",
    logic.part("arrow-left")!.alpha === 1 && logic.part("arrow-right")!.alpha === 0 && logic.lamp("belt-left") === 1 && logic.lamp("belt-right") === 0 &&
    line.angle === Math.PI && riser.alpha! < 0.5);
  const from = line.scrollX!;
  const parked = riser.scrollX!;
  run(1);
  check("chevrons go as fast as the ball is carried", Math.abs(line.scrollX! - from - R.line) < 0.01 && riser.scrollX === parked);
  logic.onFlipper("right");
  run(0.5);
  check("arrows, lamps and chevrons say right",
    logic.part("arrow-left")!.alpha === 0 && logic.part("arrow-right")!.alpha === 1 && logic.lamp("belt-right") === 1 && line.angle === 0 && riser.alpha === 1);
  logic.onFlipper("left");
  run(0.5);
  bus.emit("ballSpawn", {});
  run(0.5);
  check("a new ball starts them right again", speeds() === right);
  rig.scoring.muted = true;
  run(0.5);
  check("they stop while tilted", speeds() === "0 0 0 0", speeds());
  rig.scoring.muted = false;

  // what they do to a ball
  const ends = (x: number, y: number, side: "left" | "right", vy = 0): string => {
    logic.resetGame();
    logic.onFlipper(side);
    placeBall(0.5475, 0.98);
    run(0.3);
    state.sensors.length = 0;
    state.drained = false;
    placeBall(x, y, 0, vy);
    for (let i = 0; i < 60; i++) {
      run(0.1);
      const hit = state.sensors.find((s) => /^(lane:shop|kicker:|rollover:|drain)/.test(s));
      if (hit) return hit;
    }
    return "nowhere";
  };
  check("the line running left carries a ball to the oven", ends(0.25, 0.55, "left") === "kicker:oven", ends(0.25, 0.55, "left"));
  check("the line running right carries it up to the shop", ends(0.25, 0.55, "right") === "lane:shop", ends(0.25, 0.55, "right"));
  check("the riser lifts a ball that has no speed at all", ends(0.424, 0.6, "right") === "lane:shop", ends(0.424, 0.6, "right"));
  check("parked, it is a slope the ball comes down", ends(0.424, 0.6, "left") !== "lane:shop", ends(0.424, 0.6, "left"));
  const lanes = ["left", "right"].map((side) => ends(0.24, 0.09, side as "left" | "right"));
  check("the top belt chooses which way a ball leaves it", lanes[0] !== lanes[1] && /rollover:[12]/.test(lanes[0]), lanes.join(" or "));

  // THE BENCH: a ball coming down the middle, called a little above it
  const landsAt = (side: "left" | "right", above: number, v: number): number => {
    logic.resetGame();
    logic.onFlipper(side === "left" ? "right" : "left");
    run(0.3);
    placeBall(0.26, 0.7, 0, 0);
    let x = NaN;
    let pressed = false;
    ball.body.setLinearVelocity({ x: 0, y: v } as never);
    run(3, () => {
      const q = ball.body.getPosition();
      if (!pressed && q.y > 0.818 - 0.027 - above) {
        pressed = true;
        logic.onFlipper(side);
      }
      if (Number.isNaN(x) && q.y > 0.925) x = q.x;
    });
    return x;
  };
  const [l, r] = [landsAt("left", 0.02, 0.35), landsAt("right", 0.02, 0.35)];
  check("the bench carries a ball from the middle to either bat", l < 0.23 && r > 0.29, `x ${l.toFixed(3)} and ${r.toFixed(3)}`);
}

function shots(): void {
  const rig = buildRig("firstbatch");
  const { t, state, run, placeBall, flippers } = rig;
  const logic = rig.logic as FirstBatchLogic;
  /** Where the ball goes first, for every timing of the press and three ways of
   * reaching the bat: down the guide, from higher up it, and off the bench. */
  const sweep = (side: 0 | 1): Record<string, number> => {
    const flips: Record<string, number> = {};
    const feeds = side
      ? [[0.443, 0.86, 0, 0], [0.49, 0.76, 0, 0], [0.4, 0.8, 0.5, 0.2]]
      : [[0.078, 0.86, 0, 0], [0.032, 0.76, 0, 0], [0.12, 0.8, -0.5, 0.2]];
    for (const [x0, y0, vx, vy] of feeds)
      for (let n = 0; n < 46; n++) {
        logic.resetGame();
        logic.onFlipper(side ? "right" : "left");
        flippers.forEach((f) => f.update(false, t));
        placeBall(x0, y0, vx, vy);
        let onBat = -1;
        let first = "";
        for (let now = 0; now < 5 && !first; now += FIXED_DT) {
          const { x, y } = rig.ball.body.getPosition();
          if (onBat < 0 && (side ? x < 0.349 : x > 0.171)) onBat = now;
          const since = onBat < 0 ? -1 : now - onBat - n * FIXED_DT;
          flippers[side].update(since >= 0 && since < 0.2, t);
          if (since < 0) state.sensors.length = state.hits.length = 0;
          run(FIXED_DT);
          first = state.hits[0] ?? state.sensors.find((s) => !s.startsWith("lane:apron")) ?? (since > 0.5 && y > 0.9 ? "a bat" : "");
        }
        first = first.replace(/^(bumper|target|sling|rollover):.*/, "$1");
        flips[first] = (flips[first] ?? 0) + 1;
      }
    return flips;
  };
  const list = (flips: Record<string, number>) => Object.entries(flips).map(([k, n]) => `${k} ${n}`).join(", ");
  const left = sweep(0);
  const right = sweep(1);
  const has = (flips: Record<string, number>, ...shots: string[]) => shots.every((k) => (flips[k] ?? 0) >= 2);
  check("left bat: hob, windows and shop", has(left, "bumper", "target", "lane:shop"), list(left));
  check("right bat: hob, drawer, oven and bell run", has(right, "bumper", "kicker:drawer", "kicker:oven", "ramp-entry"), list(right));

  // what the scoops give back
  logic.resetGame();
  const after = (x: number, y: number, side: "left" | "right", s: number): { x: number; y: number } => {
    logic.onFlipper(side);
    placeBall(x, y, 0, 0.1);
    let at = { x: NaN, y: NaN };
    run(s, () => {
      const q = rig.ball.body.getPosition();
      if (Number.isNaN(at.x) && q.y > 0.79) at = { x: q.x, y: q.y };
    });
    return at;
  };
  const peel = after(0.12, 0.57, "right", 5);
  check("the peel slides a loaf out on to the bench", peel.x > 0.17 && peel.x < 0.35, `x ${peel.x.toFixed(3)}`);

  // the plunger
  const plunge = (v: number) => {
    rig.scoring.reset();
    logic.resetGame();
    rig.serve();
    run(1);
    state.sensors.length = state.labels.length = 0;
    rig.ball.body.setLinearVelocity({ x: 0, y: -v } as never);
    let lane = true;
    run(6, () => void (lane = lane && rig.ball.body.getPosition().x > 0.52));
    return { lane, labels: [...state.labels] };
  };
  const soft = plunge(1.64).labels;
  const hard = plunge(1.95).labels;
  check("a weak plunge comes back to the plunger", plunge(1.4).lane);
  check("a soft plunge is a PINCH OF SALT", soft.includes("PINCH OF SALT"), soft.slice(0, 4).join(", "));
  check("a strong one rings the shop bell", hard.includes("SHOP BELL") && !hard.includes("PINCH OF SALT"), hard.slice(0, 4).join(", "));

  // nothing in play gets back into the plunger lane
  const back: string[] = [];
  for (let vx = 0.6; vx <= 2.4; vx += 0.3)
    for (let y = 0.16; y <= 0.25; y += 0.015) {
      placeBall(0.46, y, vx, 0.2);
      run(1.5, () => void (rig.ball.body.getPosition().x > 0.53 && rig.ball.body.getPosition().y > 0.3 && back.push(`${vx} ${y}`)));
    }
  check("no ball in play gets back into the plunger lane", back.length === 0, back[0] ?? "");
}

function bread(): void {
  const b = bench();
  const { logic, seen } = b;
  const H = rules.heat;
  check("every ball starts at the same heat", logic.heat === H.start);
  b.ring();
  check("a gas ring heats the oven", logic.heat === H.start + H.ring);
  b.run(10);
  check("it cools while the ball is in play", Math.abs(logic.heat - (H.start + H.ring - 10 * H.coolPerS)) < 0.02, logic.heat.toFixed(1));
  logic.onCapture("drawer");
  b.run(0.1);
  const held = logic.heat;
  b.run(rules.drawer.holdS - 0.2);
  check("but not while a scoop has the ball", logic.heat === held);
  b.run(1);
  b.bus.emit("ballSpawn", {});
  const waiting = logic.heat;
  b.run(20);
  check("nor while it waits on the plunger", logic.heat === waiting);
  b.play();
  logic.heat = 80;
  b.window("1");
  check("an open window cools it", logic.heat === 80 + H.window);

  // the three kinds of loaf, at every order's band
  const wrong: string[] = [];
  rules.heat.bands.forEach(([lo, hi], i) => {
    for (const [heat, label] of [[lo - 1, "RAW LOAF"], [lo, "GOLDEN"], [hi, "GOLDEN"], [hi + 1, "BURNT LOAF"]] as [number, string][]) {
      const c = bench();
      c.logic.orderIdx = i;
      c.bake(heat);
      if (!c.seen.labels.some((l) => l.startsWith(label)) || c.logic.rack !== (label === "GOLDEN" ? 1 : 0)) wrong.push(`${i + 1}: ${heat} ${label}`);
    }
  });
  check("raw, golden and burnt, at each order's band", wrong.length === 0, wrong.join("; "));
  seen.labels.length = 0;
  for (let i = 0; i < 4; i++) b.bake();
  check("golden loaves climb the ladder", rules.oven.rungs.every(({ name }, i) => seen.labels[i] === `GOLDEN ${name}`), seen.labels.join(", "));
  check("the rack holds three", logic.rack === rules.oven.rackMax && logic.lamp("rack-3") === 1);

  // selling
  const c = bench();
  c.shop();
  check("an empty rack pays a little", c.scoring.total === rules.sale.empty);
  c.bake();
  let before = c.scoring.total;
  c.shop();
  const order1 = rules.orders[0].points;
  check("a loaf sold warm pays double, and fills order 1", c.scoring.total - before === rules.sale.loaf * rules.sale.warmFactor + order1, `${c.scoring.total - before}`);
  c.bake();
  c.run(rules.sale.warmS + 0.1);
  before = c.scoring.total;
  c.shop();
  check("a cold one pays once", c.scoring.total - before === rules.sale.loaf);
  check("the rack is empty after a sale", c.logic.rack === 0 && c.logic.lamp("shop") === 0);

  // the orders, one after another
  const o = bench();
  o.fillOrders();
  const filled = o.seen.labels.filter((l) => /^ORDER/.test(l));
  check("five orders light ONE FOR LUCK", filled.join() === "ORDER 1,ORDER 2,ORDER 3,ORDER 4,ORDER 5" && o.logic.luckReady, filled.join(", "));
  const half = bench();
  half.logic.orderIdx = 1;
  half.logic.drawerLit = false;
  half.bake();
  half.bake();
  half.shop();
  check("an order waits for its extra", half.logic.orderIdx === 1);
  for (let i = 0; i < 12; i++) half.ring();
  check("and is filled by whichever comes last", half.logic.orderIdx === 2);

  // letters
  const d = bench();
  d.logic.drawerLit = false;
  for (let i = 0; i < 5; i++) d.logic.onRollover("1");
  check("five balls over one letter spell D-O-U-G-H", d.seen.labels.includes("D-O-U-G-H") && d.scoring.multiplier === 2 && d.logic.drawerLit);
  d.logic.onRollover("3");
  d.logic.onRollover("3");
  check("a lit letter lights the nearest, the left one of two", d.logic.laneLit("2") > 0 && d.logic.laneLit("3") > 0 && d.logic.laneLit("4") === 0);
  for (let i = 0; i < 60; i++) d.logic.onRollover("5");
  check("the bonus multiplier stops at the top", d.scoring.multiplier === rules.dough.maxMultiplier);

  // bell and salt
  const e = bench();
  e.bus.emit("sensor", { kind: "ramp-exit" });
  check("the bell says nothing to a ball from nowhere", !e.seen.labels.includes("SHOP BELL"));
  e.bell();
  e.bus.emit("sensor", { kind: "ramp-exit" });
  check("a ball up the run rings it once", e.seen.labels.filter((l) => l === "SHOP BELL").length === 1);
  e.logic.onSkillShot("pinch", 0.1);
  check("no salt once something has been hit", !e.seen.labels.includes("PINCH OF SALT"));
  for (const [v, label] of [[0.3, "PINCH OF SALT"], [0.6, "TOO SALTY"]] as [number, string][]) {
    const f = bench();
    f.logic.onSkillShot("pinch", v);
    f.logic.onSkillShot("pinch", 0.1);
    check(`${label} once a ball`, f.seen.labels.join() === label, f.seen.labels.join());
  }

  // five burnt loaves
  const g = bench();
  for (let i = 0; i < 7; i++) g.bake(95);
  check("five burnt loaves pay CHARCOAL once", g.seen.labels.filter((l) => l === "CHARCOAL").length === 1);
}

function modes(): void {
  const on = (b: ReturnType<typeof bench>) =>
    [b.logic.alarmOn && "alarm", b.logic.riseActive && "rise", b.logic.eyesActive && "eyes", b.logic.dozenActive && "dozen"].filter(Boolean).join() || "none";

  // SMOKE ALARM
  const a = bench();
  a.bake(95);
  check("a burnt loaf sets off the alarm", on(a) === "alarm" && a.logic.lamp("window-1") + a.logic.lamp("window-2") > 0);
  a.run(0.3);
  check("the belts run fast in it", Math.abs(a.logic.beltSpeed("line") - rules.belts.line * rules.belts.alarmFactor) < 1e-6);
  const heat = a.logic.heat;
  a.window("2");
  a.run(0.3);
  check("a window stops it and cools the oven", on(a) === "none" && a.seen.labels.includes("ALARM STOPPED") && a.logic.heat < heat + rules.alarm.heat + 0.01 && a.logic.beltSpeed("line") === rules.belts.line);
  a.bake(95);
  a.run(rules.alarm.durationS);
  const [lo, hi] = rules.heat.bands[0];
  check("or it ends by itself, in the middle of the band", on(a) === "none" && Math.abs(a.logic.heat - (lo + hi) / 2) < 1);

  // THE RISE, with one ball
  const takeOut = (seconds: number, many: boolean) => {
    const b = bench(many);
    b.drawer();
    b.play();
    b.run(seconds);
    return b;
  };
  const r = bench();
  r.drawer();
  check("a lit drawer starts the prove", r.logic.proving && !r.logic.drawerLit && r.logic.part("dough")!.alpha === 1);
  r.run(20);
  r.drawer();
  check("the drawer starts THE RISE", on(r) === "rise" && !r.logic.proving, on(r));
  r.shop();
  check("no jackpot before a golden loaf", !r.seen.labels.includes("JACKPOT"));
  const pays: number[] = [];
  for (let i = 0; i < 2; i++) {
    r.bake();
    const before = r.scoring.total;
    r.shop();
    pays.push(r.scoring.total - before);
  }
  check("loaf, shop, jackpot, and the next is bigger", r.seen.labels.filter((l) => l === "JACKPOT").length === 2 && r.logic.riseActive, pays.join(", "));
  r.bake(95);
  check("a burnt loaf in it rings no alarm", !r.logic.alarmOn);
  r.run(rules.rise.durationS);
  check("with one ball it ends on the clock", on(r) === "none" && r.seen.modes.at(-1) === "riseEnd");

  const counts = [5, 16, 31].map((s) => {
    const b = takeOut(s, true);
    b.drawer();
    return b.live;
  });
  check("two, three or four balls, by the time it has had", counts.join() === rules.rise.balls.slice(0, 3).join(), counts.join());
  const over = takeOut(rules.rise.overS + 1, true);
  check("left too long it comes out by itself, for two", over.live === rules.rise.balls[3] && on(over) === "rise" && over.parked === 0);
  over.lose();
  over.run(0.1);
  check("it ends when one ball is left", on(over) === "none");
  const third = bench(true);
  for (let i = 0; i < rules.rise.selfStartLoaf; i++) {
    third.bake();
    third.play();
  }
  check("the third golden loaf goes in the drawer by itself", third.logic.proving && third.parked === 1);
  const oven = takeOut(16, true);
  oven.bake();
  check("the oven takes the dough out as well, and its own loaf counts", on(oven) === "rise" && oven.live === 3 && oven.logic.rack === 1);
  oven.shop();
  check("and lights the first jackpot", oven.seen.labels.includes("JACKPOT"));

  // EYES ON THE OVEN
  const eyes = (press: (loaf: number, s: number) => boolean) => {
    const b = bench();
    b.logic.drawerLit = false;
    for (let i = 0; i < 5; i++) b.bake();
    b.logic.onFlipper("left");
    let s = rules.oven.holdS + 0.05 - rules.eyes.introS;
    let loaf = 0;
    b.run(20, () => {
      s += FIXED_DT;
      if (loaf === rules.eyes.golden.length || !press(loaf, s)) return;
      b.logic.onFlipper("left");
      s = -rules.eyes.betweenS;
      loaf++;
    });
    return b;
  };
  const idle = eyes(() => false);
  check("EYES ON THE OVEN ends with nobody pressing", on(idle) === "none" && idle.seen.holds.join() === "true,false" && !idle.seen.labels.includes("TIMED LOAF"));
  const sharp = eyes((i, s) => s >= (rules.eyes.golden[i][0] + rules.eyes.golden[i][1]) / 2);
  const timed = sharp.seen.labels.filter((l) => l === "TIMED LOAF").length;
  check("three good presses take it all", timed === 3 && sharp.seen.labels.includes("ALL THREE GOLDEN"), `${timed} loaves`);
  const early = eyes((_, s) => s >= 0.3);
  check("pressing too soon pays nothing", !early.seen.labels.includes("TIMED LOAF") && on(early) === "none");
  const still = bench();
  still.logic.drawerLit = false;
  for (let i = 0; i < 5; i++) still.bake();
  still.logic.onFlipper("left");
  still.run(0.3);
  check("its presses do not turn the belts", on(still) === "eyes" && still.logic.beltSpeed("line") > 0);

  const ladder = (then: (b: ReturnType<typeof bench>) => void): string => {
    const b = bench(true);
    b.logic.drawerLit = false;
    for (let i = 0; i < 4; i++) b.bake();
    then(b);
    b.play();
    b.seen.labels.length = 0;
    b.bake();
    return b.logic.eyesActive ? "eyes" : b.seen.labels.join();
  };
  const risen = ladder((b) => {
    b.logic.drawerLit = true;
    b.drawer();
    b.play();
    b.run(5);
    b.drawer();
  });
  check("it waits for one ball, and a new game clears its ladder",
    ladder(() => {}) === "eyes" && risen === "GOLDEN PLAIT" && ladder((b) => b.logic.resetGame()) === "GOLDEN TIN", risen);

  // BAKER'S DOZEN
  const D = rules.dozen;
  const one = bench();
  one.fillOrders();
  one.logic.onCapture("oven");
  one.run(D.introS + 0.1);
  check("one for luck starts BAKER'S DOZEN", on(one) === "dozen" && !one.logic.kickerLit("oven") && one.scoring.eclipseFactor === D.scoreFactor);
  const start = one.scoring.total;
  one.shop();
  one.shop();
  check("the till does one loaf at a time", one.scoring.total - start === one.scoring.payout(D.sale));
  one.run(D.durationS);
  check("with one ball it ends on the clock", on(one) === "none" && one.logic.kickerLit("oven") && one.scoring.eclipseFactor === 1 && one.logic.orderIdx === 0);
  const before = one.scoring.total;
  one.logic.rack = 1;
  one.shop();
  const paid = one.scoring.total - before;
  const again = one.scoring.payout(rules.orders[0].points * rules.ordersAgainFactor);
  check("the orders come round again and pay more", one.seen.labels.at(-1) === "ORDER 1" && paid === again + one.scoring.payout(rules.sale.loaf), String(paid));

  const all = bench(true);
  all.fillOrders();
  all.drawer(); // a batch of dough in the drawer is one of the thirteen
  all.logic.drawerLit = true;
  all.drawer();
  all.play();
  all.logic.onCapture("oven");
  let sold = 0;
  all.run(D.introS + D.serveS * 12 + 0.5, () => {
    if (all.logic.dozenActive) all.shop();
  });
  const gaps = all.seen.served.slice(1).map((s, i) => s - all.seen.served[i]);
  check("thirteen balls, one at a time", all.live === 13 && all.parked === 0 && Math.min(...gaps) >= D.serveS - FIXED_DT, `${all.live} balls, ${Math.min(...gaps).toFixed(2)} s apart`);
  const clock = all.logic.modeRemaining();
  check("the clock starts when all thirteen are out", clock > D.durationS - 2 && clock < D.durationS, `${clock.toFixed(1)} s left`);
  all.lose(4);
  all.run(D.serveS * 5, () => all.shop());
  check("a lost ball comes back for a while", all.live === 13 && all.most === 13);
  all.run(D.replaceS, () => all.shop());
  sold = all.seen.labels.filter((l) => /^LOAF/.test(l)).length;
  check("the thirteenth sale is ONE FOR LUCK", all.seen.labels.includes("ONE FOR LUCK") && sold >= 12, `${sold} loaves`);
  all.lose(5);
  all.run(3);
  check("and then no more", all.live === 8 && on(all) === "dozen");
  all.lose(7);
  all.run(0.1);
  check("it ends when one ball is left", on(all) === "none" && all.seen.modes.at(-1) === "dozenEnd");

  // whatever is running, a lost ball or a tilt ends it, and a new game starts clean
  const makers: Record<string, () => ReturnType<typeof bench>> = {
    alarm: () => { const b = bench(); b.bake(95); return b; },
    rise: () => { const b = takeOut(20, false); b.drawer(); return b; },
    eyes: () => { const b = bench(); b.logic.drawerLit = false; for (let i = 0; i < 5; i++) b.bake(); return b; },
    dozen: () => { const b = bench(); b.fillOrders(); b.logic.onCapture("oven"); b.run(5); return b; },
  };
  for (const [name, make] of Object.entries(makers)) {
    const lost = make();
    const running = on(lost);
    const kept = everything(lost.logic);
    poll(lost.logic);
    const pure = kept === everything(lost.logic);
    lost.logic.endBall();
    const ended = on(lost);
    const tilted = make();
    tilted.scoring.muted = true;
    const total = tilted.scoring.total;
    tilted.run(3, () => void (tilted.ring(), tilted.window("1"), tilted.shop()));
    check(`${name}: the getters change nothing, and a lost ball or a tilt ends it`,
      running === name && pure && ended === "none" && on(tilted) === "none" && tilted.scoring.total === total, `${running}, ${ended}, ${on(tilted)}`);
    lost.logic.resetGame();
    lost.scoring.reset();
    lost.bus.emit("ballSpawn", {});
    lost.play();
    lost.run(1);
    const clean = bench();
    clean.run(1);
    // the same minute of play must go the same way in both
    const [again, first] = [lost, clean].map((x) => {
      x.seen.labels.length = x.seen.words.length = 0;
      for (const heat of [20, 50, 95, 55]) x.bake(heat);
      x.shop();
      x.window("1");
      for (const id of ["2", "2", "4"]) x.logic.onRollover(id);
      x.logic.onSkillShot("pinch", 0.1);
      x.bell();
      x.drawer();
      x.run(20);
      return [...x.seen.labels, ...x.seen.words, x.scoring.total, ...x.logic.statusReport().flat()].join();
    });
    check(`${name}: a new game goes as the first did`, again === first && lost.logic.orderIdx === clean.logic.orderIdx);
  }
  const keep = bench();
  keep.bake();
  keep.logic.onRollover("1");
  keep.logic.endBall();
  keep.bus.emit("ballSpawn", {});
  check("rack and letters stay from ball to ball", keep.logic.rack === 1 && keep.logic.laneLit("1") > 0 && keep.logic.heat === rules.heat.start);
}

/** Things that happen at a bad moment. */
function badMoments(): void {
  const D = rules.dozen;
  const R = rules.rise;
  /** Dough that has had this long, with ONE FOR LUCK lit. */
  const dough = (seconds: number) => {
    const b = bench(true);
    b.drawer();
    b.play();
    b.run(seconds);
    b.logic.orderIdx = rules.orders.length;
    b.logic.luckReady = true;
    return b;
  };
  const ripe = dough(R.overS - 1.5);
  ripe.logic.onCapture("oven");
  ripe.run(D.introS + 1);
  check("dough cannot come out by itself while the dozen is set out", !ripe.logic.riseActive && !ripe.seen.modes.includes("riseStart") && ripe.parked === 0, ripe.seen.modes.join());
  const two = dough(5);
  two.logic.onCapture("drawer"); // one ball in the drawer, and another straight into the oven
  two.logic.onCapture("oven");
  two.run(D.introS + 1);
  check("nor be taken out just as it starts", !two.logic.riseActive && !two.seen.modes.includes("riseStart"), two.seen.modes.join());

  const last = dough(R.overS - 0.3);
  last.bus.emit("sensor", { kind: "drain" });
  last.run(0.7);
  check("nor for a last ball that is already on its way out", last.logic.proving && !last.logic.riseActive);
  const other = dough(R.overS - 0.3);
  other.lose(-1); // there is another
  other.bus.emit("sensor", { kind: "drain" });
  other.lose();
  other.run(0.7);
  check("but it does if another is still in play", other.logic.riseActive);

  const rise = dough(R.niceS + 1);
  rise.logic.luckReady = false;
  rise.logic.orderIdx = 0;
  rise.drawer();
  check("the drawer gives balls out in THE RISE and takes none in", rise.logic.riseActive && !rise.logic.kickerLit("drawer") && rise.logic.kickerLit("oven"));
  for (let i = 0; i < 5; i++) rise.logic.onRollover("1");
  check("so its lamp stays dark until the end", rise.logic.drawerLit && rise.logic.lamp("drawer") === 0);
  rise.run(R.durationS);
  check("and is lit then", rise.logic.lamp("drawer") > 0);

  const dozen = bench(true);
  dozen.fillOrders();
  dozen.logic.onCapture("oven");
  dozen.run(D.introS + 1);
  const x = dozen.scoring.multiplier;
  for (let i = 0; i < 12; i++) dozen.logic.onRollover("1");
  check("letters wait while there are thirteen about", dozen.scoring.multiplier === x && !dozen.seen.labels.slice(-3).includes("D-O-U-G-H"), `x${x} to x${dozen.scoring.multiplier}`);

  // with balls everywhere the display has better things to say
  const busy = dough(R.niceS + 1);
  busy.logic.luckReady = false;
  busy.logic.orderIdx = 0;
  busy.drawer();
  busy.seen.words.length = 0;
  busy.shop();
  busy.run(0.1);
  check("an empty rack is not worth a word in a multiball", busy.seen.labels.includes("NOTHING TO SELL") && !busy.seen.words.includes("BAKE FIRST"));
  busy.run(R.durationS);
  const totals = [busy.seen.prio];
  dozen.run(D.fullByS + D.durationS);
  totals.push(dozen.seen.prio);
  check("no sale pushes a total off the display", busy.seen.words.includes("RISE TOTAL") && dozen.seen.words.includes("DOZEN TOTAL") && Math.min(...totals) > 2, totals.join(", "));

  // the windows are the table's: a new game does not close one
  const rig = buildRig("firstbatch");
  const logic = rig.logic as FirstBatchLogic;
  rig.flippers.forEach((f) => f.update(false, rig.t));
  logic.resetGame();
  rig.placeBall(0.394, 0.4, 0, -1.5);
  rig.run(0.5);
  const open = rig.state.hits.includes("target:1");
  logic.resetGame();
  rig.serve();
  rig.run(0.2);
  logic.heat = 95;
  check("a window left open is shown open in the next game", open && logic.lamp("window-1") === 0 && logic.lamp("window-2") > 0);

  // a ball in the drawer of a table that is not catching any rolls out again
  const out: number[] = [];
  for (const vx of [0, -0.8]) {
    logic.resetGame();
    logic.proving = true;
    rig.run(0.1);
    (logic as unknown as { tipAt: number }).tipAt = 0;
    rig.run(0.1);
    rig.placeBall(0.1, 0.45, vx, 0);
    let t = 0;
    while (t < 3 && rig.ball.body.getPosition().y < 0.55) {
      rig.run(0.1);
      t += 0.1;
    }
    out.push(t);
  }
  check("a ball in the drawer then rolls out by itself", Math.max(...out) < 2 && !rig.state.labels.includes("EMPTY DRAWER"), out.map((t) => `${t.toFixed(1)} s`).join(", "));
}

/** The oven keeps the ball for the video mode and gives it back by itself. */
function ovenHold(): void {
  const rig = buildRig("firstbatch");
  const logic = rig.logic as FirstBatchLogic;
  rig.flippers.forEach((f) => f.update(false, rig.t));
  logic.resetGame();
  logic.drawerLit = false;
  const oven = rig.kickers.find((k) => k.def.id === "oven")!;
  const into = (s: number) => {
    rig.run(1.1);
    logic.heat = 55;
    rig.placeBall(0.12, 0.57, 0, 0.1);
    rig.run(s);
  };
  for (let i = 0; i < 4; i++) into(1.5);
  into(4);
  check("the oven holds the ball past its usual time for the video mode", rig.state.videoModes === 1 && logic.eyesActive && oven.holding);
  rig.run(12);
  check("and lets it go when the clock runs out", !logic.eyesActive && !oven.holding);
}

/** Every line the display was given in all of this, and the ticker in every state. */
function words(): void {
  const b = bench();
  const lines = new Set<string>();
  const ticker = () => void lines.add(b.logic.dmdStatus() ?? "");
  ticker();
  for (const heat of [30, 55, 100]) for (b.logic.orderIdx = 0; b.logic.orderIdx < 5; b.logic.orderIdx++) {
    b.logic.heat = heat;
    b.run(20, ticker);
    for (const page of b.logic.statusReport()) for (const line of page) said.add(line);
  }
  b.logic.orderIdx = 1;
  b.bake();
  b.run(20, ticker);
  b.drawer();
  b.run(40, ticker);
  const d = bench();
  d.fillOrders();
  d.logic.onCapture("oven");
  d.run(5);
  const blank = [b, d].filter(({ logic }) => logic.statusReport().flat().some((line) => !line || /ORDER 6/.test(line)));
  for (const page of d.logic.statusReport()) for (const line of page) said.add(line);
  check("the status report has something on every line, in the wizard mode too", blank.length === 0, d.logic.statusReport()[0].join(" / "));
  const long = [...lines].filter((l) => l.length > 21);
  check("the ticker fits its line and always has something to say", long.length === 0 && !lines.has(""), long.join("; ") || `${lines.size} lines`);
  const wide = [...said].filter((l) => widthOf(l, STYLE.small) > 126);
  check("every line on the display can be read", wide.length === 0, wide.join("; ") || `${said.size} lines`);
}

export default function firstbatchSuite(): void {
  belts();
  shots();
  bread();
  modes();
  badMoments();
  ovenHold();
  words();
}
