import { Body, Box, Chain, Fixture, Vec2, World } from "planck";
import type { Tuning } from "../tuning";
import { type FixtureTag } from "../core/PhysicsWorld";
import type { TableRenderData } from "../render/Renderer";
import { parseTableSvg, type DiverterBlade, type HeightProfile } from "./SvgCollision";
import { buildSurfaces, type Surface } from "./Surfaces";
import type { TableGeometry } from "./geometry";
import type { SceneryPiece } from "../entities/Scenery";

export interface DevTable {
  body: Body;
  renderData: TableRenderData;
  wallFixtures: Fixture[];
  profiles: HeightProfile[];
  /** M11: the table's physical elevated surfaces (plan §7a). */
  surfaces: Surface[];
  /** M12: parsed diverter blade chains, consumed by Diverter entities. */
  diverterBlades: DiverterBlade[];
  /** What the SVG puts in scenery sets, for the Scenery entity. */
  pieces: SceneryPiece[];
}

/**
 * Builds the table's static physics from the playfield SVG (plan §5e: the
 * SVG is the single source of truth for shape). Walls become chain fixtures,
 * sensor rects become sensor fixtures routed to the EventBus, and anchors
 * are validated against the table spec's entity constants so art and physics
 * can't silently drift.
 *
 * Height (M11): every fixture shares the broadphase; contacts are gated per
 * step by the PhysicsWorld pre-solve hook against the ball's height. Walls
 * carry their band in the fixture tag (zAll = full height, surfaceName =
 * follows the local surface height, neither = field furniture).
 */
export function buildTableFromSvg(
  world: World,
  tuning: Tuning,
  svgText: string,
  geometry: TableGeometry,
): DevTable {
  const parsed = parseTableSvg(svgText);
  validateAnchors(parsed.anchors, geometry);
  validateParts(svgText, geometry);
  const surfaces = buildSurfaces(parsed.profiles);

  const body = world.createBody(); // static, at origin — all coords in table space

  // a piece of scenery has a body of its own: a ramp and its rails share one
  const pieces: SceneryPiece[] = [];
  const piece = (set: string, name?: string): SceneryPiece => {
    const p: SceneryPiece = { set, names: name ? [name] : [], body: world.createBody(), outlines: [] };
    pieces.push(p);
    return p;
  };
  const ramps = new Map<string, SceneryPiece>();
  for (const s of surfaces) if (s.set) {
    const p = piece(s.set, s.name);
    p.surface = s;
    ramps.set(s.name, p);
  }

  const wallFixtures = parsed.walls.map((wall) => {
    const shape = new Chain(
      wall.pts.map((p) => new Vec2(p.x, p.y)),
      wall.loop,
    );
    // half the drawn stroke width — the collision surface is the stroke edge
    shape.m_radius = wall.radius;
    const ramp = wall.surfaceName ? surfaces.find((s) => s.name === wall.surfaceName) : undefined;
    if (ramp && ramp.set !== wall.set)
      throw new Error(`${wall.name} is a rail of "${ramp.name}" but not in its scenery set`);
    let on = body;
    if (wall.set) {
      const p = ramps.get(wall.surfaceName ?? "") ?? piece(wall.set);
      p.names.push(wall.name);
      p.outlines.push({ pts: wall.pts, radius: wall.radius, closed: wall.loop });
      on = p.body;
    }
    return on.createFixture({
      shape,
      friction: tuning.wallFriction,
      restitution: tuning.wallRestitution,
      userData: {
        kind: "wall",
        zAll: wall.zAll,
        surfaceName: wall.surfaceName,
        zMin: wall.zMin,
        zMax: wall.zMax,
      } satisfies FixtureTag,
    });
  });

  // Sensors, not solids, for every scoring zone (plan §4)
  for (const s of parsed.sensors) {
    (s.set ? piece(s.set).body : body).createFixture({
      shape: new Box(s.hw, s.hh, new Vec2(s.cx, s.cy), 0),
      isSensor: true,
      userData: {
        kind: s.kind,
        id: s.id,
        zMin: s.zMin,
        zMax: s.zMax,
      } satisfies FixtureTag,
    });
  }

  // subway/lift defs must have a matching height-profile path to travel along
  for (const sub of geometry.subways) {
    if (!parsed.profiles.some((p) => p.name === sub.id))
      throw new Error(`subway "${sub.id}" has no height-profile-${sub.id} path in the SVG`);
  }
  for (const lift of geometry.lifts ?? []) {
    if (!parsed.profiles.some((p) => p.name === lift.id))
      throw new Error(`lift "${lift.id}" has no height-profile-${lift.id} path in the SVG`);
    if (!parsed.sensors.some((s) => s.kind === "lift" && s.id === lift.id))
      throw new Error(`lift "${lift.id}" has no sensor-lift-${lift.id} rect in the SVG`);
  }
  // every drawn diverter blade must be claimed by a def (and vice versa —
  // the Diverter constructor checks that direction), or art/physics drift
  for (const blade of parsed.diverters) {
    const def = (geometry.diverters ?? []).find((d) => d.id === blade.diverter);
    if (!def || !def.blades.includes(blade.blade))
      throw new Error(
        `SVG diverter blade "${blade.diverter}-${blade.blade}" is not declared by any DiverterDef`,
      );
  }

  if (pieces.length && !geometry.scenery)
    throw new Error(`the SVG has scenery ("${pieces[0].set}") but the table declares no SceneryDef`);

  return {
    body,
    renderData: {
      width: geometry.table.width,
      height: geometry.table.height,
      parts: geometry.parts,
      plunger: geometry.plunger,
    },
    wallFixtures,
    profiles: parsed.profiles,
    surfaces,
    diverterBlades: parsed.diverters,
    pieces,
  };
}

/** Every moving part is both declared and drawn: one without the other would
 * be missing from the picture, or painted on the floor for good. */
function validateParts(svgText: string, g: TableGeometry): void {
  const drawn = new Set([...svgText.matchAll(/ id="art-part-([^"]*)"/g)].map((m) => m[1]));
  for (const { id } of g.parts ?? [])
    if (!drawn.delete(id)) throw new Error(`playfield SVG has no art-part-${id} group`);
  for (const id of drawn) throw new Error(`art-part-${id} is not declared in TableGeometry.parts`);
}

/** Art and physics agree on placement or we fail loudly at load time. */
function validateAnchors(
  anchors: Map<string, { x: number; y: number }>,
  g: TableGeometry,
): void {
  const expect: [string, { x: number; y: number }][] = [
    ["flipper-left", g.flippers.left],
    ["flipper-right", g.flippers.right],
    ...(g.flippers.mini
      ? [
          ["flipper-mini-left", g.flippers.mini.left] as [string, { x: number; y: number }],
          ["flipper-mini-right", g.flippers.mini.right] as [string, { x: number; y: number }],
        ]
      : []),
    ...(g.flippers.far
      ? [
          ["flipper-far-left", g.flippers.far.left] as [string, { x: number; y: number }],
          ["flipper-far-right", g.flippers.far.right] as [string, { x: number; y: number }],
        ]
      : []),
    ...(g.flippers.upper
      ? [["flipper-upper", g.flippers.upper] as [string, { x: number; y: number }]]
      : []),
    ["spawn", g.table.spawn],
    ...g.kickers.map((k): [string, { x: number; y: number }] => [`kicker-${k.id}`, k.hold]),
    ...g.bumpers.map((b): [string, { x: number; y: number }] => [`bumper-${b.id}`, b]),
    ...(g.magnets ?? []).map((m): [string, { x: number; y: number }] => [`magnet-${m.id}`, m]),
    ...(g.discs ?? []).map((d): [string, { x: number; y: number }] => [`disc-${d.id}`, d]),
    ...(g.belts ?? []).map((b): [string, { x: number; y: number }] => [`belt-${b.id}`, b]),
  ];
  for (const [name, pos] of expect) {
    const a = anchors.get(name);
    if (!a) throw new Error(`playfield SVG is missing anchor-${name}`);
    if (Math.hypot(a.x - pos.x, a.y - pos.y) > 0.001)
      throw new Error(
        `anchor-${name} at (${a.x}, ${a.y}) disagrees with code constant (${pos.x}, ${pos.y})`,
      );
  }
}
