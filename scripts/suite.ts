/**
 * What the physics smoke tests are written with: `check` and a rig that keeps
 * a record of what happened. Used by simcheck.ts and by scripts/suites/<id>.ts,
 * the tests of one table each, which export a function that runs them.
 */
import { Vec2 } from "planck";
import { FIXED_DT } from "../src/core/PhysicsWorld";
import { parseTableSvg } from "../src/table/SvgCollision";
import { sensorApplies } from "../src/table/Surfaces";
import { TABLE_SPECS, type TableId } from "../src/table/specs";
import { buildRig as buildTable, playfieldSvg } from "./rig";

let failures = 0;
export const failed = (): number => failures;

export function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

/** The shared rig, with a record of what happened and a hand to place the ball. */
export function buildRig(id: TableId) {
  const svgText = playfieldSvg(id);
  const state = {
    drained: false,
    sensors: [] as string[],
    hits: [] as string[],
    labels: [] as string[],
    spins: 0,
    bankDone: false,
    modeEvents: [] as string[],
    videoModes: 0, // times the logic asked for an extended scoop hold
  };
  // suites toggle this to test saver-gated geometry (Moondial's gnomon)
  const flags = { saver: false };
  const rig = buildTable(TABLE_SPECS[id], {
    svg: svgText,
    saverActive: () => flags.saver,
    onHoldScoop: (_, open) => void (open && state.videoModes++),
    onDrain: () => (state.drained = true),
  });
  const { bus, ball } = rig;
  bus.on("sensor", ({ kind, id: sid, zMin, zMax }) => {
    if (sensorApplies({ zMin, zMax }, ball.height.z)) state.sensors.push(sid ? `${kind}:${sid}` : kind);
  });
  bus.on("hit", ({ kind, id: hid }) => state.hits.push(`${kind}:${hid}`));
  bus.on("spinnerTick", () => state.spins++);
  bus.on("bankComplete", () => (state.bankDone = true));
  bus.on("score", ({ label }) => state.labels.push(label));
  bus.on("mode", ({ kind }) => state.modeEvents.push(kind));

  function run(seconds: number, each?: () => void): void {
    const steps = Math.round(seconds / FIXED_DT);
    for (let i = 0; i < steps; i++) {
      rig.step();
      each?.();
    }
  }

  function placeBall(x: number, y: number, vx = 0, vy = 0): void {
    rig.cancelHolds();
    ball.height.reset();
    ball.body.setGravityScale(1);
    ball.body.setTransform(new Vec2(x, y), 0);
    ball.body.setLinearVelocity(new Vec2(vx, vy));
    ball.body.setAngularVelocity(0);
  }

  const wallR = parseTableSvg(svgText).walls[0].radius;
  return { ...rig, state, flags, run, placeBall, wallR };
}
