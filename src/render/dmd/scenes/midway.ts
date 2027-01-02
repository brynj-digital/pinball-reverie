import rules from "../../../../design/tables/midway/rules.json";
import type { BellState } from "../../../game/midway";
import { fmtScore, type SceneBook, type SceneDef, type Shot } from "../book";
import {
  ADD, CLEAR, DMD_COLS, MAX, SLAM_S, STYLE, clamp01, ease, fit, lerp, lineFor, numberFor, ramp, rnd, titleFor,
  type Dots, type Sprite, type TextStyle,
} from "../Dots";
import { award, firework, prize, steelBall } from "../shared";

/**
 * Midnight Midway on the display: the rides, their prizes, and the fireworks
 * over them. Sprites are in design/dmd-scenes/midway.svg. Crowds are black
 * against the lights; only people on a ride, or just off one, have faces.
 */

const TAU = Math.PI * 2;

// ─────────────── the furniture ───────────────

/** Which way each dot lies from a centre, in turns, for a quarter of the
 * compass: the wheel is painted dot by dot, and an arctangent each is dear. */
const QUARTER = Float32Array.from({ length: 4096 }, (_, i) => Math.atan2(i >> 6, i & 63) / TAU);

/**
 * The big wheel, as it is painted on the table: wedges light and dark, a rim
 * of bulbs, and cabins that hang level whatever the wheel does.
 */
function bigWheel(d: Dots, cx: number, cy: number, r: number, turn: number, level = 15, t = 0, cabins = 10): void {
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const y1 = Math.min(31, Math.ceil(oy + r));
  const x1 = Math.min(127, Math.ceil(ox + r));
  const spin = turn / TAU;
  for (let y = Math.max(0, Math.floor(oy - r)); y <= y1; y++)
    for (let x = Math.max(0, Math.floor(ox - r)); x <= x1; x++) {
      const dx = x - ox;
      const dy = y - oy;
      const q = Math.sqrt(dx * dx + dy * dy) / r;
      if (q > 1) continue;
      let a = QUARTER[(Math.min(63, Math.abs(dy)) << 6) | Math.min(63, Math.abs(dx))];
      if (dx < 0) a = 0.5 - a;
      if (dy < 0) a = 1 - a;
      const wedge = (a - spin + 4) * 16;
      const part = wedge - Math.floor(wedge);
      let v: number;
      if (q > 0.93) v = 0.75;
      else if (q > 0.82) v = 0.12;
      else if (q < 0.2) v = q < 0.1 ? 1 : 0.55;
      else if (part * q * r * 0.39 < 0.8) v = 0.85;
      else v = Math.floor(wedge) % 2 ? 0.42 - 0.2 * q : 0.16;
      // lit from the top left
      d.plot(x, y, level * v * (1 - 0.3 * clamp01((dx + dy) / (2 * r))));
    }
  const bulbs = Math.max(12, Math.round(r * 1.1)) & ~1;
  const beat = Math.floor(t * 8);
  for (let i = 0; i < bulbs; i++) {
    const a = turn + (i / bulbs) * TAU;
    d.plot(cx + Math.cos(a) * r * 0.88, cy + Math.sin(a) * r * 0.88, (i + beat) % 2 ? level : level * 0.55, MAX);
  }
  const size = Math.max(1, Math.round(r / 9));
  for (let i = 0; i < cabins; i++) {
    const a = turn + ((i + 0.5) / cabins) * TAU;
    cabin(d, cx + Math.cos(a) * (r + size), cy + Math.sin(a) * (r + size), size, level);
  }
}

/** A cabin far enough away to be a few dots. */
function cabin(d: Dots, x: number, y: number, size: number, level: number): void {
  d.rect(x - size - 1, y - size - 1, size * 2 + 3, size * 2 + 3, 0);
  d.rect(x - size, y - size, size * 2 + 1, size, level * 0.95);
  d.rect(x - size, y, size * 2 + 1, 1, level * 0.15);
  d.rect(x - size, y + 1, size * 2 + 1, size, level * 0.6);
}

/** The fair along the horizon, its bulbs lit as far across as `lit`. */
function fairground(d: Dots, art: Shot["art"], y: number, t: number, lit = 128, dark = 0): void {
  d.sprite(art("fair"), 0, y, 0, 0, -dark);
  if (lit <= 0) return;
  const lamps = art("lamps");
  const src = lamps.frames[Math.floor(t * 5) % lamps.frames.length];
  const oy = Math.round(y);
  for (let r = Math.max(0, -oy); r < lamps.h && r + oy < 32; r++)
    for (let x = 0; x < Math.min(128, lit); x++) {
      const v = src[r * lamps.w + x];
      if (v) d.plot(x, r + oy, v - dark, MAX);
    }
}

/** A sprite squeezed into a box `w` by `h` dots: a door on its hinge, a bear
 * landing on its seat. */
function squash(d: Dots, s: Sprite, x: number, y: number, w: number, h: number, frame = 0, flip = false): void {
  if (w < 1 || h < 1 || !s.w) return;
  const src = s.frames[frame % s.frames.length];
  for (let r = 0; r < h; r++) {
    const row = Math.min(s.h - 1, Math.floor(((r + 0.5) * s.h) / h)) * s.w;
    for (let c = 0; c < w; c++) {
      const from = Math.min(s.w - 1, Math.floor(((c + 0.5) * s.w) / w));
      const v = src[row + (flip ? s.w - 1 - from : from)];
      if (v !== CLEAR) d.plot(x + c, y + r, v);
    }
  }
}

/** Holds the picture down between two columns, where the words go. Either side
 * of them it keeps all its light. */
function hush(d: Dots, from: number, to: number, cap = 5, soft = 10): void {
  const { grid } = d;
  const end = Math.min(DMD_COLS, to + soft);
  for (let x = Math.max(0, Math.round(from - soft)); x < end; x++) {
    const most = Math.floor(cap + ((15 - cap) * Math.max(0, from - x, x - to)) / soft);
    for (let i = x; i < grid.length; i += DMD_COLS) if (grid[i] > most) grid[i] = most;
  }
}

/** One lamp out of focus: a flat disc, brighter at the rim. */
function lamp(d: Dots, cx: number, cy: number, r: number, level: number): void {
  const inner = (r - 1) * (r - 1);
  for (let y = Math.ceil(cy - r); y <= cy + r; y++)
    for (let x = Math.ceil(cx - r); x <= cx + r; x++) {
      const q = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (q <= r * r) d.plot(x, y, q > inner ? level : level * 0.6, MAX);
    }
}

/** The fair out of focus: lamps drifting behind everything, some going down as
 * others come up. */
function bokeh(d: Dots, t: number, seed: number, n: number, level: number, drift = 6): void {
  for (let i = 0; i < n; i++) {
    const r = 2.6 + rnd(seed + i * 4) * 3.8;
    const at = (rnd(seed + i * 4 + 1) + i) * (148 / n) + t * drift * r * 0.25;
    const beat = 0.5 + 0.5 * Math.sin(t * (2.5 + rnd(seed + i * 4 + 3) * 3) + i * 2.1);
    lamp(d, at - Math.floor(at / 148) * 148 - 10, rnd(seed + i * 4 + 2) * 32, r, level * (0.35 + 0.65 * beat));
  }
}

/** One bulb in focus. */
function bulb(d: Dots, x: number, y: number, level: number): void {
  d.plot(x, y, level, MAX);
  if (level < 11) return;
  d.plot(x - 1, y, level * 0.45, MAX);
  d.plot(x + 1, y, level * 0.45, MAX);
  d.plot(x, y - 1, level * 0.45, MAX);
  d.plot(x, y + 1, level * 0.45, MAX);
}

/** Bulbs on a wire slung between two points, swaying, the light running along
 * it. `lit` is how much of it is on, from its first end. */
function swag(d: Dots, x0: number, y0: number, x1: number, y1: number, sag: number, t: number, level = 15, lit = 1): void {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 5));
  const beat = Math.floor(t * 9);
  const hang = sag * (1 + 0.14 * Math.sin(t * 3.1 + x0));
  let px = x0;
  let py = y0;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = lerp(x0, x1, u) + Math.sin(t * 2.3 + y0) * u * (1 - u) * 3;
    const y = lerp(y0, y1, u) + hang * 4 * u * (1 - u);
    if (i) d.line(px, py, x, y, level * 0.25);
    if (u <= lit) bulb(d, x, y, (i + beat) % 3 ? level * 0.5 : level);
    px = x;
    py = y;
  }
}

/** Under the striped canvas, looking up at the king pole over `cx`. */
function bigTop(d: Dots, cx: number, t: number, light: number, dark: number, from = 0): void {
  for (let y = 0; y < 32; y++) {
    const sway = 200 - (cx * 5.5) / (y + 10) + 0.3 * Math.sin(t * 2.2 + y * 0.13);
    const per = 5.5 / (y + 10);
    for (let x = Math.max(0, Math.round(from)); x < DMD_COLS; x++) {
      const a = x * per + sway;
      const stripe = Math.floor(a);
      d.plot(x, y, (stripe & 1 ? light : dark) * (1.15 - 0.45 * (a - stripe)));
    }
  }
}

/** Arches of bulbs over the way in, rushing past us on both sides. */
function arches(d: Dots, cx: number, cy: number, t: number, level: number): void {
  const beat = Math.floor(t * 12);
  for (let i = 0; i < 6; i++) {
    const at = i / 6 + t;
    const k = at - Math.floor(at);
    const z = k ** 2.4;
    const rx = 5 + z * 96;
    const ry = 4 + z * 44;
    const v = level * Math.min(1, 0.25 + k);
    for (let j = 0; j <= 20; j++) {
      const a = ((j / 20) * 1.5 - 0.25) * Math.PI;
      const x = cx + Math.cos(a) * rx;
      const y = cy - Math.sin(a) * ry;
      const on = (j + i + beat) % 2 ? v : v * 0.45;
      if (z > 0.3) lamp(d, x, y, 0.9 + z * 1.6, on);
      else if (z > 0.06) bulb(d, x, y, on);
      else d.plot(x, y, on, MAX);
    }
  }
}

/** Everyone at the barrier, arms going up in turn. */
function crowd(d: Dots, art: Shot["art"], y: number, t: number, x = 0): void {
  const beat = t * 4.5;
  d.sprite(art("crowd"), x, y - Math.abs(Math.sin(beat * Math.PI)) * 1.6, Math.floor(beat));
}

/** An arrow of bulbs with its point at (x, y), the light running to the tip. */
function arrowSign(d: Dots, x: number, y: number, t: number): void {
  const run = Math.floor(t * 14);
  for (let i = 0; i < 10; i++) bulb(d, x + i * 2, y, (i + run) % 4 < 2 ? 15 : 5);
  for (let i = 1; i < 4; i++) {
    const v = (i + run) % 4 < 2 ? 15 : 5;
    bulb(d, x + i * 2, y - i * 2, v);
    bulb(d, x + i * 2, y + i * 2, v);
  }
}

/** Three little stars going round a head. */
function dizzy(d: Dots, x: number, y: number, t: number): void {
  for (let i = 0; i < 3; i++) {
    const a = t * 7 + (i / 3) * TAU;
    bulb(d, x + Math.cos(a) * 7, y + Math.sin(a) * 2, Math.sin(a) > -0.3 ? 15 : 7);
  }
}

/** Lines racing outwards from a point: we are going very fast. */
function rush(d: Dots, cx: number, cy: number, t: number, n: number, level: number, hole = 8): void {
  if (level <= 0) return;
  for (let i = 0; i < n; i++) {
    const a = i * 2.399;
    const at = t * (1.3 + rnd(i) * 0.9) + rnd(i + 50);
    const k = at - Math.floor(at);
    const r = hole + k * k * 84;
    const len = 2 + k * 16;
    d.line(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.62, cx + Math.cos(a) * (r + len), cy + Math.sin(a) * (r + len) * 0.62, level * k * 0.2, level * k);
  }
}

/** The track as the front car sees it: rails from a far point (fx, fy) to the
 * foot of the panel, ties rushing towards us. */
function track(d: Dots, fx: number, fy: number, nx: number, wide: number, t: number, level: number): void {
  for (let i = 0; i < 9; i++) {
    const at = i / 9 + t * 1.7;
    const k = (at - Math.floor(at)) ** 2.4;
    const y = lerp(fy, 42, k);
    const x = lerp(fx, nx, k);
    d.rect(x - wide * k * 1.12, y, wide * k * 2.24 + 1, 1 + k * 3, level * (0.25 + 0.45 * k));
  }
  for (let side = -1; side <= 1; side += 2) {
    d.limb(fx, fy, 0.3, nx + side * wide, 42, 2.6, level);
    d.line(fx, fy, nx + side * wide - 1, 42, level * 0.6, Math.min(15, level * 1.35));
  }
}

/** A star of bulbs, points up, as on the cars and the stamp. */
function star(d: Dots, cx: number, cy: number, r: number, turn: number, level: number): void {
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * TAU - Math.PI / 2;
    const b = a + TAU / 10;
    const c = a - TAU / 10;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    d.limb(cx, cy, r * 0.42, px, py, 0.2, level, MAX);
    d.line(cx + Math.cos(b) * r * 0.42, cy + Math.sin(b) * r * 0.42, px, py, level, level);
    d.line(cx + Math.cos(c) * r * 0.42, cy + Math.sin(c) * r * 0.42, px, py, level, level);
  }
}

/** Paper falling through the light. */
function confetti(d: Dots, t: number, seed: number, n: number, level = 12): void {
  if (t <= 0) return;
  for (let i = 0; i < n; i++) {
    const y = ((rnd(seed + i * 3) * 50 + t * (22 + rnd(seed + i * 3 + 1) * 26)) % 50) - 14;
    if (y > t * 90 - 14) continue;
    const x = rnd(seed + i * 3 + 2) * 128 + Math.sin(t * 5 + i) * 3;
    const flat = Math.sin(t * 11 + i * 2);
    if (flat > 0) d.rect(x, y, 2, 1, level * (0.4 + 0.6 * flat));
    else d.plot(x, y, level * 0.5);
  }
}

/** The numerals are worked out once for each number, not once a picture. */
let costed = -1;
let price = "";
function money(n: number): string {
  if (n !== costed) {
    costed = n;
    price = fmtScore(n);
  }
  return price;
}

/** A caption at its first space, for the scenes that stack it in two lines. */
let whole = "";
let head = "";
let tail = "";
function halves(caption: string): void {
  if (caption === whole) return;
  whole = caption;
  const gap = caption.indexOf(" ");
  head = gap < 0 ? caption : caption.slice(0, gap);
  tail = gap < 0 ? "" : caption.slice(gap + 1);
}

// ─────────────── the high striker ───────────────

/** The tower standing up, `w` dots half across, its rungs running down past us
 * at `run` dots. */
function tower(d: Dots, x: number, top: number, w: number, run: number, level: number): void {
  for (let y = Math.max(0, Math.floor(top)); y < 32; y++) {
    const at = (((y - run) % 8) + 8) % 8;
    d.rect(x - w, y, w * 2 + 1, 1, at < 1.5 ? level * 0.62 : level * 0.2);
    d.rect(x - w, y, 2, 1, level);
    d.rect(x + w - 1, y, 2, 1, level * 0.6);
    if (at >= 4 && at < 5) {
      d.plot(x - w - 2, y, 15);
      d.plot(x + w + 2, y, 15);
    }
  }
}

/** The steel puck that runs up it. */
function puck(d: Dots, x: number, y: number, w: number): void {
  d.rect(x - w - 1, y - 2.5, w * 2 + 3, 6, 0);
  d.rect(x - w, y - 1.5, w * 2 + 1, 4, 11);
  d.rect(x - w, y - 1.5, w * 2 + 1, 1, 15);
  d.rect(x - w, y + 1.5, w * 2 + 1, 1, 5);
}

/** A swing that did not ring: the visitor, the tower, those who were watching,
 * and how far it got. */
function shortSwing(d: Dots, s: Shot, top: number): void {
  const { t, art } = s;
  const hit = 0.16;
  const u = t - hit;
  const x = 41;
  bokeh(d, t, 220, 12, 8);
  fairground(d, art, 10, t, 128, 1);
  d.glow(16, 18, 30, 8);
  hush(d, 58, 128, 5, 8);
  crowd(d, art, 20, t, 50);
  hush(d, 58, 128, 6, 8);
  tower(d, x, 4, 5, 0, 10);
  // the bell waits up there, unrung
  d.rect(x - 6, 0, 13, 6, 0);
  d.stamp(art("bell"), x, 3, 0.42);
  // the STRONG mark, so the miss can be measured
  d.rect(x - 5, 11, 11, 1, 15);
  const k = u / 0.75;
  const rise = u < 0 ? 0 : k < 1 ? 4 * k * (1 - k) : 0;
  const hop = k > 1 ? Math.abs(Math.sin((k - 1) * 9)) * 4 * Math.exp(-(k - 1) * 2.4) : 0;
  const y = lerp(27, top, rise) - hop;
  if (u > 0 && k < 0.5) for (let i = 1; i < 7; i++) d.rect(x - 2, y + i * 2, 5, 1, 12 - i * 1.6, MAX);
  puck(d, x, y, 5);
  d.rect(x - 9, 30, 19, 2, 12);
  const pose = u < -0.05 ? 0 : u < 0 ? 1 : u < 0.62 ? 2 : 3;
  const jolt = u > 0 ? Math.exp(-u * 14) * 2 : 0;
  d.carve(art("swinger"), 3, jolt, pose);
  d.sprite(art("swinger"), 3, jolt, pose);
  d.glow(x - 6, 28, 22, 15 * (1 - ramp(u, 0, 0.15)) * (u > 0 ? 1 : 0));
  d.sparks(x - 6, 27, u, 60, 14, 55, 90, 0.45);
  d.shake(u, 2, 0.15);
}

// ─────────────── the video mode ───────────────

/**
 * RING THE BELL is the tower seen from beside the bell, lying across the
 * panel: the puck comes at us. These turn the rules' power (0 to 1) into a
 * column, stretched towards the bell where the swings are judged.
 */
const PAD_X = 8;
const BELL_X = 101;
const DEPTH = 1.6;
const columnOf = (power: number): number => PAD_X + (BELL_X - PAD_X) * power ** DEPTH;
const POWER_AT = Float32Array.from({ length: 128 }, (_, x) => clamp01((x - PAD_X) / (BELL_X - PAD_X)) ** (1 / DEPTH));
const halfAt = (x: number): number => lerp(3.6, 12.4, (x - PAD_X) / (BELL_X - PAD_X));
const MID = 15;
/** Seconds a verdict stays up: the next swing is already live beneath it. */
const VERDICT_S = 0.75;
const VERDICTS = ["TOO LATE", "FAIR", "STRONG", "DING!"];
/** For a swing taken before the puck had moved. */
const EARLY = "TOO SOON";
const TIERS = ["MISSED", "FAIR", "STRONG", "DING!"];
const SWINGS = ["SWING 1", "SWING 2", "SWING 3", "SWING 4", "SWING 5"];
const PAINTED: TextStyle = { font: STYLE.tiny.font, shade: 1 };
const PAINTED_LOW: TextStyle = { font: STYLE.tiny.font, shade: 9 };
const INSTRUCTIONS = [STYLE.bold, STYLE.small, STYLE.tiny];

/** The tower lying down, its three stretches painted as the rules judge them. */
function lyingTower(d: Dots, g: BellState, on: boolean, t: number): void {
  const beat = 0.5 + 0.5 * Math.sin(t * 40);
  for (let x = PAD_X; x < BELL_X; x++) {
    const p = POWER_AT[x];
    const h = halfAt(x);
    const ding = p >= g.ding;
    const level = ding ? (on ? 13 + 2 * beat : 9) : p >= g.strong ? 5 : 2;
    d.gradient(x, MID - h, 1, h * 2, level + 1.5, level - 1);
    d.plot(x, MID - h, 13);
    d.plot(x, MID - h + 1, 6);
    d.plot(x, MID + h, 9);
  }
  d.rect(columnOf(g.strong), MID - halfAt(columnOf(g.strong)), 1, halfAt(columnOf(g.strong)) * 2, 12);
  d.rect(columnOf(g.ding), MID - halfAt(columnOf(g.ding)), 2, halfAt(columnOf(g.ding)) * 2, 15);
  for (let i = 0; i < 12; i++) {
    const x = columnOf(Math.sqrt((i + 0.5) / 12));
    const lit = (i + Math.floor(t * 9)) % 3 === 0 ? 15 : 7;
    d.plot(x, MID - halfAt(x) - 1, lit);
    d.plot(x, MID + halfAt(x) + 1, lit);
  }
  d.print("FAIR", 21, 13, PAINTED_LOW);
  d.print("STRONG", 54, 13, PAINTED_LOW);
  d.print("DING", 86, 13, PAINTED);
}

/** The bell on its side, its mouth to the puck. `ring` is how hard it is
 * ringing. */
function sideBell(d: Dots, art: Shot["art"], ring: number, t: number): void {
  d.stamp(art("bell"), 115 + ring * 3, MID + 0.5, 1, Math.PI / 2 + ring * 0.3 * Math.sin(t * 34));
}

/** How a swing went, as a bar: how high, out of the bell. */
function gauge(d: Dots, x: number, result: number | null, now: boolean): void {
  d.rect(x - 1, 22, 9, 10, 0);
  d.box(x, 23, 7, 9, now ? 14 : 5);
  if (result === null) return;
  if (!result) {
    d.line(x + 2, 25, x + 4, 29, 9);
    d.line(x + 4, 25, x + 2, 29, 9);
    return;
  }
  const h = result > 2 ? 7 : result > 1 ? 5 : 2;
  d.rect(x + 1, 31 - h, 5, h, result > 2 ? 15 : 9);
}

/** The camera rolls: the tower stands beside the words, then lies down across
 * the panel with the bell nearest to us. */
function rollIn(d: Dots, art: Shot["art"], k: number): void {
  const a = lerp(-Math.PI / 2, 0, k);
  const bx = lerp(114, PAD_X, k);
  const by = lerp(36, MID, k);
  const len = lerp(28, BELL_X - PAD_X, k);
  const tx = bx + Math.cos(a) * len;
  const ty = by + Math.sin(a) * len;
  const r0 = lerp(6, 3.6, k);
  const r1 = lerp(6, 12.4, k);
  const nx = -Math.sin(a);
  const ny = Math.cos(a);
  d.limb(bx, by, r0, tx, ty, r1, 4);
  d.line(bx - nx * r0, by - ny * r0, tx - nx * r1, ty - ny * r1, 13);
  d.line(bx + nx * r0, by + ny * r0, tx + nx * r1, ty + ny * r1, 9);
  for (let i = 1; i < 8; i++) {
    const u = (i / 8) ** DEPTH;
    const r = lerp(r0, r1, u);
    const x = lerp(bx, tx, u);
    const y = lerp(by, ty, u);
    d.line(x - nx * r, y - ny * r, x + nx * r, y + ny * r, i > 6 ? 15 : 7);
  }
  d.stamp(art("bell"), tx + Math.cos(a) * lerp(4, 14, k), ty + Math.sin(a) * lerp(4, 14, k), lerp(0.62, 1, k), a + Math.PI / 2);
}

/** All three are taken: what each one did, until the rules close the mode. */
function tally(d: Dots, art: Shot["art"], g: BellState, u: number): void {
  let paid = 0;
  let shown = 0;
  let landed = 0;
  for (let i = 0; i < g.results.length; i++) if (g.results[i] === 3) landed++;
  if (landed) for (let i = 0; i < 8; i++) firework(d, u - 1.1 - i * 0.8, 12 + ((i * 47) % 104), 7 + ((i * 5) % 8), 700 + i * 60);
  else d.stars(u, 9, 26, -4, 0, 6);
  bokeh(d, u, 430, 11, 8);
  hush(d, 2, 126, 6, 2);
  for (let i = 0; i < 2; i++) {
    const hop = landed ? Math.abs(Math.sin(u * 7 + i * 1.3)) * 4 : 0;
    d.sprite(art("kid"), 73 + i * 27, 23 - hop, landed && hop > 1.5 ? 1 : 0);
  }
  for (let i = 0; i < g.results.length; i++) {
    const k = u - 0.15 - i * 0.35;
    if (k < 0) continue;
    const tier = g.results[i] ?? 0;
    const x = 13 + i * 24;
    const drop = -26 * (1 - ease.bounce(ramp(k, 0, 0.3)));
    const swing = tier === 3 ? 0.42 * Math.sin(u * 11 + i) : tier === 2 ? 0.16 * Math.sin(u * 6 + i) : 0;
    d.disc(x, 11 + drop, 13, 0);
    if (tier === 3) {
      d.glow(x, 11, 17, 6, ADD);
      d.ring(x, 12, 12 + ((u * 26 + i * 5) % 16), 1.5, 9 * (1 - ((u * 26 + i * 5) % 16) / 16), MAX);
    }
    d.stamp(art("bell"), x + swing * 9, 11 + drop, 0.72, swing, 0, 0, tier === 3 ? 0 : tier === 2 ? -4 : -8);
    if (k > 0.3) d.printC(TIERS[tier], x, 24, tier === 3 ? STYLE.tiny : STYLE.tinyDim);
    if (k > 0.3) {
      paid += g.paid[i];
      shown = i;
    }
  }
  if (!paid) return;
  const text = money(paid);
  const size = numberFor(text, 50);
  d.slam(text, 101, Math.round(11 - size.font.h / 2), size, u - 0.45 - shown * 0.35);
}

const bellGame: SceneDef = {
  durS: 10,
  enter: "flash",
  fps: 60, // the player is timing a swing by it
  draw(d, s) {
    const g = s.live as BellState | undefined;
    if (!g) return;
    const { art } = s;
    let judged = 0;
    while (judged < g.results.length && g.results[judged] !== null) judged++;
    const since = judged ? g.t - g.moments[judged - 1] : 99;
    const done = judged === g.results.length;
    if (done && since > 1) {
      tally(d, art, g, since - 1);
      return;
    }
    const roll = ease.inOut(ramp(g.t, 0.55, 1));
    const early = judged > 0 && g.moments[judged - 1] < g.lead;
    d.stars(s.t, 3, 24, -6, 0, 5);
    if (roll < 1) {
      // everyone is watching
      const stay = 1 - roll;
      bokeh(d, s.t, 380, 13, 9 * stay);
      swag(d, -4, 0, 52, 0, 4, s.t, 15 * stay);
      swag(d, 52, 0, 104, 0, 4, s.t, 15 * stay);
      crowd(d, art, lerp(20, 36, roll), s.t);
      hush(d, 2, 99, 6, 4);
      rollIn(d, art, roll);
      if (early && since < VERDICT_S) {
        d.slam(EARLY, 51, 4, titleFor(EARLY, 100), since);
        d.slam(money(g.paid[judged - 1]), 51, 19, STYLE.points, since - 0.1);
        d.shake(since - SLAM_S, 4);
      } else if (roll < 0.3) {
        d.slam(s.caption, 51, 7, titleFor(s.caption, 100), s.t);
        d.shake(s.t - SLAM_S, 3);
      }
      for (let i = 0; i < judged; i++) gauge(d, 101 + i * 9, g.results[i], false);
      return;
    }
    const tier = judged ? (g.results[judged - 1] ?? 0) : 0;
    const on = g.power >= g.ding && !done;
    const ring = tier === 3 && since < 0.9 ? 1 - since / 0.9 : 0;
    lyingTower(d, g, on, s.t);
    if (on) d.glow(106, MID, 34, 9);
    // where the last swing got to, burnt into the tower for a moment
    if (since < VERDICT_S && tier) {
      const x = columnOf(g.heights[judged - 1]);
      const k = 1 - since / VERDICT_S;
      d.ring(x, MID, 4 + since * 70, 2, 13 * k, MAX);
      d.rect(x - 1, MID - halfAt(x) - 2, 3, halfAt(x) * 2 + 5, 15 * k, MAX);
    }
    // the puck, as wide as the tower where it is, with its wake
    const px = columnOf(g.power);
    const ph = halfAt(px) * 0.82;
    for (let i = 1; i < 9; i++) {
      const back = columnOf(clamp01(g.power - g.speed * i * 0.007));
      d.rect(back, MID - halfAt(back) * 0.6, 1, halfAt(back) * 1.2, 11 - i, MAX);
    }
    d.limb(px, MID - ph, 2.6 + ph * 0.14, px, MID + ph, 2.6 + ph * 0.14, 0);
    d.limb(px, MID - ph, 1.3 + ph * 0.14, px, MID + ph, 1.3 + ph * 0.14, 12);
    d.rect(px, MID - ph, 1, ph * 2 + 1, 15);
    sideBell(d, art, ring, s.t);
    if (ring) {
      d.sparks(101, MID, since, 11, 30, 120, 40, 0.8);
      d.flash(13 * (1 - ramp(since, 0, 0.1)));
    }
    // the hammer, down at the pad, each time a swing is taken
    if (tier && since < 0.35) {
      d.stamp(art("mallet"), 5, 9 + 5 * ramp(since, 0, 0.05), 0.55, -0.5 + 1.1 * ramp(since, 0, 0.05));
      d.glow(8, MID, 16, 14 * (1 - since / 0.35));
    }
    // the two corners the tower leaves free: what to do, and how it went
    const verdict = early ? EARLY : VERDICTS[tier];
    if (since < VERDICT_S) d.print(verdict, 1, 0, fit(verdict, 48, INSTRUCTIONS));
    else if (on) d.print("NOW!", 1, 0, STYLE.hot);
    else if (!done) d.print(SWINGS[judged], 1, 1, STYLE.tiny);
    if (since < VERDICT_S && tier) {
      const text = money(g.paid[judged - 1]);
      d.slam(text, 1 + 21, 23, fit(text, 42, INSTRUCTIONS), since);
    } else for (let i = 0; i < g.results.length; i++) gauge(d, 2 + i * 10, g.results[i], i === judged);
    // the fuse: when it is gone, so is the swing
    const due = g.lead + (judged + 1) * g.every;
    const left = (due - g.t) / (due - Math.max(g.lead, judged ? g.moments[judged - 1] : 0));
    if (!done && g.t > g.lead) {
      const end = lerp(46, 99, clamp01(left));
      d.rect(46, 30, 54, 2, 2);
      d.rect(46, 30, end - 46, 2, left < 0.3 ? 14 : 8);
      d.glow(end, 30, 5, 12);
    }
    const brief = ease.out(ramp(g.t, 0.95, 1.05)) * (1 - ramp(g.t, g.lead - 0.12, g.lead));
    if (brief > 0) {
      const y = lerp(36, 11, brief);
      d.rect(0, y - 3, 99, 15, 0);
      d.printC(s.sub, 50, y, fit(s.sub, 96, INSTRUCTIONS));
    }
  },
};

// ─────────────── the scenes ───────────────

/** The word itself is the train: each letter rides the hill and pulls up. */
const LETTERS = ["J", "A", "C", "K", "P", "O", "T"];
const LETTER_X = [33, 42, 51, 60, 69, 79, 88];
const hill = (x: number, k: number): number => 9 + k * (7 * Math.sin(x * 0.055 + 1.2) + 4 * Math.sin(x * 0.11));

const scenes: Record<string, SceneDef> = {
  /** Attract: the switch is thrown, the fair lights up, the wheel turns. */
  title: {
    durS: 4,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const on = t - 0.45;
      const power = ramp(on, 0, 0.1);
      d.stars(t, 3, 30, -2, 0, 8 - 4 * power);
      if (on > 0) bokeh(d, t, 40, 12, 7 * power);
      for (let i = 0; i < 3; i++) firework(d, t - 1.9 - i * 0.6, BURST_X[i], 9 + i * 3, 900 + i * 70);
      if (on > 0) d.glow(20, 16, 44, 7);
      fairground(d, art, 12, t, on > 0 ? on * 210 : 0, on > 0 ? 0 : 1);
      swag(d, 38, 1, 83, 1, 4, t, 15, ramp(on, 0.05, 0.3));
      swag(d, 83, 1, 128, 1, 4, t, 15, ramp(on, 0.3, 0.5));
      if (on > 0) hush(d, 44, 128, lerp(15, 6, ramp(t, 0.95, 1.1)), 8);
      d.disc(20, 16, 18, 0);
      bigWheel(d, 20, 15.5, 15, on > 0 ? on * on * 0.35 * Math.min(1, 1.4 / on) + Math.max(0, on - 1.4) * 0.5 : 0, lerp(3, 15, power), t, 12);
      halves(s.caption);
      d.slam(head, 78, 2, STYLE.title, t - 1);
      d.slam(tail, 78, 17, STYLE.title, t - 1.22);
      for (let i = 0; i < 2; i++) {
        d.shine(head, 78, 2, STYLE.title, ramp(t, 1.9 + i * 1.2, 2.3 + i * 1.2));
        d.shine(tail, 78, 17, STYLE.title, ramp(t, 2 + i * 1.2, 2.4 + i * 1.2));
      }
      d.flash(12 * (1 - ramp(on, 0, 0.12)) * (on > 0 ? 1 : 0));
      d.shake(t - 1 - SLAM_S, 3);
      d.shake(t - 1.22 - SLAM_S, 3);
    },
  },

  /** The train hangs on the crest, then dives straight at us. */
  coaster: {
    durS: 1.65,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const over = 0.74;
      const u = t - over;
      if (u < 0) {
        // up over the top, a moment to look at them, and then it drops
        const rise = ease.out(ramp(t, 0, 0.32));
        const dive = ramp(t, 0.4, over) ** 2.2;
        const jolt = t < 0.3 && Math.floor(t * 20) % 3 === 0 ? 1 : 0;
        bokeh(d, t, 60, 10, 7);
        fairground(d, art, lerp(2, 15, rise), t, 128, 2);
        swag(d, 0, 2, 36, 12, 5, t);
        swag(d, 128, 2, 92, 12, 5, t);
        track(d, 64, 17, 64, 50, t < 0.36 ? t * 0.25 : t * 1.2, 9);
        rush(d, 64, 12, t, 26, 13 * ramp(t, 0.42, over));
        // the front seat comes up at its own size, then we go down the scream
        const size = 1 + 8 * dive;
        const mx = lerp(53.2, 64, ramp(dive, 0, 0.5));
        const my = lerp(18 + 26 * (1 - rise) + jolt, 15, ramp(dive, 0, 0.5));
        d.stamp(art("car"), mx + 10.8 * size, my - 2.2 * size, size, 0.05 * Math.sin(t * 40) * dive, Math.floor(t * 11));
        d.shake(t - 0.4, 3 * dive, 1);
        return;
      }
      // and now we are on it, two rows back
      d.glow(6, 20, 34, 9);
      d.glow(122, 20, 34, 9);
      arches(d, 64, 13, t * 1.5, 15);
      track(d, 64 + 14 * Math.sin(u * 5), 12 + 4 * Math.sin(u * 6), 64, 58, t * 1.5, 7);
      hush(d, 30, 98);
      for (let side = -1; side <= 1; side += 2) {
        const x = side < 0 ? -5 : 103;
        const y = 13 + 1.5 * Math.sin(t * 23 + side) + 14 * (1 - ease.out(ramp(u, 0.05, 0.25)));
        d.carve(art("kid"), x, y, 1);
        d.sprite(art("kid"), x, y, 1);
      }
      d.flash(15 * (1 - ramp(u, 0, 0.14)));
      award(d, s, u - 0.02);
      d.shake(u, 4, 0.3);
    },
  },

  /** A circuit in the finale: the word rides in, letter by letter. */
  "coaster-jackpot": {
    durS: 2.2,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const home = 0.95;
      const u = t - home;
      const k = 1 - ease.inOut(ramp(t, 0.45, home));
      for (let i = 0; i < 6; i++) firework(d, t - i * 0.32, 14 + ((i * 53) % 102), 8 + ((i * 7) % 11), 300 + i * 70);
      if (u > 0) d.rays(64, 16, 12, t * 1.8, 9, 5);
      fairground(d, art, 13, t, 128, 3);
      if (u > 0) {
        crowd(d, art, 32 - 14 * ease.out(ramp(u, 0, 0.15)), t);
        hush(d, 30, 98);
      }
      if (k > 0) {
        for (let x = 0; x < 128; x++) {
          const y = hill(x, k) + 8;
          d.rect(x, y, 1, 2, 14 * k + 1);
          if (x % 6 === 0) d.rect(x, y + 2, 1, 32, 5 * k);
        }
      }
      const go = (1 - ease.out(ramp(t, 0.02, home))) * 230;
      const landed = u > 0.12 + SLAM_S / 2;
      for (let i = 0; i < LETTERS.length && !landed; i++) {
        const x = LETTER_X[i] + 4 + go * (1 + i * 0.06);
        if (x > 140) continue;
        const y = hill(x, k);
        const lean = (hill(x + 3, k) - hill(x - 3, k)) / 6;
        if (k > 0.02) {
          d.disc(x - 2.5, y + 7.5, 1.4, 12);
          d.disc(x + 2.5, y + 7.5, 1.4, 12);
        }
        d.printZoom(LETTERS[i], x, y - (k > 0 ? 0 : 2.5), STYLE.title, 1, u > 0 && u < 0.08 ? 15 : -1, -lean);
      }
      for (let i = 0; i < 3; i++) d.sparks(24 + i * 40, 10, u - i * 0.15, 130 + i * 40, 20, 90, 60, 0.8);
      if (u > 0) {
        const size = numberFor(s.points);
        const y = 14 + Math.floor((16 - size.font.h) / 2);
        if (landed) d.printC(s.caption, 64, 2, STYLE.bold);
        d.slam(s.points, 64, y, size, u - 0.12);
        d.shine(s.points, 64, y, size, ramp(u, 0.5, 1));
        d.shake(u - 0.12 - SLAM_S, 4, 0.3);
      }
      d.shake(u, 2, 0.12);
    },
  },

  /** The doors wear a face. They burst open, and something comes out. */
  "ghost-train": {
    durS: 1.9,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const bang = 0.3;
      const u = t - bang;
      // the tunnel: arches running at us
      if (u > 0) {
        for (let i = 0; i < 5; i++) {
          const at = i / 5 + t * 0.55;
          const k = (at - Math.floor(at)) ** 2;
          d.ring(64 - 10 * ramp(u, 0.3, 0.6), 18, 5 + k * 72, 1 + k * 5, 2 + 4 * k, MAX);
        }
        d.glow(64, 16, 46, 12 * (1 - ramp(u, 0.1, 0.5)));
        const come = ease.out(ramp(u, 0.02, 0.42));
        const gone = ramp(u, 1.3, 1.6);
        const x = lerp(64, 24, ease.inOut(ramp(u, 0.22, 0.5))) + 3 * Math.sin(t * 5);
        const y = 16 + 2.5 * Math.sin(t * 7.5) - 30 * ease.in(gone);
        const size = 0.12 + come * (1.5 - 0.55 * ramp(u, 0.25, 0.5));
        d.glow(x, y, 30, 6);
        const wave = Math.floor(t * 9) % 4;
        d.stamp(art("ghost"), x, y, size, 0.12 * Math.sin(t * 4), wave === 3 ? 0 : wave);
      }
      // ajar, slammed, then off their hinges and past us on both sides
      const open = u < 0 ? 0 : ease.out(ramp(u, 0, 0.22));
      if (open < 1) {
        const ajar = u < 0 ? 3 * Math.abs(Math.sin(t * 21)) * ramp(t, 0.05, 0.25) : 0;
        const wide = lerp(32 - ajar, 5, open);
        const by = open * 42;
        const door = art("door");
        d.rect(32 - by + wide, 0, 64 + by * 2 - wide * 2, 32, 0, u < 0 ? 0 : MAX);
        squash(d, door, 32 - by, 0, wide, 32);
        squash(d, door, 96 + by - wide, 0, wide, 32, 0, true);
        for (let side = -1; side <= 1; side += 2) {
          // the front of the ride round them
          const x = side < 0 ? 0 : 96 + by;
          d.rect(x, 0, 32 - by, 32, 3);
          d.rect(side < 0 ? 31 - by : x, 0, 1, 32, 13);
          for (let i = 0; i < 4; i++) d.disc(64 + side * (38 + by + (i % 2) * 11), 3 + i * 8.5, 1.5, (i + Math.floor(t * 10)) % 2 ? 15 : 5);
        }
        if (u < 0) d.glow(64, 16, 20, 9 * ajar / 3);
      }
      d.flash(14 * (1 - ramp(u, 0, 0.1)) * (u > 0 ? 1 : 0));
      d.shake(t - 0.05, 1.5, bang);
      d.shake(u, 4, 0.25);
      award(d, s, u - 0.42, 88, 78);
    },
  },

  /** The bank is down and so is the tower: four riders find out. */
  tower: {
    durS: 1.9,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const land = 0.56;
      const u = t - land;
      const fall = ramp(t, 0.12, land);
      const gone = fall * fall * 150;
      const aside = ease.inOut(ramp(u, 0.2, 0.38));
      d.stars(t, 31, 26, 0, -60 * fall, 8);
      bokeh(d, t, 80, 12, 8);
      fairground(d, art, lerp(26, 13, fall * fall), t, 128, 2);
      const left = lerp(36, -22, aside);
      // the mast rushes up behind them
      for (let y = 0; y < 32; y++) {
        const at = (((y + gone) % 12) + 12) % 12;
        const x = left + 20;
        d.rect(x, y, 17, 1, 1);
        d.rect(x, y, 2, 1, 8);
        d.rect(x + 15, y, 2, 1, 5);
        d.plot(x + 1 + at * 1.25, y, 6);
        d.plot(x + 15 - at * 1.25, y, 6);
      }
      for (let i = 0; i < 26 && u < 0; i++) {
        const at = rnd(i + 300) * 70 - gone * (0.9 + rnd(i) * 0.6) - t * 20;
        const y = (((at % 70) + 70) % 70) - 20;
        const x = (i * 5 + rnd(i + 340) * 4) % 128;
        d.line(x, y, x, y + 2 + 20 * fall, 13 * clamp01(0.2 + fall), 0);
      }
      if (u > 0) {
        d.rays(20, 30, 12, t * 0.9, 7 * ramp(u, 0, 0.2), 20);
        hush(d, 38, 128);
      }
      const hop = t < 0.12 ? 0 : -3 * (1 - ramp(t, 0.12, 0.3));
      const y = u < 0 ? 1 + hop + Math.sin(t * 60) * 0.8 * fall : 1 + 4 * Math.exp(-u * 7) * Math.cos(u * 24);
      const seats = art("seats");
      const pose = u > 0.12 ? 2 : Math.floor(t * 12) % 2;
      d.carve(seats, left, y, pose);
      d.sprite(seats, left, y, pose);
      if (u > 0) {
        // the brakes
        d.sparks(left, 26, u, 50, 22, 120, 70, 0.8);
        d.sparks(left + 56, 26, u, 90, 22, 120, 70, 0.8);
        d.glow(64, 30, 90, 15 * (1 - ramp(u, 0, 0.3)));
        for (let i = 0; i < 2; i++) dizzy(d, left + 28 + i * 18.5, y + 3, t + i * 0.3);
        // one of them left a shoe up there
        const drop = ramp(u, 0.5, 0.78);
        const bonk = u - 0.78;
        d.stamp(art("shoe"), 24, lerp(-8, 5, drop * drop) + y - (bonk > 0 ? 4 * Math.exp(-bonk * 7) * Math.abs(Math.sin(bonk * 14)) : 0), 1, bonk < 0 ? t * 9 : 0.15);
        d.sparks(24, 9, bonk, 540, 10, 50, 40, 0.3);
        award(d, s, u - 0.32, 82, 88);
      }
      d.shake(u, 6, 0.35);
    },
  },

  /** What the tower lights: the booth, lamp by lamp. */
  "booth-lit": {
    durS: 1.35,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const flick = t < 0.1 ? 0 : t < 0.14 ? 0.7 : t < 0.2 ? 0.15 : 1;
      bokeh(d, t, 100, 12, 4 + 5 * flick);
      d.glow(24, 16, 56, 8 * flick);
      swag(d, 52, 0, 90, 0, 4, t, 4 + 11 * flick);
      swag(d, 90, 0, 128, 0, 4, t, 4 + 11 * flick);
      hush(d, 62, 120, 6, 6);
      d.carve(art("booth"), -6, 0);
      d.sprite(art("booth"), -6, 0, 0, 0, -11 * (1 - flick));
      if (flick === 1) for (let i = 0; i < 12; i++) bulb(d, -3 + i * 4.8, 4.5, (i + Math.floor(t * 12)) % 3 ? 7 : 15);
      halves(s.caption);
      const gap = tail.indexOf(" ");
      if (gap < 0) d.slam(s.caption, 91, 11, lineFor(s.caption, 72), t - 0.18);
      else {
        boothWords(d, t - 0.18);
        if (t > 0.5) {
          arrowSign(d, 57, 22, t);
          arrowSign(d, 107, 22, t);
        }
      }
      d.flash(13 * (1 - ramp(t, 0.2, 0.3)) * (t > 0.2 ? 1 : 0));
    },
  },

  /** A prize: the hat comes down on the nearest head. */
  "paper-hat": {
    durS: 1.75,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const land = 0.4;
      const fits = 0.78;
      const u = t - land;
      const grin = t - fits;
      bigTop(d, 24, t, 7, 2);
      if (grin > 0) d.glow(24, 18, 40, 7);
      hush(d, 54, 128);
      // it is far too big, and then it is exactly right
      const hop = grin > 0.08 ? Math.abs(Math.sin((grin - 0.08) * 9)) * 2.5 : 0;
      const give = u > 0 ? 2 * Math.exp(-u * 14) : 0;
      const boy = art("boy");
      const by = 9 - hop + give;
      d.carve(boy, 7, by, u < 0 ? 0 : grin < 0 ? 1 : 2);
      d.sprite(boy, 7, by, u < 0 ? 0 : grin < 0 ? 1 : 2);
      const fall = ramp(t, 0, land);
      const sway = (1 - fall) * Math.sin(t * 15);
      const rest = lerp(15, 6, ease.back(ramp(grin, 0, 0.12)));
      d.stamp(art("hat"), 24 + sway * 13, lerp(-14, rest, fall) - hop + give, 1, sway * 0.5 + (grin > 0 ? 0.1 * Math.sin(t * 9) : 0));
      d.sparks(24, 10, grin, 410, 22, 80, 30, 0.7);
      confetti(d, grin, 420, 34, 13);
      d.shake(u, 2, 0.15);
      award(d, s, u - 0.02, 89, 76);
    },
  },

  /** A prize: the goldfish, nose to the glass, then safe in its bag. */
  goldfish: {
    durS: 1.75,
    enter: "iris",
    draw(d, s) {
      const { t, art } = s;
      const u = t - 0.55;
      const out = ease.inOut(ramp(t, 0.5, 0.78));
      // light through the water, and bubbles
      for (let y = 0; y < 32; y += 1)
        for (let x = (y * 3) % 5; x < 128; x += 5) {
          const v = Math.sin(x * 0.11 + y * 0.35 + t * 3) + Math.sin(x * 0.07 - y * 0.5 - t * 2.3);
          if (v > 0.9) d.rect(x, y, 3, 1, (v - 0.55) * lerp(8, 3.4, out));
        }
      for (let i = 0; i < 12; i++) {
        const at = rnd(i + 3) + t * (0.7 + rnd(i) * 0.5);
        const y = 34 - (at - Math.floor(at)) * 40;
        d.ring(rnd(i + 20) * lerp(128, 30, out) + lerp(0, 9, out) + Math.sin(t * 6 + i), y, 1.5 + (i % 3) * 0.7, 1, 9);
      }
      if (out > 0) {
        // the bag it came in, swinging from its string
        const swing = 0.16 * Math.sin(t * 6);
        const r = lerp(70, 14.5, out);
        const bx = lerp(50, 24 - swing * 16, out);
        const by = lerp(16, 17, out);
        for (let y = 0; y < 32; y++)
          for (let x = 0; x < 48; x++) if ((x - bx) ** 2 + (y - by) ** 2 > (r + 0.5) ** 2) d.plot(x, y, 0);
        d.ring(bx, by, r + 1, 1.4, 10);
        d.line(bx - 9, by - 8, bx + 10, by - 9 - swing * 20, 9);
        d.line(bx - 7, by - 10, bx - 9, by - 4, 15);
        d.limb(bx, by - 14, 2, 24, -2, 0.6, 13);
      }
      if (out > 0) {
        // the rest of the stall, out of focus, every bag swinging in step
        for (let i = 0; i < 4; i++) {
          const a = 0.2 * Math.sin(t * 6 - i * 0.5);
          const gx = 56 + i * 21 - Math.sin(a) * 19;
          const gy = lerp(-14, 18, ease.out(ramp(t, 0.62 + i * 0.05, 0.9 + i * 0.05)));
          d.line(56 + i * 21, 0, gx, gy - 8, 5);
          lamp(d, gx, gy, 9.4, 6);
          d.limb(gx - 3, gy + 1 + Math.sin(t * 5 + i), 1.6, gx + 1, gy + 1, 0.8, 7, MAX);
        }
        hush(d, 48, 128, 5, 4);
      }
      const swim = ease.out(ramp(t, 0, 0.5));
      const size = lerp(1.75, 0.66, out);
      d.stamp(art("fish"), lerp(lerp(150, 54, swim), 25 + 2 * Math.sin(t * 3), out), 16 + 1.5 * Math.sin(t * 6), size, 0.1 * Math.sin(t * 5), Math.floor(t * 12));
      award(d, s, u - 0.1, 88, 78);
    },
  },

  /** A prize: the bear falls off its shelf, lands, and waves. */
  "teddy-bear": {
    durS: 1.75,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      const land = 0.42;
      const u = t - land;
      bokeh(d, t, 120, 13, 11);
      swag(d, -4, 0, 62, 0, 5, t);
      swag(d, 62, 0, 132, 0, 5, t);
      d.rays(22, 20, 10, t * 0.5, 7 * ramp(u, 0, 0.2), 12);
      d.glow(22, 18, 34, 6 * ramp(t, 0.2, 0.5));
      if (u > -0.1) hush(d, 50, 128);
      d.rect(0, 30, 128, 2, 4);
      const bear = art("teddy");
      if (u < 0) {
        const k = ramp(t, 0, land);
        d.stamp(bear, 22, lerp(-24, 17, k * k), 1, (1 - k) * 5.5);
      } else {
        // it is stuffed: it gives, and comes back
        const give = Math.exp(-u * 6) * Math.cos(u * 26);
        const h = 30 * (1 - 0.34 * give);
        const w = 34 * (1 + 0.24 * give);
        squash(d, bear, 22 - w / 2, 31 - h, w, h, u < 0.3 ? 0 : Math.floor(t * 6));
      }
      d.sparks(22, 30, u, 510, 24, 80, 40, 0.5);
      for (let i = 0; i < 5; i++) star(d, 5 + i * 9, 6 + (i % 2) * 3 - 30 * ramp(u, 0.1 * i, 0.9 + 0.1 * i), 2.5, t * 3 + i, 11 * ramp(u, 0.1 * i, 0.1 * i + 0.1));
      d.shake(u, 3, 0.2);
      award(d, s, u - 0.04, 86, 82);
    },
  },

  /** The top prize. It is bigger than anyone expected. */
  "giant-panda": {
    durS: 2.3,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      const panda = art("panda");
      // three footsteps, each nearer
      const step = t < 0.3 ? 0 : t < 0.6 ? 1 : 2;
      const k = t - step * 0.3;
      const aside = ease.inOut(ramp(t, 1.02, 1.2));
      const jump = 5 * Math.exp(-k * 9) * Math.abs(Math.sin(k * 22));
      bokeh(d, t, 140, 12, 7);
      d.glow(lerp(64, 28, aside), 18, 60, 5 + step * 2);
      if (step < 2) {
        // every footstep shakes the lights, and the people under them
        swag(d, -4, 0, 64, 0, 4 + jump, t);
        swag(d, 64, 0, 132, 0, 4 + jump, t);
        const size = step ? 0.78 : 0.46;
        const py = 28 - 20 * size + 6 * Math.exp(-k * 20);
        d.disc(64, py, 23 * size, 0);
        d.stamp(panda, 64, py, size, step ? 0.07 : -0.07, 0, 0, step ? 0 : -3);
        crowd(d, art, 21 + step * 4 - jump, t * 1.6);
      } else {
        if (aside > 0) hush(d, lerp(128, 54, aside), 128);
        const big = lerp(1.5, 0.76, aside);
        const blink = t > 0.95 && t < 1.05;
        const laugh = t > 1.3;
        d.rays(28, 16, 12, t * 0.7, 5.5 * aside, 20);
        d.stamp(panda, lerp(64, 24, aside), lerp(22, 17, aside) + 8 * Math.exp(-k * 18) + (laugh ? Math.abs(Math.sin(t * 12)) * 1.6 : 0), big, 0.03 * Math.sin(t * 5), blink || laugh ? 1 : 0);
      }
      d.shake(k, 3 + step * 2, 0.22);
      if (step === 2) d.flash(11 * (1 - ramp(k, 0, 0.1)));
      award(d, s, t - 1.12, 88, 78);
      for (let i = 0; i < 3; i++) d.sparks(70 + i * 24, 4, t - 1.62 - i * 0.12, 610 + i * 30, 16, 70, 70, 0.7);
    },
  },

  /** A clean swing: up the tower with the puck, and into the bell. */
  "striker-ding": {
    durS: 2,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.13;
      const top = 0.56;
      const u = t - top;
      const up = ease.out(ramp(t, hit, top + 0.05));
      const x = 30;
      // the fair drops away beneath us
      d.stars(t, 71, 34, 0, 90 * (1 - up), 9);
      fairground(d, art, 12 + up * 30, t);
      for (let i = 0; i < 24 && u < 0; i++) {
        const k = (rnd(i + 500) + up * (2.2 + rnd(i) * 1.5)) % 1;
        const sx = 46 + ((i * 7 + rnd(i + 530) * 5) % 84);
        d.line(sx, k * 60 - 24, sx, k * 60 - 26 - 16 * (1 - up) * ramp(t, hit, 0.2), 10 * ramp(t, hit, 0.22), 0);
      }
      tower(d, x, u < -0.14 ? 0 : lerp(0, 17, ramp(u, -0.14, 0)), 9, up * 190, 11);
      if (u < 0) {
        const y = t < hit ? 27 : lerp(27, 17, ramp(t, hit, hit + 0.1));
        d.glow(x, y + 8, 24, 11 * up);
        for (let i = 0; i < 9; i++) d.line(x - 8 + i * 2, y + 3, x - 8 + i * 2 + Math.sin(t * 50 + i) * 2, y + 8 + rnd(i + Math.floor(t * 30)) * 14, 13 * ramp(t, hit, 0.2), 1);
        puck(d, x, y, 9);
        const a = t < hit ? lerp(-1.25, 0.12, (t / hit) ** 2) : 0.12 - 0.5 * ramp(t, hit, 0.3);
        // the head comes down on the pad from over our shoulder
        const px = x - 40 - up * 60;
        d.stamp(art("mallet"), px + Math.sin(a + 1.2) * 44, 40 - Math.cos(a + 1.2) * 44 + up * 60, 1.3, a + 1.2);
        d.glow(x, 27, 60, 15 * (1 - ramp(t, hit, hit + 0.14)) * (t > hit ? 1 : 0));
        d.sparks(x, 27, t - hit, 720, 20, 100, 60, 0.5);
      }
      const near = ramp(u, -0.14, 0);
      const ring = u > 0 ? Math.exp(-u * 1.6) : 0;
      if (near > 0) {
        if (u > 0) {
          bokeh(d, t, 160, 12, 7);
          d.rays(x, 14, 16, t * 2, 5 + 5 * ring, 15);
          for (let i = 0; i < 3; i++) {
            const k = ((u + i * 0.14) % 0.42) / 0.42;
            d.ring(x, 14, 15 + k * 62, 2, 13 * (1 - k) * ring, MAX);
          }
        }
        d.disc(x, lerp(-20, 15, near), 16, 0);
        d.stamp(art("bell"), x + 5 * ring * Math.sin(u * 30), lerp(-20, 14, near), 1, 0.45 * ring * Math.sin(u * 30));
        if (u > 0) puck(d, x, 29 + u * u * 60, 9);
      }
      d.flash(15 * (1 - ramp(u, 0, 0.13)) * (u > 0 ? 1 : 0));
      if (u > 0.04) {
        hush(d, 54, 128);
        if (u < 0.42) d.punch(s.caption, 90, 16, STYLE.title, 1.9, u - 0.04);
        else {
          d.printC(s.caption, 88, 0, STYLE.title);
          const size = numberFor(s.points, 78);
          const y = 14 + Math.floor((16 - size.font.h) / 2);
          d.slam(s.points, 88, y, size, u - 0.42);
          d.shine(s.points, 88, y, size, ramp(u, 0.75, 1.2));
          d.shake(u - 0.42 - SLAM_S, 3);
        }
      }
      d.shake(u, 5, 0.35);
    },
  },

  /** Not the bell, but look at that arm. */
  "striker-strong": {
    durS: 1.55,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const pump = 0.34;
      const u = t - pump;
      const again = u > 0.5 && u < 0.62;
      const pose = t < 0.16 ? 0 : t < pump || again ? 1 : 2;
      const grip = u > 0 ? 0 : Math.sin(t * 70) * 0.9 * ramp(t, 0.1, pump);
      bokeh(d, t, 180, 13, 9 - 3 * ramp(u, 0, 0.1));
      d.rays(20, 14, 12, 0.3 + t * 0.9, 7 * ramp(u, 0, 0.1), 14);
      d.glow(18, 12, 40, 5);
      if (u > 0) hush(d, 54, 128);
      const swell = u > 0 ? 1 + 0.16 * Math.exp(-u * 10) : 1;
      if (swell > 1.02) d.stamp(art("arm"), 23, 16, swell, 0, 2);
      else {
        d.carve(art("arm"), grip, -1 + Math.abs(grip) * 0.5, pose);
        d.sprite(art("arm"), grip, -1 + Math.abs(grip) * 0.5, pose);
      }
      // light runs over the muscle
      if (u > 0) {
        d.glow(17, 9, 12, 13 * (1 - ramp(u, 0, 0.35)));
        for (let i = 0; i < 3; i++) star(d, 17 + Math.cos(-0.6 - i * 0.9) * (12 + u * 34), 8 + Math.sin(-0.6 - i * 0.9) * (8 + u * 30), 3, u * 5, 14 * (1 - ramp(u, 0.15, 0.5)));
        d.sparks(17, 7, u, 810, 18, 70, 50, 0.6);
      }
      d.shake(u, 3, 0.2);
      award(d, s, u - 0.02, 89, 76);
    },
  },

  /** Halfway up, and back down. */
  "striker-fair": {
    durS: 1.5,
    enter: "push-right",
    draw(d, s) {
      shortSwing(d, s, 14);
      award(d, s, s.t - 0.42, 91, 72);
    },
  },

  /** It hardly left the pad. */
  "striker-weak": {
    durS: 1.9,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.16;
      const u = t - hit;
      // the line about his back comes in underneath and lifts the picture
      const up = s.sub ? 8 * ease.out(ramp(t, 0.84, 0.98)) : 0;
      bokeh(d, t, 200, 12, 7);
      fairground(d, art, 12 - up, t, 128, 2);
      hush(d, 56, 128);
      // right down at the pad, where it is all going on
      tower(d, 26, 0, 13, -up, 10);
      d.rect(6, 28 - up, 41, 32, 0);
      d.rect(7, 29 - up, 39, 3, 11);
      d.rect(7, 29 - up, 39, 1, 15);
      // a tap. It hops, it bumps, it bumps again
      const k = u / 0.22;
      const hop = u < 0 ? 0 : k < 1 ? 5 * 4 * k * (1 - k) : 2.4 * Math.abs(Math.sin((k - 1) * 4.2)) * Math.exp(-(k - 1) * 0.9);
      puck(d, 26, 26 - up - hop, 11);
      const swing = u < 0 ? lerp(-0.9, 0.35, (t / hit) ** 2) : 0.35 - 1.25 * ease.out(ramp(u, 0.02, 0.4));
      d.stamp(art("mallet"), 4 + Math.sin(swing) * 14, 36 - up - Math.cos(swing) * 14, 0.5, swing);
      if (u > 0 && u < 0.2) d.ring(13, 26 - up, u * 40, 1, 12 * (1 - u / 0.2), MAX);
      // something else is going up the tower, and it is winning
      const climb = u > 0 ? 3.5 * t + 1.2 * Math.sin(t * 7) : 0;
      d.stamp(art("snail"), 35, 21 - up - climb * 1.6, 1, -Math.PI / 2, Math.floor(t * 4));
      const size = numberFor(s.points, 60);
      d.slam(s.caption, 91, 1, lineFor(s.caption, 72), t - 0.3);
      d.slam(s.points, 91, s.sub ? 12 : 15, size.font.h > 12 ? STYLE.points : size, t - 0.5);
      if (up > 0) {
        d.rect(0, 32 - up - 0.5, 128, 9, 0);
        d.enter(s.sub, 64, 25, fit(s.sub, 126, [STYLE.small, STYLE.tiny]), t - 0.88, "type", 0.02);
      }
      d.shake(u, 1, 0.1);
    },
  },

  /** Skill shot: the mallet, from where the pad is standing. */
  "test-your-strength": {
    durS: 1.9,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.5;
      const u = t - hit;
      bigTop(d, 52, t, 6, 2);
      if (u < 0) {
        const back = ease.out(ramp(t, 0.12, 0.34));
        const swing = ease.in(ramp(t, 0.34, hit));
        const a = 0.05 + 0.3 * back - 1.4 * swing;
        swag(d, -4, 0, 62, 0, 5, t);
        swag(d, 62, 0, 132, 0, 5, t);
        crowd(d, art, 17, t);
        d.glow(52, 30, 30, 9);
        d.rect(30, 27, 45, 5, 0);
        d.rect(31, 28, 43, 4, 9);
        d.rect(31, 28, 43, 1, 15);
        d.stamp(art("mallet"), 100 + Math.sin(a) * 42, 52 - Math.cos(a) * 42, 1.1 + 1.1 * swing, a);
        for (let i = 0; i < 6; i++) d.line(96 + i * 5, 2 + i, 72 + i * 5, 4 + i * 2, 0, 10 * swing);
        return;
      }
      d.rays(52, 30, 18, 0.2 + u * 0.3, 9 * (1 - ramp(u, 0.1, 0.5)), 3);
      d.ring(52, 30, u * 170, 5, 15 * (1 - ramp(u, 0, 0.5)), MAX);
      d.ring(52, 30, u * 100, 2, 12 * (1 - ramp(u, 0, 0.7)), MAX);
      // the pad cracks
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i + 0.5) * 0.35;
        const r = (16 + rnd(i) * 30) * ease.out(ramp(u, 0, 0.15));
        d.line(52, 31, 52 + Math.cos(a) * r, 31 + Math.sin(a) * r * 0.8, 15, 3);
      }
      d.sparks(52, 28, u, 820, 40, 150, 90, 0.9);
      if (u > 0.1) hush(d, 2, 126, 5, 2);
      // arms as good as that one, either side of the points
      const flex = ease.back(ramp(u, 0.5, 0.68));
      if (flex > 0) {
        const pump = Math.floor(t * 5) % 2;
        const arm = art("arm");
        const w = 34;
        d.rect(0, 12, 33 * flex, 20, 0);
        d.rect(128 - 33 * flex, 12, 33, 20, 0);
        squash(d, arm, -w + 32 * flex, 12 - pump, w, 21 + pump, 1 + pump);
        squash(d, arm, 128 - 32 * flex, 12 - pump, w, 21 + pump, 1 + pump, true);
      }
      d.flash(15 * (1 - ramp(u, 0, 0.15)));
      award(d, s, u - 0.1);
      d.shake(u, 7, 0.35);
    },
  },

  /** One more on the ring: `caption` is who sent it, `marks` the ring. */
  gondola: {
    durS: 1.35,
    enter: "push-up",
    draw(d, s) {
      const { t, art } = s;
      const stop = 0.36;
      const u = t - stop;
      // we are beside the wheel: its rim carries the cabin down and stops
      const turn = -0.75 * (1 - ease.out(ramp(t, 0, stop))) + (u > 0 ? 0.03 * Math.exp(-u * 5) * Math.sin(u * 22) : 0);
      const cx = -40;
      const cy = 2;
      bokeh(d, t, 240, 13, 8);
      hush(d, 46, 128, 4);
      for (let i = -3; i <= 3; i++) {
        const a = turn + i * 0.42;
        d.line(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20, cx + Math.cos(a) * 57, cy + Math.sin(a) * 57, 2, 9);
      }
      d.ring(cx, cy, 62, 2, 11);
      d.ring(cx, cy, 57, 1, 6);
      for (let i = -9; i <= 9; i++) {
        const a = turn + i * 0.13;
        d.disc(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60, 1, (i + Math.floor(t * 9)) % 2 ? 15 : 6);
      }
      const swing = u < 0 ? -0.3 * ramp(t, 0, stop) : 0.34 * Math.exp(-u * 2.2) * Math.cos(u * 9);
      for (let i = -1; i <= 1; i++) {
        const a = turn + i * 0.42 + 0.02;
        const hx = cx + Math.cos(a) * 62;
        const hy = cy + Math.sin(a) * 62;
        if (i) cabin(d, hx, hy + 4, 3, 7);
        else {
          const gx = hx - Math.sin(swing) * 15;
          const gy = hy + Math.cos(swing) * 15;
          d.glow(gx, gy, 26, 6);
          d.disc(gx, gy, 15, 0);
          d.stamp(art("gondola"), gx, gy, 1, swing);
        }
      }
      const cap = lineFor(s.caption, 84);
      d.slam(s.caption, 84, 1, cap, t - 0.12);
      d.enter(s.sub, 84, 12, fit(s.sub, 84, [STYLE.small, STYLE.tiny]), t - 0.3, "rise", 0.012);
      let full = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) full++;
      for (let i = 0; i < s.marks.length; i++) {
        const x = 52 + i * 16;
        const k = t - 0.5;
        const fresh = i === full - 1;
        const on = s.marks[i] && !(fresh && k < 0);
        d.disc(x, 26, 5.4, 0);
        d.ring(x, 26, 4.8, 1, on ? 15 : 6);
        if (on) {
          const pop = fresh ? 1 + 1.4 * Math.exp(-k * 12) : 1;
          d.glow(x, 26, 9, 6);
          d.disc(x, 26, 3.2 * pop, 15);
          if (fresh) d.sparks(x, 26, k, 830, 14, 60, 30, 0.45);
        } else d.disc(x, 26, 1.2, 4);
      }
      d.shake(u, 1.5, 0.15);
    },
  },

  /** A full ring: the wheel turns, and `sub` is the new multiplier. */
  "wheel-turns": {
    durS: 1.9,
    enter: "iris",
    draw(d, s) {
      const { t } = s;
      const aside = ease.inOut(ramp(t, 0.5, 0.74));
      const u = t - 0.86;
      const turn = t * t * 1.1 + 0.3;
      d.stars(t, 91, 24, 0, 0, 8);
      const cx = lerp(64, 19, aside);
      const r = lerp(56, 21, aside);
      d.glow(cx, 16, r + 34, 6);
      if (aside > 0) {
        bokeh(d, t, 260, 12, 7 * aside);
        d.rays(19, 16, 16, -turn, 6 * aside, 20);
        hush(d, 50, 128);
      }
      bigWheel(d, cx, lerp(30, 16, aside), r, turn, 15, t, aside < 1 ? 16 : 10);
      if (t < 0.5) d.fade(0.4 + 0.6 * ramp(t, 0, 0.3));
      d.enter("BONUS", 72, 4, STYLE.title, t - 0.66, "rise", 0.03);
      d.shine("BONUS", 72, 4, STYLE.title, ramp(t, 1.25, 1.6));
      d.enter(s.caption, 72, 22, fit(s.caption, 50, [STYLE.small, STYLE.tiny]), t - 0.9, "type", 0.02);
      if (s.sub) d.punch(s.sub, 112, 16, STYLE.title, 1.6, u);
      d.sparks(112, 16, u - SLAM_S, 840, 26, 90, 50, 0.7);
      d.shake(u - SLAM_S, 4);
    },
  },

  /** The chairlift goes over the park; `caption` ends with how many times. */
  "sky-ride": {
    durS: 1.55,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const last = s.caption.charCodeAt(s.caption.length - 1);
      const chain = last === 52 ? 3 : last === 50 ? 2 : 1; // ×4, ×2
      const pace = 1 + (chain - 1) * 0.55;
      d.stars(t, 101, 30, -14 * pace, 0, 8);
      // the park far below, sliding by, twice over so it never runs out
      const slide = -t * 26 * pace;
      d.sprite(art("fair"), slide, 17);
      d.sprite(art("fair"), slide + 128, 17);
      d.sprite(art("lamps"), slide, 17, Math.floor(t * 5), MAX);
      d.sprite(art("lamps"), slide + 128, 17, Math.floor(t * 5), MAX);
      bokeh(d, t, 280, 9, 7, -20 * pace);
      // the lights that bring people in from the road
      d.rays(92, 34, 9, 0.35 * Math.sin(t * 1.6), 7, 6);
      // the far line, coming back the other way
      d.line(0, 9, 128, 2, 5);
      for (let i = 0; i < 4; i++) {
        const x = ((i * 42 + t * 34 * pace) % 168) - 20;
        cabin(d, x, 12 - x * 0.055, 2, 7);
      }
      if (t > 0.3) hush(d, 48, 128);
      // ours: one cabin for each loop in the chain
      const cable = lerp(-6, 1, 0.5);
      d.line(0, cable + 3, 128, cable - 12, 13);
      d.line(0, cable + 4, 128, cable - 11, 7);
      for (let i = chain - 1; i >= 0; i--) {
        const x = lerp(160 + i * 44, 24, ease.out(ramp(t - i * 0.12, 0, 0.55))) - (i ? 0 : t * 3);
        if (i && x < 27) continue;
        const swing = 0.3 * Math.sin(t * 8 + i) * Math.exp(-t * 0.9) + 0.05;
        const hy = cable + 3 - x * 0.115;
        const gx = x - Math.sin(swing) * 16;
        const gy = hy + Math.cos(swing) * 16;
        d.disc(gx, gy, 15, 0);
        d.stamp(art("gondola"), gx, gy, 1.06, swing);
      }
      award(d, s, t - 0.34, 86, 82);
      for (let i = 1; i < chain; i++) d.sparks(54 + i * 26, 16, t - 0.7 - i * 0.1, 850 + i * 30, 18, 90, 50, 0.7);
    },
  },

  /** The pass: `marks` is null for a ride to come, false for one punched
   * before, true for the one punched now. */
  "ride-pass": {
    durS: 1.5,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const bite = 0.34;
      const u = t - bite;
      let now = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) now = i;
      const knock = u > 0 ? 3 * Math.exp(-u * 16) : 0;
      d.streaks(t, 111, 12, 0, 40, 8, 4);
      // the card, notched at both ends
      d.gradient(1, 1 + knock, 126, 30, 7, 3);
      d.box(1, 1 + knock, 126, 30, 5);
      // bulbs all round the card, and they never stop
      const run = Math.floor(t * 12);
      for (let i = 0; i < 78; i++) {
        const v = (i + run) % 3 ? 7 : 15;
        if (i < 32) d.plot(2 + i * 4, 1 + knock, v);
        else if (i < 39) d.plot(126, 5 + (i - 32) * 4 + knock, v);
        else if (i < 71) d.plot(126 - (i - 39) * 4, 30 + knock, v);
        else d.plot(1, 29 - (i - 71) * 4 + knock, v);
      }
      d.disc(0, 16 + knock, 3.6, 0);
      d.disc(127, 16 + knock, 3.6, 0);
      for (let y = 3; y < 30; y += 3) d.plot(40, y + knock, 0);
      halves(s.caption);
      d.printC(head, 22, 5 + knock, STYLE.bold);
      d.printC(tail, 22, 17 + knock, STYLE.bold);
      for (let i = 0; i < s.marks.length; i++) {
        const x = 51 + i * 16.5;
        const mark = s.marks[i];
        const done = mark === false || (mark && u > 0);
        const y = 11 + knock;
        d.disc(x, y, 7.6, 0);
        if (done) {
          if (mark) d.glow(x, y, 20, 13 * Math.exp(-u * 3));
          const wink = (i + Math.floor(t * 7)) % 5 === 0 ? 15 : 11;
          d.disc(x, y, mark ? 7 + 3 * Math.exp(-u * 9) : 7, mark ? 15 : wink);
          d.sprite(art("rides"), x - 6, y - 6, i, 0, -15);
        } else d.sprite(art("rides"), x - 6, y - 6, i, 0, mark && Math.floor(t * 14) % 2 ? 0 : -9);
      }
      // the jaws, and the piece they bite out
      const x = 51 + now * 16.5;
      const shut = u < 0 ? ease.in(ramp(t, 0.1, bite)) : 1 - ramp(u, 0.03, 0.16);
      if (shut > 0) {
        d.limb(x, -14 + shut * 15, 6, x, -4 + shut * 9, 4.5, 0);
        d.limb(x, -14 + shut * 15, 5, x, -4 + shut * 9, 3.5, 13);
        d.limb(x, 46 - shut * 15, 6, x, 36 - shut * 13, 5, 0);
        d.limb(x, 46 - shut * 15, 5, x, 36 - shut * 13, 4, 10);
      }
      if (u > 0) star(d, x + (64 - x) * u * 1.4, 11 + u * u * 50, 2.5 + u * 34, u * 9, u < 0.42 ? 15 : 0);
      d.flash(9 * (1 - ramp(u, 0, 0.08)) * (u > 0 ? 1 : 0));
      if (u > 0.2) {
        d.rect(43, 20, 82, 9, 0);
        d.enter(s.sub, 84, 21, fit(s.sub, 82, [STYLE.small, STYLE.tiny]), u - 0.2, "type", 0.02);
      }
      d.shake(u, 3, 0.15);
    },
  },

  /** All five punched: light pours through the holes. */
  "perfect-day": {
    durS: 2.1,
    enter: "flash",
    draw(d, s) {
      const { t } = s;
      const burst = 0.72;
      const u = t - burst;
      if (u < 0) {
        const near = ease.in(ramp(t, 0.2, burst));
        d.gradient(4, 3, 120, 26, 3, 1);
        d.box(4, 3, 120, 26, 7);
        for (let i = 0; i < 5; i++) {
          const k = ramp(t, i * 0.09, i * 0.09 + 0.08);
          const x = 64 + (i - 2) * 23 * (1 + near * 0.4);
          if (k <= 0) continue;
          d.glow(x, 16, 15, 13 * k);
          for (let j = 0; j < 8; j++) {
            // light through the hole: a spoke of three lines, wider as it goes
            const a = (j / 8) * TAU + t * (i % 2 ? 1.6 : -1.6);
            const far = (10 + 26 * near) * k;
            for (let w = -1; w <= 1; w++) d.line(x, 16, x + Math.cos(a + w * 0.09) * far, 16 + Math.sin(a + w * 0.09) * far, 14, 1);
          }
          star(d, x, 16, 5 + 9 * near, 0, 15);
        }
        d.flash(11 * near);
        d.shake(t - 0.3, 2 * near, 1);
        return;
      }
      d.rays(64, 18, 14, 0.4 + u * 0.9, 8, 5);
      bokeh(d, t, 300, 10, 8);
      hush(d, 0, 128, 5);
      for (let i = 0; i < 4; i++) d.sparks(16 + i * 32, 8, u - i * 0.12, 860 + i * 40, 12, 90, 70, 0.9);
      d.marquee(t, 15);
      // the last line is as wide as the panel
      d.rect(0, 20, 1, 9, 0);
      d.rect(127, 20, 1, 9, 0);
      d.slam(s.caption, 64, 3, titleFor(s.caption), u - 0.05);
      d.shine(s.caption, 64, 3, titleFor(s.caption), ramp(u, 0.5, 1));
      const sub = fit(s.sub, 126, [STYLE.small, STYLE.tiny]);
      if (u < 0.75 || Math.floor(t * 6) % 2) d.enter(s.sub, 64, 21, sub, u - 0.25, "rise", 0.01);
      else d.printC(s.sub, 64, 21, HOT_SMALL);
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      d.shake(u - 0.18, 4, 0.3);
    },
  },

  /** The finale begins: three rockets, then all of them. */
  fireworks: {
    durS: 2.7,
    enter: "iris",
    exit: "flash",
    draw(d, s) {
      const { t, art } = s;
      const all = 0.95;
      const u = t - all;
      const lit = Math.max(bang(t - 0.02), bang(t - 0.28), bang(t - 0.52));
      const kid = art("kid");
      if (u < 0) {
        // the front row, lamps behind them, arms up at every burst
        d.stars(t, 121, 24, 0, 0, 8);
        d.gradient(0, 15, 128, 17, 0, 6);
        bokeh(d, t, 320, 11, 8);
        for (let i = 0; i < 3; i++) firework(d, t + 0.03 - i * 0.25, BURST_X[i], 7 + (i % 2) * 4, 200 + i * 90);
        d.flash(6 * lit);
        for (let i = 0; i < 5; i++) {
          const up = lit > 0.25 + 0.1 * (i % 3);
          const y = 17 - (up ? 3 : 0) + (i % 2) * 2;
          d.carve(kid, i * 26 - 4, y, up ? 1 : 0);
          d.sprite(kid, i * 26 - 4, y, up ? 1 : 0);
        }
        return;
      }
      const turn = u - 0.98;
      d.rays(64, 14, 16, t * 0.9, 8, 4);
      for (let i = 0; i < 6; i++) {
        const k = u - 0.1 - i * 0.26;
        const x = i % 2 ? 108 + ((i * 7) % 12) : 20 - ((i * 7) % 12);
        d.glow(x, 9, 18, 12 * (1 - ramp(k, 0, 0.35)) * (k > 0 ? 1 : 0));
        d.sparks(x, 9, k, 950 + i * 70, 18, 62, 26, 0.9);
      }
      if (u < 0.7) {
        d.ring(64, 12, u * 150, 6, 15 * (1 - ramp(u, 0, 0.5)), MAX);
        d.sparks(64, 12, u, 440, 26, 190, 30, 0.7);
      }
      const half = turn < 0 ? 40 : 52;
      hush(d, 64 - half, 64 + half);
      for (let side = -1; side <= 1; side += 2) {
        const hop = 3 * Math.abs(Math.sin(t * 9 + side));
        d.carve(kid, side < 0 ? -11 : 109, 15 - hop, 1);
        d.sprite(kid, side < 0 ? -11 : 109, 15 - hop, 1);
      }
      halves(s.caption);
      if (turn < 0) {
        d.slam(head, 64, 2, STYLE.title, u - 0.08);
        d.slam(tail, 64, 17, STYLE.title, u - 0.26);
        d.shine(head, 64, 2, STYLE.title, ramp(u, 0.5, 0.85));
        d.shine(tail, 64, 17, STYLE.title, ramp(u, 0.56, 0.9));
      } else {
        d.slam(s.sub, 64, 9, titleFor(s.sub), turn);
        d.shine(s.sub, 64, 9, titleFor(s.sub), ramp(turn, 0.3, 0.7));
        d.shake(turn - SLAM_S, 4);
      }
      d.marquee(t, 15);
      d.flash(15 * (1 - ramp(u, 0, 0.16)));
      d.shake(u, 6, 0.35);
    },
  },

  /** The last rocket is out; then what the evening was worth. */
  "smoke-clears": {
    durS: 2.8,
    enter: "dissolve",
    draw(d, s) {
      const { t, art } = s;
      const u = t - 1.25;
      const clear = ramp(t, 0.2, 1.2);
      d.stars(t, 121, 34, 0, 0, 10 * clear);
      if (u > 0) d.rays(108, 14, 14, t * 0.5, 6 * ramp(u, 0, 0.4), 14);
      bigWheel(d, 108, 14, 11, 0.4 + t * 0.2, 8 + 5 * clear, t, 8);
      fairground(d, art, 12, t, 128, 3 - 2 * clear);
      for (let i = 0; i < 7; i++) {
        // smoke, blown off to the left, the near banks faster
        const x = 10 + i * 19 - t * (16 + (i % 3) * 22) * (0.4 + clear);
        d.glow(x, 9 + ((i * 7) % 15), 18 + (i % 4) * 4, 8 * (1 - clear * 0.6), ADD);
      }
      // the last of it goes across between the two lines
      const pall = 11 * Math.max(0, 1 - Math.abs(u) / 0.32);
      for (let i = 0; i < 3 && pall > 0; i++) d.glow(64 - u * 220 + (i - 1) * 46, 12 + i * 5, 46, pall, ADD);
      for (let i = 0; i < 9; i++) {
        // and the last embers
        const k = (t * 0.5 + rnd(i + 7)) % 1;
        d.plot(rnd(i) * 128 + Math.sin(t * 3 + i) * 4, k * 30, 12 * (1 - k));
      }
      if (u < 0) {
        hush(d, 4, 124, 6, 4);
        const size = titleFor(s.caption);
        const y = Math.round(16 - size.font.h / 2);
        d.enter(s.caption, 64, y, size, t - 0.1, "type", 0.03);
        d.shine(s.caption, 64, y, size, ramp(t, 0.75, 1.2));
        return;
      }
      hush(d, 18, 110, lerp(13, 5, ramp(u, 0, 0.15)));
      d.enter(s.sub, 64, 2, lineFor(s.sub), u, "drop", 0.015);
      const size = numberFor(s.points);
      for (let i = 0; i < 3; i++) d.sparks(24 + i * 40, 22, u - 0.48 - i * 0.1, 90 + i * 50, 18, 110, 60, 0.8);
      const y = 14 + Math.floor((16 - size.font.h) / 2);
      d.slam(s.points, 64, y, size, u - 0.35);
      d.shine(s.points, 64, y, size, ramp(u, 0.75, 1.25));
      d.shake(u - 0.48, 5);
    },
  },

  /** Left outlane, lit: a hand, a stamp, and you are back in. */
  "hand-stamp": {
    durS: 1.75,
    enter: "push-right",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.32;
      const u = t - hit;
      const flood = ease.in(ramp(t, 0.78, 1));
      const press = u > 0 ? 2.5 * Math.exp(-u * 14) : 0;
      if (flood < 1) {
        // the gate, and the lights on the other side of it
        bokeh(d, t, 340, 13, 9);
        swag(d, 30, 0, 80, 0, 5, t);
        swag(d, 80, 0, 130, 0, 5, t);
        d.glow(20, 16, 50, 5);
        hush(d, 52, 128);
        const x = lerp(-44, -12, ease.out(ramp(t, 0, 0.18))) - flood * 50;
        d.carve(art("hand"), x, 3 + press);
        d.sprite(art("hand"), x, 3 + press);
      }
      const sx = 15;
      const sy = 16;
      if (u > 0) {
        // the mark it leaves, which the lamp at the gate lights up
        const glow = 0.7 + 0.3 * Math.sin(t * 16);
        const r = 7.5 + flood * 74;
        d.disc(sx + flood * 49, sy + press, r + 1, 1 + 2 * flood);
        d.ring(sx + flood * 49, sy + press, r, 1.4 + flood * 6, lerp(15 * glow, 6, flood), MAX);
        if (flood < 1) star(d, sx + flood * 49, sy + press, r - 2, flood * 2, lerp(15 * glow, 6, flood));
        d.glow(sx, sy, 24, 9 * glow * (1 - flood));
      }
      // it comes down out of the glass, and goes back up
      if (u < 0) {
        const k = ramp(t, 0.1, hit) ** 2;
        d.stamp(art("stamper"), lerp(36, sx, k), lerp(-30, 2, k), lerp(2, 1, k), lerp(0.5, 0, k));
      } else if (u < 0.3) d.stamp(art("stamper"), sx + u * 26, 2 + press - ease.in(ramp(u, 0.04, 0.3)) * 50, 1, u);
      if (flood > 0) {
        // straight through the star and in under the lights
        arches(d, 64, 15, t * 1.2, 15 * flood);
        if (flood === 1) {
          d.rays(64, 15, 14, t * 0.8, 7, 20);
          crowd(d, art, lerp(34, 19, ease.out(ramp(t, 1, 1.2))), t);
        }
        hush(d, 14, 114, lerp(15, 5, ramp(flood, 0.7, 1)), 12);
        if (flood === 1) d.marquee(t, 15);
      }
      d.sparks(sx, sy, u, 870, 16, 80, 30, 0.4);
      d.flash(10 * (1 - ramp(u, 0, 0.1)) * (u > 0 ? 1 : 0));
      if (flood < 1 || !s.sub) {
        const cap = lineFor(s.caption, 74);
        d.slam(s.caption, 88 + flood * 60, Math.round(16 - cap.font.h / 2), cap, u - 0.16);
      } else {
        const line = lineFor(s.sub);
        d.printC(s.caption, 64, 3, line);
        d.slam(s.sub, 64, 17, line, t - 1);
        d.shine(s.sub, 64, 17, line, ramp(t, 1.25, 1.6));
        d.shake(t - 1 - SLAM_S, 3);
      }
      d.shake(u, 5, 0.25);
    },
  },

  /** Right outlane, lit: it loses its nerve, and the words are behind it. */
  "chicken-exit": {
    durS: 1.75,
    enter: "push-left",
    draw(d, s) {
      const { t, art } = s;
      const bolt = 0.26;
      const u = t - bolt;
      const x = u < 0 ? 4 + Math.sin(t * 80) * 1.2 : 4 + 300 * u * u + 70 * u;
      const bird = art("chicken");
      const egg = art("egg");
      bigTop(d, 78, t, 6, 2);
      bokeh(d, t, 360, 11, 9);
      if (u > 0) hush(d, 34, 128);
      for (let i = 0; i < 9; i++) {
        // feathers
        const k = t - 0.06 - i * 0.07;
        if (k < 0) continue;
        const fx = 14 + i * 12 + Math.sin(k * 6 + i) * 4;
        const fy = 5 + ((i * 5) % 9) - 10 * Math.exp(-k * 5) + k * 15;
        d.limb(fx - 2, fy, 0.4, fx + 2, fy + Math.sin(k * 8 + i) * 1.6, 0.9, 11);
      }
      // the words are only there once it has run past them
      if (u > 0) {
        const title = titleFor(s.caption, 96);
        const line = lineFor(s.sub, 96);
        if (x + 26 > 30) {
          d.printC(s.caption, 78, 3, title);
          d.printC(s.sub, 78, 20, line);
          d.shine(s.caption, 78, 3, title, ramp(u, 0.5, 0.95));
          d.shine(s.sub, 78, 20, line, ramp(u, 0.6, 1.05));
        }
        bigTop(d, 78, t, 6, 2, x + 14);
      } else d.printC("!", 46, 3, STYLE.title);
      d.rect(0, 31, 128, 1, 8);
      if (u > 0) {
        // it seems to have left something behind
        const crack = u - 0.62;
        const hatch = u - 0.9;
        const rock = hatch > 0 ? 0 : 0.28 * Math.sin(u * 22) * (crack > 0 ? 1 : 0.6);
        const pop = hatch > 0 ? 3 * Math.exp(-hatch * 7) * Math.abs(Math.sin(hatch * 16)) : 0;
        d.disc(14, 19, 12.5, 0);
        d.stamp(egg, 14 + rock * 6, 19 - pop, 1, rock + (hatch > 0.3 ? 0.14 * Math.sin(u * 13) : 0), hatch > 0 ? 2 : crack > 0 ? 1 : 0);
        d.sparks(14, 16, hatch, 380, 14, 60, 60, 0.45);
      }
      for (let i = 0; i < 5; i++) if (u > 0) d.glow(x - 4 - i * 9, 30, 9 - i, 8 - i * 1.3);
      if (x < 130) {
        const y = u < 0 ? -3 * Math.abs(Math.sin(t * 24)) : Math.sin(t * 40) * 1.2;
        d.carve(bird, x, y, Math.floor(t * 24));
        d.sprite(bird, x, y, Math.floor(t * 24));
      }
      // the ball follows it out
      const bx = x - 44;
      if (u > 0 && bx < 134) steelBall(d, bx, 25, 6);
      d.shake(u, 2, 0.2);
    },
  },

  /** The video mode itself. */
  "bell-game": bellGame,

  /** How RING THE BELL went: `marks` says which swings rang. */
  "bell-result": {
    durS: 2.2,
    enter: "push-down",
    draw(d, s) {
      const { t, art } = s;
      let rang = 0;
      for (let i = 0; i < s.marks.length; i++) if (s.marks[i]) rang++;
      const all = rang > 0 && rang === s.marks.length;
      if (all) {
        for (let i = 0; i < 3; i++) {
          const k = (t * 1.1 + i / 3) % 1;
          for (let j = i & 1; j < 3; j += 2) d.ring(20 + j * 44, 13, 13 + k * 60, 1.5, 10 * (1 - k), MAX);
        }
        for (let j = 0; j < 3; j++) {
          const a = 0.55 * Math.sin(t * 10 - j * 0.9) * Math.exp(-t * 0.3);
          d.disc(20 + j * 44, 15, 15, 0);
          d.stamp(art("bell"), 20 + j * 44 - a * 12, 15 - 30 * (1 - ease.bounce(ramp(t, j * 0.07, 0.25 + j * 0.07))), 1.04, a);
        }
        const u = t - 0.55;
        d.fade(1 - 0.6 * ramp(u, 0, 0.12));
        confetti(d, t, 880, 34, 13);
        d.marquee(t, 15);
        if (u < 1.05 || !s.sub) award(d, s, u);
        else {
          const size = numberFor(s.points);
          d.printC(s.points, 64, 14 + Math.floor((16 - size.font.h) / 2), size);
          d.slam(s.sub, 64, 3, lineFor(s.sub), u - 1.05);
        }
        d.shake(t - 0.2, 3, 0.3);
        return;
      }
      const swing = rang ? 0.55 * Math.sin(t * 10) * Math.exp(-t * 0.35) : 0.05 * Math.sin(t * 2);
      const cx = 20;
      bokeh(d, t, 400, 12, rang ? 8 : 4);
      if (rang) {
        d.rays(cx, 14, 14, t * 1.5, 5 + rang, 14);
        for (let i = 0; i < 3; i++) {
          const k = (t * 1.1 + i / 3) % 1;
          d.ring(cx, 14, 14 + k * 76, 2, 11 * (1 - k), MAX);
        }
      } else fairground(d, art, 12, t, 128, 2);
      hush(d, 42, 128);
      d.disc(cx, 15, 15, 0);
      d.stamp(art("bell"), cx - swing * 12, 15, 1.04, swing, 0, 0, rang ? 0 : -7);
      if (!rang) {
        // nobody rang it: a moth has the place to itself
        const mx = cx + 15 * Math.cos(t * 3.1);
        const my = 12 + 8 * Math.sin(t * 4.3);
        const flap = 1 + 2 * Math.abs(Math.sin(t * 26));
        d.line(mx - 2, my - flap, mx, my, 14);
        d.line(mx + 2, my - flap, mx, my, 14);
      }
      const u = t - 0.1;
      const line = u > 1.15 && s.sub ? s.sub : s.caption;
      if (u > 1.15 && s.sub && s.points) {
        const size = numberFor(s.points, 88);
        d.printC(s.points, 82, 13 + Math.floor((16 - size.font.h) / 2), size);
        d.slam(line, 82, 2, fit(line, 88, [STYLE.bold, STYLE.small, STYLE.tiny]), u - 1.15);
      } else prize(d, s.caption, s.points, u, 83, 86);
    },
  },

  /** The saver: two dodgems meet where the ball is. */
  saved: {
    durS: 1.3,
    enter: "flash",
    draw(d, s) {
      const { t, art } = s;
      const hit = 0.27;
      const u = t - hit;
      const car = art("dodgem");
      // the mesh overhead, where the poles spark
      for (let x = 0; x < 128; x += 4) d.plot(x + 1, 0, 6);
      d.rect(0, 30, 128, 2, 4);
      bokeh(d, t, 420, 11, 7);
      if (u > 0) d.rays(64, 22, 14, t * 1.5, 7, 8);
      const away = u < 0 ? lerp(62, 0, (t / hit) ** 1.5) : 26 * ease.out(ramp(u, 0, 0.5));
      const tip = u > 0 ? -3 * Math.exp(-u * 9) : 0;
      for (let side = -1; side <= 1; side += 2) {
        const x = side < 0 ? 15 - away : 65 + away;
        const px = side < 0 ? x + 7 : x + 40;
        d.rect(px, 0, 1, 11, 9);
        d.glow(px, 0, 9, rnd(Math.floor(t * 24) + side) * 13);
        d.carve(car, x, 4 + tip, 0, 1, 0, side > 0);
        d.sprite(car, x, 4 + tip, 0, 0, 0, side > 0);
      }
      const y = u < 0 ? lerp(-9, 13, (t / hit) ** 2) : lerp(13, -60, ramp(u, 0, 0.26));
      d.line(64, y - 12 * Math.sign(-u), 64, y, 0, 9);
      d.disc(64, y, 7, 0);
      steelBall(d, 64, y, 6);
      d.glow(64, 18, 50, 15 * (1 - ramp(u, 0, 0.2)) * (u > 0 ? 1 : 0));
      d.sparks(64, 20, u, 40, 34, 120, 50, 0.8);
      if (u > 0.05) hush(d, 24, 104, 5, 6);
      const title = titleFor(s.caption);
      d.slam(s.caption, 64, 9, title, u - 0.08);
      d.shine(s.caption, 64, 9, title, ramp(u, 0.4, 0.85));
      d.shake(u, 5, 0.3);
    },
  },

  /** The park closes: the bulbs go, the wheel stops, and somebody lets go of
   * a balloon. */
  gameover: {
    durS: 2.54,
    enter: "iris-close",
    draw(d, s) {
      const { t, art } = s;
      const dusk = ramp(t, 0.15, 1.5);
      d.stars(t, 3, 40, -2, 0, 4 + 6 * dusk);
      fairground(d, art, 12, t, lerp(140, -10, dusk), 1 + 2 * dusk);
      d.disc(20, 16, 17, 0);
      bigWheel(d, 20, 15.5, 14, t * 0.6 - t * t * 0.12, lerp(12, 3.5, dusk), t * (1 - dusk), 12);
      const fly = ramp(t, 0.35, 2.5);
      const bx = 34 + 5 * Math.sin(t * 2.2) - fly * 8;
      const by = lerp(30, -7, fly);
      d.glow(bx, by, 17, 5);
      for (let i = 0; i < 9; i++) d.plot(bx + Math.sin(t * 3 + i * 0.7) * i * 0.16, by + 6 + i, 8);
      d.disc(bx, by, 6.4, 0);
      d.sphere(bx, by, 5.4, 15, -0.5, -0.5, 0.7, undefined, 0.3);
      d.glow(35, 24, 20, 6);
      d.sprite(art("kid"), 20, 14 + 8 * ramp(t, 1.9, 2.5), t < 0.6 ? 1 : 0);
      prize(d, s.caption, s.points, t - 0.35, 86, 82);
    },
  },
};

const HOT_SMALL: TextStyle = { ...STYLE.small, shade: 15 };
const BURST_X = [98, 46, 74];
/** How brightly a rocket lit `t` seconds ago lights the ground. */
const bang = (t: number): number => (t < 0.35 ? 0 : Math.exp(-(t - 0.35) * 7));

/** PRIZE BOOTH on one line, IS LIT or the like beneath it. */
function boothWords(d: Dots, t: number): void {
  const gap = whole.lastIndexOf(" ");
  if (gap !== split) {
    split = gap;
    upper = whole.slice(0, gap);
    lower = whole.slice(gap + 1);
  }
  const line = lineFor(upper, 72);
  d.slam(upper, 91, 4, line, t);
  if (t < 0.5 || Math.floor(t * 7) % 2) d.slam(lower, 91, 16, STYLE.hot, t - 0.16);
  else d.printC(lower, 91, 16, STYLE.title);
  d.shake(t - SLAM_S, 2);
}
let split = -1;
let upper = "";
let lower = "";

const book: SceneBook = {
  scenes,
  /** The big wheel, turning slowly behind the score over the lights of the
   * fair; in the finale, rockets instead. */
  ambient(d, t, art, mode) {
    d.stars(t, 3, 18, -1, 0, 4);
    if (mode) {
      for (let i = 0; i < 4; i++) {
        const at = t * 0.9 + i * 0.75;
        const turn = Math.floor(at / 3);
        const k = (at - turn * 3) * 1.1;
        // over the gap the score and the seconds leave free
        const x = 74 + rnd(i * 31 + turn * 7) * 26;
        const y = 4 + rnd(i * 31 + turn * 7 + 1) * 9;
        d.glow(x, y, 26, 9 * (1 - ramp(k, 0, 0.6)));
        d.sparks(x, y, k, i * 90 + turn * 13, 26, 40, 14, 1.6, 12);
      }
      return;
    }
    bigWheel(d, 106, 15, 21, t * 0.16, 4.4, t * 0.3, 10);
    d.sprite(art("fair"), 0, 13, 0, MAX, -5);
  },
  attract: [
    ["coaster", { caption: "COASTER", value: rules.coaster.points }],
    ["striker-ding", { caption: "DING!", value: rules.striker.points.ding }],
    ["ghost-train", { caption: "GHOST TRAIN", value: rules.ghostTrain.points }],
    ["fireworks", { caption: "FIREWORKS FINALE", sub: `ALL SCORES ×${rules.fireworks.scoreFactor}`, loopS: 2.7 }],
  ],
};
export default book;
