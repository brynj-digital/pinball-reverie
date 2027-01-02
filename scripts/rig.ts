/**
 * The headless table that simcheck, soak, gridcheck and entcheck play on: the
 * real entities in the real physics, wired the way Game wires them, without a
 * screen or a sound. Kept in step with Game by hand, in this one place.
 *
 * `buildMachine` is the hardware alone, with any number of balls on it;
 * `buildRig` adds the table's own rules and everything that reports to them.
 */
import { readFileSync } from "node:fs";
import { EventBus } from "../src/core/EventBus";
import { PhysicsWorld, FIXED_DT } from "../src/core/PhysicsWorld";
import { buildTableFromSvg } from "../src/table/DevTable";
import { Ball } from "../src/entities/Ball";
import { Belt } from "../src/entities/Belt";
import { Bumper } from "../src/entities/Bumper";
import { Disc } from "../src/entities/Disc";
import { Diverter } from "../src/entities/Diverter";
import { DropTargetBank } from "../src/entities/DropTargetBank";
import { Flipper } from "../src/entities/Flipper";
import { Kicker } from "../src/entities/Kicker";
import { Lift } from "../src/entities/Lift";
import { Magnet } from "../src/entities/Magnet";
import { Scenery } from "../src/entities/Scenery";
import { Slingshot } from "../src/entities/Slingshot";
import { Spinner } from "../src/entities/Spinner";
import { Subway } from "../src/entities/Subway";
import { Scoring } from "../src/game/Scoring";
import type { TableLogic } from "../src/game/TableLogic";
import { ballsMeet, contactApplies, sensorApplies } from "../src/table/Surfaces";
import { onPlayfieldSide, type Pt, type TableGeometry } from "../src/table/geometry";
import type { TableId, TableSpec } from "../src/table/specs";
import { DEFAULT_TUNING } from "../src/tuning";

export const playfieldSvg = (id: TableId): string =>
  readFileSync(new URL(`../design/tables/${id}/playfield.svg`, import.meta.url), "utf8");

/** What the hardware asks the rules every step. */
export type Asked = Pick<
  Partial<TableLogic>,
  "magnetLit" | "magnetFling" | "discSpin" | "beltSpeed" | "scene" | "diverterBlade"
>;

export function buildMachine(g: TableGeometry, svg: string) {
  const t = { ...DEFAULT_TUNING };
  const bus = new EventBus();
  const pw = new PhysicsWorld(bus, t);
  const table = buildTableFromSvg(pw.world, t, svg, g);

  // ── balls: as many as you like, each resolved by the id on its fixture ──
  const balls: Ball[] = [];
  const byId = new Map<number, Ball>();
  let nextId = 0;
  const addBall = (at: Pt = g.table.spawn): Ball => {
    const b = new Ball(pw.world, t, at, table.surfaces, nextId++);
    // M11: support changes feed logic + resense touching banded sensors
    b.height.onChange = (from, to) => {
      const p = b.body.getPosition();
      bus.emit("surface", { from, to, x: p.x, y: p.y, z: b.height.z });
      for (const tag of pw.sensorsTouching(b.body)) {
        if ((tag.zMin !== undefined || tag.zMax !== undefined) && sensorApplies(tag, b.height.z))
          bus.emit("sensor", { kind: tag.kind, id: tag.id, zMin: tag.zMin, zMax: tag.zMax, ballId: b.id });
      }
    };
    balls.push(b);
    byId.set(b.id, b);
    return b;
  };
  /** Take a ball off the table. Between steps only. */
  const removeBall = (b: Ball): void => {
    balls.splice(balls.indexOf(b), 1);
    byId.delete(b.id);
    b.destroy(pw.world);
  };
  const ball = addBall();
  /** The ball an event is about; one that names none was made up by a test,
   * and means the first. Undefined once that ball has been removed. */
  const ballOf = (id?: number): Ball | undefined => (id === undefined ? ball : byId.get(id));
  pw.setZGate((tag, x, y, ballTag) => {
    const { height } = ballOf(ballTag?.ballId) ?? ball;
    if (tag.kind === "ball") return ballsMeet(height, (ballOf(tag.ballId) ?? ball).height);
    return contactApplies(tag, table.surfaces, x, y, height.z);
  });

  const bat = (side: "left" | "right", at: Pt, far = false) => new Flipper(pw.world, table.body, side, t, at, undefined, far);
  const flippers = [bat("left", g.flippers.left), bat("right", g.flippers.right)];
  const { upper, mini, far } = g.flippers;
  if (upper) flippers.push(new Flipper(pw.world, table.body, upper.side, t, upper, upper.z));
  if (mini) flippers.push(bat("left", mini.left), bat("right", mini.right));
  if (far) flippers.push(bat("left", far.left, true), bat("right", far.right, true));

  const bumpers = g.bumpers.map((d) => new Bumper(pw.world, d));
  const slings = g.slings.map((d) => new Slingshot(pw.world, d));
  const bank = new DropTargetBank(pw.world, pw, bus, g.dropTargets);
  const spinner = new Spinner(bus);
  const path = (id: string) => table.profiles.find((p) => p.name === id)!;
  const kickers = g.kickers.map((d) => new Kicker(d));
  const subways = g.subways.map((d) => new Subway(d, path(d.id)));
  const diverters = (g.diverters ?? []).map((d) => new Diverter(pw.world, pw, d, table.diverterBlades, t));
  const lifts = (g.lifts ?? []).map((d) => new Lift(d, path(d.id)));
  const magnets = (g.magnets ?? []).map((d) => new Magnet(d));
  const discs = (g.discs ?? []).map((d) => new Disc(d));
  const belts = (g.belts ?? []).map((d) => new Belt(d));
  const scenery = g.scenery && new Scenery(pw, g.scenery, table.pieces, bumpers, slings);

  /** Held or carried by something, so neither drained nor stuck. */
  const captive = (b: Ball): boolean =>
    kickers.some((k) => k.holds(b)) || subways.some((s) => s.carries(b)) ||
    lifts.some((l) => l.carries(b)) || magnets.some((m) => m.holds(b));
  const cancelHolds = (): void => {
    for (const k of kickers) k.cancel();
    for (const s of subways) s.cancel();
    for (const l of lifts) l.cancel();
    for (const m of magnets) m.cancel();
  };

  /** One fixed step of the world and the hardware. Flippers are the caller's. */
  const step = (ask: Asked): void => {
    pw.update(
      FIXED_DT,
      () => {
        for (const b of balls) b.height.applyForces(b.body);
        for (const m of magnets) m.applyForces(balls);
        for (const d of discs) d.applyForces(balls);
        for (const b of belts) b.applyForces(balls);
      },
      () => {
        for (const b of balls) {
          const p = b.body.getPosition();
          const v = b.body.getLinearVelocity();
          b.height.step(FIXED_DT, p.x, p.y, Math.hypot(v.x, v.y));
        }
      },
    );
    bank.update(FIXED_DT);
    for (const k of kickers) k.update(FIXED_DT, t);
    for (const s of subways) s.update(FIXED_DT);
    for (const l of lifts) l.update(FIXED_DT);
    for (const m of magnets) {
      m.lit = ask.magnetLit?.(m.def.id) ?? false;
      m.flingDir = ask.magnetFling?.(m.def.id) ?? null;
      m.update(FIXED_DT, balls);
    }
    for (const d of discs) {
      d.spin = ask.discSpin?.(d.def.id) ?? 0;
      d.update(FIXED_DT);
    }
    for (const b of belts) b.speed = ask.beltSpeed?.(b.def.id) ?? 0;
    scenery?.update(FIXED_DT, ask.scene?.(), balls.filter((b) => !captive(b)));
    for (const dv of diverters) dv.setBlade(ask.diverterBlade?.(dv.def.id) ?? dv.def.initial, balls);
    spinner.update(FIXED_DT);
    for (const s of slings) s.update(FIXED_DT);
    for (const b of bumpers) b.update(FIXED_DT);
  };

  /** Turn the world (1 as built, -1 over). As in Game, a drain that opens
   * under a ball already inside it takes that ball. */
  const turn = (scale: number): void => {
    const open = Math.sign(pw.gravityScale);
    pw.setGravityScale(scale);
    if (Math.sign(scale) === open) return;
    for (const b of [...balls])
      for (const { kind, id } of pw.sensorsTouching(b.body))
        if (kind === "drain") bus.emit("sensor", { kind, id, ballId: b.id });
  };

  return {
    g, t, bus, pw, table, ball, balls, addBall, removeBall, ballOf, flippers, bumpers, slings, bank, spinner,
    kickers, subways, diverters, lifts, magnets, discs, belts, scenery, captive, cancelHolds, step, turn,
  };
}

export interface RigOptions {
  /** A playfield to use instead of the table's own. */
  svg?: string;
  /** Stands in for the ball saver, which is Game's. */
  saverActive?: () => boolean;
  /** The rules opened or closed an extended scoop hold (a video mode). */
  onHoldScoop?: (id: string, open: boolean) => void;
  /** A ball went out through a drain that was open. It is still there. */
  onDrain?: (ball: Ball) => void;
}

export function buildRig(spec: TableSpec, opts: RigOptions = {}) {
  const g = spec.geometry;
  const m = buildMachine(g, opts.svg ?? playfieldSvg(spec.id));
  const { t, bus, pw, ball, ballOf, kickers, subways, lifts } = m;
  const scoring = new Scoring(bus, spec.scoring);
  const logic: TableLogic = spec.createLogic({
    bus,
    scoring,
    sfx: () => {},
    saverActive: () => opts.saverActive?.() ?? false,
    liveBalls: () => m.balls.filter((b) => b.body.isActive()).length,
    shake: () => {},
    push: () => {},
    scene: () => ({ update: () => true }),
    holdScoop: (id, open) => {
      const k = kickers.find((k) => k.def.id === id);
      opts.onHoldScoop?.(id, open);
      if (open) k?.beginExtendedHold();
      else k?.release();
    },
  });
  // magnet captures notify logic, as in Game (snag awards + light consume)
  for (const mag of m.magnets) mag.onCapture = () => logic.onCapture?.(mag.def.id);

  bus.on("sensor", ({ kind, id, zMin, zMax, ballId }) => {
    const b = ballOf(ballId);
    if (!b || !sensorApplies({ zMin, zMax }, b.height.z)) return;
    // captive balls are exempt, as in Game: saving subways cross the drain zone
    if (kind === "drain" && !m.captive(b) && pw.drainOpen(id)) opts.onDrain?.(b);
    if (kind === "spinner") m.spinner.trip(b.body.getLinearVelocity().y);
    if (kind === "kicker" && id) {
      const k = kickers.find((k) => k.def.id === id);
      // Made-up kicker events in the rules tests fire with the ball parked on
      // the plunger saddle: only a ball on the playfield can be captured by
      // one. (Not "near the scoop": the hatch catches at the outlane bottom
      // but fires from the chute above.)
      const there = ballId !== undefined || onPlayfieldSide(g.table, b.body.getPosition().x);
      if (k && there && logic.kickerLit(id) && k.capture(b)) logic.onCapture?.(id);
    }
    if (kind === "subway" && id) {
      const s = subways.find((s) => s.def.id === id);
      if (s && logic.kickerLit(id) && s.capture(b)) logic.onCapture?.(id);
    }
    if (kind === "lift" && id) {
      const l = lifts.find((l) => l.def.id === id);
      if (l && logic.kickerLit(id) && l.capture(b)) logic.onCapture?.(id);
    }
    if (kind === "rollover" && id) logic.onRollover(id);
    if (kind === "skill" && id) {
      const v = b.body.getLinearVelocity();
      logic.onSkillShot?.(id, Math.hypot(v.x, v.y));
    }
  });
  bus.on("hit", ({ kind, id, ballId }) => {
    const b = ballOf(ballId);
    if (!b) return;
    if (kind === "bumper") m.bumpers.find((e) => e.def.id === id)?.kick(b, pw, t.bumperKick);
    if (kind === "sling")
      m.slings.find((s) => s.def.id === id)?.kick(b, pw, t.slingKick * (logic.slingBoost?.() ?? 1));
    if (kind === "target") m.bank.onHit(id);
  });

  /** As Game.served: the ball starts upright, and gravity stays so until the
   * rules agree. */
  let served = false;
  return {
    ...m,
    spec,
    scoring,
    logic,
    /** One fixed step of the table and its rules. */
    step(): void {
      m.step(logic);
      scoring.update(FIXED_DT);
      logic.update(FIXED_DT);
      const want = logic.gravity?.() ?? 1;
      if (served && want !== 1) return;
      served = false;
      m.turn(want);
    },
    /** Put the first ball back on the plunger. */
    serve(): void {
      m.cancelHolds();
      served = true;
      pw.setGravityScale(1);
      ball.reset();
      bus.emit("ballSpawn", {});
    },
  };
}
