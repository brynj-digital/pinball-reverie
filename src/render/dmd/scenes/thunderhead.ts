import rules from "../../../../design/tables/thunderhead/rules.json";
import type { WatchState } from "../../../game/thunderhead";
import { fmtScore, type SceneBook, type SceneDef, type Shot } from "../book";
import {
  ADD, DMD_COLS, DMD_ROWS, MAX, OVER, SLAM_S, STYLE, clamp01, ease, lerp, lineFor, numberFor, ramp, rnd, titleFor, type Dots,
} from "../Dots";
import { award, prize, steelBall } from "../shared";

/**
 * Thunderhead on the display: the storm-watch airship, the cloud she watches,
 * and what comes out of it. Sprites are in design/dmd-scenes/thunderhead.svg.
 */

type Art = Shot["art"];
type Picture = (d: Dots, s: Shot, t: number) => void;

const TAU = Math.PI * 2;
/** Thresholds that turn a level of 6.5 into a mix of 6 and 7. */
const GRAIN = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (v) => (v + 0.5) / 16);

// ─────────────── weather ───────────────

/** A jagged line through random heights, one to each whole number. */
const jag = (seed: number, v: number): number => {
  const i = Math.floor(v);
  return lerp(rnd(seed + i), rnd(seed + i + 1), v - i) - 0.5;
};

/** How far a bolt strays from straight, `u` of the way along: nothing at
 * either end, so it always hits what it is aimed at. */
const stray = (seed: number, u: number, length: number, sway: number): number =>
  (jag(seed, (u * length) / 10) + 0.5 * jag(seed + 400, (u * length) / 3.7)) * sway * Math.min(1, u * 5, (1 - u) * 5);

/**
 * Lightning from one point to another. `r` is the half thickness (0 for a
 * thread), `upto` how much of it has come down so far, `forks` how many
 * branches leave it. The same `seed` is always the same bolt.
 */
function bolt(
  d: Dots, x0: number, y0: number, x1: number, y1: number, seed: number, sway: number,
  r: number, level: number, upto = 1, forks = 3, tail = level,
): void {
  if (level < 2.5) return; // burnt out
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  for (let k = 0; k < forks; k++) {
    const at = (k + 0.5 + 0.6 * rnd(seed + 60 + k)) / (forks + 0.5);
    if (at >= upto) continue;
    const off = stray(seed, at, length, sway);
    const a = Math.atan2(dy, dx) + (rnd(seed + 70 + k) < 0.5 ? -1 : 1) * (0.45 + 0.5 * rnd(seed + 80 + k));
    const reach = length * (0.2 + 0.25 * rnd(seed + 90 + k));
    const fx = x0 + dx * at + nx * off;
    const fy = y0 + dy * at + ny * off;
    bolt(d, fx, fy, fx + Math.cos(a) * reach, fy + Math.sin(a) * reach, seed + 131 * (k + 1), sway * 0.7, r * 0.3, level * 0.8, clamp01((upto - at) * 3), reach > 26 ? 1 : 0, level * 0.15);
  }
  const n = Math.max(2, Math.ceil(length / 3));
  const last = Math.floor(n * upto);
  let px = x0;
  let py = y0;
  for (let i = 1; i <= last; i++) {
    const u = i / n;
    const off = stray(seed, u, length, sway);
    const x = x0 + dx * u + nx * off;
    const y = y0 + dy * u + ny * off;
    const v = lerp(level, tail, u);
    if (r > 0.5) {
      if (i % 2) d.limb(px, py, r + 1.6, x, y, r + 1.6, v * 0.5, MAX);
      d.limb(px, py, r, x, y, r, v, MAX);
    } else d.line(px, py, x, y, v);
    px = x;
    py = y;
  }
}

/** A live arc: a thread of current that is never the same twice. */
const arc = (d: Dots, x0: number, y0: number, x1: number, y1: number, t: number, seed: number, sway: number, level = 15): void =>
  bolt(d, x0, y0, x1, y1, seed + Math.floor(t * 24) * 17, sway, 0, level, 1, 0);

/** The light of a stroke that fell `u` seconds ago: it dies, and twice comes
 * back fainter. */
const flicker = (u: number): number =>
  u < 0 ? 0 : Math.max(Math.exp(-u * 9), u > 0.13 ? 0.75 * Math.exp(-(u - 0.13) * 11) : 0, u > 0.3 ? 0.4 * Math.exp(-(u - 0.3) * 8) : 0);

/**
 * The storm itself: a sheet of piled cloud, 256 by 64 and seamless, worked out
 * once. Each dot knows which way its puff faces, how near the puff's edge it is
 * (`THIN`: where light gets through) and how bright the moon makes it.
 */
const PUFF_X = new Float32Array(256 * 64);
const PUFF_Y = new Float32Array(256 * 64);
const THIN = new Float32Array(256 * 64).fill(0.92);
const MOON = new Float32Array(256 * 64).fill(0.3);
/** How far a puff stands out past the edge of the cloud it belongs to. */
const BULGE = new Float32Array(256 * 64).fill(-4);
{
  const puffs = Array.from({ length: 150 }, (_, i) => ({ i, x: Math.floor(rnd(i * 7 + 1) * 256), y: Math.floor(rnd(i * 7 + 2) * 64), r: 5 + 10 * rnd(i * 7 + 3) ** 1.7 }));
  // lower puffs lie in front, so every one shows its top
  puffs.sort((a, b) => a.y + rnd(a.i + 900) * 12 - b.y - rnd(b.i + 900) * 12);
  for (const { i, x, y, r } of puffs) {
    const reach = Math.ceil(r * 1.2);
    for (let py = -reach; py <= reach; py++)
      for (let px = -reach; px <= reach; px++) {
        const nx = px / r;
        const ny = py / (r * 0.9);
        const q = Math.sqrt(nx * nx + ny * ny) / (1 + 0.11 * Math.sin(nx * 3 + i) + 0.07 * Math.sin(ny * 5 + i * 2.3));
        if (q > 1) continue;
        const k = (((y + py) & 63) << 8) | ((x + px) & 255);
        const lit = clamp01(0.5 - 0.42 * nx - 0.55 * ny);
        PUFF_X[k] = nx * 0.35;
        PUFF_Y[k] = ny * 0.35;
        THIN[k] = 0.22 + 0.7 * q ** 4;
        MOON[k] = 0.16 + 0.84 * lit * lit;
        BULGE[k] = (1 - q) * 9 - 4;
      }
  }
}

/** How many dots inside the edge of the cloud each dot lies: a shape below
 * fills it, and `cloud` paints it. */
const BODY = new Float32Array(DMD_COLS * DMD_ROWS);
const SOLID = new Float32Array(DMD_COLS * DMD_ROWS).fill(99);

/** The thunderhead's own shape, about `cx`: anvil, waist, spreading foot. */
function tower(cx: number, size = 1): void {
  for (let y = 0, i = 0; y < DMD_ROWS; y++) {
    const half = (y < 8 ? 46 - y * 1.2 : y < 13 ? 36 - (y - 8) * 3.2 : 20 + (y - 13) * 1.35) * size;
    for (let x = 0; x < DMD_COLS; x++, i++) BODY[i] = half - Math.abs(x - cx);
  }
}

/** Cloud from row `top` down, rolling along; or, with `side` -1, from there
 * up. */
function deck(top: number, along: number, side = 1): void {
  for (let x = 0; x < DMD_COLS; x++) {
    const at = top + 1.8 * Math.sin((x + along) * 0.07) + 1.2 * Math.sin((x + along) * 0.17 + 1);
    for (let y = 0, i = x; y < DMD_ROWS; y++, i += DMD_COLS) BODY[i] = (y - at) * side;
  }
}

/** Two walls of cloud, `gap` dots either side of `cx`, bellying towards each
 * other by `belly`. */
function walls(gap: number, belly = 9, cx = 64): void {
  for (let y = 0, i = 0; y < DMD_ROWS; y++) {
    const edge = gap - belly * (1 - ((y - 15.5) / 16) ** 2);
    for (let x = 0; x < DMD_COLS; x++, i++) BODY[i] = Math.abs(x - cx) - edge;
  }
}

/**
 * Paints the cloud in `body`. (`u`, `v`) is where on the sheet to look, `moon`
 * its level by moonlight. `light` is lightning inside it at (lx, ly): it shines
 * out through the seams and leaves the puffs in front of it dark. `from` and
 * `to` limit it to some columns; `wide` stretches it along the wind.
 */
function cloud(
  d: Dots, body: Float32Array, u: number, v: number, moon: number,
  light = 0, lx = 64, ly = 14, reach = 28, from = 0, to = DMD_COLS, wide = 1,
): void {
  const { grid } = d;
  const ou = Math.floor(u) + 2560;
  const ov = Math.floor(v) + 640;
  const r2 = reach * reach;
  for (let y = 0; y < DMD_ROWS; y++) {
    const row = ((y + ov) & 63) << 8;
    const dy = (y - ly) * 1.3;
    for (let x = from, i = y * DMD_COLS + from; x < to; x++, i++) {
      const k = row | ((x / wide + ou) & 255);
      const inside = body[i] + BULGE[k];
      if (inside <= 0) continue;
      let level = MOON[k] * moon;
      if (inside < 2) level += moon * 0.4;
      if (light > 0.3) {
        const dx = x - lx;
        const q2 = dx * dx + dy * dy;
        level += ((light * r2) / (r2 + q2)) * (THIN[k] - (PUFF_X[k] * dx + PUFF_Y[k] * dy) / (Math.sqrt(q2) + 4));
      }
      grid[i] = level >= 15 ? 15 : level + GRAIN[((y & 3) << 2) | (x & 3)];
    }
  }
}

/** The same stroke seen through cloud, which goes on glowing. */
const glimmer = (u: number): number => (u < 0 ? 0 : Math.max(Math.exp(-u * 3.6), u > 0.14 ? Math.exp(-(u - 0.14) * 5) * 0.9 : 0));

/** Lightning that keeps coming, `t` seconds on: how bright it is now, and
 * which column of the panel it is behind. */
const BEAT_S = 0.84;
const rumble = (t: number, seed: number): number => {
  const n = Math.floor(t / BEAT_S);
  return glimmer(t - n * BEAT_S - 0.1 * rnd(seed + n)) * (0.6 + 0.4 * rnd(seed + n + 50));
};
const rumbleX = (t: number, seed: number): number => 12 + 104 * rnd(seed + Math.floor(t / BEAT_S) + 200);

/** Driving rain in three depths. */
function rain(d: Dots, t: number, n: number, level: number, angle = 1.95, speed = 210): void {
  d.streaks(t, 11, n, angle, speed, 13, level);
  d.streaks(t, 911, n >> 1, angle, speed * 1.6, 22, level * 1.2);
}

/** Where each dot lies from the middle of the panel, on a circle seen at a
 * slant: the eye of the storm from inside it. */
const FAR = Float32Array.from({ length: DMD_COLS * DMD_ROWS }, (_, i) => Math.sqrt(((i % DMD_COLS) - 63.5) ** 2 + (((i >> 7) - 15.5) * 2.5) ** 2));
const TURN = Float32Array.from({ length: DMD_COLS * DMD_ROWS }, (_, i) => Math.atan2(((i >> 7) - 15.5) * 2.5, (i % DMD_COLS) - 63.5) / TAU + 0.5);
/** Cloud: 128 by 64 levels of 0 to 1, seamless both ways. */
const BILLOW = Float32Array.from({ length: 128 * 64 }, (_, i) => {
  let sum = 0;
  for (let size = 32, part = 0.55; size >= 4; size /= 2, part /= 1.9) {
    const x = (i % 128) / size;
    const y = Math.floor(i / 128) / size;
    const at = (cx: number, cy: number): number => rnd(size * 9000 + (cx % (128 / size)) + (cy % (64 / size)) * 64);
    const u = (x % 1) ** 2 * (3 - 2 * (x % 1));
    const v = (y % 1) ** 2 * (3 - 2 * (y % 1));
    const [cx, cy] = [Math.floor(x), Math.floor(y)];
    sum += part * lerp(lerp(at(cx, cy), at(cx + 1, cy), u), lerp(at(cx, cy + 1), at(cx + 1, cy + 1), u), v);
  }
  return sum;
});

/**
 * The eye wall from inside: cloud wheeling round a clear hole `hole` dots
 * across, its lip silvered by the moon. Draw the sky first.
 */
function eyeWall(d: Dots, t: number, hole: number, level: number): void {
  const { grid } = d;
  const turn = t * 9;
  for (let i = 0; i < grid.length; i++) {
    const out = FAR[i] - hole;
    if (out < -3) continue;
    // the further out, the further behind it trails
    const u = Math.floor(TURN[i] * 256 + FAR[i] * 0.9 - turn) & 127;
    const puff = BILLOW[(Math.floor(FAR[i] * 0.8 - t * 3) & 63) * 128 + u];
    const edge = out + (puff - 0.5) * 16;
    if (edge < 0) continue;
    const v = level * (0.16 + 0.95 * Math.exp(-edge / 9) + Math.max(0, puff - 0.42) * 0.9) * (0.45 + puff);
    grid[i] = Math.min(15, Math.floor(v + GRAIN[((i >> 5) & 12) | (i & 3)]));
  }
}

// ─────────────── the ship ───────────────

/** Her searchlight, from a lamp at (x, y). */
function searchlight(d: Dots, x: number, y: number, angle: number, level = 11, reach = 120): void {
  d.beam(x, y, angle, 0.15, reach, level, 1, MAX);
  d.glow(x, y, 7, level);
}

/** The big profile, nose right. `lit` swaps moonlight for a flash. */
function ship(d: Dots, art: Art, x: number, y: number, t: number, lit = 0): void {
  const s = art("ship");
  const frame = lit > 0.35 ? 1 : 0;
  d.carve(s, x, y, frame);
  d.sprite(s, x, y, frame);
  // the propeller, a blur with a blade in it
  d.line(x + 23, y + 22, x + 23, y + 31, 6);
  d.plot(x + 23, y + 26.5 + 4 * Math.sin(t * 47), 13);
}

function shipFar(d: Dots, art: Art, x: number, y: number, lit = 0, gain = 0, flip = false): void {
  const s = art("ship-mid");
  const frame = lit > 0.35 ? 1 : 0;
  d.carve(s, x, y, frame, 1, 0, flip);
  d.sprite(s, x, y, frame, OVER, gain, flip);
}

/** The ball with its tail streaming back along the way it came. */
function flyingBall(d: Dots, x: number, y: number, r: number, vx: number, vy: number, tail: number): void {
  for (let i = -1; i <= 1; i++) d.line(x - vx * tail - vy * i * r * 0.2, y - vy * tail + vx * i * r * 0.2, x - vy * i * r * 0.6, y + vx * i * r * 0.6, 0, i ? 9 : 13);
  d.disc(x, y, r + 0.8, 0);
  steelBall(d, x, y, r);
}

/** Brings bright parts of the picture down to level 6 and leaves the rest, so
 * that words can stand on it while the weather goes on. `u` is how far that has
 * got. Outside `room` dots about `cx` the picture keeps its light. */
function hush(d: Dots, u: number, cx = 64, room = 128): void {
  if (u <= 0) return;
  const { grid } = d;
  for (let x = 0; x < DMD_COLS; x++) {
    const k = room >= DMD_COLS ? u : u * clamp01(1 - (Math.abs(x - cx) - room / 2) / 14);
    if (k > 0) for (let i = x, y = 0; y < DMD_ROWS; y++, i += DMD_COLS) grid[i] = lerp(grid[i], QUIET[grid[i]], k) + GRAIN[((y & 3) << 2) | (x & 3)] * 0.9;
  }
}
const QUIET = Float32Array.from({ length: 16 }, (_, v) => 6.4 * (1 - Math.exp(-v / 6.4)));

/** A scene given less time than this has another straight after it. */
const BRISK_S = 1.3;

/** `prize`, or in a brisk scene its second beat at once: caption and points
 * land together. */
function pay(d: Dots, s: Shot, u: number): void {
  const beat = 0.34;
  if (s.dur >= BRISK_S) prize(d, s.caption, s.points, u);
  else if (u > -0.034) prize(d, s.caption, s.points, u + beat);
}

// ─────────────── the storm route ───────────────

/** The route's four lamps along the foot of the panel, numbered as they are on
 * the playfield: done, next (it blinks), and to come. */
function lamps(d: Dots, marks: readonly (boolean | null)[], t: number, out = 0): void {
  const n = 4;
  d.rect(34, 24, 60, 8, 0);
  d.rect(33, 25, 62, 7, 0);
  for (let i = 0; i < n; i++) {
    const x = 64 + (i - (n - 1) / 2) * 15;
    const done = marks[i] === true && i >= out;
    const next = marks[i] === false && !out;
    const on = done || (next && t % 0.3 < 0.17);
    if (i < n - 1) d.line(x + 5, 28, x + 10, 28, marks[i] === true && !out ? 11 : 3);
    d.disc(x, 28, 4.4, 0);
    if (on) d.glow(x, 28, 8, 6);
    d.disc(x, 28, 3.4, on ? 14 : 3);
    d.plot(x, 27, on ? 0 : 9);
    d.plot(x, 28, on ? 0 : 9);
    d.plot(x, 29, on ? 0 : 9);
    if (i) for (let k = -1; k <= 1; k += 2) d.plot(x + k, 28 + (i === 1 ? k : i === 2 ? 0 : k), on ? 0 : 9);
  }
}

/** One leg of the route: the shot itself, what was won, and then, as large as
 * it goes, the shot to make. */
function leg(draw: Picture): SceneDef {
  const won = 0.14;
  const next = 0.82;
  return {
    durS: 1.7,
    enter: "push-up",
    exit: "push-up",
    draw(d, s) {
      const { t } = s;
      draw(d, s, t);
      hush(d, ramp(t, won, won + 0.12), 64, t < next ? 104 : 128);
      lamps(d, s.marks, t);
      if (t < next) {
        const title = s.points ? lineFor(s.caption) : titleFor(s.caption);
        d.slam(s.caption, 64, s.points ? 1 : 6, title, t - won);
        if (s.points) d.slam(s.points, 64, 11, STYLE.points, t - won - 0.08);
        d.shake(t - won - SLAM_S);
        return;
      }
      const style = titleFor(s.sub);
      const y = Math.floor((23 - style.font.h) / 2);
      d.slam(s.sub, 64, y, style, t - next);
      d.shine(s.sub, 64, y, style, ramp(t, next + 0.25, next + 0.7));
      d.shake(t - next - SLAM_S, 3);
    },
  };
}

/** The spine seen from its foot: how far across its track each dot lies (1 is
 * the rail), and how far along, in arrows. */
const SPINE_ACROSS = Float32Array.from({ length: DMD_COLS * DMD_ROWS }, (_, i) => Math.abs((i % DMD_COLS) - 63.5) / (5 + ((i >> 7) + 3) * 1.72));
const SPINE_ALONG = Float32Array.from({ length: DMD_COLS * DMD_ROWS }, (_, i) => 62 / (5 + ((i >> 7) + 3) * 1.72));

/** The circuit's arch: how far across its track each dot lies (-1 if off it),
 * and how far along, left foot to right. */
const ACROSS = Float32Array.from({ length: DMD_COLS * DMD_ROWS }, (_, i) => {
  const x = (i % DMD_COLS) - 63.5;
  const y = (i >> 7) - 33;
  const outer = 1 - Math.hypot(x / 63, y / 33);
  const inner = Math.hypot(x / 49, y / 20) - 1;
  return outer < 0 || inner < 0 ? -1 : inner / (inner + outer);
});
const ALONG = Float32Array.from({ length: DMD_COLS * DMD_ROWS }, (_, i) => Math.atan2(33 - (i >> 7), (i % DMD_COLS) - 63.5) / -Math.PI + 1);

// ─────────────── the video mode ───────────────

/** How long the instructions stay up: they are gone before the first strike. */
const BRIEF_S = 1.3;
/** How long the panel dwells on a judged strike (less if the next is due). */
const VERDICT_S = 1.1;

const sideOf = (side: "left" | "right"): -1 | 1 => (side === "left" ? -1 : 1);

const watchGame: SceneDef = {
  durS: 10,
  enter: "iris",
  fps: 60, // the player is acting on it
  draw(d, s) {
    const g = s.live as WatchState | undefined;
    if (!g) return;
    const { art } = s;
    const { t } = g;
    const done = g.strike >= g.sides.length;
    // a last strike judged late leaves no time for the log: stay with it
    const late = g.left + g.since < VERDICT_S + 1;
    const verdict = !g.quadrant && g.strike > 0 && (g.since < VERDICT_S || (done && late));
    if (done && !verdict) {
      writeLog(d, art, g, g.since - VERDICT_S);
      return;
    }
    const hit = verdict && g.results[g.strike - 1] === true;
    const struck = verdict ? sideOf(g.sides[g.strike - 1]) : 0;
    d.stars(t, 3, 24, -2, 0, 8);
    walls(15, 3);
    for (let side = -1; side <= 1; side += 2) {
      const charging = !!g.quadrant && sideOf(g.quadrant) === side;
      // thunder wanders about inside both clouds until one of them means it
      let lit = g.quadrant || verdict ? 0 : 7 * Math.max(0, jag(side * 50 + 900, t * 6));
      if (charging) lit = 11 + 7 * g.chargeT + 7 * jag(33, t * 26);
      if (struck === side) lit = hit ? 30 * glimmer(g.since) : 0;
      cloud(d, BODY, side * 70 + 100 + t * 5, 4, g.quadrant && !charging ? 3 : 8, lit, 64 + side * 36, 15, 24, side < 0 ? 0 : 64, side < 0 ? 64 : 128);
      if (charging) hush(d, 0.9, 64 + side * 38, 24);
    }
    // she hangs between the two, waiting for the call
    const shock = verdict && !hit ? Math.exp(-g.since * 4) * Math.sin(g.since * 60) * 3 : 0;
    const sway = Math.sin(t * 1.7);
    d.disc(64 + sway + shock, 12.5, 11, 0);
    d.stamp(art("bow"), 64 + sway + shock, 13.5, 0.74, 0.05 * sway + shock * 0.06);
    if (g.quadrant) charge(d, g, t);
    else if (hit) caught(d, g, struck);
    else if (verdict) missed(d, g, struck);
    for (let i = 0; i < g.results.length; i++) {
      const x = 57 + i * 7;
      const r = g.results[i];
      d.disc(x, 29, 2.6, 0);
      d.disc(x, 29, 1.6, r ? 15 : r === false ? 3 : i === g.strike && t % 0.4 < 0.2 ? 11 : 6);
    }
    const brief = 1 - ease.inOut(ramp(t, BRIEF_S, BRIEF_S + 0.25));
    if (brief > 0) {
      hush(d, brief);
      d.printC(s.caption, 64, Math.round(lerp(-14, 1, brief)), lineFor(s.caption));
      d.printC(s.sub, 64, Math.round(lerp(34, 22, brief)), lineFor(s.sub));
    }
  },
};

/** The leader feels its way down one side: when it lands it is too late. */
function charge(d: Dots, g: WatchState, t: number): void {
  const side = sideOf(g.quadrant!);
  const x = 64 + side * 38.5;
  const beat = t % 0.22 < 0.13;
  leader(d, g, side, 0.15 + 0.85 * g.chargeT, g.chargeT > 0.6 ? 0.9 : 0, 11 + 4 * g.chargeT, 3);
  d.printZoom(side < 0 ? "LEFT" : "RIGHT", x, 14, STYLE.title, beat ? 1.08 : 1, beat ? 15 : 13);
  // the time left runs out towards the edge, and the foot of the bolt meets it
  const left = Math.max(1, 50 * (1 - g.chargeT)); // never empty while a call still counts
  d.rect(side < 0 ? 0 : 78, 28, 50, 4, 0);
  d.rect(side < 0 ? 0 : 78, 29, 50, 3, 2);
  d.rect(side < 0 ? 0 : 128 - left, 29, left, 3, g.chargeT > 0.6 && !beat ? 9 : 15);
}

/** One strike's bolt: the same shape while it charges and when it falls. */
function leader(d: Dots, g: WatchState, side: number, upto: number, r: number, level: number, forks: number): void {
  const seed = 300 + (g.quadrant ? g.strike : g.strike - 1) * 41;
  bolt(d, 64 + side * 34, -2, 64 + side * 48, 32, seed, 26, r, level, upto, forks);
}

/** Called in time: it comes down where the player said it would. */
function caught(d: Dots, g: WatchState, side: number): void {
  const u = g.since;
  const k = flicker(u);
  const x = 64 + side * 38;
  hush(d, ramp(u, 0.14, 0.3), x, 46);
  leader(d, g, side, 1, 0.5 + 2 * k, 15 - 11 * ramp(u, 0.2, 0.7), 4);
  d.flash(15 * (1 - ramp(u, 0, 0.1)));
  d.sparks(64 + side * 48, 29, u, 77 + g.strike, 22, 90, 60, 0.7);
  d.slam("CALLED", x, 3, STYLE.bold, u - 0.2);
  d.slam(worded(g.worth), x, 14, numberFor(worded(g.worth), 50), u - 0.3);
  d.shake(u, 4, 0.3);
}

/** Not called, or called wrong: the ship takes it. */
function missed(d: Dots, g: WatchState, side: number): void {
  const u = g.since;
  const k = flicker(u);
  bolt(d, 54, -2, 64, 12, 515 + g.strike, 9, 0.4 + 1.8 * k, 15 * k, 1, 2);
  for (let i = 0; i < 5; i++)
    if (rnd(Math.floor(u * 20) + i * 9) < 0.9 - u) arc(d, 64, 13, 64 + Math.cos(i * 1.3) * 19, 14 + Math.sin(i * 1.3) * 14, u, i * 200, 9, 14);
  d.flash(10 * (1 - ramp(u, 0, 0.08)));
  d.fade(1 - 0.35 * ramp(u, 0.1, 0.3));
  d.slam("MISSED", 64 + side * 38, 9, STYLE.bold, u - 0.05);
  d.shake(u, 5, 0.4);
}

/** All three are judged: they go down in the log until the rules let the ball
 * out. */
function writeLog(d: Dots, art: Art, g: WatchState, u: number): void {
  cloud(d, SOLID, g.t * 9, 16, 6, 22 * rumble(u, 61), rumbleX(u, 61), 14, 26);
  hush(d, 1);
  let won = 0;
  for (let i = 0; i < g.results.length; i++) {
    const k = u - i * 0.28;
    const x = 17 + i * 21;
    if (k < 0) continue;
    d.glow(x, 16, 16, 13 * (1 - ramp(k, 0, 0.3)) * (g.results[i] ? 1 : 0));
    d.stamp(art("pip"), x, 16, 2 + 2.5 * (1 - ease.out(ramp(k, 0, 0.14))), 0, g.results[i] ? 1 : 0);
    if (!g.results[i]) for (let j = 0; j < 2; j++) d.line(x - 6, 23 + j, x + 6, 9 + j, 11);
    else won++;
    d.shake(k - 0.12, 2, 0.12);
  }
  const all = g.results.reduce<number>((n, r) => n + (r ? 1 : 0), 0);
  if (!won) {
    d.slam("NO CALLS", 97, 11, STYLE.bold, u - 0.9);
    return;
  }
  const shown = worded((g.points * won) / all);
  const size = numberFor(shown, 54);
  d.printC(shown, 99, 16 - Math.floor(size.font.h / 2), size);
}

/** Points as words, kept until they change: a live scene has no text of its
 * own for them. */
const worded = (n: number): string => {
  if (n !== lastWorth) {
    lastWorth = n;
    lastWords = fmtScore(n);
  }
  return lastWords;
};
let lastWorth = -1;
let lastWords = "";

// ─────────────── the scenes ───────────────

/** One reading on the instruments in the nacelle: the thing itself works for a
 * moment, then says what it is worth. */
const reading = (draw: Picture, words: number, cx: number, room: number, durS = 1.6): SceneDef => ({
  durS,
  enter: "blinds",
  exit: "blinds",
  draw(d, s) {
    draw(d, s, s.t);
    hush(d, ramp(s.t, words, words + 0.15), cx, room - 8);
    prize(d, s.caption, s.points, s.t - words, cx, room);
  },
});

const scenes: Record<string, SceneDef> = {
  /** Attract: she slides out of the dark towards the thunderhead, is struck,
   * and the flash leaves her name on a deck of cloud that goes on flashing. */
  title: {
    durS: 4,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const u = t - 1.35;
      if (u < 0) {
        const light = 24 * Math.max(glimmer(t - 0.3), 0.8 * glimmer(t - 0.86));
        d.stars(t, 3, 40, -6, 0, 9);
        tower(100 - t * 5, 1.2);
        cloud(d, BODY, 30 + t * 5, 8, 9, light, 96, 13, 24);
        const x = lerp(-92, 6, ease.out(ramp(t, 0, 1.5)));
        const y = Math.sin(t * 2.2) * 1.2;
        searchlight(d, x + 70, y + 29, -0.62 + 0.5 * Math.sin(t * 2.4 + 0.6), 11);
        ship(d, art, x, y, t, 0.5 * flicker(t - 0.3));
        deck(29, t * 30);
        cloud(d, BODY, t * 40, 30, 10, light * 0.5, 96, 20, 30);
        bolt(d, 104, -2, x + 82, 12, 84, 12, 0, 9, ramp(t, 1.1, 1.35), 2);
        return;
      }
      const light = Math.max(flicker(u), 0.8 * flicker(t - 2.75));
      const k = flicker(u);
      d.stars(t, 3, 30, -3, 0, 9);
      deck(lerp(-4, 10, ease.out(ramp(u, 0, 1.1))), t * 9);
      cloud(d, BODY, t * 9, 10, 9, 28 * Math.max(glimmer(u), glimmer(t - 2.75), 0.8 * rumble(u - 0.5, 5)), u < 0.5 || (t > 2.75 && t < 3.1) ? 64 : rumbleX(u - 0.5, 5), 22, 30);
      bolt(d, 100, -2, 22, 34, 84, 30, 0.4 + 2 * k, 15 * Math.max(k, 0.5 * (1 - ramp(u, 0.3, 1.4))), 1, 4);
      d.flash(15 * (1 - ramp(u, 0, 0.14)));
      hush(d, ramp(u, 0.1, 0.4), 64, 104);
      const x = lerp(-10, 74, ramp(t, 1.3, 4.4));
      d.stamp(art("ship-mid"), x + 20, 6 + 0.8 * Math.sin(t * 2), 0.74, 0, light > 0.35 ? 1 : 0);
      d.slam(s.caption, 64, 13, STYLE.title, u - 0.1);
      d.shine(s.caption, 64, 13, STYLE.title, ramp(u, 0.7, 1.3));
      d.shine(s.caption, 64, 13, STYLE.title, ramp(t, 2.75, 3.2), 12);
      d.enter("PINBALL REVERIE", 64, 27, STYLE.tiny, u - 0.55, "type", 0.025);
      d.shake(u - 0.23, 4, 0.3);
    },
  },

  /** G-A-L-E: four flags on a wire, and then the wind takes them, and tears the
   * cloud behind them into streamers. */
  gale: {
    durS: 2,
    enter: "push-right",
    draw(d, s) {
      const { t } = s;
      const gust = t - 0.6;
      const wind = ramp(t, 0.3, 0.75);
      const light = rumble(t - 0.5, 31);
      cloud(d, SOLID, -(t * 60 + wind * (t - 0.3) * 190), 18, 6 + 7 * wind, 26 * light * wind, rumbleX(t - 0.5, 31), 14, 30, 0, 128, 2.6);
      d.streaks(t, 21, 16 + Math.floor(18 * wind), 0.06, 120 + 420 * wind, 26, 6 + 6 * wind);
      hush(d, 1 - ramp(gust, 0, 0.1) * (1 - ramp(gust, 0.14, 0.3)), 64, gust > 0.1 ? 92 : 128);
      const away = gust > 0 ? gust * gust * 1500 : 0;
      if (away < 150) {
        d.line(0, 1, 128, 1, 9);
        for (let i = 0; i < 4; i++) {
          const lean = 2.5 * Math.sin(t * 9 - i * 0.9) * (0.4 + ramp(t, 0, 0.6)) + 6 * ramp(t, 0.45, 0.62);
          flag(d, GALE[i], 16 + i * 32 + away * (1 + i * 0.12), 1 - away * 0.04 * (i % 2 ? 1 : -1), lean, t - 0.08 - i * 0.1);
        }
      }
      prize(d, s.sub, s.points, gust - 0.24);
    },
  },

  /** A cell is charged: the current climbs the gap until it holds. */
  "cell-charged": {
    durS: 1.8,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      const hold = 0.72;
      const u = t - hold;
      const climb = (t % 0.24) / 0.24;
      const y = u < 0 ? lerp(29, 3, climb) : 4;
      const power = u < 0 ? 0.5 + 0.5 * Math.floor(t / 0.24) * 0.5 : 1;
      d.glow(64, y, 62, 7 * power);
      for (let side = -1; side <= 1; side += 2) {
        const x = side < 0 ? -5 : 115;
        d.glow(64 + side * 60, 5, 26, 6 + 8 * power * rnd(Math.floor(t * 20)));
        d.carve(art("pylon"), x, 0);
        d.sprite(art("pylon"), x, 0);
      }
      const wide = u < 0 ? lerp(50, 57, climb) : 58;
      for (let i = 0; i < (u < 0 ? 2 : 3); i++) arc(d, 64 - wide, y, 64 + wide, y, t + i * 0.3, 90 + i * 700, 12 + 5 * i, i ? 9 : 15);
      if (u > 0) arc(d, 8, 30, 120, 30, t, 2500, 9, 9);
      d.flash(13 * (1 - ramp(u, 0, 0.12)) * (u > 0 ? 1 : 0));
      d.sparks(8, 5, u, 31, 16, 80, 90, 0.7);
      d.sparks(120, 5, u, 61, 16, 80, 90, 0.7);
      const title = titleFor(s.caption, 110);
      d.slam(s.caption, 64, 5, title, u);
      d.shine(s.caption, 64, 5, title, ramp(u, 0.35, 0.85));
      d.enter(s.sub, 64, 20, lineFor(s.sub, 104), u - 0.25, "rise", 0.014);
      d.shake(u - SLAM_S, 3);
    },
  },

  /** A cell has the ball: it hangs in the plasma, then comes at the glass, and
   * the plasma with it. */
  "storm-takes": {
    durS: 1.3,
    enter: "iris",
    draw(d, s) {
      const { t } = s;
      const thrown = t - 0.5;
      if (thrown < 0.14) {
        plasma(d, 64, 16, 30, t, thrown < 0 ? 9 + 6 * ramp(t, 0.1, 0.5) : 7);
        const pull = ease.out(ramp(t, 0, 0.24));
        const shiver = t > 0.24 ? 1.6 : 0;
        const x = 64 + 66 * (1 - pull) * Math.cos(pull * 2.4) + shiver * (rnd(Math.floor(t * 40)) - 0.5);
        const y = 16 - 26 * (1 - pull) * Math.sin(pull * 5 + 0.6) + shiver * (rnd(Math.floor(t * 40) + 9) - 0.5);
        const r = thrown < 0 ? 5.5 : lerp(5.5, 46, (thrown / 0.14) ** 2);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + t * 3;
          arc(d, x + Math.cos(a) * r, y + Math.sin(a) * r, 64 + Math.cos(a) * 29, 16 + Math.sin(a) * 29, t, i * 300, 8, 14);
        }
        d.disc(x, y, r + 1, 0);
        steelBall(d, x, y, r);
        d.shake(t - 0.24, 2.5, 0.5);
        return;
      }
      const u = thrown - 0.14;
      // now we are inside it
      d.glow(64, 16, 110, 9 + 3 * Math.sin(t * 31));
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) * (TAU / 8) + Math.sin(t * 2.3 + i * 2.1) * 0.25;
        bolt(d, 64 + Math.cos(a) * 16, 16 + Math.sin(a) * 8, 64 + Math.cos(a) * 92, 16 + Math.sin(a) * 60, i * 90 + Math.floor(t * 14) * 13, 16, 0, 15, 1, 1);
      }
      d.flash(15 * (1 - ramp(u, 0, 0.14)));
      hush(d, ramp(u, 0.05, 0.2), 64, 104);
      const head = lineFor(s.caption);
      d.printC(s.caption, 64, 2, head);
      d.shine(s.caption, 64, 2, head, ramp(u, 0.1, 0.5));
      const size = numberFor(s.points);
      d.slam(s.points, 64, 14, size, u);
      d.shake(u - SLAM_S, 4);
    },
  },

  /** The route opens: up the spine between its rails, straight into the cloud. */
  "route-spine": leg((d, _s, t) => {
    cloud(d, SOLID, 40, 8 - t * 34, 8, 26 * Math.max(glimmer(t - 0.05), rumble(t - 0.5, 91)), t < 0.5 ? 64 : rumbleX(t - 0.5, 91), 4, 26);
    const { grid } = d;
    for (let i = 0; i < grid.length; i++) {
      const w = SPINE_ACROSS[i];
      if (w > 1.12) continue;
      const far = SPINE_ALONG[i];
      const arrow = (far * 1.5 + w * (0.5 + 0.12 * far) + t * 3.4) % 1 < 0.45;
      const v = w > 1.05 ? 0 : w > 0.96 ? 15 : w > 0.87 ? 9 : w > 0.82 ? 0 : arrow && w < 0.72 ? 14 - far * 0.5 : 2;
      grid[i] = v;
    }
  }),

  /** The next leg: right round the rim, over the arch and back. */
  "route-circuit": leg((d, _s, t) => {
    cloud(d, SOLID, 90 - t * 30, 20, 7, 28 * Math.max(glimmer(t - 0.05), rumble(t - 0.5, 92)), t < 0.5 ? 64 : rumbleX(t - 0.5, 92), 20, 26);
    const lead = (t * 1.2) % 1.25;
    const { grid } = d;
    for (let i = 0; i < grid.length; i++) {
      const w = ACROSS[i];
      if (w < 0) continue;
      const behind = lead - ALONG[i];
      const wake = behind > 0 && behind < 0.45 ? 5 * (1 - behind / 0.45) : 0;
      const arrow = (ALONG[i] * 9 - t * 3.4 - Math.abs(w - 0.5) * 0.9 + 60) % 1 < 0.42;
      grid[i] = Math.min(15, w < 0.14 || w > 0.86 ? 14 : (arrow ? 10 : 2) + wake);
    }
    const a = Math.PI * (1 + lead);
    const x = 63.5 + Math.cos(a) * 56;
    const y = 33 + Math.sin(a) * 26.5;
    d.disc(x, y, 5.6, 0);
    steelBall(d, x, y, 4.8);
  }),

  /** The last leg: into the mouth of the nacelle. */
  "route-nacelle": leg((d, s, t) => {
    const near = ease.out(ramp(t, 0, 0.28));
    const pulse = 0.5 + 0.5 * Math.sin(t * 13);
    const scale = lerp(0.35, 1.25, near);
    const y = lerp(12, 15, near);
    cloud(d, SOLID, 150 + t * 20, 6, 7, 20 + 10 * pulse, 64, 18, 24);
    for (let i = 0; i < 3; i++) {
      const p = (t * 2 + i / 3) % 1;
      const level = 15 * Math.sin(p * Math.PI);
      for (let side = -1; side <= 1; side += 2) {
        const x = 64 + side * lerp(66, 32, p);
        for (let k = -8; k <= 8; k++) d.rect(x + side * Math.abs(k) * 0.8 - 1.5, 15 + k, 4, 1, level, MAX);
      }
    }
    d.stamp(s.art("pod"), 64, y, scale);
    // the light inside comes and goes
    d.glow(64, y + 10 * scale, 17 * scale, 8 + 7 * pulse, MAX);
  }),

  /** Too slow: two walls of cloud shut like doors on the light, the lamps go
   * out, and the storm has a laugh about it. */
  "route-closed": {
    durS: 1.3,
    enter: "push-down",
    draw(d, s) {
      const { t } = s;
      const shut = 0.34;
      const u = t - shut;
      const gap = u < 0 ? lerp(74, 2, (t / shut) ** 2) : 2 + 5 * Math.exp(-u * 9) * Math.abs(Math.sin(u * 22));
      // moonlight, squeezed down to a slit
      if (u < 0) {
        d.gradient(0, 0, 128, 32, 15, 9);
        d.glow(64, 12, 40, 6);
      } else d.gradient(50, 0, 28, 32, 15, 12);
      const light = u < 0 ? 0 : 26 * Math.max(glimmer(u), rumble(u - 0.3, 62));
      const lx = u < 0.3 ? 64 : rumbleX(u - 0.3, 62);
      walls(gap, 10);
      cloud(d, BODY, gap, 6, 9, light, lx, 14, 30, 0, 64);
      cloud(d, BODY, 130 - gap, 6, 9, light, lx, 14, 30, 64);
      d.flash(13 * (1 - ramp(u, 0, 0.09)) * (u > 0 ? 1 : 0));
      hush(d, ramp(u, 0, 0.2), 64, 100);
      lamps(d, s.marks, 0, Math.floor(ramp(t, 0.3, 0.75) * 5));
      d.slam(s.caption, 64, 8, lineFor(s.caption), u - 0.06);
      d.shake(u, 4, 0.35);
    },
  },

  /** A strike is banked: the whole panel is lightning. `marks` is the tally. */
  strike: {
    durS: 2,
    enter: "none",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.24;
      const u = t - hit;
      const k = flicker(u);
      if (u < 0) {
        // the leader comes down in jerks
        const down = (Math.floor(ramp(t, 0.02, hit) * 5) + 1) / 6;
        cloud(d, SOLID, 20 + t * 9, 6, 5, 9 * down, 22 + 60 * down, 10, 26);
        bolt(d, 22, -2, 112, 34, 7, 34, 0, 13, down, 4, 6);
        return;
      }
      const old = 1 - ramp(u, 0.5, 1.5);
      const again = rumble(u - 0.6, 12);
      cloud(d, SOLID, 20 + t * 9, 6, 7, 22 * Math.max(0.8 * glimmer(u), again), u < 0.6 ? 66 : rumbleX(u - 0.6, 12), 14, 34);
      bolt(d, 50, -2, -6, 30, 19, 24, 1.4 * k, 14 * k, 1, 3);
      bolt(d, 22, -2, 112, 34, 7, 34, 0.6 + 1.9 * k, 14 * old + 1, 1, 5, 13 * old);
      d.flash(15 * (1 - ramp(u, 0, 0.12)));
      hush(d, ramp(u, 0.46, 0.6), 52, 116);
      const v = u - 0.48;
      prize(d, s.caption, s.points, v, 48, 94);
      for (let i = 0; i < s.marks.length; i++) {
        const fresh = s.marks[i] && !s.marks[i + 1];
        const land = v - 0.5;
        if (v < 0.1) continue;
        const lit = s.marks[i] && (!fresh || land >= 0);
        pip(d, art, 101 + i * 10, 15.5, fresh && lit ? 1 + 1.6 * (1 - ease.out(ramp(land, 0, 0.16))) : 1, lit ? 1 : 0);
        if (fresh) d.sparks(101 + i * 10, 15, land, 210, 14, 60, 50, 0.5);
      }
      d.shake(u, 5, 0.3);
    },
  },

  /** Up the spine and off the top: her back is a hill, and the ball leaps it
   * into the weather. Shorter when the route has something to add. */
  spine: {
    durS: 1.6,
    enter: "push-right",
    draw(d, s) {
      const { t } = s;
      const words = s.dur < BRISK_S ? 0.34 : 0.5;
      const leapt = flicker(t - 0.4);
      back(d, t, leapt, 22 * Math.max(0.8 * leapt, rumble(t - 0.7, 71)), t < 0.7 ? 84 : rumbleX(t - 0.7, 71));
      const off = climber(d, t);
      if (off > 0) d.sparks(64, 11, off, 40, 20, 90, 60, 0.6);
      hush(d, ramp(t, words, words + 0.15), 64, 96);
      pay(d, s, t - words);
    },
  },

  /** The same climb in a squall: lightning goes up with it. */
  "spine-jackpot": {
    durS: 1.9,
    enter: "flash",
    exit: "flash",
    draw(d, s) {
      const { t } = s;
      const u = t - 0.46;
      const k = Math.max(flicker(u), 0.7 * flicker(u - 0.7));
      back(d, t, k, 26 * Math.max(k, 0.8 * rumble(t, 72)), u > 0 && k > 0.2 ? 64 : rumbleX(t, 72));
      rain(d, t, 30, 8);
      const off = climber(d, t);
      if (u > 0) {
        for (let side = -1; side <= 1; side += 2) bolt(d, 64, 12, 64 + side * 70, -6 + 12 * side, 611 + side, 26, 0.5 + 2 * k, 14 * k + 2, 1, 3);
        d.flash(15 * (1 - ramp(u, 0, 0.14)));
      }
      d.sparks(64, 11, off, 40, 34, 130, 50, 0.9);
      hush(d, ramp(u, 0.14, 0.3), 64, 112);
      if (u > 0.3) d.marquee(t, 14);
      prize(d, s.caption, s.points, u - 0.14);
      d.shake(u, 5, 0.3);
    },
  },

  /** Right round the storm: we fly along her flank above the cloud as she
   * banks, and the ball comes past us up the rail. Shorter when the route has
   * something to add. */
  circuit: {
    durS: 1.8,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const words = s.dur < BRISK_S ? 0.34 : 0.6;
      const light = Math.max(flicker(t - 0.16), 0.9 * rumble(t - 0.6, 81));
      flank(d, t, 0.1 - 0.42 * ease.inOut(ramp(t, 0, 0.7)), light, t < 0.6 ? 96 : rumbleX(t - 0.6, 81));
      hush(d, ramp(t, words, words + 0.15), 64, 96);
      pay(d, s, t - words);
    },
  },

  /** Ballast away: three bags go, the town drops from under her, and she goes
   * up through the cloud and out of the top of it. */
  ballast: {
    durS: 2.5,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const up = Math.max(0, t - 0.3);
      const rise = up * up * 190;
      const u = t - 0.72;
      const second = u - 1;
      d.stars(t, 51, 30, 0, 0, 9);
      if (t < 1) d.sprite(art("town"), 0, 15 + rise * 0.9);
      // cloud comes down past her, then falls away beneath
      const through = ramp(t, 0.5, 0.95);
      const top = lerp(-12, 19, ease.out(ramp(t, 1.45, 2)));
      const light = 24 * rumble(t - 0.9, 52);
      if (top > -12) deck(top, t * 12);
      else deck(through * 48 - 8, t * 12, -1);
      if (through > 0) cloud(d, BODY, 30 + t * 8, -rise * 0.55 - t * 20, 11, light, rumbleX(t - 0.9, 52), top > -12 ? 26 : 16, 26);
      if (up > 0) d.streaks(t, 61, 26, Math.PI / 2, 60 + 700 * ramp(up, 0, 0.5), 20, 11 * ramp(up, 0, 0.3) * (1 - ramp(t, 1.4, 1.8)));
      if (t < 1) ship(d, art, 20, -3 - rise * 0.5 + Math.sin(t * 9) * 0.5, t);
      for (let i = 0; i < 3; i++) {
        const k = t - 0.1 - i * 0.12;
        if (k < 0) continue;
        const y = 24 + 200 * k * k;
        if (y < 52) d.stamp(art("bag"), 48 + i * 13 - 10 * k, y, 0.75 + k * 1.7, (i - 1) * 2.4 * k);
      }
      for (let i = 0; i < 3; i++) d.sparks(46 + i * 13, 32, t - 0.3 - i * 0.12, 70 + i * 40, 12, 70, 90, 0.5);
      hush(d, ramp(u, 0, 0.15), 64, 104);
      if (second < 0) prize(d, s.caption, s.points, u);
      else {
        d.slam(s.sub, 64, 3, titleFor(s.sub), second);
        d.enter("BOTH SAVES LIT", 64, 20, STYLE.bold, second - 0.15, "rise", 0.01);
        d.shake(second - SLAM_S, 3);
      }
    },
  },

  /** TELLTALE: the cups run away, the pennant cracks, and scud tears past. */
  telltale: reading((d, s, t) => {
    const { art } = s;
    const wind = ramp(t, 0.05, 0.6);
    const u = t - 0.28;
    cloud(d, SOLID, -t * (60 + 130 * wind), 30 + t * 10, 8 + 2 * wind, 26 * Math.max(glimmer(u), rumble(u - 0.5, 81)), u < 0.5 ? 92 : rumbleX(u - 0.5, 81), 15, 30, 0, 128, 3.2);
    d.streaks(t, 71, 26, 0.04, 90 + 380 * wind, 22, 5 + 8 * wind);
    d.limb(18, 8, 2.4, 18, 34, 3, 0);
    d.limb(18, 8, 1, 18, 34, 1.6, 10);
    d.line(17, 8, 17, 32, 15);
    const a = t * 5 + t * t * 9;
    for (let pass = 0; pass < 2; pass++)
      for (let i = 0; i < 3; i++) {
        const q = a + (i * TAU) / 3;
        const depth = Math.sin(q);
        if (depth > 0 === !pass) continue;
        const x = 18 + Math.cos(q) * 14;
        const y = 6 + depth * 2.4;
        d.limb(18, 6, 1.4, x, y, 1.4, 0);
        d.line(18, 6, x, y, 9 + 3 * depth, 11 + 3 * depth, OVER);
        d.disc(x, y, 4.8 + depth * 0.8, 0);
        d.sphere(x, y, 3.8 + depth * 0.8, 12 + 3 * depth, -0.5, -0.5, 0.8);
        d.disc(x - Math.sin(q) * 1.2, y, 1.7, depth < 0 ? 3 : 15);
      }
    d.disc(18, 6, 2.4, 15);
    const flap = t * (7 + 14 * wind);
    for (let i = -1; i <= 1; i++) d.carve(art("pennant"), 19 + i, 14 - (i & 1), flap);
    d.sprite(art("pennant"), 19, 14, flap);
  }, 0.4, 88, 78),

  /** BAROGRAPH: the pen wanders, jumps, and goes off the bottom of the chart. */
  barograph: reading((d, _s, t) => {
    const speed = 90;
    for (let x = 0; x < 108; x++) {
      const line = (((x + Math.floor(t * speed)) % 14) + 14) % 14 === 0;
      d.rect(x, 0, 1, 32, line ? 4 : 1);
      if (!line) for (let y = 3; y < 32; y += 7) d.plot(x, y, 3);
    }
    let last = pressure(t - 107 / speed);
    for (let x = 1; x < 107; x++) {
      const y = pressure(t - (107 - x) / speed);
      const v = lerp(9, 15, x / 107);
      d.line(x - 1, last, x, y, v);
      d.line(x - 1, last + 1, x, y + 1, v * 0.8);
      last = y;
    }
    // the drum's edge, and the pen's long arm
    d.gradient(108, 0, 20, 32, 2, 1);
    d.rect(107, 0, 1, 32, 9);
    d.limb(132, 16, 2.6, 107, last, 1, 0);
    d.limb(132, 16, 1.6, 107, last, 0.5, 12);
    d.disc(106.5, last, 2.2, 15);
    d.glow(106, last, 9, 9);
  }, 0.5, 52, 102, 1.7),

  /** CEILOMETER: a lamp on the deck finds the cloud, and the cloud is coming
   * down. */
  ceilometer: reading((d, _s, t) => {
    const low = ease.inOut(ramp(t, 0.05, 0.75));
    const roof = lerp(6, 14, low);
    const lean = -1.9 + 1.25 * ease.inOut(ramp(t, 0.05, 0.6)) + 0.05 * Math.sin(t * 5);
    const reach = (29 - roof) / -Math.sin(lean);
    const sx = 17 + Math.cos(lean) * reach;
    d.stars(t, 9, 16, -1, 0, 8);
    deck(roof, t * 16, -1);
    // the lamp shows through it where it strikes
    cloud(d, BODY, t * 16, 20 - roof, 8, 24 + 3 * Math.sin(t * 37), sx, roof + 1, 17);
    d.beam(17, 29, lean, 0.13, reach + 3, 15, 10, MAX);
    // her deck, wet, with its rail
    d.rect(0, 30, 128, 2, 4);
    d.rect(0, 25, 128, 1, 8);
    for (let x = 6; x < 128; x += 12) d.rect(x, 25, 1, 5, 8);
    d.glow(17, 28, 14, 10);
    d.limb(10, 31, 2, 24, 31, 2, 8);
    d.limb(17, 30, 3.4, 17 + Math.cos(lean) * 5, 30 + Math.sin(lean) * 5, 3.8, 11);
    d.disc(17 + Math.cos(lean) * 6, 30 + Math.sin(lean) * 6, 2.6, 15);
    d.rect(0, 0, 26, 7, 0);
    d.print(CEILINGS[Math.round(low * (CEILINGS.length - 1))], 2, 1, STYLE.tiny);
  }, 0.5, 84, 84, 1.7),

  /** STORM WARNING: the lamp on the bridge turns and turns, and the weather
   * comes up all round in its light. */
  "storm-warning": {
    durS: 2.3,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const words = t - 0.62;
      const quiet = ramp(words, 0, 0.15);
      const a = t * 8;
      const swing = Math.cos(a);
      cloud(d, SOLID, t * 16, 12, 4, 15 + 6 * Math.abs(swing), 64 + 74 * swing, 16, 24);
      rain(d, t, 18, 6);
      for (let i = 0; i < 2; i++) {
        const q = a + i * Math.PI;
        const across = Math.cos(q);
        const near = Math.sin(q);
        d.beam(64, 16, across > 0 ? 0 : Math.PI, 0.12 + 0.6 * (1 - Math.abs(across)), 30 + 50 * Math.abs(across), lerp(14, 7, quiet), lerp(5, 3, quiet), MAX, 6);
        // and once a turn it looks straight at us
        if (near > 0.8) d.flash(lerp(13, 4, quiet) * (near - 0.8) * 5);
      }
      if (words < 0.1) {
        d.carve(art("beacon"), 51, 8);
        d.sprite(art("beacon"), 51, 8);
        d.glow(64, 16, 20, 7 + 7 * Math.sin(a) ** 2);
      }
      hush(d, quiet, 64, 100);
      const lit = words > 0.95 && s.sub;
      prize(d, lit ? s.sub : s.caption, s.points, words);
      if (lit) d.shine(s.sub, 64, 2, lineFor(s.sub), ramp(words, 0.98, 1.4));
    },
  },

  /** SQUALL: the weather parts just long enough to show her coming straight at
   * us. */
  squall: {
    durS: 2.3,
    enter: "flash",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const pass = 0.78;
      const u = t - pass;
      const light = Math.max(flicker(t - 0.3), flicker(u), 0.8 * flicker(u - 0.7));
      const within = Math.max(glimmer(t - 0.05) * 0.7, glimmer(t - 0.3), glimmer(u), glimmer(u - 0.7));
      if (u < 0) {
        const q = ramp(t, 0, pass);
        const scale = 0.35 + 0.65 * q + 3.2 * q ** 6;
        const x = 64 + Math.sin(t * 5) * 6;
        const gap = 21 + 44 * q * q;
        d.glow(x, 15, 60, 9 + 5 * light);
        walls(gap, 7, x);
        cloud(d, BODY, t * 60, 10 + t * 20, 9, 26 * within, x - gap * 0.9, 16, 28, 0, 64);
        cloud(d, BODY, 90 - t * 60, 10 + t * 20, 9, 26 * within, x + gap * 0.9, 16, 28, 64);
        bolt(d, 20, -2, 34, 33, 808, 20, 0.5 + 1.6 * light, 15 * light, 1, 3);
        const y = 15 + Math.sin(t * 8) * 2 + 3 * q ** 6;
        d.disc(x, y - 1.5 * scale, 14 * scale, 0);
        d.stamp(art("bow"), x, y, scale, Math.sin(t * 7) * 0.22, 0, OVER, 2 * light);
        rain(d, t, 40, 12);
        d.shake(t - 0.3, 3, 0.5);
        return;
      }
      cloud(d, SOLID, t * 90, 10 + t * 20, 8, 28 * Math.max(within, rumble(u - 0.3, 88)), within > 0.3 ? 64 : rumbleX(u - 0.3, 88), 14, 34);
      bolt(d, 10, -2, 22, 34, 909, 16, 0.5 + 1.8 * light, 14 * light + 1, 1, 4);
      bolt(d, 118, -2, 106, 34, 919, 16, 0.5 + 1.8 * light, 14 * light + 1, 1, 4);
      rain(d, t, 40, 10);
      hush(d, ramp(u, 0.05, 0.2), 64, 84);
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      d.punch(s.caption, 64, 10.5, STYLE.title, 1.38, u - 0.1);
      d.slam(s.sub, 64, 22, lineFor(s.sub), u - 0.36);
      d.shine(s.sub, 64, 22, lineFor(s.sub), ramp(u, 0.8, 1.3));
      d.shake(u - 0.23, 5, 0.4);
      d.shake(u - 0.7, 3, 0.25);
    },
  },

  /** Both cells at once: a jackpot in the squall. */
  "cell-jackpot": {
    durS: 1.5,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const hit = 0.16;
      const u = t - hit;
      const k = u < 0 ? 0.6 : Math.max(flicker(u), 0.4 + 0.15 * Math.sin(t * 40));
      cloud(d, SOLID, t * 60, 18, 7, 28 * Math.max(glimmer(u), rumble(u - 0.45, 23)), 64, 15, 34);
      rain(d, t, 20, 7);
      const meet = u < 0 ? ramp(t, 0, hit) : 1;
      for (let side = -1; side <= 1; side += 2)
        for (let i = -1; i <= 1; i++)
          if (u < 0 ? !i : i) bolt(d, 64 + side * 52, 16 + i * 6, 64, 16 + i * 15, 77 + side + i * 40 + Math.floor(t * 16) * 9, i ? 5 : 22, 1.5 * k, 15 * k, meet, i ? 0 : 2);
      if (u > 0) {
        d.ring(64, 16, u * 150, 4, 14 * (1 - ramp(u, 0, 0.45)), MAX);
        d.sparks(64, 16, u, 430, 36, 150, 40, 0.9);
        d.flash(15 * (1 - ramp(u, 0, 0.1)));
        hush(d, ramp(u, 0.1, 0.25), 64, 76);
      }
      plasma(d, -3, 16, 17, t, 13);
      plasma(d, 130, 16, 17, t + 9, 13);
      prize(d, s.caption, s.points, u - 0.05, 64, 94);
      d.shake(u, 5, 0.3);
    },
  },

  /** It blows itself out: the cloud draws off to the right with its rain under
   * it, a low moon lays a path on the sea, and then the count. */
  "squall-over": {
    durS: 2.8,
    enter: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const clear = ramp(t, 0, 0.9);
      const u = t - 1.25;
      d.stars(t, 3, 40, -3, 0, 12 * clear);
      const off = lerp(34, 122, ease.inOut(ramp(t, 0, 1.3)));
      // the moon, coming up out of the sea
      d.glow(38, 20, 62, 11 * clear);
      d.disc(38, 19, 7.5, 15 * clear);
      d.disc(35.5, 17, 1.7, 11 * clear);
      d.disc(40.5, 20, 1.2, 12 * clear);
      moonlitSea(d, t, 22, 38, clear);
      tower(off + 26, 1.15);
      cloud(d, BODY, 30 - off, 4, 10, 28 * Math.max(glimmer(t - 0.1), 0.9 * rumble(t - 0.5, 35)), off + 14, 10, 28);
      // what is left of the rain goes with it
      for (let i = 0; i < 26; i++) {
        const x = off - 22 + rnd(i + 30) * 70;
        const y = 14 + ((rnd(i) * 20 + t * 130) % 20);
        if (x < 128) d.line(x + 2, y - 5, x, y, 2, 11);
      }
      const sail = lerp(-34, 96, ramp(t, 0.1, 2.8));
      if (u < 0) {
        // she draws off to where the count leaves room for her
        const far = ease.inOut(ramp(t, 0.8, 1.25));
        if (far) d.stamp(art("ship-mid"), sail + 16, lerp(19.5, 26, far) + 1.5 * Math.sin(t * 2.4), lerp(1, 0.62, far));
        else shipFar(d, art, sail, 12 + 1.5 * Math.sin(t * 2.4));
        d.enter(s.caption, 64, 1, lineFor(s.caption), t - 0.1, "fly", 0.01);
        d.shine(s.caption, 64, 1, lineFor(s.caption), ramp(t, 0.7, 1.1));
        return;
      }
      total(d, s, u, t, art, sail);
    },
  },

  /** Everything is ready: the cloud draws back and the rain stops where it is,
   * in mid-air. */
  "eye-ready": {
    durS: 2.4,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      // time itself runs down
      const still = 0.75;
      const slow = t < still ? t - (t * t) / (2 * still) : still / 2;
      const speed = Math.max(0, 1 - t / still);
      const calm = 1 - speed;
      // moonlight comes down through the hole
      for (let y = 0; y < DMD_ROWS; y++) {
        const half = 20 + 34 * calm + y * 0.5;
        d.rect(64 - half, y, half * 2, 1, lerp(3, 7.5 - y * 0.1, calm));
      }
      walls(lerp(22, 46, ease.out(calm)), 12);
      const light = 26 * Math.max(glimmer(t - 0.06), 0.35 * calm);
      cloud(d, BODY, 10 + slow * 60, 4, 10, light, 64, 12, 34, 0, 64);
      cloud(d, BODY, 150 - slow * 60, 4, 10, light, 64, 12, 34, 64);
      hush(d, ramp(t, 0.8, 1), 64, 112);
      const quiet = 1 - 0.3 * ramp(t, 0.85, 1.05);
      for (let i = 0; i < 40; i++) {
        // the drops hang where they stopped, and only breathe
        const depth = rnd(i + 40);
        const fall = 120 + 220 * depth;
        const y = ((rnd(i) * 44 + slow * fall) % 44) - 6 + calm * Math.sin(t * 3 + i) * 0.7;
        const x = (i * 3.25 + rnd(i + 80) * 3 - y * 0.3 + 140) % 130;
        const long = speed * (6 + 14 * depth);
        const v = (8 + 7 * depth) * quiet;
        if (long > 2) d.line(x + long * 0.37, y - long, x, y, 1, v);
        else if (depth > 0.55) {
          // a hanging drop: dark rim, bright foot, a glint
          const r = depth > 0.8 ? 2 : 1;
          d.rect(x - r, y - r, r * 2 + 1, r * 2 + 1, 2);
          d.rect(x - r + 1, y, r * 2 - 1, r, v);
          d.plot(x - r + 1, y - r + 1, 15);
        } else d.plot(x, y, v, MAX);
      }
      const title = titleFor(s.caption);
      d.enter(s.caption, 64, 4, title, t - 0.8, "type", 0.02);
      if (t > 1.3 && (t > 1.8 || t % 0.2 < 0.12)) d.printC(s.sub, 64, 20, lineFor(s.sub));
      d.shake(t, 4, 0.4);
    },
  },

  /** THE EYE: the wall wheels open on a round of stars, and she floats there. */
  eye: {
    durS: 2.6,
    enter: "iris-close",
    exit: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const open = ease.inOut(ramp(t, 0.1, 1));
      d.stars(t, 3, 60, -1, 0, 13);
      d.glow(64, 16, 60, 4 * open);
      const u = t - 1;
      if (u < 0.3) {
        d.fade(1 - 0.7 * ramp(u, 0.1, 0.3));
        shipFar(d, art, 42, 7 + Math.sin(t * 2) - 20 * ease.in(ramp(t, 0.85, 1.3)), 0);
      }
      eyeWall(d, t * (1.6 - 0.9 * open), lerp(-6, 52, open), 13);
      if (t < 0.5) d.flash(9 * flicker(t - 0.12));
      d.enter(s.caption, 64, 3, STYLE.title, u - 0.1, "rise", 0.04);
      d.shine(s.caption, 64, 3, STYLE.title, ramp(u, 0.7, 1.2));
      d.enter(s.sub, 64, 20, lineFor(s.sub, 92), u - 0.45, "type", 0.03);
    },
  },

  /** And the wall closes again: two sides of it roll in on her, she slips out
   * through the gap past our heads, it shuts with a crash, and then falls away
   * to leave her sailing home under a clear sky with what it was all worth. */
  "eye-over": {
    durS: 3.1,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const shut = 0.74;
      const u = t - shut;
      const count = 0.86;
      if (u < 0) {
        const q = t / shut;
        d.stars(t, 3, 50, -1, 0, 13);
        d.glow(64, 14, 60, 9);
        const scale = 0.3 + 0.6 * q + 2.6 * q ** 5;
        const gap = lerp(70, 5, q * q);
        const light = 30 * rumble(t - 0.05, 95);
        walls(gap, 15);
        cloud(d, BODY, gap * 0.8, 4 - t * 8, 11, light, 18, 14, 30, 0, 64);
        cloud(d, BODY, 140 - gap * 0.8, 4 - t * 8, 11, 30 * rumble(t - 0.3, 96), 110, 14, 30, 64);
        d.stamp(art("bow"), 64 + Math.sin(t * 6) * 2, 15 - 16 * q ** 4, scale, Math.sin(t * 5) * 0.12);
        return;
      }
      if (u < count) {
        const k = flicker(u);
        cloud(d, SOLID, 4 + u * 10, -2, 11, 30 * Math.max(glimmer(u), rumble(u - 0.2, 97)), u < 0.25 ? 64 : rumbleX(u - 0.2, 97), 14, 32);
        bolt(d, 40, -2, 78, 34, 1201, 26, 0.5 + 2.2 * k, 15 * k, 1, 4);
        d.flash(15 * (1 - ramp(u, 0, 0.14)));
        hush(d, ramp(u, 0.05, 0.25));
        d.slam(s.caption, 64, 9, titleFor(s.caption), u - 0.06);
        d.shine(s.caption, 64, 9, titleFor(s.caption), ramp(u, 0.35, 0.8));
        d.shake(u, 5, 0.35);
        return;
      }
      const v = u - count;
      d.stars(t, 3, 50, -2, 0, 12);
      deck(lerp(-14, 26, ease.inOut(ramp(v, 0, 0.5))), t * 8);
      cloud(d, BODY, 4 + u * 10, -2 - 20 * ramp(v, 0, 0.5), 11, 26 * rumble(v, 98), rumbleX(v, 98), 28, 26);
      total(d, s, v - 0.1, t, art, lerp(-30, 96, ramp(v, 0, 1.7)));
    },
  },

  /** STORM GLASS: the ball floats up the tube, the crystals leap, and frost
   * runs out over the whole pane with the storm flashing behind it. */
  "storm-glass": {
    durS: 1.6,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const at = 0.3;
      const u = t - at;
      const level = lerp(28, 9, ease.out(ramp(t, 0, at)));
      cloud(d, SOLID, 60 + t * 12, 22, 7, 26 * Math.max(0.8 * glimmer(t - 0.04), glimmer(u), rumble(u - 0.5, 64)), t < 0.8 ? 84 : rumbleX(u - 0.5, 64), 14, 28);
      hush(d, 1, 84, 84);
      // frost, from the edges of the pane inwards
      for (let i = 0; i < 22; i++) {
        const x = 32 + Math.floor(i / 2) * 9 + 3 * rnd(i + 30);
        const grow = ease.out(ramp(u, (x - 32) * 0.0028, (x - 32) * 0.0028 + 0.35));
        const foot = i % 2;
        if (grow > 0) fern(d, x, foot ? 32 : -1, (foot ? -1 : 1) * (Math.PI / 2 + (rnd(i + 60) - 0.5) * 1.3), (7 + 6 * rnd(i + 5)) * grow, 12, 29, 128);
      }
      d.rect(0, 0, 31, 32, 0);
      const glow = u > 0 ? 0.55 + 0.45 * Math.exp(-u * 4) : 0.2;
      d.glow(16, 15, 46, 10 * glow);
      d.gradient(6, 5, 20, 22, 2, 5);
      d.rect(6, level, 20, 27 - level, 3, ADD);
      const grow = ease.out(ramp(u, 0, 0.45));
      for (let i = 0; i < 6; i++) fern(d, 7.5 + i * 3.4, 27, -Math.PI / 2 + (i - 2.5) * 0.09 + 0.04 * Math.sin(t * 4 + i), (9 + 11 * rnd(i + 5)) * Math.max(0.25, grow), 15, 6, 25);
      const by = level + (u > 0 ? Math.sin(u * 7) * 1.1 * Math.exp(-u) : 0);
      d.disc(16, by, 5.4, 0);
      steelBall(d, 16, by, 4.8);
      for (let i = 0; i < 5; i++) d.plot(10 + rnd(i + 90) * 12, 27 - ((t * (14 + i * 5) + i * 9) % 21), 13);
      d.carve(art("glass"), 2, 0, 0, 0);
      d.sprite(art("glass"), 2, 0);
      d.sparks(16, 9, u, 640, 24, 100, 50, 0.8);
      d.flash(12 * (1 - ramp(u, 0, 0.1)) * (u > 0 ? 1 : 0));
      prize(d, s.caption, s.points, u - 0.04, 80, 90);
    },
  },

  /** STATIC: cold fire crawls over the rigging, runs down the ropes to the ball
   * and throws it the width of the panel. */
  static: {
    durS: 1.6,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const fire = 0.42;
      const u = t - fire;
      const build = ramp(t, 0.1, fire);
      cloud(d, SOLID, 200 + t * 10, 14, 5, 22 * Math.max(glimmer(u), rumble(u - 0.5, 43)), u < 0.5 ? 30 : rumbleX(u - 0.5, 43), 14, 26);
      shrouds(d, t, u < 0 ? 0.25 + 0.75 * build : 0.75 + 0.25 * glimmer(u));
      if (u < 0) {
        const x = lerp(128, 24, ease.out(ramp(t, 0, 0.24))) + (build > 0 ? rnd(Math.floor(t * 50)) * 2 : 0);
        flyingBall(d, x, 18, 7, -1, 0, 30 * (1 - ramp(t, 0, 0.24)) + 1);
        for (let i = 0; i < 6; i++) if (build > 0.2) arc(d, 2 + i * 9, i % 2 ? 31 : 0, x + (i - 2.5) * 2, 18 + (i % 2 ? 6 : -6), t, i * 260, 9, 15);
        d.glow(x, 18, 26, 9 * build);
        d.shake(t - 0.2, 3 * build, 0.3);
        return;
      }
      const k = flicker(u);
      const x = 24 + u * 620;
      bolt(d, 4, 16, Math.min(132, x), 17, 1501 + Math.floor(u * 14), 20, 0.4 + 2.4 * k, 15 * k, 1, 4);
      if (x < 150) flyingBall(d, x, 17, 7, 1, 0, 60);
      d.flash(15 * (1 - ramp(u, 0, 0.1)));
      hush(d, ramp(u, 0.1, 0.25), 64, 84);
      award(d, s, u - 0.16);
      d.shake(u, 4, 0.3);
    },
  },

  /** THE KEEL: along the inside of the hull behind the ball, girders and lamps
   * passing overhead, out towards the light at the far end. */
  keel: {
    durS: 1.5,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t } = s;
      const words = 0.52;
      const along = t * 6;
      const out = ramp(t, 0.1, 1.5);
      // her skin, ribbed lengthwise, lit from the far end
      const { grid } = d;
      for (let i = 0; i < grid.length; i++) grid[i] = Math.min(15, SKIN[i] * (0.8 + 0.45 * out));
      // the walk it rolls along, planks going by beneath
      for (let y = 17; y < 32; y++) {
        const z = 14 / (y - 13.5);
        const half = 17 / z;
        d.rect(64 - half, y, half * 2, 1, (z * 3 + along * 1.5) % 1 < 0.22 ? 2 : Math.max(5, 11 - z * 1.6));
        d.plot(64 - half, y, 15);
        d.plot(64 + half, y, 15);
      }
      for (let k = 5; k >= 0; k--) {
        const z = k * 0.75 + 0.85 - (along % 0.75);
        if (z < 0.45) continue; // already past us
        const f = 23 / z;
        const v = clamp01(1.25 - z * 0.17) * 15;
        const thick = 1.5 / z;
        hoop(d, f, thick, v);
        d.glow(64, 14 - 0.6 * f, 30 / z, 12 * clamp01((z - 0.45) * 5));
        d.disc(64, 14 - 0.6 * f, 1.8 / z, 15);
      }
      const gone = ease.in(ramp(t, 0.34, 0.6));
      const r = lerp(8.5, 0.5, gone);
      if (gone < 1) {
        const y = lerp(21, 14, gone) - Math.abs(Math.sin(t * 17)) * 1.4 * (1 - gone);
        d.disc(64, y, r + 1, 0);
        steelBall(d, 64, y, r);
        // the rolling shows as a glint going over the top
        d.disc(64, y - r * Math.cos((t * 5) % Math.PI) * 0.75, r * 0.16, 15, MAX);
      }
      hush(d, ramp(t, words - 0.08, words + 0.06), 64, 108);
      award(d, s, t - words);
    },
  },

  /** The video mode itself. */
  "watch-game": watchGame,

  /** What was called: `marks` says which, `value` what they paid. */
  "watch-log": {
    durS: 1.7,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const won = s.value > 0;
      const u = t - 0.1;
      // with nothing called the whole sky comes down, and keeps coming
      const light = won ? Math.max(glimmer(u), rumble(u - 0.6, 27)) : Math.max(glimmer(u), glimmer(u - 0.42), glimmer(u - 1.05));
      const hit = won ? 0 : u < 0.42 ? 0 : u < 1.05 ? 1 : 2;
      const x = won ? 104 : [104, 44, 88][hit];
      const at = hit === 0 ? u : hit === 1 ? u - 0.42 : u - 1.05;
      cloud(d, SOLID, 40 + t * 22, 10, 7, 28 * light, x, 13, 30);
      const k = flicker(at);
      bolt(d, x + 6, -2, x - 8, 34, 1301 + hit * 50, 20, 0.5 + 2 * k, 14 * k + 1, 1, 4);
      rain(d, t, won ? 20 : 34, won ? 6 : 10);
      hush(d, ramp(t, 0.25, 0.4), 70, 96);
      for (let i = 0; i < s.marks.length; i++) {
        const v = t - 0.05 - i * 0.09;
        if (v < 0) continue;
        const y = lerp(-14, 5.5 + i * 10.5, ease.bounce(ramp(v, 0, 0.3)));
        pip(d, art, 8, y, 1, s.marks[i] ? 1 : 0);
        if (s.marks[i]) d.rect(15, y - 1, 5, 2, 13);
        else d.line(4, y + 4, 13, y - 4, 12);
      }
      prize(d, s.caption, s.points, t - 0.38, 74, 104);
    },
  },

  /** All three: three bolts run to her rod, one after another. */
  "watch-perfect": {
    durS: 2.3,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const beat = Math.min(2, Math.floor(t / 0.22));
      const since = t - beat * 0.22;
      const u = t - 0.68;
      const x = 22 + Math.sin(t * 2) * 1.5;
      if (u < 0) {
        // the light runs through the cloud to each in turn: only the last is white
        const light = flicker(since);
        cloud(d, SOLID, 20 + t * 24, 8, 8, 26 * glimmer(since), FROM[beat], 4, 30);
        ship(d, art, x, 1, t, light > 0.3 ? 1 : 0);
        for (let i = 0; i <= beat; i++) bolt(d, FROM[i], -3, x + 81, 13, 1400 + i * 37, 18, i < beat ? 0.4 : 0.5 + 2 * light, i < beat ? 7 : 15 * Math.max(0.6, light), 1, 3);
        d.sparks(x + 81, 13, since, 90 + beat * 60, 18, 110, 50, 0.5);
        d.shake(since, 3, 0.18);
        return;
      }
      const again = rumble(u - 0.5, 72);
      cloud(d, SOLID, 20 + t * 24, 8, 8, 28 * Math.max(glimmer(u), again), u < 0.5 ? 64 : rumbleX(u - 0.5, 72), 14, 32);
      d.rays(64, 16, 14, t * 1.5, 7, 7, MAX);
      for (let i = 0; i < 4; i++) d.sparks(i % 2 ? 110 : 18, 16, u - 0.1 - i * 0.2, 700 + i * 50, 22, 100, 40, 0.8);
      hush(d, ramp(u, 0.08, 0.2), 64, 110);
      d.flash(15 * (1 - ramp(u, 0, 0.12)));
      d.marquee(t, 13);
      const sub = t > 1.55;
      prize(d, sub ? s.sub : s.caption, s.points, u - 0.04, 64, 122);
      if (sub) d.shine(s.sub, 64, 2, lineFor(s.sub, 122), ramp(t, 1.57, 2));
    },
  },

  /** The watch is over: she turns for home and the town puts its lights out. */
  gameover: {
    durS: 2.54,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      const late = ramp(t, 0.5, 1.9);
      const u = t - 0.7;
      d.stars(t, 3, 44, -2, 0, 12);
      tower(96 + t * 4, 1.1);
      cloud(d, BODY, 70 - t * 4, 6, 10, 28 * Math.max(glimmer(t - 0.25), rumble(t - 0.8, 15)), 96 + t * 4, 12, 28);
      // the lighthouse goes on turning
      const a = t * 2.1 + 2.4;
      const sweep = Math.cos(a);
      d.beam(20, 17, sweep > 0 ? -0.16 : Math.PI + 0.16, 0.15, 40 + 90 * Math.abs(sweep), 15, 5, MAX);
      d.glow(20, 18, 20, 9);
      d.sprite(art("town"), 0, 15);
      // windows go dark one by one, down to the sea
      for (let x = 28; x < 108; x++) if (rnd(x + 700) < late * 1.1) for (let y = 16; y < 29; y++) if (d.grid[y * DMD_COLS + x] > 10) d.plot(x, y, 2);
      for (let i = 0; i < 24; i++) d.rect(2 + i * 5.3 + 2 * Math.sin(t * 2 + i * 2), 30 + (i % 2), 3, 1, 8 + 6 * Math.sin(t * 5 + i));
      const far = ease.in(ramp(t, 0, 2.5));
      hush(d, ramp(u, 0, 0.2), 64, 88);
      if (u < 0.1) {
        const scale = lerp(1.15, 0.4, far);
        d.stamp(art("ship-mid"), lerp(16, 118, ramp(t, 0, 2.5)), lerp(9, 3, far) + Math.sin(t * 2.3), scale);
      }
      prize(d, s.caption, s.points, u);
    },
  },
};

// ─────────────── things in more than one scene ───────────────

const GALE = ["G", "A", "L", "E"];
/** Where each bolt of a perfect watch starts from. */
const FROM = [70, 126, 96];
const CEILINGS = ["900 M", "820 M", "740 M", "660 M", "580 M", "500 M", "420 M", "340 M", "260 M", "180 M"];

/** One of the playfield's G-A-L-E flags, hung from a wire and lit at `t` 0. */
function flag(d: Dots, letter: string, cx: number, top: number, lean: number, t: number): void {
  const lit = t > 0;
  const flash = lit ? 7 * Math.exp(-t * 7) : 0;
  for (let y = 0; y < 27; y++) {
    const w = y < 20 ? 13 : 13 - (y - 20) * 1.9;
    const x = cx + lean * (y / 27) ** 1.4;
    d.rect(x - w, top + y, w * 2, 1, lerp(5, 2, y / 27) + flash);
    d.plot(x - w, top + y, lit ? 14 : 7);
    d.plot(x + w - 1, top + y, lit ? 11 : 5);
    if (y > 19) d.plot(x - w + 1, top + y, lit ? 14 : 7);
    if (y > 19) d.plot(x + w - 2, top + y, lit ? 11 : 5);
  }
  d.rect(cx - 13, top, 26, 1, lit ? 15 : 8);
  d.printZoom(letter, cx + lean * 0.3, top + 11, STYLE.title, 1, lit ? (t < 0.08 ? 15 : -1) : 6, -lean * 0.03);
}

/** A charge cell: plasma behind copper, threads of it feeling for the rim. */
function plasma(d: Dots, cx: number, cy: number, r: number, t: number, level: number): void {
  d.disc(cx, cy, r, 1);
  d.glow(cx, cy, r, level * 0.8);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + Math.sin(t * 1.9 + i * 2.1) * 0.5;
    const end = cx + Math.cos(a) * r;
    if (end < 0 || end > 127) continue; // off the panel
    bolt(d, cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, i * 90 + Math.floor(t * 14) * 13, r * 0.45, 0, level, 1, r > 20 ? 1 : 0, level * 0.6);
  }
  d.ring(cx, cy, r + 3.5, 4, 9);
  d.ring(cx - 0.6, cy - 0.6, r + 3.5, 1, 14, MAX);
}

/** One frame of the hull round us: a beam overhead, and a side that runs out to
 * the waist and back in to the floor. `f` is how large it is at its distance. */
function hoop(d: Dots, f: number, thick: number, level: number): void {
  const roof = 14 - 0.72 * f;
  d.rect(64 - 1.1 * f, roof - thick, 2.2 * f, Math.max(1, thick * 2), level * 0.45);
  d.rect(64 - 1.1 * f, roof - thick, 2.2 * f, Math.max(1, thick), level);
  const wide = thick * 3.3;
  for (let y = Math.max(0, Math.ceil(roof)); y < Math.min(DMD_ROWS, 14 + 0.95 * f); y++) {
    const down = (y - 14) / f;
    const upper = down < 0.2;
    const half = (upper ? 1.1 + (down + 0.72) * 1.304 : 2.3 - (down - 0.2) * 1.333) * f;
    if (half - wide > 64) continue;
    const v = upper ? level : level * 0.8;
    // light falls on the top of each member: outside above the waist, inside below
    const lit = upper ? 0 : -wide * 0.5;
    for (let side = -1; side <= 1; side += 2) {
      const x = 64 + side * half;
      d.rect(x - wide / 2, y, Math.max(1, wide), 1, v * 0.45);
      d.rect(side > 0 ? x + lit : x - lit - wide / 2, y, Math.max(1, wide / 2), 1, v);
    }
  }
}
/** The skin between the frames: ribs running away to the light at the end. */
const SKIN = Float32Array.from({ length: DMD_COLS * DMD_ROWS }, (_, i) => {
  const x = (i % DMD_COLS) - 64;
  const y = (i >> 7) - 14;
  // how far along the top or bottom edge a rib through this dot would end
  const rib = (((x / (Math.abs(y) + 0.5)) * (y < 0 ? 16 : 19)) / 38.4 + 40.3) % 1;
  return 5 - y * 0.1 + (rib < 0.1 + 0.4 / (Math.abs(y) + 1) ? 2.5 : 0) + 12 * clamp01(1 - Math.hypot(x, y) / 78) ** 2;
});

/** Ropes running up to the masthead with rungs across them, and cold fire on
 * the knots: `power` is how much of it has caught. */
function shrouds(d: Dots, t: number, power: number): void {
  for (let i = 0; i < 8; i++) d.line(20, -14, i * 27 - 50, 36, 9, 7, OVER);
  for (let j = 0; j < 4; j++) {
    const f = 0.36 + j * 0.19;
    d.line(20 - 70 * f, 50 * f - 14, 20 + 119 * f, 50 * f - 14, 6, 6, OVER);
    for (let i = 0; i < 8; i++) {
      const x = 20 + (i * 27 - 70) * f;
      const y = 50 * f - 14;
      // it crawls: each knot flares in turn, never quite on time
      const n = i * 5 + j * 11;
      const flare = Math.sin(t * 9 - i * 1.1 + j * 1.9) * 0.6 + rnd(n + Math.floor(t * 15) * 31) * 0.7;
      if (x < 0 || x > 127 || flare < 1 - power) {
        d.plot(x, y, 11);
        continue;
      }
      d.glow(x, y, 7, 9);
      for (let k = -1; k <= 1; k++) {
        const a = -1.57 + k * 0.6 + (rnd(n + k + Math.floor(t * 20) * 7) - 0.5) * 0.7;
        const long = (3 + 4 * flare) * (k ? 0.8 : 1.2);
        d.line(x, y, x + Math.cos(a) * long, y + Math.sin(a) * long, 15, 7);
      }
    }
  }
}

/** Her back: a hill of riveted panels rolling by under the ball, with the storm
 * behind it. `lit` lights her, `light` the cloud, from column `lx`. */
function back(d: Dots, t: number, lit: number, light: number, lx: number): void {
  d.stars(t, 61, 22, -24, 6, 8);
  deck(5, t * 20);
  cloud(d, BODY, t * 20, 4, 7, light, lx, 12, 26);
  const { grid } = d;
  for (let i = 0; i < grid.length; i++) if (HILL[i]) grid[i] = Math.min(15, Math.floor(HILL[i] + 4 * lit));
  for (let i = -6; i < 9; i++) {
    const a = -Math.PI / 2 + i * 0.16 - ((t * 0.9) % 0.16);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    d.line(64 + cos * 75, 92 + sin * 75, 64 + cos * 58, 92 + sin * 58, 2, 1, OVER);
  }
}

/** Her flank from just off it, looking forward: the hull runs away to a point
 * ahead, a deck of cloud streams by below, and all of it leans by `roll`.
 * `light` is lightning in the deck, at column `lx`. */
function flank(d: Dots, t: number, roll: number, light: number, lx: number): void {
  const { grid } = d;
  const cos = Math.cos(roll) / 42;
  const sin = Math.sin(roll) / 42;
  for (let y = 0, i = 0; y < DMD_ROWS; y++)
    for (let x = 0; x < DMD_COLS; x++, i++) {
      const sx = (x - VP_X) * cos + (y - VP_Y) * sin;
      const sy = (y - VP_Y) * cos - (x - VP_X) * sin;
      // where this dot's line of sight meets the hull, a tube beside us
      const a = sx * sx + sy * sy;
      const b = sx * HULL_X + sy * HULL_Y;
      const under = b * b - a * (HULL_X * HULL_X + HULL_Y * HULL_Y - HULL_R * HULL_R);
      const dx = x - lx;
      const fall = (light * 900) / (900 + dx * dx);
      let level: number;
      if (under > 0 && b > 0) {
        const z = (b - Math.sqrt(under)) / a;
        const ny = (z * sy - HULL_Y) / HULL_R;
        const rib = (z * 3.4 + t * 11) % 1;
        const seam = (ny * 6 + 8.5) % 1;
        const dark = clamp01(0.75 + ny);
        level = 13 - 8 * dark + 9 * fall * dark;
        if (rib < 0.1 * Math.min(3, z + 0.7)) level *= 0.45;
        else if (seam < 0.1) level *= 0.6;
        const off = Math.abs(ny - RAIL_Y);
        if (off < 0.05) level = off > 0.024 ? 15 : 4;
      } else if (sy > 0.02) {
        const z = 0.62 / sy;
        const near = clamp01(1.5 - z * 0.25);
        level = (1 - near) * (5 + 8 * fall);
        if (near > 0) {
          const k = (((z * 15 + t * 60) & 63) << 8) | ((sx * z * 20 + 900) & 255);
          level += near * (MOON[k] * 10 + 16 * fall * THIN[k]);
        }
      } else level = Math.max(0, 5 + 8 * fall + sy * 20);
      grid[i] = level >= 15 ? 15 : level < 0 ? 0 : level + GRAIN[((y & 3) << 2) | (x & 3)];
    }
  // the ball, out of the corner of our eye and away up the rail
  for (let ghost = 2; ghost >= 0; ghost--) {
    const at = t - ghost * 0.03;
    if (at < 0) continue;
    const z = 0.15 + 0.5 * at + 9 * at ** 3;
    const r = 3.2 / z;
    if (r < 0.9) break;
    const wx = (HULL_X + HULL_R * Math.sqrt(1 - RAIL_Y * RAIL_Y) + 0.05) / z;
    const wy = (HULL_Y + HULL_R * RAIL_Y) / z;
    const bx = VP_X + (wx * cos - wy * sin) * 42 * 42;
    const by = VP_Y + (wx * sin + wy * cos) * 42 * 42;
    if (ghost) d.glow(bx, by, r * 1.5, 7);
    else {
      d.disc(bx, by, r + 1, 0);
      steelBall(d, bx, by, r);
    }
  }
}
/** The point everything runs away to, and the hull: a tube past our shoulder,
 * with the ball's rail round its side at `RAIL_Y`. */
const VP_X = 88;
const VP_Y = 12;
const HULL_X = -0.95;
const HULL_Y = 0.42;
const HULL_R = 0.8;
const RAIL_Y = -0.5;
/** The hill's own levels, 0 where there is sky: copper lit from the top left,
 * one seam along it, and the bright rail the ball rides. */
const HILL = Float32Array.from({ length: DMD_COLS * DMD_ROWS }, (_, i) => {
  const x = (i % DMD_COLS) - 64;
  const y = (i >> 7) - 92;
  const r = Math.hypot(x, y);
  if (r > 78.9) return 0;
  if (r > 77.8) return 15;
  if (r > 75.8) return 9;
  if (r > 67 && r < 68) return 4;
  return Math.max(3, 11.5 - Math.abs(x + 22) * 0.07 - (76 - r) * 0.16) + GRAIN[((i >> 5) & 12) | (i & 3)] * 0.9;
});

/** The ball up her back and off the crest; returns the seconds since it left. */
function climber(d: Dots, t: number): number {
  const off = t - 0.4;
  if (off < 0) {
    const a = lerp(-2.45, -Math.PI / 2, ease.in(t / 0.4) * 0.5 + (t / 0.4) * 0.5);
    flyingBall(d, 64 + Math.cos(a) * 83, 92 + Math.sin(a) * 83, 4.6, -Math.sin(a), Math.cos(a), 26);
  } else if (off < 0.4) flyingBall(d, 64 + off * 150, 9 - off * 34, 4.6 + off * 30, 0.97, -0.22, 40);
  return off;
}

/** One strike of the tally about a centre point. */
const pip = (d: Dots, art: Art, cx: number, cy: number, scale: number, lit: number): void =>
  d.stamp(art("pip"), cx, cy, scale, 0, lit);

/** The chart's history, `t` seconds into the scene. */
function pressure(t: number): number {
  const wild = ramp(t, 0.12, 0.5);
  return 9 + 2 * Math.sin(t * 9) + jag(21, t * 26) * (3 + 20 * wild) + 14 * ease.inOut(ramp(t, 0.42, 0.62)) * (0.85 + 0.15 * Math.sin(t * 40));
}

/** A frond of crystal: a stem with barbs, all growing at once, kept between two
 * columns. */
function fern(d: Dots, x: number, y: number, a: number, length: number, level: number, from: number, to: number): void {
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  d.line(x, y, x + cos * length, y + sin * length, level, level * 0.7);
  for (let k = 3; k < length; k += 3) {
    const barb = Math.min(4, (length - k) * 0.5);
    for (let side = -1; side <= 1; side += 2) {
      const bx = x + cos * k;
      const by = y + sin * k;
      const ex = bx + Math.cos(a + side * 0.8) * barb;
      if (ex > from && ex < to) d.line(bx, by, ex, by + Math.sin(a + side * 0.8) * barb, level * 0.7, level * 0.45);
    }
  }
}

/** What a mode was worth, over a clear sky, and the ship sailing home along the
 * foot of the panel from `sail`. */
function total(d: Dots, s: Shot, u: number, t: number, art: Art, sail: number): void {
  const size = numberFor(s.points);
  const y = 8 + Math.floor((16 - size.font.h) / 2);
  hush(d, ramp(u, 0, 0.2), 64, 84);
  d.stamp(art("ship-mid"), sail + 16, 26 + 0.8 * Math.sin(t * 2.4), 0.62);
  d.enter(s.sub, 64, 0, STYLE.small, u, "drop", 0.012);
  d.sparks(64, 16, u - 0.33, 90, 34, 120, 60, 0.8);
  d.slam(s.points, 64, y, size, u - 0.2);
  d.shine(s.points, 64, y, size, ramp(u, 0.6, 1.1));
  d.shake(u - 0.33, 4);
}

/** The sea at night from row `y` down, the moon's path broken on it at `cx`. */
function moonlitSea(d: Dots, t: number, y: number, cx: number, level: number): void {
  d.rect(0, y, 128, 32 - y, 2);
  d.rect(0, y, 128, 1, 3 + 4 * level);
  for (let r = y + 1; r < DMD_ROWS; r++)
    for (let i = 0; i < 9; i++) {
      const n = r * 40 + i;
      const wide = (r - y) * 2.6 + 5;
      const x = cx + (rnd(n) - 0.5) * 2 * wide + 1.5 * Math.sin(t * 3 + n);
      const v = (6 + 9 * Math.sin(t * (4 + 3 * rnd(n + 9)) + n * 1.7)) * level;
      if (v > 3) d.rect(x, r, 2 + 2 * rnd(n + 5), 1, v, MAX);
    }
}

/** What the doubled modes multiply scores by. */
const DOUBLED = `×${rules.ballast.scoreFactor}`;

const book: SceneBook = {
  scenes,
  /** The cloud she is watching, muttering to itself; and, when it comes
   * aboard, the weather. */
  ambient(d, t, _art, mode) {
    if (mode === "THE EYE") {
      d.stars(t, 3, 34, -0.6, 0, 7);
      eyeWall(d, t * 0.35, 46, 6);
      d.fade(0.75);
      return;
    }
    if (mode === "SQUALL") {
      cloud(d, SOLID, t * 30, 12 + t * 6, 7, 20 * glimmer(t % 2.6), rumbleX(t / 3.1, 5), 14, 30);
      rain(d, t, 34, 7, 1.95, 150);
    } else if (mode === "BALLAST AWAY") {
      // she is going up, so the clouds come down
      cloud(d, SOLID, 40, -t * 18, 8);
      d.streaks(t, 61, 18, Math.PI / 2, 60, 12, 10);
    } else {
      const x = Math.round(178 - ((t * 1.3 + 114) % 228));
      d.stars(t, 3, 26, -1, 0, 9);
      // about every five seconds something stirs in there
      const lit = 22 * glimmer(t % 5.3);
      tower(x);
      cloud(d, BODY, 30 - x, 4, 8, lit, x + 8, 12, 26);
      deck(27, t * 3);
      cloud(d, BODY, t * 3, 30, 9, lit * 0.6, x, 26, 26);
    }
    hush(d, 1);
    d.fade(0.62);
  },
  attract: [
    ["strike", { caption: "STRIKE 3", value: rules.route.strikePoints, marks: [true, true, true] }],
    ["squall", { caption: "SQUALL", sub: `MULTIBALL ${DOUBLED}` }],
    ["ballast", { caption: "BALLAST AWAY", sub: `ALL SCORES ${DOUBLED}`, value: rules.points.bankComplete }],
    ["eye", { caption: "THE EYE", sub: `ALL SCORES ${DOUBLED}` }],
  ],
};
export default book;
