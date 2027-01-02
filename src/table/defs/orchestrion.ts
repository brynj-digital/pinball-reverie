import { CATALOGUE } from "../catalogue";
import type { TableSpec } from "../specs";
import type { ClearBox, DiverterDef, KickerDef, LampDef, PartDef, TableGeometry } from "../geometry";
import { OrchestrionLogic } from "../../game/orchestrion";
import rules from "../../../design/tables/orchestrion/rules.json";

/**
 * The Orchestrion (table 13, a mechanical orchestra the ball writes a tune
 * for): entity constants in metres, y down. The shape of the table is in
 * design/tables/orchestrion/playfield.svg, and placements are checked against
 * its anchor-* markers at load. Design truth: BRIEF.md beside it.
 *
 * Everything is on the floor. The pair stands right of centre, because the
 * bottom left is a keyboard running down to the left bat.
 */

/** The three stop bays in the case: where a drawn stop holds the ball, and
 * where TUTTI parks one. */
const BAYS = [0.226, 0.276, 0.326] as const;

const bay = (x: number, i: number): KickerDef => ({
  id: `swell${i + 1}`,
  hold: { x, y: 0.392 },
  eject: { x: 0, y: 1 },
  holdS: rules.stop.holdS,
  cooldownS: 0.6,
  ejectSpeed: 0.5,
});

/** A shutter waits until nobody is in its bay before it comes down. It never
 * waits to go up, or a parked ball would keep its own door shut. */
const shutter = (x: number, i: number): DiverterDef => ({
  id: `swell${i + 1}`,
  blades: ["shut", "open"],
  initial: "shut",
  keepClear: { x, y: 0.395, hw: 0.022, hh: 0.065, blade: "shut" } satisfies ClearBox,
});

const PIPE = "169, 207, 230";
const BRASS = "244, 210, 122";
const DRUM = "240, 138, 93";
const IVORY = "245, 233, 210";
const REED = "143, 214, 160";
const MAUVE = "224, 140, 255";
const LAMPS: LampDef[] = [
  // the five pipes: which one THE FIRST NOTE wants
  ...[0.082, 0.134, 0.186, 0.238, 0.29].map((x, i) => ({ id: `skill${i + 1}`, x, y: 0.1, rgb: IVORY })),
  // one lamp at each section's shots
  { id: "loop", x: 0.028, y: 0.556, rgb: PIPE },
  { id: "governor", x: 0.128, y: 0.5, rgb: PIPE },
  { id: "bells", x: 0.452, y: 0.535, rgb: BRASS },
  { id: "drums", x: 0.404, y: 0.262, rgb: DRUM },
  { id: "keys", x: 0.03, y: 0.79, rgb: IVORY },
  ...BAYS.map((x, i) => ({ id: `stop${i + 1}`, x, y: 0.45, rgb: REED })),
  // wind is mauve wherever it is
  { id: "bellows", x: 0.099, y: 0.56, rgb: MAUVE },
  { id: "console", x: 0.383, y: 0.452, rgb: MAUVE },
  { id: "perform", x: 0.408, y: 0.452, rgb: "255, 255, 255" },
  { id: "pedal", x: 0.495, y: 0.85, rgb: MAUVE },
  { id: "loosekey", x: 0.14, y: 0.862, rgb: "255, 90, 74" },
  // the beat, seen
  { id: "comb", x: 0.406, y: 0.635, rgb: BRASS },
  { id: "beatLeft", x: 0.16, y: 0.97, rgb: BRASS },
  { id: "beatRight", x: 0.444, y: 0.97, rgb: BRASS },
];

const player = (id: string, x: number, y: number, w = 0.046): PartDef => ({ id: `player-${id}`, x, y, w, h: 0.046 });
const PARTS: PartDef[] = [
  { id: "barrel", x: 0.13, y: 0.56, w: 0.25, h: 0.15 },
  ...rules.barrel.slots.map((_, i) => ({ id: `pin-${i + 1}`, x: 0.143, y: 0.63, w: 0.01, h: 0.01 })),
  { id: "loosekey", x: 0.1, y: 0.856, w: 0.074, h: 0.058 },
  { id: "bellows", x: 0.062, y: 0.314, w: 0.132, h: 0.191 },
  { id: "column", x: 0.2, y: 0.443, w: 0.012, h: 0.11 },
  ...BAYS.map((x, i) => ({ id: `swell-${i + 1}`, x: x - 0.02, y: 0.34, w: 0.04, h: 0.09 })),
  player("pipes", 0.112, 0.262),
  player("bells", 0.424, 0.36, 0.04),
  player("drums", 0.384, 0.126),
  player("keys", 0.06, 0.77),
  player("reeds", 0.276, 0.436),
  { id: "conductor", x: 0.232, y: 0.5, w: 0.046, h: 0.046 },
  { id: "gull", x: 0.03, y: 0.02, w: 0.034, h: 0.026, over: true },
];

const GEOMETRY: TableGeometry = {
  table: {
    width: 0.575,
    playfieldW: 0.52,
    height: 1.05,
    laneWallX: 0.52,
    laneTopY: 0.18,
    spawn: { x: 0.5475, y: 0.98 },
  },
  plunger: { x: 0.5475, saddleY: 1.0, tipRestY: 0.998, pull: 0.02, baseY: 1.04 },
  flippers: {
    left: { x: 0.213, y: 0.95 },
    right: { x: 0.391, y: 0.95 },
  },
  /** Three sizes of kettle drum. */
  bumpers: [
    { id: "1", x: 0.362, y: 0.222, r: 0.033 },
    { id: "2", x: 0.446, y: 0.285, r: 0.027 },
    { id: "3", x: 0.454, y: 0.178, r: 0.02 },
  ],
  /** The bellows' two ribs face each other, so a ball between them pumps. */
  slings: [
    {
      id: "ribl",
      verts: [
        { x: 0.062, y: 0.314 },
        { x: 0.105, y: 0.333 },
        { x: 0.062, y: 0.505 },
      ],
      kick: { x: 0.97, y: 0.24 },
    },
    {
      id: "ribr",
      verts: [
        { x: 0.151, y: 0.394 },
        { x: 0.194, y: 0.374 },
        { x: 0.194, y: 0.505 },
      ],
      kick: { x: -0.935, y: 0.355 },
    },
    {
      id: "snare",
      verts: [
        { x: 0.426, y: 0.704 },
        { x: 0.426, y: 0.798 },
        { x: 0.384, y: 0.798 },
      ],
      kick: { x: -0.45, y: -0.89 }, // up the table: flatter, it feeds the drain
    },
  ],
  /** The five bells, a ladder down the right wall. */
  dropTargets: {
    hw: 0.004,
    hh: 0.016,
    targets: [
      { id: "1", x: 0.468, y: 0.436 },
      { id: "2", x: 0.475, y: 0.473 },
      { id: "3", x: 0.482, y: 0.51 },
      { id: "4", x: 0.489, y: 0.547 },
      { id: "5", x: 0.496, y: 0.584 },
    ],
  },
  /** M-U-S-I-C, one letter to a pipe. */
  rollovers: [0.082, 0.134, 0.186, 0.238, 0.29].map((x, i) => ({ id: `${i + 1}`, x, y: 0.16 })),
  lamps: LAMPS,
  /** The governor, across the top of the bellows. */
  spinner: { x: 0.121, y: 0.392, halfW: 0.029 },
  kickers: [
    ...BAYS.map(bay),
    {
      /** The console throws the ball up, into the mouth of the trunk. */
      id: "console",
      hold: { x: 0.383, y: 0.41 },
      eject: { x: 0, y: -1 },
      holdS: rules.console.holdS,
      cooldownS: 0.6,
      ejectSpeed: 0.6,
    },
    {
      /** The pedal: right outlane kickback, caught at the foot of the lane and
       * fired from the top of it. */
      id: "pedal",
      hold: { x: 0.495, y: 0.668 },
      eject: { x: -0.26, y: -1 },
      holdS: 0.25,
      cooldownS: 0.6,
      ejectSpeed: 2.0,
    },
  ],
  /** The wind trunk: from the console to the top of the keyboard. */
  subways: [{ id: "trunk", speed: 1.1, exitSpeed: 0.3 }],
  diverters: [{ id: "loosekey", blades: ["down", "sprung"], initial: "down" }, ...BAYS.map(shutter)],
  parts: PARTS,
};

export const ORCHESTRION_SPEC: TableSpec = {
  ...CATALOGUE.orchestrion,
  geometry: GEOMETRY,
  scoring: rules,
  createLogic: (ctx) => new OrchestrionLogic(ctx),
  attractTips: [
    ["EVERY SHOT IS A NOTE", "WRITE THE TUNE"],
    ["LEFT IS LOW", "RIGHT IS HIGH"],
    ["KEEP THE BELLOWS FULL", "OR THE KEY SPRINGS UP"],
    ["THE FLIPPERS MOVE", "THE LIT PIPE"],
    ["WAKE ALL FIVE PLAYERS", "THEN THE CONSOLE"],
  ],
  // lacquer and brass; mauve is the wind's and stays off the general accents
  theme: {
    rail3d: 0x8d5a3c,
    rail3dElevated: 0xe2b98c,
    rampGlass3d: 0xe08cff,
    accent: 0xf4d27a,
    accentDeep: 0xa5781f,
    bumper: 0xf5e9d2,
    bumperDeep: 0xa5623f,
  },
};

export default ORCHESTRION_SPEC;
