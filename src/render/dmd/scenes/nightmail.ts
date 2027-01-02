import type { SignalBoxState } from "../../../game/nightmail";
import type { SceneBook, SceneDef, Shot } from "../book";
import {
  ADD, MAX, NO_SPRITE, SLAM_S, STYLE, SUB, clamp01, ease, fit, lerp, lineFor, numberFor, ramp, rnd, titleFor, type Dots,
} from "../Dots";
import { award, prize, steelBall } from "../shared";

/**
 * The Night Mail on the display: the green streamliner, the line it runs on
 * and the mails it carries. Sprites are in design/dmd-scenes/nightmail.svg.
 */

const TAU = Math.PI * 2;
type Art = Shot["art"];

const frac = (v: number): number => v - Math.floor(v);

// ─────────────── the railway ───────────────

/** One ball of steam, lit from the top left. */
function puff(d: Dots, x: number, y: number, r: number, level: number): void {
  if (r < 0.5 || level < 1) return;
  d.sphere(x, y, r, level, -0.5, -0.75, 0.5, NO_SPRITE, 0.3);
}

/** A ball of steam's size over its life: it swells, then thins to nothing. It
 * never goes dark, which would punch a hole in whatever is behind it. */
const billow = (a: number): number => (0.3 + 0.7 * a ** 0.6) * (1 - ramp(a, 0.6, 1) ** 2);

/** Steam rolling away from a chimney at (x, y): (vx, vy) is how far a ball of
 * it gets in its life, `rate` how many lives a second. */
function steam(d: Dots, t: number, x: number, y: number, n: number, vx: number, vy: number, size: number, level: number, rate = 1.2): void {
  for (let i = 0; i < n; i++) {
    const turn = t * rate + i / n;
    const a = frac(turn);
    const gust = rnd(i * 17 + Math.floor(turn) * 31);
    puff(d, x + vx * a * (0.75 + 0.5 * gust), y + vy * a ** 0.7 * (0.6 + 0.8 * gust), size * billow(a), level * (1 - 0.45 * a));
  }
}

/** A spoked wheel. */
function wheel(d: Dots, cx: number, cy: number, r: number, turn: number): void {
  d.disc(cx, cy, r + 0.4, 1);
  for (let k = 0; k < 4; k++) {
    const a = turn + (k * TAU) / 4;
    d.line(cx, cy, cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1), 9, 6);
  }
  d.ring(cx, cy, r, 1.2, 12);
  d.disc(cx, cy, 1, 14);
}

/** The mail engine side on, its top left corner at (x, y), 92 by 27. */
function engine(d: Dots, art: Art, x: number, y: number, turn: number): void {
  if (x > 130 || x < -96) return;
  const s = art("engine");
  d.carve(s, x, y);
  d.sprite(s, x, y);
  for (let i = 0; i < 3; i++) wheel(d, x + 23 + i * 12, y + 21.5, 5, turn);
  wheel(d, x + 7, y + 23.5, 3, turn * 1.6);
  const rx = Math.cos(turn) * 2.6;
  const ry = Math.sin(turn) * 2.6;
  d.line(x + 23 + rx, y + 21.5 + ry, x + 47 + rx, y + 21.5 + ry, 15);
  d.line(x + 47 + rx, y + 21.5 + ry, x + 58, y + 22, 15, 13);
}

/** Carriages coupled on behind, back to the left edge of the panel. */
function coaches(d: Dots, art: Art, x: number, y: number, count: number): void {
  const s = art("coach");
  for (let i = 1; i <= count; i++) {
    const cx = x - i * s.w;
    if (cx > -s.w && cx < 128) d.sprite(s, cx, y + 6);
  }
}

/** The line side on: a bright railhead on sleepers that slide past. */
function rails(d: Dots, y: number, gone: number, level = 11): void {
  d.rect(0, y, 128, 1, level);
  d.rect(0, y + 1, 128, 1, 2);
  for (let x = -6 - (gone - Math.floor(gone / 6) * 6); x < 128; x += 6) d.rect(x + 6, y + 1, 3, 1, 7);
}

/** The moor along the skyline, drifting left. */
function moor(d: Dots, art: Art, y: number, gone: number): void {
  const s = art("moor");
  const x = -(gone - Math.floor(gone / 128) * 128);
  d.sprite(s, x, y);
  d.sprite(s, x + 128, y);
}

/** Telegraph poles and their sagging wires going by: the beat of the line. */
function wires(d: Dots, gone: number, y: number, level: number, every = 44): void {
  const off = gone - Math.floor(gone / every) * every;
  for (let x = 0; x < 128; x++) {
    const u = frac((x + off) / every) * 2 - 1;
    d.plot(x, y + 3 * (1 - u * u), level * 0.6, MAX);
    d.plot(x, y + 3 + 3 * (1 - u * u), level * 0.6, MAX);
  }
  for (let x = -off; x < 130; x += every) {
    d.rect(x, y - 2, 1, 34 - y, level, MAX);
    d.rect(x - 3, y, 7, 1, level, MAX);
    d.rect(x - 2, y + 3, 5, 1, level, MAX);
  }
}

/** A lower quadrant signal: its post's foot at (x, y), the arm out to the
 * left, `drop` from 0 at danger to 1 clear. `k` scales all but the height. */
function semaphore(d: Dots, x: number, y: number, h: number, k: number, drop: number, level = 15): void {
  const top = y - h;
  d.rect(x - k, top - 1, k * 2, h + 1, level * 0.5);
  d.rect(x - k, top - 1, Math.max(1, k * 0.7), h + 1, level * 0.8);
  const a = drop * 0.85;
  const dx = -Math.cos(a);
  const dy = Math.sin(a);
  const py = top + 3 * k;
  const reach = 11 * k;
  d.limb(x, py, 1.6 * k + 0.8, x + dx * reach, py + dy * reach, 1.8 * k + 0.8, 0);
  d.limb(x, py, 1.1 * k, x + dx * reach, py + dy * reach, 1.5 * k, level * 0.7);
  d.limb(x + dx * reach * 0.62, py + dy * reach * 0.62, 1.3 * k, x + dx * reach * 0.76, py + dy * reach * 0.76, 1.4 * k, level);
  // the lamp, in its spectacle on the other side of the post
  const lx = x + 2.8 * k;
  const ly = py - a * 2 * k;
  d.disc(lx, ly, 2 * k, level * 0.3);
  d.disc(lx, ly, 1.3 * k, drop > 0.5 ? level : level * 0.45);
  if (drop > 0.5) d.glow(lx, ly, 9 * k, level * 0.7);
}

// ─────────────── the line seen from the cab ───────────────

/** The skyline of the cab view, and how wide the gauge is at its foot. */
const SKY = 10;
const GAUGE = 21;

/**
 * Two rails over the ground from row `y0` (far) to `y1` (near), centred on
 * `near` at the foot of the panel and `far` at the skyline. `gone` slides the
 * sleepers under the train.
 */
function road(d: Dots, y0: number, y1: number, near: number, far: number, gone: number, rail: number, ties: number): void {
  for (let y = Math.max(SKY + 1, Math.ceil(y0)); y <= Math.min(31, y1); y++) {
    const u = (y - SKY) / (31 - SKY);
    const cx = lerp(far, near, u);
    const half = GAUGE * u;
    const dim = 0.35 + 0.65 * u;
    if (ties > 0 && frac(1.9 / u + gone) < 0.42) d.rect(cx - half * 1.35, y, half * 2.7, 1, ties * dim, MAX);
    const w = Math.max(1, 3.2 * u);
    d.rect(cx - half - w / 2, y, w, 1, rail * dim);
    d.rect(cx + half - w / 2, y, w, 1, rail * dim);
  }
}

// ─────────────── the tunnel ───────────────

/** For every dot, how far off the tunnel's wall or floor is in that direction,
 * and which way round the bore it lies. Worked out once. */
const BORE_X = 64;
const BORE_Y = 14;
const BORE_FAR = new Float32Array(128 * 32);
const BORE_ROUND = new Float32Array(128 * 32);
for (let y = 0; y < 32; y++)
  for (let x = 0; x < 128; x++) {
    const dx = (x + 0.5 - BORE_X) * 0.52;
    const dy = y + 0.5 - BORE_Y;
    const wall = 15 / Math.sqrt(dx * dx + dy * dy);
    const floor = dy > 0 ? 11 / dy : Infinity;
    BORE_FAR[y * 128 + x] = Math.min(wall, floor);
    // the floor is marked by adding 10; what is left is across the track
    BORE_ROUND[y * 128 + x] = floor < wall ? 10 + clamp01(0.5 + (dx * floor) / 40) : Math.atan2(dy, dx) / TAU + 0.5;
  }

/** Flying through the bore: `gone` is how far in, `end` how far off daylight
 * is, and a lamp goes by overhead every `lamps`. */
function tunnel(d: Dots, gone: number, end: number, lamps: number): void {
  for (let i = 0; i < BORE_FAR.length; i++) {
    const z = BORE_FAR[i];
    const x = i & 127;
    const y = i >> 7;
    if (z > end) {
      d.plot(x, y, 15);
      continue;
    }
    const round = BORE_ROUND[i];
    const at = z * 1.4 + gone;
    const lit = frac(at / lamps);
    const flash = Math.max(0, 1 - Math.abs(lit - 0.5) * 5);
    let v = Math.min(5, 1.5 + z * 1.6) * (z > 6 ? Math.max(0.15, 1.9 - z * 0.15) : 1) + flash * 8;
    if (round >= 10) {
      const across = Math.abs(round - 10.5);
      if (across > 0.13 && across < 0.17) v = 11 + flash * 4;
      else if (across < 0.21 && frac(at * 1.5) < 0.4) v += 3;
      else v *= 0.35;
    } else {
      // courses of brick, every other one stepped along
      const course = round * 30;
      const step = Math.floor(course) & 1;
      if (z < 5 && (frac(course) < 0.16 || frac(at * 1.5 + step * 0.5) < 0.14)) v *= 0.45;
      if (Math.abs(round - 0.25) < 0.035 && Math.abs(lit - 0.5) < 0.13) v = 15;
    }
    d.plot(x, y, v);
  }
}

// ─────────────── the departure board ───────────────

const FLAP = STYLE.bold.font;
const LETTERS = "ABCDEFGHIKLMNOPRSTUVWY";

/** The top or bottom half of a letter, squashed towards the hinge by `k`. */
function halfLetter(d: Dots, ch: string, x: number, hinge: number, top: boolean, k: number, level: number): void {
  const g = FLAP.glyphs[ch];
  if (!g) return;
  const left = x + Math.floor((11 - g.w) / 2);
  for (let r = top ? 0 : 5; r < (top ? 5 : 9); r++)
    for (let c = 0; c < g.w; c++) if (g.on[r * g.w + c]) d.plot(left + c, hinge + (r - 4.5) * k, level, MAX);
}

/** One split flap letter, 11 by 13, showing `ch` from `landsAt` on and a blur
 * of others before that. */
function flap(d: Dots, ch: string, x: number, y: number, t: number, landsAt: number, seed: number, level = 15): void {
  const hinge = y + 6.5;
  d.gradient(x, y, 11, 6, 6, 4);
  d.gradient(x, y + 7, 11, 6, 3, 2);
  const beat = (t - landsAt) / 0.085;
  const turn = Math.floor(beat);
  const u = beat - turn;
  const next = turn >= -1 ? ch : LETTERS[Math.floor(rnd(seed + turn) * LETTERS.length)];
  if (turn >= 0) {
    halfLetter(d, ch, x, hinge, true, 1, level);
    halfLetter(d, ch, x, hinge, false, 1, level);
    d.glow(x + 5, hinge, 11, 9 * (1 - ramp(t, landsAt, landsAt + 0.18)));
  } else {
    const old = turn >= 0 ? ch : LETTERS[Math.floor(rnd(seed + turn - 1) * LETTERS.length)];
    halfLetter(d, next, x, hinge, true, 1, level * 0.7);
    halfLetter(d, old, x, hinge, false, 1, level * 0.7);
    // the falling leaf: the old top folds down, then the new foot unfolds
    if (u < 0.5) {
      const h = 6 * (1 - u * 2);
      d.rect(x, hinge - h, 11, h, 8);
      halfLetter(d, old, x, hinge, true, 1 - u * 2, level);
    } else {
      const h = 6 * (u * 2 - 1);
      d.rect(x, hinge, 11, h, 7);
      halfLetter(d, next, x, hinge, false, u * 2 - 1, level);
    }
  }
  d.rect(x, hinge, 11, 1, 0);
}

// ─────────────── smaller things ───────────────

/** Letters thrown up from (x, y), tumbling as they fall. */
function post(d: Dots, art: Art, t: number, x: number, y: number, n: number, seed: number, vx = 0, speed = 90): void {
  if (t < 0) return;
  const s = art("letter");
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * (0.12 + 0.76 * rnd(seed + i * 5));
    const v = speed * (0.5 + 0.5 * rnd(seed + i * 5 + 1));
    const px = x + (Math.cos(a) * v + vx) * t - 7;
    const py = y + Math.sin(a) * v * t + 75 * t * t - 5;
    if (py > 34) continue;
    d.sprite(s, px, py, t * 11 + i);
  }
}

/** The sun on the skyline with its light turning about it. */
function dawn(d: Dots, cx: number, cy: number, r: number, t: number, level: number): void {
  d.rays(cx, cy, 16, t * 0.35, level * 0.55, r);
  d.glow(cx, cy, r * 3.4, level * 0.6);
  d.disc(cx, cy, r, level);
}

/** The signal box diagram: one line from the left that splits at the points.
 * `branch` is the road that is set. */
function junctionY(x: number, branch: boolean): number {
  const u = ramp(x, 30, 62);
  return 15.5 + (branch ? 8 : -8) * u * u * (3 - 2 * u);
}

/** The two roads from above, the set one polished and running with light. */
function junction(d: Dots, t: number, branch: boolean, x1 = 128): void {
  for (let pass = 0; pass < 2; pass++) {
    const lower = pass === 1 ? branch : !branch;
    const on = pass === 1;
    for (let x = on ? 0 : 36; x < x1; x++) {
      const y = junctionY(x, lower);
      if (x % 4 === 0) d.rect(x, y - 5, 2, 11, on ? 5 : 2, MAX);
    }
    for (let x = on ? 0 : 40; x < x1; x++) {
      const y = junctionY(x, lower);
      const run = on ? 11 + 4 * Math.max(0, 1 - Math.abs(frac((x - t * 130) / 42) * 42 - 8) / 8) : 5;
      d.rect(x, y - 3, 1, on ? 2 : 1, run);
      d.rect(x, y + 3, 1, on ? 2 : 1, run);
    }
  }
}

/** The mail from above, its engine's middle at `x`, on the road the points are
 * set for: smoke blowing back over the coaches, daylight between each. */
function overhead(d: Dots, t: number, art: Art, x: number, branch: boolean, count: number): void {
  const roof = art("roof");
  for (let i = 0; i < count; i++) {
    const cx = x - 42 - i * 39;
    if (cx < -20 || cx > 148) continue;
    const y0 = junctionY(cx - 15, branch);
    const y1 = junctionY(cx + 15, branch);
    d.stamp(roof, cx, (y0 + y1) / 2, 1, Math.atan2(y1 - y0, 30));
  }
  if (x > 200) return;
  const y0 = junctionY(x - 15, branch);
  const y1 = junctionY(x + 15, branch);
  const turn = Math.atan2(y1 - y0, 30);
  const y = (y0 + y1) / 2;
  d.beam(x + 20 * Math.cos(turn), y + 20 * Math.sin(turn), turn, 0.24, 70, 12, 0, MAX);
  d.stamp(art("top"), x, y, 1, turn);
  steam(d, t, x + 11 * Math.cos(turn), y + 11 * Math.sin(turn) - 3, 7, -62, -20, 5, 13, 2.2);
}

// ─────────────── SIGNAL BOX, the video mode ───────────────

/** How long the instructions stay up. */
const BRIEF_S = 1.15;
/** How far to either side a diverging road is heading. */
const SPREAD = 46;
const INSTRUCTIONS = [STYLE.small, STYLE.tiny];

/** A solid arrowhead `size` dots long pointing left (-1) or right (1). */
function arrow(d: Dots, tip: number, cy: number, way: number, size: number, level: number): void {
  for (let i = 0; i < size; i++) d.rect(tip - way * i, cy - i, 1, i * 2 + 1, level);
}

/** The five junctions along the top: done, this one, and what is coming. */
function ladder(d: Dots, g: SignalBoxState, judged: number, t: number): void {
  const n = g.required.length;
  d.rect(0, 0, 128, 7, 0);
  for (let i = 0; i < n; i++) {
    const x = 64 + (i - (n - 1) / 2) * 13;
    const way = g.required[i] === "left" ? -1 : 1;
    const result = g.results[i];
    if (result) {
      d.disc(x, 3, 2.4, 15);
      d.glow(x, 3, 7, 5);
    } else if (result === false) {
      d.line(x - 2, 1, x + 2, 5, 7);
      d.line(x - 2, 5, x + 2, 1, 7);
    } else if (i === judged) {
      if (frac(t * 4) < 0.7) arrow(d, x + way * 2, 3, way, 4, 15);
    } else arrow(d, x + way * 1.5, 3, way, 3, 6);
  }
}

/** The train gets home past the box while the rules close the mode. */
function runHome(d: Dots, s: Shot, g: SignalBoxState, u: number): void {
  const { art } = s;
  let clear = 0;
  for (let i = 0; i < g.results.length; i++) if (g.results[i]) clear++;
  d.stars(s.t, 5, 18, -3, 0, 6);
  moor(d, art, 21, s.t * 10);
  const cabin = art("cabin");
  d.sprite(cabin, 80, 0);
  // the signalman's lamps, one for each road he set
  for (let i = 0; i < 6; i++) if (i < clear) d.rect(85 + i * 6 + (i > 2 ? 1 : 0), 13, 5, 7, 14);
  d.glow(99, 16, 36, 1.5 * clear);
  const x = lerp(-96, 150, u / 1.25);
  const gone = x;
  d.beam(x + 88, 16, 0.02, 0.17, 70, 9, 0, MAX);
  steam(d, s.t, x + 62, 3, 9, -74, -6, 7, 12, 1.5);
  coaches(d, art, x, 4, 3);
  engine(d, art, x, 4, gone / 5);
  rails(d, 30, 0);
  ladder(d, g, g.results.length, s.t);
}

const boxGame: SceneDef = {
  durS: 11,
  enter: "iris",
  fps: 60, // the player is steering by it
  draw(d, s) {
    const g = s.live as SignalBoxState | undefined;
    if (!g) return;
    const { t, art } = s;
    const n = g.required.length;
    let judged = 0;
    while (judged < n && g.results[judged] !== null) judged++;
    const ago = judged ? g.t - g.first - (judged - 1) * g.every : Infinity;
    if (judged === n && ago > 0.6) {
      runHome(d, s, g, ago - 0.6);
      return;
    }
    // the last one: which way the train went, and how far round it has come
    const took = judged ? (g.results[judged - 1] ? 1 : -1) * (g.required[judged - 1] === "left" ? -1 : 1) : 0;
    const wrong = judged > 0 && !g.results[judged - 1];
    const round = ease.out(ramp(ago, 0, 0.5));
    const far = 64 + took * SPREAD * (1 - round);
    const gone = g.t * 7;

    const pan = took * round * SPREAD + g.t * 4;
    d.stars(t, 5, 26, 0, 0, 7);
    moor(d, art, SKY - 6, pan + 200);
    d.rect(0, SKY + 4, 128, 20, 0);
    d.gradient(0, SKY + 1, 128, 22, 1, 2);

    const left = g.first + judged * g.every - g.t;
    const open = judged < n;
    const need = open && g.required[judged] === "left" ? -1 : 1;
    const lever = g.lever === "left" ? -1 : 1;
    const set = lever === need;
    // the points are under the wheels, at the foot of the panel, as `left`
    // runs out: that is the moment the rules judge
    const at = open ? SKY + 21 / (1 + 1.9 * Math.max(0, left)) : SKY;
    const atX = lerp(far, 64, (at - SKY) / 21);
    if (ago < 0.5) road(d, SKY, 31, 64 - took * 90 * round, 64 - took * SPREAD * (1 + round), gone, 5 * (1 - round), 2 * (1 - round));
    road(d, open ? at : SKY, 31, 64, far, gone, 14, 5);
    if (open) {
      const size = (at - SKY) / 21;
      for (let pass = 0; pass < 2; pass++) {
        const way = pass ? lever : -lever;
        const on = pass === 1;
        const end = far + way * SPREAD;
        for (let y = SKY + 1; y < at; y++) {
          const u = (y - SKY) / 21;
          const k = (y - SKY) / (at - SKY);
          const cx = lerp(end, atX, k);
          const half = GAUGE * u;
          // a shallow rail covers several dots of one row
          const lean = lerp(end, atX, Math.min(1, k + 1 / (at - SKY))) - cx;
          const w = Math.max(1, 3.2 * u) + Math.abs(lean);
          const level = on ? 15 : 5;
          if (frac(1.9 / u + gone) < 0.42) d.rect(cx - half * 1.3, y, half * 2.6, 1, on ? 5 : 2, MAX);
          const mid = cx + lean / 2;
          d.rect(mid - half - w / 2, y, w, 1, level);
          d.rect(mid + half - w / 2, y, w, 1, level);
        }
        // at the end of each road: a clear signal, or the stop blocks
        const k = 0.42;
        const px = lerp(end, atX, k) + way * (8 + GAUGE * size * 0.9);
        const py = lerp(SKY, at, k) + 1;
        if (way === need) semaphore(d, px, py + 2, 5 + 12 * size, 0.45 + 0.9 * size, 1, 15);
        else {
          const bx = lerp(end, atX, k);
          const r = 2.5 + 9 * size;
          d.rect(bx - r, py - r * 0.55, r * 2, Math.max(2, r * 0.45), 9);
          d.line(bx - r * 0.7, py - r * 0.3, bx - r * 0.7, py + r * 0.3, 7);
          d.line(bx + r * 0.7, py - r * 0.3, bx + r * 0.7, py + r * 0.3, 7);
          for (let q = -1; q <= 1; q++) d.disc(bx + q * r * 0.6, py - r * 0.35, Math.max(0.6, r * 0.16), frac(t * 3) < 0.5 ? 14 : 4);
        }
      }
      // the lever has just been thrown: a spark off the blades
      d.glow(atX, at, 16, 11 * (1 - ramp(g.t - g.thrown, 0, 0.16)));
      d.sparks(atX, at, g.t - g.thrown, 31, 10, 60, 60, 0.3);
    }
    d.glow(64, 33, 40, 4);

    // which flipper: it beats until the lever is over, then it holds
    if (open && ago > 0.3 && t > BRIEF_S - 0.3) {
      const x = 64 + need * 62;
      const urgent = left < 0.7;
      if (set) {
        arrow(d, x, 24, need, 7, 13);
        d.rect(x - need * 7 - (need > 0 ? 4 : 0), 21, 5, 7, 13);
      } else {
        const march = frac(t * (urgent ? 5 : 3));
        for (let k = 0; k < 2; k++) {
          const q = x - need * ((1 - march) * 7 + k * 7);
          arrow(d, q, 24, need, 7, (urgent || k === 0 ? 15 : 9) * (k ? march : 1));
        }
      }
    }
    // what became of the last one
    if (judged && ago < (wrong ? 0.8 : 0.55)) {
      if (wrong) {
        const k = ramp(ago, 0.02, 0.22);
        if (ago < 0.42) {
          // the stop blocks, much too close
          const r = lerp(14, 64, k);
          d.rect(64 - r, 21 - r * 0.25, r * 2, r * 0.36, 8);
          d.rect(64 - r, 21 - r * 0.25, r * 2, 1, 14);
          for (let q = -1; q <= 1; q += 2) {
            d.disc(64 + q * r * 0.55, 21 - r * 0.07, r * 0.17, 3);
            d.disc(64 + q * r * 0.55, 21 - r * 0.07, r * 0.13, 13);
          }
          d.flash(13 * (1 - ramp(ago, 0.2, 0.34)) * (ago > 0.2 ? 1 : 0));
        }
        d.slam("WRONG ROAD", 64, 12, STYLE.bold, ago - 0.1);
      } else {
        d.glow(64, 26, 70, 12 * (1 - ramp(ago, 0, 0.3)));
        d.slam("CLEAR", 64, 12, STYLE.bold, ago);
      }
    }
    ladder(d, g, judged, t);
    if (t < BRIEF_S) {
      const away = ease.in(ramp(t, BRIEF_S - 0.3, BRIEF_S));
      d.rect(0, 0, 128, lerp(18, 0, away), 0);
      d.printC(s.caption, 64, Math.round(lerp(2, -16, away)), STYLE.title);
      d.rect(0, lerp(18, 33, away), 128, 14, 0);
      d.printC(s.sub, 64, Math.round(lerp(21, 34, away)), fit(s.sub, 126, INSTRUCTIONS));
    }
    if (wrong) d.shake(ago - 0.2, 6, 0.3);
    else if (judged) d.shake(ago, 2, 0.15);
  },
};

// ─────────────── the lever frame ───────────────

/** One lever as the signalman faces it: `over` 0 standing away from him, 1
 * pulled towards him, so it grows. */
function lever(d: Dots, x: number, over: number, level: number): void {
  const top = lerp(11, 2, over);
  const w = lerp(1.5, 2.8, over);
  const grip = lerp(7, 11, over);
  d.limb(x, 26, w + 1.5, x, top, w + 1.5, 0);
  d.limb(x, 26, w * 0.8, x, top + grip, w * 0.9, level * 0.4);
  d.rect(x - w * 0.8, top + grip, 1, 26 - top - grip, level * 0.7);
  d.limb(x, top + grip, w, x, top, w, level * 0.8);
  d.rect(x - w + 1, top, Math.max(1, w * 0.7), grip, level);
  d.rect(x - w - 1, top + grip, w * 2 + 2, 1, level * 0.9);
}

/** The box after the train has gone: each lever goes over that set its road,
 * and its lamp on the shelf below lights. */
function leverFrame(d: Dots, s: Shot, t: number): void {
  const n = s.marks.length;
  // moonlight and the last of the train's windows cross the back wall
  d.gradient(0, 0, 128, 24, 3, 1);
  for (let i = 0; i < 6; i++) d.rect(((i * 24 + t * 150) % 160) - 16, 0, 12, 24, 2 * (1 - ramp(t, 0.3, 0.9)), ADD);
  d.rect(0, 24, 128, 8, 3);
  d.rect(0, 24, 128, 1, 11);
  let last = -1;
  for (let i = 0; i < n; i++) {
    const k = t - 0.1 - i * 0.09;
    const x = 64 + (i - (n - 1) / 2) * 24;
    const set = s.marks[i];
    const over = set ? ease.back(ramp(k, 0, 0.1)) : 0.25 * Math.abs(Math.sin(ramp(k, 0, 0.3) * 9)) * (1 - ramp(k, 0, 0.3));
    lever(d, x, over, set ? (k > 0.08 ? 15 : 12) : k > 0.3 ? 7 : 11);
    const on = set && k > 0.08;
    d.rect(x - 8, 26, 16, 6, 0);
    d.rect(x - 7, 27, 14, 4, on ? 15 : 2);
    if (on) {
      d.glow(x, 20, 26, 11 * (1 - ramp(k, 0.08, 0.35)));
      d.sparks(x, 25, k - 0.08, 70 + i * 20, 9, 70, 90, 0.35);
      last = k - 0.08;
    }
  }
  if (last >= 0) d.shake(last, 2, 0.08);
}

// ─────────────── sorting office ───────────────

/** The wall of pigeonholes, sliding by `gone`; `lit` warms it. */
function pigeonholes(d: Dots, gone: number, lit: number): void {
  const off = gone - Math.floor(gone / 16) * 16;
  const first = Math.floor(gone / 16);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 9; c++) {
      const x = c * 16 - off;
      const y = r * 11 - 1;
      const seed = (first + c) * 7 + r * 3;
      d.rect(x, y, 16, 1, 5 * lit);
      d.rect(x, y, 1, 11, 4 * lit);
      d.gradient(x + 1, y + 1, 15, 10, 1, 2 * lit);
      // the letters already sorted, leaning in their holes
      const held = Math.floor(rnd(seed) * 4);
      for (let k = 0; k < held; k++) d.line(x + 4 + k * 3, y + 9, x + 5 + k * 3, y + 4, 5 * lit, 6 * lit);
    }
}

// ─────────────── the scenes ───────────────

const scenes: Record<string, SceneDef> = {
  /** Attract: one light in the dark, then all of it at once, then the name. */
  title: {
    durS: 4,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const hit = 1.2;
      const u = t - hit;
      if (u < 0) {
        const k = ramp(t, 0, hit);
        const size = 0.05 + 2.9 * k ** 4;
        d.stars(t, 5, 40, 0, 0, 9 * (1 - k * 0.5));
        moor(d, art, 5, 30);
        d.rect(0, 14, 128, 18, 0);
        const lit = 4 + 11 * k;
        for (let y = 13; y < 32; y++) {
          const q = (y - 12) / 19;
          if (frac(1.6 / q + t * 1.4) < 0.4) d.rect(64 - 26 * q, y, 52 * q, 1, lit * 0.3 * q);
          d.rect(64 - 18 * q - q, y, 1 + 1.5 * q, 1, lit * (1 - q * 0.4));
          d.rect(64 + 18 * q - q * 0.5, y, 1 + 1.5 * q, 1, lit * (1 - q * 0.4));
        }
        const cy = 12 + size * 1.5;
        for (let i = 0; i < 6; i++) puff(d, 64 + (i - 2.5) * 7 * size + 3 * Math.sin(t * 9 + i * 2), cy - 17 * size - 3 * size * ((i * 7) % 3), 6 * size, 9);
        d.stamp(art("nose"), 64, cy, size);
        d.glow(64, cy + size, 8 + 50 * k * k, 13);
        d.disc(64, cy + size, 1 + 6.6 * size, 15);
        d.shake(t - 0.4, 3.5 * k * k, 2);
        return;
      }
      const x = 21;
      d.rays(x, 18, 18, u * 0.4, 7, 14);
      d.glow(x, 18, 50, 5);
      const sway = Math.sin(t * 7) * 0.6;
      // steam rolls up round its shoulders
      for (let i = 0; i < 10; i++) {
        const turn = t * 0.9 + i / 10;
        const a = frac(turn);
        const side = i % 2 ? 1 : -1;
        puff(d, x + side * (5 + 22 * a), 9 - 9 * a + 3 * Math.sin(i * 2.1), 9 * billow(a), 12 * (1 - 0.5 * a));
      }
      d.carve(art("nose"), x - 21, sway);
      d.sprite(art("nose"), x - 21, sway);
      const beat = 0.5 + 0.5 * Math.sin(t * 5);
      d.glow(x, 18 + sway, 17 + 3 * beat, 8);
      d.flash(15 * (1 - ramp(u, 0, 0.2)));
      // all of it below and left of the settings button a phone shows up there
      const the = s.caption.startsWith("THE ");
      const name = the ? s.caption.slice(4) : s.caption;
      const size = titleFor(name, 82);
      d.enter("PINBALL REVERIE", 76, 1, STYLE.tiny, u - 0.8, "type", 0.025);
      if (the) d.enter("THE", 59, 7, STYLE.bold, u - 0.15, "fly", 0.03);
      d.enter(name, 86, 17, size, u - 0.25, "fly", 0.035);
      d.shine(name, 86, 17, size, ramp(u, 1, 1.5));
      d.shine(name, 86, 17, size, ramp(u, 2.1, 2.6));
      d.shake(u, 5, 0.35);
    },
  },

  /** A lever hit in the gantry has thrown the points: the caption is the road
   * now set, MAIN LINE or BRANCH. */
  points: {
    durS: 1,
    enter: "push-left",
    draw(d, s) {
      const { t } = s;
      const hit = 0.2;
      const u = t - hit;
      const branch = s.caption === "BRANCH";
      const now = u < 0 ? !branch : branch;
      junction(d, t, now, 60);
      if (u > 0) {
        d.glow(36, 15, 30, 13 * (1 - ramp(u, 0, 0.25)));
        d.sparks(38, 15, u, 9, 18, 80, 60, 0.5);
      }
      for (let i = 0; i < 2; i++) {
        const on = (i === 1) === now;
        const y = i * 16 + 1;
        d.rect(58, y - 1, 70, 16, 0);
        d.rect(59, y, 68, 14, on ? 4 : 1);
        d.box(59, y, 68, 14, on ? 15 : 5);
        const word = i ? "BRANCH" : "MAIN LINE";
        if (on && u > 0) d.slam(word, 93, y + 3, STYLE.bold, u);
        else d.printC(word, 93, y + 3, on ? STYLE.bold : PLATE_OFF);
      }
      d.shake(u, 3, 0.16);
    },
  },

  /** The ball tipped through the points and down the branch: so is the mail. */
  branch: {
    durS: 1.7,
    enter: "wipe-left",
    draw(d, s) {
      const { t, art } = s;
      junction(d, t, true);
      overhead(d, t, art, lerp(-22, 112, t / 0.62), true, 9);
      if (t > 0.62) {
        d.fade(lerp(1, 0.4, ramp(t, 0.62, 0.72)));
        prize(d, s.caption, s.points, t - 0.64);
      }
    },
  },

  /** A letter of M-A-I-L: `marks` are the stamps stuck down, `value` the new
   * one, counted from 1. */
  mail: {
    durS: 1,
    enter: "push-down",
    draw(d, s) {
      const { t } = s;
      const fresh = s.value - 1;
      const u = t - 0.16;
      for (let i = 0; i < 4; i++) {
        const x = 2 + i * 32;
        const on = !!s.marks[i];
        if (i === fresh) continue;
        stampAt(d, x + 14, 16, 1, i, on, t);
      }
      if (fresh < 0 || fresh > 3) return;
      const x = 16 + fresh * 32;
      if (u < 0) {
        stampAt(d, x, 16, 1, fresh, false, t);
        stampAt(d, x, 16, lerp(2.6, 1, ease.in(t / 0.16)), fresh, true, t);
        return;
      }
      d.glow(x, 16, 50, 13 * (1 - ramp(u, 0, 0.3)));
      stampAt(d, x, 16, 1, fresh, true, t);
      // the postmark: two rings and the wavy lines
      const ink = u - 0.2;
      if (ink > 0) {
        d.ring(x + 8, 9, 8, 1.3, 0);
        d.ring(x + 8, 9, 4.5, 1, 1);
        for (let k = 0; k < 3; k++) for (let q = 0; q < 26; q++) d.plot(x - 13 + q, 23 + k * 3 + Math.sin(q * 0.8), 0);
        stampLetter(d, x, 16, 1, fresh, 15);
        d.flash(5 * (1 - ramp(ink, 0, 0.1)));
      }
      d.shake(u, 3, 0.18);
      d.shake(ink, 2, 0.12);
    },
  },

  /** All four letters, or the strongbox: the train is one station further on.
   * `caption` is the station, `sub` the bonus it brings, `value` how many
   * stations down the line it is. */
  board: {
    durS: 1.9,
    enter: "push-down",
    draw(d, s) {
      const { t } = s;
      const name = s.caption;
      const n = name.length;
      const x0 = 64 - n * 6;
      d.rect(0, 0, 128, 24, 1);
      for (let i = 0; i < n; i++) flap(d, name[i], x0 + i * 12, 10, t, 0.3 + i * 0.055 + 0.06 * rnd(i), i * 50);
      const done = 0.42 + n * 0.055;
      d.rect(0, 0, 128, 9, 0);
      d.print("NOW AT", 2, 1, STYLE.smallDim);
      if (t > done) {
        d.slam(s.sub, 92, 0, STYLE.bold, t - done);
        d.shine(name, 64, 12, STYLE.bold, ramp(t, done + 0.2, done + 0.6), 6);
      }
      // the line below: five stops, and the train running up to this one
      const at = Math.min(5, s.value);
      d.rect(0, 24, 128, 8, 0);
      d.rect(6, 28, 116, 1, 4);
      const go = ease.inOut(ramp(t, 0.15, done));
      const x = 12 + (at - 1 + go - 1) * 26;
      d.rect(6, 28, Math.max(0, x - 6), 1, 10);
      for (let i = 0; i < 5; i++) {
        const on = i < at - 1 || (i === at - 1 && t > done);
        d.disc(12 + i * 26, 28, 2.6, on ? 15 : 4);
        if (!on) d.disc(12 + i * 26, 28, 1.2, 0);
      }
      d.glow(12 + (at - 1) * 26, 28, 18, 13 * (1 - ramp(t, done, done + 0.3)) * (t > done ? 1 : 0));
      if (t < done + 0.1) {
        d.limb(x - 16, 28, 1.6, x - 2, 28, 1.6, 12);
        d.beam(x, 28, 0, 0.3, 20, 14, 0, MAX);
      }
      d.shake(t - done - SLAM_S, 2);
    },
  },

  /** Skill shot: the ball is held at the signal, and the arm comes off. */
  signal: {
    durS: 1.8,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const u = t - 0.22;
      d.stars(t, 5, 24, -2, 0, 7);
      moor(d, art, 21, t * 6);
      const drop = u < 0 ? 0 : 1 + 0.3 * Math.exp(-u * 7) * Math.cos(u * 26) - Math.exp(-u * 40);
      if (u > 0) {
        d.rays(36, 8, 14, t * 1.2, 8 * ramp(u, 0, 0.1), 7);
        d.glow(36, 8, 50, 13 * (1 - ramp(u, 0, 0.5)));
      }
      semaphore(d, 29, 33, 31, 2.1, drop);
      if (u > 0) d.sparks(36, 8, u, 12, 20, 90, 50, 0.7);
      // and the ball is away under it
      const x = u < 0 ? 10 : 10 + 260 * u * u;
      if (x < 140) {
        d.line(x - 20 * clamp01(u * 4), 28, x, 28, 0, 10);
        steelBall(d, x, 27, 4);
      }
      d.shake(u, 3, 0.2);
      award(d, s, u - 0.34, 84, 86);
    },
  },

  /** The spinner has run enough: a bag is out on the lineside post. */
  "exchange-lit": {
    durS: 1.5,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      d.stars(t, 5, 22, -6, 0, 7);
      moor(d, art, 21, t * 12);
      // the train's own light comes up the line from the right, and sinks back
      // for the words
      const near = ramp(t, 0.2, 1.5);
      d.beam(146, 15, Math.PI + 0.04 * Math.sin(t * 2), 0.14, 130, lerp(13, 6, ramp(t, 0.24, 0.42)), 2, MAX);
      const px = 12;
      d.carve(art("post"), px, 0);
      d.sprite(art("post"), px, 0);
      d.glow(px + 17, 5, 14, 7 + Math.sin(t * 30));
      const a = 0.22 * Math.sin(t * 6.5) * (1 - 0.3 * near);
      const bx = px + 3 - Math.sin(a) * 12;
      const by = 16 + Math.cos(a) * 4;
      d.disc(bx, by + 2, 10.5, 1);
      d.stamp(art("bag"), bx, by + 1, 0.86, a);
      rails(d, 31, t * 20, 7);
      award(d, s, t - 0.3, 81, 92);
    },
  },

  /** The hook takes the bag at full speed. */
  exchange: {
    durS: 1.9,
    enter: "wipe-left",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.34;
      const u = t - hit;
      const speed = 330;
      d.stars(t, 5, 20, -60, 0, 7);
      moor(d, art, 20, t * 60);
      wires(d, t * speed * 0.5, 3, 5, 60);
      d.streaks(t, 11, 14, Math.PI, 300, 26, 7);
      rails(d, 30, t * speed, 10);
      // the van we are leaning out of
      d.rect(-1, 4, 7, 26, 5);
      d.rect(5, 4, 1, 26, 12);
      d.rect(-1, 9, 5, 9, 15);
      const post = art("post");
      const x = lerp(140, 17, t / hit);
      if (x > -30) {
        d.carve(post, x, -1);
        d.sprite(post, x, -1);
        d.glow(x + 17, 4, 15, 9);
      }
      // the hook is out, then bucks as it takes the weight
      const jolt = u > 0 ? Math.exp(-u * 5) * Math.cos(u * 24) : 0;
      const hx = 21;
      const hy = 7 + 3 * jolt;
      d.limb(4, 12, 2.6, hx, hy, 2.4, 0);
      d.limb(4, 12, 1.6, hx, hy, 1.3, 14);
      d.ring(hx + 1, hy + 2.5, 3, 1.3, 15);
      const bag = art("bag");
      if (u < 0) d.stamp(bag, x + 3, 19, 0.9, 0.1);
      else {
        const a = 1.15 * Math.exp(-u * 3.2) * Math.cos(u * 13) + 0.2;
        const cx = hx + 1 + Math.sin(-a) * -13;
        const cy = hy + 4 + Math.cos(a) * 11;
        d.disc(cx, cy + 1, 12.5, 0);
        d.stamp(bag, cx, cy, 1, -a);
        post_(d, art, u, 26, 12);
        d.glow(22, 8, 44, 11 * (1 - ramp(u, 0, 0.2)));
        d.sparks(22, 8, u, 51, 22, 130, 40, 0.5);
        d.shake(u, 6, 0.3);
      }
      award(d, s, u - 0.32, 86, 82);
    },
  },

  /** Three levers, three signals off: the siding will take a wagon. */
  gantry: {
    durS: 1.8,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      d.stars(t, 5, 24, 0, 3, 7);
      moor(d, art, 23, 40);
      let last = -1;
      // the gantry strides the whole panel
      d.rect(0, 25, 128, 3, 6);
      d.rect(0, 25, 128, 1, 12);
      for (let x = 0; x < 128; x += 7) d.line(x, 28, x + 3.5, 31, 5);
      for (let i = 0; i < 3; i++) {
        const k = t - 0.2 - i * 0.17;
        const drop = k < 0 ? 0 : 1 + 0.3 * Math.exp(-k * 9) * Math.cos(k * 30) - Math.exp(-k * 50);
        if (k > 0) last = k;
        const x = 29 + i * 40;
        semaphore(d, x, 26, 24, 1.55, drop);
        d.glow(x + 4, 7, 34, 11 * (k > 0 ? 1 - ramp(k, 0, 0.3) : 0));
        d.shake(k, 2, 0.1);
      }
      const u = t - 0.74;
      if (last > 0 && u > -0.05) {
        d.fade(lerp(1, 0.4, ramp(u, -0.05, 0.08)));
        award(d, s, u);
      }
    },
  },

  /** A van comes on hard: `caption` WAGON 2, `sub` COUPLED. Given a second or
   * so, as the opening to DEPARTURE, it says both at once. */
  coupling: {
    durS: 1.9,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.26;
      const u = t - hit;
      const van = art("van");
      d.stars(t, 5, 16, 0, 0, 6);
      // both roll on a little together, and settle
      const shove = u > 0 ? 7 * (1 - Math.exp(-u * 7)) - 4 * Math.exp(-u * 6) * Math.sin(u * 22) : 0;
      const ax = -20 - shove;
      d.carve(van, ax, 0);
      d.sprite(van, ax, 0);
      const gap = u < 0 ? lerp(120, 0, (t / hit) ** 1.5) : 0;
      const bx = ax + 46 + gap;
      // the other van, near enough to read: its side is the headline
      d.sprite(van, bx, 0, 0, 0, 0, true);
      const body = bx + 46;
      if (body < 128) {
        d.gradient(body, 0, 128 - body, 5, 12, 5);
        d.rect(body, 5, 128 - body, 19, 3);
        d.rect(body, 24, 128 - body, 1, 15);
        d.rect(body, 25, 128 - body, 3, 6);
      }
      for (let i = 0; i < 2; i++) wheel(d, bx + 74 + i * 18, 30, 5.5, -shove * 0.3 - (gap * 0.2));
      // the chain swings up and drops over the hook
      if (u > 0.12) {
        const c = ramp(u, 0.12, 0.3);
        const y = lerp(20, 29, ease.bounce(c));
        for (let i = 0; i <= 6; i++) d.disc(ax + 38 + i * 2.7, 27 + (y - 27) * Math.sin((i / 6) * Math.PI), 1.3, i % 2 ? 15 : 9);
      }
      rails(d, 31, 0, 8);
      if (u > 0) {
        d.glow(ax + 46, 19, 60, 15 * (1 - ramp(u, 0, 0.2)));
        d.sparks(ax + 46, 19, u, 21, 30, 130, 100, 0.7);
        d.shake(u, 6, 0.3);
      }
      const k = u - 0.2;
      if (k > 0) {
        d.rect(44, 5, 84, 27, 0);
        d.rect(44, 5, 84, 20, 2);
        d.rect(44, 25, 84, 1, 15);
        d.rect(44, 26, 84, 3, 5);
        d.rect(44, 5, 1, 21, 12);
        if (s.dur < 1.5) {
          d.slam(s.caption, 86, 6, STYLE.bold, k);
          d.slam(s.sub, 86, 17, STYLE.small, k - 0.08);
          return;
        }
        const second = k > 0.72;
        d.slam(second ? s.sub : s.caption, 86, 9, STYLE.title, second ? k - 0.72 : k);
        d.shine(s.sub, 86, 9, STYLE.title, ramp(k, 1, 1.3));
      }
    },
  },

  /** The mode starts: the whole train pulls out past you. Given less than its
   * full length, it is already on the move. */
  departure: {
    durS: 2.5,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const slam = 0.14;
      const early = Math.max(0, 2.5 - s.dur);
      const go = Math.max(0, t - 0.5 + early);
      // slips, grips, and is gone
      const gone = go < 0.4 ? 22 * go * go : 3.5 + 17.6 * (go - 0.4) + 190 * (go - 0.4) ** 2;
      const slip = 126 * Math.exp(-go * 3) * go;
      const jolt = t > slam ? 5 * Math.exp(-(t - slam) * 9) * Math.cos((t - slam) * 30) : -3;
      const x = 26 + jolt + gone;
      d.stars(t, 5, 16, 0, 0, 6);
      // the platform lamps of the terminus
      for (let i = 0; i < 4; i++) {
        d.sprite(art("lamp"), 10 + i * 36, 0);
        d.glow(14 + i * 36, 6, 15, 6);
      }
      steam(d, t, x + 62, 2, 8, -44 - gone * 0.3, -5, 8, 13, 1.5);
      coaches(d, art, x, 3, 9);
      engine(d, art, x, 3, slip + gone / 5);
      // cocks open: steam along the platform
      const blow = ramp(t, 0.3, 0.5) * (1 - ramp(t, 1.1, 1.5));
      for (let i = 0; i < 7; i++) {
        const a = frac(t * 2.3 + i / 7);
        puff(d, x + 62 + 34 * a - 12 * (i % 3), 28 - 6 * a * rnd(i), 9 * billow(a) * blow, 14 * (1 - 0.4 * a));
      }
      if (slip > 0.3 && go < 0.5) d.sparks(x + 30, 29, frac(go * 6) / 6, Math.floor(go * 6) * 30, 12, 100, 60, 0.3);
      rails(d, 30, 0, 9);
      d.glow(x, 20, 40, 14 * (t > slam ? 1 - ramp(t, slam, slam + 0.2) : 0));
      d.shake(t - slam, 5, 0.25);
      const u = t - 1.12 + early;
      if (u > 0) {
        d.fade(lerp(1, 0.38, ramp(u, 0, 0.12)));
        award(d, s, u);
      }
    },
  },

  /** DEPARTURE is over: the guard gives the right away, then the total. */
  "departure-over": {
    durS: 2.9,
    enter: "wipe",
    draw(d, s) {
      const { t, art } = s;
      const turn = 1.4;
      if (t >= turn) {
        total(d, s, t - turn);
        return;
      }
      d.stars(t, 5, 26, 0, 0, 7);
      moor(d, art, 14, 10);
      d.rect(0, 23, 128, 9, 2);
      // the last carriage goes away down the line
      const size = 1.06 / (1 + 3.4 * t * t);
      const cx = lerp(112, 78, size);
      const cy = lerp(21.5, 15.5, size);
      d.line(52, 32, 111, 23, 4, 10);
      d.line(100, 32, 113, 23, 4, 10);
      for (let i = 1; i < 7; i++) d.rect(lerp(112, 50, (i / 7) ** 2), 23 + 9 * (i / 7) ** 2, 48 * (i / 7) ** 2, 1, 4, MAX);
      steam(d, t, cx + 6, cy - 16 * size, 8, -34, -6, 9 * size + 1.5, 10);
      d.stamp(art("tail"), cx, cy, size);
      // its two lamps, and the light of the door on the ballast
      for (let side = -1; side <= 1; side += 2) {
        d.disc(cx + side * 11.5 * size, cy + 5 * size, Math.max(0.8, 2.2 * size), 15);
        d.glow(cx + side * 11.5 * size, cy + 5 * size, 5 + 6 * size, 7);
      }
      const wave = WAVE[Math.floor(t * 9) % 4];
      const gx = 2;
      d.glow(gx + 19, wave === 2 ? 5 : wave === 1 ? 17 : 25, 19, 10);
      d.carve(art("guard"), gx, 2, wave);
      d.sprite(art("guard"), gx, 2, wave);
      d.slam(s.caption, 72, 2, STYLE.title, t - 0.45);
      d.shine(s.caption, 72, 2, STYLE.title, ramp(t, 0.9, 1.3));
      d.shake(t - 0.45 - SLAM_S, 2);
    },
  },

  /** TERMINUS, a departure and a snag are all done: one more shot. The train
   * stands in the first light, then the view runs up to its front. */
  "connection-ready": {
    durS: 2.1,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const up = ease.out(ramp(t, 0, 1.8));
      const pan = ease.inOut(ramp(t, 0.42, 0.82));
      d.gradient(0, 10, 128, 22, 0, 6 + 2 * up, MAX);
      d.stars(t, 5, 20, 0, 0, 8);
      dawn(d, lerp(18, 24, pan), 30 - 8 * up, 7, t, 12);
      moor(d, art, 22, 60 + 20 * pan);
      // the words have their own half of the sky
      if (pan > 0) d.rect(46, 0, 82, 32, 5 * pan, SUB);
      const x = lerp(34, -50, pan);
      // it waits, breathing: a slow beat at the chimney, a drift at the wheels
      steam(d, t, x + 62, 4, 7, -12, -12, 8, 13, 0.9);
      engine(d, art, x, 5, 0.6);
      for (let i = 0; i < 5; i++) {
        const a = frac(t * 0.9 + i / 5);
        puff(d, x + 66 + 20 * a, 30 - 3 * a - (i % 2) * 2, 6 * billow(a), 13 * (1 - 0.4 * a));
      }
      d.glow(x + 88, 17, 17 + 2 * Math.sin(t * 8), 9);
      rails(d, 31, 0, 8);
      award(d, s, t - 0.66, 87, 80);
    },
  },

  /** The wizard mode: two headlamps, one platform, and the sun comes up. */
  connection: {
    durS: 2.7,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const meet = 0.72;
      const u = t - meet;
      const k = ease.out(ramp(t, 0, meet));
      const rise = ease.out(ramp(t, meet, meet + 0.7));
      if (u < 0) {
        d.stars(t, 5, 34, 0, 0, 8);
        moor(d, art, 21, 10);
      } else {
        if (u < 0.7) d.gradient(0, 0, 128, 32, 1, 5 * rise, MAX); // the words go over plain dark
        dawn(d, 64, lerp(40, 15, rise), 11, u * 1.4, 15);
        moor(d, art, 21, 10);
      }
      const back = u > 0 ? 3 * Math.exp(-u * 6) * Math.cos(u * 20) : 0;
      const x = lerp(-118, -56, k) - back;
      // each throws its light down the other's line
      if (u < 0) {
        d.beam(x + 88, 16, 0, 0.16, 110, 12, 1, MAX);
        d.beam(128 - x - 88, 16, Math.PI, 0.16, 110, 12, 1, MAX);
      }
      engine(d, art, x, 4, x / 5);
      const s2 = art("engine");
      d.carve(s2, 128 - x - 92, 4, 0, 1, 0, true);
      d.sprite(s2, 128 - x - 92, 4, 0, 0, 0, true);
      rails(d, 30, 0, 10);
      if (u > 0) {
        d.glow(x + 88, 16, 15, 7);
        d.glow(128 - x - 88, 16, 15, 7);
        d.flash(15 * (1 - ramp(u, 0, 0.18)));
        // the mails go across from one to the other
        const q = ramp(u, 0.1, 0.6);
        if (q > 0 && q < 1) d.stamp(art("bag"), lerp(40, 88, q), 22 - 60 * q * (1 - q), 0.75, q * TAU);
        d.shake(u, 5, 0.3);
      } else {
        const m = ramp(t, 0.1, meet);
        for (let i = 0; i < 5; i++) {
          puff(d, x + 60 - i * 9, 1 - (i % 2) * 3, 5 + i, 11 * m);
          puff(d, 128 - x - 60 + i * 9, 1 - (i % 2) * 3, 5 + i, 11 * m);
        }
      }
      const w = u - 0.62;
      if (w > 0) {
        d.fade(lerp(1, 0.42, ramp(w, 0, 0.1)));
        award(d, s, w);
      }
    },
  },

  /** THE CONNECTION is over: the mails go through, by daylight. */
  "connection-over": {
    durS: 3.2,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const turn = 1.6;
      if (t < turn) {
        const up = ease.out(ramp(t, 0, 0.9));
        d.gradient(0, 0, 128, 32, 1, 6);
        dawn(d, 64, lerp(32, 19, up), 11, t, 15);
        moor(d, art, 14, 30);
        d.disc(64, lerp(32, 19, up), 11, 15);
        const gone = t * 10;
        const arch = art("arch");
        for (let i = -1; i < 5; i++) d.sprite(arch, i * 30 - (gone - Math.floor(gone / 30) * 30), 21);
        // the train goes over the viaduct, dark against the sun
        const x = lerp(-4, 118, t / turn);
        for (let i = 1; i < 5; i++) {
          d.rect(x - i * 15, 15, 14, 6, 1);
          d.rect(x - i * 15, 14, 14, 1, 6);
          for (let w = 0; w < 4; w++) d.rect(x - i * 15 + 1 + w * 3, 17, 2, 2, 14);
        }
        steam(d, t, x + 13, 13, 8, -46, -3, 5, 13, 1.2);
        d.limb(x + 2, 18, 3.2, x + 18, 18.5, 2.5, 1);
        d.limb(x + 2, 15.6, 0.6, x + 15, 16.2, 0.6, 8);
        d.disc(x + 21, 18, 1.8, 15);
        d.beam(x + 21, 18, 0, 0.14, 30, 9, 0, MAX);
        d.slam(s.caption, 64, 0, lineFor(s.caption), t - 0.45);
        d.shine(s.caption, 64, 0, lineFor(s.caption), ramp(t, 0.95, 1.45));
        return;
      }
      const u = t - turn;
      post(d, art, u, 30, 34, 7, 40, 0, 110);
      post(d, art, u - 0.15, 98, 34, 7, 90, 0, 110);
      total(d, s, u);
    },
  },

  /** The banking engine puts its shoulder to the ball up the rack. The view
   * climbs with it once the words need the room. */
  incline: {
    durS: 1.7,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      d.stars(t, 5, 24, -2, 2, 7);
      const slope = -0.24;
      const angle = Math.atan(slope);
      // heaves forward with every beat of the exhaust
      const beat = t * 5.5;
      const climbed = 12 * (Math.floor(beat) + ease.out(frac(beat)));
      const x = lerp(6 + climbed, 7 + 1.5 * Math.sin(beat * TAU), ease.inOut(ramp(t, 0.4, 0.66)));
      const gone = Math.floor(6 + climbed - x);
      for (let i = 9; i >= 0; i--) {
        const age = beat - Math.floor(beat) + i;
        const from = x - age * 11;
        puff(d, from + 2, 36 + slope * from - 27 - age * 1.2, 3 + 3 * Math.sqrt(age), 14 - age * 1.3);
      }
      for (let i = 0; i < 128; i++) {
        const y = 36 + slope * i;
        d.rect(i, y, 1, 1, 13);
        d.rect(i, y + 1, 1, 1, (i + gone) % 4 < 2 ? 9 : 2);
        d.rect(i, y + 2, 1, 1, 5);
        if ((i + gone) % 16 < 3) d.rect(i, y + 3, 1, 30, 4);
      }
      const cy = 36 + slope * x - 12.5;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      d.stamp(art("tank"), x, cy, 1, angle);
      for (let i = -1; i <= 1; i++) {
        const q = i * 10 - 1;
        wheel(d, x + cos * q - sin * 8.5, cy + sin * q + cos * 8.5, 3.6, climbed / 3.6);
      }
      const bx = x + 25;
      steelBall(d, bx, 36 + slope * bx - 7, 6.5);
      const puffed = 1 - frac(beat);
      d.glow(x + 10, cy - 14, 16, 6 * puffed);
      if (t > 0.5) {
        d.rect(41, 0, 87, 32, 8 * ramp(t, 0.5, 0.66), SUB);
        award(d, s, t - 0.58, 84, 88);
      }
    },
  },

  /** Kickback: the banker's buffers meet the ball at the last moment. */
  banker: {
    durS: 1.5,
    enter: "wipe",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.4;
      const u = t - hit;
      d.streaks(t, 17, 14, 0, 200, 24, u < 0 ? 8 : 4);
      rails(d, 30, 0, 9);
      const x = u < 0 ? lerp(-44, 22, (t / hit) ** 1.7) : 22 - 5 * (1 - Math.exp(-u * 9));
      const tank = art("tank");
      for (let i = 0; i < 6; i++) puff(d, x - 8 - i * 9 + 30 * clamp01(u), 3 - (i % 2) * 2, 5 + i, 12 - i);
      d.stamp(tank, x, 13.5, 1.35);
      for (let i = -1; i <= 1; i++) wheel(d, x - 1 + i * 13, 25.5, 4.4, x / 4);
      if (u < 0) steelBall(d, 54, 22, 7);
      else {
        // it comes straight out at the glass
        const k = u / 0.34;
        if (k < 1) steelBall(d, lerp(54, 92, k), lerp(22, 12, k), 7 + 46 * k * k * k);
        d.glow(50, 20, 60, 15 * (1 - ramp(u, 0, 0.22)));
        d.sparks(48, 21, u, 33, 30, 150, 80, 0.6);
      }
      const w = u - 0.3;
      if (w > 0) {
        d.fade(lerp(1, 0.5, ramp(w, 0, 0.08)));
        award(d, s, w);
      }
      d.shake(u, 7, 0.3);
    },
  },

  /** The right outlane's way home: round on the turntable, its lamp sweeping
   * the yard. */
  loop: {
    durS: 1.6,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const cx = 23;
      const cy = 15.5;
      const a = loopTurn(t);
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      // the roads of the yard, each lit as the lamp comes round to it
      for (let i = -2; i <= 2; i++) {
        const way = i * 0.3;
        const lit = 6 + 8 * Math.max(0, 1 - Math.abs(a - way) * 2.4);
        for (let side = -3; side <= 3; side += 6)
          d.line(
            cx + Math.cos(way) * 25 - Math.sin(way) * side, cy + Math.sin(way) * 25 + Math.cos(way) * side,
            cx + Math.cos(way) * 112 - Math.sin(way) * side * 2, cy + Math.sin(way) * 112 + Math.cos(way) * side * 2, lit, 2,
          );
      }
      d.beam(cx + cos * 20, cy + sin * 20, a, 0.27, 120, 13, 3, MAX);
      d.disc(cx, cy, 24.5, 12);
      d.disc(cx, cy, 23, 1);
      d.ring(cx, cy, 19, 1, 4);
      // the bridge
      for (let k = -20; k <= 20; k += 4)
        d.line(cx + cos * k - sin * 7, cy + sin * k + cos * 7, cx + cos * k + sin * 7, cy + sin * k - cos * 7, 5);
      for (let side = -1; side <= 1; side += 2)
        d.line(cx - cos * 22 - sin * side * 8, cy - sin * 22 + cos * side * 8, cx + cos * 22 - sin * side * 8, cy + sin * 22 + cos * side * 8, 12);
      d.stamp(art("top"), cx, cy, 1, a);
      // its smoke hangs where the chimney was
      for (let i = 0; i < 6; i++) {
        const age = frac(t * 2.2 + i / 6);
        const was = loopTurn(t - age * 0.45);
        puff(d, cx + Math.cos(was) * 11 - 9 * age, cy + Math.sin(was) * 11 - 3 - 8 * age, 5.5 * billow(age), 13 - 4 * age);
      }
      d.glow(cx + cos * 20, cy + sin * 20, 10, 12);
      award(d, s, t - 0.66, 88, 78);
    },
  },

  /** The full Main Line: through the tunnel and out into the morning. */
  tunnel: {
    durS: 1.7,
    enter: "iris",
    draw(d, s) {
      const { t } = s;
      const out = 0.62;
      const u = t - out;
      if (u < 0) {
        const k = t / out;
        tunnel(d, t * 26, 0.35 + 26 * (1 - k) ** 2.2, 9);
        d.shake(t, 1.5, 3);
        return;
      }
      d.rays(64, 14, 18, t * 1.6, 9 * (1 - 0.35 * ramp(u, 0, 0.3)), 2);
      d.streaks(t, 23, 20, 0, 260, 30, 10 * (1 - ramp(u, 0.2, 0.9)));
      d.streaks(t, 53, 20, Math.PI, 260, 30, 10 * (1 - ramp(u, 0.2, 0.9)));
      d.flash(15 * (1 - ramp(u, 0, 0.22)));
      award(d, s, u - 0.02);
    },
  },

  /** DEPARTURE's jackpots, and then THE CONNECTION's. */
  "express-jackpot": {
    durS: 1.6,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.34;
      const u = t - hit;
      if (u < 0) {
        const k = t / hit;
        const size = 0.25 + 3.4 * k ** 2.6;
        d.rays(64, 16, 16, t * 3, 7 * k, 6);
        for (let i = 0; i < 8; i++) puff(d, 64 + (i - 3.5) * 11 * size, 14 - 17 * size - ((i * 5) % 7) * size, 7 * size, 11);
        d.stamp(art("nose"), 64, 15, size);
        d.glow(64, 16, 20 + 90 * k, 14);
        d.shake(t, 4 * k, 2);
        return;
      }
      bigMoney(d, s, u);
    },
  },

  "branch-jackpot": {
    durS: 1.6,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.4;
      const u = t - hit;
      if (u < 0) {
        // the whole train comes across the points at a slant
        const x = lerp(-60, 210, t / hit);
        d.streaks(t, 29, 24, 0.13, 320, 30, 9);
        for (let i = 4; i >= 0; i--) {
          const cx = x - i * 62;
          if (cx < -60 || cx > 190) continue;
          d.stamp(i ? art("coach") : art("engine"), cx, 16 + (cx - 64) * 0.13, 1.15, 0.13);
        }
        d.beam(x + 46, 20, 0.13, 0.2, 100, 14, 2, MAX);
        d.shake(t, 2.5, 2);
        return;
      }
      // and its lit coaches are still going by behind the money
      const gone = u * 330;
      for (let i = 0; i < 4; i++) {
        const cx = gone - Math.floor(gone / 62) * 62 - 42 + i * 62;
        d.stamp(art("coach"), cx, 16 + (cx - 64) * 0.13, 1.15, 0.13);
      }
      d.fade(0.42);
      d.streaks(t, 29, 14, 0.13, 320, 34, 12);
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      d.marquee(u, 14);
      award(d, s, u - 0.05);
      d.shake(u, 5, 0.25);
    },
  },

  "coupling-jackpot": {
    durS: 1.6,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.3;
      const u = t - hit;
      const van = art("van");
      if (u < 0) {
        const k = (t / hit) ** 1.6;
        d.streaks(t, 29, 12, 0, 220, 20, 6);
        d.sprite(van, lerp(-28, 18, k), 0);
        d.sprite(van, lerp(110, 64, k), 0, 0, 0, 0, true);
        rails(d, 31, 0, 8);
        return;
      }
      // they spring apart, and buffer up to the money again and again
      d.rays(64, 16, 12, u * 2.2, 6, 2);
      d.glow(64, 16, 90, 14 * (1 - ramp(u, 0, 0.3)));
      const beat = Math.max(0, u - 0.34) / 0.36;
      const nudge = u < 0.34 ? 0 : 5 * Math.exp(-frac(beat) * 5);
      const apart = 46 * ease.out(ramp(u, 0, 0.16)) - nudge;
      d.rect(0, 28, 128, 4, 0);
      rails(d, 31, 0, 8);
      d.sprite(van, 18 - apart, 0);
      d.sprite(van, 64 + apart, 0, 0, 0, 0, true);
      if (u > 0.34) {
        d.sparks(64 - apart, 19, frac(beat) * 0.36, 60 + Math.floor(beat) * 40, 12, 80, 70, 0.4);
        d.sparks(64 + apart, 19, frac(beat) * 0.36, 80 + Math.floor(beat) * 40, 12, 80, 70, 0.4);
      }
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      award(d, s, u - 0.05, 64, 88);
      d.shake(u, 5, 0.25);
    },
  },

  "dawn-jackpot": {
    durS: 1.7,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.3;
      const u = t - hit;
      if (u < 0) {
        const k = ease.in(t / hit);
        d.gradient(0, 0, 128, 32, 1, 6);
        dawn(d, 64, lerp(30, 16, k), 8 + 50 * k, t, 15);
        moor(d, art, 21 + 20 * k, 20);
        d.stamp(art("bag"), 64, 16, 0.5 + 2.6 * k, -t * 9);
        return;
      }
      d.gradient(0, 0, 128, 32, 2, 5);
      d.rays(64, 16, 16, t * 0.9, 9, 20);
      d.disc(64, 16, 22 + Math.sin(t * 9), 7);
      post(d, art, u, 20, 30, 8, 140, 0, 120);
      post(d, art, u, 108, 30, 8, 190, 0, 120);
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      d.marquee(t, 14);
      award(d, s, u - 0.05);
      d.shake(u, 5, 0.3);
    },
  },

  // ─────────────── out of the mailbag ───────────────

  /** A picture postcard, and the postmark comes down on it. */
  postcard: {
    durS: 1.6,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const mark = 0.46;
      pigeonholes(d, t * 14, 1);
      const k = ease.out(ramp(t, 0, 0.34));
      const cx = lerp(96, 22, k);
      const cy = lerp(-10, 16, k);
      const a = lerp(5, -0.13, k);
      const size = lerp(0.3, 1.12, k);
      d.limb(cx - 14 * size, cy + 2, 11 * size, cx + 14 * size, cy + 2, 11 * size, 0);
      d.stamp(art("card"), cx, cy, size, a);
      const u = t - mark;
      if (t > mark - 0.1 && u < 0.12) {
        // the hand stamp, in and out
        const h = u < 0 ? lerp(-34, 0, (u + 0.1) / 0.1) : -u * 200;
        d.limb(13, h - 18, 3.5, 13, h + 2, 3.5, 9);
        d.limb(12, h - 18, 1.5, 12, h + 2, 1.5, 15);
        d.disc(13, h + 9, 8.5, 6);
        d.ring(13, h + 9, 8.5, 2, 13);
      }
      if (u > 0) {
        d.ring(13, 10, 8, 1.4, 13);
        d.ring(13, 10, 4.5, 1, 11);
        for (let r = 0; r < 3; r++) for (let q = 0; q < 9; q++) d.plot(21 + q, 7 + r * 3 - q * 0.13 + Math.sin(q * 0.9), 11);
        d.glow(13, 10, 34, 10 * (1 - ramp(u, 0, 0.2)));
        d.shake(u, 4, 0.2);
      }
      d.rect(48, 0, 80, 32, 2 * ramp(t, 0.3, 0.5), SUB);
      award(d, s, t - 0.4, 87, 82);
    },
  },

  /** One hand thumbs letters off a bundle, each into its own pigeonhole. */
  letters: {
    durS: 1.9,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      pigeonholes(d, 4, 1);
      d.rect(0, 0, 43, 32, 0);
      const letter = art("letter");
      for (let i = 0; i < FLICKS; i++) {
        const k = (t - flickAt(i)) / 0.17;
        if (k < 1) continue;
        // it is home: the hole lights up
        const x = holeX(i);
        const y = holeY(i);
        d.rect(x - 7, y - 5, 15, 10, 5);
        d.rect(x - 5, y - 3, 11, 7, 1);
        d.rect(x - 4, y - 2, 9, 5, 13);
        d.line(x - 4, y - 2, x, y + 1, 5, 5, 0);
        d.line(x + 4, y - 2, x, y + 1, 5, 5, 0);
        d.glow(x, y, 15, 12 * (1 - ramp(k, 1, 2.6)));
      }
      const words = ramp(t, 0.74, 0.86);
      if (words > 0) d.rect(43, 0, 85, 32, 8 * words, SUB);
      const next = Math.min(FLICKS, Math.max(0, Math.ceil((t - flickAt(0)) / FLICK_S)));
      // it goes on thumbing, without letting go, once they are all sorted
      const beat = next < FLICKS ? frac((t - flickAt(0)) / FLICK_S) : frac(t * 2.5);
      const push = next > 0 && beat < 0.5;
      d.sprite(art("hand"), push ? 0 : -1, push ? 0 : 1, push ? 1 : 0);
      for (let i = 0; i < FLICKS; i++) {
        const k = (t - flickAt(i)) / 0.17;
        if (k <= 0 || k >= 1) continue;
        const x = lerp(32, holeX(i), k);
        const y = lerp(9, holeY(i), k) - 20 * k * (1 - k);
        const size = lerp(1.35, 0.75, k);
        d.stamp(letter, x, y, size * 1.3, 0, i + k * 4, 0, -15);
        d.stamp(letter, x, y, size, 0, i + k * 4);
      }
      if (words > 0) prize(d, s.caption, s.points, t - 0.78, 85, 84);
    },
  },

  /** The parcel lands on the scales and the needle goes right over. */
  parcel: {
    durS: 1.8,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.28;
      const u = t - hit;
      pigeonholes(d, 40 + t * 5, 0.8);
      d.rect(0, 0, 128, 32, 1, SUB);
      const cx = 105;
      const dip = u > 0 ? 3 * Math.exp(-u * 5) * Math.cos(u * 22) + 1 : 0;
      // the dial under the pan
      d.disc(cx, 32, 13, 0);
      d.disc(cx, 32, 12, 13);
      d.disc(cx, 32, 10.5, 15);
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        d.line(cx + Math.cos(a) * 8, 32 + Math.sin(a) * 8, cx + Math.cos(a) * 10, 32 + Math.sin(a) * 10, 2, 2, 0);
      }
      const needle = Math.PI + Math.PI * (u > 0 ? 0.86 - 0.5 * Math.exp(-u * 4) * Math.cos(u * 14) : 0.06);
      d.line(cx, 31, cx + Math.cos(needle) * 9, 32 + Math.sin(needle) * 9, 0, 0, 0);
      d.line(cx + 1, 31, cx + 1 + Math.cos(needle) * 9, 32 + Math.sin(needle) * 9, 3, 3, 0);
      const y = u < 0 ? lerp(-30, -3, (t / hit) ** 2) : -3 + dip - 5 * Math.abs(Math.sin(u * 14)) * Math.exp(-u * 9);
      d.carve(art("parcel"), cx - 19, y);
      d.sprite(art("parcel"), cx - 19, y);
      d.rect(cx - 21, 19 + dip, 42, 3, 0);
      d.rect(cx - 20, 19 + dip, 40, 1, 15);
      d.rect(cx - 20, 20 + dip, 40, 1, 7);
      if (u > 0) {
        for (let i = 0; i < 8; i++) puff(d, cx + (i < 4 ? -1 : 1) * (18 + 34 * (1 - Math.exp(-u * 5)) * rnd(i)), 18 - 5 * u * rnd(i + 9), 3 * (1 - ramp(u, 0, 0.5)) + 0.4, 9);
        d.glow(cx, 19, 50, 12 * (1 - ramp(u, 0, 0.2)));
        d.shake(u, 5, 0.25);
      }
      award(d, s, u - 0.24, 41, 80);
    },
  },

  /** The strongbox is the one that matters: the door goes and light comes out.
   * `sub`, if there is one, is the bonus that was in there with the money. */
  strongbox: {
    durS: 1.8,
    enter: "blinds",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.5;
      const u = t - hit;
      const safe = art("safe");
      const open = u > 0 ? 1 : 0;
      if (!open) {
        pigeonholes(d, 40, 0.8);
        // something wants out
        const k = ramp(t, 0.1, hit);
        const jolt = (rnd(Math.floor(t * 30)) - 0.5) * 5 * k;
        d.glow(20, 15, 24 + 50 * k, 13 * k);
        d.carve(safe, 1 + jolt, 2);
        d.sprite(safe, 1 + jolt, 2);
        // the seams light up
        d.box(7 + jolt, 6, 24, 18, 15 * k, MAX);
        for (let i = 0; i < 4; i++) d.beam(19 + jolt, 15, -0.9 + i * 0.6 + Math.sin(t * 20 + i) * 0.1, 0.06, 40 + 110 * k, 15 * k, 2 * k, MAX);
        d.shake(t, 2.5 * k, 2);
        return;
      }
      d.rays(19, 15, 16, t * 1.3, 11 - 3 * ramp(u, 0.1, 0.5), 8);
      d.glow(19, 15, 80, 15 * (1 - ramp(u, 0, 0.5)));
      d.carve(safe, 1, 2, 1);
      d.sprite(safe, 1, 2, 1);
      d.glow(19, 15, 20 + 2 * Math.sin(t * 13), 7);
      for (let i = 0; i < 4; i++) d.sparks(19, 14, u - i * 0.18, 300 + i * 40, 18, 120, 90, 0.8);
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      const more = t - 1.62;
      if (s.sub && more > 0) prize(d, s.sub, "", more, 84, 86);
      else award(d, s, u - 0.1, 84, 86);
      d.glow(19, 15, 60, 12 * (s.sub && more > 0 ? 1 - ramp(more, 0, 0.25) : 0));
      d.shake(u, 6, 0.3);
    },
  },

  /** SIGNAL BOX is lit: a lamp goes along the cabin's windows. */
  "box-lit": {
    durS: 1.4,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      d.stars(t, 5, 30, -2, 0, 8);
      moor(d, art, 21, 70);
      const cabin = art("cabin");
      const x = 1;
      const lit = Math.min(6, Math.max(0, Math.ceil((t - 0.2) / 0.07)));
      d.glow(x + 23, 17, 18 + 6 * lit, 1.3 * lit);
      d.carve(cabin, x, 1);
      d.sprite(cabin, x, 1);
      for (let i = 0; i < lit; i++) {
        const wx = x + 5 + i * 6 + (i > 2 ? 1 : 0);
        d.gradient(wx, 14, 5, 7, 15, 12);
        // the levers stand in the light, and one after another they go over
        d.line(wx + 2, 20, wx + (Math.floor(t * 5) % 6 === i ? 4 : 1), 16, 1, 1, 0);
      }
      // their light lies along the rails
      rails(d, 31, 0, 5 + lit);
      d.sparks(x + 23, 15, t - 0.62, 9, 22, 100, 50, 0.6);
      award(d, s, t - 0.5, 88, 78);
    },
  },

  // ─────────────── SIGNAL BOX ───────────────

  "box-game": boxGame,

  /** What the levers were worth: `marks` are the roads set right. */
  "box-done": {
    durS: 1.7,
    enter: "push-down",
    draw(d, s) {
      const { t } = s;
      leverFrame(d, s, t);
      const u = t - 0.62;
      if (u > 0) {
        d.fade(lerp(1, 0.4, ramp(u, 0, 0.1)));
        award(d, s, u);
      }
    },
  },

  /** Every road set: every lever over and what they paid, then `sub`, the
   * wagon that comes with it. */
  "box-clear": {
    durS: 2.2,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const u = t - 0.52;
      if (u < 0) {
        leverFrame(d, s, t);
        return;
      }
      d.rays(64, 16, 16, t * 1.4, 7, 4);
      d.flash(13 * (1 - ramp(u, 0, 0.14)));
      for (let i = 0; i < 5; i++) d.sparks(i % 2 ? 112 : 16, 18, u - i * 0.2, 400 + i * 40, 20, 90, 50, 0.8);
      d.marquee(t, 13);
      const swap = t - s.dur + 0.6;
      if (swap < 0) prize(d, s.caption, s.points, u, 64, 122);
      else prize(d, s.sub, "", swap, 64, 122);
    },
  },

  /** You missed it. The last carriage goes, the platform lamps go out one by
   * one, and the bag is still there. */
  gameover: {
    durS: 2.54,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      const dusk = ramp(t, 0.5, 2.2);
      d.stars(t, 5, 30, 0, 0, 9 - 4 * dusk);
      moor(d, art, 15, 30);
      d.rect(0, 25, 128, 7, 1);
      // the train is leaving, and has left
      const x = 30 + 40 * t + 150 * t * t;
      if (x < 200) {
        coaches(d, art, x + 64, 0, 1);
        d.disc(x - 1, 20, 1.8, 15);
        d.glow(x - 1, 20, 12, 9);
        d.line(x - 30, 20, x - 2, 20, 0, 7);
      }
      d.rect(0, 27, 128, 1, 9 - 5 * dusk);
      d.rect(0, 28, 128, 4, 3 - 2 * dusk);
      const lamp = art("lamp");
      for (let i = 3; i >= 0; i--) {
        const out = 0.55 + (3 - i) * 0.3;
        const on = i === 0 ? 1 - 0.6 * ramp(t, 2.1, 2.4) * (rnd(Math.floor(t * 24)) > 0.4 ? 1 : 0) : t < out ? 1 : 0;
        d.sprite(lamp, 2 + i * 36, -4, 0, 0, on ? 0 : -9);
        d.glow(6 + i * 36, 3, 22, 8 * on);
        if (on) d.beam(6 + i * 36, 3, Math.PI / 2, 0.5, 26, 4 * on, 1);
      }
      d.carve(art("bag"), 13, 3);
      d.stamp(art("bag"), 24, 18, 0.82, 0.08);
      if (t > 0.6) {
        d.rect(42, 0, 86, 32, 5 * ramp(t, 0.6, 0.8), SUB);
        prize(d, s.caption, s.points, t - 0.72, 85, 84);
      }
    },
  },
};

const PLATE_OFF = { ...STYLE.bold, shade: 5 };

/** Letters burst out of the bag as it is taken. */
function post_(d: Dots, art: Art, u: number, x: number, y: number): void {
  post(d, art, u, x, y, 8, 11, 70, 100);
}

/** How far round the turntable is. */
const loopTurn = (t: number): number => -4.3 * (1 - ease.inOut(ramp(t, 0.05, 0.75)));

/** The letters of a bundle: how many, how often, and the hole each is for. */
const FLICKS = 9;
const FLICK_S = 0.075;
const flickAt = (i: number): number => 0.12 + i * FLICK_S;
const holeX = (i: number): number => 52 + ((i * 3) % 5) * 16;
const holeY = (i: number): number => 5 + ((i * 2) % 3) * 11;

const STAMPS = ["M", "A", "I", "L"];

/** The guard lifts his lamp and lowers it. */
const WAVE = [0, 1, 2, 1];

/** One of the four stamps, about its centre: paper with perforated edges. */
function stampAt(d: Dots, cx: number, cy: number, size: number, i: number, on: boolean, t: number): void {
  const w = 28 * size;
  const h = 30 * size;
  const x = cx - w / 2;
  const y = cy - h / 2;
  d.rect(x, y, w, h, on ? 14 : 3);
  for (let k = 0; k < 7; k++) {
    d.rect(x + (k * 4 + 1) * size, y, 2 * size, 1, 0);
    d.rect(x + (k * 4 + 1) * size, y + h - 1, 2 * size, 1, 0);
    d.rect(x, y + (k * 4 + 2) * size, 1, 2 * size, 0);
    d.rect(x + w - 1, y + (k * 4 + 2) * size, 1, 2 * size, 0);
  }
  d.gradient(x + 3 * size, y + 3 * size, w - 6 * size, h - 6 * size, on ? 7 : 1, on ? 3 : 1);
  stampLetter(d, cx, cy, size, i, on ? 15 : 5 + Math.sin(t * 4 + i));
}
function stampLetter(d: Dots, cx: number, cy: number, size: number, i: number, level: number): void {
  d.printZoom(STAMPS[i], cx, cy, STAMP_LETTER, 1.45 * size, level);
}
const STAMP_LETTER = { font: STYLE.title.font, shade: 15 };

/** What a mode was worth, over turning light. */
function total(d: Dots, s: Shot, u: number): void {
  d.rays(64, 16, 14, u, 7 * ramp(u, 0, 0.3), 4);
  d.sparks(64, 20, u - 0.48, 90, 30, 110, 60, 0.8);
  d.flash(15 * (1 - ramp(u, 0, 0.12)));
  d.enter(s.sub, 64, 2, lineFor(s.sub), u, "fly", 0.012);
  const big = numberFor(s.points);
  const y = 13 + Math.floor((16 - big.font.h) / 2);
  d.slam(s.points, 64, y, big, u - 0.35);
  d.shine(s.points, 64, y, big, ramp(u, 0.75, 1.25));
  d.shake(u - 0.48, 4);
}

/** The second beat of the Express jackpot: light, bulbs, sparks, and the money. */
function bigMoney(d: Dots, s: Shot, u: number): void {
  d.rays(64, 16, 12, u * 2.2, 9, 2);
  d.glow(64, 16, 90, 14 * (1 - ramp(u, 0, 0.3)));
  for (let i = 0; i < 5; i++) d.sparks(i % 2 ? 112 : 16, 20, u - 0.1 - i * 0.2, i * 60, 20, 90, 50, 0.8);
  d.flash(15 * (1 - ramp(u, 0, 0.16)));
  d.marquee(u, 14);
  award(d, s, u - 0.05);
  d.shake(u, 5, 0.25);
}

const book: SceneBook = {
  scenes,
  /** The dark country going by: moor, wires, the moon, and now and then the
   * lights of another train. DEPARTURE rushes; THE CONNECTION brings the day. */
  ambient(d, t, _art, mode) {
    if (mode === "CONNECTION") {
      d.rays(114, 30, 18, t * 0.25, 4, 12);
      d.glow(114, 32, 46, 4);
      return;
    }
    if (mode) {
      // the coaches going by, close to
      const gone = t * 90;
      for (let i = 0; i < 12; i++) {
        const x = i * 13 - (gone - Math.floor(gone / 13) * 13);
        const pane = i + Math.floor(gone / 13);
        if (pane % 6 === 5) d.rect(x + 5, 3, 1, 19, 1);
        else d.rect(x, 7, 9, 9, rnd(pane) < 0.2 ? 2 : 4);
      }
      d.rect(0, 3, 128, 1, 3);
      d.rect(0, 19, 128, 1, 4);
      return;
    }
    d.stars(t, 5, 20, -1, 0, 4);
    d.glow(113, 7, 15, 2);
    d.disc(113, 7, 5.5, 4);
    wires(d, t * 16, 1, 3, 64);
    // the moor in moonlight
    for (let x = 0; x < 128; x++) {
      const at = x + t * 3;
      const y = Math.round(16.5 + 2 * Math.sin(at * 0.049) + 1.4 * Math.sin(at * 0.117 + 1));
      d.rect(x, y, 1, 32 - y, 2);
      d.rect(x, y, 1, 1, 4);
    }
    // another train, far off, dark but for its windows
    d.rect(0, 23, 128, 1, 3);
    const far = ((t * 26) % 380) - 20;
    if (far > 250) return;
    for (let i = 0; i < 4; i++) d.disc(far + 7 - i * 5 - 3 * frac(t), 16 - i * 0.8, 1.6 + i * 0.5, 3);
    d.rect(far, 20, 11, 3, 0);
    d.rect(far + 7, 18, 2, 2, 0);
    d.rect(far + 11, 21, 1, 1, 4);
    for (let i = 1; i < 7; i++) {
      d.rect(far - i * 17, 19, 16, 4, 0);
      for (let k = 0; k < 4; k++) d.rect(far - i * 17 + 1 + k * 4, 20, 2, 2, 4);
    }
  },
  attract: [
    ["exchange", { caption: "ON THE FLY", value: 4000, loopS: 2.4 }],
    ["tunnel", { caption: "EXPRESS RUN", value: 3000, loopS: 2.2 }],
    ["departure", { caption: "DEPARTURE", sub: "ALL SCORES ×2", loopS: 2.8 }],
    ["connection", { caption: "THE CONNECTION", sub: "ALL SCORES ×2", loopS: 3 }],
  ],
};
export default book;
