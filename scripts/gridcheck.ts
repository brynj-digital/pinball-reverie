/**
 * Trap finder (`npm run gridcheck [table] [grid mm]`, every table by default):
 * puts a ball at rest on every free spot of a 15 mm grid, on the field and on
 * the ramps, in every state the table can be in, and lets go. Nobody touches a
 * flipper and the rules are asleep, so within 20 s each ball must have gone
 * down a drain, been captured, or come to rest where a player can reach it: on
 * a bat that answers the buttons, or on the plunger. (Bumpers can keep one busy for longer, so a ball
 * that is still on the move then gets a minute in all.) What is left over is a
 * trap, printed in the SVG's own millimetres with a place to drop a ball that
 * ends up there.
 *
 * All the balls share a world and pass through one another, which is what
 * makes it quick. Soak finds the traps that take speed to get into; this finds
 * the ones a slow ball rolls into, without waiting for the one in a thousand.
 */
import { pathToFileURL } from "node:url";
import type { ChainShape, CircleShape, PolygonShape } from "planck";
import { EventBus } from "../src/core/EventBus";
import { FIXED_DT, type FixtureTag } from "../src/core/PhysicsWorld";
import type { Ball } from "../src/entities/Ball";
import { reaches, type Outline } from "../src/entities/Scenery";
import { Scoring } from "../src/game/Scoring";
import type { TableLogic } from "../src/game/TableLogic";
import { parseTableSvg } from "../src/table/SvgCollision";
import { contactApplies, sensorApplies, surfaceHeightNear, type Surface } from "../src/table/Surfaces";
import { BALL_RADIUS, inBox, inShooterLane, mustBeClear, type Pt, type TableGeometry, type TableState } from "../src/table/geometry";
import { TABLE_ORDER, TABLE_SPECS, type TableId, type TableSpec } from "../src/table/specs";
import { buildMachine, playfieldSvg } from "./rig";

const LIMIT_S = 20;
const MOVING_LIMIT_S = 60;
/** Slower than this is at rest, though a belt may still be tugging at it (m/s). */
const STILL = 0.03;
/** With everyone as good as motionless for this long, the rest is known (s):
 * nothing on the table changes while nothing on it moves. */
const QUIET_S = 3;
/** A ball can come down exactly on the end of a wall and balance there, as no
 * real one does. So whatever is at rest is moved this far to either side (m)
 * and let go again: it is trapped if it still gets nowhere. */
const NUDGE = 0.0005;
/** Planck looks at every contact of a world for every fast one, so the cost
 * of a world grows with the square of the crowd in it. */
const CROWD = 120;
/** Fineness of the map of where a ball can be at all (m). */
const CELL = 0.003;
/** How far the map lets a ball into a wall: the solver's own tolerance. */
const SLACK = 0.0003;
/** Every belt is tried both ways at the speed the rules use, or at this. */
const BELT_SPEED = 0.35;

export interface Trap {
  /** Where the balls ended up, and where one of them started. */
  at: Pt;
  from: Pt;
  count: number;
  /** "" at rest; else what it was doing. */
  how: string;
  /** Ids of what it lies against. */
  on: string[];
}

export interface GridReport {
  state: string;
  dropped: number;
  traps: Trap[];
}

type Full = Required<Omit<TableState, "from">> & Pick<TableState, "from">;
type Machine = ReturnType<typeof buildMachine>;
interface Solid {
  tag: FixtureTag;
  outline: Outline;
}

/** The table's rules, fresh out of the box and deaf to what happens. */
function sleepingLogic(spec: TableSpec): TableLogic {
  const bus = new EventBus();
  return spec.createLogic({
    bus,
    scoring: new Scoring(bus, spec.scoring),
    sfx: () => {},
    shake: () => {},
    push: () => {},
    scene: () => ({ update: () => true }),
  });
}

// ── the states a table can be in ──

/** What the belts do: as at load, and after either flipper, then everything
 * one way, the other way and parked. */
function beltRuns(spec: TableSpec): Record<string, number>[] {
  const belts = spec.geometry.belts ?? [];
  const read = (side?: "left" | "right") => {
    const logic = sleepingLogic(spec);
    if (side) logic.onFlipper?.(side);
    for (let i = 0; i < 3 / FIXED_DT; i++) logic.update(FIXED_DT);
    return Object.fromEntries(belts.map((b) => [b.id, logic.beltSpeed?.(b.id) ?? 0]));
  };
  const seen = [read(), read("left"), read("right")];
  const all = (sign: number) =>
    Object.fromEntries(belts.map((b) => [b.id, sign * (Math.max(...seen.map((s) => Math.abs(s[b.id]))) || BELT_SPEED)]));
  const runs = [...seen, all(1), all(-1), Object.fromEntries(belts.map((b) => [b.id, 0]))];
  const key = (r: Record<string, number>) => belts.map((b) => r[b.id].toFixed(3)).join();
  return runs.filter((r, i) => runs.findIndex((o) => key(o) === key(r)) === i);
}

const product = <T, U>(as: T[], bs: U[]): [T, U][] => as.flatMap((a) => bs.map((b): [T, U] => [a, b]));

/** Every state to try, each spelled out in full. */
export function tableStates(spec: TableSpec): Full[] {
  const g = spec.geometry;
  const asleep = sleepingLogic(spec);
  const diverters = g.diverters ?? [];
  const runs = beltRuns(spec);
  const start: Full = {
    name: "as it starts",
    gravity: 1,
    scene: g.scenery ? asleep.scene?.() ?? g.scenery.initial : "",
    blades: Object.fromEntries(diverters.map((d) => [d.id, asleep.diverterBlade?.(d.id) ?? d.initial])),
    belts: runs[0],
  };
  if (g.states)
    return g.states.map((s) => ({
      ...start, ...s, blades: { ...start.blades, ...s.blades }, belts: { ...start.belts, ...s.belts },
    }));

  const scenes = g.scenery ? [...g.scenery.sets, ""] : [""];
  const gravities: (1 | -1)[] = g.flippers.far ? [1, -1] : [1];
  const blades = diverters.reduce<Record<string, string>[]>(
    (sofar, d) => product(sofar, [...d.blades]).map(([b, blade]) => ({ ...b, [d.id]: blade })), [{}]);
  return product(product(scenes, gravities), product(blades, runs)).map(([[scene, gravity], [blade, belts]]) => ({
    name: [
      ...(g.scenery ? [`scene ${scene || "bare"}`] : []),
      ...(gravities.length > 1 ? [`gravity ${gravity}`] : []),
      ...Object.entries(blade).map(([id, b]) => `${id} ${b}`),
      ...(runs.length > 1 ? [`belts ${Object.values(belts).map((v) => v.toFixed(2)).join(" ")}`] : []),
    ].join(", ") || "as it starts",
    scene, gravity, blades: blade, belts,
  }));
}

/** What a table's own list of states forgets to try. */
export function untried(g: TableGeometry, states: Full[]): string[] {
  const out: string[] = [];
  const want = (ok: boolean, what: string) => void (ok || out.push(what));
  for (const set of g.scenery ? [...g.scenery.sets, ""] : [])
    want(states.some((s) => s.scene === set), `scene ${set || "bare"}`);
  for (const d of g.diverters ?? [])
    for (const b of d.blades) want(states.some((s) => s.blades[d.id] === b), `${d.id} ${b}`);
  if (g.flippers.far) for (const v of [1, -1]) want(states.some((s) => s.gravity === v), `gravity ${v}`);
  for (const b of g.belts ?? [])
    for (const sign of [1, -1]) want(states.some((s) => s.belts[b.id] * sign > 0), `belt ${b.id} ${sign > 0 ? "forwards" : "backwards"}`);
  return out;
}

/** A table with nothing on it, standing in this state. */
function machineIn(g: TableGeometry, svg: string, state: Full): Machine {
  const m = buildMachine(g, svg);
  m.removeBall(m.ball);
  for (const f of m.flippers) f.update(false, m.t);
  const settle = Math.ceil(((g.scenery?.changeS ?? 0) + 0.1) / FIXED_DT);
  for (let i = 0; i < settle; i++) m.step(asks(state));
  m.turn(state.gravity);
  return m;
}

const asks = (s: Full) => ({
  scene: () => s.scene,
  diverterBlade: (id: string) => s.blades[id],
  beltSpeed: (id: string) => s.belts[id],
});

// ── where a ball can be ──

function solidsOf(m: Machine): Solid[] {
  const out: Solid[] = [];
  for (let body = m.pw.world.getBodyList(); body; body = body.getNext()) {
    if (!body.isActive()) continue;
    for (let f = body.getFixtureList(); f; f = f.getNext()) {
      if (f.isSensor()) continue;
      const tag = (f.getUserData() as FixtureTag | null) ?? { kind: "wall" };
      const shape = f.getShape() as CircleShape | PolygonShape | ChainShape;
      const local = shape.m_type === "circle" ? [(shape as CircleShape).m_p] : (shape as PolygonShape).m_vertices;
      const pts = local.map((v) => {
        const p = body.getWorldPoint(v);
        return { x: p.x, y: p.y };
      });
      out.push({ tag, outline: { pts, radius: shape.m_radius, closed: shape.m_type === "polygon" } });
    }
  }
  return out;
}

const standing = (m: Machine): Surface[] => m.table.surfaces.filter((s) => !s.absent);

/** A map of cells, 1 where something is true of a ball centred there. */
class CellMap {
  readonly w: number;
  readonly h: number;
  readonly on: Uint8Array;
  constructor(readonly g: TableGeometry) {
    this.w = Math.floor(g.table.width / CELL) + 1;
    this.h = Math.floor(g.table.height / CELL) + 1;
    this.on = new Uint8Array(this.w * this.h);
  }
  at(x: number, y: number): number {
    const i = Math.round(x / CELL);
    const j = Math.round(y / CELL);
    return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i;
  }
  /** Visit the cells of a box. */
  box(x0: number, y0: number, x1: number, y1: number, each: (k: number, x: number, y: number) => void): void {
    for (let j = Math.max(0, Math.ceil(y0 / CELL)); j <= Math.min(this.h - 1, Math.floor(y1 / CELL)); j++)
      for (let i = Math.max(0, Math.ceil(x0 / CELL)); i <= Math.min(this.w - 1, Math.floor(x1 / CELL)); i++)
        each(j * this.w + i, i * CELL, j * CELL);
  }
}

/** Cells where a ball at ground level would be inside something solid. */
function blockedBy(m: Machine, solids: Solid[]): CellMap {
  const map = new CellMap(m.g);
  for (const { tag, outline } of solids) {
    const r = outline.radius + BALL_RADIUS - SLACK;
    const { pts, closed } = outline;
    // segment by segment: most walls are long and thin
    for (let i = 0; i < Math.max(1, pts.length - (closed ? 0 : 1)); i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const part: Outline = closed ? outline : { pts: [a, b], radius: outline.radius, closed: false };
      const box = closed ? pts : [a, b];
      map.box(
        Math.min(...box.map((p) => p.x)) - r, Math.min(...box.map((p) => p.y)) - r,
        Math.max(...box.map((p) => p.x)) + r, Math.max(...box.map((p) => p.y)) + r,
        (k, x, y) => {
          if (!map.on[k] && reaches(part, x, y, BALL_RADIUS - SLACK) && contactApplies(tag, m.table.surfaces, x, y, 0)) map.on[k] = 1;
        },
      );
      if (closed) break;
    }
  }
  return map;
}

const freeAt = (m: Machine, solids: Solid[], x: number, y: number, z: number): boolean =>
  !solids.some(({ tag, outline }) => reaches(outline, x, y, BALL_RADIUS - SLACK) && contactApplies(tag, m.table.surfaces, x, y, z));

/**
 * Where on the field a ball can come to be: everywhere it can be pushed to
 * from the plunger, the flippers, the places the table puts it down, and the
 * ends of the ramps, or from the places its state names. The rest (behind the
 * arch, inside a loop) is scenery.
 */
function reachable(m: Machine, solids: Solid[], from?: readonly Pt[]): CellMap {
  const { g } = m;
  // drop targets give way, and bats move
  const blocked = blockedBy(m, solids.filter((s) => s.tag.kind !== "target" && s.tag.kind !== "flipper"));
  // where a ramp meets the field the ball goes onto it, not under it
  for (const s of standing(m))
    blocked.on.forEach((_, k) => {
      const h = surfaceHeightNear(s, (k % blocked.w) * CELL, Math.floor(k / blocked.w) * CELL, 0);
      if (h !== null && h <= 0.004) blocked.on[k] = 1;
    });
  const reach = new CellMap(g);
  const queue: number[] = [];
  const seed = (x: number, y: number): void => {
    const k = reach.at(x, y);
    if (k >= 0 && !blocked.on[k] && !reach.on[k]) {
      reach.on[k] = 1;
      queue.push(k);
    }
  };
  // a place to start from may lie a hair inside a wall: try its neighbours too
  if (from) for (const p of from) for (const dx of [0, -CELL, CELL]) for (const dy of [0, -CELL, CELL]) seed(p.x + dx, p.y + dy);
  else {
    const { left, right, far } = g.flippers;
    seed(g.table.spawn.x, g.table.spawn.y);
    seed((left.x + right.x) / 2, Math.min(left.y, right.y) - 0.06);
    if (far) seed((far.left.x + far.right.x) / 2, Math.max(far.left.y, far.right.y) + 0.06);
    for (const k of g.kickers) seed(k.hold.x, k.hold.y);
    for (const d of g.magnets ?? []) seed(d.x, d.y);
    for (const { name, pts } of m.table.profiles)
      if ([...g.subways, ...(g.lifts ?? [])].some((d) => d.id === name)) seed(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }
  for (const s of standing(m))
    for (const { pts, hFrom, hTo } of s.profiles) {
      const end = hTo >= hFrom ? pts.slice(-2) : pts.slice(0, 2).reverse();
      const d = Math.hypot(end[1].x - end[0].x, end[1].y - end[0].y) || 1;
      for (const out of [0.01, 0.02, 0.03, 0.04])
        seed(end[1].x + ((end[1].x - end[0].x) / d) * out, end[1].y + ((end[1].y - end[0].y) / d) * out);
    }
  while (queue.length) {
    const k = queue.pop()!;
    const x = (k % reach.w) * CELL;
    const y = Math.floor(k / reach.w) * CELL;
    seed(x - CELL, y);
    seed(x + CELL, y);
    seed(x, y - CELL);
    seed(x, y + CELL);
  }
  return reach;
}

/** Could a ball at (x, y) still be there when the table went from one state to
 * the other? What the engine waits for does not count. */
function survives(m: Machine, from: Full, to: Full, x: number, y: number): boolean {
  for (const d of m.g.diverters ?? []) {
    const blade = to.blades[d.id];
    if (from.blades[d.id] !== blade && mustBeClear(d, blade).some((box) => inBox(box, x, y))) return false;
  }
  return (
    from.scene === to.scene ||
    !standing(m).some((s) => s.set && surfaceHeightNear(s, x, y, BALL_RADIUS) !== null)
  );
}

interface Drop extends Pt {
  /** On the ramp at this height; 0 is the field. */
  z: number;
}

/** Drop a crowd and see who does not come home. */
function dropCrowd(m: Machine, state: Full, lit: (id: string) => boolean, drops: Drop[]): { from: Drop; ball: Ball }[] {
  const { g, pw, bus } = m;
  const home = new Set<Ball>();
  const from = new Map<Ball, Drop>();
  for (const d of drops) {
    const b = m.addBall(d);
    b.body.getFixtureList()!.setFilterGroupIndex(-1); // balls pass through balls
    if (d.z > 0) {
      b.height.beginTransit(d.z + 0.0005);
      b.height.endTransitAirborne();
    }
    from.set(b, d);
  }
  bus.on("sensor", ({ kind, id, zMin, zMax, ballId }) => {
    const b = m.ballOf(ballId);
    if (!b || !sensorApplies({ zMin, zMax }, b.height.z)) return;
    if (kind === "drain" ? pw.drainOpen(id) : ["kicker", "subway", "lift"].includes(kind) && lit(id ?? "")) home.add(b);
  });
  bus.on("hit", ({ kind, id, ballId }) => {
    const b = m.ballOf(ballId);
    if (!b) return;
    if (kind === "bumper") m.bumpers.find((e) => e.def.id === id)?.kick(b, pw, m.t.bumperKick);
    if (kind === "sling") {
      const s = m.slings.find((s) => s.def.id === id);
      s?.update(1); // each ball is alone: the one before it did not use up the kick
      s?.kick(b, pw, m.t.slingKick);
    }
    if (kind === "target") m.bank.onHit(id);
  });

  const onPlunger = (p: Pt): boolean =>
    state.gravity > 0 && inShooterLane(g.table, p.x, p.y) && p.y > g.plunger.saddleY - 0.06;
  const out = 0.03;
  let quiet = 0;
  for (let i = 0; i < MOVING_LIMIT_S / FIXED_DT && m.balls.length; i++) {
    m.step(asks(state));
    // the pair at the other end of a table that turns over hangs there asleep
    for (const f of m.flippers.filter((f) => f.far === state.gravity < 0))
      for (let ce = f.body.getContactList(); ce; ce = ce.next!) {
        const tag = ce.other!.getFixtureList()?.getUserData() as FixtureTag | null;
        const b = tag?.kind === "ball" ? m.ballOf(tag.ballId) : undefined;
        if (b && ce.contact.isTouching() && ce.contact.isEnabled()) home.add(b);
      }
    let fastest = 0;
    for (const b of [...m.balls]) {
      const p = b.body.getPosition();
      if (home.has(b) || onPlunger(p)) m.removeBall(b);
      else if (p.x < -out || p.x > g.table.width + out || p.y < -out || p.y > g.table.height + out) b.body.setActive(false);
      else if (b.body.isAwake()) fastest = Math.max(fastest, b.body.getLinearVelocity().length());
    }
    quiet = fastest > STILL / 3 ? 0 : quiet + FIXED_DT;
    if (quiet > QUIET_S || (fastest <= STILL && i * FIXED_DT > LIMIT_S)) break;
  }
  return m.balls.map((ball) => ({ from: from.get(ball)!, ball }));
}

export function gridcheck(spec: TableSpec, svg: string, gridMm = 15): GridReport[] {
  const g = spec.geometry;
  const asleep = sleepingLogic(spec);
  const states = tableStates(spec);
  const drawn = parseTableSvg(svg);
  const named: [string, Outline][] = [
    ...drawn.walls.map((w): [string, Outline] => [w.name, { pts: w.loop ? [...w.pts, w.pts[0]] : w.pts, radius: w.radius, closed: false }]),
    ...drawn.diverters.map((d): [string, Outline] => [`collision-diverter-${d.diverter}-${d.blade}`, { pts: d.pts, radius: d.radius, closed: false }]),
    ...g.bumpers.map((b): [string, Outline] => [`bumper ${b.id}`, { pts: [b], radius: b.r, closed: false }]),
    ...g.slings.map((s): [string, Outline] => [`sling ${s.id}`, { pts: s.verts, radius: 0, closed: true }]),
  ];
  // what stands where in each state, before any of them is played
  const maps = states.map((state) => {
    const m = machineIn(g, svg, state);
    return reachable(m, solidsOf(m), state.from);
  });
  return states.map((state, s) => {
    const m = machineIn(g, svg, state);
    const solids = solidsOf(m);
    const drops: Drop[] = [];
    const pitch = gridMm / 1000;
    for (let y = pitch; y < g.table.height; y += pitch)
      for (let x = pitch; x < g.table.width; x += pitch) {
        const k = maps[s].at(x, y);
        if (freeAt(m, solids, x, y, 0) && maps.some((map, from) => map.on[k] && (from === s || survives(m, states[from], state, x, y))))
          drops.push({ x, y, z: 0 });
        for (const surface of standing(m)) {
          const z = surfaceHeightNear(surface, x, y, 0);
          if (z !== null && z > 0 && freeAt(m, solids, x, y, z)) drops.push({ x, y, z });
        }
      }

    const play = (balls: Drop[]) => {
      const left: ReturnType<typeof dropCrowd> = [];
      for (let i = 0; i < balls.length; i += CROWD)
        left.push(...dropCrowd(machineIn(g, svg, state), state, (id) => asleep.kickerLit(id), balls.slice(i, i + CROWD)));
      return left;
    };
    const firstDrop = new Map<Drop, Drop>();
    const stuck = play(drops).flatMap((s) => {
      const { ball, from } = s;
      if (!ball.body.isActive() || ball.body.getLinearVelocity().length() > STILL) return [s];
      const { x, y } = ball.body.getPosition();
      for (const dx of [-NUDGE, NUDGE]) firstDrop.set({ x: x + dx, y, z: ball.height.z }, from);
      return [];
    });
    // one line for each ball left over, where its nudged self lies
    const still = new Map(play([...firstDrop.keys()]).map(({ from, ball }) => [firstDrop.get(from)!, ball]));
    for (const [from, ball] of still) stuck.push({ from, ball });

    const traps: Trap[] = [];
    for (const { from, ball } of stuck) {
      const p = ball.body.getPosition();
      const speed = ball.body.getLinearVelocity().length();
      const how = !ball.body.isActive() ? "off the table" : speed > STILL ? `still moving at ${speed.toFixed(2)} m/s` : ball.height.z > 0.001 ? `${Math.round(ball.height.z * 1000)} mm up` : "";
      const near = traps.find((t) => Math.hypot(t.at.x - p.x, t.at.y - p.y) < 0.015);
      const there = (id: string) =>
        !m.scenery?.absent.has(id) && !m.diverters.some((d) => d.def.blades.some((b) => b !== d.blade && id === `collision-diverter-${d.def.id}-${b}`));
      const on = named.filter(([id, o]) => there(id) && reaches(o, p.x, p.y, BALL_RADIUS + 0.001)).map(([id]) => id.replace("collision-", ""));
      if (near) near.count++;
      else traps.push({ at: { x: p.x, y: p.y }, from: { x: from.x, y: from.y }, count: 1, how, on });
    }
    return { state: state.name, dropped: drops.length, traps };
  });
}

/** Built before this check, and not held to it: what it finds is printed. */
const BEFORE: readonly string[] = [
  "moondial", "tidebreaker", "midway", "nightmail", "smallhours", "sump", "glasshouse", "summit", "thunderhead",
];

function main(): void {
  const [only, grid] = process.argv.slice(2);
  let failures = 0;
  for (const id of only ? [only as TableId] : TABLE_ORDER) {
    const spec = TABLE_SPECS[id];
    if (!spec) throw new Error(`no table "${id}": ${TABLE_ORDER.join(", ")}`);
    const began = Date.now();
    const held = !BEFORE.includes(id);
    const missed = untried(spec.geometry, tableStates(spec));
    if (missed.length) {
      failures++;
      console.log(`${id}: its list of states leaves out ${missed.join(", ")}`);
    }
    const reports = gridcheck(spec, playfieldSvg(id), grid ? Number(grid) : undefined);
    const caught = reports.reduce((n, r) => n + r.traps.reduce((k, t) => k + t.count, 0), 0);
    if (held) failures += caught;
    console.log(
      `${id}: ${reports.length} state${reports.length > 1 ? "s" : ""}, ${reports.reduce((n, r) => n + r.dropped, 0)} balls, ` +
      `${caught} trapped${caught && !held ? " (older than this check, not held to it)" : ""}, ${((Date.now() - began) / 1000).toFixed(0)} s`,
    );
    const mm = (p: Pt) => `(${(p.x * 1000).toFixed(0)}, ${(p.y * 1000).toFixed(0)})`;
    for (const r of reports)
      for (const t of r.traps.sort((a, b) => b.count - a.count))
        console.log(`  ${r.state}: ${t.count} at ${mm(t.at)}${t.how && `, ${t.how}`}${t.on.length ? `, on ${t.on.join(" and ")}` : ""}; one was dropped at ${mm(t.from)}`);
  }
  process.exit(failures ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
