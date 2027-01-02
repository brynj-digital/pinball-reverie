import { CATALOGUE } from "../catalogue";
import type { TableSpec } from "../specs";
import type { BeltDef, PartDef, TableGeometry } from "../geometry";
import { FirstBatchLogic } from "../../game/firstbatch";
import rules from "../../../design/tables/firstbatch/rules.json";

/**
 * First Batch (table 12, a bakery at four in the morning): entity constants in
 * metres, y down. Table SHAPE lives in design/tables/firstbatch/playfield.svg;
 * placements are cross-checked against its anchor-* markers at load. Design
 * truth: design/tables/firstbatch/BRIEF.md.
 */
const { belts: speed } = rules;
/** Every belt as it runs after a press on the right. */
const RIGHT = { top: speed.top, line: speed.line, riser: speed.riser, bench: speed.bench };
const times = (k: number): Record<string, number> => Object.fromEntries(Object.entries(RIGHT).map(([id, v]) => [id, v * k]));

const BELTS: BeltDef[] = [
  { id: "top", x: 0.24, y: 0.125, hw: 0.16, hh: 0.025, angle: 0, grip: 14, maxAccel: 7 },
  { id: "line", x: 0.265, y: 0.576, hw: 0.119, hh: 0.026, angle: 0, grip: 14, maxAccel: 7 },
  /** 67 degrees: a positive speed climbs to the shop. */
  { id: "riser", x: 0.424, y: 0.592, hw: 0.072, hh: 0.024, angle: -1.169, grip: 16, maxAccel: 9 },
  { id: "bench", x: 0.26, y: 0.818, hw: 0.152, hh: 0.027, angle: 0, grip: 14, maxAccel: 7 },
];

/** Drawn lying flat in the master; `FirstBatchLogic.part` turns it. */
const beltPart = ({ id, x, y, hw, hh }: BeltDef): PartDef => ({ id: `belt-${id}`, x: x - hw, y: y - hh, w: 2 * hw, h: 2 * hh });

const WHITE = "255, 244, 214";
const MINT = "126, 240, 200";

const GEOMETRY: TableGeometry = {
  table: {
    width: 0.575,
    playfieldW: 0.52,
    height: 1.05,
    laneWallX: 0.52,
    laneTopY: 0.262,
    spawn: { x: 0.5475, y: 0.98 },
  },
  plunger: { x: 0.5475, saddleY: 1.0, tipRestY: 0.998, pull: 0.02, baseY: 1.04 },
  flippers: {
    left: { x: 0.171, y: 0.95 },
    right: { x: 0.349, y: 0.95 },
  },
  /** THE HOB: four gas rings in a square, with a clear cross between them. */
  bumpers: [
    { id: "1", x: 0.196, y: 0.3, r: 0.024 },
    { id: "2", x: 0.288, y: 0.3, r: 0.024 },
    { id: "3", x: 0.196, y: 0.392, r: 0.024 },
    { id: "4", x: 0.288, y: 0.392, r: 0.024 },
  ],
  /** Unalike on purpose: a tall thin one under the oven, a squat one under the riser. */
  slings: [
    {
      id: "left",
      verts: [
        { x: 0.099, y: 0.672 },
        { x: 0.136, y: 0.768 },
        { x: 0.099, y: 0.768 },
      ],
      kick: { x: 0.93, y: -0.37 },
    },
    {
      id: "right",
      verts: [
        { x: 0.422, y: 0.708 },
        { x: 0.422, y: 0.77 },
        { x: 0.373, y: 0.77 },
      ],
      kick: { x: -0.8, y: -0.6 },
    },
  ],
  /** THE WINDOWS, under the sill and facing down the table. */
  dropTargets: {
    hw: 0.015,
    hh: 0.004,
    targets: [
      { id: "1", x: 0.394, y: 0.338 },
      { id: "2", x: 0.43, y: 0.338 },
      { id: "3", x: 0.466, y: 0.338 },
    ],
  },
  /** D-O-U-G-H, under the top belt. */
  rollovers: [0.084, 0.136, 0.188, 0.24, 0.292].map((x, i) => ({ id: String(i + 1), x, y: 0.25 })),
  lamps: [
    { id: "belt-left", x: 0.166, y: 0.876, rgb: WHITE },
    { id: "belt-right", x: 0.354, y: 0.876, rgb: WHITE },
    { id: "hob", x: 0.242, y: 0.346, rgb: WHITE },
    { id: "window-1", x: 0.394, y: 0.364, rgb: MINT },
    { id: "window-2", x: 0.43, y: 0.364, rgb: MINT },
    { id: "window-3", x: 0.466, y: 0.364, rgb: MINT },
    { id: "drawer", x: 0.15, y: 0.49, rgb: WHITE },
    { id: "oven", x: 0.166, y: 0.636, rgb: WHITE },
    { id: "luck", x: 0.196, y: 0.66, rgb: MINT },
    { id: "shop", x: 0.364, y: 0.68, rgb: WHITE },
    { id: "bell", x: 0.029, y: 0.56, rgb: WHITE },
    { id: "alarm", x: 0.33, y: 0.47, rgb: "255, 46, 68" },
    ...[0.216, 0.242, 0.268].map((x, i) => ({ id: `rack-${i + 1}`, x, y: 0.5, rgb: "255, 223, 158" })),
    ...[0.212, 0.236, 0.26, 0.284, 0.308].flatMap((x, i) => [
      { id: `order-${i + 1}`, x, y: 0.704, rgb: WHITE },
      { id: `bonus-${i + 2}`, x, y: 0.752, rgb: WHITE },
    ]),
  ],
  /** THE MIXER, between the two front rings: no other table has one there. */
  spinner: { x: 0.242, y: 0.392, halfW: 0.02 },
  kickers: [
    /** The peel slides the ball out on to the middle of the bench. */
    { id: "oven", hold: { x: 0.131, y: 0.608 }, eject: { x: 0.77, y: 0.64 }, holdS: rules.oven.holdS, cooldownS: 1, ejectSpeed: 0.4 },
    { id: "drawer", hold: { x: 0.09, y: 0.466 }, eject: { x: 1, y: 0.1 }, holdS: rules.drawer.holdS, cooldownS: 0.6, ejectSpeed: 0.9 },
  ],
  subways: [],
  belts: BELTS,
  states: [
    { name: "belts right", belts: RIGHT },
    { name: "belts left", belts: { ...times(-1), riser: 0 } },
    { name: "belts parked", belts: times(0) },
    { name: "belts backwards", belts: times(-1) },
    { name: "alarm, belts right", belts: times(speed.alarmFactor) },
    { name: "alarm, belts left", belts: { ...times(-speed.alarmFactor), riser: 0 } },
  ],
  parts: [
    ...BELTS.map(beltPart),
    { id: "arrow-left", x: 0.14, y: 0.85, w: 0.106, h: 0.052 },
    { id: "arrow-right", x: 0.274, y: 0.85, w: 0.106, h: 0.052 },
    { id: "heat", x: 0.075, y: 0.271, w: 0.022, h: 0.122 },
    { id: "band-hi", x: 0.068, y: 0.383, w: 0.048, h: 0.02 },
    { id: "band-lo", x: 0.068, y: 0.383, w: 0.048, h: 0.02 },
    { id: "oven-glow", x: 0.062, y: 0.506, w: 0.094, h: 0.104 },
    { id: "dough", x: 0.062, y: 0.438, w: 0.074, h: 0.064, over: true },
    { id: "smoke", x: 0.01, y: 0.42, w: 0.49, h: 0.32, over: true },
  ],
};

export const FIRSTBATCH_SPEC: TableSpec = {
  ...CATALOGUE.firstbatch,
  geometry: GEOMETRY,
  scoring: rules,
  createLogic: (ctx) => new FirstBatchLogic(ctx),
  attractTips: [
    ["LEFT TO BAKE", "RIGHT TO SELL"],
    ["THE BELTS FOLLOW", "YOUR LAST FLIPPER"],
    ["TOO COOL?", "HIT THE HOB"],
    ["TOO HOT?", "OPEN A WINDOW"],
    ["SELL IT WARM", "FOR DOUBLE"],
    ["A DOZEN", "IS THIRTEEN"],
  ],
  // pale wood rails; mint windows and slings; the gas rings are ember
  theme: {
    rail3d: 0x8a7868,
    rail3dElevated: 0xbdc9dc,
    rampGlass3d: 0xf0e2c8,
    accent: 0x7ef0c8,
    accentDeep: 0x2b8a6c,
    bumper: 0xff6b2c,
    bumperDeep: 0xb23a0c,
  },
};

export default FIRSTBATCH_SPEC;
