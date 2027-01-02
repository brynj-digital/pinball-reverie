/**
 * Many balls at once (`npm run crowd <table> [balls] [seeds]`, 3 balls and
 * 4 seeds by default): soak has one ball, and gridcheck's pass through one
 * another, so neither can tell whether several solid ones jam. The flippers
 * flap at random under the table's own rules, and every ball that is lost
 * comes back up the launch lane. Each run is 75 s.
 *
 * Fails on a ball that lies still for 3 s anywhere but on the plunger with
 * nothing holding it, and on one that leaves the table. Also printed: how deep
 * two balls were ever pressed into each other, and the time a step takes.
 */
import { Vec2 } from "planck";
import { FIXED_DT } from "../src/core/PhysicsWorld";
import type { Ball } from "../src/entities/Ball";
import { BALL_RADIUS, inShooterLane } from "../src/table/geometry";
import { TABLE_ORDER, TABLE_SPECS, type TableId } from "../src/table/specs";
import { buildRig } from "./rig";

const RUN_S = 75;
/** Between two balls up the lane (s). */
const SERVE_S = 0.7;
const STILL = 0.03;
const JAM_S = 3;

const [id, n = "3", runs = "4"] = process.argv.slice(2);
const spec = TABLE_SPECS[id as TableId];
if (!spec) throw new Error(`which table? ${TABLE_ORDER.join(", ")}`);
const g = spec.geometry;
const { spawn } = g.table;
const mm = (v: number) => Math.round(v * 1000);

let lost = 0;
let most = 0;
let deepest = 0;
let steps = 0;
const faults: string[] = [];
const began = performance.now();

for (let seed = 1; seed <= Number(runs); seed++) {
  let s = seed * 7919 + 13;
  const rand = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
  const gone = new Set<Ball>();
  const rig = buildRig(spec, { onDrain: (b) => gone.add(b) });
  const { pw, flippers, t } = rig;
  rig.serve();
  const down = flippers.map(() => false);
  const next = flippers.map(() => 0);
  const still = new Map<Ball, number>();
  /** Lost balls wait here, off the table and asleep. */
  const bench: Ball[] = [];
  const plunge = (b: Ball): void => b.body.setLinearVelocity(new Vec2(0, -t.plungerMaxSpeed * (0.8 + 0.2 * rand())));
  const launch = (b: Ball): void => {
    b.body.setActive(true);
    b.reset(spawn);
    plunge(b);
  };
  launch(rig.ball);
  let served = 0;
  for (let now = 0; now < RUN_S; now += FIXED_DT, steps++) {
    const free = (): boolean =>
      rig.balls.every((b) => bench.includes(b) || Vec2.distance(b.body.getPosition(), spawn) > 2 * BALL_RADIUS + 0.002);
    if (now - served > SERVE_S && rig.balls.length - bench.length < Number(n) && pw.gravityScale === 1 && free()) {
      launch(bench.shift() ?? rig.addBall());
      served = now;
    }
    flippers.forEach((f, i) => {
      if (now >= next[i]) {
        down[i] = !down[i];
        next[i] = now + 0.05 + rand() * (down[i] ? 0.5 : 0.6);
        if (down[i] && i < 2) rig.logic.onFlipper?.(i ? "right" : "left");
      }
      f.update(down[i], t);
    });
    rig.step();

    const live = rig.balls.filter((b) => !bench.includes(b));
    most = Math.max(most, live.length);
    for (const b of live) {
      const { x, y } = b.body.getPosition();
      const v = b.body.getLinearVelocity().length();
      const where = `(${mm(x)}, ${mm(y)}), seed ${seed}, ${now.toFixed(0)} s`;
      if (x < -0.03 || y < -0.03 || x > g.table.width + 0.03 || y > g.table.height + 0.03) {
        faults.push(`off the table at ${where}`);
        gone.add(b);
      }
      // the game launches one that rolls back on to the plunger
      if (pw.gravityScale > 0 && v < 0.05 && inShooterLane(g.table, x, y)) plunge(b);
      const held = v > STILL || rig.captive(b) || Math.abs(pw.gravityScale) < 0.05;
      const lain = held ? 0 : (still.get(b) ?? 0) + FIXED_DT;
      still.set(b, lain);
      if (lain > JAM_S) {
        faults.push(`jammed at ${where}`);
        gone.add(b);
      }
    }
    const loose = live.filter((b) => !rig.captive(b) && Math.abs(b.height.z) < 0.001);
    loose.forEach((a, i) => {
      for (const b of loose.slice(i + 1))
        deepest = Math.max(deepest, 2 * BALL_RADIUS - Vec2.distance(a.body.getPosition(), b.body.getPosition()));
    });
    for (const b of gone) {
      if (bench.includes(b)) continue;
      lost++;
      still.set(b, 0);
      bench.push(b);
      for (const k of rig.kickers) if (k.holds(b)) k.cancel();
      b.body.setLinearVelocity(new Vec2(0, 0));
      b.body.setActive(false);
    }
    gone.clear();
  }
}

console.log(
  `${id}: up to ${most} balls, ${runs} runs of ${RUN_S} s, ${lost} lost, ${faults.length} jammed or off the table, ` +
  `pressed ${Math.max(0, deepest * 1000).toFixed(1)} mm into each other at most, ${((performance.now() - began) / steps).toFixed(2)} ms a step`,
);
for (const f of faults.slice(0, 20)) console.log(`  ${f}`);
process.exit(faults.length ? 1 : 0);
