import { CATALOGUE } from "../catalogue";
import type { TableSpec } from "../specs";
import type { DiverterDef, LampDef, TableGeometry } from "../geometry";
import { SandglassLogic } from "../../game/sandglass";
import rules from "../../../design/tables/sandglass/rules.json";

const TURQUOISE = "63, 240, 192";
const LANTERN = "255, 176, 74";
const lamp = (id: string, x: number, y: number, rgb = TURQUOISE): LampDef => ({ id, x: x / 1000, y: y / 1000, rgb });

/**
 * Everything at the end a cap is about to seal has to be gone first. Each box
 * guards the swap to one blade only: the way out is never kept shut.
 */
const KEEP_CLEAR: Record<"nightcap" | "nooncap", DiverterDef["keepClear"]> = {
  nightcap: [
    { blade: "noon", x: 0.26, y: 0.1625, hw: 0.26, hh: 0.1625 },
    // the launch lane: a ball in its mouth would be shut in for the night
    { blade: "night", x: 0.5275, y: 0.7685, hw: 0.0475, hh: 0.4815 },
  ],
  nooncap: [{ blade: "night", x: 0.26, y: 1.0875, hw: 0.26, hh: 0.1625 }],
};

/**
 * The Sandglass (table 10, the town inside an hourglass: M17) entity
 * constants in metres, y down. Table SHAPE lives in
 * design/tables/sandglass/playfield.svg; placements are cross-checked against
 * its anchor-* markers at load. Design truth: design/tables/sandglass/BRIEF.md.
 *
 * The structural break: the whole table turns over. Two bulbs joined by a
 * neck, each with its own bats, drain and ball-catching pan, and gravity
 * points to one of them at a time. Two caps (diverters) shut off the end
 * nobody is at.
 */
const GEOMETRY: TableGeometry = {
  table: { width: 0.575, playfieldW: 0.52, height: 1.25, laneWallX: 0.52, laneTopY: 0.372, spawn: { x: 0.5475, y: 1.13 } },
  plunger: { x: 0.5475, saddleY: 1.15, tipRestY: 1.148, pull: 0.02, baseY: 1.19 },
  flippers: {
    left: { x: 0.156, y: 1.16 },
    right: { x: 0.334, y: 1.16 },
    /** The midnight pair, hanging, on the same two buttons. */
    far: { left: { x: 0.186, y: 0.09 }, right: { x: 0.364, y: 0.09 } },
  },
  /** THE CROWD: midnight's, and the launched ball falls through them. */
  bumpers: [
    { id: "1", x: 0.318, y: 0.318, r: 0.024 },
    { id: "2", x: 0.408, y: 0.348, r: 0.024 },
    { id: "3", x: 0.352, y: 0.425, r: 0.024 },
  ],
  /** One each: THE BELLOWS on the left at noon, THE PORTERS on the right at
   * midnight, half a turn apart. Their feet slant, to shed a ball both ways. */
  slings: [
    {
      id: "noon",
      verts: [{ x: 0.097, y: 0.992 }, { x: 0.138, y: 1.062 }, { x: 0.097, y: 1.082 }],
      kick: { x: 0.863, y: -0.505 },
    },
    {
      id: "night",
      verts: [{ x: 0.423, y: 0.258 }, { x: 0.382, y: 0.188 }, { x: 0.423, y: 0.168 }],
      kick: { x: -0.863, y: 0.505 },
    },
  ],
  /** THE KILN, on the right flank of the glass: upright plates only, because a
   * plate lying across the table would hold a ball. */
  dropTargets: {
    hw: 0.004,
    hh: 0.018,
    targets: [
      { id: "1", x: 0.42, y: 0.745 },
      { id: "2", x: 0.42, y: 0.787 },
      { id: "3", x: 0.42, y: 0.829 },
    ],
  },
  /** N-O-O-N: the road, then an O at each end of the noon bats and its twins
   * at midnight. The last N is the neck's own lip sensor. */
  rollovers: [
    { id: "1", x: 0.031, y: 0.645 },
    { id: "2", x: 0.0775, y: 1.042 },
    { id: "3", x: 0.454, y: 1.072 },
    { id: "5", x: 0.4425, y: 0.208 },
    { id: "6", x: 0.066, y: 0.178 },
  ],
  lamps: [
    lamp("pivot", 260, 617, LANTERN),
    lamp("turn", 285, 735), lamp("turnhome", 235, 515),
    lamp("well", 150, 812), lamp("urn", 150, 433), lamp("kiln", 385, 787), lamp("lampwright", 392, 470),
    lamp("roadnoon", 31, 800), lamp("roadnight", 31, 452),
    lamp("awning", 26, 1095), lamp("pannoon", 245, 1085), lamp("pannight", 275, 165),
    lamp("neck", 262, 700), lamp("necknight", 252, 548),
    lamp("glass", 170, 890, LANTERN), lamp("water", 240, 890, LANTERN), lamp("copper", 310, 890, LANTERN),
    lamp("glassnight", 90, 345, LANTERN), lamp("waternight", 150, 345, LANTERN), lamp("coppernight", 210, 345, LANTERN),
    ...[2, 3, 4, 5, 6].map((n, i) => lamp(`day${n}`, 150 + 45 * i, 930)),
  ],
  /** THE TALLY counts sand through the neck. */
  spinner: { x: 0.266, y: 0.65, halfW: 0.031, tilt: 0.2 },
  kickers: [
    /** THE PIVOT, twice: an eject direction is fixed, and it lets go upwards
     * into the night and downwards into the day, each time so that the ball
     * lands on the long rail and rolls down it to the bat. */
    { id: "pivotup", hold: { x: 0.26, y: 0.617 }, eject: { x: -0.6, y: -1 }, holdS: rules.turn.holdS, cooldownS: 0.6, ejectSpeed: 0.4 },
    { id: "pivotdown", hold: { x: 0.26, y: 0.617 }, eject: { x: 0.6, y: 1 }, holdS: rules.turn.holdS, cooldownS: 0.6, ejectSpeed: 0.4 },
    /** THE WELL and THE URN have no pocket, which would hold a ball one way up
     * or the other: a place that catches, and hands on to the right bat. */
    { id: "well", hold: { x: 0.15, y: 0.775 }, eject: { x: 0.65, y: 0.76 }, holdS: rules.well.holdS, cooldownS: 0.6, ejectSpeed: 1 },
    { id: "urn", hold: { x: 0.15, y: 0.47 }, eject: { x: 0.595, y: -0.804 }, holdS: rules.urn.holdS, cooldownS: 0.6, ejectSpeed: 0.5 },
    /** THE AWNING: noon's outlane kickback. */
    { id: "awning", hold: { x: 0.026, y: 1.143 }, eject: { x: 0, y: -1 }, holdS: 0.4, cooldownS: 0.6, ejectSpeed: 1.35 },
  ],
  /** THE PANS: across each gutter, under the bats and out on the dune. */
  subways: [
    { id: "catchnoon", speed: 0.5, exitSpeed: 0.3 },
    { id: "catchnight", speed: 0.5, exitSpeed: 0.3 },
  ],
  diverters: [
    /** noon: the arch the launched ball runs along; night: a wedge that plugs
     * the launch lane. */
    { id: "nightcap", blades: ["noon", "night"], initial: "noon", keepClear: KEEP_CLEAR.nightcap },
    /** noon: a wedge that guards the outlane; night: the bowl over the bats. */
    { id: "nooncap", blades: ["noon", "night"], initial: "noon", keepClear: KEEP_CLEAR.nooncap },
  ],
  states: [
    { name: "noon", gravity: 1, blades: { nightcap: "noon", nooncap: "noon" }, from: [{ x: 0.5475, y: 1.13 }] },
    { name: "night", gravity: -1, blades: { nightcap: "night", nooncap: "night" }, from: [{ x: 0.26, y: 0.617 }] },
    // the arch waits for a ball that is still up there
    { name: "coming home", gravity: 1, blades: { nightcap: "night", nooncap: "noon" }, from: [{ x: 0.26, y: 0.617 }] },
  ],
  parts: [
    { id: "sand-noon", x: 0.006, y: 0.7, w: 0.508, h: 0.25 },
    { id: "sand-night", x: 0.006, y: 0.29, w: 0.508, h: 0.24 },
    { id: "signs-noon", x: 0.07, y: 0.68, w: 0.35, h: 0.28 },
    { id: "signs-night", x: 0.06, y: 0.31, w: 0.37, h: 0.23 },
    { id: "stream", x: 0.246, y: 0.57, w: 0.028, h: 0.11 },
    { id: "gauge", x: 0.455, y: 0.56, w: 0.04, h: 0.22 },
    { id: "price", x: 0.436, y: 0.769, w: 0.018, h: 0.022 },
    { id: "gear", x: 0.522, y: 0.115, w: 0.05, h: 0.05 },
    { id: "bats-night", x: 0.17, y: 0.164, w: 0.21, h: 0.034 },
    { id: "bats-noon", x: 0.14, y: 1.052, w: 0.21, h: 0.034 },
  ],
};

export const SANDGLASS_SPEC: TableSpec = {
  ...CATALOGUE.sandglass,
  geometry: GEOMETRY,
  scoring: rules,
  createLogic: (ctx) => new SandglassLogic(ctx),
  attractTips: [
    ["ALL YOU HIT AT NOON", "IS TIME AT MIDNIGHT"],
    ["SHOOT THE NECK", "TO TURN THE GLASS"],
    ["AT MIDNIGHT THE BATS", "HANG FROM THE TOP"],
    ["THE PAN SAVES YOU", "FOR FIFTEEN GRAINS"],
    ["SELL THREE THINGS", "TO OPEN THE MARKET"],
  ],
  theme: {
    rail3d: 0xe09a62,
    rail3dElevated: 0xbdc9dc,
    rampGlass3d: 0x3ff0c0,
    accent: 0x3ff0c0,
    accentDeep: 0x12806a,
    bumper: 0xffb04a,
    bumperDeep: 0x7a3f22,
  },
};

export default SANDGLASS_SPEC;
