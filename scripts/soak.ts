/**
 * Randomized play soak (`npm run soak [seed] [table]`, table defaults to
 * every table): launch the ball, flap the flippers with random hold/release
 * patterns for 10 simulated minutes, and flag any spot where the ball sits
 * nearly motionless — a genuine geometry trap. Cradles don't count: flippers
 * toggle within 1.5 s, well inside the 2.5 s stuck window. Kicker holds
 * (max 2.0 s) and subway transits (moving) stay under it too.
 */
import { Vec2 } from "planck";
import { FIXED_DT } from "../src/core/PhysicsWorld";
import { inShooterLane, onPlayfieldSide } from "../src/table/geometry";
import { TABLE_SPECS, TABLE_ORDER, type TableId } from "../src/table/specs";
import { buildRig } from "./rig";

const SIM_SECONDS = 600;
const STUCK_WINDOW = 2.5; // s of near-zero speed with flippers at rest

const seedArg = Number(process.argv[2] ?? 1);
const tables: TableId[] = process.argv[3] ? [process.argv[3] as TableId] : [...TABLE_ORDER];

let anyStuck = 0;

for (const tableId of tables) {
  let seed = seedArg;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

  const spec = TABLE_SPECS[tableId];
  const g = spec.geometry;
  // stand-in ball-saver window: live for 8 s after each (re)launch, so
  // saver-gated geometry (Moondial's gnomon) gets soak coverage in both states
  let lastLaunch = -Infinity;
  let simNow = 0;
  let drainFlag = false;
  // real table logic drives lit-state (hatch/gutter light up and consume
  // exactly as in the game, so the soak exercises both outlane behaviours)
  const rig = buildRig(spec, {
    saverActive: () => simNow - lastLaunch < 8,
    onDrain: () => (drainFlag = true),
  });
  const { t, pw, ball, flippers, logic } = rig;

  const pressed = flippers.map(() => false);
  const nextToggle = flippers.map(() => 0);
  let stillTime = 0;
  let drains = 0;
  let launches = 0;
  const stuck: { x: number; y: number; time: number; kind: string }[] = [];

  // Kinetic-loop detector: sample the ball every 0.5 s; if the last 20 s of
  // samples all fit in a 0.2 m box in the upper field (y < 0.8 — flippers
  // can't reach there, so confinement means a self-sustaining bounce orbit
  // between kickers), flag it. Catches loops the zero-speed detector can't.
  // On a table that turns over, it is as far from the pair it falls towards.
  const LOOP_SAMPLES = 40; // × 0.5 s = 20 s window
  const LOOP_BOX = 0.2;
  const REACH = 0.13;
  const { left, right, far } = g.flippers;
  const outOfReach = (y: number): boolean => {
    if (!far) return y < 0.8;
    return pw.gravityScale < 0 ? y > Math.max(far.left.y, far.right.y) + REACH : y < Math.min(left.y, right.y) - REACH;
  };
  const loopBuf: { x: number; y: number }[] = [];

  for (let step = 0, steps = SIM_SECONDS / FIXED_DT; step < steps; step++) {
    const now = step * FIXED_DT;
    simNow = now;

    // random flipper pattern: taps and holds, 0.05–1.5 s per state
    for (let i = 0; i < flippers.length; i++) {
      if (now >= nextToggle[i]) {
        pressed[i] = !pressed[i];
        nextToggle[i] = now + 0.05 + rand() * (pressed[i] ? 1.45 : 1.0);
        // main-flipper press edge drives lane change, as in Game
        if (pressed[i] && i < 2) logic.onFlipper?.(i === 0 ? "left" : "right");
      }
      // a third bat on a main button goes where that button goes
      const shared = i === 2 && g.flippers.upper?.button;
      flippers[i].update(pressed[shared ? (shared === "left" ? 0 : 1) : i], t);
    }

    // relaunch from the lane whenever the ball settles there
    const p = ball.body.getPosition();
    const v = ball.body.getLinearVelocity();
    const speed = Math.hypot(v.x, v.y);
    const inLane = inShooterLane(g.table, p.x, p.y);
    if (inLane && speed < 0.05 && p.y > 0.95 && pw.gravityScale > 0) {
      // sample the real plunger range so the soak covers what players can do
      const launch = t.plungerMinSpeed + rand() * (t.plungerMaxSpeed - t.plungerMinSpeed);
      ball.body.setLinearVelocity(new Vec2(0, -launch));
      lastLaunch = now;
      launches++;
    }

    rig.step();

    if (drainFlag) {
      drainFlag = false;
      drains++;
      rig.serve();
      stillTime = 0;
      loopBuf.length = 0;
      continue;
    }

    // Out-of-bounds: a ball outside the table envelope ghosted through the
    // shell (mis-layered) — always a bug, and invisible to the stuck/loop
    // detectors (it just falls forever). Flag it and reset.
    if (p.x < -0.03 || p.x > g.table.width + 0.03 || p.y < -0.03 || p.y > g.table.height + 0.03) {
      stuck.push({ x: p.x, y: p.y, time: now, kind: `OOB L${ball.layer}` });
      rig.serve();
      stillTime = 0;
      loopBuf.length = 0;
      continue;
    }

    if (step % Math.round(0.5 / FIXED_DT) === 0) {
      if (outOfReach(p.y) && onPlayfieldSide(g.table, p.x)) {
        loopBuf.push({ x: p.x, y: p.y });
        if (loopBuf.length > LOOP_SAMPLES) loopBuf.shift();
        if (loopBuf.length === LOOP_SAMPLES) {
          const xs = loopBuf.map((s) => s.x);
          const ys = loopBuf.map((s) => s.y);
          const w = Math.max(...xs) - Math.min(...xs);
          const h = Math.max(...ys) - Math.min(...ys);
          if (w < LOOP_BOX && h < LOOP_BOX) {
            stuck.push({
              x: (Math.max(...xs) + Math.min(...xs)) / 2,
              y: (Math.max(...ys) + Math.min(...ys)) / 2,
              time: now,
              kind: "LOOP",
            });
            rig.serve();
            loopBuf.length = 0;
          }
        }
      } else {
        loopBuf.length = 0;
      }
    }

    // stuck = motionless outside the lane. No flipper-state condition: the
    // random pattern toggles each flipper within 1.5 s, so a ball motionless
    // for the whole window cannot be resting on a flipper. Scripted holds
    // (magnet, a lift's dwell, a kicker's extended video-mode hold) are
    // legitimate stillness — exempt, like the drain guard; their own
    // cooldown/eject logic guarantees release. So is hanging weightless while
    // the table turns.
    if (!inLane && speed < 0.015 && !rig.captive(ball) && Math.abs(pw.gravityScale) > 0.05) {
      stillTime += FIXED_DT;
      if (stillTime >= STUCK_WINDOW) {
        stuck.push({ x: p.x, y: p.y, time: now, kind: `STUCK L${ball.layer}` });
        rig.serve();
        stillTime = 0;
      }
    } else {
      stillTime = 0;
    }
  }

  console.log(
    `${tableId} seed=${seedArg}: ${SIM_SECONDS}s sim, ${launches} launches, ${drains} drains, ${stuck.length} stuck`,
  );
  for (const s of stuck) {
    console.log(`  ${s.kind} at (${s.x.toFixed(4)}, ${s.y.toFixed(4)}) t=${s.time.toFixed(1)}s`);
  }
  anyStuck += stuck.length;
}

process.exit(anyStuck ? 1 : 0);
