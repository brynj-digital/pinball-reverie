/**
 * A table made of nothing but what a check needs: a 350 x 600 mm box with a
 * pair of bats, a drain and a shooter lane, to which the caller adds walls and
 * the features under test. With `far` it is a small sandglass: a second pair
 * and a drain at the top, and a cap that shuts off whichever end is idle.
 *
 *        0        300 350
 *     0  +----------+---+    far drain, y 0 to 40
 *   100  |  \    /  |   |    far bats
 *        |          |   |
 *   500  |  \    /  |   |    bats
 *   560  +--drain---+-^-+    plunger saddle at y 570
 */
import type { TableLogic } from "../src/game/TableLogic";
import type { TableGeometry } from "../src/table/geometry";
import type { TableSpec } from "../src/table/specs";

export interface ToyOptions {
  /** Elements to add to the SVG. */
  svg?: string;
  far?: boolean;
  geometry?: Partial<Omit<TableGeometry, "flippers">>;
  logic?: Partial<TableLogic>;
}

export const wall = (id: string, d: string, more = ""): string =>
  `<path id="collision-wall-${id}" data-width="12" d="${d}" ${more}/>`;
const anchor = (id: string, x: number, y: number): string => `<circle id="anchor-${id}" cx="${x}" cy="${y}" r="1"/>`;
export const sensor = (id: string, x: number, y: number, w: number, h: number, more = ""): string =>
  `<rect id="sensor-${id}" x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;

export function toy({ svg = "", far = false, geometry = {}, logic = {} }: ToyOptions = {}): { spec: TableSpec; svg: string } {
  const g: TableGeometry = {
    table: { width: 0.35, playfieldW: 0.3, height: 0.6, laneWallX: 0.3, laneTopY: 0.2, spawn: { x: 0.325, y: 0.54 } },
    plunger: { x: 0.325, saddleY: 0.57, tipRestY: 0.575, pull: 0.02, baseY: 0.59 },
    flippers: {
      left: { x: 0.061, y: 0.5 },
      right: { x: 0.239, y: 0.5 },
      ...(far && { far: { left: { x: 0.061, y: 0.1 }, right: { x: 0.239, y: 0.1 } } }),
    },
    bumpers: [],
    slings: [],
    dropTargets: { hw: 0.004, hh: 0.01, targets: [] },
    rollovers: [],
    lamps: [],
    spinner: { x: 0, y: 0, halfW: 0.01 },
    kickers: [],
    subways: [],
    ...(far && {
      // one cap for each end, the other blade a sliver out of everyone's way
      diverters: [
        { id: "top", blades: ["shut", "open"], initial: "shut", keepClear: { x: 0.15, y: 0.07, hw: 0.15, hh: 0.095 } },
        { id: "bottom", blades: ["shut", "open"], initial: "open", keepClear: { x: 0.15, y: 0.53, hw: 0.15, hh: 0.095 } },
      ],
      states: [
        { name: "upright", gravity: 1, blades: { top: "shut", bottom: "open" } },
        { name: "turned", gravity: -1, blades: { top: "open", bottom: "shut" } },
      ],
    }),
    ...geometry,
  };
  const blade = (id: string, d: string) => `<path id="collision-diverter-${id}" data-width="12" d="${d}"/>`;
  const art = [
    `<path id="collision-loop-shell" data-width="12" data-z="all" d="M 0 0 L 350 0 L 350 600 L 0 600 Z"/>`,
    wall("lane", "M 300 200 L 300 600", 'data-z="all"'),
    wall("saddle", "M 306 570 L 344 570"),
    wall("guide-left", "M 0 473.4 L 55 488.4"),
    wall("guide-right", "M 300 473.4 L 245 488.4"),
    sensor("drain", 6, 560, 288, 30),
    anchor("flipper-left", 61, 500),
    anchor("flipper-right", 239, 500),
    anchor("spawn", 325, 540),
    ...(far
      ? [
          wall("guide-far-left", "M 0 126.6 L 55 111.6"),
          wall("guide-far-right", "M 300 126.6 L 245 111.6"),
          wall("lane-far", "M 300 0 L 300 126.6", 'data-z="all"'),
          sensor("drain-far", 6, 10, 338, 30),
          anchor("flipper-far-left", 61, 100),
          anchor("flipper-far-right", 239, 100),
          blade("top-shut", "M 6 160 L 150 156 L 300 160"),
          blade("top-open", "M 1 1 L 2 1"),
          blade("bottom-shut", "M 6 440 L 150 444 L 300 440"),
          blade("bottom-open", "M 1 599 L 2 599"),
        ]
      : []),
    ...(g.kickers ?? []).map((k) => anchor(`kicker-${k.id}`, k.hold.x * 1000, k.hold.y * 1000)),
    ...g.bumpers.map((b) => anchor(`bumper-${b.id}`, b.x * 1000, b.y * 1000)),
    ...(g.belts ?? []).map((b) => anchor(`belt-${b.id}`, b.x * 1000, b.y * 1000)),
    svg,
  ].join("\n");

  const points = { bumper: 0, sling: 0, rollover: 0, spinnerTick: 0, target: 0, bankComplete: 0, orbit: 0 };
  const spec = {
    id: "moondial", // some table has to lend its name
    name: "TOY",
    tagline: "",
    highScoreKey: "pinball-highscores-toy",
    geometry: g,
    scoring: { points, bonusUnits: { rollover: 0, target: 0, spinnerTick: 0 } },
    createLogic: () => ({
      update: () => {}, endBall: () => {}, resetGame: () => {}, onRollover: () => {},
      laneLit: () => 0, lamp: () => 0, kickerLit: () => true, ...logic,
    }),
    theme: { rail3d: 0, rail3dElevated: 0, rampGlass3d: 0, accent: 0, accentDeep: 0 },
  } satisfies TableSpec;
  return { spec, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 350 600">\n${art}\n</svg>` };
}
