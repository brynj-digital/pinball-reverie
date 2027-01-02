import { Vec2 } from "planck";
import { EventBus } from "../../src/core/EventBus";
import { FIXED_DT } from "../../src/core/PhysicsWorld";
import { GhostlightLogic } from "../../src/game/ghostlight";
import { Scoring } from "../../src/game/Scoring";
import { MessageScene } from "../../src/render/dmd/DmdScene";
import { STYLE, widthOf } from "../../src/render/dmd/Dots";
import type { SceneText } from "../../src/render/dmd/book";
import { GHOSTLIGHT_SPEC } from "../../src/table/defs/ghostlight";
import rules from "../../design/tables/ghostlight/rules.json";
import { buildRig as buildTable, check } from "../suite";

const SETS = ["bare", "hall", "wood", "ballroom"] as const;
type SetName = (typeof SETS)[number];
type Bat = "left" | "right" | "upper";

/** What the tests reach for inside the rules. */
type Insides = Pick<GhostlightLogic, keyof GhostlightLogic> & {
  set: SetName; act: number; lines: number; shots: number; burning: boolean; laps: number; letters: Set<string>; rung: number;
  dryLit: boolean; getOutReady: boolean; getOutLeft: number; standbyAt: number | null; jackpot: number; prompt: number; touches: number;
  fly(set: SetName): void;
};

function buildRig() {
  const rig = buildTable("ghostlight");
  return { ...rig, logic: rig.logic as unknown as Insides };
}
type Rig = ReturnType<typeof buildRig>;

const deskOf = (rig: Rig) => rig.kickers.find((k) => k.def.id === "desk")!;
const at = (rig: Rig) => rig.ball.body.getPosition();
const rest = (rig: Rig): void => rig.flippers.forEach((f) => f.update(false, rig.t));

/** Let a set stand, the ball out of its way, and the act that goes with it. */
function stand(rig: Rig, set: SetName): void {
  rig.logic.fly(set);
  rig.logic.act = Math.max(0, SETS.indexOf(set) - 1);
  rig.logic.standbyAt = null;
  rig.run(rules.show.changeS + 0.2, () => rest(rig));
}

/** Roll a ball down a bat and flip it from `d` along (m). */
function flip(rig: Rig, bat: Bat, d: number, roll: number, seconds: number, done: () => boolean): boolean {
  const pivot = rig.g.flippers[bat]!;
  const side = bat === "left" ? 1 : -1;
  const rig2 = rig.flippers[bat === "left" ? 0 : bat === "right" ? 1 : 2];
  const [tx, ty] = [Math.cos(0.5) * side, Math.sin(0.5)];
  rig.ball.body.setActive(true);
  const off = 0.0258 - (0.005 * d) / 0.079;
  rig.placeBall(pivot.x + tx * d + Math.sin(0.5) * side * off, pivot.y + ty * d - Math.cos(0.5) * off, tx * roll, ty * roll);
  for (let t = 0; t < seconds; t += FIXED_DT) {
    for (const f of rig.flippers) f.update(f === rig2 && t < 0.3, rig.t);
    rig.step();
    if (done()) return true;
    if (t > 0.5 && at(rig).y > 0.9) return false;
  }
  return false;
}

/** Is there a flip of this bat that makes the shot? How many of 64. */
function reach(set: SetName, bat: Bat, label: string): number {
  let made = 0;
  for (const roll of [0, 0.25, 0.5, 0.8])
    for (let d = 0.02; d <= 0.0821; d += 0.004) {
      const rig = buildRig();
      rig.ball.body.setActive(false); // off the plunger until it lies on the bat
      stand(rig, set);
      if (flip(rig, bat, d, roll, 3, () => rig.state.labels.includes(label))) made++;
    }
  return made;
}

/** The rules by themselves, with the calls the rig has no use for: two balls
 * to ask for, and every word that reaches the display kept. */
function onPaper() {
  const bus = new EventBus();
  const scoring = new Scoring(bus, rules);
  const said: SceneText[] = [];
  const asked = { balls: 0, live: 1, held: false };
  const logic = new GhostlightLogic({
    bus,
    scoring,
    sfx: () => {},
    shake: () => {},
    push: () => {},
    scene: (_key, text = {}) => (said.push(text), new MessageScene([[""]])),
    holdScoop: (_id, open) => (asked.held = open),
    addBalls: (n) => ((asked.balls += n), (asked.live += n)),
    liveBalls: () => asked.live,
  }) as unknown as Insides;
  const labels: string[] = [];
  bus.on("score", ({ label }) => labels.push(label));
  const run = (s: number): void => {
    for (let t = 0; t < s; t += FIXED_DT) logic.update(FIXED_DT);
  };
  const lap = (): void => {
    bus.emit("sensor", { kind: "ramp-entry", ballId: 0 });
    run(1);
    bus.emit("sensor", { kind: "ramp-exit", ballId: 0 });
    run(0.1);
  };
  const line = (id: string): void => bus.emit("hit", { kind: "target", id, ballId: 0 });
  const stairs = (): void => {
    bus.emit("surface", { from: "field", to: "stair", x: 0.247, y: 0.66, z: 0 });
    bus.emit("surface", { from: "stair", to: "air", x: 0.42, y: 0.304, z: 0.034 });
  };
  const turn = (to: "l" | "r"): void => {
    bus.emit("sensor", { kind: "lane", id: `waltz-${to === "l" ? "r" : "l"}`, ballId: 0 });
    run(0.5);
    bus.emit("sensor", { kind: "lane", id: `waltz-${to}`, ballId: 0 });
  };
  const desk = (): void => {
    logic.onCapture("desk");
    run(rules.show.cueHoldS + 0.1);
  };
  const cue = (): void => ["1", "2", "3"].forEach((id) => logic.onRollover(id));
  /** One whole act from the bare stage with STANDBY lit. */
  const playAct = (act: number): void => {
    desk();
    for (let i = 0; i < 4 && !logic.standby; i++) {
      if (act === 0) stairs();
      else if (act === 1) logic.onCapture("hollow");
      else turn(i % 2 ? "l" : "r");
      run(0.2);
    }
    desk();
  };
  const readyAct = (): void => {
    for (let i = 0; i < 3 && !logic.standby; i++) line(String(i + 1));
  };
  return { bus, scoring, logic, said, asked, labels, run, lap, line, stairs, turn, desk, cue, playAct, readyAct };
}

/** Ghost Light: physics first, then the rules (BRIEF.md §2, §3). */
export default function ghostlightSuite(): void {
  // ── the house ──
  {
    const rig = buildRig();
    rest(rig);
    rig.run(0.2);
    rig.ball.body.setLinearVelocity(new Vec2(0, -1.2));
    rig.run(3);
    check("a soft plunge signs the book and comes back", rig.state.labels.includes("SIGN IN") && at(rig).y > 0.95 && at(rig).x < 0.055);
    check("SIGN IN lights a cue light", rig.logic.letters.size === 1);
    rig.ball.body.setLinearVelocity(new Vec2(0, -1.2));
    rig.run(3);
    check("SIGN IN pays once a ball", rig.state.labels.filter((l) => l === "SIGN IN").length === 1);
  }
  for (const set of SETS) {
    const rig = buildRig();
    stand(rig, set);
    rig.serve();
    rig.ball.body.setLinearVelocity(new Vec2(0, -2));
    rig.run(6, () => rig.flippers.forEach((f, i) => f.update(i > 0, rig.t)));
    const p = at(rig);
    check(`${set}: a full plunge lies still on the raised third bat`, Math.hypot(p.x - 0.504, p.y - 0.711) < 0.02 && rig.ball.body.getLinearVelocity().length() < 0.02, `${p.x.toFixed(3)}, ${p.y.toFixed(3)}`);
    check(`${set}: the stage door has shut behind it`, rig.logic.diverterBlade("stagedoor") === "shut");
  }

  // ── every shot of the brief, from the bat it names ──
  const SHOTS: [SetName, Bat, string, string][] = [
    ["bare", "right", "THE HALF", "the desk"], ["hall", "right", "THE HALF", "the desk"],
    ["wood", "right", "THE HALF", "the desk"], ["ballroom", "right", "THE HALF", "the desk"],
    ["bare", "right", "CROSSOVER", "the crossover"], ["bare", "left", "CROSSOVER", "the crossover"], ["bare", "upper", "CROSSOVER", "the crossover"],
    ["bare", "left", "TARGET 1", "fly line 1"], ["ballroom", "left", "TARGET 2", "fly line 2"], ["bare", "upper", "TARGET 3", "fly line 3"],
    ["bare", "upper", "LANE", "C-U-E"], ["bare", "upper", "BUMPER ghost", "the lamp"],
    ["hall", "right", "STAIRS CLIMBED", "the stairs"], ["hall", "left", "KNOCK", "the front door"], ["hall", "upper", "KNOCK", "the front door"],
    ["wood", "left", "HOLLOW TREE", "the hollow tree"], ["wood", "upper", "HOLLOW TREE", "the hollow tree"], ["wood", "right", "HOLLOW TREE", "the hollow tree"],
    ["ballroom", "right", "A FULL TURN", "a full turn"], ["ballroom", "left", "A FULL TURN", "a full turn"], ["ballroom", "upper", "A FULL TURN", "a full turn"],
  ];
  for (const [set, bat, label, name] of SHOTS) {
    const made = reach(set, bat, label);
    check(`${set}: ${bat === "upper" ? "third" : bat} bat makes ${name}`, made > 0, `${made} flips of 64`);
  }

  // ── the saves ──
  {
    const rig = buildRig();
    rest(rig);
    rig.placeBall(0.315, 0.96, 0, 0.5);
    let up = false;
    rig.run(1.5, () => (up ||= at(rig).y < 0.7 && !rig.subways.some((s) => s.carries(rig.ball))));
    check("the lamp throws a lost ball up through the star trap", up && !rig.state.drained);
    check("... and goes out", !rig.logic.burning && !rig.logic.kickerLit("pit") && rig.logic.lamp("ghost") === 0);
    let onBat = false;
    rig.run(2, () => (onBat ||= at(rig).x > 0.33 && at(rig).y > 0.9 && at(rig).y < 0.96));
    check("... and the right bat gets it", onBat);
    rig.state.drained = false;
    rig.placeBall(0.315, 0.96, 0, 0.5);
    rig.run(1);
    check("the next one is lost", rig.state.drained);
    rig.serve();
    check("a ball from the plunger has the lamp lit", rig.logic.burning);
    rig.logic.burning = false;
    for (let i = 0; i < rules.ghostLight.relightHits; i++) rig.bus.emit("hit", { kind: "bumper", id: "ghost" });
    check("five touches on the bare stage light it", rig.logic.burning);
    rig.scoring.muted = true;
    check("a tilted table saves nothing", !rig.logic.kickerLit("pit"));
  }
  for (const down of [true, false]) {
    const rig = buildRig();
    if (down) rig.bus.emit("sensor", { kind: "lane", id: "stagedoor" });
    rig.run(0.3, () => rest(rig));
    rig.placeBall(0.553, 0.67, 0, 0.3);
    if (down) rig.placeBall(0.52, 0.55, 0.1, 0.4);
    let out = false;
    rig.run(1.5, () => (out ||= at(rig).x > 0.53 && at(rig).y > 0.75));
    check(down ? "the iron keeps the ball out of the outlane" : "the outlane is open with the iron up", out !== down);
  }

  // ── a change, with the ball in the desk and with it in the way ──
  {
    const rig = buildRig();
    rest(rig);
    const desk = deskOf(rig);
    rig.placeBall(0.097, 0.6, 0, -0.9);
    rig.run(0.4);
    check("the first desk shot of a game is GO", rig.logic.scene() === "hall" && desk.holding && !rig.logic.standby);
    check("GO lowers the iron", rig.logic.diverterBlade("iron") === "down");
    rig.run(1);
    const before = rig.scenery!.absent.has("collision-wall-stair-back");
    rig.run(1.2);
    check("the hall lands while the ball is held", before && !rig.scenery!.absent.has("collision-wall-stair-back") && desk.holding);
    rig.run(1.2);
    check("the desk lets go by its own timer", !desk.holding);
  }
  {
    // a ball lying where the bandstand lands
    const rig = buildRig();
    rest(rig);
    rig.logic.fly("ballroom");
    rig.run(rules.show.changeS - 0.1);
    rig.run(0.6, () => rig.placeBall(0.3, 0.41));
    const waiting = rig.scenery!.absent.has("collision-wall-bandstand") && !rig.scenery!.absent.has("collision-wall-waltz");
    rig.run(1.5);
    check("a piece waits for the ball under it, the others do not", waiting && !rig.scenery!.absent.has("collision-wall-bandstand"));
  }
  {
    // a rider on the stairs when they go
    const rig = buildRig();
    rest(rig);
    stand(rig, "hall");
    rig.placeBall(0.247, 0.68, -0.25, -1.7);
    rig.run(0.25);
    const riding = rig.ball.height.support !== null && !rig.scenery!.absent.has("stair");
    rig.logic.fly("bare");
    rig.run(0.05);
    const kept = !rig.scenery!.absent.has("stair");
    rig.run(3);
    check("the stairs wait for their rider, then go", riding && kept && rig.scenery!.absent.has("stair"));
  }
  {
    // into the tree as the wood goes: out through the star trap all the same
    const rig = buildRig();
    rest(rig);
    stand(rig, "wood");
    rig.placeBall(0.36, 0.5, 0, -0.8);
    rig.run(0.15);
    const inside = rig.subways.some((s) => s.carries(rig.ball));
    rig.logic.fly("bare");
    let up = false;
    rig.run(0.5, () => (up ||= !rig.subways.some((s) => s.carries(rig.ball)) && Math.hypot(at(rig).x - 0.385, at(rig).y - 0.68) < 0.02));
    check("a ball in the tree comes up though the wood has gone", inside && up);
  }

  // ── DRY holds the ball and lets it go ──
  for (const clever of [false, true]) {
    const rig = buildRig();
    rest(rig);
    const { logic } = rig;
    logic.standbyAt = null;
    for (let i = 0; i < 4; i++) logic.onCapture("desk");
    check("the last call lights DRY", logic.dryLit);
    rig.placeBall(0.097, 0.6, 0, -0.9);
    rig.run(3);
    const held = deskOf(rig).holding && logic.dryActive;
    const sides = "LRRLRLLRRLLR";
    rig.run(20, () => {
      if (clever && logic.dryActive) logic.onFlipper(sides[logic.prompt] === "L" ? "left" : "right");
    });
    const paid = rig.state.labels.filter((l) => l === "PROMPT").length;
    check(
      clever ? "DRY, four right: word perfect, and the ball is let go" : "DRY, no answer: nothing paid, and the ball is let go",
      held && !logic.dryActive && !deskOf(rig).holding && paid === (clever ? 4 : 0) && rig.state.labels.includes("WORD PERFECT") === clever,
      `${paid} prompts`,
    );
  }

  // ── the show, on paper ──
  {
    const p = onPaper();
    const { logic, scoring, labels } = p;
    check("STANDBY is lit when a game starts", logic.standby && logic.lamp("standby") === 1);
    p.desk();
    p.line("1");
    check("a line hit while a set stands is kept for the next act", logic.lines === 1 && logic.scene() === "hall");
    p.stairs();
    check("one climb ends ACT ONE", logic.standby && labels.at(-1) === "STAIRS CLIMBED");
    logic.endBall();
    check("a lost ball costs the show nothing", logic.standby && logic.scene() === "hall" && logic.lines === 1);
    const before = scoring.total;
    p.run(1);
    p.desk();
    check("CURTAIN within 8 s is ON CUE and doubles", labels.at(-1) === "ON CUE" && scoring.total - before === 2 * rules.show.actBonus[0]);
    check("the curtain clears the stage and relights the lamp", logic.scene() === "bare" && logic.burning && logic.act === 1);
    check("the kept line readies ACT TWO at once", logic.standby);
    p.desk();
    for (const id of ["owl", "fox", "hare"]) p.bus.emit("hit", { kind: "bumper", id, ballId: 0 });
    for (const id of ["owl", "fox", "hare"]) p.bus.emit("hit", { kind: "bumper", id, ballId: 0 });
    check("ALL THREE WATCHING counts as one, once an act", labels.filter((l) => l === "ALL THREE WATCHING").length === 1 && logic.shots === 1);
    logic.onCapture("hollow");
    p.run(rules.show.onCueS + 1);
    p.desk();
    check("a late curtain pays the plain bonus", labels.at(-1) === "CURTAIN" && logic.act === 2 && !logic.standby);
    p.line("1");
    check("ACT THREE needs two lines", !logic.standby);
    p.cue();
    check("C-U-E works one of them", logic.standby);
    p.desk();
    p.turn("r");
    p.run(2);
    p.turn("l");
    p.run(2);
    p.turn("l");
    const turns = labels.filter((l) => l === "A FULL TURN" || l === "CHANGE PARTNERS").join();
    check("a turn the other way is CHANGE PARTNERS", turns === "A FULL TURN,CHANGE PARTNERS,A FULL TURN", turns);
    p.desk();
    check("the third curtain lights THE GET OUT", logic.getOutReady && logic.lamp("desk") > 0);
  }

  // ── the three knocks, and shots that are not the shot ──
  {
    const p = onPaper();
    p.desk();
    const knock = (): void => p.bus.emit("sensor", { kind: "lane", id: "door", ballId: 0 });
    knock();
    knock();
    check("two knocks bring nobody in", !p.logic.standby);
    knock();
    check("the third brings a guest in, and ends the act", p.logic.standby && p.labels.includes("A GUEST COMES IN"));
    const q = onPaper();
    q.desk();
    q.bus.emit("surface", { from: "air", to: "stair", x: 0.25, y: 0.35, z: 0.034 });
    q.bus.emit("surface", { from: "stair", to: "air", x: 0.42, y: 0.304, z: 0.034 });
    q.bus.emit("surface", { from: "field", to: "stair", x: 0.247, y: 0.66, z: 0 });
    q.bus.emit("surface", { from: "stair", to: "field", x: 0.247, y: 0.66, z: 0 });
    check("the stairs pay only from foot to top", !q.labels.includes("STAIRS CLIMBED"));
  }

  // ── C-U-E, the crossover and DOUBLE ACT ──
  {
    const p = onPaper();
    const { logic, scoring, labels } = p;
    logic.onRollover("1");
    logic.onFlipper("right");
    check("the bats move the letters", logic.letters.has("2") && !logic.letters.has("1"));
    logic.endBall();
    check("letters outlive the ball", logic.letters.size === 1);
    logic.onRollover("1");
    logic.onRollover("3");
    check("C-U-E opens the stalls and lowers the iron", scoring.multiplier === 2 && logic.diverterBlade("iron") === "down" && logic.letters.size === 0);
    for (let i = 0; i < 8; i++) p.cue();
    check("the house is full at ×6", scoring.multiplier === rules.cue.maxMultiplier);
    p.run(rules.iron.cueS + 0.1);
    check("the iron goes up again", logic.diverterBlade("iron") === "up");
    scoring.multiplier = 1;
    const paid: number[] = [];
    p.bus.on("score", ({ label, points }) => label === "CROSSOVER" && paid.push(points));
    p.lap();
    p.lap();
    p.lap();
    p.lap();
    check("laps double up to three steps", paid.join() === "2500,5000,10000,10000", paid.join());
    p.run(11);
    p.bus.emit("sensor", { kind: "ramp-entry", ballId: 1 });
    p.bus.emit("sensor", { kind: "ramp-exit", ballId: 2 });
    check("two balls do not make one lap", paid.length === 4);
    check("three laps light DOUBLE ACT", logic.doubleReady);
    p.desk();
    check("a waiting cue goes first", !logic.doubleActive && logic.scene() === "hall");
    p.desk();
    check("DOUBLE ACT brings on one more ball", logic.doubleActive && p.asked.balls === 1 && scoring.eclipseFactor === 2);
    p.line("1");
    p.lap();
    check("lines and laps build the jackpot", logic.jackpot === rules.doubleAct.jackpot + 2 * rules.doubleAct.jackpotStep);
    for (let i = 0; i < 3; i++) p.stairs();
    check("the main shot is the jackpot and leaves the act alone", labels.filter((l) => l === "JACKPOT").length === 3 && logic.shots === 0 && !logic.standby);
    p.desk();
    check("three jackpots bring the CURTAIN CALL", labels.at(-1) === "CURTAIN CALL");
    p.asked.live = 1;
    p.run(0.1);
    check("DOUBLE ACT ends with one ball", !logic.doubleActive && scoring.eclipseFactor === 1);
  }
  {
    const p = onPaper();
    for (let i = 0; i < 3; i++) p.lap();
    p.desk();
    p.desk();
    p.run(rules.doubleAct.capS);
    check("two balls for ever: DOUBLE ACT still ends", !p.logic.doubleActive);
    // the sims have one ball and no way to ask for more
    const rig = buildRig();
    rig.logic.standbyAt = null;
    rig.logic.laps = rules.doubleAct.lapsNeeded;
    rig.logic.onCapture("desk");
    rig.run(1);
    const on = rig.logic.doubleActive;
    rig.run(rules.doubleAct.oneBallS);
    check("with one ball DOUBLE ACT is a timed spell", on && !rig.logic.doubleActive && rig.scoring.eclipseFactor === 1);
  }

  // ── THE GET OUT ──
  const toGetOut = () => {
    const p = onPaper();
    for (let act = 0; act < 3; act++) {
      p.readyAct();
      p.playAct(act);
    }
    p.logic.burning = false;
    return p;
  };
  {
    const p = toGetOut();
    const { logic, labels } = p;
    check("the whole play can be put on", logic.getOutReady, labels.filter((l) => /CUE|CURTAIN/.test(l)).join());
    logic.onCapture("desk");
    p.run(3);
    check("THE GET OUT: the clock waits for the change and the desk", logic.getOutActive && logic.getOutLeft === rules.getOut.startS);
    check("... with the lamp lit and the iron down", logic.burning && logic.diverterBlade("iron") === "down");
    p.run(5);
    const order: string[] = [logic.scene()];
    p.turn("l");
    order.push(logic.scene());
    p.run(3);
    logic.onCapture("hollow");
    order.push(logic.scene());
    p.run(3);
    p.stairs();
    order.push(logic.scene());
    p.run(3);
    check("strikes go from the last set to the first", order.join() === "ballroom,wood,hall,bare", order.join());
    p.bus.emit("hit", { kind: "bumper", id: "ghost", ballId: 0 });
    check("touching the lamp locks up", labels.at(-1) === "LOCK UP" && !logic.getOutActive);
    p.run(0.1);
    check("the play begins again, harder", logic.act === 0 && p.scoring.eclipseFactor === 1 && !logic.standby && logic.dmdStatus().endsWith("LINES 0/1"), logic.dmdStatus());
    p.line("1");
    p.desk();
    p.stairs();
    check("... with two climbs for ACT ONE", !logic.standby);
  }
  {
    const p = toGetOut();
    p.desk();
    p.run(rules.getOut.startS + 1);
    check("THE GET OUT runs out by itself", !p.logic.getOutActive && p.logic.scene() === "bare" && p.logic.act === 0);
    const q = toGetOut();
    q.desk();
    q.run(3);
    q.logic.endBall();
    check("... and ends with the ball", !q.logic.getOutActive && q.logic.scene() === "bare" && q.logic.act === 0 && q.scoring.eclipseFactor === 1);
    const r = toGetOut();
    r.desk();
    r.turn("l");
    r.run(2);
    r.logic.onCapture("hollow");
    r.run(2);
    for (let i = 0; i < rules.getOut.knocksToStrike; i++) r.bus.emit("sensor", { kind: "lane", id: "door", ballId: 0 });
    check("two knocks strike the hall", r.logic.scene() === "bare" && r.logic.getOutActive);
  }

  // ── a new ball, a new game, and looking without touching ──
  {
    const p = toGetOut();
    const { logic } = p;
    p.lap();
    p.lap();
    logic.onRollover("2");
    p.desk();
    p.turn("l");
    p.run(4);
    logic.resetGame();
    p.scoring.reset();
    p.run(3);
    const fresh = onPaper();
    fresh.run(3);
    check(
      "a new game starts from nothing",
      logic.dmdStatus() === fresh.logic.dmdStatus() && JSON.stringify(logic.statusReport()) === JSON.stringify(fresh.logic.statusReport()) &&
        logic.scene() === "bare" && logic.burning && !logic.ironDown && !logic.dryLit && !logic.getOutReady,
      logic.dmdStatus(),
    );
  }
  {
    const p = toGetOut();
    const faults: string[] = [];
    const look = (when: string): void => {
      const plain = (): string => JSON.stringify(Object.entries(p.logic).filter(([k]) => k !== "ctx").map(([k, v]) => [k, v instanceof Set || v instanceof Map ? [...v] : v]));
      const was = plain();
      const l = p.logic;
      for (const d of GHOSTLIGHT_SPEC.geometry.lamps) if (!(l.lamp(d.id) >= 0 && l.lamp(d.id) <= 1)) faults.push(`${when}: lamp ${d.id} ${l.lamp(d.id)}`);
      for (const d of GHOSTLIGHT_SPEC.geometry.parts!) {
        const a = l.part(d.id)?.alpha ?? 1;
        if (!(a >= 0 && a <= 1)) faults.push(`${when}: part ${d.id} ${a}`);
      }
      for (const id of ["1", "2", "3"]) l.laneLit(id);
      for (const id of ["desk", "pit", "hollow"]) l.kickerLit(id);
      l.diverterBlade("iron"); l.diverterBlade("stagedoor"); l.scene(); l.darkness(); l.musicState(); l.intensity(); l.modeRemaining(); l.statusReport();
      const mode = l.dmdMode();
      const lines = [l.dmdStatus(), mode?.title ?? "", ...l.statusReport().flat()];
      for (const line of lines) if (widthOf(line, STYLE.small) > 126) faults.push(`${when}: "${line}" is too long`);
      if ((mode?.title.length ?? 0) > 14 || (mode?.label?.length ?? 0) > 8) faults.push(`${when}: mode ${mode?.title} ${mode?.label}`);
      if (plain() !== was) faults.push(`${when}: looking changed something`);
    };
    look("get out lit");
    for (let i = 0; i < 12; i++) {
      p.run(0.35);
      look(`lit ${i}`);
    }
    p.desk();
    look("ballroom");
    p.turn("l");
    look("striking");
    p.run(3);
    look("wood");
    p.logic.onCapture("hollow");
    p.run(3);
    look("hall");
    p.stairs();
    p.run(3);
    look("lamp");
    p.bus.emit("hit", { kind: "bumper", id: "ghost" });
    for (let i = 0; i < 3; i++) p.lap();
    p.desk();
    look("double act");
    for (let i = 0; i < 3; i++) p.lap();
    look("call due");
    p.desk();
    p.asked.live = 1;
    p.run(0.1);
    for (let i = 0; i < 4; i++) p.desk();
    p.logic.onCapture("desk");
    for (let i = 0; i < 40; i++) {
      p.run(0.45);
      look(`dry ${i}`);
      if (i % 3 === 0) p.logic.onFlipper("left");
    }
    p.logic.onCapture("pit");
    p.logic.onSkillShot("signin", 0.3);
    check("looking at the rules changes nothing, and every line fits", faults.length === 0, faults.slice(0, 4).join("; "));
    // every prompt, and every word said on the way
    for (let game = 0; game < 4; game++) {
      p.logic.dryLit = true;
      p.logic.onCapture("desk");
      p.run(20);
    }
    const long = [...new Set(p.said.flatMap((t) => [t.caption ?? "", t.sub ?? ""]))].filter((w) => widthOf(w, STYLE.small) > 126);
    check("everything the rules say fits the panel", long.length === 0 && p.said.length > 60, long.join("; ") || `${p.said.length} scenes`);
    check("no extended hold is left open", !p.asked.held);
  }
}
