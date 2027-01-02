/** The Sandglass: the turn and its caps, the three ways home, the pans, every
 * shot from its bat both ways up, and the rules from first ball to long day. */
import { Vec2 } from "planck";
import { FIXED_DT } from "../../src/core/PhysicsWorld";
import { EventBus } from "../../src/core/EventBus";
import { Scoring } from "../../src/game/Scoring";
import type { SceneText } from "../../src/render/dmd/book";
import { STYLE, widthOf } from "../../src/render/dmd/Dots";
import { SANDGLASS_SPEC } from "../../src/table/defs/sandglass";
import rules from "../../design/tables/sandglass/rules.json";
import { buildRig, check } from "../suite";

const G = SANDGLASS_SPEC.geometry;
const SECONDS_TO_LAND = 1.2;
const mm = (v: number) => (v * 1000).toFixed(0);

type Rig = ReturnType<typeof rigAt>;

/** A table with a ball in play that has been to the noon end. */
function rigAt(sand = 0) {
  const rig = buildRig("sandglass");
  rig.serve();
  const { bus, logic } = rig;
  const grains = () => (logic.intensity!() * rules.sand.cap);
  const earn = (n: number) => {
    for (let i = 0; i < n; i++) bus.emit("hit", { kind: "bumper", id: "none" });
  };
  const lane = (id: string) => bus.emit("sensor", { kind: "lane", id });
  const roll = (id: string) => {
    bus.emit("sensor", { kind: "rollover", id });
  };
  const at = () => rig.ball.body.getPosition();
  rig.placeBall(0.3, 0.9);
  lane("lipnoon");
  earn(Math.max(0, sand - rules.sand.start));
  /** Up the road from the end the ball is at, or down it. */
  const road = (from: "noon" | "night") => {
    lane(from === "noon" ? "roadnoon" : "roadnight");
    roll("1");
  };
  /** Turn the glass by a shot through the neck, and wait until the ball has
   * been let go and has crossed the far lip. */
  const turnOver = () => {
    rig.placeBall(0.272, 0.7, -0.15, -1.2);
    rig.run(rules.turn.holdS + 0.6);
  };
  return { ...rig, grains, earn, lane, roll, road, at, turnOver };
}

/** The same rules without a table, for what the sims cannot do: extra balls. */
function rulesAlone() {
  const bus = new EventBus();
  const scoring = new Scoring(bus, SANDGLASS_SPEC.scoring);
  const said: SceneText[] = [];
  const ctx = { balls: 1, saver: false, scoops: 0 };
  let now = 0;
  /** When the display was last given something, and what had been said by then. */
  const pushes: { at: number; prio: number; said: number }[] = [];
  const logic = SANDGLASS_SPEC.createLogic({
    bus, scoring, sfx: () => {}, shake: () => {},
    push: (_scene, prio = 1) => void pushes.push({ at: now, prio, said: said.length }),
    scene: (_key, text = {}) => (said.push(text), { update: () => true }),
    holdScoop: (_id, open) => (ctx.scoops += open ? 1 : -1),
    addBalls: (n) => (ctx.balls += n),
    liveBalls: () => ctx.balls,
    saverActive: () => ctx.saver,
  });
  const run = (s: number, each?: () => void) => {
    for (let i = 0; i < Math.round(s / FIXED_DT); i++) {
      now += FIXED_DT;
      logic.update(FIXED_DT);
      each?.();
    }
  };
  const lane = (id: string, ballId?: number) => bus.emit("sensor", { kind: "lane", id, ballId });
  /** When a caption was put up first, and how important it was. */
  const shown = (caption: string) => pushes[pushes.findIndex((p) => said.slice(0, p.said).some((q) => q.caption === caption))];
  const capture = (id: string) => {
    const lit = logic.kickerLit(id);
    if (lit) logic.onCapture!(id);
    return lit;
  };
  const lamp = () => bus.emit("sensor", { kind: "target", id: "lamp1" });
  const kiln = () => bus.emit("bankComplete", {});
  const grains = () => logic.intensity!() * rules.sand.cap;
  const earn = (n: number) => {
    for (let i = 0; i < n; i++) bus.emit("hit", { kind: "bumper", id: "1" });
  };
  const road = (from: "noon" | "night") => {
    lane(from === "noon" ? "roadnoon" : "roadnight");
    bus.emit("sensor", { kind: "rollover", id: "1" });
  };
  const newBall = () => {
    logic.endBall();
    scoring.multiplier = 1;
    bus.emit("ballSpawn", {});
  };
  /** Down to the noon end, fill up, and up through the neck into the night. */
  const toNight = (sand = 60) => {
    lane("lipnoon");
    earn(Math.max(0, Math.ceil(sand - grains())));
    const turned = capture("pivotup");
    run(rules.turn.holdS + 0.1);
    lane("lipnight");
    return turned;
  };
  const toNoon = () => {
    while (grains() > rules.home.litBelow) run(1);
    lane("lipnight");
    const home = capture("pivotdown");
    run(rules.turn.holdS + 0.1);
    lane("lipnoon");
    return home;
  };
  const allGoods = () => {
    kiln();
    run(rules.well.refillS + 2);
    capture("well");
    road("noon");
  };
  logic.resetGame();
  scoring.reset();
  bus.emit("ballSpawn", {});
  return { bus, scoring, logic, said, shown, ctx, run, lane, capture, lamp, kiln, grains, earn, road, newBall, toNight, toNoon, allGoods };
}
type Rules = ReturnType<typeof rulesAlone>;

const gravity = (r: { logic: Rules["logic"] }) => r.logic.gravity!();
const standing = (r: Rig) => r.diverters.map((d) => d.blade).join();

function launchChecks(): void {
  const reached: string[] = [];
  const back: string[] = [];
  for (let v = 1.6; v <= 2.001; v += 0.05) {
    const r = rigAt();
    r.serve();
    r.run(0.1);
    r.ball.body.setLinearVelocity(new Vec2(0, -v));
    let down = false;
    r.run(9, () => (down ||= r.at().y > 1.05 && r.at().x < 0.52));
    if (!down && !r.state.drained) reached.push(v.toFixed(2));
  }
  check("every plunge from 1.6 m/s up reaches the noon end", reached.length === 0, reached.join(" "));
  for (const v of [0.9, 1.1, 1.3]) {
    const r = rigAt();
    r.serve();
    r.run(0.1);
    r.ball.body.setLinearVelocity(new Vec2(0, -v));
    r.run(6);
    if (r.at().x < 0.527 || r.ball.body.getLinearVelocity().length() > 0.02) back.push(String(v));
  }
  check("a soft plunge comes back to the plunger", back.length === 0, back.join(" "));
}

function turnChecks(): void {
  const r = rigAt(30);
  const score = r.scoring.total;
  r.placeBall(0.272, 0.7, -0.15, -1.2);
  const seen: number[] = [];
  let heldAt = -1;
  let releasedAt = -1;
  let t = 0;
  let still = 0;
  r.run(4, () => {
    t += FIXED_DT;
    seen.push(r.pw.gravityScale);
    const held = r.captive(r.ball);
    if (held && heldAt < 0) heldAt = t;
    if (!held && heldAt > 0 && releasedAt < 0) releasedAt = t;
    if (held && t > heldAt + 0.5) still = Math.max(still, Math.hypot(r.at().x - 0.26, r.at().y - 0.617));
  });
  const jump = Math.max(...seen.slice(1).map((g, i) => Math.abs(g - seen[i])));
  check("a shot through the neck turns the glass by hand", r.state.labels.includes("TURN") && r.scoring.total - score >= rules.turn.byHand, r.state.labels.join());
  check("the ball is held for the whole turn", Math.abs(releasedAt - heldAt - rules.turn.holdS) < 0.05 && still < 0.002, `${(releasedAt - heldAt).toFixed(2)} s`);
  check("gravity goes over in one smooth sweep", jump < 0.02 && seen.every((g, i) => i === 0 || g <= seen[i - 1] + 1e-9) && Math.abs(seen.at(-1)! + rules.turn.nightGravity) < 1e-6, `largest step ${jump.toFixed(3)}, ends at ${seen.at(-1)!.toFixed(2)}`);
  check("both caps have changed by then", standing(r) === "night,night", standing(r));
  r.run(SECONDS_TO_LAND);
  check("the ball is let go towards the hanging bats", r.at().y < 0.2 && !r.state.drained, `at ${mm(r.at().x)},${mm(r.at().y)}`);

  const short = rigAt(19);
  short.placeBall(0.272, 0.7, -0.15, -1.2);
  short.run(1);
  check("19 grains do not turn it", short.pw.gravityScale === 1 && !short.state.labels.includes("TURN"));
  const fell = rigAt(30);
  const before = fell.scoring.total;
  fell.lane("lipnoon");
  fell.road("noon"); // round by the road, and into the neck from above
  fell.lane("lipnight");
  const road = fell.scoring.total - before;
  fell.logic.onCapture!("pivotup");
  check("a ball that falls in from above is paid as a fall", fell.scoring.total - before - road === rules.turn.byFall, `${fell.scoring.total - before - road}`);

  // the price goes up, and the saver keeps it dark
  const rule = rulesAlone();
  const prices: number[] = [];
  for (let i = 0; i < 5; i++) {
    rule.lane("lipnoon");
    while (!rule.logic.kickerLit("pivotup")) rule.earn(1);
    prices.push(Math.round(rule.grains()));
    rule.toNight(0);
    rule.toNoon();
  }
  check("each turn costs more sand than the last, up to 35", prices.join() === [...rules.turn.price, rules.turn.price.at(-1)].join(), prices.join());
  rule.earn(60);
  rule.ctx.saver = true;
  check("no turn while the ball saver runs", !rule.logic.kickerLit("pivotup"));
}

function firstShiftChecks(): void {
  const r = rulesAlone();
  r.ctx.saver = true;
  check("ball one has to earn its turn", !r.logic.kickerLit("pivotup"));
  r.newBall();
  check("from ball two the first turn is free, launched ball, saver and all", r.capture("pivotup") && r.grains() >= rules.turn.freeGrains, `${r.grains()} grains`);
  r.run(3);
  r.newBall();
  check("and only the first", !r.logic.kickerLit("pivotup"));
  const turned = rulesAlone();
  turned.toNight(30);
  turned.newBall();
  check("nobody gets one who has turned the glass already", !turned.logic.kickerLit("pivotup"));
}

/** Wherever the ball is when the sand runs out, it falls home. */
function homeChecks(): void {
  const late: string[] = [];
  for (const [x, y] of [[40, 600], [80, 400], [250, 130], [300, 260], [450, 180], [492, 230], [186, 70], [262, 560], [262, 680], [150, 860], [470, 880], [380, 470], [494, 60], [100, 90]]) {
    const r = rigAt(20);
    r.turnOver();
    while (r.grains() > 0.2) r.run(0.1, () => r.placeBall(x / 1000, y / 1000));
    let home = false;
    r.state.drained = false;
    r.run(7, () => (home ||= r.at().y > 1.05 || r.captive(r.ball) && r.at().y > 0.8));
    if (!home || r.pw.gravityScale !== 1 || standing(r) !== "noon,noon") late.push(`${x},${y}: ${mm(r.at().x)},${mm(r.at().y)} ${standing(r)}`);
  }
  check("when the sand is out the ball falls home from anywhere", late.length === 0, late.join("; "));

  const r = rulesAlone();
  r.toNight(60);
  check("HOME is dark with more than 20 grains", !r.logic.kickerLit("pivotdown"));
  const s0 = r.grains();
  r.run(10);
  check("a grain a second runs out at midnight", Math.abs(s0 - r.grains() - 10) < 0.02, `${(s0 - r.grains()).toFixed(2)} in 10 s`);
  while (r.grains() > 14.5) r.run(0.25);
  const total = r.scoring.total;
  check("HOME is lit from 20 down", r.capture("pivotdown"));
  check("LAST GRAINS pays for every second left", r.scoring.total - total === rules.home.points + 15 * rules.home.perSecond, String(r.scoring.total - total));
  check("a day is done, scores double, and the glass is empty", r.scoring.multiplier === 2 && r.grains() === 0, `×${r.scoring.multiplier}`);
  r.run(3);
  r.toNight(30);
  r.run(32);
  check("a night that runs dry is a day too", r.scoring.multiplier === 3 && gravity(r) > 0, `×${r.scoring.multiplier}`);
  for (let i = 0; i < 5; i++) {
    r.toNight();
    r.toNoon();
  }
  check("the days stop at 6", r.scoring.multiplier === rules.days.maxMultiplier);
  r.newBall();
  check("days keep from ball to ball", r.scoring.multiplier === rules.days.maxMultiplier);
}

function capChecks(): void {
  // the sand runs out with a ball among the hanging bats: the arch waits
  const r = rigAt(20);
  r.turnOver();
  while (r.grains() > 0.1) r.run(0.05, () => r.placeBall(0.3, 0.2));
  let shutOn = false;
  r.run(4, () => (shutOn ||= r.diverters[0].blade === "noon" && r.at().y < 0.2));
  check("the arch does not shut on a ball behind it", !shutOn && r.diverters[0].blade === "noon");
  // and the way out of the noon end is open at once
  const low = rigAt(20);
  low.turnOver();
  while (low.grains() > 0.1) low.run(0.05, () => low.placeBall(0.25, 0.94));
  low.run(0.2, () => low.placeBall(0.25, 0.94));
  check("the bowl opens at once, whatever lies in it", low.diverters[1].blade === "noon");
  // a ball in the mouth of the launch lane is not walled in for the night
  const lane = rigAt(30);
  lane.turnOver();
  check("nothing is left behind the wedge", standing(lane) === "night,night");
}

function panChecks(): void {
  const lost = (r: Rig, y: number) => {
    r.state.drained = false;
    r.placeBall(0.3, y, 0, y > 0.6 ? 0.6 : -0.6);
    r.run(1.6);
    return r.state.drained;
  };
  const far = 0.09;
  const near = 1.16;
  const r = rigAt(50);
  r.turnOver();
  check("the pan is free after a turn", !lost(r, far) && r.grains() > 45, `${r.grains().toFixed(0)} grains`);
  const s0 = r.grains();
  check("once: the next costs 15 grains", !lost(r, far) && s0 - r.grains() > rules.pan.cost, `${(s0 - r.grains()).toFixed(1)} grains`);
  while (r.grains() > 14) r.run(0.25, () => r.placeBall(0.3, 0.5));
  check("under 15 grains the ball is lost", lost(r, far));
  const home = rigAt(20);
  home.turnOver();
  home.placeBall(0.25, 0.5, 0, 1);
  home.run(rules.turn.holdS + 0.5);
  check("it is free again on the way home", gravity(home) === 1 && !lost(home, near));
  check("once", lost(home, near));
  const noon = rigAt(40);
  check("there is none at noon without a turn", lost(noon, near));
  // in the fork behind a resting bat, when the glass turns and long after
  for (const when of ["at the turn", "long after the turn", "after a tilt"])
    for (const x of [0.186, 0.35]) {
      const fork = rigAt(20);
      fork.turnOver();
      while (fork.grains() > 0.1) fork.run(0.05, () => fork.placeBall(x, 0.06));
      fork.scoring.muted = when === "after a tilt";
      if (when !== "at the turn") fork.run(3, () => fork.placeBall(0.291, 0.251));
      fork.placeBall(x, 0.03);
      fork.run(6);
      check(`a ball behind a hanging bat (x ${mm(x)}) is swept up ${when}`, fork.at().y > 0.6 || fork.state.drained, `at ${mm(fork.at().x)},${mm(fork.at().y)}`);
    }
}

function awningChecks(): void {
  const r = rigAt();
  const fall = () => {
    r.state.drained = false;
    r.placeBall(0.026, 1.05, 0, 0.3);
    r.run(1.5);
    return r.state.drained;
  };
  check("THE AWNING throws an outlane ball back", !fall() && r.at().y < 0.9, `at ${mm(r.at().x)},${mm(r.at().y)}`);
  check("once", fall());
  const rule = rulesAlone();
  rule.capture("awning");
  for (const id of ["1", "2", "3"]) rule.logic.onRollover(id);
  rule.lane("lipnoon");
  check("N-O-O-N lights it again", rule.logic.kickerLit("awning") && rule.logic.laneLit("1") === 0);
  rule.toNight(60);
  for (const id of ["1", "5", "6"]) rule.logic.onRollover(id);
  const s0 = rule.grains();
  rule.lane("lipnoon");
  check("the midnight letters are the same four", rule.grains() === Math.min(60, s0 + 10) && rule.logic.laneLit("5") === 0, `${s0.toFixed(0)} to ${rule.grains().toFixed(0)}`);
  const shift = rulesAlone();
  shift.logic.onRollover("1");
  shift.logic.onFlipper!("right");
  const right = shift.logic.laneLit("2") > 0 && shift.logic.laneLit("5") > 0 && shift.logic.laneLit("1") === 0;
  shift.logic.onFlipper!("left");
  check("the flippers shift the lit letters", right && shift.logic.laneLit("1") > 0 && shift.logic.laneLit("2") === 0);
}

/** Roll the ball on to a bat, press at every possible moment, and see what
 * the shots find. */
function shots(r0: () => Rig, side: 0 | 1, from: [number, number], v: [number, number]): Set<string> {
  const found = new Set<string>();
  for (let press = 10; press < 130; press++) {
    const r = r0();
    r.state.sensors.length = r.state.hits.length = r.state.labels.length = 0;
    r.placeBall(from[0] / 1000, from[1] / 1000, v[0], v[1]);
    let n = 0;
    const bats = () => r.flippers.forEach((f, i) => f.update(i % 2 === side && n >= press && n < press + 24, r.t));
    r.run(press / 120, () => (n++, bats()));
    if (Math.abs(r.at().y - (gravity(r) > 0 ? 1.16 : 0.09)) > 0.06 || r.state.drained) continue; // not on the bat yet, or gone
    r.state.sensors.length = 0;
    r.run(1.5, () => (n++, bats()));
    for (const s of [...r.state.sensors, ...r.state.hits, ...r.state.labels]) found.add(s);
  }
  return found;
}

function shotChecks(): void {
  const noon = () => rigAt(0);
  const night = () => {
    const r = rigAt(60);
    r.turnOver();
    r.road("night");
    return r;
  };
  const right = shots(noon, 1, [400, 1094], [0, 0]);
  check("noon, right bat: the neck, the well and the road", ["lane:lipnight", "BUCKET", "THE ROAD"].every((s) => right.has(s)), [...right].join(" "));
  const left = shots(noon, 0, [78, 1080], [0, 0.3]);
  check("noon, left bat: the neck and the kiln", ["lane:lipnight", "target:1", "target:2", "target:3"].every((s) => left.has(s)), [...left].join(" "));
  const farLeft = shots(night, 0, [120, 156], [0, 0]);
  check("midnight, left bat: the neck, the urn, the crowd and the lamps", ["lane:lipnoon", "TEA", "bumper:1", "bumper:2", "LAMP"].every((s) => farLeft.has(s)), [...farLeft].join(" "));
  const farRight = shots(night, 1, [442, 190], [0, -0.3]);
  check("midnight, right bat: the urn, the bell and the lamps", ["TEA", "THE ROAD", "LAMP"].every((s) => farRight.has(s)), [...farRight].join(" "));
}

function skillChecks(): void {
  const plunge = (r: Rig, v: number) => {
    r.ball.body.setLinearVelocity(new Vec2(0, -v));
    r.run(5);
    return r.state.labels.filter((l) => l === "A FAIR MEASURE").length;
  };
  const r = rigAt();
  r.serve();
  r.run(0.1);
  const s0 = r.grains();
  check("a soft plunge fills the jar", plunge(r, 1.2) === 1 && r.grains() === s0 + rules.skill.grains, `${s0} to ${r.grains()} grains`);
  check("once a ball", plunge(r, 1.2) === 1);
  const hard = rigAt();
  hard.serve();
  hard.run(0.1);
  check("a hard one does not, and uses up the chance", plunge(hard, 1.38) === 0 && plunge(hard, 1.2) === 0);
}

function sandChecks(): void {
  const r = rulesAlone();
  const gain = (act: () => void) => {
    const s0 = r.grains();
    act();
    return Math.round(r.grains() - s0);
  };
  const { sand } = rules;
  r.lane("lipnoon");
  check("every shot at noon is worth its grains",
    gain(() => r.earn(1)) === sand.bumper && gain(() => r.bus.emit("hit", { kind: "target", id: "1" })) === sand.target && gain(r.kiln) === sand.bank &&
    gain(() => r.capture("well")) === sand.well && gain(() => r.road("noon")) === sand.road && gain(() => r.road("night")) === 0 &&
    gain(() => { for (let i = 0; i < 8; i++) r.bus.emit("spinnerTick", {}); }) === 2);
  r.earn(99);
  check("the glass holds 60", r.grains() === sand.cap);
  r.newBall();
  check("a new ball keeps at most 15", r.grains() === sand.carryMax, `${r.grains()}`);
  r.toNight(60);
  r.run(10);
  const s0 = r.grains();
  r.earn(5);
  r.kiln();
  check("nothing is earned at midnight", r.grains() === s0);
  r.newBall();
  r.newBall();
  const empty = rulesAlone();
  empty.toNight(30);
  empty.run(33);
  empty.newBall();
  check("and starts with at least 10", empty.grains() === sand.start);
}

function marketChecks(): void {
  const r = rulesAlone();
  r.allGoods();
  const lit = (ids: string[]) => ids.every((id) => r.logic.lamp(id) > 0.5);
  check("glass, water and copper are made at noon", lit(["glass", "water", "copper"]));
  r.newBall();
  check("goods keep from ball to ball", lit(["glass", "water", "copper"]));
  r.toNight(50);
  const s0 = r.grains();
  const paid = () => {
    const t0 = r.scoring.total;
    return () => r.scoring.total - t0;
  };
  let p = paid();
  r.lamp();
  check("the first sale of a night pays 15,000 and 8 grains", p() === rules.points.target + rules.sales.ladder[0] && Math.abs(r.grains() - s0 - 8) < 0.01, `${p()}`);
  p = paid();
  r.road("noon"); // up the road is not where the bell is, upside down
  const wrongWay = p();
  r.road("night");
  check("the bell is rung from above, for 30,000", p() - wrongWay === rules.points.orbit + rules.points.rollover + rules.sales.ladder[1], `${p() - wrongWay}`);
  check("still one buyer to go", r.logic.musicState!() === "main" && r.ctx.balls === 1);
  r.run(1);
  const sand = r.grains();
  r.capture("urn");
  r.run(0.1);
  check("the third sale opens MARKET NIGHT: three balls", r.logic.musicState!() === "multiball" && r.ctx.balls === 3);
  r.run(5);
  check("the sand stands still and scores double", r.grains() === Math.min(60, sand + 8) && r.scoring.eclipseFactor === 2, `${r.grains()} of ${sand + 8}`);
  check("the pan is free, and goes on being so", r.capture("catchnight") && r.capture("catchnight") && r.grains() > 20);
  check("the neck turns nothing", !r.logic.kickerLit("pivotdown"));
  r.ctx.balls = 1;
  r.run(0.1);
  check("balls that slip past a busy pan in that time are made good", r.ctx.balls === 3 && r.logic.musicState!() === "multiball");
  p = paid();
  r.lamp();
  r.lamp();
  check("each buyer pays one jackpot", p() === 2 * (rules.market.jackpot + 2 * rules.points.target), `${p()}`);
  r.road("night");
  r.capture("urn");
  p = paid();
  r.lane("lipnight");
  r.lane("lipnoon");
  check("then the neck pays the super", p() === 2 * rules.market.super, `${p()}`);
  check("and the three are lit again", r.logic.kickerLit("urn"));
  r.run(rules.market.freePanS - 5.5); // 5.2 s have gone
  const s1 = r.grains();
  r.capture("catchnight");
  check("the pan is free to the end of its time", r.grains() === s1);
  r.run(0.5);
  r.capture("catchnight");
  check("and then has its price again", Math.abs(s1 - r.grains() - rules.pan.cost) < 0.01);
  r.ctx.balls = 1;
  r.run(0.1);
  check("the market closes with one ball left", r.logic.musicState!() === "main" && r.scoring.eclipseFactor === 1 && r.grains() >= rules.market.sandAfter - 0.2);

  // the next one wants two of each
  let nights = 0;
  while (r.logic.musicState!() !== "multiball" && nights < 5) {
    nights++;
    r.toNoon();
    r.allGoods();
    r.toNight(60);
    r.lamp();
    r.road("night");
    r.capture("urn");
    r.run(2);
  }
  check("the next market takes two sales to each buyer", nights === 2, `${nights} nights`);

  // one ball, as in the sims: three timed shots, then it closes by itself
  const one = rigAt(60);
  one.bus.emit("bankComplete", {});
  one.road("noon");
  one.logic.onCapture!("well");
  one.turnOver();
  one.bus.emit("sensor", { kind: "target", id: "lamp1" });
  one.road("night");
  one.logic.onCapture!("urn");
  let open = 0;
  one.run(40, () => (open += one.logic.musicState!() === "multiball" ? FIXED_DT : 0));
  check("with one ball the market runs its 30 s and closes", Math.abs(open - rules.market.durationS) < 0.1 && one.state.modeEvents.join() === "marketStart,marketEnd", `${open.toFixed(1)} s`);
}

function cupChecks(): void {
  const lightCups = (r: Rules) => {
    for (let i = 0; i < rules.well.rungs.length; i++) {
      r.capture("well");
      r.run(rules.well.holdS + rules.well.refillS + 0.1);
    }
  };
  const r = rulesAlone();
  const total = r.scoring.total;
  lightCups(r);
  check("the well climbs its ladder", r.scoring.total - total === rules.well.rungs.reduce((s, q) => s + q.points, 0));
  r.toNight(60);
  r.capture("urn");
  check("SPRING lights the cup game at the urn", r.ctx.scoops === 1 && r.logic.musicState!() === "mode");
  r.run(2);
  Object.assign(r.logic, { sand: 18 });
  r.lane("lipnight");
  check("a second ball cannot turn the glass meanwhile", !r.logic.kickerLit("pivotdown"));
  const sand = r.grains();
  let length = 2;
  r.run(20, () => (length += r.logic.musicState!() === "mode" ? FIXED_DT : 0));
  const total2 = r.ctx.scoops;
  check("it ends by itself, and lets the ball go", total2 === 0 && length < 17, `${length.toFixed(1)} s`);
  check("no sand runs during it", sand - r.grains() < 20 + 2 - length + 0.1, `${(sand - r.grains()).toFixed(1)} grains`);
  check("it is not lit twice", r.logic.lamp("urn") < 0.5);

  // read the cards and follow the bead, as a player would
  const CUPS = ["LEFT", "MIDDLE", "RIGHT"];
  for (const honest of [true, false]) {
    const p = rulesAlone();
    lightCups(p);
    p.toNight(60);
    const before = p.scoring.total;
    p.said.length = 0;
    p.capture("urn");
    const sale = p.scoring.total - before;
    let bead = -1;
    let read = 0;
    p.run(20, () => {
      for (; read < p.said.length; read++) {
        const { caption = "", sub = "" } = p.said[read];
        if (caption.startsWith("THE BEAD IS")) bead = CUPS.findIndex((c) => sub.includes(c));
        if (caption.startsWith("NOW THEY SWAP")) {
          const [a, b] = CUPS.map((c, i) => (sub.includes(c) ? i : -1)).filter((i) => i >= 0);
          bead = bead === a ? b : bead === b ? a : bead;
        }
        if (caption.startsWith("WHICH CUP") && honest && bead !== 1) p.logic.onFlipper!(bead === 0 ? "left" : "right");
        if (caption.startsWith("WHICH CUP") && !honest) p.logic.onFlipper!(bead === 0 ? "right" : "left");
      }
    });
    const won = p.scoring.total - before - sale;
    check(honest ? "the cards tell the truth: following the bead wins all three" : "and the wrong cup wins nothing",
      won === (honest ? rules.cups.rounds.length * rules.cups.roundValue : 0), String(won));
  }

  // on the table: the urn holds on, and lets go at the end
  const t = rigAt(60);
  for (let i = 0; i < 4; i++) t.logic.onCapture!("well");
  t.turnOver();
  t.placeBall(0.15, 0.52, 0, -0.4);
  t.run(8);
  const held = t.captive(t.ball);
  let side = "";
  t.run(9, () => {
    if (!side && t.at().y < 0.13) side = t.at().x > 0.3 ? "right" : "elsewhere";
  });
  check("the urn holds the ball for the game, then drops it on the right bat", t.state.videoModes === 1 && held && side === "right", `${t.state.videoModes} games, ${side}`);
}

/** Three days, a market and a cup game: what the long day asks for. */
function readyForLongDay(): Rules {
  const r = rulesAlone();
  for (let i = 0; i < 3; i++) {
    r.capture("well");
    r.run(17);
  }
  for (let day = 0; day < 3; day++) {
    r.allGoods();
    r.toNight(60);
    if (day === 0) {
      r.lamp();
      r.road("night");
      r.capture("urn");
      r.run(rules.market.freePanS + 0.1);
      r.ctx.balls = 1;
      r.run(0.1);
      r.run(17);
      r.capture("urn");
      r.run(17);
    }
    r.toNoon();
  }
  return r;
}

function longDayChecks(): void {
  const r = readyForLongDay();
  check("three days, a market and a cup game loosen the glass", r.logic.dmdStatus!()!.length > 0 && r.grains() === 0 && r.logic.kickerLit("pivotup"), r.logic.dmdStatus!());
  const early = rulesAlone();
  early.toNight();
  early.toNoon();
  check("nothing less does", !early.logic.kickerLit("pivotup"));
  r.capture("pivotup");
  r.run(rules.turn.holdS + 0.1);
  check("the next turn starts THE LONG DAY", r.logic.musicState!() === "wizard" && gravity(r) < 0);
  check("with both pans free and nothing to stop the ball", ["catchnoon", "catchnight"].every((id) => r.logic.kickerLit(id)) && ["pivotup", "pivotdown", "well", "urn"].every((id) => !r.logic.kickerLit(id)));
  const multiplier = r.scoring.multiplier;
  let total = r.scoring.total;
  const pays: number[] = [];
  for (let i = 0; i < 6; i++) {
    const [near, far] = gravity(r) < 0 ? ["lipnight", "lipnoon"] : ["lipnoon", "lipnight"];
    r.lane(near);
    const g = Math.sign(gravity(r));
    r.lane(far);
    r.run(0.6);
    pays.push((r.scoring.total - total) / (2 * multiplier));
    if (Math.sign(gravity(r)) === g) pays.push(-1);
    total = r.scoring.total;
  }
  const L = rules.longDay;
  check("each crossing turns the glass and pays 5,000 more", pays.slice(0, 5).join() === [0, 1, 2, 3, 4].map((i) => L.jackpot + i * L.jackpotStep).join(), pays.join());
  check("the sixth is A FULL DAY", pays[5] === L.jackpot + 5 * L.jackpotStep + L.fullDay, String(pays[5]));
  check("the clock grows, never past 90 s", r.logic.modeRemaining!() > 60 && r.logic.modeRemaining!() <= L.maxS, `${r.logic.modeRemaining!().toFixed(0)} s`);
  const g0 = Math.sign(gravity(r));
  r.run(L.selfTurnS - 1);
  const held = Math.sign(gravity(r)) === g0;
  r.run(2.5);
  check("left alone it turns by itself after 12 s", held && Math.sign(gravity(r)) === -g0);
  r.run(100);
  check("it ends, with noon at the bottom", r.logic.musicState!() === "main" && gravity(r) === 1 && r.scoring.eclipseFactor === 1);
  check("the days stay, and the three conditions start again", r.scoring.multiplier === multiplier && !r.logic.kickerLit("pivotup"));

  // on the table with one ball and nobody at the buttons
  const t = rigAt(60);
  const ready = readyForLongDay();
  Object.assign(t.logic, { daysDone: 3, marketDone: true, cupsDone: true });
  t.turnOver();
  let on = 0;
  let turns = 0;
  let was = -1;
  let drained = false;
  t.run(60, () => {
    on += t.logic.musicState!() === "wizard" ? FIXED_DT : 0;
    const way = Math.sign(t.pw.gravityScale) || was;
    if (way !== was && t.logic.musicState!() === "wizard") turns++;
    was = way;
    if (t.logic.musicState!() === "wizard") drained ||= t.state.drained;
  });
  check("with one ball and no hands it turns, loses nothing and ends", on > 30 && on < 60 && turns >= 2 && !drained && ready.logic.kickerLit("pivotup"), `${on.toFixed(0)} s, ${turns} turns`);
}

/** Two things at once, or in the wrong order. */
function mixedChecks(): void {
  const lines = (r: Rules, s = 10) => {
    const seen = new Set<string>();
    r.run(s, () => {
      const mode = r.logic.dmdMode!();
      seen.add(mode ? `${mode.title}: ${mode.label}` : (r.logic.dmdStatus!() ?? ""));
    });
    return [...seen];
  };
  const full = rulesAlone();
  full.lane("lipnoon");
  full.earn(20);
  full.ctx.saver = true;
  const early = lines(full);
  check("the display does not ask for a shot the saver keeps dark", !full.logic.kickerLit("pivotup") && early.every((l) => !/IS LIT|SHOOT/.test(l)), early.join("; "));
  full.ctx.saver = false;
  const due = lines(full);
  check("and asks for it once it is lit", full.logic.lamp("turn") > 0 && due.includes("SHOOT THE NECK"), due.join("; "));

  const road = rulesAlone();
  road.lane("roadnight");
  road.lane("roadnoon");
  road.earn(20);
  check("a launched ball that went down the road has been to the noon end", road.logic.kickerLit("pivotup"));

  const pay = (r: Rules) => {
    const t0 = r.scoring.total;
    r.capture("pivotup");
    return r.scoring.total - t0;
  };
  const stray = rulesAlone();
  stray.lane("lipnoon", 7); // an extra ball, lost there
  stray.lane("lipnoon");
  stray.earn(20);
  stray.road("noon");
  stray.lane("lipnight");
  const fell = pay(stray);
  check("a fall is paid as a fall, whatever became of another ball", fell === rules.turn.byFall, String(fell));

  const cupGame = (r: Rules) => {
    Object.assign(r.logic, { cupLit: true });
    r.toNight(40);
    r.capture("urn");
    r.run(3);
  };
  const served = rulesAlone();
  cupGame(served);
  served.bus.emit("ballSpawn", {});
  served.run(0.1);
  check("a ball served in the middle of the cup game ends it", served.ctx.scoops === 0 && served.logic.musicState!() === "main");
  const tilted = rulesAlone();
  cupGame(tilted);
  tilted.scoring.muted = true;
  tilted.run(0.1);
  check("a tilt ends it too, and lets go of the ball", tilted.ctx.scoops === 0 && tilted.logic.musicState!() === "main");

  const well = rulesAlone();
  well.lane("lipnoon");
  well.earn(rules.turn.price[0] - rules.sand.start - 1);
  const sips = well.said.length;
  well.capture("well");
  well.run(8);
  const [cup, lit] = [well.said[sips].caption!, "TURN IS LIT"].map((c) => well.shown(c));
  check("TURN IS LIT waits until the well has had its say", !!lit && lit.at - cup.at > 2.5, lit ? `${(lit.at - cup.at).toFixed(1)} s later` : "never said");
  const second = rulesAlone();
  second.newBall();
  second.run(2);
  const before = second.shown("YOUR FIRST SHIFT");
  second.bus.emit("launch", { power: 1 });
  second.run(0.1);
  check("the free turn of ball two is announced as it is launched", !before && !!second.shown("YOUR FIRST SHIFT"));

  const both = rulesAlone();
  both.capture("well");
  both.toNight(20);
  const asked = lines(both, 8);
  check("with HOME lit and water in hand the display asks for both", ["HOME IS LIT: NECK", "SELL WATER: URN"].every((l) => asked.includes(l)), asked.join("; "));
}

function resetChecks(): void {
  // a saved ball is served without the last one having ended
  const r = rigAt(50);
  r.turnOver();
  r.serve();
  r.run(0.1);
  check("a ball saved at midnight is served at noon", r.pw.gravityScale === 1 && standing(r) === "noon,noon" && r.grains() <= rules.sand.carryMax, `${standing(r)}, ${r.grains()} grains`);

  const fresh = look(rulesAlone().logic);
  const modes: [string, (r: Rules) => void][] = [
    ["a market", (q) => { q.allGoods(); q.toNight(60); q.lamp(); q.road("night"); q.capture("urn"); q.run(3); }],
    ["a cup game", (q) => { for (let i = 0; i < 4; i++) { q.capture("well"); q.run(17); } q.toNight(60); q.capture("urn"); q.run(4); }],
    ["a turn", (q) => { q.toNight(30); q.newBall(); q.lane("lipnoon"); q.earn(40); q.capture("pivotup"); q.run(1); }],
  ];
  for (const [name, start] of modes) {
    const q = rulesAlone();
    start(q);
    q.newBall();
    q.run(0.05);
    check(`a ball lost in ${name} leaves nothing running`, gravity(q) === 1 && q.logic.diverterBlade!("nightcap") === "noon" && q.logic.musicState!() === "main" && q.ctx.scoops === 0 && q.scoring.eclipseFactor === 1);
    start(q);
    q.logic.resetGame();
    q.scoring.reset();
    q.bus.emit("ballSpawn", {});
    check(`a new game after ${name} starts from nothing`, look(q.logic) === fresh);
  }
  const long = readyForLongDay();
  long.capture("pivotup");
  long.run(5);
  long.logic.resetGame();
  long.scoring.reset();
  long.bus.emit("ballSpawn", {});
  check("a new game after the long day starts from nothing", look(long.logic) === fresh);

  const tilted = rulesAlone();
  tilted.toNight(60);
  tilted.scoring.muted = true;
  check("a tilt puts out the pan, the pivot and the awning", ["catchnight", "pivotup", "pivotdown", "awning", "urn", "well"].every((id) => !tilted.logic.kickerLit(id)));
}

/** Everything a player can see of the rules but the time of day. */
function look({ logic }: { logic: Rules["logic"] } | Rules): string;
function look(logic: Rules["logic"]): string;
function look(of: { logic: Rules["logic"] } | Rules["logic"]): string {
  const logic = "logic" in of ? of.logic : of;
  const lamps = [...(G.lamps ?? []).map((l) => l.id)].filter((id) => logic.lamp(id) > 0);
  return JSON.stringify([lamps, G.rollovers.map((q) => logic.laneLit(q.id)), logic.statusReport!(), logic.intensity!(), logic.gravity!(), logic.musicState!()]);
}

function getterChecks(): void {
  const dump = (logic: object) =>
    JSON.stringify(logic, (key, v) => (key === "ctx" ? undefined : v instanceof Map || v instanceof Set ? [...v] : typeof v === "function" ? "f" : v));
  const states: [string, () => Rules][] = [
    ["noon", () => rulesAlone()],
    ["the turn", () => { const r = rulesAlone(); r.lane("lipnoon"); r.earn(40); r.capture("pivotup"); r.run(0.7); return r; }],
    ["midnight", () => { const r = rulesAlone(); r.allGoods(); r.toNight(60); return r; }],
    ["the market", () => { const r = rulesAlone(); r.allGoods(); r.toNight(60); r.lamp(); r.road("night"); r.capture("urn"); r.run(1); return r; }],
    ["the cup game", () => { const r = rulesAlone(); for (let i = 0; i < 4; i++) { r.capture("well"); r.run(17); } r.toNight(60); r.capture("urn"); r.run(5); return r; }],
    ["the long day", () => { const r = readyForLongDay(); r.capture("pivotup"); r.run(5); return r; }],
  ];
  const wrong: string[] = [];
  const long: string[] = [];
  const fits = (line: string | undefined, width: number, style = STYLE.small) => {
    if (line && widthOf(line, style) > width) long.push(line);
  };
  for (const [name, make] of states) {
    const r = make();
    const { logic } = r;
    const before = dump(logic);
    for (let i = 0; i < 3; i++) {
      for (const { id } of G.lamps ?? []) logic.lamp(id);
      for (const { id } of G.rollovers) logic.laneLit(id);
      for (const { id } of [...G.kickers, ...G.subways]) logic.kickerLit(id);
      for (const { id } of G.diverters ?? []) logic.diverterBlade!(id);
      for (const { id } of G.parts ?? []) logic.part!(id);
      logic.gravity!(); logic.darkness!(); logic.musicState!(); logic.intensity!(); logic.modeRemaining!(); logic.musicBend!();
      logic.awake!("noon"); logic.dmdStatus!(); logic.dmdMode!(); logic.statusReport!();
    }
    if (dump(logic) !== before) wrong.push(name);
    // and what it says while it lasts
    r.run(12, () => {
      const mode = logic.dmdMode!();
      fits(logic.dmdStatus!(), 128, STYLE.tiny);
      if ((logic.dmdStatus!() ?? "").length > 21) long.push(logic.dmdStatus!()!);
      if (mode) {
        fits(mode.title, 84, STYLE.small);
        if ((mode.label ?? "").length > 8) long.push(mode.label!);
        if (!(mode.left <= mode.total + 1e-6) || mode.left < 0) wrong.push(`${name}: ${mode.left.toFixed(1)} of ${mode.total}`);
      }
    });
    for (const page of logic.statusReport!()) for (const line of page) fits(line, 126);
    for (const { caption, sub } of r.said) [caption, sub].forEach((line) => fits(line, 126));
    if (name !== "midnight" && logic.awake!("noon") === logic.awake!("night")) wrong.push(`${name}: both bands awake`);
  }
  check("looking at the rules changes nothing", wrong.length === 0, wrong.join("; "));
  check("every line the rules can say fits the display", long.length === 0, [...new Set(long)].join("; "));
  const dumb = states.filter(([, make]) => {
    const r = make();
    return !r.logic.dmdStatus!() && !r.logic.dmdMode!();
  });
  check("the display always has something to say", dumb.length === 0, dumb.map(([n]) => n).join());
}

/** The heap, the gauge and the thread say what the numbers say. */
function pictureChecks(): void {
  const r = rulesAlone();
  const part = (id: string) => r.logic.part!(id)!;
  r.lane("lipnoon");
  r.earn(20);
  r.run(0.1);
  check("at noon the heap lies on the floor", Math.abs(part("sand-noon").level! - 0.5) < 1e-6 && part("sand-noon").alpha === 1 && part("stream").alpha === 0);
  r.capture("pivotup");
  let flips = 0;
  let way = 1;
  let shown = 0;
  r.run(2.5, () => {
    const s = Math.sign(part("sand-noon").level!);
    if (s !== way) {
      flips++;
      shown = part("sand-noon").alpha!;
    }
    way = s;
  });
  check("it goes over to the neck end unseen, as gravity passes nought", flips === 1 && way === -1 && shown < 0.1, `alpha ${shown.toFixed(2)}`);
  r.lane("lipnight");
  r.run(10);
  check("the thread runs and the far heap grows", part("stream").alpha === 1 && part("sand-night").level! < -0.15 && part("gauge").level! < 0.35);
}

export default function sandglassSuite(): void {
  launchChecks();
  turnChecks();
  firstShiftChecks();
  homeChecks();
  capChecks();
  panChecks();
  awningChecks();
  shotChecks();
  skillChecks();
  sandChecks();
  marketChecks();
  cupChecks();
  longDayChecks();
  mixedChecks();
  resetChecks();
  getterChecks();
  pictureChecks();
}
