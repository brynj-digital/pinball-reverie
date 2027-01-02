import { CATALOGUE } from "../catalogue";
import type { TableSpec } from "../specs";
import type { PartDef, TableGeometry } from "../geometry";
import { GhostlightLogic } from "../../game/ghostlight";
import rules from "../../../design/tables/ghostlight/rules.json";

const RED = "255, 46, 68";
const BLUE = "79, 140, 255";
const BRASS = "244, 210, 122";

/** A moving part by its corners (mm, as the master is drawn). */
const box = (id: string, x0: number, y0: number, x1: number, y1: number, more: Partial<PartDef> = {}): PartDef => ({
  id, x: x0 / 1000, y: y0 / 1000, w: (x1 - x0) / 1000, h: (y1 - y0) / 1000, ...more,
});

/**
 * Ghost Light (table 11, a play put on in an empty theatre) entity constants:
 * metres, y down. Table SHAPE lives in design/tables/ghostlight/playfield.svg;
 * placements are cross-checked against its anchor-* markers at load.
 * Design truth: design/tables/ghostlight/BRIEF.md.
 *
 * What is different here: the middle of the table is a stage, and three whole
 * sets of walls fly in and out of it (scenery). The plunger is on the left,
 * there is one sling, and the third bat on the right works the crossover.
 */
const GEOMETRY: TableGeometry = {
  table: {
    width: 0.575,
    playfieldW: 0.52,
    height: 1.05,
    laneWallX: 0.055,
    laneTopY: 0.3,
    spawn: { x: 0.0275, y: 0.98 },
    plungerSide: "left",
  },
  plunger: { x: 0.0275, saddleY: 1.0, tipRestY: 0.998, pull: 0.02, baseY: 1.04 },
  flippers: {
    left: { x: 0.226, y: 0.95 },
    right: { x: 0.404, y: 0.95 },
    upper: { x: 0.509, y: 0.742, side: "right" },
  },
  bumpers: [
    { id: "ghost", x: 0.283, y: 0.4, r: 0.02, set: "bare" },
    { id: "owl", x: 0.223, y: 0.265, r: 0.024, set: "wood" },
    { id: "fox", x: 0.132, y: 0.33, r: 0.024, set: "wood" },
    { id: "hare", x: 0.208, y: 0.425, r: 0.024, set: "wood" },
  ],
  /** One only, above the rake. */
  slings: [
    {
      id: "left",
      verts: [
        { x: 0.175, y: 0.782 },
        { x: 0.12, y: 0.782 },
        { x: 0.12, y: 0.69 },
      ],
      kick: { x: 0.858, y: -0.513 },
    },
  ],
  /** The fly lines: two cleats on the back wall of the stage's right, one on
   * the left. */
  dropTargets: {
    hw: 0.004,
    hh: 0.018,
    targets: [
      { id: "1", x: 0.498, y: 0.35 },
      { id: "2", x: 0.498, y: 0.48 },
      { id: "3", x: 0.067, y: 0.44 },
    ],
  },
  /** C-U-E. */
  rollovers: [
    { id: "1", x: 0.263, y: 0.115 },
    { id: "2", x: 0.315, y: 0.115 },
    { id: "3", x: 0.367, y: 0.115 },
  ],
  lamps: [
    { id: "standby", x: 0.078, y: 0.905, rgb: RED },
    { id: "go", x: 0.078, y: 0.935, rgb: "57, 255, 20" },
    { id: "ghost", x: 0.315, y: 0.88, rgb: "255, 223, 158" },
    { id: "iron", x: 0.497, y: 0.69, rgb: BLUE },
    { id: "line-1", x: 0.431, y: 0.35, rgb: BRASS },
    { id: "line-2", x: 0.431, y: 0.48, rgb: BRASS },
    { id: "line-3", x: 0.134, y: 0.44, rgb: BRASS },
    { id: "desk", x: 0.105, y: 0.612, rgb: "255, 160, 40" },
    { id: "lap-l", x: 0.092, y: 0.29, rgb: BLUE },
    { id: "lap-r", x: 0.542, y: 0.42, rgb: BLUE },
    { id: "double-1", x: 0.357, y: 0.706, rgb: BLUE },
    { id: "double-2", x: 0.385, y: 0.717, rgb: BLUE },
    { id: "double-3", x: 0.413, y: 0.706, rgb: BLUE },
    { id: "stage", x: 0.36, y: 0.47, rgb: "200, 220, 255" },
    { id: "tier-2", x: 0.422, y: 0.984, rgb: RED },
    { id: "tier-3", x: 0.444, y: 0.984, rgb: RED },
    { id: "tier-4", x: 0.466, y: 0.984, rgb: RED },
    { id: "tier-5", x: 0.488, y: 0.984, rgb: RED },
    { id: "tier-6", x: 0.51, y: 0.984, rgb: RED },
  ],
  spinner: { x: 0.089, y: 0.252, halfW: 0.03, tilt: -0.885 },
  /** The prompt desk, and the only scoop there is. */
  kickers: [
    { id: "desk", hold: { x: 0.097, y: 0.562 }, eject: { x: 0, y: 1 }, ejectSpeed: 0.5, holdS: rules.desk.holdS, cooldownS: 0.4 },
  ],
  /** Both come up through the star trap. */
  subways: [
    { id: "pit", speed: 1.2, exitSpeed: 0.6 },
    { id: "hollow", speed: 1.0, exitSpeed: 0.6 },
  ],
  diverters: [
    { id: "stagedoor", blades: ["shut", "open"], initial: "shut" },
    { id: "iron", blades: ["down", "up"], initial: "up" },
  ],
  scenery: { sets: ["bare", "hall", "wood", "ballroom"], initial: "bare", changeS: rules.show.changeS },
  parts: [
    // spike marks first, then what lands on them
    box("spikes-hall", 180, 235, 480, 690),
    box("spikes-wood", 100, 210, 465, 590),
    box("spikes-ballroom", 178, 262, 425, 515),
    box("set-bare", 185, 370, 415, 600),
    box("set-hall", 180, 395, 490, 600),
    box("set-wood", 90, 210, 465, 635),
    box("set-ballroom", 175, 262, 425, 620),
    box("trap", 357, 652, 413, 708),
    box("pit", 258, 1000, 372, 1050),
    box("house", 408, 1015, 520, 1046),
    box("line-1", 518, 370, 534, 392),
    box("line-2", 518, 500, 534, 522),
    box("line-3", 39, 418, 55, 440),
    box("sign-standby", 195, 774, 435, 846),
    box("sign-go", 250, 774, 380, 846),
    box("aim-desk", 102, 594, 168, 660),
    box("aim-line-1", 436, 326, 494, 374),
    box("aim-line-2", 436, 456, 494, 504),
    box("aim-line-3", 71, 416, 129, 464),
    box("aim-lap-l", 68, 366, 116, 424),
    box("aim-lap-r", 517, 456, 565, 514),
    box("aim-ghost", 259, 422, 307, 480),
    box("aim-stairs", 216, 684, 278, 744, { set: "hall" }),
    box("aim-hollow", 336, 492, 384, 550, { set: "wood" }),
    box("aim-waltz-l", 195, 500, 243, 558, { set: "ballroom" }),
    box("aim-waltz-r", 357, 500, 405, 558, { set: "ballroom" }),
    box("hall-stairs", 180, 228, 445, 692, { set: "hall", over: "ramp" }),
    // on top of the bumpers, which are all one colour
    box("lamp-out", 260, 377, 306, 423, { set: "bare", over: true }),
    box("ghost-lamp", 260, 377, 306, 423, { set: "bare", over: true }),
    box("wood-eyes", 110, 240, 250, 450, { set: "wood", over: true }),
  ],
};

export const GHOSTLIGHT_SPEC: TableSpec = {
  ...CATALOGUE.ghostlight,
  geometry: GEOMETRY,
  scoring: rules,
  createLogic: (ctx) => new GhostlightLogic(ctx),
  attractTips: [
    ["RED LAMP LIT?", "HIT THE PROMPT DESK"],
    ["HOLD RIGHT TO CATCH", "A FULL PLUNGE"],
    ["THE LAMP SAVES", "ONE LOST BALL"],
    ["LAP THE CROSSOVER", "FOR TWO BALLS"],
  ],
  // steel rails; brass ropes and targets; chrome stairs under plum glass
  theme: {
    rail3d: 0x4a5680,
    rail3dElevated: 0xbdc9dc,
    rampGlass3d: 0xc2547e,
    accent: 0xf4d27a,
    accentDeep: 0x9c7c2c,
    bumper: 0xffdf9e,
    bumperDeep: 0x5b3d22,
  },
};

export default GHOSTLIGHT_SPEC;
