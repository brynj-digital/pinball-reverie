/**
 * Headless behaviour check for the M12 entities (`npm run entcheck`):
 * Diverter, Lift, Magnet, Disc — exercised in a synthetic world (no table
 * SVG), so the engine features can be verified before any playfield exists
 * (the Night Mail brief §8 builds them ahead of the table). Each check
 * mirrors the Game/sim wiring: entity update() per fixed step, field forces
 * in beforeStep, height integration in afterStep. The pieces of tables 10 to
 * 13 (reversed gravity, scenery, belts) are checked on a toy table, so that
 * the SVG parser and the shared rig are in it too, and so is gridcheck.
 */
import { Vec2 } from "planck";
import { EventBus } from "../src/core/EventBus";
import { Camera, BALL_BACK } from "../src/core/Camera";
import { PhysicsWorld, FIXED_DT } from "../src/core/PhysicsWorld";
import { buildSurfaces, contactApplies } from "../src/table/Surfaces";
import { Ball } from "../src/entities/Ball";
import { Flipper } from "../src/entities/Flipper";
import { Diverter } from "../src/entities/Diverter";
import { Lift } from "../src/entities/Lift";
import { Magnet } from "../src/entities/Magnet";
import { Disc } from "../src/entities/Disc";
import type { HeightProfile } from "../src/table/SvgCollision";
import { DEFAULT_TUNING } from "../src/tuning";
import { FLIPPER, type ClearBox } from "../src/table/geometry";
import { gridcheck, tableStates, untried } from "./gridcheck";
import { buildMachine, buildRig, type Asked } from "./rig";
import { sensor, toy, wall, type ToyOptions } from "./toy";

let failures = 0;
function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

function makeRig() {
  const t = { ...DEFAULT_TUNING };
  const bus = new EventBus();
  const pw = new PhysicsWorld(bus, t);
  const ball = new Ball(pw.world, t, { x: 0.3, y: 0.3 }, []);
  pw.setZGate((tag, x, y) => contactApplies(tag, [], x, y, ball.height.z));
  const place = (x: number, y: number, vx = 0, vy = 0) => {
    ball.height.reset();
    ball.body.setGravityScale(1);
    ball.body.setTransform(new Vec2(x, y), 0);
    ball.body.setLinearVelocity(new Vec2(vx, vy));
    ball.body.setAngularVelocity(0);
  };
  const run = (seconds: number, each: () => void) => {
    for (let i = 0, n = Math.round(seconds / FIXED_DT); i < n; i++) each();
  };
  return { t, bus, pw, ball, place, run };
}

function profile(
  name: string,
  pts: { x: number; y: number }[],
  hFrom: number,
  hTo: number,
): HeightProfile {
  const cumLen = [0];
  for (let i = 1; i < pts.length; i++)
    cumLen.push(cumLen[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { name, pts, layer: 1, hFrom, hTo, cumLen };
}

// ─────────────────────── Flipper balance ───────────────────────
// The bat is symmetric about its own axis, so its centre of mass must sit
// on that axis, and the left and right bats must be exact mirrors. planck
// before 1.4.3 put it 2.7 mm off (a typo in its polygon mass sum), on
// opposite sides of the two bats, so they did not flip alike.
{
  const t = { ...DEFAULT_TUNING };
  const pw = new PhysicsWorld(new EventBus(), t);
  const [l, r] = (["left", "right"] as const).map(
    (side) => new Flipper(pw.world, pw.world.createBody(), side, t, { x: 0.3, y: 0.5 }).body,
  );
  const lc = l.getLocalCenter();
  const rc = r.getLocalCenter();
  check(
    "flipper: centre of mass on the bat's axis",
    Math.abs(lc.y) < 1e-6 && Math.abs(rc.y) < 1e-6,
    `left ${(lc.y * 1000).toFixed(2)} mm, right ${(rc.y * 1000).toFixed(2)} mm`,
  );
  check(
    "flipper: left and right bats are mirror images",
    Math.abs(lc.x + rc.x) < 1e-6 &&
      Math.abs(l.getMass() - r.getMass()) < 1e-6 &&
      Math.abs(l.getInertia() - r.getInertia()) < 1e-9,
    `centre x ${(lc.x * 1000).toFixed(2)} / ${(rc.x * 1000).toFixed(2)} mm`,
  );
}

// ─────────────── Flipper z-band (M15, the terrace bat) ───────────────
// A banded flipper must ignore a ground ball rolling past and bat a ball
// standing on a platform surface. Rig: a flat h=0.034 terrace surface
// under the bat line; a flipper at (0.3, 0.5) banded 0.030..0.080. The
// platform ball gets there the real way: released airborne and landing
// (the M11 ballistic landing the lift uses).
{
  const t = { ...DEFAULT_TUNING };
  const bus = new EventBus();
  const pw = new PhysicsWorld(bus, t);
  const terraceProfile: HeightProfile = {
    ...profile("terrace", [
      { x: 0.1, y: 0.5 },
      { x: 0.5, y: 0.5 },
    ], 0.034, 0.034),
    surface: "terrace",
    surfaceHalfWidth: 0.1,
  };
  const surfaces = buildSurfaces([terraceProfile]);
  const ball = new Ball(pw.world, t, { x: 0.3, y: 0.3 }, surfaces);
  pw.setZGate((tag, x, y) => contactApplies(tag, surfaces, x, y, ball.height.z));
  const flipper = new Flipper(pw.world, pw.world.createBody(), "left", t,
    { x: 0.3, y: 0.52 }, { min: 0.03, max: 0.08 });
  const step = () => {
    flipper.update(false, t);
    pw.update(
      FIXED_DT,
      () => ball.height.applyForces(ball.body),
      () => {
        const p = ball.body.getPosition();
        const v = ball.body.getLinearVelocity();
        ball.height.step(FIXED_DT, p.x, p.y, Math.hypot(v.x, v.y));
      },
    );
  };
  const runS = (secs: number) => {
    for (let i = 0; i < secs / FIXED_DT; i++) step();
  };
  // ground ball rolls straight through the bat line
  ball.height.reset();
  ball.body.setGravityScale(1);
  ball.body.setTransform(new Vec2(0.18, 0.51), 0);
  ball.body.setLinearVelocity(new Vec2(0.6, 0));
  runS(0.8);
  check(
    "z-band flipper: ground ball passes beneath",
    ball.body.getPosition().x > 0.4,
    `x=${ball.body.getPosition().x.toFixed(3)}`,
  );
  // platform ball: released airborne over the terrace, lands at h34, rolls
  // into the bat and is deflected (it then slides off the bat face and
  // drops to the field — legitimate; what matters is the block at height)
  ball.body.setTransform(new Vec2(0.18, 0.51), 0);
  ball.body.setLinearVelocity(new Vec2(0.6, 0));
  ball.height.beginTransit(0.05);
  ball.height.endTransitAirborne();
  let landed = false;
  let maxXAtHeight = 0;
  for (let i = 0; i < 0.8 / FIXED_DT; i++) {
    step();
    if (ball.height.supportName === "terrace") {
      landed = true;
      maxXAtHeight = Math.max(maxXAtHeight, ball.body.getPosition().x);
    }
  }
  check(
    "z-band flipper: platform ball lands and is blocked by the bat",
    landed && maxXAtHeight < 0.37,
    `maxX@h=${maxXAtHeight.toFixed(3)}`,
  );
}

// ─────────────────────────── Diverter ───────────────────────────
{
  const { t, pw, ball, place, run } = makeRig();
  const blades = [
    {
      diverter: "points",
      blade: "main",
      pts: [
        { x: 0.2, y: 0.5 },
        { x: 0.32, y: 0.5 },
      ],
      radius: 0.006,
    },
    {
      diverter: "points",
      blade: "branch",
      pts: [
        { x: 0.4, y: 0.5 },
        { x: 0.5, y: 0.5 },
      ],
      radius: 0.006,
    },
  ];
  const dv = new Diverter(pw.world, pw, {
    id: "points",
    blades: ["main", "branch"],
    initial: "main",
  }, blades, t);

  const step = () =>
    pw.update(
      FIXED_DT,
      () => ball.height.applyForces(ball.body),
      () => {
        const p = ball.body.getPosition();
        ball.height.step(FIXED_DT, p.x, p.y);
      },
    );

  place(0.26, 0.4, 0, 0.5);
  run(1.0, step);
  const blocked = ball.body.getPosition();
  check("diverter: initial blade is solid", blocked.y < 0.5, `y=${blocked.y.toFixed(3)}`);

  dv.setBlade("branch");
  place(0.26, 0.4, 0, 0.5);
  run(1.0, step);
  const through = ball.body.getPosition();
  check("diverter: deselected blade is open", through.y > 0.55, `y=${through.y.toFixed(3)}`);
  check("diverter: reports its blade", dv.blade === "branch");

  // the branch blade must now block where it lies
  dv.setBlade("branch"); // no-op path
  place(0.45, 0.4, 0, 0.5);
  run(1.0, step);
  const blockedB = ball.body.getPosition();
  check("diverter: selected blade is solid", blockedB.y < 0.5, `y=${blockedB.y.toFixed(3)}`);
}

// ─────────────── Diverter: inert (off-field) blade ───────────────
// The retractable-post pattern (Moondial's gnomon, the Sump's floodgate):
// one blade is the feature, the other a tiny sliver parked where no ball
// can reach — selecting it is how a diverter "retracts". Prove the sliver
// is a legal blade and that the post position is genuinely open while the
// sliver is selected.
{
  const { t, pw, ball, place, run } = makeRig();
  const blades = [
    {
      diverter: "gnomon",
      blade: "up",
      pts: [
        { x: 0.24, y: 0.5 },
        { x: 0.28, y: 0.5 },
      ],
      radius: 0.005,
    },
    {
      // inert sliver: 4 mm chain tucked at the rig edge, unreachable
      diverter: "gnomon",
      blade: "down",
      pts: [
        { x: 0.02, y: 0.02 },
        { x: 0.024, y: 0.02 },
      ],
      radius: 0.002,
    },
  ];
  const dv = new Diverter(pw.world, pw, {
    id: "gnomon",
    blades: ["up", "down"],
    initial: "down",
  }, blades, t);

  const step = () =>
    pw.update(
      FIXED_DT,
      () => ball.height.applyForces(ball.body),
      () => {
        const p = ball.body.getPosition();
        ball.height.step(FIXED_DT, p.x, p.y);
      },
    );

  place(0.26, 0.4, 0, 0.5);
  run(1.0, step);
  check(
    "diverter: inert blade leaves the post position open",
    ball.body.getPosition().y > 0.55,
    `y=${ball.body.getPosition().y.toFixed(3)}`,
  );

  dv.setBlade("up");
  place(0.26, 0.4, 0, 0.5);
  run(1.0, step);
  check(
    "diverter: post rises when selected",
    ball.body.getPosition().y < 0.5,
    `y=${ball.body.getPosition().y.toFixed(3)}`,
  );

  // retract under a ball parked NEXT to the post (not overlapping): the
  // swap must go through immediately — deferral is only for overlap.
  dv.setBlade("down");
  place(0.26, 0.4, 0, 0.5);
  run(1.0, step);
  check(
    "diverter: post retracts and the lane reopens",
    ball.body.getPosition().y > 0.55,
    `y=${ball.body.getPosition().y.toFixed(3)}`,
  );
}

// ───────────────────────────── Lift ─────────────────────────────
{
  const { pw, ball, place, run } = makeRig();
  const path = profile(
    "incline",
    [
      { x: 0.2, y: 0.9 },
      { x: 0.2, y: 0.6 },
    ],
    0,
    0.06,
  );
  const lift = new Lift({ id: "incline", dwellS: 0.2, speed: 0.15, exitSpeed: 0.5 }, path);
  let ejected = false;
  let zAtEject = 0;
  let landed = false;
  lift.onEject = () => {
    ejected = true;
    zAtEject = ball.height.z;
  };

  place(0.2, 0.9);
  check("lift: captures", lift.capture(ball));
  let maxZ = 0;
  let sawLiftSupport = false;
  run(4.0, () => {
    pw.update(
      FIXED_DT,
      () => ball.height.applyForces(ball.body),
      () => {
        const p = ball.body.getPosition();
        ball.height.step(FIXED_DT, p.x, p.y);
      },
    );
    lift.update(FIXED_DT);
    maxZ = Math.max(maxZ, ball.height.z);
    if (ball.height.supportName === "lift") sawLiftSupport = true;
    if (ejected && ball.height.supportName === "field" && ball.height.z === 0) landed = true;
  });
  check("lift: carried the ball up its profile", maxZ > 0.055, `maxZ=${(maxZ * 1000).toFixed(1)}mm`);
  check("lift: reads as a lift transit, not a subway", sawLiftSupport);
  check("lift: released at the top", ejected && zAtEject > 0.055, `z=${(zAtEject * 1000).toFixed(1)}mm`);
  check(
    "lift: ballistic hand-off landed back at ground",
    !lift.active && landed,
    `z=${ball.height.z}`,
  );
}

// ──────────────────────────── Magnet ────────────────────────────
{
  const { pw, ball, place, run } = makeRig();
  const magnet = new Magnet({
    id: "hook",
    x: 0.3,
    y: 0.5,
    radius: 0.08,
    pull: 30,
    captureRadius: 0.012,
    holdS: 0.4,
    fling: { x: 1, y: 0 },
    flingSpeed: 1.2,
    cooldownS: 1,
  });
  let captured = false;
  let released = false;
  magnet.onCapture = () => (captured = true);
  magnet.onRelease = () => (released = true);

  const step = () => {
    pw.update(
      FIXED_DT,
      () => {
        ball.height.applyForces(ball.body);
        magnet.applyForces([ball]);
      },
      () => {
        const p = ball.body.getPosition();
        ball.height.step(FIXED_DT, p.x, p.y);
      },
    );
    magnet.update(FIXED_DT, [ball]);
  };

  // unlit: the ball sails straight past
  magnet.lit = false;
  place(0.25, 0.5, 1.0, 0);
  run(0.3, step);
  check("magnet: unlit is inert", !captured && ball.body.getPosition().x > 0.4);

  // lit: snagged at speed, held, then flung along def.fling
  magnet.lit = true;
  place(0.25, 0.5, 1.0, 0);
  run(0.2, step);
  check("magnet: lit snags a passing ball", captured && magnet.holding);
  run(0.5, step);
  const v = ball.body.getLinearVelocity();
  check("magnet: holds then flings", released && !magnet.holding);
  check(
    "magnet: fling follows def.fling at flingSpeed",
    v.x > 0.9 && Math.abs(v.y) < 0.4,
    `v=(${v.x.toFixed(2)}, ${v.y.toFixed(2)})`,
  );

  // directed fling (Thunderhead): flingDir overrides def.fling at release
  run(1.1, step); // clear the post-fling cooldown first
  magnet.flingDir = { x: 0, y: -1 };
  place(0.25, 0.5, 1.0, 0);
  run(0.2, step);
  run(0.5, step);
  const vd = ball.body.getLinearVelocity();
  check(
    "magnet: flingDir overrides def.fling",
    !magnet.holding && vd.y < -0.6 && Math.abs(vd.x) < 0.4,
    `v=(${vd.x.toFixed(2)}, ${vd.y.toFixed(2)})`,
  );
  magnet.flingDir = null;
}

// ───────────────────────────── Disc ─────────────────────────────
{
  const { pw, ball, place, run } = makeRig();
  const disc = new Disc({ id: "turntable", x: 0.3, y: 0.5, r: 0.04, grip: 8, maxAccel: 40 });

  const step = () => {
    pw.update(
      FIXED_DT,
      () => {
        ball.height.applyForces(ball.body);
        disc.applyForces([ball]);
      },
      () => {
        const p = ball.body.getPosition();
        ball.height.step(FIXED_DT, p.x, p.y);
      },
    );
    disc.update(FIXED_DT);
  };

  // parked: no sideways force (ball directly below the centre only falls)
  disc.spin = 0;
  place(0.3, 0.53);
  run(0.15, step);
  check("disc: parked is inert", Math.abs(ball.body.getLinearVelocity().x) < 0.01);

  // spinning: tangential coupling deflects the crosser sideways
  disc.spin = 10;
  place(0.3, 0.53);
  run(0.15, step);
  const vx = ball.body.getLinearVelocity().x;
  check("disc: spin deflects a ground ball tangentially", vx < -0.05, `vx=${vx.toFixed(3)}`);
  check("disc: integrates its render angle", disc.angle > 1);

  // out of reach: an elevated ball is untouched (transit above the disc)
  disc.spin = 10;
  place(0.3, 0.53);
  ball.height.beginTransit(0.04);
  run(0.15, step);
  // the scripted transit isn't easing the ball here, so only the disc could
  // have moved it sideways — it must not have
  check(
    "disc: ignores a ball riding above it",
    Math.abs(ball.body.getLinearVelocity().x) < 0.01,
  );
  ball.height.endTransit();
}

// ══════════════════ Reversed gravity, scenery, belts ══════════════════

/** A toy table's hardware, with a hand on the ball, the bats and the rules. */
function toyMachine(options: ToyOptions = {}) {
  const { spec, svg } = toy(options);
  const m = buildMachine(spec.geometry, svg);
  const ask: Asked = {};
  const place = (x: number, y: number, vx = 0, vy = 0, b = m.ball) => {
    m.cancelHolds();
    b.height.reset();
    b.body.setGravityScale(1);
    b.body.setTransform(new Vec2(x, y), 0);
    b.body.setLinearVelocity(new Vec2(vx, vy));
    b.body.setAngularVelocity(0);
  };
  const run = (seconds: number, each?: () => void) => {
    for (let i = 0, n = Math.round(seconds / FIXED_DT); i < n; i++) {
      m.step(ask);
      each?.();
    }
  };
  const press = (bats: Flipper[], down: boolean) => bats.forEach((f) => f.update(down, m.t));
  press(m.flippers, false);
  return { ...m, ask, place, run, press, at: () => m.ball.body.getPosition(), speed: () => m.ball.body.getLinearVelocity().length() };
}
const mm = (v: number) => `${(v * 1000).toFixed(0)}`;

// ─────────────────────────── Far flippers ───────────────────────────
// The pair at the top is the normal pair turned over: under reversed gravity
// it must play exactly as the normal pair does under normal gravity.
{
  const rig = toyMachine({ far: true });
  const [left, right, farLeft, farRight] = rig.flippers;
  const angle = (f: Flipper) => f.joint.getJointAngle();
  /** The caps are in the way of the idle pair, so the table turns as a game
   * would: both change over while the ball is clear of them. */
  const turnOver = (g: number) => {
    rig.ask.diverterBlade = (id) => ((id === "top") === g < 0 ? "open" : "shut");
    rig.place(0.15, 0.3);
    rig.turn(0);
    rig.run(0.05);
    rig.turn(g);
  };
  for (const g of [1, 0, -1]) {
    turnOver(g);
    rig.press(rig.flippers, true);
    rig.run(0.2);
    const up = rig.flippers.map(angle);
    rig.press(rig.flippers, false);
    rig.run(0.5);
    const rest = rig.flippers.map(angle);
    // the far bats stop where the normal ones do, turned the other way
    const twins = (a: number[]) => Math.abs(a[0] + a[2]) < 0.005 && Math.abs(a[1] + a[3]) < 0.005;
    check(
      `far flippers: full stroke and back, gravity ${g}`,
      up[2] > FLIPPER.sweep * 0.95 && up[3] < -FLIPPER.sweep * 0.95 && Math.abs(rest[2]) < 0.04 && Math.abs(rest[3]) < 0.04 && twins(up) && twins(rest),
      `up ${up.slice(2).map((a) => a.toFixed(2)).join(" / ")}, rest ${rest.slice(2).map((a) => a.toFixed(3)).join(" / ")}`,
    );
  }
  check(
    "far flippers: tips rest up the table",
    farLeft.body.getWorldPoint(new Vec2(FLIPPER.length, 0)).y < 0.07 && farRight.body.getWorldPoint(new Vec2(-FLIPPER.length, 0)).y < 0.07,
  );

  /** Fastest the ball leaves a bat it was resting on, and which way. */
  const shot = (bat: Flipper, far: boolean, along: number) => {
    const dir = far ? 1 : -1;
    const side = bat.side === "left" ? 1 : -1;
    const pivot = bat.body.getPosition();
    turnOver(-dir);
    // just off the resting bat's face, and then let it settle there
    const a = FLIPPER.restAngle;
    const off = 0.0135 + 0.0115;
    rig.place(pivot.x + side * (along * Math.cos(a) + off * Math.sin(a)), pivot.y - dir * (along * Math.sin(a) - off * Math.cos(a)));
    rig.run(0.05);
    rig.press([bat], true);
    let best = { v: 0, vy: 0 };
    rig.run(0.25, () => {
      const v = rig.ball.body.getLinearVelocity();
      if (v.length() > best.v) best = { v: v.length(), vy: v.y };
    });
    rig.press([bat], false);
    rig.run(0.3);
    return best;
  };
  for (const [near, far] of [[left, farLeft], [right, farRight]] as const)
    for (const along of [0.04, 0.06]) {
      const a = shot(near, false, along);
      const b = shot(far, true, along);
      check(
        `far flippers: the ${far.side} one shoots as hard as its twin, ${mm(along)} mm out`,
        b.v > 1.5 && b.v >= a.v * 0.99 && a.vy < 0 && b.vy > 0,
        `${b.v.toFixed(2)} against ${a.v.toFixed(2)} m/s`,
      );
    }

  turnOver(-1);
  rig.press([farLeft], true);
  rig.run(0.3);
  rig.place(0.085, 0.2);
  rig.run(2);
  check(
    "far flippers: a raised one cradles the ball",
    rig.speed() < 0.05 && rig.at().y > 0.1 && rig.at().y < 0.16,
    `at (${mm(rig.at().x)}, ${mm(rig.at().y)}), ${rig.speed().toFixed(3)} m/s`,
  );
}

// ─────────────────────────── Gravity ───────────────────────────
{
  // a saucer at each end of the ball's fall, so that it has somewhere to sleep
  const rig = toyMachine({ far: true, svg: wall("low", "M 100 350 L 150 365 L 200 350") + wall("high", "M 100 250 L 150 235 L 200 250") });
  const drains: string[] = [];
  rig.bus.on("sensor", ({ kind, id }) => {
    if (kind === "drain" && rig.pw.drainOpen(id)) drains.push(id ?? "near");
  });
  rig.place(0.15, 0.3);
  rig.run(3);
  const slept = !rig.ball.body.isAwake();
  rig.turn(-1);
  rig.run(1);
  check("gravity: turning over wakes a sleeping ball", slept && rig.at().y < 0.28, `y=${mm(rig.at().y)}`);
  rig.turn(0);
  rig.place(0.15, 0.3);
  rig.run(2);
  check("gravity: 0 is weightless", Math.abs(rig.at().y - 0.3) < 1e-6);

  // the drains lie beyond the caps, where the ball is put by hand
  const visit = (g: number, y: number) => {
    rig.turn(g);
    drains.length = 0;
    rig.place(0.15, 0.3);
    rig.run(0.05);
    rig.place(0.15, y, 0, y < 0.3 ? -0.3 : 0.3);
    rig.run(0.1);
    return drains.join();
  };
  const got = [visit(1, 0.55), visit(1, 0.05), visit(-1, 0.55), visit(-1, 0.05)];
  check("gravity: each drain takes balls only while it pulls that way", got.join("|") === "near|||far", got.join("|"));
  rig.place(0.15, 0.3);
  rig.turn(1);
  rig.run(0.05);
  rig.place(0.15, 0.03);
  rig.run(0.02);
  drains.length = 0;
  rig.turn(-1);
  check("gravity: a drain that opens under a ball takes it", drains.join() === "far", drains.join());
}
{
  // what holds and carries balls does not care which way is down
  const path = `<path id="height-profile-tube" data-height-from="-8" data-height-to="-8" d="M 220 300 L 220 420"/>`;
  const rig = toyMachine({
    far: true,
    geometry: {
      kickers: [{ id: "cup", hold: { x: 0.1, y: 0.3 }, eject: { x: 1, y: 0 }, holdS: 0.5, cooldownS: 0.5, ejectSpeed: 1 }],
      subways: [{ id: "tube", speed: 0.3, exitSpeed: 0.5 }],
    },
    svg: sensor("kicker-cup", 90, 290, 20, 20) + sensor("subway-tube", 210, 290, 20, 20) + path,
  });
  rig.turn(-1);
  rig.place(0.1, 0.3);
  const cup = rig.kickers[0];
  cup.capture(rig.ball);
  rig.run(0.45);
  const held = cup.holding && Math.hypot(rig.at().x - 0.1, rig.at().y - 0.3) < 1e-3;
  rig.run(0.08);
  const v = rig.ball.body.getLinearVelocity();
  check("gravity: a scoop holds and ejects under reversed gravity", held && !cup.holding && v.x > 0.9 && v.y < 0, `v=(${v.x.toFixed(2)}, ${v.y.toFixed(2)})`);
  rig.place(0.22, 0.3);
  rig.subways[0].capture(rig.ball);
  let lowest = 0;
  rig.run(0.6, () => (lowest = Math.max(lowest, rig.at().y)));
  const vy = rig.ball.body.getLinearVelocity().y;
  check("gravity: a subway delivers under reversed gravity", lowest > 0.415 && !rig.subways[0].active && vy < 0.45, `to y=${mm(lowest)}, then vy=${vy.toFixed(2)}`);
}
{
  // the saver gives a ball back without ending it: the rules may still be
  // turned over, and the plunger only works upright
  let g = -1;
  const { spec, svg } = toy({ far: true, logic: { gravity: () => g, diverterBlade: () => "open" } });
  const rig = buildRig(spec, { svg, onDrain: () => drained++ });
  let drained = 0;
  rig.flippers.forEach((f) => f.update(false, rig.t));
  const run = (seconds: number) => {
    for (let i = 0; i < seconds / FIXED_DT; i++) rig.step();
  };
  rig.ball.body.setTransform(new Vec2(0.15, 0.3), 0);
  run(2);
  const wentUp = drained > 0;
  drained = 0;
  rig.serve();
  run(3);
  const p = rig.ball.body.getPosition();
  const sat = rig.pw.gravityScale === 1 && p.x > 0.3 && p.y > 0.53 && drained === 0;
  g = 1;
  run(0.1);
  g = -1;
  run(0.1);
  check("gravity: a served ball waits upright until the rules agree", wentUp && sat && rig.pw.gravityScale === -1, `at (${mm(p.x)}, ${mm(p.y)})`);
}

// ─────────────────────── Diverter: keepClear ───────────────────────
{
  const rig = toyMachine({ far: true });
  rig.ask.diverterBlade = (id) => (id === "top" ? "open" : "shut");
  const bottom = rig.diverters.find((d) => d.def.id === "bottom")!;
  rig.turn(0);
  rig.place(0.15, 0.48); // well clear of the blade, in the end it would seal
  rig.run(1);
  const waited: string = bottom.blade;
  rig.place(0.15, 0.3);
  rig.run(0.05);
  check("diverter: waits for its keepClear box to empty", waited === "open" && bottom.blade === "shut");
  // a box that guards one blade holds up nothing else: the cap comes off over
  // a ball that lies where it would be shut in
  const guard = bottom.def.keepClear as ClearBox;
  guard.blade = "shut";
  rig.ask.diverterBlade = () => "open";
  rig.place(0.15, 0.48);
  rig.run(0.05);
  const off: string = bottom.blade;
  rig.ask.diverterBlade = () => "shut";
  rig.place(0.15, 0.48);
  rig.run(0.05);
  check("diverter: a keepClear box with a blade guards that one only", off === "open" && bottom.blade === "open");
  delete guard.blade;
  // several boxes: each holds up the blade it names
  const def = bottom.def as { keepClear?: ClearBox | readonly ClearBox[] };
  def.keepClear = [{ ...guard, blade: "shut" }, { x: 0.05, y: 0.3, hw: 0.03, hh: 0.03, blade: "open" }];
  const swap = (to: string, x: number, y: number): string => {
    rig.ask.diverterBlade = () => to;
    rig.place(x, y);
    rig.run(0.05);
    return bottom.blade;
  };
  const went = [swap("shut", 0.05, 0.3), swap("open", 0.05, 0.3), swap("open", 0.15, 0.48), swap("shut", 0.15, 0.48)];
  check("diverter: of several keepClear boxes, each guards its own blade", went.join() === "shut,shut,open,open", went.join());
  def.keepClear = guard;
  // clear of blade and box when asked, past both one step later: 5 m/s is
  // 42 mm a step, and the blade must not shut behind the ball
  let caught = 0;
  for (let k = 0; k < 40; k++) {
    rig.ask.diverterBlade = () => "open";
    rig.place(0.15, 0.3);
    rig.run(0.05);
    rig.place(0.15, 0.38 + k * 0.0012, 0, 5);
    rig.ask.diverterBlade = (id) => (id === "top" ? "open" : "shut");
    rig.run(FIXED_DT * 4, () => {
      if (bottom.blade === "shut" && rig.at().y > 0.45) caught++;
    });
  }
  check("diverter: a fast ball cannot slip into a closing box", caught === 0, `${caught} shut in`);
}

// ─────────────────────────── Scenery ───────────────────────────
{
  const rig = toyMachine({
    geometry: {
      scenery: { sets: ["wood", "street"], initial: "wood", changeS: 0.5 },
      bumpers: [{ id: "1", x: 0.06, y: 0.2, r: 0.02, set: "street" }],
      slings: [{ id: "s", verts: [{ x: 0.02, y: 0.35 }, { x: 0.05, y: 0.4 }, { x: 0.02, y: 0.4 }], kick: { x: 1, y: -1 }, set: "street" }],
    },
    svg:
      `<path id="height-profile-log" data-surface="log" data-surface-width="40" data-height-from="0" data-height-to="40" data-set="wood" d="M 220 420 L 220 220"/>` +
      wall("log-in", "M 198 420 L 198 220", 'data-surface="log" data-set="wood"') +
      wall("log-out", "M 242 420 L 242 220", 'data-surface="log" data-set="wood"') +
      wall("tree", "M 60 300 L 140 300", 'data-set="wood"') +
      `<path id="collision-loop-house" data-width="12" data-set="street" d="M 100 180 L 200 180 L 200 280 L 100 280 Z"/>` +
      wall("kerb", "M 60 330 L 140 330", 'data-set="street"') +
      sensor("lane-door", 140, 60, 20, 20, 'data-set="street"'),
  });
  const sc = rig.scenery!;
  const gone = () => [...sc.absent].sort().join(" ");
  let scene = "wood";
  rig.ask.scene = () => scene;
  const heard: string[] = [];
  rig.bus.on("sensor", ({ kind, id }) => heard.push(`${kind}-${id ?? ""}`));
  const blocksAt = (x: number, y: number) => {
    rig.place(x, y - 0.05, 0, 0.5);
    rig.run(0.5);
    return rig.at().y < y;
  };

  check("scenery: the first set stands, the rest does not",
    gone() === "collision-loop-house collision-wall-kerb" && blocksAt(0.1, 0.3) && sc.presence.wood === 1 && sc.presence.street === 0, gone());
  rig.place(0.15, 0.04);
  rig.run(0.3);
  check("scenery: sensors of an absent set are deaf", !heard.includes("lane-door"));

  scene = "street";
  rig.place(0.2, 0.5, 0, 0); // out of everybody's way, and falling out of play
  rig.run(0.1);
  const during = [gone().includes("collision-wall-tree"), gone().includes("collision-loop-house")];
  check("scenery: the old set goes at once, the new one is on its way",
    during.every(Boolean) && sc.presence.street === 0 && sc.presence.wood > 0 && sc.presence.wood < 1, `wood ${sc.presence.wood.toFixed(2)}`);
  rig.place(0.15, 0.04);
  rig.turn(0);
  rig.run(0.2);
  const half = sc.presence.street;
  rig.run(0.25);
  rig.turn(1);
  check("scenery: presence rises as the set lands", half > 0 && half < 1 && sc.presence.street === 1 && sc.presence.wood === 0, `${half.toFixed(2)} on the way`);
  check("scenery: the new set is solid, the old one is not", blocksAt(0.1, 0.33) && gone() === "collision-wall-log-in collision-wall-log-out collision-wall-tree log", gone());
  rig.place(0.15, 0.04);
  rig.run(0.3);
  check("scenery: its sensors come with it", heard.includes("lane-door"));
  let hits = 0;
  rig.bus.on("hit", () => hits++);
  rig.place(0.06, 0.15, 0, 0.5);
  rig.run(0.1);
  rig.place(0.035, 0.34, 0, 0.5);
  rig.run(0.1);
  check("scenery: bumpers and slings belong to sets", hits === 2, `${hits} hits`);

  // a set lands while a ball is where it goes: on the kerb's line, then
  // inside the house, where nothing touches it but the door would be shut
  for (const [name, x, y] of [["wall", 0.1, 0.33], ["loop", 0.15, 0.23]] as const) {
    const id = name === "wall" ? "collision-wall-kerb" : "collision-loop-house";
    const other = name === "wall" ? "collision-loop-house" : "collision-wall-kerb";
    scene = "";
    rig.turn(0);
    rig.place(x, y);
    rig.run(0.6);
    const bare = sc.absent.size === 6;
    scene = "street";
    rig.run(1.5);
    const waited = sc.absent.has(id) && !sc.absent.has(other);
    const pushed = Math.hypot(rig.at().x - x, rig.at().y - y);
    rig.place(0.25, 0.1);
    rig.run(0.05);
    check(`scenery: a ${name} does not land on a ball`, bare && waited && pushed < 1e-6 && !sc.absent.has(id), `moved ${mm(pushed)} mm`);
  }

  // the set leaves while a ball is riding its ramp
  scene = "wood";
  rig.turn(1);
  rig.place(0.15, 0.1);
  rig.run(0.7);
  rig.place(0.22, 0.435, 0, -0.9); // too slow for the top: it rolls back out
  rig.run(0.08);
  const riding = rig.ball.height.supportName === "log" && rig.ball.height.z > 0.005;
  scene = "street";
  let under = 0;
  let steps = 0;
  let left = NaN;
  rig.run(3, () => {
    if (rig.ball.height.supportName === "log") {
      steps++;
      if (sc.absent.has("log") || sc.absent.has("collision-wall-log-in")) under++;
    } else if (Number.isNaN(left)) left = rig.at().y;
  });
  check("scenery: a ramp is not taken from under its rider", riding && steps > 20 && under === 0 && sc.absent.has("log"),
    `${steps} more steps on it, off at y=${mm(left)}`);
}

// ─────────────────────────── Belts ───────────────────────────
{
  const belt = { id: "b", x: 0.15, y: 0.3, hw: 0.1, hh: 0.02, angle: 0, grip: 8, maxAccel: 4 };
  const shelf = wall("shelf", "M 40 316 L 260 316");
  const rig = toyMachine({ geometry: { belts: [belt] }, svg: shelf });
  const carried = (speed: number) => {
    rig.ask.beltSpeed = () => speed;
    rig.place(0.15, 0.296);
    rig.run(0.2);
    return rig.ball.body.getLinearVelocity().x;
  };
  const v = [carried(0.4), carried(-0.4)];
  check("belt: carries the ball both ways", v[0] > 0.25 && v[0] < 0.41 && v[1] < -0.25 && v[1] > -0.41, `${v[0].toFixed(2)} and ${v[1].toFixed(2)} m/s`);
  // rolled along the shelf with the belt parked, and where there is no belt
  const rolled = [[belt], []].map((belts) => {
    const r = toyMachine({ geometry: { belts }, svg: shelf });
    r.ask.beltSpeed = () => 0;
    r.place(0.08, 0.29, 0.3, 0);
    r.run(0.5);
    return `${r.at().x} ${r.at().y} ${r.ball.body.getLinearVelocity().x}`;
  });
  check("belt: parked it does nothing at all", rolled[0] === rolled[1]);
  const open = toyMachine({ geometry: { belts: [belt] } });
  open.ask.beltSpeed = () => 0.4;
  open.turn(0);
  open.place(0.15, 0.29);
  open.ball.height.beginTransit(0.04);
  open.run(0.2);
  check("belt: ignores a ball above it", open.speed() === 0 && open.at().x === 0.15);
  open.place(0.15, 0.295, 0, 0.3);
  open.run(0.05);
  const across = open.ball.body.getLinearVelocity();
  check("belt: across its length it only grips", across.y > 0 && across.y < 0.25 && across.x > 0, `v=(${across.x.toFixed(2)}, ${across.y.toFixed(2)})`);
  const up = toyMachine({ geometry: { belts: [{ ...belt, angle: -Math.PI / 2 }] } });
  up.ask.beltSpeed = () => 0.4;
  up.place(0.15, 0.35);
  up.run(0.3);
  check("belt: lies at its angle, and can climb the table", up.ball.body.getLinearVelocity().y < -0.2 && Math.abs(up.at().x - 0.15) < 1e-6);
}
{
  // 13 balls in a trough with a belt for a floor, thrown from end to end
  const trough = wall("trough", "M 30 180 L 30 316 L 270 316 L 270 180 L 30 180");
  const rig = toyMachine({ geometry: { belts: [{ id: "b", x: 0.15, y: 0.26, hw: 0.12, hh: 0.055, angle: 0, grip: 10, maxAccel: 8 }] }, svg: trough });
  rig.place(0.05, 0.3);
  for (let i = 1; i < 13; i++) rig.addBall({ x: 0.055 + (i % 7) * 0.031, y: 0.3 - Math.floor(i / 7) * 0.04 });
  let t = 0;
  rig.ask.beltSpeed = () => (Math.floor(t / 1.5) % 3 === 0 ? 0.6 : Math.floor(t / 1.5) % 3 === 1 ? -0.6 : 0);
  let out = 0;
  let squeezed = 0;
  let moved = 0;
  const began = Date.now();
  rig.run(30, () => {
    t += FIXED_DT;
    rig.balls.forEach((b, i) => {
      const p = b.body.getPosition();
      if (!(p.x > 0.046 && p.x < 0.254 && p.y > 0.196 && p.y < 0.3)) out++;
      moved = Math.max(moved, Math.abs(b.body.getLinearVelocity().x));
      for (const o of rig.balls.slice(i + 1)) {
        const q = o.body.getPosition();
        squeezed = Math.max(squeezed, 0.027 - Math.hypot(p.x - q.x, p.y - q.y));
      }
    });
  });
  const cost = (Date.now() - began) / (30 / FIXED_DT);
  check("belt: 13 balls stay in their trough", rig.balls.length === 13 && out === 0 && squeezed < 0.003 && moved > 0.3,
    `${out} steps outside, squeezed ${(squeezed * 1000).toFixed(1)} mm at most`);
  check("belt: 13 balls leave a frame its time", cost < 4, "under 4 ms a step");
}

// ─────────────────────────── camera ───────────────────────────
// With the ball held in the middle of a table that turns over, the view goes
// to the pair it is about to fall to, and keeps the ball in sight.
{
  const camera = new Camera(0.575, 1.25, 0.75);
  const look = (down: number, place?: number) => {
    for (let i = 0; i < 120; i++) camera.follow(0.617, 1 / 60, down, place);
    return camera.y;
  };
  const sees = (y: number) => y > camera.y + 0.02 && y < camera.y + camera.viewH - 0.02;
  check("camera: looks at the near flippers before a held ball falls", look(1, BALL_BACK) > 0 && sees(1.18) && sees(0.617), `from ${mm(camera.y)}`);
  check("camera: and at the far ones once the table has turned", look(-0.7, BALL_BACK) >= 0 && sees(0.09) && sees(0.617), `from ${mm(camera.y)}`);
  check("camera: every other table is seen as before", Math.abs(look(1) - (0.617 - 0.55 * 0.75)) < 1e-4, `from ${mm(camera.y)}`);
}

// ─────────────────────────── gridcheck ───────────────────────────
// It must find the traps it is there for, each in the one state it exists in,
// and nothing on a table that has none.
{
  const grid = (o: ToyOptions) => {
    const { spec, svg } = toy(o);
    return gridcheck(spec, svg);
  };
  const found = (o: ToyOptions) =>
    grid(o).flatMap((r) => r.traps.map((t) => `${r.state}: ${mm(t.at.x)},${mm(t.at.y)}${t.how && ` ${t.how}`}`)).join("; ");
  const V = "M 100 250 L 150 280 L 200 250";
  const sets = { geometry: { scenery: { sets: ["a", "b"], initial: "a", changeS: 0.3 } } };
  const ramp = (cls: string) => wall("slope", "M 100 250 L 200 280", cls);

  check("gridcheck: a sound table has no traps", found({}) === "");
  check("gridcheck: nor has a sound sandglass, either way up", found({ far: true }) === "");
  check("gridcheck: finds a pocket", found({ svg: wall("v", V) }) === "as it starts: 150,257", found({ svg: wall("v", V) }));
  const post = wall("post", "M 150 250 L 150 300"); // right under a column of the grid
  check("gridcheck: a ball balanced on a wall's end is not trapped", found({ svg: post }) === "", found({ svg: post }));
  const turned = found({ far: true, svg: wall("v", "M 100 350 L 150 320 L 200 350") });
  check("gridcheck: finds one that only holds upside down", turned === "turned: 150,343", turned);
  // a ball on the back of a hanging bat, once the table is upright again
  const open = [{ name: "upright", gravity: 1 as const, blades: { top: "open", bottom: "open" } }];
  const asleep = found({ far: true, geometry: { states: open }, svg: wall("stub", "M 80 6 L 80 50") });
  check("gridcheck: a bat that sleeps does not free a ball", /upright: 9\d,/.test(asleep), asleep);
  const act = found({ ...sets, svg: ramp('data-set="a"') + wall("v", V, 'data-set="b"') });
  check("gridcheck: finds one that only stands in one set", act === "scene b: 150,257", act);
  const house = `<path id="collision-loop-house" data-width="12" data-set="b" d="M 100 300 L 150 200 L 200 300 L 150 400 Z"/>`;
  const indoors = found({ ...sets, svg: ramp('data-set="a"') + house });
  check("gridcheck: finds a ball that a set lands around", indoors.startsWith("scene b: 150,") && !indoors.includes(";"), indoors);
  check("gridcheck: a place nothing can get into is no trap", found({ svg: house.replace(' data-set="b"', "") }) === "");
  const unguarded = (id: string, initial: string) => ({ id, blades: ["shut", "open"], initial });
  const sealed = found({ far: true, geometry: { diverters: [unguarded("top", "shut"), unguarded("bottom", "open")] } });
  check("gridcheck: finds the balls a cap without keepClear shuts in", sealed.includes("upright: ") && sealed.includes("turned: "));
  const belt = { id: "b", x: 0.15, y: 0.3, hw: 0.13, hh: 0.03, angle: 0, grip: 8, maxAccel: 3 };
  const jam = grid({ geometry: { belts: [belt] }, svg: wall("shelf", "M 60 310 L 240 322 L 240 250") });
  check("gridcheck: finds a belt that jams one way only",
    jam.map((r) => r.traps.length > 0).join() === "true,true,false", jam.map((r) => `${r.state}: ${r.traps.length}`).join("; "));
  const dip = `<path id="height-profile-up" data-surface="r" data-surface-width="40" data-height-from="0" data-height-to="40" d="M 150 440 L 150 300"/>` +
    `<path id="height-profile-down" data-surface="r" data-surface-width="40" data-height-from="40" data-height-to="30" d="M 150 300 L 150 260"/>` +
    `<path id="height-profile-on" data-surface="r" data-surface-width="40" data-height-from="30" data-height-to="45" d="M 150 260 L 150 220"/>` +
    wall("in", "M 128 440 L 128 200", 'data-surface="r"') + wall("out", "M 172 440 L 172 200", 'data-surface="r"');
  const stalled = found({ svg: dip });
  check("gridcheck: finds a dip on a ramp", stalled.includes("mm up"), stalled);
  const { spec } = toy({ far: true });
  const { states, ...bare } = spec.geometry;
  check("gridcheck: notices a state its table forgot",
    untried(bare, tableStates(spec).slice(0, 1)).join() === "top open,bottom shut,gravity -1" && states !== undefined && untried(bare, tableStates(spec)).length === 0);
}

console.log(failures ? `\n${failures} FAILED` : "\nall entity checks passed");
process.exit(failures ? 1 : 0);
